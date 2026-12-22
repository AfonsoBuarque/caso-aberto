// Capítulo do tipo "aparelho" (regras v3, seção 1): o conteúdo fica trancado até a senha certa,
// até a dica a mais do que há, ou até o capítulo acabar. Caso de teste: teste-00 com 2 capítulos;
// o 2º tem um aparelho com E03 (comum) e P07 (pessoal da Ana) dentro. Senha: 4321.
import { eq } from "drizzle-orm";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { casoSchema, segredoSchema, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { esquema as t } from "../src/db/index.ts";
import { Aparelho, ateRodada1, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let casos: string;
let s: Servidor;
let base: any;
let segredoBase: any;

function comAparelho(caso: any, id: string, capitulo2: number | "sem_limite") {
  const c = structuredClone(caso);
  c.id = id;
  c.rodadas = [
    { numero: 1, titulo: "EXEMPLO · Capítulo 1", tipo: "investigacao" },
    {
      numero: 2,
      titulo: "EXEMPLO · Capítulo 2",
      tipo: "aparelho",
      aparelho: { nome: "Celular (exemplo)", tela: "EXEMPLO. Digite a senha.", dicas: ["EXEMPLO-DICA-1."], conteudo: ["E03", "P07"] },
    },
  ];
  c.evidencias.E03.rodada = 2;
  c.evidencias.P07.rodada = 2;
  c.duracoes_s = { ...c.duracoes_s, rodadas: [300, capitulo2] };
  return c;
}

async function montar(id: string, capitulo2: number | "sem_limite") {
  const destino = path.join(casos, id);
  await cp(path.join(banco.cfg().casosDir, "teste-00"), destino, { recursive: true });
  const arquivo = path.join(destino, "jogo", "caso.json");
  base ??= JSON.parse(await readFile(arquivo, "utf8"));
  await writeFile(arquivo, JSON.stringify(comAparelho(base, id, capitulo2)));
  const dist = path.join(destino, "jogo", "distribuicao.json");
  const d = JSON.parse(await readFile(dist, "utf8"));
  d.caso = id;
  // P07 passa para o capítulo 2 em todos os tamanhos de grupo (com 3, fica com a Ana).
  for (const cadeiras of Object.values(d.grupos) as string[][][][])
    for (const c of cadeiras) if (c[0]!.includes("P07")) [c[0], c[1]] = [c[0]!.filter((x) => x !== "P07"), [...c[1]!, "P07"]];
  await writeFile(dist, JSON.stringify(d));
  const seg = path.join(destino, "jogo", "segredo.json");
  const sg = JSON.parse(await readFile(seg, "utf8"));
  segredoBase ??= sg;
  await writeFile(seg, JSON.stringify({ ...sg, caso: id, aparelhos: [{ capitulo: 2, senhas: ["4321"] }] }));
}

beforeAll(async () => {
  banco = await bancoDeTeste("senha");
  casos = await mkdtemp(path.join(tmpdir(), "casos-senha-"));
  await montar("teste-senha", "sem_limite");
  await montar("teste-senha-tempo", 60); // 3 s com a escala
  // Capítulo 1 de 15 s.
  s = await subir(banco.cfg({ escalaTempo: 0.05, casosDir: casos, casoPadrao: "teste-senha" }));
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
  if (casos) await rm(casos, { recursive: true, force: true });
});

async function sala(casoId: string) {
  const tv = await new Aparelho<VisaoTv>(s.porta).ligar();
  const { codigo } = await tv.fazer("tv:criar_partida", { casoId, regras: "v2" });
  const cel: Aparelho<VisaoCelular>[] = [];
  for (const nome of ["Ana", "Bia", "Caio"]) {
    const c = await new Aparelho<VisaoCelular>(s.porta, nome).ligar();
    await c.fazer("sala:entrar", { codigo, apelido: nome, avatar: "lupa" });
    await c.ate((v) => !!v.eu, "o primeiro estado");
    cel.push(c);
  }
  await ateRodada1(tv, cel);
  for (const c of cel) await c.fazer("rodada:pronto");
  await Promise.all([tv, ...cel].map((a) => a.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === 2, "o capítulo 2", 15_000)));
  return { tv, cel: cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>] };
}

const ids = (l: Array<{ id: string }>) => l.map((p) => p.id);

test("o carregador aceita o bloco e recusa o que quebra a regra", () => {
  const ok = casoSchema.safeParse(comAparelho(base, "x", "sem_limite"));
  expect(ok.success, JSON.stringify(ok.error?.issues)).toBe(true);
  const erros = (muda: (c: any) => void) => {
    const c = comAparelho(base, "x", "sem_limite");
    muda(c);
    const r = casoSchema.safeParse(c);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };
  expect(erros((c) => (c.rodadas[1].aparelho.conteudo = ["E99"]))).toContainEqual(expect.stringContaining("não existe"));
  expect(erros((c) => (c.rodadas[1].aparelho.conteudo = ["E01"]))).toContainEqual(expect.stringContaining("capítulo 2"));
  expect(erros((c) => (c.rodadas[1].tipo = "investigacao"))).not.toEqual([]);
  expect(segredoSchema.safeParse({ ...segredoBase, aparelhos: [{ capitulo: 2, senhas: ["4321"] }] }).success).toBe(true);
  expect(segredoSchema.safeParse({ ...segredoBase, aparelhos: [{ capitulo: 2, senhas: [] }] }).success).toBe(false);
});

test("aparelho trancado: senha errada, repetida, dica com metade, senha certa abre", async () => {
  const { tv, cel } = await sala("teste-senha");
  const [ana, bia, caio] = cel;

  // Trancado: E03 e P07 ainda não chegaram; o "Pronto" espera.
  expect(tv.v.aparelho).toMatchObject({ nome: "Celular (exemplo)", aberto: false, abriu: null, erradas: [] });
  expect(ids(tv.v.comuns)).not.toContain("E03");
  expect(ids(ana.v.eu.pistas)).not.toContain("P07");
  expect((await ana.pedir("rodada:pronto")).erro).toBe("aparelho_fechado");
  expect((await bia.pedir("senha:pedir_dica", { quero: true })).erro).toBe("dica_senha_fechada");
  expect((await ana.pedir("mural:prender", { item: "E03" })).erro).toBe("item_indisponivel");

  // Erradas, repetida (sem maiúsculas, espaços nem pontuação) e vazia.
  expect((await ana.fazer("senha:tentar", { palpite: "Rosa 1" })).certa).toBe(false);
  expect((await bia.pedir("senha:tentar", { palpite: "rosa-1" })).erro).toBe("senha_repetida");
  expect((await bia.pedir("senha:tentar", { palpite: "!!" })).erro).toBe("senha_invalida");
  await bia.fazer("senha:tentar", { palpite: "1111" });
  await caio.fazer("senha:tentar", { palpite: "2222" });
  const v = await tv.ate((x) => x.aparelho?.erradas.length === 3, "3 senhas erradas");
  expect(v.aparelho!.erradas).toEqual([
    { palpite: "Rosa 1", mesa: 1 },
    { palpite: "1111", mesa: 2 },
    { palpite: "2222", mesa: 3 },
  ]);
  expect(v.aparelho!.dica).toMatchObject({ liberada: true, textos: [], abreNaProxima: false, precisa: 2 });

  // Dica: metade dos presentes (2 de 3).
  await bia.fazer("senha:pedir_dica", { quero: true });
  await tv.ate((x) => x.aparelho?.dica.mesas.length === 1, "o voto da Bia");
  await caio.fazer("senha:pedir_dica", { quero: true });
  const comDica = await tv.ate((x) => x.aparelho?.dica.textos.length === 1, "a dica");
  expect(comDica.aparelho!.dica).toMatchObject({ textos: ["EXEMPLO-DICA-1."], abreNaProxima: true, mesas: [] });
  expect(comDica.aparelho!.aberto).toBe(false);
  // A senha nunca sai do servidor.
  expect(JSON.stringify(tv.v)).not.toContain("4321");
  expect(JSON.stringify(ana.v)).not.toContain("4321");

  // Senha certa, com traço: abre, e o conteúdo chega.
  expect((await caio.fazer("senha:tentar", { palpite: "43-21" })).certa).toBe(true);
  const aberto = await tv.ate((x) => !!x.aparelho?.aberto, "o aparelho aberto");
  expect(aberto.aparelho!.abriu).toEqual({ como: "senha", mesa: 3 });
  expect(ids(aberto.comuns)).toContain("E03");
  await ana.ate((x) => ids(x.eu.pistas).includes("P07"), "a P07 da Ana");
  expect((await bia.pedir("senha:tentar", { palpite: "9999" })).erro).toBe("sem_aparelho");
  await ana.fazer("mural:prender", { item: "E03" });

  for (const c of cel) await c.fazer("rodada:pronto");
  await tv.ate((x) => x.partida.fase === "acusacao", "a acusação");
  expect(tv.v.aparelho).toBeNull();
  expect(ids(tv.v.comuns)).toContain("E03");
});

test("a dica a mais do que há abre o aparelho; o fim do capítulo também", async () => {
  const { tv, cel } = await sala("teste-senha");
  const [ana, bia, caio] = cel;
  for (const [c, p] of [[ana, "a"], [bia, "b"], [caio, "c"]] as const) await c.fazer("senha:tentar", { palpite: p });
  for (let i = 1; i <= 2; i++) {
    await ana.fazer("senha:pedir_dica", { quero: true });
    await bia.fazer("senha:pedir_dica", { quero: true });
    await tv.ate((x) => (x.aparelho?.dica.textos.length ?? 0) >= 1 && (i === 1 || !!x.aparelho?.aberto), `a dica ${i}`);
  }
  expect(tv.v.aparelho!.abriu).toEqual({ como: "dica", mesa: null });
  await ana.ate((x) => ids(x.eu.pistas).includes("P07"), "a P07 da Ana");

  // Outro caso: capítulo 2 de 3 s, ninguém abre. O conteúdo chega na acusação assim mesmo.
  const outra = await sala("teste-senha-tempo");
  const fim = await outra.tv.ate((x) => x.partida.fase === "acusacao", "a acusação", 15_000);
  expect(ids(fim.comuns)).toContain("E03");
  await outra.cel[0].ate((x) => ids(x.eu.pistas).includes("P07"), "a P07 da Ana");
  const linhas = await s.db.select().from(t.senhaAcao).where(eq(t.senhaAcao.tipo, "fim"));
  expect(linhas).toHaveLength(1);
});
