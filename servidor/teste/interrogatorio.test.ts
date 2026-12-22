// Capítulo do tipo "interrogatorio" (regras v3, linhas 34 e 42): a vez roda pelas mesas, cada uma escolhe
// uma pergunta a um suspeito, a resposta toca e vai para o Arquivo. 6 por caso.
// Caso de teste: teste-00 com 2 capítulos; o 2º é um interrogatório com 8 perguntas inventadas.
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { casoSchema, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { Aparelho, ateRodada1, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let casos: string;
let s: Servidor;
let base: any;
const ID = "teste-interrogatorio";

/** teste-00 com o capítulo 2 virando interrogatório. Também serve de caso de ensaio para as telas. */
function comInterrogatorio(caso: any, id: string, quantas = 8) {
  const c = structuredClone(caso);
  c.id = id;
  c.rodadas = [
    { numero: 1, titulo: "EXEMPLO · Capítulo 1", tipo: "investigacao" },
    { numero: 2, titulo: "EXEMPLO · Interrogatório", tipo: "interrogatorio" },
  ];
  c.duracoes_s = { ...c.duracoes_s, rodadas: [300, "sem_limite"] };
  c.perguntas = Array.from({ length: quantas }, (_, i) => ({
    id: `Q${i + 1}`,
    suspeito: c.suspeitos[i % c.suspeitos.length].id,
    rodada: 2,
    pergunta: `EXEMPLO-PERGUNTA-Q${i + 1}`,
    resposta: `EXEMPLO-RESPOSTA-Q${i + 1}`,
    duracao_s: 30, // 1,5 s com a escala
  }));
  return c;
}

beforeAll(async () => {
  banco = await bancoDeTeste("interrogatorio");
  casos = await mkdtemp(path.join(tmpdir(), "casos-interrogatorio-"));
  const destino = path.join(casos, ID);
  await cp(path.join(banco.cfg().casosDir, "teste-00"), destino, { recursive: true });
  const arquivo = path.join(destino, "jogo", "caso.json");
  base = JSON.parse(await readFile(arquivo, "utf8"));
  await writeFile(arquivo, JSON.stringify(comInterrogatorio(base, ID)));
  for (const nome of ["distribuicao.json", "segredo.json"]) {
    const f = path.join(destino, "jogo", nome);
    const d = JSON.parse(await readFile(f, "utf8"));
    d.caso = ID;
    await writeFile(f, JSON.stringify(d));
  }
  s = await subir(cfg());
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
  if (casos) await rm(casos, { recursive: true, force: true });
});

const cfg = () => banco.cfg({ escalaTempo: 0.05, casosDir: casos, casoPadrao: ID });

async function sala() {
  const tv = await new Aparelho<VisaoTv>(s.porta).ligar();
  const { codigo } = await tv.fazer("tv:criar_partida", { casoId: ID, regras: "v2" });
  const cel: Aparelho<VisaoCelular>[] = [];
  for (const nome of ["Ana", "Bia", "Caio"]) {
    const c = await new Aparelho<VisaoCelular>(s.porta, nome).ligar();
    await c.fazer("sala:entrar", { codigo, apelido: nome, avatar: "lupa" });
    await c.ate((v) => !!v.eu, "o primeiro estado");
    cel.push(c);
  }
  await ateRodada1(tv, cel);
  expect(tv.v.interrogatorio).toBeNull();
  for (const c of cel) await c.fazer("rodada:pronto");
  await Promise.all([tv, ...cel].map((a) => a.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === 2, "o capítulo 2", 15_000)));
  return { tv, cel: cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>] };
}

/** Escolhe e espera a resposta acabar e a vez passar. */
async function perguntar(tv: Aparelho<VisaoTv>, quem: Aparelho<VisaoCelular>, id: string) {
  const antes = tv.v.interrogatorio!.feitas;
  await quem.fazer("pergunta:escolher", { perguntaId: id });
  await tv.ate((v) => v.interrogatorio!.feitas === antes + 1 && v.interrogatorio!.respondendo === null, `a resposta de ${id}`);
}

const vazou = (a: Aparelho, texto: string) => a.recebido.some((r) => r.texto.includes(texto));

test("o carregador aceita as perguntas e recusa o que quebra a regra", () => {
  const ok = casoSchema.safeParse(comInterrogatorio(base, "x"));
  expect(ok.success, JSON.stringify(ok.error?.issues)).toBe(true);
  const erros = (muda: (c: any) => void) => {
    const c = comInterrogatorio(base, "x");
    muda(c);
    const r = casoSchema.safeParse(c);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };
  expect(erros((c) => (c.perguntas[0].suspeito = "S99"))).toContainEqual(expect.stringContaining("não existe"));
  expect(erros((c) => (c.perguntas[0].rodada = 1))).toContainEqual(expect.stringContaining("interrogatorio"));
  expect(erros((c) => (c.perguntas[1].id = "Q1"))).toContainEqual(expect.stringContaining("repetida"));
  expect(erros((c) => (c.perguntas[0].audio = "../fora.mp3"))).not.toEqual([]);
});

test("vez, recusas, resposta no Arquivo, passar, reinício e o limite de 6", async () => {
  const { tv, cel } = await sala();
  const [ana, bia, caio] = cel;
  const todos = [tv, ...cel];

  expect(tv.v.interrogatorio).toMatchObject({ total: 6, feitas: 0, vezMesa: 1, respondendo: null, passar: { mesas: [], precisa: 2 } });
  expect(tv.v.interrogatorio!.perguntas).toHaveLength(8);
  expect(tv.v.interrogatorio!.perguntas[0]).toEqual({ id: "Q1", suspeito: base.suspeitos[0].id, pergunta: "EXEMPLO-PERGUNTA-Q1", feita: false });
  expect(ana.v.interrogatorio).toEqual(tv.v.interrogatorio);
  expect(tv.v.arquivo.depoimentos).toEqual([]);

  // Recusas
  expect((await bia.pedir("pergunta:escolher", { perguntaId: "Q1" })).erro).toBe("nao_e_sua_vez");
  expect((await ana.pedir("pergunta:escolher", { perguntaId: "Q99" })).erro).toBe("pergunta_desconhecida");

  // A Ana pergunta: o suspeito responde na TV; nada novo enquanto isso.
  await ana.fazer("pergunta:escolher", { perguntaId: "Q1" });
  const r = await tv.ate((v) => !!v.interrogatorio?.respondendo, "a resposta");
  expect(r.interrogatorio!.respondendo).toMatchObject({ perguntaId: "Q1", porMesa: 1, resposta: "EXEMPLO-RESPOSTA-Q1", pergunta: "EXEMPLO-PERGUNTA-Q1" });
  expect(r.interrogatorio!.respondendo!.ate).toBeGreaterThan(Date.now() - 2000);
  expect((await ana.pedir("pergunta:escolher", { perguntaId: "Q2" })).erro).toBe("respondendo");
  expect((await bia.pedir("pergunta:passar", {})).erro).toBe("respondendo");

  // Acabou: vai para o Arquivo e a vez segue.
  const depois = await tv.ate((v) => v.interrogatorio!.respondendo === null && v.interrogatorio!.vezMesa === 2, "a vez da Bia");
  expect(depois.arquivo.depoimentos).toEqual([
    { perguntaId: "Q1", ordem: 1, capitulo: 2, suspeito: base.suspeitos[0].id, pergunta: "EXEMPLO-PERGUNTA-Q1", resposta: "EXEMPLO-RESPOSTA-Q1", porMesa: 1 },
  ]);
  expect(depois.interrogatorio!.perguntas.find((q) => q.id === "Q1")!.feita).toBe(true);
  expect(tv.avisos.map((a) => a.tipo)).toEqual(expect.arrayContaining(["pergunta_escolhida", "pergunta_respondida", "pergunta_vez"]));
  expect((await bia.pedir("pergunta:escolher", { perguntaId: "Q1" })).erro).toBe("pergunta_feita");
  // O depoimento vai ao mural como a lembrança; pergunta sem resposta, não.
  await ana.fazer("mural:prender", { item: "Q1" });
  await tv.ate((v) => v.mural.cartoes.some((k) => k.item === "Q1" && k.titulo === "EXEMPLO-PERGUNTA-Q1"), "o depoimento no mural");
  expect((await ana.pedir("mural:prender", { item: "Q2" })).erro).toBe("item_indisponivel");

  // Quem está na vez passa na hora; dos outros, mais da metade dos outros (2 de 2).
  await bia.fazer("pergunta:passar", {});
  await tv.ate((v) => v.interrogatorio!.vezMesa === 3, "a vez do Caio");
  await ana.fazer("pergunta:passar", {});
  await tv.ate((v) => v.interrogatorio!.passar.mesas.length === 1, "um voto para passar");
  expect(tv.avisos.some((a) => a.tipo === "pergunta_votou" && a.mesa === 1)).toBe(true);
  await bia.fazer("pergunta:passar", {});
  await tv.ate((v) => v.interrogatorio!.vezMesa === 1 && v.interrogatorio!.passar.mesas.length === 0, "a vez da Ana de novo");

  await perguntar(tv, ana, "Q2");
  // Reinício com a resposta tocando: a pergunta continua feita, a resposta fecha uma vez só, a vez segue.
  await bia.fazer("pergunta:escolher", { perguntaId: "Q3" });
  await s.parar();
  s = await subir(cfg());
  for (const x of todos) await x.ligar(s.porta);
  await tv.ate((v) => v.relogio.pausa === "nao" && v.mesas.every((m) => m.comSinal), "a volta depois do reinício");
  const volta = await tv.ate((v) => v.interrogatorio!.respondendo === null && v.interrogatorio!.vezMesa === 3, "a vez do Caio depois do reinício");
  expect(volta.interrogatorio!.feitas).toBe(3);
  expect(volta.arquivo.depoimentos!.map((d) => [d.perguntaId, d.ordem, d.porMesa])).toEqual([
    ["Q1", 1, 1],
    ["Q2", 2, 1],
    ["Q3", 3, 2],
  ]);

  await perguntar(tv, caio, "Q4");
  await perguntar(tv, ana, "Q5");
  await perguntar(tv, bia, "Q6");
  await tv.ate((v) => v.interrogatorio!.vezMesa === 3, "a vez do Caio");
  expect(tv.v.interrogatorio!.feitas).toBe(6);
  expect((await caio.pedir("pergunta:escolher", { perguntaId: "Q7" })).erro).toBe("perguntas_acabaram");

  // As respostas que ninguém escolheu nunca saíram do servidor.
  for (const a of todos) for (const q of ["Q7", "Q8"]) expect(vazou(a, `EXEMPLO-RESPOSTA-${q}`)).toBe(false);

  for (const c of cel) await c.fazer("rodada:pronto");
  const fim = await tv.ate((v) => v.partida.fase === "acusacao", "a acusação");
  expect(fim.interrogatorio).toBeNull();
  expect(fim.arquivo.depoimentos).toHaveLength(6);
  expect((await ana.pedir("pergunta:escolher", { perguntaId: "Q7" })).erro).toBe("fase_errada");
  // Na pasta, depoimento sozinho não sustenta resposta (como lembrança); a acusação só conta pistas E/P.
  const so = (provas: string[]) => ["hora", "marta", "lia"].map((pergunta) => ({ pergunta, provas }));
  expect((await ana.pedir("revisao:registrar", { respostas: so(["Q1", "Q2"]) })).erro).toBe("so_lembranca");
  await ana.fazer("revisao:registrar", { respostas: so(["Q1", "E01"]) });
});

test("todos prontos antes das 6: espera a resposta acabar e fecha o capítulo", async () => {
  const { tv, cel } = await sala();
  const [ana] = cel;
  await ana.fazer("pergunta:escolher", { perguntaId: "Q2" });
  for (const c of cel) await c.fazer("rodada:pronto");
  // A resposta não é cortada: o capítulo só fecha quando ela acaba.
  expect(tv.v.partida.fase).toBe("rodada");
  const fim = await tv.ate((v) => v.partida.fase === "acusacao", "a acusação");
  expect(fim.arquivo.depoimentos!.map((d) => d.perguntaId)).toEqual(["Q2"]);
  for (const a of [tv, ...cel]) expect(vazou(a, "EXEMPLO-RESPOSTA-Q1")).toBe(false);
});
