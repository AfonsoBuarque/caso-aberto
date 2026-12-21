// Capítulo da visita: o que a TV e o celular usam em comum. Os tipos vêm de compartilhado/.
import { useEffect, useState } from "react";
import type { MotivoVisita, PistaPublica, VisaoVisita } from "@caso-aberto/compartilhado";

export type Lembranca = VisaoVisita["lembrancas"][number];
export const NOME_MOTIVO: Record<MotivoVisita, string> = { hora: "Hora", objeto: "Objeto", lugar: "Lugar", pessoa: "Pessoa" };

/** A ordem é a mesma para toda prova: ouvindo, lembrando, falando. Depende só do momento, nunca do resultado. */
export type Expressao = "ouvindo" | "lembrando" | "falando";
const FALANDO_MS = 8000;
export function useExpressao(q: VisaoVisita): Expressao {
  const id = q.fala?.id;
  const [calada, setCalada] = useState<string>();
  useEffect(() => {
    if (!id) return;
    const t = setTimeout(() => setCalada(id), FALANDO_MS);
    return () => clearTimeout(t);
  }, [id]);
  return q.lembrandoAte !== null ? "lembrando" : id && id !== calada ? "falando" : "ouvindo";
}

/** A época aparece em toda prova. Se o caso esqueceu de dizer, a tela avisa em vez de deixar um buraco. */
export const epocaDe = (p: Pick<PistaPublica, "epoca">) => p.epoca ?? "época ?";
/** "Documento, capítulo 1", sem vírgula solta quando falta o formato. */
export const formatoECapitulo = (p: Pick<PistaPublica, "formato" | "rodada">) => [NOME_FORMATO[p.formato ?? ""], `capítulo ${p.rodada}`].filter(Boolean).join(", ");

export const NOME_FORMATO: Record<string, string> = { foto: "Foto", documento: "Documento", objeto: "Objeto", audio: "Áudio" };

const TRACO: Record<string, string> = {
  foto: "M5 9h38v30H5zM5 33l11-11 9 9 6-6 12 11M33 16a3 3 0 110 6 3 3 0 010-6z",
  documento: "M11 5h19l8 8v30H11zM30 5v8h8M17 21h15M17 28h15M17 35h9",
  objeto: "M5 15l19-9 19 9v19l-19 9-19-9zM5 15l19 9 19-9M24 24v19",
  audio: "M7 20v8M14 13v22M21 8v32M28 15v18M35 11v26M42 20v8",
};
/** Desenho neutro por formato, igual para todas as provas daquele formato. */
export function DesenhoProva({ p, className }: { p: Pick<PistaPublica, "formato" | "imagem">; className?: string }) {
  if (p.imagem) return <img src={p.imagem} alt="" className={className} style={{ objectFit: "cover" }} />;
  return (
    <svg viewBox="-8 -8 64 64" aria-hidden="true" className={className} style={{ background: "#c2cfd9" }} fill="none" stroke="#22384b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACO[p.formato ?? ""] ?? TRACO.documento} />
    </svg>
  );
}
