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

// Capítulo do tipo "aparelho" (regras v3, seção 1, e revisão L1): a mesma regra da visita.
/** Interrogatório: perguntas por caso, somando todos os capítulos do tipo "interrogatorio". */
export const INTERROGATORIO = { total: 6 } as const;

export const SENHA = {
  // Senhas erradas diferentes até aparecer "Pedir dica".
  erradasParaDica: 3,
} as const;

/** Por que o detetive acha que a prova ajuda. Só para a conversa: não muda o resultado. */
export const MOTIVOS_VISITA = ["hora", "objeto", "lugar", "pessoa"] as const;
export type MotivoVisita = (typeof MOTIVOS_VISITA)[number];

/** Aviso na TV quando falta este tempo na rodada. */
export const AVISO_FINAL_S = 60;

/** Partida apagada fica na lixeira, restaurável, e some de vez depois disto. */
export const LIXEIRA = { dias: 7 } as const;

/**
 * Promoção (regras v3, seção 4; provisória: opção B e 6 travas, aprovadas pelo Afonso em 21/12/2026).
 * Vale o número de ordem que o servidor dá a cada registro individual, nunca o relógio do celular.
 * - janelaS: o primeiro registro certo que concorre abre esta janela (hora do servidor); quem também
 *   registrar certo e concorrer dentro dela é promovido junto.
 * - minProvasAcusacao: evidências anexadas para a acusação concorrer.
 * - semPistaGuardada: quem lacra com pista pessoal guardada não concorre.
 * - soComCasoResolvido: num final parcial ninguém é promovido; a TV só diz quem acertou.
 */
export const PROMOCAO = { janelaS: 12, minProvasAcusacao: 1, semPistaGuardada: true, soComCasoResolvido: true, errosPasta: 1 } as const;
// errosPasta: respostas erradas que a pasta individual aceita e ainda conta como certa (com `basta` certas).

/**
 * Acusação (regras v3, seção 3). Se nenhuma combinação igual passa da metade de quem conta, a TV diz
 * "a equipe está dividida" e abre mais uma tentativa, uma vez só. Quem lacrou na primeira e saiu fica com ela.
 */
export const ACUSACAO = { tentativas: 2 } as const;
export const OBJETIVOS = ["revisao", "acusacao"] as const;
export type Objetivo = (typeof OBJETIVOS)[number];

/**
 * Destaque da equipe (regras v3, fim da seção 4; aprovado pelo Afonso em 21/12/2026). Voto secreto no celular,
 * só com o caso resolvido, depois da revelação e antes dos créditos.
 * - minVotantes: presentes no fim para a votação abrir.
 * - minVotos: votos para valer o destaque (empate no topo com isso ou mais divide; abaixo, "ninguém disparou").
 * - fechaS: depois de a maioria votar, a votação fecha neste tempo, mesmo sem todos.
 */
export const DESTAQUE = { minVotantes: 3, minVotos: 2, fechaS: 90 } as const;

// Todo capítulo é a mesma fase, "rodada"; o número vem à parte (partida.rodada), sem limite de quantidade.
// "destaque": votação do destaque da equipe, entre a revelação e os créditos (encerrada); só com caso resolvido.
export const FASES = ["entrada", "abertura", "rodada", "acusacao", "revelacao", "destaque", "encerrada", "abandonada"] as const;
export type Fase = (typeof FASES)[number];

export const VERSOES_REGRAS = ["v1", "v2"] as const;
export type VersaoRegras = (typeof VERSOES_REGRAS)[number];
