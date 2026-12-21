// Pontuação (docs/REGRAS.md, seção 4). Conta pura, sem banco: fácil de testar.
import { PONTOS } from "@caso-aberto/compartilhado";

export interface AcusacaoFinal {
  detetiveId: string;
  comSinal: boolean;
  /** Já transferiu ou só assiste: fica fora da disputa. */
  ativa: boolean;
  suspeito: string | null;
  arma: string | null;
  local: string | null;
  confirmada: boolean;
  dossiesAbertos: number;
}

export interface Pontos {
  detetiveId: string;
  ptsSuspeito: number;
  ptsArma: number;
  ptsLocal: number;
  ptsDossie: number;
  ptsCasoResolvido: number;
  total: number;
  acertouTudo: boolean;
  contaNaMaioria: boolean;
  vencedor: boolean;
}

export function pontuar(mesas: AcusacaoFinal[], solucao: { suspeito: string; arma: string; local: string }) {
  const linhas = mesas.map((m) => {
    // Vale a confirmada ou, se o tempo acabou antes, a última marcação com os três itens.
    const acusou = m.confirmada || (!!m.suspeito && !!m.arma && !!m.local);
    const s = acusou && m.suspeito === solucao.suspeito;
    const a = acusou && m.arma === solucao.arma;
    const l = acusou && m.local === solucao.local;
    return {
      m,
      // Conectado sem acusar conta como erro; sem sinal e sem acusação não entra na conta.
      conta: acusou || (m.ativa && m.comSinal),
      acertouTudo: s && a && l,
      ptsSuspeito: s ? PONTOS.suspeito : 0,
      ptsArma: a ? PONTOS.arma : 0,
      ptsLocal: l ? PONTOS.local : 0,
      ptsDossie: m.dossiesAbertos * PONTOS.dossiePorRodada,
    };
  });
  const contam = linhas.filter((x) => x.conta);
  const casoResolvido = contam.length > 0 && contam.filter((x) => x.acertouTudo).length * 2 > contam.length;
  const parcial = linhas.map(({ m, conta, ...p }) => {
    const ptsCasoResolvido = casoResolvido && conta ? PONTOS.casoResolvido : 0;
    return {
      detetiveId: m.detetiveId,
      ...p,
      contaNaMaioria: conta,
      ptsCasoResolvido,
      total: p.ptsSuspeito + p.ptsArma + p.ptsLocal + p.ptsDossie + ptsCasoResolvido,
    };
  });
  const maior = Math.max(...parcial.filter((x) => x.contaNaMaioria).map((x) => x.total));
  const pontos: Pontos[] = parcial.map((x) => ({ ...x, vencedor: casoResolvido && x.contaNaMaioria && x.total === maior }));
  return { casoResolvido, pontos };
}
