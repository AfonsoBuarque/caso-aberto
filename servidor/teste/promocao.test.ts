// Promoção (regras v3, seção 4; provisória: opção B e 6 travas). O primeiro registro certo que cumpre
// as travas, pela ordem do servidor, abre uma janela de PROMOCAO.janelaS; quem também acerta nela é
// promovido junto. Registro errado não conta. Nada disso aparece antes da revelação.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { PROMOCAO, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { esquema as t } from "../src/db/index.ts";
import { promovidos, type Registro } from "../src/jogo/promocao.ts";
import { finalDoCaso } from "../src/jogo/revelacao.ts";
import { abrirSala, Aparelho, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("promocao");
  s = await subir(banco.cfg({ escalaTempo: 0.04 })); // acusação de 4,8 s: folga para máquina carregada
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

const CERTA = { suspeito: "S2", arma: "A3", local: "L1" };
const ERRADA = { suspeito: "S1", arma: "A1", local: "L2" };

test("conta pura: janela de 12 s, travas, errado não conta, final parcial sem promoção", () => {
  expect(PROMOCAO.janelaS).toBe(12);
  const r = (objetivo: Registro["objetivo"], detetiveId: string, ordem: number, s: number, certo = true, concorre = true): Registro => ({
    objetivo,
    detetiveId,
    ordem,
    em: new Date(s * 1000),
    certo,
    concorre,
  });
  const lista = [
    r("acusacao", "duda", 1, 0, false), // errado e primeiro: não abre a janela
    r("acusacao", "eva", 2, 1, true, false), // certo, mas sem prova ou com pista guardada
    r("acusacao", "bia", 3, 2), // abre a janela às 2 s
    r("acusacao", "caio", 4, 14), // 12 s depois: entra
    r("acusacao", "ana", 5, 14.5), // fora da janela
    r("revisao", "ana", 6, 100),
    r("revisao", "bia", 7, 105),
  ];
  expect(promovidos(lista, true).map((x) => `${x.objetivo}:${x.detetiveId}`)).toEqual(["acusacao:bia", "acusacao:caio", "revisao:ana", "revisao:bia"]);
  expect(promovidos(lista, false)).toEqual([]);
  expect(promovidos([r("acusacao", "duda", 1, 0, false)], true)).toEqual([]);
  // A ordem do servidor decide o primeiro, mesmo que a hora gravada seja igual.
  expect(promovidos([r("acusacao", "x", 2, 5), r("acusacao", "y", 1, 5)], true, 0).map((x) => x.detetiveId)).toEqual(["y", "x"]);

  expect(finalDoCaso(true, null)).toBe("resolvido");
  expect(finalDoCaso(false, null)).toBe("nenhum");
  expect(finalDoCaso(true, true)).toBe("resolvido");
  expect(finalDoCaso(false, true)).toBe("so_inocentado");
  expect(finalDoCaso(true, false)).toBe("so_culpado");
  expect(finalDoCaso(false, false)).toBe("nenhum");
});

async function ateAcusacao(tv: Aparelho<VisaoTv>, cel: Aparelho<VisaoCelular>[]) {
  await cel[0]!.fazer("sala:comecar");
  while (true) {
    const v = await tv.ate((x) => x.partida.fase === "rodada" || x.partida.fase === "acusacao", "um capítulo ou a acusação");
    if (v.partida.fase === "acusacao") break;
    const n = v.partida.rodada;
    for (const c of cel) await c.fazer("rodada:pronto");
    await tv.ate((x) => x.partida.fase !== "rodada" || x.partida.rodada !== n, "o capítulo seguinte");
  }
  await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "acusacao", "a acusação")));
}

const compartilharTudo = async (c: Aparelho<VisaoCelular>) => {
  for (const p of c.v.eu.pistas) if (!p.compartilhada) await c.fazer("evidencia:compartilhar", { evidenciaId: p.id });
};

test("lacres juntos têm números diferentes; travas e janela decidem quem é promovido", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda", "Eva"]);
  const [ana, bia, caio, duda, eva] = cel as [any, any, any, any, any];
  await ateAcusacao(tv, cel);
  for (const c of [ana, bia, duda, eva]) await compartilharTudo(c); // o Caio guarda as dele
  await Promise.all(cel.map((c) => c.ate((v: VisaoCelular) => c === caio || v.eu.pistas.every((p) => p.compartilhada), "as pistas compartilhadas")));
  const prova = "E01"; // comum e listada em revelacao.provas: sustenta a acusação

  // Prova anexada: só o que o detetive pode ver.
  expect((await ana.pedir("acusacao:marcar", { provas: ["NAO-EXISTE"] })).erro).toBe("item_indisponivel");
  await ana.fazer("acusacao:marcar", { ...CERTA, provas: [prova, prova] });
  await ana.ate((v: VisaoCelular) => v.eu.acusacao.provas.length === 1, "a prova anexada");
  await bia.fazer("acusacao:marcar", { ...CERTA, provas: [prova] });
  await caio.fazer("acusacao:marcar", { ...CERTA, provas: [prova] }); // certo, mas com pista guardada
  await duda.fazer("acusacao:marcar", { ...ERRADA, provas: [prova] });
  await eva.fazer("acusacao:marcar", { ...CERTA, provas: ["E02"] }); // certo, mas a prova não sustenta a acusação

  // A Duda (errada), o Caio e a Eva lacram primeiro; a Ana e a Bia, juntas.
  for (const c of [duda, caio, eva]) await c.fazer("acusacao:confirmar");
  const juntos = await Promise.all([ana, bia].map((c) => c.pedir("acusacao:confirmar")));
  expect(juntos.every((r) => r.ok)).toBe(true);

  await tv.ate((v) => v.partida.fase === "revelacao", "a revelação");
  const linhas = await s.db.select().from(t.acusacao).innerJoin(t.detetive, eq(t.detetive.id, t.acusacao.detetiveId)).innerJoin(t.partida, eq(t.partida.id, t.acusacao.partidaId)).where(eq(t.partida.codigo, codigo));
  const de = Object.fromEntries(linhas.map((l) => [l.detetive.apelido, l.acusacao]));
  expect([de.Duda!.ordem, de.Caio!.ordem, de.Eva!.ordem]).toEqual([1, 2, 3]);
  expect([de.Ana!.ordem, de.Bia!.ordem].sort()).toEqual([4, 5]); // nunca empata
  expect(de.Caio!.pistasGuardadas).toBeGreaterThan(0);
  expect(de.Ana!.pistasGuardadas).toBe(0);
  for (const l of linhas) expect(l.acusacao.confirmadaEm).toBeInstanceOf(Date); // hora do servidor

  const r = tv.v.revelacao!;
  expect(r.final).toBe("resolvido");
  expect(r.casoResolvido).toBe(true);
  expect(r.revisao).toBeNull();
  expect(r.acusacao).toEqual({ achado: true, quem: "S2", arma: "A3", local: "L1" });
  expect(r.acertaram).toEqual([1, 2, 3, 5]);
  // A Ana e a Bia lacraram juntas, dentro da janela: as duas são promovidas, na ordem do servidor.
  expect(r.promovidos.map((p) => [p.objetivo, p.apelido])).toEqual(
    [de.Ana!, de.Bia!].sort((a, b) => a.ordem! - b.ordem!).map((a) => ["acusacao", a === de.Ana ? "Ana" : "Bia"]),
  );
  expect(r.promovidos.map((p) => p.ordem)).toEqual([4, 5]);

  // Antes da revelação, nenhuma tela recebeu ordem, hora do lacre, pistas guardadas ou promovido.
  for (const ap of [tv, ...cel]) {
    const fim = ap.recebido.findIndex((m) => m.fase === "revelacao");
    expect(fim).toBeGreaterThan(0);
    for (const m of ap.recebido.slice(0, fim))
      for (const x of ['"promovidos"', '"ordem"', '"acertaram"', "confirmadaEm", "confirmada_em", "pistasGuardadas", "pistas_guardadas"]) expect(m.texto).not.toContain(x);
  }
  // A TV nunca vê as provas anexadas nem a acusação de ninguém antes da revelação.
  for (const m of tv.recebido.slice(0, tv.recebido.findIndex((x) => x.fase === "revelacao"))) expect(m.texto).not.toContain('"provas":["');
  [tv, ...cel].forEach((x) => x.desligar());
}, 30_000);

test("final sem maioria: ninguém é promovido", async () => {
  const { tv, cel } = await abrirSala(s, ["Fred", "Gil", "Hugo"]);
  const [fred, gil, hugo] = cel as [any, any, any];
  await ateAcusacao(tv, cel);
  for (const c of cel) await compartilharTudo(c);
  const prova = "E01";
  await fred.fazer("acusacao:marcar", { ...CERTA, provas: [prova] });
  for (const c of [gil, hugo]) await c.fazer("acusacao:marcar", { ...ERRADA, provas: [prova] });
  for (const c of [fred, gil, hugo]) await c.fazer("acusacao:confirmar");
  await tv.ate((v) => v.partida.fase === "revelacao", "a revelação");
  const r = tv.v.revelacao!;
  expect(r.final).toBe("nenhum");
  expect(r.acertaram).toEqual([1]);
  expect(r.promovidos).toEqual([]);
  [tv, ...cel].forEach((x) => x.desligar());
}, 30_000);
