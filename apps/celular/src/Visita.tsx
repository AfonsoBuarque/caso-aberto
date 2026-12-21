// Capítulo da visita no celular: quem está na vez mostra uma prova do Arquivo; os outros leem e dão palpite.
// Nada aqui diz se uma prova ajudou, se uma lembrança tem erro ou se uma prova é importante.
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import type { MotivoVisita, PistaPublica, VisaoVisita } from "@caso-aberto/compartilhado";
import { corMesa, textoSobre } from "../../comum/visual";
import { CAPITULO, DETETIVES, PROVAS, useEsbocoVisita, type PedirVisita } from "../../comum/esboco-visita";
import { DesenhoProva, NOME_FORMATO, NOME_MOTIVO, epocaDe, formatoECapitulo, type Lembranca } from "../../comum/visita";
import { Folha } from "./pecas";

const Epoca = ({ p }: { p: PistaPublica }) => <span className="selo bg-tinta text-papel">{epocaDe(p)}</span>;

function LinhaProva({ p, abrir }: { p: PistaPublica; abrir: () => void }) {
  return (
    <button onClick={abrir} className="mb-2 flex w-full items-center gap-3 bg-papel p-2 text-left text-tinta">
      <DesenhoProva p={p} className="size-[66px] shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="d block text-[25px]">{p.titulo}</span>
        <span className="mt-1 flex items-center gap-2 text-[16px]"><Epoca p={p} />{NOME_FORMATO[p.formato ?? ""]}</span>
      </span>
    </button>
  );
}

/** Lista do Arquivo, com o mesmo filtro por capítulo da aba Arquivo. */
function Provas({ provas, abrir }: { provas: PistaPublica[]; abrir: (id: string) => void }) {
  const [cap, setCap] = useState<number | null>(null);
  const capitulos = [...new Set(provas.map((p) => p.rodada))].sort((a, b) => a - b);
  return (
    <>
      <div role="group" aria-label="Filtrar por capítulo" className="-mx-5 mb-3 flex gap-2 overflow-x-auto px-5">
        {[null, ...capitulos].map((c) => (
          <button key={c ?? 0} aria-pressed={cap === c} onClick={() => setCap(c)} className={`min-h-12 shrink-0 rounded-lg border-2 px-3 text-[16px] font-bold ${cap === c ? "border-papel bg-papel text-tinta" : "border-sub bg-painel text-sub"}`}>{c === null ? "Tudo" : `Capítulo ${c}`}</button>
        ))}
      </div>
      {provas.filter((p) => cap === null || p.rodada === cap).map((p) => <LinhaProva key={p.id} p={p} abrir={() => abrir(p.id)} />)}
    </>
  );
}

function CartaoLembranca({ l, provas, selo, podeContestar, contestar }: { l: Lembranca; selo: string; provas: PistaPublica[]; podeContestar: boolean; contestar: () => void }) {
  if (l.estado !== "aberta")
    return (
      <li className="faixa mb-2">
        <p className="text-[16px] font-bold text-sub">{l.numero}. Ainda fechada</p>
        <p>{l.comeco}</p>
        {l.dica.textos.map((t, i) => <p key={i} className="mt-1 text-[16px] text-sub">Dica: {t}</p>)}
      </li>
    );
  return (
    <li className="mb-2 bg-papel p-3.5 text-tinta">
      <p className="text-[16px] font-bold">{l.numero}. Lembrança {selo}</p>
      {l.versoes.map((v, i) => {
        const p = provas.find((x) => x.id === v.prova);
        return (
          <div key={i} className={i ? "mt-2 border-t-2 border-img pt-2" : "mt-1"}>
            {l.versoes.length > 1 && <p className="text-[16px]">{i ? "Depois contou" : "Primeiro contou"}</p>}
            <p className="text-[18px]">“{v.texto}”</p>
            <p className="text-[16px] text-[#33475a]">{p ? `Veio com: ${p.titulo} (${epocaDe(p)})` : "Veio com uma dica"}</p>
          </div>
        );
      })}
      {/* Igual em todas as lembranças abertas, sempre. */}
      <button className="mt-3 min-h-12 w-full rounded-lg border-2 border-tinta text-[16px] font-bold disabled:opacity-50" disabled={!podeContestar} onClick={contestar}>Contestar com uma prova</button>
    </li>
  );
}

const Escolha = ({ ativo, fora, tocar, children }: { ativo: boolean; fora?: boolean; tocar: () => void; children: ReactNode }) => (
  <button aria-pressed={ativo} disabled={fora} onClick={tocar} className={`min-h-12 disabled:opacity-60 rounded-lg border-2 px-3 py-1.5 text-left text-[16px] leading-snug ${ativo ? "border-acento bg-acento font-bold text-tinta" : "border-sub"}`}>{children}</button>
);

/** Votação curta: o que é, quantos aceitaram e um botão. */
const Votar = ({ texto, votos, precisa, aceitei, botao, tocar }: { texto: string; votos: number; precisa: number; aceitei: boolean; botao: string; tocar: () => void }) => (
  <div className="mb-2 flex items-center gap-3 bg-papel px-3 py-2 text-tinta">
    <p className="min-w-0 flex-1 text-[16px] leading-tight">{texto}{votos > 0 && <b className="block">{votos} de {precisa} aceitaram</b>}</p>
    <button className="min-h-12 shrink-0 rounded-lg border-2 border-tinta px-3 text-[16px] font-bold" onClick={tocar}>{aceitei ? "Desistir" : botao}</button>
  </div>
);

interface Props {
  visita: VisaoVisita;
  mesas: Array<{ mesa: number; apelido: string }>;
  provas: PistaPublica[];
  minhaMesa: number;
  pedir: PedirVisita;
  /** O "Pronto" do capítulo; o servidor só aceita com todas as lembranças abertas. */
  pronto: ReactNode;
}

export function Visita({ visita: q, mesas, provas, minhaMesa, pedir, pronto }: Props) {
  const [aba, setAba] = useState<"provas" | "lembrancas">("provas");
  const [aberta, setAberta] = useState<string | null>(null);
  const [contestando, setContestando] = useState<string | null>(null);
  const [lembranca, setLembranca] = useState<string | null>(null);
  const [motivo, setMotivo] = useState<MotivoVisita | null>(null);
  const lembrando = q.lembrandoAte !== null;
  const minha = q.vezMesa === minhaMesa;
  const fechadas = q.lembrancas.filter((l) => l.estado === "fechada");
  const naVez = minha && !lembrando && fechadas.length > 0;
  const prova = provas.find((p) => p.id === aberta);
  const alvo = q.lembrancas.find((l) => l.id === contestando);
  const mostrada = provas.find((p) => p.id === q.mostrada?.item);
  const { restam, proposta } = q.contestacao;
  const podeContestar = restam > 0 && !lembrando;
  const nome = (m?: number) => (m === minhaMesa ? "Você" : (mesas.find((x) => x.mesa === m)?.apelido ?? ""));
  const numero = (id?: string) => q.lembrancas.find((l) => l.id === id)?.numero;
  const escolhida = fechadas.find((l) => l.id === lembranca && !l.tentadas.includes(aberta ?? ""));
  const fechar = () => (setAberta(null), setContestando(null));
  useEffect(() => {
    setMotivo(null);
  }, [aberta]);
  const mostrar = () => {
    if (!prova || !escolhida || !motivo) return;
    pedir("visita:mostrar", { lembrancaId: escolhida.id, item: prova.id, motivo });
    setLembranca(null);
    fechar();
  };
  const propor = () => {
    if (!prova || !alvo) return;
    pedir("visita:propor_contestacao", { lembrancaId: alvo.id, item: prova.id });
    fechar();
  };
  return (
    <>
      <div role="status" className={`mx-2.5 flex items-center gap-2 px-3.5 py-2 ${naVez ? "bg-acento text-tinta" : "bg-painel"}`}>
        <div className="min-w-0 flex-1">
          <p className="d text-[28px]">{lembrando ? "Um instante…" : !fechadas.length ? "Todas abertas" : naVez ? "É a sua vez" : `Vez de ${nome(q.vezMesa)}`}</p>
          <p className="text-[16px] leading-snug">{lembrando ? `${q.pessoa.nome} está pensando.` : !fechadas.length ? "Quem quiser ainda pode contestar." : naVez ? "Escolha uma prova para mostrar." : "Dê seu palpite em voz alta."}</p>
        </div>
        {!lembrando && fechadas.length > 0 && (
          <button className={`min-h-12 shrink-0 rounded-lg border-2 px-2.5 text-[16px] leading-tight font-bold ${naVez ? "border-tinta" : "border-sub"}`} onClick={() => pedir("visita:passar", { quero: minha || !q.passar.mesas.includes(minhaMesa) })}>
            {minha ? "Passar a vez" : q.passar.mesas.includes(minhaMesa) ? "Desistir" : <>Emperrou?<br />Passar</>}
          </button>
        )}
      </div>
      {mostrada && (
        <button onClick={() => setAberta(mostrada.id)} className="mx-2.5 mt-1.5 flex items-center gap-3 bg-painel p-2 text-left">
          <DesenhoProva p={mostrada} className="size-12 shrink-0" />
          <span className="min-w-0 flex-1 text-[16px] leading-snug"><b className="block truncate">Na mesa: {mostrada.titulo} ({epocaDe(mostrada)})</b><span className="text-sub">{q.mostrada?.motivo ? `${nome(q.mostrada.porMesa)} mostrou, lembrança ${numero(q.mostrada.lembrancaId)}` : `Contestação da lembrança ${numero(q.mostrada?.lembrancaId)}`}</span></span>
        </button>
      )}
      <div role="tablist" className="mx-2.5 mt-1.5 flex bg-painel p-1.5">
        {([["provas", "Arquivo"], ["lembrancas", "Lembranças"]] as const).map(([k, t]) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)} className={`min-h-12 flex-1 rounded-lg text-[16px] font-bold ${aba === k ? "bg-papel text-tinta" : "text-sub"}`}>{t}</button>
        ))}
      </div>
      <div className="rolo" role="tabpanel">
        {proposta && !lembrando && (
          <Votar texto={`${nome(proposta.porMesa)} quer contestar a lembrança ${numero(proposta.lembrancaId)} com “${provas.find((p) => p.id === proposta.item)?.titulo}”.`} votos={proposta.mesas.length} precisa={proposta.precisa} aceitei={proposta.mesas.includes(minhaMesa)} botao="Aceitar" tocar={() => pedir("visita:votar_contestacao", { quero: !proposta.mesas.includes(minhaMesa) })} />
        )}
        {!lembrando && q.lembrancas.filter((l) => l.dica.liberada).map((l) => (
          <Votar key={l.id} texto={l.dica.usadas ? `Lembrança ${l.numero}: a próxima dica abre.` : `Lembrança ${l.numero}: já dá para pedir dica.`} votos={l.dica.mesas.length} precisa={l.dica.precisa} aceitei={l.dica.mesas.includes(minhaMesa)} botao="Pedir dica" tocar={() => pedir("visita:pedir_dica", { lembrancaId: l.id, quero: !l.dica.mesas.includes(minhaMesa) })} />
        ))}
        {aba === "provas" && (
          <>
            <Provas provas={provas} abrir={setAberta} />
            <p className="faixa text-[16px] text-sub">Só aparece o que está no Arquivo. Pista guardada com você precisa ser compartilhada antes.</p>
          </>
        )}
        {aba === "lembrancas" && (
          <>
            <p className="faixa mb-2 text-[16px]">Contestações do grupo: restam <b>{restam}</b>. Vale quando mais da metade aceitar.</p>
            <ul>{q.lembrancas.map((l) => <CartaoLembranca key={l.id} l={l} provas={provas} selo={q.selo} podeContestar={podeContestar} contestar={() => setContestando(l.id)} />)}</ul>
          </>
        )}
        {q.despedida !== null && !lembrando && pronto}
      </div>
      <AnimatePresence>
        {alvo && (
          <Folha key="contestar" titulo={`Contestar a lembrança ${alvo.numero}`} fechar={() => setContestando(null)}>
            <p className="mb-3">“{alvo.versoes.at(-1)?.texto}”</p>
            <Provas provas={provas} abrir={setAberta} />
          </Folha>
        )}
        {prova && (
          <Folha key="prova" titulo={prova.titulo} fechar={() => setAberta(null)}>
            <div className="flex items-center gap-3">
              <DesenhoProva p={prova} className="size-20 shrink-0" />
              <p className="text-[16px]"><span className="selo border-papel bg-papel text-tinta">{epocaDe(prova)}</span><span className="mt-1 block">{formatoECapitulo(prova)}</span></p>
            </div>
            <p className="my-3 bg-papel p-3 text-[18px] text-tinta">{prova.texto}</p>
            {alvo ? (
              <button className="bt p" disabled={!podeContestar} onClick={propor}>Propor ao grupo</button>
            ) : naVez ? (
              <>
                <p className="d mb-1.5 text-[22px]">Por que esta prova?</p>
                <div className="grid grid-cols-4 gap-1.5 [&>button]:px-1 [&>button]:text-center">{(Object.keys(NOME_MOTIVO) as MotivoVisita[]).map((m) => <Escolha key={m} ativo={m === motivo} tocar={() => setMotivo(m)}>{NOME_MOTIVO[m]}</Escolha>)}</div>
                <p className="d mt-3 mb-1.5 text-[22px]">Para qual lembrança?</p>
                <div className="grid gap-1.5">{fechadas.map((l) => <Escolha key={l.id} ativo={l === escolhida} fora={l.tentadas.includes(prova.id)} tocar={() => setLembranca(l.id)}>{l.numero}. {l.comeco}{l.tentadas.includes(prova.id) ? " (já mostraram esta)" : ""}</Escolha>)}</div>
                <div className="sticky bottom-0 -mx-4 bg-painel px-4 pt-3"><button className="bt p" disabled={!escolhida || !motivo} onClick={mostrar}>{!motivo ? "Falta o motivo" : !escolhida ? "Falta a lembrança" : "Mostrar"}</button></div>
              </>
            ) : (
              <p className="text-[16px] text-sub">{fechadas.length ? "Você mostra quando for a sua vez." : "Para contestar, comece pela lembrança."}</p>
            )}
          </Folha>
        )}
      </AnimatePresence>
    </>
  );
}

export function EsbocoVisita() {
  const [mesa, setMesa] = useState(() => Number(new URLSearchParams(location.search).get("mesa")) || 1);
  const [pronto, setPronto] = useState(false);
  const { visita, pedirPor, recomecar } = useEsbocoVisita();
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
        <span className="min-w-0 truncate text-[16px]">Capítulo {CAPITULO.numero} de {CAPITULO.total}</span>
        <i className="ml-auto bg-acento px-1.5 text-[14px] font-bold text-tinta not-italic">exemplo</i>
      </header>
      <Visita
        key={mesa}
        visita={visita}
        mesas={DETETIVES}
        provas={PROVAS}
        minhaMesa={eu.mesa}
        pedir={pedirPor(eu.mesa)}
        pronto={pronto ? <p className="faixa mt-3 border-2 border-acento font-bold">Você está pronto.</p> : <button className="bt p mt-3" onClick={() => setPronto(true)}>Pronto, por mim pode seguir</button>}
      />
    </div>
  );
}
