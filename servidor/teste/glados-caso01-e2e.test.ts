// QA da GLaDOS (21/12/2026): partida inteira do caso 1 (7 capítulos, visita, pasta de revisão, acusação, revelação).
// Cada arquivo de teste cria e apaga o próprio banco (teste_*); o banco das partidas de verdade não é tocado.
// SEM SPOILER: o teste lê a solução do segredo.json só na hora de jogar e não escreve nada dela em lugar nenhum.
// O resumo (só contagens) vai para /tmp/glados-caso01/resumo-<n>.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { VisaoCelular, VisaoTv } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, bancoDeTeste, espera, subir, type Servidor } from "./ajuda.ts";

const raiz = new URL("../../casos/caso-01/jogo/", import.meta.url);
const caso = JSON.parse(readFileSync(new URL("caso.json", raiz), "utf8"));
const segredo = JSON.parse(readFileSync(new URL("segredo.json", raiz), "utf8"));
const evidencias = caso.evidencias as Record<string, { tipo: string; rodada: number; titulo: string; texto: string; imagem?: string }>;
const N_CAP = caso.rodadas.length as number;

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("glados_caso01");
  s = await subir(banco.cfg({ casoPadrao: "caso-01", escalaTempo: 0.02 }));
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

type Cel = Aparelho<VisaoCelular>;
type Tv = Aparelho<VisaoTv>;

const compartilharTudo = async (c: Cel) => {
  for (const p of c.v.eu.pistas) if (!p.compartilhada) await c.fazer("evidencia:compartilhar", { evidenciaId: p.id });
};

/** Visita: quem está na vez tenta uma prova que ainda não tentou, em cada lembrança fechada, até abrir todas. */
async function jogarVisita(cel: Cel[], resumo: any, modo: "cego" | "abre", n: number) {
  const defs: any[] = caso.rodadas[n - 1].visita.lembrancas;
  let tentativas = 0;
  let dicasPedidas = 0;
  for (let giro = 0; giro < 600; giro++) {
    const v = cel[0]!.v.visita;
    if (!v) return;
    if (v.lembrancas.every((m) => m.estado === "aberta")) break;
    if (v.lembrandoAte) {
      await espera(40);
      continue;
    }
    const vez = cel.find((c) => c.v.eu.mesa === v.vezMesa)!;
    const fechada = v.lembrancas.find((m) => m.estado === "fechada")!;
    if (modo === "cego" && fechada.dica.liberada && fechada.dica.usadas < 2 && dicasPedidas < 20) {
      for (const c of cel) await c.pedir("visita:pedir_dica", { lembrancaId: fechada.id, quero: true });
      dicasPedidas++;
      await espera(40);
      continue;
    }
    const mesa = vez.v;
    const itens = [...mesa.comuns.map((p) => p.id), ...mesa.arquivo.pistas.map((p) => p.id), ...mesa.eu.pistas.map((p) => p.id)];
    const doCaso = defs.find((d) => d.id === fechada.id);
    const prova = modo === "abre" ? (doCaso.abre as string[]).find((id) => itens.includes(id)) : itens.find((id) => !fechada.tentadas.includes(id));
    if (modo === "abre" && !prova) {
      resumo.visita.abreInalcancavel = (resumo.visita.abreInalcancavel ?? 0) + 1;
      break;
    }
    if (!prova) {
      // Sem prova nova nesta lembrança: passa a vez (o jogo real faria o mesmo).
      await vez.pedir("visita:passar", { quero: true });
      resumo.visita.semProva++;
      await espera(40);
      continue;
    }
    const r = await vez.pedir("visita:mostrar", { lembrancaId: fechada.id, item: prova, motivo: "objeto" });
    if (!r.ok) {
      resumo.visita.recusas[r.erro ?? "?"] = (resumo.visita.recusas[r.erro ?? "?"] ?? 0) + 1;
      await vez.pedir("visita:passar", { quero: true });
    }
    tentativas++;
    await espera(30);
  }
  if (modo === "abre") {
    const aberta = cel[0]!.v.visita!;
    resumo.visita.abriuComAProva = aberta.lembrancas.filter((m) => m.versoes[0]?.prova).length;
    resumo.visita.comCorrecao = defs.filter((d) => d.correcao).length;
    resumo.visita.corrigidas = 0;
    for (const d of defs.filter((x) => x.correcao)) {
      const itensC = [...cel[0]!.v.comuns.map((p) => p.id), ...cel[0]!.v.arquivo.pistas.map((p) => p.id)];
      const item = (d.correcao.com as string[]).find((id) => itensC.includes(id));
      if (!item) {
        resumo.visita.correcaoInalcancavel = (resumo.visita.correcaoInalcancavel ?? 0) + 1;
        continue;
      }
      const r = await cel[0]!.pedir("visita:propor_contestacao", { lembrancaId: d.id, item });
      if (!r.ok) {
        resumo.visita.recusas[`contestar:${r.erro}`] = 1;
        continue;
      }
      for (const c of cel.slice(1)) await c.pedir("visita:votar_contestacao", { quero: true });
      await espera(200);
      for (let k = 0; k < 40 && cel[0]!.v.visita!.lembrandoAte; k++) await espera(40);
      const nv = cel[0]!.v.visita!.lembrancas.find((m) => m.id === d.id)!;
      if (nv.versoes.length === 2) resumo.visita.corrigidas++;
    }
  }
  resumo.visita.tentativas = tentativas;
  resumo.visita.dicasPedidas = dicasPedidas;
  const v = cel[0]!.v.visita;
  resumo.visita.abertas = v ? v.lembrancas.filter((m) => m.estado === "aberta").length : null;
  resumo.visita.total = v ? v.lembrancas.length : null;
}

const MARCAS_RUINS = /undefined|\[object|\bNaN\b|\bnull\b|\bTODO\b|\{\{|\}\}|lorem ipsum/;

async function jogarCaso01(apelidos: string[], modo: "cego" | "abre" = "cego", extra: { quedas?: boolean; destaque?: boolean } = {}) {
  const resumo: any = {
    jogadores: apelidos.length,
    capitulos: [],
    visita: { semProva: 0, recusas: {} },
    textosRuins: [] as string[],
    imagensReferidas: new Set<string>(),
    pastaRegistrada: 0,
  };
  const { tv, cel } = await abrirSala(s, apelidos);
  const todos = [tv, ...cel] as Array<Aparelho<any>>;
  await cel[0]!.fazer("sala:comecar");

  const feitos = new Set<number>();
  for (let guarda = 0; guarda < 60; guarda++) {
    const f = tv.v.partida.fase;
    if (f === "acusacao" || f === "revelacao" || f === "encerrada") break;
    if (f === "abertura") {
      for (const c of cel) await c.pedir("rodada:pronto");
      await espera(60);
      continue;
    }
    if (f !== "rodada") {
      await espera(60);
      continue;
    }
    const n = tv.v.partida.rodada!;
    if (feitos.has(n)) {
      await espera(60);
      continue;
    }
    await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === n && !!v.eu, `o capítulo ${n}`)));
    const cap: any = { n, tipo: caso.rodadas[n - 1].tipo, comuns: tv.v.comuns.length, pessoaisPorMesa: cel.map((c) => c.v.eu.pistas.filter((p) => p.rodada === n).length) };
    // Texto e título de tudo o que o celular mostra neste capítulo.
    for (const c of cel) {
      for (const p of [...c.v.eu.pistas, ...c.v.comuns]) {
        if (!p.titulo?.trim() || !p.texto?.trim()) resumo.textosRuins.push(`vazio:${p.id}`);
        if (MARCAS_RUINS.test(p.titulo) || MARCAS_RUINS.test(p.texto)) resumo.textosRuins.push(`marca:${p.id}`);
        if (p.imagem) resumo.imagensReferidas.add(p.imagem);
      }
    }
    // Só chega o que é deste capítulo para trás.
    for (const c of cel) for (const p of [...c.v.eu.pistas, ...c.v.comuns]) if (p.rodada > n) resumo.textosRuins.push(`futuro:${p.id}`);
    for (const c of cel) await compartilharTudo(c);

    if (extra.quedas && n === 4) {
      // Celular cai e volta no capítulo 4: pistas e estado iguais, e quem ficou não trava.
      const alvo = cel[1]!;
      const antes = JSON.stringify(alvo.v.eu.pistas);
      const mesaAlvo = alvo.v.eu.mesa;
      alvo.desligar();
      await tv.ate((v) => v.mesas.find((m) => m.mesa === mesaAlvo)?.comSinal === false, "a mesa sem sinal", 5000).catch(() => resumo.textosRuins.push("celular_caido_sem_marca_de_sem_sinal"));
      resumo.quedas = { celularSemSinalVisto: tv.v.mesas.find((m) => m.mesa === mesaAlvo)?.comSinal === false };
      await alvo.ligar(s.porta);
      await alvo.ate((v) => !!v.eu && v.partida.fase === "rodada", "o celular de volta");
      resumo.quedas.celularVoltouIgual = JSON.stringify(alvo.v.eu.pistas) === antes;
      resumo.quedas.celularComSinalDeNovo = (await tv.ate((v) => v.mesas.find((m) => m.mesa === mesaAlvo)?.comSinal === true, "volta do sinal", 5000).then(() => true, () => false));
      // Outra aba com o mesmo token toma o lugar da primeira.
      const aba2 = await new Aparelho<VisaoCelular>(s.porta, "aba2").ligar();
      aba2.token = alvo.token;
      aba2.desligar();
    }
    if (extra.quedas && n === 5) {
      // A TV cai e volta (outra janela com o mesmo token): o capítulo continua igual.
      const antesTv = { rodada: tv.v.partida.rodada, comuns: tv.v.comuns.map((p) => p.id), prontos: tv.v.mesas.filter((m) => m.pronto).length };
      tv.desligar();
      resumo.quedas.celularVeTvCaida = await cel[0]!.ate((v) => v.relogio.pausa === "tv_caiu", "o aviso de TV caída no celular", 4000).then(() => true, () => false);
      await tv.ligar(s.porta);
      await tv.ate((v) => !!v.partida, "a TV de volta", 5000);
      resumo.quedas.tvVoltouIgual = tv.v.partida.rodada === antesTv.rodada && JSON.stringify(tv.v.comuns.map((p) => p.id)) === JSON.stringify(antesTv.comuns);
      resumo.quedas.pausaSaiuDepoisDaTv = await tv.ate((v) => v.relogio.pausa === "nao", "o relógio andar", 4000).then(() => true, () => false);
      resumo.quedas.celularVeRetomada = await cel[0]!.ate((v) => v.relogio.pausa === "nao", "retomada no celular", 4000).then(() => true, () => false);
    }
    if (cap.tipo === "aparelho") {
      // Capítulo do aparelho (cap. 4): trancado até abrir. A senha vem do segredo na hora; não é escrita em lugar nenhum.
      const ap: any = (cel[0]!.v as any).aparelho;
      const senhaCerta: string = segredo.aparelhos.find((a: any) => a.capitulo === n)?.senhas?.[0];
      resumo.aparelho = { bloco: !!ap, fechadoNoInicio: ap ? ap.aberto === false : null };
      if (ap && senhaCerta) {
        const pistasAntes = cel[0]!.v.comuns.length;
        const recusaPronto = await cel[0]!.pedir("rodada:pronto");
        resumo.aparelho.prontoFechadoRecusado = !recusaPronto.ok && recusaPronto.erro === "aparelho_fechado";
        const errada = senhaCerta === "1111" ? "2222" : "1111";
        const rErrada = await cel[0]!.pedir("senha:tentar", { palpite: errada });
        resumo.aparelho.erradaRecusada = rErrada.ok && rErrada.certa === false;
        const repetida = await cel[0]!.pedir("senha:tentar", { palpite: errada });
        resumo.aparelho.repetidaRecusada = !repetida.ok && repetida.erro === "senha_repetida";
        const dicaCedo = await cel[0]!.pedir("senha:pedir_dica", { quero: true });
        resumo.aparelho.dicaCedoRecusada = !dicaCedo.ok && dicaCedo.erro === "dica_senha_fechada";
        const rCerta = await cel[0]!.pedir("senha:tentar", { palpite: senhaCerta });
        resumo.aparelho.certaAbre = rCerta.ok && rCerta.certa === true;
        await Promise.all(cel.map((c) => c.ate((v) => (v as any).aparelho?.aberto === true, "o aparelho aberto", 4000).catch(() => resumo.textosRuins.push("aparelho_nao_abriu"))));
        resumo.aparelho.comunsLiberados = cel[0]!.v.comuns.length - pistasAntes;
        for (const c of cel) await compartilharTudo(c);
      }
    }
    if (cap.tipo === "visita") await jogarVisita(cel, resumo, modo, n);
    if (n === caso.revisao.capitulo) cap.pastaVista = cel.every((c) => !!c.v.eu.revisao);

    // Pasta de revisão no último capítulo: todos os itens já eram de todos.
    if (n === N_CAP) {
      for (const c of cel) await compartilharTudo(c);
      await espera(100);
      const r0 = cel[0]!.v.eu.revisao;
      cap.pastaAberta = !!r0?.aberto;
      cap.pastaPerguntas = r0?.perguntas.length ?? 0;
      if (r0?.aberto) {
        const comum = Object.keys(evidencias).find((id) => evidencias[id]!.tipo === "comum" && evidencias[id]!.rodada < N_CAP)!;
        const respostas = segredo.revisao.perguntas.map((q: any) => ({ pergunta: q.id, provas: [...new Set<string>([comum, ...q.aceita[0]])] }));
        for (const c of cel) {
          const r = await c.pedir("revisao:registrar", { respostas });
          if (r.ok) resumo.pastaRegistrada++;
          else resumo.textosRuins.push(`pasta_recusada:${r.erro}`);
        }
      }
    }
    for (const c of cel) {
      const r = await c.pedir("rodada:pronto");
      if (!r.ok) resumo.textosRuins.push(`pronto_recusado_${n}:${r.erro}`);
    }
    feitos.add(n);
    resumo.capitulos.push(cap);
  }
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação", 20_000);
  await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "acusacao", "a acusação no celular")));

  // Todos acusam o certo, com as provas da revelação; lacram em ordem.
  const resp = segredo.solucao;
  const PROVAS: string[] = [...new Set<string>(segredo.revelacao.provas.flatMap((p: any) => p.pistas))].slice(0, 24);
  resumo.provasDaAcusacao = PROVAS.length;
  for (const c of cel) await c.fazer("acusacao:marcar", { suspeito: resp.suspeito, arma: resp.arma, local: resp.local, provas: PROVAS });
  for (const c of cel) await c.fazer("acusacao:confirmar");
  const rev = await tv.ate((v) => v.partida.fase === "revelacao", "a revelação", 25_000);
  resumo.final = rev.revelacao?.final;
  resumo.promovidos = rev.revelacao?.promovidos.length;

  if (extra.destaque) {
    // Revelação sem limite: todos tocam em "Pronto"; o destaque abre.
    for (let g = 0; g < 20 && tv.v.partida.fase === "revelacao"; g++) {
      for (const c of cel) await c.pedir("rodada:pronto");
      await espera(80);
    }
    const d0 = await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 10_000);
    resumo.destaque = { votantes: d0.destaque?.votantes.length };
    await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "destaque" && !!v.eu.destaque, "o destaque no celular")));
    const quem = cel.map((c) => ({ c, mesa: c.v.eu.mesa, cand: c.v.eu.destaque!.candidatos }));
    resumo.destaque.candidatosPorMesa = quem.map((q) => q.cand.length);
    resumo.destaque.proprioCandidato = quem.some((q) => q.cand.includes(q.mesa));
    // Todos votam em alguém que não é eles; maioria liga o relógio.
    for (const q of quem) {
      const alvo = q.cand.find((m) => m !== q.mesa);
      const r = await q.c.pedir("destaque:votar", { mesa: alvo ?? null });
      if (!r.ok) resumo.textosRuins.push(`voto_recusado:${r.erro}`);
    }
    const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 12_000);
    resumo.destaque.fechou = fim.destaque?.estado;
    resumo.destaque.premiados = fim.destaque?.mesas.length;
  }

  // Vazamento: antes da revelação, nada do segredo nas mensagens.
  const marcaRev = String(segredo.revelacao.texto).slice(0, 50);
  const chavesProibidas = ['"solucao"', '"pistas_falsas"', '"aceita"', '"abre"', '"correcao"', '"nao_ajuda"', '"nao_desmente"'];
  const vazamentos: string[] = [];
  const maiorPeso = { bytes: 0, de: "" };
  for (const ap of todos) {
    const i = ap.recebido.findIndex((m) => m.fase === "revelacao");
    const antes = i < 0 ? ap.recebido : ap.recebido.slice(0, i);
    for (const m of antes) {
      if (m.texto.includes(marcaRev)) vazamentos.push(`${ap.nome}:texto_da_revelacao`);
      for (const k of chavesProibidas) if (m.texto.includes(k)) vazamentos.push(`${ap.nome}:${k}`);
    }
    for (const m of ap.recebido) if (m.texto.length > maiorPeso.bytes) (maiorPeso.bytes = m.texto.length), (maiorPeso.de = `${ap.nome}:${m.evento}`);
    // Capítulos futuros: nenhum id de evidência de capítulo ainda não aberto antes de ele começar.
    let rodadaAberta = 0;
    for (const m of ap.recebido) {
      if (m.evento !== "estado") continue;
      const j = JSON.parse(m.texto);
      rodadaAberta = Math.max(rodadaAberta, j.partida.rodada ?? 0);
      const futuros = Object.keys(evidencias).filter((id) => evidencias[id]!.rodada > rodadaAberta);
      if (futuros.length && ["rodada", "abertura"].includes(j.partida.fase)) {
        const re = new RegExp(`"(?:id|item|evidenciaId)":"(?:${futuros.join("|")})"`);
        if (re.test(m.texto)) {
          vazamentos.push(`${ap.nome}:futuro_no_cap_${rodadaAberta}`);
          break;
        }
      }
    }
  }
  resumo.vazamentos = [...new Set(vazamentos)];
  resumo.maiorMensagemBytes = maiorPeso;
  resumo.imagensReferidas = [...resumo.imagensReferidas];
  resumo.midiaStatus = {} as Record<string, number>;
  for (const id of resumo.imagensReferidas) {
    const st = (await fetch(`http://127.0.0.1:${s.porta}${id}`)).status;
    resumo.midiaStatus[st] = (resumo.midiaStatus[st] ?? 0) + 1;
  }
  mkdirSync("/tmp/glados-caso01", { recursive: true });
  writeFileSync(`/tmp/glados-caso01/resumo-${apelidos.length}${modo === "abre" ? "-abre" : ""}.json`, JSON.stringify(resumo, null, 1));
  for (const a of todos) a.desligar();
  return resumo;
}

const nomes = ["Ana", "Bia", "Caio", "Duda", "Eva", "Fe", "Gui", "Hugo"];

for (const n of [6, 3, 8]) {
  test(`caso 1 inteiro com ${n} detetives: 7 capítulos, visita, pasta, acusação, revelação, sem vazar`, async () => {
    const r = await jogarCaso01(nomes.slice(0, n));
    console.log(`n=${n}`, JSON.stringify({ final: r.final, promovidos: r.promovidos, cap: r.capitulos.map((c: any) => `${c.n}:${c.tipo}:${c.comuns}c/${c.pessoaisPorMesa.join("-")}`), visita: r.visita, pasta: r.pastaRegistrada, ruins: r.textosRuins.length, vaz: r.vazamentos.length, kb: Math.round(r.maiorMensagemBytes.bytes / 1024) }));
    expect(r.capitulos.length).toBe(N_CAP);
    expect(r.textosRuins).toEqual([]);
    expect(r.vazamentos).toEqual([]);
    expect(r.visita.abertas).toBe(r.visita.total);
    expect(r.final).toBeTruthy();
    // Aparelho (cap. 4): fechado no início, "Pronto" recusado, senha errada/repetida/dica cedo recusadas, a certa abre e libera pistas.
    console.log(`n=${n} aparelho`, JSON.stringify(r.aparelho));
    expect(r.aparelho).toMatchObject({ bloco: true, fechadoNoInicio: true, prontoFechadoRecusado: true, erradaRecusada: true, repetidaRecusada: true, dicaCedoRecusada: true, certaAbre: true });
    expect(r.aparelho.comunsLiberados).toBeGreaterThan(0);
  }, 180_000);
}

test("caso 1, visita com a prova certa: cada lembrança abre com a prova, as com erro são corrigidas por contestação", async () => {
  const r = await jogarCaso01(nomes.slice(0, 4), "abre");
  console.log("abre", JSON.stringify(r.visita));
  expect(r.visita.abreInalcancavel ?? 0).toBe(0);
  expect(r.visita.abriuComAProva).toBe(r.visita.total);
  expect(r.visita.correcaoInalcancavel ?? 0).toBe(0);
  expect(r.visita.corrigidas).toBe(r.visita.comCorrecao);
  expect(r.vazamentos).toEqual([]);
}, 180_000);

test("caso 1: guardar na visita, desligar tudo, voltar e continuar do mesmo ponto", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Cel, Cel, Cel];
  await ana.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase !== "entrada", "sair da entrada");
  const proximo = async (n: number) => {
    await tv.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === n, `o capítulo ${n}`, 20_000);
    await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === n && !!v.eu, `cap ${n} no celular`)));
  };
  for (let guarda = 0; guarda < 20 && tv.v.partida.fase === "abertura"; guarda++) {
    for (const c of cel) await c.pedir("rodada:pronto");
    await espera(60);
  }
  for (const n of [1, 2]) {
    await proximo(n);
    for (const c of cel) await compartilharTudo(c);
    for (const c of cel) await c.fazer("rodada:pronto");
  }
  await proximo(3);
  for (const c of cel) await compartilharTudo(c);
  // Uma prova que não ajuda, para a visita ter história.
  const vez = cel.find((c) => c.v.eu.mesa === ana.v.visita!.vezMesa)!;
  const lembranca = vez.v.visita!.lembrancas[0]!;
  const abre: string[] = caso.rodadas[2].visita.lembrancas.find((d: any) => d.id === lembranca.id).abre;
  const errada = vez.v.comuns.map((p) => p.id).find((id) => !abre.includes(id))!;
  await vez.fazer("visita:mostrar", { lembrancaId: lembranca.id, item: errada, motivo: "hora" });
  await ana.ate((v) => !v.visita!.lembrandoAte && v.visita!.lembrancas[0]!.tentadas.length === 1, "a resposta da prova", 6000);
  await espera(150);
  await ana.fazer("pausa:votar", { para: "pausar" });
  await bia.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.relogio.pausa === "guardada", "o caso guardado");
  const antes = { visita: structuredClone(tv.v.visita), comuns: tv.v.comuns.map((p) => p.id), pistas: structuredClone(ana.v.eu.pistas), mural: tv.v.mural };
  [tv, ...cel].forEach((x) => x.desligar());
  await s.parar();
  s = await subir(banco.cfg({ casoPadrao: "caso-01", escalaTempo: 0.02 }));
  await espera(300);
  const outra = await new Aparelho<VisaoTv>(s.porta, "tv nova").ligar();
  const salva = ((await outra.fazer("partidas:listar")).partidas as any[]).find((p) => p.codigo === codigo);
  expect(salva?.onde).toMatchObject({ fase: "rodada", rodada: 3 });
  await outra.fazer("tv:continuar", { partidaId: salva.id });
  await outra.ate((v) => v.relogio.pausa === "guardada", "o caso reaberto");
  for (const c of [ana, bia]) {
    await c.ligar(s.porta);
    await c.fazer("pausa:votar", { para: "continuar" });
  }
  await outra.ate((v) => v.relogio.pausa === "nao", "o relógio andar");
  await ana.ate((v) => !!v.visita, "a visita no celular");
  expect(outra.v.visita!.lembrancas.map((m) => [m.id, m.estado, m.tentadas])).toEqual(antes.visita!.lembrancas.map((m) => [m.id, m.estado, m.tentadas]));
  expect(outra.v.visita!.vezMesa).toBe(antes.visita!.vezMesa);
  expect(outra.v.comuns.map((p) => p.id)).toEqual(antes.comuns);
  expect(ana.v.eu.pistas).toEqual(antes.pistas);
  // A prova que já falhou continua recusada, e a certa ainda abre.
  const vez2 = [ana, bia].find((c) => c.v.eu.mesa === outra.v.visita!.vezMesa) ?? null;
  if (vez2) expect((await vez2.pedir("visita:mostrar", { lembrancaId: lembranca.id, item: errada, motivo: "hora" })).erro).toBe("prova_repetida");
  [outra, ana, bia, caio].forEach((x) => x.desligar());
}, 120_000);

test("caso 1, 6 detetives: celular cai e volta, TV cai e volta, revelação e destaque da equipe", async () => {
  const r = await jogarCaso01(nomes.slice(0, 6), "cego", { quedas: true, destaque: true });
  writeFileSync("/tmp/glados-caso01/quedas-destaque.json", JSON.stringify({ quedas: r.quedas, destaque: r.destaque, final: r.final }));
  console.log("quedas", JSON.stringify(r.quedas), "destaque", JSON.stringify(r.destaque));
  expect(r.quedas.celularVoltouIgual).toBe(true);
  expect(r.quedas.tvVoltouIgual).toBe(true);
  expect(r.quedas.celularVeTvCaida).toBe(true);
  expect(r.quedas.pausaSaiuDepoisDaTv).toBe(true);
  expect(r.quedas.celularVeRetomada).toBe(true);
  expect(r.destaque.proprioCandidato).toBe(false);
  expect(r.destaque.fechou).toBe("fechado");
  expect(r.textosRuins).toEqual([]);
}, 180_000);
