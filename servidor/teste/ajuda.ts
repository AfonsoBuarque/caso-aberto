import { fileURLToPath } from "node:url";
import pg from "pg";
import { io, type Socket } from "socket.io-client";
import type { Aviso, DelegadoNaTela, NomePedido, Pedido, Relogio, Visao, VisaoCelular, VisaoTv } from "@caso-aberto/compartilhado";
import type { Config } from "../src/config.ts";
import { subirServidor } from "../src/servidor.ts";

const PG = process.env.PG_TESTE_URL ?? "postgres://caso:caso@127.0.0.1:5433";
const raiz = fileURLToPath(new URL("../../", import.meta.url));

export const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function administrar(sql: string) {
  const c = new pg.Client({ connectionString: `${PG}/postgres` });
  await c.connect();
  await c.query(sql).finally(() => c.end());
}

/** Um banco só para este arquivo de teste. */
export async function bancoDeTeste(nome: string) {
  const banco = `teste_${nome}_${process.pid}`;
  await administrar(`drop database if exists ${banco} with (force)`);
  await administrar(`create database ${banco}`);
  const cfg = (muda: Partial<Config> = {}): Config => ({
    databaseUrl: `${PG}/${banco}`,
    porta: 0,
    host: "127.0.0.1",
    portaPublica: 8080,
    casosDir: `${raiz}casos`,
    casoPadrao: "teste-00",
    enderecoArquivo: "/nao-existe",
    escalaTempo: 1,
    pulsoMs: 200,
    tvCaiuMs: 400,
    voltaSozinhaMs: 10 * 60_000,
    ...muda,
  });
  return { cfg, apagar: () => administrar(`drop database if exists ${banco} with (force)`) };
}

export type Servidor = Awaited<ReturnType<typeof subirServidor>>;
export const subir = (cfg: Config) => subirServidor(cfg, { log: !!process.env.LOG });

type R = { ok: boolean; erro?: string; seq?: number; [k: string]: any };

/** Um navegador simulado: guarda o token e tudo o que recebeu. */
export class Aparelho<V extends Visao = Visao> {
  soq!: Socket;
  token?: string;
  codigoVolta = "";
  v!: V;
  avisos: Aviso[] = [];
  delegados: DelegadoNaTela[] = [];
  /** Cada mensagem recebida, em texto, para procurar vazamento. */
  recebido: Array<{ evento: string; fase?: string; texto: string }> = [];
  relogio?: Relogio;
  fim: string | null = null;
  /** Texto que veio com `sessao:invalida`. */
  motivo?: string;
  private n = 0;

  constructor(private porta: number, public nome = "tv") {}

  async ligar(porta = this.porta) {
    this.porta = porta;
    this.fim = null;
    this.soq = io(`http://127.0.0.1:${porta}`, { auth: (cb) => cb({ token: this.token }), forceNew: true, reconnection: false, transports: ["websocket"] });
    this.soq.on("estado", (v: V) => {
      this.v = v;
      this.recebido.push({ evento: "estado", fase: v.partida.fase, texto: JSON.stringify(v) });
    });
    for (const ev of ["aviso", "relogio", "delegado:aparece"]) {
      this.soq.on(ev, (x: any) => {
        this.recebido.push({ evento: ev, texto: JSON.stringify(x) });
        if (ev === "aviso") this.avisos.push(x);
        else if (ev === "relogio") this.relogio = x;
        else this.delegados.push(x);
      });
    }
    this.soq.on("sessao:substituida", () => (this.fim = "substituida"));
    this.soq.on("sessao:invalida", (motivo: string) => {
      this.fim = "invalida";
      this.motivo = motivo;
    });
    await new Promise<void>((ok, erro) => {
      this.soq.once("connect", ok);
      this.soq.once("connect_error", erro);
    });
    return this;
  }

  desligar() {
    this.soq.disconnect();
  }

  async pedir<N extends NomePedido>(nome: N, dados: Pedido<N> = {} as Pedido<N>, idCliente?: number): Promise<R> {
    const solto = nome === "mural:posicoes" || nome === "anotacoes:salvar" || nome === "estado:pedir";
    const r = (await this.soq.timeout(5000).emitWithAck(nome, solto ? dados : { ...dados, idCliente: idCliente ?? ++this.n })) as R;
    if (r.token) this.token = r.token;
    if (r.codigoVolta) this.codigoVolta = r.codigoVolta;
    return r;
  }

  /** Pede e exige que dê certo. */
  async fazer<N extends NomePedido>(nome: N, dados: Pedido<N> = {} as Pedido<N>) {
    const r = await this.pedir(nome, dados);
    if (!r.ok) throw new Error(`${this.nome} ${nome}: ${r.erro}`);
    return r;
  }

  async ate(cond: (v: V) => boolean, oque: string, ms = 8000): Promise<V> {
    const fim = Date.now() + ms;
    while (Date.now() < fim) {
      if (this.v && cond(this.v)) return this.v;
      await espera(10);
    }
    throw new Error(`${this.nome}: passou do tempo esperando ${oque} (fase ${this.v?.partida.fase})`);
  }
}

export async function abrirSala(s: Servidor, apelidos: string[], regras: "v1" | "v2" = "v1") {
  const tv = await new Aparelho<VisaoTv>(s.porta).ligar();
  const { codigo } = await tv.fazer("tv:criar_partida", { regras });
  const cel: Aparelho<VisaoCelular>[] = [];
  for (const nome of apelidos) {
    const c = await new Aparelho<VisaoCelular>(s.porta, nome).ligar();
    await c.fazer("sala:entrar", { codigo, apelido: nome, avatar: "lupa" });
    await c.ate((v) => !!v.eu, "o primeiro estado");
    cel.push(c);
  }
  return { tv, cel, codigo: codigo as string };
}

/** Começa e espera a rodada 1. */
export async function ateRodada1(tv: Aparelho<VisaoTv>, cel: Aparelho<VisaoCelular>[]) {
  await cel[0]!.fazer("sala:comecar");
  for (const a of [tv, ...cel]) await a.ate((v) => v.partida.fase === "rodada" && v.partida.rodada === 1, "a rodada 1");
}
