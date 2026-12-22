// Destaque da equipe (regras v3, fim da seção 4): voto secreto entre a revelação e os créditos.
import { expect, test, beforeAll, afterAll } from "vitest";
import { DESTAQUE, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { destaques } from "../src/jogo/destaque.ts";
import { abrirSala, bancoDeTeste, type Aparelho, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("destaque");
  s = await subir();
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});
const subir = async () => (await import("./ajuda.ts")).subir(banco.cfg({ escalaTempo: 0.04 })); // 90 s viram 3,6 s; acusação de 4,8 s

const CERTA = { suspeito: "S2", arma: "A3", local: "L1" };
const ERRADA = { suspeito: "S1", arma: "A1", local: "L2" };

test("conta: topo com 2 votos ou mais, empate divide, abstenção não conta", () => {
  expect(DESTAQUE).toEqual({ minVotantes: 3, minVotos: 2, fechaS: 90 });
  expect(destaques([{ alvoId: "a" }, { alvoId: "a" }, { alvoId: "b" }])).toEqual(["a"]);
  expect(destaques([{ alvoId: "a" }, { alvoId: "b" }, { alvoId: "a" }, { alvoId: "b" }]).sort()).toEqual(["a", "b"]);
  expect(destaques([{ alvoId: "a" }, { alvoId: "b" }, { alvoId: null }, { alvoId: null }])).toEqual([]); // ninguém disparou
  expect(destaques([])).toEqual([]);
});

/** Leva até a acusação; quem está em `parados` nunca toca em "Pronto" (o capítulo acaba no relógio). */
async function ateAcusacao(tv: Aparelho<VisaoTv>, cel: Aparelho<VisaoCelular>[], parados: Aparelho<VisaoCelular>[] = []) {
  await cel[0]!.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase === "rodada", "o capítulo 1");
  for (const c of cel) if (!parados.includes(c)) await c.fazer("rodada:pronto");
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação", 15_000);
}

test("quem não jogou não recebe voto; voto com a partida parada fica gravado; ninguém disparou", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda"]);
  const [ana, bia, caio, duda] = cel as [any, any, any, any];
  await ateAcusacao(tv, cel, [duda]); // a Duda não toca em nada
  for (const c of [ana, bia, caio]) await c.fazer("acusacao:marcar", CERTA);
  for (const c of [ana, bia, caio]) await c.fazer("acusacao:confirmar");
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
  expect(tv.v.revelacao!.final).toBe("resolvido");
  expect(tv.v.destaque).toMatchObject({ estado: "votando", votantes: [1, 2, 3, 4].map((mesa) => ({ mesa, registrado: false })), fechaEm: null, mesas: [] });
  expect(duda.v.eu.destaque).toEqual({ candidatos: [1, 2, 3], registrado: false });
  expect(ana.v.eu.destaque).toEqual({ candidatos: [2, 3], registrado: false }); // a Duda não jogou

  expect((await ana.pedir("destaque:votar", { mesa: 4 })).erro).toBe("nao_pode_receber");
  expect((await ana.pedir("destaque:votar", { mesa: 9 })).erro).toBe("nao_pode_receber");
  expect((await ana.pedir("rodada:pronto")).erro).toBe("fase_errada"); // o destaque não fecha com "Pronto"
  await ana.fazer("destaque:votar", { mesa: 2 });
  await bia.fazer("destaque:votar", { mesa: 1 });
  await tv.ate((v) => v.destaque!.votantes.filter((x) => x.registrado).length === 2, "2 votos");
  expect(tv.v.destaque!.fechaEm).toBeNull(); // 2 de 4 não é maioria

  // Pausa no meio: o voto da maioria liga o relógio parado, e nada fecha enquanto o caso está guardado.
  await ana.fazer("pausa:votar", { para: "pausar" });
  await bia.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.relogio.pausa === "guardada", "a pausa");
  await caio.fazer("destaque:votar", { mesa: null }); // abster
  await duda.fazer("destaque:votar", { mesa: 1 });
  await tv.ate((v) => v.destaque!.votantes.every((x) => x.registrado), "os 4 votos");
  await new Promise((r) => setTimeout(r, 4500)); // mais que os 90 s (3,6 s aqui)
  expect(tv.v.partida.fase).toBe("destaque");
  expect(tv.v.destaque!.mesas).toEqual([]);
  const caioViu = caio.avisos.filter((a: any) => a.tipo === "destaque_votou").map((a: any) => a.mesa);
  expect(caioViu).toEqual([1, 2, 3, 4]); // aviso igual para voto e abstenção

  for (const c of [ana, bia, caio]) await c.fazer("pausa:votar", { para: "continuar" });
  await tv.ate((v) => v.partida.fase === "encerrada", "o fim");
  // Ana 2 votos (Bia e Duda), Bia 1: a Ana dispara.
  expect(tv.v.destaque).toMatchObject({ estado: "fechado", mesas: [1] });

  // O voto nunca sai do servidor: só quem votou e, no fim, o destaque.
  for (const ap of [tv, ...cel]) for (const m of ap.recebido) for (const x of ["alvo", "eleitor", '"votos"']) expect(m.texto).not.toContain(x);
  [tv, ...cel].forEach((x) => x.desligar());
}, 40_000);

test("maioria votou: fecha em 90 s; empate no topo divide", async () => {
  const { tv, cel } = await abrirSala(s, ["Eva", "Fred", "Gil", "Hugo", "Iris"]);
  const [eva, fred, gil, hugo] = cel as [any, any, any, any, any];
  await ateAcusacao(tv, cel);
  for (const c of cel) await c.fazer("acusacao:marcar", CERTA);
  for (const c of cel) await c.fazer("acusacao:confirmar");
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
  await eva.fazer("destaque:votar", { mesa: 2 });
  await fred.fazer("destaque:votar", { mesa: 1 });
  await gil.fazer("destaque:votar", { mesa: 1 });
  await tv.ate((v) => v.destaque!.fechaEm !== null, "o relógio dos 90 s");
  await hugo.fazer("destaque:votar", { mesa: 2 }); // a Iris não vota
  const v = await tv.ate((x) => x.partida.fase === "encerrada", "o fim pelo relógio", 6000);
  expect(v.destaque).toMatchObject({ estado: "fechado", mesas: [1, 2] });
  expect(v.destaque!.votantes).toEqual([1, 2, 3, 4, 5].map((mesa) => ({ mesa, registrado: mesa !== 5 })));
  [tv, ...cel].forEach((x) => x.desligar());
}, 40_000);

test("sem caso resolvido, ou com menos de 3 presentes, não há votação", async () => {
  // Final "nenhum": 1 de 3 acertou.
  {
    const { tv, cel } = await abrirSala(s, ["Jo", "Kai", "Lu"]);
    await ateAcusacao(tv, cel);
    for (const [i, c] of cel.entries()) await c.fazer("acusacao:marcar", i < 1 ? CERTA : ERRADA);
    for (const c of cel) await c.fazer("acusacao:confirmar");
    await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 15_000);
    expect(tv.v.destaque).toBeNull();
    expect(tv.recebido.some((m) => m.fase === "destaque")).toBe(false);
    expect(cel[0]!.v.eu.destaque).toBeNull();
    [tv, ...cel].forEach((x) => x.desligar());
  }
  // Resolvido, mas o Nil saiu: sobram 2 presentes.
  {
    const { tv, cel } = await abrirSala(s, ["Mel", "Nil", "Oto"]);
    const [mel, nil, oto] = cel as [any, any, any];
    await ateAcusacao(tv, cel);
    for (const c of [mel, oto]) await c.fazer("acusacao:marcar", CERTA);
    for (const c of [mel, oto]) await c.fazer("acusacao:confirmar");
    nil.desligar(); // depois de 120 s sem sinal (4,8 s aqui), deixa de contar como presente
    await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 15_000);
    expect(tv.v.revelacao!.final).toBe("resolvido");
    expect(tv.v.destaque).toBeNull();
    expect(tv.recebido.some((m) => m.fase === "destaque")).toBe(false);
    expect((await mel.pedir("destaque:votar", { mesa: 3 })).erro).toBe("fase_errada");
    [tv, mel, oto].forEach((x) => x.desligar());
  }
}, 60_000);
