// Continuar outro dia: pausar, desligar tudo, lista de partidas salvas, outra TV, outro celular, apagar.
import { cp, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { PartidaSalva, VisaoCelular, VisaoTv } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, ateRodada1, bancoDeTeste, espera, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let casos: string;
let s: Servidor;
const cfg = (muda = {}) => banco.cfg({ escalaTempo: 0.1, casosDir: casos, ...muda }); // abertura 3 s; rodada 30 s
const arquivo = () => path.join(casos, "teste-00", "jogo", "caso.json");
const religar = async (muda = {}) => {
  await s.parar();
  s = await subir(cfg(muda));
};
const novaTv = () => new Aparelho<VisaoTv>(s.porta, "tv nova").ligar();
const lista = async (tv: Aparelho<any>) => (await tv.fazer("partidas:listar")).partidas as PartidaSalva[];
const daSala = async (tv: Aparelho<any>, codigo: string) => (await lista(tv)).find((p) => p.codigo === codigo);
const tudo = async (codigo: string) => (await novaTvLista(codigo))!;
async function novaTvLista(codigo: string) {
  const tv = await novaTv();
  const p = await daSala(tv, codigo);
  tv.desligar();
  return p;
}

beforeAll(async () => {
  // Cópia dos casos: aqui os arquivos mudam no meio do teste.
  const origem = (await (banco = await bancoDeTeste("guardar"))).cfg().casosDir;
  casos = await mkdtemp(path.join(tmpdir(), "casos-"));
  await cp(path.join(origem, "teste-00"), path.join(casos, "teste-00"), { recursive: true });
  s = await subir(cfg());
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
  if (casos) await rm(casos, { recursive: true, force: true });
});

test("pausar, desligar tudo, subir de novo em outra TV e voltar ao mesmo ponto", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  await ateRodada1(tv, cel);
  const a = await ana.fazer("mural:prender", { item: "E01" });
  const b = await bia.fazer("mural:prender", { item: "E03" });
  await caio.fazer("mural:ligar", { cartaoA: a.cartaoId, cartaoB: b.cartaoId, etiqueta: "mesmo_lugar" });
  await ana.fazer("anotacoes:salvar", { texto: "olhar a planta" });

  // Um pede, dá para desistir; com a maioria (2 de 3) o caso fica guardado
  await ana.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.votacaoPausa?.mesas.length === 1 && v.votacaoPausa.precisa === 2, "o pedido de pausa");
  expect(tv.v.relogio.pausa).toBe("nao");
  await ana.fazer("pausa:votar", { para: "pausar", quero: false });
  await tv.ate((v) => v.votacaoPausa === null, "a desistência");
  await ana.fazer("pausa:votar", { para: "pausar" });
  await bia.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.relogio.pausa === "guardada", "o caso guardado");
  expect(tv.v.entrada?.enderecoQr).toContain(codigo);
  expect((await caio.pedir("mural:prender", { item: "E02" })).erro).toBe("pausada");
  const antes = structuredClone(tv.v);
  const eu = structuredClone(ana.v.eu);

  [tv, ...cel].forEach((x) => x.desligar());
  await religar();
  await espera(500);

  const outra = await novaTv();
  const salva = (await daSala(outra, codigo))!;
  expect(salva).toMatchObject({ titulo: antes.caso.titulo, emUso: false, impedimento: null, onde: { fase: "rodada", rodada: 1, totalRodadas: 1, tituloRodada: "A cena" } });
  expect(salva.detetives.map((d) => d.apelido)).toEqual(["Ana", "Bia", "Caio"]);
  expect(Date.now() - salva.ultimaEm).toBeLessThan(10_000);
  expect((await outra.fazer("tv:continuar", { partidaId: salva.id })).codigo).toBe(codigo);
  await outra.ate((v) => v.relogio.pausa === "guardada", "o caso reaberto, ainda parado");
  await ana.ligar(s.porta); // token guardado no celular
  await ana.fazer("pausa:votar", { para: "continuar" });
  await espera(100);
  expect(outra.v.relogio.pausa).toBe("guardada"); // uma pessoa sozinha não retoma
  await bia.ligar(s.porta);
  await bia.fazer("pausa:votar", { para: "continuar" });
  await outra.ate((v) => v.relogio.pausa === "nao", "o relógio andar");
  expect(outra.v.partida).toMatchObject({ fase: "rodada", rodada: 1 });
  expect(outra.v.mural).toEqual({ ...antes.mural, travado: false });
  expect(outra.v.entrada).toBeNull();
  await ana.ate((v) => v.relogio.pausa === "nao", "a Ana de volta");
  expect(ana.v.eu.pistas).toEqual(eu.pistas);
  expect(ana.v.eu.anotacoes).toBe("olhar a planta");
  expect(Math.abs(outra.v.relogio.terminaEm! - outra.v.relogio.agora - antes.relogio.restanteMs!)).toBeLessThan(300);

  // A TV antiga não toma o lugar sozinha
  await tv.ligar(s.porta);
  await espera(50);
  expect(tv.fim).toBe("substituida");
  [outra, ana, bia].forEach((x) => x.desligar());
});

test("sala vazia por 31 minutos, 30 dias e um reinício: a partida continua lá, com os apelidos", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const espera2 = await abrirSala(s, ["Edu"]); // nem começou
  await ateRodada1(tv, cel);
  [tv, ...cel, espera2.tv, ...espera2.cel].forEach((x) => x.desligar());
  await espera(800);
  for (const ms of [31 * 60_000, 30 * 24 * 3600_000]) await s.motor.faxina(Date.now() + ms);
  await religar();
  await s.motor.faxina(Date.now() + 365 * 24 * 3600_000);
  expect((await tudo(codigo)).detetives.map((d) => d.apelido)).toEqual(["Ana", "Bia", "Caio"]);
  expect((await tudo(espera2.codigo)).onde.fase).toBe("entrada");
  // As três cadeiras ainda abrem pelo mesmo celular
  await cel[2]!.ligar(s.porta);
  await cel[2]!.ate((v) => v.eu.apelido === "Caio", "o Caio de volta");
  cel[2]!.desligar();
});

test("TV fora por muito tempo: ao voltar, o relógio espera o grupo", async () => {
  await religar({ voltaSozinhaMs: 300 });
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  tv.desligar();
  await cel[0]!.ate((v) => v.relogio.pausa === "tv_caiu", "a pausa");
  const { restanteMs } = cel[0]!.v.relogio;
  await espera(600);
  await tv.ligar();
  await tv.ate((v) => v.relogio.pausa === "guardada", "o caso guardado");
  expect(tv.v.relogio.restanteMs).toBe(restanteMs);
  [tv, ...cel].forEach((x) => x.desligar());
  await religar();
});

test("outro celular volta com o código; se o código se perdeu, a TV mostra o da cadeira vazia", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  const pistas = cel[1]!.v.eu.pistas;
  const codigoDaBia = cel[1]!.codigoVolta;
  expect((await tv.pedir("tv:codigo_volta", { mesa: 2 })).erro).toBe("mesa_ocupada");
  expect((await cel[0]!.pedir("tv:codigo_volta", { mesa: 2 })).ok).toBe(false);
  [tv, ...cel].forEach((x) => x.desligar());
  await religar();

  const outra = await novaTv();
  await outra.fazer("tv:continuar", { partidaId: (await daSala(outra, codigo))!.id });
  const novo = await new Aparelho<VisaoCelular>(s.porta, "outro celular").ligar();
  expect((await novo.fazer("sala:recuperar", { codigo, codigoVolta: codigoDaBia })).mesa).toBe(2);
  await novo.ate((v) => v.eu.apelido === "Bia", "a cadeira da Bia");
  expect(novo.v.eu.pistas).toEqual(pistas);

  const { codigoVolta } = await outra.fazer("tv:codigo_volta", { mesa: 3 });
  outra.token = undefined;
  const novo2 = await new Aparelho<VisaoCelular>(s.porta, "celular sem código").ligar();
  expect((await novo2.fazer("sala:recuperar", { codigo, codigoVolta })).mesa).toBe(3);
  await outra.ate((v) => v.mesas[1]!.comSinal && v.mesas[2]!.comSinal, "as duas cadeiras com sinal");
  // O celular antigo da Bia não toma a cadeira de volta sozinho
  await cel[1]!.ligar(s.porta);
  await espera(50);
  expect(cel[1]!.fim).toBe("substituida");
  [outra, novo, novo2, cel[1]!].forEach((x) => x.desligar());
});

test("apagar: só com o código certo, sem TV ligada e nunca de um celular", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  const outra = await novaTv();
  const { id } = (await daSala(outra, codigo))!;
  expect((await cel[0]!.pedir("partidas:listar")).erro).toBe("so_tv");
  expect((await cel[0]!.pedir("partida:apagar", { partidaId: id, codigo })).erro).toBe("so_tv");
  expect((await daSala(outra, codigo))!.emUso).toBe(true);
  expect((await outra.pedir("partida:apagar", { partidaId: id, codigo })).erro).toBe("partida_em_uso");
  tv.desligar();
  await espera(100);
  expect((await outra.pedir("partida:apagar", { partidaId: id, codigo: "0000" })).erro).toBe("codigo_nao_confere");
  expect(await daSala(outra, codigo)).toBeTruthy();
  const outras = (await lista(outra)).length;
  await outra.fazer("partida:apagar", { partidaId: id, codigo });
  expect(await daSala(outra, codigo)).toBeUndefined();
  expect((await lista(outra)).length).toBe(outras - 1);
  await espera(50);
  expect(cel[0]!.fim).toBe("invalida");
  expect((await outra.pedir("tv:continuar", { partidaId: id })).erro).toBe("partida_nao_existe");
  [outra, ...cel].forEach((x) => x.desligar());
});

test("os arquivos do caso mudam ou somem: a partida salva continua com a história de antes", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  [tv, ...cel].forEach((x) => x.desligar());
  const original = await readFile(arquivo(), "utf8");
  await writeFile(arquivo(), original.replace("A noite na estufa", "Outro título"));
  await religar();
  await cel[0]!.ligar(s.porta);
  await cel[0]!.ate((v) => v.caso.titulo.includes("A noite na estufa"), "o título de antes");
  cel[0]!.desligar();

  await rename(path.join(casos, "teste-00"), path.join(casos, "guardado"));
  await religar();
  expect((await tudo(codigo)).onde).toMatchObject({ fase: "rodada", rodada: 1 });
  await rename(path.join(casos, "guardado"), path.join(casos, "teste-00"));
  await writeFile(arquivo(), original);
  await religar();
});

test('fases sem limite: só passam com o "Pronto" de todos os presentes; a acusação tem relógio', async () => {
  const original = await readFile(arquivo(), "utf8");
  const caso = JSON.parse(original);
  caso.duracoes_s = { abertura: "sem_limite", rodadas: ["sem_limite"], acusacao: 120, revelacao: "sem_limite" };
  await writeFile(arquivo(), JSON.stringify(caso));
  await religar();
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  await ana.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase === "abertura" && v.relogio.semLimite && v.relogio.terminaEm === null, "a abertura sem relógio");
  for (const c of cel) await c.fazer("rodada:pronto");
  await tv.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === 1, "a rodada 1");

  // Pausa e reinício também funcionam sem relógio
  await ana.fazer("mural:prender", { item: "E01" });
  await ana.fazer("pausa:votar", { para: "pausar" });
  await bia.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.relogio.pausa === "guardada" && v.relogio.restanteMs === null, "a pausa");
  await religar();
  for (const x of [tv, ...cel]) await x.ligar(s.porta);
  await tv.ate((v) => v.mesas.every((m) => m.comSinal), "todos com sinal");
  await ana.fazer("pausa:votar", { para: "continuar" });
  await bia.fazer("pausa:votar", { para: "continuar" });
  await tv.ate((v) => v.relogio.pausa === "nao" && v.mural.cartoes.length === 1, "a volta");

  // O Caio some: trava por 2 min do jogo (12 s aqui) e depois os presentes seguem
  await ana.fazer("rodada:pronto");
  await bia.fazer("rodada:pronto");
  expect(tv.v.partida).toMatchObject({ fase: "rodada", rodada: 1 });
  caio.desligar();
  await espera(1000);
  expect(tv.v.partida).toMatchObject({ fase: "rodada", rodada: 1 });
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação", 16_000);
  expect(tv.v.relogio).toMatchObject({ semLimite: false });
  expect(tv.v.relogio.terminaEm).toBeGreaterThan(Date.now());
  [tv, ana, bia].forEach((x) => x.desligar());
  await writeFile(arquivo(), original);
}, 45_000);
