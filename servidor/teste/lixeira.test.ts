// Lixeira de 7 dias: apagar esconde, restaurar devolve, e só a faxina tira do banco depois do prazo.
// O relógio simulado é o `agora` passado para faxina() e lixeira().
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { ERROS, LIXEIRA, type PartidaNaLixeira, type PartidaSalva, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { esquema as t } from "../src/db/index.ts";
import { abrirSala, Aparelho, ateRodada1, bancoDeTeste, espera, subir, type Servidor } from "./ajuda.ts";

const DIA = 24 * 60 * 60_000;
let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
const cfg = () => banco.cfg({ escalaTempo: 0.1 });
const religar = async () => {
  await s.parar();
  s = await subir(cfg());
};
const novaTv = () => new Aparelho<VisaoTv>(s.porta, "tv nova").ligar();
async function listas() {
  const tv = await novaTv();
  const r = await tv.fazer("partidas:listar");
  tv.desligar();
  return { partidas: r.partidas as PartidaSalva[], lixeira: r.lixeira as PartidaNaLixeira[] };
}
const noBanco = async (id: string) => (await s.db.select({ id: t.partida.id }).from(t.partida).where(eq(t.partida.id, id))).length;

beforeAll(async () => {
  banco = await bancoDeTeste("lixeira");
  s = await subir(cfg());
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

test("apagar vai para a lixeira, some da lista e restaura no mesmo ponto", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  tv.desligar();
  await espera(100);
  const outra = await novaTv();
  const { id } = (await listas()).partidas.find((p) => p.codigo === codigo)!;

  const antes = Date.now();
  await outra.fazer("partida:apagar", { partidaId: id, codigo });
  let l = await listas();
  expect(l.partidas.find((p) => p.id === id)).toBeUndefined();
  const naLixeira = l.lixeira.find((p) => p.id === id)!;
  expect(naLixeira).toMatchObject({ codigo, onde: { fase: "rodada", rodada: 1 } });
  expect(naLixeira.detetives.map((d) => d.iniciais)).toEqual(["A", "B", "C"]);
  expect(naLixeira.apagadaEm).toBeGreaterThanOrEqual(antes - 1000);
  expect(naLixeira.someEm - naLixeira.apagadaEm).toBe(LIXEIRA.dias * DIA);
  await espera(50);
  expect(cel[0]!.fim).toBe("invalida");
  expect(cel[0]!.motivo).toBe(ERROS.partida_na_lixeira);
  expect((await outra.pedir("tv:continuar", { partidaId: id })).erro).toBe("partida_nao_existe");
  const curioso = await new Aparelho<VisaoCelular>(s.porta, "curioso").ligar();
  expect((await curioso.pedir("sala:entrar", { codigo, apelido: "Davi", avatar: "lupa" })).erro).toBe("sala_nao_existe");
  curioso.desligar();
  expect(await noBanco(id)).toBe(1);

  // Continua na lixeira depois de reiniciar o servidor, e o celular continua recusado.
  await religar();
  expect((await listas()).lixeira.map((p) => p.id)).toContain(id);
  await cel[1]!.ligar(s.porta);
  await espera(50);
  expect(cel[1]!.fim).toBe("invalida");
  expect(cel[1]!.motivo).toBe(ERROS.partida_na_lixeira);

  // Restaurar: volta para a lista com o mesmo código; repetir o pedido não muda nada.
  const tv2 = await novaTv();
  expect((await tv2.fazer("partida:restaurar", { partidaId: id })).codigo).toBe(codigo);
  expect((await tv2.fazer("partida:restaurar", { partidaId: id })).codigo).toBe(codigo);
  l = await listas();
  expect(l.lixeira.find((p) => p.id === id)).toBeUndefined();
  expect(l.partidas.find((p) => p.id === id)).toMatchObject({ codigo, onde: { fase: "rodada", rodada: 1 } });

  // Quem estava na partida volta com o mesmo token.
  await cel[2]!.ligar(s.porta);
  await cel[2]!.ate((v) => v.partida.fase === "rodada" && v.eu.apelido === "Caio", "a volta do Caio");
  await tv2.fazer("tv:continuar", { partidaId: id });
  [tv2, outra, ...cel].forEach((x) => x.desligar());
});

test("restaurar com o código já usado por outra sala aberta: ganha código novo", async () => {
  const velha = await abrirSala(s, ["Eva", "Fred", "Gil"]);
  velha.tv.desligar();
  await espera(100);
  const id = (await listas()).partidas.find((p) => p.codigo === velha.codigo)!.id;
  const tv = await novaTv();
  await tv.fazer("partida:apagar", { partidaId: id, codigo: velha.codigo });

  const nova = await abrirSala(s, ["Hugo", "Iris", "Jo"]);
  // O banco aceita o mesmo código numa partida da lixeira; ao voltar, ele não pode repetir.
  await s.db.update(t.partida).set({ codigo: nova.codigo }).where(eq(t.partida.id, id));
  expect((await nova.cel[0]!.pedir("partida:restaurar", { partidaId: id })).erro).toBe("so_tv");
  const { codigo } = await tv.fazer("partida:restaurar", { partidaId: id });
  expect(codigo).not.toBe(nova.codigo);
  expect(codigo).toMatch(/^[A-Z0-9]{4}$/);
  expect((await listas()).partidas.find((p) => p.id === id)?.codigo).toBe(codigo);
  [tv, nova.tv, ...nova.cel, ...velha.cel].forEach((x) => x.desligar());
});

test("depois de 7 dias some de vez: na faxina periódica e ao subir o servidor", async () => {
  const apagarUma = async (nomes: string[]) => {
    const { tv, cel, codigo } = await abrirSala(s, nomes);
    [tv, ...cel].forEach((x) => x.desligar());
    await espera(100);
    const id = (await listas()).partidas.find((p) => p.codigo === codigo)!.id;
    const outra = await novaTv();
    await outra.fazer("partida:apagar", { partidaId: id, codigo });
    outra.desligar();
    return id;
  };
  const id = await apagarUma(["Kika", "Leo", "Mia"]);

  // Um minuto antes do prazo: ainda está lá e dá para restaurar.
  await s.motor.faxina(Date.now() + LIXEIRA.dias * DIA - 60_000);
  expect(await noBanco(id)).toBe(1);
  expect((await s.motor.lixeira(Date.now() + LIXEIRA.dias * DIA - 60_000)).map((p) => p.id)).toContain(id);
  // Passado o prazo, a lista já esconde e a restauração recusa, mesmo antes da faxina.
  expect((await s.motor.lixeira(Date.now() + LIXEIRA.dias * DIA + 60_000)).map((p) => p.id)).not.toContain(id);
  await expect(s.motor.restaurar(id, Date.now() + LIXEIRA.dias * DIA + 60_000)).rejects.toMatchObject({ codigo: "partida_nao_existe" });
  // A faxina tira do banco, com detetives e jogadas.
  await s.motor.faxina(Date.now() + LIXEIRA.dias * DIA + 60_000);
  expect(await noBanco(id)).toBe(0);
  expect((await s.db.select().from(t.detetive).where(eq(t.detetive.partidaId, id))).length).toBe(0);
  const tv = await novaTv();
  expect((await tv.pedir("partida:restaurar", { partidaId: id })).erro).toBe("partida_nao_existe");
  tv.desligar();

  // Ao subir: a que venceu enquanto o servidor estava desligado some antes de tudo.
  const outra = await apagarUma(["Nina", "Otto", "Pia"]);
  await s.db.update(t.partida).set({ apagadaEm: sql`now() - interval '8 days'` }).where(eq(t.partida.id, outra));
  await religar();
  expect(await noBanco(outra)).toBe(0);
});
