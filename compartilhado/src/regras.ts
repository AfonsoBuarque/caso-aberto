// Números das regras (docs/REGRAS.md v1, aprovada; v2 e v3 só onde marcado) e do Delegado Chefe.

export const DETETIVES = { minimo: 3, maximo: 8 } as const;

// Em segundos. Um caso pode trocar em caso.json (duracoes_s); o servidor pode acelerar tudo para testes.
// Caso com mais capítulos que tempos: os que sobram usam o último. Capítulo de visita nunca tem relógio.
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

export const PRESENCA = {
  // v3: quem ficou sem sinal por mais que isto deixa de contar como presente: não trava o "Pronto",
  // não entra na conta dos votos e a vez dele passa. Antes disso, é só a tela do celular que apagou.
  esperaSemSinalS: 120,
  // Uma pessoa sozinha não avança uma fase sem limite nem retoma um caso guardado.
  minimo: 2,
} as const;

// Capítulo do tipo "visita" (docs/REGRAS-v3-proposta.md, seção 2). Mude os números só aqui.
export const VISITA = {
  // Provas diferentes que não ajudam na mesma lembrança até aparecer "Pedir dica".
  provasParaDica: 3,
  // Dicas por lembrança. A última abre a lembrança na versão curta; as outras são textos do caso.
  dicas: 2,
  // Por visita, haja ou não algo a corrigir.
  contestacoes: 3,
  // Entre a prova na mesa e o resultado, ajude ou não.
  lembrandoS: 3,
} as const;

/** Por que o detetive acha que a prova ajuda. Só para a conversa: não muda o resultado. */
export const MOTIVOS_VISITA = ["hora", "objeto", "lugar", "pessoa"] as const;
export type MotivoVisita = (typeof MOTIVOS_VISITA)[number];

/** Aviso na TV quando falta este tempo na rodada. */
export const AVISO_FINAL_S = 60;

/** Partida apagada fica na lixeira, restaurável, e some de vez depois disto. */
export const LIXEIRA = { dias: 7 } as const;

// Todo capítulo é a mesma fase, "rodada"; o número vem à parte (partida.rodada), sem limite de quantidade.
export const FASES = ["entrada", "abertura", "rodada", "acusacao", "revelacao", "encerrada", "abandonada"] as const;
export type Fase = (typeof FASES)[number];

export const VERSOES_REGRAS = ["v1", "v2"] as const;
export type VersaoRegras = (typeof VERSOES_REGRAS)[number];
