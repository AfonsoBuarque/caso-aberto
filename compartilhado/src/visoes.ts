// O que cada tela recebe. O servidor monta uma visão por aparelho: a TV vê o que é público,
// cada celular vê o público mais o que é só dele. A solução só aparece em `revelacao`.
import type { Etiqueta, ExpressaoDelegado, Fase, MotivoVisita, Objetivo, VersaoRegras } from "./regras.ts";

export interface Relogio {
  fase: Fase;
  /** Hora do servidor (ms desde 1970) em que a fase acaba; null quando está parada ou não tem relógio. */
  terminaEm: number | null;
  /** Hora do servidor no envio. A tela calcula a diferença para o próprio relógio. */
  agora: number;
  /** Tempo que faltava quando pausou. */
  restanteMs: number | null;
  /** O caso deixou esta fase sem relógio: acaba quando todos os presentes tocam em "Pronto". */
  semLimite: boolean;
  /**
   * "tv_caiu" e "tecnica" voltam sozinhas quando a TV reconecta.
   * "guardada": o grupo pausou, ou o caso foi reaberto; só volta quando a maioria dos presentes aceita.
   */
  pausa: "nao" | "tv_caiu" | "tecnica" | "guardada";
}

/** Votação de pausa em aberto. Existe quando alguém pediu para pausar, e sempre que o caso está guardado. */
export interface VotacaoPausa {
  para: "pausar" | "continuar";
  /** Mesas que já aceitaram. */
  mesas: number[];
  /** Quantas precisam aceitar, com quem está presente agora. */
  precisa: number;
}

/** Uma linha de "Continuar um caso", na TV. */
export interface PartidaSalva {
  id: string;
  codigo: string;
  titulo: string;
  exemplo: boolean;
  detetives: Array<{ mesa: number; apelido: string; iniciais: string; avatar: string }>;
  /** Última jogada de alguém (ms desde 1970, hora do servidor). */
  ultimaEm: number;
  criadaEm: number;
  /** Onde parou. `tituloRodada` é o nome dado pelo caso. */
  onde: { fase: Fase; rodada: number | null; totalRodadas: number; tituloRodada: string | null };
  /** Já tem uma TV ligada nela. */
  emUso: boolean;
  /** Preenchido quando não dá para abrir (ex.: a pasta do caso sumiu). A partida continua salva. */
  impedimento: string | null;
}

/** Partida apagada, ainda restaurável. */
export interface PartidaNaLixeira {
  id: string;
  codigo: string;
  titulo: string;
  exemplo: boolean;
  detetives: Array<{ mesa: number; apelido: string; iniciais: string; avatar: string }>;
  criadaEm: number;
  onde: PartidaSalva["onde"];
  /** Quando foi apagada (ms desde 1970, hora do servidor). */
  apagadaEm: number;
  /** Quando some de vez (apagadaEm + 7 dias). */
  someEm: number;
}

export interface OpcaoPublica {
  id: string;
  nome: string;
  descricao?: string;
  /** URL relativa, ex.: /midia/m-3k9f. */
  imagem?: string;
}

export interface PistaPublica {
  id: string;
  tipo: "comum" | "pessoal";
  rodada: number;
  titulo: string;
  texto: string;
  imagem?: string;
  /** Pessoal compartilhada: mesa que compartilhou. */
  compartilhadaPorMesa?: number;
  /** Rótulos do caso: "foto", "laudo", "email"... e "1998" ou "2026". */
  formato?: string;
  epoca?: string;
}

export interface RecadoDelegado {
  /** Id opaco, sorteado por partida. Não é o id do roteiro e não diz de que pista se trata. */
  id: string;
  texto: string;
  /** "apareceu" na TV ou foi "arquivado" direto por causa da fila. */
  como: "apareceu" | "arquivado";
}

export interface MesaPublica {
  id: string;
  mesa: number;
  apelido: string;
  /** 1 letra, ou 2 se a primeira letra repete na sala. Únicas na sala. */
  iniciais: string;
  avatar: string;
  comSinal: boolean;
  situacao: "ativa" | "saiu" | "assistindo";
  anfitriao: boolean;
  /** Tocou em "Pronto" nesta rodada. */
  pronto: boolean;
  /** No fim de cada rodada: compartilhou todas as pistas pessoais daquela rodada a tempo. */
  dossies: Array<"aberto" | "fechado">;
  /** Já confirmou a acusação (sem o conteúdo). */
  acusou: boolean;
}

export interface CartaoMural {
  id: string;
  numero: number;
  item: string;
  titulo: string;
  autorMesa: number;
  x: number;
  y: number;
}

export interface LigacaoMural {
  id: string;
  cartaoA: string;
  cartaoB: string;
  etiqueta: Etiqueta;
  autorMesa: number;
}

export interface PedidoDesfazer {
  id: string;
  alvo: "cartao" | "ligacao";
  alvoId: string;
  pedidoPorMesa: number;
}

/** Nunca leva o tipo da pista, a pista comentada nem a ordem do roteiro (docs/DELEGADO-CHEFE.md, seção 6). */
export interface DelegadoNaTela {
  /** Id opaco, o mesmo do recado no Arquivo. */
  id: string;
  texto: string;
  /** Depende só do momento da partida. */
  expressao: ExpressaoDelegado;
  comecouEm: number;
  terminaEm: number;
  imagem?: string;
  /** /midia/<id> da voz gravada, quando a fala tem. */
  audio?: string;
}

export interface Revelacao {
  solucao: { suspeito: string; arma: string; local: string };
  texto: string;
  provas: Array<{ item: "suspeito" | "arma" | "local"; pistas: string[]; explicacao: string }>;
  pistasFalsas: Array<{ pista: string; explicacao: string }>;
  casoResolvido: boolean;
  pontuacao: Array<{
    mesa: number;
    apelido: string;
    acusacao: { suspeito: string | null; arma: string | null; local: string | null } | null;
    suspeito: number;
    arma: number;
    local: number;
    dossie: number;
    casoResolvido: number;
    total: number;
    vencedor: boolean;
  }>;
  // ---- Regras v3 (seção 4; provisório). Só existem aqui, na revelação. ----
  /** Com um objetivo só (revisao null): "resolvido" ou "nenhum". */
  final: FinalCaso;
  /** Culpado achado pela maioria, e a solução (ids, os mesmos de `solucao`). */
  acusacao: { achado: boolean; quem: string; arma: string; local: string };
  /** Pedido de revisão. null quando o caso tem um objetivo só (hoje sempre: a pasta ainda não existe no servidor). */
  revisao: { aceita: boolean; perguntas: Array<{ pergunta: string; certa: boolean }> } | null;
  /** Mesas que acertaram os três itens, em ordem. */
  acertaram: number[];
  /**
   * Promovidos, por objetivo: o primeiro registro certo que cumpria as travas, pela ordem do servidor, e
   * quem também acertou na janela de PROMOCAO.janelaS. Pode haver mais de um por objetivo. Vazio fora de "resolvido".
   * Antes da revelação, nenhuma tela vê ordem, hora de registro nem promovido.
   * `ordem`: número do registro na partida (1, 2, 3…). `em`: hora do servidor (ms desde 1970).
   */
  promovidos: Array<{ objetivo: Objetivo; mesa: number; apelido: string; ordem: number; em: number }>;
}

export type FinalCaso = "resolvido" | "so_inocentado" | "so_culpado" | "nenhum";

/**
 * Destaque da equipe. null quando a votação não abriu (final parcial ou menos de DESTAQUE.minVotantes presentes).
 * Nunca leva em quem cada um votou nem quantos votos alguém teve.
 */
export interface VisaoDestaque {
  /** "votando": fase "destaque". "fechado": já fechou (fase "encerrada"). */
  estado: "votando" | "fechado";
  /** Quem vota: os presentes (e quem já votou). `registrado` é igual para voto e abstenção. */
  votantes: Array<{ mesa: number; registrado: boolean }>;
  /** Hora do servidor em que fecha (DESTAQUE.fechaS depois de a maioria votar); null antes disso ou com a partida parada. */
  fechaEm: number | null;
  /** Só em "fechado": as mesas do destaque (empate divide). Vazio = "ninguém disparou". */
  mesas: number[];
}

/** `prova` é o id do item que trouxe aquela versão; null quando a lembrança abriu com a última dica. */
export interface VersaoLembranca {
  texto: string;
  prova: string | null;
}

export interface Votos {
  mesas: number[];
  /** Quantas precisam aceitar, com quem está presente agora. */
  precisa: number;
}

/**
 * A visita, igual na TV e nos celulares. Nada aqui diz se uma prova ajudou, qual serviria
 * ou se uma lembrança tem erro: a diferença só aparece na fala.
 */
export interface VisaoVisita {
  pessoa: { nome: string; papel?: string; imagem?: string };
  lugar: { nome: string; imagem?: string } | null;
  selo: string;
  /** A última fala da pessoa; null enquanto ela está lembrando. */
  fala: { id: string; texto: string } | null;
  /** Hora do servidor em que sai o resultado da prova, da contestação ou da dica; null fora disso. Até lá, nada novo é aceito. */
  lembrandoAte: number | null;
  lembrancas: Array<{
    id: string;
    numero: number;
    comeco: string;
    estado: "fechada" | "aberta";
    /** Aberta: 1. Corrigida: 2, a mais nova por último. */
    versoes: VersaoLembranca[];
    /** Provas que já não ajudaram nesta lembrança. Mostrar de novo é recusado. */
    tentadas: string[];
    /** `textos`: as dicas já dadas, para reler. */
    dica: Votos & { liberada: boolean; usadas: number; textos: string[] };
  }>;
  /** Fala de saída; só com todas as lembranças abertas (é quando o "Pronto" aparece). */
  despedida: string | null;
  vezMesa: number;
  /**
   * Celular da vez sem sinal: `desde` (hora do servidor, ms) e `passaEm`, quando a vez passa sozinha
   * (null se a pessoa não apareceu desde o "Continuar"; a vez passa no próximo toque do relógio). null = com sinal.
   */
  vezSemSinal?: { desde: number | null; passaEm: number | null } | null;
  /** Votos dos outros para passar a vez de quem emperrou. */
  passar: Votos;
  /** A última prova na mesa. motivo null = contestação. */
  mostrada: { item: string; porMesa: number; lembrancaId: string; motivo: MotivoVisita | null; em: number } | null;
  contestacao: { restam: number; proposta: ({ lembrancaId: string; item: string; porMesa: number } & Votos) | null };
}

/** Continua no Arquivo depois da visita e pode ir para o mural (mural:prender com este id). */
export interface LembrancaNoArquivo {
  id: string;
  rodada: number;
  titulo: string;
  epoca?: string;
  pessoa: string;
  selo: string;
  comeco: string;
  versoes: VersaoLembranca[];
}

/**
 * Capítulo do tipo "aparelho": o conteúdo fica trancado até a senha certa ou a última dica.
 * Igual na TV e nos celulares; a senha nunca sai do servidor.
 */
export interface VisaoAparelho {
  nome: string;
  imagem?: string;
  tela?: string;
  aberto: boolean;
  /** Como abriu; `mesa` só quando foi senha. */
  abriu: { como: "senha" | "dica" | "fim"; mesa: number | null } | null;
  /** Senhas erradas já tentadas, na ordem (salvas na pausa). */
  erradas: Array<{ palpite: string; mesa: number | null }>;
  /** `liberada`: já dá para pedir. `textos`: as dicas que já saíram. `abreNaProxima`: a próxima dica abre o aparelho. */
  dica: Votos & { liberada: boolean; textos: string[]; abreNaProxima: boolean };
}

/**
 * Capítulo do tipo "interrogatorio". Igual na TV e nos celulares. As respostas das perguntas
 * que ninguém escolheu nunca saem do servidor.
 */
export interface VisaoInterrogatorio {
  /** Perguntas por caso (INTERROGATORIO.total) e quantas já foram feitas, somando todos os capítulos. */
  total: number;
  feitas: number;
  vezMesa: number;
  /** Como na visita: celular da vez sem sinal. */
  vezSemSinal?: { desde: number | null; passaEm: number | null } | null;
  /** Votos dos outros para passar a vez. */
  passar: Votos;
  /** As deste capítulo, na ordem do caso. `suspeito`: id em caso.suspeitos. */
  perguntas: Array<{ id: string; suspeito: string; pergunta: string; feita: boolean }>;
  /** O suspeito está respondendo até `ate` (hora do servidor, ms). Nada novo é aceito até lá. `audio`: /midia/<id>. */
  respondendo: { perguntaId: string; suspeito: string; pergunta: string; resposta: string; porMesa: number; ate: number; audio?: string } | null;
}

/** Pergunta já respondida: fica no Arquivo. `ordem`: 1, 2, 3… na partida. */
export interface Depoimento {
  perguntaId: string;
  ordem: number;
  capitulo: number;
  suspeito: string;
  pergunta: string;
  resposta: string;
  porMesa: number;
  audio?: string;
}

export interface VisaoComum {
  seq: number;
  partida: {
    codigo: string;
    fase: Fase;
    /** Número do capítulo; null fora da fase "rodada". */
    rodada: number | null;
    totalRodadas: number;
    regras: VersaoRegras;
    exemplo: boolean;
  };
  relogio: Relogio;
  votacaoPausa: VotacaoPausa | null;
  caso: {
    titulo: string;
    abertura: { texto: string; imagem?: string };
    vitima: { nome: string; texto: string; imagem?: string };
    suspeitos: OpcaoPublica[];
    armas: OpcaoPublica[];
    locais: OpcaoPublica[];
    /** Só os capítulos que já começaram. `tipo`: "investigacao", "visita"... */
    rodadas: Array<{ numero: number; titulo: string; texto?: string; anterior?: string; tipo: string }>;
    delegado: { nome: string; imagem?: string };
  };
  mesas: MesaPublica[];
  /** Pistas comuns já liberadas. */
  comuns: PistaPublica[];
  /** Arquivo do caso: pistas pessoais compartilhadas e recados do delegado. */
  arquivo: { pistas: PistaPublica[]; recados: RecadoDelegado[]; lembrancas: LembrancaNoArquivo[]; depoimentos?: Depoimento[] };
  mural: { cartoes: CartaoMural[]; ligacoes: LigacaoMural[]; pedidos: PedidoDesfazer[]; travado: boolean };
  /** Só durante um capítulo do tipo "visita". */
  visita: VisaoVisita | null;
  /** Só durante um capítulo do tipo "aparelho" com bloco no caso. */
  aparelho: VisaoAparelho | null;
  /** Só durante um capítulo do tipo "interrogatorio" com perguntas no caso. */
  interrogatorio?: VisaoInterrogatorio | null;
  delegado: DelegadoNaTela | null;
  revelacao: Revelacao | null;
  destaque: VisaoDestaque | null;
  /**
   * Pistas de quem está sem sinal há mais de PRESENCA.esperaSemSinalS. Só nas fases "rodada" e "acusacao",
   * uma linha por ausente. `cuidador`: mesa escolhida pelo grupo; `proposta`: votação aberta.
   */
  cuidados: Array<{ ausente: number; cuidador: number | null; proposta: ({ cuidador: number } & Votos) | null }>;
  /** Só na fase "acusacao". `dividida`: a primeira tentativa não teve maioria; esta é a última. */
  acusacao: { tentativa: 1 | 2; dividida: boolean } | null;
}

export interface VisaoTv extends VisaoComum {
  papel: "tv";
  /** Na entrada e com o caso guardado: o QR leva o IP de agora, para quem volta. */
  entrada: { enderecoQr: string; qrSvg: string; avisoEndereco: string | null } | null;
}

export interface VisaoCelular extends VisaoComum {
  papel: "celular";
  eu: {
    detetiveId: string;
    mesa: number;
    apelido: string;
    iniciais: string;
    avatar: string;
    codigoVolta: string;
    anfitriao: boolean;
    situacao: "ativa" | "saiu" | "assistindo";
    anotacoes: string;
    /** Pistas pessoais desta mesa já liberadas, compartilhadas ou não. `compartilhadaPor`: mesa do cuidador que compartilhou. */
    pistas: Array<PistaPublica & { compartilhada: boolean; compartilhadaPor?: number }>;
    pronto: boolean;
    /**
     * Da tentativa atual (VisaoComum.acusacao). Na segunda, volta vazia, menos para quem lacrou na primeira e
     * ainda não marcou de novo. `confirmada`: lacrou nesta tentativa. `lacrada`: lacrou em alguma.
     */
    acusacao: { suspeito: string | null; arma: string | null; local: string | null; provas: string[]; confirmada: boolean; lacrada: boolean };
    /**
     * Pasta de revisão individual. null se o caso não tem pasta ou antes do capítulo dela.
     * `aberto`: dá para registrar agora (capítulo da pasta em diante, até a acusação, sem pausa, ainda sem registro).
     * `faltam`: mesas presentes que não tocaram em Pronto neste capítulo (só informação; vazio na acusação).
     * `novas`: ids que só chegaram neste capítulo (ou na acusação): recusados com "prova_nova" até o próximo.
     * Nada aqui diz se uma resposta está certa.
     */
    revisao: {
      perguntas: Array<{ id: string; pergunta: string }>;
      aberto: boolean;
      faltam: number[];
      novas: string[];
      /** Capítulo em que o registro abre (a pasta aparece antes, em `capitulo` do caso). */
      registroDesde: number;
      feito: boolean;
    } | null;
    /** Pistas de quem esta mesa cuida, enquanto a pessoa está ausente. */
    cuido: Array<{ mesa: number; pistas: Array<PistaPublica & { compartilhada: boolean }> }>;
    /** Só com a votação do destaque aberta ou fechada; null fora dela. */
    destaque: { candidatos: number[]; registrado: boolean } | null;
  };
}

export type Visao = VisaoTv | VisaoCelular;
