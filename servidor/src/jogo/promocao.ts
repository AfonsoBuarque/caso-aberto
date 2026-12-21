// Promoção (docs/REGRAS-v3-proposta.md, seção 4; provisória). É promovido quem registrou primeiro
// a prova certa, pela ordem do servidor, e quem também registrou certo na janela que esse registro abriu.
// Os números ficam em PROMOCAO (compartilhado/src/regras.ts).
import { eq, sql } from "drizzle-orm";
import { PROMOCAO, type Objetivo } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import type { Ctx } from "./contexto.ts";

/**
 * Próximo número de ordem da partida. Roda dentro da transação da jogada: a fila da sala e o
 * bloqueio da linha da partida atendem um registro de cada vez, então nunca há dois iguais.
 */
export async function proximaOrdem(ctx: Ctx): Promise<number> {
  const [r] = await ctx.tx
    .update(t.partida)
    .set({ ordemRegistros: sql`${t.partida.ordemRegistros} + 1` })
    .where(eq(t.partida.id, ctx.e.partida.id))
    .returning({ ordem: t.partida.ordemRegistros });
  return r!.ordem;
}

/** Um registro individual de promoção (um por detetive e objetivo). */
export interface Registro {
  objetivo: Objetivo;
  detetiveId: string;
  /** Número de ordem do servidor. Decide quem foi o primeiro. */
  ordem: number;
  /** Hora do servidor do registro. Decide a janela. */
  em: Date;
  /** A resposta estava certa. */
  certo: boolean;
  /** Cumpria as travas (prova anexada, nenhuma pista guardada, pasta toda certa). Senão conta só para o grupo. */
  concorre: boolean;
}

/**
 * Conta pura, sem banco. Em cada objetivo, o primeiro registro certo que concorre (menor número de ordem)
 * abre a janela; entra quem também registrou certo e concorre até `janelaS` depois. Registro errado
 * não conta como primeiro nem trava os outros. Quem já saiu da sala continua valendo.
 */
export function promovidos(registros: Registro[], casoResolvido: boolean, janelaS: number = PROMOCAO.janelaS): Registro[] {
  if (PROMOCAO.soComCasoResolvido && !casoResolvido) return [];
  const validos = registros.filter((r) => r.certo && r.concorre).sort((a, b) => a.ordem - b.ordem);
  const saida: Registro[] = [];
  for (const objetivo of new Set(validos.map((r) => r.objetivo))) {
    const deste = validos.filter((r) => r.objetivo === objetivo);
    const limite = deste[0]!.em.getTime() + janelaS * 1000;
    for (const r of deste) if (r.em.getTime() <= limite && !saida.some((x) => x.objetivo === objetivo && x.detetiveId === r.detetiveId)) saida.push(r);
  }
  return saida;
}
