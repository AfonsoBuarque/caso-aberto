// ESBOÇO da visita, sem servidor. Tudo aqui é texto de exemplo, inventado para testar a tela; não é de nenhum caso.
// As janelas do mesmo navegador se acertam pelo localStorage. Abrir em /tv/?esboco=visita e /m/?esboco=visita&mesa=1 (mesma origem).
import { useEffect, useMemo, useState } from "react";
import { VISITA, type MotivoVisita, type NomePedido, type Pedido, type PistaPublica, type VisaoVisita } from "@caso-aberto/compartilhado";

export const CAPITULO = { numero: 4, total: 7, titulo: "A visita" };
export const DETETIVES = ["Lupa", "Watson", "Bia", "Chico"].map((apelido, i) => ({ mesa: i + 1, apelido, iniciais: apelido[0]! }));

const p = (id: string, rodada: number, epoca: string, formato: string, titulo: string, texto: string): PistaPublica => ({ id, tipo: "comum", rodada, epoca, formato, titulo, texto });
export const PROVAS: PistaPublica[] = [
  p("salao", 1, "1998", "foto", "Foto do salão", "O salão enfeitado antes da festa. Há uma escada no fundo."),
  p("programa", 1, "1998", "documento", "Programa da festa", "20h bolo. 20h30 música. 22h encerramento."),
  p("canhoto", 1, "1998", "objeto", "Canhoto de ônibus", "Linha 12, viagem das nove."),
  p("convidados", 2, "1998", "documento", "Lista de convidados", "Trinta nomes, dois riscados."),
  p("planta", 2, "2026", "documento", "Planta do prédio", "A cozinha fica no andar de cima."),
  p("vizinho", 2, "2026", "audio", "Áudio da vizinha", "“Naquela rua sempre passava o carro da pamonha.”"),
  p("paleto", 3, "2026", "foto", "Foto do paletó", "O paletó guardado no armário, com um bolso rasgado."),
  p("jornal", 3, "1998", "documento", "Recorte de jornal", "Previsão do tempo e resultado do futebol."),
];

interface Roteiro { comeco: string; inteira: string; curta: string; abre: string[]; dica: string; corrige?: { prova: string; texto: string } }
const ROTEIRO: Record<string, Roteiro> = {
  l1: { comeco: "Eu lembro de subir uma escada, mas não sei para onde ela ia.", inteira: "Ia para a cozinha do salão. Eu fui buscar gelo, e o degrau de cima rangia.", curta: "Ia para a cozinha do salão.", abre: ["salao", "planta"], dica: "Se eu visse o salão por dentro, quem sabe." },
  l2: { comeco: "Tinha música tocando. Não sei se foi antes ou depois do bolo.", inteira: "Foi antes do bolo. A música parou quando apagaram a luz.", curta: "Foi antes do bolo.", abre: ["convidados", "jornal"], dica: "Eu lembro melhor dos nomes do que da hora.", corrige: { prova: "programa", texto: "Espera. Então foi depois do bolo. Eu troquei a ordem." } },
  l3: { comeco: "Eu guardei alguma coisa no bolso, mas não lembro o quê.", inteira: "O canhoto do ônibus. Eu ia voltar nele, e acabei indo a pé.", curta: "Era o canhoto do ônibus.", abre: ["canhoto", "paleto"], dica: "Era de papel, e tinha um número." },
  l4: { comeco: "Alguém me pediu um favor, e o rosto não me vem.", inteira: "Foi a moça da entrada. Pediu para eu segurar a porta, e me deu uma bala.", curta: "Foi a moça da entrada.", abre: ["convidados"], dica: "O nome devia estar escrito em alguma lista." },
  l5: { comeco: "Teve um barulho lá fora, e todo mundo riu.", inteira: "Era o carro da pamonha, bem na hora do discurso.", curta: "Era o carro da pamonha.", abre: ["vizinho"], dica: "Vinha da rua. A vizinha também ouvia." },
};
const NAO_AJUDA = ["Isso não me traz nada daquele dia.", "Olhei bem. Não me lembra nada.", "Pode ser de lá, mas eu não me lembro."];
const MANTEM = "É assim que eu lembro.";
const PRESENTES = DETETIVES.length, METADE = Math.ceil(PRESENTES / 2), MAIORIA = Math.floor(PRESENTES / 2) + 1, MAIORIA_DOS_OUTROS = Math.floor((PRESENTES - 1) / 2) + 1;

type NomeVisita = Extract<NomePedido, `visita:${string}`>;
/** Os mesmos eventos que vão para o servidor. */
export type PedirVisita = <N extends NomeVisita>(nome: N, dados: Omit<Pedido<N>, "idCliente">) => void;
type Dados = { lembrancaId?: string; item?: string; motivo?: MotivoVisita; quero?: boolean };
interface Gravada { nome: NomeVisita; mesa: number; em: number; dados: Dados }
const votar = (l: number[], m: number, quero = true) => (quero ? [...new Set([...l, m])] : l.filter((x) => x !== m));
const LEMBRANDO_MS = VISITA.lembrandoS * 1000;

/** Refaz a visita do começo, até `agora`. O resultado de uma prova só existe depois dos 3 segundos. */
export function verVisita(acoes: Gravada[], agora: number): VisaoVisita {
  const v: VisaoVisita = {
    pessoa: { nome: "Seu Exemplo" },
    lugar: null,
    selo: "contada em 2026 sobre 1998",
    lembrandoAte: null,
    despedida: null,
    fala: { id: "inicio", texto: "Podem perguntar. Faz muito tempo, mas eu tento." },
    lembrancas: Object.entries(ROTEIRO).map(([id, l], i) => ({ id, numero: i + 1, comeco: l.comeco, estado: "fechada", versoes: [], tentadas: [], dica: { liberada: false, mesas: [], precisa: METADE, usadas: 0, textos: [] } })),
    vezMesa: 1,
    passar: { mesas: [], precisa: MAIORIA_DOS_OUTROS },
    mostrada: null,
    contestacao: { restam: VISITA.contestacoes, proposta: null },
  };
  const lembrar = (em: number) => ((v.lembrandoAte = em + LEMBRANDO_MS), (v.fala = null));
  const passarVez = () => ((v.vezMesa = (v.vezMesa % PRESENTES) + 1), (v.passar.mesas = []));
  acoes.forEach((a, i) => {
    const d = a.dados;
    v.lembrandoAte = null;
    const l = v.lembrancas.find((x) => x.id === d.lembrancaId);
    const r = l && ROTEIRO[l.id];
    const dizer = (texto: string) => (v.fala = { id: String(i), texto });
    const abrir = (texto: string, prova: string | null) => {
      l!.estado = "aberta";
      l!.versoes = [{ texto, prova }];
      l!.dica = { ...l!.dica, liberada: false, mesas: [] };
      dizer(texto);
    };
    const saiu = agora >= a.em + LEMBRANDO_MS;
    if (a.nome === "visita:passar") {
      if (a.mesa === v.vezMesa) passarVez();
      else if ((v.passar.mesas = votar(v.passar.mesas, a.mesa, d.quero)).length >= MAIORIA_DOS_OUTROS) passarVez();
    } else if (a.nome === "visita:mostrar" && l && r && l.estado === "fechada" && a.mesa === v.vezMesa) {
      v.mostrada = { item: d.item!, porMesa: a.mesa, lembrancaId: l.id, motivo: d.motivo!, em: a.em };
      lembrar(a.em);
      if (!saiu) return;
      v.lembrandoAte = null;
      if (r.abre.includes(d.item!)) abrir(r.inteira, d.item!);
      else {
        l.tentadas.push(d.item!);
        l.dica.liberada = l.tentadas.length >= VISITA.provasParaDica;
        dizer(NAO_AJUDA[i % NAO_AJUDA.length]!);
      }
      passarVez();
    } else if (a.nome === "visita:pedir_dica" && l && r && l.dica.liberada) {
      l.dica.mesas = votar(l.dica.mesas, a.mesa, d.quero);
      if (l.dica.mesas.length < METADE) return;
      lembrar(a.em);
      if (!saiu) return;
      v.lembrandoAte = null;
      l.dica.mesas = [];
      if (++l.dica.usadas < VISITA.dicas) {
        l.dica.textos.push(r.dica);
        dizer(r.dica);
      }
      else abrir(r.curta, null);
    } else if ((a.nome === "visita:propor_contestacao" || a.nome === "visita:votar_contestacao") && v.contestacao.restam > 0) {
      const c = v.contestacao;
      if (a.nome === "visita:propor_contestacao") c.proposta = { lembrancaId: d.lembrancaId!, item: d.item!, porMesa: a.mesa, mesas: [a.mesa], precisa: MAIORIA };
      else if (c.proposta) c.proposta = { ...c.proposta, mesas: votar(c.proposta.mesas, a.mesa, d.quero) };
      const q = c.proposta;
      if (!q) return;
      if (!q.mesas.length) c.proposta = null;
      if (q.mesas.length < q.precisa) return;
      c.proposta = null;
      c.restam--;
      v.mostrada = { item: q.item, porMesa: q.porMesa, lembrancaId: q.lembrancaId, motivo: null, em: a.em };
      lembrar(a.em);
      if (!saiu) return;
      v.lembrandoAte = null;
      const alvo = v.lembrancas.find((x) => x.id === q.lembrancaId)!, certo = ROTEIRO[alvo.id]!.corrige;
      if (certo?.prova === q.item && !alvo.versoes.some((x) => x.texto === certo.texto)) {
        alvo.versoes.push({ texto: certo.texto, prova: q.item });
        dizer(certo.texto);
      } else dizer(MANTEM);
    }
  });
  if (v.lembrandoAte === null && v.lembrancas.every((l) => l.estado === "aberta")) v.despedida = "Obrigado pela visita. Fazia tempo que eu não lembrava disso.";
  return v;
}

const CHAVE = "caso-aberto:esboco-visita-2";
const ler = (): Gravada[] => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Gravada[];
  } catch {
    return [];
  }
};

export function useEsbocoVisita() {
  const [acoes, setAcoes] = useState(ler);
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    const f = () => setAcoes(ler());
    addEventListener("storage", f);
    return () => (clearInterval(t), removeEventListener("storage", f));
  }, []);
  const gravar = (l: Gravada[]) => (localStorage.setItem(CHAVE, JSON.stringify(l)), setAcoes(l), setAgora(Date.now()));
  const visita = useMemo(() => verVisita(acoes, agora), [acoes, agora]);
  return {
    visita,
    pedirPor: (mesa: number): PedirVisita => (nome, dados) => gravar([...ler(), { nome, mesa, em: Date.now(), dados }]),
    recomecar: () => gravar([]),
  };
}
