// Capítulo do tipo "visita" (docs/REGRAS-v3-proposta.md, seção 2).
// O grupo mostra provas para alguém lembrar. Tudo fica em visita_acao e visita_voto, na mesma
// transação da jogada: depois de um reinício a vez, as provas tentadas e as dicas são as mesmas.
// Regra de ouro: nada que sai daqui diz se uma prova ajudou, qual serviria ou se há erro.
// `abre`, `correcao` e `resultado` nunca vão para as telas; a diferença só aparece na fala.
import { and, eq, isNull, like } from "drizzle-orm";
import { PRESENCA, VISITA, type Lembranca, type MotivoVisita, type VersaoLembranca, type Visita, type VisaoVisita, type LembrancaNoArquivo } from "@caso-aberto/compartilhado";
import type { CasoCarregado } from "../caso/carregar.ts";
import { esquema as t } from "../db/index.ts";
import type { Detetive, VisitaAcao } from "../db/esquema.ts";
import { compartilhar } from "./acoes.ts";
import { ErroJogo, quemAtivo, recarregar, type Ctx } from "./contexto.ts";
import { trancada } from "./senha.ts";
import { ativos, capituloDeVez, interrogatorioAtual, maisDaMetade, metade, presentes, respondendo, rodadasLiberadas, visitaAtual, type Estado } from "./estado.ts";

// ---------- Leitura ----------

/** A lembrança no arquivo do caso, com a visita e o capítulo dela. */
export function lembrancaDoCaso(c: CasoCarregado, id: string): { m: Lembranca; v: Visita; rodada: number } | undefined {
  for (const r of c.caso.rodadas) {
    const m = r.visita?.lembrancas.find((x) => x.id === id);
    if (m) return { m, v: r.visita!, rodada: r.numero };
  }
  return undefined;
}

const resolvidas = (e: Estado, lembrancaId: string) =>
  e.visitaAcoes
    .filter((a) => a.lembrancaId === lembrancaId && a.resolvidaEm)
    .sort((a, b) => a.resolvidaEm!.getTime() - b.resolvidaEm!.getTime());

const dicasUsadas = (e: Estado, lembrancaId: string) => resolvidas(e, lembrancaId).filter((a) => a.tipo === "dica").length;

/** Versões da lembrança, da primeira à mais nova. Vazio: ainda fechada. */
export function versoesDe(c: CasoCarregado, e: Estado, lembrancaId: string): VersaoLembranca[] {
  const achada = lembrancaDoCaso(c, lembrancaId);
  if (!achada) return [];
  const { m } = achada;
  const versoes: VersaoLembranca[] = [];
  let dicas = 0;
  for (const a of resolvidas(e, lembrancaId)) {
    if (a.tipo === "dica") dicas++;
    if (!versoes.length && a.resultado === "abriu") versoes.push({ texto: m.completa, prova: a.item });
    if (!versoes.length && a.tipo === "dica" && dicas >= VISITA.dicas) versoes.push({ texto: m.dicas.at(-1)!, prova: null });
    if (versoes.length === 1 && a.resultado === "corrigiu" && m.correcao) versoes.push({ texto: m.correcao.texto, prova: a.item });
  }
  return versoes;
}

const pendente = (e: Estado) => e.visitaAcoes.find((a) => a.mostradaEm && !a.resolvidaEm);
const proposta = (e: Estado) => e.visitaAcoes.find((a) => a.tipo === "contestar" && !a.mostradaEm);

/** Hora (ms) em que sai a resposta da prova na mesa; null se não há. */
export function lembrandoAte(e: Estado): number | null {
  const a = pendente(e);
  return a ? a.mostradaEm!.getTime() + VISITA.lembrandoS * 1000 * e.partida.escalaTempo : null;
}

/** Sem visita agora, ou todas as lembranças abertas e ninguém lembrando: o "Pronto" vale. */
export function visitaTerminada(ctx: Pick<Ctx, "c" | "e">): boolean {
  const v = visitaAtual(ctx.c.caso, ctx.e);
  if (!v) return true;
  return !pendente(ctx.e) && v.lembrancas.every((m) => versoesDe(ctx.c, ctx.e, m.id).length > 0);
}

const doCapitulo = (e: Estado) => e.visitaAcoes.filter((a) => a.rodada === e.partida.rodada);

const tentadas = (e: Estado, lembrancaId: string) =>
  resolvidas(e, lembrancaId).filter((a) => a.tipo === "mostrar" && a.resultado === "nada").map((a) => a.item!);

const contestacoesRestam = (e: Estado) => VISITA.contestacoes - doCapitulo(e).filter((a) => a.tipo === "contestar" && a.mostradaEm).length;

const dicaLiberada = (c: CasoCarregado, e: Estado, lembrancaId: string) =>
  !versoesDe(c, e, lembrancaId).length && tentadas(e, lembrancaId).length >= VISITA.provasParaDica && dicasUsadas(e, lembrancaId) < VISITA.dicas;

/** Votos que contam: só de quem está presente agora. */
export function votos(e: Estado, assunto: string, agora: number, menos?: string) {
  const contam = new Set(presentes(e, agora).filter((d) => d.id !== menos).map((d) => d.id));
  const ids = e.visitaVotos.filter((v) => v.assunto === assunto && contam.has(v.detetiveId)).map((v) => v.detetiveId);
  const mesas = e.detetives.filter((d) => ids.includes(d.id)).map((d) => d.mesa);
  return { mesas, contam: contam.size };
}

export const vezDe = (e: Estado) => e.partida.vezMesa ?? ativos(e)[0]?.mesa ?? 1;

export function visaoVisita(c: CasoCarregado, e: Estado, agora: number, midia: (rel?: string) => string | undefined): VisaoVisita | null {
  const v = e.partida.fase === "rodada" ? visitaAtual(c.caso, e) : undefined;
  if (!v) return null;
  const mesaDe = new Map(e.detetives.map((d) => [d.id, d.mesa]));
  const lembrando = lembrandoAte(e);
  const daqui = doCapitulo(e);
  const ultimaFala = daqui.filter((a) => a.resolvidaEm && a.fala).sort((a, b) => b.resolvidaEm!.getTime() - a.resolvidaEm!.getTime())[0];
  const mostradas = daqui.filter((a) => a.mostradaEm && a.tipo !== "dica").sort((a, b) => b.mostradaEm!.getTime() - a.mostradaEm!.getTime());
  const ultima = mostradas[0];
  const prop = proposta(e);
  const propVotos = votos(e, "contestar", agora);
  const imgPessoa = midia(v.pessoa.imagem);
  const imgLugar = midia(v.lugar?.imagem);
  const todasAbertas = v.lembrancas.every((m) => versoesDe(c, e, m.id).length > 0);

  return {
    pessoa: { nome: v.pessoa.nome, ...(v.pessoa.papel ? { papel: v.pessoa.papel } : {}), ...(imgPessoa ? { imagem: imgPessoa } : {}) },
    lugar: v.lugar ? { nome: v.lugar.nome, ...(imgLugar ? { imagem: imgLugar } : {}) } : null,
    selo: v.selo,
    fala: lembrando !== null ? null : ultimaFala ? { id: ultimaFala.id, texto: ultimaFala.fala! } : { id: "chegada", texto: v.chegada },
    lembrandoAte: lembrando,
    lembrancas: v.lembrancas.map((m, i) => {
      const versoes = versoesDe(c, e, m.id);
      const usadas = dicasUsadas(e, m.id);
      const dv = votos(e, `dica:${m.id}`, agora);
      return {
        id: m.id,
        numero: i + 1,
        comeco: m.comeco,
        estado: versoes.length ? "aberta" : "fechada",
        versoes,
        tentadas: tentadas(e, m.id),
        dica: {
          liberada: dicaLiberada(c, e, m.id),
          usadas,
          textos: m.dicas.slice(0, usadas),
          mesas: dv.mesas,
          precisa: metade(dv.contam),
        },
      };
    }),
    despedida: todasAbertas && !lembrando ? (v.despedida ?? null) : null,
    ...vezPublica(e, agora),
    mostrada: ultima
      ? {
          item: ultima.item!,
          porMesa: mesaDe.get(ultima.detetiveId ?? "") ?? 0,
          lembrancaId: ultima.lembrancaId,
          motivo: ultima.tipo === "mostrar" ? (ultima.motivo ?? null) : null,
          em: ultima.mostradaEm!.getTime(),
        }
      : null,
    contestacao: {
      restam: contestacoesRestam(e),
      proposta: prop
        ? { lembrancaId: prop.lembrancaId, item: prop.item!, porMesa: mesaDe.get(prop.detetiveId ?? "") ?? 0, mesas: propVotos.mesas, precisa: maisDaMetade(propVotos.contam) }
        : null,
    },
  };
}

/** A vez, igual na visita e no interrogatório: de quem é, se o celular caiu e os votos para passar. */
export function vezPublica(e: Estado, agora: number) {
  const vez = vezDe(e);
  const daVez = e.detetives.find((d) => d.mesa === vez);
  const passar = votos(e, "passar", agora, daVez?.id);
  const espera = PRESENCA.esperaSemSinalS * 1000 * e.partida.escalaTempo;
  const desde = daVez?.semSinalDesde?.getTime() ?? null;
  return {
    vezMesa: vez,
    vezSemSinal: daVez && !daVez.comSinal ? { desde, passaEm: desde === null ? null : desde + espera } : null,
    passar: { mesas: passar.mesas, precisa: maisDaMetade(passar.contam) },
  };
}

/** As lembranças que já voltaram, de todas as visitas, para o Arquivo e o mural. */
export function lembrancasNoArquivo(c: CasoCarregado, e: Estado): LembrancaNoArquivo[] {
  const lista: LembrancaNoArquivo[] = [];
  for (const r of c.caso.rodadas) {
    if (!r.visita) continue;
    for (const m of r.visita.lembrancas) {
      const versoes = versoesDe(c, e, m.id);
      if (!versoes.length) continue;
      lista.push({
        id: m.id,
        rodada: r.numero,
        titulo: m.titulo,
        ...(m.epoca ? { epoca: m.epoca } : {}),
        pessoa: r.visita.pessoa.nome,
        selo: r.visita.selo,
        comeco: m.comeco,
        versoes,
      });
    }
  }
  return lista;
}

// ---------- Jogadas ----------

function naVisita(ctx: Ctx, detetiveId: string) {
  const d = quemAtivo(ctx, detetiveId);
  const v = ctx.e.partida.fase === "rodada" ? visitaAtual(ctx.c.caso, ctx.e) : undefined;
  if (!v) throw new ErroJogo("fase_errada");
  if (pendente(ctx.e)) throw new ErroJogo("lembrando");
  return { d, v };
}

function lembranca(v: Visita, id: string) {
  const m = v.lembrancas.find((x) => x.id === id);
  if (!m) throw new ErroJogo("lembranca_desconhecida");
  return m;
}

/** A prova está ao alcance de quem mostra: comum já liberada, pessoal no Arquivo ou a própria, já recebida. */
async function provaNaMao(ctx: Ctx, d: Detetive, item: string) {
  const ev = Object.hasOwn(ctx.c.caso.evidencias, item) ? ctx.c.caso.evidencias[item] : undefined;
  if (ev?.tipo === "comum") {
    if (ev.rodada > rodadasLiberadas(ctx.e.partida, ctx.c.caso.rodadas.length) || trancada(ctx.c, ctx.e, item)) throw new ErroJogo("prova_indisponivel");
    return;
  }
  const p = ctx.e.entregues.find((x) => x.evidenciaId === item);
  if (!p || !p.liberadaEm || (!p.compartilhadaEm && p.detentorId !== d.id)) throw new ErroJogo("prova_indisponivel");
  // Mostrar a própria pista é pôr na mesa: ela vai para o Arquivo, como no mural.
  if (!p.compartilhadaEm) {
    await compartilhar(ctx, d.id, item, "visita");
  }
}

export async function mostrar(ctx: Ctx, detetiveId: string, p: { lembrancaId: string; item: string; motivo: MotivoVisita }) {
  const { d, v } = naVisita(ctx, detetiveId);
  if (vezDe(ctx.e) !== d.mesa) throw new ErroJogo("nao_e_sua_vez");
  lembranca(v, p.lembrancaId);
  if (versoesDe(ctx.c, ctx.e, p.lembrancaId).length) throw new ErroJogo("lembranca_aberta");
  if (tentadas(ctx.e, p.lembrancaId).includes(p.item)) throw new ErroJogo("prova_repetida");
  await provaNaMao(ctx, d, p.item);
  await ctx.tx.insert(t.visitaAcao).values({
    partidaId: ctx.e.partida.id,
    rodada: ctx.e.partida.rodada!,
    lembrancaId: p.lembrancaId,
    tipo: "mostrar",
    detetiveId: d.id,
    item: p.item,
    motivo: p.motivo,
    mostradaEm: ctx.agora,
  });
  await limparVotos(ctx, "passar");
  ctx.avisos.push({ tipo: "visita_mostrou", mesa: d.mesa, dados: { item: p.item, lembrancaId: p.lembrancaId } });
}

/** Quem está na vez passa na hora. Dos outros, é voto: mais da metade dos outros presentes. */
export async function passar(ctx: Ctx, detetiveId: string, quero: boolean) {
  const { d } = naVisita(ctx, detetiveId);
  if (vezDe(ctx.e) === d.mesa) {
    if (quero) await passarVez(ctx);
    return;
  }
  await votar(ctx, d, "passar", quero);
  const vezId = ctx.e.detetives.find((x) => x.mesa === vezDe(ctx.e))?.id;
  const r = votos(ctx.e, "passar", ctx.agora.getTime(), vezId);
  if (r.mesas.length && r.mesas.length >= maisDaMetade(r.contam)) await passarVez(ctx);
}

/** Metade dos presentes. A dica entra como uma "prova na mesa": a pessoa lembra por 3 s e fala. */
export async function pedirDica(ctx: Ctx, detetiveId: string, lembrancaId: string, quero: boolean) {
  const { d, v } = naVisita(ctx, detetiveId);
  lembranca(v, lembrancaId);
  if (versoesDe(ctx.c, ctx.e, lembrancaId).length) throw new ErroJogo("lembranca_aberta");
  if (!dicaLiberada(ctx.c, ctx.e, lembrancaId)) throw new ErroJogo("dica_fechada");
  const assunto = `dica:${lembrancaId}`;
  await votar(ctx, d, assunto, quero);
  const r = votos(ctx.e, assunto, ctx.agora.getTime());
  if (!r.mesas.length || r.mesas.length < metade(r.contam)) return;
  await limparVotos(ctx, assunto);
  await ctx.tx.insert(t.visitaAcao).values({ partidaId: ctx.e.partida.id, rodada: ctx.e.partida.rodada!, lembrancaId, tipo: "dica", mostradaEm: ctx.agora });
  await recarregar(ctx);
}

/** Qualquer presente propõe e já vota. Não gasta a vez. Proposta nova troca a que está aberta. */
export async function proporContestacao(ctx: Ctx, detetiveId: string, p: { lembrancaId: string; item: string }) {
  const { d, v } = naVisita(ctx, detetiveId);
  if (contestacoesRestam(ctx.e) <= 0) throw new ErroJogo("sem_contestacoes");
  lembranca(v, p.lembrancaId);
  if (!versoesDe(ctx.c, ctx.e, p.lembrancaId).length) throw new ErroJogo("lembranca_fechada");
  await provaNaMao(ctx, d, p.item);
  await ctx.tx.delete(t.visitaAcao).where(and(eq(t.visitaAcao.partidaId, ctx.e.partida.id), isNull(t.visitaAcao.mostradaEm)));
  await limparVotos(ctx, "contestar");
  await ctx.tx.insert(t.visitaAcao).values({
    partidaId: ctx.e.partida.id,
    rodada: ctx.e.partida.rodada!,
    lembrancaId: p.lembrancaId,
    tipo: "contestar",
    detetiveId: d.id,
    item: p.item,
  });
  await recarregar(ctx);
  await votarContestacao(ctx, detetiveId, true);
}

/** Mais da metade dos presentes. Sem nenhum voto, a proposta cai. */
export async function votarContestacao(ctx: Ctx, detetiveId: string, quero: boolean) {
  const { d } = naVisita(ctx, detetiveId);
  const prop = proposta(ctx.e);
  if (!prop) throw new ErroJogo("sem_proposta");
  await votar(ctx, d, "contestar", quero);
  const r = votos(ctx.e, "contestar", ctx.agora.getTime());
  if (!ctx.e.visitaVotos.some((x) => x.assunto === "contestar")) {
    await ctx.tx.delete(t.visitaAcao).where(eq(t.visitaAcao.id, prop.id));
    await recarregar(ctx);
    return;
  }
  if (r.mesas.length < maisDaMetade(r.contam)) return;
  await limparVotos(ctx, "contestar");
  await ctx.tx.update(t.visitaAcao).set({ mostradaEm: ctx.agora }).where(eq(t.visitaAcao.id, prop.id));
  ctx.avisos.push({ tipo: "visita_mostrou", mesa: d.mesa, dados: { item: prop.item, lembrancaId: prop.lembrancaId } });
  await recarregar(ctx);
}

// ---------- Resposta da pessoa e vez ----------

/** Chamado pelo relógio quando passam os 3 s: a pessoa responde. */
export async function resolver(ctx: Ctx) {
  const a = pendente(ctx.e);
  if (!a || lembrandoAte(ctx.e)! > ctx.agora.getTime()) return;
  const achada = lembrancaDoCaso(ctx.c, a.lembrancaId);
  if (!achada) return;
  const { m, v } = achada;
  // As falas neutras vão girando, para não repetir a mesma resposta seguida.
  const neutras = ctx.e.visitaAcoes.filter((x) => x.resultado === "nada").length;
  let resultado: VisitaAcao["resultado"];
  let fala: string;
  if (a.tipo === "mostrar") {
    const abriu = m.abre.includes(a.item!);
    resultado = abriu ? "abriu" : "nada";
    fala = abriu ? m.completa : v.nao_ajuda[neutras % v.nao_ajuda.length]!;
  } else if (a.tipo === "contestar") {
    const corrigiu = !!m.correcao?.com.includes(a.item!) && !resolvidas(ctx.e, m.id).some((x) => x.resultado === "corrigiu");
    resultado = corrigiu ? "corrigiu" : "nada";
    fala = corrigiu ? m.correcao!.texto : v.nao_desmente[neutras % v.nao_desmente.length]!;
  } else {
    resultado = "dica";
    fala = m.dicas[Math.min(dicasUsadas(ctx.e, m.id), m.dicas.length - 1)]!;
  }
  await ctx.tx.update(t.visitaAcao).set({ resolvidaEm: ctx.agora, resultado, fala }).where(eq(t.visitaAcao.id, a.id));
  await recarregar(ctx);
  ctx.avisos.push({ tipo: "visita_falou" });
  // Depois de mostrar, ajude ou não, a vez segue para a próxima cadeira.
  if (a.tipo === "mostrar") await passarVez(ctx);
}

/** Próxima cadeira ativa e presente, em ordem de mesa. Sem ninguém presente, a próxima ativa. */
export async function passarVez(ctx: Ctx) {
  const lista = ativos(ctx.e);
  if (!lista.length) return;
  const presentesIds = new Set(presentes(ctx.e, ctx.agora.getTime()).map((d) => d.id));
  const atual = vezDe(ctx.e);
  const ordem = [...lista.filter((d) => d.mesa > atual), ...lista.filter((d) => d.mesa <= atual)];
  const proxima = ordem.find((d) => presentesIds.has(d.id) && d.mesa !== atual) ?? ordem.find((d) => d.mesa !== atual) ?? ordem[0]!;
  await ctx.tx.update(t.partida).set({ vezMesa: proxima.mesa }).where(eq(t.partida.id, ctx.e.partida.id));
  await limparVotos(ctx, "passar");
  ctx.avisos.push({ tipo: interrogatorioAtual(ctx.c.caso, ctx.e) ? "pergunta_vez" : "visita_vez", mesa: proxima.mesa });
}

/** Quem está na vez saiu ou está sem sinal há mais de 2 min (e há outro presente): a vez passa sozinha. */
export function vezEmperrada(c: CasoCarregado, e: Estado, agora: number): boolean {
  if (!capituloDeVez(c.caso, e) || pendente(e) || respondendo(e)) return false;
  const aqui = presentes(e, agora);
  const vez = vezDe(e);
  return !aqui.some((d) => d.mesa === vez) && aqui.some((d) => d.mesa !== vez);
}

/** Entrada num capítulo. Numa visita ou num interrogatório, a vez continua de onde parou; se a cadeira saiu, passa. */
export async function aoEntrarNaVisita(ctx: Ctx) {
  if (!capituloDeVez(ctx.c.caso, ctx.e)) return;
  const vez = ctx.e.partida.vezMesa;
  const ok = ativos(ctx.e).some((d) => d.mesa === vez);
  if (vez === null || !ok) {
    await ctx.tx.update(t.partida).set({ vezMesa: ativos(ctx.e)[0]?.mesa ?? 1 }).where(eq(t.partida.id, ctx.e.partida.id));
    await recarregar(ctx);
  }
}

/** Na troca de capítulo: votos e proposta em aberto caem. O que já foi resolvido fica. */
export async function limparVisita(ctx: Ctx) {
  await ctx.tx.delete(t.visitaVoto).where(eq(t.visitaVoto.partidaId, ctx.e.partida.id));
  await ctx.tx.delete(t.visitaAcao).where(and(eq(t.visitaAcao.partidaId, ctx.e.partida.id), isNull(t.visitaAcao.mostradaEm)));
}

export async function votar(ctx: Ctx, d: Detetive, assunto: string, quero: boolean) {
  const partidaId = ctx.e.partida.id;
  if (quero) await ctx.tx.insert(t.visitaVoto).values({ partidaId, detetiveId: d.id, assunto }).onConflictDoNothing();
  else
    await ctx.tx
      .delete(t.visitaVoto)
      .where(and(eq(t.visitaVoto.partidaId, partidaId), eq(t.visitaVoto.detetiveId, d.id), eq(t.visitaVoto.assunto, assunto)));
  if (interrogatorioAtual(ctx.c.caso, ctx.e)) ctx.avisos.push({ tipo: "pergunta_votou", mesa: d.mesa, dados: { quero } });
  else ctx.avisos.push({ tipo: "visita_votou", mesa: d.mesa, dados: { assunto: assunto.split(":")[0], quero } });
  await recarregar(ctx);
}

async function limparVotos(ctx: Ctx, assunto: string) {
  await ctx.tx
    .delete(t.visitaVoto)
    .where(and(eq(t.visitaVoto.partidaId, ctx.e.partida.id), assunto.includes(":") ? eq(t.visitaVoto.assunto, assunto) : like(t.visitaVoto.assunto, assunto)));
  await recarregar(ctx);
}
