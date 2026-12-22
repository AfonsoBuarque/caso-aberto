// Eventos do Socket.IO entre TV, celulares e servidor (docs/SERVIDOR-E-BANCO.md, seção 2).
//
// Conexão: io({ auth: { token } }) no mesmo endereço da página. Sem token, o aparelho só pode
// criar partida (TV), entrar ou recuperar uma mesa. Guarde o token no localStorage.
// Todo pedido usa a resposta (ack) do Socket.IO: socket.emit(evento, dados, (r) => ...).
// `idCliente`: contador do aparelho (1, 2, 3…), guardado no localStorage. Reenvie o MESMO
// número se o pedido ficar sem resposta; o servidor não aplica duas vezes. Não use crypto.randomUUID
// (não existe em página http).
import { z } from "zod";
import { ETIQUETAS, MOTIVOS_VISITA, VERSOES_REGRAS } from "./regras.ts";
import type { DelegadoNaTela, PartidaNaLixeira, PartidaSalva, Relogio, Visao } from "./visoes.ts";

const base = { idCliente: z.number().int().positive().optional() };
const id = z.string().min(1).max(64);

export const pedidos = {
  "tv:criar_partida": z.object({ ...base, casoId: z.string().optional(), regras: z.enum(VERSOES_REGRAS).optional() }),
  // "Continuar um caso": só de uma tela que não seja celular de detetive.
  "partidas:listar": z.object({}).optional(),
  "tv:continuar": z.object({ ...base, partidaId: id }),
  // Manda para a lixeira (some de vez em 7 dias). `codigo` é o da sala, mostrado na lista: prova que a pessoa confirmou a partida certa.
  "partida:apagar": z.object({ ...base, partidaId: id, codigo: z.string().trim().toUpperCase().length(4) }),
  // Tira da lixeira: volta para "Continuar um caso". A resposta traz o código (muda se outra sala já usa o antigo).
  "partida:restaurar": z.object({ ...base, partidaId: id }),
  // Para quem perdeu o código de volta: a TV mostra o da cadeira vazia.
  "tv:codigo_volta": z.object({ ...base, mesa: z.number().int().min(1).max(8) }),
  // Toque de cada um. Pausar vale com metade dos presentes; continuar, com mais da metade. `quero: false` tira o próprio voto.
  "pausa:votar": z.object({ ...base, para: z.enum(["pausar", "continuar"]), quero: z.boolean().default(true) }),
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
  // Capítulo do tipo "visita". Quem está na vez mostra uma prova do Arquivo para uma lembrança fechada.
  "visita:mostrar": z.object({ ...base, lembrancaId: id, item: id, motivo: z.enum(MOTIVOS_VISITA) }),
  // Quem está na vez passa na hora. Dos outros, é voto: mais da metade deles.
  "visita:passar": z.object({ ...base, quero: z.boolean().default(true) }),
  // Metade dos presentes.
  "visita:pedir_dica": z.object({ ...base, lembrancaId: id, quero: z.boolean().default(true) }),
  // Qualquer presente propõe e já vota. Não gasta a vez. Proposta nova troca a que está aberta.
  "visita:propor_contestacao": z.object({ ...base, lembrancaId: id, item: id }),
  // Mais da metade dos presentes. Sem nenhum voto, a proposta cai.
  "visita:votar_contestacao": z.object({ ...base, quero: z.boolean().default(true) }),
  "acusacao:marcar": z.object({
    ...base,
    suspeito: z.string().nullable().optional(),
    arma: z.string().nullable().optional(),
    local: z.string().nullable().optional(),
    // Evidências anexadas (ids do Arquivo ou pistas próprias). Manda a lista inteira; sem o campo, fica como estava.
    // Promoção: sem nenhuma, a acusação conta para a maioria mas não concorre.
    provas: z.array(id).max(24).optional(),
  }),
  // Lacra: é definitivo. Antes, se `eu.pistas` tem alguma com compartilhada false, o celular pergunta
  // "Você tem pistas guardadas. Compartilhar todas agora?": quem lacra com pista guardada não concorre à promoção.
  "acusacao:confirmar": z.object(base),
  // Pasta de revisão individual (eu.revisao). De perguntas.length - 1 até todas as respostas, cada pergunta uma vez.
  // `provas`: ids do Arquivo (comuns, pistas compartilhadas, lembranças) e pistas próprias ou de quem você cuida.
  // Só valem itens que todos já tinham antes deste capítulo (eu.revisao.novas fica de fora). Definitivo.
  "revisao:registrar": z.object({
    ...base,
    respostas: z.array(z.object({ pergunta: z.string().min(1).max(24), provas: z.array(id).min(1).max(12) })).min(1).max(5),
  }),
  // Cuidador das pistas de quem ficou sem sinal (VisaoComum.cuidados). Qualquer presente propõe e já vota;
  // vale com mais da metade dos presentes. Proposta nova troca a que está aberta. Quem volta retoma as pistas.
  "cuidador:propor": z.object({ ...base, ausente: z.number().int().min(1).max(8), cuidador: z.number().int().min(1).max(8) }),
  "cuidador:votar": z.object({ ...base, ausente: z.number().int().min(1).max(8), quero: z.boolean().default(true) }),
  "senha:tentar": z.object({ ...base, palpite: z.string().trim().min(1).max(40) }),
  "senha:pedir_dica": z.object({ ...base, quero: z.boolean().default(true) }),
  // Interrogatório (VisaoComum.interrogatorio). Quem está na vez escolhe uma pergunta; o suspeito responde na TV.
  "pergunta:escolher": z.object({ ...base, perguntaId: id }),
  // Igual à visita: quem está na vez passa na hora; dos outros, é voto (mais da metade dos outros presentes).
  "pergunta:passar": z.object({ ...base, quero: z.boolean().default(true) }),
  // Destaque da equipe (fase "destaque"). `mesa` de quem recebe o voto; null = abster. Definitivo:
  // votar de novo dá "voto_registrado". O celular mostra "Voto registrado" igual nos dois casos.
  "destaque:votar": z.object({ ...base, mesa: z.number().int().min(1).nullable() }),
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
  partidaId: string;
  token: string;
  codigo: string;
  enderecoQr: string;
}

type Ack<T = {}> = (r: Resposta<T>) => void;

/** Do aparelho para o servidor. */
export interface EventosDoCliente {
  "tv:criar_partida": (d: Pedido<"tv:criar_partida">, ack: Ack<RespostaCriarPartida>) => void;
  "partidas:listar": (d: Pedido<"partidas:listar">, ack: Ack<{ partidas: PartidaSalva[]; lixeira: PartidaNaLixeira[] }>) => void;
  "tv:continuar": (d: Pedido<"tv:continuar">, ack: Ack<RespostaCriarPartida>) => void;
  "partida:apagar": (d: Pedido<"partida:apagar">, ack: Ack) => void;
  "partida:restaurar": (d: Pedido<"partida:restaurar">, ack: Ack<{ codigo: string }>) => void;
  "tv:codigo_volta": (d: Pedido<"tv:codigo_volta">, ack: Ack<{ codigoVolta: string }>) => void;
  "pausa:votar": (d: Pedido<"pausa:votar">, ack: Ack) => void;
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
  "visita:mostrar": (d: Pedido<"visita:mostrar">, ack: Ack) => void;
  "visita:passar": (d: Pedido<"visita:passar">, ack: Ack) => void;
  "visita:pedir_dica": (d: Pedido<"visita:pedir_dica">, ack: Ack) => void;
  "visita:propor_contestacao": (d: Pedido<"visita:propor_contestacao">, ack: Ack) => void;
  "visita:votar_contestacao": (d: Pedido<"visita:votar_contestacao">, ack: Ack) => void;
  "acusacao:marcar": (d: Pedido<"acusacao:marcar">, ack: Ack) => void;
  "acusacao:confirmar": (d: Pedido<"acusacao:confirmar">, ack: Ack) => void;
  "revisao:registrar": (d: Pedido<"revisao:registrar">, ack: Ack) => void;
  "cuidador:propor": (d: Pedido<"cuidador:propor">, ack: Ack) => void;
  "cuidador:votar": (d: Pedido<"cuidador:votar">, ack: Ack) => void;
  /** Resposta traz `certa`. */
  "senha:tentar": (d: Pedido<"senha:tentar">, ack: Ack<{ certa: boolean }>) => void;
  "senha:pedir_dica": (d: Pedido<"senha:pedir_dica">, ack: Ack) => void;
  "pergunta:escolher": (d: Pedido<"pergunta:escolher">, ack: Ack) => void;
  "pergunta:passar": (d: Pedido<"pergunta:passar">, ack: Ack) => void;
  "destaque:votar": (d: Pedido<"destaque:votar">, ack: Ack) => void;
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
  /** Ninguém passou da metade: segunda (e última) tentativa da acusação. */
  | "acusacao_dividida"
  /** Mudou uma proposta, um voto ou um cuidador. mesa: a do ausente. */
  | "cuidado_mudou"
  /** Destaque: esta mesa votou ou se absteve (não diz em quem). */
  | "destaque_votou"
  | "falta_1_min"
  | "pausa_votou"
  | "pausa_mudou"
  | "delegado_arquivado"
  /** dados: { item, lembrancaId }. Prova na mesa: a pessoa está lembrando. */
  | "visita_mostrou"
  /** A pessoa falou. Nunca diz se a prova ajudou. */
  | "visita_falou"
  /** mesa: de quem é a vez agora. */
  | "visita_vez"
  /** Mudou algum voto da visita. */
  | "visita_votou"
  /** mesa: quem errou a senha. dados: { palpite }. */
  | "senha_errada"
  /** mesa: quem votou. dados: { quero }. */
  | "senha_votou"
  /** Saiu uma dica da senha. dados: { numero }. */
  | "senha_dica"
  /** dados: { como: "senha" | "dica" | "fim" }; mesa: quem acertou. */
  | "aparelho_aberto"
  /** mesa: quem escolheu. dados: { perguntaId }. O suspeito começa a responder. */
  | "pergunta_escolhida"
  /** dados: { perguntaId }. A resposta acabou; foi para o Arquivo. */
  | "pergunta_respondida"
  /** mesa: de quem é a vez de perguntar agora. */
  | "pergunta_vez"
  /** mesa: quem votou para passar a vez. dados: { quero }. */
  | "pergunta_votou";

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
  /**
   * Outra aba ou outro aparelho assumiu esta mesa (ou esta TV). Não reconectar sozinho.
   * Na TV, "usar esta janela" é um novo "tv:continuar" com o partidaId.
   */
  "sessao:substituida": () => void;
  /**
   * Token desconhecido ou partida apagada: voltar à tela de entrada. Com o texto de ERROS.partida_na_lixeira,
   * a partida está na lixeira: o token volta a valer quando a TV restaura e reabre o caso.
   */
  "sessao:invalida": (motivo: string) => void;
}

export const ERROS = {
  formato: "Pedido com formato errado.",
  sem_sessao: "Este aparelho não está em uma partida.",
  sala_nao_existe: "Não achei uma partida com esse código.",
  sala_cheia: "A sala já tem 8 detetives.",
  entrada_fechada: "A partida já começou. Se você já estava nela, use o seu código de volta.",
  partida_nao_existe: "Essa partida não está mais salva.",
  partida_na_lixeira: "Este caso foi para a lixeira. Ele volta se a TV restaurar.",
  partida_em_uso: "Essa partida está aberta em uma TV. Feche lá antes de apagar.",
  partida_impedida: "Essa partida está salva, mas não dá para abrir agora.",
  codigo_nao_confere: "O código não é o dessa partida. Nada foi apagado.",
  pausada: "O caso está guardado. A maioria precisa tocar em Continuar.",
  mesa_ocupada: "Essa cadeira está com sinal: o código aparece no próprio celular.",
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
  nao_e_sua_vez: "Agora é a vez de outro detetive.",
  lembrando: "Espere: a pessoa está lembrando.",
  lembranca_desconhecida: "Lembrança desconhecida.",
  lembranca_aberta: "Essa lembrança já voltou.",
  lembranca_fechada: "Essa lembrança ainda não voltou.",
  prova_indisponivel: "Essa prova ainda não está no Arquivo.",
  prova_repetida: "Essa prova já foi mostrada para essa lembrança.",
  dica_fechada: "Ainda não dá para pedir dica nessa lembrança.",
  sem_contestacoes: "As contestações desta visita acabaram.",
  sem_proposta: "Não há contestação em votação.",
  visita_aberta: "Ainda há lembranças para abrir.",
  sem_aparelho: "Não há aparelho trancado agora.",
  aparelho_fechado: "Primeiro abram o aparelho.",
  senha_invalida: "Use letras ou números.",
  senha_repetida: "Essa senha já foi tentada.",
  dica_senha_fechada: "A dica aparece depois de 3 senhas erradas diferentes.",
  acusacao_incompleta: "Marque suspeito, arma e local antes de confirmar.",
  acusacao_lacrada: "Sua acusação já está lacrada.",
  pasta_fechada: "A pasta de revisão não está aberta agora.",
  pergunta_desconhecida: "Pergunta desconhecida.",
  pergunta_feita: "Essa pergunta já foi feita.",
  perguntas_acabaram: "As perguntas deste caso já acabaram.",
  respondendo: "Espere: o suspeito está respondendo.",
  respostas_poucas: "Responda pelo menos as perguntas pedidas, cada uma uma vez.",
  prova_nova: "Essa prova é nova: espere o próximo capítulo para usá-la na pasta.",
  so_lembranca: "Cada resposta precisa de uma prova além das lembranças e dos depoimentos.",
  registro_feito: "Sua pasta já foi registrada.",
  nao_ausente: "Essa mesa não está ausente.",
  cuidador_invalido: "Essa pessoa não pode cuidar das pistas.",
  sem_proposta_cuidador: "Não há cuidador em votação para essa mesa.",
  voto_registrado: "Voto registrado.",
  voto_em_si: "Não dá para votar em você mesmo.",
  nao_pode_receber: "Esta pessoa não pode receber voto.",
  interno: "Erro no servidor. Tente de novo.",
} as const;
export type CodigoErro = keyof typeof ERROS;
