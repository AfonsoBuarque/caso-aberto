// Socket.IO: liga cada aparelho à sua partida e manda a cada um só a visão dele.
import type { Server as ServidorHttp } from "node:http";
import { and, eq, isNull } from "drizzle-orm";
import { Server, type Socket } from "socket.io";
import {
  ERROS,
  pedidos,
  type Aviso,
  type CodigoErro,
  type EventosDoCliente,
  type EventosDoServidor,
  type NomePedido,
} from "@caso-aberto/compartilhado";
import type { z } from "zod";
import type { Config } from "./config.ts";
import { esquema as t } from "./db/index.ts";
import type { Aparelho, Detetive } from "./db/esquema.ts";
import { enderecoDaSala } from "./endereco.ts";
import { senhaCerta } from "./segredo/index.ts";
import * as acoes from "./jogo/acoes.ts";
import * as cuidador from "./jogo/cuidador.ts";
import * as destaque from "./jogo/destaque.ts";
import * as pasta from "./jogo/pasta.ts";
import * as senha from "./jogo/senha.ts";
import * as interrogatorio from "./jogo/interrogatorio.ts";
import * as visita from "./jogo/visita.ts";
import { ErroJogo, recarregar, type Ctx } from "./jogo/contexto.ts";
import type { Motor, Saida, Sala } from "./jogo/motor.ts";
import { delegadoNaTela, formatarCodigoVolta, relogio, mostraQr, visaoCelular, visaoTv } from "./jogo/visao.ts";

interface Sessao {
  salaId: string;
  aparelhoId: string;
  papel: "tv" | "celular";
  detetiveId: string | null;
}
interface DadosDoSocket {
  sessao?: Sessao;
  recusa?: { evento: "substituida" } | { evento: "invalida"; motivo: string };
  /** Endereço pelo qual o navegador abriu a página; vira o endereço do QR. */
  host?: string;
}
type Soquete = Socket<EventosDoCliente, EventosDoServidor, Record<string, never>, DadosDoSocket>;
type Dados<N extends NomePedido> = z.output<(typeof pedidos)[N]>;

export function ligarTempoReal(http: ServidorHttp, motor: Motor, cfg: Config, log: (msg: string, erro?: unknown) => void) {
  const io = new Server<EventosDoCliente, EventosDoServidor, Record<string, never>, DadosDoSocket>(http, {
    path: "/socket.io",
    serveClient: false,
    // Percebe a queda em até 20 s (o padrão leva até 45 s).
    pingInterval: 10_000,
    pingTimeout: 10_000,
  });

  // Guarda as conexões abertas para fechar na hora ao desligar. Sem isso o io.close() espera
  // cada websocket terminar o fechamento educado e cada conexão keep-alive cair sozinha (~70 s).
  const conexoes = new Set<import("node:net").Socket>();
  http.on("connection", (c) => {
    conexoes.add(c);
    c.once("close", () => conexoes.delete(c));
  });

  const daSala = (salaId: string) => [...io.sockets.sockets.values()].filter((s) => s.data.sessao?.salaId === salaId);

  // ---------- Do servidor para os aparelhos ----------

  async function mandarEstado(s: Sala, soq: Soquete) {
    const sessao = soq.data.sessao;
    if (!sessao) return;
    if (sessao.papel === "tv") {
      const entrada =
        mostraQr(s.e)
          ? await enderecoDaSala({ codigo: s.e.partida.codigo, hostDaTv: soq.data.host, arquivo: cfg.enderecoArquivo, portaPublica: cfg.portaPublica })
          : null;
      soq.emit("estado", visaoTv(s.c, s.e, Date.now(), s.revelacao, entrada));
    } else {
      const v = visaoCelular(s.c, s.e, Date.now(), s.revelacao, sessao.detetiveId!);
      if (v) soq.emit("estado", v);
    }
  }

  const saida: Saida = {
    repassar(s, avisos, delegadoApareceu) {
      const fala = delegadoApareceu ? delegadoNaTela(s.c, s.e, Date.now()) : null;
      for (const soq of daSala(s.id)) {
        void mandarEstado(s, soq).then(() => {
          for (const a of avisos) soq.emit("aviso", a);
          if (fala && soq.data.sessao?.papel === "tv") soq.emit("delegado:aparece", fala);
        });
      }
    },
    relogio(s) {
      const r = relogio(s.e, Date.now());
      for (const soq of daSala(s.id)) soq.emit("relogio", r);
    },
    aviso(s, a: Aviso) {
      for (const soq of daSala(s.id)) soq.emit("aviso", a);
    },
    encerrarSessoes(s, motivo) {
      for (const soq of daSala(s.id)) {
        soq.data.sessao = undefined;
        soq.emit("sessao:invalida", motivo);
      }
    },
    ligados(s) {
      const lista = daSala(s.id);
      const tv = lista.filter((x) => x.data.sessao!.papel === "tv").length;
      return { tv, celulares: lista.length - tv };
    },
  };
  motor.saida = saida;

  // Com o QR na tela, se o endereço da máquina mudou (./jogo.sh ip), a TV troca o QR sozinha.
  const ultimoQr = new Map<string, string>();
  const conferirQr = setInterval(async () => {
    for (const soq of io.sockets.sockets.values()) {
      const s = soq.data.sessao?.papel === "tv" ? motor.salas.get(soq.data.sessao.salaId) : undefined;
      if (!s || !mostraQr(s.e)) {
        ultimoQr.delete(soq.id);
        continue;
      }
      const { enderecoQr } = await enderecoDaSala({
        codigo: s.e.partida.codigo,
        hostDaTv: soq.data.host,
        arquivo: cfg.enderecoArquivo,
        portaPublica: cfg.portaPublica,
      });
      if (ultimoQr.has(soq.id) && ultimoQr.get(soq.id) !== enderecoQr) await mandarEstado(s, soq);
      ultimoQr.set(soq.id, enderecoQr);
    }
  }, 3000);

  // ---------- Conexão ----------

  io.use(async (soq, segue) => {
    soq.data.host = soq.handshake.headers.host;
    const token: unknown = soq.handshake.auth?.token;
    try {
      if (typeof token === "string" && token) {
        const [a] = await motor.db.select().from(t.aparelho).where(eq(t.aparelho.token, token));
        if (a?.substituidoEm) soq.data.recusa = { evento: "substituida" };
        else if (!a || !motor.salas.has(a.partidaId)) soq.data.recusa = { evento: "invalida", motivo: a ? await motivoFora(a.partidaId) : ERROS.partida_nao_existe };
        else soq.data.sessao = sessaoDe(a);
      }
      segue();
    } catch (err) {
      log("falha ao abrir a conexão", err);
      segue(new Error(ERROS.interno)); // o cliente tenta de novo sozinho
    }
  });

  /** Token conhecido, sala fechada: impedida, na lixeira (o token volta a valer quando a TV restaura) ou fora de vez. */
  async function motivoFora(partidaId: string): Promise<string> {
    if (motor.impedidas.has(partidaId)) return ERROS.partida_impedida;
    const [p] = await motor.db.select({ apagadaEm: t.partida.apagadaEm }).from(t.partida).where(eq(t.partida.id, partidaId));
    return p?.apagadaEm ? ERROS.partida_na_lixeira : ERROS.partida_nao_existe;
  }

  const sessaoDe = (a: Aparelho): Sessao => ({ salaId: a.partidaId, aparelhoId: a.id, papel: a.papel, detetiveId: a.detetiveId });

  /** Uma mesa, um aparelho, e uma TV por partida: quem chega por último fica; o outro é avisado. */
  function tirarOutros(soq: Soquete, sessao: Sessao) {
    for (const outro of daSala(sessao.salaId)) {
      if (outro.id === soq.id || outro.data.sessao!.detetiveId !== sessao.detetiveId) continue; // TV: os dois nulos
      outro.data.sessao = undefined;
      outro.emit("sessao:substituida");
    }
  }

  /** Liga este aparelho à mesa logo depois do COMMIT, antes do repasse: o estado novo já chega nele. */
  function ocupar(soq: Soquete, sessao: Sessao) {
    if (soq.connected) {
      soq.data.sessao = sessao;
      tirarOutros(soq, sessao);
    }
    conferirSinal(sessao).catch((err) => log("sinal", err)); // caiu no meio da entrada
  }

  /** Acerta o "com sinal" da mesa com o que é verdade agora: cair e voltar rápido não deixa a mesa presa sem sinal. */
  async function conferirSinal({ salaId, detetiveId, aparelhoId }: Sessao) {
    const s = motor.salas.get(salaId);
    if (!s || !detetiveId) return;
    await s.fila;
    const ligado = () => daSala(salaId).some((x) => x.data.sessao!.detetiveId === detetiveId);
    if (s.e.detetives.find((d) => d.id === detetiveId)?.comSinal === ligado()) return;
    await motor.jogar(s, { tipo: "sinal", autorId: detetiveId, aparelhoId }, async (ctx) => {
      const comSinal = ligado();
      await acoes.sinal(ctx, detetiveId, comSinal);
      // v2: quem perde o sinal deixa de travar o "Pronto" dos outros.
      if (!comSinal && ctx.e.partida.regras === "v2" && ctx.e.partida.pausa !== "guardada") {
        await recarregar(ctx);
        await acoes.avancarSeTodosDecidiram(ctx, cfg.casosDir);
      }
    });
  }

  io.on("connection", (soq: Soquete) => {
    for (const nome of Object.keys(pedidos) as NomePedido[]) {
      soq.on(nome as "sala:comecar", async (dados: unknown, ack: unknown) => {
        const responder = typeof ack === "function" ? (ack as (r: unknown) => void) : () => {};
        try {
          const p = pedidos[nome].safeParse(dados ?? {});
          if (!p.success) throw new ErroJogo("formato");
          responder(await atender(soq, nome, p.data));
        } catch (err) {
          const codigo: CodigoErro = err instanceof ErroJogo ? err.codigo : "interno";
          if (codigo === "interno") log(`pedido ${nome} falhou`, err);
          responder({ ok: false, erro: codigo, mensagem: ERROS[codigo] });
        }
      });
    }

    soq.on("disconnect", () => {
      const sessao = soq.data.sessao;
      soq.data.sessao = undefined;
      if (sessao?.papel !== "celular") return;
      conferirSinal(sessao).catch((err) => log("sinal", err));
    });

    const { sessao, recusa } = soq.data;
    if (recusa?.evento === "substituida") soq.emit("sessao:substituida");
    if (recusa?.evento === "invalida") soq.emit("sessao:invalida", recusa.motivo);
    if (sessao) {
      tirarOutros(soq, sessao);
      const s = motor.salas.get(sessao.salaId)!;
      void mandarEstado(s, soq);
      conferirSinal(sessao).catch((err) => log("sinal", err));
    }
  });

  // ---------- Pedidos ----------

  async function atender(soq: Soquete, nome: NomePedido, dados: unknown): Promise<object> {
    switch (nome) {
      case "tv:criar_partida": {
        const d = dados as Dados<"tv:criar_partida">;
        // Reenvio do mesmo pedido, sem ter visto a resposta: a sala nova e vazia desta TV já serve.
        const atual = soq.data.sessao?.papel === "tv" ? motor.salas.get(soq.data.sessao.salaId) : undefined;
        const reaproveita = atual && atual.e.partida.fase === "entrada" && !atual.e.detetives.length && (!d.casoId || d.casoId === atual.c.caso.id);
        const { sala, aparelho } = reaproveita
          ? { sala: atual, aparelho: await aparelhoPorId(soq.data.sessao!.aparelhoId) }
          : await motor.criarPartida(d);
        return assumirTv(soq, sala, aparelho);
      }

      case "partidas:listar":
        naoCelular(soq);
        return { ok: true, partidas: await motor.listar(), lixeira: await motor.lixeira() };

      case "tv:continuar": {
        naoCelular(soq);
        const { sala, aparelho } = await motor.continuar((dados as Dados<"tv:continuar">).partidaId);
        return assumirTv(soq, sala, aparelho);
      }

      case "partida:apagar": {
        naoCelular(soq);
        const d = dados as Dados<"partida:apagar">;
        await motor.apagar(d.partidaId, d.codigo);
        return { ok: true };
      }

      case "partida:restaurar": {
        naoCelular(soq);
        return { ok: true, ...(await motor.restaurar((dados as Dados<"partida:restaurar">).partidaId)) };
      }

      case "tv:codigo_volta": {
        const s = salaDe(soq, "tv");
        const d = s.e.detetives.find((x) => x.mesa === (dados as Dados<"tv:codigo_volta">).mesa);
        if (!d) throw new ErroJogo("sem_sessao");
        if (d.comSinal) throw new ErroJogo("mesa_ocupada");
        return { ok: true, codigoVolta: formatarCodigoVolta(d.codigoVolta) };
      }

      case "sala:entrar": {
        const d = dados as Dados<"sala:entrar">;
        const s = salaPorCodigo(d.codigo);
        const atual = soq.data.sessao;
        if (atual?.papel === "celular" && atual.salaId === s.id) {
          // Reenvio: este aparelho já entrou. Devolve a mesma cadeira.
          const aparelho = await aparelhoPorId(atual.aparelhoId);
          return { ok: true, seq: s.e.partida.seq, ...cadeira(s.e.detetives.find((x) => x.id === atual.detetiveId)!, aparelho) };
        }
        const { seq, resultado } = await motor.jogar(s, { tipo: "sala:entrar", dados: { apelido: d.apelido, avatar: d.avatar } }, async (ctx) => {
          const r = await acoes.entrar(ctx, d);
          return { sessao: sessaoDe(r.aparelho), resposta: cadeira(r.detetive, r.aparelho) };
        });
        ocupar(soq, resultado.sessao);
        return { ok: true, seq, ...resultado.resposta };
      }

      case "sala:recuperar": {
        const d = dados as Dados<"sala:recuperar">;
        const s = salaPorCodigo(d.codigo);
        const { seq, resultado } = await motor.jogar(s, { tipo: "sala:recuperar" }, async (ctx) => {
          const r = await acoes.recuperar(ctx, d.codigoVolta);
          return { sessao: sessaoDe(r.aparelho), resposta: cadeira(r.detetive, r.aparelho) };
        });
        ocupar(soq, resultado.sessao);
        return { ok: true, seq, ...resultado.resposta };
      }

      case "estado:pedir": {
        const s = salaDe(soq);
        await mandarEstado(s, soq);
        return { ok: true, seq: s.e.partida.seq };
      }

      case "mural:posicoes": {
        const s = salaDe(soq, "tv");
        const { cartoes } = dados as Dados<"mural:posicoes">;
        await motor.gravarSolto(s, async () => {
          const mudaram = cartoes.filter((p) => {
            const k = s.e.cartoes.find((x) => x.id === p.id);
            return k && (Math.abs(k.x - p.x) > 1e-4 || Math.abs(k.y - p.y) > 1e-4);
          });
          for (const p of mudaram) {
            await motor.db
              .update(t.muralCartao)
              .set({ x: p.x, y: p.y })
              .where(and(eq(t.muralCartao.id, p.id), eq(t.muralCartao.partidaId, s.id), isNull(t.muralCartao.removidoEm)));
            Object.assign(s.e.cartoes.find((x) => x.id === p.id)!, { x: p.x, y: p.y });
          }
        });
        return { ok: true };
      }

      case "anotacoes:salvar": {
        const s = salaDe(soq, "celular");
        const id = soq.data.sessao!.detetiveId!;
        const { texto } = dados as Dados<"anotacoes:salvar">;
        await motor.gravarSolto(s, async () => {
          await motor.db.update(t.detetive).set({ anotacoes: texto }).where(eq(t.detetive.id, id));
          s.e.detetives.find((x) => x.id === id)!.anotacoes = texto;
        });
        return { ok: true };
      }

      default:
        return jogadaDeDetetive(soq, nome, dados);
    }
  }

  async function jogadaDeDetetive(soq: Soquete, nome: Exclude<NomePedido, "tv:criar_partida" | "sala:entrar">, bruto: unknown) {
    const s = salaDe(soq, "celular");
    const { aparelhoId, detetiveId } = soq.data.sessao!;
    const eu = detetiveId!;
    const { idCliente, ...dados } = bruto as { idCliente?: number } & Record<string, unknown>;
    const fazer: Partial<Record<NomePedido, (ctx: Ctx) => Promise<unknown>>> = {
      "sala:comecar": (c) => acoes.comecar(c, eu, cfg.casosDir),
      "rodada:pronto": (c) => acoes.marcarPronto(c, eu, cfg.casosDir),
      "evidencia:compartilhar": (c) => acoes.compartilhar(c, eu, (dados as Dados<"evidencia:compartilhar">).evidenciaId, "botao"),
      "mural:prender": (c) => acoes.prender(c, eu, (dados as Dados<"mural:prender">).item),
      "mural:ligar": (c) => acoes.ligar(c, eu, dados as Dados<"mural:ligar">),
      "mural:desfazer": (c) => {
        const d = dados as Dados<"mural:desfazer">;
        return acoes.desfazer(c, eu, d.alvo, d.id);
      },
      "mural:confirmar": (c) => acoes.confirmar(c, eu, (dados as Dados<"mural:confirmar">).pedidoId),
      "pausa:votar": (c) => {
        const d = dados as Dados<"pausa:votar">;
        return acoes.votarPausa(c, eu, d.para, d.quero);
      },
      "visita:mostrar": (c) => visita.mostrar(c, eu, dados as Dados<"visita:mostrar">),
      "visita:passar": (c) => visita.passar(c, eu, (dados as Dados<"visita:passar">).quero),
      "visita:pedir_dica": (c) => {
        const d = dados as Dados<"visita:pedir_dica">;
        return visita.pedirDica(c, eu, d.lembrancaId, d.quero);
      },
      "visita:propor_contestacao": (c) => visita.proporContestacao(c, eu, dados as Dados<"visita:propor_contestacao">),
      "visita:votar_contestacao": (c) => visita.votarContestacao(c, eu, (dados as Dados<"visita:votar_contestacao">).quero),
      "acusacao:marcar": (c) => acoes.marcar(c, eu, dados as Dados<"acusacao:marcar">),
      "acusacao:confirmar": (c) => acoes.lacrar(c, eu, cfg.casosDir),
      "revisao:registrar": (c) => pasta.registrar(c, eu, (dados as Dados<"revisao:registrar">).respostas),
      "cuidador:propor": (c) => {
        const d = dados as Dados<"cuidador:propor">;
        return cuidador.propor(c, eu, d.ausente, d.cuidador);
      },
      "cuidador:votar": (c) => {
        const d = dados as Dados<"cuidador:votar">;
        return cuidador.votar(c, eu, d.ausente, d.quero);
      },
      "senha:tentar": (c) =>
        senha.tentar(c, eu, (dados as Dados<"senha:tentar">).palpite, (n, normal) => senhaCerta(cfg.casosDir, c.e.partida.casoId, n, normal)),
      "senha:pedir_dica": (c) => senha.pedirDica(c, eu, (dados as Dados<"senha:pedir_dica">).quero),
      "pergunta:escolher": (c) => interrogatorio.escolher(c, eu, (dados as Dados<"pergunta:escolher">).perguntaId),
      "pergunta:passar": (c) => interrogatorio.passar(c, eu, (dados as Dados<"pergunta:passar">).quero),
      "destaque:votar": (c) => destaque.votar(c, eu, (dados as Dados<"destaque:votar">).mesa, (x) => acoes.avancarSeTodosDecidiram(x, cfg.casosDir)),
    };
    const { seq, resultado } = await motor.jogar(s, { tipo: nome, autorId: eu, aparelhoId, idCliente, dados }, (c) => {
      if (c.e.partida.pausa === "guardada" && nome !== "pausa:votar" && nome !== "destaque:votar") throw new ErroJogo("pausada");
      return fazer[nome]!(c);
    });
    return { ok: true, seq, ...((resultado as object | null | undefined) ?? {}) };
  }

  const naoCelular = (soq: Soquete) => {
    if (soq.data.sessao?.papel === "celular") throw new ErroJogo("so_tv");
  };

  /** Esta tela vira a TV da partida; outra TV da mesma partida é avisada. */
  async function assumirTv(soq: Soquete, sala: Sala, aparelho: Aparelho) {
    soq.data.sessao = sessaoDe(aparelho);
    tirarOutros(soq, soq.data.sessao);
    const { enderecoQr } = await enderecoDaSala({
      codigo: sala.e.partida.codigo,
      hostDaTv: soq.data.host,
      arquivo: cfg.enderecoArquivo,
      portaPublica: cfg.portaPublica,
    });
    setImmediate(() => void mandarEstado(sala, soq));
    return { ok: true, seq: sala.e.partida.seq, partidaId: sala.id, token: aparelho.token, codigo: sala.e.partida.codigo, enderecoQr };
  }

  const cadeira = (d: Detetive, a: Aparelho) => ({ token: a.token, detetiveId: d.id, mesa: d.mesa, codigoVolta: formatarCodigoVolta(d.codigoVolta) });

  async function aparelhoPorId(id: string) {
    const [a] = await motor.db.select().from(t.aparelho).where(eq(t.aparelho.id, id));
    if (!a) throw new ErroJogo("sem_sessao");
    return a;
  }

  function salaPorCodigo(codigo: string) {
    const s = motor.porCodigo(codigo);
    if (!s) throw new ErroJogo("sala_nao_existe");
    return s;
  }

  function salaDe(soq: Soquete, papel?: "tv" | "celular") {
    const sessao = soq.data.sessao;
    const s = sessao && motor.salas.get(sessao.salaId);
    if (!s) throw new ErroJogo("sem_sessao");
    if (papel && sessao.papel !== papel) throw new ErroJogo(papel === "tv" ? "so_tv" : "so_celular");
    return s;
  }

  return {
    io,
    async parar() {
      clearInterval(conferirQr);
      // Desliga sem gravar "sem sinal" de todo mundo: quem sobe depois já faz isso.
      for (const soq of io.sockets.sockets.values()) soq.data.sessao = undefined;
      io.disconnectSockets(true);
      const fechou = io.close();
      for (const c of conexoes) c.destroy();
      await fechou;
    },
  };
}
