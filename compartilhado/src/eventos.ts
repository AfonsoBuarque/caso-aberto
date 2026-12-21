// Eventos do Socket.IO entre TV, celulares e servidor (docs/SERVIDOR-E-BANCO.md, seção 2).
//
// Conexão: io({ auth: { token } }) no mesmo endereço da página. Sem token, o aparelho só pode
// criar partida (TV), entrar ou recuperar uma mesa. Guarde o token no localStorage.
// Todo pedido usa a resposta (ack) do Socket.IO: socket.emit(evento, dados, (r) => ...).
// `idCliente`: contador do aparelho (1, 2, 3…), guardado no localStorage. Reenvie o MESMO
// número se o pedido ficar sem resposta; o servidor não aplica duas vezes. Não use crypto.randomUUID
// (não existe em página http).
import { z } from "zod";
import { ETIQUETAS, VERSOES_REGRAS } from "./regras.ts";
import type { DelegadoNaTela, Relogio, Visao } from "./visoes.ts";

const base = { idCliente: z.number().int().positive().optional() };
const id = z.string().min(1).max(64);

export const pedidos = {
  "tv:criar_partida": z.object({ ...base, casoId: z.string().optional(), regras: z.enum(VERSOES_REGRAS).optional() }),
  "sala:entrar": z.object({
    ...base,
    codigo: z.string().trim().toUpperCase().length(4),
    apelido: z.string().trim().min(1).max(16),
    avatar: z.string().trim().min(1).max(32),
  }),
  "sala:recuperar": z.object({
    ...base,
    codigo: z.string().trim().toUpperCase().length(4),
    // Aceita "kpm-72q" ou "KPM72Q": tira o que não é letra ou número.
    codigoVolta: z.string().transform((s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "")).pipe(z.string().length(6)),
  }),
  "sala:comecar": z.object(base),
  "rodada:pronto": z.object(base),
  "evidencia:compartilhar": z.object({ ...base, evidenciaId: id }),
  "mural:prender": z.object({ ...base, item: id }),
  "mural:ligar": z.object({ ...base, cartaoA: id, cartaoB: id, etiqueta: z.enum(ETIQUETAS) }),
  "mural:desfazer": z.object({ ...base, alvo: z.enum(["cartao", "ligacao"]), id }),
  "mural:confirmar": z.object({ ...base, pedidoId: id }),
  "mural:posicoes": z.object({
    cartoes: z.array(z.object({ id, x: z.number().min(0).max(1), y: z.number().min(0).max(1) })).max(12),
  }),
  "acusacao:marcar": z.object({
    ...base,
    suspeito: z.string().nullable().optional(),
    arma: z.string().nullable().optional(),
    local: z.string().nullable().optional(),
  }),
  "acusacao:confirmar": z.object(base),
  "anotacoes:salvar": z.object({ texto: z.string().max(5000) }),
  "estado:pedir": z.object({}).optional(),
} as const;

export type NomePedido = keyof typeof pedidos;
export type Pedido<N extends NomePedido> = z.input<(typeof pedidos)[N]>;

export type Resposta<T = {}> = ({ ok: true; seq?: number } & T) | { ok: false; erro: string; mensagem: string };

export interface RespostaEntrada {
  token: string;
  detetiveId: string;
  mesa: number;
  codigoVolta: string;
}
export interface RespostaCriarPartida {
  token: string;
  codigo: string;
  enderecoQr: string;
}

type Ack<T = {}> = (r: Resposta<T>) => void;

/** Do aparelho para o servidor. */
export interface EventosDoCliente {
  "tv:criar_partida": (d: Pedido<"tv:criar_partida">, ack: Ack<RespostaCriarPartida>) => void;
  "sala:entrar": (d: Pedido<"sala:entrar">, ack: Ack<RespostaEntrada>) => void;
  "sala:recuperar": (d: Pedido<"sala:recuperar">, ack: Ack<RespostaEntrada>) => void;
  "sala:comecar": (d: Pedido<"sala:comecar">, ack: Ack) => void;
  "rodada:pronto": (d: Pedido<"rodada:pronto">, ack: Ack) => void;
  "evidencia:compartilhar": (d: Pedido<"evidencia:compartilhar">, ack: Ack) => void;
  "mural:prender": (d: Pedido<"mural:prender">, ack: Ack<{ cartaoId: string }>) => void;
  "mural:ligar": (d: Pedido<"mural:ligar">, ack: Ack<{ ligacaoId: string }>) => void;
  "mural:desfazer": (d: Pedido<"mural:desfazer">, ack: Ack<{ pedidoId?: string; desfeito: boolean }>) => void;
  "mural:confirmar": (d: Pedido<"mural:confirmar">, ack: Ack) => void;
  "mural:posicoes": (d: Pedido<"mural:posicoes">, ack: Ack) => void;
  "acusacao:marcar": (d: Pedido<"acusacao:marcar">, ack: Ack) => void;
  "acusacao:confirmar": (d: Pedido<"acusacao:confirmar">, ack: Ack) => void;
  "anotacoes:salvar": (d: Pedido<"anotacoes:salvar">, ack: Ack) => void;
  "estado:pedir": (d: Pedido<"estado:pedir">, ack: Ack) => void;
}

export type TipoAviso =
  | "detetive_entrou"
  | "sinal_mudou"
  | "fase_mudou"
  | "evidencia_compartilhada"
  | "mural_prendeu"
  | "mural_ligou"
  | "mural_desfez"
  | "mural_pedido"
  | "acusacao_confirmada"
  | "falta_1_min"
  | "delegado_arquivado";

export interface Aviso {
  seq: number;
  tipo: TipoAviso;
  mesa?: number;
  dados?: Record<string, unknown>;
}

/** Do servidor para o aparelho. */
export interface EventosDoServidor {
  /** Visão completa deste aparelho. Chega na conexão e depois de cada jogada. */
  estado: (v: Visao) => void;
  /** Para animação e som. Se `seq` pular, peça "estado:pedir". */
  aviso: (a: Aviso) => void;
  relogio: (r: Relogio) => void;
  /** Delegado Chefe entra na TV. Também vem em `estado.delegado` enquanto estiver na tela. */
  "delegado:aparece": (d: DelegadoNaTela) => void;
  /** Outra aba ou outro aparelho assumiu esta mesa. Não reconectar sozinho. */
  "sessao:substituida": () => void;
  /** Token desconhecido ou partida apagada: apagar o token e voltar à tela de entrada. */
  "sessao:invalida": (motivo: string) => void;
}

export const ERROS = {
  formato: "Pedido com formato errado.",
  sem_sessao: "Este aparelho não está em uma partida.",
  sala_nao_existe: "Não achei uma partida com esse código.",
  sala_cheia: "A sala já tem 8 detetives.",
  entrada_fechada: "A partida já começou; não dá mais para entrar.",
  apelido_repetido: "Já tem um detetive com esse apelido.",
  apelido_sem_letra: "O apelido precisa ter pelo menos uma letra.",
  iniciais_repetidas: "As iniciais desse apelido ficam iguais às de outro detetive. Mude um pouco o apelido.",
  codigo_volta_errado: "Código de volta não confere.",
  so_anfitriao: "Só quem entrou primeiro pode começar.",
  poucos_detetives: "São precisos pelo menos 3 detetives.",
  fase_errada: "Isso não vale nesta fase.",
  so_tv: "Só a TV faz isso.",
  so_celular: "Só um celular de detetive faz isso.",
  nao_ativo: "Sua mesa não está ativa.",
  pista_desconhecida: "Pista desconhecida.",
  pista_nao_e_sua: "Essa pista não é sua.",
  ja_compartilhada: "Essa pista já está no Arquivo.",
  item_indisponivel: "Esse item ainda não está disponível para o mural.",
  mural_cheio: "O mural está cheio. Tire uma evidência antes.",
  limite_pessoal: "Você já usou o seu limite no mural.",
  ja_no_mural: "Esse item já está no mural.",
  cartao_desconhecido: "Cartão desconhecido.",
  ligacao_invalida: "Ligação inválida.",
  ligacao_repetida: "Essa ligação já existe.",
  linhas_cheias: "O mural já tem 16 linhas. Tire uma antes.",
  pedido_desconhecido: "Pedido desconhecido.",
  mesmo_detetive: "Outro detetive precisa confirmar.",
  mural_travado: "O mural está travado na acusação.",
  opcao_desconhecida: "Opção desconhecida.",
  acusacao_incompleta: "Marque suspeito, arma e local antes de confirmar.",
  acusacao_lacrada: "Sua acusação já está lacrada.",
  interno: "Erro no servidor. Tente de novo.",
} as const;
export type CodigoErro = keyof typeof ERROS;
