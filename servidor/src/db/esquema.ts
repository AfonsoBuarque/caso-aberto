// Tabelas do Postgres (docs/SERVIDOR-E-BANCO.md, seção 1). Etapa 2: só o que a meta usa,
// mais a fila do Delegado Chefe. Votação, transferência, perguntas, pedidos de TV e prazos genéricos
// entram nas próximas etapas.
// A solução NUNCA entra aqui: fica em casos/<caso>/jogo/segredo.json, lido só por src/segredo/.
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  check,
} from "drizzle-orm/pg-core";
import { ETIQUETAS, FASES, MOTIVOS_VISITA, VERSOES_REGRAS, type Caso, type Distribuicao } from "@caso-aberto/compartilhado";

const quando = (nome: string) => timestamp(nome, { withTimezone: true, mode: "date" });
const agora = (nome: string) => quando(nome).notNull().defaultNow();
const chave = () => uuid("id").primaryKey().defaultRandom();

export const pausaEnum = pgEnum("pausa", ["nao", "tv_caiu", "tecnica", "guardada"]);
export const regrasEnum = pgEnum("regras_versao", VERSOES_REGRAS);
export const situacaoEnum = pgEnum("situacao_mesa", ["ativa", "saiu", "assistindo"]);
export const papelEnum = pgEnum("papel_aparelho", ["tv", "celular"]);
export const etiquetaEnum = pgEnum("etiqueta", ETIQUETAS);
export const viaEnum = pgEnum("via_compartilhamento", ["botao", "mural", "visita"]);
export const alvoEnum = pgEnum("alvo_mural", ["cartao", "ligacao"]);
export const motivoDelegadoEnum = pgEnum("motivo_delegado", ["abertura", "rodada", "acusacao", "pista"]);

export const partida = pgTable(
  "partida",
  {
    id: chave(),
    codigo: text("codigo").notNull(),
    casoId: text("caso_id").notNull(),
    casoVersao: text("caso_versao").notNull(),
    // Cópia de caso.json e distribuicao.json (sem a solução): o caso salvo continua com a história
    // com que começou, mesmo que os arquivos mudem depois.
    casoDados: jsonb("caso_dados").$type<{ caso: Caso; distribuicao: Distribuicao }>(),
    regras: regrasEnum("regras_versao").notNull().default("v1"),
    fase: text("fase", { enum: FASES }).notNull().default("entrada"),
    // Número do capítulo na fase "rodada"; nulo nas outras. A quantidade vem do arquivo do caso.
    rodada: integer("rodada"),
    // De quem é a vez (visita). Continua de onde parou no capítulo seguinte que tiver vez.
    vezMesa: smallint("vez_mesa"),
    pausa: pausaEnum("pausa").notNull().default("nao"),
    seq: integer("seq").notNull().default(0),
    // Último número de ordem dado a um registro que vale promoção (acusação lacrada, pasta de revisão).
    // Sobe de 1 em 1 dentro da transação da jogada: dois registros juntos nunca têm o mesmo número.
    ordemRegistros: integer("ordem_registros").notNull().default(0),
    // Multiplica todos os tempos (1 = normal). Só para testes.
    escalaTempo: real("escala_tempo").notNull().default(1),
    casoResolvido: boolean("caso_resolvido"),
    ultimoPulsoEm: quando("ultimo_pulso_em"),
    criadaEm: agora("criada_em"),
    iniciadaEm: quando("iniciada_em"),
    encerradaEm: quando("encerrada_em"),
    // Na lixeira: some de vez 7 dias depois.
    apagadaEm: quando("apagada_em"),
  },
  (t) => [
    uniqueIndex("partida_codigo_aberta").on(t.codigo).where(sql`${t.fase} not in ('encerrada', 'abandonada') and ${t.apagadaEm} is null`),
  ],
);

export const detetive = pgTable(
  "detetive",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    mesa: smallint("mesa").notNull(),
    apelido: text("apelido").notNull(),
    avatar: text("avatar").notNull(),
    situacao: situacaoEnum("situacao").notNull().default("ativa"),
    comSinal: boolean("com_sinal").notNull().default(true),
    semSinalDesde: quando("sem_sinal_desde"),
    codigoVolta: text("codigo_volta").notNull(),
    anotacoes: text("anotacoes").notNull().default(""),
    entrouEm: agora("entrou_em"),
  },
  (t) => [
    uniqueIndex("detetive_mesa").on(t.partidaId, t.mesa),
    uniqueIndex("detetive_apelido").on(t.partidaId, sql`lower(${t.apelido})`),
    uniqueIndex("detetive_codigo_volta").on(t.partidaId, t.codigoVolta),
  ],
);

export const aparelho = pgTable(
  "aparelho",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    papel: papelEnum("papel").notNull(),
    detetiveId: uuid("detetive_id").references(() => detetive.id, { onDelete: "cascade" }),
    // Gerado no servidor. Segurança fica para depois: antes de abrir para fora de casa, guardar só o hash.
    token: text("token").notNull(),
    criadoEm: agora("criado_em"),
    substituidoEm: quando("substituido_em"),
  },
  (t) => [
    uniqueIndex("aparelho_token").on(t.token),
    uniqueIndex("aparelho_ativo_por_mesa").on(t.detetiveId).where(sql`${t.substituidoEm} is null`),
    index("aparelho_partida").on(t.partidaId),
  ],
);

// Toda fase com relógio: abertura, rodadas, acusação e revelação.
export const rodada = pgTable(
  "rodada",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    fase: text("fase", { enum: FASES }).notNull(),
    // Capítulo; 0 na abertura, na acusação e na revelação.
    numero: integer("numero").notNull().default(0),
    // Nulos: fase sem limite de tempo.
    duracaoMs: integer("duracao_ms"),
    comecouEm: agora("comecou_em"),
    terminaEm: quando("termina_em"),
    restanteMsNaPausa: integer("restante_ms_na_pausa"),
    terminouEm: quando("terminou_em"),
    motivoFim: text("motivo_fim"),
  },
  // A acusação pode ter duas linhas (ACUSACAO.tentativas), ambas com número 0. Aberta, só uma linha por partida.
  (t) => [
    uniqueIndex("rodada_fase").on(t.partidaId, t.fase, t.numero).where(sql`${t.fase} <> 'acusacao'`),
    uniqueIndex("rodada_aberta").on(t.partidaId).where(sql`${t.terminouEm} is null`),
  ],
);

export const pronto = pgTable(
  "pronto",
  {
    rodadaId: uuid("rodada_id").notNull().references(() => rodada.id, { onDelete: "cascade" }),
    detetiveId: uuid("detetive_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    em: agora("em"),
  },
  (t) => [primaryKey({ columns: [t.rodadaId, t.detetiveId] }), index("pronto_partida").on(t.partidaId)],
);

// Quem aceitou pausar (com o jogo correndo) ou continuar (com o caso guardado). Zera a cada mudança.
export const pausaVoto = pgTable(
  "pausa_voto",
  {
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    detetiveId: uuid("detetive_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    em: agora("em"),
  },
  (t) => [primaryKey({ columns: [t.partidaId, t.detetiveId] })],
);

// Só pistas pessoais. As comuns vêm do arquivo do caso e da fase.
export const evidenciaEntregue = pgTable(
  "evidencia_entregue",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    evidenciaId: text("evidencia_id").notNull(),
    rodada: smallint("rodada").notNull(),
    mesaOrigemId: uuid("mesa_origem_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    detentorId: uuid("detentor_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    liberadaEm: quando("liberada_em"),
    compartilhadaEm: quando("compartilhada_em"),
    compartilhadaPorId: uuid("compartilhada_por_id").references(() => detetive.id, { onDelete: "set null" }),
    via: viaEnum("via"),
    contaPonto: boolean("conta_ponto").notNull().default(false),
  },
  (t) => [
    uniqueIndex("evidencia_por_partida").on(t.partidaId, t.evidenciaId),
    index("evidencia_detentor").on(t.partidaId, t.detentorId),
  ],
);

// Histórico: uma linha por jogada, gravada na mesma transação da mudança.
export const jogada = pgTable(
  "jogada",
  {
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    tipo: text("tipo").notNull(),
    autorId: uuid("autor_id"),
    aparelhoId: uuid("aparelho_id"),
    idCliente: bigint("id_cliente", { mode: "number" }),
    dados: jsonb("dados"),
    // Resposta dada ao aparelho; devolvida de novo se o mesmo pedido chegar outra vez.
    resultado: jsonb("resultado"),
    criadaEm: agora("criada_em"),
  },
  (t) => [
    primaryKey({ columns: [t.partidaId, t.seq] }),
    uniqueIndex("jogada_idempotente").on(t.aparelhoId, t.idCliente),
  ],
);

export const muralCartao = pgTable(
  "mural_cartao",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    item: text("item").notNull(),
    numero: smallint("numero").notNull(),
    autorId: uuid("autor_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    x: real("x").notNull(),
    y: real("y").notNull(),
    presoEm: agora("preso_em"),
    removidoEm: quando("removido_em"),
    removidoPorId: uuid("removido_por_id").references(() => detetive.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("mural_item_preso").on(t.partidaId, t.item).where(sql`${t.removidoEm} is null`),
    index("mural_cartao_partida").on(t.partidaId),
  ],
);

export const muralLigacao = pgTable(
  "mural_ligacao",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    // Sempre gravados em ordem (a < b).
    cartaoAId: uuid("cartao_a_id").notNull().references(() => muralCartao.id, { onDelete: "cascade" }),
    cartaoBId: uuid("cartao_b_id").notNull().references(() => muralCartao.id, { onDelete: "cascade" }),
    etiqueta: etiquetaEnum("etiqueta").notNull(),
    autorId: uuid("autor_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    criadaEm: agora("criada_em"),
    removidaEm: quando("removida_em"),
    removidaPorId: uuid("removida_por_id").references(() => detetive.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("mural_ligacao_unica").on(t.cartaoAId, t.cartaoBId, t.etiqueta).where(sql`${t.removidaEm} is null`),
    index("mural_ligacao_partida").on(t.partidaId),
    check("mural_ligacao_ordem", sql`${t.cartaoAId} < ${t.cartaoBId}`),
  ],
);

export const muralPedido = pgTable(
  "mural_pedido",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    alvo: alvoEnum("alvo").notNull(),
    alvoId: uuid("alvo_id").notNull(),
    pedidoPorId: uuid("pedido_por_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    pedidoEm: agora("pedido_em"),
    confirmadoPorId: uuid("confirmado_por_id").references(() => detetive.id, { onDelete: "set null" }),
    confirmadoEm: quando("confirmado_em"),
    canceladoEm: quando("cancelado_em"),
  },
  (t) => [
    index("mural_pedido_partida").on(t.partidaId),
    check("mural_pedido_dois_detetives", sql`${t.confirmadoPorId} is null or ${t.confirmadoPorId} <> ${t.pedidoPorId}`),
  ],
);

export const acusacao = pgTable(
  "acusacao",
  {
    detetiveId: uuid("detetive_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    // 2 só quando a primeira terminou dividida (ACUSACAO.tentativas). Vale a mais nova que acusou.
    tentativa: smallint("tentativa").notNull().default(1),
    suspeito: text("suspeito"),
    arma: text("arma"),
    local: text("local"),
    atualizadaEm: agora("atualizada_em"),
    // Hora do servidor em que foi lacrada.
    confirmadaEm: quando("confirmada_em"),
    // Evidências anexadas pelo detetive. Sem nenhuma, conta para a maioria mas não concorre à promoção.
    provas: text("provas").array().notNull().default(sql`'{}'::text[]`),
    // Registro de promoção, gravado no lacre (regras v3, seção 4): número de ordem na partida
    // (partida.ordem_registros) e quantas pistas pessoais ainda estavam guardadas. Lidos só na revelação.
    ordem: integer("ordem"),
    pistasGuardadas: smallint("pistas_guardadas"),
  },
  (t) => [primaryKey({ columns: [t.detetiveId, t.tentativa] }), uniqueIndex("acusacao_ordem").on(t.partidaId, t.ordem)],
);

// Pasta de revisão individual (regras v3, seção 3): um registro por detetive, definitivo. `respostas`:
// [{ pergunta, provas }]. Ordem e pistas guardadas como no lacre da acusação; nada disso vai às telas antes da revelação.
export const revisaoRegistro = pgTable(
  "revisao_registro",
  {
    detetiveId: uuid("detetive_id").primaryKey().references(() => detetive.id, { onDelete: "cascade" }),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    respostas: jsonb("respostas").$type<Array<{ pergunta: string; provas: string[] }>>().notNull(),
    ordem: integer("ordem").notNull(),
    registradaEm: agora("registrada_em"),
    pistasGuardadas: smallint("pistas_guardadas").notNull(),
  },
  (t) => [uniqueIndex("revisao_registro_ordem").on(t.partidaId, t.ordem)],
);

// Cuidador das pistas de quem ficou sem sinal (regras v3, seção 1). Uma linha por ausente; some quando ele volta.
// `cuidadorId` nulo: ainda sem cuidador. `propostoId` e `votos`: votação aberta (mais da metade dos presentes).
export const cuidado = pgTable(
  "cuidado",
  {
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    ausenteId: uuid("ausente_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    cuidadorId: uuid("cuidador_id").references(() => detetive.id, { onDelete: "cascade" }),
    cuidaDesde: quando("cuida_desde"),
    propostoId: uuid("proposto_id").references(() => detetive.id, { onDelete: "cascade" }),
    votos: uuid("votos").array().notNull().default(sql`'{}'::uuid[]`),
    propostoEm: quando("proposto_em"),
  },
  (t) => [primaryKey({ columns: [t.partidaId, t.ausenteId] })],
);

// Criada só no início da revelação.
export const pontuacao = pgTable("pontuacao", {
  detetiveId: uuid("detetive_id").primaryKey().references(() => detetive.id, { onDelete: "cascade" }),
  partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
  ptsSuspeito: smallint("pts_suspeito").notNull(),
  ptsArma: smallint("pts_arma").notNull(),
  ptsLocal: smallint("pts_local").notNull(),
  ptsDossie: smallint("pts_dossie").notNull(),
  ptsCasoResolvido: smallint("pts_caso_resolvido").notNull(),
  total: smallint("total").notNull(),
  acertouTudo: boolean("acertou_tudo").notNull(),
  contaNaMaioria: boolean("conta_na_maioria").notNull(),
  vencedor: boolean("vencedor").notNull(),
  calculadaEm: agora("calculada_em"),
});

// Fila do Delegado Chefe (docs/DELEGADO-CHEFE.md). Cada fala, no máximo uma vez por partida.
export const delegadoFala = pgTable(
  "delegado_fala",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    falaId: text("fala_id").notNull(),
    // O único id que sai do servidor: sorteado, não diz qual fala nem qual pista.
    idPublico: text("id_publico").notNull(),
    motivo: motivoDelegadoEnum("motivo").notNull(),
    pista: text("pista"),
    enfileiradaEm: agora("enfileirada_em"),
    comecouEm: quando("comecou_em"),
    terminaEm: quando("termina_em"),
    // Saiu da fila sem aparecer: vai só para o Arquivo como "Recado do delegado".
    arquivadaEm: quando("arquivada_em"),
  },
  (t) => [uniqueIndex("delegado_fala_unica").on(t.partidaId, t.falaId)],
);

// Tudo o que aconteceu com as lembranças de uma visita: prova mostrada, contestação e dica.
// O que está aberto, corrigido e já tentado sai daqui. `resultado` nunca vai para as telas.
export const visitaAcao = pgTable(
  "visita_acao",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    rodada: integer("rodada").notNull(),
    lembrancaId: text("lembranca_id").notNull(),
    tipo: text("tipo", { enum: ["mostrar", "contestar", "dica"] }).notNull(),
    // Quem mostrou ou propôs; nulo na dica, que é do grupo.
    detetiveId: uuid("detetive_id").references(() => detetive.id, { onDelete: "cascade" }),
    item: text("item"),
    motivo: text("motivo", { enum: MOTIVOS_VISITA }),
    // Nulo: contestação proposta, ainda em votação.
    mostradaEm: quando("mostrada_em"),
    // Nulo com mostrada_em preenchido: a pessoa está lembrando.
    resolvidaEm: quando("resolvida_em"),
    resultado: text("resultado", { enum: ["abriu", "corrigiu", "dica", "nada"] }),
    fala: text("fala"),
  },
  (t) => [
    index("visita_acao_partida").on(t.partidaId),
    // Uma prova na mesa por vez, e uma proposta por vez.
    uniqueIndex("visita_acao_pendente").on(t.partidaId).where(sql`${t.mostradaEm} is not null and ${t.resolvidaEm} is null`),
    uniqueIndex("visita_acao_proposta").on(t.partidaId).where(sql`${t.mostradaEm} is null`),
  ],
);

// Votos em aberto na visita. assunto: "passar", "contestar" ou "dica:<lembrança>".
export const visitaVoto = pgTable(
  "visita_voto",
  {
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    detetiveId: uuid("detetive_id").notNull().references(() => detetive.id, { onDelete: "cascade" }),
    assunto: text("assunto").notNull(),
  },
  (t) => [primaryKey({ columns: [t.partidaId, t.detetiveId, t.assunto] })],
);

// Capítulo do tipo "aparelho": cada senha tentada, cada dica e a abertura no fim do capítulo.
// `normal` (sem acento, espaço, pontuação, minúsculas) impede repetir a mesma senha no capítulo.
// Os votos da dica usam visita_voto, com o assunto "senha_dica:<capítulo>".
export const senhaAcao = pgTable(
  "senha_acao",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    rodada: integer("rodada").notNull(),
    tipo: text("tipo", { enum: ["tentar", "dica", "fim"] }).notNull(),
    detetiveId: uuid("detetive_id").references(() => detetive.id, { onDelete: "cascade" }),
    palpite: text("palpite"),
    normal: text("normal"),
    certa: boolean("certa"),
    em: agora("em"),
  },
  (t) => [
    index("senha_acao_partida").on(t.partidaId),
    uniqueIndex("senha_acao_palpite").on(t.partidaId, t.rodada, t.normal).where(sql`${t.normal} is not null`),
  ],
);

// Interrogatório: cada pergunta escolhida, uma linha. A resposta toca até termina_em; respondida_em é quando
// o relógio do servidor fechou a resposta (e passou a vez). `ordem` conta na partida: 1..INTERROGATORIO.total.
export const perguntaFeita = pgTable(
  "pergunta_feita",
  {
    id: chave(),
    partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
    perguntaId: text("pergunta_id").notNull(),
    rodada: integer("rodada").notNull(),
    ordem: smallint("ordem").notNull(),
    detetiveId: uuid("detetive_id").references(() => detetive.id, { onDelete: "set null" }),
    mesa: smallint("mesa").notNull(),
    em: agora("em"),
    terminaEm: quando("termina_em").notNull(),
    respondidaEm: quando("respondida_em"),
  },
  (t) => [
    uniqueIndex("pergunta_feita_pergunta").on(t.partidaId, t.perguntaId),
    uniqueIndex("pergunta_feita_ordem").on(t.partidaId, t.ordem),
    // Uma resposta tocando por vez.
    uniqueIndex("pergunta_feita_respondendo").on(t.partidaId).where(sql`${t.respondidaEm} is null`),
  ],
);

// Destaque da equipe: um voto por detetive, definitivo. alvo nulo = absteve. Nunca vai às telas;
// só o resultado (quem chegou ao topo com DESTAQUE.minVotos), sem contagem.
export const destaqueVoto = pgTable("destaque_voto", {
  eleitorId: uuid("eleitor_id").primaryKey().references(() => detetive.id, { onDelete: "cascade" }),
  partidaId: uuid("partida_id").notNull().references(() => partida.id, { onDelete: "cascade" }),
  alvoId: uuid("alvo_id").references(() => detetive.id, { onDelete: "cascade" }),
  votadoEm: agora("votado_em"),
});

export type Partida = typeof partida.$inferSelect;
export type SenhaAcao = typeof senhaAcao.$inferSelect;
export type PerguntaFeita = typeof perguntaFeita.$inferSelect;
export type Detetive = typeof detetive.$inferSelect;
export type Aparelho = typeof aparelho.$inferSelect;
export type Rodada = typeof rodada.$inferSelect;
export type Pronto = typeof pronto.$inferSelect;
export type PausaVoto = typeof pausaVoto.$inferSelect;
export type EvidenciaEntregue = typeof evidenciaEntregue.$inferSelect;
export type MuralCartao = typeof muralCartao.$inferSelect;
export type MuralLigacao = typeof muralLigacao.$inferSelect;
export type MuralPedido = typeof muralPedido.$inferSelect;
export type Acusacao = typeof acusacao.$inferSelect;
export type Pontuacao = typeof pontuacao.$inferSelect;
export type DelegadoFala = typeof delegadoFala.$inferSelect;
export type VisitaAcao = typeof visitaAcao.$inferSelect;
export type VisitaVoto = typeof visitaVoto.$inferSelect;
export type DestaqueVoto = typeof destaqueVoto.$inferSelect;
export type RevisaoRegistro = typeof revisaoRegistro.$inferSelect;
export type Cuidado = typeof cuidado.$inferSelect;
