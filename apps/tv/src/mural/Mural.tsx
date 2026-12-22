// Mural na TV: cada evidência é um post-it no quadro branco. Até 12 evidências (24 só na prévia) e 16 linhas.
// Só mostra quem prendeu e quem ligou, nunca se está certo.
// O giro, o deslocamento e o enfeite de cada post-it saem do id da evidência: são sempre os mesmos,
// depois de pausar, recarregar ou voltar outro dia. As vagas continuam retas (o servidor guarda 0 a 1).
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { MURAL as REGRAS_MURAL, type CartaoMural, type LigacaoMural, type Etiqueta } from "@caso-aberto/compartilhado";
import { A, Simbolo, corMesa, semExemplo, textoSobre } from "../../../comum/visual";
import { MURAL, MOLDE_24, arrumar, molde, rotas, vagas, type Molde, type Ponto } from "./solver";

export const FONTE_TITULO = `"DIN Condensed","Avenir Next Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif`;
/** Só o título do post-it é manuscrito (Patrick Hand, licença OFL, em public/fontes). O resto fica na fonte de sempre. */
export const FONTE_MAO = `"Patrick Hand","Bradley Hand","Segoe Print",cursive`;

let ctx: CanvasRenderingContext2D | null = null;
function largura(texto: string, px: number, fonte = FONTE_TITULO, peso = 700) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return texto.length * px * 0.45;
  ctx.font = `${peso} ${px}px ${fonte}`;
  return ctx.measureText(texto).width;
}

/**
 * Quebra o título manuscrito em tantas linhas quantas houver em maxs (largura de cada uma; a 1ª pode dividir espaço com o número).
 * No post-it são 2; no cartão com foto, 3 mais estreitas.
 * Tenta cada tamanho de pxs, do maior ao mínimo (36 px, para ler do sofá). Palavra que não cabe nem sozinha
 * é partida com hífen, como se faz à mão. Se nem o mínimo couber, a 2ª linha termina em reticências.
 */
export function ajustar(texto: string, maxs: number[], pxs: number[]) {
  const n = maxs.length, ultima = maxs[n - 1]!;
  const palavras = texto.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const montar = (px: number) => {
    const medir = (t: string) => largura(t, px, FONTE_MAO, 400);
    const linhas: string[] = [""];
    const fila = [...palavras];
    while (fila.length) {
      const i = linhas.length - 1, max = maxs[Math.min(i, n - 1)]!, p = fila[0]!;
      const teste = linhas[i] ? `${linhas[i]} ${p}` : p;
      if (medir(teste) <= max) {
        linhas[i] = teste;
        fila.shift();
        continue;
      }
      // Não coube: se a palavra é longa demais até para uma linha inteira, parte com hífen.
      if (medir(p) > ultima || (!linhas[i] && medir(p) > max)) {
        // Parte entre sílabas (vogal | consoante + vogal), como "Depoi-mento".
        const vogal = (ch: string | undefined) => !!ch && /[aeiouáéíóúâêôãõà]/i.test(ch);
        const silaba = (k: number) => vogal(p[k - 1]) && !vogal(p[k]) && vogal(p[k + 1]);
        let n = p.length - 3;
        while (n >= 3 && (!silaba(n) || medir(`${linhas[i] ? linhas[i] + " " : ""}${p.slice(0, n)}-`) > max)) n--;
        if (n >= 3) {
          linhas[i] = `${linhas[i] ? linhas[i] + " " : ""}${p.slice(0, n)}-`;
          fila[0] = p.slice(n);
        }
      }
      if (linhas.length === n) return { linhas, resto: fila.join(" ") };
      linhas.push("");
    }
    return { linhas: linhas.filter(Boolean), resto: "" };
  };
  for (const px of pxs) {
    const r = montar(px);
    if (!r.resto) return { linhas: r.linhas, px };
  }
  const px = pxs.at(-1)!;
  const { linhas, resto } = montar(px);
  const l1 = linhas[n - 1] ?? "";
  const l2 = l1.endsWith("-") ? l1.slice(0, -1) + resto : `${l1} ${resto}`.trim();
  const cabe = (t: string) => largura(t + "…", px, FONTE_MAO, 400) <= ultima;
  // Corta em palavra inteira ("Agenda com uma página…", não "página arra…") e não termina em "com", "de", "a"...
  const ps = l2.split(" ");
  while (ps.length > 1 && !cabe(ps.join(" "))) ps.pop();
  while (ps.length > 1 && /^[a-zà-ú]{1,3}$/.test(ps.at(-1)!)) ps.pop();
  let fim = ps.join(" ");
  // Uma palavra só, comprida demais: aí não tem jeito, corta a palavra.
  while (fim.length > 1 && !cabe(fim)) fim = fim.slice(0, -1);
  return { linhas: [...linhas.slice(0, n - 1), fim.trimEnd() + "…"], px };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

const IMAS = ["#d7263d", "#2a9d5b", "#2f6fdb", "#f2c230"];
/** O jeito de cada post-it: sempre o mesmo para a mesma evidência. */
function jeito(item: string, m: Molde) {
  const a = hash(item), b = hash(item + "#");
  const f = (h: number, k: number) => ((h >>> (k * 8)) & 255) / 255;
  const e = f(b, 0);
  return {
    giro: Math.round((f(a, 0) * 2 - 1) * m.giro * 10) / 10,
    dx: Math.round((f(a, 1) * 2 - 1) * m.desvio[0]),
    dy: Math.round((f(a, 2) * 2 - 1) * m.desvio[1]),
    enfeite: e < 0.3 ? ("fita" as const) : e < 0.48 ? ("ima" as const) : null,
    giroFita: Math.round((f(b, 1) * 2 - 1) * 9),
    ima: IMAS[Math.floor(f(b, 2) * IMAS.length) % IMAS.length]!,
    /** A foto colada também fica um pouco torta, sempre do mesmo jeito. */
    giroFoto: Math.round((f(b, 3) * 2 - 1) * 2 * 10) / 10,
  };
}

/** Cor por época, conferida contra a tinta (#101a24, contraste acima de 12:1). Sem depender só da cor:
 *  a época vem escrita no post-it e só o de 1998 tem o canto dobrado. */
const COR_EPOCA: Record<string, { fundo: string; dobra: string }> = {
  "1998": { fundo: "#ffd75e", dobra: "#d6a530" },
  "2026": { fundo: "#b2eccb", dobra: "#78c79c" },
};
const SEM_EPOCA = { fundo: "#ffd3de", dobra: "#e0a2b4" };

/** Medidas de dentro do post-it, por molde. */
const DENTRO = {
  normal: { num: [34, 32, 26], tx: [50, 12], base: 38, dobra: 22, rodape: 12, pxRodape: 28, chip: 13, xAutor: 40 },
  /** Cartão com foto (só no molde de 12): foto à esquerda, título em até 3 linhas à direita, autor embaixo. */
  menor: { num: [28, 26, 22], tx: [40, 9], base: 32, dobra: 18, rodape: 9, pxRodape: 28, chip: 11, xAutor: 34 },
} as const;
const FOTO = { x: 8, y: 8, w: 110, h: 88, borda: 4, xTitulo: 128 };

const girar = ([x, y]: Ponto, [cx, cy]: Ponto, graus: number): Ponto => {
  const r = (graus * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), u = x - cx, v = y - cy;
  return [cx + u * c - v * s, cy + u * s + v * c];
};

interface Props {
  cartoes: CartaoMural[];
  ligacoes: LigacaoMural[];
  apelidos: Map<number, string>;
  letras: Map<number, string>;
  /** item (id da pista ou da lembrança) -> "1998", "2026" ou nada. */
  epocas: Map<string, string | undefined>;
  /** item -> endereço da foto da evidência, quando ela tem uma. Só aparece no cartão (molde de 12). */
  fotos?: Map<string, string>;
  /** Quantas evidências cabem. Hoje o servidor para em 12; a prévia testa 24. */
  capacidade?: number;
  /** A TV manda as posições (0 a 1) ao servidor, no máximo 1 vez por segundo. */
  aoPosicionar: (p: Array<{ id: string; x: number; y: number }>) => void;
}

export function Mural({ cartoes, ligacoes, apelidos, letras, epocas, fotos, capacidade = REGRAS_MURAL.maxCartoes, aoPosicionar }: Props) {
  const m = molde(capacidade);
  const d = m === MOLDE_24 ? DENTRO.menor : DENTRO.normal;
  const [CW, CH] = m.card;
  const VAGAS = useMemo(() => vagas(MURAL, m.card, m.pad, m.cols, m.rows), [m]);
  const calmo = useReducedMotion() ?? false;

  // O título é medido na fonte manuscrita: quando ela termina de carregar, mede de novo.
  const [, setFonte] = useState(0);
  useEffect(() => {
    let vivo = true;
    document.fonts?.load(`40px "Patrick Hand"`).then(() => vivo && setFonte((n) => n + 1), () => {});
    return () => {
      vivo = false;
    };
  }, []);

  /** Centro da vaga em 0..1 dentro do mural, como vai para o servidor. */
  const paraFracao = ([x, y]: Ponto) => ({ x: (x + CW / 2 - MURAL[0]) / MURAL[2], y: (y + CH / 2 - MURAL[1]) / MURAL[3] });
  const vagaMaisPerto = (fx: number, fy: number) => {
    let melhor = 0, dd = Infinity;
    VAGAS.forEach((v, i) => {
      const f = paraFracao(v), e = (f.x - fx) ** 2 + (f.y - fy) ** 2;
      if (e < dd) {
        dd = e;
        melhor = i;
      }
    });
    return melhor;
  };

  // Cada post-it fica na vaga em que entrou; o número da evidência nunca muda.
  // Só uma ligação NOVA pode mudar post-its de lugar, e o mínimo deles; desfazer não mexe em nada.
  const vagaDe = useRef(new Map<string, number>());
  const linhasVistas = useRef<Set<string> | null>(null);
  const mapa = useMemo(() => {
    const mp = vagaDe.current;
    const ids = new Set(cartoes.map((c) => c.id));
    for (const k of [...mp.keys()]) if (!ids.has(k)) mp.delete(k);
    const ocupadas = new Set(mp.values());
    for (const c of [...cartoes].sort((a, b) => a.numero - b.numero)) {
      if (mp.has(c.id)) continue;
      // Ao recarregar a TV, volta para a vaga que o servidor guardou.
      let v = c.x > 0 || c.y > 0 ? vagaMaisPerto(c.x, c.y) : -1;
      if (v < 0 || ocupadas.has(v)) v = [...VAGAS.keys()].find((i) => !ocupadas.has(i)) ?? 0;
      mp.set(c.id, v);
      ocupadas.add(v);
    }
    const validas = ligacoes.filter((l) => mp.has(l.cartaoA) && mp.has(l.cartaoB));
    const vistas = linhasVistas.current;
    // Na primeira carga (TV recarregada) nada se move: as posições já vieram do servidor.
    if (vistas) for (const l of validas) if (!vistas.has(l.id)) arrumar(mp, validas, l, VAGAS, m.card);
    linhasVistas.current = new Set(validas.map((l) => l.id));
    return new Map(mp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartoes, ligacoes, VAGAS]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chavePos, cartoes.length, mapa, aoPosicionar]);

  const jeitos = useMemo(() => new Map(cartoes.map((c) => [c.id, jeito(c.item, m)])), [cartoes, m]);
  /** Canto de cima à esquerda do post-it: a vaga reta mais o deslocamento dele. */
  const canto = (c: CartaoMural): Ponto => {
    const [x, y] = VAGAS[mapa.get(c.id) ?? 0]!, j = jeitos.get(c.id)!;
    return [x + j.dx, y + j.dy];
  };

  const indice = useMemo(() => new Map(cartoes.map((c, i) => [c.id, i])), [cartoes]);
  const ligValidas = ligacoes.filter((l) => indice.has(l.cartaoA) && indice.has(l.cartaoB));
  const chaveRotas = chavePos + "|" + ligacoes.map((l) => `${l.cartaoA}-${l.cartaoB}`).join(",");
  const solucao = useMemo(() => {
    const pos = cartoes.map(canto);
    const arestas = ligValidas.map((l) => [indice.get(l.cartaoA)!, indice.get(l.cartaoB)!] as [number, number]);
    if (!arestas.length) return [];
    // As pontas saem da caixa reta; depois giram junto com o post-it, para o pino ficar na borda dele.
    return rotas(pos, arestas, { M: MURAL, card: m.card, folga: m.folga, rot: [m.anel * 2 + (m === MOLDE_24 ? 2 : 8), m.anel * 2 + (m === MOLDE_24 ? 2 : 8)], anel: m.anel, ...(m === MOLDE_24 ? { keep: 70, starts: 12 } : {}) }).map((r, i) => {
      const [a, b] = arestas[i]!;
      const ponta = (p: Ponto, k: number) => {
        const c = cartoes[k]!;
        return girar(p, [pos[k]![0] + CW / 2, pos[k]![1] + CH / 2], jeitos.get(c.id)!.giro);
      };
      const p = ponta(r.p, a), q = ponta(r.q, b);
      const ctl: Ponto = [r.ctl[0] + (p[0] - r.p[0] + q[0] - r.q[0]) / 2, r.ctl[1] + (p[1] - r.p[1] + q[1] - r.q[1]) / 2];
      return { ...r, p, q, ctl };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveRotas, m]);

  const curva = (i: number) => {
    const r = solucao[i];
    if (!r) return "";
    const f = (p: Ponto) => p.map((v) => v.toFixed(1)).join(" ");
    return `M${f(r.p)}Q${f(r.ctl)} ${f(r.q)}`;
  };
  const mover = calmo ? { duration: 0 } : { duration: 1, ease: "easeInOut" as const };

  return (
    <svg className="camada" viewBox="0 0 1920 1080" aria-label={`Mural com ${cartoes.length} evidências e ${ligValidas.length} linhas`}>
      <defs>
        <filter id="sombra-postit" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#000" floodOpacity=".32" />
        </filter>
        <filter id="sombra-foto" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#000" floodOpacity=".35" />
        </filter>
        <linearGradient id="luz-postit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".06" />
          <stop offset=".12" stopColor="#000" stopOpacity="0" />
          <stop offset=".8" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".05" />
        </linearGradient>
      </defs>
      <AnimatePresence>
        {cartoes.map((c) => {
          const [x, y] = canto(c);
          const j = jeitos.get(c.id)!;
          const epoca = epocas.get(c.item);
          const cor = (epoca && COR_EPOCA[epoca]) || SEM_EPOCA;
          const dobra = epoca === "1998";
          const F = d.dobra;
          const corAutor = corMesa(c.autorMesa);
          // Foto só no molde de 12: no de 24 (prévia) o post-it é pequeno demais para foto e título legíveis.
          const foto = m === MOLDE_24 ? undefined : fotos?.get(c.item);
          const colFoto = CW - FOTO.xTitulo - 8;
          const t = foto
            ? ajustar(semExemplo(c.titulo), [colFoto, colFoto, colFoto - (dobra ? F : 0)], m.pxTitulo)
            : ajustar(semExemplo(c.titulo), [CW - d.tx[0] - 10, CW - d.tx[1] - 10], m.pxTitulo);
          const passo = Math.round(t.px * (m === MOLDE_24 ? 0.94 : foto ? 0.95 : 0.98));
          // Com foto: 3 linhas ficam no meio da altura; 1 ou 2 ficam no alto, para o autor poder correr por baixo.
          const yTitulo = foto
            ? t.linhas.length >= 3
              ? Math.round(6 + (CH - 6 - (t.px * 0.97 + passo * 2)) / 2 + t.px * 0.75)
              : Math.round(8 + t.px * 0.8)
            : t.linhas.length === 1
              ? d.base + Math.round(t.px * 0.45)
              : d.base;
          const by = CH - d.rodape;
          const xEpoca = CW - (dobra ? F + 6 : 10);
          const lEpoca = epoca ? largura(epoca, d.pxRodape) : 0;
          let autor = `${m === MOLDE_24 || foto ? "" : "por "}${apelidos.get(c.autorMesa) ?? "?"}`;
          // Com foto, a época vai num selo sobre a foto; o autor só divide a linha com o título quando ele tem 3 linhas.
          const cabe = foto ? (t.linhas.length >= 3 ? FOTO.x + FOTO.w + 6 : xEpoca) - d.xAutor : xEpoca - lEpoca - 10 - d.xAutor;
          while (autor.length > 5 && largura(autor, d.pxRodape) > cabe) autor = autor.slice(0, -2) + "…";
          return (
            <motion.g
              key={c.id}
              initial={{ opacity: 0, x, y }}
              animate={{ opacity: 1, x, y }}
              exit={{ opacity: 0 }}
              transition={{ x: mover, y: mover, opacity: { duration: calmo ? 0.15 : 0.25 } }}
            >
              <g transform={`rotate(${j.giro} ${CW / 2} ${CH / 2})`}>
                <motion.g
                  initial={calmo ? false : { scale: 1.16, rotate: 7, y: -16 }}
                  animate={{ scale: 1, rotate: 0, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.34, 1.5, 0.64, 1] }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                >
                  <path d={dobra ? `M0 0H${CW}V${CH - F}L${CW - F} ${CH}H0Z` : `M0 0H${CW}V${CH}H0Z`} fill={cor.fundo} filter="url(#sombra-postit)" />
                  <path d={dobra ? `M0 0H${CW}V${CH - F}L${CW - F} ${CH}H0Z` : `M0 0H${CW}V${CH}H0Z`} fill="url(#luz-postit)" />
                  {dobra && <path d={`M${CW - F} ${CH}L${CW} ${CH - F}H${CW - F}Z`} fill={cor.dobra} stroke="#00000022" strokeWidth="1" />}
                  {j.enfeite === "fita" && (
                    <rect x={CW / 2 - 38} y={-15} width={76} height={22} fill="#f6f3ea" fillOpacity=".72" stroke="#00000014" transform={`rotate(${j.giroFita} ${CW / 2} 0)`} />
                  )}
                  {j.enfeite === "ima" && (
                    <g>
                      <circle cx={CW / 2} cy={-4} r={12} fill={j.ima} stroke="#00000044" strokeWidth="1.5" />
                      <circle cx={CW / 2 - 4} cy={-8} r={4} fill="#fff" fillOpacity=".45" />
                    </g>
                  )}
                  {foto && <FotoColada id={c.id} href={foto} giro={j.giroFoto} epoca={epoca} pxEpoca={d.pxRodape} lEpoca={lEpoca} />}
                  {(() => {
                    // O número fica no canto: sobre a foto, quando há foto.
                    const nx = foto ? 3 : d.tx[1] - 2, ny = foto ? 3 : d.tx[1] - 2;
                    return (
                      <>
                        <rect x={nx} y={ny} width={d.num[0]} height={d.num[1]} rx="3" fill={A.tinta} />
                        <text x={nx + d.num[0] / 2} y={ny + d.num[1] / 2 + d.num[2] * 0.36} fontSize={d.num[2]} fontWeight="700" fill="#fff" textAnchor="middle" className="din">
                          {c.numero}
                        </text>
                      </>
                    );
                  })()}
                  {t.linhas.map((l, i) => (
                    <text key={i} x={foto ? FOTO.xTitulo : i ? d.tx[1] : d.tx[0]} y={yTitulo + i * passo} fontSize={t.px} fill={A.tinta} style={{ fontFamily: FONTE_MAO }}>
                      {l}
                    </text>
                  ))}
                  <circle cx={8 + d.chip} cy={by - d.chip + 3} r={d.chip} fill={corAutor} stroke={A.tinta} strokeWidth="2" />
                  <text x={8 + d.chip} y={by - d.chip + 3 + d.chip * 0.42} fontSize={d.chip * 1.15} fontWeight="700" fill={textoSobre(corAutor)} textAnchor="middle" className="helv">
                    {letras.get(c.autorMesa) ?? "?"}
                  </text>
                  <text x={d.xAutor} y={by} fontSize={d.pxRodape} fontWeight="700" fill={A.tinta} className="din">
                    {autor}
                  </text>
                  {epoca && !foto && (
                    <text x={xEpoca} y={by} fontSize={d.pxRodape} fontWeight="700" fill={A.tinta} textAnchor="end" className="din">
                      {epoca}
                    </text>
                  )}
                </motion.g>
              </g>
            </motion.g>
          );
        })}
      </AnimatePresence>
      <AnimatePresence>
        {ligValidas.map((l, i) => {
          const dd = curva(i);
          if (!dd) return null;
          const r = solucao[i]!;
          const nb = l.etiqueta === "nao_bate";
          return (
            <motion.g key={l.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.path d={dd} animate={{ d: dd }} transition={mover} fill="none" stroke={A.borda} strokeWidth="10" strokeOpacity=".75" strokeLinecap="round" />
              <motion.path
                d={dd}
                initial={calmo ? false : { pathLength: 0 }}
                animate={{ pathLength: 1, d: dd }}
                transition={calmo ? { duration: 0 } : { duration: 0.8 }}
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
          <motion.g key={l.id + "r"} initial={calmo ? false : { opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: calmo ? 0 : 0.6 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <Anel x={mx} y={my} r={m.anel} etiqueta={l.etiqueta} mesa={l.autorMesa} letras={letras.get(l.autorMesa) ?? "?"} />
          </motion.g>
        );
      })}
    </svg>
  );
}

/**
 * Foto impressa colada no cartão. Some a foto (erro, endereço quebrado) e fica o fundo com o ícone de câmera;
 * foto estreita, larga ou enorme é recortada para caber, sem mexer no título.
 */
function FotoColada({ id, href, giro, epoca, pxEpoca, lEpoca }: { id: string; href: string; giro: number; epoca?: string; pxEpoca: number; lEpoca: number }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [href]);
  const { x, y, w, h, borda: b } = FOTO;
  const clip = `foto-${id.replace(/[^\w-]/g, "")}`;
  const sw = lEpoca + 14, sh = pxEpoca + 4;
  return (
    <g transform={`rotate(${giro} ${x + w / 2} ${y + h / 2})`}>
      <rect x={x} y={y} width={w} height={h} fill="#fbfaf6" filter="url(#sombra-foto)" />
      <clipPath id={clip}>
        <rect x={x + b} y={y + b} width={w - 2 * b} height={h - 2 * b} />
      </clipPath>
      <rect x={x + b} y={y + b} width={w - 2 * b} height={h - 2 * b} fill="#2c3642" />
      <g transform={`translate(${x + w / 2} ${y + h / 2})`} fill="none" stroke="#8d9aa8" strokeWidth="3" strokeLinejoin="round">
        <rect x={-18} y={-11} width={36} height={25} rx="4" />
        <circle cx={0} cy={2} r={7} />
        <path d="M-7 -11l3-5h8l3 5" />
      </g>
      {!falhou && <image href={href} x={x + b} y={y + b} width={w - 2 * b} height={h - 2 * b} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} onError={() => setFalhou(true)} />}
      {epoca && (
        <g>
          <rect x={x + w - b - sw} y={y + h - b - sh} width={sw} height={sh} fill={A.tinta} fillOpacity=".88" />
          <text x={x + w - b - 7} y={y + h - b - 6} fontSize={pxEpoca} fontWeight="700" fill="#fff" textAnchor="end" className="din">
            {epoca}
          </text>
        </g>
      )}
    </g>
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
