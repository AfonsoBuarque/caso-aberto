// QA da GLaDOS (21/12/2026): partida de ponta a ponta até o voto do destaque, no caso de teste (teste-00).
// Cada arquivo de teste cria e apaga o próprio banco (teste_*); o banco das partidas de verdade não é tocado.
// Escala 0.02: 90 s do destaque viram 1,8 s; acusação 2,4 s; revelação 1,2 s; capítulo 6 s; "sem sinal" 2,4 s.
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { DESTAQUE, PROMOCAO, type VisaoCelular, type VisaoTv } from "@caso-aberto/compartilhado";
import { esquema as t } from "../src/db/index.ts";
import { abrirSala, Aparelho, bancoDeTeste, espera, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
const cfg = () => banco.cfg({ escalaTempo: 0.02 });
beforeAll(async () => {
  banco = await bancoDeTeste("glados_destaque");
  s = await subir(cfg());
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

const CERTA = { suspeito: "S2", arma: "A3", local: "L1" };
const ERRADA = { suspeito: "S1", arma: "A1", local: "L2" };
const PROVA = "E01"; // comum e listada em revelacao.provas
type Cel = Aparelho<VisaoCelular>;
type Tv = Aparelho<VisaoTv>;

const compartilharTudo = async (c: Cel) => {
  for (const p of c.v.eu.pistas) if (!p.compartilhada) await c.fazer("evidencia:compartilhar", { evidenciaId: p.id });
};

/** Começa, todos compartilham e tocam em "Pronto" (menos `parados`) e chega à acusação. */
async function ateAcusacao(tv: Tv, cel: Cel[], parados: Cel[] = []) {
  await cel[0]!.fazer("sala:comecar");
  await tv.ate((v) => v.partida.fase === "rodada", "o capítulo 1");
  for (const c of cel) {
    if (parados.includes(c)) continue;
    await compartilharTudo(c);
    await c.fazer("rodada:pronto");
  }
  await tv.ate((v) => v.partida.fase === "acusacao", "a acusação", 15_000);
  await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "acusacao", "a acusação no celular")));
}

/** Marca e lacra em sequência (a ordem do servidor é a ordem desta lista). */
async function acusar(lista: Array<[Cel, typeof CERTA, string[]]>) {
  for (const [c, resp, provas] of lista) await c.fazer("acusacao:marcar", { ...resp, provas });
  for (const [c] of lista) await c.fazer("acusacao:confirmar");
}

const mesasDo = (cel: Cel[], nomes: string[]) => nomes.map((n) => cel.find((c) => c.nome === n)!.v.eu.mesa);

/** Procura texto proibido em tudo o que o aparelho recebeu antes da primeira mensagem da fase `fase`. */
function vazou(ap: Aparelho<any>, fase: string, proibidos: Array<string | RegExp>) {
  const i = ap.recebido.findIndex((m) => m.fase === fase);
  const antes = i < 0 ? ap.recebido : ap.recebido.slice(0, i);
  const achados: string[] = [];
  for (const m of antes) for (const x of proibidos) if (typeof x === "string" ? m.texto.includes(x) : x.test(m.texto)) achados.push(`${ap.nome}:${m.evento}:${String(x)}`);
  return achados;
}

test("0. constantes da regra: 12 s, 3 votantes, 2 votos, 90 s", () => {
  expect(PROMOCAO.janelaS).toBe(12);
  expect(DESTAQUE).toEqual({ minVotantes: 3, minVotos: 2, fechaS: 90 });
});

test("1. ponta a ponta com 6 detetives: promovidos, voto secreto e definitivo, maioria liga os 90 s, empate no placar", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda", "Eva", "Fe"]);
  const [ana, bia, caio, duda, eva, fe] = cel as [Cel, Cel, Cel, Cel, Cel, Cel];

  // Voto fora de hora é recusado em cada fase anterior.
  expect((await ana.pedir("destaque:votar", { mesa: 2 })).erro).toBe("fase_errada"); // entrada
  await ateAcusacao(tv, cel, [fe]); // a Fe nunca toca em "Pronto": não jogou o capítulo
  expect((await ana.pedir("destaque:votar", { mesa: 2 })).erro).toBe("fase_errada"); // acusação

  // Acusações: Duda erra; Caio acerta sem prova; Fe nem lacra. Ana, Bia e Eva acertam com prova.
  await acusar([
    [duda, ERRADA, [PROVA]],
    [caio, CERTA, []],
    [ana, CERTA, [PROVA]],
    [bia, CERTA, [PROVA]],
    [eva, CERTA, [PROVA]],
  ]);
  const rev = await tv.ate((v) => v.partida.fase === "revelacao", "a revelação", 15_000);
  expect((await ana.pedir("destaque:votar", { mesa: 2 })).erro).toBe("fase_errada"); // revelação
  expect(rev.revelacao!.final).toBe("resolvido");
  expect(rev.destaque).toBeNull(); // a votação ainda não abriu
  expect(rev.revelacao!.promovidos.map((p) => p.apelido)).toEqual(["Ana", "Bia", "Eva"]); // Caio sem prova e Duda errada ficam fora
  expect(rev.revelacao!.promovidos.map((p) => p.ordem)).toEqual([3, 4, 5]);

  const d0 = await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 10_000);
  // Quem vota e quem recebe: a Fe vota (presente) mas não recebe (nada jogou); ninguém vê a própria mesa.
  expect(d0.destaque).toEqual({ estado: "votando", votantes: [1, 2, 3, 4, 5, 6].map((mesa) => ({ mesa, registrado: false })), fechaEm: null, mesas: [] });
  const m = Object.fromEntries(cel.map((c) => [c.nome, c.v.eu.mesa]));
  await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "destaque" && !!v.eu.destaque, "o destaque no celular")));
  expect(ana.v.eu.destaque).toEqual({ candidatos: [m.Bia, m.Caio, m.Duda, m.Eva].sort(), registrado: false });
  expect(fe.v.eu.destaque!.candidatos).toEqual([1, 2, 3, 4, 5]);

  // Pedidos inválidos
  expect((await ana.pedir("destaque:votar", { mesa: m.Ana! })).erro).toBe("voto_em_si");
  expect((await ana.pedir("destaque:votar", { mesa: m.Fe! })).erro).toBe("nao_pode_receber");
  expect((await ana.pedir("destaque:votar", { mesa: 99 })).erro).toBe("nao_pode_receber");
  expect((await ana.pedir("destaque:votar", { mesa: 0 as any })).ok).toBe(false);
  expect((await ana.pedir("destaque:votar", { mesa: "x" as any })).ok).toBe(false);
  expect((await ana.pedir("rodada:pronto")).erro).toBe("fase_errada");
  expect((await ana.pedir("acusacao:confirmar")).ok).toBe(false);

  // Votos: Bia 3 (Ana, Caio, Eva), Ana 1 (Bia), Duda se abstém.
  await ana.fazer("destaque:votar", { mesa: m.Bia! });
  await bia.fazer("destaque:votar", { mesa: m.Ana! });
  await caio.fazer("destaque:votar", { mesa: m.Bia! });
  await tv.ate((v) => v.destaque!.votantes.filter((x) => x.registrado).length === 3, "3 votos");
  expect(tv.v.destaque!.fechaEm).toBeNull(); // 3 de 6 não é mais da metade
  // Definitivo: trocar o voto, repetir e votar depois de abster são recusados.
  expect((await ana.pedir("destaque:votar", { mesa: m.Caio! })).erro).toBe("voto_registrado");
  expect((await ana.pedir("destaque:votar", { mesa: null })).erro).toBe("voto_registrado");
  const t0 = Date.now();
  await duda.fazer("destaque:votar", { mesa: null }); // 4º registro (abstenção) = mais da metade
  expect((await duda.pedir("destaque:votar", { mesa: m.Bia! })).erro).toBe("voto_registrado");
  const v4 = await tv.ate((v) => v.destaque!.fechaEm !== null, "o relógio dos 90 s");
  const fechaEm = v4.destaque!.fechaEm!;
  expect(fechaEm - t0).toBeGreaterThan(1400);
  expect(fechaEm - t0).toBeLessThan(2300);
  // Contagem nunca aparece: a TV só sabe quem registrou, e igual para voto e abstenção.
  expect(Object.keys(v4.destaque!).sort()).toEqual(["estado", "fechaEm", "mesas", "votantes"]);
  expect(v4.destaque!.mesas).toEqual([]);
  expect(v4.destaque!.votantes.every((x) => Object.keys(x).sort().join() === "mesa,registrado")).toBe(true);
  // O voto da Eva depois da maioria vale e não mexe no relógio.
  await eva.fazer("destaque:votar", { mesa: m.Bia! });
  await tv.ate((v) => v.destaque!.votantes.filter((x) => x.registrado).length === 5, "5 votos");
  expect(tv.v.destaque!.fechaEm).toBe(fechaEm);
  expect(tv.v.partida.fase).toBe("destaque"); // a Fe não votou: espera o relógio
  const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim pelo relógio", 6000);
  const durou = Date.now() - t0;
  expect(durou).toBeGreaterThan(1500);
  expect(durou).toBeLessThan(3000);
  expect(fim.destaque).toMatchObject({ estado: "fechado", mesas: [m.Bia] });
  expect(fim.destaque!.votantes.find((x) => x.mesa === m.Fe)!.registrado).toBe(false);
  expect((await fe.pedir("destaque:votar", { mesa: m.Bia! })).erro).toBe("fase_errada"); // fechou
  await Promise.all(cel.map((c) => c.ate((v) => v.partida.fase === "encerrada", "o fim no celular")));
  expect(ana.v.eu.destaque!.registrado).toBe(true);
  expect(fe.v.eu.destaque!.registrado).toBe(false);

  // TV e todos os celulares veem o mesmo bloco de destaque.
  for (const c of cel) expect(c.v.destaque).toEqual(tv.v.destaque);

  // Vazamentos: nada de promoção, ordem ou "primeiro" antes da revelação; nada de voto em quem, nunca.
  const antesDaRevelacao = ['"promovidos"', '"ordem"', '"acertaram"', "confirmadaEm", "pistasGuardadas", '"solucao"', /primeir/i];
  for (const ap of [tv, ...cel]) expect(vazou(ap, "revelacao", antesDaRevelacao), `${ap.nome} antes da revelação`).toEqual([]);
  for (const ap of [tv, ...cel]) {
    for (const x of ap.recebido) for (const k of ['"alvo', '"eleitor', '"votos"', "contagem", "totalVotos"]) expect(x.texto, `${ap.nome} ${x.evento}`).not.toContain(k);
    // Antes do destaque, o campo é nulo.
    for (const x of ap.recebido.filter((r) => r.evento === "estado" && r.fase !== "destaque" && r.fase !== "encerrada")) expect(JSON.parse(x.texto).destaque).toBeNull();
  }
  // O aviso de voto é igual para voto e abstenção: só tipo e mesa.
  const avisos = tv.avisos.filter((a) => a.tipo === "destaque_votou");
  expect(avisos.length).toBe(5);
  for (const a of avisos) expect(Object.keys(a).sort()).toEqual(["mesa", "seq", "tipo"]);
  [tv, ...cel].forEach((x) => x.desligar());
}, 60_000);

test("2. três detetives: abre, ninguém disparou (1 voto cada, abstenção), fecha logo quando todos votam", async () => {
  const { tv, cel } = await abrirSala(s, ["Gil", "Hugo", "Iris"]);
  const [gil, hugo, iris] = cel as [Cel, Cel, Cel];
  await ateAcusacao(tv, cel);
  await acusar([[gil, CERTA, [PROVA]], [hugo, CERTA, [PROVA]], [iris, CERTA, [PROVA]]]);
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque (3 presentes)", 15_000);
  await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
  const [g, h, i] = [gil, hugo, iris].map((c) => c.v.eu.mesa) as [number, number, number];
  expect(gil.v.eu.destaque!.candidatos).toEqual([h, i].sort());
  const t0 = Date.now();
  await gil.fazer("destaque:votar", { mesa: h });
  await hugo.fazer("destaque:votar", { mesa: i });
  expect(tv.v.partida.fase).toBe("destaque");
  await iris.fazer("destaque:votar", { mesa: null }); // 1 voto cada, uma abstenção: ninguém chega a 2
  const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 6000);
  expect(Date.now() - t0).toBeLessThan(1500); // todos votaram: não espera os 90 s
  expect(fim.destaque).toMatchObject({ estado: "fechado", mesas: [] });
  expect(fim.destaque!.votantes).toEqual([g, h, i].sort().map((mesa) => ({ mesa, registrado: true })));
  void g;
  [tv, ...cel].forEach((x) => x.desligar());
}, 40_000);

test("3. empate 2 a 2 divide; 2 votos bastam; todos se abstêm é ninguém disparou", async () => {
  // Empate: Ana e Bia com 2 votos cada.
  {
    const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda"]);
    const [ana, bia, caio, duda] = cel as [Cel, Cel, Cel, Cel];
    await ateAcusacao(tv, cel);
    await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
    await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
    await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
    await ana.fazer("destaque:votar", { mesa: bia.v.eu.mesa });
    await bia.fazer("destaque:votar", { mesa: ana.v.eu.mesa });
    await caio.fazer("destaque:votar", { mesa: bia.v.eu.mesa });
    await duda.fazer("destaque:votar", { mesa: ana.v.eu.mesa });
    const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 6000);
    expect(fim.destaque!.mesas).toEqual([ana.v.eu.mesa, bia.v.eu.mesa].sort());
    [tv, ...cel].forEach((x) => x.desligar());
  }
  // Limiar: exatamente 2 votos em uma pessoa, o resto abstém.
  {
    const { tv, cel } = await abrirSala(s, ["Eva", "Fred", "Gil", "Hugo"]);
    const [eva, fred, gil, hugo] = cel as [Cel, Cel, Cel, Cel];
    await ateAcusacao(tv, cel);
    await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
    await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
    await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
    await eva.fazer("destaque:votar", { mesa: fred.v.eu.mesa });
    await gil.fazer("destaque:votar", { mesa: fred.v.eu.mesa });
    await fred.fazer("destaque:votar", { mesa: null });
    await hugo.fazer("destaque:votar", { mesa: null });
    const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 6000);
    expect(fim.destaque!.mesas).toEqual([fred.v.eu.mesa]);
    [tv, ...cel].forEach((x) => x.desligar());
  }
  // Todos se abstêm.
  {
    const { tv, cel } = await abrirSala(s, ["Iris", "Jo", "Kai"]);
    await ateAcusacao(tv, cel);
    await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
    await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
    for (const c of cel) await c.fazer("destaque:votar", { mesa: null });
    const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 6000);
    expect(fim.destaque).toMatchObject({ estado: "fechado", mesas: [] });
    [tv, ...cel].forEach((x) => x.desligar());
  }
}, 60_000);

test("4. menos da metade votou: nada fecha, mesmo passando dos 90 s; o 3º voto de 5 liga o relógio", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda", "Eva"]);
  const [ana, bia, caio] = cel as [Cel, Cel, Cel, Cel, Cel];
  await ateAcusacao(tv, cel);
  await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
  await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
  await ana.fazer("destaque:votar", { mesa: bia.v.eu.mesa });
  await bia.fazer("destaque:votar", { mesa: ana.v.eu.mesa });
  await espera(3500); // o dobro dos 90 s na escala
  expect(tv.v.partida.fase).toBe("destaque");
  expect(tv.v.destaque!.fechaEm).toBeNull();
  const t0 = Date.now();
  await caio.fazer("destaque:votar", { mesa: bia.v.eu.mesa }); // 3 de 5
  await tv.ate((v) => v.destaque!.fechaEm !== null, "os 90 s");
  const fim = await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 6000);
  expect(Date.now() - t0).toBeGreaterThan(1500);
  expect(fim.destaque!.mesas).toEqual([bia.v.eu.mesa]); // Bia 2 votos
  [tv, ...cel].forEach((x) => x.desligar());
}, 40_000);

test("5. votos ao mesmo tempo: um único fechamento, uma única fase de destaque, voto duplo recusado", async () => {
  const { tv, cel } = await abrirSala(s, ["Lia", "Mel", "Nil", "Oto"]);
  const [lia, mel, nil, oto] = cel as [Cel, Cel, Cel, Cel];
  await ateAcusacao(tv, cel);
  await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
  await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
  // A Lia manda dois votos juntos (ids diferentes) para pessoas diferentes.
  const duplo = await Promise.all([lia.pedir("destaque:votar", { mesa: mel.v.eu.mesa }), lia.pedir("destaque:votar", { mesa: nil.v.eu.mesa })]);
  expect(duplo.filter((r) => r.ok).length).toBe(1);
  expect(duplo.find((r) => !r.ok)!.erro).toBe("voto_registrado");
  // O mesmo pedido reenviado com o mesmo idCliente não é erro.
  const r1 = await mel.pedir("destaque:votar", { mesa: lia.v.eu.mesa }, 900);
  const r2 = await mel.pedir("destaque:votar", { mesa: lia.v.eu.mesa }, 900);
  expect([r1.ok, r2.ok]).toEqual([true, true]);
  // Os dois últimos votam juntos.
  await Promise.all([nil.pedir("destaque:votar", { mesa: lia.v.eu.mesa }), oto.pedir("destaque:votar", { mesa: lia.v.eu.mesa })]);
  await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 6000);
  const [p] = await s.db.select().from(t.partida).where(eq(t.partida.codigo, tv.v.partida.codigo));
  const rodadas = await s.db.select().from(t.rodada).where(eq(t.rodada.partidaId, p!.id));
  expect(rodadas.filter((r) => r.fase === "destaque").length).toBe(1);
  expect(rodadas.filter((r) => r.fase === "destaque")[0]!.motivoFim).toBe("todos_votaram");
  const votos = await s.db.select().from(t.destaqueVoto).where(eq(t.destaqueVoto.partidaId, p!.id));
  expect(votos.length).toBe(4); // um por detetive
  expect(tv.v.destaque!.mesas).toEqual([lia.v.eu.mesa]);
  [tv, ...cel].forEach((x) => x.desligar());
}, 40_000);

test("6. final sem caso resolvido e resolvido com menos de 3 presentes: não há votação", async () => {
  // Final "nenhum": 1 de 3 acertou. (Final parcial de verdade só existirá com a pasta de revisão.)
  {
    const { tv, cel } = await abrirSala(s, ["Pi", "Qu", "Re"]);
    await ateAcusacao(tv, cel);
    await acusar([[cel[0]!, CERTA, [PROVA]], [cel[1]!, ERRADA, [PROVA]], [cel[2]!, ERRADA, [PROVA]]]);
    await tv.ate((v) => v.partida.fase === "encerrada", "o fim", 15_000);
    expect(tv.v.revelacao!.final).toBe("nenhum");
    expect(tv.v.revelacao!.promovidos).toEqual([]);
    expect(tv.v.destaque).toBeNull();
    expect(cel[0]!.v.eu.destaque).toBeNull();
    expect(tv.recebido.some((m) => m.fase === "destaque")).toBe(false);
    expect((await cel[0]!.pedir("destaque:votar", { mesa: cel[1]!.v.eu.mesa })).erro).toBe("fase_errada");
    [tv, ...cel].forEach((x) => x.desligar());
  }
  // Resolvido, mas dois saem: sobram 2 presentes.
  {
    const { tv, cel } = await abrirSala(s, ["Si", "Te", "Ul", "Vi"]);
    const [si, te, ul, vi] = cel as [Cel, Cel, Cel, Cel];
    await ateAcusacao(tv, cel);
    await acusar([[si, CERTA, [PROVA]], [te, CERTA, [PROVA]], [ul, CERTA, [PROVA]], [vi, CERTA, [PROVA]]]);
    ul.desligar();
    vi.desligar();
    await tv.ate((v) => v.partida.fase === "destaque" || v.partida.fase === "encerrada", "o destaque ou o fim", 15_000);
    expect(tv.v.revelacao!.final).toBe("resolvido");
    expect(tv.v.revelacao!.promovidos.length).toBe(4);
    // G2 (corrigido pela Cortana, 21/12/2026): a revelação (1,2 s aqui) é mais curta que os 2,4 s de "sem sinal",
    // então a votação pode abrir contando quem acabou de sair. Vencida a espera, com menos de 3 presentes e
    // nenhum voto, ela fecha sem votação: as telas não mostram votação nenhuma.
    await tv.ate((v) => v.partida.fase === "encerrada", "o fim sem votação", 6000);
    expect(tv.v.destaque).toBeNull();
    expect(si.v.eu.destaque).toBeNull();
    expect((await si.pedir("destaque:votar", { mesa: te.v.eu.mesa })).erro).toBe("fase_errada");
    [tv, si, te].forEach((x) => x.desligar());
  }
}, 60_000);

test("7. três detetives, um sai logo no início da acusação: abre com 3? e quem volta durante a votação vota", async () => {
  const { tv, cel } = await abrirSala(s, ["Wal", "Xis", "Yan", "Zé"]);
  const [wal, xis, yan, ze] = cel as [Cel, Cel, Cel, Cel];
  await ateAcusacao(tv, cel);
  ze.desligar(); // cai antes de lacrar
  await acusar([[wal, CERTA, [PROVA]], [xis, CERTA, [PROVA]], [yan, CERTA, [PROVA]]]);
  // Resolvido: 3 de 4 acertam. O Zé não lacrou; ele deixa de contar depois de 2,4 s sem sinal.
  await tv.ate((v) => v.partida.fase === "destaque" || v.partida.fase === "encerrada", "o destaque ou o fim", 15_000);
  console.log("[glados] 3 de 4 presentes no fim: fase =", tv.v.partida.fase, "votantes =", JSON.stringify(tv.v.destaque?.votantes));
  if (tv.v.partida.fase === "destaque") {
    await ze.ligar(s.porta);
    await ze.ate((v) => v.partida.fase === "destaque" && !!v.eu.destaque, "o Zé de volta");
    expect(ze.v.eu.destaque!.candidatos).toEqual([1, 2, 3]); // ele não jogou o capítulo e não lacrou: pode votar, e os 3 podem receber
    await ze.fazer("destaque:votar", { mesa: wal.v.eu.mesa });
    await wal.fazer("destaque:votar", { mesa: ze.v.eu.mesa }).catch((e) => console.log("[glados] voto no Zé:", String(e)));
  }
  [tv, ...cel].forEach((x) => x.desligar());
}, 40_000);

test("8. caso guardado no meio da votação, servidor reiniciado, voto continua gravado e definitivo", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda"]);
  const [ana, bia, caio, duda] = cel as [Cel, Cel, Cel, Cel];
  await ateAcusacao(tv, cel);
  await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
  await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
  const [mA, mB] = [ana.v.eu.mesa, bia.v.eu.mesa];
  await ana.fazer("destaque:votar", { mesa: mB });
  await bia.fazer("destaque:votar", { mesa: mA });
  // Guardar com metade (2 de 4).
  await ana.fazer("pausa:votar", { para: "pausar" });
  await bia.fazer("pausa:votar", { para: "pausar" });
  await tv.ate((v) => v.relogio.pausa === "guardada", "o caso guardado");
  expect(tv.v.partida.fase).toBe("destaque");
  // Votar com o caso guardado: a pausa não bloqueia o voto? (e a maioria liga um relógio parado)
  const rCaio = await caio.pedir("destaque:votar", { mesa: mB });
  console.log("[glados] voto com o caso guardado:", JSON.stringify(rCaio));
  await espera(2600); // mais que os 90 s na escala
  expect(tv.v.partida.fase).toBe("destaque"); // parado: não fecha
  expect(tv.v.destaque!.fechaEm).toBeNull();
  const antes = structuredClone(tv.v.destaque);

  // Desliga tudo e sobe de novo, no mesmo banco.
  [tv, ...cel].forEach((x) => x.desligar());
  await s.parar();
  s = await subir(cfg());
  await espera(300);
  const tv2 = await new Aparelho<VisaoTv>(s.porta, "tv nova").ligar();
  const { partidas } = await tv2.fazer("partidas:listar");
  const salva = partidas.find((p: { codigo: string }) => p.codigo === codigo)!;
  console.log("[glados] partida salva na lista:", JSON.stringify(salva.onde));
  await tv2.fazer("tv:continuar", { partidaId: salva.id });
  await tv2.ate((v) => v.partida.fase === "destaque", "o destaque de volta");
  expect(tv2.v.relogio.pausa).toBe("guardada");
  expect(tv2.v.destaque!.estado).toBe("votando");
  expect(tv2.v.destaque!.votantes.filter((x) => x.registrado).map((x) => x.mesa).sort()).toEqual(antes!.votantes.filter((x) => x.registrado).map((x) => x.mesa).sort());
  await ana.ligar(s.porta);
  await ana.ate((v) => !!v.eu.destaque, "a Ana de volta");
  expect(ana.v.eu.destaque!.registrado).toBe(true);
  expect((await ana.pedir("destaque:votar", { mesa: caio.v.eu.mesa })).erro).toBe("voto_registrado"); // continua definitivo
  await bia.ligar(s.porta);
  await duda.ligar(s.porta);
  await duda.ate((v) => !!v.eu.destaque, "o Duda de volta");
  // Retomar: mais da metade de quem tem sinal (3 de 3 ligados, o Caio não voltou).
  await ana.fazer("pausa:votar", { para: "continuar" });
  await bia.fazer("pausa:votar", { para: "continuar" });
  await tv2.ate((v) => v.relogio.pausa === "nao", "o relógio andar");
  const t0 = Date.now();
  expect(tv2.v.partida.fase).toBe("destaque");
  const fim = await tv2.ate((v) => v.partida.fase === "encerrada", "o fim depois de continuar", 8000);
  console.log("[glados] fechou", Date.now() - t0, "ms depois de continuar; mesas =", JSON.stringify(fim.destaque!.mesas), "votantes =", JSON.stringify(fim.destaque!.votantes));
  expect(fim.destaque!.estado).toBe("fechado");
  [tv2, ana, bia, duda].forEach((x) => x.desligar());
}, 60_000);

test("9. servidor reinicia no meio da votação sem ninguém ter guardado", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  const [ana, bia, caio] = cel as [Cel, Cel, Cel];
  await ateAcusacao(tv, cel);
  await acusar(cel.map((c) => [c, CERTA, [PROVA]] as [Cel, typeof CERTA, string[]]));
  await tv.ate((v) => v.partida.fase === "destaque", "o destaque", 15_000);
  await Promise.all(cel.map((c) => c.ate((v) => !!v.eu.destaque, "o destaque no celular")));
  await ana.fazer("destaque:votar", { mesa: bia.v.eu.mesa });
  await bia.fazer("destaque:votar", { mesa: ana.v.eu.mesa }); // 2 de 3: relógio dos 90 s ligado
  await tv.ate((v) => v.destaque!.fechaEm !== null, "o relógio dos 90 s");
  const faltava = tv.v.destaque!.fechaEm! - Date.now();
  [tv, ...cel].forEach((x) => x.desligar());
  await s.parar();
  await espera(400);
  s = await subir(cfg());
  const tv2 = await new Aparelho<VisaoTv>(s.porta, "tv nova").ligar();
  const { partidas } = await tv2.fazer("partidas:listar");
  const salva = partidas.find((p: { codigo: string }) => p.codigo === codigo)!;
  console.log("[glados] sem guardar, faltavam", faltava, "ms; depois do reinício a lista diz:", JSON.stringify(salva.onde));
  await tv2.fazer("tv:continuar", { partidaId: salva.id });
  await tv2.ate((v) => v.partida.fase === "destaque" || v.partida.fase === "encerrada", "a partida de volta");
  console.log("[glados] após tv:continuar: fase", tv2.v.partida.fase, "pausa", tv2.v.relogio.pausa, "fechaEm", tv2.v.destaque?.fechaEm);
  await ana.ligar(s.porta);
  await bia.ligar(s.porta);
  await caio.ligar(s.porta);
  await caio.ate((v) => v.partida.fase === "destaque" || v.partida.fase === "encerrada", "o Caio de volta");
  console.log("[glados] Caio de volta: registrado =", caio.v.eu.destaque?.registrado, "pausa =", caio.v.relogio.pausa);
  if (tv2.v.relogio.pausa !== "nao") {
    for (const c of [ana, bia, caio]) await c.pedir("pausa:votar", { para: "continuar" });
  }
  await tv2.ate((v) => v.relogio.pausa === "nao" || v.partida.fase === "encerrada", "o relógio andar");
  const fim = await tv2.ate((v) => v.partida.fase === "encerrada", "o fim", 8000);
  expect(fim.destaque!.estado).toBe("fechado");
  [tv2, ana, bia, caio].forEach((x) => x.desligar());
}, 60_000);

// ACHADO (GLaDOS, 21/12/2026): na acusação, `mesas[].acusou` vai a TV e a todos os celulares assim que alguém lacra, e a TV
// escreve "acusação lacrada" na plaquinha da mesa. Quem olha a TV vê quem lacrou primeiro, que é justamente o que a promoção
// guarda em segredo até a revelação (regras v3, seção 4: "Só a revelação diz quem foi promovido"). Este teste diz o que DEVERIA
// valer; `test.fails` o mantém verde enquanto o achado existir e avisa quando alguém corrigir.
// Corrigido pela Cortana (21/12/2026): `acusou` só vai às telas depois da acusação e não há mais aviso de lacre.
test("10. ACHADO: a ordem dos lacres não aparece em nenhuma tela antes da revelação", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateAcusacao(tv, cel);
  const [ana, bia, caio] = cel as [Cel, Cel, Cel];
  for (const c of cel) await c.fazer("acusacao:marcar", { ...CERTA, provas: [PROVA] });
  await caio.fazer("acusacao:confirmar"); // o Caio lacra primeiro
  await caio.ate((v) => v.eu.acusacao.confirmada, "o lacre do Caio no celular dele");
  await ana.ate((v) => v.seq >= caio.v.seq, "o estado depois do lacre");
  await tv.ate((v) => v.seq >= caio.v.seq, "o estado depois do lacre na TV");
  expect([...tv.avisos, ...ana.avisos].some((a) => a.tipo === "acusacao_confirmada")).toBe(false);
  const quemViu = (ap: Aparelho<any>) => (ap.v.mesas as Array<{ mesa: number; acusou: boolean }>).filter((m) => m.acusou).map((m) => m.mesa);
  // Desejado: nenhum aparelho sabe, antes da revelação, quem já lacrou.
  expect(quemViu(tv)).toEqual([]);
  expect(quemViu(ana)).toEqual([]);
  await bia.fazer("acusacao:confirmar");
  await ana.fazer("acusacao:confirmar");
  [tv, ...cel].forEach((x) => x.desligar());
}, 30_000);

// Tempo de verdade (escala 1): a janela de 12 s da promoção é medida em segundos reais, não na escala dos outros testes.
test("11. janela de 12 s em tempo real: quem lacra a 11 s entra, quem lacra a 13,5 s não", async () => {
  const real = await subir(banco.cfg({ escalaTempo: 1 }));
  try {
    const { tv, cel } = await abrirSala(real, ["Ana", "Bia", "Caio", "Duda"]);
    const [ana, bia, caio, duda] = cel as [Cel, Cel, Cel, Cel];
    await cel[0]!.fazer("sala:comecar");
    await tv.ate((v) => v.partida.fase === "rodada", "o capítulo 1", 45_000); // a abertura dura 30 s
    for (const c of cel) { await compartilharTudo(c); await c.fazer("rodada:pronto"); }
    await tv.ate((v) => v.partida.fase === "acusacao", "a acusação", 15_000);
    for (const c of cel) await c.fazer("acusacao:marcar", { ...CERTA, provas: [PROVA] });
    const t0 = Date.now();
    await ana.fazer("acusacao:confirmar");
    await espera(9000 - (Date.now() - t0));
    await caio.fazer("acusacao:confirmar"); // ~9 s
    await espera(11000 - (Date.now() - t0));
    await duda.fazer("acusacao:confirmar"); // ~11 s
    await espera(13500 - (Date.now() - t0));
    await bia.fazer("acusacao:confirmar"); // ~13,5 s
    const rev = await tv.ate((v) => v.partida.fase === "revelacao", "a revelação", 10_000);
    expect(rev.revelacao!.acertaram.length).toBe(4);
    expect(rev.revelacao!.promovidos.map((p) => p.apelido)).toEqual(["Ana", "Caio", "Duda"]);
    expect(rev.revelacao!.promovidos.map((p) => p.ordem)).toEqual([1, 2, 3]);
    [tv, ...cel].forEach((x) => x.desligar());
  } finally {
    await real.parar();
  }
}, 150_000);
