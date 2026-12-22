// Posiciona as linhas e os símbolos do mural (versão em TS do esboço docs/esbocos, linhas.mjs).
// Regra: nenhuma linha passa por trás de outra evidência; nenhum símbolo cobre evidência,
// outro símbolo ou outra linha; o mínimo de cruzamentos.
export type Ponto = [number, number];
export type Caixa = [number, number, number, number];

export const MURAL: Caixa = [346, 64, 1228, 650]; // superfície branca do quadro com rodinhas v3 (branco medido: x 342–1578, y 58–716) (x, y, largura, altura); para acima dos ímãs e do apagador (y 720)
export const ROTULO: [number, number] = [76, 76];

/**
 * Molde do mural de post-its: grade, tamanho do post-it e quanto ele pode girar e sair do lugar.
 * Até 12 evidências (o limite de hoje, MURAL.maxCartoes): 4 x 3, título manuscrito de 40 px (mínimo 36).
 * 13 a 24 (só na prévia; o servidor não passa de 12): 6 x 4, post-it menor, giro e deslocamento menores.
 * A folga é o quanto o canto do post-it girado sai da caixa reta; as linhas e os anéis desviam dela.
 */
export interface Molde {
  cols: number;
  rows: number;
  card: [number, number];
  pad: [number, number];
  giro: number;
  desvio: [number, number];
  folga: number;
  pxTitulo: number[];
  /** Raio do anel com o símbolo da linha. */
  anel: number;
}
export const MOLDE_12: Molde = { cols: 4, rows: 3, card: [264, 132], pad: [22, 14], giro: 5, desvio: [8, 6], folga: 12, pxTitulo: [40, 36], anel: 34 };
export const MOLDE_24: Molde = { cols: 6, rows: 4, card: [186, 112], pad: [8, 4], giro: 2, desvio: [3, 2], folga: 3, pxTitulo: [36], anel: 24 };
export const molde = (capacidade: number) => (capacidade <= 12 ? MOLDE_12 : MOLDE_24);
export const CARTAO: [number, number] = MOLDE_12.card;

/** As vagas do mural (cols x rows). Devolve o canto de cima à esquerda. */
export function vagas(M: Caixa = MURAL, c: [number, number] = CARTAO, pad: [number, number] = MOLDE_12.pad, cols = 4, rows = 3): Ponto[] {
  const [x, y, w, h] = M;
  const px = (w - 2 * pad[0] - c[0]) / (cols - 1);
  const py = (h - 2 * pad[1] - c[1]) / (rows - 1);
  return Array.from({ length: cols * rows }, (_, n) => [x + pad[0] + (n % cols) * px, y + pad[1] + Math.floor(n / cols) * py] as Ponto);
}

function rng(s: number) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rota {
  pts: Ponto[];
  rotulo: Caixa;
  p: Ponto;
  q: Ponto;
  ctl: Ponto;
}
interface Candidato extends Rota {
  c: number;
  hard: number;
  pa: number;
  pb: number;
  id: number;
}

const NS = 25;
// Pontos da curva onde o anel pode ficar (de 25): quase todos, para achar um lugar limpo entre os post-its.
const TS = Array.from({ length: 19 }, (_, i) => i + 3);
const BENDS = [0, 0.07, -0.07, 0.14, -0.14, 0.21, -0.21, 0.28, -0.28, 0.35, -0.35, 0.42, -0.42];

/** pos: canto de cada cartão (por índice); arestas: pares de índices. */
export function rotas(pos: Ponto[], arestas: Array<[number, number]>, { M = MURAL, card = CARTAO, rot = ROTULO, keep = 60, starts = 6, folga = 0, anel = NaN } = {}): Rota[] {
  const [w, h] = card;
  const R: Caixa[] = pos.map(([x, y]) => [x, y, x + w, y + h]);
  // Os outros post-its, com a folga do giro: a linha e o anel desviam do canto que sai da caixa reta.
  const RX: Caixa[] = R.map(([a, b, c, d]) => [a - folga, b - folga, c + folga, d + folga]);
  const portas = ([x, y]: Ponto): Ponto[] => [
    ...[0.2, 0.5, 0.8].map((f) => [x + w * f, y] as Ponto),
    ...[0.2, 0.5, 0.8].map((f) => [x + w * f, y + h] as Ponto),
    ...[0.3, 0.7].map((f) => [x, y + h * f] as Ponto),
    ...[0.3, 0.7].map((f) => [x + w, y + h * f] as Ponto),
  ];
  const X0 = M[0] + 8, X1 = M[0] + M[2] - 8, Y0 = M[1] + 8, Y1 = M[1] + M[3] - 8;
  const [lw, lh] = rot;
  // Distância mínima do centro do anel à caixa do post-it (já com a folga do giro): raio, contorno e 4 px de ar.
  const raio = Number.isNaN(anel) ? (lw - 8) / 2 : anel;
  const precisa = raio * 1.09 + 4;
  let nid = 0;
  const todos: Candidato[][] = arestas.map(([a, b]) => {
    const A = portas(pos[a]!), B = portas(pos[b]!), c: Candidato[] = [];
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 10; j++)
        for (const bend of BENDS) {
          const p = A[i]!, q = B[j]!, dx = q[0] - p[0], dy = q[1] - p[1];
          const cx = (p[0] + q[0]) / 2 - dy * bend, cy = (p[1] + q[1]) / 2 + dx * bend;
          const pts: Ponto[] = [];
          let ln = 0, cost = Math.abs(bend) * 60, hard = 0;
          for (let s = 0; s < NS; s++) {
            const t = s / (NS - 1), u = 1 - t;
            const x = u * u * p[0] + 2 * t * u * cx + t * t * q[0], y = u * u * p[1] + 2 * t * u * cy + t * t * q[1];
            pts.push([x, y]);
            if (s) ln += Math.hypot(x - pts[s - 1]![0], y - pts[s - 1]![1]);
            if (x < X0 || x > X1 || y < Y0 || y > Y1) hard++;
            for (let n = 0; n < R.length; n++) {
              const me = n === a || n === b, m = me ? -3 : 5, r = me ? R[n]! : RX[n]!;
              if (x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m) {
                if (me) cost += 900;
                else hard++;
              }
            }
          }
          cost += ln * 0.5 + hard * 4000;
          // O anel pode ficar em vários pontos da curva; guarda só os 3 melhores desta curva.
          const lugares: Array<[number, number, number]> = [];
          const encurta = Math.max(0, (lw * Math.abs(dx)) / (ln + 1) + (lh * Math.abs(dy)) / (ln + 1) + 36 - ln) * 12;
          for (const t of TS) {
            const [mx, my] = pts[t]!;
            let lc = cost + encurta + Math.abs(t - 12) * 3, lh2 = hard;
            // Anel em cima de post-it esconde texto: pior que dois anéis encostados, e pior quanto mais fundo entra.
            for (const r of RX) {
              const ex = r[0] - mx > 0 ? r[0] - mx : mx - r[2] > 0 ? mx - r[2] : 0;
              if (ex >= precisa) continue;
              const ey = r[1] - my > 0 ? r[1] - my : my - r[3] > 0 ? my - r[3] : 0;
              if (ey >= precisa || ex * ex + ey * ey >= precisa * precisa) continue;
              lc += 6000 + (precisa - Math.sqrt(ex * ex + ey * ey)) * 120;
              lh2++;
            }
            if (mx - lw / 2 < X0 || mx + lw / 2 > X1 || my - lh / 2 < Y0 || my + lh / 2 > Y1) {
              lc += 3000;
              lh2++;
            }
            if (lugares.length < 3 || lc < lugares[2]![0]) {
              lugares.push([lc, lh2, t]);
              lugares.sort((u, v) => u[0] - v[0]);
              if (lugares.length > 3) lugares.pop();
            }
          }
          for (const [lc, lh2, t] of lugares) {
            const [mx, my] = pts[t]!;
            c.push({ c: lc, hard: lh2, pts, rotulo: [mx - lw / 2, my - lh / 2, mx + lw / 2, my + lh / 2], pa: a * 10 + i, pb: b * 10 + j, p, q, ctl: [cx, cy], id: 0 });
          }
        }
    c.sort((u, v) => u.c - v.c);
    const k = c.slice(0, keep);
    k.forEach((x) => (x.id = nid++));
    return k;
  });
  const f = (o: Ponto, p: Ponto, q: Ponto) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const cruza = (a: Candidato, b: Candidato) => {
    let n = 0;
    for (let i = 0; i < 24; i += 3)
      for (let j = 0; j < 24; j += 3) {
        const p1 = a.pts[i]!, p2 = a.pts[i + 3]!, p3 = b.pts[j]!, p4 = b.pts[j + 3]!;
        if (f(p1, p2, p3) * f(p1, p2, p4) < 0 && f(p3, p4, p1) * f(p3, p4, p2) < 0) n++;
      }
    return n;
  };
  const encosta = (a: Candidato, b: Candidato) =>
    a.rotulo[0] < b.rotulo[2] + 5 && a.rotulo[2] > b.rotulo[0] - 5 && a.rotulo[1] < b.rotulo[3] + 5 && a.rotulo[3] > b.rotulo[1] - 5;
  const sob = (l: Candidato, p: Candidato) =>
    p.pts.some(([x, y], i) => {
      if (!i) return false;
      const [u, v] = p.pts[i - 1]!;
      for (let k = 0; k < 1; k += 0.2) {
        const X = u + (x - u) * k, Y = v + (y - v) * k;
        if (X > l.rotulo[0] - 6 && X < l.rotulo[2] + 6 && Y > l.rotulo[1] - 6 && Y < l.rotulo[3] + 6) return true;
      }
      return false;
    });
  const memo = new Map<number, number>();
  const par = (a: Candidato, b: Candidato) => {
    const k = a.id < b.id ? a.id * nid + b.id : b.id * nid + a.id;
    let v = memo.get(k);
    if (v === undefined) {
      v = cruza(a, b) * 70 + (encosta(a, b) ? 3000 : 0) + (sob(a, b) || sob(b, a) ? 400 : 0) + ([a.pa, a.pb].some((x) => x === b.pa || x === b.pb) ? 45 : 0);
      memo.set(k, v);
    }
    return v;
  };
  const r = rng(1), E = todos.length;
  let melhor: [number, Candidato[]] | null = null;
  for (let st = 0; st < starts; st++) {
    const cur = todos.map((l) => (st ? l[Math.floor(r() ** 2 * l.length)]! : l[0]!));
    let tot = Infinity;
    for (let it = 0; it < 12; it++) {
      const ord = [...Array(E).keys()].sort(() => r() - 0.5);
      for (const k of ord) {
        let bc = Infinity, bi: Candidato | null = null;
        for (const c of todos[k]!) {
          let v = c.c;
          if (v >= bc) break;
          for (let j = 0; j < E && v < bc; j++) if (j !== k) v += par(c, cur[j]!);
          if (v < bc) {
            bc = v;
            bi = c;
          }
        }
        if (bi) cur[k] = bi;
      }
      let v = 0;
      for (let i = 0; i < E; i++) {
        v += cur[i]!.c;
        for (let j = 0; j < i; j++) v += par(cur[i]!, cur[j]!);
      }
      if (v >= tot - 1e-6) break;
      tot = v;
    }
    if (!melhor || tot < melhor[0]) melhor = [tot, [...cur]];
  }
  // Afasta a ponta da linha 7 px da borda do cartão, para o pino aparecer.
  const fora = (p: Ponto, c: Ponto): Ponto => {
    const d = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    return [p[0] + ((c[0] - p[0]) / d) * 7, p[1] + ((c[1] - p[1]) / d) * 7];
  };
  return (melhor?.[1] ?? []).map((c) => ({ pts: c.pts, rotulo: c.rotulo, ctl: c.ctl, p: fora(c.p, c.ctl), q: fora(c.q, c.ctl) }));
}

/** Nota rápida do mural com linhas retas: cruzamentos e linhas que passam atrás de outro cartão. */
function embolo(vaga: Map<string, number>, ligacoes: Array<{ cartaoA: string; cartaoB: string }>, V: Ponto[], [w, h]: [number, number] = CARTAO) {
  const centro = (id: string): Ponto => {
    const [x, y] = V[vaga.get(id)!]!;
    return [x + w / 2, y + h / 2];
  };
  const f = (o: Ponto, p: Ponto, q: Ponto) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  let nota = 0, comprimento = 0;
  const retas = ligacoes.map((l) => ({ a: l.cartaoA, b: l.cartaoB, p: centro(l.cartaoA), q: centro(l.cartaoB) }));
  retas.forEach((r, i) => {
    comprimento += Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]);
    for (const id of vaga.keys()) {
      if (id === r.a || id === r.b) continue;
      const [cx, cy] = centro(id);
      for (let t = 0.1; t < 0.95; t += 0.1) {
        const x = r.p[0] + (r.q[0] - r.p[0]) * t, y = r.p[1] + (r.q[1] - r.p[1]) * t;
        if (Math.abs(x - cx) < w / 2 && Math.abs(y - cy) < h / 2) {
          nota += 1;
          break;
        }
      }
    }
    for (let j = 0; j < i; j++) {
      const s = retas[j]!;
      if (r.a === s.a || r.a === s.b || r.b === s.a || r.b === s.b) continue;
      if (f(r.p, r.q, s.p) * f(r.p, r.q, s.q) < 0 && f(s.p, s.q, r.p) * f(s.p, s.q, r.q) < 0) nota += 1;
    }
  });
  return nota + comprimento / 100_000; // o comprimento só desempata
}

/**
 * Chegou uma ligação nova: se ela embola o mural, tenta mudar 1 cartão para uma vaga livre
 * ou trocar 2 de lugar. Só mexe quando o mural melhora de verdade. Altera `vaga`.
 */
export function arrumar(vaga: Map<string, number>, ligacoes: Array<{ cartaoA: string; cartaoB: string }>, nova: { cartaoA: string; cartaoB: string }, V: Ponto[], card: [number, number] = CARTAO) {
  const antes = embolo(vaga, ligacoes, V, card);
  if (antes < 1) return;
  const porVaga = new Map([...vaga].map(([id, v]) => [v, id]));
  let melhor = antes - 0.99, troca: [string, number] | null = null;
  // Primeiro os dois cartões da linha nova; depois, qualquer outro.
  const ordem = [nova.cartaoA, nova.cartaoB, ...[...vaga.keys()].filter((id) => id !== nova.cartaoA && id !== nova.cartaoB)];
  for (const id of ordem) {
    for (let v = 0; v < V.length; v++) {
      if (v === vaga.get(id)) continue;
      const t = new Map(vaga), outro = porVaga.get(v);
      t.set(id, v);
      if (outro) t.set(outro, vaga.get(id)!);
      // Mover 2 cartões vale menos que mover 1.
      const nota = embolo(t, ligacoes, V, card) + (outro ? 0.3 : 0);
      if (nota < melhor) {
        melhor = nota;
        troca = [id, v];
      }
    }
  }
  if (!troca) return;
  const [id, v] = troca, outro = porVaga.get(v), de = vaga.get(id)!;
  vaga.set(id, v);
  if (outro) vaga.set(outro, de);
}
