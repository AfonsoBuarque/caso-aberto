// Lê casos/<id>/jogo/caso.json e distribuicao.json. A solução NÃO passa por aqui (ver src/segredo/).
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { casoSchema, distribuicaoSchema, type Caso, type Distribuicao } from "@caso-aberto/compartilhado";

export interface CasoCarregado {
  caso: Caso;
  distribuicao: Distribuicao;
  versao: string;
  pasta: string;
  /** caminho no caso → id opaco usado em /midia/<id> */
  midiaPorCaminho: Map<string, string>;
}

// Sorteado a cada subida: os ids de mídia não dão para adivinhar e não revelam o nome do arquivo.
const sal = randomBytes(16).toString("hex");
const cache = new Map<string, Promise<CasoCarregado>>();
/** id opaco → arquivo no disco */
const arquivosDeMidia = new Map<string, string>();

export function idValidoDeCaso(id: string) {
  return /^[a-z0-9-]+$/.test(id);
}

export function carregarCaso(casosDir: string, casoId: string): Promise<CasoCarregado> {
  if (!idValidoDeCaso(casoId)) return Promise.reject(new Error(`id de caso inválido: ${casoId}`));
  const chave = `${casosDir}:${casoId}`;
  let p = cache.get(chave);
  if (!p) {
    p = ler(casosDir, casoId);
    p.catch(() => cache.delete(chave));
    cache.set(chave, p);
  }
  return p;
}

/** Na subida do servidor: lê os arquivos de novo. */
export const esquecerCasos = () => cache.clear();

/** O caso como estava quando a partida começou (partida.caso_dados). */
export function casoDaCopia(casosDir: string, casoId: string, versao: string, dados: { caso: unknown; distribuicao: unknown }): CasoCarregado {
  return montar(path.join(casosDir, casoId, "jogo"), casoSchema.parse(dados.caso), distribuicaoSchema.parse(dados.distribuicao), versao);
}

async function ler(casosDir: string, casoId: string): Promise<CasoCarregado> {
  const pasta = path.join(casosDir, casoId, "jogo");
  const bruto = await readFile(path.join(pasta, "caso.json"), "utf8");
  const caso = casoSchema.parse(JSON.parse(bruto));
  if (caso.id !== casoId) throw new Error(`caso.json diz id "${caso.id}", mas a pasta é "${casoId}"`);
  const distribuicao = distribuicaoSchema.parse(JSON.parse(await readFile(path.join(pasta, "distribuicao.json"), "utf8")));
  conferirDistribuicao(caso, distribuicao);
  return montar(pasta, caso, distribuicao, createHash("sha256").update(bruto).digest("hex").slice(0, 12));
}

function montar(pasta: string, caso: Caso, distribuicao: Distribuicao, versao: string): CasoCarregado {
  const midiaPorCaminho = new Map<string, string>();
  const registrar = (rel?: string) => {
    if (!rel || midiaPorCaminho.has(rel)) return;
    const id = "m-" + createHash("sha256").update(`${sal}:${pasta}:${rel}`).digest("base64url").slice(0, 16);
    midiaPorCaminho.set(rel, id);
    arquivosDeMidia.set(id, path.join(pasta, rel));
  };
  registrar(caso.abertura.imagem);
  registrar(caso.vitima.imagem);
  registrar(caso.delegado.imagem);
  for (const o of [...caso.suspeitos, ...caso.armas, ...caso.locais]) registrar(o.imagem);
  for (const e of Object.values(caso.evidencias)) registrar(e.imagem);
  for (const r of caso.rodadas) {
    registrar(r.visita?.pessoa.imagem);
    registrar(r.visita?.lugar?.imagem);
    registrar(r.aparelho?.imagem);
  }
  for (const f of caso.delegado.falas) registrar(f.audio);
  for (const q of caso.perguntas ?? []) {
    registrar(q.audio);
  }

  return { caso, distribuicao, versao, pasta, midiaPorCaminho };
}

function conferirDistribuicao(caso: Caso, d: Distribuicao) {
  const n = caso.rodadas.length;
  for (const [grupo, cadeiras] of Object.entries(d.grupos)) {
    if (cadeiras.length !== Number(grupo)) throw new Error(`distribuicao: grupo ${grupo} tem ${cadeiras.length} cadeiras`);
    const vistas = new Set<string>();
    cadeiras.forEach((rodadas) =>
      rodadas.forEach((pistas, i) => {
        for (const p of pistas) {
          const e = caso.evidencias[p];
          if (!e || e.tipo !== "pessoal") throw new Error(`distribuicao: ${p} não é pista pessoal do caso`);
          if (i + 1 <= n && e.rodada !== i + 1) throw new Error(`distribuicao: ${p} é da rodada ${e.rodada}, não da ${i + 1}`);
          if (vistas.has(p)) throw new Error(`distribuicao: ${p} repetida no grupo ${grupo}`);
          vistas.add(p);
        }
      }),
    );
  }
}

/** Arquivo de uma mídia pelo id opaco, ou undefined. Só mídias citadas em caso.json. */
export function arquivoDeMidia(id: string) {
  return arquivosDeMidia.get(id);
}
