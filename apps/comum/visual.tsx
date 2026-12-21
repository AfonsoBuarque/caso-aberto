// Cores, símbolos e relógio da direção A, comuns à TV e ao celular.
import { useEffect, useState } from "react";
import type { Etiqueta, Fase, Relogio } from "@caso-aberto/compartilhado";

// 8 cores separadas por tom e claridade, conferidas em protan, deutan e tritan (docs/esbocos).
export const CORES_MESA = ["#E69F00", "#66CCEE", "#EE3377", "#F0E442", "#5B8CFF", "#BBBBBB", "#117733", "#AA4499"] as const;
const TEXTO_CLARO = new Set(["#117733", "#AA4499"]);

export const corMesa = (mesa: number) => CORES_MESA[(mesa - 1 + CORES_MESA.length) % CORES_MESA.length]!;
/** Cor do texto em cima da cor da mesa (contraste ≥ 4,5). */
export const textoSobre = (cor: string) => (TEXTO_CLARO.has(cor) ? "#ffffff" : "#15181a");
/** mesa -> iniciais. Quem calcula é o servidor (compartilhado/src/iniciais.ts). */
export const iniciais = (mesas: Array<{ mesa: number; iniciais: string }>) => new Map(mesas.map((m) => [m.mesa, m.iniciais]));
/** Num caso de teste, a tela mostra um selo EXEMPLO só, em vez de repetir em cada título. */
export const semExemplo = (t: string) => t.replace(/\s*\(exemplo\)/gi, "").replace(/^EXEMPLO\s*[·.:]\s*/i, "");

export const A = {
  painel: "#0c1622",
  fg: "#eef5fb",
  sub: "#b9c9d8",
  fio: "#2f4357",
  hora: "#a9dcff",
  cab: "#1d3a55",
  papel: "#edf2f6",
  tinta: "#101a24",
  img: "#c2cfd9",
  traco: "#22384b",
  linha: "#ff6d3f",
  borda: "#0a1018",
  tag: "#ffd166",
  acento: "#ffd166",
  aviso: "#ff9d75",
  contorno: "#5a7a94",
  claro: "#f5f6f4",
} as const;

export const NOME_ETIQUETA: Record<Etiqueta, string> = {
  mesma_pessoa: "mesma pessoa",
  mesmo_lugar: "mesmo lugar",
  mesmo_horario: "mesmo horário",
  nao_bate: "não bate",
};

/** Desenho do símbolo, centrado em 0,0, cabe num círculo de raio ~14. */
export function Simbolo({ etiqueta }: { etiqueta: Etiqueta }) {
  switch (etiqueta) {
    case "mesma_pessoa":
      return (
        <>
          <circle cx="0" cy="-6" r="6" />
          <path d="M-11 12c1-13 21-13 22 0z" />
        </>
      );
    case "mesmo_lugar":
      return (
        <>
          <path d="M0 14C-7 5-10 1-10-4a10 10 0 0120 0c0 5-3 9-10 18z" />
          <circle cx="0" cy="-4" r="3" />
        </>
      );
    case "mesmo_horario":
      return (
        <>
          <circle r="12" />
          <path d="M0-7v7l5 4" />
        </>
      );
    case "nao_bate":
      return <path d="M-10-5h20M-10 5h20M6-13L-6 13" />;
  }
}

/** Ícone solto (celular): círculo escuro com o símbolo branco. */
export function IconeEtiqueta({ etiqueta, tamanho = 30 }: { etiqueta: Etiqueta; tamanho?: number }) {
  return (
    <svg viewBox="-23 -23 46 46" width={tamanho} height={tamanho} aria-hidden="true" style={{ flex: "none" }}>
      <circle r="22" fill={A.tinta} stroke={A.sub} strokeWidth="2" />
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <Simbolo etiqueta={etiqueta} />
      </g>
    </svg>
  );
}

const NOME_FASE: Partial<Record<Fase, string>> = {
  entrada: "Entrada",
  abertura: "Abertura",
  acusacao: "Acusação",
  revelacao: "Revelação",
  destaque: "Destaque da equipe",
  encerrada: "Fim da partida",
  abandonada: "Partida encerrada",
};
/** No código é "rodada"; na tela é "capítulo". Quantos são, e como se chamam, só o caso sabe. */
export const nomeFase = (p: { fase: Fase; rodada: number | null }) => (p.rodada === null ? (NOME_FASE[p.fase] ?? "") : `Capítulo ${p.rodada}`);

/** Hora do servidor agora (ms), atualizada 4 vezes por segundo. */
export function useAgora(desvio: number) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return agora + desvio;
}

/** Milissegundos que faltam, já corrigidos pela hora do servidor. Atualiza 4 vezes por segundo. */
export function useRestante(relogio: Relogio | null, desvio: number) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  if (!relogio) return null;
  if (relogio.pausa !== "nao") return relogio.restanteMs;
  if (relogio.terminaEm === null) return null;
  return Math.max(0, relogio.terminaEm - (agora + desvio));
}

export const mmss = (ms: number | null) => {
  if (ms === null) return "--:--";
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export const AVISO_PAUSA: Record<Relogio["pausa"], string | null> = {
  nao: null,
  tv_caiu: "Relógio parado: a TV saiu do ar",
  tecnica: "Relógio parado: o jogo está voltando",
  guardada: "Caso guardado",
};
