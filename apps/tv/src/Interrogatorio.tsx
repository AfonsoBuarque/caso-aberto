// Capítulo do interrogatório na TV. Sem resposta tocando: as perguntas por suspeito (as feitas marcadas),
// quantas faltam e de quem é a vez. Com resposta: o suspeito, a pergunta, a resposta e quanto falta.
// Nada aqui diz se uma pergunta é boa; as que ninguém escolheu não têm resposta na tela (nem no servidor).
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { OpcaoPublica, VisaoInterrogatorio } from "@caso-aberto/compartilhado";
import { usePalco } from "./App";
import { useCaber, useRolarDevagar } from "./caber";
import { A, corMesa, mmss, semExemplo, textoSobre } from "../../comum/visual";
import { CAPITULO_INT, DETETIVES, SUSPEITOS, useEsbocoInterrogatorio } from "../../comum/esboco-interrogatorio";

/** Retrato do suspeito, ou as iniciais num quadro quando o caso ainda não tem. */
function Rosto({ s, tam }: { s?: OpcaoPublica; tam: number }) {
  const nome = semExemplo(s?.nome ?? "");
  if (s?.imagem) return <img src={s.imagem} alt="" width={tam} height={tam} style={{ objectFit: "cover", objectPosition: "top", background: "#fff", flex: "none" }} />;
  const ini = nome.split(/\s+/).filter((p) => /^[A-ZÀ-Ý]/.test(p)).slice(-2).map((p) => p[0]).join("");
  return <span className="din" style={{ width: tam, height: tam, flex: "none", display: "grid", placeItems: "center", background: A.cab, color: A.fg, fontSize: tam * 0.4 }}>{ini}</span>;
}

/** Hora do servidor (ms), 4 vezes por segundo. */
function useAgoraServidor(desvio: number) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return agora + desvio;
}

function Resposta({ r, suspeito, quem, agora }: { r: NonNullable<VisaoInterrogatorio["respondendo"]>; suspeito?: OpcaoPublica; quem: string; agora: number }) {
  const caber = useCaber<HTMLDivElement>(r.resposta.length > 220 ? 46 : 56, 30, r.perguntaId);
  useRolarDevagar(caber.ref, caber.sobra);
  const [comeco] = useState(() => Math.max(agora, r.ate - 60_000));
  const falta = Math.max(0, r.ate - agora);
  const audio = useRef<HTMLAudioElement>(null);
  // O navegador pode barrar o som (TV recarregada sem clique): avisa e toca no primeiro clique.
  const [mudo, setMudo] = useState(false);
  const tocar = () => void audio.current?.play().then(() => setMudo(false), () => setMudo(true));
  useEffect(tocar, [r.perguntaId]);
  const faltaRef = useRef(falta);
  faltaRef.current = falta;
  // TV que entra no meio da resposta: o áudio começa do ponto em que a resposta está.
  const alinhar = (el: HTMLAudioElement) => {
    const ponto = el.duration - faltaRef.current / 1000;
    if (Number.isFinite(ponto) && ponto > 1) el.currentTime = Math.min(ponto, el.duration);
  };
  return (
    <motion.div key={r.perguntaId} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0 }} onClick={mudo ? tocar : undefined}>
      <div className="caixa" style={{ left: 48, top: 96, width: 600, paddingBottom: 18, background: A.papel, borderColor: A.papel, color: A.tinta }}>
        <div style={{ margin: 20 }}><Rosto s={suspeito} tam={556} /></div>
        <p className="din corta" style={{ fontSize: 50, margin: "0 24px" }}>{semExemplo(suspeito?.nome ?? "")}</p>
      </div>
      <div className="caixa" style={{ left: 688, top: 96, width: 1184, height: 214, boxSizing: "border-box", padding: "22px 36px 0", overflow: "hidden" }}>
        <p style={{ fontSize: 30, margin: 0, color: A.sub }}>{quem} perguntou:</p>
        <p className="din" style={{ fontSize: 50, lineHeight: 1.1, margin: "6px 0 0", color: A.acento }}>{semExemplo(r.pergunta)}</p>
      </div>
      <div ref={caber.ref} className="caixa" aria-live="polite" style={{ left: 688, top: 330, width: 1184, height: 526, boxSizing: "border-box", padding: "28px 40px", overflow: "hidden", background: A.papel, borderColor: A.papel, color: A.tinta }}>
        <p style={{ fontSize: caber.tam, lineHeight: 1.25, margin: 0 }}>“{semExemplo(r.resposta)}”</p>
      </div>
      <div className="caixa" style={{ left: 688, top: 876, width: 1184, height: 80, display: "flex", alignItems: "center", gap: 24, padding: "0 28px", boxSizing: "border-box" }}>
        <span className="din" style={{ fontSize: 34, whiteSpace: "nowrap" }}>{falta > 0 ? `Respondendo · ${mmss(falta)}` : "A vez já vai passar"}</span>
        {mudo && <span style={{ fontSize: 28, color: A.acento, whiteSpace: "nowrap" }}>Som bloqueado: clique na TV</span>}
        <span style={{ flex: 1, height: 14, background: A.fio }}>
          <span style={{ display: "block", height: "100%", background: A.acento, width: `${Math.min(100, Math.max(0, (falta / Math.max(1, r.ate - comeco)) * 100))}%`, transition: "width 0.25s linear" }} />
        </span>
      </div>
      {r.audio && <audio ref={audio} src={r.audio} autoPlay onLoadedMetadata={(e) => alinhar(e.currentTarget)} />}
    </motion.div>
  );
}

function Lista({ q, suspeitos }: { q: VisaoInterrogatorio; suspeitos: OpcaoPublica[] }) {
  const grupos = suspeitos.map((s) => ({ s, perguntas: q.perguntas.filter((p) => p.suspeito === s.id) })).filter((g) => g.perguntas.length);
  const duas = q.perguntas.length > 9;
  const caber = useCaber<HTMLDivElement>(duas ? 30 : 36, 22, q.perguntas.map((p) => p.id).join());
  const acabou = q.feitas >= q.total;
  return (
    <div ref={caber.ref} className="caixa" style={{ left: 688, top: 96, width: 1184, height: 860, boxSizing: "border-box", padding: "20px 28px", overflow: "hidden", columnCount: duas ? 2 : 1, columnGap: 36 }}>
      {grupos.map(({ s, perguntas }) => (
        <section key={s.id} style={{ breakInside: "avoid", marginBottom: 18 }}>
          <h3 className="din" style={{ display: "flex", alignItems: "center", gap: 14, fontSize: caber.tam + 6, margin: "0 0 8px" }}>
            <Rosto s={s} tam={Math.round(caber.tam * 1.8)} />
            <span className="corta">{semExemplo(s.nome)}</span>
          </h3>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {perguntas.map((p) => (
              <li key={p.id} style={{ display: "flex", gap: 10, fontSize: caber.tam, lineHeight: 1.2, padding: "5px 0", color: p.feita ? A.sub : acabou ? A.sub : A.fg }}>
                <span className="din" aria-hidden="true" style={{ flex: "none", width: "1.1em", color: p.feita ? A.acento : A.contorno }}>{p.feita ? "✓" : "•"}</span>
                <span style={{ textDecoration: p.feita ? "line-through" : undefined, textDecorationColor: A.contorno }}>{semExemplo(p.pergunta)}{p.feita ? " (feita)" : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface Props {
  interrogatorio: VisaoInterrogatorio;
  capitulo: { numero: number; total: number; titulo: string };
  suspeitos: OpcaoPublica[];
  mesas: Array<{ mesa: number; apelido: string; iniciais: string; comSinal?: boolean; pronto?: boolean }>;
  exemplo: boolean;
  /** Votação de pausa, quando houver. */
  aviso?: string | null;
  /** Relógio do servidor menos o da TV (ms). */
  desvio?: number;
}

export function Interrogatorio({ interrogatorio: q, capitulo, suspeitos, mesas, exemplo, aviso, desvio = 0 }: Props) {
  const agora = useAgoraServidor(desvio);
  const r = q.respondendo;
  const vez = mesas.find((m) => m.mesa === q.vezMesa);
  const apelido = (m?: number) => mesas.find((x) => x.mesa === m)?.apelido ?? "";
  const nome = (id?: string) => semExemplo(suspeitos.find((s) => s.id === id)?.nome ?? "");
  const restam = Math.max(0, q.total - q.feitas);
  const semPerguntas = !q.perguntas.some((p) => !p.feita);
  const acabou = restam === 0 || semPerguntas;
  const faltaS = q.vezSemSinal?.passaEm ? Math.max(0, Math.ceil((q.vezSemSinal.passaEm - agora) / 1000)) : null;
  const vezSemSinal = !r && !acabou && (q.vezSemSinal || vez?.comSinal === false);
  // Sem sinal e votos para passar podem vir juntos: os dois aparecem.
  const recado = aviso ?? (r || acabou
    ? null
    : [
        vezSemSinal ? `${vez?.apelido} está sem sinal. ${faltaS === null ? "Dá para passar a vez pelo celular." : faltaS > 0 ? `A vez passa sozinha em ${mmss(faltaS * 1000)}, ou passem pelo celular.` : "A vez já vai passar."}` : "",
        q.passar.mesas.length ? `Passar a vez de ${vez?.apelido}? ${q.passar.mesas.length} de ${q.passar.precisa} aceitaram` : "",
      ].filter(Boolean).join(" ") || null);
  const cor = corMesa(q.vezMesa);
  return (
    <>
      <svg viewBox="0 0 1920 1080" className="camada" aria-hidden="true">
        <rect width="1920" height="1080" fill="#2f3f50" />
        <path d="M0 980h1920v100H0z" fill="#1a232d" />
      </svg>
      <header className="visita-topo">
        <span className="din corta" style={{ fontSize: 44, minWidth: 0 }}>Capítulo {capitulo.numero} de {capitulo.total}: {capitulo.titulo}</span>
        {exemplo && <span className="din" style={{ fontSize: 32, background: A.tag, color: A.tinta, padding: "2px 14px" }}>EXEMPLO</span>}
        <span className="din visita-vez" style={r || acabou ? { background: A.papel, color: A.tinta } : { background: cor, color: textoSobre(cor) }}>{r ? `${nome(r.suspeito)} responde` : acabou ? "Perguntas feitas" : `Vez de ${vez?.apelido}`}</span>
      </header>
      <AnimatePresence mode="wait">
        {r ? (
          <Resposta key={r.perguntaId} r={r} suspeito={suspeitos.find((s) => s.id === r.suspeito)} quem={apelido(r.porMesa)} agora={agora} />
        ) : (
          <motion.div key="lista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0 }}>
            <div style={{ position: "absolute", left: 48, top: 96, width: 600, display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="caixa solta" style={{ padding: "26px 32px 30px", boxSizing: "border-box" }}>
              <p className="din" style={{ fontSize: 36, margin: 0, color: A.sub }}>Perguntas do caso</p>
              <p className="din" style={{ fontSize: 110, margin: "4px 0 0", lineHeight: 1 }}>{q.feitas} <span style={{ fontSize: 56, color: A.sub }}>de {q.total}</span></p>
              <div style={{ display: "flex", gap: 12, marginTop: 18 }} aria-hidden="true">
                {Array.from({ length: q.total }, (_, i) => <span key={i} style={{ flex: 1, height: 18, background: i < q.feitas ? A.acento : A.fio }} />)}
              </div>
              <p style={{ fontSize: 32, lineHeight: 1.3, margin: "24px 0 0" }}>
                {acabou
                  ? restam === 0 ? `As ${q.total} perguntas foram feitas. As respostas ficam no Arquivo. Quando terminarem, toquem em Pronto no celular.` : "Não sobrou pergunta neste capítulo. As respostas ficam no Arquivo. Toquem em Pronto no celular."
                  : `${vez?.apelido} escolhe no celular. Conversem antes: ${restam === 1 ? "só resta uma pergunta" : `restam ${restam} perguntas`} para o caso inteiro.`}
              </p>
            </div>
            {recado && <p className="visita-dica" style={{ margin: 0 }}>{recado}</p>}
            </div>
            <Lista q={q} suspeitos={suspeitos} />
          </motion.div>
        )}
      </AnimatePresence>
      {mesas.map((m, i) => {
        const largura = 219, x = 48 + i * (largura + 10), naVez = m.mesa === q.vezMesa && !r && !acabou, perguntou = r?.porMesa === m.mesa;
        return (
          <div key={m.mesa} className="caixa plaquinha" style={{ left: x, top: 996, borderColor: naVez ? A.acento : undefined, boxShadow: naVez ? `0 0 0 4px ${A.acento}` : undefined }}>
            <span className="plaquinha-barra" style={{ background: corMesa(m.mesa), color: textoSobre(corMesa(m.mesa)) }}>{m.iniciais}</span>
            <span className="din plaquinha-nome">{m.apelido}</span>
            <span className="din plaquinha-sit" style={{ color: m.comSinal === false ? A.aviso : naVez || perguntou ? A.acento : A.sub }}>{m.comSinal === false ? "sem sinal" : naVez ? "na vez" : perguntou ? "perguntou" : m.pronto ? "pronto" : acabou ? "" : "sugere"}</span>
          </div>
        );
      })}
    </>
  );
}

export function EsbocoInterrogatorio() {
  const k = usePalco();
  const { visao } = useEsbocoInterrogatorio();
  const semSinal = new URLSearchParams(location.search).get("etapa") === "semsinal" ? visao.vezMesa : 0;
  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <Interrogatorio interrogatorio={visao} capitulo={CAPITULO_INT} suspeitos={SUSPEITOS} mesas={DETETIVES.map((m) => ({ ...m, comSinal: m.mesa !== semSinal }))} exemplo />
      </div>
    </div>
  );
}
