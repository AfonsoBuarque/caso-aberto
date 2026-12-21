#!/usr/bin/env node
// Uso: node casos/verificador/medir.mjs casos/caso-01 [--pergunta Q07]
// Mede quantas combinações sobram para cada cadeira sozinha (comuns + a própria mão), no fim da partida.
// Imprime só contagens, nunca combinações. Com --pergunta, compara 6 perguntas com e sem aquela.
// As 6 perguntas são as que mais riscam: um jogador crédulo acredita em toda fala que ele não consegue desmentir.
import * as L from "./logica.mjs";

const [pasta = "casos/caso-01", ...resto] = process.argv.slice(2);
const i = resto.indexOf("--pergunta");
const alvo = i >= 0 ? resto[i + 1] : null;
const caso = L.carregar(pasta);
const d = caso.dados;
const qs = L.perguntas(d);
if (alvo && !qs.includes(alvo)) { console.error("Pergunta desconhecida"); process.exit(2); }

// Seis perguntas: primeiro as que riscam algo, depois as outras, na ordem dos ids.
const seis = (incluir, excluir) => {
  const fortes = qs.filter((q) => d.respostas[q].tende_a_eliminar && q !== excluir);
  const fracas = qs.filter((q) => !d.respostas[q].tende_a_eliminar && q !== excluir);
  const base = incluir ? [incluir, ...fortes.filter((q) => q !== incluir)] : fortes;
  return [...base, ...fracas].slice(0, 6);
};
const comAlvo = alvo ? seis(alvo, null) : null;
const semAlvo = alvo ? seis(null, alvo) : null;

const linha = (n) => {
  const maos = caso.distribuicao[n];
  const conta = (resp) => maos.map((m) => L.combinacoes(d, new Set([...L.comuns(d), ...m.flat()]), resp).length);
  const sem = conta([]);
  const r = { n, sem: Math.min(...sem), semLista: sem.join(" ") };
  if (alvo) {
    const a = conta(semAlvo), b = conta(comAlvo);
    Object.assign(r, { semAlvo: Math.min(...a), comAlvo: Math.min(...b), zeros: b.filter((x) => x === 0).length });
  }
  return r;
};

console.log(alvo ? "| Jogadores | Sem perguntas | 6 sem " + alvo + " | 6 com " + alvo + " | Cadeiras sem saída com " + alvo + " |\n|---|---|---|---|---|"
  : "| Jogadores | Mínimo | Por cadeira |\n|---|---|---|");
for (const n of L.GRUPOS) {
  const r = linha(n);
  console.log(alvo ? `| ${n} | ${r.sem} | ${r.semAlvo} | ${r.comAlvo} | ${r.zeros} |` : `| ${n} | ${r.sem} | ${r.semLista} |`);
}
