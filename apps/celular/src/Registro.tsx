// Regras v3, seção 4: registro individual de promoção e voto do destaque da equipe, no celular.
// O registro é secreto e separado da pasta do grupo na TV. Nenhum texto aqui diz quem registrou antes,
// nem qual prova serve: só a regra. Formatos: eu.revisao e "revisao:registrar" (compartilhado/visoes.ts e eventos.ts).
// Esboço sem servidor: /m/?esboco=promocao
import { useState, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { corMesa, semExemplo, textoSobre, useAgora } from "../../comum/visual";
import { Certo, Folha, Imagem, compartilharTodas as compartilharTudo, guardadasTodas, pistasVisiveis, type PropsTela } from "./pecas";
import { EsbocoAcusar } from "./Acusar";

export type Prova = { id: string; titulo: string; epoca?: string; imagem?: string };

/**
 * Antes de qualquer registro valer: aviso neutro de pistas guardadas (trava 3) e um toque de confirmação.
 * Quem segue com pista guardada registra do mesmo jeito; só não concorre à promoção.
 */
export function ConfirmarRegistro({ titulo, guardadas, compartilharTodas, confirmar, fechar, ocupado, botao, children }: {
  titulo: string;
  guardadas: number;
  compartilharTodas: () => Promise<boolean>;
  confirmar: () => void;
  fechar: () => void;
  ocupado: boolean;
  botao: string;
  children?: ReactNode;
}) {
  const [passo, setPasso] = useState<"guardadas" | "confirmar">(guardadas > 0 ? "guardadas" : "confirmar");
  if (passo === "guardadas")
    return (
      <Folha titulo="Pistas guardadas" fechar={fechar}>
        <p className="mb-3 text-[20px] font-bold">Você tem pistas guardadas. Compartilhar todas agora?</p>
        <p className="mb-3 text-[16px] text-sub">Quem registra com pista guardada não concorre à promoção.</p>
        <button className="bt p" disabled={ocupado} onClick={async () => (await compartilharTodas()) && setPasso("confirmar")}>Compartilhar todas</button>
        <button className="bt mt-2 mb-1 w-full" disabled={ocupado} onClick={() => setPasso("confirmar")}>Agora não</button>
      </Folha>
    );
  return (
    <Folha titulo={titulo} fechar={fechar}>
      {children}
      <p className="faixa my-3 border-2 border-acento text-[18px] font-bold">Este é seu registro para promoção. Depois de confirmar, não dá para mudar.</p>
      <button className="bt p mb-1" disabled={ocupado} onClick={confirmar}>{botao}</button>
    </Folha>
  );
}

/** Lista para anexar provas (Arquivo e pistas próprias). Marca e desmarca; "Pronto" fecha. */
export function EscolherProvas({ titulo, provas, anexadas, mudar, fechar }: { titulo: string; provas: Prova[]; anexadas: string[]; mudar: (ids: string[]) => void; fechar: () => void }) {
  return (
    <Folha titulo={titulo} fechar={fechar}>
      {provas.length === 0 && <p className="mb-3 text-[18px]">Ainda não há provas para anexar. As pistas novas entram aqui depois que todos lerem.</p>}
      {provas.map((p) => {
        const on = anexadas.includes(p.id);
        return (
          <button key={p.id} type="button" role="checkbox" aria-checked={on} onClick={() => mudar(on ? anexadas.filter((x) => x !== p.id) : [...anexadas, p.id])} className={`mb-2 flex w-full items-center gap-3 p-2 text-left text-tinta ${on ? "bg-acento" : "bg-papel"}`}>
            <Imagem p={p} tamanho="size-[52px]" />
            <span className="min-w-0 flex-1">
              <span className="d block text-[22px]">{semExemplo(p.titulo)}</span>
              {p.epoca && <span className="block text-[15px] leading-tight">{p.epoca}</span>}
            </span>
            <span className={`grid size-7 shrink-0 place-items-center border-2 border-tinta ${on ? "bg-tinta text-acento" : ""}`}>{on && <Certo className="size-5" />}</span>
          </button>
        );
      })}
      <button className="bt p sticky bottom-0 mb-1" onClick={fechar}>Pronto</button>
    </Folha>
  );
}

/** Provas já anexadas, com o botão de anexar. */
export function Anexadas({ provas, anexadas, abrir, desligado }: { provas: Prova[]; anexadas: string[]; abrir: () => void; desligado?: boolean }) {
  const lista = anexadas.map((id) => provas.find((p) => p.id === id)).filter((p): p is Prova => !!p);
  return (
    <div className="mt-1">
      {lista.map((p) => <p key={p.id} className="mb-1.5 flex items-center gap-2 bg-papel px-2 py-1 text-tinta"><Imagem p={p} tamanho="size-9" /><span className="d text-[20px]">{semExemplo(p.titulo)}</span></p>)}
      <button className="bt w-full" disabled={desligado} onClick={abrir}>{lista.length ? "Mudar provas" : "Anexar prova"}</button>
    </div>
  );
}

/** A pasta de revisão com os dados da partida (eu.revisao). */
export function RevisaoDoJogo({ v, fazer, ocupado }: PropsTela) {
  const r = v.eu.revisao;
  if (!r) return null;
  // Trava 5: o que chegou neste capítulo só vale no próximo; nem aparece na lista.
  const provas = [...pistasVisiveis(v).values()].filter((p) => !r.novas.includes(p.id));
  const faltam = v.mesas.filter((m) => r.faltam.includes(m.mesa) && m.mesa !== v.eu.mesa).map((m) => m.apelido);
  return (
    <RegistroRevisao aberto={r.aberto} faltam={faltam} novas={r.novas.length} perguntas={r.perguntas} provas={provas} feito={r.feito} guardadas={guardadasTodas(v).length} ocupado={ocupado}
      compartilharTodas={compartilharTudo(v, fazer)} registrar={async (respostas) => (await fazer("revisao:registrar", { respostas })).ok} />
  );
}

/**
 * Registro individual da pasta de revisão (trava 1 e 2). Responder é anexar a evidência completa a cada pergunta.
 * Trava 5: só valem provas que todos já tinham antes deste capítulo; as novas entram no próximo.
 */
export function RegistroRevisao({ aberto, faltam, novas = 0, perguntas, provas, feito, guardadas, compartilharTodas, registrar, ocupado }: {
  aberto: boolean;
  /** Apelidos de quem ainda não tocou em Pronto neste capítulo (só informação). */
  faltam: string[];
  /** Quantas pistas chegaram neste capítulo e ficaram fora da lista. */
  novas?: number;
  perguntas: Array<{ id: string; pergunta: string }>;
  provas: Prova[];
  feito: boolean;
  guardadas: number;
  compartilharTodas: () => Promise<boolean>;
  registrar: (respostas: Array<{ pergunta: string; provas: string[] }>) => Promise<boolean>;
  ocupado: boolean;
}) {
  const [resp, setResp] = useState<Record<string, string[]>>({});
  const [escolhendo, setEscolhendo] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const respondidas = perguntas.filter((p) => resp[p.id]?.length);
  // Regra v3: acertar todas menos uma, no máximo um erro. Com 3 perguntas, pelo menos 2.
  const minimo = Math.max(1, perguntas.length - 1);
  const nome = (id: string) => semExemplo(provas.find((p) => p.id === id)?.titulo ?? "");

  const topo = (
    <div className="faixa">
      <h1 className="d text-[32px]">Registro para promoção</h1>
      <p className="text-[16px] text-sub">Pedido de revisão. Só você vê; não muda a pasta do grupo na TV.</p>
    </div>
  );
  if (feito)
    return <div className="rolo">{topo}<p className="faixa mt-3 border-2 border-acento text-[18px]"><b>Registro feito.</b> Só a revelação diz quem foi promovido.</p></div>;
  if (!aberto)
    return (
      <div className="rolo">
        {topo}
        <p className="faixa mt-3 text-[18px]">A pasta não está aberta agora. Ela abre de novo quando o caso seguir.</p>
      </div>
    );
  return (
    <div className="rolo">
      {topo}
      <p className="faixa mt-2 text-[16px]">Responda cada pergunta com a evidência completa; uma peça isolada não vale, nem só lembranças. Para concorrer, acerte pelo menos {minimo} das {perguntas.length} e erre no máximo 1.</p>
      {(novas > 0 || faltam.length > 0) && (
        <p className="faixa mt-1 text-[16px] text-sub">
          {novas > 0 && `${novas === 1 ? "Uma pista deste capítulo só entra" : `${novas} pistas deste capítulo só entram`} na pasta no próximo, depois que todos lerem. `}
          {faltam.length > 0 && `Ainda lendo: ${faltam.join(", ")}.`}
        </p>
      )}
      {perguntas.map((p, i) => (
        <section key={p.id}>
          <h2 className="d mt-4 mb-1 text-[23px] leading-tight"><span className="text-acento">{i + 1}.</span> {semExemplo(p.pergunta)}</h2>
          <Anexadas provas={provas} anexadas={resp[p.id] ?? []} abrir={() => setEscolhendo(p.id)} />
        </section>
      ))}
      <button className="bt p mt-4" disabled={respondidas.length < minimo || ocupado} onClick={() => setConfirmando(true)}>
        {respondidas.length < minimo ? `Faltam ${minimo - respondidas.length} resposta${minimo - respondidas.length > 1 ? "s" : ""}` : "Registrar"}
      </button>
      <AnimatePresence>
        {escolhendo && (
          <EscolherProvas titulo="Provas desta resposta" provas={provas} anexadas={resp[escolhendo] ?? []} mudar={(ids) => setResp((r) => ({ ...r, [escolhendo]: ids }))} fechar={() => setEscolhendo(null)} />
        )}
        {confirmando && (
          <ConfirmarRegistro titulo="Registrar?" guardadas={guardadas} compartilharTodas={compartilharTodas} fechar={() => setConfirmando(false)} ocupado={ocupado} botao="Confirmar registro"
            confirmar={async () => (await registrar(respondidas.map((p) => ({ pergunta: p.id, provas: resp[p.id]! })))) && setConfirmando(false)}>
            {respondidas.map((p) => <p key={p.id} className="mb-1.5 text-[17px]"><b>{semExemplo(p.pergunta)}</b><br />{resp[p.id]!.map(nome).join(", ")}</p>)}
          </ConfirmarRegistro>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Voto do destaque da equipe. Secreto, um por pessoa, definitivo ao confirmar; ninguém vota em si mesmo.
 * Voto e abstenção aparecem igual: "Voto registrado".
 */
export function VotoDestaque({ candidatos, registrado, fechado, fechaEm, agora, votar, ocupado }: {
  /** Quem pode receber voto, já sem a própria mesa. */
  candidatos: Array<{ mesa: number; apelido: string }>;
  registrado: boolean;
  fechado: boolean;
  fechaEm: number | null;
  agora: number;
  /** null: abster. */
  votar: (mesa: number | null) => Promise<boolean>;
  ocupado: boolean;
}) {
  const [escolha, setEscolha] = useState<number | null>(null);
  const [confirmar, setConfirmar] = useState<"voto" | "abster" | null>(null);
  const s = fechaEm === null ? null : Math.max(0, Math.ceil((fechaEm - agora) / 1000));
  const nome = candidatos.find((c) => c.mesa === escolha)?.apelido;
  const topo = (
    <div className="faixa">
      <h1 className="d text-[32px]">Destaque da equipe</h1>
      <p className="text-[16px] text-sub">Quem teve a melhor atuação? Voto secreto; vale ao confirmar.</p>
    </div>
  );
  if (fechado) return <div className="rolo">{topo}<p className="faixa mt-3 text-[18px]"><b>Votação fechada.</b> Olhe para a TV.</p></div>;
  if (registrado)
    return (
      <div className="rolo">
        {topo}
        <p className="faixa mt-3 border-2 border-acento text-[22px] font-bold">Voto registrado.</p>
        <p className="faixa mt-1 text-sub">Fecha quando todos votarem{s !== null ? `, ou em ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : ""}.</p>
      </div>
    );
  return (
    <div className="rolo">
      {topo}
      <div role="radiogroup" aria-label="Escolha o destaque" className="mt-3">
        {candidatos.map((c) => {
          const on = escolha === c.mesa, cor = corMesa(c.mesa);
          return (
            <button key={c.mesa} type="button" role="radio" aria-checked={on} onClick={() => setEscolha(c.mesa)} className={`mb-2 flex min-h-[58px] w-full items-center gap-3 pr-3 text-left text-tinta ${on ? "bg-acento" : "bg-papel"}`}>
              <span className="w-3 self-stretch" style={{ background: cor, color: textoSobre(cor) }} />
              <span className="d flex-1 text-[25px]">{c.apelido}</span>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-tinta ${on ? "bg-tinta text-acento" : ""}`}>{on && <Certo className="size-5" />}</span>
            </button>
          );
        })}
      </div>
      {s !== null && <p className="faixa mt-1 text-[16px]">A votação fecha em {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}.</p>}
      <button className="bt p mt-3" disabled={escolha === null || ocupado} onClick={() => setConfirmar("voto")}>{escolha === null ? "Escolha uma pessoa" : `Votar em ${nome}`}</button>
      <button className="bt mt-2 w-full" disabled={ocupado} onClick={() => setConfirmar("abster")}>Abster</button>
      <AnimatePresence>
        {confirmar && (
          <Folha titulo={confirmar === "voto" ? `Votar em ${nome}?` : "Abster?"} fechar={() => setConfirmar(null)}>
            <p className="mb-3">O voto é secreto e definitivo. Ninguém vê em quem você votou.</p>
            <button className="bt p mb-1" disabled={ocupado} onClick={async () => (await votar(confirmar === "voto" ? escolha : null)) && setConfirmar(null)}>Confirmar</button>
          </Folha>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Fase "destaque" no jogo de verdade: liga o voto ao servidor (destaque:votar; null = abster). */
export function DestaqueDoJogo({ v, fazer, ocupado, desvio }: PropsTela & { desvio: number }) {
  const agora = useAgora(desvio);
  const d = v.eu.destaque;
  if (!d) return <div className="rolo"><p className="faixa">Votação do destaque nos celulares. Olhe para a TV.</p></div>;
  const candidatos = d.candidatos.map((mesa) => ({ mesa, apelido: v.mesas.find((m) => m.mesa === mesa)?.apelido ?? `Mesa ${mesa}` }));
  return (
    <VotoDestaque candidatos={candidatos} registrado={d.registrado} fechado={v.destaque?.estado === "fechado"} fechaEm={v.destaque?.fechaEm ?? null} agora={agora} ocupado={ocupado}
      votar={async (mesa) => (await fazer("destaque:votar", { mesa })).ok} />
  );
}

// ---------- esboço, com dados inventados; não são de nenhum caso ----------
const PROVAS: Prova[] = [
  { id: "p1", titulo: "Exemplo: bilhete rasgado", epoca: "2026" },
  { id: "p2", titulo: "Exemplo: recibo do bar", epoca: "1999" },
  { id: "p3", titulo: "Exemplo: foto do copo", epoca: "1999" },
  { id: "p4", titulo: "Exemplo: relógio parado", epoca: "2026" },
  { id: "p5", titulo: "Exemplo: lembrança da vizinha", epoca: "Dona Exemplo, 1999" },
];
const PERGUNTAS = [
  { id: "q1", pergunta: "Exemplo: a hora do crime estava certa?" },
  { id: "q2", pergunta: "Exemplo: a marca no copo era dele?" },
  { id: "q3", pergunta: "Exemplo: foi a mesma pessoa nas duas noites?" },
];
const OUTROS = ["Watson", "Bia", "Chico", "Dona Neide"].map((apelido, i) => ({ mesa: i + 2, apelido }));
const espera = () => new Promise<boolean>((ok) => setTimeout(() => ok(true), 250));

export function EsbocoPromocao() {
  const [tela, setTela] = useState<"revisao" | "acusacao" | "destaque">("revisao");
  const [todosProntos, setTodosProntos] = useState(false);
  const [guardadas, setGuardadas] = useState(2);
  const [feito, setFeito] = useState(false);
  const [votou, setVotou] = useState(false);
  const [contando, setContando] = useState(false);
  const [n, setN] = useState(0);
  const cor = corMesa(1);
  const chip = (on: boolean) => `min-h-10 rounded border-2 border-tinta px-2 text-[15px] font-bold ${on ? "bg-tinta text-acento" : "bg-papel"}`;
  return (
    <div className="tela">
      {/* Só do esboço: trocar de tela e de situação sem servidor. */}
      <div className="flex flex-wrap items-center gap-1.5 bg-acento px-2.5 py-1.5 text-tinta">
        {(["revisao", "acusacao", "destaque"] as const).map((t) => <button key={t} className={chip(tela === t)} onClick={() => setTela(t)}>{{ revisao: "Pasta", acusacao: "Acusação", destaque: "Destaque" }[t]}</button>)}
        {tela === "revisao" && <button className={chip(todosProntos)} onClick={() => setTodosProntos(!todosProntos)}>Todos prontos</button>}
        {tela !== "destaque" && <button className={chip(guardadas > 0)} onClick={() => setGuardadas(guardadas ? 0 : 2)}>Pista guardada</button>}
        {tela === "destaque" && <button className={chip(contando)} onClick={() => setContando(!contando)}>Maioria votou</button>}
        <button className="min-h-10 px-1 text-[15px] font-bold underline" onClick={() => { setFeito(false); setVotou(false); setN((x) => x + 1); }}>Recomeçar</button>
      </div>
      <header className="mx-2.5 mt-2 mb-1.5 flex min-h-13 items-center gap-2 bg-painel px-2.5">
        <b className="px-2 py-0.5 text-[18px]" style={{ background: cor, color: textoSobre(cor) }}>Lupa</b>
        <span className="min-w-0 truncate text-[16px]">{tela === "destaque" ? "Depois da revelação" : tela === "acusacao" ? "Acusação" : "Capítulo 3 de 5"}</span>
        <i className="ml-auto bg-acento px-1.5 text-[14px] font-bold text-tinta not-italic">exemplo</i>
      </header>
      {tela === "revisao" && (
        <RegistroRevisao key={n} aberto={todosProntos} faltam={["Chico"]} perguntas={PERGUNTAS} provas={PROVAS} feito={feito} guardadas={guardadas} ocupado={false}
          compartilharTodas={async () => (await espera()) && (setGuardadas(0), true)} registrar={async () => (await espera()) && (setFeito(true), true)} />
      )}
      {tela === "acusacao" && <div key={`${n}-${guardadas}`} className="flex min-h-0 flex-1 flex-col"><EsbocoAcusar guardadas={guardadas} /></div>}
      {tela === "destaque" && (
        <VotoDestaque key={n} candidatos={OUTROS} registrado={votou} fechado={false} fechaEm={contando ? 72_000 : null} agora={0} ocupado={false} votar={async () => (await espera()) && (setVotou(true), true)} />
      )}
    </div>
  );
}
