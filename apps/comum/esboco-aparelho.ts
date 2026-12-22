// ESBOÇO do capítulo do aparelho, sem servidor. Tudo aqui é texto de exemplo, inventado para testar a tela; não é de nenhum caso.
// As janelas do mesmo navegador se acertam pelo localStorage. Abrir em /tv/?esboco=aparelho e /m/?esboco=aparelho&mesa=1.
// ?etapa=erradas | dica | votando | aberto congela um momento para captura. A senha do esboço é "exemplo".
import { useEffect, useMemo, useState } from "react";
import { SENHA, type NomePedido, type Pedido, type VisaoAparelho } from "@caso-aberto/compartilhado";
import { DETETIVES } from "./esboco-visita";

export { DETETIVES };
export const CAPITULO_AP = { numero: 4, total: 7, titulo: "Exemplo: o celular trancado" };
const SENHA_ESBOCO = "exemplo";
const DICAS = ["Exemplo: é a palavra que aparece em todo esboço.", "Exemplo: tem 7 letras e começa com E."];
const PRESENTES = DETETIVES.length, METADE = Math.ceil(PRESENTES / 2);

type NomeAp = Extract<NomePedido, `senha:${string}`>;
export type PedirAparelho = <N extends NomeAp>(nome: N, dados: Omit<Pedido<N>, "idCliente">) => Promise<{ ok: boolean; mensagem?: string }>;
interface Gravada { nome: NomeAp; mesa: number; dados: { palpite?: string; quero?: boolean } }

const normal = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Refaz o capítulo a partir das jogadas, com as mesmas regras do servidor (senha.ts). */
export function verAparelho(acoes: Gravada[]): VisaoAparelho {
  const erradas: VisaoAparelho["erradas"] = [];
  let abriu: VisaoAparelho["abriu"] = null, usadas = 0, votos: number[] = [];
  for (const a of acoes) {
    if (abriu) break;
    if (a.nome === "senha:tentar") {
      const n = normal(a.dados.palpite ?? "");
      if (!n || erradas.some((e) => normal(e.palpite) === n)) continue;
      if (n === SENHA_ESBOCO) abriu = { como: "senha", mesa: a.mesa };
      else erradas.push({ palpite: (a.dados.palpite ?? "").trim(), mesa: a.mesa });
    } else if (erradas.length >= SENHA.erradasParaDica) {
      votos = a.dados.quero === false ? votos.filter((m) => m !== a.mesa) : [...new Set([...votos, a.mesa])];
      if (votos.length >= METADE) {
        votos = [];
        usadas++;
        if (usadas > DICAS.length) abriu = { como: "dica", mesa: null };
      }
    }
  }
  return {
    nome: "Exemplo: celular da Lia",
    tela: "Digite a senha para desbloquear",
    aberto: !!abriu,
    abriu,
    erradas,
    dica: { liberada: !abriu && erradas.length >= SENHA.erradasParaDica, textos: DICAS.slice(0, usadas), abreNaProxima: usadas >= DICAS.length, mesas: votos, precisa: METADE },
  };
}

/** Momentos fixos para captura. */
function congelado(etapa: string): Gravada[] {
  const t = (mesa: number, palpite: string): Gravada => ({ nome: "senha:tentar", mesa, dados: { palpite } });
  const d = (mesa: number): Gravada => ({ nome: "senha:pedir_dica", mesa, dados: { quero: true } });
  const tres = [t(1, "lia2026"), t(3, "Rosa 1987"), t(2, "cachorro")];
  if (etapa === "erradas") return tres.slice(0, 2);
  if (etapa === "votando") return [...tres, d(2)];
  if (etapa === "dica") return [...tres, d(2), d(3), t(4, "esboço")];
  if (etapa === "aberto") return [...tres, d(2), d(3), t(3, "Exemplo")];
  return [];
}

const CHAVE = "caso-aberto:esboco-aparelho";
const ler = (): Gravada[] => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Gravada[];
  } catch {
    return [];
  }
};

export function useEsbocoAparelho() {
  const etapa = new URLSearchParams(location.search).get("etapa") ?? "";
  const [acoes, setAcoes] = useState(() => (etapa ? congelado(etapa) : ler()));
  useEffect(() => {
    const f = () => !etapa && setAcoes(ler());
    addEventListener("storage", f);
    return () => removeEventListener("storage", f);
  }, [etapa]);
  const gravar = (l: Gravada[]) => (etapa || localStorage.setItem(CHAVE, JSON.stringify(l)), setAcoes(l));
  const aparelho = useMemo(() => verAparelho(acoes), [acoes]);
  const pedirPor = (mesa: number): PedirAparelho => async (nome, dados) => {
    const d = dados as Gravada["dados"];
    if (aparelho.aberto) return { ok: false, mensagem: "Não há aparelho trancado agora." };
    if (nome === "senha:tentar") {
      const n = normal(d.palpite ?? "");
      if (!n) return { ok: false, mensagem: "Use letras ou números." };
      if (aparelho.erradas.some((e) => normal(e.palpite) === n)) return { ok: false, mensagem: "Essa senha já foi tentada." };
    } else if (!aparelho.dica.liberada) return { ok: false, mensagem: "A dica aparece depois de 3 senhas erradas diferentes." };
    gravar([...(etapa ? acoes : ler()), { nome, mesa, dados: d }]);
    return { ok: true, ...(nome === "senha:tentar" ? { certa: normal(d.palpite ?? "") === SENHA_ESBOCO } : {}) };
  };
  return { aparelho, pedirPor, recomecar: () => gravar([]) };
}
