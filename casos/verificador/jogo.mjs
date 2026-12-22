// Monta a pasta jogo/ (caso.json, segredo.json, distribuicao.json) a partir do roteiro.
// O roteiro é a fonte: material-do-jogador.md, pistas.json, delegado.md, distribuicao.json,
// solucao.md, revelacao-outras-pistas.md e jogo-config.json. Nada aqui é escrito à mão no JSON.
// Formato: compartilhado/src/caso.ts. Quem roda: montar-jogo.mjs (grava) e verificar.mjs (confere).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as L from "./logica.mjs";

export const ARQUIVOS = ["caso.json", "segredo.json", "distribuicao.json"];
const CARACTERES_POR_SEGUNDO = 14; // o mesmo do teste de duração das respostas

// Markdown do material → texto simples, para a tela que mostra com quebras de linha.
export function textoSimples(md) {
  const saida = [];
  for (const bruta of md.split("\n")) {
    let l = bruta.trimEnd();
    if (/^\|[\s|:-]+\|$/.test(l)) continue; // linha separadora de tabela
    if (l.startsWith("|")) l = l.slice(1, -1).split("|").map((c) => c.trim()).filter(Boolean).join(" · ");
    l = l.replace(/^>\s?/, "").replace(/^- /, "• ").replaceAll("**", "").replaceAll("`", "");
    if (!l.trim()) { if (saida.length && saida.at(-1) !== "") saida.push(""); continue; }
    saida.push(l);
  }
  while (saida.at(-1) === "") saida.pop();
  return saida.join("\n");
}

const semAcento = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Blocos "## ..." e "### ..." do material, com o corpo até o próximo título.
function blocos(material) {
  return material.split(/^(?=#{2,4} )/m).map((b) => {
    const [cab, ...resto] = b.split("\n");
    return { cab: cab.replace(/^#+\s*/, "").trim(), nivel: (cab.match(/^#+/) ?? [""])[0].length, corpo: resto.join("\n").replace(/\n---\s*$/s, "").trim() };
  });
}
const porId = (bs) => Object.fromEntries(bs.map((b) => [b.cab.match(/^([A-Z]\d+) · /)?.[1], b]).filter(([k]) => k));
// Sub-blocos em negrito de um corpo: "**Começo**" → texto até o próximo negrito sozinho na linha.
function partes(corpo) {
  const r = {};
  let atual = null;
  for (const l of corpo.split("\n")) {
    const m = l.match(/^\*\*([^*]+)\*\*$/);
    if (m) { atual = m[1]; r[atual] = []; continue; }
    if (atual) r[atual].push(l);
  }
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.join("\n").trim()]));
}
const falasDe = (t) => (t ?? "").split("\n").filter((l) => l.startsWith(">")).map((l) => l.replace(/^>\s?/, "").trim());

// Para revelação: ids de pista por trás de uma conclusão, abrindo os fatos intermediários.
function pistasDe(dados, alvo, visto = new Set()) {
  if (visto.has(alvo)) return [];
  visto.add(alvo);
  const out = new Set();
  for (const r of dados.regras.filter((x) => x.conclui === alvo))
    for (const id of r.requer) (dados.evidencias[id] ? [id] : pistasDe(dados, id, visto)).forEach((p) => out.add(p));
  return [...out];
}
const ordenar = (ids) => [...new Set(ids)].sort((a, b) => a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1)));

export function montarJogo(caso, pasta) {
  const { dados, material, arquivos } = caso;
  const cfg = JSON.parse(readFileSync(join(pasta, "roteiro", "jogo-config.json"), "utf8"));
  const bs = blocos(material);
  const ids = porId(bs);
  const secao = (re) => bs.find((b) => b.nivel === 2 && re.test(b.cab));
  const opcoes = (lista) => lista.map((id) => {
    const b = ids[id];
    const imagem = cfg.retratos?.[id];
    return { id, nome: b.cab.replace(/^[A-Z]\d+ · /, ""), descricao: textoSimples(b.corpo), ...(imagem ? { imagem } : {}) };
  });

  // Capítulos
  const visitaCap = dados.visita?.capitulo;
  const rodadas = dados.capitulos.map((c) => {
    const s = secao(new RegExp(`^\\d+\\. Capítulo ${c.numero}:`));
    const intro = s ? textoSimples(s.corpo.split("\n").filter((l) => !l.startsWith("(")).join("\n")) : "";
    // Capítulo trancado: a tela bloqueada vira o bloco "aparelho" e não se repete como texto do capítulo.
    const trancado = c.tipo === "aparelho" && c.numero === dados.capitulo_trancado && cfg.aparelho;
    const r = { numero: c.numero, titulo: c.titulo, ...(intro && !trancado ? { texto: intro } : {}), ...(c.anterior ? { anterior: c.anterior } : {}), tipo: c.tipo };
    if (c.numero === visitaCap) {
      r.visita = montarVisita(dados, ids, bs, cfg);
      // O Delegado não fala durante a visita (regras v3): a fala fixa deste capítulo vira o texto dele, sem voz.
      const { linhas: ls, textos: ts } = L.lerDelegado(arquivos[L.DELEGADO]);
      const fixa = ls.filter((l) => l.quando === `capítulo ${c.numero}`).map((l) => ts[l.id]);
      if (fixa.length) r.texto = [intro, ...fixa].filter(Boolean).join("\n\n");
    }
    if (trancado) r.aparelho = {
      nome: cfg.aparelho.nome, tela: intro, dicas: cfg.aparelho.dicas,
      conteudo: Object.keys(dados.evidencias).filter((id) => L.capituloDe(dados.evidencias[id]) === c.numero).sort(),
    };
    return r;
  });

  // Evidências
  const evidencias = {};
  for (const id of Object.keys(dados.evidencias)) {
    const b = ids[id];
    const [primeira, ...resto] = b.corpo.split("\n");
    const m = primeira.match(/^\*([^ *]+) · ([^*]+)\*$/);
    const e = dados.evidencias[id];
    const foto = cfg.fotos[id];
    evidencias[id] = {
      tipo: e.tipo, rodada: L.capituloDe(e), titulo: b.cab.replace(/^[A-Z]\d+ · /, ""), texto: textoSimples(resto.join("\n")),
      ...(foto ? { imagem: cfg.foto_arquivos?.[foto] ?? cfg.foto_caminho.replace("{id}", foto.toLowerCase()) } : {}),
      formato: semAcento(m[2].trim().toLowerCase()).replace(/[^a-z0-9]+/g, "-"), epoca: m[1],
    };
  }

  // Delegado: o capítulo de visita não tem fala com voz (o servidor recusa). Ela vai como texto do capítulo, acima.
  const { linhas, textos } = L.lerDelegado(arquivos[L.DELEGADO]);
  const momento = (q) => q === "abertura" ? "abertura" : q === "acusação" ? "acusacao" : q === "pista" ? "pista" : `rodada_${q.match(/capítulo (\d+)/)[1]}`;
  // Voz gravada (jogo-config audio_delegado): duracao_s passa a ser o tempo real do mp3.
  const ad = cfg.audio_delegado;
  const falas = linhas.filter((l) => momento(l.quando) !== `rodada_${visitaCap}`).map((l) => {
    const real = ad?.duracao_s?.[l.id];
    return {
      id: l.id, momento: momento(l.quando), ...(l.pista !== "fixa" ? { pista: l.pista } : {}),
      texto: textos[l.id], duracao_s: real ?? Math.ceil(textos[l.id].length / CARACTERES_POR_SEGUNDO),
      ...(real ? { audio: ad.caminho.replace("{id}", l.id.toLowerCase()) } : {}),
    };
  });

  // Perguntas dos interrogatórios (caso.ts: perguntaInterrogatorioSchema). Com áudio gravado,
  // duracao_s é o tempo real do mp3 (jogo-config audio_perguntas); sem áudio, sai do tamanho do texto.
  const capInterrogatorio = dados.capitulos.find((c) => c.tipo === "interrogatorio")?.numero;
  const ap = cfg.audio_perguntas;
  const perguntas = L.perguntas(dados).map((q) => {
    const b = ids[q];
    const resposta = falasDe(b.corpo).join(" ");
    const real = ap?.duracao_s?.[q];
    return {
      id: q, suspeito: dados.respostas[q].suspeito, rodada: capInterrogatorio, pergunta: b.cab.replace(/^Q\d+ · /, ""), resposta,
      duracao_s: real ?? Math.ceil(resposta.length / CARACTERES_POR_SEGUNDO),
      ...(real ? { audio: ap.caminho.replace("{id}", q.toLowerCase()) } : {}),
    };
  });

  // Pasta de revisão: o texto das perguntas vem do material, o que vale como prova fica no segredo.
  const pedido = bs.find((b) => b.cab === "O pedido de revisão");
  const enunciados = pedido.corpo.split("\n").filter((l) => /^\d+\. /.test(l)).map((l) => textoSimples(l.replace(/^\d+\. /, "")));
  const revisao = dados.revisao && {
    capitulo: cfg.revisao_capitulo,
    ...(dados.revisao.fecha_antes_de ? { registro_desde: dados.revisao.fecha_antes_de } : {}),
    perguntas: dados.revisao.perguntas.map((p, i) => ({ id: p.id, pergunta: enunciados[i] })),
  };

  const abertura = [secao(/^1\. Abertura/).corpo, secao(/^5\. Os seis lugares/).corpo.split("\n###")[0]].map(textoSimples).join("\n\n");
  const casoJson = {
    id: dados.caso, titulo: cfg.titulo, exemplo: false,
    abertura: { texto: abertura },
    vitima: { nome: cfg.vitima_nome, texto: textoSimples(secao(/^2\. As vítimas/).corpo) },
    suspeitos: opcoes(dados.suspeitos), armas: opcoes(dados.armas), locais: opcoes(dados.locais),
    rodadas,
    duracoes_s: { abertura: cfg.duracoes_s.abertura, rodadas: rodadas.map(() => "sem_limite"), acusacao: cfg.duracoes_s.acusacao, revelacao: cfg.duracoes_s.revelacao },
    evidencias,
    delegado: { nome: cfg.delegado_nome, falas },
    ...(revisao ? { revisao } : {}),
    perguntas,
  };

  // Segredo
  const [s, a, l] = caso.solucao;
  const narracao = falasDe(arquivos[L.HISTORIA.SOLUCAO].split(/^## Narração da revelação/m)[1]).join("\n\n");
  const prova = (item, certo, todos) => ({
    item, pistas: ordenar(todos.filter((x) => x !== certo).flatMap((x) => pistasDe(dados, x))), explicacao: cfg.explicacoes[item],
  });
  const provaSuspeito = prova("suspeito", s, dados.suspeitos);
  const mentira = Object.entries(dados.respostas).find(([, r]) => r.suspeito === s && r.desmentida_por)?.[1];
  if (mentira) provaSuspeito.pistas = ordenar([...provaSuspeito.pistas, ...mentira.desmentida_por.flat().filter((x) => dados.evidencias[x])]);
  const pagina1 = arquivos[L.HISTORIA.REVELACAO].split(/^## Página 1/m)[1].split(/^## /m)[0];
  const pistas_falsas = [];
  for (const m of pagina1.matchAll(/^\| ([EP]\d+(?:, [EP]\d+)*) \| (.+) \|$/gm))
    for (const id of m[1].split(", ")) if (!pistas_falsas.some((x) => x.pista === id)) pistas_falsas.push({ pista: id, explicacao: textoSimples(m[2]) });
  const segredo = {
    caso: dados.caso,
    solucao: { suspeito: s, arma: a, local: l },
    revelacao: { texto: narracao, provas: [provaSuspeito, prova("arma", a, dados.armas), prova("local", l, dados.locais)], pistas_falsas },
    ...(casoJson.rodadas.some((r) => r.aparelho) ? { aparelhos: casoJson.rodadas.filter((r) => r.aparelho).map((r) => ({
      capitulo: r.numero, senhas: [...material.matchAll(/Senha para o sistema: (\d{4})\b/g)].map((m) => m[1]),
    })) } : {}),
    ...(dados.revisao ? { revisao: { basta: dados.revisao.basta, perguntas: dados.revisao.perguntas.map((p) => ({ id: p.id, aceita: p.aceita })) } } : {}),
  };

  const distribuicao = {
    _leia: "Gerado por casos/verificador/montar-jogo.mjs a partir de roteiro/distribuicao.json. Cadeira por cadeira, uma lista por capítulo. Só o servidor usa.",
    caso: dados.caso, grupos: Object.fromEntries(Object.entries(caso.distribuicao).map(([n, cadeiras]) => [n, cadeiras])),
  };
  return { "caso.json": curvas(casoJson), "segredo.json": curvas(segredo), "distribuicao.json": distribuicao };
}

function montarVisita(dados, ids, bs, cfg) {
  const v = dados.visita;
  const p = partes(bs.find((b) => b.cab === "A visita").corpo);
  return {
    pessoa: { nome: v.pessoa, papel: cfg.visita.papel, ...(cfg.visita.imagem ? { imagem: cfg.visita.imagem } : {}) },
    lugar: { nome: cfg.visita.lugar },
    selo: cfg.visita.selo,
    chegada: falasDe(p["Chegada"]).join(" "),
    despedida: falasDe(p["Despedida"]).join(" "),
    nao_ajuda: falasDe(p["Quando a prova não ajuda"]),
    nao_desmente: falasDe(p["Quando a contestação não desmente"]),
    lembrancas: v.lembrancas.map((m) => {
      const b = ids[m.id];
      const q = partes(b.corpo);
      const contesta = (v.contestacoes ?? []).filter((c) => c.lembranca === m.id).map((c) => c.prova);
      return {
        id: m.id, titulo: b.cab.replace(/^M\d+ · /, ""), epoca: cfg.visita.epoca,
        comeco: falasDe(q["Começo"]).join(" "), completa: falasDe(q["Inteira"]).join(" "), abre: m.abre,
        dicas: [falasDe(q["Primeira dica"]).join(" "), falasDe(q["Segunda dica, versão curta"]).join(" ")],
        ...(q["Correção"] ? { correcao: { com: contesta, texto: falasDe(q["Correção"]).join(" ") } } : {}),
      };
    }),
  };
}

// Aspas retas viram curvas nos textos que o jogador vê, em pares: abre “, fecha ”.
// O roteiro continua com aspas retas, que é o que o verificador lê.
export function aspasCurvas(t) {
  if (!t.includes('"')) return t;
  if ((t.match(/"/g).length % 2) !== 0) throw new Error(`aspas sem par: ${t.slice(0, 80)}`);
  let abre = true;
  return t.replace(/"/g, () => { const c = abre ? "\u201c" : "\u201d"; abre = !abre; return c; });
}
const curvas = (x) => typeof x === "string" ? aspasCurvas(x)
  : Array.isArray(x) ? x.map(curvas)
  : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, curvas(v)]))
  : x;

export const serializar = (obj) => JSON.stringify(obj, null, 1) + "\n";

// A pasta jogo/ tem que ser exatamente o que o roteiro gera hoje.
export function testeJogo(caso, pasta) {
  const dir = join(pasta, "jogo");
  if (!existsSync(join(pasta, "roteiro", "jogo-config.json"))) return true; // caso sem pasta de jogo ainda
  let gerado;
  try { gerado = montarJogo(caso, pasta); } catch { return false; }
  // Retratos já entregues têm que estar na pasta. As fotos de prova ainda podem faltar.
  const cfg = JSON.parse(readFileSync(join(pasta, "roteiro", "jogo-config.json"), "utf8"));
  // Áudio das respostas: o arquivo existe e a duração cabe no limite de 25 s do interrogatório.
  // Voz do delegado: o arquivo existe e cabe nos 30 s do schema.
  const audios = (gerado["caso.json"].perguntas ?? []).filter((q) => q.audio);
  const vozes = gerado["caso.json"].delegado.falas.filter((f) => f.audio);
  const retratos = [...Object.values(cfg.retratos ?? {}), cfg.visita?.imagem, ...[...audios, ...vozes].map((q) => q.audio)].filter(Boolean);
  return retratos.every((r) => existsSync(join(dir, r)))
    && audios.every((q) => q.duracao_s <= 25) && vozes.every((f) => f.duracao_s <= 30)
    && ARQUIVOS.every((n) => existsSync(join(dir, n)) && readFileSync(join(dir, n), "utf8") === serializar(gerado[n]));
}
