// Regras do verificador. Nada aqui revela a solução de um caso.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const GRUPOS = [3, 4, 5, 6, 7, 8];
// Quantas combinações, no mínimo, sobram para quem só tem as comuns e a própria mão.
export const MINIMO = { 3: 12, 4: 24, 5: 24, 6: 24, 7: 24, 8: 24 };

// Arquivos que contam a história. Ficam no código de leitura e nas contas de horário.
export const HISTORIA = { SOLUCAO: "solucao.md", LINHA: "linha-do-tempo.md", MAPA: "mapa-de-pistas.md", REVELACAO: "revelacao-outras-pistas.md" };
// Falas do Delegado Chefe (docs/DELEGADO-CHEFE.md). Entram no código de leitura e têm teste próprio.
export const DELEGADO = "delegado.md";

export function carregar(pasta) {
  const ler = (nome) => readFileSync(join(pasta, "roteiro", nome), "utf8");
  const solucao = ler("solucao.md").match(/^Combinação:\s*(S\d)\s+(A\d)\s+(L\d)\s*$/m);
  if (!solucao) throw new Error("solucao.md sem a linha de combinação");
  const arquivos = Object.fromEntries([...Object.values(HISTORIA), DELEGADO].map((n) => [n, existsSync(join(pasta, "roteiro", n)) ? ler(n) : null]));
  return {
    arquivos,
    dados: JSON.parse(ler("pistas.json")),
    distribuicao: JSON.parse(ler("distribuicao.json")).grupos,
    solucao: solucao.slice(1),
    material: ler("material-do-jogador.md"),
    tabela: ler("distribuicao.md"),
    leituras: existsSync(join(pasta, "roteiro", "leituras.json")) ? JSON.parse(ler("leituras.json")).itens : {},
  };
}

// Capítulo da pista. O campo antigo "rodada" continua valendo nos casos de três rodadas.
export const capituloDe = (ev) => ev.capitulo ?? ev.rodada;
export const capitulosComPista = (dados) => dados.capitulos_com_pista ?? [1, 2, 3];

// Aplica as regras até nada novo aparecer. O capítulo trancado só conta depois da senha.
export function deduzir(dados, disponiveis, sabidos = []) {
  const sabe = new Set(sabidos);
  const temSenha = () => !dados.fato_senha || sabe.has(dados.fato_senha);
  const trancado = dados.capitulo_trancado ?? 2;
  const vale = (id) => {
    const ev = dados.evidencias[id];
    if (!ev) return sabe.has(id);
    return disponiveis.has(id) && (capituloDe(ev) !== trancado || temSenha());
  };
  for (let mudou = true; mudou; ) {
    mudou = false;
    for (const r of dados.regras) {
      if (!sabe.has(r.conclui) && r.requer.every(vale)) {
        sabe.add(r.conclui);
        mudou = true;
      }
    }
  }
  return { sabe, vale };
}

// Devolve as combinações que sobram entre as 216. `respostas`: ids das perguntas ouvidas.
// As falas são tratadas como faria um jogador crédulo: valem, a não ser que uma prova desminta.
export function combinacoes(dados, disponiveis, respostas = []) {
  const { sabe, vale } = deduzir(dados, disponiveis);
  const fora = new Set(sabe);
  for (const q of respostas) {
    const r = dados.respostas[q];
    const desmentida = (r.desmentida_por ?? []).some((grupo) => grupo.every(vale));
    if (!desmentida) for (const id of r.tende_a_eliminar ?? []) fora.add(id);
  }
  const sobram = [];
  for (const s of dados.suspeitos)
    for (const a of dados.armas)
      for (const l of dados.locais)
        if (!fora.has(s) && !fora.has(a) && !fora.has(l)) sobram.push([s, a, l].join(" "));
  return sobram;
}

const ids = (dados, tipo) => Object.keys(dados.evidencias).filter((k) => !tipo || dados.evidencias[k].tipo === tipo);
export const todas = (dados) => new Set(ids(dados));
export const pessoais = (dados) => ids(dados, "pessoal");
export const comuns = (dados) => ids(dados, "comum");
export const perguntas = (dados) => Object.keys(dados.respostas).filter((k) => !k.startsWith("_"));
const sem = (conjunto, tirar) => new Set([...conjunto].filter((x) => !tirar.includes(x)));
const mao = (caso, n, j) => caso.distribuicao[n][j].flat();
const soACerta = (caso, disp, resp) => {
  const s = combinacoes(caso.dados, disp, resp);
  return s.length === 1 && s[0] === caso.solucao.join(" ");
};

// --- a até e, para um tamanho de grupo -------------------------------------------------
// "Todas" significa o que aquele grupo tem de verdade: as comuns mais as mãos distribuídas.
const doGrupo = (caso, n) => new Set([...comuns(caso.dados), ...caso.distribuicao[n].flat(2)]);

export const testeA = (caso, n) => soACerta(caso, doGrupo(caso, n));
export const testeB = (caso, n) => {
  const tudo = doGrupo(caso, n);
  return [...tudo].every((id) => soACerta(caso, sem(tudo, [id])));
};
export const testeC = (caso, n) =>
  caso.distribuicao[n].every((_, j) => soACerta(caso, sem(doGrupo(caso, n), mao(caso, n, j))));
export const sobraSozinho = (caso, n) =>
  caso.distribuicao[n].map((_, j) => combinacoes(caso.dados, new Set([...comuns(caso.dados), ...mao(caso, n, j)])).length);
export const testeD = (caso, n) => sobraSozinho(caso, n).every((x) => x >= MINIMO[n]);
// No capítulo 1, ninguém pode ter duas das três respostas fechadas. Por segurança, a conta dá de
// graça todos os fatos intermediários que o jogador poderia adivinhar cedo. A hora não vem de
// graça: ela só fecha para quem tem na mão uma prova de até quando a vítima podia estar viva.
export const testeRodada1 = (caso, n) => {
  const { dados } = caso;
  const base = comuns(dados).filter((id) => capituloDe(dados.evidencias[id]) === 1);
  const fatos = [...new Set(dados.regras.map((r) => r.conclui))].filter((f) => /^[A-Z]{3,}$/.test(f) && f !== "HORA");
  return caso.distribuicao[n].every((m) => {
    const { sabe } = deduzir(dados, new Set([...base, ...m[0]]), fatos);
    return [dados.suspeitos, dados.armas, dados.locais]
      .filter((lista) => lista.filter((x) => !sabe.has(x)).length <= 1).length < 2;
  });
};
export const testeE = (caso, n) => {
  const tudo = doGrupo(caso, n);
  const qs = perguntas(caso.dados);
  const cenarios = [tudo, ...[...tudo].map((id) => sem(tudo, [id])),
    ...caso.distribuicao[n].map((_, j) => sem(tudo, mao(caso, n, j)))];
  return cenarios.every((c) => qs.every((q) => soACerta(caso, c, [q])) && soACerta(caso, c, qs));
};

// --- conferências extras ----------------------------------------------------------------
// Todas as escolhas possíveis de 6, 7 ou 8 perguntas, com todas as evidências.
export function testeEscolhas(caso) {
  const qs = perguntas(caso.dados);
  const tudo = todas(caso.dados);
  const memo = new Map();
  for (let m = 0; m < 1 << qs.length; m++) {
    let bits = 0;
    for (let x = m; x; x &= x - 1) bits++;
    if (bits < 6 || bits > 8) continue;
    const ouvidas = qs.filter((_, i) => m & (1 << i));
    const chave = ouvidas.filter((q) => caso.dados.respostas[q].tende_a_eliminar).join();
    if (!memo.has(chave)) memo.set(chave, soACerta(caso, tudo, ouvidas));
    if (!memo.get(chave)) return false;
  }
  return qs.length === 18;
}

export function testeDistribuicao(caso) {
  const { dados, distribuicao } = caso;
  const caps = capitulosComPista(dados);
  const esperado = pessoais(dados).sort().join();
  if (pessoais(dados).length !== caps.length * 8) return false;
  return GRUPOS.every((n) => {
    const maos = distribuicao[n];
    if (maos?.length !== n || maos.flat(2).sort().join() !== esperado) return false;
    for (const m of maos) if (m.length !== caps.length || m.flat().every((id) => dados.evidencias[id].falsa)) return false;
    return caps.every((cap, r) => {
      const t = maos.map((m) => m[r].length);
      return t.reduce((a, b) => a + b) === 8 && Math.min(...t) >= 1 && Math.max(...t) - Math.min(...t) <= 1
        && maos.every((m) => m[r].every((id) => capituloDe(dados.evidencias[id]) === cap));
    });
  });
}

const limpar = (t) => t.replace(/^>\s?/gm, "").replace(/\s+/g, " ");
export function secoes(material) {
  const mapa = {};
  for (const bloco of material.split(/^(?=#{1,4} )/m)) {
    const m = bloco.match(/^### ([A-Z]\d+) · /);
    if (m) mapa[m[1]] = mapa[m[1]] ? mapa[m[1]] + bloco : bloco;
  }
  return mapa;
}

// Cada trecho que sustenta uma regra tem que estar, palavra por palavra, no texto daquele id.
export function testeTextos(caso) {
  const { dados } = caso;
  const sec = secoes(caso.material);
  const tem = (id, trechos) => sec[id] && trechos.every((t) => limpar(sec[id]).includes(limpar(t)));
  const usados = new Set(dados.regras.flatMap((r) => r.requer).filter((id) => dados.evidencias[id]));
  const fatos = new Set(dados.regras.map((r) => r.conclui));
  return Object.entries(dados.evidencias).every(([id, e]) => tem(id, e.trechos) && (!usados.has(id) || e.trechos.length > 0))
    && [...dados.suspeitos, ...perguntas(dados)].every((id) => sec[id])
    && Object.entries(dados.fichas).every(([id, t]) => tem(id, t))
    && dados.regras.every((r) => r.requer.every((id) => dados.evidencias[id] || fatos.has(id)))
    && falsasCertas(dados);
}
// Pista pessoal que nada usa tem a marca de falsa, e pista falsa não sustenta nada.
// Ids que alguma regra ou algum desmentido usa.
const usadasPorAlgo = (dados) => new Set([...dados.regras.flatMap((r) => r.requer),
  ...perguntas(dados).flatMap((q) => (dados.respostas[q].desmentida_por ?? []).flat())]);
function falsasCertas(dados) {
  const usadas = usadasPorAlgo(dados);
  return pessoais(dados).every((id) => !!dados.evidencias[id].falsa === !usadas.has(id));
}

// --- leitura de números direto do texto --------------------------------------------------
const PALAVRAS = { um: 1, dois: 2, três: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12,
  treze: 13, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50 };
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const numero = (t) => /^\d+$/.test(t) ? Number(t) : t.split(" e ").reduce((a, p) => a + (PALAVRAS[p] ?? NaN), 0);
const minutos = (t) => { const [h, m] = t.split("h").map(Number); return (h < 9 ? h + 24 : h) * 60 + (m || 0); };
const HORA = "(\\d{1,2}h(?:\\d{2})?)";
const MOLDES = { de: HORA, ate: HORA, em: HORA, num: "([\\wáéíóúâêôãç]+(?: e [\\wáéíóúâêôãç]+)?)", dia: "(\\d{2})", mes: "(\\d{2})", dia_mes: "([\\wáéíóúâêôãç]+ de [a-zç]+)" };

// Procura o molde no texto daquela pista e devolve o que está escrito nos lugares marcados.
// Zero ou mais de um resultado é erro: o programa não pode ficar em dúvida sobre qual horário vale.
export function lerDoTexto(sec, { pista, ler }) {
  const nomes = [];
  const re = ler.split(/(\{[^}]+\})/).map((p) => {
    if (p === "{*}") return ".*?";
    const m = p.match(/^\{(\w+)\}$/);
    if (!m) return limparMolde(p);
    nomes.push(m[1]);
    return MOLDES[m[1]];
  }).join("");
  const achados = [...limpar(sec[pista] ?? "").matchAll(new RegExp(re, "g"))];
  if (achados.length !== 1) throw new Error("molde");
  const r = {};
  nomes.forEach((n, i) => { const v = achados[0][i + 1]; r[n] = ["de", "ate", "em"].includes(n) ? minutos(v) : n === "num" ? numero(v) : v; });
  if (r.em !== undefined) { r.de ??= r.em; r.ate ??= r.em; }
  if (Object.values(r).some((v) => Number.isNaN(v))) throw new Error("numero");
  return r;
}
const limparMolde = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Refaz todas as contas de horário e distância com o que está escrito, e exige que cada regra
// que depende da hora tenha a sua conta. Lista vazia ou regra sem conta é falha.
export function testeRelogio(caso) {
  try { return contasDoRelogio(caso); } catch { return false; }
}
// Seções do material mais os arquivos da história, com @ na frente do nome.
const textos = ({ material, arquivos = {} }) =>
  ({ ...secoes(material), ...Object.fromEntries(Object.entries(arquivos).map(([k, v]) => ["@" + k, v ?? ""])) });
export function contasDoRelogio(caso) {
  const { dados } = caso;
  const sec = textos(caso);
  const R = dados.relogio;
  const ler = (x) => lerDoTexto(sec, x);
  const grupo = (nome) => {
    if (!R[nome]?.length) throw new Error(nome);
    return new Map(R[nome].map((x) => [x.pista, ler(x)]));
  };
  const [inicio, fim, viagem, longe, cobre] = ["inicio", "fim", "viagem", "longe", "cobre"].map(grupo);
  const ini = Math.min(...[...inicio.values()].map((x) => x.de));
  const ult = Math.max(...[...fim.values()].map((x) => x.ate));
  const v = Math.min(...[...viagem.values()].map((x) => x.num));
  const mesmos = [...viagem.values()].every((x) => x.num === v);
  const certo = (x) => x.de <= x.ate;

  // Cada regra que usa a hora tem que ter conta para todas as provas dela.
  const ev = dados.evidencias;
  const provas = (r) => r.requer.filter((id) => ev[id]);
  const porFato = (f, mapa) => dados.regras.filter((r) => r.conclui === f).every((r) => provas(r).every((id) => mapa.has(id)));
  const conclusoes = new Set([...dados.suspeitos, ...dados.armas, ...dados.locais]);
  const comConta = dados.regras.filter((r) => conclusoes.has(r.conclui) && r.requer.includes("HORA")).every((r) => {
    const mapa = r.requer.includes("DISTANCIA") ? longe : cobre;
    const presas = provas(r).filter((id) => !ev[id].sem_hora);
    return presas.every((id) => mapa.has(id)) && (presas.length > 0 || r.requer.includes("CHUVA"));
  });
  // E nenhuma prova com horário pode sustentar uma conclusão de presença sem passar pela hora.
  const semHora = dados.regras.filter((r) => conclusoes.has(r.conclui) && !r.requer.includes("HORA"))
    .every((r) => provas(r).every((id) => !longe.has(id) && !cobre.has(id)));

  const g = Object.fromEntries(Object.entries(R.gravado).map(([k, x]) => [k, ler(x)]));
  const gravado = g.transmissao.de >= g.chuva.de && g.transmissao.de < g.chuva.ate
    && g.gravacao.ate < g.chuva.de && g.gravacao.ate < g.transmissao.de;
  const quando = ler(R.ao_vivo.quando).em;
  const aoVivo = Math.abs(quando - ler(R.ao_vivo.ha).num - g.chuva.de) <= 3
    && [...cobre.entries()].some(([id, x]) => id === R.ao_vivo.quando.pista && quando >= x.de && quando <= x.ate);
  const mentira = R.desmente.every((d) => d.prova.every((p) => ler(p).em - ler(d.fala).em >= 10));
  // Toda fala desmentida por evidência tem a conta dela, e quem desmente é pessoal: uma comum entregaria a mentira a todos.
  const contasDe = (q) => R.desmente.filter((d) => d.fala.pista === q).flatMap((d) => d.prova.map((p) => p.pista));
  const falasOk = perguntas(dados).every((q) => {
    const r = dados.respostas[q];
    // Fala desmentida tem que dizer o que tentava riscar: quem fala (achado F31).
    if (r.desmentida_por && !(r.tende_a_eliminar ?? []).includes(r.suspeito)) return false;
    const provasEv = (r.desmentida_por ?? []).filter((g) => g.every((id) => ev[id]));
    const mentiraDoCulpado = caso.solucao && (r.tende_a_eliminar ?? []).includes(caso.solucao[0]);
    if (mentiraDoCulpado && (!provasEv.length || (r.desmentida_por ?? []).length < 2)) return false;
    return provasEv.every((g) => g.every((id) => ev[id].tipo === "pessoal" && contasDe(q).includes(id)));
  });
  // Quem chega depois do golpe: o pior caso da chuva ainda cabe.
  const chegada = ler(R.possivel.chegada).em;
  const naChuva = chegada >= g.chuva.de && chegada <= g.chuva.ate ? ler(R.possivel.chuva).num : 0;
  const possivel = ult + ler(R.possivel.trajeto).num + naChuva <= chegada;
  // O laudo não pode contradizer a janela.
  const fimMin = Math.min(...[...fim.values()].map((x) => x.ate));
  const laudo = ler(R.laudo);
  const laudoOk = laudo.de <= ini && laudo.ate >= fimMin;
  // A portaria tem que permitir cada álibi: quem estava longe saiu a tempo; quem estava na casa estava lá dentro.
  const porta = R.portaria.map((x) => ({ ...ler(x), s: x.suspeito }));
  const marcado = (lista) => R[lista].every((x) => dados.suspeitos.includes(x.suspeito) || lista === "cobre");
  const portariaOk = porta.length === dados.suspeitos.length && marcado("longe")
    && porta.every((p) => R.longe.filter((x) => x.suspeito === p.s).every((x) => p.ate + v <= longe.get(x.pista).de)
      && R.cobre.filter((x) => x.suspeito === p.s).every((x) => p.de <= cobre.get(x.pista).de && p.ate >= cobre.get(x.pista).ate));
  // A marca de suspeito de cada conta é a mesma da regra que ela sustenta.
  const donoOk = dados.regras.filter((r) => dados.suspeitos.includes(r.conclui) && r.requer.includes("HORA"))
    .every((r) => provas(r).every((id) => [...R.longe, ...R.cobre].filter((x) => x.pista === id).every((x) => x.suspeito === r.conclui)));

  const ok = ini < ult && mesmos && comConta && semHora && gravado && aoVivo && mentira && possivel
    && falasOk && laudoOk && portariaOk && donoOk
    && porFato("VIVO", inicio) && porFato("HORA", fim) && porFato("DISTANCIA", viagem) && porFato("CHUVA", cobre)
    && [...longe.values()].every((x) => certo(x) && x.de - v < ini && x.ate + v > ult)
    && [...cobre.values()].every((x) => certo(x) && x.de <= ini && x.ate >= ult);
  return ok;
}

// Janela do golpe lida do texto: vivo a partir de `ini`, sem vida até `fimMin`.
export function janela(caso) {
  const sec = textos(caso);
  const R = caso.dados.relogio;
  const ini = Math.min(...R.inicio.map((x) => lerDoTexto(sec, x).de));
  const fimMin = Math.min(...R.fim.map((x) => lerDoTexto(sec, x).ate));
  return { ini, fimMin, ler: (x) => lerDoTexto(sec, x) };
}

// A história contada nos arquivos da equipe bate com o caso: os arquivos existem, a hora do golpe
// cabe na janela e a narração da revelação só cita, entre os suspeitos, o culpado.
export function testeHistoria(caso) {
  try {
    if (Object.values(HISTORIA).some((n) => caso.arquivos?.[n] == null)) return false;
    const { ini, fimMin, ler } = janela(caso);
    const R = caso.dados.relogio;
    if (!R.historia?.length) return false;
    const horas = R.historia.every((x) => { const h = ler(x); return h.de >= ini && h.ate <= fimMin && h.de <= h.ate; });
    const nomes = nomesDosSuspeitos(caso.material);
    const narracao = caso.arquivos[HISTORIA.SOLUCAO].split(/^## Narração da revelação\s*$/m)[1]?.split(/^## /m)[0] ?? "";
    const culpado = caso.solucao[0];
    const cita = (s) => nomes[s].split(" ").some((p) => new RegExp(`\\b${p}\\b`).test(narracao));
    return horas && fugaCabe(caso, ler) && acusaSoOCulpado(caso, nomes) && narracao.length > 0 && cita(culpado) && caso.dados.suspeitos.every((s) => s === culpado || !cita(s));
  } catch { return false; }
}

// A fuga contada na linha do tempo e na tela da revelação cabe na estrada e bate com o painel, e a
// saída pela frente é a mesma na portaria, na fala do culpado e na linha do tempo (achado F30).
function fugaCabe(caso, ler) {
  const R = caso.dados.relogio, F = R.fuga;
  const portaria = ler(R.portaria.find((x) => x.suspeito === caso.solucao[0])).ate;
  const saiu = ler(F.saida).em, chegou = ler(F.chegada).em, levou = ler(F.estrada).num, tela = ler(F.na_tela);
  const seco = ler(R.possivel.trajeto).num, chuva = ler(R.possivel.chuva).num;
  const luz = Math.max(...R.fim.map((x) => ler(x).ate)); // o corpo já está no lugar
  return ler(F.portaria).em === portaria && ler(F.saida_da_frente).em === portaria
    && saiu >= luz && saiu + levou === chegou && chegou === ler(R.possivel.chegada).em
    && levou >= seco && levou <= seco + chuva
    && tela.de === saiu && tela.num === levou && tela.ate === chegou;
}
// Na página "como o culpado agiu", linha que cita outro suspeito também cita o culpado.
function acusaSoOCulpado(caso, nomes) {
  const pagina = caso.arquivos[HISTORIA.REVELACAO].split(/^## .*como o culpado agiu.*$/m)[1]?.split(/^## /m)[0] ?? "";
  const linhas = pagina.split("\n").filter((l) => /^\| E|^\| P\d/.test(l));
  const cita = (s, l) => nomeNoTexto(nomes[s].split(" ")[0], l);
  return linhas.length > 0 && linhas.every((l) => cita(caso.solucao[0], l) || !caso.dados.suspeitos.some((s) => cita(s, l)));
}

// "### S1 · Breno Salgueiro" vira { S1: "Breno Salgueiro" }.
export function nomesDosSuspeitos(material) {
  return Object.fromEntries([...material.matchAll(/^### (S\d+) · (.+)$/gm)].map((m) => [m[1], m[2].trim()]));
}
// Quem responde cada pergunta: o bloco "#### Nome" em que ela está.
export function donosDasFalas(material) {
  const nomes = Object.fromEntries(Object.entries(nomesDosSuspeitos(material)).map(([s, n]) => [n, s]));
  const r = {};
  let dono = null, dentro = false;
  for (const l of material.split("\n")) {
    if (/^### Perguntas/.test(l)) dentro = true;
    else if (/^#{1,2} /.test(l)) dentro = false;
    const h = l.match(/^#### (.+)$/); if (h) dono = nomes[h[1].trim()] ?? "?";
    const q = l.match(/^### (Q\d+) · /); if (q) r[q[1]] = dentro ? dono : "?";
  }
  return r;
}
// Cada pergunta está no bloco do suspeito que a responde, e são 3 por suspeito.
export function testeFalas({ dados, material }) {
  const donos = donosDasFalas(material);
  const qs = perguntas(dados);
  return qs.every((q) => donos[q] && donos[q] === dados.respostas[q].suspeito)
    && dados.suspeitos.every((s) => qs.filter((q) => donos[q] === s).length === 3);
}

// A lista de estragos de texto cobre os testes que dependem do texto.
export const testeEstragos = ({ dados }) =>
  ["relogio", "ids", "leituras", "senha", "falas", "historia"].every((t) => (dados.estragos_de_texto ?? []).some((e) => e.teste === t));

// O que está escrito no material e o que o programa conhece têm que ser a mesma lista.
const TITULOS = [/^Evidências comuns$/, /^Evidências pessoais( \(.+\))?$/, /^Perguntas \(.+\)$/,
  /^O pedido de revisão$/, /^A visita$/, /^Lembranças$/];
export function testeIds({ dados, material }) {
  const lembrancas = (dados.visita?.lembrancas ?? []).map((m) => m.id);
  const conhecidos = [...dados.suspeitos, ...dados.armas, ...dados.locais, ...Object.keys(dados.evidencias), ...perguntas(dados), ...lembrancas];
  const titulos = [...material.matchAll(/^###\s+(.+)$/gm)].map((m) => m[1].trim());
  const achados = titulos.map((t) => t.match(/^([A-Z]\d+) · /)?.[1]);
  if (titulos.some((t, i) => !achados[i] && !TITULOS.some((re) => re.test(t)))) return false;
  if (achados.filter(Boolean).sort().join() !== [...conhecidos].sort().join()) return false;
  if ((material.match(/\b[A-Z]\d{1,2}\b/g) ?? []).some((id) => !conhecidos.includes(id))) return false;
  let cap = 0, tipo = "";
  for (const l of material.split("\n")) {
    const r = l.match(/^## .*(?:Rodada|Capítulo) (\d+)/); if (r) cap = Number(r[1]);
    if (/^### Evidências comuns/.test(l)) tipo = "comum";
    if (/^### Evidências pessoais/.test(l)) tipo = "pessoal";
    const e = dados.evidencias[l.match(/^### ([A-Z]\d+) · /)?.[1]];
    if (e && (capituloDe(e) !== cap || e.tipo !== tipo)) return false;
  }
  return true;
}

// Mural da TV: o título de pista e de lembrança cabe inteiro até 28 caracteres,
// e a época que vira cor no post-it é só "1998" ou "2026" (pedido do Link).
export const TITULO_MAX = 28;
export function testeMural({ material }) {
  const linhas = material.split("\n");
  for (let i = 0; i < linhas.length; i++) {
    const t = linhas[i].match(/^### ([EPM]\d+) · (.+)$/);
    if (!t) continue;
    if ([...t[2].trim()].length > TITULO_MAX) return false;
    const epoca = linhas[i + 1]?.match(/^\*([^ *]+) · /)?.[1];
    if (epoca !== "1998" && epoca !== "2026") return false;
  }
  return true;
}

// A senha escrita para o sistema tem que ser a que as pistas mostram.
export function testeSenha({ dados, material }) {
  try {
    const sec = secoes(material);
    const certa = [...material.matchAll(/Senha para o sistema: (\d{4})\b/g)].map((m) => m[1]);
    const lidas = dados.senha.map((x) => {
      const r = lerDoTexto(sec, x);
      if (!r.dia_mes) return r.dia + r.mes;
      const [d, m] = r.dia_mes.split(" de ");
      return String(numero(d)).padStart(2, "0") + String(MESES.indexOf(m) + 1).padStart(2, "0");
    });
    const usadas = dados.regras.filter((r) => r.conclui === dados.fato_senha).flatMap((r) => r.requer);
    const trancado = dados.capitulo_trancado ?? 2;
    const trancadas = Object.values(dados.evidencias).some((e) => capituloDe(e) === trancado);
    return certa.length === 1 && lidas.length >= 2 && lidas.every((x) => x === certa[0])
      && (!trancadas || (dados.fato_senha && usadas.length >= 2))
      && usadas.every((id) => dados.senha.some((x) => x.pista === id));
  } catch { return false; }
}

// A tabela que as pessoas leem é sempre a mesma que o servidor usa.
export function tabelaMd(grupos) {
  const cols = grupos[GRUPOS[0]][0].length;
  const cab = Array.from({ length: cols }, (_, i) => cols === 3 ? `Rodada ${i + 1}` : `Capítulo ${i + 1}`).join(" | ");
  const traco = Array.from({ length: cols }, () => "---").join("|");
  let md = "# Distribuição das evidências pessoais\n\nTabela fixa por tamanho de grupo. Só ids, sem conteúdo. A cadeira segue a ordem de entrada na sala.\nArquivo gerado por `casos/verificador/distribuir.mjs`; a versão para o servidor é `distribuicao.json`.\n";
  for (const n of GRUPOS) {
    md += `\n## ${n} jogadores\n\n| Cadeira | ${cab} | Total |\n|---|${traco}|---|\n`;
    grupos[n].forEach((m, j) => { md += `| ${j + 1} | ${m.map((r) => r.join(", ")).join(" | ")} | ${m.flat().length} |\n`; });
  }
  return md;
}
export const testeTabela = (caso) => caso.tabela === tabelaMd(caso.distribuicao);

// --- leituras: um código curto de cada texto e de cada regra que alguém já leu -------------
const codigo = (t) => createHash("sha256").update(t.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16);
export function codigos({ dados, material, arquivos = {} }) {
  const r = {};
  const donos = donosDasFalas(material);
  for (const [id, t] of Object.entries(secoes(material))) r[id] = codigo((donos[id] ? `[${donos[id]}] ` : "") + t);
  // Abertura, vítima e tudo o que o jogador lê fora de um id.
  r.GERAL = codigo(material.split(/^(?=#{1,4} )/m).filter((b) => !/^### [A-Z]\d+ · /.test(b)).join("\n"));
  dados.regras.forEach((x, i) => { r[`R${String(i + 1).padStart(2, "0")}`] = codigo(JSON.stringify([x.conclui, x.requer, x.porque])); });
  r.FICHAS = codigo(JSON.stringify(dados.fichas));
  r.FALAS = codigo(JSON.stringify(dados.respostas));
  r.DADOS = codigo(JSON.stringify(dados));
  for (const [k, nome] of Object.entries(HISTORIA)) r[k] = arquivos[nome] == null ? "ausente" : codigo(arquivos[nome]);
  r.DELEGADO = arquivos[DELEGADO] == null ? "ausente" : codigo(arquivos[DELEGADO]);
  return r;
}
export function semLeitura(caso) {
  const agora = codigos(caso);
  return [...new Set([...Object.keys(agora), ...Object.keys(caso.leituras)])].filter((k) => caso.leituras[k]?.codigo !== agora[k]);
}
export const testeLeituras = (caso) => semLeitura(caso).length === 0;
export const semPessoa = (caso) => Object.keys(codigos(caso)).filter((k) => caso.leituras[k]?.por !== "pessoa");

export const falas = (texto) => texto.split("\n").filter((l) => /^> /.test(l) && !/^> (AVISO|\*\*)/.test(l)).map((l) => l.slice(2));

// Interrogatório: até 25 segundos por resposta, contando 14 caracteres por segundo.
export function testeDuracao(caso) {
  const sec = secoes(caso.material);
  return perguntas(caso.dados).every((q) => {
    const t = falas(sec[q] ?? "").join(" ").length;
    return t > 0 && t <= 25 * 14;
  });
}

// --- Delegado Chefe ---------------------------------------------------------------------
// Palavra é todo pedaço entre espaços que tem letra ou número.
export const palavras = (t) => t.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
// Tabela "| D05 | pista | E07 | ajuda | 34 |" e blocos "### D05 · ..." com a fala na linha "> ".
export function lerDelegado(texto) {
  const linhas = [...texto.matchAll(/^\| (D\d+) \| ([^|]+?) \| ([^|]+?) \| ([^|]+?) \| (\d+) \|$/gm)]
    .map((m) => ({ id: m[1], quando: m[2], pista: m[3], tipo: m[4], palavras: Number(m[5]) }));
  const textos = {};
  for (const bloco of texto.split(/^(?=#{1,4} )/m)) {
    const m = bloco.match(/^### (D\d+) · /);
    if (m) textos[m[1]] = (textos[m[1]] ? textos[m[1]] + " " : "") + falas(bloco).join(" ");
  }
  return { linhas, textos };
}
const nomeNoTexto = (nome, t) => new RegExp(`(?<![\\p{L}])${nome}(?![\\p{L}])`, "iu").test(t);
const vezes = (nome, t) => (t.match(new RegExp(`(?<![\\p{L}])${nome}(?![\\p{L}])`, "gu")) ?? []).length;

// Limites da mistura: pontos de diferença na parte de pistas que ajudam, e palavras entre as médias dos tipos.
export const PONTOS = 15;
export const PALAVRAS_ENTRE_TIPOS = 2;
// Palavras que dizem quanto a pista vale ou como ler. Não provam que a fala é neutra: isso só gente confere.
const EMPURRA = /(?<!\p{L})(importante|decisiv[oa]|fals[oa]|verdadeir[oa]|suspeit[oa]|estranh[oa]|curios[oa]|reparem|notem|prestem|sempre|nunca|cuidado|pesa)(?!\p{L})/iu;
// Receita de toda fala de pista: origem, bastidor e uma pergunta aberta, que cita dois ou mais suspeitos
// em aberto para quem só tem as comuns até aquela rodada. A própria pista não pode falar de nenhum deles.
function receitaCerta({ dados, material }, l, t) {
  const frases = t.split(/(?<=[.?!])\s+/);
  if (frases.length !== 3 || !/^Est[ea]s? .*(veio|vieram|saiu|saíram) d/.test(frases[0]) || !/\.$/.test(frases[1]) || !/^[^?]+\?$/.test(frases[2])) return false;
  if (EMPURRA.test(t)) return false;
  const nomes = Object.entries(nomesDosSuspeitos(material)).map(([s, n]) => [s, n.split(" ")[0]]);
  const em = (x) => nomes.filter(([, n]) => nomeNoTexto(n, x));
  if (em(frases[0] + " " + frases[1]).length) return false;
  const citados = em(frases[2]);
  const cap = capituloDe(dados.evidencias[l.pista]);
  const { sabe } = deduzir(dados, new Set(comuns(dados).filter((id) => capituloDe(dados.evidencias[id]) <= cap)));
  const pista = secoes(material)[l.pista];
  return citados.length >= 2 && citados.every(([s, n]) => !sabe.has(s) && !nomeNoTexto(n, pista));
}

// Falas do delegado. Sem o bloco "delegado" nos dados, vale o caso de 3 rodadas: 4 fixas e 12
// comentários, 4 por rodada, até 3 minutos. Com capítulos, a quantidade vem do próprio caso.
export function testeDelegado(caso) {
  try {
    const texto = caso.arquivos?.[DELEGADO];
    if (!texto) return false;
    const { dados, material } = caso;
    const { linhas, textos } = lerDelegado(texto);
    const ids = linhas.map((l) => l.id);
    const cfg = dados.delegado ?? {
      fixas: ["abertura", "rodada 2", "rodada 3", "acusação"],
      por_capitulo: 4,
      segundos: 180,
    };
    if (new Set(ids).size !== linhas.length || Object.keys(textos).length !== linhas.length || !ids.every((id) => textos[id])) return false;

    const fixas = linhas.filter((l) => l.pista === "fixa");
    if (fixas.map((l) => l.quando).sort().join() !== [...cfg.fixas].sort().join()) return false;
    if (!fixas.every((l) => l.tipo === "—")) return false;

    const com = linhas.filter((l) => l.pista !== "fixa");
    const ev = dados.evidencias;
    if (new Set(com.map((l) => l.pista)).size !== com.length || !com.every((l) => l.quando === "pista" && ev[l.pista])) return false;
    const sem = new Set(cfg.sem_comentario ?? []);
    const caps = capitulosComPista(dados).filter((c) => !sem.has(c));
    // a_mais soma comentários num capítulo, quando 3 falas não cabem na proporção.
    const porDe = (cap) => (cfg.por_capitulo ?? 4) + Number(cfg.a_mais?.[cap] ?? 0);
    if (!caps.every((r) => com.filter((l) => capituloDe(ev[l.pista]) === r).length === porDe(r))) return false;
    if (com.length !== caps.reduce((s, r) => s + porDe(r), 0)) return false;

    if (!linhas.every((l) => { const n = palavras(textos[l.id]); return n === l.palavras && n >= 20 && n <= 40; })) return false;
    // Voz no total, no mesmo ritmo das respostas (14 caracteres por segundo).
    if (Object.values(textos).join(" ").length > (cfg.segundos ?? 180) * 14) return false;

    const usadas = usadasPorAlgo(dados);
    const tipoCerto = (l) => usadas.has(l.pista) ? l.tipo === "ajuda"
      : ev[l.pista].falsa ? l.tipo === "falsa" : ["falsa", "inútil"].includes(l.tipo);
    if (!com.every(tipoCerto) || !["ajuda", "falsa", "inútil"].every((t) => com.some((l) => l.tipo === t))) return false;

    // Ouvir o delegado não pode mudar a chance de a pista ajudar: no total e em cada rodada.
    const parte = (lista) => lista.filter((id) => usadas.has(id)).length / lista.length;
    const todas = Object.keys(ev);
    const longe = (falas, pistas) => Math.abs(parte(falas.map((l) => l.pista)) - parte(pistas)) * 100 > PONTOS;
    if (longe(com, todas)) return false;
    for (const r of caps) {
      const daRodada = com.filter((l) => capituloDe(ev[l.pista]) === r);
      if (longe(daRodada, todas.filter((id) => capituloDe(ev[id]) === r))) return false;
    }
    // Nem o tamanho nem a receita da fala denunciam o tipo.
    const medias = ["ajuda", "falsa", "inútil"].map((t) => com.filter((l) => l.tipo === t).map((l) => l.palavras))
      .map((v) => v.reduce((a, b) => a + b) / v.length);
    if (Math.max(...medias) - Math.min(...medias) > PALAVRAS_ENTRE_TIPOS) return false;
    if (!com.every((l) => receitaCerta(caso, l, textos[l.id]))) return false;

    // Nenhuma fala sustenta regra, desmentido ou conta.
    if (/"D\d+"/.test(JSON.stringify([dados.regras, dados.respostas, dados.relogio, dados.fato_senha ?? null]))) return false;

    // Nenhuma hora ou número que o jogador não tenha no material.
    const nums = (t) => t.match(/\d+h\d*|\d+/g) ?? [];
    const doMaterial = new Set(nums(material));
    const tudo = Object.values(textos).join("\n");
    if (!nums(tudo).every((x) => doMaterial.has(x))) return false;

    // Suspeitos: todos citados, por igual (diferença de no máximo 1), e nunca sozinhos numa fala.
    const nomes = Object.values(nomesDosSuspeitos(material)).map((n) => n.split(" ")[0]);
    const conta = nomes.map((n) => vezes(n, tudo));
    if (Math.min(...conta) < 1 || Math.max(...conta) - Math.min(...conta) > 1) return false;
    // O culpado não aparece mais do que a média.
    if (conta[dados.suspeitos.indexOf(caso.solucao[0])] > conta.reduce((a, b) => a + b) / conta.length) return false;
    if (!Object.values(textos).every((t) => { const k = nomes.filter((n) => nomeNoTexto(n, t)).length; return k === 0 || k >= 2; })) return false;

    // Objetos e lugares da lista não aparecem pelo nome.
    const outros = [...material.matchAll(/^### [AL]\d+ · (.+)$/gm)].map((m) => m[1].trim());
    return outros.length > 0 && !outros.some((n) => nomeNoTexto(n, tudo));
  } catch { return false; }
}

// Visita: cada lembrança abre com uma prova comum, e a mistura das provas que abrem
// fica a no máximo 15 pontos da mistura de todas as pistas. Nada do que ele conta é prova única.
export function testeVisita(caso) {
  const v = caso.dados.visita;
  if (!v) return true;
  const { dados } = caso;
  const ev = dados.evidencias;
  const usadas = usadasPorAlgo(dados);
  const abrem = [...new Set(v.lembrancas.flatMap((m) => m.abre))];
  if (!v.lembrancas.length || !v.lembrancas.every((m) => m.abre.some((id) => ev[id]?.tipo === "comum"))) return false;
  if (!abrem.every((id) => ev[id])) return false;
  const sec = secoes(caso.material ?? "");
  const dicaCerta = v.lembrancas.every((m) => ev[m.dica]?.tipo === "comum" && m.abre.includes(m.dica)
    && sec[m.id]?.includes("**Inteira**") && sec[m.id]?.includes("**Primeira dica**") && sec[m.id]?.includes("versão curta"));
  if (!dicaCerta) return false;
  const parte = (lista) => lista.filter((id) => usadas.has(id)).length / lista.length;
  if (Math.abs(parte(abrem) - parte(Object.keys(ev))) * 100 > PONTOS) return false;
  const sozinho = dados.regras.some((r) => r.requer.length === 1 && v.lembrancas.some((m) => m.id === r.requer[0]));
  const fatos = ["MORTE98", "DIGITAL", "MESMA", "ALIBI", "GRAVADO98", "PRESO"];
  const dois = fatos.every((f) => dados.regras.filter((r) => r.conclui === f).length >= 2);
  return !sozinho && dois && (v.contestacoes ?? []).every((c) => ev[c.prova] && v.lembrancas.some((m) => m.id === c.lembranca));
}

// Cada caminho mínimo que prova o fato. Peça solta de um caminho de duas não entra.
function conjuntos(dados, fato, vistos = new Set()) {
  if (vistos.has(fato)) return [];
  const proximos = new Set(vistos);
  proximos.add(fato);
  const saida = [];
  for (const r of dados.regras.filter((x) => x.conclui === fato)) {
    let parciais = [[]];
    for (const id of r.requer) {
      const pedacos = dados.evidencias[id] ? [[id]] : conjuntos(dados, id, proximos);
      if (!pedacos.length) { parciais = []; break; }
      parciais = parciais.flatMap((p) => pedacos.map((d) => [...p, ...d]));
    }
    for (const p of parciais) saida.push([...new Set(p)].sort());
  }
  return [...new Map(saida.map((s) => [s.join(","), s])).values()];
}

// Pasta de revisão: cada pergunta lista os caminhos mínimos, não as peças soltas.
// Pelo menos uma prova comum no total, lembrança não entra, e duas de três bastam.
// Se fecha_antes_de vier preenchido, a pasta não fecha só com o que existe antes desse capítulo.
export function testeRevisao(caso) {
  const r = caso.dados.revisao;
  if (!r) return !caso.dados.visita;
  const { dados } = caso;
  const ev = dados.evidencias;
  if (!Array.isArray(r.perguntas) || r.perguntas.length < 2 || r.basta !== r.perguntas.length - 1) return false;
  const chave = (s) => [...s].sort().join(",");
  const perguntasOk = r.perguntas.every((p) => {
    const mins = conjuntos(dados, p.fato);
    const listas = (p.aceita ?? []).map((s) => Array.isArray(s) ? [...s].sort() : null);
    if (!mins.length || listas.some((s) => !s?.length)) return false;
    const a = new Set(mins.map(chave));
    const b = new Set(listas.map(chave));
    if (a.size !== b.size || [...a].some((k) => !b.has(k))) return false;
    const peças = mins.flat();
    const provam = mins.every((s) => deduzir(dados, new Set(s)).sabe.has(p.fato));
    const minimos = mins.every((s) => s.length === 1
      || s.every((_, i) => !deduzir(dados, new Set(s.filter((x, j) => j !== i))).sabe.has(p.fato)));
    return provam && minimos && peças.some((id) => ev[id]?.tipo === "comum")
      && peças.every((id) => ev[id] && !/^M\d+$/.test(id));
  });
  if (!perguntasOk) return false;
  if (!r.fecha_antes_de) return true;
  const antes = Object.keys(ev).filter((id) => capituloDe(ev[id]) < r.fecha_antes_de);
  const fechou = r.perguntas.filter((p) => deduzir(dados, new Set(antes)).sabe.has(p.fato)).length;
  return fechou < r.basta;
}
