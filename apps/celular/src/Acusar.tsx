import { useState } from "react";
import { AnimatePresence } from "motion/react";
import type { OpcaoPublica, VisaoCelular } from "@caso-aberto/compartilhado";
import { semExemplo } from "../../comum/visual";
import { Certo, Imagem, compartilharTodas as compartilharTudo, guardadasTodas, pistasVisiveis, type Fazer, type PropsTela } from "./pecas";
import { Anexadas, ConfirmarRegistro, EscolherProvas, type Prova } from "./Registro";

const GRUPOS = [
  { k: "suspeito", titulo: "Quem foi?", lista: (v: VisaoCelular) => v.caso.suspeitos },
  { k: "arma", titulo: "Com qual arma?", lista: (v: VisaoCelular) => v.caso.armas },
  { k: "local", titulo: "Em que lugar?", lista: (v: VisaoCelular) => v.caso.locais },
] as const;
type Marca = "suspeito" | "arma" | "local";
const nome = (l: OpcaoPublica[], id: string | null) => semExemplo(l.find((o) => o.id === id)?.nome ?? "nada marcado");
// Regra da promoção (trava 4), dita sem apontar prova nenhuma.
const SEM_PROVA = "Sem nenhuma prova anexada, a acusação conta para a maioria, mas não concorre à promoção.";

export function Acusar({ v, fazer, ocupado }: PropsTela) {
  const [lacrando, setLacrando] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  // Marca na hora e corrige com a resposta do servidor.
  const [tocado, setTocado] = useState<Partial<Record<Marca, string>>>({});
  const [tocadas, setTocadas] = useState<string[] | null>(null);
  const m = v.eu.acusacao;
  const marcado = (k: Marca) => (m.confirmada ? m[k] : (tocado[k] ?? m[k]));
  const anexadas = m.confirmada ? m.provas : (tocadas ?? m.provas);
  const faltam = GRUPOS.filter((g) => !marcado(g.k)).length;
  const ativo = v.eu.situacao === "ativa";
  const provas: Prova[] = [...pistasVisiveis(v).values()];
  const guardadas = guardadasTodas(v);
  const segunda = v.acusacao?.tentativa === 2;

  const marcar = async (k: Marca, id: string) => {
    setTocado((t) => ({ ...t, [k]: id }));
    const r = await fazer("acusacao:marcar", { [k]: id });
    if (!r.ok) setTocado((t) => ({ ...t, [k]: undefined }));
  };
  const anexar = async (ids: string[]) => {
    setTocadas(ids);
    if (!(await fazer("acusacao:marcar", { provas: ids })).ok) setTocadas(null);
  };
  const compartilharTodas = compartilharTudo(v, fazer);
  const nomesProvas = anexadas.map((id) => semExemplo(provas.find((p) => p.id === id)?.titulo ?? "")).filter(Boolean);

  if (m.confirmada) {
    return (
      <div className="rolo">
        <div className="faixa border-2 border-acento">
          <h1 className="d text-[36px] text-acento">Acusação lacrada</h1>
          {segunda && <p className="text-[16px] text-sub">Segunda tentativa. Esta é a última.</p>}
          {GRUPOS.map((g) => (
            <p key={g.k} className="mt-2"><span className="block text-[16px] text-sub">{g.titulo}</span><b className="d text-[25px]">{nome(g.lista(v), m[g.k])}</b></p>
          ))}
          <p className="mt-2"><span className="block text-[16px] text-sub">Provas anexadas</span><b className="text-[18px]">{nomesProvas.length ? nomesProvas.join(", ") : "nenhuma"}</b></p>
        </div>
        <p className="faixa mt-3 text-sub">Esperando os outros detetives. Quando todos lacrarem, a TV mostra a revelação.</p>
      </div>
    );
  }
  return (
    <div className="rolo">
      <div className="faixa">
        <h1 className="d text-[36px]">Sua acusação</h1>
        <p className="text-[16px] text-sub">Só você vê. Dá para mudar até lacrar.</p>
      </div>
      {segunda && <SegundaChance lacrada={m.lacrada} />}
      {GRUPOS.map((g) => (
        <fieldset key={g.k} disabled={!ativo}>
          <legend className="d mt-4 mb-2 table bg-painel px-3.5 py-1 text-[25px]">{g.titulo}</legend>
          {g.lista(v).map((o) => {
            const on = marcado(g.k) === o.id;
            return (
              <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => marcar(g.k, o.id)} className={`mb-2 flex min-h-[56px] w-full items-center gap-3 px-3 py-1.5 text-left text-tinta ${on ? "bg-acento" : "bg-papel"}`}>
                <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-tinta ${on ? "bg-tinta text-acento" : ""}`}>{on && <Certo className="size-5" />}</span>
                {g.k === "suspeito" && o.imagem && <Imagem p={o} tamanho="h-16 w-12" retrato />}
                <span className="d text-[24px]">{semExemplo(o.nome)}</span>
              </button>
            );
          })}
        </fieldset>
      ))}
      <section>
        <h2 className="d mt-4 mb-1 table bg-painel px-3.5 py-1 text-[25px]">Provas anexadas</h2>
        <p className="mb-2 text-[16px] text-sub">Anexe a evidência que sustenta a sua acusação. {SEM_PROVA}</p>
        <Anexadas provas={provas} anexadas={anexadas} abrir={() => setEscolhendo(true)} desligado={!ativo} />
      </section>
      <button className="bt p mt-4" disabled={faltam > 0 || ocupado || !ativo} onClick={() => setLacrando(true)}>
        {!ativo ? "Sua mesa não está ativa" : faltam ? `Falta marcar ${faltam}` : "Lacrar a acusação"}
      </button>
      <AnimatePresence>
        {escolhendo && <EscolherProvas titulo="Provas da acusação" provas={provas} anexadas={anexadas} mudar={anexar} fechar={() => setEscolhendo(false)} />}
        {lacrando && (
          <ConfirmarRegistro titulo="Lacrar?" botao="Lacrar" guardadas={guardadas.length} compartilharTodas={compartilharTodas} ocupado={ocupado} fechar={() => setLacrando(false)}
            confirmar={async () => (await fazer("acusacao:confirmar", {})).ok && setLacrando(false)}>
            {GRUPOS.map((g) => <p key={g.k} className="d text-[25px]">{nome(g.lista(v), marcado(g.k))}</p>)}
            <p className="mt-2 text-[17px]"><span className="text-sub">Provas: </span>{nomesProvas.length ? nomesProvas.join(", ") : "nenhuma"}</p>
            {!nomesProvas.length && <p className="mt-1 text-[16px] text-sub">{SEM_PROVA}</p>}
          </ConfirmarRegistro>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------- esboço sem servidor, com dados inventados; usa a tela de verdade ----------
const op = (nomes: string[], p: string) => nomes.map((n, i) => ({ id: `${p}${i}`, nome: `${n} (exemplo)` }));
export function EsbocoAcusar({ guardadas }: { guardadas: number }) {
  const [ac, setAc] = useState({ suspeito: null as string | null, arma: null as string | null, local: null as string | null, provas: [] as string[], confirmada: false });
  const [guardou, setGuardou] = useState(guardadas);
  const pista = (id: string, titulo: string, compartilhada: boolean) => ({ id, tipo: "pessoal", rodada: 1, titulo, texto: "", epoca: "2026", compartilhada });
  const v = {
    caso: { suspeitos: op(["Sra. Exemplo", "Sr. Teste", "Dona Modelo"], "s"), armas: op(["Castiçal", "Corda", "Chave inglesa"], "a"), locais: op(["Estufa", "Cozinha", "Biblioteca"], "l") },
    eu: { situacao: "ativa", acusacao: ac, pistas: [pista("g1", "Exemplo: carta guardada", !guardou), pista("g2", "Exemplo: chave guardada", !guardou)] },
    mesas: [{ mesa: 2, apelido: "Watson", situacao: "ativa", comSinal: true, acusou: false }],
    comuns: [{ id: "c1", tipo: "comum", rodada: 1, titulo: "Exemplo: bilhete rasgado", texto: "", epoca: "2026" }],
    arquivo: { pistas: [{ id: "c2", tipo: "pessoal", rodada: 2, titulo: "Exemplo: recibo do bar", texto: "", epoca: "1999", compartilhadaPorMesa: 2 }], lembrancas: [] },
  } as unknown as VisaoCelular;
  const fazer = (async (n: string, d: Record<string, unknown>) => {
    await new Promise((ok) => setTimeout(ok, 200));
    if (n === "acusacao:marcar") setAc((a) => ({ ...a, ...d }));
    if (n === "acusacao:confirmar") setAc((a) => ({ ...a, confirmada: true }));
    if (n === "evidencia:compartilhar") setGuardou(0);
    return { ok: true };
  }) as unknown as Fazer;
  return <Acusar v={v} fazer={fazer} avisar={() => {}} ocupado={false} />;
}

/** "A equipe está dividida": a primeira tentativa não teve maioria. Uma chance a mais, uma vez só. */
function SegundaChance({ lacrada }: { lacrada: boolean }) {
  return (
    <div role="status" className="faixa mt-2 border-2 border-aviso">
      <p className="d text-[25px] leading-tight">A equipe está dividida</p>
      <p className="text-[17px]">Mais uma chance, uma vez só. Conversem antes do relógio e lacrem de novo.</p>
      {lacrada && <p className="mt-1 text-[16px] text-sub">Suas marcas da primeira tentativa já estão aqui. Mude o que quiser e lacre de novo.</p>}
    </div>
  );
}
