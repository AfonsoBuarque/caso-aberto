// Delegado Chefe: quadro no canto inferior esquerdo, sem cobrir o mural nem o relógio.
// Protótipo: imagem provisória, legenda e tempo da fala; sem voz. O relógio do capítulo não para.
import { AnimatePresence, motion } from "motion/react";
import type { DelegadoNaTela } from "@caso-aberto/compartilhado";
import { A, semExemplo } from "../../comum/visual";

function Provisoria() {
  return (
    <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
      <rect width="160" height="160" fill="#1d3a55" />
      <path d="M0 160c8-42 38-58 80-58s72 16 80 58z" fill="#0a1018" />
      <path d="M62 104l18 28 18-28" fill="#eef5fb" />
      <path d="M76 108h8l3 34-7 8-7-8z" fill="#ff6d3f" />
      <circle cx="80" cy="66" r="30" fill="#c2cfd9" />
      <path d="M44 52c8-24 64-24 72 0l-6 4H50z" fill="#0a1018" />
      <path d="M38 54h84" stroke="#0a1018" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

/** Falas têm de 20 a 40 palavras; a letra diminui para a legenda nunca ser cortada. */
const tamanhoLegenda = (t: string) => (t.length <= 150 ? 32 : t.length <= 200 ? 28 : t.length <= 260 ? 25 : 22);

export function Delegado({ fala, nome, imagem, restanteMs, duracaoMs }: { fala: DelegadoNaTela | null; nome: string; imagem?: string; restanteMs: number; duracaoMs: number }) {
  const visivel = !!fala && restanteMs > 0;
  return (
    <AnimatePresence>
      {visivel && fala && (
        <motion.section
          key={fala.id}
          className="delegado"
          initial={{ opacity: 0, x: -60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -60 }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
          aria-live="polite"
        >
          <div className="delegado-foto">
            {fala.imagem || imagem ? <img src={fala.imagem || imagem} alt="" width={160} height={160} /> : <Provisoria />}
            <span className="provisoria">imagem provisória</span>
          </div>
          <div className="delegado-texto">
            <p className="delegado-nome">
              {semExemplo(nome)}
              {/* Só depende do momento da partida, nunca da pista. Vira o rosto certo quando houver arte. */}
              <span className="delegado-expr"> · expressão {fala.expressao}</span>
            </p>
            <p className="delegado-legenda" style={{ fontSize: tamanhoLegenda(fala.texto) }}>{semExemplo(fala.texto)}</p>
            <div className="delegado-tempo" aria-hidden="true">
              <div style={{ width: `${Math.max(0, Math.min(100, (restanteMs / Math.max(1, duracaoMs)) * 100))}%`, background: A.acento }} />
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
