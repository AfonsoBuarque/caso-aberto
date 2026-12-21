// TV: entrada com QR, abertura, sala com mural, acusação e revelação. Palco fixo de 1920x1080, escalado.
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Aviso, MesaPublica, OpcaoPublica, VisaoTv } from "@caso-aberto/compartilhado";
import { Conexao, guardado, useConexao } from "../../comum/conexao";
import { A, AVISO_PAUSA, NOME_ETIQUETA, NOME_FASE, Simbolo, corMesa, iniciais, mmss, semExemplo, textoSobre, useRestante } from "../../comum/visual";
import { Anel, Mural } from "./mural/Mural";
import { Delegado } from "./Delegado";

const CHAVE = "caso-aberto:tv";
type Guardado = { token: string; codigo: string };
const lerTv = (): Guardado | null => {
  try {
    return JSON.parse(guardado.ler(CHAVE) ?? "null");
  } catch {
    return null;
  }
};
const conexao = new Conexao<VisaoTv>(() => lerTv()?.token ?? null);

function usePalco() {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const f = () => setK(Math.min(innerWidth / 1920, innerHeight / 1080));
    f();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  return k;
}

export function App() {
  const k = usePalco();
  const e = useConexao(conexao);
  const [sessao, setSessao] = useState(lerTv);
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const token = sessao?.token;

  useEffect(() => {
    if (!token) return;
    conexao.conectar();
    return () => conexao.desconectar();
  }, [token]);

  useEffect(() => {
    if (e.fim !== "invalida") return;
    guardado.gravar(CHAVE, null);
    setSessao(null);
    setErro("A partida anterior não existe mais. Abra uma nova.");
  }, [e.fim]);

  const comecar = useCallback(async () => {
    setCriando(true);
    setErro(null);
    // O clique libera o som do navegador para depois (voz e efeitos entram em outra etapa).
    try {
      void new AudioContext().resume();
    } catch {
      /* sem som não impede o jogo */
    }
    conexao.conectar();
    const r = await conexao.pedir<"tv:criar_partida", { token: string; codigo: string; enderecoQr: string }>("tv:criar_partida", {});
    setCriando(false);
    if (!r.ok) {
      setErro(r.mensagem);
      return;
    }
    const nova = { token: r.token, codigo: r.codigo };
    guardado.gravar(CHAVE, JSON.stringify(nova));
    setSessao(nova); // o efeito acima reconecta já com o token da TV
  }, []);

  const novaPartida = () => {
    guardado.gravar(CHAVE, null);
    setSessao(null);
    setErro(null);
  };

  let tela: React.ReactNode;
  if (e.fim === "substituida")
    tela = <Recado titulo="Esta partida abriu em outra janela" texto="Só uma tela pode ser a TV." botao="Usar esta janela" acao={() => conexao.conectar()} />;
  else if (!sessao)
    tela = <Recado titulo="Caso Aberto" texto={erro ?? "Ligue o som da TV e clique em Começar."} botao={criando ? "Abrindo a sala…" : "Começar"} acao={criando ? undefined : comecar} />;
  else if (!e.visao) tela = <Recado titulo="Conectando ao jogo…" texto="Se demorar, confira se o servidor está ligado." />;
  else tela = <Partida v={e.visao} relogio={e.relogio} desvio={e.desvio} delegado={e.delegado} avisos={e.avisos} conectado={e.conectado} novaPartida={novaPartida} />;

  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <img className="fundo" src={`${import.meta.env.BASE_URL}fundo-a-tv.webp`} alt="" />
        {tela}
      </div>
    </div>
  );
}

function Recado({ titulo, texto, botao, acao }: { titulo: string; texto: string; botao?: string; acao?: () => void }) {
  return (
    <div className="centro">
      <div className="caixa grande" style={{ width: 900, padding: "56px 64px", textAlign: "center" }}>
        <h1 className="din" style={{ fontSize: 96, color: A.hora, margin: 0 }}>{titulo}</h1>
        <p style={{ fontSize: 34, margin: "18px 0 0", color: A.fg }}>{texto}</p>
        {botao && (
          <button className="botao-tv" onClick={acao} disabled={!acao}>
            {botao}
          </button>
        )}
      </div>
    </div>
  );
}

type PropsPartida = {
  v: VisaoTv;
  relogio: VisaoTv["relogio"] | null;
  desvio: number;
  delegado: VisaoTv["delegado"];
  avisos: Array<Aviso & { chegouEm: number }>;
  conectado: boolean;
  novaPartida: () => void;
};

function Partida({ v, relogio, desvio, delegado, avisos, conectado, novaPartida }: PropsPartida) {
  const restante = useRestante(relogio, desvio);
  const letras = useMemo(() => iniciais(v.mesas), [v.mesas]);
  const apelidos = useMemo(() => new Map(v.mesas.map((m) => [m.mesa, m.apelido])), [v.mesas]);
  const fase = v.partida.fase;
  const agoraServidor = Date.now() + desvio;
  const falaRestante = delegado ? delegado.terminaEm - agoraServidor : 0;
  const [, setTique] = useState(0);
  useEffect(() => {
    if (!delegado) return;
    const t = setInterval(() => setTique((x) => x + 1), 250);
    return () => clearInterval(t);
  }, [delegado]);

  return (
    <>
      {!conectado && <div className="faixa-aviso">Sem sinal do servidor. Tentando de novo…</div>}
      {fase === "entrada" && <Entrada v={v} letras={letras} />}
      {fase === "abertura" && <Abertura v={v} restante={restante} />}
      {(fase.startsWith("rodada_") || fase === "acusacao") && (
        <Sala v={v} restante={restante} letras={letras} apelidos={apelidos} avisos={avisos} />
      )}
      {(fase === "revelacao" || fase === "encerrada") && <Revelacao v={v} letras={letras} novaPartida={novaPartida} />}
      {fase === "abandonada" && <Recado titulo="Partida encerrada" texto="Abra uma nova partida para jogar de novo." botao="Nova partida" acao={novaPartida} />}
      {fase !== "revelacao" && fase !== "encerrada" && (
        <Delegado fala={delegado} nome={v.caso.delegado.nome} imagem={v.caso.delegado.imagem} restanteMs={falaRestante} duracaoMs={delegado ? delegado.terminaEm - delegado.comecouEm : 1} />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ entrada */
function Entrada({ v, letras }: { v: VisaoTv; letras: Map<number, string> }) {
  const ativos = v.mesas.filter((m) => m.situacao === "ativa");
  const faltam = Math.max(0, 3 - ativos.length);
  const anfitriao = v.mesas.find((m) => m.anfitriao);
  return (
    <>
      <div className="caixa" style={{ left: 120, top: 90, width: 760, height: 900, padding: 48, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <h1 className="din" style={{ fontSize: 64, margin: 0 }}>Aponte a câmera do celular</h1>
        {v.entrada?.qrSvg && <div className="qr" dangerouslySetInnerHTML={{ __html: v.entrada.qrSvg }} />}
        <p style={{ fontSize: 30, margin: "18px 0 0", color: A.sub }}>ou digite no navegador:</p>
        <p className="din" style={{ fontSize: 42, margin: "4px 0 0", color: A.hora, whiteSpace: "nowrap" }}>{(v.entrada?.enderecoQr ?? "").replace(/^http:\/\//, "").replace(/\?.*$/, "")}</p>
        {v.entrada?.avisoEndereco && <p className="aviso-caixa">{v.entrada.avisoEndereco}</p>}
      </div>
      <div className="caixa" style={{ left: 940, top: 90, width: 860, height: 900, padding: 48 }}>
        <p style={{ fontSize: 30, margin: 0, color: A.sub }}>{semExemplo(v.caso.titulo)}{v.partida.exemplo ? " · caso de teste" : ""}</p>
        <p style={{ fontSize: 34, margin: "24px 0 0" }}>Código da sala</p>
        <p className="din" style={{ fontSize: 150, letterSpacing: 16, margin: 0, lineHeight: 1, color: A.acento }}>{v.partida.codigo}</p>
        <h2 className="din" style={{ fontSize: 48, margin: "36px 0 16px" }}>Detetives na sala: {ativos.length} de 8</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <AnimatePresence>
            {v.mesas.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="ficha">
                <span className="ficha-barra" style={{ background: corMesa(m.mesa), color: textoSobre(corMesa(m.mesa)) }}>{letras.get(m.mesa)}</span>
                <span className="din" style={{ fontSize: 38 }}>{m.apelido}</span>
                <span style={{ fontSize: 30 }}>{m.avatar}</span>
                {m.anfitriao && <span style={{ fontSize: 24, color: A.sub, marginLeft: "auto" }}>anfitrião</span>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <p style={{ fontSize: 34, marginTop: 34 }}>
          {faltam > 0
            ? `Faltam ${faltam} para começar. Mínimo de 3 detetives.`
            : `Pronto para começar. ${anfitriao ? `${anfitriao.apelido} começa pelo celular.` : "Quem entrou primeiro começa pelo celular."}`}
        </p>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ abertura */
function Lista({ titulo, itens }: { titulo: string; itens: OpcaoPublica[] }) {
  return (
    <div>
      <h3 className="din" style={{ fontSize: 40, margin: "0 0 10px", color: A.hora }}>{titulo}</h3>
      {itens.map((o) => (
        <p key={o.id} className="din" style={{ fontSize: itens.length > 4 ? 31 : 36, margin: "0 0 6px", lineHeight: 1.05 }}>{semExemplo(o.nome)}</p>
      ))}
    </div>
  );
}

function Abertura({ v, restante }: { v: VisaoTv; restante: number | null }) {
  return (
    <>
      <Relogio v={v} restante={restante} />
      <div className="caixa" style={{ left: 360, top: 54, width: 1512, height: 690, padding: "40px 52px", overflow: "hidden" }}>
        <p style={{ fontSize: 28, margin: 0, color: A.sub }}>Abertura{v.partida.exemplo ? " · caso de teste, tudo é exemplo" : ""}</p>
        <h1 className="din" style={{ fontSize: 84, margin: "6px 0 14px" }}>{semExemplo(v.caso.titulo)}</h1>
        <p style={{ fontSize: v.caso.abertura.texto.length > 380 ? 27 : 32, lineHeight: 1.35, margin: 0, maxWidth: 1400 }}>{semExemplo(v.caso.abertura.texto)}</p>
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr 1fr", gap: 40, marginTop: 34 }}>
          <div>
            <h3 className="din" style={{ fontSize: 40, margin: "0 0 10px", color: A.hora }}>Vítima</h3>
            <p className="din" style={{ fontSize: 40, margin: 0 }}>{semExemplo(v.caso.vitima.nome)}</p>
            <p style={{ fontSize: 26, margin: "6px 0 0", color: A.sub }}>{semExemplo(v.caso.vitima.texto)}</p>
          </div>
          <Lista titulo="Suspeitos" itens={v.caso.suspeitos} />
          <Lista titulo="Armas" itens={v.caso.armas} />
          <Lista titulo="Locais" itens={v.caso.locais} />
        </div>
      </div>
      <Plaquinhas v={v} letras={iniciais(v.mesas)} />
    </>
  );
}

/* ------------------------------------------------------------------ sala (rodadas e acusação) */
function Relogio({ v, restante }: { v: VisaoTv; restante: number | null }) {
  const fase = v.partida.fase;
  const rodada = v.partida.rodada;
  const titulo = rodada ? v.caso.rodadas.find((r) => r.numero === rodada)?.titulo : null;
  const pausa = AVISO_PAUSA[v.relogio.pausa];
  const ultimoMinuto = restante !== null && restante <= 60000 && v.relogio.pausa === "nao";
  return (
    <div className="caixa" style={{ left: 48, top: 54, width: 232, height: 286, textAlign: "center" }}>
      <p className="din" style={{ fontSize: 103, margin: "24px 0 0", lineHeight: 1, color: ultimoMinuto ? A.aviso : A.hora }}>{mmss(restante)}</p>
      <p className="din" style={{ fontSize: 33, margin: "6px 0 0", color: A.sub }}>{pausa ? "parado" : "para acabar"}</p>
      <div style={{ height: 2, background: A.fio, margin: "10px 20px" }} />
      <p className="din" style={{ fontSize: 34, margin: 0, color: A.sub }}>
        {rodada ? `Rodada ${rodada} de ${v.partida.totalRodadas}` : NOME_FASE[fase]}
      </p>
      <p className="din" style={{ fontSize: 38, margin: "6px 12px 0", lineHeight: 1.05 }}>{titulo ? semExemplo(titulo) : fase === "acusacao" ? "Decidam" : ""}</p>
      {pausa && <p className="aviso-relogio">{pausa}</p>}
    </div>
  );
}

const ETIQUETAS = ["mesma_pessoa", "mesmo_lugar", "mesmo_horario", "nao_bate"] as const;

function textoAviso(a: Aviso, apelidos: Map<number, string>) {
  const quem = a.mesa ? apelidos.get(a.mesa) : null;
  const t: Partial<Record<Aviso["tipo"], string>> = {
    detetive_entrou: "entrou na sala",
    evidencia_compartilhada: "mandou uma pista para o Arquivo",
    mural_prendeu: "prendeu uma evidência no mural",
    mural_ligou: "ligou duas evidências",
    mural_desfez: "tirou algo do mural",
    mural_pedido: "pediu para tirar algo do mural; falta outro detetive confirmar",
    acusacao_confirmada: "lacrou a acusação",
    delegado_arquivado: "Um recado do delegado foi para o Arquivo",
  };
  const s = t[a.tipo];
  if (!s) return null;
  if (a.tipo === "delegado_arquivado") return s;
  return quem ? `${quem} ${s}` : s[0]!.toUpperCase() + s.slice(1);
}

function Sala({ v, restante, letras, apelidos, avisos }: { v: VisaoTv; restante: number | null; letras: Map<number, string>; apelidos: Map<number, string>; avisos: Array<Aviso & { chegouEm: number }> }) {
  const imagens = useMemo(() => new Map([...v.comuns, ...v.arquivo.pistas].map((p) => [p.id, p.imagem])), [v.comuns, v.arquivo.pistas]);
  const posicionar = useCallback((cartoes: Array<{ id: string; x: number; y: number }>) => void conexao.pedir("mural:posicoes", { cartoes }), []);
  const acusacao = v.partida.fase === "acusacao";
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const recentes = avisos.filter((a) => agora - a.chegouEm < 6000).map((a) => ({ a, t: textoAviso(a, apelidos) })).filter((x) => x.t);
  const primeiraMesa = v.mesas[0];
  return (
    <>
      <Relogio v={v} restante={restante} />
      <div className="caixa" style={{ left: 48, top: 362, width: 232, height: 332, padding: "16px 20px" }}>
        <p className="din" style={{ fontSize: 41, margin: 0 }}>Mural</p>
        <p className="din" style={{ fontSize: 32, margin: "2px 0 0", color: A.sub }}>{v.mural.cartoes.length} de 12 evidências</p>
        <p className="din" style={{ fontSize: 32, margin: 0, color: A.sub }}>{v.mural.ligacoes.length} de 16 linhas</p>
        <div style={{ height: 2, background: A.fio, margin: "10px 0 12px" }} />
        {ETIQUETAS.map((e) => (
          <div key={e} style={{ display: "flex", alignItems: "center", gap: 8, height: 44 }}>
            <svg viewBox="-23 -23 46 46" width="38" height="38" aria-hidden="true" style={{ flex: "none" }}>
              <circle r="20" fill={A.tinta} stroke={A.sub} strokeWidth="2" />
              <g fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" transform="scale(.85)"><Simbolo etiqueta={e} /></g>
            </svg>
            <span className="din" style={{ fontSize: 32, whiteSpace: "nowrap" }}>{NOME_ETIQUETA[e]}</span>
          </div>
        ))}
      </div>
      <div className="caixa" style={{ left: 1640, top: 54, width: 232, height: 400 }}>
        <div className="din" style={{ background: A.cab, height: 56, fontSize: 37, padding: "10px 18px 0" }}>Arquivo do caso</div>
        {[
          ["Pistas de todos", v.comuns.length],
          ["Pistas", "compartilhadas", v.arquivo.pistas.length],
          ["Recados do", "delegado", v.arquivo.recados.length],
          ["Suspeitos", v.caso.suspeitos.length],
        ].map((l, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "9px 18px 7px", borderTop: i ? `2px solid ${A.fio}` : undefined }}>
            <span className="din" style={{ fontSize: 34, lineHeight: 1.05 }}>{l.slice(0, -1).map((s, k) => <span key={k} style={{ display: "block" }}>{s}</span>)}</span>
            <span className="din" style={{ fontSize: 36 }}>{l.at(-1)}</span>
          </div>
        ))}
        <p className="din" style={{ position: "absolute", bottom: 6, width: "100%", textAlign: "center", fontSize: 29, color: A.sub, margin: 0 }}>Leia no seu celular</p>
      </div>
      <div className="caixa" style={{ left: 1640, top: 474, width: 232, height: 220, textAlign: "center" }}>
        <svg viewBox="1672 486 72 72" width="66" height="66" style={{ display: "block", margin: "10px auto 0" }} aria-hidden="true">
          <Anel x={1708} y={522} r={28} etiqueta="mesma_pessoa" mesa={primeiraMesa?.mesa ?? 2} letras={primeiraMesa ? letras.get(primeiraMesa.mesa) ?? "?" : "L"} />
        </svg>
        <p className="din" style={{ fontSize: 31, margin: "4px 8px 0", lineHeight: 1.05 }}>Cor e letra do anel mostram quem ligou</p>
        {v.partida.exemplo && (
          <div style={{ background: A.tag, color: A.tinta, margin: "8px 20px 0", padding: "2px 0" }}>
            <p className="din" style={{ fontSize: 32, margin: 0, lineHeight: 1 }}>EXEMPLO</p>
            <p className="din" style={{ fontSize: 25, margin: 0, lineHeight: 1 }}>caso de teste</p>
          </div>
        )}
      </div>
      <Mural cartoes={v.mural.cartoes} ligacoes={v.mural.ligacoes} apelidos={apelidos} letras={letras} imagens={imagens} aoPosicionar={posicionar} />
      {(acusacao || v.mural.travado) && (
        <div className="faixa-acusacao">
          <p className="din" style={{ fontSize: 52, margin: 0 }}>Hora de decidir. Cada um marca no celular, em segredo.</p>
          <p style={{ fontSize: 28, margin: "6px 0 0", color: A.sub }}>O mural está travado: dá para ver, não para mexer.</p>
        </div>
      )}
      <div className="avisos" aria-live="polite">
        <AnimatePresence>
          {(acusacao ? [] : recentes).slice(-3).map(({ a, t }) => (
            <motion.p key={a.seq} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="aviso-item">
              {a.mesa ? <span className="aviso-ponto" style={{ background: corMesa(a.mesa) }} /> : null}
              {t}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
      <Plaquinhas v={v} letras={letras} />
    </>
  );
}

function situacao(m: MesaPublica, v: VisaoTv) {
  if (m.situacao === "saiu") return { t: "saiu", alerta: false };
  if (m.situacao === "assistindo") return { t: "assistindo", alerta: false };
  if (!m.comSinal) return { t: "sem sinal", alerta: true };
  if (v.partida.fase === "acusacao") return { t: m.acusou ? "acusação lacrada" : "acusando…", alerta: false };
  if (v.partida.fase.startsWith("rodada_")) return { t: m.pronto ? "pronto" : "investigando", alerta: false };
  return { t: "ativa", alerta: false };
}

function Plaquinhas({ v, letras }: { v: VisaoTv; letras: Map<number, string> }) {
  return (
    <>
      {v.mesas.slice(0, 8).map((m, i) => {
        const cor = corMesa(m.mesa), s = situacao(m, v);
        return (
          <div key={m.id} className="caixa plaquinha" style={{ left: 48 + i * 229.57, top: 990 }}>
            <span className="plaquinha-barra" style={{ background: cor, color: textoSobre(cor) }}>{letras.get(m.mesa)}</span>
            <span className="din plaquinha-nome">{m.apelido}</span>
            <span className="din plaquinha-sit">
              {s.alerta && (
                <svg viewBox="0 0 44 44" width="26" height="26" aria-hidden="true" style={{ display: "inline", verticalAlign: "-4px", marginRight: 6 }}>
                  <path d="M0 18c13-12 31-12 44 0M10 29c7-6 17-6 24 0M2 41l40-38" fill="none" stroke={A.aviso} strokeWidth="5" strokeLinecap="round" />
                </svg>
              )}
              {s.t}
            </span>
          </div>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------------ revelação */
function Revelacao({ v, letras, novaPartida }: { v: VisaoTv; letras: Map<number, string>; novaPartida: () => void }) {
  const r = v.revelacao;
  if (!r) return <Recado titulo="Revelação" texto="Esperando o resultado…" />;
  const nome = (lista: OpcaoPublica[], id: string | null | undefined) => semExemplo(lista.find((o) => o.id === id)?.nome ?? "—");
  const ranking = [...r.pontuacao].sort((a, b) => b.total - a.total);
  const mesaDe = (apelido: string, mesa: number) => ({ cor: corMesa(mesa), l: letras.get(mesa) ?? apelido[0] });
  return (
    <>
      <div className="caixa" style={{ left: 48, top: 48, width: 1100, height: 984, padding: "36px 44px", overflow: "hidden" }}>
        <p style={{ fontSize: 28, margin: 0, color: A.sub }}>{v.partida.fase === "encerrada" ? "Fim da partida" : "Revelação"}</p>
        <h1 className="din" style={{ fontSize: 72, margin: "4px 0 10px", color: r.casoResolvido ? A.acento : A.aviso }}>
          {r.casoResolvido ? "Caso encerrado!" : "O caso não foi encerrado"}
        </h1>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, margin: "10px 0 18px" }}>
          {([["Quem", nome(v.caso.suspeitos, r.solucao.suspeito)], ["Com o quê", nome(v.caso.armas, r.solucao.arma)], ["Onde", nome(v.caso.locais, r.solucao.local)]] as const).map(([t, n]) => (
            <motion.div key={t} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={{ background: A.papel, color: A.tinta, padding: "12px 18px" }}>
              <p style={{ fontSize: 24, margin: 0 }}>{t}</p>
              <p className="din" style={{ fontSize: 46, margin: 0 }}>{n}</p>
            </motion.div>
          ))}
        </div>
        <p style={{ fontSize: 27, lineHeight: 1.35, margin: 0 }}>{semExemplo(r.texto)}</p>
        {r.provas.map((p) => (
          <p key={p.item} style={{ fontSize: 24, lineHeight: 1.3, margin: "10px 0 0", color: A.sub }}>
            <b style={{ color: A.fg }}>{p.item === "suspeito" ? "Quem" : p.item === "arma" ? "Arma" : "Local"}:</b> {semExemplo(p.explicacao)}
          </p>
        ))}
      </div>
      <div className="caixa" style={{ left: 1180, top: 48, width: 692, height: 984, padding: "36px 40px" }}>
        <h2 className="din" style={{ fontSize: 56, margin: "0 0 16px" }}>Pontos</h2>
        {ranking.map((p, i) => {
          const m = mesaDe(p.apelido, p.mesa);
          return (
            <motion.div key={p.mesa} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.15 }} className="ficha" style={{ marginBottom: 10 }}>
              <span className="ficha-barra" style={{ background: m.cor, color: textoSobre(m.cor) }}>{m.l}</span>
              <span className="din" style={{ fontSize: 40 }}>{p.apelido}{p.vencedor ? " ★" : ""}</span>
              <span className="din" style={{ fontSize: 44, marginLeft: "auto", color: p.vencedor ? A.acento : A.fg }}>{p.total}</span>
            </motion.div>
          );
        })}
        <p style={{ fontSize: 24, color: A.sub, marginTop: 16 }}>Quem 3 · arma 2 · local 2 · dossiê aberto 1 por rodada · caso encerrado 3</p>
        {v.partida.fase === "encerrada" && <button className="botao-tv menor" onClick={novaPartida}>Nova partida</button>}
      </div>
    </>
  );
}
