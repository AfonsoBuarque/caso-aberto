// Endereço que vai no QR. Ordem: o endereço pelo qual a TV abriu a página (se não for localhost
// nem *.kiri.local, que os celulares não encontram), depois o IP que o jogo.sh gravou, senão um aviso na TV. Lido na hora: o IP pode mudar.
import { readFile } from "node:fs/promises";
import QRCode from "qrcode";

const local = /^(localhost|127\.|\[?::1\]?|0\.0\.0\.0)|\.kiri\.local(:\d+)?$/i;

export interface EnderecoQr {
  enderecoQr: string;
  qrSvg: string;
  avisoEndereco: string | null;
}

export async function enderecoDaSala(opcoes: {
  codigo: string;
  hostDaTv?: string;
  arquivo: string;
  portaPublica: number;
}): Promise<EnderecoQr> {
  let base: string | null = null;
  if (opcoes.hostDaTv && !local.test(opcoes.hostDaTv)) base = `http://${opcoes.hostDaTv}`;
  if (!base) {
    const ip = (await readFile(opcoes.arquivo, "utf8").catch(() => "")).trim();
    if (/^[\d.]+$/.test(ip) || /^[\w.-]+$/.test(ip)) base = ip ? `http://${ip}:${opcoes.portaPublica}` : null;
  }
  if (!base) {
    const enderecoQr = `http://localhost:${opcoes.portaPublica}/m/?sala=${opcoes.codigo}`;
    return {
      enderecoQr,
      qrSvg: "",
      avisoEndereco: "Não achei o endereço desta máquina na rede de casa. Rode ./jogo.sh ip e recarregue a TV.",
    };
  }
  const enderecoQr = `${base}/m/?sala=${opcoes.codigo}`;
  return { enderecoQr, qrSvg: await qr(enderecoQr), avisoEndereco: null };
}

const cacheQr = new Map<string, Promise<string>>();
function qr(texto: string) {
  let p = cacheQr.get(texto);
  if (!p) {
    p = QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
    cacheQr.set(texto, p);
  }
  return p;
}
