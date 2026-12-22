import { useState } from "react";
import type { RespostaEntrada } from "@caso-aberto/compartilhado";
import { manterAcordado } from "./acordado";
import { conexao, usarToken, type Sessao } from "./pecas";

const AVATARES = ["🕵️", "🔎", "🎩", "🦉", "🐈", "🦊", "🐙", "🔦", "🗝️", "☂️", "📷", "🎻"];
const daUrl = (new URLSearchParams(location.search).get("sala") ?? "").toUpperCase().slice(0, 4);

export function Entrada({ aviso, antiga, pronto, voltar }: { aviso: string | null; antiga: Sessao | null; pronto: (s: Sessao) => void; voltar: () => void }) {
  const [codigo, setCodigo] = useState(daUrl);
  const [apelido, setApelido] = useState("");
  const [avatar, setAvatar] = useState(AVATARES[0]!);
  const [volta, setVolta] = useState("");
  const [voltando, setVoltando] = useState(false);
  // Caso na lixeira: o aviso fica junto do botão de voltar, não no lugar do erro.
  const naLixeira = !!antiga?.naLixeiraDesde;
  const [erro, setErro] = useState<string | null>(naLixeira ? null : aviso);
  const [indo, setIndo] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    manterAcordado(); // precisa ser dentro do toque
    setIndo(true);
    setErro(null);
    usarToken(null);
    conexao.conectar();
    const r = voltando
      ? await conexao.pedir<"sala:recuperar", RespostaEntrada>("sala:recuperar", { codigo, codigoVolta: volta })
      : await conexao.pedir<"sala:entrar", RespostaEntrada>("sala:entrar", { codigo, apelido, avatar });
    setIndo(false);
    if (r.ok) pronto({ token: r.token, codigo: codigo.trim().toUpperCase() });
    else setErro(r.mensagem);
  };

  const falta = codigo.trim().length !== 4 || (voltando ? volta.replace(/[^a-z0-9]/gi, "").length !== 6 : !apelido.trim());
  return (
    <form className="tela" onSubmit={enviar}>
      <div className="rolo">
        <div className="faixa">
          <h1 className="d text-[44px]">Caso Aberto</h1>
          <p className="text-sub">{voltando ? "Volte para a sua mesa com o código de volta." : "Escolha um apelido e entre na delegacia."}</p>
        </div>
        {antiga && (
          <button type="button" className="bt mt-3 w-full bg-painel" onClick={voltar}>
            {antiga.naLixeiraDesde ? "Voltar para a minha mesa (se o caso já voltou da lixeira)" : `Voltar para a minha mesa na sala ${antiga.codigo}`}
          </button>
        )}
        {naLixeira && aviso && <p role="status" className="faixa mt-1 border-2 border-aviso text-[18px]">{aviso}</p>}
        <div className="faixa mt-3 space-y-4">
          <label className="block">
            <span className="mb-1 block font-bold">Código da sala (está na TV)</span>
            <input className="campo d text-center tracking-[0.3em] uppercase" style={{ fontSize: 34 }} value={codigo} maxLength={4} onChange={(e) => setCodigo(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          </label>
          {voltando ? (
            <label className="block">
              <span className="mb-1 block font-bold">Código de volta</span>
              <input className="campo uppercase" value={volta} maxLength={8} placeholder="ABC-123" onChange={(e) => setVolta(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              <span className="mt-1 block text-[16px] text-sub">Fica no Menu do celular que você usava.</span>
            </label>
          ) : (
            <>
              <label className="block">
                <span className="mb-1 block font-bold">Seu apelido</span>
                <input className="campo" value={apelido} maxLength={16} onChange={(e) => setApelido(e.target.value)} autoComplete="off" spellCheck={false} />
              </label>
              <fieldset>
                <legend className="mb-1 font-bold">Sua figura</legend>
                <div className="grid grid-cols-6 gap-2">
                  {AVATARES.map((a) => (
                    <button key={a} type="button" aria-pressed={a === avatar} aria-label={`Figura ${a}`} onClick={() => setAvatar(a)} className={`h-12 rounded-lg border-2 text-[26px] ${a === avatar ? "border-acento bg-papel" : "border-fio"}`}>{a}</button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {erro && <p role="alert" className="font-bold text-aviso">{erro}</p>}
          <button className="bt p" disabled={falta || indo}>{indo ? "Entrando…" : voltando ? "Voltar para a mesa" : "Entrar"}</button>
          <button type="button" className="bt w-full" onClick={() => (setVoltando(!voltando), setErro(null))}>{voltando ? "Sou um detetive novo" : "Já estou na partida"}</button>
        </div>
        <p className="faixa mt-3 text-[16px] text-sub">
          <b className="text-fg">Para a tela não apagar:</b> nos ajustes de tela do celular, aumente o tempo de bloqueio até o fim do jogo. O volume pode ficar no zero.
        </p>
      </div>
    </form>
  );
}
