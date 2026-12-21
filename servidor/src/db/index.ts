import { fileURLToPath } from "node:url";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import * as esquema from "./esquema.ts";

export type Banco = NodePgDatabase<typeof esquema>;
/** O banco ou uma transação: os dois servem para ler e gravar. */
export type Exec = Banco | Parameters<Parameters<Banco["transaction"]>[0]>[0];

const pastaMigracoes = fileURLToPath(new URL("../../drizzle", import.meta.url));

export function abrirBanco(url: string) {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  const db = drizzle(pool, { schema: esquema });
  return { db, pool };
}

/** Aplica as migrações que faltam. Roda a cada subida; é seguro repetir. */
export async function migrar(db: Banco) {
  await migrate(db, { migrationsFolder: pastaMigracoes });
}

export { esquema };
