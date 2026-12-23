// Monta o servidor inteiro: banco, motor, Socket.IO e as poucas rotas http.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import Fastify from "fastify";
import { arquivoDeMidia } from "./caso/carregar.ts";
import type { Config } from "./config.ts";
import { abrirBanco, migrar } from "./db/index.ts";
import { Motor } from "./jogo/motor.ts";
import { ligarTempoReal } from "./tempo-real.ts";

const TIPOS: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
};

/** Um só pedaço de `Range: bytes=...` (de-até, de-, -últimos). Vários pedaços ou outra unidade: o arquivo inteiro. */
export function pedacoPedido(range: string | undefined, tamanho: number): { de: number; ate: number } | "invalido" | null {
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let de: number;
  let ate: number;
  if (m[1] === "") {
    const ultimos = Number(m[2]);
    if (ultimos === 0) return "invalido";
    de = Math.max(0, tamanho - ultimos);
    ate = tamanho - 1;
  } else {
    de = Number(m[1]);
    ate = m[2] === "" ? tamanho - 1 : Math.min(Number(m[2]), tamanho - 1);
  }
  if (de >= tamanho || de > ate) return "invalido";
  return { de, ate };
}

export async function subirServidor(cfg: Config, opcoes: { log?: boolean } = {}) {
  const { db, pool } = abrirBanco(cfg.databaseUrl);
  const app = Fastify({ logger: opcoes.log ?? true, disableRequestLogging: true });
  const log = (msg: string, erro?: unknown) => (erro ? app.log.error(erro, msg) : app.log.info(msg));
  pool.on("error", (err) => log("conexão com o banco caiu", err));

  await migrar(db);
  const motor = new Motor(db, cfg, log);
  const tempoReal = ligarTempoReal(app.server, motor, cfg, log);
  await motor.subir();

  app.get("/saude", async (_req, res) => {
    try {
      await db.execute(sql`select 1`);
      return { ok: true, partidas: motor.salas.size };
    } catch {
      return res.code(503).send({ ok: false, erro: "banco fora do ar" });
    }
  });

  // Mídia só por id opaco, sorteado a cada subida e entregue dentro da visão de quem pode ver.
  // A pasta casos/ nunca é servida; o nome do arquivo não aparece.
  app.get<{ Params: { id: string } }>("/midia/:id", async (req, res) => {
    const arquivo = arquivoDeMidia(req.params.id);
    const info = arquivo ? await stat(arquivo).catch(() => null) : null;
    if (!arquivo || !info?.isFile()) return res.code(404).send({ ok: false });
    res
      .header("cache-control", "private, max-age=3600")
      .header("accept-ranges", "bytes")
      .type(TIPOS[path.extname(arquivo).toLowerCase()] ?? "application/octet-stream");
    // Range: o Safari só toca áudio/vídeo se o servidor entrega pedaços (206); os outros usam para pular.
    const faixa = pedacoPedido(req.headers.range, info.size);
    if (faixa === "invalido") return res.code(416).header("content-range", `bytes */${info.size}`).send();
    if (faixa) {
      return res
        .code(206)
        .header("content-range", `bytes ${faixa.de}-${faixa.ate}/${info.size}`)
        .header("content-length", faixa.ate - faixa.de + 1)
        .send(createReadStream(arquivo, { start: faixa.de, end: faixa.ate }));
    }
    return res.header("content-length", info.size).send(createReadStream(arquivo));
  });

  await app.listen({ port: cfg.porta, host: cfg.host });
  const endereco = app.server.address();
  const porta = typeof endereco === "object" && endereco ? endereco.port : cfg.porta;

  return {
    motor,
    db,
    porta,
    async parar() {
      await tempoReal.parar();
      await motor.parar();
      await app.close();
      await pool.end();
    },
  };
}
