import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { pontuar, type AcusacaoFinal } from "../src/jogo/pontos.ts";

const solucao = { suspeito: "S1", arma: "A1", local: "L1" };
const mesa = (id: string, m: Partial<AcusacaoFinal> = {}): AcusacaoFinal => ({
  detetiveId: id, comSinal: true, ativa: true, suspeito: "S1", arma: "A1", local: "L1", confirmada: true, dossiesAbertos: 0, ...m,
});

test("metade não basta para encerrar o caso; mais da metade basta", () => {
  const errada = { suspeito: "S2" };
  expect(pontuar([mesa("a"), mesa("b", errada)], solucao).casoResolvido).toBe(false);
  const r = pontuar([mesa("a"), mesa("b"), mesa("c", errada)], solucao);
  expect(r.casoResolvido).toBe(true);
  expect(r.pontos.map((p) => [p.total, p.vencedor])).toEqual([[10, true], [10, true], [7, false]]);
});

test("conectado sem acusar conta como erro; sem sinal e sem acusar fica fora", () => {
  const nada = { suspeito: null, arma: null, local: null, confirmada: false };
  expect(pontuar([mesa("a"), mesa("b", nada)], solucao).casoResolvido).toBe(false);
  expect(pontuar([mesa("a"), mesa("b", { ...nada, comSinal: false })], solucao).casoResolvido).toBe(true);
});

test("só a revelação lê o segredo (e a senha só diz sim ou não), e as telas nunca", async () => {
  const raiz = fileURLToPath(new URL("../../", import.meta.url));
  const quem: string[] = [];
  for (const pasta of ["servidor/src", "compartilhado/src", "apps"]) {
    for (const f of await readdir(raiz + pasta, { recursive: true })) {
      if (!/\.tsx?$/.test(f) || f.includes("node_modules")) continue;
      if (/from\s+["'][^"']*segredo\//.test(await readFile(`${raiz}${pasta}/${f}`, "utf8"))) quem.push(`${pasta}/${f}`);
    }
  }
  // tempo-real só confere a senha do aparelho: recebe sim ou não, nunca a senha nem a solução.
  expect(quem.sort()).toEqual(["servidor/src/jogo/revelacao.ts", "servidor/src/tempo-real.ts"]);
  const tr = await readFile(`${raiz}servidor/src/tempo-real.ts`, "utf8");
  expect(tr.match(/import[^;]*segredo\/[^;]*;/g)).toEqual(['import { senhaCerta } from "./segredo/index.ts";']);
});
