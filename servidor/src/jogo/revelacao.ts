// O único módulo que usa src/segredo/. Roda só na passagem da acusação para a revelação e depois dela.
import { eq } from "drizzle-orm";
import type { Revelacao } from "@caso-aberto/compartilhado";
import { esquema as t } from "../db/index.ts";
import { lerSegredo } from "../segredo/index.ts";
import type { Ctx } from "./contexto.ts";
import { dossies, type Estado } from "./estado.ts";
import { pontuar } from "./pontos.ts";

/** Calcula e grava os pontos. Antes disso, a tabela pontuacao não tem nada desta partida. */
export async function gravarPontos(ctx: Ctx, casosDir: string) {
  const { solucao } = await lerSegredo(casosDir, ctx.e.partida.casoId);
  const { casoResolvido, pontos } = pontuar(
    ctx.e.detetives.map((d) => {
      const a = ctx.e.acusacoes.find((x) => x.detetiveId === d.id);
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

export async function montarRevelacao(e: Estado, casosDir: string): Promise<Revelacao | null> {
  if (e.partida.fase !== "revelacao" && e.partida.fase !== "encerrada") return null;
  const s = await lerSegredo(casosDir, e.partida.casoId);
  return {
    solucao: s.solucao,
    texto: s.revelacao.texto,
    provas: s.revelacao.provas,
    pistasFalsas: s.revelacao.pistas_falsas,
    casoResolvido: !!e.partida.casoResolvido,
    pontuacao: e.detetives.flatMap((d) => {
      const p = e.pontuacoes.find((x) => x.detetiveId === d.id);
      if (!p) return [];
      const a = e.acusacoes.find((x) => x.detetiveId === d.id);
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
