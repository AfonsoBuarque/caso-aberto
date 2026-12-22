// Formato dos arquivos de um caso, para o jogo rodar.
// Pasta de cada caso: casos/<id>/jogo/
//   caso.json          o que o jogo mostra, aos poucos (nunca é enviado inteiro a ninguém)
//   segredo.json       solução e revelação; só o servidor lê, só no fim
//   distribuicao.json  quem recebe cada pista pessoal, por tamanho de grupo (mesmo formato do verificador)
// Os ids seguem o verificador: S1.. suspeitos, A1.. armas, L1.. locais, E01.. pistas comuns,
// P01.. pistas pessoais, Q01.. perguntas, D01.. falas do delegado, M01.. lembranças de uma visita.
// "Rodada" e "capítulo" são a mesma coisa. Um caso tem quantos quiser.
import { z } from "zod";
import { VISITA } from "./regras.ts";

const texto = z.string().min(1);
// Caminho relativo à pasta do caso, ex.: "imagens/cena.png". Nunca sai do servidor; vira um id opaco.
const midia = z.string().regex(/^(?!\/)(?!.*\.\.)[\w./-]+$/, "caminho relativo à pasta do caso").optional();

export const idSuspeito = z.string().regex(/^S\d+$/);
export const idArma = z.string().regex(/^A\d+$/);
export const idLocal = z.string().regex(/^L\d+$/);
export const idEvidencia = z.string().regex(/^[EP]\d+$/);
export const idFala = z.string().regex(/^D\d+$/);
export const idLembranca = z.string().regex(/^M\d+$/);
export const idInterrogatorio = z.string().regex(/^Q\d+$/);

const numeroRodada = z.number().int().min(1);

const opcao = <T extends z.ZodType<string>>(id: T) =>
  z.object({ id, nome: texto, descricao: texto.optional(), imagem: midia });

export const evidenciaSchema = z.object({
  tipo: z.enum(["comum", "pessoal"]),
  rodada: numeroRodada,
  titulo: texto,
  texto: texto,
  imagem: midia,
  // Rótulos livres do caso, só para a tela mostrar: "foto", "laudo", "email"... e a época, "1998" ou "2026".
  formato: z.string().regex(/^[a-z0-9_-]+$/).max(24).optional(),
  epoca: z.string().min(1).max(16).optional(),
});

export const falaDelegadoSchema = z
  .object({
    id: idFala,
    // abertura, início de um capítulo (rodada_1, rodada_2...), acusação, ou a primeira vez que a pista entra no mural
    momento: z.string().regex(/^(abertura|rodada_[1-9]\d*|acusacao|pista)$/, "momento: abertura, rodada_<número>, acusacao ou pista"),
    pista: idEvidencia.optional(),
    texto: texto,
    duracao_s: z.number().positive().max(30),
    // Voz gravada, caminho dentro de jogo/ (ex.: audios/delegado/d01.mp3). Sem ela, a fala é só texto.
    audio: midia,
  })
  .refine((f) => (f.momento === "pista") === !!f.pista, "fala de pista precisa de 'pista', e só ela");

// Segundos, ou "sem_limite": a fase só acaba quando todos os presentes tocam em "Pronto"
// (na acusação, quando todos os presentes confirmam).
const duracao = z.union([z.number().int().positive(), z.literal("sem_limite")]);
export const duracoesSchema = z.object({
  abertura: duracao,
  rodadas: z.array(duracao).min(1),
  acusacao: duracao,
  revelacao: duracao,
});

// Lembrança de uma visita. `abre` e `correcao` nunca saem do servidor.
export const lembrancaSchema = z.object({
  id: idLembranca,
  // Nome no Arquivo e no mural. Só aparece depois de aberta.
  titulo: texto,
  epoca: z.string().min(1).max(16).optional(),
  // O pedaço que a pessoa já lembra, com o buraco. Aparece desde o começo da visita.
  comeco: texto,
  // Aberta por uma prova: inteira, com o detalhe de história.
  completa: texto,
  // Provas que abrem. Pelo menos uma comum, já na mesa neste capítulo.
  abre: z.array(idEvidencia).min(1),
  // Uma por pedido de dica. A primeira aponta para uma prova comum; a última É a lembrança em
  // versão curta, com o mesmo que serve ao caso.
  dicas: z.array(texto).length(VISITA.dicas),
  // Só se a memória estiver trocada. O jogo nunca diz quais têm isto.
  correcao: z.object({ com: z.array(idEvidencia).min(1), texto: texto }).optional(),
});

export const visitaSchema = z.object({
  pessoa: z.object({ nome: texto, papel: texto.optional(), imagem: midia }),
  lugar: z.object({ nome: texto, imagem: midia }).optional(),
  // Selo das lembranças no Arquivo, ex.: "contada em 2026 sobre 1998".
  selo: texto,
  // O que a pessoa diz quando o grupo chega e, com todas as lembranças abertas, na saída.
  chegada: texto,
  despedida: texto.optional(),
  // Quando a prova não ajuda; e quando a contestação não desmente ("é assim que eu lembro").
  // O servidor vai girando a lista. Nenhuma fala pode insinuar se a prova importa para o caso.
  nao_ajuda: z.array(texto).min(1),
  nao_desmente: z.array(texto).min(1),
  // Na ordem em que a TV mostra.
  lembrancas: z.array(lembrancaSchema).min(1),
});

// Capítulo do tipo "aparelho" (regras v3, seção 1): o conteúdo fica trancado até alguém acertar a senha
// (em segredo.json, `aparelhos`) ou até o grupo pedir uma dica a mais do que há.
export const aparelhoSchema = z.object({
  nome: texto,
  imagem: midia,
  // Texto da tela de bloqueio, ex.: "Digite a senha". Não pode entregar a senha.
  tela: texto.optional(),
  // Na ordem. Pedir uma dica a mais do que há abre o aparelho.
  dicas: z.array(texto).min(1).max(3),
  // Evidências deste capítulo que só aparecem com o aparelho aberto.
  conteudo: z.array(idEvidencia).min(1),
});

export const rodadaSchema = z
  .object({
    numero: numeroRodada,
    titulo: texto,
    texto: texto.optional(),
    // "No capítulo anterior": texto fixo para quem volta outro dia. Não cita pista, suspeito nem hora.
    anterior: texto.optional(),
    // Livre: "investigacao", "visita", "aparelho", "interrogatorio", "decisao"... "visita" e "aparelho" (com o bloco)
    // mudam as regras; os outros jogam como investigação.
    tipo: z.string().regex(/^[a-z0-9_-]+$/).max(24).default("investigacao"),
    visita: visitaSchema.optional(),
    aparelho: aparelhoSchema.optional(),
  })
  .refine((r) => (r.tipo === "visita") === !!r.visita, "capítulo do tipo visita precisa do bloco 'visita', e só ele")
  .refine((r) => !r.aparelho || r.tipo === "aparelho", "o bloco 'aparelho' só vale em capítulo do tipo aparelho");

// Pasta de revisão individual (regras v3, seção 3). Só as perguntas: o que vale como prova fica no segredo.
// Aparece no capítulo `capitulo` e fica até a acusação. Cada um registra uma vez: perguntas.length - 1 respostas no mínimo.
export const idPergunta = z.string().regex(/^[a-z0-9_-]+$/).max(24);
export const revisaoSchema = z.object({
  /** A pasta aparece neste capítulo. */
  capitulo: numeroRodada,
  /** O registro individual só abre neste capítulo (padrão: `capitulo`). Impede fechar a pasta cedo demais. */
  registro_desde: numeroRodada.optional(),
  perguntas: z.array(z.object({ id: idPergunta, pergunta: texto })).min(2).max(5),
});

// Interrogatório (regras v3): no capítulo do tipo "interrogatorio", a vez roda pelas mesas e cada uma escolhe
// uma pergunta a um suspeito. A resposta é fixa e só sai do servidor depois de escolhida.
// INTERROGATORIO.total perguntas por caso; as outras ficam sem resposta.
export const perguntaInterrogatorioSchema = z.object({
  id: idInterrogatorio,
  suspeito: idSuspeito,
  rodada: numeroRodada,
  pergunta: texto,
  resposta: texto,
  // Quanto tempo a TV fica na resposta (o tamanho do áudio, se houver).
  duracao_s: z.number().positive().max(60),
  audio: midia,
});

export const casoSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    titulo: texto,
    exemplo: z.boolean().default(false),
    abertura: z.object({ texto: texto, imagem: midia }),
    vitima: z.object({ nome: texto, texto: texto, imagem: midia }),
    suspeitos: z.array(opcao(idSuspeito)).min(3).max(6),
    armas: z.array(opcao(idArma)).min(3).max(6),
    locais: z.array(opcao(idLocal)).min(3).max(6),
    rodadas: z.array(rodadaSchema).min(1),
    // Em segundos ou "sem_limite". Sem este bloco, valem os tempos das regras.
    duracoes_s: duracoesSchema.optional(),
    evidencias: z.record(idEvidencia, evidenciaSchema),
    delegado: z.object({ nome: texto, imagem: midia, falas: z.array(falaDelegadoSchema) }),
    revisao: revisaoSchema.optional(),
    perguntas: z.array(perguntaInterrogatorioSchema).optional(),
  })
  .superRefine((c, ctx) => {
    const erro = (message: string) => ctx.addIssue({ code: "custom", message });
    const n = c.rodadas.length;
    if (c.revisao && c.revisao.capitulo > n) erro(`revisao: capítulo ${c.revisao.capitulo} não existe neste caso`);
    const desde = c.revisao?.registro_desde;
    if (desde !== undefined && (desde > n || desde < c.revisao!.capitulo)) erro(`revisao.registro_desde: precisa estar entre ${c.revisao!.capitulo} e ${n}`);
    if (c.revisao && new Set(c.revisao.perguntas.map((q) => q.id)).size !== c.revisao.perguntas.length) erro("revisao: pergunta repetida");
    c.rodadas.forEach((r, i) => r.numero !== i + 1 && erro(`rodada ${i + 1} fora de ordem`));
    if (c.duracoes_s && c.duracoes_s.rodadas.length !== n) erro("duracoes_s.rodadas precisa de um tempo por rodada");
    for (const [id, e] of Object.entries(c.evidencias)) {
      if ((e.tipo === "comum") !== id.startsWith("E")) erro(`${id}: comum começa com E, pessoal com P`);
      if (e.rodada > n) erro(`${id}: rodada ${e.rodada} não existe neste caso`);
    }
    const ids = new Set<string>();
    for (const f of c.delegado.falas) {
      if (ids.has(f.id)) erro(`${f.id} repetida`);
      ids.add(f.id);
      if (f.pista && !c.evidencias[f.pista]) erro(`${f.id}: pista ${f.pista} não existe`);
      const capitulo = /^rodada_(\d+)$/.exec(f.momento)?.[1];
      if (capitulo && Number(capitulo) > n) erro(`${f.id}: rodada ${capitulo} não existe neste caso`);
      if (capitulo && c.rodadas[Number(capitulo) - 1]?.visita) erro(`${f.id}: o delegado não fala durante a visita`);
    }
    const porPista = c.delegado.falas.filter((f) => f.pista).map((f) => f.pista);
    if (new Set(porPista).size !== porPista.length) erro("cada pista tem no máximo uma fala do delegado");
    const trancadas = new Set<string>();
    for (const r of c.rodadas) {
      for (const id of r.aparelho?.conteudo ?? []) {
        if (!c.evidencias[id]) erro(`aparelho do capítulo ${r.numero}: pista ${id} não existe`);
        else if (c.evidencias[id].rodada !== r.numero) erro(`aparelho do capítulo ${r.numero}: ${id} precisa ser do capítulo ${r.numero}`);
        if (trancadas.has(id)) erro(`${id} está em dois aparelhos`);
        trancadas.add(id);
      }
    }
    const perguntas = new Set<string>();
    for (const q of c.perguntas ?? []) {
      if (perguntas.has(q.id)) erro(`${q.id} repetida`);
      perguntas.add(q.id);
      if (!c.suspeitos.some((s) => s.id === q.suspeito)) erro(`${q.id}: suspeito ${q.suspeito} não existe`);
      if (c.rodadas[q.rodada - 1]?.tipo !== "interrogatorio") erro(`${q.id}: o capítulo ${q.rodada} não é do tipo interrogatorio`);
    }
    const lembrancas = new Set<string>();
    c.rodadas.forEach((r, i) => {
      if (!r.visita) return;
      const tempo = c.duracoes_s?.rodadas[i];
      if (tempo !== undefined && tempo !== "sem_limite") erro(`rodada ${r.numero}: visita não tem relógio, use "sem_limite"`);
      const naMesa = (id: string) => !!c.evidencias[id] && c.evidencias[id].rodada <= r.numero;
      for (const m of r.visita.lembrancas) {
        if (lembrancas.has(m.id)) erro(`${m.id} repetida`);
        lembrancas.add(m.id);
        for (const p of [...m.abre, ...(m.correcao?.com ?? [])]) if (!c.evidencias[p]) erro(`${m.id}: pista ${p} não existe`);
        if (!m.abre.some((p) => naMesa(p) && c.evidencias[p]!.tipo === "comum")) erro(`${m.id}: nenhuma prova comum disponível até a rodada ${r.numero} abre esta lembrança`);
        if (m.correcao && !m.correcao.com.some(naMesa)) erro(`${m.id}: nenhuma prova disponível até a rodada ${r.numero} corrige esta lembrança`);
      }
    });
  });

export const segredoSchema = z.object({
  caso: z.string(),
  solucao: z.object({ suspeito: idSuspeito, arma: idArma, local: idLocal }),
  revelacao: z.object({
    texto: texto,
    provas: z.array(z.object({ item: z.enum(["suspeito", "arma", "local"]), pistas: z.array(idEvidencia).min(1), explicacao: texto })),
    pistas_falsas: z.array(z.object({ pista: idEvidencia, explicacao: texto })).default([]),
  }),
  // Pasta de revisão: as mesmas perguntas de caso.json. `aceita`: conjuntos mínimos de ids (E.., P..); a resposta
  // está certa se as provas anexadas contêm um conjunto inteiro e pelo menos uma comum. Lembrança (M..) nunca entra.
  // `basta`: respostas certas para a pasta valer (o verificador pede perguntas - 1).
  revisao: z
    .object({
      basta: z.number().int().min(1),
      perguntas: z.array(z.object({ id: idPergunta, aceita: z.array(z.array(idEvidencia).min(1)).min(1), explicacao: texto.optional() })).min(2),
    })
    .optional(),
  // Senhas dos capítulos do tipo "aparelho". Comparação sem maiúsculas, acentos, espaços nem pontuação.
  aparelhos: z.array(z.object({ capitulo: numeroRodada, senhas: z.array(z.string().trim().min(1).max(40)).min(1) })).optional(),
});

// grupos["3"] = 3 cadeiras; cada cadeira = uma lista por rodada: [rodada1[], rodada2[], ...]. Cadeira = ordem de entrada.
export const distribuicaoSchema = z.object({
  caso: z.string().optional(),
  grupos: z.record(z.string().regex(/^[3-8]$/), z.array(z.array(z.array(z.string().regex(/^P\d+$/))))),
});

export type Caso = z.infer<typeof casoSchema>;
export type Rodada = z.infer<typeof rodadaSchema>;
export type Visita = z.infer<typeof visitaSchema>;
export type Aparelho = z.infer<typeof aparelhoSchema>;
export type Lembranca = z.infer<typeof lembrancaSchema>;
export type PerguntaInterrogatorio = z.infer<typeof perguntaInterrogatorioSchema>;
export type Evidencia = z.infer<typeof evidenciaSchema>;
export type FalaDelegado = z.infer<typeof falaDelegadoSchema>;
export type Segredo = z.infer<typeof segredoSchema>;
export type RevisaoCaso = z.infer<typeof revisaoSchema>;
export type Duracao = z.infer<typeof duracao>;
export type Distribuicao = z.infer<typeof distribuicaoSchema>;
