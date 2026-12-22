// Relógio e passagem de fase. O fim oficial está em rodada.termina_em, no banco.
import { and, eq, isNull, notInArray } from "drizzle-orm";
import { esquema as t } from "../db/index.ts";
import type { Ctx } from "./contexto.ts";
import { aoMudarDeFase, aoRetomar } from "./delegado.ts";
import { ACUSACAO } from "@caso-aberto/compartilhado";
import { acusacaoDividida, duracaoMs, emAndamento, proximaFase, rodadaAtual, tentativaAtual } from "./estado.ts";
import { recarregar } from "./contexto.ts";
import { abreDestaque } from "./destaque.ts";
import { gravarPontos } from "./revelacao.ts";
import { aoEntrarNaVisita, limparVisita } from "./visita.ts";
import { abrirNoFim, conteudoTrancado } from "./senha.ts";
import { fecharNoFim } from "./interrogatorio.ts";

export type MotivoFim = "tempo" | "todos_prontos" | "todos_acusaram" | "todos_votaram" | "sem_votantes" | "comecou";

export async function avancarFase(ctx: Ctx, motivo: MotivoFim, casosDir: string) {
  const { tx, agora } = ctx;
  const partidaId = ctx.e.partida.id;
  const atual = rodadaAtual(ctx.e);
  if (atual) await tx.update(t.rodada).set({ terminouEm: agora, motivoFim: motivo }).where(eq(t.rodada.id, atual.id));
  await recarregar(ctx); // os dossiês da rodada que acabou já contam nos pontos
  // Aparelho que ninguém abriu: o conteúdo chega assim mesmo ao fim do capítulo.
  if (atual?.fase === "rodada" && atual.numero) await abrirNoFim(ctx, atual.numero);

  // Regras v3, seção 3: a equipe dividida ganha mais uma tentativa, uma vez só.
  if (atual?.fase === "acusacao" && tentativaAtual(ctx.e) < ACUSACAO.tentativas && acusacaoDividida(ctx.e)) {
    await novaTentativa(ctx);
    return;
  }

  const proxima = proximaFase(ctx.e.partida, ctx.c.caso.rodadas.length);
  const { rodada: n } = proxima;
  const fase = proxima.fase === "destaque" && !abreDestaque(ctx.e, agora.getTime()) ? "encerrada" : proxima.fase;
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
    .set({ fase, rodada: n, ultimoPulsoEm: ctx.e.partida.pausa === "nao" ? agora : ctx.e.partida.ultimoPulsoEm, ...(fase === "encerrada" ? { encerradaEm: agora } : {}) })
    .where(eq(t.partida.id, partidaId));
  if (emAndamento(fase)) {
    const duracao = duracaoMs(ctx.c.caso, fase, n, ctx.e.partida.escalaTempo);
    await tx.insert(t.rodada).values({
      partidaId,
      fase,
      numero: n ?? 0,
      duracaoMs: duracao,
      comecouEm: agora,
      terminaEm: duracao === null ? null : new Date(agora.getTime() + duracao),
      // Fase que começa com a partida parada já nasce parada.
      restanteMsNaPausa: ctx.e.partida.pausa === "nao" ? null : duracao,
    });
  }
  if (n) {
    // O que está dentro do aparelho espera a senha (senha.ts).
    const trancadas = fase === "rodada" ? conteudoTrancado(ctx.c, n) : [];
    await tx
      .update(t.evidenciaEntregue)
      .set({ liberadaEm: agora })
      .where(
        and(
          eq(t.evidenciaEntregue.partidaId, partidaId),
          eq(t.evidenciaEntregue.rodada, n),
          isNull(t.evidenciaEntregue.liberadaEm),
          ...(trancadas.length ? [notInArray(t.evidenciaEntregue.evidenciaId, trancadas)] : []),
        ),
      );
  }
  await limparVotos(ctx);
  await limparVisita(ctx);
  await fecharNoFim(ctx);
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "fase_mudou", dados: { fase, rodada: n, motivo } });
  await aoEntrarNaVisita(ctx);
  await aoMudarDeFase(ctx);
}

/** Mesma fase, relógio novo. As acusações da primeira ficam; cada um lacra de novo (quem lacrou e saiu fica com a dela). */
async function novaTentativa(ctx: Ctx) {
  const { tx, agora } = ctx;
  const parada = ctx.e.partida.pausa !== "nao";
  const duracao = duracaoMs(ctx.c.caso, "acusacao", null, ctx.e.partida.escalaTempo);
  await tx.insert(t.rodada).values({
    partidaId: ctx.e.partida.id,
    fase: "acusacao",
    numero: 0,
    duracaoMs: duracao,
    comecouEm: agora,
    terminaEm: duracao === null ? null : new Date(agora.getTime() + duracao),
    restanteMsNaPausa: parada ? duracao : null,
  });
  if (!parada) await tx.update(t.partida).set({ ultimoPulsoEm: agora }).where(eq(t.partida.id, ctx.e.partida.id));
  await limparVotos(ctx);
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "acusacao_dividida", dados: { tentativa: tentativaAtual(ctx.e) } });
}

const limparVotos = (ctx: Ctx) => ctx.tx.delete(t.pausaVoto).where(eq(t.pausaVoto.partidaId, ctx.e.partida.id));

/** Para o relógio. `momento` é quando parou de verdade: depois de uma queda, o último pulso gravado. */
export async function pausar(ctx: Ctx, tipo: "tv_caiu" | "tecnica" | "guardada", momento: Date) {
  const r = rodadaAtual(ctx.e);
  if (!r || ctx.e.partida.pausa !== "nao") return;
  const restanteMsNaPausa =
    r.terminaEm && r.duracaoMs !== null ? Math.min(r.duracaoMs, Math.max(0, r.terminaEm.getTime() - momento.getTime())) : null;
  await ctx.tx.update(t.rodada).set({ restanteMsNaPausa }).where(eq(t.rodada.id, r.id));
  await ctx.tx.update(t.partida).set({ pausa: tipo, ultimoPulsoEm: momento }).where(eq(t.partida.id, ctx.e.partida.id));
  await recarregar(ctx);
}

/** O caso fica guardado até a maioria aceitar continuar. Se já estava parado, vale o tempo que faltava. */
export async function guardar(ctx: Ctx) {
  if (!rodadaAtual(ctx.e) || ctx.e.partida.pausa === "guardada") return;
  await pausar(ctx, "guardada", ctx.agora);
  await ctx.tx.update(t.partida).set({ pausa: "guardada" }).where(eq(t.partida.id, ctx.e.partida.id));
  await limparVotos(ctx);
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "pausa_mudou", dados: { pausa: "guardada" } });
}

export async function retomar(ctx: Ctx) {
  if (ctx.e.partida.pausa === "nao") return;
  const pausadaEm = ctx.e.partida.ultimoPulsoEm ?? ctx.agora;
  const r = rodadaAtual(ctx.e);
  if (r?.terminaEm) {
    const restante = r.restanteMsNaPausa ?? 0;
    await ctx.tx
      .update(t.rodada)
      .set({ terminaEm: new Date(ctx.agora.getTime() + restante), restanteMsNaPausa: null })
      .where(eq(t.rodada.id, r.id));
  }
  await limparVotos(ctx);
  // Outro dia: quem não apareceu não trava ninguém. Volta a contar assim que ligar o celular.
  if (ctx.e.partida.pausa === "guardada") {
    await ctx.tx.update(t.detetive).set({ semSinalDesde: null }).where(and(eq(t.detetive.partidaId, ctx.e.partida.id), eq(t.detetive.comSinal, false)));
  }
  await ctx.tx.update(t.partida).set({ pausa: "nao", ultimoPulsoEm: ctx.agora }).where(eq(t.partida.id, ctx.e.partida.id));
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "pausa_mudou", dados: { pausa: "nao" } });
  await aoRetomar(ctx, pausadaEm);
}
