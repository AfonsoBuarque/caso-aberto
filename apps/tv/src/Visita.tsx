// Capítulo da visita na TV. Medidas da ficha do Pixel (arte/personagens/josue-damasceno/FICHA.md):
// pessoa à esquerda, provas e lembranças à direita, legenda sobre a mesa, mesas dos detetives embaixo.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { PistaPublica, VisaoVisita } from "@caso-aberto/compartilhado";
import { usePalco } from "./App";
import { useCaber } from "./caber";
import { A, corMesa, mmss, textoSobre } from "../../comum/visual";
import { CAPITULO, DETETIVES, PROVAS, useEsbocoVisita } from "../../comum/esboco-visita";
import { DesenhoProva, NOME_FORMATO, NOME_MOTIVO, epocaDe, useExpressao, type Expressao, type Lembranca } from "../../comum/visita";

/**
 * Sala e pessoa provisórias. Entre expressões só mudam olhos e boca, como nas fotos que virão.
 * Com retrato no caso (pessoa.imagem), a pessoa desenhada sai e o retrato fica num quadro, até a sala de verdade chegar.
 */
function Sala({ expressao, comRetrato }: { expressao: Expressao; comRetrato: boolean }) {
  const olhar = expressao === "lembrando" ? 6 : 0;
  return (
    <svg viewBox="0 0 1920 1080" className="camada" aria-hidden="true">
      <rect width="1920" height="1080" fill="#3d5063" />
      <rect y="560" width="1920" height="520" fill="#2c3b4a" />
      <g>
        <rect x="56" y="112" width="170" height="130" fill="#b7c9d6" />
        <path d="M84 112v130M113 112v130M141 112v130M170 112v130M198 112v130" stroke="#1b2733" strokeWidth="6" />
      </g>
      {!comRetrato && <g>
      <rect x="330" y="470" width="340" height="330" rx="18" fill="#161f29" />
      <path d="M196 812c0-190 70-262 210-286h188c140 24 210 96 210 286z" fill="#b4b7ba" />
      <path d="M440 440h120v84c0 40-120 40-120 0z" fill="#83593f" />
      <path d="M430 530c30 46 110 46 140 0" fill="none" stroke="#94989c" strokeWidth="10" />
      <g>
        <ellipse cx="376" cy="318" rx="24" ry="42" fill="#83593f" />
        <ellipse cx="624" cy="318" rx="24" ry="42" fill="#83593f" />
        <path d="M384 270c0-190 232-190 232 0v66c0 100-60 160-116 160s-116-60-116-160z" fill="#96694a" />
        <path d="M384 290c-14-180 246-180 232 0-6-44-26-78-46-92-44-18-96-18-140 0-20 14-40 48-46 92z" fill="#c9c7c2" />
        <path d="M424 282h52M524 282h52" stroke="#c9c7c2" strokeWidth="9" strokeLinecap="round" />
        <g fill="#f1ece4"><ellipse cx="450" cy="314" rx="21" ry={12 - olhar} /><ellipse cx="550" cy="314" rx="21" ry={12 - olhar} /></g>
        <g fill="#3a2616"><circle cx="450" cy={314 + olhar / 2} r={9 - olhar / 2} /><circle cx="550" cy={314 + olhar / 2} r={9 - olhar / 2} /></g>
        <path d="M500 306v66c0 10-16 12-20 8" fill="none" stroke="#6f4a33" strokeWidth="6" strokeLinecap="round" />
        <path d="M446 412c20-20 88-20 108 0z" fill="#d9d7d2" />
        {expressao === "falando" ? <ellipse cx="500" cy="430" rx="26" ry="10" fill="#3d1f18" /> : <path d="M472 428h56" stroke="#5b3426" strokeWidth="6" strokeLinecap="round" />}
      </g>
      </g>}
      <path d="M0 800h1920v280H0z" fill="#1a232d" />
      <path d="M0 800h1920" stroke="#5a7a94" strokeWidth="3" />
      {!comRetrato && <g>
      <path d="M392 800c-10-50 60-70 108-46 48-24 118-4 108 46z" fill="#96694a" />
      <path d="M500 756v44" stroke="#6f4a33" strokeWidth="5" />
      </g>}
    </svg>
  );
}

/** `atual`: a lembrança da última prova posta na mesa, tenha ajudado ou não. */
function Linha({ l, atual, selo, compacta }: { l: Lembranca; selo: string; atual: boolean; compacta: boolean }) {
  const aberta = l.estado === "aberta";
  const texto = l.versoes.at(-1)?.texto ?? l.comeco;
  return (
    <motion.li layout transition={{ duration: 0.35 }} className="visita-lembranca" style={{ padding: compacta ? "4px 14px 5px 9px" : undefined, borderColor: atual ? A.acento : A.fio, background: aberta ? A.papel : "#101f30", color: aberta ? A.tinta : A.fg }}>
      <span className="din visita-numero" style={{ background: atual ? A.acento : aberta ? A.tinta : A.fio, color: atual ? A.tinta : A.fg }}>{l.numero}</span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <p className="din corta" style={{ fontSize: 28, margin: 0, color: aberta ? "#33475a" : atual ? A.acento : A.sub }}>{aberta ? `${selo}${l.versoes.length > 1 ? " · 2 versões" : ""}` : atual ? "Fechada · em conversa" : "Fechada"}</p>
        <p className={compacta ? "corta" : "duas-linhas"} style={{ fontSize: 28, lineHeight: 1.2, margin: 0 }}>{texto}</p>
      </div>
    </motion.li>
  );
}

function Prova({ p, legenda, vez }: { p?: PistaPublica; legenda: string; vez?: number }) {
  if (!p) return <div className="visita-prova vazia"><p className="din" style={{ fontSize: 40, margin: 0 }}>Nenhuma prova na mesa</p></div>;
  return (
    <motion.div key={vez} className="visita-prova" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}>
      <DesenhoProva p={p} className="visita-prova-img" />
      <div style={{ padding: "14px 20px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span className="din visita-epoca">{epocaDe(p)}</span>
          <span style={{ fontSize: 28 }}>{NOME_FORMATO[p.formato ?? ""] ?? ""}</span>
        </div>
        <p className="din" style={{ fontSize: 46, lineHeight: 1.05, margin: "10px 0 6px" }}>{p.titulo}</p>
        <p style={{ fontSize: 28, margin: 0, lineHeight: 1.25 }}>{legenda}</p>
      </div>
    </motion.div>
  );
}

interface Props {
  visita: VisaoVisita;
  capitulo: { numero: number; total: number; titulo: string };
  mesas: Array<{ mesa: number; apelido: string; iniciais: string; comSinal?: boolean }>;
  provas: PistaPublica[];
  exemplo: boolean;
  /** Votação de pausa, quando houver. */
  aviso?: string | null;
  /** Relógio do servidor menos o da TV (ms), para a contagem do "sem sinal". */
  desvio?: number;
}

/** Segundos até a vez passar sozinha; atualiza a cada segundo enquanto houver contagem. */
function useFaltaS(passaEm: number | null | undefined, desvio: number) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!passaEm) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [passaEm]);
  return passaEm ? Math.max(0, Math.ceil((passaEm - (agora + desvio)) / 1000)) : null;
}

export function Visita({ visita: q, capitulo, mesas, provas, exemplo, aviso, desvio = 0 }: Props) {
  const expressao = useExpressao(q);
  const vez = mesas.find((m) => m.mesa === q.vezMesa);
  const cor = corMesa(q.vezMesa);
  const lembrando = expressao === "lembrando";
  const texto = (q.despedida && expressao === "ouvindo" ? q.despedida : q.fala?.texto) ?? "";
  const apelido = (m?: number) => mesas.find((x) => x.mesa === m)?.apelido ?? "";
  const numero = (id?: string) => q.lembrancas.find((l) => l.id === id)?.numero;
  const m = q.mostrada, proposta = q.contestacao.proposta;
  const legenda = !m ? "" : m.motivo ? `${apelido(m.porMesa)} mostrou para a lembrança ${numero(m.lembrancaId)}. Motivo: ${NOME_MOTIVO[m.motivo].toLowerCase()}` : `O grupo contestou a lembrança ${numero(m.lembrancaId)}`;
  const pedindo = q.lembrancas.find((l) => l.dica.mesas.length > 0) ?? q.lembrancas.find((l) => l.dica.liberada);
  // Quem está na vez caiu: a TV avisa, conta até a vez passar sozinha e lembra a saída (passar pelo celular).
  const vezSemSinal = (q.vezSemSinal ?? (vez?.comSinal === false ? { desde: null, passaEm: null } : null)) && !lembrando && !q.despedida;
  const faltaS = useFaltaS(vezSemSinal ? q.vezSemSinal?.passaEm : null, desvio);
  const recado = aviso ?? (proposta
    ? `Contestar a lembrança ${numero(proposta.lembrancaId)} com “${provas.find((x) => x.id === proposta.item)?.titulo}”? ${proposta.mesas.length} de ${proposta.precisa} aceitaram`
    : q.passar.mesas.length
      ? `Passar a vez de ${vez?.apelido}? ${q.passar.mesas.length} de ${q.passar.precisa} aceitaram`
      : vezSemSinal
        ? `${vez?.apelido} está sem sinal. ${faltaS === null ? "Dá para passar a vez pelo celular." : faltaS > 0 ? `A vez passa sozinha em ${mmss(faltaS * 1000)}, ou passem pelo celular.` : "A vez já vai passar."}`
      : pedindo
        ? pedindo.dica.mesas.length ? `Dica da lembrança ${pedindo.numero}? ${pedindo.dica.mesas.length} de ${pedindo.dica.precisa} aceitaram` : `Lembrança ${pedindo.numero}: dá para pedir dica no celular`
        : null);
  // Fala longa (lembranças chegam a ~300 letras): a caixa cresce para cima até um teto e a letra diminui até caber.
  const caber = useCaber<HTMLDivElement>(texto.length > 160 ? 34 : 42, 26, `${lembrando}|${texto}`);
  return (
    <>
      <Sala expressao={expressao} comRetrato={!!q.pessoa.imagem} />
      {q.pessoa.imagem && (
        <img src={q.pessoa.imagem} alt="" width={510} height={680} style={{ position: "absolute", left: 245, top: 100, objectFit: "cover", objectPosition: "top", background: "#fff", border: "10px solid #f1ece4", boxShadow: "0 18px 40px rgb(0 0 0 / 0.45)" }} />
      )}
      {!q.pessoa.imagem && <span className="provisoria" style={{ left: 56, right: "auto", bottom: "auto", top: 252, width: 170 }}>imagem provisória</span>}
      <header className="visita-topo">
        <span className="din" style={{ fontSize: 44 }}>Capítulo {capitulo.numero} de {capitulo.total}: {capitulo.titulo}</span>
        {exemplo && <span className="din" style={{ fontSize: 32, background: A.tag, color: A.tinta, padding: "2px 14px" }}>EXEMPLO</span>}
        <span className="din visita-vez" style={{ background: cor, color: textoSobre(cor) }}>{lembrando ? "Um instante…" : q.despedida ? "Todas abertas" : `Vez de ${vez?.apelido}`}</span>
      </header>
      <ol className="visita-fila" style={{ gap: q.lembrancas.length > 5 ? 6 : undefined }}>{q.lembrancas.map((l) => <Linha key={l.id} l={l} selo={q.selo} atual={l.id === m?.lembrancaId} compacta={q.lembrancas.length > 5} />)}</ol>
      <div className="visita-mesa">
        <Prova p={provas.find((x) => x.id === m?.item)} legenda={legenda} vez={m?.em} />
        <p className="din visita-conta">Contestações: restam {q.contestacao.restam}</p>
        {recado && !lembrando && <p className="visita-dica">{recado}</p>}
      </div>
      <div ref={caber.ref} className="visita-legenda" aria-live="polite">
        <p className="din" style={{ fontSize: 34, margin: 0, color: A.acento }}>{q.pessoa.nome}</p>
        <AnimatePresence mode="wait">
          <motion.p key={lembrando ? "pausa" : q.fala?.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} style={{ fontSize: caber.tam, lineHeight: 1.2, margin: "2px 0 0" }}>
            {lembrando ? "…" : `“${texto}”`}
          </motion.p>
        </AnimatePresence>
      </div>
      {mesas.map((m, i) => {
        const largura = 219, x = 48 + i * (largura + 10), naVez = m.mesa === q.vezMesa && !lembrando && !q.despedida;
        return (
          <div key={m.mesa} className="caixa plaquinha" style={{ left: x, top: 996, borderColor: naVez ? A.acento : undefined, boxShadow: naVez ? `0 0 0 4px ${A.acento}` : undefined }}>
            <span className="plaquinha-barra" style={{ background: corMesa(m.mesa), color: textoSobre(corMesa(m.mesa)) }}>{m.iniciais}</span>
            <span className="din plaquinha-nome">{m.apelido}</span>
            <span className="din plaquinha-sit" style={{ color: m.comSinal === false ? A.aviso : naVez ? A.acento : A.sub }}>{m.comSinal === false ? "sem sinal" : naVez ? "na vez" : "dá palpite"}</span>
          </div>
        );
      })}
    </>
  );
}

/** Fala inventada, do tamanho das lembranças mais longas de um caso (300 letras). */
const FALA_LONGA = "Exemplo. Eu lembro do corredor comprido e da luz que piscava em cima da porta. Alguém passou por mim com pressa, carregando uma caixa, e não pediu licença. Depois disso eu fiquei sentado no banco de madeira, contando os azulejos, esperando alguém dizer que já podia ir embora para casa, de uma vez.";

export function EsbocoVisita() {
  const k = usePalco();
  const { visita } = useEsbocoVisita();
  // ?retrato=<url>: retrato no lugar da pessoa desenhada. ?fala=longa: fala de 300 letras. ?semsinal=<mesa>: celular caído.
  const q = new URLSearchParams(location.search);
  const retrato = q.get("retrato");
  const semSinal = Number(q.get("semsinal")) || 0;
  const [inicio] = useState(() => Date.now());
  let v = retrato ? { ...visita, pessoa: { ...visita.pessoa, imagem: retrato } } : visita;
  if (semSinal && semSinal === v.vezMesa) v = { ...v, vezSemSinal: { desde: inicio - 18_000, passaEm: inicio + 102_000 } };
  if (q.get("fala") === "longa") v = { ...v, fala: { ...(v.fala ?? { id: "f-longa" }), id: "f-longa", texto: FALA_LONGA } as NonNullable<VisaoVisita["fala"]> };
  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <Visita visita={v} capitulo={CAPITULO} mesas={DETETIVES.map((m) => ({ ...m, comSinal: m.mesa !== semSinal }))} provas={PROVAS} exemplo />
      </div>
    </div>
  );
}
