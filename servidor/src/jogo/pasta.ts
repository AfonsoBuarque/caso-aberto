// Pasta de revisão individual (docs/REGRAS-v3-proposta.md, seções 3 e 4). As perguntas vêm de caso.json;
// o que vale como prova fica em segredo.json e só é lido na revelação. Antes dela, nenhuma tela sabe
// se uma resposta está certa, nem a ordem dos registros.
//
// Trava 5 ("ninguém registra antes de os outros verem a pista"): o capítulo acaba assim que todos tocam
// em Pronto, então a regra vale por prova: na pasta só entra o que todos já tinham antes do capítulo
// (ou da tentativa de acusação) de agora. O que chegou nele é "novo" e espera o próximo.
import { PROMOCAO, type Segredo, type VisaoCelular } from "@caso-aberto/compartilhado";
import type { CasoCarregado } from "../caso/carregar.ts";
import { esquema as t } from "../db/index.ts";
import type { Detetive, RevisaoRegistro } from "../db/esquema.ts";
import { podeVer } from "./acoes.ts";
import { ErroJogo, quemAtivo, type Ctx } from "./contexto.ts";
import { pistasGuardadas } from "./cuidador.ts";
import { depoimentoFeito, presentes, rodadaAtual, type Estado } from "./estado.ts";
import { proximaOrdem, type Registro } from "./promocao.ts";
import { lembrancaDoCaso, lembrancasNoArquivo } from "./visita.ts";

/** A pasta já apareceu: do capítulo dela em diante (e depois, para mostrar o que foi registrado). */
function visivel(c: CasoCarregado, e: Estado): boolean {
  const r = c.caso.revisao;
  if (!r) return false;
  const f = e.partida.fase;
  return (f === "rodada" && (e.partida.rodada ?? 0) >= r.capitulo) || f === "acusacao" || f === "revelacao" || f === "destaque" || f === "encerrada";
}

const registroDesde = (c: CasoCarregado) => c.caso.revisao?.registro_desde ?? c.caso.revisao?.capitulo ?? 1;

/** Dá para registrar agora: do capítulo `registro_desde` em diante, ou na acusação, com a partida andando. */
const aberta = (c: CasoCarregado, e: Estado) =>
  visivel(c, e) &&
  ((e.partida.fase === "rodada" && (e.partida.rodada ?? 0) >= registroDesde(c)) || e.partida.fase === "acusacao") &&
  e.partida.pausa === "nao";

/** Chegou no capítulo (ou na tentativa de acusação) de agora: ainda não vale na pasta. */
function nova(c: CasoCarregado, e: Estado, item: string): boolean {
  const r = rodadaAtual(e);
  if (!r) return false;
  const inicio = r.comecouEm.getTime();
  const capitulo = e.partida.fase === "rodada" ? (e.partida.rodada ?? 0) : Infinity;
  const ev = Object.hasOwn(c.caso.evidencias, item) ? c.caso.evidencias[item] : undefined;
  if (ev?.tipo === "comum") return ev.rodada >= capitulo;
  const entregue = e.entregues.find((x) => x.evidenciaId === item);
  if (entregue) {
    const desde = entregue.compartilhadaEm ?? entregue.liberadaEm;
    return !desde || desde.getTime() >= inicio;
  }
  const q = depoimentoFeito(e, item);
  if (q) return q.rodada >= capitulo;
  const m = lembrancaDoCaso(c, item);
  return !!m && m.rodada >= capitulo;
}

/** Tudo o que esta mesa vê agora e ainda não vale na pasta. */
function novas(c: CasoCarregado, e: Estado, d: Detetive, agora: number): string[] {
  const ids = [...Object.keys(c.caso.evidencias), ...lembrancasNoArquivo(c, e).map((m) => m.id), ...e.perguntasFeitas.map((p) => p.perguntaId)];
  return ids.filter((id) => podeVer(c, e, d, id, agora) && nova(c, e, id)).sort();
}

export function minhaPasta(c: CasoCarregado, e: Estado, d: Detetive, agora: number): VisaoCelular["eu"]["revisao"] {
  const r = c.caso.revisao;
  if (!r || !visivel(c, e)) return null;
  const feito = e.revisoes.some((x) => x.detetiveId === d.id);
  const abre = aberta(c, e) && !feito;
  const cap = rodadaAtual(e);
  const prontos = new Set(e.prontos.filter((p) => p.rodadaId === cap?.id).map((p) => p.detetiveId));
  return {
    perguntas: r.perguntas.map((q) => ({ id: q.id, pergunta: q.pergunta })),
    aberto: abre,
    faltam: e.partida.fase === "rodada" ? presentes(e, agora).filter((x) => !prontos.has(x.id)).map((x) => x.mesa) : [],
    novas: abre ? novas(c, e, d, agora) : [],
    registroDesde: registroDesde(c),
    feito,
  };
}

export async function registrar(ctx: Ctx, detetiveId: string, respostas: Array<{ pergunta: string; provas: string[] }>) {
  const { c, e } = ctx;
  const d = quemAtivo(ctx, detetiveId);
  const agora = ctx.agora.getTime();
  const r = c.caso.revisao;
  if (!r || !aberta(c, e)) throw new ErroJogo("pasta_fechada");
  if (e.revisoes.some((x) => x.detetiveId === d.id)) throw new ErroJogo("registro_feito");
  if (respostas.some((x) => !r.perguntas.some((q) => q.id === x.pergunta))) throw new ErroJogo("pergunta_desconhecida");
  const perguntas = new Set(respostas.map((x) => x.pergunta));
  if (perguntas.size !== respostas.length || respostas.length < r.perguntas.length - 1) throw new ErroJogo("respostas_poucas");
  const limpas = respostas.map((x) => ({ pergunta: x.pergunta, provas: [...new Set(x.provas)] }));
  for (const x of limpas) {
    if (x.provas.some((p) => !podeVer(c, e, d, p, agora))) throw new ErroJogo("item_indisponivel");
    if (x.provas.some((p) => nova(c, e, p))) throw new ErroJogo("prova_nova");
    // Lembrança e depoimento são o que alguém disse: sozinhos, não sustentam uma resposta.
    if (x.provas.every((p) => !!lembrancaDoCaso(c, p) || !!depoimentoFeito(e, p))) throw new ErroJogo("so_lembranca");
  }
  const ordem = await proximaOrdem(ctx);
  await ctx.tx.insert(t.revisaoRegistro).values({
    detetiveId: d.id,
    partidaId: e.partida.id,
    respostas: limpas,
    ordem,
    registradaEm: ctx.agora,
    pistasGuardadas: pistasGuardadas(e, d.id, agora),
  });
  // Sem aviso, como no lacre: contaria a todos quem registrou e quando.
}

/** Uma resposta está certa se as provas contêm um conjunto inteiro de `aceita` e pelo menos uma comum. */
export function respostaCerta(s: NonNullable<Segredo["revisao"]>, pergunta: string, provas: string[]): boolean {
  const q = s.perguntas.find((x) => x.id === pergunta);
  return !!q && provas.some((p) => p.startsWith("E")) && q.aceita.some((conj) => conj.every((id) => provas.includes(id)));
}

/** Pasta certa: `basta` respostas certas e no máximo PROMOCAO.errosPasta erradas. */
export function pastaCerta(s: NonNullable<Segredo["revisao"]>, respostas: RevisaoRegistro["respostas"]): boolean {
  const certas = respostas.filter((x) => respostaCerta(s, x.pergunta, x.provas)).length;
  return certas >= s.basta && respostas.length - certas <= PROMOCAO.errosPasta;
}

/** Registros do objetivo "revisao" para a promoção. Sem pasta no segredo, nenhum. */
export function registrosDaPasta(e: Estado, s: Segredo): Registro[] {
  const sr = s.revisao;
  if (!sr) return [];
  return e.revisoes.map((x) => ({
    objetivo: "revisao" as const,
    detetiveId: x.detetiveId,
    ordem: x.ordem,
    em: x.registradaEm,
    certo: pastaCerta(sr, x.respostas),
    concorre: !PROMOCAO.semPistaGuardada || x.pistasGuardadas === 0,
  }));
}
