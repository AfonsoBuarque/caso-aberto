// Quedas: servidor que reinicia, TV que cai, celular que volta, pedido repetido.
import { afterAll, beforeAll, expect, test } from "vitest";
import type { VisaoCelular } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, ateRodada1, bancoDeTeste, espera, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
const cfg = () => banco.cfg({ escalaTempo: 0.03 }); // abertura 0,9 s; rodada 9 s
beforeAll(async () => {
  banco = await bancoDeTeste("volta");
  s = await subir(cfg());
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

test("o servidor reinicia no meio da rodada e a partida volta igual, com o relógio parado", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  await ateRodada1(tv, cel);
  const a = await ana.fazer("mural:prender", { item: "E01" });
  const b = await bia.fazer("mural:prender", { item: "E03" });
  await ana.fazer("mural:ligar", { cartaoA: a.cartaoId, cartaoB: b.cartaoId, etiqueta: "mesmo_lugar" });
  await ana.fazer("anotacoes:salvar", { texto: "olhar a planta" });
  await tv.ate((v) => v.mural.ligacoes.length === 1, "a ligação");
  const antes = structuredClone(tv.v);
  const faltava = tv.v.relogio.terminaEm! - Date.now();

  await s.parar();
  await espera(700); // tempo desligado: não pode sair da rodada
  s = await subir(cfg());
  await ana.ligar(s.porta);
  await ana.ate((v) => v.eu.anotacoes === "olhar a planta" && v.relogio.pausa === "tecnica", "o estado remontado");
  expect(ana.v.mural).toEqual(antes.mural);
  expect(ana.v.eu.pistas.length).toBeGreaterThan(0);

  await tv.ligar(s.porta);
  await tv.ate((v) => v.relogio.pausa === "nao", "o relógio voltar");
  expect(tv.v.mural).toEqual(antes.mural);
  const falta = tv.v.relogio.terminaEm! - Date.now();
  expect(Math.abs(falta - faltava)).toBeLessThan(500);
  await tv.ate((v) => v.mesas[0]!.comSinal && !v.mesas[1]!.comSinal, "só a Ana com sinal");
  [tv, ana].forEach((x) => x.desligar());
});

test("a TV cai: o relógio para; ela volta e ele segue", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  tv.desligar();
  await cel[0]!.ate((v) => v.relogio.pausa === "tv_caiu", "a pausa");
  const { restanteMs } = cel[0]!.v.relogio;
  expect(restanteMs).toBeGreaterThan(0);
  await tv.ligar();
  await cel[0]!.ate((v) => v.relogio.pausa === "nao", "a volta");
  expect(cel[0]!.v.relogio.terminaEm! - cel[0]!.v.relogio.agora).toBeGreaterThan(restanteMs! - 300);
  [tv, ...cel].forEach((x) => x.desligar());
});

test("o celular volta à mesma mesa pelo token, pelo código e em outra aba", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const bia = cel[1]!;
  bia.desligar();
  await tv.ate((v) => !v.mesas[1]!.comSinal, "a Bia sem sinal");
  await bia.ligar();
  await bia.ate((v) => v.eu.mesa === 2, "a volta");
  await tv.ate((v) => v.mesas[1]!.comSinal, "o sinal de volta");

  // Outra aba com o mesmo token: a antiga sai
  const aba = new Aparelho<VisaoCelular>(s.porta, "aba");
  aba.token = bia.token;
  await aba.ligar();
  await aba.ate((v) => v.eu.mesa === 2, "a aba nova");
  await espera(50);
  expect(bia.fim).toBe("substituida");

  // Outro celular, só com o código de volta, digitado de qualquer jeito
  const novo = await new Aparelho<VisaoCelular>(s.porta, "novo").ligar();
  expect((await novo.pedir("sala:recuperar", { codigo, codigoVolta: "XXX-XXX" })).erro).toBe("codigo_volta_errado");
  const r = await novo.fazer("sala:recuperar", { codigo: codigo.toLowerCase(), codigoVolta: bia.codigoVolta.toLowerCase().replace("-", " ") });
  expect(r.mesa).toBe(2);
  await novo.ate((v) => v.eu.apelido === "Bia", "a mesa da Bia");
  await espera(50);
  expect(aba.fim).toBe("substituida");
  await tv.ate((v) => v.mesas[1]!.comSinal && v.mesas.length === 3, "a mesa com sinal");

  // O token antigo não serve mais, e um inventado também não
  await aba.ligar();
  await espera(50);
  expect(aba.fim).toBe("substituida");
  aba.token = "inventado";
  await aba.ligar();
  await espera(50);
  expect(aba.fim).toBe("invalida");
  [tv, cel[0]!, cel[2]!, novo].forEach((x) => x.desligar());
});

test("o mesmo pedido enviado duas vezes vale uma vez", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  const [r1, r2] = await Promise.all([
    cel[0]!.pedir("mural:prender", { item: "E01" }, 900),
    cel[0]!.pedir("mural:prender", { item: "E01" }, 900),
  ]);
  expect(r1.ok).toBe(true);
  expect(r2).toEqual(r1);
  await tv.ate((v) => v.mural.cartoes.length === 1, "um cartão só");
  // Todos mexendo ao mesmo tempo: uma jogada por vez, sem perder nenhuma
  const rs = await Promise.all(["E01", "E02", "E03", "E02", "E03"].map((item, i) => cel[i % 3]!.pedir("mural:prender", { item })));
  expect(rs.filter((r) => r.ok).length).toBe(2);
  await tv.ate((v) => v.mural.cartoes.length === 3, "três cartões");
  expect(tv.v.mural.cartoes.map((k) => k.numero)).toEqual([1, 2, 3]);
  [tv, ...cel].forEach((x) => x.desligar());
});
