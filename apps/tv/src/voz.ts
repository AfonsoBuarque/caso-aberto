// Voz gravada na TV (Delegado e respostas do interrogatório), com dois cuidados:
// 1. O navegador pode barrar o som (TV recarregada sem clique): `mudo` avisa e o próximo clique em qualquer ponto toca.
// 2. TV que entra no meio da fala: o áudio começa do ponto em que a fala está. /midia não aceita pedido de trecho
//    (Range), então o navegador não consegue pular; nesse caso a TV baixa o arquivo inteiro (poucos KB) e pula nele.
import { useEffect, useRef, useState } from "react";

export function useVoz(src: string | undefined, restanteMs: number, volume = 1) {
  const ref = useRef<HTMLAudioElement>(null);
  const [mudo, setMudo] = useState(false);
  const [local, setLocal] = useState<string | null>(null);
  const restante = useRef(restanteMs);
  restante.current = restanteMs;
  const baixando = useRef(false);
  const localRef = useRef<string | null>(null);
  localRef.current = local;
  const srcRef = useRef(src);
  srcRef.current = src;

  const baixar = () => {
    if (baixando.current || !srcRef.current) return;
    baixando.current = true;
    const de = srcRef.current;
    fetch(de)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => { if (srcRef.current === de) setLocal(URL.createObjectURL(b)); })
      .catch(() => { baixando.current = false; });
  };

  /** Leva o áudio ao ponto da fala. Falso quando o navegador não consegue pular (sem Range): aí baixa
   *  o arquivo inteiro, e ele toca do ponto certo quando chegar. Áudio parado esperando o clique tem seekable vazio. */
  const alcancar = (el: HTMLAudioElement) => {
    const ponto = el.duration - restante.current / 1000;
    if (!Number.isFinite(ponto) || ponto <= el.currentTime + 1) return true;
    const ate = el.seekable.length ? el.seekable.end(el.seekable.length - 1) : 0;
    if (localRef.current || ate >= ponto) {
      el.currentTime = Math.min(ponto, el.duration);
      return true;
    }
    baixar();
    return false;
  };

  // Sem fala, fala acabada ou áudio que já chegou ao fim: nada a tocar (play() num áudio terminado recomeça do zero).
  const tocar = () => {
    const el = ref.current;
    if (!el || !srcRef.current || el.ended || restante.current <= 0) return;
    if (el.paused && !alcancar(el)) return;
    el.play().then(() => setMudo(false), () => setMudo(true));
  };

  useEffect(() => {
    setMudo(false);
    setLocal(null);
    localRef.current = null;
    baixando.current = false;
    if (src) tocar();
  }, [src]);

  useEffect(() => {
    if (!local) return;
    return () => URL.revokeObjectURL(local);
  }, [local]);

  useEffect(() => {
    if (!mudo) return;
    window.addEventListener("pointerdown", tocar);
    return () => window.removeEventListener("pointerdown", tocar);
  }, [mudo]);

  useEffect(() => {
    if (ref.current) ref.current.volume = volume;
  });
  const onLoadedMetadata = (e: { currentTarget: HTMLAudioElement }) => {
    e.currentTarget.volume = volume;
    void alcancar(e.currentTarget);
  };

  useEffect(() => {
    if (local) tocar();
  }, [local]);

  return { ref, mudo, tocar, src: local ?? src, onLoadedMetadata };
}
