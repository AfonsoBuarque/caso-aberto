// Fila do Delegado Chefe (docs/DELEGADO-CHEFE.md, seções 2 e 5).
// - Uma aparição por vez, com 30 s entre o fim de uma e o começo da outra.
// - No máximo 2 falas esperando; passou disso, a de pista mais antiga vai só para o Arquivo.
// - Falas de momento (abertura, rodada, acusação) passam na frente das de pista.
// - Na acusação e na revelação ele não comenta pistas.
// Tudo fica em delegado_fala, na mesma transação da jogada: depois de um reinício a fila é a mesma.
import { eq } from "drizzle-orm";
import { DELEGADO, type FalaDelegado } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import type { DelegadoFala } from "../db/esquema.ts";
import { idOpaco } from "./codigos.ts";
import type { Ctx } from "./contexto.ts";
import { falaNaTela, falasNaFila, type Estado } from "./estado.ts";

type Motivo = DelegadoFala["motivo"];

/**
 * A TV está ocupada com algo que o delegado precisa esperar: resposta de um suspeito ou "Mostrar na TV".
 * Nenhum dos dois existe na etapa 2; quando entrarem, a regra vai aqui.
 */
export function cenaOcupada(_e: Estado): boolean {
  return false;
}

/** Quando a próxima fala da fila pode começar (ms), ou null se não há o que mostrar. */
export function proximaFalaEm(e: Estado): number | null {
  if (e.partida.pausa !== "nao" || cenaOcupada(e) || !falasNaFila(e).length) return null;
  const fins = e.falas.flatMap((f) => (f.terminaEm ? [f.terminaEm.getTime()] : []));
  if (!fins.length) return 0;
  return Math.max(...fins) + DELEGADO.intervaloS * 1000 * e.partida.escalaTempo;
}

const ordem = (a: DelegadoFala, b: DelegadoFala) =>
  Number(a.motivo === "pista") - Number(b.motivo === "pista") || a.enfileiradaEm.getTime() - b.enfileiradaEm.getTime();

/** Põe na tela a próxima fala, se já pode, e manda para o Arquivo o que passar do limite. */
export async function andarFila(ctx: Ctx) {
  const pode = proximaFalaEm(ctx.e);
  if (pode !== null && pode <= ctx.agora.getTime()) {
    const f = falasNaFila(ctx.e).sort(ordem)[0]!;
    const fala = ctx.c.caso.delegado.falas.find((x) => x.id === f.falaId);
    const duracao = (fala?.duracao_s ?? 10) * 1000 * ctx.e.partida.escalaTempo;
    await gravar(ctx, f, { comecouEm: ctx.agora, terminaEm: new Date(ctx.agora.getTime() + duracao) });
    ctx.delegadoApareceu = true;
  }
  const fila = falasNaFila(ctx.e);
  const sobra = fila.length - DELEGADO.filaMaxima;
  if (sobra > 0) await arquivar(ctx, fila.filter((f) => f.motivo === "pista").slice(0, sobra));
}

async function enfileirar(ctx: Ctx, fala: FalaDelegado | undefined, motivo: Motivo) {
  if (!fala) return;
  const [nova] = await ctx.tx
    .insert(t.delegadoFala)
    .values({ partidaId: ctx.e.partida.id, falaId: fala.id, idPublico: idOpaco(), motivo, pista: fala.pista ?? null, enfileiradaEm: ctx.agora })
    .onConflictDoNothing()
    .returning();
  if (!nova) return; // já foi dita ou já está na fila
  ctx.e.falas.push(nova);
  await andarFila(ctx);
}

/** Primeira vez que a pista entra no mural. Chamado só por "prender", nunca por uma ligação. */
export const comentarPista = (ctx: Ctx, pista: string) =>
  enfileirar(ctx, ctx.c.caso.delegado.falas.find((f) => f.momento === "pista" && f.pista === pista), "pista");

/** Entrada numa fase nova. */
export async function aoMudarDeFase(ctx: Ctx) {
  const fase = ctx.e.partida.fase;
  if (fase === "acusacao" || fase === "revelacao" || fase === "encerrada") {
    // Ele não comenta pistas daqui em diante: o que esperava vai para o Arquivo e o que está na tela sai.
    await arquivar(ctx, falasNaFila(ctx.e).filter((f) => fase !== "acusacao" || f.motivo === "pista"));
    const naTela = falaNaTela(ctx.e, ctx.agora.getTime());
    if (naTela) await gravar(ctx, naTela, { terminaEm: ctx.agora });
  }
  const momento = ctx.c.caso.delegado.falas.find((f) => f.momento === fase);
  if (momento) await enfileirar(ctx, momento, fase === "abertura" ? "abertura" : fase === "acusacao" ? "acusacao" : "rodada");
}

/** Na volta de uma pausa, a fala que estava na tela quando parou começa de novo. */
export async function aoRetomar(ctx: Ctx, pausadaEm: Date) {
  const f = ctx.e.falas.find((x) => x.comecouEm && x.terminaEm && x.terminaEm > pausadaEm);
  if (f) {
    const duracao = f.terminaEm!.getTime() - f.comecouEm!.getTime();
    await gravar(ctx, f, { comecouEm: ctx.agora, terminaEm: new Date(ctx.agora.getTime() + duracao) });
    ctx.delegadoApareceu = true;
  }
  await andarFila(ctx);
}

async function arquivar(ctx: Ctx, falas: DelegadoFala[]) {
  for (const f of falas) {
    await gravar(ctx, f, { arquivadaEm: ctx.agora });
    ctx.avisos.push({ tipo: "delegado_arquivado", dados: { recado: f.idPublico } });
  }
}

async function gravar(ctx: Ctx, f: DelegadoFala, muda: Partial<Pick<DelegadoFala, "comecouEm" | "terminaEm" | "arquivadaEm">>) {
  await ctx.tx.update(t.delegadoFala).set(muda).where(eq(t.delegadoFala.id, f.id));
  Object.assign(f, muda);
}
