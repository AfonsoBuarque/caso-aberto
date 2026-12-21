import { useState } from "react";
import { AnimatePresence } from "motion/react";
import type { OpcaoPublica, VisaoCelular } from "@caso-aberto/compartilhado";
import { semExemplo } from "../../comum/visual";
import { Certo, Folha, type PropsTela } from "./pecas";

const GRUPOS = [
  { k: "suspeito", titulo: "Quem foi?", lista: (v: VisaoCelular) => v.caso.suspeitos },
  { k: "arma", titulo: "Com qual arma?", lista: (v: VisaoCelular) => v.caso.armas },
  { k: "local", titulo: "Em que lugar?", lista: (v: VisaoCelular) => v.caso.locais },
] as const;
type Marca = "suspeito" | "arma" | "local";
const nome = (l: OpcaoPublica[], id: string | null) => semExemplo(l.find((o) => o.id === id)?.nome ?? "nada marcado");

export function Acusar({ v, fazer, ocupado }: PropsTela) {
  const [lacrando, setLacrando] = useState(false);
  // Marca na hora e corrige com a resposta do servidor.
  const [tocado, setTocado] = useState<Partial<Record<Marca, string>>>({});
  const m = v.eu.acusacao;
  const marcado = (k: Marca) => (m.confirmada ? m[k] : (tocado[k] ?? m[k]));
  const faltam = GRUPOS.filter((g) => !marcado(g.k)).length;
  const ativo = v.eu.situacao === "ativa";

  const marcar = async (k: Marca, id: string) => {
    setTocado((t) => ({ ...t, [k]: id }));
    const r = await fazer("acusacao:marcar", { [k]: id });
    if (!r.ok) setTocado((t) => ({ ...t, [k]: undefined }));
  };

  if (m.confirmada) {
    const faltantes = v.mesas.filter((x) => x.situacao === "ativa" && x.comSinal && !x.acusou);
    return (
      <div className="rolo">
        <div className="faixa border-2 border-acento">
          <h1 className="d text-[36px] text-acento">Acusação lacrada</h1>
          {GRUPOS.map((g) => (
            <p key={g.k} className="mt-2"><span className="block text-[16px] text-sub">{g.titulo}</span><b className="d text-[25px]">{nome(g.lista(v), m[g.k])}</b></p>
          ))}
        </div>
        <p className="faixa mt-3 text-sub">{faltantes.length ? `Esperando: ${faltantes.map((x) => x.apelido).join(", ")}.` : "Todos acusaram. Olhe para a TV."}</p>
      </div>
    );
  }
  return (
    <div className="rolo">
      <div className="faixa">
        <h1 className="d text-[36px]">Sua acusação</h1>
        <p className="text-[16px] text-sub">Só você vê. Dá para mudar até lacrar.</p>
      </div>
      {GRUPOS.map((g) => (
        <fieldset key={g.k} disabled={!ativo}>
          <legend className="d mt-4 mb-2 table bg-painel px-3.5 py-1 text-[25px]">{g.titulo}</legend>
          {g.lista(v).map((o) => {
            const on = marcado(g.k) === o.id;
            return (
              <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => marcar(g.k, o.id)} className={`mb-2 flex min-h-[56px] w-full items-center gap-3 px-3 py-1.5 text-left text-tinta ${on ? "bg-acento" : "bg-papel"}`}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-tinta ${on ? "bg-tinta text-acento" : ""}`}>{on && <Certo className="size-5" />}</span>
                <span className="d text-[24px]">{semExemplo(o.nome)}</span>
              </button>
            );
          })}
        </fieldset>
      ))}
      <button className="bt p mt-3" disabled={faltam > 0 || ocupado || !ativo} onClick={() => setLacrando(true)}>
        {!ativo ? "Sua mesa não está ativa" : faltam ? `Falta marcar ${faltam}` : "Lacrar a acusação"}
      </button>
      <AnimatePresence>
        {lacrando && (
          <Folha titulo="Lacrar?" fechar={() => setLacrando(false)}>
            {GRUPOS.map((g) => <p key={g.k} className="d text-[25px]">{nome(g.lista(v), marcado(g.k))}</p>)}
            <p className="my-3 text-sub">Depois de lacrar, não dá mais para mudar.</p>
            <button className="bt p" disabled={ocupado} onClick={async () => (await fazer("acusacao:confirmar", {})).ok && setLacrando(false)}>Lacrar</button>
          </Folha>
        )}
      </AnimatePresence>
    </div>
  );
}
