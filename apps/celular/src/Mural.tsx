import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { ETIQUETAS, MURAL, type Etiqueta } from "@caso-aberto/compartilhado";
import { IconeEtiqueta, NOME_ETIQUETA, corMesa, semExemplo, textoSobre } from "../../comum/visual";
import { Certo, Folha, Imagem, LinhaPista, pistasVisiveis, type PropsTela } from "./pecas";

export function Mural({ v, fazer, avisar, ocupado, sel, setSel, abrirPista }: PropsTela & { sel: string[]; setSel: (s: string[]) => void; abrirPista: (id: string) => void }) {
  const [etiqueta, setEtiqueta] = useState<Etiqueta | null>(null);
  const [prendendo, setPrendendo] = useState(false);
  const { cartoes, ligacoes, pedidos, travado } = v.mural;
  const mexe = !travado && v.eu.situacao === "ativa";
  const pistas = pistasVisiveis(v);
  const cartao = (id: string) => cartoes.find((c) => c.id === id);
  const marcados = sel.filter(cartao);
  const [a, b] = marcados.map((id) => cartao(id)!);
  const apelido = (mesa: number) => (mesa === v.eu.mesa ? "você" : (v.mesas.find((m) => m.mesa === mesa)?.apelido ?? "alguém"));
  const livres = [...pistas.values()].filter((p) => !cartoes.some((c) => c.item === p.id));
  const cheio = cartoes.length >= MURAL.maxCartoes;

  const tocar = (id: string) => {
    setEtiqueta(null);
    setSel(marcados.includes(id) ? marcados.filter((x) => x !== id) : marcados.length < 2 ? [...marcados, id] : [marcados[0]!, id]);
  };
  const ligar = async () => {
    if (!a || !b || !etiqueta) return;
    const r = await fazer("mural:ligar", { cartaoA: a.id, cartaoB: b.id, etiqueta });
    if (r.ok) {
      setSel([]);
      setEtiqueta(null);
      avisar(`Ligadas: ${a.numero} e ${b.numero}`);
    }
  };
  const tirar = async (alvo: "cartao" | "ligacao", id: string) => {
    const r = await fazer("mural:desfazer", { alvo, id });
    if (!r.ok) return;
    if (alvo === "cartao") setSel([]);
    avisar(r.desfeito ? "Tirado do mural." : "Pedido feito. Outro detetive precisa confirmar.");
  };
  const nomeDoAlvo = (alvo: "cartao" | "ligacao", id: string) => {
    if (alvo === "cartao") {
      const c = cartao(id);
      return c ? `a evidência ${c.numero}, ${semExemplo(c.titulo)}` : "uma evidência";
    }
    const l = ligacoes.find((x) => x.id === id);
    return l ? `a linha entre ${cartao(l.cartaoA)?.numero} e ${cartao(l.cartaoB)?.numero}` : "uma linha";
  };
  const pedidoDe = (id: string) => pedidos.some((p) => p.alvoId === id);

  return (
    <>
      <div className="rolo" style={{ paddingTop: 10 }}>
        <div className="faixa flex items-baseline justify-between" style={{ padding: "6px 14px" }}>
          <h1 className="d text-[36px]">Mural</h1>
          <span className="text-[16px] text-sub">{cartoes.length} de {MURAL.maxCartoes} presas</span>
        </div>
        {travado && <p className="mt-2 bg-acento px-3 py-2 text-[16px] font-bold text-tinta">Mural travado: dá para ver, não para mexer.</p>}
        {pedidos.map((p) => (
          <div key={p.id} className="faixa mt-2 flex items-center gap-3 border-2 border-acento">
            <p className="flex-1 text-[16px] leading-snug">
              {p.pedidoPorMesa === v.eu.mesa ? `Você pediu para tirar ${nomeDoAlvo(p.alvo, p.alvoId)}. Outro detetive confirma.` : `${apelido(p.pedidoPorMesa)} quer tirar ${nomeDoAlvo(p.alvo, p.alvoId)}.`}
            </p>
            {p.pedidoPorMesa !== v.eu.mesa && mexe && (
              <button className="bt" disabled={ocupado} onClick={() => fazer("mural:confirmar", { pedidoId: p.id })}>Confirmar</button>
            )}
          </div>
        ))}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {cartoes.map((c) => {
            const i = marcados.indexOf(c.id), on = i >= 0;
            return (
              <button key={c.id} aria-pressed={on} onClick={() => tocar(c.id)} aria-label={`Evidência ${c.numero}, ${semExemplo(c.titulo)}`} className={`relative h-[102px] p-1 text-center ${on ? "z-1 bg-marca text-white shadow-[0_0_0_5px_#b8360f] outline-3 -outline-offset-1 outline-white" : "bg-papel text-tinta"}`}>
                <Imagem p={{ id: c.item, imagem: pistas.get(c.item)?.imagem }} tamanho="h-[48px] w-full" />
                <b className="absolute top-1 left-1 min-w-7 bg-tinta text-[17px] leading-[25px] text-papel">{c.numero}</b>
                {on && <span className="absolute top-1 right-1 flex items-center gap-0.5 bg-white pr-1.5 pl-1 text-[16px] leading-[25px] font-bold text-[#7a2208]"><Certo className="size-4" />{i + 1}ª</span>}
                <span className="d grid h-[46px] place-items-center overflow-hidden text-[18px]" style={{ fontSize: semExemplo(c.titulo).length > 28 ? 15 : 18 }}>{semExemplo(c.titulo)}</span>
              </button>
            );
          })}
          {mexe && !cheio && (
            <button onClick={() => setPrendendo(true)} className="h-[102px] border-2 border-dashed border-fg bg-painel text-[16px] leading-tight font-bold">+ Prender<br />uma pista</button>
          )}
        </div>
        {!cartoes.length && <p className="faixa mt-3 text-sub">O mural aparece na TV para todos. Prenda duas pistas e diga o que liga uma à outra.</p>}
        {ligacoes.length > 0 && (
          <>
            <h2 className="d mt-4 mb-2 table bg-painel px-3.5 py-1 text-[25px]">Linhas ({ligacoes.length} de {MURAL.maxLigacoes})</h2>
            {ligacoes.map((l) => (
              <div key={l.id} className="faixa mb-2 flex items-center gap-2.5" style={{ padding: "6px 8px 6px 12px" }}>
                <IconeEtiqueta etiqueta={l.etiqueta} />
                <span className="flex-1 leading-tight">
                  <b>{cartao(l.cartaoA)?.numero} e {cartao(l.cartaoB)?.numero}</b> · {NOME_ETIQUETA[l.etiqueta]}
                  <span className="block text-[15px] text-sub">por {apelido(l.autorMesa)}</span>
                </span>
                {mexe && <button className="bt" disabled={ocupado || pedidoDe(l.id)} onClick={() => tirar("ligacao", l.id)}>{pedidoDe(l.id) ? "Pedido" : "Tirar"}</button>}
              </div>
            ))}
          </>
        )}
      </div>

      {a && (
        <section className="z-5 bg-painel px-3.5 pt-2.5 shadow-[0_-6px_20px_#0005]" style={{ paddingBottom: b ? "max(14px, env(safe-area-inset-bottom))" : 8 }}>
          {b ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="d text-[28px]">O que liga a {a.numero} e a {b.numero}?</h2>
                <button className="min-h-11 px-2 font-bold underline" onClick={() => setSel([])}>Cancelar</button>
              </div>
              <p className="mb-2 text-[16px] text-sub">O jogo não diz se a ligação está certa.</p>
              <div className="mb-2.5 grid grid-cols-2 gap-2">
                {ETIQUETAS.map((t) => (
                  <button key={t} aria-pressed={etiqueta === t} onClick={() => setEtiqueta(t)} className={`relative flex min-h-[52px] items-center gap-1.5 rounded-lg px-1.5 text-[16px] font-bold whitespace-nowrap ${etiqueta === t ? "border-3 border-acento bg-papel text-tinta" : "border-2 border-sub"}`}>
                    <IconeEtiqueta etiqueta={t} />
                    {NOME_ETIQUETA[t]}
                    {etiqueta === t && <Certo className="absolute -top-2 -right-1.5 size-6.5 rounded-full bg-acento p-1 text-tinta shadow-[0_0_0_2px_#0c1622]" />}
                  </button>
                ))}
              </div>
              <button className="bt p" disabled={!etiqueta || ocupado || !mexe} onClick={ligar}>{etiqueta ? "Ligar no mural" : "Escolha uma etiqueta"}</button>
            </>
          ) : (
            <>
              <p className="flex items-center gap-2 text-[16px]">
                <span className="grid size-7 shrink-0 place-items-center text-[14px] font-bold" style={{ background: corMesa(a.autorMesa), color: textoSobre(corMesa(a.autorMesa)) }}>{v.mesas.find((m) => m.mesa === a.autorMesa)?.iniciais}</span>
                <span><b>{a.numero}. {semExemplo(a.titulo)}</b>{mexe && cartoes.length > 1 ? " · toque em outra para ligar" : ""}</span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button className="bt" onClick={() => abrirPista(a.item)}>Ler a pista</button>
                {mexe && <button className="bt" disabled={ocupado || pedidoDe(a.id)} onClick={() => tirar("cartao", a.id)}>{pedidoDe(a.id) ? "Pedido feito" : a.autorMesa === v.eu.mesa ? "Tirar do mural" : "Pedir para tirar"}</button>}
              </div>
            </>
          )}
        </section>
      )}

      <AnimatePresence>
        {prendendo && (
          <Folha titulo="Prender qual pista?" fechar={() => setPrendendo(false)}>
            {!livres.length && <p className="pb-4 text-sub">Tudo o que você tem já está no mural.</p>}
            {livres.map((p) => {
              const guardada = v.eu.pistas.some((x) => x.id === p.id && !x.compartilhada);
              return <LinhaPista key={p.id} p={p} estado={guardada ? { t: "Guardada", forte: true } : { t: p.tipo === "comum" ? "Comum" : "Compartilhada" }} abrir={() => (setPrendendo(false), abrirPista(p.id))} />;
            })}
          </Folha>
        )}
      </AnimatePresence>
    </>
  );
}
