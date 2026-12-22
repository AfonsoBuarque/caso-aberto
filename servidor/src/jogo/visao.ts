// Monta o que cada aparelho recebe. A TV vê só o público; cada celular vê o público mais o que é dele.
// A solução não passa por aqui antes da revelação: chega pronta em `revelacao`, montada pelo motor.
import {
  calcularIniciais,
  DELEGADO,
  type DelegadoNaTela,
  type ExpressaoDelegado,
  type MesaPublica,
  type OpcaoPublica,
  type PistaPublica,
  type Relogio,
  type Revelacao,
  type VisaoCelular,
  type VotacaoPausa,
  type VisaoComum,
  type VisaoTv,
} from "@caso-aberto/compartilhado";
import type { CasoCarregado } from "../caso/carregar.ts";
import type { DelegadoFala, Detetive } from "../db/esquema.ts";
import type { EnderecoQr } from "../endereco.ts";
import { cuidaDe, visaoCuidados } from "./cuidador.ts";
import { anfitriaoId, dossies, falaNaTela, lacrou, rodadaAtual, rodadasLiberadas, tentativaAtual, votosNecessarios, type Estado } from "./estado.ts";
import { minhaPasta } from "./pasta.ts";
import { trancada, visaoAparelho } from "./senha.ts";
import { meuDestaque, visaoDestaque } from "./destaque.ts";
import { lembrancaDoCaso, lembrancasNoArquivo, visaoVisita } from "./visita.ts";
import { depoimentos, visaoInterrogatorio } from "./interrogatorio.ts";

export function relogio(e: Estado, agora: number): Relogio {
  const r = rodadaAtual(e);
  const pausado = e.partida.pausa !== "nao";
  return {
    fase: e.partida.fase,
    terminaEm: r?.terminaEm && !pausado ? r.terminaEm.getTime() : null,
    agora,
    restanteMs: r && pausado ? (r.restanteMsNaPausa ?? null) : null,
    semLimite: !!r && r.duracaoMs === null,
    pausa: e.partida.pausa,
  };
}

function votacaoPausa(e: Estado, agora: number): VotacaoPausa | null {
  const guardada = e.partida.pausa === "guardada";
  if (!guardada && !e.votosPausa.length) return null;
  const votaram = new Set(e.votosPausa.map((v) => v.detetiveId));
  return {
    para: guardada ? "continuar" : "pausar",
    mesas: e.detetives.filter((d) => votaram.has(d.id)).map((d) => d.mesa),
    precisa: votosNecessarios(e, agora),
  };
}

function expressao(e: Estado, f: DelegadoFala): ExpressaoDelegado {
  if (f.motivo === "acusacao") return "apressada";
  if (f.motivo === "rodada") {
    const r = e.rodadas.find((x) => f.comecouEm && x.comecouEm <= f.comecouEm && (!x.terminouEm || x.terminouEm > f.comecouEm));
    return r && r.numero > 1 ? "desconfiada" : "neutra";
  }
  if (f.motivo === "pista" && f.comecouEm) {
    const r = e.rodadas.find((x) => x.comecouEm <= f.comecouEm! && (!x.terminouEm || x.terminouEm > f.comecouEm!));
    const finais = DELEGADO.minutosFinaisS * 1000 * e.partida.escalaTempo;
    if (r?.terminaEm && r.terminaEm.getTime() - f.comecouEm.getTime() <= finais) return "apressada";
  }
  return "neutra";
}

export function delegadoNaTela(c: CasoCarregado, e: Estado, agora: number): DelegadoNaTela | null {
  const f = falaNaTela(e, agora);
  if (!f) return null;
  const fala = c.caso.delegado.falas.find((x) => x.id === f.falaId);
  if (!fala) return null;
  const audio = midia(c, fala.audio);
  return {
    ...(audio ? { audio } : {}),
    id: f.idPublico,
    texto: fala.texto,
    expressao: expressao(e, f),
    comecouEm: f.comecouEm!.getTime(),
    terminaEm: f.terminaEm!.getTime(),
    imagem: midia(c, c.caso.delegado.imagem),
  };
}

const midia = (c: CasoCarregado, rel?: string) => {
  const id = rel ? c.midiaPorCaminho.get(rel) : undefined;
  return id ? `/midia/${id}` : undefined;
};

const opcao = (c: CasoCarregado, o: { id: string; nome: string; descricao?: string; imagem?: string }): OpcaoPublica => ({
  id: o.id,
  nome: o.nome,
  ...(o.descricao ? { descricao: o.descricao } : {}),
  ...(o.imagem ? { imagem: midia(c, o.imagem) } : {}),
});

function pista(c: CasoCarregado, id: string, extra: Partial<PistaPublica> = {}): PistaPublica {
  const ev = c.caso.evidencias[id]!;
  const imagem = midia(c, ev.imagem);
  return {
    id,
    tipo: ev.tipo,
    rodada: ev.rodada,
    titulo: ev.titulo,
    texto: ev.texto,
    ...(imagem ? { imagem } : {}),
    ...(ev.formato ? { formato: ev.formato } : {}),
    ...(ev.epoca ? { epoca: ev.epoca } : {}),
    ...extra,
  };
}

export function iniciaisPorDetetive(detetives: Detetive[]) {
  const ini = calcularIniciais(detetives.map((d) => d.apelido));
  return new Map(detetives.map((d, i) => [d.id, ini[i]!]));
}

function comum(c: CasoCarregado, e: Estado, agora: number, revelacao: Revelacao | null): VisaoComum {
  const { caso } = c;
  const p = e.partida;
  const mesaDe = new Map(e.detetives.map((d) => [d.id, d.mesa]));
  const iniciais = iniciaisPorDetetive(e.detetives);
  const anfitriao = anfitriaoId(e);
  const rodada = rodadaAtual(e);
  const liberadas = rodadasLiberadas(p, caso.rodadas.length);

  const mesas: MesaPublica[] = e.detetives.map((d) => ({
    id: d.id,
    mesa: d.mesa,
    apelido: d.apelido,
    iniciais: iniciais.get(d.id)!,
    avatar: d.avatar,
    comSinal: d.comSinal,
    situacao: d.situacao,
    anfitriao: d.id === anfitriao,
    pronto: !!rodada && e.prontos.some((x) => x.rodadaId === rodada.id && x.detetiveId === d.id),
    dossies: dossies(e, d.id),
    // Durante a acusação ninguém sabe quem já lacrou (nem a TV): a ordem dos lacres decide a promoção
    // e só a revelação conta. Cada celular vê o próprio lacre em eu.acusacao.confirmada.
    acusou: p.fase !== "acusacao" && lacrou(e, d.id),
  }));

  const comuns = Object.entries(caso.evidencias)
    .filter(([id, ev]) => ev.tipo === "comum" && ev.rodada <= liberadas && !trancada(c, e, id))
    .map(([id]) => pista(c, id));

  const arquivoPistas = e.entregues
    .filter((x) => x.compartilhadaEm)
    .sort((a, b) => a.compartilhadaEm!.getTime() - b.compartilhadaEm!.getTime())
    .map((x) => pista(c, x.evidenciaId, { compartilhadaPorMesa: mesaDe.get(x.compartilhadaPorId ?? "") }));

  const recados = e.falas
    .filter((f) => (f.comecouEm && f.comecouEm.getTime() <= agora) || f.arquivadaEm)
    .sort((a, b) => (a.comecouEm ?? a.arquivadaEm)!.getTime() - (b.comecouEm ?? b.arquivadaEm)!.getTime())
    .map((f) => ({
      id: f.idPublico,
      texto: caso.delegado.falas.find((x) => x.id === f.falaId)?.texto ?? "",
      como: f.comecouEm ? ("apareceu" as const) : ("arquivado" as const),
    }));

  const tituloDe = (item: string) =>
    caso.evidencias[item]?.titulo ?? lembrancaDoCaso(c, item)?.m.titulo ?? caso.perguntas?.find((q) => q.id === item)?.pergunta ?? item;

  return {
    seq: p.seq,
    partida: {
      codigo: p.codigo,
      fase: p.fase,
      rodada: p.rodada,
      totalRodadas: caso.rodadas.length,
      regras: p.regras,
      exemplo: caso.exemplo,
    },
    relogio: relogio(e, agora),
    votacaoPausa: votacaoPausa(e, agora),
    caso: {
      titulo: caso.titulo,
      abertura: { texto: caso.abertura.texto, ...(caso.abertura.imagem ? { imagem: midia(c, caso.abertura.imagem) } : {}) },
      vitima: { nome: caso.vitima.nome, texto: caso.vitima.texto, ...(caso.vitima.imagem ? { imagem: midia(c, caso.vitima.imagem) } : {}) },
      suspeitos: caso.suspeitos.map((o) => opcao(c, o)),
      armas: caso.armas.map((o) => opcao(c, o)),
      locais: caso.locais.map((o) => opcao(c, o)),
      // Só as rodadas que já começaram: título e texto das próximas são surpresa.
      // Campo por campo: o bloco `visita` do arquivo tem o que abre cada lembrança e nunca sai daqui.
      rodadas: caso.rodadas
        .filter((r) => r.numero <= liberadas)
        .map(({ numero, titulo, texto, anterior, tipo }) => ({ numero, titulo, tipo, ...(texto ? { texto } : {}), ...(anterior ? { anterior } : {}) })),
      delegado: { nome: caso.delegado.nome, ...(caso.delegado.imagem ? { imagem: midia(c, caso.delegado.imagem) } : {}) },
    },
    mesas,
    comuns,
    arquivo: { pistas: arquivoPistas, recados, lembrancas: lembrancasNoArquivo(c, e), depoimentos: depoimentos(c, e, (rel) => midia(c, rel)) },
    mural: {
      cartoes: e.cartoes.map((k) => ({
        id: k.id,
        numero: k.numero,
        item: k.item,
        titulo: tituloDe(k.item),
        autorMesa: mesaDe.get(k.autorId) ?? 0,
        x: k.x,
        y: k.y,
      })),
      ligacoes: e.ligacoes.map((l) => ({
        id: l.id,
        cartaoA: l.cartaoAId,
        cartaoB: l.cartaoBId,
        etiqueta: l.etiqueta,
        autorMesa: mesaDe.get(l.autorId) ?? 0,
      })),
      pedidos: e.pedidos.map((x) => ({ id: x.id, alvo: x.alvo, alvoId: x.alvoId, pedidoPorMesa: mesaDe.get(x.pedidoPorId) ?? 0 })),
      travado: p.fase !== "rodada" || p.pausa === "guardada",
    },
    visita: visaoVisita(c, e, agora, (rel) => midia(c, rel)),
    aparelho: visaoAparelho(c, e, agora, (rel) => midia(c, rel)),
    interrogatorio: visaoInterrogatorio(c, e, agora, (rel) => midia(c, rel)),
    delegado: delegadoNaTela(c, e, agora),
    revelacao: p.fase === "revelacao" || p.fase === "destaque" || p.fase === "encerrada" ? revelacao : null,
    destaque: visaoDestaque(e, agora),
    cuidados: visaoCuidados(e, agora),
    acusacao: p.fase === "acusacao" ? { tentativa: tentativaAtual(e) === 1 ? 1 : 2, dividida: tentativaAtual(e) > 1 } : null,
  };
}

/** O QR aparece na entrada e com o caso guardado, para quem volta (o IP pode ter mudado). */
export const mostraQr = (e: Estado) => e.partida.fase === "entrada" || e.partida.pausa === "guardada";

export function visaoTv(c: CasoCarregado, e: Estado, agora: number, revelacao: Revelacao | null, entrada: EnderecoQr | null): VisaoTv {
  return { ...comum(c, e, agora, revelacao), papel: "tv", entrada: mostraQr(e) ? entrada : null };
}

export function visaoCelular(c: CasoCarregado, e: Estado, agora: number, revelacao: Revelacao | null, detetiveId: string): VisaoCelular | null {
  const d = e.detetives.find((x) => x.id === detetiveId);
  if (!d) return null;
  const base = comum(c, e, agora, revelacao);
  const rodada = rodadaAtual(e);
  // Na segunda tentativa, quem lacrou na primeira começa dela; os outros, do zero.
  const tentativa = tentativaAtual(e);
  const a =
    e.acusacoes.find((x) => x.detetiveId === d.id && x.tentativa === tentativa) ??
    e.acusacoes.find((x) => x.detetiveId === d.id && x.tentativa === tentativa - 1 && x.confirmadaEm);
  const confirmada = !!a?.confirmadaEm && a.tentativa === tentativa;
  const daMesa = (id: string) => e.detetives.find((x) => x.id === id)?.mesa;
  const minhas = (dono: string) =>
    e.entregues
      .filter((x) => x.detentorId === dono && x.liberadaEm)
      .map((x) => {
        const por = x.compartilhadaPorId && x.compartilhadaPorId !== dono ? daMesa(x.compartilhadaPorId) : undefined;
        return { ...pista(c, x.evidenciaId), compartilhada: !!x.compartilhadaEm, ...(por ? { compartilhadaPor: por } : {}) };
      });
  return {
    ...base,
    papel: "celular",
    eu: {
      detetiveId: d.id,
      mesa: d.mesa,
      apelido: d.apelido,
      iniciais: base.mesas.find((m) => m.id === d.id)!.iniciais,
      avatar: d.avatar,
      codigoVolta: formatarCodigoVolta(d.codigoVolta),
      anfitriao: d.id === anfitriaoId(e),
      situacao: d.situacao,
      anotacoes: d.anotacoes,
      pistas: minhas(d.id),
      pronto: !!rodada && e.prontos.some((x) => x.rodadaId === rodada.id && x.detetiveId === d.id),
      acusacao: {
        suspeito: a?.suspeito ?? null,
        arma: a?.arma ?? null,
        local: a?.local ?? null,
        provas: a?.provas ?? [],
        confirmada,
        lacrada: lacrou(e, d.id),
      },
      destaque: meuDestaque(e, d.id, c.caso.rodadas.length),
      revisao: minhaPasta(c, e, d, agora),
      cuido: cuidaDe(e, d.id, agora).map((id) => ({
        mesa: daMesa(id)!,
        pistas: minhas(id).map(({ compartilhadaPor: _, ...p }) => p),
      })),
    },
  };
}

/** KPM72Q → KPM-72Q, para ler e ditar. */
export const formatarCodigoVolta = (c: string) => `${c.slice(0, 3)}-${c.slice(3)}`;
