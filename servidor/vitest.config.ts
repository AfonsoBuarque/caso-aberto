import { defineConfig } from "vitest/config";

// Precisa do Postgres do jogo ligado (kiri compose up -d postgres). Cada arquivo de teste cria e apaga
// o próprio banco; o banco das partidas de verdade não é tocado.
export default defineConfig({
  test: { include: ["teste/**/*.test.ts"], testTimeout: 20_000, hookTimeout: 20_000, fileParallelism: true },
});
