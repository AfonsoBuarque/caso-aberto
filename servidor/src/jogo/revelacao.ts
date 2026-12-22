// O único módulo que usa src/segredo/. Roda só na passagem da acusação para a revelação e depois dela.
import { eq } from "drizzle-orm";
import { PROMOCAO, type FinalCaso, type Revelacao } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import { lerSegredo } from "../segredo/index.ts";
import type { Ctx } from "./contexto.ts";
import { acusacaoQueVale, dossies, type Estado } from "./estado.ts";
import { registrosDaPasta } from "./pasta.ts";
import { pontuar } from "./pontos.ts";
import { promovidos, type Registro } from "./promocao.ts";

/** Calcula e grava os pontos. Antes disso, a tabela pontuacao não tem nada desta partida. */
export async function gravarPontos(ctx: Ctx, casosDir: string) {
  const { solucao } = await lerSegredo(casosDir, ctx.e.partida.casoId);
  const { casoResolvido, pontos } = pontuar(
    ctx.e.detetives.map((d) => {
      // Com segunda tentativa, vale a mais nova em que a mesa acusou.
      const a = acusacaoQueVale(ctx.e, d.id);
      return {
        detetiveId: d.id,
        comSinal: d.comSinal,
        ativa: d.situacao === "ativa",
        suspeito: a?.suspeito ?? null,
        arma: a?.arma ?? null,
        local: a?.local ?? null,
        confirmada: !!a?.confirmadaEm,
        dossiesAbertos: dossies(ctx.e, d.id).filter((x) => x === "aberto").length,
      };
    }),
    solucao,
  );
  const partidaId = ctx.e.partida.id;
  await ctx.tx.insert(t.pontuacao).values(pontos.map((p) => ({ ...p, partidaId, calculadaEm: ctx.agora })));
  await ctx.tx.update(t.partida).set({ casoResolvido }).where(eq(t.partida.id, partidaId));
}

/** Seção 4 das regras v3. `revisaoAceita` null: o caso tem um objetivo só, e resolver é achar o culpado. */
export function finalDoCaso(achado: boolean, revisaoAceita: boolean | null): FinalCaso {
  if (revisaoAceita === null) return achado ? "resolvido" : "nenhum";
  if (achado && revisaoAceita) return "resolvido";
  return revisaoAceita ? "so_inocentado" : achado ? "so_culpado" : "nenhum";
}

export async function montarRevelacao(e: Estado, casosDir: string): Promise<Revelacao | null> {
  if (e.partida.fase !== "revelacao" && e.partida.fase !== "destaque" && e.partida.fase !== "encerrada") return null;
  const s = await lerSegredo(casosDir, e.partida.casoId);
  const certa = (a: { suspeito: string | null; arma: string | null; local: string | null }) =>
    a.suspeito === s.solucao.suspeito && a.arma === s.solucao.arma && a.local === s.solucao.local;
  // Culpado achado: a regra da maioria, já gravada na passagem para a revelação.
  const achado = !!e.partida.casoResolvido;
  // A pasta coletiva (a da TV, que decide o final com dois objetivos) ainda não existe: por enquanto
  // todo caso tem um objetivo só. A pasta individual já entra na promoção (registrosDaPasta).
  const revisao = null as Revelacao["revisao"];
  const final = finalDoCaso(achado, revisao ? revisao.aceita : null);
  // Trava 4: só conta prova que sustenta a acusação, isto é, que o segredo do caso lista em revelacao.provas.
  const sustentam = new Set(s.revelacao.provas.flatMap((p) => p.pistas));
  // Acusação lacrada (em qualquer tentativa) = registro individual do objetivo "acusacao"; a pasta, do objetivo "revisao".
  const registros: Registro[] = [...registrosDaPasta(e, s), ...e.acusacoes.flatMap((a) =>
    a.ordem != null && a.confirmadaEm
      ? [
          {
            objetivo: "acusacao" as const,
            detetiveId: a.detetiveId,
            ordem: a.ordem,
            em: a.confirmadaEm,
            certo: certa(a),
            concorre:
              a.provas.filter((p) => sustentam.has(p)).length >= PROMOCAO.minProvasAcusacao &&
              (!PROMOCAO.semPistaGuardada || (a.pistasGuardadas ?? 0) === 0),
          },
        ]
      : [],
  )];
  const mesaDe = (id: string) => e.detetives.find((x) => x.id === id);
  return {
    final,
    acusacao: { achado, quem: s.solucao.suspeito, arma: s.solucao.arma, local: s.solucao.local },
    revisao,
    acertaram: e.detetives.filter((d) => { const a = acusacaoQueVale(e, d.id); return !!a && certa(a); }).map((d) => d.mesa).sort((a, b) => a - b),
    promovidos: promovidos(registros, final === "resolvido").flatMap((r) => {
      const d = mesaDe(r.detetiveId);
      return d ? [{ objetivo: r.objetivo, mesa: d.mesa, apelido: d.apelido, ordem: r.ordem, em: r.em.getTime() }] : [];
    }),
    solucao: s.solucao,
    texto: s.revelacao.texto,
    provas: s.revelacao.provas,
    pistasFalsas: s.revelacao.pistas_falsas,
    casoResolvido: final === "resolvido",
    pontuacao: e.detetives.flatMap((d) => {
      const p = e.pontuacoes.find((x) => x.detetiveId === d.id);
      if (!p) return [];
      const a = acusacaoQueVale(e, d.id);
      return [
        {
          mesa: d.mesa,
          apelido: d.apelido,
          acusacao: a ? { suspeito: a.suspeito, arma: a.arma, local: a.local } : null,
          suspeito: p.ptsSuspeito,
          arma: p.ptsArma,
          local: p.ptsLocal,
          dossie: p.ptsDossie,
          casoResolvido: p.ptsCasoResolvido,
          total: p.total,
          vencedor: p.vencedor,
        },
      ];
    }),
  };
}
