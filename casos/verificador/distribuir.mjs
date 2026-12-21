#!/usr/bin/env node
// Uso: node casos/verificador/distribuir.mjs casos/caso-01
// Sorteia (com semente fixa) a tabela de distribuição que passa em c, em d e no limite da rodada 1. Imprime só OK ou FALHA.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as L from "./logica.mjs";

const pasta = join(process.argv[2] ?? "casos/caso-01", "roteiro");
const dados = JSON.parse(readFileSync(join(pasta, "pistas.json"), "utf8"));
const solucao = readFileSync(join(pasta, "solucao.md"), "utf8").match(/^Combinação:\s*(S\d)\s+(A\d)\s+(L\d)\s*$/m).slice(1);

let semente = 20260814;
const sorte = () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const embaralhar = (v) => {
  const a = [...v];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

const caps = L.capitulosComPista(dados);
const pilhas = caps.map((r) => L.pessoais(dados).filter((id) => L.capituloDe(dados.evidencias[id]) === r));
const falsa = (id) => dados.evidencias[id].falsa === true;
const nFalsas = L.pessoais(dados).filter(falsa).length;
// Duas provas da mesma conclusão não podem cair na mesma cadeira: se ela sair, o caso não fecha.
const PARES = [["P08", "P19"], ["P06", "P20"], ["P09", "P24"], ["P12", "P15"], ["P07", "P22"],
  ["P14", "P05"], ["P05", "P21"], ["P17", "P21"], ["P17", "P11"], ["P17", "P02"]];
const ALIBI = ["P06", "P20", "P09", "P24", "P12", "P15", "P07", "P22"];
const tem = (mao, id) => mao.includes(id);
// Junta o que, na mão de uma pessoa só, deixaria poucas combinações.
const estoura = (n, mao, id) => {
  const p = [...mao, id];
  const hora = tem(p, "P08") || tem(p, "P19");
  const alibis = ALIBI.filter((x) => tem(p, x)).length;
  // Quem acredita na mentira e já tirou os outros cinco fica sem nenhuma combinação.
  const fechaOsOutros = hora && (tem(p, "P06") || tem(p, "P20")) && (tem(p, "P12") || tem(p, "P15"));
  if (fechaOsOutros) return true;
  if (PARES.some(([a, b]) => tem(p, a) && tem(p, b))) return true;
  if (n >= 4) {
    if (tem(p, "P17") && (tem(p, "P46") || tem(p, "P05") || hora)) return true;
    if (tem(p, "P05") && hora) return true;
    if (hora && alibis >= 4) return true;
    if (tem(p, "P17") && tem(p, "P14") && tem(p, "P46")) return true;
  } else if (tem(p, "P17") && hora && (alibis >= 2 || tem(p, "P05") || tem(p, "P14"))) return true;
  else if (tem(p, "P17") && tem(p, "P05") && tem(p, "P46")) return true;
  else if (hora && tem(p, "P05") && alibis >= 3) return true;
  else if (hora && alibis >= 5) return true;
  return false;
};
const grupos = {};
for (const n of L.GRUPOS) {
  const tetoFalsa = Math.ceil(nFalsas / n);
  const maxPorCap = Math.ceil(pilhas[0].length / n);
  for (let t = 0; t < 8000 && !grupos[n]; t++) {
    const maos = Array.from({ length: n }, () => caps.map(() => []));
    const flat = Array.from({ length: n }, () => []);
    const falsas = Array(n).fill(0);
    let deu = true;
    for (let r = 0; r < pilhas.length && deu; r++) {
      const cards = embaralhar(pilhas[r]);
      const counts = Array(n).fill(0);
      const porCadeira = Array.from({ length: n }, () => []);
      const bt = (i) => {
        if (i === cards.length) return Math.min(...counts) >= 1;
        const id = cards[i];
        const ordem = embaralhar([...Array(n).keys()]);
        for (const s of ordem) {
          if (counts[s] >= maxPorCap) continue;
          if (falsa(id) && falsas[s] >= tetoFalsa) continue;
          if (estoura(n, flat[s], id)) continue;
          const restam = cards.length - i - 1;
          counts[s]++;
          const zeros = counts.filter((c) => c === 0).length;
          if (restam < zeros) { counts[s]--; continue; }
          flat[s].push(id);
          if (falsa(id)) falsas[s]++;
          porCadeira[s].push(id);
          if (bt(i + 1)) return true;
          porCadeira[s].pop();
          if (falsa(id)) falsas[s]--;
          flat[s].pop();
          counts[s]--;
        }
        return false;
      };
      if (!bt(0)) deu = false;
      else porCadeira.forEach((lista, s) => { maos[s][r] = lista; });
    }
    if (!deu) continue;
    maos.forEach((m) => m.forEach((lista) => lista.sort()));
    const caso = { dados, solucao, distribuicao: { [n]: maos } };
    const tamanhos = maos.map((m) => m.flat().length);
    const parelho = n !== 6 || tamanhos.every((t) => t === 48 / n);
    const equilibrado = maos.every((m) => m.flat().filter((id) => !falsa(id)).length >= 2);
    if (parelho && equilibrado && L.testeRodada1(caso, n) && L.testeD(caso, n) && L.testeA(caso, n) && L.testeC(caso, n)) grupos[n] = maos;
  }
}
const ok = L.GRUPOS.every((n) => grupos[n]);
if (ok) {
  const texto = { _leia: "Cadeira por cadeira, na ordem de entrada. Cada cadeira tem uma lista por capitulo com pista. So o servidor usa este arquivo.", caso: dados.caso, grupos };
  writeFileSync(join(pasta, "distribuicao.json"),
    JSON.stringify(texto, null, 1).replace(/\[\s+((?:"P\d+",?\s*)+)\]/g, (_, x) => `[${x.trim().replace(/\s+/g, " ")}]`) + "\n");
  writeFileSync(join(pasta, "distribuicao.md"), L.tabelaMd(grupos));
}
console.log(ok ? "OK   distribuição de 3 a 8 jogadores" : "FALHA nenhuma distribuição encontrada");
process.exit(ok ? 0 : 1);
