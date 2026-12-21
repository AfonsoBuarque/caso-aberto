// Números das regras (docs/REGRAS.md v1, aprovada; v2 só onde marcado) e do Delegado Chefe.

export const DETETIVES = { minimo: 3, maximo: 8 } as const;

// Em segundos. Um caso pode trocar em caso.json (duracoes_s); o servidor pode acelerar tudo para testes.
export const DURACOES_PADRAO_S = { abertura: 180, rodadas: [600, 660, 780], acusacao: 240, revelacao: 240 } as const;

export const MURAL = {
  maxCartoes: 12,
  maxLigacoes: 16,
  // Só na v2 (proposta): limite por detetive.
  v2PorDetetive: { cartoes: 4, ligacoes: 5 },
} as const;

export const ETIQUETAS = ["mesma_pessoa", "mesmo_lugar", "mesmo_horario", "nao_bate"] as const;
export type Etiqueta = (typeof ETIQUETAS)[number];

export const PONTOS = { suspeito: 3, arma: 2, local: 2, dossiePorRodada: 1, casoResolvido: 3 } as const;

export const DELEGADO = {
  // Mínimo entre o fim de uma aparição e o começo da próxima.
  intervaloS: 30,
  // Falas esperando além da que está na tela. Passou disso, a mais antiga vai só para o Arquivo.
  filaMaxima: 2,
  // Expressão "apressada" também nos minutos finais da rodada.
  minutosFinaisS: 120,
} as const;

// O rosto depende só do momento da partida, nunca do tipo da pista (docs/DELEGADO-CHEFE.md, seção 5).
export const EXPRESSOES_DELEGADO = ["neutra", "desconfiada", "apressada"] as const;
export type ExpressaoDelegado = (typeof EXPRESSOES_DELEGADO)[number];

/** Aviso na TV quando falta este tempo na rodada. */
export const AVISO_FINAL_S = 60;

export const FASES = ["entrada", "abertura", "rodada_1", "rodada_2", "rodada_3", "acusacao", "revelacao", "encerrada", "abandonada"] as const;
export type Fase = (typeof FASES)[number];

export const VERSOES_REGRAS = ["v1", "v2"] as const;
export type VersaoRegras = (typeof VERSOES_REGRAS)[number];
