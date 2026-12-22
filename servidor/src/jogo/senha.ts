// Capítulo do tipo "aparelho" (docs/REGRAS-v3-proposta.md, seção 1; revisão L1).
// O conteúdo do aparelho (comuns e pessoais em `aparelho.conteudo`) fica trancado até alguém acertar
// a senha, até o grupo pedir uma dica a mais do que há, ou até o capítulo acabar.
// Tudo fica em senha_acao: depois de um reinício, as senhas tentadas e as dicas são as mesmas.
// A senha nunca passa por aqui: quem confere é uma função que vem de fora (segredo/), só com o palpite.
import { and, eq, inArray, isNull } from "drizzle-orm";
import { SENHA, type Aparelho, type VisaoAparelho } from "@caso-aberto/compartilhado";
import type { CasoCarregado } from "../caso/carregar.ts";
import { esquema as t } from "../db/index.ts";
import { ErroJogo, quemAtivo, recarregar, type Ctx } from "./contexto.ts";
import { metade, presentes, rodadasLiberadas, type Estado } from "./estado.ts";

/** Recebe o capítulo e o palpite já normalizado; diz se é uma das senhas do segredo. */
export type ConfereSenha = (capitulo: number, normal: string) => Promise<boolean>;

/** Sem maiúsculas, acentos, espaços nem pontuação: "Rosa-1987" e "rosa 1987" são a mesma senha. */
export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const aparelhoDo = (c: CasoCarregado, n: number): Aparelho | undefined => c.caso.rodadas[n - 1]?.aparelho;

/** Capítulo de agora, se ele tem aparelho. */
function aparelhoAgora(c: CasoCarregado, e: Estado): { n: number; ap: Aparelho } | undefined {
  if (e.partida.fase !== "rodada" || !e.partida.rodada) return undefined;
  const ap = aparelhoDo(c, e.partida.rodada);
  return ap ? { n: e.partida.rodada, ap } : undefined;
}

const doCapitulo = (e: Estado, n: number) => e.senhas.filter((s) => s.rodada === n);
const dicasUsadas = (e: Estado, n: number) => doCapitulo(e, n).filter((s) => s.tipo === "dica").length;
const erradas = (e: Estado, n: number) => doCapitulo(e, n).filter((s) => s.tipo === "tentar" && !s.certa);

/** O aparelho do capítulo `n` já abriu (ou não há aparelho). */
export function aberto(c: CasoCarregado, e: Estado, n: number): boolean {
  const ap = aparelhoDo(c, n);
  if (!ap) return true;
  const linhas = doCapitulo(e, n);
  if (linhas.some((s) => s.certa || s.tipo === "fim") || dicasUsadas(e, n) > ap.dicas.length) return true;
  // Capítulo que já passou conta como aberto (partidas de antes desta regra não têm a linha "fim").
  if (!(e.partida.fase === "rodada" && e.partida.rodada === n)) return rodadasLiberadas(e.partida, c.caso.rodadas.length) > n || e.partida.fase !== "rodada";
  return false;
}

/** A evidência está dentro de um aparelho ainda fechado. */
export function trancada(c: CasoCarregado, e: Estado, id: string): boolean {
  return c.caso.rodadas.some((r) => r.aparelho?.conteudo.includes(id) && !aberto(c, e, r.numero));
}

/** Capítulo de agora tem aparelho fechado: o "Pronto" ainda não vale. */
export const aparelhoFechado = (c: CasoCarregado, e: Estado) => {
  const a = aparelhoAgora(c, e);
  return !!a && !aberto(c, e, a.n);
};

/** Ids que ficam de fora ao liberar o capítulo `n`. */
export const conteudoTrancado = (c: CasoCarregado, n: number) => aparelhoDo(c, n)?.conteudo ?? [];

const assunto = (n: number) => `senha_dica:${n}`;

function votos(e: Estado, n: number, agora: number) {
  const contam = new Set(presentes(e, agora).map((d) => d.id));
  const ids = e.visitaVotos.filter((v) => v.assunto === assunto(n) && contam.has(v.detetiveId)).map((v) => v.detetiveId);
  return { mesas: e.detetives.filter((d) => ids.includes(d.id)).map((d) => d.mesa), contam: contam.size };
}

export function visaoAparelho(c: CasoCarregado, e: Estado, agora: number, midia: (rel?: string) => string | undefined): VisaoAparelho | null {
  const a = aparelhoAgora(c, e);
  if (!a) return null;
  const { n, ap } = a;
  const mesaDe = new Map(e.detetives.map((d) => [d.id, d.mesa]));
  const linhas = doCapitulo(e, n);
  const certa = linhas.find((s) => s.certa);
  const usadas = dicasUsadas(e, n);
  const abriu = certa
    ? { como: "senha" as const, mesa: mesaDe.get(certa.detetiveId ?? "") ?? null }
    : usadas > ap.dicas.length
      ? { como: "dica" as const, mesa: null }
      : linhas.some((s) => s.tipo === "fim")
        ? { como: "fim" as const, mesa: null }
        : null;
  const ditas = erradas(e, n);
  const v = votos(e, n, agora);
  const imagem = midia(ap.imagem);
  return {
    nome: ap.nome,
    ...(imagem ? { imagem } : {}),
    ...(ap.tela ? { tela: ap.tela } : {}),
    aberto: !!abriu,
    abriu,
    erradas: ditas.map((s) => ({ palpite: s.palpite ?? "", mesa: mesaDe.get(s.detetiveId ?? "") ?? null })),
    dica: {
      liberada: !abriu && ditas.length >= SENHA.erradasParaDica,
      textos: ap.dicas.slice(0, usadas),
      abreNaProxima: usadas >= ap.dicas.length,
      mesas: v.mesas,
      precisa: metade(v.contam),
    },
  };
}

// ---------- Jogadas ----------

function naTrava(ctx: Ctx, detetiveId: string) {
  const d = quemAtivo(ctx, detetiveId);
  const a = aparelhoAgora(ctx.c, ctx.e);
  if (!a || aberto(ctx.c, ctx.e, a.n)) throw new ErroJogo("sem_aparelho");
  return { d, ...a };
}

export async function tentar(ctx: Ctx, detetiveId: string, palpite: string, confere: ConfereSenha) {
  const { d, n } = naTrava(ctx, detetiveId);
  const normal = normalizar(palpite);
  if (!normal) throw new ErroJogo("senha_invalida");
  if (doCapitulo(ctx.e, n).some((s) => s.normal === normal)) throw new ErroJogo("senha_repetida");
  const certa = await confere(n, normal);
  await ctx.tx.insert(t.senhaAcao).values({ partidaId: ctx.e.partida.id, rodada: n, tipo: "tentar", detetiveId: d.id, palpite: palpite.trim(), normal, certa, em: ctx.agora });
  await recarregar(ctx);
  if (certa) await abrir(ctx, n, "senha", d.mesa);
  else ctx.avisos.push({ tipo: "senha_errada", mesa: d.mesa, dados: { palpite: palpite.trim() } });
  return { certa };
}

/** Metade dos presentes. Uma dica a mais do que há abre o aparelho. */
export async function pedirDica(ctx: Ctx, detetiveId: string, quero: boolean) {
  const { d, n, ap } = naTrava(ctx, detetiveId);
  if (erradas(ctx.e, n).length < SENHA.erradasParaDica) throw new ErroJogo("dica_senha_fechada");
  const partidaId = ctx.e.partida.id;
  if (quero) await ctx.tx.insert(t.visitaVoto).values({ partidaId, detetiveId: d.id, assunto: assunto(n) }).onConflictDoNothing();
  else
    await ctx.tx
      .delete(t.visitaVoto)
      .where(and(eq(t.visitaVoto.partidaId, partidaId), eq(t.visitaVoto.detetiveId, d.id), eq(t.visitaVoto.assunto, assunto(n))));
  ctx.avisos.push({ tipo: "senha_votou", mesa: d.mesa, dados: { quero } });
  await recarregar(ctx);
  const r = votos(ctx.e, n, ctx.agora.getTime());
  if (!r.mesas.length || r.mesas.length < metade(r.contam)) return;
  await ctx.tx.delete(t.visitaVoto).where(and(eq(t.visitaVoto.partidaId, partidaId), eq(t.visitaVoto.assunto, assunto(n))));
  await ctx.tx.insert(t.senhaAcao).values({ partidaId, rodada: n, tipo: "dica", em: ctx.agora });
  await recarregar(ctx);
  const usadas = dicasUsadas(ctx.e, n);
  if (usadas > ap.dicas.length) await abrir(ctx, n, "dica", null);
  else ctx.avisos.push({ tipo: "senha_dica", dados: { numero: usadas } });
}

/** Ao sair do capítulo com o aparelho fechado: o conteúdo vai para os detetives assim mesmo. */
export async function abrirNoFim(ctx: Ctx, n: number) {
  if (!aparelhoDo(ctx.c, n) || aberto(ctx.c, ctx.e, n)) return;
  await ctx.tx.insert(t.senhaAcao).values({ partidaId: ctx.e.partida.id, rodada: n, tipo: "fim", em: ctx.agora });
  await recarregar(ctx);
  await abrir(ctx, n, "fim", null);
}

async function abrir(ctx: Ctx, n: number, como: "senha" | "dica" | "fim", mesa: number | null) {
  const conteudo = conteudoTrancado(ctx.c, n);
  if (conteudo.length) {
    await ctx.tx
      .update(t.evidenciaEntregue)
      .set({ liberadaEm: ctx.agora })
      .where(
        and(
          eq(t.evidenciaEntregue.partidaId, ctx.e.partida.id),
          inArray(t.evidenciaEntregue.evidenciaId, conteudo),
          isNull(t.evidenciaEntregue.liberadaEm),
        ),
      );
  }
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "aparelho_aberto", ...(mesa !== null ? { mesa } : {}), dados: { como } });
}
