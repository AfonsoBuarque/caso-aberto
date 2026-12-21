// O que cada tela recebe. O servidor monta uma visão por aparelho: a TV vê o que é público,
// cada celular vê o público mais o que é só dele. A solução só aparece em `revelacao`.
import type { Etiqueta, ExpressaoDelegado, Fase, VersaoRegras } from "./regras.ts";

export interface Relogio {
  fase: Fase;
  /** Hora do servidor (ms desde 1970) em que a fase acaba; null quando a fase não tem relógio. */
  terminaEm: number | null;
  /** Hora do servidor no envio. A tela calcula a diferença para o próprio relógio. */
  agora: number;
  /** Tempo que faltava quando pausou (pausa técnica ou TV fora). */
  restanteMs: number | null;
  pausa: "nao" | "tv_caiu" | "tecnica";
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
}

export interface VisaoComum {
  seq: number;
  partida: {
    codigo: string;
    fase: Fase;
    rodada: number | null;
    totalRodadas: number;
    regras: VersaoRegras;
    exemplo: boolean;
  };
  relogio: Relogio;
  caso: {
    titulo: string;
    abertura: { texto: string; imagem?: string };
    vitima: { nome: string; texto: string; imagem?: string };
    suspeitos: OpcaoPublica[];
    armas: OpcaoPublica[];
    locais: OpcaoPublica[];
    rodadas: Array<{ numero: number; titulo: string; texto?: string }>;
    delegado: { nome: string; imagem?: string };
  };
  mesas: MesaPublica[];
  /** Pistas comuns já liberadas. */
  comuns: PistaPublica[];
  /** Arquivo do caso: pistas pessoais compartilhadas e recados do delegado. */
  arquivo: { pistas: PistaPublica[]; recados: RecadoDelegado[] };
  mural: { cartoes: CartaoMural[]; ligacoes: LigacaoMural[]; pedidos: PedidoDesfazer[]; travado: boolean };
  delegado: DelegadoNaTela | null;
  revelacao: Revelacao | null;
}

export interface VisaoTv extends VisaoComum {
  papel: "tv";
  /** Só na entrada. */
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
    /** Pistas pessoais desta mesa já liberadas, compartilhadas ou não. */
    pistas: Array<PistaPublica & { compartilhada: boolean }>;
    pronto: boolean;
    acusacao: { suspeito: string | null; arma: string | null; local: string | null; confirmada: boolean };
  };
}

export type Visao = VisaoTv | VisaoCelular;
