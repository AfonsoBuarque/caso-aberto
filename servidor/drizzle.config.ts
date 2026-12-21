import { defineConfig } from "drizzle-kit";

// `npm run migracao:gerar` compara src/db/esquema.ts com as migrações e escreve a próxima em drizzle/.
// Não precisa de banco. As migrações rodam sozinhas quando o servidor sobe.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/esquema.ts",
  out: "./drizzle",
});
