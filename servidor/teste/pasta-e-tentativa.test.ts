// Regras v3, seção 3: pasta de revisão individual (2 de 3, trava 5 por prova nova) e segunda tentativa
// da acusação quando a equipe fica dividida. Caso teste-00: 1 capítulo, pasta com 3 perguntas, basta 2.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { VisaoCelular, VisaoTv } from "@caso-aberto/compartilhado";
import { esquema as t } from "../src/db/index.ts";
import { abrirSala, Aparelho, ateRodada1, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("pasta");
  // Acusação de 6 s, capítulo de 15 s.
  s = await subir(banco.cfg({ escalaTempo: 0.05 }));
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

const CERTA = { suspeito: "S2", arma: "A3", local: "L1" };
const ERRADA = { suspeito: "S1", arma: "A1", local: "L2" };
const OUTRA = { suspeito: "S3", arma: "A2", local: "L3" };

async function ateAcusacao(tv: Aparelho<VisaoTv>, cel: Aparelho<VisaoCelular>[]) {
  for (const c of cel) await c.fazer("rodada:pronto");
  await Promise.all([tv, ...cel].map((a) => a.ate((v) => v.partida.fase === "acusacao", "a acusação")));
}

test("pasta individual: aparece no capítulo, recusa prova nova, registra uma vez e entra na promoção", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  expect(ana.v.eu.revisao).toBeNull(); // antes do capítulo da pasta
  await ateRodada1(tv, cel);

  const pasta = ana.v.eu.revisao!;
  expect(pasta.perguntas.map((q) => q.id)).toEqual(["hora", "marta", "lia"]);
  expect(pasta).toMatchObject({ aberto: true, feito: false, faltam: [1, 2, 3] });
  expect(pasta.novas).toContain("E01"); // tudo do capítulo 1 é novo nele
  expect(Object.keys(pasta.perguntas[0]!).sort()).toEqual(["id", "pergunta"]); // nada do segredo
  expect(JSON.stringify(tv.v)).not.toContain("aceita");

  const registrar = (c: Aparelho<VisaoCelular>, respostas: Array<{ pergunta: string; provas: string[] }>) => c.pedir("revisao:registrar", { respostas });
  expect((await registrar(ana, [{ pergunta: "hora", provas: ["E01"] }, { pergunta: "marta", provas: ["E01"] }])).erro).toBe("prova_nova");
  expect((await registrar(ana, [{ pergunta: "hora", provas: ["E01"] }])).erro).toBe("respostas_poucas");
  expect((await registrar(ana, [{ pergunta: "hora", provas: ["E01"] }, { pergunta: "hora", provas: ["E02"] }])).erro).toBe("respostas_poucas");
  expect((await registrar(ana, [{ pergunta: "nada", provas: ["E01"] }, { pergunta: "hora", provas: ["E01"] }])).erro).toBe("pergunta_desconhecida");
  expect((await registrar(ana, [{ pergunta: "hora", provas: ["P99"] }, { pergunta: "marta", provas: ["E01"] }])).erro).toBe("item_indisponivel");

  // Tudo vai para o Arquivo ainda no capítulo (pista guardada tira da promoção); o Pronto de um sai de `faltam`.
  for (const c of cel) for (const p of c.v.eu.pistas) if (!p.compartilhada) await c.fazer("evidencia:compartilhar", { evidenciaId: p.id });
  await ana.fazer("rodada:pronto");
  await bia.ate((v) => !!v.eu.revisao && !v.eu.revisao.faltam.includes(1), "a Ana fora de faltam");
  for (const c of [bia, caio]) await c.fazer("rodada:pronto");
  await Promise.all([tv, ...cel].map((a) => a.ate((v) => v.partida.fase === "acusacao", "a acusação")));

  // Na acusação, o que veio antes dela já vale.
  expect(ana.v.eu.revisao).toMatchObject({ aberto: true, faltam: [], novas: [] });
  await ana.fazer("revisao:registrar", {
    respostas: [
      { pergunta: "hora", provas: ["E01"] },
      { pergunta: "marta", provas: ["E01", "P01"] },
      { pergunta: "lia", provas: ["E01", "P03"] },
    ],
  });
  expect((await registrar(ana, [{ pergunta: "hora", provas: ["E01"] }, { pergunta: "marta", provas: ["E01"] }])).erro).toBe("registro_feito");
  await ana.ate((v) => !!v.eu.revisao?.feito && !v.eu.revisao.aberto, "a pasta registrada");
  expect(ana.v.eu.revisao!.novas).toEqual([]);
  // A Bia registra 2 respostas, uma sem a pista que prova: 1 certa só, não vale.
  await bia.fazer("revisao:registrar", { respostas: [{ pergunta: "hora", provas: ["E01"] }, { pergunta: "marta", provas: ["E02"] }] });
  expect(caio.v.eu.revisao!.feito).toBe(false);
  expect(tv.v.mesas.some((m) => m.acusou)).toBe(false);

  for (const c of cel) await c.fazer("acusacao:marcar", { ...CERTA, provas: ["E01"] });
  for (const c of cel) await c.fazer("acusacao:confirmar");
  const fim = await tv.ate((v) => v.partida.fase === "revelacao" || v.partida.fase === "destaque", "a revelação");
  const pasta1 = fim.revelacao!.promovidos.filter((p) => p.objetivo === "revisao");
  expect(pasta1.map((p) => p.mesa)).toEqual([1]); // só a Ana; a Bia errou
  expect(fim.revelacao!.revisao).toBeNull(); // a pasta coletiva da TV ainda não existe
});

test("acusação dividida: segunda tentativa, uma vez só; quem lacrou começa da dela", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  await ateRodada1(tv, cel);
  await ateAcusacao(tv, cel);
  expect(tv.v.acusacao).toEqual({ tentativa: 1, dividida: false });

  await ana.fazer("acusacao:marcar", { ...CERTA, provas: ["E01"] });
  await bia.fazer("acusacao:marcar", ERRADA);
  await caio.fazer("acusacao:marcar", OUTRA);
  for (const c of cel) await c.fazer("acusacao:confirmar");

  await tv.ate((v) => v.acusacao?.tentativa === 2, "a segunda tentativa");
  expect(tv.v.partida.fase).toBe("acusacao");
  expect(tv.v.acusacao).toEqual({ tentativa: 2, dividida: true });
  expect(tv.avisos.some((a) => a.tipo === "acusacao_dividida")).toBe(true);
  await ana.ate((v) => v.acusacao?.tentativa === 2, "a segunda tentativa no celular");
  expect(ana.v.eu.acusacao).toMatchObject({ ...CERTA, provas: ["E01"], confirmada: false, lacrada: true });
  expect(tv.v.mesas.some((m) => m.acusou)).toBe(false);

  // A Bia e o Caio mudam; a Ana lacra de novo a mesma, sem marcar nada.
  await bia.fazer("acusacao:marcar", { suspeito: "S2", arma: "A3", local: "L1" });
  await bia.fazer("acusacao:confirmar");
  expect((await bia.pedir("acusacao:marcar", ERRADA)).erro).toBe("acusacao_lacrada");
  await ana.fazer("acusacao:confirmar");
  await caio.fazer("acusacao:marcar", { ...CERTA });
  await caio.fazer("acusacao:confirmar");

  const fim = await tv.ate((v) => v.partida.fase === "revelacao" || v.partida.fase === "destaque", "a revelação");
  expect(fim.acusacao).toBeNull();
  expect(fim.revelacao!.casoResolvido).toBe(true);
  expect(fim.revelacao!.acertaram).toEqual([1, 2, 3]);
  const linhas = await s.db
    .select({ tentativa: t.acusacao.tentativa })
    .from(t.acusacao)
    .innerJoin(t.partida, eq(t.partida.id, t.acusacao.partidaId))
    .where(eq(t.partida.codigo, codigo));
  expect(linhas.map((l) => l.tentativa).sort()).toEqual([1, 1, 1, 2, 2, 2]);
});

test("com maioria na primeira, não há segunda tentativa", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  await ateAcusacao(tv, cel);
  await cel[0]!.fazer("acusacao:marcar", ERRADA);
  for (const c of cel.slice(1)) await c.fazer("acusacao:marcar", CERTA);
  for (const c of cel) await c.fazer("acusacao:confirmar");
  const fim = await tv.ate((v) => v.partida.fase === "revelacao" || v.partida.fase === "destaque", "a revelação");
  expect(fim.revelacao!.acertaram).toEqual([2, 3]);
  expect(tv.avisos.some((a) => a.tipo === "acusacao_dividida")).toBe(false);
});
