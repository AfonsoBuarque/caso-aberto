// O motor de cada partida: uma fila (uma jogada por vez), a transação, o relógio e a volta depois de um reinício.
// Ordem de toda jogada: valida → BEGIN → confere a regra → grava → COMMIT → só então atualiza a memória e repassa.
import { and, eq, exists, gt, inArray, lt, notInArray, or, sql } from "drizzle-orm";
import { AVISO_FINAL_S, type Aviso, type Revelacao, type VersaoRegras } from "@caso-aberto/compartilhado";
import { carregarCaso, type CasoCarregado } from "../caso/carregar.ts";
import type { Config } from "../config.ts";
import { esquema as t, type Banco } from "../db/index.ts";
import type { Aparelho } from "../db/esquema.ts";
import { codigoDaSala, tokenDeAparelho } from "./codigos.ts";
import { ErroJogo, type Ctx } from "./contexto.ts";
import { andarFila, proximaFalaEm } from "./delegado.ts";
import { carregar, emAndamento, numeroDaRodada, rodadaAtual, type Estado } from "./estado.ts";
import { avancarFase, pausar, retomar } from "./fases.ts";
import { montarRevelacao } from "./revelacao.ts";

const TIQUE_MS = 200;
const RELOGIO_MS = 30_000;
/** Dois tiques com mais que isto entre eles: a máquina dormiu. */
const SALTO_MS = 10_000;
const SALA_VAZIA_MS = 30 * 60_000;
const APAGAR_APELIDOS_MS = 60 * 60_000;

export interface Sala {
  id: string;
  c: CasoCarregado;
  e: Estado;
  revelacao: Revelacao | null;
  fila: Promise<unknown>;
  ultimoTique: number;
  ultimoRelogio: number;
  /** Desde quando não há TV ligada; null com TV. */
  tvForaDesde: number | null;
  vaziaDesde: number | null;
  avisouFinal: string | null;
  tiqueEmCurso: boolean;
}

/** Como o motor fala com os aparelhos. Quem implementa é o src/tempo-real.ts. */
export interface Saida {
  /** Depois do COMMIT: manda a visão de cada aparelho e os avisos. */
  repassar(s: Sala, avisos: Aviso[], delegadoApareceu: boolean): void;
  relogio(s: Sala): void;
  aviso(s: Sala, a: Aviso): void;
  encerrarSessoes(s: Sala, motivo: string): void;
  /** Quantos aparelhos ligados. */
  ligados(s: Sala): { tv: number; celulares: number };
}

export interface Origem {
  tipo: string;
  autorId?: string | null;
  aparelhoId?: string | null;
  idCliente?: number | null;
  dados?: unknown;
}

export class Motor {
  readonly salas = new Map<string, Sala>();
  saida!: Saida;
  private relogio?: NodeJS.Timeout;
  private ultimaFaxina = 0;

  constructor(
    readonly db: Banco,
    readonly cfg: Config,
    private log: (msg: string, erro?: unknown) => void = () => {},
  ) {}

  // ---------- Vida ----------

  /** Remonta do banco as partidas abertas (e as encerradas há pouco) e começa a contar o tempo. */
  async subir() {
    const linhas = await this.db.select().from(t.partida).where(
      or(notInArray(t.partida.fase, ["abandonada", "encerrada"]), gt(t.partida.encerradaEm, new Date(Date.now() - APAGAR_APELIDOS_MS))),
    );
    for (const p of linhas) {
      const c = await carregarCaso(this.cfg.casosDir, p.casoId).catch((err) => {
        this.log(`partida ${p.codigo}: não consegui ler o caso ${p.casoId}`, err);
        return null;
      });
      if (!c || (c.versao !== p.casoVersao && p.fase !== "encerrada")) {
        // O caso mudou com a partida aberta: continuar misturaria duas histórias.
        this.log(`partida ${p.codigo} abandonada: o caso ${p.casoId} mudou`);
        await this.db.update(t.partida).set({ fase: "abandonada" }).where(eq(t.partida.id, p.id));
        continue;
      }
      // Ninguém está ligado ainda. A contagem de "sem sinal" começa agora.
      await this.db
        .update(t.detetive)
        .set({ comSinal: false, semSinalDesde: new Date() })
        .where(eq(t.detetive.partidaId, p.id));
      const s = this.novaSala(c, (await carregar(this.db, p.id))!);
      s.revelacao = await montarRevelacao(s.e, this.cfg.casosDir);
      this.salas.set(s.id, s);
      if (emAndamento(p.fase) && p.pausa === "nao") {
        await this.jogar(s, { tipo: "relogio:pausar", dados: { motivo: "reinicio" } }, (ctx) =>
          pausar(ctx, "tecnica", ctx.e.partida.ultimoPulsoEm ?? ctx.agora),
        );
      }
    }
    this.relogio = setInterval(() => {
      for (const s of this.salas.values()) void this.tique(s);
      if (Date.now() - this.ultimaFaxina > 60_000) {
        this.ultimaFaxina = Date.now();
        this.faxina().catch((err) => this.log("faxina falhou", err));
      }
    }, TIQUE_MS);
  }

  async parar() {
    clearInterval(this.relogio);
    // Grava o último pulso para o relógio voltar do ponto exato, e deixa terminar o que está na fila.
    for (const s of this.salas.values()) {
      s.fila = s.fila.then(() => this.pulsar(s)).catch(() => {});
      await s.fila;
    }
  }

  private novaSala(c: CasoCarregado, e: Estado): Sala {
    const agora = Date.now();
    return {
      id: e.partida.id,
      c,
      e,
      revelacao: null,
      fila: Promise.resolve(),
      ultimoTique: agora,
      ultimoRelogio: agora,
      tvForaDesde: agora,
      vaziaDesde: agora,
      avisouFinal: null,
      tiqueEmCurso: false,
    };
  }

  porCodigo(codigo: string): Sala | undefined {
    const iguais = [...this.salas.values()].filter((s) => s.e.partida.codigo === codigo);
    return iguais.find((s) => s.e.partida.fase !== "encerrada") ?? iguais[0];
  }

  async criarPartida(d: { casoId?: string; regras?: VersaoRegras }): Promise<{ sala: Sala; aparelho: Aparelho }> {
    const c = await carregarCaso(this.cfg.casosDir, d.casoId ?? this.cfg.casoPadrao);
    let codigo = codigoDaSala();
    while (this.porCodigo(codigo)) codigo = codigoDaSala();
    const { id, aparelho } = await this.db.transaction(async (tx) => {
      const [p] = await tx
        .insert(t.partida)
        .values({ codigo, casoId: c.caso.id, casoVersao: c.versao, regras: d.regras ?? "v1", escalaTempo: this.cfg.escalaTempo, seq: 1 })
        .returning();
      const [a] = await tx.insert(t.aparelho).values({ partidaId: p!.id, papel: "tv", token: tokenDeAparelho() }).returning();
      await tx.insert(t.jogada).values({ partidaId: p!.id, seq: 1, tipo: "tv:criar_partida", aparelhoId: a!.id, dados: { casoId: c.caso.id } });
      return { id: p!.id, aparelho: a! };
    });
    const sala = this.novaSala(c, (await carregar(this.db, id))!);
    this.salas.set(id, sala);
    return { sala, aparelho };
  }

  // ---------- Jogada ----------

  /** Uma jogada: entra na fila da partida, grava tudo numa transação e só depois repassa. */
  jogar<T>(s: Sala, o: Origem, fazer: (ctx: Ctx) => Promise<T>): Promise<{ seq: number; resultado: T }> {
    const p = s.fila.then(() => this.executar(s, o, fazer));
    s.fila = p.catch(() => {});
    return p;
  }

  private async executar<T>(s: Sala, o: Origem, fazer: (ctx: Ctx) => Promise<T>): Promise<{ seq: number; resultado: T }> {
    const r = await this.db.transaction(async (tx) => {
      const e = await carregar(tx, s.id, true);
      if (!e) throw new ErroJogo("sem_sessao");
      if (o.aparelhoId && o.idCliente) {
        const [antes] = await tx
          .select()
          .from(t.jogada)
          .where(and(eq(t.jogada.aparelhoId, o.aparelhoId), eq(t.jogada.idCliente, o.idCliente)));
        // Pedido repetido (o celular reenviou): devolve a resposta da primeira vez e não grava de novo.
        if (antes) return { repetido: true as const, seq: antes.seq, resultado: antes.resultado as T };
      }
      const ctx: Ctx = { tx, e, c: s.c, agora: new Date(), avisos: [], delegadoApareceu: false };
      const resultado = await fazer(ctx);
      const seq = e.partida.seq + 1;
      await tx.insert(t.jogada).values({
        partidaId: s.id,
        seq,
        tipo: o.tipo,
        autorId: o.autorId ?? null,
        aparelhoId: o.aparelhoId ?? null,
        idCliente: o.idCliente ?? null,
        dados: o.dados ?? null,
        resultado: resultado ?? null,
        criadaEm: ctx.agora,
      });
      await tx.update(t.partida).set({ seq }).where(eq(t.partida.id, s.id));
      const novo = (await carregar(tx, s.id))!;
      const revelacao = s.revelacao ?? (await montarRevelacao(novo, this.cfg.casosDir));
      return { repetido: false as const, seq, resultado, novo, revelacao, avisos: ctx.avisos, delegadoApareceu: ctx.delegadoApareceu };
    });
    if (!r.repetido) {
      s.e = r.novo;
      s.revelacao = r.revelacao;
      // Fora da pilha atual: a resposta (ack) de quem pediu sai antes do estado novo.
      setImmediate(() => this.saida.repassar(s, r.avisos.map((a) => ({ ...a, seq: r.seq })), r.delegadoApareceu));
    }
    return { seq: r.seq, resultado: r.resultado };
  }

  /** Gravação sem número de jogada (posições do mural, anotações, pulso), na mesma fila. */
  gravarSolto(s: Sala, fazer: () => Promise<void>): Promise<void> {
    const p = s.fila.then(fazer);
    s.fila = p.catch(() => {});
    return p;
  }

  // ---------- Relógio ----------

  private async pulsar(s: Sala) {
    if (!emAndamento(s.e.partida.fase) || s.e.partida.pausa !== "nao") return;
    const agora = new Date();
    await this.db.update(t.partida).set({ ultimoPulsoEm: agora }).where(eq(t.partida.id, s.id));
    s.e.partida.ultimoPulsoEm = agora;
  }

  private async tique(s: Sala) {
    const agora = Date.now();
    const salto = agora - s.ultimoTique;
    s.ultimoTique = agora;
    if (s.tiqueEmCurso) return;
    s.tiqueEmCurso = true;
    try {
      await this.conferirRelogio(s, agora, salto);
    } catch (err) {
      this.log(`relógio da partida ${s.e.partida.codigo}`, err);
    } finally {
      s.tiqueEmCurso = false;
    }
  }

  private async conferirRelogio(s: Sala, agora: number, salto: number) {
    const { partida } = s.e;
    const ligados = this.saida.ligados(s);
    s.tvForaDesde = ligados.tv ? null : (s.tvForaDesde ?? agora);
    s.vaziaDesde = ligados.tv + ligados.celulares ? null : (s.vaziaDesde ?? agora);
    if (!emAndamento(partida.fase)) return;

    if (partida.pausa !== "nao") {
      if (ligados.tv) await this.jogar(s, { tipo: "relogio:retomar" }, retomar);
      return;
    }
    if (salto > SALTO_MS) {
      // A máquina dormiu: o tempo parado não sai da rodada.
      await this.jogar(s, { tipo: "relogio:pausar", dados: { motivo: "maquina_dormiu" } }, (ctx) =>
        pausar(ctx, "tecnica", ctx.e.partida.ultimoPulsoEm ?? ctx.agora),
      );
      return;
    }
    if (s.tvForaDesde && agora - s.tvForaDesde > this.cfg.tvCaiuMs) {
      await this.jogar(s, { tipo: "relogio:pausar", dados: { motivo: "tv_caiu" } }, (ctx) => pausar(ctx, "tv_caiu", ctx.agora));
      return;
    }
    const r = rodadaAtual(s.e);
    if (r && r.terminaEm.getTime() <= agora) {
      await this.jogar(s, { tipo: "relogio:fim", dados: { fase: r.fase } }, async (ctx) => {
        // Pode ter mudado enquanto esperava na fila (todos prontos no último segundo).
        if (rodadaAtual(ctx.e)?.id === r.id && ctx.e.partida.pausa === "nao") await avancarFase(ctx, "tempo", this.cfg.casosDir);
      });
      return;
    }
    if (r && numeroDaRodada(r.fase) && s.avisouFinal !== r.id && r.terminaEm.getTime() - agora <= AVISO_FINAL_S * 1000 * partida.escalaTempo) {
      s.avisouFinal = r.id;
      this.saida.aviso(s, { seq: partida.seq, tipo: "falta_1_min" });
    }
    const proxima = proximaFalaEm(s.e);
    if (proxima !== null && proxima <= agora) await this.jogar(s, { tipo: "delegado:fila" }, andarFila);

    if (agora - (partida.ultimoPulsoEm?.getTime() ?? 0) >= this.cfg.pulsoMs) await this.gravarSolto(s, () => this.pulsar(s));
    if (agora - s.ultimoRelogio >= RELOGIO_MS) {
      s.ultimoRelogio = agora;
      this.saida.relogio(s);
    }
  }

  // ---------- Faxina ----------

  /** Sala vazia por 30 min é apagada. Uma hora depois do fim, somem apelidos, anotações e tokens. */
  async faxina(agora = Date.now()) {
    for (const s of this.salas.values()) {
      if (s.e.partida.fase !== "encerrada" && s.vaziaDesde && agora - s.vaziaDesde > SALA_VAZIA_MS) {
        this.salas.delete(s.id);
        await this.db.delete(t.partida).where(eq(t.partida.id, s.id));
      }
    }
    await this.db.delete(t.partida).where(eq(t.partida.fase, "abandonada"));
    const velhas = await this.db
      .select({ id: t.partida.id })
      .from(t.partida)
      .where(
        and(
          eq(t.partida.fase, "encerrada"),
          lt(t.partida.encerradaEm, new Date(agora - APAGAR_APELIDOS_MS)),
          // Já limpa: não tem mais aparelho.
          exists(this.db.select().from(t.aparelho).where(eq(t.aparelho.partidaId, t.partida.id))),
        ),
      );
    const ids = velhas.map((v) => v.id);
    if (!ids.length) return;
    for (const id of ids) {
      const s = this.salas.get(id);
      if (s) this.saida.encerrarSessoes(s, "A partida acabou. Escaneie o QR code da próxima.");
      this.salas.delete(id);
    }
    await this.db.delete(t.aparelho).where(inArray(t.aparelho.partidaId, ids));
    await this.db
      .update(t.detetive)
      .set({ apelido: sql`'Detetive ' || ${t.detetive.mesa}`, anotacoes: "", codigoVolta: sql`${t.detetive.id}::text` })
      .where(inArray(t.detetive.partidaId, ids));
    // O histórico também guarda o apelido digitado na entrada.
    await this.db
      .update(t.jogada)
      .set({ dados: null, resultado: null })
      .where(and(inArray(t.jogada.partidaId, ids), inArray(t.jogada.tipo, ["sala:entrar", "sala:recuperar"])));
  }
}
