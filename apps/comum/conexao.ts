// Conexão com o servidor, usada pela TV e pelo celular.
// - Mesmo endereço da página: io() sem URL, caminho /socket.io.
// - Todo pedido espera a resposta (ack). Sem resposta em 5 s, reenvia com o MESMO idCliente, por até 30 s.
//   Se nada chegou do servidor nesse tempo, a conexão morreu calada (celular dormiu, Wi-Fi oscilou):
//   derruba e religa na hora, em vez de esperar o ping perceber (até 20 s).
// - idCliente é um contador no localStorage (crypto.randomUUID não existe em página http).
// - "estado" traz a visão inteira; se o seq de um "aviso" pular, pede "estado:pedir".
import { io, type Socket } from "socket.io-client";
import { useSyncExternalStore } from "react";
import type { Aviso, DelegadoNaTela, NomePedido, Pedido, Relogio, Resposta, Visao } from "@caso-aberto/compartilhado";

// Para testar vários celulares no mesmo navegador: ?perfil=2 separa o que fica guardado.
const perfil = new URLSearchParams(location.search).get("perfil");
export const chave = (k: string) => (perfil ? `${k}:${perfil}` : k);

export const guardado = {
  ler(k: string) {
    try {
      return localStorage.getItem(chave(k));
    } catch {
      return null;
    }
  },
  gravar(k: string, v: string | null) {
    try {
      if (v === null) localStorage.removeItem(chave(k));
      else localStorage.setItem(chave(k), v);
    } catch {
      /* navegador sem localStorage: segue só na memória */
    }
  },
};

function proximoIdCliente() {
  const n = Number(guardado.ler("caso-aberto:idCliente") ?? "0") + 1;
  guardado.gravar("caso-aberto:idCliente", String(n));
  return n;
}

export type Fim = null | "substituida" | "invalida";

export interface EstadoConexao<V extends Visao> {
  conectado: boolean;
  /** Já conectou alguma vez (para não mostrar "sem sinal" na primeira carga). */
  jaConectou: boolean;
  visao: V | null;
  relogio: Relogio | null;
  /** Hora do servidor menos a hora deste aparelho, em ms. */
  desvio: number;
  delegado: DelegadoNaTela | null;
  avisos: Array<Aviso & { chegouEm: number }>;
  fim: Fim;
  motivoFim: string | null;
}

type Ouvinte = () => void;

export class Conexao<V extends Visao> {
  private socket: Socket | null = null;
  private ouvintes = new Set<Ouvinte>();
  private seq = 0;
  /** Última vez que algo chegou do servidor (pacote ou ping). */
  private ouviu = 0;
  estado: EstadoConexao<V> = {
    conectado: false,
    jaConectou: false,
    visao: null,
    relogio: null,
    desvio: 0,
    delegado: null,
    avisos: [],
    fim: null,
    motivoFim: null,
  };

  constructor(private lerToken: () => string | null) {}

  private mudar(p: Partial<EstadoConexao<V>>) {
    this.estado = { ...this.estado, ...p };
    this.ouvintes.forEach((f) => f());
  }

  assinar = (f: Ouvinte) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  /** Abre a conexão (ou reabre depois de "sessao:substituida"). */
  conectar() {
    const antigo = this.socket;
    this.socket = null;
    antigo?.disconnect();
    this.seq = 0;
    this.mudar({ fim: null, motivoFim: null, conectado: false });
    const s = io({
      path: "/socket.io",
      auth: (cb) => cb({ token: this.lerToken() ?? undefined }),
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
      // Tentativa de conexão presa (Wi-Fi ruim): desiste e tenta de novo em 8 s (o padrão é 20 s).
      timeout: 8000,
    });
    this.socket = s;
    // Um socket trocado por outro não pode mais mexer no estado.
    const vale = () => this.socket === s;
    const ouviu = () => vale() && (this.ouviu = Date.now());
    s.io.on("ping", ouviu);
    s.io.on("packet", ouviu);
    s.on("connect", () => vale() && this.mudar({ conectado: true, jaConectou: true }));
    s.on("disconnect", () => vale() && this.mudar({ conectado: false }));
    s.on("estado", (v: V) => {
      this.seq = Math.max(this.seq, v.seq);
      this.mudar({ visao: v, relogio: v.relogio, desvio: v.relogio.agora - Date.now(), delegado: v.delegado });
    });
    s.on("relogio", (r: Relogio) => this.mudar({ relogio: r, desvio: r.agora - Date.now(), visao: this.estado.visao && { ...this.estado.visao, relogio: r } }));
    s.on("aviso", (a: Aviso) => {
      if (a.seq > this.seq + 1) void this.pedir("estado:pedir", {});
      const agora = Date.now();
      this.mudar({ avisos: [...this.estado.avisos.filter((x) => agora - x.chegouEm < 15000), { ...a, chegouEm: agora }].slice(-8) });
    });
    s.on("delegado:aparece", (d: DelegadoNaTela) => this.mudar({ delegado: d }));
    s.on("sessao:substituida", () => {
      s.disconnect();
      this.mudar({ fim: "substituida", conectado: false });
    });
    s.on("sessao:invalida", (motivo: string) => {
      s.disconnect();
      this.mudar({ fim: "invalida", motivoFim: motivo, conectado: false, visao: null });
    });
  }

  desconectar() {
    const antigo = this.socket;
    this.socket = null;
    antigo?.disconnect();
    this.mudar({ conectado: false });
  }

  /** Espera a conexão voltar, até `ms`. */
  private esperarConexao(s: Socket, ms: number): Promise<boolean> {
    if (s.connected) return Promise.resolve(true);
    return new Promise((ok) => {
      const fim = (sim: boolean) => {
        clearTimeout(t);
        s.off("connect", ligou);
        ok(sim);
      };
      const ligou = () => fim(true);
      const t = setTimeout(() => fim(false), Math.max(0, ms));
      s.on("connect", ligou);
    });
  }

  /** Pedido com resposta. Reenvia com o mesmo idCliente (o servidor não faz duas vezes) até `prazo`. */
  async pedir<N extends NomePedido, T = {}>(nome: N, dados: Omit<Pedido<N>, "idCliente">, prazo = 30_000): Promise<Resposta<T>> {
    const corpo = nome === "mural:posicoes" || nome === "anotacoes:salvar" || nome === "estado:pedir" ? dados : { ...dados, idCliente: proximoIdCliente() };
    const ate = Date.now() + prazo;
    while (Date.now() < ate) {
      const s = this.socket;
      if (!s) return { ok: false, erro: "sem_conexao", mensagem: "Sem conexão com o jogo." };
      if (!(await this.esperarConexao(s, ate - Date.now()))) break;
      if (this.socket !== s) continue;
      const enviado = Date.now();
      try {
        return (await (s.timeout(Math.max(1000, Math.min(5000, ate - enviado))) as any).emitWithAck(nome, corpo)) as Resposta<T>;
      } catch {
        // Sem resposta e nada do servidor desde o envio: a conexão está morta, mesmo parecendo ligada. Religa já.
        if (this.socket === s && s.connected && this.ouviu < enviado) s.io.engine?.close();
      }
    }
    return { ok: false, erro: "sem_resposta", mensagem: "O jogo não recebeu. Confira o Wi-Fi e toque de novo." };
  }
}

export function useConexao<V extends Visao>(c: Conexao<V>) {
  return useSyncExternalStore(c.assinar, c.ler);
}
