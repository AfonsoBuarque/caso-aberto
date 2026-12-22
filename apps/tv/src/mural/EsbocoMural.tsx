// Prévia do mural de post-its, com dados INVENTADOS (nada do caso real). Abra /tv/?esboco=mural&n=24.
// n = quantas evidências (1 a 24; o servidor hoje para em 12), anima = prende uma por vez para ver a animação,
// delegado=neutra|desconfiada|apressada mostra o quadro do Delegado com uma fala inventada,
// linhas = quantas linhas (até 16, o limite do jogo), sorteio=<número> liga pares ao acaso (pior caso, como no teste da GLaDOS),
// fotos=todas|algumas põe fotos de TESTE desenhadas à mão (com o selo EXEMPLO), incluindo uma estreita, uma larga e uma quebrada.
import { useEffect, useMemo, useState } from "react";
import { EXPRESSOES_DELEGADO, type CartaoMural, type Etiqueta, type ExpressaoDelegado, type LigacaoMural } from "@caso-aberto/compartilhado";
import { usePalco } from "../App";
import { Delegado } from "../Delegado";
import { Mural } from "./Mural";
import cena from "./esboco-fotos/cena-plaquinhas.webp";
import camera from "./esboco-fotos/camera-mercado.webp";
import conversa from "./esboco-fotos/conversa.webp";
import bilhete from "./esboco-fotos/bilhete-onibus.webp";

import estreita from "./esboco-fotos/estreita.webp";
import larga from "./esboco-fotos/enorme-larga.webp";

// Casos difíceis: uma muito estreita (60x900), uma enorme e larga (6000x450) e um endereço que não existe.
const FOTOS_TESTE = [cena, camera, conversa, bilhete, estreita, cena, larga, "/tv/nao-existe.webp", camera, conversa, bilhete, cena];

const TITULOS = [
  "Recibo da farmácia",
  "Bilhete rasgado no lixo",
  "Chave do almoxarifado",
  "Foto da festa junina",
  "Mensagem apagada do celular",
  "Pegada de bota no barro",
  "Agenda com uma página arrancada",
  "Carta sem remetente",
  "Fita cassete da rádio",
  "Copo com marca de batom",
  "Depoimento do vigia noturno",
  "Mapa da fazenda",
  "Extrato bancário de março",
  "Câmera da padaria",
  "Ingresso do cinema",
  "Lanterna quebrada",
  "Recado no espelho",
  "Livro de visitas da pensão",
  "Bilhete de ônibus",
  "Anel de noivado",
  "Diário da professora com anotações a lápis",
  "Pneu furado",
  "Áudio da secretária eletrônica",
  "Luva de couro",
];
const APELIDOS = ["Ana", "Caio", "Bia", "Duda", "Edu", "Fê"];
const ETIQUETAS: Etiqueta[] = ["mesma_pessoa", "nao_bate", "mesmo_lugar", "mesmo_horario", "nao_bate", "mesma_pessoa"];
const PARES: Array<[number, number]> = [
  [1, 2], [1, 6], [3, 7], [2, 5], [4, 8], [6, 10], [9, 10], [11, 12], [5, 9], [3, 4],
  [13, 14], [15, 20], [17, 18], [19, 24], [21, 16], [22, 23],
];
// Mais pares entre os 12 primeiros, para a prévia de 12 chegar às 16 linhas do jogo.
const EXTRAS_12: Array<[number, number]> = [[1, 7], [2, 8], [4, 11], [6, 12], [3, 10], [7, 11], [8, 12], [2, 9]];

/** Pares ao acaso (sempre os mesmos para a mesma semente). */
function sortear(n: number, quantas: number, semente: number): Array<[number, number]> {
  let s = semente >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const vistos = new Set<string>(), pares: Array<[number, number]> = [];
  for (let tentativas = 0; pares.length < Math.min(quantas, (n * (n - 1)) / 2) && tentativas < 5000; tentativas++) {
    const a = 1 + Math.floor(rnd() * n), b = 1 + Math.floor(rnd() * n), k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || vistos.has(k)) continue;
    vistos.add(k);
    pares.push([a, b]);
  }
  return pares;
}

export function EsbocoMural() {
  const k = usePalco();
  const q = new URLSearchParams(location.search);
  const n = Math.max(1, Math.min(24, Number(q.get("n")) || 12));
  const anima = q.has("anima");
  const maxLinhas = Math.max(0, Math.min(16, q.has("linhas") ? Number(q.get("linhas")) || 0 : 16));
  const sorteio = q.get("sorteio");
  const modoFotos = q.get("fotos");
  const expr = q.get("delegado") as ExpressaoDelegado | null;
  const fala = expr && EXPRESSOES_DELEGADO.includes(expr)
    ? { id: "f1", texto: "Detetives, olhem de novo o recibo da farmácia. Alguém aqui está com pressa demais para fechar este caso.", expressao: expr, comecouEm: 0, terminaEm: 1 }
    : null;
  const todos = useMemo<CartaoMural[]>(
    () =>
      TITULOS.slice(0, n).map((titulo, i) => ({
        id: `c${i + 1}`,
        numero: i + 1,
        item: `pista-inventada-${i + 1}`,
        titulo,
        autorMesa: (i % APELIDOS.length) + 1,
        x: 0,
        y: 0,
      })),
    [n],
  );
  const epocas = useMemo(() => new Map(todos.map((c, i) => [c.item, i === 5 ? undefined : i % 3 === 1 ? "2026" : "1998"])), [todos]);
  const fotos = useMemo(
    () => new Map(modoFotos ? todos.filter((_, i) => modoFotos === "todas" || i % 3 !== 2).map((c, i) => [c.item, FOTOS_TESTE[(c.numero - 1) % FOTOS_TESTE.length]!] as const).filter(([, u]) => u) : []),
    [todos, modoFotos],
  );
  const apelidos = new Map(APELIDOS.map((a, i) => [i + 1, a]));
  const letras = new Map(APELIDOS.map((a, i) => [i + 1, a[0]!]));

  const [quantos, setQuantos] = useState(anima ? 0 : n);
  const [comLinhas, setComLinhas] = useState(false);
  useEffect(() => {
    if (quantos < n) {
      const t = setTimeout(() => setQuantos((x) => x + 1), anima ? 900 : 0);
      return () => clearTimeout(t);
    }
    // As linhas chegam depois dos post-its, como no jogo: assim o mural se arruma quando precisa.
    const t = setTimeout(() => setComLinhas(true), anima ? 900 : 60);
    return () => clearTimeout(t);
  }, [quantos, n, anima]);

  const cartoes = todos.slice(0, quantos);
  const ligacoes: LigacaoMural[] = comLinhas
    ? (sorteio !== null
        ? sortear(quantos, maxLinhas, Number(sorteio) || 1)
        : q.has("linhas")
          ? [...PARES, ...EXTRAS_12].filter(([a, b]) => a <= quantos && b <= quantos).slice(0, maxLinhas)
          : PARES.filter(([a, b]) => a <= quantos && b <= quantos)).map(([a, b], i) => ({
        id: `l${i + 1}`,
        cartaoA: `c${a}`,
        cartaoB: `c${b}`,
        etiqueta: ETIQUETAS[i % ETIQUETAS.length]!,
        autorMesa: ((i + 2) % APELIDOS.length) + 1,
      }))
    : [];

  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <img className="fundo" src={`${import.meta.env.BASE_URL}fundo-quadro-tv.webp`} alt="" />
        <Mural cartoes={cartoes} ligacoes={ligacoes} apelidos={apelidos} letras={letras} epocas={epocas} fotos={fotos} capacidade={n > 12 ? 24 : 12} aoPosicionar={() => {}} />
        {fala && <Delegado fala={fala} nome="Delegado Chefe" restanteMs={9000} duracaoMs={15000} />}
        <div className="caixa din" style={{ left: fala ? 1002 : 48, top: 772, width: fala ? 870 : 930, height: 120, padding: "16px 24px", fontSize: 40 }}>
          PRÉVIA · dados inventados · {cartoes.length} post-its, {ligacoes.length} linhas
        </div>
      </div>
    </div>
  );
}
