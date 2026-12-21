// Formato dos arquivos de um caso, para o jogo rodar.
// Pasta de cada caso: casos/<id>/jogo/
//   caso.json          o que o jogo mostra, aos poucos (nunca é enviado inteiro a ninguém)
//   segredo.json       solução e revelação; só o servidor lê, só no fim
//   distribuicao.json  quem recebe cada pista pessoal, por tamanho de grupo (mesmo formato do verificador)
// Os ids seguem o verificador: S1.. suspeitos, A1.. armas, L1.. locais, E01.. pistas comuns,
// P01.. pistas pessoais, Q01.. perguntas, D01.. falas do delegado.
import { z } from "zod";

const texto = z.string().min(1);
// Caminho relativo à pasta do caso, ex.: "imagens/cena.png". Nunca sai do servidor; vira um id opaco.
const midia = z.string().regex(/^(?!\/)(?!.*\.\.)[\w./-]+$/, "caminho relativo à pasta do caso").optional();

export const idSuspeito = z.string().regex(/^S\d+$/);
export const idArma = z.string().regex(/^A\d+$/);
export const idLocal = z.string().regex(/^L\d+$/);
export const idEvidencia = z.string().regex(/^[EP]\d+$/);
export const idFala = z.string().regex(/^D\d+$/);

const opcao = <T extends z.ZodType<string>>(id: T) =>
  z.object({ id, nome: texto, descricao: texto.optional(), imagem: midia });

export const evidenciaSchema = z.object({
  tipo: z.enum(["comum", "pessoal"]),
  rodada: z.number().int().min(1).max(3),
  titulo: texto,
  texto: texto,
  imagem: midia,
});

export const falaDelegadoSchema = z
  .object({
    id: idFala,
    // abertura, início de rodada (rodada_1..3), acusação, ou a primeira vez que a pista entra no mural
    momento: z.enum(["abertura", "rodada_1", "rodada_2", "rodada_3", "acusacao", "pista"]),
    pista: idEvidencia.optional(),
    texto: texto,
    duracao_s: z.number().positive().max(30),
  })
  .refine((f) => (f.momento === "pista") === !!f.pista, "fala de pista precisa de 'pista', e só ela");

export const duracoesSchema = z.object({
  abertura: z.number().int().positive(),
  rodadas: z.array(z.number().int().positive()).min(1).max(3),
  acusacao: z.number().int().positive(),
  revelacao: z.number().int().positive(),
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
    rodadas: z.array(z.object({ numero: z.number().int().min(1).max(3), titulo: texto, texto: texto.optional() })).min(1).max(3),
    // Em segundos. Sem este bloco, valem os tempos das regras.
    duracoes_s: duracoesSchema.optional(),
    evidencias: z.record(idEvidencia, evidenciaSchema),
    delegado: z.object({ nome: texto, imagem: midia, falas: z.array(falaDelegadoSchema) }),
  })
  .superRefine((c, ctx) => {
    const erro = (message: string) => ctx.addIssue({ code: "custom", message });
    const n = c.rodadas.length;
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
    }
    const porPista = c.delegado.falas.filter((f) => f.pista).map((f) => f.pista);
    if (new Set(porPista).size !== porPista.length) erro("cada pista tem no máximo uma fala do delegado");
  });

export const segredoSchema = z.object({
  caso: z.string(),
  solucao: z.object({ suspeito: idSuspeito, arma: idArma, local: idLocal }),
  revelacao: z.object({
    texto: texto,
    provas: z.array(z.object({ item: z.enum(["suspeito", "arma", "local"]), pistas: z.array(idEvidencia).min(1), explicacao: texto })),
    pistas_falsas: z.array(z.object({ pista: idEvidencia, explicacao: texto })).default([]),
  }),
});

// grupos["3"] = 3 cadeiras; cada cadeira = [rodada1[], rodada2[], rodada3[]]. Cadeira = ordem de entrada.
export const distribuicaoSchema = z.object({
  caso: z.string().optional(),
  grupos: z.record(z.string().regex(/^[3-8]$/), z.array(z.array(z.array(z.string().regex(/^P\d+$/))))),
});

export type Caso = z.infer<typeof casoSchema>;
export type Evidencia = z.infer<typeof evidenciaSchema>;
export type FalaDelegado = z.infer<typeof falaDelegadoSchema>;
export type Segredo = z.infer<typeof segredoSchema>;
export type Distribuicao = z.infer<typeof distribuicaoSchema>;
