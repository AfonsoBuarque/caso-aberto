// Capítulo do aparelho na TV: um quadro no canto de baixo à direita, acima das plaquinhas.
// Trancado: o que fazer, as senhas que já erraram e a dica. Aberto: quem abriu, grande por 20 s e depois numa linha.
import { useEffect, useState } from "react";
import type { VisaoAparelho } from "@caso-aberto/compartilhado";
import { SENHA } from "@caso-aberto/compartilhado";
import { usePalco } from "./App";
import { A, corMesa, semExemplo } from "../../comum/visual";
import { CAPITULO_AP, DETETIVES, useEsbocoAparelho } from "../../comum/esboco-aparelho";

const DESTAQUE_MS = 20_000;

const Cadeado = ({ aberto, cor }: { aberto: boolean; cor: string }) => (
  <svg viewBox="0 0 40 48" width="40" height="48" aria-hidden="true" style={{ flex: "none" }}>
    <path d={aberto ? "M10 22V13a10 10 0 0 1 19.5-3" : "M10 22V13a10 10 0 0 1 20 0v9"} fill="none" stroke={cor} strokeWidth="4.5" strokeLinecap="round" />
    <rect x="3" y="21" width="34" height="25" rx="4" fill={cor} />
  </svg>
);

/** `semLimite`: o capítulo não tem relógio, então só acaba com o aparelho aberto. */
export function PainelAparelho({ a, apelidos, semLimite }: { a: VisaoAparelho; apelidos: Map<number, string>; semLimite: boolean }) {
  // Quando esta TV viu o aparelho abrir: o aviso fica grande por um tempo e depois encolhe.
  const [abriuEm, setAbriuEm] = useState<number | null>(null);
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    if (!a.aberto) return setAbriuEm(null);
    setAbriuEm((x) => x ?? Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [a.aberto]);
  const sem = semExemplo(a.nome), nome = sem.charAt(0).toUpperCase() + sem.slice(1);
  if (a.aberto) {
    const quem = a.abriu?.como === "senha" ? `${(a.abriu.mesa && apelidos.get(a.abriu.mesa)) || "Alguém"} acertou a senha.` : a.abriu?.como === "dica" ? "Abriu com a última dica." : "Abriu no fim do capítulo.";
    const grande = abriuEm === null || agora - abriuEm < DESTAQUE_MS;
    return grande ? (
      <div className="aparelho-tv" style={{ borderColor: A.acento }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Cadeado aberto cor={A.acento} />
          <p className="din" style={{ fontSize: 48, margin: 0, color: A.acento }}>Aparelho aberto</p>
        </div>
        <p style={{ fontSize: 32, margin: "8px 0 0" }}>{quem} As pistas de dentro já estão no celular de cada um.</p>
      </div>
    ) : (
      <p className="aviso-item"><Cadeado aberto cor={A.acento} />{nome}: aberto. {quem}</p>
    );
  }
  const faltam = Math.max(0, SENHA.erradasParaDica - a.erradas.length);
  const ultima = a.dica.textos.at(-1);
  const ultimas = a.erradas.slice(-4).map((e) => e.palpite);
  const riscadas = ultimas.map((p, i) => (
    <span key={i} style={{ textDecoration: "line-through", marginRight: 18, color: A.fg }}>{p}</span>
  ));
  // Com a dica liberada, pedido e erradas dividem uma linha: o quadro não pode subir além de 704 px,
  // onde começa o painel "Cor e letra do anel" (caixa da direita, 474 a 694 px). Cabem 3 linhas de dica.
  if (a.dica.liberada) {
    const pedido = a.dica.mesas.length ? `${a.dica.mesas.length} de ${a.dica.precisa} pediram` : `peçam no celular (${a.dica.precisa} precisam)`;
    return (
      <div className="aparelho-tv">
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Cadeado aberto={false} cor={A.fg} />
          <p className="din" style={{ fontSize: 44, margin: 0, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nome} trancado</p>
          <p style={{ fontSize: 28, margin: 0, flex: "none", maxWidth: 400, whiteSpace: "nowrap", overflow: "hidden", color: A.sub }}>
            Erradas: {riscadas.slice(-3)}
          </p>
        </div>
        <p style={{ fontSize: 29, margin: "6px 0 0", whiteSpace: "nowrap" }}>{semLimite ? "Tentem a senha no celular. O capítulo acaba quando ele abrir." : "Tentem a senha no celular. O Pronto só vale depois de abrir."}</p>
        {ultima && (
          <p style={{ fontSize: 30, margin: "8px 0 0", color: A.acento }}>
            <b>Dica {a.dica.textos.length}:</b> {semExemplo(ultima)}
          </p>
        )}
        <p style={{ fontSize: 28, margin: "8px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {a.dica.abreNaProxima ? "Mais uma dica abre o aparelho" : ultima ? "Outra dica" : "Dica liberada"}: {pedido}.
        </p>
      </div>
    );
  }
  return (
    <div className="aparelho-tv">
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Cadeado aberto={false} cor={A.fg} />
        <p className="din" style={{ fontSize: 44, margin: 0, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nome} trancado</p>
      </div>
      <p style={{ fontSize: 29, margin: "6px 0 0", whiteSpace: "nowrap" }}>{semLimite ? "Tentem a senha no celular. O capítulo acaba quando ele abrir." : "Tentem a senha no celular. O Pronto só vale depois de abrir."}</p>
      {a.erradas.length > 0 && (
        <p style={{ fontSize: 28, margin: "8px 0 0", color: A.sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {a.erradas.length} errada{a.erradas.length > 1 ? "s" : ""}: {riscadas}
        </p>
      )}
      <p style={{ fontSize: 28, margin: "8px 0 0", color: A.sub }}>
        Dica depois de {SENHA.erradasParaDica} senhas erradas diferentes. Falta{faltam > 1 ? "m" : ""} {faltam}.
      </p>
    </div>
  );
}

/** /tv/?esboco=aparelho, com /m/?esboco=aparelho aberto no mesmo navegador. */
export function EsbocoAparelho() {
  const k = usePalco();
  const { aparelho } = useEsbocoAparelho();
  const apelidos = new Map(DETETIVES.map((d) => [d.mesa, d.apelido]));
  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <img className="fundo" src={`${import.meta.env.BASE_URL}fundo-quadro-tv.webp`} alt="" />
        <div className="caixa din" style={{ left: 48, top: 772, width: 930, height: 120, padding: "16px 24px", fontSize: 40 }}>
          PRÉVIA · dados inventados · capítulo {CAPITULO_AP.numero}
        </div>
        <div className="avisos">
          <PainelAparelho a={aparelho} apelidos={apelidos} semLimite />
        </div>
        {DETETIVES.map((d, i) => {
          const cor = corMesa(d.mesa);
          return (
            <div key={d.mesa} className="caixa plaquinha" style={{ left: 48 + i * 229.57, top: 990 }}>
              <span className="plaquinha-barra" style={{ background: cor }}>{d.iniciais}</span>
              <span className="din plaquinha-nome">{d.apelido}</span>
              <span className="din plaquinha-sit">investigando</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
