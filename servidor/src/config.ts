// Tudo o que muda de máquina para máquina vem do ambiente. Nada preso a caminho, nome ou IP do MacBook.
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../../", import.meta.url));

export interface Config {
  databaseUrl: string;
  porta: number;
  host: string;
  /** Porta das telas (nginx) na rede de casa; entra no endereço do QR. */
  portaPublica: number;
  casosDir: string;
  casoPadrao: string;
  /** Arquivo escrito pelo jogo.sh com o IP da máquina na rede de casa. */
  enderecoArquivo: string;
  /** 1 = tempo normal. 0.05 = tudo 20 vezes mais rápido (testes). */
  escalaTempo: number;
  /** Intervalo do pulso gravado no banco, em ms. */
  pulsoMs: number;
  /** Sem a TV por este tempo, o relógio para. */
  tvCaiuMs: number;
  /** Parada maior que isto (outro dia) não volta sozinha: o caso fica guardado até a maioria aceitar. */
  voltaSozinhaMs: number;
}

export function lerConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error("Falta DATABASE_URL (veja .env.exemplo).");
  return {
    databaseUrl,
    porta: Number(env.PORTA ?? 3000),
    host: env.HOST ?? "0.0.0.0",
    portaPublica: Number(env.PORTA_PUBLICA ?? 8080),
    casosDir: env.CASOS_DIR ?? `${raiz}casos`,
    casoPadrao: env.CASO_PADRAO ?? "teste-00",
    enderecoArquivo: env.ENDERECO_ARQUIVO ?? `${raiz}runtime/endereco.txt`,
    escalaTempo: Number(env.ESCALA_TEMPO ?? 1),
    pulsoMs: 5000,
    tvCaiuMs: 10_000,
    voltaSozinhaMs: 10 * 60_000,
  };
}
