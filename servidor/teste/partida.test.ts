// A meta da etapa 2: 1 TV e 4 celulares, da entrada à revelação.
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { VisaoCelular } from "@caso-aberto/compartilhado";
import { abrirSala, ateRodada1, bancoDeTeste, espera, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("partida");
  s = await subir(banco.cfg({ escalaTempo: 0.04 })); // 25 vezes mais rápido (acusação de 4,8 s: folga para máquina carregada)
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

test("1 TV e 4 celulares jogam até a revelação", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda"]);
  const [ana, bia, caio, duda] = cel as [any, any, any, any];

  // Entrada
  await tv.ate((v) => v.mesas.length === 4, "as 4 mesas");
  expect(tv.v.entrada!.enderecoQr).toContain(`/m/?sala=${codigo}`);
  expect(tv.v.mesas.map((m) => m.iniciais)).toEqual(["A", "B", "C", "D"]);
  expect(ana.v.eu.anfitriao).toBe(true);
  expect(ana.v.eu.pistas).toEqual([]);

  // Abertura: o delegado aparece na TV
  await ana.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase === "abertura", "a abertura");
  expect(tv.v.delegado?.texto).toContain("a estufa está isolada");
  await tv.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === 1, "a rodada 1");
  await Promise.all(cel.map((c) => c.ate((v) => v.eu.pistas.length > 0, "as pistas pessoais")));

  // As 8 pessoais foram repartidas, sem repetir
  const todas = cel.flatMap((c) => c.v.eu.pistas.map((p) => p.id));
  expect([...todas].sort()).toEqual(["P01", "P02", "P03", "P04", "P05", "P06", "P07", "P08"]);
  expect(tv.v.comuns.map((p) => p.id)).toEqual(["E01", "E02", "E03"]);

  // Mural: prender, ligar, posições
  const a = await ana.fazer("mural:prender", { item: "E01" });
  const daBia = bia.v.eu.pistas[0].id;
  const b = await bia.fazer("mural:prender", { item: daBia });
  await caio.fazer("mural:ligar", { cartaoA: a.cartaoId, cartaoB: b.cartaoId, etiqueta: "nao_bate" });
  await tv.ate((v) => v.mural.ligacoes.length === 1, "a ligação");
  expect(tv.v.arquivo.pistas.map((p) => p.id)).toEqual([daBia]); // prender compartilha
  await tv.fazer("mural:posicoes", { cartoes: [{ id: a.cartaoId, x: 0.25, y: 0.75 }] });

  // Todos compartilham o que falta, menos a Duda, e tocam em Pronto
  for (const c of [ana, bia, caio]) for (const p of c.v.eu.pistas) await c.pedir("evidencia:compartilhar", { evidenciaId: p.id });
  for (const c of cel) await c.fazer("rodada:pronto");
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação");
  expect(tv.v.mural.cartoes.find((k) => k.id === a.cartaoId)).toMatchObject({ x: 0.25, y: 0.75 });
  expect(tv.v.mural.travado).toBe(true);
  expect(tv.v.mesas.map((m) => m.dossies[0])).toEqual(["aberto", "aberto", "aberto", "fechado"]);
  expect((await ana.pedir("mural:prender", { item: "E02" })).erro).toBe("mural_travado");

  // Acusação em segredo: 3 acertam, 1 erra
  const certa = { suspeito: "S2", arma: "A3", local: "L1" };
  for (const c of [ana, bia, caio]) await c.fazer("acusacao:marcar", certa);
  await duda.fazer("acusacao:marcar", { suspeito: "S1" });
  expect((await duda.pedir("acusacao:confirmar")).erro).toBe("acusacao_incompleta");
  await duda.fazer("acusacao:marcar", { arma: "A1", local: "L2" });
  await ana.fazer("acusacao:confirmar");
  expect((await ana.pedir("acusacao:marcar", { suspeito: "S3" })).erro).toBe("acusacao_lacrada");
  await ana.ate((v: VisaoCelular) => v.eu.acusacao.confirmada, "o lacre da Ana no celular dela");
  await tv.ate((v) => v.seq >= ana.v.seq, "a TV no mesmo ponto");
  expect(tv.v.mesas.some((m) => m.acusou)).toBe(false); // ninguém sabe quem lacrou antes da revelação
  expect(bia.v.mesas.some((m: any) => m.acusou)).toBe(false);
  expect(JSON.stringify(tv.v)).not.toMatch(/"acusacao":\{"(suspeito|arma|local|provas)/);
  expect(tv.v.acusacao).toEqual({ tentativa: 1, dividida: false }); // só a tentativa, nunca o conteúdo
  for (const c of [bia, caio, duda]) await c.fazer("acusacao:confirmar");

  // Revelação
  await tv.ate((v) => v.partida.fase === "revelacao", "a revelação");
  const r = tv.v.revelacao!;
  expect(r.solucao).toEqual(certa);
  expect(r.casoResolvido).toBe(true);
  expect(r.pontuacao.map((p) => p.total)).toEqual([11, 11, 11, 3]);

  // Destaque da equipe: voto secreto, sem votar em si, final ao confirmar
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque");
  expect(tv.v.destaque).toMatchObject({ estado: "votando", votantes: [1, 2, 3, 4].map((mesa) => ({ mesa, registrado: false })), mesas: [] });
  expect(ana.v.eu.destaque).toEqual({ candidatos: [2, 3, 4], registrado: false });
  expect((await ana.pedir("destaque:votar", { mesa: 1 })).erro).toBe("voto_em_si");
  await ana.fazer("destaque:votar", { mesa: 2 });
  expect((await ana.pedir("destaque:votar", { mesa: 3 })).erro).toBe("voto_registrado");
  await bia.fazer("destaque:votar", { mesa: 3 });
  await caio.fazer("destaque:votar", { mesa: 2 });
  await duda.fazer("destaque:votar", { mesa: null }); // abster
  await tv.ate((v) => v.partida.fase === "encerrada", "o fim");
  expect(tv.v.destaque).toMatchObject({ estado: "fechado", mesas: [2] });
  expect(tv.v.destaque!.votantes.every((x) => x.registrado)).toBe(true);
  expect(duda.v.eu.destaque.registrado).toBe(true);
  expect(JSON.stringify(tv.v.destaque)).not.toContain("votos");

  // Nada da solução saiu antes da hora, para ninguém
  const segredo = JSON.parse(await readFile(new URL("../../casos/teste-00/jogo/segredo.json", import.meta.url), "utf8"));
  const proibidos = [segredo.revelacao.texto, ...segredo.revelacao.provas.map((p: any) => p.explicacao), '"solucao"', "segredo", "casos/", "D0"];
  for (const ap of [tv, ...cel]) {
    const fim = ap.recebido.findIndex((m) => m.fase === "revelacao");
    expect(fim).toBeGreaterThan(5);
    for (const m of ap.recebido.slice(0, fim)) for (const x of proibidos) expect(m.texto).not.toContain(x);
  }
  // A pista que a Duda guardou não apareceu em nenhum outro aparelho
  const titulos = duda.v.eu.pistas.map((p: any) => p.titulo);
  expect(titulos.length).toBeGreaterThan(0);
  for (const ap of [tv, ana, bia, caio]) for (const m of ap.recebido) for (const x of titulos) expect(m.texto).not.toContain(x);
});

test("delegado: fila de 1, intervalo, arquivo e nunca numa ligação", async () => {
  const { tv, cel } = await abrirSala(s, ["Eva", "Fred", "Gil"]);
  await ateRodada1(tv, cel);
  const dono = (id: string) => cel.find((c) => c.v.eu.pistas.some((p) => p.id === id))!;
  // As três pistas com fala entram juntas: uma vai direto para o Arquivo ou aparece, no máximo 2 esperam.
  const e02 = await cel[0]!.fazer("mural:prender", { item: "E02" });
  const p05 = await dono("P05").fazer("mural:prender", { item: "P05" });
  await dono("P08").fazer("mural:prender", { item: "P08" });
  const antes = tv.recebido.length;
  await cel[1]!.fazer("mural:ligar", { cartaoA: e02.cartaoId, cartaoB: p05.cartaoId, etiqueta: "mesmo_lugar" });
  await tv.ate((v) => v.mural.ligacoes.length === 1, "a ligação");
  // Tirar e prender de novo não repete a fala, e o número é o mesmo
  await cel[0]!.fazer("mural:desfazer", { alvo: "cartao", id: e02.cartaoId });
  await cel[0]!.fazer("mural:prender", { item: "E02" });
  await tv.ate((v) => v.arquivo.recados.length === 4, "abertura e 3 recados", 10_000);
  await espera(300);
  expect(antes).toBeGreaterThan(0);
  expect(tv.v.arquivo.recados.length).toBe(4);
  expect(tv.v.mural.cartoes.find((k) => k.item === "E02")!.numero).toBe(1);
  // Entre o fim de uma e o começo da outra: 30 s de jogo (1,2 s aqui)
  const d = tv.delegados;
  for (let i = 1; i < d.length; i++) expect(d[i]!.comecouEm - d[i - 1]!.terminaEm).toBeGreaterThanOrEqual(1200);
  expect(d.length).toBe(tv.v.arquivo.recados.filter((r) => r.como === "apareceu").length);
  // Só id opaco: nada que diga a pista ou a ordem do roteiro
  for (const x of d) expect(Object.keys(x).sort()).toEqual(["comecouEm", "expressao", "id", "terminaEm", "texto"]);
  [tv, ...cel].forEach((a) => a.desligar());
});
