#!/usr/bin/env node
// Uso: node casos/verificador/registrar-leitura.mjs casos/caso-01 --quem "Nome" --por pessoa|agente [--so E10,P08,R12]
// Rode SÓ depois de ler de verdade. Sem --so, registra tudo o que mudou desde a última leitura
// (e, com --por pessoa, também tudo o que nenhuma pessoa leu ainda).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import * as L from "./logica.mjs";

const [pasta, ...r] = process.argv.slice(2);
const opcao = (nome) => { const i = r.indexOf(nome); return i < 0 ? undefined : r[i + 1]; };
const quem = opcao("--quem"), por = opcao("--por");
if (!pasta || !quem || !["pessoa", "agente"].includes(por)) {
  console.error('Faltou --quem "Nome" ou --por pessoa|agente');
  process.exit(2);
}
const caso = L.carregar(pasta);
const agora = L.codigos(caso);
const pedidos = opcao("--so")?.split(",") ?? [...new Set([...L.semLeitura(caso), ...(por === "pessoa" ? L.semPessoa(caso) : [])])];
const itens = Object.fromEntries(Object.keys(agora).filter((k) => caso.leituras[k]).map((k) => [k, caso.leituras[k]]));
let n = 0;
for (const k of pedidos) {
  if (!agora[k]) { if (caso.leituras[k]) continue; console.error(`Id desconhecido: ${k}`); process.exit(2); }
  itens[k] = { codigo: agora[k], quem, por, dia: new Date().toLocaleDateString("sv") };
  n++;
}
const linhas = Object.keys(agora).filter((k) => itens[k]).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(itens[k])}`);
writeFileSync(join(pasta, "roteiro", "leituras.json"),
  `{\n "_leia": "Codigo de cada texto e regra ja lidos, e por quem. Gerado por registrar-leitura.mjs. Nao editar a mao.",\n "itens": {\n${linhas.join(",\n")}\n }\n}\n`);
console.log(`${n} leituras registradas por ${quem} (${por}).`);
