// A partida inteira, lida do banco. É a mesma leitura depois de cada jogada e depois de um reinício.
import { and, asc, eq, isNull } from "drizzle-orm";
import { DURACOES_PADRAO_S, type Caso, type Fase } from "@caso-aberto/compartilhado";
import { esquema as t, type Exec } from "../db/index.ts";
import type * as E from "../db/esquema.ts";

export interface Estado {
  partida: E.Partida;
  detetives: E.Detetive[];
  rodadas: E.Rodada[];
  prontos: E.Pronto[];
  entregues: E.EvidenciaEntregue[];
  cartoes: E.MuralCartao[];
  ligacoes: E.MuralLigacao[];
  pedidos: E.MuralPedido[];
  acusacoes: E.Acusacao[];
  pontuacoes: E.Pontuacao[];
  falas: E.DelegadoFala[];
}

export async function carregar(db: Exec, partidaId: string, travar = false): Promise<Estado | null> {
  const q = db.select().from(t.partida).where(eq(t.partida.id, partidaId));
  const [partida] = travar ? await q.for("update") : await q;
  if (!partida) return null;
  const id = partidaId;
  // Uma consulta por vez: dentro de uma transação, tudo passa pela mesma conexão.
  const detetives = await db.select().from(t.detetive).where(eq(t.detetive.partidaId, id)).orderBy(asc(t.detetive.mesa));
  const rodadas = await db.select().from(t.rodada).where(eq(t.rodada.partidaId, id)).orderBy(asc(t.rodada.comecouEm));
  const prontos = await db.select().from(t.pronto).where(eq(t.pronto.partidaId, id));
  const entregues = await db
    .select()
    .from(t.evidenciaEntregue)
    .where(eq(t.evidenciaEntregue.partidaId, id))
    .orderBy(asc(t.evidenciaEntregue.evidenciaId));
  const cartoes = await db
    .select()
    .from(t.muralCartao)
    .where(and(eq(t.muralCartao.partidaId, id), isNull(t.muralCartao.removidoEm)))
    .orderBy(asc(t.muralCartao.numero));
  const ligacoes = await db
    .select()
    .from(t.muralLigacao)
    .where(and(eq(t.muralLigacao.partidaId, id), isNull(t.muralLigacao.removidaEm)))
    .orderBy(asc(t.muralLigacao.criadaEm));
  const pedidos = await db
    .select()
    .from(t.muralPedido)
    .where(and(eq(t.muralPedido.partidaId, id), isNull(t.muralPedido.confirmadoEm), isNull(t.muralPedido.canceladoEm)))
    .orderBy(asc(t.muralPedido.pedidoEm));
  const acusacoes = await db.select().from(t.acusacao).where(eq(t.acusacao.partidaId, id));
  const pontuacoes = await db.select().from(t.pontuacao).where(eq(t.pontuacao.partidaId, id));
  const falas = await db
    .select()
    .from(t.delegadoFala)
    .where(eq(t.delegadoFala.partidaId, id))
    .orderBy(asc(t.delegadoFala.enfileiradaEm), asc(t.delegadoFala.id));
  return { partida, detetives, rodadas, prontos, entregues, cartoes, ligacoes, pedidos, acusacoes, pontuacoes, falas };
}

// ---------- Ajudantes de leitura ----------

export const FASES_COM_RELOGIO: readonly Fase[] = ["abertura", "rodada_1", "rodada_2", "rodada_3", "acusacao", "revelacao"];
export const emAndamento = (f: Fase) => FASES_COM_RELOGIO.includes(f);

export function numeroDaRodada(f: Fase): number | null {
  const m = /^rodada_(\d)$/.exec(f);
  return m ? Number(m[1]) : null;
}

/** Até que rodada as pistas já saíram. */
export function rodadasLiberadas(f: Fase, total: number): number {
  const n = numeroDaRodada(f);
  if (n) return n;
  return f === "acusacao" || f === "revelacao" || f === "encerrada" ? total : 0;
}

export function rodadaAtual(e: Estado): E.Rodada | undefined {
  return e.rodadas.find((r) => r.fase === e.partida.fase && !r.terminouEm);
}

export function proximaFase(f: Fase, totalRodadas: number): Fase {
  if (f === "entrada") return "abertura";
  if (f === "abertura") return "rodada_1";
  const n = numeroDaRodada(f);
  if (n) return n < totalRodadas ? (`rodada_${n + 1}` as Fase) : "acusacao";
  if (f === "acusacao") return "revelacao";
  return "encerrada";
}

export function duracaoMs(caso: Caso, f: Fase, escala: number): number {
  const d = caso.duracoes_s ?? { ...DURACOES_PADRAO_S, rodadas: [...DURACOES_PADRAO_S.rodadas] };
  const n = numeroDaRodada(f);
  const s = n ? (d.rodadas[n - 1] ?? DURACOES_PADRAO_S.rodadas[n - 1]!) : f === "abertura" ? d.abertura : f === "acusacao" ? d.acusacao : d.revelacao;
  return Math.round(s * 1000 * escala);
}

export const ativos = (e: Estado) => e.detetives.filter((d) => d.situacao === "ativa");

/** Quem toca em "Começar": a menor mesa ativa. */
export function anfitriaoId(e: Estado): string | undefined {
  return ativos(e)[0]?.id;
}

/** Fala do delegado na tela agora, se houver. */
export function falaNaTela(e: Estado, agora: number) {
  return e.falas.find((f) => f.comecouEm && f.terminaEm && f.comecouEm.getTime() <= agora && f.terminaEm.getTime() > agora);
}

export const falasNaFila = (e: Estado) => e.falas.filter((f) => !f.comecouEm && !f.arquivadaEm);

/** Dossiê de cada rodada já terminada: aberto se a mesa compartilhou todas as pistas dela a tempo. */
export function dossies(e: Estado, detetiveId: string): Array<"aberto" | "fechado"> {
  const terminadas = e.rodadas
    .map((r) => ({ r, n: numeroDaRodada(r.fase) }))
    .filter((x): x is { r: E.Rodada; n: number } => !!x.n && !!x.r.terminouEm)
    .sort((a, b) => a.n - b.n);
  return terminadas.map(({ n }) => {
    const minhas = e.entregues.filter((p) => p.mesaOrigemId === detetiveId && p.rodada === n);
    return minhas.every((p) => p.contaPonto) ? "aberto" : "fechado";
  });
}
