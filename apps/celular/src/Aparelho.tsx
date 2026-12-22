// Capítulo do aparelho no celular: a mesa tenta a senha; depois de 3 erradas diferentes o grupo pode votar por uma dica.
// A senha nunca vem para cá: o servidor só responde se acertou.
import { useState, type FormEvent, type ReactNode } from "react";
import type { VisaoAparelho } from "@caso-aberto/compartilhado";
import { SENHA } from "@caso-aberto/compartilhado";
import { corMesa, semExemplo, textoSobre } from "../../comum/visual";
import { CAPITULO_AP, DETETIVES, useEsbocoAparelho, type PedirAparelho } from "../../comum/esboco-aparelho";

interface Props {
  aparelho: VisaoAparelho;
  mesas: Array<{ mesa: number; apelido: string }>;
  minhaMesa: number;
  /** Quem está assistindo vê tudo, mas não tenta nem vota. */
  jogo: boolean;
  /** Capítulo sem relógio: só acaba com o aparelho aberto. */
  semLimite: boolean;
  pedir: PedirAparelho;
  /** O "Pronto" do capítulo: só aparece com o aparelho aberto. */
  pronto: ReactNode;
}

const Cadeado = ({ aberto }: { aberto: boolean }) => (
  <svg viewBox="0 0 40 48" width="34" height="40" aria-hidden="true" className="shrink-0">
    <path d={aberto ? "M10 22V13a10 10 0 0 1 19.5-3" : "M10 22V13a10 10 0 0 1 20 0v9"} fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
    <rect x="3" y="21" width="34" height="25" rx="4" fill="currentColor" />
  </svg>
);

/** Votação curta: o que é, quantos aceitaram e um botão (o mesmo desenho da visita). */
const Votar = ({ texto, votos, precisa, aceitei, botao, jogo, tocar }: { texto: string; votos: number; precisa: number; aceitei: boolean; botao: string; jogo: boolean; tocar: () => void }) => (
  <div className="mb-2 flex items-center gap-3 bg-papel px-3 py-2 text-tinta">
    <p className="min-w-0 flex-1 text-[16px] leading-tight">{texto}<b className="block">{votos ? `${votos} de ${precisa} pediram` : `Precisa de ${precisa} pedido${precisa > 1 ? "s" : ""}`}</b></p>
    {jogo && <button className="min-h-12 shrink-0 rounded-lg border-2 border-tinta px-3 text-[16px] font-bold" onClick={tocar}>{aceitei ? "Desistir" : botao}</button>}
  </div>
);

export function Aparelho({ aparelho: a, mesas, minhaMesa, jogo, semLimite, pedir, pronto }: Props) {
  const [palpite, setPalpite] = useState("");
  const [enviando, setEnviando] = useState(false);
  const apelido = (m: number | null) => mesas.find((x) => x.mesa === m)?.apelido ?? "alguém";
  const nome = (m: number | null) => (m === minhaMesa ? "você" : apelido(m));
  const faltam = Math.max(0, SENHA.erradasParaDica - a.erradas.length);
  const pedi = a.dica.mesas.includes(minhaMesa);
  const tentar = async (e: FormEvent) => {
    e.preventDefault();
    if (!palpite.trim() || enviando) return;
    setEnviando(true);
    const r = await pedir("senha:tentar", { palpite: palpite.trim() });
    setEnviando(false);
    if (r.ok) setPalpite("");
  };
  const comoAbriu = !a.abriu ? "" : a.abriu.como === "senha" ? `${a.abriu.mesa === minhaMesa ? "Você acertou" : `${nome(a.abriu.mesa)} acertou`} a senha.` : a.abriu.como === "dica" ? "Abriu com a última dica." : "Abriu no fim do capítulo.";
  return (
    <>
      <div role="status" className={`mx-2.5 flex items-center gap-3 px-3.5 py-2 ${a.aberto ? "bg-acento text-tinta" : "bg-painel"}`}>
        <Cadeado aberto={a.aberto} />
        <div className="min-w-0 flex-1">
          <p className="d text-[28px]">{a.aberto ? "Aparelho aberto" : "Aparelho trancado"}</p>
          <p className="text-[16px] leading-snug">{a.aberto ? `${comoAbriu} O que estava dentro já está em Pistas.` : semLimite ? "O capítulo só acaba quando ele abrir. Tentem a senha juntos." : "Tentem a senha juntos. O Pronto só vale depois de abrir."}</p>
        </div>
      </div>
      <div className="rolo">
        <div className="flex items-center gap-3 bg-[#0b0d12] p-3">
          {a.imagem && <img src={a.imagem} alt="" className="size-20 shrink-0 bg-img object-cover" />}
          <div className="min-w-0 flex-1">
            <b className="d block text-[24px] leading-tight">{semExemplo(a.nome)}</b>
            {a.tela && <p className="mt-1 text-[16px] text-sub">{semExemplo(a.tela)}</p>}
          </div>
        </div>
        {!a.aberto && (
          <form onSubmit={tentar} className="mt-2 bg-painel p-3">
            <label className="d mb-1.5 block text-[22px]" htmlFor="senha">Senha</label>
            <div className="flex gap-2">
              <input id="senha" className="campo min-w-0 flex-1" value={palpite} maxLength={40} disabled={!jogo} onChange={(e) => setPalpite(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
              <button className="min-h-[54px] shrink-0 rounded-lg bg-acento px-4 text-[18px] font-bold text-tinta disabled:opacity-50" disabled={!jogo || !palpite.trim() || enviando}>Tentar</button>
            </div>
            <p className="mt-1.5 text-[16px] text-sub">{jogo ? "Maiúsculas, acentos e espaços não contam. Combinem em voz alta antes de tentar." : "Você está assistindo: só quem joga tenta."}</p>
          </form>
        )}
        {(a.dica.textos.length > 0 || a.dica.liberada) && (
          <div className="mt-2">
            {a.dica.textos.map((t, i) => <p key={i} className="faixa mb-2 border-l-4 border-acento"><b>Dica {i + 1}:</b> {semExemplo(t)}</p>)}
            {a.dica.liberada && (
              <Votar
                texto={a.dica.abreNaProxima ? "Ainda não? Pedir mais uma dica abre o aparelho." : a.dica.textos.length ? "Pedir outra dica?" : `${SENHA.erradasParaDica} senhas erradas: já dá para pedir dica.`}
                votos={a.dica.mesas.length}
                precisa={a.dica.precisa}
                aceitei={pedi}
                botao={a.dica.abreNaProxima ? "Abrir" : "Pedir dica"}
                jogo={jogo}
                tocar={() => void pedir("senha:pedir_dica", { quero: !pedi })}
              />
            )}
          </div>
        )}
        {!a.aberto && !a.dica.liberada && faltam > 0 && <p className="faixa mt-2 text-[16px] text-sub">A dica aparece depois de {SENHA.erradasParaDica} senhas erradas diferentes. Falta{faltam > 1 ? "m" : ""} {faltam}.</p>}
        {a.erradas.length > 0 && (
          <section className="mt-3">
            <h2 className="d mb-1.5 text-[22px]">Já tentaram ({a.erradas.length})</h2>
            <ul>
              {[...a.erradas].reverse().map((e, i) => {
                const cor = e.mesa ? corMesa(e.mesa) : undefined;
                return (
                  <li key={i} className="faixa mb-1.5 flex items-center gap-3" style={{ padding: "6px 12px 6px 6px" }}>
                    <span className="grid size-9 shrink-0 place-items-center font-bold" style={cor ? { background: cor, color: textoSobre(cor) } : undefined}>{apelido(e.mesa)[0]?.toUpperCase()}</span>
                    <b className="min-w-0 flex-1 truncate text-[20px] line-through decoration-2">{e.palpite}</b>
                    <span className="shrink-0 text-[16px] text-sub">{nome(e.mesa)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {a.aberto ? pronto : <p className="faixa mt-4 border-2 border-sub text-[16px]"><b>Pronto só depois de abrir.</b> Com o aparelho trancado, o servidor não aceita o Pronto.</p>}
      </div>
    </>
  );
}

export function EsbocoAparelho() {
  const [mesa, setMesa] = useState(() => Number(new URLSearchParams(location.search).get("mesa")) || 1);
  const [pronto, setPronto] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const { aparelho, pedirPor, recomecar } = useEsbocoAparelho();
  const eu = DETETIVES.find((d) => d.mesa === mesa) ?? DETETIVES[0]!;
  const cor = corMesa(eu.mesa);
  const pedir: PedirAparelho = async (nome, dados) => {
    const r = await pedirPor(eu.mesa)(nome, dados);
    setAviso(r.ok ? null : (r.mensagem ?? null));
    return r;
  };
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
        <span className="min-w-0 truncate text-[16px]">Capítulo {CAPITULO_AP.numero} de {CAPITULO_AP.total} · sem relógio</span>
        <i className="ml-auto bg-acento px-1.5 text-[14px] font-bold text-tinta not-italic">exemplo</i>
      </header>
      {aviso && <p role="alert" className="mx-2.5 mb-1.5 bg-aviso px-3 py-1.5 font-bold text-tinta">{aviso}</p>}
      <Aparelho
        key={mesa}
        aparelho={aparelho}
        mesas={DETETIVES}
        minhaMesa={eu.mesa}
        jogo
        semLimite
        pedir={pedir}
        pronto={pronto ? <p className="faixa mt-4 border-2 border-acento font-bold">Você está pronto.</p> : <button className="bt p mt-4" onClick={() => setPronto(true)}>Pronto, por mim pode seguir</button>}
      />
    </div>
  );
}
