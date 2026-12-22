// O ÚNICO lugar que lê a solução. Só é chamado ao entrar na revelação (pontuação), para montar a revelação
// e para conferir a senha de um aparelho (senhaCerta, que só responde sim ou não).
// Nunca importe isto de um módulo que monta visão antes da revelação.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { segredoSchema, type Segredo } from "@caso-aberto/compartilhado";
import { idValidoDeCaso } from "../caso/carregar.ts";
import { normalizar } from "../jogo/senha.ts";

const cache = new Map<string, Promise<Segredo>>();

export function lerSegredo(casosDir: string, casoId: string): Promise<Segredo> {
  if (!idValidoDeCaso(casoId)) return Promise.reject(new Error("id de caso inválido"));
  let p = cache.get(casoId);
  if (!p) {
    p = readFile(path.join(casosDir, casoId, "jogo", "segredo.json"), "utf8").then((t) => segredoSchema.parse(JSON.parse(t)));
    p.catch(() => cache.delete(casoId));
    cache.set(casoId, p);
  }
  return p;
}

/** Só diz sim ou não: a senha nunca sai daqui. `normal` já vem normalizado (jogo/senha.ts). */
export async function senhaCerta(casosDir: string, casoId: string, capitulo: number, normal: string): Promise<boolean> {
  const { aparelhos } = await lerSegredo(casosDir, casoId);
  return !!aparelhos?.find((a) => a.capitulo === capitulo)?.senhas.some((s) => normalizar(s) === normal);
}
