// O motor de cada partida: uma fila (uma jogada por vez), a transação, o relógio e a volta depois de um reinício.
// Ordem de toda jogada: valida → BEGIN → confere a regra → grava → COMMIT → só então atualiza a memória e repassa.
import { and, desc, eq, exists, gt, inArray, isNull, lt, max, notInArray, or, sql } from "drizzle-orm";
import { AVISO_FINAL_S, ERROS, LIXEIRA, type Aviso, type PartidaNaLixeira, type PartidaSalva, type Revelacao, type VersaoRegras } from "@caso-aberto/compartilhado";
import { carregarCaso, casoDaCopia, esquecerCasos, type CasoCarregado } from "../caso/carregar.ts";
import type { Config } from "../config.ts";
import { esquema as t, type Banco } from "../db/index.ts";
import type { Aparelho, Partida } from "../db/esquema.ts";
import { codigoDaSala, tokenDeAparelho } from "./codigos.ts";
import { ErroJogo, type Ctx } from "./contexto.ts";
import { andarFila, proximaFalaEm } from "./delegado.ts";
import { carregar, emAndamento, presentes, rodadaAtual, todosDecidiram, type Estado } from "./estado.ts";
import { avancarSeTodosDecidiram } from "./acoes.ts";
import { avancarFase, guardar, pausar, retomar } from "./fases.ts";
import { semVotantes } from "./destaque.ts";
import { montarRevelacao } from "./revelacao.ts";
import { lembrandoAte, passarVez, resolver, vezEmperrada } from "./visita.ts";
import { fecharResposta, respondendoAte } from "./interrogatorio.ts";
import { iniciaisPorDetetive } from "./visao.ts";

const TIQUE_MS = 200;
const RELOGIO_MS = 30_000;
/** Dois tiques com mais que isto entre eles: a máquina dormiu. */
const SALTO_MS = 10_000;
const APAGAR_APELIDOS_MS = 60 * 60_000;
const LIXEIRA_MS = LIXEIRA.dias * 24 * 60 * 60_000;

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
  avisouFinal: string | null;
  tiqueEmCurso: boolean;
  /** Mesas presentes no último tique. Muda sozinha quando vence a espera de "sem sinal". */
  presentesAntes?: string;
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
  /** Salvas no banco, mas que não dá para abrir agora (ex.: a pasta do caso sumiu). Nunca apagadas por isso. */
  readonly impedidas = new Map<string, { e: Estado; motivo: string }>();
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
    esquecerCasos();
    // Primeiro a faxina: o que passou de 7 dias na lixeira some antes de qualquer coisa.
    await this.faxina().catch((err) => this.log("faxina falhou", err));
    const linhas = await this.db.select().from(t.partida).where(
      and(
        isNull(t.partida.apagadaEm),
        or(notInArray(t.partida.fase, ["abandonada", "encerrada"]), gt(t.partida.encerradaEm, new Date(Date.now() - APAGAR_APELIDOS_MS))),
      ),
    );
    for (const p of linhas) await this.abrirSalva(p);
    this.relogio = setInterval(() => {
      for (const s of this.salas.values()) void this.tique(s);
      if (Date.now() - this.ultimaFaxina > 60_000) {
        this.ultimaFaxina = Date.now();
        this.faxina().catch((err) => this.log("faxina falhou", err));
      }
    }, TIQUE_MS);
  }

  /** Abre uma partida do banco. Um caso com problema não impede os outros: fica na lista com o motivo. */
  private async abrirSalva(p: Partida) {
    try {
      await this.reabrir(p);
    } catch (err) {
      this.log(`partida ${p.codigo}: não deu para abrir`, err);
      this.salas.delete(p.id);
      const e = await carregar(this.db, p.id);
      if (e && p.fase !== "encerrada") this.impedidas.set(p.id, { e, motivo: "Não consegui ler os arquivos deste caso." });
    }
  }

  private async reabrir(p: Partida) {
    const atual = await carregarCaso(this.cfg.casosDir, p.casoId).catch(() => null);
    // O caso mudou no disco: a partida segue com a cópia de quando começou.
    const c =
      atual?.versao === p.casoVersao ? atual : p.casoDados ? casoDaCopia(this.cfg.casosDir, p.casoId, p.casoVersao, p.casoDados) : null;
    if (!c) throw new Error(`o caso ${p.casoId} mudou e esta partida não tem cópia`);
    // Partida de antes de existir a cópia: guarda agora, enquanto o caso ainda é o mesmo.
    if (!p.casoDados) await this.db.update(t.partida).set({ casoDados: { caso: c.caso, distribuicao: c.distribuicao } }).where(eq(t.partida.id, p.id));
    // Ninguém está ligado ainda. A contagem de "sem sinal" começa agora.
    await this.db.update(t.detetive).set({ comSinal: false, semSinalDesde: new Date() }).where(eq(t.detetive.partidaId, p.id));
    const s = this.novaSala(c, (await carregar(this.db, p.id))!);
    s.revelacao = await montarRevelacao(s.e, this.cfg.casosDir);
    this.salas.set(s.id, s);
    if (emAndamento(p.fase) && p.pausa === "nao") {
      await this.jogar(s, { tipo: "relogio:pausar", dados: { motivo: "reinicio" } }, (ctx) =>
        pausar(ctx, "tecnica", ctx.e.partida.ultimoPulsoEm ?? ctx.agora),
      );
    }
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
      avisouFinal: null,
      tiqueEmCurso: false,
    };
  }

  porCodigo(codigo: string): Sala | undefined {
    const iguais = [...this.salas.values()].filter((s) => s.e.partida.codigo === codigo);
    return iguais.find((s) => s.e.partida.fase !== "encerrada") ?? iguais[0];
  }

  /** Código em uso por uma partida aberta (inclusive as impedidas): o banco não aceita dois iguais. */
  private codigoOcupado(codigo: string) {
    return [...this.salas.values(), ...this.impedidas.values()].some((x) => x.e.partida.codigo === codigo && x.e.partida.fase !== "encerrada");
  }

  async criarPartida(d: { casoId?: string; regras?: VersaoRegras }): Promise<{ sala: Sala; aparelho: Aparelho }> {
    const c = await carregarCaso(this.cfg.casosDir, d.casoId ?? this.cfg.casoPadrao);
    let codigo = codigoDaSala();
    while (this.codigoOcupado(codigo) || this.porCodigo(codigo)) codigo = codigoDaSala();
    const { id, aparelho } = await this.db.transaction(async (tx) => {
      const [p] = await tx
        .insert(t.partida)
        .values({ codigo, casoId: c.caso.id, casoVersao: c.versao, casoDados: { caso: c.caso, distribuicao: c.distribuicao }, regras: d.regras ?? "v1", escalaTempo: this.cfg.escalaTempo, seq: 1 })
        .returning();
      const [a] = await tx.insert(t.aparelho).values({ partidaId: p!.id, papel: "tv", token: tokenDeAparelho() }).returning();
      await tx.insert(t.jogada).values({ partidaId: p!.id, seq: 1, tipo: "tv:criar_partida", aparelhoId: a!.id, dados: { casoId: c.caso.id } });
      return { id: p!.id, aparelho: a! };
    });
    const sala = this.novaSala(c, (await carregar(this.db, id))!);
    this.salas.set(id, sala);
    return { sala, aparelho };
  }

  // ---------- Partidas salvas ----------

  /** "Continuar um caso": as não encerradas em que alguém já entrou, da mais recente para a mais antiga. */
  async listar(): Promise<PartidaSalva[]> {
    const abertas = [
      ...[...this.salas.values()].map((s) => ({ e: s.e, caso: s.c.caso, emUso: this.saida.ligados(s).tv > 0, impedimento: null })),
      ...[...this.impedidas.values()].map((x) => ({ e: x.e, caso: x.e.partida.casoDados?.caso, emUso: false, impedimento: x.motivo })),
    ].filter(({ e }) => e.partida.fase !== "encerrada" && e.detetives.length);
    if (!abertas.length) return [];
    // Última jogada de uma pessoa: quedas, reinícios e o relógio não contam como "última vez".
    const ultimas = await this.db
      .select({ id: t.jogada.partidaId, em: max(t.jogada.criadaEm) })
      .from(t.jogada)
      .where(
        and(
          inArray(t.jogada.partidaId, abertas.map((a) => a.e.partida.id)),
          or(eq(t.jogada.tipo, "sala:entrar"), sql`${t.jogada.autorId} is not null and ${t.jogada.tipo} <> 'sinal'`),
        ),
      )
      .groupBy(t.jogada.partidaId);
    const ultima = new Map(ultimas.map((u) => [u.id, u.em]));
    return abertas
      .map(({ e, caso, emUso, impedimento }): PartidaSalva => {
        const p = e.partida;
        const ini = iniciaisPorDetetive(e.detetives);
        const rodada = p.rodada;
        return {
          id: p.id,
          codigo: p.codigo,
          titulo: caso?.titulo ?? p.casoId,
          exemplo: caso?.exemplo ?? false,
          detetives: e.detetives.map((d) => ({ mesa: d.mesa, apelido: d.apelido, iniciais: ini.get(d.id)!, avatar: d.avatar })),
          ultimaEm: (ultima.get(p.id) ?? p.criadaEm).getTime(),
          criadaEm: p.criadaEm.getTime(),
          onde: {
            fase: p.fase,
            rodada,
            totalRodadas: caso?.rodadas.length ?? 0,
            tituloRodada: caso?.rodadas.find((r) => r.numero === rodada)?.titulo ?? null,
          },
          emUso,
          impedimento,
        };
      })
      .sort((a, b) => b.ultimaEm - a.ultimaEm);
  }

  /** Abre uma partida salva nesta TV. A TV de antes deixa de valer e o caso espera o grupo aceitar continuar. */
  async continuar(partidaId: string): Promise<{ sala: Sala; aparelho: Aparelho }> {
    const s = this.salas.get(partidaId);
    if (!s) throw new ErroJogo(this.impedidas.has(partidaId) ? "partida_impedida" : "partida_nao_existe");
    const { resultado } = await this.jogar(s, { tipo: "tv:continuar" }, async (ctx) => {
      if (ctx.e.partida.fase === "encerrada") throw new ErroJogo("partida_nao_existe");
      await ctx.tx
        .update(t.aparelho)
        .set({ substituidoEm: ctx.agora })
        .where(and(eq(t.aparelho.partidaId, partidaId), eq(t.aparelho.papel, "tv"), isNull(t.aparelho.substituidoEm)));
      const [a] = await ctx.tx.insert(t.aparelho).values({ partidaId, papel: "tv", token: tokenDeAparelho() }).returning();
      await guardar(ctx);
      return a!;
    });
    return { sala: s, aparelho: resultado };
  }

  /**
   * Manda para a lixeira: some das listas e dos aparelhos, mas fica no banco por 7 dias e dá para restaurar.
   * Só a faxina tira uma partida do banco, e só depois desse prazo.
   */
  async apagar(partidaId: string, codigo: string) {
    const s = this.salas.get(partidaId);
    const e = s?.e ?? this.impedidas.get(partidaId)?.e;
    if (!e) throw new ErroJogo("partida_nao_existe");
    if (e.partida.codigo !== codigo) throw new ErroJogo("codigo_nao_confere");
    if (s && this.saida.ligados(s).tv) throw new ErroJogo("partida_em_uso");
    const apagar = () => this.db.update(t.partida).set({ apagadaEm: new Date() }).where(eq(t.partida.id, partidaId)).then(() => {});
    await (s ? this.gravarSolto(s, apagar) : apagar());
    if (s) this.saida.encerrarSessoes(s, ERROS.partida_na_lixeira);
    this.salas.delete(partidaId);
    this.impedidas.delete(partidaId);
  }

  /** Tira da lixeira. Se outra sala aberta já usa o código, ganha um novo. Repetir o pedido não muda nada. */
  async restaurar(partidaId: string, agora = Date.now()): Promise<{ codigo: string }> {
    const aberta = this.salas.get(partidaId) ?? this.impedidas.get(partidaId);
    if (aberta && !aberta.e.partida.apagadaEm) return { codigo: aberta.e.partida.codigo };
    const [p] = await this.db
      .select()
      .from(t.partida)
      .where(and(eq(t.partida.id, partidaId), gt(t.partida.apagadaEm, new Date(agora - LIXEIRA_MS))));
    if (!p) throw new ErroJogo("partida_nao_existe");
    let codigo = p.codigo;
    while (this.codigoOcupado(codigo)) codigo = codigoDaSala();
    const [volta] = await this.db
      .update(t.partida)
      .set({ apagadaEm: null, codigo })
      .where(and(eq(t.partida.id, partidaId), sql`${t.partida.apagadaEm} is not null`))
      .returning();
    if (!volta) return { codigo: this.salas.get(partidaId)?.e.partida.codigo ?? codigo }; // outro pedido restaurou antes
    await this.abrirSalva(volta);
    return { codigo };
  }

  /** Lixeira: apagadas há menos de 7 dias, da mais recente para a mais antiga. */
  async lixeira(agora = Date.now()): Promise<PartidaNaLixeira[]> {
    const linhas = await this.db
      .select()
      .from(t.partida)
      .where(gt(t.partida.apagadaEm, new Date(agora - LIXEIRA_MS)))
      .orderBy(desc(t.partida.apagadaEm));
    if (!linhas.length) return [];
    const detetives = await this.db.select().from(t.detetive).where(inArray(t.detetive.partidaId, linhas.map((p) => p.id))).orderBy(t.detetive.mesa);
    return linhas.map((p): PartidaNaLixeira => {
      const caso = p.casoDados?.caso;
      const ds = detetives.filter((d) => d.partidaId === p.id);
      const ini = iniciaisPorDetetive(ds);
      return {
        id: p.id,
        codigo: p.codigo,
        titulo: caso?.titulo ?? p.casoId,
        exemplo: caso?.exemplo ?? false,
        detetives: ds.map((d) => ({ mesa: d.mesa, apelido: d.apelido, iniciais: ini.get(d.id)!, avatar: d.avatar })),
        criadaEm: p.criadaEm.getTime(),
        onde: {
          fase: p.fase,
          rodada: p.rodada,
          totalRodadas: caso?.rodadas.length ?? 0,
          tituloRodada: caso?.rodadas.find((r) => r.numero === p.rodada)?.titulo ?? null,
        },
        apagadaEm: p.apagadaEm!.getTime(),
        someEm: p.apagadaEm!.getTime() + LIXEIRA_MS,
      };
    });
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
    if (!emAndamento(partida.fase)) return;

    if (partida.pausa !== "nao") {
      // Guardada: só o voto dos detetives retoma. As outras voltam com a TV, se a parada foi curta;
      // depois de muito tempo fora (outro dia), o caso espera o grupo sentar.
      if (partida.pausa === "guardada" || !ligados.tv) return;
      const curta = agora - (partida.ultimoPulsoEm?.getTime() ?? 0) <= this.cfg.voltaSozinhaMs;
      await this.jogar(s, { tipo: curta ? "relogio:retomar" : "relogio:guardar" }, async (ctx) => {
        if (ctx.e.partida.pausa === "tv_caiu" || ctx.e.partida.pausa === "tecnica") await (curta ? retomar(ctx) : guardar(ctx));
      });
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
    // Visita: passados os 3 s, a pessoa responde; e a vez de quem sumiu passa sozinha.
    const lembra = lembrandoAte(s.e);
    if (lembra !== null && lembra <= agora) {
      await this.jogar(s, { tipo: "visita:resposta" }, resolver);
      return;
    }
    // Interrogatório: acabou a resposta do suspeito; ela vai para o Arquivo e a vez segue.
    const resposta = respondendoAte(s.e);
    if (resposta !== null && resposta <= agora) {
      await this.jogar(s, { tipo: "interrogatorio:respondeu" }, fecharResposta);
      return;
    }
    if (vezEmperrada(s.c, s.e, agora)) {
      await this.jogar(s, { tipo: "visita:vez_passou" }, async (ctx) => {
        if (vezEmperrada(ctx.c, ctx.e, ctx.agora.getTime())) await passarVez(ctx);
      });
      return;
    }
    const r = rodadaAtual(s.e);
    if (r?.terminaEm && r.terminaEm.getTime() <= agora) {
      await this.jogar(s, { tipo: "relogio:fim", dados: { fase: r.fase } }, async (ctx) => {
        // Pode ter mudado enquanto esperava na fila (todos prontos no último segundo).
        if (rodadaAtual(ctx.e)?.id === r.id && ctx.e.partida.pausa === "nao") await avancarFase(ctx, "tempo", this.cfg.casosDir);
      });
      return;
    }
    if (r?.fase === "destaque" && semVotantes(s.e, agora)) {
      // Abriu com quem acabara de sair ainda contando como presente; vencida a espera, sobraram menos de 3.
      await this.jogar(s, { tipo: "relogio:sem_votantes" }, async (ctx) => {
        if (rodadaAtual(ctx.e)?.id === r.id && ctx.e.partida.pausa === "nao" && semVotantes(ctx.e, ctx.agora.getTime()))
          await avancarFase(ctx, "sem_votantes", this.cfg.casosDir);
      });
      return;
    }
    if (r && (r.duracaoMs === null || r.fase === "destaque") && partida.pausa === "nao" && todosDecidiram(s.e, agora)) {
      // Fase sem limite: o último que travava ficou sem sinal. No destaque, também depois que o relógio
      // de 90 s ligou: o último voto pode ter chegado com a partida parada.
      await this.jogar(s, { tipo: "relogio:todos_prontos", dados: { fase: r.fase } }, async (ctx) => {
        if (rodadaAtual(ctx.e)?.id === r.id && ctx.e.partida.pausa === "nao") await avancarSeTodosDecidiram(ctx, this.cfg.casosDir);
      });
      return;
    }
    if (r?.terminaEm && r.numero && s.avisouFinal !== r.id && r.terminaEm.getTime() - agora <= AVISO_FINAL_S * 1000 * partida.escalaTempo) {
      s.avisouFinal = r.id;
      this.saida.aviso(s, { seq: partida.seq, tipo: "falta_1_min" });
    }
    const proxima = proximaFalaEm(s);
    if (proxima !== null && proxima <= agora) await this.jogar(s, { tipo: "delegado:fila" }, andarFila);

    // Venceu a espera de "sem sinal" de alguém: nada foi gravado, mas mudam os votantes do destaque,
    // as contas dos votos e quem precisa de cuidador. Manda a visão de novo.
    const chave = presentes(s.e, agora).map((d) => d.mesa).join(",");
    if (s.presentesAntes !== undefined && s.presentesAntes !== chave) this.saida.repassar(s, [], false);
    s.presentesAntes = chave;

    if (agora - (partida.ultimoPulsoEm?.getTime() ?? 0) >= this.cfg.pulsoMs) await this.gravarSolto(s, () => this.pulsar(s));
    if (agora - s.ultimoRelogio >= RELOGIO_MS) {
      s.ultimoRelogio = agora;
      this.saida.relogio(s);
    }
  }

  // ---------- Faxina ----------

  /**
   * Partida aberta nunca é apagada aqui, nem parada nem vazia: só "partida:apagar" a manda para a lixeira.
   * Na lixeira há mais de 7 dias: some de vez do banco (com tudo o que é dela).
   * Uma hora depois do fim do caso, somem apelidos, anotações e tokens.
   */
  async faxina(agora = Date.now()) {
    const vencidas = await this.db
      .delete(t.partida)
      .where(lt(t.partida.apagadaEm, new Date(agora - LIXEIRA_MS)))
      .returning({ id: t.partida.id, codigo: t.partida.codigo });
    if (vencidas.length) this.log(`lixeira: ${vencidas.length} partida(s) apagada(s) de vez`);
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
