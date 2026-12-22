// Revelação das regras v3 (docs/REGRAS-v3-proposta.md, seção 4): final, pasta de revisão, acusação,
// promovidos e destaque da equipe. A promoção só aparece AQUI; nenhuma outra tela diz quem registrou primeiro.
// Os campos vêm do tipo Revelacao da Cortana; `destaque` vem de v.destaque (null quando a votação não abre ou fecha sem votos por falta de gente).
// Esboço sem servidor: /tv/?esboco=revelacao&final=resolvido | so_inocentado | so_culpado | nenhum | um_objetivo
//   &promovidos=varios  &destaque=votando | contando | um | empate | ninguem
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { OBJETIVOS, PROMOCAO, type FinalCaso, type Objetivo, type Revelacao } from "@caso-aberto/compartilhado";
import { A, corMesa, textoSobre } from "../../comum/visual";
import { usePalco } from "./App";
import { useCaber, useRolarDevagar } from "./caber";

type Detetive = { mesa: number; apelido: string; iniciais: string };

/**
 * PROPOSTA para a Cortana (mesmo objeto na TV e nos celulares). null: não há voto (final parcial ou menos
 * de 3 detetives presentes votando). Nunca vem contagem nem quem votou em quem.
 */
export interface Destaque {
  estado: "votando" | "fechado";
  /** Presentes que votam. `registrado` é igual para voto e abstenção. */
  votantes: Array<{ mesa: number; registrado: boolean }>;
  /** Hora do servidor em que fecha (90 s depois de a maioria votar); null antes disso. */
  fechaEm: number | null;
  /** Só com "fechado": quem ficou com o destaque (empate divide). Vazio: "ninguém disparou". */
  mesas: number[];
}

export type RevelacaoV3 = Pick<Revelacao, "final" | "texto" | "acusacao" | "revisao" | "acertaram" | "promovidos"> & { destaque: Destaque | null };

const TITULO: Record<FinalCaso, { t: string; s: string; cor: string }> = {
  resolvido: { t: "Caso resolvido!", s: "O inocente sai livre e o culpado é preso. Todos ganham.", cor: A.acento },
  so_inocentado: { t: "Final parcial", s: "O inocente sai livre, mas o culpado continua solto.", cor: A.hora },
  so_culpado: { t: "Final parcial", s: "O culpado é preso, mas o Tribunal adia a decisão sobre o inocente.", cor: A.hora },
  nenhum: { t: "O caso volta para a caixa", s: "Ninguém foi preso e o pedido de revisão não passou.", cor: A.aviso },
};
const NOME_OBJETIVO: Record<Objetivo, string> = { revisao: "Pedido de revisão", acusacao: "Acusação" };

type Tam = "grande" | "media" | "mini";
const TAM: Record<Tam, { h: number; barra: number; fonte: number; ini: number }> = {
  grande: { h: 84, barra: 70, fonte: 50, ini: 30 },
  media: { h: 58, barra: 50, fonte: 32, ini: 24 },
  mini: { h: 50, barra: 44, fonte: 27, ini: 22 },
};
function Plaquinha({ d, tam = "media", fim }: { d: Detetive; tam?: Tam; fim?: ReactNode }) {
  const cor = corMesa(d.mesa), t = TAM[tam];
  return (
    <div className="ficha" style={{ height: t.h, gap: 12, paddingRight: 12 }}>
      <span className="ficha-barra" style={{ background: cor, color: textoSobre(cor), width: t.barra, fontSize: t.ini }}>{d.iniciais}</span>
      <span className="din" style={{ fontSize: t.fonte, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.apelido}</span>
      {fim}
    </div>
  );
}
const colunas = (n: number) => (n <= 1 ? 1 : n <= 4 ? 2 : 3);
const Visto = () => (
  <svg viewBox="0 0 20 20" width="30" height="30" aria-label="Voto registrado" fill="none" stroke={A.acento} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    <path d="M4 10.5l4 4 8-9" />
  </svg>
);

/** Destaque da equipe: enquanto votam, só quem já registrou (voto ou abstenção, igual); no fim, só nomes. */
function BlocoDestaque({ d, de, agora, ativo }: { d: Destaque; de: (m: number) => Detetive; agora: number; ativo?: boolean }) {
  const s = d.fechaEm === null ? null : Math.max(0, Math.ceil((d.fechaEm - agora) / 1000));
  return (
    <div style={{ marginTop: "auto", paddingTop: 18, borderTop: `${ativo ? 4 : 2}px solid ${ativo ? A.acento : "#2f4357"}` }}>
      <h2 className="din" style={{ fontSize: 44, margin: "0 0 10px", color: A.acento }}>Destaque da equipe</h2>
      {d.estado === "votando" ? (
        <>
          <p style={{ fontSize: 26, margin: "0 0 12px" }}>
            Votem no celular, em segredo.{s !== null && <b className="din" style={{ color: A.hora }}> Fecha em {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}.</b>}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {d.votantes.map((x) => <Plaquinha key={x.mesa} d={de(x.mesa)} tam="mini" fim={x.registrado ? <Visto /> : null} />)}
          </div>
          <p style={{ fontSize: 24, margin: "10px 0 0", color: A.sub, display: "flex", alignItems: "center", gap: 8 }}><Visto /> Voto registrado</p>
        </>
      ) : d.mesas.length ? (
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas(d.mesas.length)}, 1fr)`, gap: 8 }}>
            {d.mesas.map((m) => <Plaquinha key={m} d={de(m)} tam={d.mesas.length === 1 ? "grande" : "media"} />)}
          </div>
          <p style={{ fontSize: 26, margin: "10px 0 0", color: A.sub }}>{d.mesas.length === 1 ? "Escolha dos colegas." : "Escolha dos colegas, empatados no topo."}</p>
        </motion.div>
      ) : (
        <>
          <p className="din" style={{ fontSize: 40, margin: 0 }}>Ninguém disparou.</p>
          <p style={{ fontSize: 24, margin: "6px 0 0", color: A.sub }}>O destaque pede pelo menos 2 votos.</p>
        </>
      )}
    </div>
  );
}

/** Em que ponto do fim a partida está, para a TV acompanhar o celular (revelação, voto do destaque, fim). */
export type EtapaFim = "revelacao" | "destaque" | "encerrada";

export function TelaRevelacaoV3({ r, mesas, nome = (x) => x, retrato = () => undefined, exemplo, agora, rodape, etapa = "revelacao", viram }: { r: RevelacaoV3; mesas: Detetive[]; nome?: (id: string) => string; retrato?: (id: string) => string | undefined; exemplo?: boolean; agora: number; rodape?: ReactNode; etapa?: EtapaFim; viram?: { feitos: number; total: number } | null }) {
  const t = TITULO[r.final];
  const de = (mesa: number): Detetive => mesas.find((m) => m.mesa === mesa) ?? { mesa, apelido: `Mesa ${mesa}`, iniciais: "?" };
  const certas = r.revisao?.perguntas.filter((p) => p.certa).length ?? 0;
  const resolvido = r.final === "resolvido";
  // O texto final é a parte mais importante: cabe inteiro na caixa (fonte de 28 até 22 px); se nem assim, rola devagar.
  const caber = useCaber<HTMLDivElement>(28, 22, `${r.texto}|${r.revisao?.perguntas.length ?? 0}|${r.acertaram.length}|${resolvido}|${!!rodape}`);
  useRolarDevagar(caber.ref, caber.sobra);
  const objetivos = OBJETIVOS.filter((o) => o === "acusacao" || r.revisao);
  return (
    <>
      <div ref={caber.ref} className="caixa" style={{ left: 48, top: 48, width: 1100, height: 984, padding: "36px 44px", overflow: "hidden" }}>
        <p style={{ fontSize: 28, margin: 0, color: etapa === "revelacao" ? A.sub : A.acento }}>
          {etapa === "revelacao" ? "Revelação" : (
            <span className="din" style={{ fontSize: 34, background: A.acento, color: A.tinta, padding: "2px 14px", marginRight: 4 }}>
              {etapa === "destaque" ? "Agora: votem no destaque da equipe, no celular" : "Fim da partida"}
            </span>
          )}
          {exemplo ? " · EXEMPLO" : ""}
          {etapa === "revelacao" && viram && <span style={{ color: A.hora }}> · no celular, toquem em “Já vi”: {viram.feitos} de {viram.total}</span>}
        </p>
        <h1 className="din" style={{ fontSize: 80, margin: "4px 0 0", color: t.cor }}>{t.t}</h1>
        <p style={{ fontSize: 32, margin: "6px 0 22px" }}>{!r.revisao && resolvido ? "O culpado foi achado. Todos ganham." : t.s}</p>

        <h2 className="din" style={{ fontSize: 40, margin: "0 0 10px", color: r.acusacao.achado ? A.acento : A.sub }}>
          Acusação: {r.acusacao.achado ? "culpado achado" : "a maioria não acertou"}
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, margin: "0 0 12px" }}>
          {([["Quem", r.acusacao.quem], ["Com o quê", r.acusacao.arma], ["Onde", r.acusacao.local]] as const).map(([rot, n], i) => (
            <motion.div key={rot} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.15 }} style={{ background: A.papel, color: A.tinta, padding: "12px 18px", display: "flex", gap: 14, alignItems: "center" }}>
              {i === 0 && retrato(n) && <img src={retrato(n)} alt="" width={84} height={112} style={{ flex: "none", objectFit: "cover", objectPosition: "top", background: "#fff" }} />}
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 24, margin: 0 }}>{rot}</p>
                <p className="din" style={{ fontSize: 44, margin: 0, lineHeight: 1.05 }}>{nome(n)}</p>
              </div>
            </motion.div>
          ))}
        </div>
        {/* Com o caso resolvido, quem acertou fica aqui, pequeno; a coluna da direita é dos promovidos e do destaque. */}
        {resolvido && (
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "0 0 18px" }}>
            <span style={{ fontSize: 26, color: A.sub, marginRight: 4 }}>Acertaram os três:</span>
            {r.acertaram.map((m) => <div key={m} style={{ width: 220 }}><Plaquinha d={de(m)} tam="mini" /></div>)}
          </div>
        )}

        {r.revisao && (
          <>
            <h2 className="din" style={{ fontSize: 40, margin: "8px 0 10px", color: r.revisao.aceita ? A.acento : A.sub }}>
              Pedido de revisão: {r.revisao.aceita ? "aceito" : "recusado"} · {certas} de {r.revisao.perguntas.length} certas
            </h2>
            {r.revisao.perguntas.map((p, i) => (
              <motion.p key={p.pergunta} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 + i * 0.15 }} style={{ fontSize: 30, margin: "0 0 8px", display: "flex", gap: 16, alignItems: "baseline" }}>
                <b className="din" style={{ fontSize: 30, minWidth: 110, color: p.certa ? A.acento : A.sub }}>{p.certa ? "Certa" : "Não"}</b>
                <span>{p.pergunta}</span>
              </motion.p>
            ))}
          </>
        )}
        <p style={{ fontSize: caber.tam, lineHeight: 1.35, margin: "18px 0 0", color: A.sub }}>{r.texto}</p>
        {rodape && <div style={{ marginTop: 22 }}>{rodape}</div>}
      </div>

      <div className="caixa" style={{ left: 1180, top: 48, width: 692, height: 984, padding: "32px 40px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {resolvido ? (
          <>
            <h2 className="din" style={{ fontSize: 56, margin: "0 0 12px", color: A.acento }}>Promovidos</h2>
            {objetivos.map((o, i) => {
              const lista = r.promovidos.filter((p) => p.objetivo === o).sort((a, b) => a.ordem - b.ordem);
              return (
                <motion.div key={o} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 + i * 0.6 }} style={{ marginBottom: 20 }}>
                  <p className="din" style={{ fontSize: 32, margin: "0 0 8px", color: A.hora }}>{NOME_OBJETIVO[o]}</p>
                  {lista.length ? (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas(lista.length)}, 1fr)`, gap: 8 }}>
                        {lista.map((p) => <Plaquinha key={p.mesa} d={{ ...de(p.mesa), apelido: p.apelido }} tam={lista.length === 1 ? "grande" : "media"} />)}
                      </div>
                      <p style={{ fontSize: 24, margin: "8px 0 0", color: A.sub }}>
                        {lista.length === 1 ? "Registrou primeiro a resposta certa, com prova." : `Registraram a resposta certa, com prova, nos primeiros ${PROMOCAO.janelaS} segundos.`}
                      </p>
                    </>
                  ) : (
                    <p style={{ fontSize: 26, margin: 0, color: A.sub }}>Ninguém registrou a resposta certa com prova.</p>
                  )}
                </motion.div>
              );
            })}
            {r.destaque && <BlocoDestaque d={r.destaque} de={de} agora={agora} ativo={etapa === "destaque"} />}
          </>
        ) : (
          <>
            <h2 className="din" style={{ fontSize: 60, margin: "0 0 10px" }}>Quem acertou</h2>
            <p style={{ fontSize: 26, margin: "0 0 18px", color: A.sub }}>Sem caso resolvido, ninguém é promovido.</p>
            <p className="din" style={{ fontSize: 34, margin: "0 0 10px" }}>Quem, com o quê e onde</p>
            <div style={{ display: "grid", gap: 8 }}>
              {r.acertaram.map((m) => <Plaquinha key={m} d={de(m)} />)}
              {!r.acertaram.length && <p style={{ fontSize: 28, margin: 0, color: A.sub }}>Ninguém acertou os três.</p>}
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ---------- dados de teste, inventados; não são de nenhum caso ----------
const MESAS: Detetive[] = ["Lupa", "Watson", "Bia", "Chico", "Dona Neide", "Tavinho"].map((apelido, i) => ({ mesa: i + 1, apelido, iniciais: apelido[0]! }));
const PERGUNTAS = ["Exemplo: a hora do crime estava certa?", "Exemplo: a marca no copo era dele?", "Exemplo: foi a mesma pessoa nas duas noites?"];
const prom = (objetivo: Objetivo, mesa: number, ordem: number) => ({ objetivo, mesa, apelido: MESAS[mesa - 1]!.apelido, ordem, em: 0 });
const DESTAQUE: Record<string, Destaque> = {
  votando: { estado: "votando", fechaEm: null, mesas: [], votantes: MESAS.map((m) => ({ mesa: m.mesa, registrado: [1, 3].includes(m.mesa) })) },
  contando: { estado: "votando", fechaEm: 47_000, mesas: [], votantes: MESAS.map((m) => ({ mesa: m.mesa, registrado: m.mesa !== 6 && m.mesa !== 2 })) },
  um: { estado: "fechado", fechaEm: null, mesas: [3], votantes: [] },
  empate: { estado: "fechado", fechaEm: null, mesas: [3, 5], votantes: [] },
  ninguem: { estado: "fechado", fechaEm: null, mesas: [], votantes: [] },
};
const base = (final: FinalCaso, varios: boolean, destaque: Destaque | null): RevelacaoV3 => {
  const inocentado = final === "resolvido" || final === "so_inocentado";
  const achado = final === "resolvido" || final === "so_culpado";
  return {
    final,
    texto: "Exemplo. Texto da revelação, escrito pelo caso: o que aconteceu de verdade e quais provas mostravam isso.",
    acusacao: { achado, quem: "Sra. Exemplo", arma: "Castiçal", local: "Estufa" },
    revisao: { aceita: inocentado, perguntas: PERGUNTAS.map((pergunta, i) => ({ pergunta, certa: inocentado ? i !== 1 : i === 0 })) },
    acertaram: achado ? [1, 3, 4, 5] : [3],
    promovidos: final !== "resolvido" ? [] : varios ? [prom("revisao", 2, 41), prom("revisao", 6, 42), prom("revisao", 4, 44), prom("acusacao", 3, 57), prom("acusacao", 5, 58)] : [prom("revisao", 2, 41), prom("acusacao", 3, 57)],
    destaque: final === "resolvido" ? destaque : null,
  };
};

/** Texto inventado, do tamanho de uma revelação longa (cerca de 1100 letras). */
const TEXTO_LONGO = "Exemplo. " + "Na noite do jantar, a pessoa que todos viram na cozinha saiu pelos fundos às nove e meia, deu a volta pelo jardim e entrou de novo pela garagem, onde ninguém olhava. O recibo do posto mostra o carro abastecido antes das dez, e o vizinho ouviu o portão bater duas vezes. ".repeat(4).trim();

export function EsbocoRevelacao() {
  const k = usePalco();
  const q = new URLSearchParams(location.search);
  const f = q.get("final") ?? "resolvido";
  const um = f === "um_objetivo";
  const r = base(um ? "resolvido" : f in TITULO ? (f as FinalCaso) : "resolvido", q.get("promovidos") === "varios", DESTAQUE[q.get("destaque") ?? ""] ?? null);
  if (q.get("texto") === "longo") r.texto = TEXTO_LONGO;
  if (um) {
    r.revisao = null;
    r.promovidos = r.promovidos.filter((p) => p.objetivo === "acusacao");
  }
  return (
    <div className="moldura">
      <div className="palco" style={{ transform: `translate(-50%,-50%) scale(${k})` }}>
        <img className="fundo" src={`${import.meta.env.BASE_URL}fundo-quadro-tv.webp`} alt="" />
        <TelaRevelacaoV3 r={r} mesas={MESAS} exemplo agora={0} retrato={() => q.get("retrato") ?? undefined}
          etapa={(["destaque", "encerrada"].includes(q.get("etapa") ?? "") ? q.get("etapa") : "revelacao") as EtapaFim}
          viram={q.get("etapa") ? null : { feitos: 2, total: 6 }}
          rodape={q.get("etapa") === "encerrada" ? <button className="botao-tv menor">Nova partida</button> : null} />
      </div>
    </div>
  );
}
