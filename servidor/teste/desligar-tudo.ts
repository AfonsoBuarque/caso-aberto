// Prova com os contêineres de verdade, em duas partes, com o desligamento no meio:
//   npx tsx teste/desligar-tudo.ts antes ; ./jogo.sh parar ; ./jogo.sh iniciar ; npx tsx teste/desligar-tudo.ts depois
// Use sempre um banco separado: PG_BANCO=caso_aberto_teste ESCALA_TEMPO=0.1 em todos os comandos do jogo.sh.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { VisaoCelular, VisaoTv } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, ateRodada1, type Servidor } from "./ajuda.ts";

const porta = Number(process.env.PORTA_PROVA ?? 8080); // pelas telas (nginx), como em casa
const arquivo = path.join(tmpdir(), "caso-aberto-desligar-tudo.json");

if (process.argv[2] === "antes") {
  const { tv, cel, codigo } = await abrirSala({ porta } as Servidor, ["Ana", "Bia", "Caio", "Duda"]);
  await ateRodada1(tv, cel);
  const a = await cel[0]!.fazer("mural:prender", { item: "E01" });
  const b = await cel[1]!.fazer("mural:prender", { item: "E03" });
  await cel[2]!.fazer("mural:ligar", { cartaoA: a.cartaoId, cartaoB: b.cartaoId, etiqueta: "mesmo_lugar" });
  await cel[0]!.fazer("anotacoes:salvar", { texto: "olhar a planta" });
  // Guardar vale com metade dos presentes: 2 de 4.
  for (const c of cel.slice(0, 2)) await c.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.relogio.pausa === "guardada" && v.mural.ligacoes.length === 1, "o caso guardado");
  await writeFile(arquivo, JSON.stringify({
    codigo, mural: tv.v.mural, restanteMs: tv.v.relogio.restanteMs, tokenDaAna: cel[0]!.token,
    codigoDaBia: cel[1]!.codigoVolta, pistasDaBia: cel[1]!.v.eu.pistas, emQuando: Date.now(),
  }));
  console.log(`guardada: sala ${codigo}, faltavam ${tv.v.relogio.restanteMs} ms`);
} else {
  const antes = JSON.parse(await readFile(arquivo, "utf8"));
  const tv = await new Aparelho<VisaoTv>(porta, "tv nova").ligar();
  const { partidas } = await tv.fazer("partidas:listar");
  const p = partidas.find((x: { codigo: string }) => x.codigo === antes.codigo);
  assert.deepEqual(p.detetives.map((d: { apelido: string }) => d.apelido), ["Ana", "Bia", "Caio", "Duda"]);
  await tv.fazer("tv:continuar", { partidaId: p.id });
  const ana = new Aparelho<VisaoCelular>(porta, "Ana");
  ana.token = antes.tokenDaAna;
  await ana.ligar();
  await ana.ate((v) => v.eu.anotacoes === "olhar a planta", "a Ana pelo mesmo celular");
  const bia = await new Aparelho<VisaoCelular>(porta, "Bia em outro celular").ligar();
  await bia.fazer("sala:recuperar", { codigo: antes.codigo, codigoVolta: antes.codigoDaBia });
  await bia.ate((v) => v.eu.apelido === "Bia", "a Bia pelo código");
  assert.deepEqual(bia.v.eu.pistas, antes.pistasDaBia);
  assert.equal(tv.v.relogio.restanteMs, antes.restanteMs);
  await ana.fazer("pausa:votar", { para: "continuar" });
  await bia.fazer("pausa:votar", { para: "continuar" });
  await tv.ate((v) => v.relogio.pausa === "nao", "o relógio andar");
  assert.equal(tv.v.partida.fase, "rodada"); assert.equal(tv.v.partida.rodada, 1);
  assert.deepEqual(tv.v.mural, { ...antes.mural, travado: false });
  console.log(`voltou igual: sala ${antes.codigo}, desligada há ${Math.round((Date.now() - antes.emQuando) / 1000)} s`);
}
process.exit(0);
