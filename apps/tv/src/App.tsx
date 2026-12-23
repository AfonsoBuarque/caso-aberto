// TV: entrada com QR, abertura, sala com mural, acusação e revelação. Palco fixo de 1920x1080, escalado.
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LIXEIRA, MURAL as REGRAS_MURAL } from "@caso-aberto/compartilhado";
import type { Aviso, MesaPublica, OpcaoPublica, PartidaNaLixeira, PartidaSalva, RespostaCriarPartida, VisaoTv } from "@caso-aberto/compartilhado";
import { Conexao, guardado, useConexao } from "../../comum/conexao";
import { A, AVISO_PAUSA, NOME_ETIQUETA, Simbolo, corMesa, iniciais, mmss, nomeFase, semExemplo, textoSobre, useRestante } from "../../comum/visual";
import { Anel, Mural } from "./mural/Mural";
import { Delegado } from "./Delegado";
import { Visita } from "./Visita";
import { Interrogatorio } from "./Interrogatorio";
import { PainelAparelho } from "./Aparelho";
import { TelaRevelacaoV3 } from "./Revelacao";
import { useCaber } from "./caber";

const CHAVE = "caso-aberto:tv";
type Guardado = { token: string; codigo: string; partidaId?: string };
const lerTv = (): Guardado | null => {
  try {
    return JSON.parse(guardado.ler(CHAVE) ?? "null");
  } catch {
    return null;
  }
};
const conexao = new Conexao<VisaoTv>(() => lerTv()?.token ?? null);

export function usePalco() {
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

  /** Abre uma partida nova ou, com partidaId, uma que estava guardada. */
  const comecar = useCallback(async (partidaId?: string) => {
    guardado.gravar(CHAVE, null); // conecta como tela nova, sem o token antigo
    setCriando(true);
    setErro(null);
    // O clique libera o som do navegador para depois (voz e efeitos entram em outra etapa).
    try {
      void new AudioContext().resume();
    } catch {
      /* sem som não impede o jogo */
    }
    conexao.conectar();
    const r = partidaId
      ? await conexao.pedir<"tv:continuar", RespostaCriarPartida>("tv:continuar", { partidaId })
      : await conexao.pedir<"tv:criar_partida", RespostaCriarPartida>("tv:criar_partida", {});
    setCriando(false);
    if (!r.ok) {
      setErro(r.mensagem);
      return;
    }
    const nova = { token: r.token, codigo: r.codigo, partidaId: r.partidaId };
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
    tela = <Recado titulo="Esta partida abriu em outra janela" texto="Só uma tela pode ser a TV." botao="Usar esta janela" acao={() => (sessao?.partidaId ? void comecar(sessao.partidaId) : conexao.conectar())} />;
  else if (!sessao)
    tela = <Inicio erro={erro} criando={criando} comecar={comecar} />;
  else if (!e.visao) tela = <Recado titulo="Conectando ao jogo…" texto="Se demorar, confira se o servidor está ligado." />;
  else tela = <Partida v={e.visao} relogio={e.relogio} desvio={e.desvio} delegado={e.delegado} avisos={e.avisos} conectado={e.conectado} novaPartida={novaPartida} />;

  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <img className="fundo" src={`${import.meta.env.BASE_URL}fundo-quadro-tv.webp`} alt="" />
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

const ha = (ms: number) => {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 60) return min < 2 ? "agora há pouco" : `há ${min} minutos`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} hora${h > 1 ? "s" : ""}`;
  return `em ${new Date(ms).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`;
};

const DIA = 86_400_000;
const diasAte = (ms: number) => Math.max(1, Math.ceil((ms - Date.now()) / DIA));

/** Começar um caso novo, continuar um que ficou guardado ou trazer um de volta da lixeira. */
function Inicio({ erro, criando, comecar }: { erro: string | null; criando: boolean; comecar: (partidaId?: string) => Promise<void> }) {
  const [salvas, setSalvas] = useState<PartidaSalva[]>([]);
  const [lixeira, setLixeira] = useState<PartidaNaLixeira[]>([]);
  const [verLixeira, setVerLixeira] = useState(false);
  const [apagando, setApagando] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [recado, setRecado] = useState<string | null>(null);
  const carregar = useCallback(async () => {
    conexao.conectar();
    const r = await conexao.pedir<"partidas:listar", { partidas: PartidaSalva[]; lixeira?: PartidaNaLixeira[] }>("partidas:listar", {});
    if (!r.ok) return;
    setSalvas(r.partidas.filter((p) => p.detetives.length > 0));
    setLixeira(r.lixeira ?? []);
  }, []);
  useEffect(() => void carregar(), [carregar]);
  useEffect(() => {
    if (verLixeira && !lixeira.length) setVerLixeira(false);
  }, [verLixeira, lixeira.length]);

  const apagar = async (p: PartidaSalva) => {
    setOcupado(true);
    const r = await conexao.pedir("partida:apagar", { partidaId: p.id, codigo: p.codigo });
    setOcupado(false);
    setApagando(null);
    setRecado(r.ok ? `“${semExemplo(p.titulo)}” foi para a lixeira. Dá para trazer de volta por ${LIXEIRA.dias} dias.` : r.mensagem);
    await carregar();
  };
  const restaurar = async (p: PartidaNaLixeira) => {
    setOcupado(true);
    const r = await conexao.pedir<"partida:restaurar", { codigo: string }>("partida:restaurar", { partidaId: p.id });
    setOcupado(false);
    setRecado(r.ok ? `“${semExemplo(p.titulo)}” voltou para Continuar um caso. Sala ${r.codigo}.` : r.mensagem);
    if (r.ok) setVerLixeira(false);
    await carregar();
  };

  const lista = salvas.length > 0 || lixeira.length > 0;
  const nomeCaso = (p: { titulo: string; exemplo: boolean }) => `${semExemplo(p.titulo)}${p.exemplo ? " (caso de teste)" : ""}`;
  return (
    <div className="centro">
      <div style={{ width: lista ? 1180 : 900 }}>
        <div className="caixa grande solta" style={{ padding: lista ? "36px 56px 40px" : "56px 64px", textAlign: "center" }}>
          <h1 className="din" style={{ fontSize: 96, color: A.hora, margin: 0 }}>Caso Aberto</h1>
          <p style={{ fontSize: 34, margin: "12px 0 0" }}>{erro ?? "Ligue o som da TV e clique em Começar."}</p>
          <button className="botao-tv" style={{ marginTop: 24 }} disabled={criando} onClick={() => void comecar()}>{criando ? "Abrindo a sala…" : salvas.length ? "Começar um caso novo" : "Começar"}</button>
        </div>
        {lista && (
          <div className="caixa solta" style={{ marginTop: 24, padding: "26px 32px 30px" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 24, margin: "0 0 14px" }}>
              <h2 className="din" style={{ fontSize: 48, margin: 0 }}>{verLixeira ? "Lixeira" : "Continuar um caso"}</h2>
              <span style={{ fontSize: 26, color: A.sub }}>{verLixeira ? `Cada caso fica ${LIXEIRA.dias} dias aqui e depois some de vez.` : ""}</span>
              {(verLixeira || lixeira.length > 0) && (
                <button className="link-tv" style={{ marginLeft: "auto", fontSize: 28 }} onClick={() => { setVerLixeira(!verLixeira); setApagando(null); setRecado(null); }}>
                  {verLixeira ? "Voltar aos casos" : `Lixeira (${lixeira.length})`}
                </button>
              )}
            </div>
            {recado && <p style={{ fontSize: 26, margin: "0 0 12px", color: A.acento }} aria-live="polite">{recado}</p>}
            <div className="lista-salvas">
              {verLixeira
                ? lixeira.map((p) => (
                    <div key={p.id} className="salva">
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p className="din corta" style={{ fontSize: 38, margin: 0 }}>{nomeCaso(p)}</p>
                        <p className="corta" style={{ fontSize: 26, margin: "2px 0 0" }}>{p.detetives.map((d) => d.apelido).join(", ")}</p>
                        <p className="corta" style={{ fontSize: 24, margin: "2px 0 0", color: A.sub }}>{`Apagado ${ha(p.apagadaEm)} · some em ${diasAte(p.someEm)} dia${diasAte(p.someEm) > 1 ? "s" : ""}`}</p>
                      </div>
                      <button className="botao-tv menor" disabled={ocupado || criando} onClick={() => void restaurar(p)}>Trazer de volta</button>
                    </div>
                  ))
                : salvas.map((p) =>
                    apagando === p.id ? (
                      <div key={p.id} className="salva" style={{ borderColor: A.acento }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p className="din corta" style={{ fontSize: 38, margin: 0 }}>Apagar “{nomeCaso(p)}”?</p>
                          <p style={{ fontSize: 26, margin: "2px 0 0" }}>Ele fica {LIXEIRA.dias} dias na lixeira e dá para trazer de volta.</p>
                        </div>
                        <button className="link-tv" style={{ fontSize: 28 }} disabled={ocupado} onClick={() => setApagando(null)}>Cancelar</button>
                        <button className="botao-tv menor" disabled={ocupado} onClick={() => void apagar(p)}>Mandar para a lixeira</button>
                      </div>
                    ) : (
                      <div key={p.id} className="salva">
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p className="din corta" style={{ fontSize: 38, margin: 0 }}>{nomeCaso(p)}</p>
                          <p className="corta" style={{ fontSize: 26, margin: "2px 0 0" }}>{p.detetives.map((d) => d.apelido).join(", ")}</p>
                          <p className="corta" style={{ fontSize: 24, margin: "2px 0 0", color: p.impedimento ? A.aviso : A.sub }}>{p.impedimento ?? `Sala ${p.codigo} · ${p.onde.tituloRodada ? `${nomeFase(p.onde)}: ${semExemplo(p.onde.tituloRodada)}` : nomeFase(p.onde)} · ${ha(p.ultimaEm)}`}</p>
                        </div>
                        {!p.emUso && <button className="link-tv" style={{ fontSize: 28 }} disabled={criando || ocupado} onClick={() => { setApagando(p.id); setRecado(null); }}>Apagar</button>}
                        <button className="botao-tv menor" disabled={criando || !!p.impedimento} onClick={() => void comecar(p.id)}>{p.emUso ? "Trazer para cá" : "Continuar"}</button>
                      </div>
                    ),
                  )}
              {!verLixeira && !salvas.length && <p style={{ fontSize: 28, margin: 0, color: A.sub }}>Nenhum caso guardado.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Caso guardado: QR para quem volta, quem já chegou e quantos aceitaram continuar. */
function CasoGuardado({ v, letras }: { v: VisaoTv; letras: Map<number, string> }) {
  const [codigos, setCodigos] = useState<Record<number, string>>({});
  const q = v.votacaoPausa;
  const mostrar = async (mesa: number) => {
    const r = await conexao.pedir<"tv:codigo_volta", { codigoVolta: string }>("tv:codigo_volta", { mesa });
    if (r.ok) setCodigos((c) => ({ ...c, [mesa]: r.codigoVolta }));
  };
  return (
    <>
      <div className="caixa" style={{ left: 120, top: 90, width: 760, height: 900, padding: 48, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <h1 className="din" style={{ fontSize: 60, margin: 0 }}>Para voltar, leia com o celular</h1>
        {v.entrada?.qrSvg && <div className="qr" dangerouslySetInnerHTML={{ __html: v.entrada.qrSvg }} />}
        <p style={{ fontSize: 30, margin: "18px 0 0", textAlign: "center" }}>O mesmo celular volta sozinho para a sua mesa. Em outro celular, use o código de volta.</p>
      </div>
      <div className="caixa" style={{ left: 940, top: 90, width: 860, height: 900, padding: 48 }}>
        <h1 className="din" style={{ fontSize: 84, margin: 0, color: A.acento }}>Caso guardado</h1>
        <p style={{ fontSize: 32, margin: "6px 0 0" }}>Está tudo salvo. Podem desligar e voltar outro dia.</p>
        <p style={{ fontSize: 28, margin: "6px 0 24px", color: A.sub }}>Sala {v.partida.codigo} · {semExemplo(v.caso.titulo)}</p>
        {v.mesas.map((m) => {
          const quer = q?.mesas.includes(m.mesa);
          return (
            <div key={m.id} className="ficha" style={{ height: 58, marginBottom: 8 }}>
              <span className="ficha-barra" style={{ background: corMesa(m.mesa), color: textoSobre(corMesa(m.mesa)) }}>{letras.get(m.mesa)}</span>
              <span className="din" style={{ fontSize: 36 }}>{m.apelido}</span>
              <span style={{ marginLeft: "auto", fontSize: 26, color: quer ? A.acento : m.comSinal ? A.fg : A.sub }}>
                {m.comSinal ? (quer ? "quer continuar" : "chegou") : codigos[m.mesa] ? <b className="din" style={{ fontSize: 36, color: A.hora }}>{codigos[m.mesa]}</b> : <button className="link-tv" onClick={() => void mostrar(m.mesa)}>Mostrar código de volta</button>}
              </span>
            </div>
          );
        })}
        <p className="din" style={{ fontSize: 42, margin: "24px 0 0" }}>{q ? `${q.mesas.length} de ${q.precisa} aceitaram continuar` : ""}</p>
        <p style={{ fontSize: 28, margin: "4px 0 0", color: A.sub }}>No celular, toquem em “Continuar o caso”.</p>
      </div>
    </>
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

  if (v.relogio.pausa === "guardada")
    return (
      <>
        {!conectado && <div className="faixa-aviso">Sem sinal do servidor. Tentando de novo…</div>}
        <CasoGuardado v={v} letras={letras} />
      </>
    );

  return (
    <>
      {!conectado && <div className="faixa-aviso">Sem sinal do servidor. Tentando de novo…</div>}
      {fase === "entrada" && <Entrada v={v} letras={letras} />}
      {fase === "abertura" && <Abertura v={v} restante={restante} />}
      {v.visita && (
        <Visita
          visita={v.visita}
          capitulo={{ numero: v.partida.rodada ?? 0, total: v.partida.totalRodadas, titulo: semExemplo(v.caso.rodadas.find((r) => r.numero === v.partida.rodada)?.titulo ?? "") }}
          mesas={v.mesas}
          provas={[...v.comuns, ...v.arquivo.pistas]}
          exemplo={v.partida.exemplo}
          desvio={desvio}
          aviso={v.votacaoPausa?.para === "pausar" ? `Pausar o caso? ${v.votacaoPausa.mesas.length} de ${v.votacaoPausa.precisa} aceitaram` : null}
        />
      )}
      {v.interrogatorio && !v.visita && (
        <Interrogatorio
          interrogatorio={v.interrogatorio}
          delegadoFalando={!!delegado?.audio && falaRestante > 0}
          capitulo={{ numero: v.partida.rodada ?? 0, total: v.partida.totalRodadas, titulo: semExemplo(v.caso.rodadas.find((r) => r.numero === v.partida.rodada)?.titulo ?? "") }}
          suspeitos={v.caso.suspeitos}
          mesas={v.mesas}
          exemplo={v.partida.exemplo}
          desvio={desvio}
          aviso={v.votacaoPausa?.para === "pausar" ? `Pausar o caso? ${v.votacaoPausa.mesas.length} de ${v.votacaoPausa.precisa} aceitaram` : null}
        />
      )}
      {!v.visita && !v.interrogatorio && (v.partida.rodada !== null || fase === "acusacao") && (
        <Sala v={v} restante={restante} letras={letras} apelidos={apelidos} avisos={avisos} />
      )}
      {(fase === "revelacao" || fase === "destaque" || fase === "encerrada") && <Revelacao v={v} letras={letras} agora={agoraServidor} novaPartida={novaPartida} />}
      {fase === "abandonada" && <Recado titulo="Partida encerrada" texto="Abra uma nova partida para jogar de novo." botao="Nova partida" acao={novaPartida} />}
      {/* Na visita o servidor segura as falas. No interrogatório o quadro fica estreito, no canto livre embaixo do retrato. */}
      {fase !== "revelacao" && fase !== "destaque" && fase !== "encerrada" && !v.visita && (
        <Delegado fala={delegado} nome={v.caso.delegado.nome} imagem={v.caso.delegado.imagem} restanteMs={falaRestante} duracaoMs={delegado ? delegado.terminaEm - delegado.comecouEm : 1} estreito={!!v.interrogatorio} />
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

/* ------------------------------------------------------------------ sala (capítulos e acusação) */
function Relogio({ v, restante }: { v: VisaoTv; restante: number | null }) {
  const fase = v.partida.fase;
  const rodada = v.partida.rodada;
  const titulo = rodada ? v.caso.rodadas.find((r) => r.numero === rodada)?.titulo : null;
  const pausa = AVISO_PAUSA[v.relogio.pausa];
  const ultimoMinuto = restante !== null && restante <= 60000 && v.relogio.pausa === "nao";
  const nome = titulo ? semExemplo(titulo) : fase === "acusacao" ? "Decidam" : "";
  // Uma linha só: título comprido diminui a letra em vez de quebrar e invadir o Mural.
  const caber = useCaber<HTMLParagraphElement>(38, 22, nome);
  return (
    <div className="caixa" style={{ left: 48, top: 54, width: 232, height: 286, textAlign: "center" }}>
      <p className="din" style={{ fontSize: 103, margin: "24px 0 0", lineHeight: 1, color: ultimoMinuto ? A.aviso : A.hora }}>{v.relogio.semLimite ? "livre" : mmss(restante)}</p>
      <p className="din" style={{ fontSize: 33, margin: "6px 0 0", color: A.sub }}>{pausa ? "parado" : v.relogio.semLimite ? "sem relógio" : "para acabar"}</p>
      <div style={{ height: 2, background: A.fio, margin: "10px 20px" }} />
      <p className="din" style={{ fontSize: 34, margin: 0, color: A.sub }}>
        {rodada ? `Capítulo ${rodada} de ${v.partida.totalRodadas}` : nomeFase(v.partida)}
      </p>
      <p ref={caber.ref} className="din" style={{ fontSize: caber.tam, margin: "6px 12px 0", lineHeight: 1.05, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nome}</p>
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
  // A época de cada evidência pinta o post-it (1998 amarelo, 2026 verde).
  const epocas = useMemo(
    () => new Map<string, string | undefined>([...v.comuns, ...v.arquivo.pistas, ...v.arquivo.lembrancas].map((p) => [p.id, p.epoca])),
    [v.comuns, v.arquivo.pistas, v.arquivo.lembrancas],
  );
  // Foto da evidência, quando o caso tem: só das pistas que a mesa já vê (nada antes da hora).
  const fotos = useMemo(
    () => new Map([...v.comuns, ...v.arquivo.pistas].filter((p) => p.imagem).map((p) => [p.id, p.imagem!])),
    [v.comuns, v.arquivo.pistas],
  );
  const posicionar = useCallback((cartoes: Array<{ id: string; x: number; y: number }>) => void conexao.pedir("mural:posicoes", { cartoes }), []);
  const acusacao = v.partida.fase === "acusacao";
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  // Avisos da mesma jogada vêm com o mesmo seq (ex.: duas pistas presas juntas): a chave leva a posição dentro do seq.
  const recentes = avisos
    .map((a, i) => ({ a, chave: `${a.seq}.${avisos.slice(0, i).filter((x) => x.seq === a.seq).length}` }))
    .filter(({ a }) => agora - a.chegouEm < 6000)
    .map(({ a, chave }) => ({ a, chave, t: textoAviso(a, apelidos) }))
    .filter((x) => x.t);
  const primeiraMesa = v.mesas[0];
  return (
    <>
      <Relogio v={v} restante={restante} />
      <div className="caixa" style={{ left: 48, top: 362, width: 232, height: 332, padding: "16px 20px" }}>
        <p className="din" style={{ fontSize: 41, margin: 0 }}>Mural</p>
        <p className="din" style={{ fontSize: 32, margin: "2px 0 0", color: A.sub, whiteSpace: "nowrap" }}>{v.mural.cartoes.length}/{REGRAS_MURAL.maxCartoes} evidências</p>
        <p className="din" style={{ fontSize: 32, margin: 0, color: A.sub, whiteSpace: "nowrap" }}>{v.mural.ligacoes.length}/{REGRAS_MURAL.maxLigacoes} linhas</p>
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
      <Mural cartoes={v.mural.cartoes} ligacoes={v.mural.ligacoes} apelidos={apelidos} letras={letras} epocas={epocas} fotos={fotos} aoPosicionar={posicionar} />
      {(acusacao || v.mural.travado) && (
        <div className="faixa-acusacao">
          <p className="din" style={{ fontSize: 52, margin: 0 }}>Hora de decidir. Cada um marca no celular, em segredo.</p>
          <p style={{ fontSize: 28, margin: "6px 0 0", color: A.sub }}>O mural está travado: dá para ver, não para mexer.</p>
        </div>
      )}
      <div className="avisos" aria-live="polite">
        {v.votacaoPausa?.para === "pausar" && <p className="aviso-item" style={{ borderColor: A.acento }}>Pausar o caso? {v.votacaoPausa.mesas.length} de {v.votacaoPausa.precisa} aceitaram, no celular.</p>}
        <AnimatePresence>
          {(acusacao ? [] : recentes).slice(-3).map(({ a, chave, t }) => (
            <motion.p key={chave} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="aviso-item">
              {a.mesa ? <span className="aviso-ponto" style={{ background: corMesa(a.mesa) }} /> : null}
              {t}
            </motion.p>
          ))}
        </AnimatePresence>
        {v.aparelho && !acusacao && <PainelAparelho a={v.aparelho} apelidos={apelidos} semLimite={v.relogio.semLimite} />}
      </div>
      <Plaquinhas v={v} letras={letras} />
    </>
  );
}

function situacao(m: MesaPublica, v: VisaoTv) {
  if (m.situacao === "saiu") return { t: "saiu", alerta: false };
  if (m.situacao === "assistindo") return { t: "assistindo", alerta: false };
  if (!m.comSinal) return { t: "sem sinal", alerta: true };
  // Ninguém vê quem já lacrou: o servidor manda acusou sempre false nesta fase (não reabre a corrida da promoção).
  if (v.partida.fase === "acusacao") return { t: "acusando…", alerta: false };
  if (v.partida.rodada !== null) return { t: m.pronto ? "pronto" : "investigando", alerta: false };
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
// Regras v3: final, pasta, acusação, promovidos e, com o caso resolvido, o destaque da equipe (fase "destaque").
function Revelacao({ v, letras, agora, novaPartida }: { v: VisaoTv; letras: Map<number, string>; agora: number; novaPartida: () => void }) {
  const r = v.revelacao;
  if (!r) return <Recado titulo="Revelação" texto="Esperando o resultado…" />;
  const listas = [...v.caso.suspeitos, ...v.caso.armas, ...v.caso.locais];
  const nome = (id: string) => semExemplo(listas.find((o) => o.id === id)?.nome ?? id);
  const retrato = (id: string) => v.caso.suspeitos.find((o) => o.id === id)?.imagem;
  const mesas = v.mesas.map((m) => ({ mesa: m.mesa, apelido: m.apelido, iniciais: letras.get(m.mesa) ?? m.apelido[0] ?? "?" }));
  const fase = v.partida.fase;
  // Quem conta para o "Já vi": ativo e com sinal (quem está sem sinal não trava o "Pronto").
  const presentes = v.mesas.filter((m) => m.situacao === "ativa" && m.comSinal);
  return (
    <TelaRevelacaoV3
      r={{ ...r, texto: semExemplo(r.texto), destaque: v.destaque }}
      mesas={mesas}
      nome={nome}
      retrato={retrato}
      exemplo={v.partida.exemplo}
      agora={agora}
      rodape={fase === "encerrada" ? <button className="botao-tv menor" onClick={novaPartida}>Nova partida</button> : null}
      etapa={fase === "destaque" ? "destaque" : fase === "encerrada" ? "encerrada" : "revelacao"}
      viram={fase === "revelacao" && v.relogio.semLimite ? { feitos: presentes.filter((m) => m.pronto).length, total: presentes.length } : null}
    />
  );
}
