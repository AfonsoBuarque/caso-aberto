import { ERROS, type Aviso, type CodigoErro } from "@caso-aberto/compartilhado";
import type { CasoCarregado } from "../caso/carregar.ts";
import type { Detetive } from "../db/esquema.ts";
import type { Exec } from "../db/index.ts";
import { carregar, type Estado } from "./estado.ts";

/** Recusa de uma jogada. A transação volta atrás e nada é repassado. */
export class ErroJogo extends Error {
  constructor(public codigo: CodigoErro) {
    super(ERROS[codigo]);
  }
}

/** Tudo o que uma jogada precisa: a transação aberta e a partida lida dentro dela. */
export interface Ctx {
  tx: Exec;
  e: Estado;
  c: CasoCarregado;
  agora: Date;
  avisos: Array<Omit<Aviso, "seq">>;
  /** Uma fala do delegado começou nesta jogada. */
  delegadoApareceu: boolean;
}

/** Lê de novo a partida, com o que esta jogada já gravou. */
export async function recarregar(ctx: Ctx) {
  ctx.e = (await carregar(ctx.tx, ctx.e.partida.id))!;
}

export function quem(ctx: Ctx, detetiveId: string): Detetive {
  const d = ctx.e.detetives.find((x) => x.id === detetiveId);
  if (!d) throw new ErroJogo("sem_sessao");
  return d;
}

export function quemAtivo(ctx: Ctx, detetiveId: string): Detetive {
  const d = quem(ctx, detetiveId);
  if (d.situacao !== "ativa") throw new ErroJogo("nao_ativo");
  return d;
}
