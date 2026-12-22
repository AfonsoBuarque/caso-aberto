// ESBOÇO do interrogatório, sem servidor. Tudo aqui é texto de exemplo, inventado para testar a tela; não é de nenhum caso.
// As janelas do mesmo navegador se acertam pelo localStorage. Abrir em /tv/?esboco=interrogatorio e /m/?esboco=interrogatorio&mesa=1.
// ?etapa=respondendo | acabou | semsinal congela um momento para captura.
import { useEffect, useMemo, useState } from "react";
import { INTERROGATORIO, type Depoimento, type NomePedido, type OpcaoPublica, type Pedido, type VisaoInterrogatorio } from "@caso-aberto/compartilhado";
import { DETETIVES } from "./esboco-visita";

export { DETETIVES };
export const CAPITULO_INT = { numero: 6, total: 7, titulo: "O interrogatório" };
export const SUSPEITOS: OpcaoPublica[] = [
  { id: "S1", nome: "Exemplo: Dona Cida" },
  { id: "S2", nome: "Exemplo: Seu Bento" },
  { id: "S3", nome: "Exemplo: Rafa Moura" },
];

const q = (id: string, suspeito: string, pergunta: string, resposta: string) => ({ id, suspeito, pergunta, resposta });
const PERGUNTAS = [
  q("P1", "S1", "Onde a senhora estava quando a luz apagou?", "Na cozinha, lavando as xícaras. Eu nem vi quando apagou, só ouvi o grito."),
  q("P2", "S1", "Quem tinha a chave do portão dos fundos?", "Eu e o rapaz da entrega. Mas ele devolveu a dele no sábado, eu mesma guardei."),
  q("P3", "S1", "Por que a senhora mudou de turno naquela semana?", "Meu neto ficou doente. Pedi para trocar e ninguém se opôs."),
  q("P4", "S2", "O senhor ouviu a discussão no corredor?", "Ouvi vozes, mas achei que era a televisão do vizinho. Eu escuto mal do ouvido esquerdo, faz anos."),
  q("P5", "S2", "O que o senhor foi buscar no carro às nove?", "O guarda-chuva. Estava armando chuva e eu não queria molhar o paletó novo."),
  q("P6", "S2", "Desde quando o senhor conhece a vítima?", "Desde o colégio. Brigamos uma vez por causa de futebol e depois ficamos amigos de novo."),
  q("P7", "S3", "Você mandou mensagem para alguém naquela noite?", "Para a minha irmã, avisando que ia chegar tarde. Ela pode mostrar."),
  q("P8", "S3", "Por que suas botas estavam molhadas?", "Pisei numa poça no estacionamento. Todo mundo que saiu depois das dez pisou."),
  q("P9", "S3", "Quem fechou a janela da sala?", "Não fui eu. Quando eu entrei, ela já estava fechada, e fazia calor."),
];

const RESPOSTA_MS = 9000;
const PRESENTES = DETETIVES.length, MAIORIA_DOS_OUTROS = Math.floor((PRESENTES - 1) / 2) + 1;
type NomeInt = Extract<NomePedido, `pergunta:${string}`>;
export type PedirInterrogatorio = <N extends NomeInt>(nome: N, dados: Omit<Pedido<N>, "idCliente">) => void;
interface Gravada { nome: NomeInt; mesa: number; em: number; dados: { perguntaId?: string; quero?: boolean } }

/** Refaz o interrogatório do começo até `agora`, com as mesmas regras do servidor. */
export function verInterrogatorio(acoes: Gravada[], agora: number): { visao: VisaoInterrogatorio; depoimentos: Depoimento[] } {
  const v: VisaoInterrogatorio = {
    total: INTERROGATORIO.total,
    feitas: 0,
    vezMesa: 1,
    vezSemSinal: null,
    passar: { mesas: [], precisa: MAIORIA_DOS_OUTROS },
    perguntas: PERGUNTAS.map(({ id, suspeito, pergunta }) => ({ id, suspeito, pergunta, feita: false })),
    respondendo: null,
  };
  const depoimentos: Depoimento[] = [];
  const passarVez = () => ((v.vezMesa = (v.vezMesa % PRESENTES) + 1), (v.passar.mesas = []));
  // A resposta que já terminou vai para o Arquivo e a vez passa.
  const fechar = (ate: number) => {
    const r = v.respondendo;
    if (!r || r.ate > ate) return;
    depoimentos.push({ perguntaId: r.perguntaId, ordem: v.feitas, capitulo: CAPITULO_INT.numero, suspeito: r.suspeito, pergunta: r.pergunta, resposta: r.resposta, porMesa: r.porMesa });
    v.respondendo = null;
    passarVez();
  };
  for (const a of acoes) {
    fechar(a.em);
    if (v.respondendo) continue;
    if (a.nome === "pergunta:escolher") {
      const p = PERGUNTAS.find((x) => x.id === a.dados.perguntaId);
      const item = v.perguntas.find((x) => x.id === p?.id);
      if (!p || !item || item.feita || a.mesa !== v.vezMesa || v.feitas >= v.total) continue;
      item.feita = true;
      v.feitas++;
      v.passar.mesas = [];
      v.respondendo = { perguntaId: p.id, suspeito: p.suspeito, pergunta: p.pergunta, resposta: p.resposta, porMesa: a.mesa, ate: a.em + RESPOSTA_MS };
    } else if (a.nome === "pergunta:passar") {
      if (a.mesa === v.vezMesa) passarVez();
      else {
        v.passar.mesas = a.dados.quero === false ? v.passar.mesas.filter((m) => m !== a.mesa) : [...new Set([...v.passar.mesas, a.mesa])];
        if (v.passar.mesas.length >= v.passar.precisa) passarVez();
      }
    }
  }
  fechar(agora);
  return { visao: v, depoimentos };
}

/** Momentos fixos para captura, a partir do começo do esboço. */
function congelado(etapa: string, inicio: number): Gravada[] {
  const e = (mesa: number, perguntaId: string, em: number): Gravada => ({ nome: "pergunta:escolher", mesa, em, dados: { perguntaId } });
  if (etapa === "respondendo") return [e(1, "P2", inicio - 60_000), e(2, "P4", inicio - 1500)];
  if (etapa === "acabou") return ["P1", "P4", "P7", "P2", "P5", "P8"].map((id, i) => e((i % PRESENTES) + 1, id, inicio - 200_000 + i * 20_000));
  if (etapa === "semsinal") return [e(1, "P2", inicio - 60_000), { nome: "pergunta:passar", mesa: 3, em: inicio - 5000, dados: { quero: true } }];
  return [];
}

const CHAVE = "caso-aberto:esboco-interrogatorio";
const ler = (): Gravada[] => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Gravada[];
  } catch {
    return [];
  }
};

export function useEsbocoInterrogatorio() {
  const etapa = new URLSearchParams(location.search).get("etapa") ?? "";
  const [inicio] = useState(() => Date.now());
  const [acoes, setAcoes] = useState(() => (etapa ? congelado(etapa, inicio) : ler()));
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    const f = () => !etapa && setAcoes(ler());
    addEventListener("storage", f);
    return () => (clearInterval(t), removeEventListener("storage", f));
  }, [etapa]);
  const gravar = (l: Gravada[]) => (etapa || localStorage.setItem(CHAVE, JSON.stringify(l)), setAcoes(l), setAgora(Date.now()));
  const r = useMemo(() => verInterrogatorio(acoes, agora), [acoes, agora]);
  const visao: VisaoInterrogatorio = etapa === "semsinal" ? { ...r.visao, vezSemSinal: { desde: inicio - 18_000, passaEm: inicio + 102_000 } } : r.visao;
  return {
    visao,
    depoimentos: r.depoimentos,
    pedirPor: (mesa: number): PedirInterrogatorio => (nome, dados) => gravar([...(etapa ? acoes : ler()), { nome, mesa, em: Date.now(), dados: dados as Gravada["dados"] }]),
    recomecar: () => gravar([]),
  };
}
