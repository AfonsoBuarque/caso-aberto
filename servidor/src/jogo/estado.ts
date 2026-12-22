// A partida inteira, lida do banco. É a mesma leitura depois de cada jogada e depois de um reinício.
import { and, asc, eq, isNull } from "drizzle-orm";
import { DURACOES_PADRAO_S, PRESENCA, type Caso, type Fase, type PerguntaInterrogatorio, type Visita } from "@caso-aberto/compartilhado";
import { esquema as t, type Exec } from "../db/index.ts";
import type * as E from "../db/esquema.ts";

export interface Estado {
  partida: E.Partida;
  detetives: E.Detetive[];
  rodadas: E.Rodada[];
  prontos: E.Pronto[];
  votosPausa: E.PausaVoto[];
  entregues: E.EvidenciaEntregue[];
  cartoes: E.MuralCartao[];
  ligacoes: E.MuralLigacao[];
  pedidos: E.MuralPedido[];
  acusacoes: E.Acusacao[];
  pontuacoes: E.Pontuacao[];
  falas: E.DelegadoFala[];
  visitaAcoes: E.VisitaAcao[];
  visitaVotos: E.VisitaVoto[];
  senhas: E.SenhaAcao[];
  perguntasFeitas: E.PerguntaFeita[];
  destaqueVotos: E.DestaqueVoto[];
  revisoes: E.RevisaoRegistro[];
  cuidados: E.Cuidado[];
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
  const votosPausa = await db.select().from(t.pausaVoto).where(eq(t.pausaVoto.partidaId, id));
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
  const visitaAcoes = await db.select().from(t.visitaAcao).where(eq(t.visitaAcao.partidaId, id)).orderBy(asc(t.visitaAcao.mostradaEm));
  const visitaVotos = await db.select().from(t.visitaVoto).where(eq(t.visitaVoto.partidaId, id));
  const destaqueVotos = await db.select().from(t.destaqueVoto).where(eq(t.destaqueVoto.partidaId, id));
  const revisoes = await db.select().from(t.revisaoRegistro).where(eq(t.revisaoRegistro.partidaId, id)).orderBy(asc(t.revisaoRegistro.ordem));
  const cuidados = await db.select().from(t.cuidado).where(eq(t.cuidado.partidaId, id));
  const senhas = await db.select().from(t.senhaAcao).where(eq(t.senhaAcao.partidaId, id)).orderBy(asc(t.senhaAcao.em), asc(t.senhaAcao.id));
  const perguntasFeitas = await db.select().from(t.perguntaFeita).where(eq(t.perguntaFeita.partidaId, id)).orderBy(asc(t.perguntaFeita.ordem));
  return {
    partida, detetives, rodadas, prontos, votosPausa, entregues, cartoes, ligacoes, pedidos, acusacoes, pontuacoes, falas,
    visitaAcoes, visitaVotos, destaqueVotos, revisoes, cuidados, senhas, perguntasFeitas,
  };
}

// ---------- Ajudantes de leitura ----------

export const emAndamento = (f: Fase) => f === "abertura" || f === "rodada" || f === "acusacao" || f === "revelacao" || f === "destaque";

/** Até que capítulo as pistas já saíram. */
export function rodadasLiberadas(p: E.Partida, total: number): number {
  if (p.rodada) return p.rodada;
  return p.fase === "acusacao" || p.fase === "revelacao" || p.fase === "destaque" || p.fase === "encerrada" ? total : 0;
}

export function rodadaAtual(e: Estado): E.Rodada | undefined {
  return e.rodadas.find((r) => r.fase === e.partida.fase && r.numero === (e.partida.rodada ?? 0) && !r.terminouEm);
}

export function proximaFase(p: Pick<E.Partida, "fase" | "rodada">, totalRodadas: number): { fase: Fase; rodada: number | null } {
  const sem = (fase: Fase) => ({ fase, rodada: null });
  if (p.fase === "entrada") return sem("abertura");
  if (p.fase === "abertura") return { fase: "rodada", rodada: 1 };
  if (p.fase === "rodada") return p.rodada! < totalRodadas ? { fase: "rodada", rodada: p.rodada! + 1 } : sem("acusacao");
  if (p.fase === "acusacao") return sem("revelacao");
  // Depois da revelação vem o destaque; avancarFase pula para "encerrada" quando ele não abre.
  return sem(p.fase === "revelacao" ? "destaque" : "encerrada");
}

/** O bloco da visita, quando o capítulo de agora é uma. */
export const visitaAtual = (caso: Caso, e: Estado): Visita | undefined => (e.partida.rodada ? caso.rodadas[e.partida.rodada - 1]?.visita : undefined);

/** As perguntas do interrogatório deste capítulo; undefined fora de um capítulo "interrogatorio" com perguntas. */
export function interrogatorioAtual(caso: Caso, e: Estado): PerguntaInterrogatorio[] | undefined {
  const n = e.partida.fase === "rodada" ? e.partida.rodada : null;
  if (!n || caso.rodadas[n - 1]?.tipo !== "interrogatorio") return undefined;
  const lista = (caso.perguntas ?? []).filter((q) => q.rodada === n);
  return lista.length ? lista : undefined;
}

/** Depoimento no Arquivo: pergunta do interrogatório já respondida. Vai ao mural como a lembrança; nunca é prova sozinho. */
export const depoimentoFeito = (e: Estado, id: string) => e.perguntasFeitas.find((p) => p.perguntaId === id && !!p.respondidaEm);

/** A pergunta cuja resposta está tocando (o relógio ainda não fechou). */
export const respondendo = (e: Estado) => e.perguntasFeitas.find((p) => !p.respondidaEm);

/** Capítulo em que a vez roda pelas mesas: visita ou interrogatório. */
export const capituloDeVez = (caso: Caso, e: Estado) => e.partida.fase === "rodada" && (!!visitaAtual(caso, e) || !!interrogatorioAtual(caso, e));

/** null = sem limite. */
export function duracaoMs(caso: Caso, f: Fase, rodada: number | null, escala: number): number | null {
  if (f === "destaque") return null; // fecha pelos votos; o relógio de DESTAQUE.fechaS liga quando a maioria vota
  if (rodada && caso.rodadas[rodada - 1]?.visita) return null;
  const d = caso.duracoes_s ?? { ...DURACOES_PADRAO_S, rodadas: [...DURACOES_PADRAO_S.rodadas] };
  const s = rodada ? (d.rodadas[rodada - 1] ?? d.rodadas.at(-1)!) : f === "abertura" ? d.abertura : f === "acusacao" ? d.acusacao : d.revelacao;
  return s === "sem_limite" ? null : Math.round(s * 1000 * escala);
}

export const ativos = (e: Estado) => e.detetives.filter((d) => d.situacao === "ativa");

/**
 * Presente (v3): quem está com sinal ou perdeu o sinal há pouco (a tela do celular apagou).
 * Quem não apareceu desde o último "Continuar" tem semSinalDesde nulo e não conta.
 */
export function presentes(e: Estado, agora: number) {
  const espera = PRESENCA.esperaSemSinalS * 1000 * e.partida.escalaTempo;
  return ativos(e).filter((d) => d.comSinal || (!!d.semSinalDesde && agora - d.semSinalDesde.getTime() < espera));
}

/**
 * Todo mundo que conta já tocou em "Pronto" (na acusação: já confirmou)?
 * Fase com relógio: contam todos os ativos (v2: na rodada, só quem tem sinal).
 * Fase sem limite: contam os presentes.
 */
export function todosDecidiram(e: Estado, agora: number): boolean {
  const r = rodadaAtual(e);
  if (!r) return false;
  if (e.visitaAcoes.some((a) => a.mostradaEm && !a.resolvidaEm)) return false; // a visita espera a resposta
  if (e.perguntasFeitas.some((p) => !p.respondidaEm)) return false; // e o interrogatório também
  if (r.fase === "destaque") {
    const votaram = new Set(e.destaqueVotos.map((v) => v.eleitorId));
    const contam = presentes(e, agora);
    return contam.length > 0 && contam.every((d) => votaram.has(d.id));
  }
  const semLimite = r.duracaoMs === null;
  const acusacao = r.fase === "acusacao";
  const rodada = r.fase === "rodada";
  if (!semLimite && !acusacao && !rodada) return false; // abertura e revelação com relógio
  const contam = semLimite ? presentes(e, agora) : ativos(e).filter((d) => d.comSinal || acusacao || e.partida.regras === "v1");
  const tentativa = tentativaAtual(e);
  const decidiram = new Set(
    acusacao
      ? e.acusacoes
          // Segunda tentativa: quem lacrou na primeira e saiu não trava ninguém; fica com a dela.
          .filter((a) => a.confirmadaEm && (a.tentativa === tentativa || (a.tentativa < tentativa && !e.detetives.find((d) => d.id === a.detetiveId)?.comSinal)))
          .map((a) => a.detetiveId)
      : e.prontos.filter((p) => p.rodadaId === r.id).map((p) => p.detetiveId),
  );
  return contam.length >= (semLimite ? PRESENCA.minimo : 1) && contam.every((d) => decidiram.has(d.id));
}

export const maisDaMetade = (n: number) => Math.floor(n / 2) + 1;
export const metade = (n: number) => Math.max(1, Math.ceil(n / 2));

/** v3. Pausar: metade dos presentes. Continuar: mais da metade de quem está ligado agora, e pelo menos 2. */
export function votosNecessarios(e: Estado, agora: number): number {
  if (e.partida.pausa !== "guardada") return metade(presentes(e, agora).length);
  return Math.max(PRESENCA.minimo, maisDaMetade(ativos(e).filter((d) => d.comSinal).length));
}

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
    .filter((r) => r.numero && r.terminouEm)
    .sort((a, b) => a.numero - b.numero);
  return terminadas.map(({ numero: n }) => {
    const minhas = e.entregues.filter((p) => p.mesaOrigemId === detetiveId && p.rodada === n);
    return minhas.every((p) => p.contaPonto) ? "aberto" : "fechado";
  });
}

// ---------- Acusação em duas tentativas (regras v3, seção 3) ----------

/** 1 na primeira; 2 depois que a primeira terminou dividida. Fora da acusação, a última que houve. */
export const tentativaAtual = (e: Estado) => Math.max(1, e.rodadas.filter((r) => r.fase === "acusacao").length);

type Marcada = Pick<E.Acusacao, "suspeito" | "arma" | "local" | "confirmadaEm">;
/** Lacrou ou, se o tempo acabou antes, deixou os três itens marcados. */
export const acusou = (a: Marcada | undefined) => !!a && (!!a.confirmadaEm || (!!a.suspeito && !!a.arma && !!a.local));

/** A acusação que vale para a mesa: a tentativa mais nova em que acusou; sem nenhuma, a mais nova que houver. */
export function acusacaoQueVale(e: Estado, detetiveId: string): E.Acusacao | undefined {
  const dela = e.acusacoes.filter((a) => a.detetiveId === detetiveId).sort((a, b) => b.tentativa - a.tentativa);
  return dela.find(acusou) ?? dela[0];
}

/** Lacrou em alguma tentativa. */
export const lacrou = (e: Estado, detetiveId: string) => e.acusacoes.some((a) => a.detetiveId === detetiveId && a.confirmadaEm);

/**
 * Nenhuma combinação igual passou da metade de quem conta (mesma conta de pontos.ts: quem acusou,
 * e quem está ativo com sinal sem ter acusado). Sem nenhuma acusação, não está dividida.
 */
export function acusacaoDividida(e: Estado): boolean {
  const contam = e.detetives
    .map((d) => ({ d, a: acusacaoQueVale(e, d.id) }))
    .filter(({ d, a }) => acusou(a) || (d.situacao === "ativa" && d.comSinal));
  // Ninguém acusou (o tempo acabou com a mesa parada): não há o que desempatar.
  if (!contam.some(({ a }) => acusou(a))) return false;
  const n = new Map<string, number>();
  for (const { a } of contam) if (acusou(a)) n.set(`${a!.suspeito}|${a!.arma}|${a!.local}`, (n.get(`${a!.suspeito}|${a!.arma}|${a!.local}`) ?? 0) + 1);
  return ![...n.values()].some((k) => k * 2 > contam.length);
}
