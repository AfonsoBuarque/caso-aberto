// Cuidador das pistas de quem ficou sem sinal (docs/REGRAS-v3-proposta.md, seção 1).
// Ausente: mesa ativa sem sinal há mais de PRESENCA.esperaSemSinalS. O grupo escolhe quem cuida
// (mais da metade dos presentes); quem cuida lê e compartilha as pistas dela, inclusive as que chegam depois.
// Quem volta retoma tudo e vê o que foi compartilhado em seu nome (eu.pistas[].compartilhadaPor).
import { and, eq } from "drizzle-orm";
import type { VisaoComum } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import { ErroJogo, quemAtivo, recarregar, type Ctx } from "./contexto.ts";
import { ativos, maisDaMetade, presentes, type Estado } from "./estado.ts";

export function ausentes(e: Estado, agora: number) {
  const ali = new Set(presentes(e, agora).map((d) => d.id));
  return ativos(e).filter((d) => !ali.has(d.id));
}

const faseComCuidado = (e: Estado) => e.partida.fase === "rodada" || e.partida.fase === "acusacao";

/** Ausentes de quem esta mesa cuida agora. */
export function cuidaDe(e: Estado, cuidadorId: string, agora: number): string[] {
  if (!faseComCuidado(e)) return [];
  const longe = new Set(ausentes(e, agora).map((d) => d.id));
  return e.cuidados.filter((c) => c.cuidadorId === cuidadorId && longe.has(c.ausenteId)).map((c) => c.ausenteId);
}

/** Pistas pessoais liberadas e não compartilhadas que esta mesa guarda: as dela e as de quem ela cuida. Trava 3. */
export function pistasGuardadas(e: Estado, detetiveId: string, agora: number): number {
  const donos = new Set([detetiveId, ...cuidaDe(e, detetiveId, agora)]);
  return e.entregues.filter((x) => donos.has(x.detentorId) && x.liberadaEm && !x.compartilhadaEm).length;
}

function noCuidado(ctx: Ctx, detetiveId: string, ausenteMesa: number) {
  const d = quemAtivo(ctx, detetiveId);
  if (!faseComCuidado(ctx.e)) throw new ErroJogo("fase_errada");
  const ausente = ausentes(ctx.e, ctx.agora.getTime()).find((x) => x.mesa === ausenteMesa);
  if (!ausente) throw new ErroJogo("nao_ausente");
  return { d, ausente };
}

/** Qualquer presente propõe e já vota. Proposta nova troca a que está aberta. */
export async function propor(ctx: Ctx, detetiveId: string, ausenteMesa: number, cuidadorMesa: number) {
  const { d, ausente } = noCuidado(ctx, detetiveId, ausenteMesa);
  const cuidador = presentes(ctx.e, ctx.agora.getTime()).find((x) => x.mesa === cuidadorMesa);
  if (!cuidador) throw new ErroJogo("cuidador_invalido");
  const proposta = { propostoId: cuidador.id, votos: [d.id], propostoEm: ctx.agora };
  await ctx.tx
    .insert(t.cuidado)
    .values({ partidaId: ctx.e.partida.id, ausenteId: ausente.id, ...proposta })
    .onConflictDoUpdate({ target: [t.cuidado.partidaId, t.cuidado.ausenteId], set: proposta });
  ctx.avisos.push({ tipo: "cuidado_mudou", mesa: ausente.mesa });
  await recarregar(ctx);
  await decidir(ctx, ausente.id);
}

/** `quero: false` tira o voto; sem nenhum voto, a proposta cai. */
export async function votar(ctx: Ctx, detetiveId: string, ausenteMesa: number, quero: boolean) {
  const { d, ausente } = noCuidado(ctx, detetiveId, ausenteMesa);
  const linha = ctx.e.cuidados.find((c) => c.ausenteId === ausente.id && c.propostoId);
  if (!linha) throw new ErroJogo("sem_proposta_cuidador");
  const votos = quero ? [...new Set([...linha.votos, d.id])] : linha.votos.filter((v) => v !== d.id);
  await ctx.tx
    .update(t.cuidado)
    .set(votos.length ? { votos } : { votos: [], propostoId: null, propostoEm: null })
    .where(and(eq(t.cuidado.partidaId, ctx.e.partida.id), eq(t.cuidado.ausenteId, ausente.id)));
  ctx.avisos.push({ tipo: "cuidado_mudou", mesa: ausente.mesa });
  await recarregar(ctx);
  await decidir(ctx, ausente.id);
}

async function decidir(ctx: Ctx, ausenteId: string) {
  const linha = ctx.e.cuidados.find((c) => c.ausenteId === ausenteId);
  if (!linha?.propostoId) return;
  const ali = presentes(ctx.e, ctx.agora.getTime());
  const votos = linha.votos.filter((v) => ali.some((x) => x.id === v)).length;
  if (votos < maisDaMetade(ali.length)) return;
  await ctx.tx
    .update(t.cuidado)
    .set({ cuidadorId: linha.propostoId, cuidaDesde: ctx.agora, propostoId: null, votos: [], propostoEm: null })
    .where(and(eq(t.cuidado.partidaId, ctx.e.partida.id), eq(t.cuidado.ausenteId, ausenteId)));
  await recarregar(ctx);
}

/** Quem voltou retoma as próprias pistas: o cuidado acaba. Chamado quando o sinal volta. */
export async function voltou(ctx: Ctx, detetiveId: string) {
  if (!ctx.e.cuidados.some((c) => c.ausenteId === detetiveId)) return;
  await ctx.tx.delete(t.cuidado).where(and(eq(t.cuidado.partidaId, ctx.e.partida.id), eq(t.cuidado.ausenteId, detetiveId)));
  ctx.avisos.push({ tipo: "cuidado_mudou", mesa: ctx.e.detetives.find((d) => d.id === detetiveId)?.mesa });
}

/** Igual na TV e nos celulares. Uma linha por ausente, só na rodada e na acusação. */
export function visaoCuidados(e: Estado, agora: number): VisaoComum["cuidados"] {
  if (!faseComCuidado(e)) return [];
  const mesa = (id: string | null) => e.detetives.find((d) => d.id === id)?.mesa ?? null;
  const ali = presentes(e, agora);
  return ausentes(e, agora).map((a) => {
    const c = e.cuidados.find((x) => x.ausenteId === a.id);
    const proposto = mesa(c?.propostoId ?? null);
    return {
      ausente: a.mesa,
      cuidador: mesa(c?.cuidadorId ?? null),
      proposta:
        proposto === null
          ? null
          : {
              cuidador: proposto,
              mesas: ali.filter((d) => c!.votos.includes(d.id)).map((d) => d.mesa),
              precisa: maisDaMetade(ali.length),
            },
    };
  });
}
