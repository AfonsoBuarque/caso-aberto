// Texto que cabe na caixa: diminui a fonte, 1 px por vez, até o conteúdo da caixa não passar da borda.
// Mede antes de pintar (useLayoutEffect), então ninguém vê os passos. Volta ao tamanho máximo quando a `chave` muda
// e quando as fontes terminam de carregar (a medida muda com a fonte de verdade).
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export function useCaber<T extends HTMLElement>(max: number, min: number, chave: unknown) {
  const ref = useRef<T>(null);
  const [tam, setTam] = useState(max);
  const ultima = useRef<unknown>(chave);
  const [fontes, setFontes] = useState(0);
  const [sobra, setSobra] = useState(false);
  useEffect(() => {
    let vivo = true;
    void document.fonts?.ready.then(() => vivo && setFontes((n) => n + 1));
    return () => void (vivo = false);
  }, []);
  const ultimasFontes = useRef(fontes);
  useLayoutEffect(() => {
    if (ultima.current !== chave || ultimasFontes.current !== fontes) {
      ultima.current = chave;
      ultimasFontes.current = fontes;
      if (tam !== max) return setTam(max);
    }
    const el = ref.current;
    if (!el) return;
    const passa = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth;
    if (passa && tam > min) return setTam((t) => Math.max(min, t - 1));
    if (passa !== sobra) setSobra(passa);
  });
  return { ref, tam, sobra };
}

/**
 * Rolagem lenta e automática para o que nem com a fonte mínima coube: espera, desce devagar até o fim,
 * espera de novo e volta ao começo. Só liga quando `ligar` é verdadeiro.
 */
export function useRolarDevagar(ref: React.RefObject<HTMLElement | null>, ligar: boolean, pxPorSegundo = 18) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !ligar) return;
    let quadro = 0, espera: ReturnType<typeof setTimeout> | undefined;
    const descer = () => {
      let antes = performance.now(), pos = el.scrollTop;
      const passo = (agora: number) => {
        pos += ((agora - antes) / 1000) * pxPorSegundo;
        el.scrollTop = pos;
        antes = agora;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) espera = setTimeout(() => { el.scrollTop = 0; espera = setTimeout(descer, 10_000); }, 12_000);
        else quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
    };
    espera = setTimeout(descer, 10_000);
    return () => { cancelAnimationFrame(quadro); clearTimeout(espera); el.scrollTop = 0; };
  }, [ref, ligar, pxPorSegundo]);
}
