import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DETETIVES, LIXEIRA, MURAL, type Relogio, type VisaoCelular } from "@caso-aberto/compartilhado";
import { useConexao, type EstadoConexao } from "../../comum/conexao";
import { AVISO_PAUSA, corMesa, mmss, nomeFase, semExemplo, textoSobre, useRestante } from "../../comum/visual";
import { Acusar } from "./Acusar";
import { DestaqueDoJogo, RevisaoDoJogo } from "./Registro";
import { vigiarToques } from "./acordado";
import { Entrada } from "./Entrada";
import { Mural } from "./Mural";
import { Visita } from "./Visita";
import { CartaoDepoimento, Interrogatorio } from "./Interrogatorio";
import { Aparelho } from "./Aparelho";
import { Folha, Imagem, LinhaPista, Secao, comEnsaio, comoPista, conexao, gravarSessao, guardadasTodas, lerSessao, pistasVisiveis, usarToken, type Fazer, type PropsTela, type Sessao } from "./pecas";

const salaDaUrl = new URLSearchParams(location.search).get("sala")?.toUpperCase();

export function App() {
  const e = useConexao(conexao);
  // Leu o QR de outra sala: mostra a entrada, mas guarda o caminho de volta para a antiga.
  const [guardada, setGuardada] = useState(lerSessao);
  const [sessao, setSessao] = useState<Sessao | null>(() => (guardada && (!salaDaUrl || salaDaUrl === guardada.codigo) ? guardada : null));
  const [aviso, setAviso] = useState<string | null>(null);
  const atual = useRef(sessao);
  atual.current = sessao;

  useEffect(() => {
    if (!sessao) return;
    usarToken(sessao.token);
    conexao.conectar();
    const parar = vigiarToques();
    return () => {
      parar();
      conexao.desconectar();
    };
    // Só troca de conexão quando troca o token (tirar a marca da lixeira não reconecta).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessao?.token]);

  useEffect(() => {
    if (e.fim !== "invalida") return;
    // Apagada pela TV (ou sumida depois disso): pode estar na lixeira e voltar. Guarda a sessão pelo prazo da lixeira.
    const lixeira = /apagada|não está mais salva|lixeira/i.test(e.motivoFim ?? "");
    const s = atual.current;
    const fica = lixeira && s ? { ...s, naLixeiraDesde: s.naLixeiraDesde ?? Date.now() } : null;
    gravarSessao(fica);
    setGuardada(fica);
    setSessao(null);
    setAviso(fica ? `Este caso foi para a lixeira da TV. Se alguém trouxer de volta em até ${LIXEIRA.dias} dias, toque em "Voltar para a minha mesa".` : "A partida anterior não existe mais. Leia o QR da TV.");
  }, [e.fim, e.motivoFim]);

  // Voltou a entrar: se estava na lixeira, foi restaurada.
  useEffect(() => {
    if (!e.visao || !sessao?.naLixeiraDesde) return;
    // Ao restaurar, o código da sala pode mudar (se outra sala já usava o antigo).
    const { naLixeiraDesde: _, ...resto } = sessao;
    const s = { ...resto, codigo: e.visao.partida.codigo };
    gravarSessao(s);
    setGuardada(s);
    setSessao(s);
  }, [e.visao, sessao]);

  if (!sessao)
    return (
      <Entrada
        aviso={aviso}
        antiga={guardada}
        voltar={() => setSessao(guardada)}
        pronto={(s) => {
          gravarSessao(s);
          setGuardada(s);
          setAviso(null);
          setSessao(s);
        }}
      />
    );
  if (e.fim === "substituida")
    return <Recado titulo="Sua mesa abriu em outro lugar" texto="Outra aba ou outro celular está com ela." botao="Usar este celular" acao={() => conexao.conectar()} />;
  if (!e.visao) return <Recado titulo="Entrando na delegacia…" texto="Se demorar, confira se o celular está no mesmo Wi-Fi da TV." />;
  return <Partida e={e} v={comEnsaio(e.visao)} />;
}

function Recado({ titulo, texto, botao, acao }: { titulo: string; texto: string; botao?: string; acao?: () => void }) {
  return (
    <div className="tela justify-center p-5">
      <div className="faixa p-5">
        <h1 className="d text-[36px]">{titulo}</h1>
        <p className="mt-1 text-sub">{texto}</p>
        {botao && <button className="bt p mt-5" onClick={acao}>{botao}</button>}
      </div>
    </div>
  );
}

type Aba = "visita" | "perguntas" | "aparelho" | "acusar" | "pasta" | "pistas" | "mural" | "arquivo" | "caderno";
const NOME_ABA: Record<Aba, string> = { visita: "Visita", perguntas: "Perguntas", aparelho: "Aparelho", acusar: "Acusar", pasta: "Pasta", pistas: "Pistas", mural: "Mural", arquivo: "Arquivo", caderno: "Caderno" };

function Partida({ e, v }: { e: EstadoConexao<VisaoCelular>; v: VisaoCelular }) {
  const { fase } = v.partida;
  const [aba, setAba] = useState<Aba>("pistas");
  const [sel, setSel] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);
  const [pistaAberta, setPistaAberta] = useState<string | null>(null);
  const [toast, setToast] = useState<{ t: string; ruim: boolean; n: number } | null>(null);
  const [noAr, setNoAr] = useState(0);
  const caderno = useCaderno(v);
  const emVisita = v.visita !== null;
  const emInterrogatorio = !!v.interrogatorio;
  const emAparelho = !!v.aparelho;

  useEffect(() => {
    if (!toast) return;
    // Erro fica mais tempo: quem estava olhando a TV precisa ver que o toque não valeu.
    const t = setTimeout(() => setToast(null), toast.ruim ? 9000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    setSel([]);
    setAba(fase === "acusacao" ? "acusar" : emVisita ? "visita" : emInterrogatorio ? "perguntas" : emAparelho && !v.aparelho?.aberto ? "aparelho" : "pistas");
    // Abrir o aparelho não troca a aba de quem está lendo (aberto fica fora das dependências).
  }, [fase, v.partida.rodada, emVisita, emInterrogatorio, emAparelho]);

  const avisar = useCallback((t: string, ruim = false) => setToast((x) => ({ t, ruim, n: (x?.n ?? 0) + 1 })), []);
  const fazer: Fazer = useCallback(async (nome, dados) => {
    setNoAr((n) => n + 1);
    const r = await conexao.pedir<typeof nome, Record<string, unknown>>(nome, dados);
    setNoAr((n) => n - 1);
    if (!r.ok) avisar(r.mensagem, true);
    return r;
  }, [avisar]);

  const props: PropsTela = { v, fazer, avisar, ocupado: noAr > 0 };
  // Caso guardado: só a tela de continuar, em qualquer fase com relógio.
  const parado = v.relogio.pausa === "guardada";
  const jogando = !parado && (v.partida.rodada !== null || fase === "acusacao");
  const pasta = v.eu.revisao ? (["pasta"] as const) : [];
  const abas: Aba[] = fase === "acusacao" ? ["acusar", ...pasta, "pistas", "mural", "arquivo", "caderno"] : [...(emVisita ? (["visita"] as const) : []), ...(emInterrogatorio ? (["perguntas"] as const) : []), ...(emAparelho ? (["aparelho"] as const) : []), ...pasta, "pistas", "mural", "arquivo", "caderno"];
  const pedidosDeOutros = v.mural.pedidos.filter((p) => p.pedidoPorMesa !== v.eu.mesa).length;
  const ligando = aba === "mural" && sel.filter((id) => v.mural.cartoes.some((c) => c.id === id)).length === 2;

  return (
    <div className="tela">
      <Topo v={v} relogio={e.relogio} desvio={e.desvio} abrirMenu={() => setMenu(true)} />
      {!e.conectado && <p role="status" className="mx-2.5 bg-aviso px-3 py-1.5 text-[16px] font-bold text-tinta">Sem conexão. Tentando voltar…</p>}
      {jogando && v.eu.situacao !== "ativa" && <p className="mx-2.5 bg-aviso px-3 py-1.5 text-[16px] font-bold text-tinta">Você está assistindo.</p>}
      {parado ? <Guardado {...props} /> : <Votacao {...props} />}
      {jogando && <VotoCuidador {...props} />}
      {fase === "entrada" && <Espera {...props} />}
      {fase === "abertura" && !parado && <Abertura {...props} />}
      {(fase === "revelacao" || fase === "encerrada") && !parado && <Fim {...props} />}
      {fase === "destaque" && !parado && <DestaqueDoJogo {...props} desvio={e.desvio} />}
      {fase === "abandonada" && <div className="rolo"><p className="faixa">Esta partida foi encerrada.</p></div>}
      {jogando && aba === "acusar" && <Acusar {...props} />}
      {jogando && aba === "pasta" && <RevisaoDoJogo {...props} />}
      {jogando && aba === "visita" && v.visita && (
        <Visita
          visita={v.visita}
          mesas={v.mesas}
          provas={[...v.arquivo.pistas, ...v.comuns]}
          minhaMesa={v.eu.mesa}
          pedir={(nome, dados) => void fazer(nome, dados)}
          pronto={<Pronto {...props} guardadas={guardadasTodas(v).length} fala="Pronto, por mim pode seguir" />}
        />
      )}
      {jogando && aba === "perguntas" && v.interrogatorio && (
        <Interrogatorio
          interrogatorio={v.interrogatorio}
          suspeitos={v.caso.suspeitos}
          mesas={v.mesas}
          minhaMesa={v.eu.mesa}
          jogo={v.eu.situacao === "ativa"}
          desvio={e.desvio}
          pedir={(nome, dados) => void fazer(nome, dados)}
          pronto={<Pronto {...props} guardadas={guardadasTodas(v).length} fala="Pronto, por mim pode seguir" />}
        />
      )}
      {jogando && aba === "aparelho" && v.aparelho && (
        <Aparelho
          aparelho={v.aparelho}
          mesas={v.mesas}
          minhaMesa={v.eu.mesa}
          jogo={v.eu.situacao === "ativa"}
          semLimite={v.relogio.semLimite}
          pedir={(nome, dados) => fazer(nome, dados)}
          pronto={<Pronto {...props} guardadas={guardadasTodas(v).length} fala="Pronto, por mim pode seguir" />}
        />
      )}
      {jogando && aba === "pistas" && <Pistas {...props} abrir={setPistaAberta} />}
      {jogando && aba === "mural" && <Mural {...props} sel={sel} setSel={setSel} abrirPista={setPistaAberta} />}
      {jogando && aba === "arquivo" && <Arquivo {...props} abrir={setPistaAberta} />}
      {jogando && aba === "caderno" && <Caderno {...caderno} />}
      {jogando && !ligando && (
        <nav className="flex gap-1 bg-painel p-2" style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}>
          {abas.map((a) => (
            <button key={a} aria-current={a === aba ? "page" : undefined} onClick={() => setAba(a)} className={`relative min-h-[54px] min-w-0 flex-auto rounded-lg px-1 font-bold ${abas.length > 5 ? "text-[14px] max-[380px]:text-[13px] max-[380px]:tracking-[-0.01em]" : "text-[16px]"} ${a === aba ? "bg-papel text-tinta" : "text-sub"}`}>
              {NOME_ABA[a]}
              {a === "mural" && pedidosDeOutros > 0 && <span className="absolute top-0.5 right-1 grid size-5.5 place-items-center rounded-full bg-acento text-[14px] text-tinta" aria-label={`${pedidosDeOutros} pedido para confirmar`}>{pedidosDeOutros}</span>}
            </button>
          ))}
        </nav>
      )}
      <AnimatePresence>
        {pistaAberta && !parado && <FolhaPista key={pistaAberta} {...props} id={pistaAberta} fechar={() => setPistaAberta(null)} />}
        {menu && <Menu key="menu" {...props} fechar={() => setMenu(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.p key={toast.n} role={toast.ruim ? "alert" : "status"} onClick={() => setToast(null)} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className={`absolute inset-x-4 top-20 z-30 px-4 py-3 font-bold text-tinta shadow-lg ${toast.ruim ? "bg-aviso" : "bg-acento"}`}>{toast.t}</motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function Topo({ v, relogio, desvio, abrirMenu }: { v: VisaoCelular; relogio: Relogio | null; desvio: number; abrirMenu: () => void }) {
  const resta = useRestante(relogio, desvio);
  const cor = corMesa(v.eu.mesa);
  const parado = !!relogio && AVISO_PAUSA[relogio.pausa];
  return (
    <header className="mx-2.5 mt-3">
      <div className="flex min-h-14 items-center gap-2 bg-painel py-1.5 pr-1.5 pl-2.5">
        <b className="max-w-[45%] shrink-0 truncate px-2 py-0.5 text-[18px]" style={{ background: cor, color: textoSobre(cor) }}>{v.eu.apelido}</b>
        {/* Apelido longo: a fase quebra em duas linhas, o relógio nunca é cortado. */}
        <span className="min-w-0 text-[16px] leading-tight tabular-nums"><span className="whitespace-nowrap">{nomeFase(v.partida)}</span> <span className="whitespace-nowrap">{resta !== null ? `· ${mmss(resta)}` : relogio?.semLimite ? "· sem relógio" : ""}</span></span>
        {v.partida.exemplo && <i className="bg-acento px-1.5 max-[379px]:hidden text-[14px] font-bold text-tinta not-italic">exemplo</i>}
        <button className="bt ml-auto" style={{ minHeight: 48, borderWidth: 1.5, padding: "0 11px" }} onClick={abrirMenu}>Menu</button>
      </div>
      {parado && relogio.pausa !== "guardada" && <p role="status" className="bg-aviso px-3 py-1 text-[16px] font-bold text-tinta">{parado}</p>}
    </header>
  );
}

function Detetives({ v }: { v: VisaoCelular }) {
  return (
    <ul>
      {v.mesas.map((m) => {
        const cor = corMesa(m.mesa);
        const s = m.situacao === "saiu" ? "saiu" : !m.comSinal ? "sem sinal" : m.situacao === "assistindo" ? "assistindo" : m.pronto ? "pronto" : m.anfitriao ? "anfitrião" : "";
        return (
          <li key={m.id} className="faixa mb-1.5 flex items-center gap-3" style={{ padding: "6px 12px 6px 6px" }}>
            <span className="grid size-10 place-items-center font-bold" style={{ background: cor, color: textoSobre(cor) }}>{m.iniciais}</span>
            <span aria-hidden="true">{m.avatar}</span>
            <b className="d text-[24px]">{m.apelido}{m.mesa === v.eu.mesa ? " (você)" : ""}</b>
            <span className="ml-auto text-[16px] text-sub">{s}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Espera({ v, fazer, ocupado }: PropsTela) {
  const n = v.mesas.filter((m) => m.situacao === "ativa").length;
  const faltam = Math.max(0, DETETIVES.minimo - n);
  const anfitriao = v.mesas.find((m) => m.anfitriao);
  return (
    <div className="rolo">
      <div className="faixa">
        <h1 className="d text-[36px]">Você está na mesa {v.eu.mesa}</h1>
        <p className="text-sub">Sala {v.partida.codigo} · {n} de {DETETIVES.maximo} detetives</p>
      </div>
      <div className="mt-3"><Detetives v={v} /></div>
      {v.eu.anfitriao ? (
        <button className="bt p mt-3" disabled={faltam > 0 || ocupado} onClick={() => fazer("sala:comecar", {})}>
          {faltam ? `Falta${faltam > 1 ? "m" : ""} ${faltam} detetive${faltam > 1 ? "s" : ""}` : `Começar com ${n}`}
        </button>
      ) : (
        <p className="faixa mt-3">{anfitriao ? `${anfitriao.apelido} toca em Começar quando todos entrarem.` : "Esperando os detetives."}</p>
      )}
      <CodigoVolta v={v} />
    </div>
  );
}

function CodigoVolta({ v }: { v: VisaoCelular }) {
  return (
    <div className="faixa mt-3">
      <p className="text-[16px] text-sub">Código de volta, para retomar sua mesa em outro celular:</p>
      <p className="d text-[34px] tracking-widest">{v.eu.codigoVolta}</p>
    </div>
  );
}

function Abertura(props: PropsTela) {
  const { v } = props, { caso } = v;
  return (
    <div className="rolo">
      <div className="faixa">
        <h1 className="d text-[36px]">{semExemplo(caso.titulo)}</h1>
        <p className="mt-2">{semExemplo(caso.abertura.texto)}</p>
      </div>
      <FichaDoCaso v={v} />
      {v.relogio.semLimite && <Pronto {...props} fala="Já li, pode seguir" />}
    </div>
  );
}

function FichaDoCaso({ v }: { v: VisaoCelular }) {
  const { caso } = v;
  return (
    <>
      <Secao titulo="Vítima">
        <div className="faixa"><b className="d text-[24px]">{semExemplo(caso.vitima.nome)}</b><p className="text-[16px] text-sub">{semExemplo(caso.vitima.texto)}</p></div>
      </Secao>
      {([["Suspeitos", caso.suspeitos], ["Armas", caso.armas], ["Locais", caso.locais]] as const).map(([t, l]) => (
        <Secao key={t} titulo={t}>
          {l.map((o) => (
            <div key={o.id} className="faixa mb-1.5 flex items-center gap-3">
              {o.imagem && <Imagem p={o} tamanho="size-14" retrato={t === "Suspeitos"} />}
              <div><b className="d text-[24px]">{semExemplo(o.nome)}</b>{o.descricao && <p className="text-[16px] leading-snug text-sub">{semExemplo(o.descricao)}</p>}</div>
            </div>
          ))}
        </Secao>
      ))}
    </>
  );
}

function Pistas({ abrir, ...props }: PropsTela & { abrir: (id: string) => void }) {
  const { v } = props;
  const { rodada } = v.partida;
  const guardadas = v.eu.pistas.filter((p) => !p.compartilhada);
  const noMural = (id: string) => {
    const c = v.mural.cartoes.find((x) => x.item === id);
    return c ? `No mural, número ${c.numero}` : undefined;
  };
  const daCaso = v.caso.rodadas.find((r) => r.numero === rodada);
  const recentes = <T extends { rodada: number }>(l: T[]) => [...l].sort((a, b) => b.rodada - a.rodada);
  return (
    <div className="rolo">
      <div className="faixa">
        {rodada && <p className="text-[16px] text-sub">Capítulo {rodada} de {v.partida.totalRodadas}</p>}
        <h1 className="d text-[36px]">{daCaso ? semExemplo(daCaso.titulo) : "Minhas pistas"}</h1>
        {daCaso?.texto && <p className="text-[16px]">{semExemplo(daCaso.texto)}</p>}
        <p className="text-[16px] text-sub">{guardadas.length ? `Você guarda ${guardadas.length} pista${guardadas.length > 1 ? "s" : ""} que só você vê.` : "Você já compartilhou tudo o que recebeu."}</p>
      </div>
      <Secao titulo="Entregues só a você" vazio={v.eu.pistas.length ? undefined : "Nada por enquanto."}>
        {recentes(v.eu.pistas).map((p) => (
          <LinhaPista key={p.id} p={p} estado={p.compartilhada ? { t: "Compartilhada" } : { t: "Guardada", forte: true }} nota={noMural(p.id) ?? (p.compartilhadaPor ? `${apelido(v, p.compartilhadaPor)} compartilhou em seu nome` : p.compartilhada ? "No Arquivo" : "Só você vê")} abrir={() => abrir(p.id)} />
        ))}
      </Secao>
      {(v.eu.cuido ?? []).map((c) => (
        <Secao key={c.mesa} titulo={`De ${apelido(v, c.mesa)} (você cuida)`} vazio={c.pistas.length ? undefined : "Nada por enquanto."}>
          {recentes(c.pistas).map((p) => (
            <LinhaPista key={p.id} p={p} estado={p.compartilhada ? { t: "Compartilhada" } : { t: "Guardada", forte: true }} nota={noMural(p.id) ?? (p.compartilhada ? "No Arquivo" : `Só você e ${apelido(v, c.mesa)} veem`)} abrir={() => abrir(p.id)} />
          ))}
        </Secao>
      ))}
      <Secao titulo="De todos" vazio={v.comuns.length ? undefined : "Nada por enquanto."}>
        {recentes(v.comuns).map((p) => <LinhaPista key={p.id} p={p} estado={{ t: "Comum" }} nota={noMural(p.id)} abrir={() => abrir(p.id)} />)}
      </Secao>
      {rodada && !v.visita && !v.interrogatorio && <Pronto {...props} guardadas={guardadasTodas(v).length} fala="Pronto, por mim pode seguir" />}
    </div>
  );
}

/** Nos capítulos, e em qualquer fase que o caso deixou sem relógio. */
function Pronto({ v, fazer, fala, guardadas = 0 }: PropsTela & { fala: string; guardadas?: number }) {
  const [confirmar, setConfirmar] = useState(false);
  // Estado próprio, não o "ocupado" geral: outro pedido preso (Wi-Fi oscilando) não pode apagar este botão.
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { conectado } = useConexao(conexao);
  const esperando = v.mesas.filter((m) => m.situacao === "ativa" && m.comSinal && !m.pronto);
  const capitulo = v.partida.rodada !== null;
  if (v.eu.situacao !== "ativa") return null;
  // Capítulo do aparelho: o servidor recusa o "Pronto" (aparelho_fechado) até ele abrir; explica antes de tocar.
  if (capitulo && v.aparelho && !v.aparelho.aberto)
    return <p className="faixa mt-4 border-2 border-sub text-[16px]"><b>Pronto só depois de abrir o aparelho.</b> {v.relogio.semLimite ? "Este capítulo não tem relógio: ele" : "O capítulo"} acaba quando a senha certa abrir {semExemplo(v.aparelho.nome)} ou quando o grupo pedir todas as dicas{v.relogio.semLimite ? "" : ", ou no fim do tempo"}. Tentem na aba Aparelho.</p>;
  if (v.eu.pronto) return <p className="faixa mt-4 border-2 border-acento"><b>Você está pronto.</b> {esperando.length ? `Falta: ${esperando.map((m) => m.apelido).join(", ")}.` : ""}</p>;
  const enviar = async () => {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    const r = await fazer("rodada:pronto", {});
    setEnviando(false);
    if (r.ok) setConfirmar(false);
    else setErro(r.mensagem);
  };
  const situacao = enviando ? (conectado ? "Enviando ao jogo…" : "Sem sinal. Envia sozinho assim que a conexão voltar.") : erro;
  const linha = situacao && <p role={erro && !enviando ? "alert" : "status"} className={`mt-2 px-3 py-2 text-[16px] font-bold ${erro && !enviando ? "bg-aviso text-tinta" : "text-sub"}`}>{situacao}</p>;
  return (
    <>
      <button className="bt p mt-4" disabled={enviando} onClick={() => (capitulo ? (setErro(null), setConfirmar(true)) : enviar())}>{enviando && !capitulo ? "Enviando…" : fala}</button>
      {!capitulo && linha}
      <AnimatePresence>
        {confirmar && (
          <Folha titulo="Terminou este capítulo?" fechar={() => setConfirmar(false)}>
            <p className="mb-3">{v.relogio.semLimite ? "O capítulo só acaba quando todos tocarem em Pronto." : "Quando todos tocarem em Pronto, o capítulo acaba antes do tempo."} Você continua podendo usar o mural até lá.</p>
            {guardadas > 0 && <p className="mb-3 text-acento">Você ainda guarda {guardadas} pista{guardadas > 1 ? "s" : ""}.</p>}
            <button className="bt p" disabled={enviando} aria-busy={enviando} onClick={enviar}>{enviando ? "Enviando…" : erro ? "Tentar de novo" : "Estou pronto"}</button>
            <div className="mb-1">{linha}</div>
          </Folha>
        )}
      </AnimatePresence>
    </>
  );
}

const apelido = (v: VisaoCelular, mesa: number) => v.mesas.find((m) => m.mesa === mesa)?.apelido ?? `mesa ${mesa}`;
const nomesDas = (v: VisaoCelular, mesas: number[]) => v.mesas.filter((m) => mesas.includes(m.mesa)).map((m) => (m.mesa === v.eu.mesa ? "você" : m.apelido)).join(", ");

/** Alguém pediu para pausar: cada um aceita ou deixa passar. */
function Votacao({ v, fazer, ocupado }: PropsTela) {
  const q = v.votacaoPausa;
  if (!q || q.para !== "pausar") return null;
  const aceitei = q.mesas.includes(v.eu.mesa);
  return (
    <div role="status" className="mx-2.5 flex items-center gap-3 bg-papel px-3 py-2 text-tinta">
      <p className="flex-1 text-[16px] leading-tight"><b>Pausar o caso?</b> Aceitaram: {nomesDas(v, q.mesas)} ({q.mesas.length} de {q.precisa})</p>
      {v.eu.situacao === "ativa" && (
        <button className="min-h-12 rounded-lg border-2 border-tinta px-3 text-[16px] font-bold disabled:opacity-50" disabled={ocupado} onClick={() => fazer("pausa:votar", { para: "pausar", quero: !aceitei })}>{aceitei ? "Desistir" : "Aceitar"}</button>
      )}
    </div>
  );
}

/**
 * Alguém está há 2 minutos sem sinal: o grupo escolhe quem cuida das pistas dela. Uma faixa por ausente.
 * Quem cuida lê e compartilha, inclusive as novas; quem volta retoma as pistas.
 */
function VotoCuidador({ v, fazer, ocupado }: PropsTela) {
  const [escolhendo, setEscolhendo] = useState<number | null>(null);
  const abertos = (v.cuidados ?? []).filter((c) => c.cuidador === null && c.ausente !== v.eu.mesa);
  if (!abertos.length || v.eu.situacao !== "ativa") return null;
  const bt = "min-h-12 shrink-0 rounded-lg border-2 border-tinta px-3 text-[16px] font-bold disabled:opacity-50";
  const propor = async (ausente: number, cuidador: number) => (await fazer("cuidador:propor", { ausente, cuidador })).ok && setEscolhendo(null);
  return (
    <>
      {abertos.map(({ ausente, proposta: q }) => {
        const aceitei = !!q?.mesas.includes(v.eu.mesa);
        return (
          <div key={ausente} role="status" className="mx-2.5 mt-1 flex items-center gap-3 bg-papel px-3 py-2 text-tinta">
            {q ? (
              <>
                <p className="flex-1 text-[16px] leading-tight">
                  <b>{q.cuidador === v.eu.mesa ? "Você" : apelido(v, q.cuidador)} cuida das pistas de {apelido(v, ausente)}?</b> Aceitaram: {nomesDas(v, q.mesas) || "ninguém"} ({q.mesas.length} de {q.precisa}).{" "}
                  <button className="font-bold underline" disabled={ocupado} onClick={() => setEscolhendo(ausente)}>Outra pessoa</button>
                </p>
                <button className={bt} disabled={ocupado} onClick={() => fazer("cuidador:votar", { ausente, quero: !aceitei })}>{aceitei ? "Desistir" : "Aceitar"}</button>
              </>
            ) : (
              <>
                <p className="flex-1 text-[16px] leading-tight"><b>{apelido(v, ausente)} está sem sinal.</b> Quem cuida das pistas até voltar?</p>
                <button className={bt} disabled={ocupado} onClick={() => setEscolhendo(ausente)}>Escolher</button>
              </>
            )}
          </div>
        );
      })}
      <AnimatePresence>
        {escolhendo !== null && (
          <Folha titulo={`Pistas de ${apelido(v, escolhendo)}`} fechar={() => setEscolhendo(null)}>
            <p className="mb-3">Quem cuida pode ler e compartilhar as pistas, inclusive as que chegarem. As anotações continuam fechadas. Vale com mais da metade de quem está aqui.</p>
            {v.mesas.filter((m) => m.mesa !== escolhendo && m.situacao === "ativa" && m.comSinal).map((m) => (
              <button key={m.mesa} className="bt mb-2 w-full" disabled={ocupado} onClick={() => propor(escolhendo, m.mesa)}>{m.mesa === v.eu.mesa ? "Eu cuido" : m.apelido}</button>
            ))}
          </Folha>
        )}
      </AnimatePresence>
    </>
  );
}

function Guardado({ v, fazer, ocupado }: PropsTela) {
  const q = v.votacaoPausa;
  const aceitei = !!q?.mesas.includes(v.eu.mesa);
  return (
    <div className="rolo">
      <div className="faixa">
        <h1 className="d text-[36px]">Caso guardado</h1>
        <p className="mt-1">Pistas, mural e caderno estão salvos. Podem desligar tudo e voltar outro dia.</p>
      </div>
      {v.eu.situacao === "ativa" && (
        <button className={`bt mt-3 w-full ${aceitei ? "" : "p"}`} disabled={ocupado} onClick={() => fazer("pausa:votar", { para: "continuar", quero: !aceitei })}>{aceitei ? "Ainda não, esperar" : "Continuar o caso"}</button>
      )}
      {q && <p className="faixa mt-3">{q.mesas.length ? `Querem continuar: ${nomesDas(v, q.mesas)}. ` : ""}{q.mesas.length} de {q.precisa} para voltar.</p>}
      <CodigoVolta v={v} />
      <div className="mt-3"><Detetives v={v} /></div>
    </div>
  );
}

function FolhaPista({ v, fazer, avisar, ocupado, id, fechar }: PropsTela & { id: string; fechar: () => void }) {
  const [certeza, setCerteza] = useState<null | "compartilhar" | "prender">(null);
  const [vertical, setVertical] = useState(false);
  const p = pistasVisiveis(v).get(id);
  if (!p) return null;
  const dono = (v.eu.cuido ?? []).find((c) => c.pistas.some((x) => x.id === id));
  const minha = v.eu.pistas.find((x) => x.id === id) ?? dono?.pistas.find((x) => x.id === id);
  const guardada = !!minha && !minha.compartilhada;
  const por = v.eu.pistas.find((x) => x.id === id)?.compartilhadaPor;
  const cartao = v.mural.cartoes.find((c) => c.item === id);
  const ativo = v.eu.situacao === "ativa";
  const podePrender = ativo && !v.mural.travado && !cartao;
  const cheio = v.mural.cartoes.length >= MURAL.maxCartoes;
  const compartilhar = async () => {
    if ((await fazer("evidencia:compartilhar", { evidenciaId: id })).ok) {
      avisar("Pista no Arquivo. Todos já podem ler.");
      fechar();
    }
  };
  const prender = async () => {
    if ((await fazer("mural:prender", { item: id })).ok) {
      avisar("Presa no mural. Olhe na TV.");
      fechar();
    }
  };
  const acoes = certeza ? (
    <div className="space-y-2.5">
      <p className="font-bold text-acento">{certeza === "prender" ? "Prender também mostra a pista a todos." : "Todos vão poder ler."} Não tem volta.</p>
      <button className="bt p" disabled={ocupado} onClick={certeza === "prender" ? prender : compartilhar}>{certeza === "prender" ? "Prender e compartilhar" : "Compartilhar com todos"}</button>
      <button className="bt w-full" onClick={() => setCerteza(null)}>Guardar comigo</button>
    </div>
  ) : podePrender || (guardada && ativo) ? (
    <div className="space-y-2.5">
      {podePrender && <button className="bt p" disabled={ocupado || cheio} onClick={() => (guardada ? setCerteza("prender") : prender())}>{cheio ? "Mural cheio: tire uma antes" : "Prender no mural"}</button>}
      {guardada && ativo && <button className="bt w-full" disabled={ocupado} onClick={() => setCerteza("compartilhar")}>Compartilhar no Arquivo</button>}
    </div>
  ) : null;
  return (
    <Folha titulo={semExemplo(p.titulo)} fechar={fechar} rodape={acoes}>
      {/* Foto em pé ganha mais altura: no tamanho das horizontais o detalhe ficava pequeno. */}
      {p.imagem && <img src={p.imagem} alt="" onLoad={(e) => setVertical(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)} className={`mb-3 w-full bg-img object-contain ${vertical ? "max-h-[50vh]" : "max-h-60"}`} />}
      <p className="bg-papel p-3.5 text-[18px] whitespace-pre-line text-tinta">{semExemplo(p.texto)}</p>
      <p className="my-3 text-[16px] text-sub">
        {p.epoca ? `${p.epoca}. ` : ""}
        {guardada ? (dono ? `Pista de ${apelido(v, dono.mesa)}, que você cuida. Só vocês dois veem.` : "Só você vê esta pista.") : por ? `No Arquivo: ${apelido(v, por)} compartilhou em seu nome enquanto você estava sem sinal.` : p.formato === "lembranca" ? "No Arquivo: todos podem ler." : p.tipo === "comum" ? "Pista comum: todos veem." : `No Arquivo${p.compartilhadaPorMesa ? `, por ${v.mesas.find((m) => m.mesa === p.compartilhadaPorMesa)?.apelido}` : ""}: todos podem ler.`}
        {cartao ? ` No mural, número ${cartao.numero}.` : ""}
      </p>
    </Folha>
  );
}

function Arquivo({ v, fazer, avisar, ocupado, abrir }: PropsTela & { abrir: (id: string) => void }) {
  const apelido = (mesa?: number) => v.mesas.find((m) => m.mesa === mesa)?.apelido;
  // Depoimento vai ao mural como a lembrança; o título do cartão é a pergunta.
  const podePrender = v.eu.situacao === "ativa" && !v.mural.travado;
  const cheio = v.mural.cartoes.length >= MURAL.maxCartoes;
  const prender = async (item: string) => {
    if ((await fazer("mural:prender", { item })).ok) avisar("Depoimento no mural. Olhe na TV.");
  };
  const noMural = (item: string) => {
    const c = v.mural.cartoes.find((k) => k.item === item);
    if (c) return <p className="mt-2 text-[16px] font-bold text-[#33475a]">No mural, número {c.numero}.</p>;
    if (!podePrender) return undefined;
    return <button className="bt mt-2.5 w-full border-tinta" disabled={ocupado || cheio} onClick={() => void prender(item)}>{cheio ? "Mural cheio: tire uma antes" : "Prender no mural"}</button>;
  };
  // Os filtros saem das próprias pistas: capítulo que ainda não entregou nada não aparece.
  const [cap, setCap] = useState<number | null>(null);
  const capitulos = [...new Set([...v.arquivo.pistas, ...v.comuns, ...v.arquivo.lembrancas].map((p) => p.rodada).concat((v.arquivo.depoimentos ?? []).map((d) => d.capitulo)))].sort((a, b) => a - b);
  const depoimentos = [...(v.arquivo.depoimentos ?? [])].filter((d) => cap === null || d.capitulo === cap).sort((a, b) => a.ordem - b.ordem);
  const doCap = <T extends { rodada: number }>(l: T[]) => (cap === null ? l : l.filter((p) => p.rodada === cap));
  const compartilhadas = doCap(v.arquivo.pistas), comuns = doCap(v.comuns), lembrancas = doCap(v.arquivo.lembrancas.map(comoPista));
  return (
    <div className="rolo">
      <div className="faixa"><h1 className="d text-[36px]">Arquivo do caso</h1><p className="text-[16px] text-sub">O que todos podem ler.</p></div>
      {capitulos.length > 1 && (
        <div role="group" aria-label="Filtrar por capítulo" className="-mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 pb-1">
          {[null, ...capitulos].map((c) => (
            <button key={c ?? 0} aria-pressed={cap === c} onClick={() => setCap(c)} className={`min-h-12 shrink-0 rounded-lg border-2 px-3.5 text-[16px] font-bold ${cap === c ? "border-papel bg-papel text-tinta" : "border-sub bg-painel text-sub"}`}>{c === null ? "Tudo" : `Capítulo ${c}`}</button>
          ))}
        </div>
      )}
      <Secao titulo="Compartilhadas" vazio={compartilhadas.length ? undefined : cap === null ? "Ninguém compartilhou uma pista ainda." : "Nada compartilhado deste capítulo."}>
        {[...compartilhadas].reverse().map((p) => <LinhaPista key={p.id} p={p} nota={p.compartilhadaPorMesa ? `Por ${apelido(p.compartilhadaPorMesa)}` : undefined} abrir={() => abrir(p.id)} />)}
      </Secao>
      <Secao titulo="Pistas comuns" vazio={comuns.length ? undefined : "Nada por enquanto."}>
        {comuns.map((p) => <LinhaPista key={p.id} p={p} abrir={() => abrir(p.id)} />)}
      </Secao>
      {lembrancas.length > 0 && (
        <Secao titulo="Lembranças">
          {lembrancas.map((l) => <LinhaPista key={l.id} p={l} abrir={() => abrir(l.id)} />)}
        </Secao>
      )}
      {depoimentos.length > 0 && (
        <Secao titulo="Depoimentos">
          {depoimentos.map((d) => <CartaoDepoimento key={d.perguntaId} d={d} suspeito={semExemplo(v.caso.suspeitos.find((s) => s.id === d.suspeito)?.nome ?? "")} quem={d.porMesa === v.eu.mesa ? "Você" : (apelido(d.porMesa) ?? "")} extra={noMural(d.perguntaId)} />)}
        </Secao>
      )}
      <Secao titulo={`Recados: ${semExemplo(v.caso.delegado.nome)}`} vazio={v.arquivo.recados.length ? undefined : "Nenhum recado ainda."}>
        {[...v.arquivo.recados].reverse().map((r) => <p key={r.id} className="faixa mb-1.5">{semExemplo(r.texto)}</p>)}
      </Secao>
      <FichaDoCaso v={v} />
    </div>
  );
}

/** Anotações: ficam neste componente (sobrevivem à troca de aba) e vão para o servidor 0,8 s depois da última tecla. */
function useCaderno(v: VisaoCelular) {
  const [texto, setTexto] = useState(v.eu.anotacoes);
  const [salvo, setSalvo] = useState(true);
  const ultimo = useRef(texto), fila = useRef(false), ocupado = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const salvar = useCallback(async () => {
    if (ocupado.current) return void (fila.current = true); // um envio por vez, para o antigo não chegar depois do novo
    ocupado.current = true;
    const enviado = ultimo.current;
    const r = await conexao.pedir("anotacoes:salvar", { texto: enviado });
    ocupado.current = false;
    if (fila.current || (r.ok && ultimo.current !== enviado)) {
      fila.current = false;
      void salvar();
    } else if (r.ok) setSalvo(true);
    else timer.current = setTimeout(salvar, 5000);
  }, []);
  const mudar = (t: string) => {
    setTexto(t);
    ultimo.current = t;
    setSalvo(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(salvar, 800);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return { texto, salvo, mudar };
}

function Caderno({ texto, salvo, mudar }: ReturnType<typeof useCaderno>) {
  return (
    <div className="rolo flex flex-col">
      <div className="faixa flex items-baseline justify-between"><h1 className="d text-[36px]">Caderno</h1><span className="text-[16px] text-sub">{salvo ? "Salvo" : "Salvando…"}</span></div>
      <textarea className="mt-2.5 min-h-60 w-full flex-1 resize-none bg-papel p-3.5 text-[18px] leading-relaxed text-tinta" maxLength={5000} value={texto} onChange={(e) => mudar(e.target.value)} placeholder="Suas anotações. Só você lê." aria-label="Suas anotações" />
    </div>
  );
}

function Menu({ v, fazer, ocupado, fechar }: PropsTela & { fechar: () => void }) {
  const { fase } = v.partida;
  const podePausar = v.eu.situacao === "ativa" && v.relogio.pausa !== "guardada" && !v.votacaoPausa && !["entrada", "encerrada", "abandonada"].includes(fase);
  return (
    <Folha titulo={`Sala ${v.partida.codigo}`} fechar={fechar}>
      <CodigoVolta v={v} />
      {podePausar && (
        <div className="faixa mt-3">
          <p className="mb-2 text-[16px] text-sub">Precisam parar? O caso fica guardado e vocês continuam outro dia. Vale quando a maioria aceitar.</p>
          <button className="bt w-full" disabled={ocupado} onClick={async () => (await fazer("pausa:votar", { para: "pausar", quero: true })).ok && fechar()}>Pedir para pausar</button>
        </div>
      )}
      <h3 className="d mt-3 mb-2 text-[24px]">Detetives</h3>
      <Detetives v={v} />
      <p className="mt-3 text-[16px] text-sub">Tela apagando? Aumente o tempo de bloqueio nos ajustes do celular. O volume pode ficar no zero.</p>
    </Folha>
  );
}

/** Sem pontos nem ranking: a contagem espera as regras novas. */
function Fim(props: PropsTela) {
  const { v } = props;
  const r = v.revelacao;
  if (!r) return <div className="rolo"><p className="faixa">Olhe para a TV.</p></div>;
  const itens = [["Quem", v.caso.suspeitos, "suspeito"], ["Com o quê", v.caso.armas, "arma"], ["Onde", v.caso.locais, "local"]] as const;
  return (
    <div className="rolo">
      <div className="faixa">
        <h1 className={`d text-[36px] ${r.casoResolvido ? "text-acento" : "text-aviso"}`}>{r.casoResolvido ? "Caso encerrado!" : "O caso não foi encerrado"}</h1>
        <p className="text-sub">A história completa está na TV.</p>
      </div>
      {itens.map(([t, lista, k]) => {
        const meu = v.eu.acusacao[k], certo = meu === r.solucao[k];
        const nome = (id: string | null) => semExemplo(lista.find((o) => o.id === id)?.nome ?? "nada");
        return (
          <div key={k} className="mt-2.5 bg-papel p-3.5 text-tinta">
            <p className="text-[16px]">{t}</p>
            <p className="d text-[28px]">{nome(r.solucao[k])}</p>
            <p className="text-[16px]">{certo ? "✓ Você acertou" : `✗ Você marcou: ${nome(meu)}`}</p>
          </div>
        );
      })}
      {v.relogio.semLimite && v.partida.fase === "revelacao" && <Pronto {...props} fala="Já vi, pode encerrar" />}
    </div>
  );
}
