// Delegado Chefe: quadro no canto inferior esquerdo, sem cobrir o mural nem o relógio.
// Rosto muda com a expressão (só depende do momento da partida), legenda e tempo da fala; sem voz.
// O relógio do capítulo não para.
import { AnimatePresence, motion } from "motion/react";
import type { DelegadoNaTela, ExpressaoDelegado } from "@caso-aberto/compartilhado";
import { A, semExemplo } from "../../comum/visual";

/** Rostos aprovados pelo Afonso (arte/personagens/delegado-chefe), recortados em busto com fundo transparente. */
const ROSTO: Record<ExpressaoDelegado, string> = {
  neutra: `${import.meta.env.BASE_URL}delegado/neutra.webp`,
  // PROVISÓRIA: reprovada na checagem de IP; trocar antes da versão final.
  desconfiada: `${import.meta.env.BASE_URL}delegado/desconfiada.webp`,
  apressada: `${import.meta.env.BASE_URL}delegado/apressada.webp`,
};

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
            {/* Imagem própria da fala vence; senão, o rosto da expressão. */}
            <img src={fala.imagem || ROSTO[fala.expressao] || imagem || ROSTO.neutra} alt="" width={170} height={206} />
          </div>
          <div className="delegado-texto">
            <p className="delegado-nome">{semExemplo(nome)}</p>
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
