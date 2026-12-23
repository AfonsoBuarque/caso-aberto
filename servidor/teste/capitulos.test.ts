// Quantidade e tipo de capítulo vêm do arquivo do caso, sem limite no código.
// Caso de 7 capítulos (exemplo), de ponta a ponta, e as recusas do carregador.
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { casoSchema, VISITA, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

const TIPOS = ["investigacao", "visita", "investigacao", "interrogatorio", "aparelho", "investigacao", "decisao"];

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let casos: string;
let s: Servidor;
let base: any;

const lembranca = (id: string, abre: string[]) => ({
  id,
  titulo: `EXEMPLO · lembrança ${id}`,
  comeco: `EXEMPLO. Começo de ${id}.`,
  completa: `EXEMPLO. ${id} inteira.`,
  abre,
  dicas: Array.from({ length: VISITA.dicas }, (_, i) => `EXEMPLO. Dica ${i + 1} de ${id}.`),
});

/** teste-00 com 7 capítulos, o 2º de visita, e uma fala do delegado no começo do 7º. */
function seteCapitulos(caso: any) {
  const c = structuredClone(caso);
  c.id = "teste-7";
  c.rodadas = TIPOS.map((tipo, i) => ({
    numero: i + 1,
    titulo: `EXEMPLO · Capítulo ${i + 1}`,
    tipo,
    ...(tipo === "visita"
      ? {
          visita: {
            pessoa: { nome: "Pessoa (exemplo)", imagem: "imagens/pessoa.webp" },
            lugar: { nome: "Lugar (exemplo)", imagem: "imagens/lugar.webp" },
            selo: "exemplo",
            chegada: "EXEMPLO. Olá.",
            nao_ajuda: ["EXEMPLO. Não lembro."],
            nao_desmente: ["EXEMPLO. É assim que eu lembro."],
            lembrancas: [lembranca("M01", ["E01"])],
          },
        }
      : {}),
  }));
  c.duracoes_s = { abertura: "sem_limite", rodadas: TIPOS.map(() => "sem_limite"), acusacao: 120, revelacao: "sem_limite" };
  c.evidencias.E03.rodada = 7; // pista que só chega no último capítulo
  c.revisao.registro_desde = 3; // a pasta aparece no 1º, o registro só abre no 3º
  c.delegado.falas.push({ id: "D06", momento: "rodada_7", texto: "EXEMPLO-FALA-CAPITULO-7.", duracao_s: 5, audio: "audios/delegado/d06.mp3" });
  return c;
}

beforeAll(async () => {
  banco = await bancoDeTeste("capitulos");
  casos = await mkdtemp(path.join(tmpdir(), "casos-7-"));
  const destino = path.join(casos, "teste-7");
  await cp(path.join(banco.cfg().casosDir, "teste-00"), destino, { recursive: true });
  const arquivo = path.join(destino, "jogo", "caso.json");
  base = JSON.parse(await readFile(arquivo, "utf8"));
  await writeFile(arquivo, JSON.stringify(seteCapitulos(base)));
  await mkdir(path.join(destino, "jogo", "imagens"));
  await writeFile(path.join(destino, "jogo", "imagens", "pessoa.webp"), "RETRATO-EXEMPLO");
  await mkdir(path.join(destino, "jogo", "audios", "delegado"), { recursive: true });
  await writeFile(path.join(destino, "jogo", "audios", "delegado", "d06.mp3"), "VOZ-EXEMPLO");
  const segredo = path.join(destino, "jogo", "segredo.json");
  await writeFile(segredo, (await readFile(segredo, "utf8")).replace('"teste-00"', '"teste-7"'));
  s = await subir(banco.cfg({ escalaTempo: 0.1, casosDir: casos, casoPadrao: "teste-7" }));
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
  if (casos) await rm(casos, { recursive: true, force: true });
});

test("o carregador aceita 7 capítulos e recusa o que quebra a regra", () => {
  const ok = casoSchema.safeParse(seteCapitulos(base));
  expect(ok.success, JSON.stringify(ok.error?.issues)).toBe(true);
  expect(ok.data!.rodadas.map((r) => r.tipo)).toEqual(TIPOS);
  // Sem tipo, é investigação; o caso de teste de hoje (sem tipo) continua valendo.
  expect(casoSchema.parse(base).rodadas[0]!.tipo).toBe("investigacao");

  const erros = (muda: (c: any) => void) => {
    const c = seteCapitulos(base);
    muda(c);
    const r = casoSchema.safeParse(c);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };
  // Lembrança que só abre com pista pessoal, ou com prova que ainda não chegou.
  expect(erros((c) => (c.rodadas[1].visita.lembrancas[0].abre = ["P01"]))).toContainEqual(expect.stringContaining("nenhuma prova comum"));
  expect(erros((c) => (c.rodadas[1].visita.lembrancas[0].abre = ["E03"]))).toContainEqual(expect.stringContaining("nenhuma prova comum"));
  // Número de dicas vem da configuração (VISITA.dicas).
  expect(erros((c) => c.rodadas[1].visita.lembrancas[0].dicas.push("EXEMPLO. Dica a mais."))).not.toEqual([]);
  // Correção com prova que ainda não está na mesa.
  expect(erros((c) => (c.rodadas[1].visita.lembrancas[0].correcao = { com: ["E03"], texto: "EXEMPLO." }))).toContainEqual(expect.stringContaining("corrige"));
  // Capítulo de visita precisa do bloco, e só ele tem o bloco; visita não tem relógio.
  expect(erros((c) => delete c.rodadas[1].visita)).not.toEqual([]);
  expect(erros((c) => (c.duracoes_s.rodadas[1] = 300))).toContainEqual(expect.stringContaining("visita não tem relógio"));
  // Fala para um capítulo que não existe, ou durante a visita.
  expect(erros((c) => c.delegado.falas.push({ id: "D07", momento: "rodada_8", texto: "EXEMPLO.", duracao_s: 5 }))).toContainEqual(expect.stringContaining("rodada 8"));
  expect(erros((c) => c.delegado.falas.push({ id: "D07", momento: "rodada_2", texto: "EXEMPLO.", duracao_s: 5 }))).toContainEqual(expect.stringContaining("visita"));
  // Registro da pasta antes do capítulo da pasta, ou depois do último.
  expect(erros((c) => (c.revisao.registro_desde = 8))).toContainEqual(expect.stringContaining("registro_desde"));
  expect(erros((c) => ((c.revisao.capitulo = 2), (c.revisao.registro_desde = 1)))).toContainEqual(expect.stringContaining("registro_desde"));
  // Tempo para cada capítulo.
  expect(erros((c) => c.duracoes_s.rodadas.pop())).toContainEqual(expect.stringContaining("um tempo por rodada"));
});

test("partida de 7 capítulos: cada um com o seu tipo, do começo à acusação", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  await ana.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase === "abertura", "a abertura");
  for (const c of cel) await c.fazer("rodada:pronto");

  for (let n = 1; n <= 7; n++) {
    const v = await tv.ate((x) => x.partida.fase === "rodada" && x.partida.rodada === n, `o capítulo ${n}`);
    expect(v.partida.totalRodadas).toBe(7);
    // Só os capítulos que já começaram aparecem, com o tipo.
    expect(v.caso.rodadas.map((r) => r.tipo)).toEqual(TIPOS.slice(0, n));
    expect(v.comuns.some((p) => p.id === "E03")).toBe(n === 7);
    // A pasta aparece desde o 1º capítulo, mas só registra do 3º em diante.
    const pasta = await ana.ate((x) => x.partida.rodada === n && !!x.eu.revisao, `a pasta no capítulo ${n}`);
    expect(pasta.eu.revisao).toMatchObject({ registroDesde: 3, aberto: n >= 3 });
    if (n === 1) {
      const r = await ana.pedir("revisao:registrar", { respostas: [{ pergunta: "hora", provas: ["E01"] }, { pergunta: "marta", provas: ["E01"] }] });
      expect(r.erro).toBe("pasta_fechada");
    }
    if (TIPOS[n - 1] === "visita") {
      expect(v.visita?.lembrancas.map((m) => m.id)).toEqual(["M01"]);
      // Retrato e lugar da visita saem como mídia opaca, e o retrato é servido.
      expect(v.visita?.pessoa.imagem).toMatch(/^\/midia\/m-/);
      expect(v.visita?.lugar?.imagem).toMatch(/^\/midia\/m-/);
      const r = await fetch(`http://127.0.0.1:${s.porta}${v.visita!.pessoa.imagem}`);
      expect(await r.text()).toBe("RETRATO-EXEMPLO");
      // Abre a lembrança para a visita terminar: a vez é de quem estiver nela.
      const daVez = cel.find((c) => c.v.eu.mesa === v.visita!.vezMesa)!;
      await daVez.fazer("visita:mostrar", { lembrancaId: "M01", item: "E01", motivo: "objeto" });
      await tv.ate((x) => x.visita?.lembrancas[0]?.estado === "aberta", "a lembrança aberta");
    }
    if (n === 7) {
      // A fala do começo do capítulo 7 respeita a fila do delegado (30 s entre aparições; 3 s aqui).
      const fim = Date.now() + 15_000; // folga para máquina carregada
      while (!tv.delegados.some((d) => d.texto === "EXEMPLO-FALA-CAPITULO-7.") && Date.now() < fim) await new Promise((r) => setTimeout(r, 20));
      expect(tv.delegados.map((d) => d.texto)).toContain("EXEMPLO-FALA-CAPITULO-7.");
      // Id opaco: "r-" + 12 caracteres sorteados, nunca o id do roteiro (D07...). Checar o formato não depende da sorte.
      expect(tv.delegados.at(-1)!.id).toMatch(/^r-[A-Za-z0-9_-]{12}$/);
      // A voz gravada sai como mídia opaca e é servida; fala sem áudio não leva o campo.
      const comVoz = tv.delegados.find((d) => d.texto === "EXEMPLO-FALA-CAPITULO-7.")!;
      expect(comVoz.audio).toMatch(/^\/midia\/m-/);
      const url = `http://127.0.0.1:${s.porta}${comVoz.audio}`;
      const inteiro = await fetch(url);
      expect(inteiro.headers.get("accept-ranges")).toBe("bytes");
      expect(await inteiro.text()).toBe("VOZ-EXEMPLO");
      // Range (o Safari exige): pedaço, do meio ao fim, os últimos, e fora do arquivo.
      const pedaco = async (range: string) => {
        const r = await fetch(url, { headers: { range } });
        return [r.status, r.headers.get("content-range"), await r.text()];
      };
      expect(await pedaco("bytes=0-3")).toEqual([206, "bytes 0-3/11", "VOZ-"]);
      expect(await pedaco("bytes=4-")).toEqual([206, "bytes 4-10/11", "EXEMPLO"]);
      expect(await pedaco("bytes=-3")).toEqual([206, "bytes 8-10/11", "PLO"]);
      expect(await pedaco("bytes=0-99")).toEqual([206, "bytes 0-10/11", "VOZ-EXEMPLO"]);
      expect((await pedaco("bytes=20-")).slice(0, 2)).toEqual([416, "bytes */11"]);
      expect((await pedaco("bytes=0-1,4-5"))[0]).toBe(200);
      expect(tv.delegados.filter((d) => d !== comVoz).every((d) => !("audio" in d))).toBe(true);
      expect(JSON.stringify(tv.recebido)).not.toContain("d06.mp3");
    }
    for (const c of cel) await c.fazer("rodada:pronto");
  }
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação");
  [tv, ana, bia, caio].forEach((x) => x.desligar());
}, 45_000);
