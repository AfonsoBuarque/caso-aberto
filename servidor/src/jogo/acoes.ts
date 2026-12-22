// As jogadas dos detetives. Cada uma confere a regra, grava e devolve o que vai na resposta.
// Rodam dentro da transação aberta pelo motor; lançar ErroJogo desfaz tudo.
import { and, eq, inArray, isNull, max, or } from "drizzle-orm";
import { AVISO_FINAL_S, conferirIniciais, DETETIVES, MURAL, type Etiqueta } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import type { CasoCarregado } from "../caso/carregar.ts";
import type { Detetive } from "../db/esquema.ts";
import { codigoDeVolta, tokenDeAparelho } from "./codigos.ts";
import { ErroJogo, quem, quemAtivo, recarregar, type Ctx } from "./contexto.ts";
import { comentarPista } from "./delegado.ts";
import { cuidaDe, pistasGuardadas, voltou } from "./cuidador.ts";
import { anfitriaoId, ativos, depoimentoFeito, presentes, rodadaAtual, rodadasLiberadas, tentativaAtual, todosDecidiram, votosNecessarios, type Estado } from "./estado.ts";
import { aparelhoFechado, trancada } from "./senha.ts";
import { avancarFase, guardar, retomar } from "./fases.ts";
import { proximaOrdem } from "./promocao.ts";
import { versoesDe, visitaTerminada } from "./visita.ts";

// ---------- Entrada ----------

export async function entrar(ctx: Ctx, d: { apelido: string; avatar: string }) {
  const { e, tx, agora } = ctx;
  if (e.partida.fase !== "entrada") throw new ErroJogo("entrada_fechada");
  if (e.detetives.length >= DETETIVES.maximo) throw new ErroJogo("sala_cheia");
  if (e.detetives.some((x) => x.apelido.toLowerCase() === d.apelido.toLowerCase())) throw new ErroJogo("apelido_repetido");
  const erro = conferirIniciais(d.apelido, e.detetives.map((x) => x.apelido));
  if (erro) throw new ErroJogo(erro);

  const usados = new Set(e.detetives.map((x) => x.codigoVolta));
  let codigoVolta = codigoDeVolta();
  while (usados.has(codigoVolta)) codigoVolta = codigoDeVolta();
  const [novo] = await tx
    .insert(t.detetive)
    .values({ partidaId: e.partida.id, mesa: e.detetives.length + 1, apelido: d.apelido, avatar: d.avatar, codigoVolta, entrouEm: agora })
    .returning();
  const aparelho = await novoAparelho(ctx, novo!);
  ctx.avisos.push({ tipo: "detetive_entrou", mesa: novo!.mesa });
  return { detetive: novo!, aparelho };
}

/** Volta manual com o código de 6 letras. O aparelho antigo da mesa deixa de valer. */
export async function recuperar(ctx: Ctx, codigoVolta: string) {
  const d = ctx.e.detetives.find((x) => x.codigoVolta === codigoVolta);
  if (!d) throw new ErroJogo("codigo_volta_errado");
  await ctx.tx
    .update(t.aparelho)
    .set({ substituidoEm: ctx.agora })
    .where(and(eq(t.aparelho.detetiveId, d.id), isNull(t.aparelho.substituidoEm)));
  const aparelho = await novoAparelho(ctx, d);
  await sinal(ctx, d.id, true);
  return { detetive: d, aparelho };
}

async function novoAparelho(ctx: Ctx, d: Detetive) {
  const [a] = await ctx.tx
    .insert(t.aparelho)
    .values({ partidaId: ctx.e.partida.id, papel: "celular", detetiveId: d.id, token: tokenDeAparelho(), criadoEm: ctx.agora })
    .returning();
  return a!;
}

export async function sinal(ctx: Ctx, detetiveId: string, comSinal: boolean) {
  const d = quem(ctx, detetiveId);
  if (d.comSinal === comSinal) return;
  await ctx.tx
    .update(t.detetive)
    .set({ comSinal, semSinalDesde: comSinal ? null : ctx.agora })
    .where(eq(t.detetive.id, d.id));
  ctx.avisos.push({ tipo: "sinal_mudou", mesa: d.mesa, dados: { comSinal } });
  if (comSinal) await voltou(ctx, d.id);
}

export async function comecar(ctx: Ctx, detetiveId: string, casosDir: string) {
  const { e, tx } = ctx;
  if (e.partida.fase !== "entrada") throw new ErroJogo("fase_errada");
  if (anfitriaoId(e) !== quemAtivo(ctx, detetiveId).id) throw new ErroJogo("so_anfitriao");
  const n = e.detetives.length;
  if (n < DETETIVES.minimo) throw new ErroJogo("poucos_detetives");
  const cadeiras = ctx.c.distribuicao.grupos[String(n)];
  if (!cadeiras) throw new Error(`o caso ${ctx.c.caso.id} não tem distribuição para ${n} detetives`);
  // O sorteio já reparte todas as rodadas; as próximas ficam com liberada_em nulo.
  const linhas = e.detetives.flatMap((d, cadeira) =>
    cadeiras[cadeira]!.flatMap((pistas, i) =>
      pistas.map((evidenciaId) => ({ partidaId: e.partida.id, evidenciaId, rodada: i + 1, mesaOrigemId: d.id, detentorId: d.id })),
    ),
  );
  const daqui = linhas.filter((l) => l.rodada <= ctx.c.caso.rodadas.length);
  if (daqui.length) await tx.insert(t.evidenciaEntregue).values(daqui);
  await tx.update(t.partida).set({ iniciadaEm: ctx.agora }).where(eq(t.partida.id, e.partida.id));
  await avancarFase(ctx, "comecou", casosDir);
}

// ---------- Rodada ----------

export async function marcarPronto(ctx: Ctx, detetiveId: string, casosDir: string) {
  const d = quemAtivo(ctx, detetiveId);
  const r = rodadaAtual(ctx.e);
  // Sem limite de tempo, a abertura e a revelação também acabam com o "Pronto".
  const vale = !!r && (r.fase === "rodada" || (r.duracaoMs === null && r.fase !== "acusacao" && r.fase !== "destaque"));
  if (!vale) throw new ErroJogo("fase_errada");
  if (!visitaTerminada(ctx)) throw new ErroJogo("visita_aberta");
  if (aparelhoFechado(ctx.c, ctx.e)) throw new ErroJogo("aparelho_fechado");
  await ctx.tx
    .insert(t.pronto)
    .values({ rodadaId: r.id, detetiveId: d.id, partidaId: ctx.e.partida.id, em: ctx.agora })
    .onConflictDoNothing();
  await recarregar(ctx);
  await avancarSeTodosDecidiram(ctx, casosDir);
}

/** O grupo pausa com metade dos presentes e continua com mais da metade. O caso fica no banco: dá para desligar tudo. */
export async function votarPausa(ctx: Ctx, detetiveId: string, para: "pausar" | "continuar", quero: boolean) {
  const d = quemAtivo(ctx, detetiveId);
  const guardada = ctx.e.partida.pausa === "guardada";
  // Voto atrasado: o toque era para pausar e o caso já pausou (ou o contrário).
  if (!rodadaAtual(ctx.e) || (para === "continuar") !== guardada) throw new ErroJogo("fase_errada");
  const partidaId = ctx.e.partida.id;
  if (quero) await ctx.tx.insert(t.pausaVoto).values({ partidaId, detetiveId: d.id, em: ctx.agora }).onConflictDoNothing();
  else await ctx.tx.delete(t.pausaVoto).where(and(eq(t.pausaVoto.partidaId, partidaId), eq(t.pausaVoto.detetiveId, d.id)));
  ctx.avisos.push({ tipo: "pausa_votou", mesa: d.mesa, dados: { para, quero } });
  await recarregar(ctx);
  // Só contam votos de quem está presente.
  const contam = guardada ? ctx.e.detetives.filter((x) => x.comSinal) : presentes(ctx.e, ctx.agora.getTime());
  const votos = ctx.e.votosPausa.filter((v) => contam.some((x) => x.id === v.detetiveId)).length;
  if (votos < votosNecessarios(ctx.e, ctx.agora.getTime())) return;
  await (para === "pausar" ? guardar(ctx) : retomar(ctx));
}

export async function avancarSeTodosDecidiram(ctx: Ctx, casosDir: string) {
  if (!todosDecidiram(ctx.e, ctx.agora.getTime())) return;
  const f = ctx.e.partida.fase;
  await avancarFase(ctx, f === "acusacao" ? "todos_acusaram" : f === "destaque" ? "todos_votaram" : "todos_prontos", casosDir);
}

export async function compartilhar(ctx: Ctx, detetiveId: string, evidenciaId: string, via: "botao" | "mural" | "visita") {
  const { e } = ctx;
  const d = quemAtivo(ctx, detetiveId);
  if (e.partida.fase !== "rodada" && e.partida.fase !== "acusacao") throw new ErroJogo("fase_errada");
  const p = e.entregues.find((x) => x.evidenciaId === evidenciaId);
  // Mesma resposta para "não existe", "é de outro" e "ainda não saiu": não conta nada a quem chuta.
  // Quem cuida das pistas de um ausente compartilha por ele.
  const dono = !!p && (p.detentorId === d.id || cuidaDe(e, d.id, ctx.agora.getTime()).includes(p.detentorId));
  if (!p || !dono || !p.liberadaEm) throw new ErroJogo("pista_nao_e_sua");
  if (p.compartilhadaEm) throw new ErroJogo("ja_compartilhada");
  await ctx.tx
    .update(t.evidenciaEntregue)
    .set({ compartilhadaEm: ctx.agora, compartilhadaPorId: d.id, via, contaPonto: aTempo(ctx, p.rodada) })
    .where(eq(t.evidenciaEntregue.id, p.id));
  ctx.avisos.push({ tipo: "evidencia_compartilhada", mesa: d.mesa, dados: { evidenciaId } });
}

/** v1: antes do fim da rodada da pista. v2: até faltar 1 minuto. */
function aTempo(ctx: Ctx, rodadaDaPista: number) {
  const r = rodadaAtual(ctx.e);
  if (!r || r.numero !== rodadaDaPista) return false;
  if (ctx.e.partida.regras === "v1") return true;
  if (!r.terminaEm) return true;
  const falta = r.restanteMsNaPausa ?? r.terminaEm.getTime() - ctx.agora.getTime();
  return falta >= AVISO_FINAL_S * 1000 * ctx.e.partida.escalaTempo;
}

// ---------- Mural ----------

function noMural(ctx: Ctx, detetiveId: string) {
  const d = quemAtivo(ctx, detetiveId);
  if (ctx.e.partida.fase === "acusacao") throw new ErroJogo("mural_travado");
  if (ctx.e.partida.fase !== "rodada") throw new ErroJogo("fase_errada");
  return d;
}

/**
 * O detetive pode ver este item: comum já liberada, pessoal dele (ou de quem ele cuida), compartilhada,
 * lembrança que já voltou ou depoimento do interrogatório já respondido.
 */
export function podeVer(c: CasoCarregado, e: Estado, d: Detetive, item: string, agora: number): boolean {
  const ev = Object.hasOwn(c.caso.evidencias, item) ? c.caso.evidencias[item] : undefined;
  const entregue = e.entregues.find((x) => x.evidenciaId === item);
  const minha = (dono: string) => dono === d.id || cuidaDe(e, d.id, agora).includes(dono);
  return (
    versoesDe(c, e, item).length > 0 ||
    !!depoimentoFeito(e, item) ||
    (ev?.tipo === "comum"
      ? ev.rodada <= rodadasLiberadas(e.partida, c.caso.rodadas.length) && !trancada(c, e, item)
      : !!entregue && (!!entregue.compartilhadaEm || (minha(entregue.detentorId) && !!entregue.liberadaEm)))
  );
}
const disponivel = (ctx: Ctx, d: Detetive, item: string) => podeVer(ctx.c, ctx.e, d, item, ctx.agora.getTime());

export async function prender(ctx: Ctx, detetiveId: string, item: string) {
  const { e, tx } = ctx;
  const d = noMural(ctx, detetiveId);
  const entregue = e.entregues.find((x) => x.evidenciaId === item);
  if (!disponivel(ctx, d, item)) throw new ErroJogo("item_indisponivel");
  if (e.cartoes.some((k) => k.item === item)) throw new ErroJogo("ja_no_mural");
  if (e.cartoes.length >= MURAL.maxCartoes) throw new ErroJogo("mural_cheio");
  if (e.partida.regras === "v2" && e.cartoes.filter((k) => k.autorId === d.id).length >= MURAL.v2PorDetetive.cartoes) {
    throw new ErroJogo("limite_pessoal");
  }
  if (entregue && !entregue.compartilhadaEm) await compartilhar(ctx, detetiveId, item, "mural");

  // O número nunca muda: o mesmo item preso de novo recebe o mesmo.
  const daPartida = eq(t.muralCartao.partidaId, e.partida.id);
  const [antes] = await tx.select().from(t.muralCartao).where(and(daPartida, eq(t.muralCartao.item, item))).limit(1);
  const [maior] = await tx.select({ n: max(t.muralCartao.numero) }).from(t.muralCartao).where(daPartida);
  const numero = antes?.numero ?? (maior?.n ?? 0) + 1;
  // Lugar provisório numa grade 4 x 3; a TV arruma e manda "mural:posicoes".
  const ocupados = new Set(e.cartoes.map((k) => `${k.x.toFixed(3)},${k.y.toFixed(3)}`));
  const grade = Array.from({ length: MURAL.maxCartoes }, (_, i) => ({ x: ((i % 4) + 0.5) / 4, y: (Math.floor(i / 4) + 0.5) / 3 }));
  const lugar = grade.find((g) => !ocupados.has(`${g.x.toFixed(3)},${g.y.toFixed(3)}`)) ?? grade[0]!;
  const [cartao] = await tx
    .insert(t.muralCartao)
    .values({ partidaId: e.partida.id, item, numero, autorId: d.id, ...lugar, presoEm: ctx.agora })
    .returning();
  ctx.avisos.push({ tipo: "mural_prendeu", mesa: d.mesa, dados: { cartaoId: cartao!.id, numero } });
  if (!antes) await comentarPista(ctx, item);
  return { cartaoId: cartao!.id };
}

export async function ligar(ctx: Ctx, detetiveId: string, p: { cartaoA: string; cartaoB: string; etiqueta: Etiqueta }) {
  const { e } = ctx;
  const d = noMural(ctx, detetiveId);
  if (p.cartaoA === p.cartaoB) throw new ErroJogo("ligacao_invalida");
  for (const id of [p.cartaoA, p.cartaoB]) if (!e.cartoes.some((k) => k.id === id)) throw new ErroJogo("cartao_desconhecido");
  const [a, b] = [p.cartaoA, p.cartaoB].sort() as [string, string];
  if (e.ligacoes.some((l) => l.cartaoAId === a && l.cartaoBId === b && l.etiqueta === p.etiqueta)) throw new ErroJogo("ligacao_repetida");
  if (e.ligacoes.length >= MURAL.maxLigacoes) throw new ErroJogo("linhas_cheias");
  if (e.partida.regras === "v2" && e.ligacoes.filter((l) => l.autorId === d.id).length >= MURAL.v2PorDetetive.ligacoes) {
    throw new ErroJogo("limite_pessoal");
  }
  const [l] = await ctx.tx
    .insert(t.muralLigacao)
    .values({ partidaId: e.partida.id, cartaoAId: a, cartaoBId: b, etiqueta: p.etiqueta, autorId: d.id, criadaEm: ctx.agora })
    .returning();
  ctx.avisos.push({ tipo: "mural_ligou", mesa: d.mesa, dados: { ligacaoId: l!.id } });
  return { ligacaoId: l!.id };
}

type Alvo = "cartao" | "ligacao";

function acharAlvo(ctx: Ctx, alvo: Alvo, id: string) {
  const x = alvo === "cartao" ? ctx.e.cartoes.find((k) => k.id === id) : ctx.e.ligacoes.find((l) => l.id === id);
  if (!x) throw new ErroJogo(alvo === "cartao" ? "cartao_desconhecido" : "ligacao_invalida");
  return x;
}

/** O que é seu sai na hora; o de outro vira um pedido que um segundo detetive confirma. */
export async function desfazer(ctx: Ctx, detetiveId: string, alvo: Alvo, id: string): Promise<{ desfeito: boolean; pedidoId?: string }> {
  const { e } = ctx;
  const d = noMural(ctx, detetiveId);
  const x = acharAlvo(ctx, alvo, id);
  const v2 = e.partida.regras === "v2";
  const temLinhaDeOutro = alvo === "cartao" && e.ligacoes.some((l) => (l.cartaoAId === id || l.cartaoBId === id) && l.autorId !== d.id);
  const sozinho =
    (x.autorId === d.id && !(v2 && temLinhaDeOutro)) ||
    (v2 && (ativos(e).length <= 2 || quem(ctx, x.autorId).situacao !== "ativa"));
  if (sozinho) {
    await tirar(ctx, d, alvo, id);
    return { desfeito: true };
  }
  const aberto = e.pedidos.find((p) => p.alvo === alvo && p.alvoId === id);
  if (aberto) {
    // Já havia um pedido: do mesmo detetive não muda nada; de outro, vale como confirmação.
    if (aberto.pedidoPorId === d.id) return { desfeito: false, pedidoId: aberto.id };
    await confirmar(ctx, detetiveId, aberto.id);
    return { desfeito: true, pedidoId: aberto.id };
  }
  const [p] = await ctx.tx
    .insert(t.muralPedido)
    .values({ partidaId: e.partida.id, alvo, alvoId: id, pedidoPorId: d.id, pedidoEm: ctx.agora })
    .returning();
  ctx.avisos.push({ tipo: "mural_pedido", mesa: d.mesa, dados: { pedidoId: p!.id, alvo, alvoId: id } });
  return { desfeito: false, pedidoId: p!.id };
}

export async function confirmar(ctx: Ctx, detetiveId: string, pedidoId: string) {
  const d = noMural(ctx, detetiveId);
  const p = ctx.e.pedidos.find((x) => x.id === pedidoId);
  if (!p) throw new ErroJogo("pedido_desconhecido");
  if (p.pedidoPorId === d.id) throw new ErroJogo("mesmo_detetive");
  await ctx.tx.update(t.muralPedido).set({ confirmadoPorId: d.id, confirmadoEm: ctx.agora }).where(eq(t.muralPedido.id, p.id));
  await tirar(ctx, d, p.alvo, p.alvoId);
}

async function tirar(ctx: Ctx, d: Detetive, alvo: Alvo, id: string) {
  const { tx, agora } = ctx;
  const sai = { removidaEm: agora, removidaPorId: d.id };
  const mortos = [id];
  if (alvo === "cartao") {
    // As linhas da evidência somem junto; a pista continua no Arquivo.
    await tx.update(t.muralCartao).set({ removidoEm: agora, removidoPorId: d.id }).where(eq(t.muralCartao.id, id));
    const linhas = await tx
      .update(t.muralLigacao)
      .set(sai)
      .where(and(isNull(t.muralLigacao.removidaEm), or(eq(t.muralLigacao.cartaoAId, id), eq(t.muralLigacao.cartaoBId, id))))
      .returning({ id: t.muralLigacao.id });
    mortos.push(...linhas.map((l) => l.id));
  } else {
    await tx.update(t.muralLigacao).set(sai).where(eq(t.muralLigacao.id, id));
  }
  await tx
    .update(t.muralPedido)
    .set({ canceladoEm: agora })
    .where(and(inArray(t.muralPedido.alvoId, mortos), isNull(t.muralPedido.confirmadoEm), isNull(t.muralPedido.canceladoEm)));
  ctx.avisos.push({ tipo: "mural_desfez", mesa: d.mesa, dados: { alvo, id } });
}

// ---------- Acusação ----------

export interface Marcacao {
  suspeito?: string | null;
  arma?: string | null;
  local?: string | null;
  /** Evidências anexadas (promoção: sem nenhuma, a acusação conta para a maioria mas não concorre). */
  provas?: string[];
}

/**
 * A acusação desta mesa na tentativa atual. Na segunda, quem lacrou na primeira começa dela (`base`);
 * os outros começam do zero.
 */
function naAcusacao(ctx: Ctx, detetiveId: string) {
  const d = quemAtivo(ctx, detetiveId);
  if (ctx.e.partida.fase !== "acusacao") throw new ErroJogo("fase_errada");
  const tentativa = tentativaAtual(ctx.e);
  const a = ctx.e.acusacoes.find((x) => x.detetiveId === d.id && x.tentativa === tentativa);
  if (a?.confirmadaEm) throw new ErroJogo("acusacao_lacrada");
  const antes = ctx.e.acusacoes.find((x) => x.detetiveId === d.id && x.tentativa === tentativa - 1 && x.confirmadaEm);
  const base = antes ? { suspeito: antes.suspeito, arma: antes.arma, local: antes.local, provas: antes.provas } : {};
  return { d, a, tentativa, base };
}

export async function marcar(ctx: Ctx, detetiveId: string, m: Marcacao) {
  const { d, a, tentativa, base } = naAcusacao(ctx, detetiveId);
  const { suspeitos, armas, locais } = ctx.c.caso;
  const muda: Marcacao = {};
  for (const [campo, lista] of [["suspeito", suspeitos], ["arma", armas], ["local", locais]] as const) {
    const v = m[campo];
    if (v === undefined) continue; // não veio no pedido: fica como estava
    if (v !== null && !lista.some((o) => o.id === v)) throw new ErroJogo("opcao_desconhecida");
    muda[campo] = v;
  }
  if (m.provas !== undefined) {
    const provas = [...new Set(m.provas)];
    if (provas.some((p) => !disponivel(ctx, d, p))) throw new ErroJogo("item_indisponivel");
    muda.provas = provas;
  }
  await ctx.tx
    .insert(t.acusacao)
    .values({ detetiveId: d.id, partidaId: ctx.e.partida.id, tentativa, ...(a ? {} : base), ...muda, atualizadaEm: ctx.agora })
    .onConflictDoUpdate({ target: [t.acusacao.detetiveId, t.acusacao.tentativa], set: { ...muda, atualizadaEm: ctx.agora } });
}

export async function lacrar(ctx: Ctx, detetiveId: string, casosDir: string) {
  const { d, a: marcada, tentativa, base } = naAcusacao(ctx, detetiveId);
  const a = marcada ?? base;
  if (!a.suspeito || !a.arma || !a.local) throw new ErroJogo("acusacao_incompleta");
  // Segunda tentativa sem mexer em nada: lacra de novo a da primeira.
  if (!marcada) await ctx.tx.insert(t.acusacao).values({ detetiveId: d.id, partidaId: ctx.e.partida.id, tentativa, ...base, atualizadaEm: ctx.agora });
  // Registro de promoção (regras v3, seção 4): número de ordem e hora do servidor, e quantas pistas
  // pessoais ainda estavam guardadas neste momento. Decidem a promoção na revelação; não vão às telas antes.
  const ordem = await proximaOrdem(ctx);
  // Conta também as pistas de quem ele cuida.
  const guardadas = pistasGuardadas(ctx.e, d.id, ctx.agora.getTime());
  await ctx.tx
    .update(t.acusacao)
    .set({ confirmadaEm: ctx.agora, ordem, pistasGuardadas: guardadas })
    .where(and(eq(t.acusacao.detetiveId, d.id), eq(t.acusacao.tentativa, tentativa)));
  // Sem aviso: ele contaria a todos quem lacrou e quando (a janela de 12 s da promoção).
  await recarregar(ctx);
  await avancarSeTodosDecidiram(ctx, casosDir);
}
