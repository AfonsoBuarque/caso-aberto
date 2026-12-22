#!/usr/bin/env node
// Uso: node casos/verificador/montar-jogo.mjs casos/caso-01
// Grava casos/<id>/jogo/ a partir do roteiro. Rode de novo sempre que o roteiro mudar:
// o verificador falha se a pasta jogo/ ficar diferente do que o roteiro gera.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as L from "./logica.mjs";
import { ARQUIVOS, montarJogo, serializar } from "./jogo.mjs";

const [pasta = "casos/caso-01"] = process.argv.slice(2);
const gerado = montarJogo(L.carregar(pasta), pasta);
mkdirSync(join(pasta, "jogo"), { recursive: true });
for (const n of ARQUIVOS) writeFileSync(join(pasta, "jogo", n), serializar(gerado[n]));
const c = gerado["caso.json"];
const ev = Object.values(c.evidencias);
console.log(`jogo/ gravado: ${c.rodadas.length} capítulos, ${ev.filter((e) => e.tipo === "comum").length} comuns, ${ev.filter((e) => e.tipo === "pessoal").length} pessoais, ${c.perguntas.length} perguntas, ${c.delegado.falas.length} falas do delegado, ${ev.filter((e) => e.imagem).length} com imagem.`);
