// Delegado Chefe: quadro no canto inferior esquerdo, sem cobrir o mural nem o relógio.
// Rosto muda com a expressão (só depende do momento da partida), legenda e tempo da fala.
// Voz gravada quando a fala tem (fala.audio); sem ela, só a legenda. O relógio do capítulo não para.
import { AnimatePresence, motion } from "motion/react";
import type { DelegadoNaTela, ExpressaoDelegado } from "@caso-aberto/compartilhado";
import { A, semExemplo } from "../../comum/visual";
import { useVoz } from "./voz";
import { useCaber } from "./caber";

/** Rostos aprovados pelo Afonso (arte/personagens/delegado-chefe), recortados em busto com fundo transparente. */
const ROSTO: Record<ExpressaoDelegado, string> = {
  neutra: `${import.meta.env.BASE_URL}delegado/neutra.webp`,
  desconfiada: `${import.meta.env.BASE_URL}delegado/desconfiada.webp`,
  apressada: `${import.meta.env.BASE_URL}delegado/apressada.webp`,
};

/** Falas têm de 20 a 40 palavras; a letra diminui para a legenda nunca ser cortada. */
const tamanhoLegenda = (t: string) => (t.length <= 150 ? 32 : t.length <= 200 ? 28 : t.length <= 260 ? 25 : 22);

/** estreito: no interrogatório, só o canto embaixo do retrato (600 px); a legenda diminui até caber. */
export function Delegado({ fala, nome, imagem, restanteMs, duracaoMs, estreito = false }: { fala: DelegadoNaTela | null; nome: string; imagem?: string; restanteMs: number; duracaoMs: number; estreito?: boolean }) {
  const visivel = !!fala && restanteMs > 0;
  // Voz do mesmo jeito das respostas do interrogatório (aviso de som bloqueado, entrada no meio da fala).
  const voz = useVoz(visivel ? fala?.audio : undefined, restanteMs);
  const caber = useCaber<HTMLDivElement>(fala ? tamanhoLegenda(fala.texto) : 32, 18, `${fala?.id}:${estreito}`);
  return (
    <AnimatePresence>
      {visivel && fala && (
        <motion.section
          key={fala.id}
          className={estreito ? "delegado estreito" : "delegado"}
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
          <div ref={caber.ref} className="delegado-texto">
            <p className="delegado-nome">
              {semExemplo(nome)}
              {voz.mudo && fala.audio && <span className="delegado-mudo">Som bloqueado: clique na TV</span>}
            </p>
            <p className="delegado-legenda" style={{ fontSize: caber.tam }}>{semExemplo(fala.texto)}</p>
            <div className="delegado-tempo" aria-hidden="true">
              <div style={{ width: `${Math.max(0, Math.min(100, (restanteMs / Math.max(1, duracaoMs)) * 100))}%`, background: A.acento }} />
            </div>
          </div>
          {fala.audio && <audio ref={voz.ref} src={voz.src} autoPlay onLoadedMetadata={voz.onLoadedMetadata} />}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
