// Mural na TV: até 12 cartões e 16 linhas. Só mostra quem prendeu e quem ligou, nunca se está certo.
import { useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { CartaoMural, LigacaoMural, Etiqueta } from "@caso-aberto/compartilhado";
import { A, Simbolo, corMesa, semExemplo, textoSobre } from "../../../comum/visual";
import { CARTAO, MURAL, arrumar, rotas, vagas, type Ponto } from "./solver";

export const FONTE_TITULO = `"DIN Condensed","Avenir Next Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif`;

let ctx: CanvasRenderingContext2D | null = null;
function largura(texto: string, px: number) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return texto.length * px * 0.4;
  ctx.font = `700 ${px}px ${FONTE_TITULO}`;
  return ctx.measureText(texto).width;
}

/** Quebra o título em até 2 linhas de `max` px, sempre em 42 px (decisão da Zelda: ler do sofá vem antes).
 *  Se não couber, corta o fim da segunda linha com reticências. */
export const PX_TITULO = 42;
export function ajustar(texto: string, max: number, px = PX_TITULO) {
  const palavras = texto.replace(/-/g, "- ").split(/\s+/).filter(Boolean);
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? (atual.endsWith("-") ? atual + p : `${atual} ${p}`) : p;
    if (largura(teste, px) <= max) atual = teste;
    else {
      if (atual) linhas.push(atual);
      atual = p;
    }
  }
  if (atual) linhas.push(atual);
  if (linhas.length <= 2 && linhas.every((l) => largura(l, px) <= max)) return { linhas, px };
  // Não coube: a primeira linha leva o que cabe; a segunda, o resto com reticências.
  let l1 = linhas[0] ?? "";
  while (l1.length > 1 && largura(l1, px) > max) l1 = l1.slice(0, -1);
  let l2 = texto.replace(/-/g, "- ").replace(/\s+/g, " ").slice(l1.length).trim().replace(/- /g, "-");
  if (largura(l2, px) > max) {
    while (l2.length > 1 && largura(l2 + "…", px) > max) l2 = l2.slice(0, -1);
    l2 = l2.trimEnd() + "…";
  }
  return { linhas: l2 ? [l1, l2] : [l1], px };
}

interface Props {
  cartoes: CartaoMural[];
  ligacoes: LigacaoMural[];
  apelidos: Map<number, string>;
  letras: Map<number, string>;
  imagens: Map<string, string | undefined>;
  /** A TV manda as posições (0 a 1) ao servidor, no máximo 1 vez por segundo. */
  aoPosicionar: (p: Array<{ id: string; x: number; y: number }>) => void;
}

const [CW, CH] = CARTAO;
const VAGAS = vagas();

/** Centro do cartão em 0..1 dentro do mural, como vai para o servidor. */
const paraFracao = ([x, y]: Ponto) => ({ x: (x + CW / 2 - MURAL[0]) / MURAL[2], y: (y + CH / 2 - MURAL[1]) / MURAL[3] });
const vagaMaisPerto = (fx: number, fy: number) => {
  let melhor = 0, d = Infinity;
  VAGAS.forEach((v, i) => {
    const f = paraFracao(v), dd = (f.x - fx) ** 2 + (f.y - fy) ** 2;
    if (dd < d) {
      d = dd;
      melhor = i;
    }
  });
  return melhor;
};

export function Mural({ cartoes, ligacoes, apelidos, letras, imagens, aoPosicionar }: Props) {
  // Cada cartão fica na vaga em que entrou; o número da evidência nunca muda.
  // Só uma ligação NOVA pode mudar cartões de lugar, e o mínimo deles; desfazer não mexe em nada.
  const vagaDe = useRef(new Map<string, number>());
  const linhasVistas = useRef<Set<string> | null>(null);
  const mapa = useMemo(() => {
    const m = vagaDe.current;
    const ids = new Set(cartoes.map((c) => c.id));
    for (const k of [...m.keys()]) if (!ids.has(k)) m.delete(k);
    const ocupadas = new Set(m.values());
    for (const c of [...cartoes].sort((a, b) => a.numero - b.numero)) {
      if (m.has(c.id)) continue;
      // Ao recarregar a TV, volta para a vaga que o servidor guardou.
      let v = c.x > 0 || c.y > 0 ? vagaMaisPerto(c.x, c.y) : -1;
      if (v < 0 || ocupadas.has(v)) v = [...VAGAS.keys()].find((i) => !ocupadas.has(i)) ?? 0;
      m.set(c.id, v);
      ocupadas.add(v);
    }
    const validas = ligacoes.filter((l) => m.has(l.cartaoA) && m.has(l.cartaoB));
    const vistas = linhasVistas.current;
    // Na primeira carga (TV recarregada) nada se move: as posições já vieram do servidor.
    if (vistas) for (const l of validas) if (!vistas.has(l.id)) arrumar(m, validas, l, VAGAS);
    linhasVistas.current = new Set(validas.map((l) => l.id));
    return new Map(m);
  }, [cartoes, ligacoes]);

  const chavePos = [...mapa].map(([id, v]) => `${id}:${v}`).sort().join(",");
  const ultimoEnvio = useRef({ chave: "", em: 0 });
  useEffect(() => {
    if (!cartoes.length || chavePos === ultimoEnvio.current.chave) return;
    const enviar = () => {
      ultimoEnvio.current = { chave: chavePos, em: Date.now() };
      aoPosicionar([...mapa].map(([id, v]) => ({ id, ...paraFracao(VAGAS[v]!) })));
    };
    const espera = Math.max(0, 1000 - (Date.now() - ultimoEnvio.current.em));
    const t = setTimeout(enviar, espera);
    return () => clearTimeout(t);
  }, [chavePos, cartoes.length, mapa, aoPosicionar]);

  const indice = useMemo(() => new Map(cartoes.map((c, i) => [c.id, i])), [cartoes]);
  const chaveRotas = chavePos + "|" + ligacoes.map((l) => `${l.cartaoA}-${l.cartaoB}`).join(",");
  const solucao = useMemo(() => {
    const pos = cartoes.map((c) => VAGAS[mapa.get(c.id) ?? 0]!);
    const arestas = ligacoes
      .map((l) => [indice.get(l.cartaoA), indice.get(l.cartaoB)] as const)
      .filter((p): p is readonly [number, number] => p[0] !== undefined && p[1] !== undefined)
      .map((p) => [p[0], p[1]] as [number, number]);
    if (!arestas.length) return [];
    return rotas(pos, arestas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveRotas]);

  const ligValidas = ligacoes.filter((l) => indice.has(l.cartaoA) && indice.has(l.cartaoB));
  const curva = (i: number) => {
    const r = solucao[i];
    if (!r) return "";
    const f = (p: Ponto) => p.map((v) => v.toFixed(1)).join(" ");
    return `M${f(r.p)}Q${f(r.ctl)} ${f(r.q)}`;
  };

  return (
    <svg className="camada" viewBox="0 0 1920 1080" aria-label={`Mural com ${cartoes.length} evidências e ${ligValidas.length} linhas`}>
      <defs>
        <filter id="papel" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity=".45" />
        </filter>
      </defs>
      <AnimatePresence>
        {cartoes.map((c) => {
          const [x, y] = VAGAS[mapa.get(c.id) ?? 0]!;
          const cor = corMesa(c.autorMesa);
          const t = ajustar(semExemplo(c.titulo), CW - 88);
          const autor = `por ${apelidos.get(c.autorMesa) ?? "?"}`;
          const pxAutor = largura(autor, 40) <= CW - 20 ? 40 : 32;
          const img = imagens.get(c.item);
          return (
            <motion.g
              key={c.id}
              initial={{ opacity: 0, scale: 0.85, x, y: y - 30 }}
              animate={{ opacity: 1, scale: 1, x, y }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 1, ease: "easeInOut", opacity: { duration: 0.3 } }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            >
              <rect width={CW} height={CH} fill={A.papel} filter="url(#papel)" />
              <rect x="5" y="5" width="66" height="88" fill={A.img} />
              {img ? (
                <image href={img} x="5" y="5" width="66" height="88" preserveAspectRatio="xMidYMid slice" />
              ) : (
                <g fill="none" stroke={A.traco} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" transform="translate(16 40)">
                  <path d="M6 2h26l10 10v34H6z M32 2v10h10 M13 22h22 M13 30h22 M13 38h14" />
                </g>
              )}
              <rect x="5" y="5" width="38" height="35" fill={A.tinta} />
              <text x="24" y="33" fontSize="33" fontWeight="700" fill={A.papel} textAnchor="middle" className="din">
                {c.numero}
              </text>
              {t.linhas.map((l, i) => (
                <text key={i} x="80" y={t.linhas.length === 1 ? 64 : 42 + i * 44} fontSize={t.px} fontWeight="700" fill={A.tinta} className="din">
                  {l}
                </text>
              ))}
              <rect y="100" width={CW} height={CH - 100} fill={cor} />
              <text x="10" y="134" fontSize={pxAutor} fontWeight="700" fill={textoSobre(cor)} className="din">
                {autor}
              </text>
              {/* Com linha, a ponta da linha já é o alfinete. */}
              {!ligValidas.some((l) => l.cartaoA === c.id || l.cartaoB === c.id) && <circle cx={CW / 2} cy="0" r="7" fill={A.linha} stroke={A.borda} strokeWidth="2" />}
            </motion.g>
          );
        })}
      </AnimatePresence>
      <AnimatePresence>
        {ligValidas.map((l, i) => {
          const d = curva(i);
          if (!d) return null;
          const r = solucao[i]!;
          const nb = l.etiqueta === "nao_bate";
          return (
            <motion.g key={l.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.path d={d} animate={{ d }} fill="none" stroke={A.borda} strokeWidth="10" strokeOpacity=".75" strokeLinecap="round" />
              <motion.path
                d={d}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1, d }}
                transition={{ duration: 0.8 }}
                fill="none"
                stroke={A.linha}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={nb ? "12 10" : undefined}
              />
              {[r.p, r.q].map((p, k) => (
                <circle key={k} cx={p[0]} cy={p[1]} r="7" fill={A.linha} stroke={A.borda} strokeWidth="2" />
              ))}
            </motion.g>
          );
        })}
      </AnimatePresence>
      {ligValidas.map((l, i) => {
        const r = solucao[i];
        if (!r) return null;
        const mx = (r.rotulo[0] + r.rotulo[2]) / 2, my = (r.rotulo[1] + r.rotulo[3]) / 2;
        return (
          <motion.g key={l.id + "r"} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.6 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <Anel x={mx} y={my} r={34} etiqueta={l.etiqueta} mesa={l.autorMesa} letras={letras.get(l.autorMesa) ?? "?"} />
          </motion.g>
        );
      })}
    </svg>
  );
}

/** Símbolo do tipo de ligação, com a cor e a letra de quem ligou. */
export function Anel({ x, y, r, etiqueta, mesa, letras }: { x: number; y: number; r: number; etiqueta: Etiqueta; mesa: number; letras: string }) {
  const cor = corMesa(mesa), q = r * 0.74, b = r * 0.42, largo = letras.length > 1;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={A.tinta} stroke={cor} strokeWidth={r * 0.18} />
      <g fill="none" stroke="#fff" strokeWidth={(3.4 * 22) / r} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${x} ${y}) scale(${r / 24})`}>
        <Simbolo etiqueta={etiqueta} />
      </g>
      {largo ? (
        <rect x={x + q - b * 1.45} y={y - q - b} width={b * 2.9} height={b * 2} rx={b} fill={cor} stroke={A.tinta} strokeWidth="2.5" />
      ) : (
        <circle cx={x + q} cy={y - q} r={b} fill={cor} stroke={A.tinta} strokeWidth="2.5" />
      )}
      <text x={x + q} y={y - q + b * 0.5} fontSize={b * (largo ? 1.2 : 1.45)} fontWeight="700" fill={textoSobre(cor)} textAnchor="middle" className="helv">
        {letras}
      </text>
    </g>
  );
}
