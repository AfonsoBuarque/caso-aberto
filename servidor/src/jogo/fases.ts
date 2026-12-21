// Relógio e passagem de fase. O fim oficial está em rodada.termina_em, no banco.
import { and, eq, isNull } from "drizzle-orm";
import { esquema as t } from "../db/index.ts";
import type { Ctx } from "./contexto.ts";
import { aoMudarDeFase, aoRetomar } from "./delegado.ts";
import { duracaoMs, emAndamento, numeroDaRodada, proximaFase, rodadaAtual } from "./estado.ts";
import { recarregar } from "./contexto.ts";
import { gravarPontos } from "./revelacao.ts";

export type MotivoFim = "tempo" | "todos_prontos" | "todos_acusaram" | "comecou";

export async function avancarFase(ctx: Ctx, motivo: MotivoFim, casosDir: string) {
  const { tx, agora } = ctx;
  const partidaId = ctx.e.partida.id;
  const atual = rodadaAtual(ctx.e);
  if (atual) await tx.update(t.rodada).set({ terminouEm: agora, motivoFim: motivo }).where(eq(t.rodada.id, atual.id));
  await recarregar(ctx); // os dossiês da rodada que acabou já contam nos pontos

  const fase = proximaFase(ctx.e.partida.fase, ctx.c.caso.rodadas.length);
  if (fase === "acusacao") {
    // O mural trava: pedidos de desfazer em aberto caem.
    await tx
      .update(t.muralPedido)
      .set({ canceladoEm: agora })
      .where(and(eq(t.muralPedido.partidaId, partidaId), isNull(t.muralPedido.confirmadoEm), isNull(t.muralPedido.canceladoEm)));
  }
  if (fase === "revelacao") await gravarPontos(ctx, casosDir);

  await tx
    .update(t.partida)
    .set({ fase, ultimoPulsoEm: ctx.e.partida.pausa === "nao" ? agora : ctx.e.partida.ultimoPulsoEm, ...(fase === "encerrada" ? { encerradaEm: agora } : {}) })
    .where(eq(t.partida.id, partidaId));
  if (emAndamento(fase)) {
    const duracao = duracaoMs(ctx.c.caso, fase, ctx.e.partida.escalaTempo);
    await tx.insert(t.rodada).values({
      partidaId,
      fase,
      duracaoMs: duracao,
      comecouEm: agora,
      terminaEm: new Date(agora.getTime() + duracao),
      // Fase que começa com a partida parada já nasce parada.
      restanteMsNaPausa: ctx.e.partida.pausa === "nao" ? null : duracao,
    });
  }
  const n = numeroDaRodada(fase);
  if (n) {
    await tx
      .update(t.evidenciaEntregue)
      .set({ liberadaEm: agora })
      .where(and(eq(t.evidenciaEntregue.partidaId, partidaId), eq(t.evidenciaEntregue.rodada, n)));
  }
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "fase_mudou", dados: { fase, motivo } });
  await aoMudarDeFase(ctx);
}

/** Para o relógio. `momento` é quando parou de verdade: depois de uma queda, o último pulso gravado. */
export async function pausar(ctx: Ctx, tipo: "tv_caiu" | "tecnica", momento: Date) {
  const r = rodadaAtual(ctx.e);
  if (!r || ctx.e.partida.pausa !== "nao") return;
  const restanteMsNaPausa = Math.min(r.duracaoMs, Math.max(0, r.terminaEm.getTime() - momento.getTime()));
  await ctx.tx.update(t.rodada).set({ restanteMsNaPausa }).where(eq(t.rodada.id, r.id));
  await ctx.tx.update(t.partida).set({ pausa: tipo, ultimoPulsoEm: momento }).where(eq(t.partida.id, ctx.e.partida.id));
  await recarregar(ctx);
}

export async function retomar(ctx: Ctx) {
  if (ctx.e.partida.pausa === "nao") return;
  const pausadaEm = ctx.e.partida.ultimoPulsoEm ?? ctx.agora;
  const r = rodadaAtual(ctx.e);
  if (r) {
    const restante = r.restanteMsNaPausa ?? 0;
    await ctx.tx
      .update(t.rodada)
      .set({ terminaEm: new Date(ctx.agora.getTime() + restante), restanteMsNaPausa: null })
      .where(eq(t.rodada.id, r.id));
  }
  await ctx.tx.update(t.partida).set({ pausa: "nao", ultimoPulsoEm: ctx.agora }).where(eq(t.partida.id, ctx.e.partida.id));
  await recarregar(ctx);
  await aoRetomar(ctx, pausadaEm);
}
