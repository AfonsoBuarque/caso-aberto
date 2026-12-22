#!/usr/bin/env node
// Uso: node casos/verificador/verificar.mjs casos/caso-01 [--estragar NOME]
// Imprime só OK ou FALHA. Nunca mostra a combinação. Só o teste de leitura cita ids, para dizer o que reler.
import * as L from "./logica.mjs";
import { testeJogo } from "./jogo.mjs";

const [pasta = "casos/caso-01", ...resto] = process.argv.slice(2);
const iEstragar = resto.indexOf("--estragar");

// Estragos de propósito, escolhidos por programa. Cada um tem que derrubar o teste de mesmo nome.
const ESTRAGOS = {
  a: (c) => { // some com todas as provas de uma eliminação
    const alvo = c.dados.regras.find((r) => c.dados.suspeitos.includes(r.conclui)).conclui;
    c.dados.regras = c.dados.regras.filter((r) => r.conclui !== alvo);
  },
  b: (c) => { // deixa uma eliminação com uma prova só
    const alvo = c.dados.regras.find((r) => c.dados.suspeitos.includes(r.conclui)).conclui;
    const primeira = c.dados.regras.find((r) => r.conclui === alvo);
    c.dados.regras = c.dados.regras.filter((r) => r.conclui !== alvo || r === primeira);
  },
  c: (c) => { // as duas provas da mesma eliminação caem com o mesmo jogador
    const ev = c.dados.evidencias;
    const pess = (id) => ev[id]?.tipo === "pessoal";
    const alvo = c.dados.suspeitos.find((s) => {
      const rs = c.dados.regras.filter((r) => r.conclui === s);
      return rs.length > 1 && rs.every((r) => r.requer.some(pess));
    });
    const juntas = c.dados.regras.filter((r) => r.conclui === alvo).flatMap((r) => r.requer.filter(pess));
    for (const maos of Object.values(c.distribuicao)) {
      for (const m of maos) for (let r = 0; r < m.length; r++) m[r] = m[r].filter((id) => !juntas.includes(id));
      for (const id of juntas) maos[0][L.capituloDe(ev[id]) - 1].push(id);
    }
  },
  d: (c) => { // um jogador recebe tudo
    for (const maos of Object.values(c.distribuicao))
      for (let r = 0; r < maos[0].length; r++) {
        const tudo = maos.flatMap((m) => m[r]);
        maos.forEach((m, j) => { m[r] = j ? [] : tudo; });
      }
  },
  e: (c) => { // uma fala que contradiz a solução e que nada desmente
    c.dados.respostas[L.perguntas(c.dados)[0]].tende_a_eliminar = [c.solucao[0]];
  },
  textos: (c) => {
    const e = Object.values(c.dados.evidencias).find((x) => x.trechos.length);
    e.trechos[0] += " (texto que o jogador nunca leu)";
  },
  rodada1: (c) => { // a hora vaza para o capítulo 1, e a primeira cadeira fica com esse capítulo inteiro
    for (const id of ["P08", "P19"]) if (c.dados.evidencias[id]) c.dados.evidencias[id].capitulo = 1;
    for (const maos of Object.values(c.distribuicao)) {
      for (const m of maos) for (let r = 0; r < m.length; r++) m[r] = m[r].filter((id) => id !== "P08" && id !== "P19");
      const tudo = maos.flatMap((m) => m[0]);
      maos.forEach((m, j) => { m[0] = j ? [] : [...new Set([...tudo, "P08", "P19"])]; });
    }
  },
  "contas apagadas": (c) => { c.dados.relogio.cobre = []; },
  "uma conta apagada": (c) => { c.dados.relogio.longe.pop(); },
  "conta sem prova": (c) => { // uma regra passa a citar uma prova sem relação
    const r = c.dados.regras.find((x) => c.dados.suspeitos.includes(x.conclui));
    r.requer = [...r.requer.slice(0, -1), "E15"];
  },
  "regra trocada": (c) => { // a mesma troca numa regra que não depende da hora
    const r = c.dados.regras.find((x) => c.dados.armas.includes(x.conclui) && !x.requer.includes("HORA"));
    r.requer = ["E09"];
  },
  "tabela trocada": (c) => { c.tabela = c.tabela.replace(/P\d\d/, "P99"); },
  "evidencia a menos": (c) => { delete c.dados.evidencias.E15; },
  distribuicao: (c) => { c.distribuicao[8][0][0] = []; },
  // Partes de pistas.json que só servem para conferir (achado F28, grupo 3).
  "sem trava da senha": (c) => { delete c.dados.fato_senha; },
  "sem mentiras desmentidas": (c) => { c.dados.relogio.desmente = []; },
  "sem marca de falsa": (c) => { for (const e of Object.values(c.dados.evidencias)) delete e.falsa; },
  "sem estragos de texto": (c) => { c.dados.estragos_de_texto = []; },
  "isencao de horario": (c) => { // uma prova com horário ganha isenção e perde a conta
    const x = c.dados.relogio.cobre.find((k) => !k.suspeito && c.dados.evidencias[k.pista].tipo === "pessoal");
    c.dados.evidencias[x.pista].sem_hora = "x";
    c.dados.relogio.cobre = c.dados.relogio.cobre.filter((k) => k !== x);
  },
  "mentira desmentida so por comum": (c) => { // a fala que mente passa a cair com uma comum
    const q = L.perguntas(c.dados).find((k) => c.dados.respostas[k].desmentida_por);
    const comum = L.comuns(c.dados).find((id) => c.dados.relogio.cobre.some((k) => k.pista === id));
    c.dados.respostas[q].desmentida_por.push([comum]);
  },
  // Uma pergunta muda de bloco, com o mesmo texto, e a leitura é refeita (achado F28, grupo 2).
  "pergunta muda de bloco, relida": (c) => {
    const blocos = c.material.split(/^(?=#{1,4} )/m);
    const i = blocos.findIndex((b) => /^### Q\d+ · /.test(b));
    const [q] = blocos.splice(i, 1);
    const j = blocos.findIndex((b, k) => k > i && /^#### /.test(b));
    blocos.splice(j + 1, 0, q);
    c.material = blocos.join("");
    c.leituras = reler(c);
  },
  // Falas do Delegado Chefe (docs/DELEGADO-CHEFE.md).
  "delegado sem arquivo": (c) => { c.arquivos[L.DELEGADO] = null; },
  "delegado fala longa": (c) => mudarFala(c, 1, (t) => `${t} ${"ah ".repeat(20).trim()}`),
  "delegado longo no total": (c) => { for (const n of [1, 2, 3]) mudarFala(c, n, (t) => `${t} ${"palavra ".repeat(40).trim()}`); },
  "delegado com hora nova": (c) => mudarFala(c, 1, (t) => `${t} E às 22h33, onde estavam?`),
  "delegado cita objeto": (c) => mudarFala(c, 2, (t) => `${t} E ${c.material.match(/^### A\d+ · (.+)$/m)[1]}?`),
  "delegado cita um suspeito sozinho": (c) => {
    const nome = Object.entries(L.nomesDosSuspeitos(c.material)).find(([s]) => s !== c.solucao[0])[1].split(" ")[0];
    mudarFala(c, 0, (t) => `${t} Até ${nome}.`);
  },
  "delegado esquece um suspeito": (c) => {
    const [a, b] = Object.values(L.nomesDosSuspeitos(c.material)).map((n) => n.split(" ")[0]);
    c.arquivos[L.DELEGADO] = c.arquivos[L.DELEGADO].replaceAll(a, b);
  },
  "delegado com tipo trocado": (c) => {
    c.arquivos[L.DELEGADO] = c.arquivos[L.DELEGADO].replace(/^(\| D\d+ \| pista \| [EP]\d+ \| )falsa( \|)/m, "$1ajuda$2");
  },
  "delegado so em pistas que ajudam": (c) => { // troca as pistas que não ajudam por outras da mesma rodada que ajudam
    const { linhas } = L.lerDelegado(c.arquivos[L.DELEGADO]);
    const usadas = new Set(c.dados.regras.flatMap((r) => r.requer));
    const ja = new Set(linhas.map((l) => l.pista));
    for (const l of linhas.filter((x) => x.pista !== "fixa" && x.tipo !== "ajuda")) {
      const rodada = L.capituloDe(c.dados.evidencias[l.pista]);
      const nova = Object.keys(c.dados.evidencias).find((id) => usadas.has(id) && !ja.has(id) && L.capituloDe(c.dados.evidencias[id]) === rodada);
      ja.add(nova);
      c.arquivos[L.DELEGADO] = c.arquivos[L.DELEGADO].replace(`| ${l.id} | pista | ${l.pista} | ${l.tipo} |`, `| ${l.id} | pista | ${nova} | ajuda |`);
    }
  },
  "delegado fora dos 15 pontos numa rodada": (c) => { // na rodada 1, uma pista que ajuda vira uma que não ajuda, com o tipo certo
    const { linhas } = L.lerDelegado(c.arquivos[L.DELEGADO]);
    const daUm = (id) => L.capituloDe(c.dados.evidencias[id] ?? {}) === 1;
    const l = linhas.find((x) => daUm(x.pista));
    const nova = Object.keys(c.dados.evidencias).find((id) => daUm(id) && c.dados.evidencias[id].falsa);
    c.arquivos[L.DELEGADO] = c.arquivos[L.DELEGADO].replace(`| ${l.id} | pista | ${l.pista} | ajuda |`, `| ${l.id} | pista | ${nova} | falsa |`);
  },
  "delegado pergunta por quem ja saiu": (c) => { // um citado passa a ser descartado só com as comuns
    const { linhas, textos } = L.lerDelegado(c.arquivos[L.DELEGADO]);
    const i = linhas.findIndex((l) => l.pista !== "fixa");
    const t = textos[linhas[i].id];
    const [s] = Object.entries(L.nomesDosSuspeitos(c.material)).find(([k, n]) => k !== c.solucao[0] && t.includes(n.split(" ")[0]));
    c.dados.regras.push({ conclui: s, requer: [L.comuns(c.dados).find((id) => L.capituloDe(c.dados.evidencias[id]) === 1)], porque: "x" });
  },
  "delegado pergunta por quem esta na pista": (c) => { // a pista passa a falar de um dos citados
    const { linhas, textos } = L.lerDelegado(c.arquivos[L.DELEGADO]);
    const i = linhas.findIndex((l) => l.pista !== "fixa");
    const nome = Object.values(L.nomesDosSuspeitos(c.material)).map((n) => n.split(" ")[0]).find((n) => textos[linhas[i].id].includes(n));
    c.material = c.material.replace(new RegExp(`^### ${linhas[i].pista} · .*$`, "m"), (h) => `${h}\n${nome} leu isto.`);
  },
  "delegado sem pergunta": (c) => mudarFala(c, L.lerDelegado(c.arquivos[L.DELEGADO]).linhas.findIndex((l) => l.pista !== "fixa"), (t) => t.replace("?", ".")),
  "delegado explica a pista": (c) => mudarFala(c, L.lerDelegado(c.arquivos[L.DELEGADO]).linhas.findIndex((l) => l.pista !== "fixa"), (t) => t.replace(/\. (?=[^.]*$)/, " e isto pesa. ")),
  "delegado fala menos nas pistas falsas": (c) => {
    L.lerDelegado(c.arquivos[L.DELEGADO]).linhas.forEach((l, n) => {
      if (l.tipo === "falsa") mudarFala(c, n, (t) => t.replace(/\. .*?\. /, ". A cópia chegou inteira à delegacia ontem. "));
    });
  },
  "fala desmentida sem dizer o que risca": (c) => { // achado F31
    const q = L.perguntas(c.dados).find((k) => c.dados.respostas[k].desmentida_por);
    delete c.dados.respostas[q].tende_a_eliminar;
  },
  "delegado vira prova": (c) => { c.dados.regras[0].requer.push("D05"); },
  "delegado mudado sem leitura": (c) => mudarFala(c, 1, (t) => `${t} Pensem.`), // continua válida, só muda o texto
  "revisao some": (c) => { delete c.dados.revisao; },
  "visita sem dica comum": (c) => { for (const m of c.dados.visita.lembrancas) m.dica = "P33"; },
  "titulo longo no mural": (c) => { c.material = c.material.replace(/^(### E\d+ · )(.+)$/m, "$1$2, com mais palavras do que cabe"); },
  "lembranca com titulo longo": (c) => { c.material = c.material.replace(/^(### M\d+ · )(.+)$/m, "$1$2 e o resto daquela noite inteira"); },
  "epoca fora do padrao": (c) => { c.material = c.material.replace(/^\*2026 · /m, "*agosto de 2026 · "); },
  "jogo desatualizado": (c) => { c.material = c.material.replace(/^(### E02 · .+\n\n?[^\n]*\n)/m, "$1\nLinha nova que a pasta jogo/ ainda não tem.\n"); },
};

// Troca o texto da n-ésima fala do delegado e acerta a contagem de palavras na tabela.
function mudarFala(c, n, f) {
  let t = c.arquivos[L.DELEGADO];
  const { linhas, textos } = L.lerDelegado(t);
  const l = linhas[n], velho = textos[l.id], novo = f(velho);
  t = t.replace(`> ${velho}`, () => `> ${novo}`);
  t = t.replace(new RegExp(`^(\\| ${l.id} \\|.*\\| )${l.palavras}( \\|)$`, "m"), `$1${L.palavras(novo)}$2`);
  c.arquivos[L.DELEGADO] = t;
}

// Simula uma nova leitura feita por agente: todos os códigos passam a valer.
const reler = (c) => Object.fromEntries(Object.entries(L.codigos(c)).map(([k, v]) => [k, { codigo: v, por: "agente" }]));

// Qual teste tem que perceber cada estrago. Sem nome aqui, é o teste de mesmo nome.
const PERCEBE = {
  "contas apagadas": "relogio", "uma conta apagada": "relogio", "conta sem prova": "relogio",
  "regra trocada": "leituras", "tabela trocada": "tabela", "evidencia a menos": "ids",
  "sem trava da senha": "senha", "sem mentiras desmentidas": "relogio", "sem marca de falsa": "textos",
  "sem estragos de texto": "estragos", "isencao de horario": "relogio", "mentira desmentida so por comum": "relogio",
  "pergunta muda de bloco, relida": "falas",
  "delegado mudado sem leitura": "leituras",
  "fala desmentida sem dizer o que risca": "relogio",
  "revisao some": "revisao",
  "visita sem dica comum": "visita",
  "titulo longo no mural": "mural", "lembranca com titulo longo": "mural", "epoca fora do padrao": "mural",
  "jogo desatualizado": "jogo",
};
for (const k of Object.keys(ESTRAGOS)) if (k.startsWith("delegado") && !PERCEBE[k]) PERCEBE[k] = "delegado";

const porGrupo = { a: L.testeA, b: L.testeB, c: L.testeC, d: L.testeD, e: L.testeE, rodada1: L.testeRodada1 };
const extras = {
  ids: L.testeIds, textos: L.testeTextos, relogio: L.testeRelogio, senha: L.testeSenha,
  distribuicao: L.testeDistribuicao, tabela: L.testeTabela, leituras: L.testeLeituras,
  escolhas: L.testeEscolhas, duracao: L.testeDuracao,
  falas: L.testeFalas, historia: L.testeHistoria, estragos: L.testeEstragos,
  delegado: L.testeDelegado, visita: L.testeVisita, revisao: L.testeRevisao,
  mural: L.testeMural,
  jogo: (c) => testeJogo(c, pasta),
};
const nomes = {
  a: "a) todas as evidências, sem interrogatório",
  b: "b) sem uma pista, uma por vez",
  c: "c) sem todas as pessoais de um jogador",
  d: "d) sozinho, sobram no mínimo 12 combinações (3 jogadores) ou 24 (4 a 8)",
  e: "e) interrogatórios não mudam a solução",
  rodada1: "rodada 1: ninguém fecha duas das três respostas",
  ids: "material e dados têm as mesmas evidências, na mesma rodada",
  textos: "trechos das regras estão no material do jogador",
  relogio: "horários e distâncias, lidos do texto, fecham",
  senha: "senha do sistema é a que as pistas mostram",
  distribuicao: "8 pessoais por capítulo, divididas por igual",
  tabela: "tabela para pessoas igual à do servidor",
  leituras: "nenhum texto ou regra mudou desde a última leitura",
  escolhas: "todas as escolhas de 6 perguntas, e também de 7 e 8",
  duracao: "respostas com até 25 segundos",
  falas: "cada pergunta no bloco de quem responde, 3 por suspeito",
  historia: "solução, linha do tempo e revelação contam a mesma hora e o mesmo culpado",
  estragos: "a lista de estragos de texto cobre os testes de texto",
  delegado: "falas do delegado: tamanho, tipos na proporção do caso (até 15 pontos), mesma receita, perguntas só com suspeitos em aberto",
  visita: "visita: cada lembrança abre com prova comum, a primeira dica aponta para ela, há versão curta, e o que ele conta não é prova única",
  mural: "mural da TV: título de pista e lembrança até 28 caracteres, época só 1998 ou 2026",
  jogo: "pasta jogo/ (caso, segredo, distribuição) igual ao que o roteiro gera hoje",
  revisao: "pasta de revisão: duas de três, cada pergunta lista os caminhos mínimos, com uma comum, e lembrança não entra",
};

let falhou = false;
const mostrar = (nome, ok, onde = "") => {
  if (!ok) falhou = true;
  console.log(`${ok ? "OK   " : "FALHA"} ${nome}${onde}`);
};

const original = L.carregar(pasta);
// Estragos feitos no texto do jogador. Ficam nos dados do caso, porque citam pistas.
for (const e of original.dados.estragos_de_texto ?? []) {
  PERCEBE[e.nome] = e.teste;
  ESTRAGOS[e.nome] = (c) => {
    const falta = () => { throw new Error(`O estrago "${e.nome}" não acha mais o texto que deveria trocar`); };
    for (const t of e.trocas ?? []) {
      if (!Array.isArray(t)) { // troca num arquivo da história
        if (!c.arquivos[t.arquivo]?.includes(t.de)) falta();
        c.arquivos[t.arquivo] = c.arquivos[t.arquivo].replace(t.de, () => t.para);
        continue;
      }
      const [id, de, para] = t;
      const antes = id ? L.secoes(c.material)[id] : c.material;
      if (!antes?.includes(de)) falta();
      c.material = c.material.replace(antes, () => antes.replace(de, () => para));
    }
    if (e.apagar) c.arquivos[e.apagar] = null;
    c.material += e.acrescentar ?? "";
    if (e.releitura) c.leituras = reler(c);
  };
}
const caso = structuredClone(original);
if (iEstragar >= 0) {
  const qual = resto[iEstragar + 1];
  if (!ESTRAGOS[qual]) { console.error("Estrago desconhecido"); process.exit(2); }
  ESTRAGOS[qual](caso);
  console.log("ATENÇÃO: dados estragados de propósito. O esperado é FALHA.");
}

for (const [k, f] of Object.entries(porGrupo))
  for (const n of L.GRUPOS) mostrar(nomes[k], f(caso, n), ` · ${n} jogadores`);
for (const [k, f] of Object.entries(extras)) mostrar(nomes[k], f(caso));

const mudou = L.semLeitura(caso);
if (mudou.length) console.log(`PEDE NOVA LEITURA: ${mudou.join(", ")}. Depois de ler, use registrar-leitura.mjs.`);

if (iEstragar < 0) {
  for (const [k, estragar] of Object.entries(ESTRAGOS)) {
    const ruim = structuredClone(original);
    estragar(ruim);
    const t = PERCEBE[k] ?? k;
    const percebeu = porGrupo[t] ? L.GRUPOS.every((n) => !porGrupo[t](ruim, n)) : !extras[t](ruim);
    mostrar(`negativo: o estrago "${k}" é percebido`, percebeu);
  }
}
console.log(falhou ? "RESULTADO: FALHA" : "RESULTADO: OK");
const faltam = L.semPessoa(caso).length;
if (faltam) console.log(`PENDENTE: ${faltam} textos e regras ainda não foram lidos por uma pessoa nesta versão, só por agente.`);
console.log("O programa confere contas e mudanças de texto. Se cada regra faz sentido, só gente confere.");
process.exit(falhou ? 1 : 0);
