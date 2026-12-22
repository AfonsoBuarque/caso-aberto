// Peças pequenas usadas em várias telas do celular.
import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { LIXEIRA } from "@caso-aberto/compartilhado";
import type { LembrancaNoArquivo, NomePedido, Pedido, PistaPublica, Resposta, VisaoCelular } from "@caso-aberto/compartilhado";
import { Conexao, guardado } from "../../comum/conexao";
import { semExemplo } from "../../comum/visual";

const CHAVE = "caso-aberto:celular";
export interface Sessao {
  token: string;
  codigo: string;
  /** A TV mandou o caso para a lixeira: a sessão fica guardada pelo prazo da lixeira, para voltar se ele for restaurado. */
  naLixeiraDesde?: number;
}
export function lerSessao(): Sessao | null {
  try {
    const s = JSON.parse(guardado.ler(CHAVE) ?? "null") as Sessao | null;
    return s?.naLixeiraDesde && Date.now() - s.naLixeiraDesde > LIXEIRA.dias * 24 * 60 * 60_000 ? null : s;
  } catch {
    return null;
  }
}
/** Token em uso. Fica fora do React porque a conexão lê na hora de reconectar. */
let token: string | null = null;
export const usarToken = (t: string | null) => void (token = t);
export const gravarSessao = (s: Sessao | null) => guardado.gravar(CHAVE, s && JSON.stringify(s));

export const conexao = new Conexao<VisaoCelular>(() => token);

export type Fazer = <N extends NomePedido>(nome: N, dados: Omit<Pedido<N>, "idCliente">) => Promise<Resposta<Record<string, unknown>>>;

export interface PropsTela {
  v: VisaoCelular;
  fazer: Fazer;
  avisar: (t: string) => void;
  /** Pedido no ar: os botões esperam para não mandar duas vezes. */
  ocupado: boolean;
}

/** Folha que sobe de baixo. Fecha no fundo escuro, no botão Fechar ou no Esc. */
// rodape fica fora da rolagem: a ação principal aparece sem precisar rolar o texto.
export function Folha({ titulo, fechar, children, rodape }: { titulo: string; fechar: () => void; children: ReactNode; rodape?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => antes?.focus?.();
  }, []);
  return (
    <motion.div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fechar}>
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className="flex max-h-[88%] flex-col bg-painel outline-none"
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Escape" && fechar()}
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-fio py-2 pr-2 pl-4">
          <h2 className="d text-[27px]">{titulo}</h2>
          <button className="bt shrink-0" onClick={fechar}>Fechar</button>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 pt-3">{children}</div>
        {rodape && <div className="shrink-0 border-t-2 border-fio px-4 pt-3">{rodape}</div>}
      </motion.div>
    </motion.div>
  );
}

const TRACOS = [
  "M12 5h24v38l-4-4-4 4-4-4-4 4-4-4-4 4zM17 14h14M17 21h14M17 28h8",
  "M4 13h40v7a4 4 0 000 8v7H4v-7a4 4 0 000-8zM31 13v4M31 21v5M31 31v4M11 21h13M11 27h9",
  "M8 8h32v32H8zM14 16h20M14 23h20M14 30h12",
  "M24 9a10 10 0 110 20 10 10 0 010-20zM31 27l10 12",
];
/** Imagem da pista; sem arquivo, um desenho neutro que não quer dizer nada sobre ela. */
export function Imagem({ p, tamanho, retrato }: { p: { id: string; imagem?: string }; tamanho: string; retrato?: boolean }) {
  // Retrato de pessoa: corta por cima, para o rosto não sumir.
  if (p.imagem) return <img src={p.imagem} alt="" className={`${tamanho} shrink-0 bg-img object-cover ${retrato ? "object-top" : ""}`} />;
  const n = [...p.id].reduce((s, c) => s + c.charCodeAt(0), 0) % TRACOS.length;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={`${tamanho} shrink-0 bg-img p-2`} fill="none" stroke="#22384b" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACOS[n]} />
    </svg>
  );
}

export function Secao({ titulo, children, vazio }: { titulo: string; children?: ReactNode; vazio?: string }) {
  return (
    <section>
      <h2 className="d mt-4 mb-2 table bg-painel px-3.5 py-1 text-[25px]">{titulo}</h2>
      {vazio ? <p className="faixa text-sub">{vazio}</p> : children}
    </section>
  );
}

export function LinhaPista({ p, estado, nota, abrir }: { p: PistaPublica; estado?: { t: string; forte?: boolean }; nota?: string; abrir: () => void }) {
  return (
    <button onClick={abrir} className="mb-2 flex w-full items-center gap-3 bg-papel p-2 text-left text-tinta">
      <Imagem p={p} tamanho="size-[66px]" />
      <span className="min-w-0 flex-1">
        <span className="d block text-[25px]">{semExemplo(p.titulo)}</span>
        {estado && <span className={`selo my-0.5 ${estado.forte ? "bg-tinta text-papel" : ""}`}>{estado.t}</span>}
        {(nota || p.epoca) && <span className="block text-[16px] leading-tight">{[p.epoca, nota].filter(Boolean).join(" · ")}</span>}
      </span>
    </button>
  );
}

export const Certo = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 10.5l4 4 8-9" />
  </svg>
);

/** A lembrança entra nas mesmas telas das pistas; corrigida, mostra as duas versões. */
export const comoPista = (l: LembrancaNoArquivo): PistaPublica => ({
  id: l.id,
  tipo: "comum",
  formato: "lembranca",
  rodada: l.rodada,
  titulo: l.titulo,
  epoca: `${l.pessoa}, ${l.selo}`,
  texto: l.versoes.length > 1 ? `Primeiro contou: “${l.versoes[0]!.texto}”\n\nDepois contou: “${l.versoes.at(-1)!.texto}”` : `“${l.versoes[0]?.texto ?? l.comeco}”`,
});

/** Todas as pistas que este celular pode ler, sem repetir. */
export function pistasVisiveis(v: VisaoCelular) {
  const m = new Map<string, PistaPublica>();
  for (const p of [...v.eu.pistas, ...pistasQueCuido(v), ...v.comuns, ...v.arquivo.pistas]) m.set(p.id, { ...m.get(p.id), ...p });
  for (const l of v.arquivo.lembrancas) m.set(l.id, comoPista(l));
  return m;
}

/** Pistas do ausente de quem esta mesa cuida. */
export const pistasQueCuido = (v: VisaoCelular) => (v.eu.cuido ?? []).flatMap((c) => c.pistas);

/** O que esta mesa ainda guarda: as pistas dela e as de quem ela cuida (trava 3). */
export const guardadasTodas = (v: VisaoCelular) => [...v.eu.pistas, ...pistasQueCuido(v)].filter((p) => !p.compartilhada);

/** "Compartilhar todas" do aviso de pistas guardadas. Para na primeira recusa. */
export const compartilharTodas = (v: VisaoCelular, fazer: Fazer) => async () => {
  for (const p of guardadasTodas(v)) if (!(await fazer("evidencia:compartilhar", { evidenciaId: p.id })).ok) return false;
  return true;
};

/**
 * Só em desenvolvimento: campos de localStorage "ensaio-visao" por cima da visão, para ver telas novas
 * antes de o servidor mandar esses campos. Em produção, devolve a visão como veio.
 */
export function comEnsaio(v: VisaoCelular): VisaoCelular {
  if (!import.meta.env.DEV) return v;
  try {
    const t = JSON.parse(localStorage.getItem("ensaio-visao") ?? "null") as (Partial<VisaoCelular> & { eu?: Partial<VisaoCelular["eu"]> }) | null;
    if (!t) return v;
    return { ...v, ...t, eu: { ...v.eu, ...t.eu, acusacao: { ...v.eu.acusacao, ...t.eu?.acusacao } } };
  } catch {
    return v;
  }
}
