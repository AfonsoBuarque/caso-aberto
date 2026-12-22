// Cuidador (regras v3, seção 1): quem fica sem sinal além da espera vira ausente; o grupo escolhe
// quem cuida das pistas dele (mais da metade dos presentes). Quem volta retoma tudo e vê quem compartilhou.
import { afterAll, beforeAll, expect, test } from "vitest";
import { PRESENCA, type VisaoCelular } from "@caso-aberto/compartilhado";
import { abrirSala, Aparelho, ateRodada1, bancoDeTeste, subir, type Servidor } from "./ajuda.ts";

const ESCALA = 0.05; // ausente depois de 6 s
let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: Servidor;
beforeAll(async () => {
  banco = await bancoDeTeste("cuidador");
  s = await subir(banco.cfg({ escalaTempo: ESCALA }));
});
afterAll(async () => {
  await s?.parar();
  await banco?.apagar();
});

test("ausente ganha cuidador por voto, que compartilha em nome dele; ao voltar, o cuidado acaba", async () => {
  const { tv, cel } = await abrirSala(s, ["Ana", "Bia", "Caio", "Duda"]);
  const [ana, bia, caio, duda] = cel as [Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>, Aparelho<VisaoCelular>];
  await ateRodada1(tv, cel);
  expect(tv.v.cuidados).toEqual([]);
  const daDuda = duda.v.eu.pistas.filter((p) => !p.compartilhada).map((p) => p.id);
  expect(daDuda.length).toBeGreaterThan(0);

  // Antes da espera não é ausente.
  duda.desligar();
  expect((await ana.pedir("cuidador:propor", { ausente: 4, cuidador: 1 })).erro).toBe("nao_ausente");
  // Passada a espera, o relógio do servidor manda o estado novo sem ninguém tocar em nada.
  await tv.ate((v) => v.cuidados.length === 1, "a Duda ausente", PRESENCA.esperaSemSinalS * 1000 * ESCALA + 4000);
  expect(tv.v.cuidados).toEqual([{ ausente: 4, cuidador: null, proposta: null }]);

  expect((await ana.pedir("cuidador:propor", { ausente: 4, cuidador: 4 })).erro).toBe("cuidador_invalido");
  expect((await bia.pedir("cuidador:votar", { ausente: 4, quero: true })).erro).toBe("sem_proposta_cuidador");
  await ana.fazer("cuidador:propor", { ausente: 4, cuidador: 1 });
  await tv.ate((v) => v.cuidados[0]?.proposta?.cuidador === 1, "a proposta");
  expect(tv.v.cuidados[0]).toEqual({ ausente: 4, cuidador: null, proposta: { cuidador: 1, mesas: [1], precisa: 2 } });
  expect(tv.avisos.some((a) => a.tipo === "cuidado_mudou")).toBe(true);

  await bia.fazer("cuidador:votar", { ausente: 4 });
  await ana.ate((v) => v.cuidados[0]?.cuidador === 1, "a Ana cuidando");
  expect(ana.v.cuidados[0]!.proposta).toBeNull();
  expect(ana.v.eu.cuido.map((c) => c.mesa)).toEqual([4]);
  expect(ana.v.eu.cuido[0]!.pistas.map((p) => p.id).sort()).toEqual([...daDuda].sort());
  expect(caio.v.eu.cuido).toEqual([]);

  // A Ana compartilha uma pista da Duda; o Caio não pode.
  const pista = daDuda[0]!;
  expect((await caio.pedir("evidencia:compartilhar", { evidenciaId: pista })).erro).toBe("pista_nao_e_sua");
  await ana.fazer("evidencia:compartilhar", { evidenciaId: pista });
  await ana.ate((v) => !!v.eu.cuido[0]?.pistas.find((p) => p.id === pista)?.compartilhada, "a pista no Arquivo");

  // A Duda volta: retoma as pistas e vê que a Ana compartilhou; o cuidado some.
  await duda.ligar(s.porta);
  await duda.ate((v) => v.cuidados.length === 0 && v.eu.pistas.some((p) => p.id === pista && p.compartilhada), "a volta da Duda");
  expect(duda.v.eu.pistas.find((p) => p.id === pista)!.compartilhadaPor).toBe(1);
  expect(duda.v.eu.pistas.filter((p) => p.id !== pista).every((p) => p.compartilhadaPor === undefined)).toBe(true);
  await ana.ate((v) => v.eu.cuido.length === 0, "o fim do cuidado");
  cel.forEach((c) => c.desligar());
  tv.desligar();
});
