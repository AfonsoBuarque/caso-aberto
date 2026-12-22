// Capítulo do interrogatório no celular: quem está na vez escolhe uma pergunta a um suspeito; os outros
// sugerem em voz alta e podem votar para passar a vez. Nada aqui diz se uma pergunta é boa.
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import type { Depoimento, OpcaoPublica, VisaoInterrogatorio } from "@caso-aberto/compartilhado";
import { corMesa, semExemplo, textoSobre } from "../../comum/visual";
import { CAPITULO_INT, DETETIVES, SUSPEITOS, useEsbocoInterrogatorio, type PedirInterrogatorio } from "../../comum/esboco-interrogatorio";
import { Folha } from "./pecas";

/** Hora do servidor (ms), 4 vezes por segundo. */
function useAgora(desvio: number) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return agora + desvio;
}

/** Uma resposta (tocando agora ou já no Arquivo). */
export function CartaoDepoimento({ d, suspeito, quem, extra }: { d: Pick<Depoimento, "pergunta" | "resposta">; suspeito: string; quem: string; extra?: ReactNode }) {
  return (
    <div className="mb-2 bg-papel p-3.5 text-tinta">
      <p className="text-[16px] font-bold">{suspeito}</p>
      <p className="text-[16px] text-[#33475a]">{quem} perguntou: {semExemplo(d.pergunta)}</p>
      <p className="mt-1.5 text-[18px]">“{semExemplo(d.resposta)}”</p>
      {extra}
    </div>
  );
}

interface Props {
  interrogatorio: VisaoInterrogatorio;
  suspeitos: OpcaoPublica[];
  mesas: Array<{ mesa: number; apelido: string }>;
  minhaMesa: number;
  /** Estou ativa na partida (quem assiste só lê). */
  jogo: boolean;
  desvio?: number;
  pedir: PedirInterrogatorio;
  /** O "Pronto" do capítulo; vale a qualquer hora. */
  pronto: ReactNode;
}

export function Interrogatorio({ interrogatorio: q, suspeitos, mesas, minhaMesa, jogo, desvio = 0, pedir, pronto }: Props) {
  const agora = useAgora(desvio);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const r = q.respondendo;
  const restam = Math.max(0, q.total - q.feitas);
  const acabou = restam === 0 || !q.perguntas.some((p) => !p.feita);
  const minha = q.vezMesa === minhaMesa && jogo;
  const naVez = minha && !r && !acabou;
  const nome = (m?: number) => (m === minhaMesa ? "Você" : (mesas.find((x) => x.mesa === m)?.apelido ?? ""));
  const suspeito = (id?: string) => semExemplo(suspeitos.find((s) => s.id === id)?.nome ?? "");
  const pergunta = q.perguntas.find((p) => p.id === escolhida && !p.feita);
  const votei = q.passar.mesas.includes(minhaMesa);
  const grupos = suspeitos.map((s) => ({ s, perguntas: q.perguntas.filter((p) => p.suspeito === s.id) })).filter((g) => g.perguntas.length);
  const perguntar = () => {
    if (!pergunta) return;
    pedir("pergunta:escolher", { perguntaId: pergunta.id });
    setEscolhida(null);
  };
  const faltaS = r ? Math.max(0, Math.ceil((r.ate - agora) / 1000)) : 0;
  return (
    <>
      <div role="status" className={`mx-2.5 flex items-center gap-2 px-3.5 py-2 ${naVez ? "bg-acento text-tinta" : "bg-painel"}`}>
        <div className="min-w-0 flex-1">
          <p className="d text-[28px]">{r ? `${suspeito(r.suspeito)} responde` : acabou ? "Perguntas feitas" : naVez ? "É a sua vez" : `Vez de ${nome(q.vezMesa)}`}</p>
          <p className="text-[16px] leading-snug">
            {r
              ? `Olhem a TV. ${faltaS > 0 ? `Mais ${faltaS} s.` : "Já vai acabar."}`
              : acabou
                ? "As respostas ficam no Arquivo."
                : naVez
                  ? `Escolha uma pergunta. ${restam === 1 ? "É a última do caso." : `Restam ${restam} de ${q.total} no caso.`}`
                  : q.passar.mesas.length
                    ? `Passar a vez: ${q.passar.mesas.length} de ${q.passar.precisa} aceitaram.`
                    : `Sugira em voz alta. Restam ${restam} de ${q.total}.`}
          </p>
        </div>
        {jogo && !r && !acabou && (
          <button className={`min-h-12 shrink-0 rounded-lg border-2 px-2.5 text-[16px] leading-tight font-bold ${naVez ? "border-tinta" : "border-sub"}`} onClick={() => pedir("pergunta:passar", { quero: minha || !votei })}>
            {minha ? "Passar a vez" : votei ? "Desistir" : <>Emperrou?<br />Passar</>}
          </button>
        )}
      </div>
      <div className="rolo">
        {r && <CartaoDepoimento d={r} suspeito={suspeito(r.suspeito)} quem={nome(r.porMesa)} />}
        {grupos.map(({ s, perguntas }) => (
          <section key={s.id} className="mb-3">
            <h2 className="d mb-1.5 text-[24px]">{semExemplo(s.nome)}</h2>
            {perguntas.map((p) => (
              <button
                key={p.id}
                disabled={p.feita}
                aria-pressed={p.id === escolhida}
                onClick={() => setEscolhida(p.id)}
                className={`mb-1.5 flex min-h-12 w-full items-start gap-2 rounded-lg border-2 px-3 py-2 text-left text-[16px] leading-snug ${p.feita ? "border-transparent bg-painel text-sub" : "border-sub"}`}
              >
                <span aria-hidden="true" className={p.feita ? "text-acento" : "text-sub"}>{p.feita ? "✓" : "•"}</span>
                <span className="min-w-0 flex-1">{semExemplo(p.pergunta)}{p.feita && <b className="block text-[14px]">Já perguntaram</b>}</span>
              </button>
            ))}
          </section>
        ))}
        <p className="faixa text-[16px] text-sub">{acabou ? "Quem quiser reler as respostas, abra o Arquivo." : "Uma pergunta por vez. Quem está na vez escolhe; a resposta toca na TV e depois fica no Arquivo."}</p>
        {jogo && pronto}
      </div>
      <AnimatePresence>
        {pergunta && (
          <Folha key="perguntar" titulo={`Perguntar a ${suspeito(pergunta.suspeito)}`} fechar={() => setEscolhida(null)}>
            <p className="mb-3 bg-papel p-3 text-[18px] text-tinta">{semExemplo(pergunta.pergunta)}</p>
            {naVez ? (
              <>
                <p className="mb-3 text-[16px] text-sub">{restam === 1 ? "É a última pergunta do caso." : `Depois desta, restam ${restam - 1} no caso.`}</p>
                <button className="bt p" onClick={perguntar}>Perguntar</button>
              </>
            ) : (
              <p className="text-[16px] text-sub">Só quem está na vez pergunta. Sugira esta em voz alta.</p>
            )}
          </Folha>
        )}
      </AnimatePresence>
    </>
  );
}

export function EsbocoInterrogatorio() {
  const [mesa, setMesa] = useState(() => Number(new URLSearchParams(location.search).get("mesa")) || 1);
  const [pronto, setPronto] = useState(false);
  const { visao, pedirPor, recomecar } = useEsbocoInterrogatorio();
  const eu = DETETIVES.find((d) => d.mesa === mesa) ?? DETETIVES[0]!;
  const cor = corMesa(eu.mesa);
  return (
    <div className="tela">
      {/* Só do esboço: trocar de detetive sem precisar de quatro celulares. */}
      <div className="flex items-center gap-1.5 bg-acento px-2.5 py-1 text-tinta">
        <label className="flex min-h-11 flex-1 items-center gap-2 text-[16px] font-bold">Esboço, ver como
          <select className="min-h-10 rounded border-2 border-tinta bg-papel px-1.5" value={mesa} onChange={(e) => setMesa(Number(e.target.value))}>{DETETIVES.map((d) => <option key={d.mesa} value={d.mesa}>{d.apelido}</option>)}</select>
        </label>
        <button className="min-h-11 px-1 text-[16px] font-bold underline" onClick={recomecar}>Recomeçar</button>
      </div>
      <header className="mx-2.5 mt-2 mb-1.5 flex min-h-13 items-center gap-2 bg-painel px-2.5">
        <b className="px-2 py-0.5 text-[18px]" style={{ background: cor, color: textoSobre(cor) }}>{eu.apelido}</b>
        <span className="min-w-0 truncate text-[16px]">Capítulo {CAPITULO_INT.numero} de {CAPITULO_INT.total}</span>
        <i className="ml-auto bg-acento px-1.5 text-[14px] font-bold text-tinta not-italic">exemplo</i>
      </header>
      <Interrogatorio
        key={mesa}
        interrogatorio={visao}
        suspeitos={SUSPEITOS}
        mesas={DETETIVES}
        minhaMesa={eu.mesa}
        jogo
        pedir={pedirPor(eu.mesa)}
        pronto={pronto ? <p className="faixa mt-3 border-2 border-acento font-bold">Você está pronto.</p> : <button className="bt p mt-3" onClick={() => setPronto(true)}>Pronto, por mim pode seguir</button>}
      />
    </div>
  );
}
