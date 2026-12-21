// Mantém a tela do celular acesa. A página abre em http na rede de casa, onde o recurso oficial
// (Wake Lock) não existe. O truque é tocar um vídeo minúsculo, com faixa de som vazia.
// Sem "loop" e sem "muted": o iPhone costuma ignorar vídeos assim. Só começa depois de um toque.
let video: HTMLVideoElement | null = null;

export function manterAcordado() {
  if (!video) {
    video = document.createElement("video");
    video.src = `${import.meta.env.BASE_URL}acordado.mp4`;
    video.setAttribute("playsinline", "");
    video.setAttribute("aria-hidden", "true");
    video.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:.01;pointer-events:none";
    video.addEventListener("timeupdate", () => {
      if (video && video.currentTime > 8) video.currentTime = Math.random();
    });
    document.body.append(video);
  }
  if (video.paused) video.play().catch(() => {});
}

/** Religa a cada toque: depois de recarregar ou de trocar de aplicativo, o vídeo fica parado. */
export function vigiarToques() {
  document.addEventListener("click", manterAcordado);
  return () => document.removeEventListener("click", manterAcordado);
}
