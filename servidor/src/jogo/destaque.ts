// Destaque da equipe (docs/REGRAS-v3-proposta.md, fim da seção 4; aprovado em 21/12/2026).
// Fase "destaque", entre a revelação e os créditos (encerrada). Voto secreto e definitivo, um por detetive.
// Nada aqui vai às telas além de quem já votou (para "Voto registrado") e, no fim, quem é o destaque.
import { eq } from "drizzle-orm";
import { DESTAQUE, type VisaoDestaque } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import { ErroJogo, quemAtivo, recarregar, type Ctx } from "./contexto.ts";
import { maisDaMetade, presentes, rodadaAtual, todosDecidiram, type Estado } from "./estado.ts";
import { finalDoCaso } from "./revelacao.ts";

/** Caso resolvido nas regras v3. A pasta de revisão ainda não existe: por enquanto, resolver é achar o culpado. */
const resolvido = (e: Estado) => finalDoCaso(!!e.partida.casoResolvido, null) === "resolvido";

/** A votação abre só com o caso resolvido e DESTAQUE.minVotantes presentes no fim da revelação. */
export const abreDestaque = (e: Estado, agora: number) => resolvido(e) && presentes(e, agora).length >= DESTAQUE.minVotantes;

/**
 * A votação abriu, mas a espera de "sem sinal" venceu e sobraram menos de DESTAQUE.minVotantes presentes
 * sem ninguém ter votado: fecha sem votação (como se não tivesse aberto).
 */
export const semVotantes = (e: Estado, agora: number) =>
  e.partida.fase === "destaque" && e.destaqueVotos.length === 0 && presentes(e, agora).length < DESTAQUE.minVotantes;

/** Fechou sem nenhum voto gravado: para as telas, não houve votação. */
const naoHouve = (e: Estado) => e.partida.fase === "encerrada" && e.destaqueVotos.length === 0;

/**
 * Pode receber voto quem jogou pelo menos metade dos capítulos (tocou em "Pronto" neles) ou deixou a
 * acusação lacrada. Vale também para quem já saiu da sala.
 */
export function podemReceber(e: Estado, totalCapitulos: number) {
  const capitulos = new Set(e.rodadas.filter((r) => r.fase === "rodada").map((r) => r.id));
  const minimo = Math.ceil(totalCapitulos / 2);
  return e.detetives.filter(
    (d) =>
      e.acusacoes.some((a) => a.detetiveId === d.id && a.confirmadaEm) ||
      e.prontos.filter((p) => p.detetiveId === d.id && capitulos.has(p.rodadaId)).length >= minimo,
  );
}

/** Conta pura. Quem chegou ao topo com DESTAQUE.minVotos ou mais (empate divide). Abstenção não conta. */
export function destaques(votos: Array<{ alvoId: string | null }>): string[] {
  const n = new Map<string, number>();
  for (const v of votos) if (v.alvoId) n.set(v.alvoId, (n.get(v.alvoId) ?? 0) + 1);
  const topo = Math.max(0, ...n.values());
  return topo < DESTAQUE.minVotos ? [] : [...n].filter(([, k]) => k === topo).map(([id]) => id);
}

/** `mesa` null = abster. Definitivo: votar de novo é recusado. */
export async function votar(ctx: Ctx, detetiveId: string, mesa: number | null, avancar: (ctx: Ctx) => Promise<void>) {
  const d = quemAtivo(ctx, detetiveId);
  const { e } = ctx;
  if (e.partida.fase !== "destaque") throw new ErroJogo("fase_errada");
  if (e.destaqueVotos.some((v) => v.eleitorId === d.id)) throw new ErroJogo("voto_registrado");
  let alvoId: string | null = null;
  if (mesa !== null) {
    const alvo = e.detetives.find((x) => x.mesa === mesa);
    if (alvo?.id === d.id) throw new ErroJogo("voto_em_si");
    if (!alvo || !podemReceber(e, ctx.c.caso.rodadas.length).some((x) => x.id === alvo.id)) throw new ErroJogo("nao_pode_receber");
    alvoId = alvo.id;
  }
  await ctx.tx.insert(t.destaqueVoto).values({ eleitorId: d.id, partidaId: e.partida.id, alvoId, votadoEm: ctx.agora });
  ctx.avisos.push({ tipo: "destaque_votou", mesa: d.mesa }); // igual para voto e abstenção
  await recarregar(ctx);
  // Com a partida parada, o voto fica gravado; a votação fecha no pulso do motor depois de retomar.
  if (ctx.e.partida.pausa === "nao" && todosDecidiram(ctx.e, ctx.agora.getTime())) return avancar(ctx);

  // A maioria votou: liga o relógio de DESTAQUE.fechaS. Com a partida parada, ele começa parado.
  const r = rodadaAtual(ctx.e);
  if (r && r.duracaoMs === null && ctx.e.destaqueVotos.length >= maisDaMetade(presentes(ctx.e, ctx.agora.getTime()).length)) {
    const duracaoMs = Math.round(DESTAQUE.fechaS * 1000 * ctx.e.partida.escalaTempo);
    const parada = ctx.e.partida.pausa !== "nao";
    await ctx.tx
      .update(t.rodada)
      .set({ duracaoMs, terminaEm: new Date(ctx.agora.getTime() + duracaoMs), restanteMsNaPausa: parada ? duracaoMs : null })
      .where(eq(t.rodada.id, r.id));
    await recarregar(ctx);
  }
}

/** Igual na TV e nos celulares. null fora da votação e quando ela não abriu. */
export function visaoDestaque(e: Estado, agora: number): VisaoDestaque | null {
  const f = e.partida.fase;
  const r = e.rodadas.find((x) => x.fase === "destaque");
  if (!r || (f !== "destaque" && f !== "encerrada") || naoHouve(e)) return null;
  const votou = new Set(e.destaqueVotos.map((v) => v.eleitorId));
  const quem = e.detetives.filter((d) => votou.has(d.id) || presentes(e, agora).some((p) => p.id === d.id));
  const mesaDe = (id: string) => e.detetives.find((d) => d.id === id)?.mesa;
  const votando = f === "destaque";
  return {
    estado: votando ? "votando" : "fechado",
    votantes: quem.map((d) => ({ mesa: d.mesa, registrado: votou.has(d.id) })).sort((a, b) => a.mesa - b.mesa),
    fechaEm: votando && e.partida.pausa === "nao" ? (r.terminaEm?.getTime() ?? null) : null,
    mesas: votando ? [] : destaques(e.destaqueVotos).flatMap((id) => mesaDe(id) ?? []).sort((a, b) => a - b),
  };
}

/** Só no celular: em quem dá para votar (sem a própria mesa) e se o voto já foi registrado. */
export function meuDestaque(e: Estado, detetiveId: string, totalCapitulos: number) {
  if (!e.rodadas.some((x) => x.fase === "destaque") || (e.partida.fase !== "destaque" && e.partida.fase !== "encerrada") || naoHouve(e)) return null;
  return {
    candidatos: podemReceber(e, totalCapitulos).filter((d) => d.id !== detetiveId).map((d) => d.mesa).sort((a, b) => a - b),
    registrado: e.destaqueVotos.some((v) => v.eleitorId === detetiveId),
  };
}
