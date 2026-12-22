// Capítulo do tipo "interrogatorio" (docs/REGRAS-v3-proposta.md, linhas 34 e 42).
// A vez roda pelas mesas, igual à visita (mesma partida.vez_mesa e os mesmos votos para passar).
// Quem está na vez escolhe uma pergunta a um suspeito; a resposta é fixa, toca na TV por duracao_s
// e depois fica no Arquivo. INTERROGATORIO.total perguntas por caso. Tudo em pergunta_feita, na
// transação da jogada: depois de um reinício, as feitas e a vez são as mesmas.
// Regra: a resposta de uma pergunta que ninguém escolheu nunca sai daqui.
import { and, eq, isNull } from "drizzle-orm";
import { INTERROGATORIO, type Depoimento, type VisaoInterrogatorio } from "@caso-aberto/compartilhado";
import type { CasoCarregado } from "../caso/carregar.ts";
import { esquema as t } from "../db/index.ts";
import { ErroJogo, quemAtivo, recarregar, type Ctx } from "./contexto.ts";
import { interrogatorioAtual, maisDaMetade, respondendo, type Estado } from "./estado.ts";
import { passarVez, vezDe, vezPublica, votar, votos } from "./visita.ts";

type Midia = (rel?: string) => string | undefined;

const perguntaDoCaso = (c: CasoCarregado, id: string) => c.caso.perguntas?.find((q) => q.id === id);

/** Hora (ms) em que acaba a resposta que está tocando; null se não há. */
export function respondendoAte(e: Estado): number | null {
  return respondendo(e)?.terminaEm.getTime() ?? null;
}

export function visaoInterrogatorio(c: CasoCarregado, e: Estado, agora: number, midia: Midia): VisaoInterrogatorio | null {
  const lista = interrogatorioAtual(c.caso, e);
  if (!lista) return null;
  const feitas = new Set(e.perguntasFeitas.map((p) => p.perguntaId));
  const r = respondendo(e);
  const q = r && perguntaDoCaso(c, r.perguntaId);
  const audio = midia(q?.audio);
  return {
    total: INTERROGATORIO.total,
    feitas: e.perguntasFeitas.length,
    ...vezPublica(e, agora),
    perguntas: lista.map((x) => ({ id: x.id, suspeito: x.suspeito, pergunta: x.pergunta, feita: feitas.has(x.id) })),
    respondendo:
      r && q
        ? { perguntaId: q.id, suspeito: q.suspeito, pergunta: q.pergunta, resposta: q.resposta, porMesa: r.mesa, ate: r.terminaEm.getTime(), ...(audio ? { audio } : {}) }
        : null,
  };
}

/** As respostas que já terminaram de tocar, de todos os capítulos, para o Arquivo. */
export function depoimentos(c: CasoCarregado, e: Estado, midia: Midia): Depoimento[] {
  const lista: Depoimento[] = [];
  for (const p of e.perguntasFeitas) {
    const q = perguntaDoCaso(c, p.perguntaId);
    if (!q || !p.respondidaEm) continue;
    const audio = midia(q.audio);
    lista.push({ perguntaId: q.id, ordem: p.ordem, capitulo: p.rodada, suspeito: q.suspeito, pergunta: q.pergunta, resposta: q.resposta, porMesa: p.mesa, ...(audio ? { audio } : {}) });
  }
  return lista;
}

// ---------- Jogadas ----------

function noInterrogatorio(ctx: Ctx, detetiveId: string) {
  const d = quemAtivo(ctx, detetiveId);
  const lista = interrogatorioAtual(ctx.c.caso, ctx.e);
  if (!lista) throw new ErroJogo("fase_errada");
  if (respondendo(ctx.e)) throw new ErroJogo("respondendo");
  return { d, lista };
}

export async function escolher(ctx: Ctx, detetiveId: string, perguntaId: string) {
  const { d, lista } = noInterrogatorio(ctx, detetiveId);
  if (vezDe(ctx.e) !== d.mesa) throw new ErroJogo("nao_e_sua_vez");
  const q = lista.find((x) => x.id === perguntaId);
  if (!q) throw new ErroJogo("pergunta_desconhecida");
  if (ctx.e.perguntasFeitas.some((p) => p.perguntaId === q.id)) throw new ErroJogo("pergunta_feita");
  const ordem = ctx.e.perguntasFeitas.length + 1;
  if (ordem > INTERROGATORIO.total) throw new ErroJogo("perguntas_acabaram");
  await ctx.tx.insert(t.perguntaFeita).values({
    partidaId: ctx.e.partida.id,
    perguntaId: q.id,
    rodada: ctx.e.partida.rodada!,
    ordem,
    detetiveId: d.id,
    mesa: d.mesa,
    em: ctx.agora,
    terminaEm: new Date(ctx.agora.getTime() + Math.round(q.duracao_s * 1000 * ctx.e.partida.escalaTempo)),
  });
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "pergunta_escolhida", mesa: d.mesa, dados: { perguntaId: q.id } });
}

/** Quem está na vez passa na hora. Dos outros, é voto: mais da metade dos outros presentes. */
export async function passar(ctx: Ctx, detetiveId: string, quero: boolean) {
  const { d } = noInterrogatorio(ctx, detetiveId);
  if (vezDe(ctx.e) === d.mesa) {
    if (quero) await passarVez(ctx);
    return;
  }
  await votar(ctx, d, "passar", quero);
  const vezId = ctx.e.detetives.find((x) => x.mesa === vezDe(ctx.e))?.id;
  const r = votos(ctx.e, "passar", ctx.agora.getTime(), vezId);
  if (r.mesas.length && r.mesas.length >= maisDaMetade(r.contam)) await passarVez(ctx);
}

/** Chamado pelo relógio quando a resposta acaba: vai para o Arquivo e a vez segue. */
export async function fecharResposta(ctx: Ctx) {
  const r = respondendo(ctx.e);
  if (!r || r.terminaEm.getTime() > ctx.agora.getTime()) return;
  await ctx.tx.update(t.perguntaFeita).set({ respondidaEm: ctx.agora }).where(eq(t.perguntaFeita.id, r.id));
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "pergunta_respondida", dados: { perguntaId: r.perguntaId } });
  if (interrogatorioAtual(ctx.c.caso, ctx.e)) await passarVez(ctx);
}

/** Na troca de capítulo (fim do relógio com a resposta tocando): a resposta conta como dada. */
export async function fecharNoFim(ctx: Ctx) {
  await ctx.tx
    .update(t.perguntaFeita)
    .set({ respondidaEm: ctx.agora })
    .where(and(eq(t.perguntaFeita.partidaId, ctx.e.partida.id), isNull(t.perguntaFeita.respondidaEm)));
}
