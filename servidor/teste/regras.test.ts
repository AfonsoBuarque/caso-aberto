// O que o servidor recusa e as regras do mural.
import { afterAll, beforeAll, expect, test } from "vitest";
import type { VisaoCelular } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, ateRodada1, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("regras");
  s = await subir(banco.cfg({ escalaTempo: 0.03 }));
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

test("entrada: apelidos, iniciais, mínimo de 3, anfitrião e porta fechada", async () => {
  const { tv, cel, codigo } = await abrirSala(s, ["Ana", "Bia"]);
  const novo = await new Aparelho<VisaoCelular>(s.porta, "novo").ligar();
  const tentar = async (apelido: string, c = codigo) => (await novo.pedir("sala:entrar", { codigo: c, apelido, avatar: "x" })).erro;
  expect(await tentar("Zé", "QQQQ")).toBe("sala_nao_existe");
  expect(await tentar("ana")).toBe("apelido_repetido");
  expect(await tentar("Anita")).toBe("iniciais_repetidas"); // AN e AN
  expect(await tentar("!!")).toBe("apelido_sem_letra");
  expect((await cel[0]!.pedir("sala:comecar")).erro).toBe("poucos_detetives");
  expect((await novo.pedir("sala:entrar", { codigo } as any)).erro).toBe("formato");
  expect(await tentar("Ana Paula")).toBeUndefined(); // AN e AP
  await tv.ate((v) => v.mesas.length === 3, "a terceira mesa");
  expect(tv.v.mesas.map((m) => m.iniciais)).toEqual(["AN", "B", "AP"]);
  expect((await cel[1]!.pedir("sala:comecar")).erro).toBe("so_anfitriao");
  expect((await cel[1]!.pedir("rodada:pronto")).erro).toBe("fase_errada");
  expect((await cel[1]!.pedir("mural:posicoes", { cartoes: [] })).erro).toBe("so_tv");
  await cel[0]!.fazer("sala:comecar");
  const tarde = await new Aparelho<VisaoCelular>(s.porta, "tarde").ligar();
  expect((await tarde.pedir("sala:entrar", { codigo, apelido: "Zeca", avatar: "x" })).erro).toBe("entrada_fechada");
  [tv, ...cel, novo, tarde].forEach((x) => x.desligar());
});

test("mural: pista dos outros, limites, desfazer com dois detetives e linhas que somem", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  const [ana, bia, caio] = cel as [any, any, any];
  const daBia = bia.v.eu.pistas[0].id;
  // Pista que não é sua: mesma recusa que uma pista que não existe
  expect((await ana.pedir("mural:prender", { item: daBia })).erro).toBe("item_indisponivel");
  expect((await ana.pedir("mural:prender", { item: "constructor" })).erro).toBe("item_indisponivel");
  expect((await ana.pedir("evidencia:compartilhar", { evidenciaId: daBia })).erro).toBe("pista_nao_e_sua");
  await bia.fazer("evidencia:compartilhar", { evidenciaId: daBia });
  expect((await bia.pedir("evidencia:compartilhar", { evidenciaId: daBia })).erro).toBe("ja_compartilhada");
  const x = await ana.fazer("mural:prender", { item: daBia }); // agora está no Arquivo
  const y = await bia.fazer("mural:prender", { item: "E01" });
  const l = await ana.fazer("mural:ligar", { cartaoA: y.cartaoId, cartaoB: x.cartaoId, etiqueta: "mesma_pessoa" });
  expect((await bia.pedir("mural:ligar", { cartaoA: x.cartaoId, cartaoB: y.cartaoId, etiqueta: "mesma_pessoa" })).erro).toBe("ligacao_repetida");
  expect((await bia.pedir("mural:ligar", { cartaoA: x.cartaoId, cartaoB: x.cartaoId, etiqueta: "nao_bate" })).erro).toBe("ligacao_invalida");

  // O de outro: um pede, outro confirma
  const p = await caio.fazer("mural:desfazer", { alvo: "ligacao", id: l.ligacaoId });
  expect(p.desfeito).toBe(false);
  expect((await caio.pedir("mural:confirmar", { pedidoId: p.pedidoId })).erro).toBe("mesmo_detetive");
  await bia.fazer("mural:confirmar", { pedidoId: p.pedidoId });
  await tv.ate((v) => !v.mural.ligacoes.length && !v.mural.pedidos.length, "a linha sair");

  // O próprio cartão sai na hora e leva as linhas e os pedidos sobre elas
  const l2 = await caio.fazer("mural:ligar", { cartaoA: x.cartaoId, cartaoB: y.cartaoId, etiqueta: "nao_bate" });
  await bia.fazer("mural:desfazer", { alvo: "ligacao", id: l2.ligacaoId });
  expect((await ana.fazer("mural:desfazer", { alvo: "cartao", id: x.cartaoId })).desfeito).toBe(true);
  await tv.ate((v) => v.mural.cartoes.length === 1 && !v.mural.ligacoes.length && !v.mural.pedidos.length, "tudo sair junto");
  expect(tv.v.arquivo.pistas.map((k) => k.id)).toEqual([daBia]); // continua no Arquivo

  // Cheio com 12: aqui só há 11 pistas, então basta prender todas
  for (const c of cel) for (const k of c.v.eu.pistas) await c.pedir("mural:prender", { item: k.id });
  for (const item of ["E02", "E03"]) await ana.fazer("mural:prender", { item });
  await tv.ate((v) => v.mural.cartoes.length === 11, "as 11 pistas");
  expect(new Set(tv.v.mural.cartoes.map((k) => `${k.x},${k.y}`)).size).toBe(11);
  const ids = tv.v.mural.cartoes.map((k) => k.id);
  for (let i = 0; i < 16; i++) await ana.fazer("mural:ligar", { cartaoA: ids[i % 10]!, cartaoB: ids[(i % 10) + 1]!, etiqueta: i < 10 ? "nao_bate" : "mesmo_lugar" });
  expect((await ana.pedir("mural:ligar", { cartaoA: ids[0]!, cartaoB: ids[5]!, etiqueta: "nao_bate" })).erro).toBe("linhas_cheias");
  [tv, ...cel].forEach((x) => x.desligar());
});

test("sem ninguém tocar em nada, o relógio leva a partida até o fim", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio"]);
  await ateRodada1(tv, cel);
  await tv.ate((v) => v.partida.fase === "revelacao", "a revelação", 15_000);
  expect(tv.avisos.some((a) => a.tipo === "falta_1_min")).toBe(true);
  expect(tv.v.revelacao!.casoResolvido).toBe(false);
  expect(tv.v.revelacao!.pontuacao.some((p) => p.vencedor)).toBe(false);
  // Os números das jogadas não têm buraco nem repetição
  const seqs = [...new Set(tv.recebido.filter((m) => m.evento === "estado").map((m) => JSON.parse(m.texto).seq))];
  expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
  [tv, ...cel].forEach((x) => x.desligar());
});
