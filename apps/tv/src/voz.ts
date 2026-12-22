// Voz gravada na TV (Delegado e respostas do interrogatório), com dois cuidados:
// 1. O navegador pode barrar o som (TV recarregada sem clique): `mudo` avisa e o próximo clique em qualquer ponto toca.
// 2. TV que entra no meio da fala: o áudio começa do ponto em que a fala está. /midia não aceita pedido de trecho
//    (Range), então o navegador não consegue pular; nesse caso a TV baixa o arquivo inteiro (poucos KB) e pula nele.
import { useEffect, useRef, useState } from "react";

export function useVoz(src: string | undefined, restanteMs: number) {
  const ref = useRef<HTMLAudioElement>(null);
  const [mudo, setMudo] = useState(false);
  const [local, setLocal] = useState<string | null>(null);
  const restante = useRef(restanteMs);
  restante.current = restanteMs;
  const baixando = useRef(false);

  const tocar = () => {
    const el = ref.current;
    if (!el) return;
    // Parado esperando o clique, o áudio ficou para trás: alcança a fala antes de tocar.
    const ponto = el.duration - restante.current / 1000;
    if (el.paused && Number.isFinite(ponto) && ponto > el.currentTime + 1) el.currentTime = Math.min(ponto, el.duration);
    el.play().then(() => setMudo(false), () => setMudo(true));
  };

  useEffect(() => {
    setMudo(false);
    setLocal(null);
    baixando.current = false;
    tocar();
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

  const onLoadedMetadata = (e: { currentTarget: HTMLAudioElement }) => {
    const el = e.currentTarget;
    const ponto = el.duration - restante.current / 1000;
    if (!Number.isFinite(ponto) || ponto <= 1) return;
    el.currentTime = Math.min(ponto, el.duration);
    if (local || baixando.current || Math.abs(el.currentTime - ponto) < 0.5) return;
    // O pulo não pegou: baixa inteiro e toca dali.
    baixando.current = true;
    fetch(src!)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => setLocal(URL.createObjectURL(b)))
      .catch(() => undefined);
  };

  useEffect(() => {
    if (local) tocar();
  }, [local]);

  return { ref, mudo, tocar, src: local ?? src, onLoadedMetadata };
}
