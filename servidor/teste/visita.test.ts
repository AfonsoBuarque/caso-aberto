// Capítulo de visita (regras v3, seção 2): vez, prova que ajuda e que não ajuda, dica, contestação,
// volta depois de reiniciar o servidor e nenhum vazamento do que abre ou corrige cada lembrança.
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { VisaoCelular, VisaoTv } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let casos: string;
let s: Servidor;
const cfg = () => banco.cfg({ escalaTempo: 0.1, casosDir: casos, casoPadrao: "teste-visita" }); // lembrar: 0,3 s

const M01 = {
  id: "M01",
  titulo: "EXEMPLO · A noite do jantar",
  comeco: "EXEMPLO. Eu lembro de um prato quebrado, mas não sei em que cômodo.",
  completa: "EXEMPLO-COMPLETA-M01. Foi na estufa, eu ouvi o barulho da cerâmica.",
  abre: ["E01"],
  dicas: ["EXEMPLO-DICA1-M01. Olhem o laudo.", "EXEMPLO-DICA2-M01. Cerâmica, na estufa."],
  correcao: { com: ["E02"], texto: "EXEMPLO-CORRECAO-M01. Não, era o corredor ao lado da estufa." },
};
const M02 = {
  id: "M02",
  titulo: "EXEMPLO · O sapato",
  comeco: "EXEMPLO. Tinha terra em algum lugar, eu acho.",
  completa: "EXEMPLO-COMPLETA-M02. Terra no sapato, igual à do chão.",
  abre: ["E03"],
  dicas: ["EXEMPLO-DICA1-M02. O chão conta coisas.", "EXEMPLO-DICA2-M02. Terra no sapato."],
};

beforeAll(async () => {
  banco = await bancoDeTeste("visita");
  casos = await mkdtemp(path.join(tmpdir(), "casos-visita-"));
  const destino = path.join(casos, "teste-visita");
  await cp(path.join(banco.cfg().casosDir, "teste-00"), destino, { recursive: true });
  const arquivo = path.join(destino, "jogo", "caso.json");
  const caso = JSON.parse(await readFile(arquivo, "utf8"));
  caso.id = "teste-visita";
  caso.duracoes_s = { abertura: "sem_limite", rodadas: ["sem_limite", "sem_limite"], acusacao: 120, revelacao: "sem_limite" };
  caso.rodadas.push({
    numero: 2,
    titulo: "EXEMPLO · A visita",
    tipo: "visita",
    anterior: "EXEMPLO. Vocês leram a cena; agora alguém precisa lembrar.",
    visita: {
      pessoa: { nome: "Seu Jorge (exemplo)", papel: "jardineiro" },
      lugar: { nome: "Sala de visitas (exemplo)" },
      selo: "contada em 2026 sobre 1998",
      chegada: "EXEMPLO. Bom dia. Não sei se consigo ajudar.",
      despedida: "EXEMPLO. Obrigado por me ouvirem.",
      nao_ajuda: ["EXEMPLO-NADA-1. Isso não me traz nada.", "EXEMPLO-NADA-2. Não lembro disso."],
      nao_desmente: ["EXEMPLO-ASSIM. É assim que eu lembro."],
      lembrancas: [M01, M02],
    },
  });
  await writeFile(arquivo, JSON.stringify(caso));
  s = await subir(cfg());
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
  if (casos) await rm(casos, { recursive: true, force: true });
});

test("visita do começo ao fim, com reinício no meio e sem vazar o gabarito", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  const todos = [tv, ...cel];
  const fala = (v: VisaoTv) => v.visita?.fala?.texto ?? "";
  const lembranca = (v: VisaoTv, id: string) => v.visita!.lembrancas.find((m) => m.id === id)!;

  await ana.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase === "abertura", "a abertura");
  for (const c of cel) await c.fazer("rodada:pronto");
  await tv.ate((v) => v.partida.rodada === 1, "o capítulo 1");
  expect(tv.v.visita).toBeNull();
  for (const c of cel) await c.fazer("rodada:pronto");
  await tv.ate((v) => v.partida.rodada === 2 && !!v.visita, "a visita");
  expect(tv.v.partida.fase).toBe("rodada");
  expect(tv.v.caso.rodadas.at(-1)).toMatchObject({ numero: 2, tipo: "visita" });
  expect(tv.v.visita).toMatchObject({ vezMesa: 1, fala: { id: "chegada" }, despedida: null, contestacao: { restam: 3, proposta: null } });
  expect(tv.v.visita!.lembrancas.map((m) => m.estado)).toEqual(["fechada", "fechada"]);
  expect(tv.v.relogio.semLimite).toBe(true);

  // Vez e "Pronto" antes da hora
  expect((await bia.pedir("visita:mostrar", { lembrancaId: "M01", item: "E01", motivo: "lugar" })).erro).toBe("nao_e_sua_vez");
  expect((await ana.pedir("rodada:pronto")).erro).toBe("visita_aberta");

  // Prova que não ajuda: resposta normal, a pessoa lembra 3 s, fala neutra, a vez passa
  const r = await ana.pedir("visita:mostrar", { lembrancaId: "M01", item: "E02", motivo: "hora" });
  expect(r).toMatchObject({ ok: true });
  expect(r.erro).toBeUndefined();
  expect((await bia.pedir("visita:passar", {})).erro).toBe("lembrando");
  await tv.ate((v) => v.visita!.lembrandoAte !== null && v.visita!.fala === null, "a pessoa lembrando");
  await tv.ate((v) => v.visita!.vezMesa === 2 && v.visita!.fala !== null, "a resposta");
  expect(fala(tv.v)).toContain("EXEMPLO-NADA-1");
  expect(lembranca(tv.v, "M01")).toMatchObject({ estado: "fechada", tentadas: ["E02"] });
  expect(tv.v.visita!.mostrada).toMatchObject({ item: "E02", porMesa: 1, motivo: "hora" });

  // Repetir prova não vale; a certa abre a lembrança, que vai para o Arquivo
  expect((await bia.pedir("visita:mostrar", { lembrancaId: "M01", item: "E02", motivo: "hora" })).erro).toBe("prova_repetida");
  await bia.fazer("visita:mostrar", { lembrancaId: "M01", item: "E01", motivo: "objeto" });
  await tv.ate((v) => lembranca(v, "M01").estado === "aberta" && v.visita!.vezMesa === 3, "a lembrança aberta");
  expect(lembranca(tv.v, "M01").versoes).toEqual([{ texto: M01.completa, prova: "E01" }]);
  expect(fala(tv.v)).toContain("EXEMPLO-COMPLETA-M01");
  expect(tv.v.arquivo.lembrancas).toMatchObject([{ id: "M01", rodada: 2, selo: "contada em 2026 sobre 1998", pessoa: "Seu Jorge (exemplo)" }]);
  await ana.fazer("mural:prender", { item: "M01" });
  await tv.ate((v) => v.mural.cartoes.some((k) => k.item === "M01" && k.titulo === M01.titulo), "a lembrança no mural");

  // Reinício do servidor no meio da visita: tudo volta igual
  await s.parar();
  s = await subir(cfg());
  for (const x of todos) await x.ligar(s.porta);
  await tv.ate((v) => v.relogio.pausa === "nao" && v.mesas.every((m) => m.comSinal), "a volta depois do reinício");
  expect(tv.v.visita).toMatchObject({ vezMesa: 3 });
  // Celular da vez cai: a TV sabe desde quando e quando a vez passa sozinha (2 min; 12 s aqui).
  expect(tv.v.visita!.vezSemSinal).toBeNull();
  caio.desligar();
  const caiu = await tv.ate((v) => !!v.visita!.vezSemSinal, "a vez sem sinal");
  const { desde, passaEm } = caiu.visita!.vezSemSinal!;
  expect(passaEm! - desde!).toBe(12_000);
  await caio.ligar(s.porta);
  await tv.ate((v) => v.visita!.vezSemSinal === null && v.visita!.vezMesa === 3, "a vez com sinal de novo");
  expect(lembranca(tv.v, "M01").estado).toBe("aberta");
  expect(lembranca(tv.v, "M01").versoes).toHaveLength(1);

  // Os outros passam a vez de quem emperrou (mais da metade dos outros: 2 de 2)
  await ana.fazer("visita:passar", {});
  await tv.ate((v) => v.visita!.passar.mesas.length === 1 && v.visita!.passar.precisa === 2, "um voto para passar");
  await bia.fazer("visita:passar", {});
  await tv.ate((v) => v.visita!.vezMesa === 1, "a vez passada");

  // Três provas diferentes que não ajudam liberam a dica. A pessoal mostrada vai para o Arquivo.
  const minha = ana.v.eu.pistas[0]!.id;
  await ana.fazer("visita:mostrar", { lembrancaId: "M02", item: minha, motivo: "pessoa" });
  await tv.ate((v) => v.visita!.vezMesa === 2, "a vez da Bia");
  expect(tv.v.arquivo.pistas.map((p) => p.id)).toContain(minha);
  await bia.fazer("visita:mostrar", { lembrancaId: "M02", item: "E01", motivo: "objeto" });
  await tv.ate((v) => v.visita!.vezMesa === 3, "a vez do Caio");
  expect(lembranca(tv.v, "M02").dica.liberada).toBe(false);
  expect((await ana.pedir("visita:pedir_dica", { lembrancaId: "M02" })).erro).toBe("dica_fechada");
  await caio.fazer("visita:mostrar", { lembrancaId: "M02", item: "E02", motivo: "lugar" });
  await tv.ate((v) => v.visita!.vezMesa === 1 && lembranca(v, "M02").dica.liberada, "a dica liberada");
  expect(fala(tv.v)).toContain("EXEMPLO-NADA"); // as neutras giram

  // Dica: metade dos presentes (2 de 3). A segunda abre a versão curta.
  for (const n of [1, 2]) {
    await ana.fazer("visita:pedir_dica", { lembrancaId: "M02" });
    await tv.ate((v) => lembranca(v, "M02").dica.mesas.length === 1 && lembranca(v, "M02").dica.precisa === 2, "um voto de dica");
    await caio.fazer("visita:pedir_dica", { lembrancaId: "M02" });
    await tv.ate((v) => lembranca(v, "M02").dica.usadas === n && v.visita!.fala !== null, `a dica ${n}`);
    expect(fala(tv.v)).toContain(`EXEMPLO-DICA${n}-M02`);
  }
  expect(lembranca(tv.v, "M02")).toMatchObject({ estado: "aberta", versoes: [{ texto: M02.dicas[1], prova: null }] });
  expect(tv.v.visita!.vezMesa).toBe(1); // dica não gasta a vez
  expect(tv.v.visita!.despedida).toBe("EXEMPLO. Obrigado por me ouvirem.");

  // Contestação: a proposta cai sem votos; a que não desmente gasta uma; a certa corrige
  expect((await bia.pedir("visita:propor_contestacao", { lembrancaId: "M02", item: "E09" })).erro).toBe("prova_indisponivel");
  await bia.fazer("visita:propor_contestacao", { lembrancaId: "M01", item: "E03" });
  await tv.ate((v) => v.visita!.contestacao.proposta?.mesas.length === 1, "a proposta");
  await bia.fazer("visita:votar_contestacao", { quero: false });
  await tv.ate((v) => v.visita!.contestacao.proposta === null, "a proposta caída");
  await bia.fazer("visita:propor_contestacao", { lembrancaId: "M01", item: "E03" });
  await caio.fazer("visita:votar_contestacao", {});
  await tv.ate((v) => v.visita!.contestacao.restam === 2 && v.visita!.fala !== null && v.visita!.lembrandoAte === null, "a contestação que não desmente");
  expect(fala(tv.v)).toContain("EXEMPLO-ASSIM");
  expect(lembranca(tv.v, "M01").versoes).toHaveLength(1);
  await ana.fazer("visita:propor_contestacao", { lembrancaId: "M01", item: "E02" });
  await bia.fazer("visita:votar_contestacao", {});
  await tv.ate((v) => lembranca(v, "M01").versoes.length === 2 && v.visita!.lembrandoAte === null, "a memória corrigida");
  expect(lembranca(tv.v, "M01").versoes[1]).toEqual({ texto: M01.correcao.texto, prova: "E02" });
  expect(tv.v.arquivo.lembrancas.find((m) => m.id === "M01")!.versoes).toHaveLength(2);

  // Tudo aberto: o "Pronto" vale e o capítulo acaba
  for (const c of cel) await c.fazer("rodada:pronto");
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação");
  expect(tv.v.visita).toBeNull();
  expect(tv.v.arquivo.lembrancas).toHaveLength(2);

  // Nada do gabarito da visita passou por nenhuma tela antes da hora
  for (const x of todos) {
    for (const m of x.recebido) expect(m.texto).not.toMatch(/"(abre|correcao|resultado|completa)"/);
    const antes = (texto: string) => x.recebido.findIndex((m) => m.texto.includes(texto));
    const corrigiu = x.recebido.findIndex((m) => m.evento === "estado" && /"versoes":\[\{[^\]]*\},\{"texto":"EXEMPLO-CORRECAO-M01/.test(m.texto));
    expect(antes("EXEMPLO-CORRECAO-M01")).toBeGreaterThanOrEqual(corrigiu);
    expect(antes("EXEMPLO-COMPLETA-M02")).toBe(-1); // abriu pela dica: o texto completo nunca saiu
  }
  todos.forEach((x) => x.desligar());
}, 60_000);
