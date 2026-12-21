"""Simulacao de papel da pontuacao do Caso Aberto. Nao e codigo do jogo e nao usa dados do caso real.

Uso: python3 pontuacao.py [partidas]

Modelo (hipoteses, nao medidas com gente):
- 24 evidencias pessoais, 8 por rodada. 6 sao decisivas: 2 por conclusao (suspeito, arma, local),
  sempre com jogadores diferentes.
- Cada jogador entende uma decisiva que consegue ler com chance Q.
- Se um jogador que colabora entende uma conclusao, cada outro a aprende na conversa com chance D.
  Quem esconde ouve a conversa, mas nao conta nada.
- Quem nao sabe uma conclusao chuta com chance G.
- "1o lugar" inclui empate. Nao simula esquecimento, ultimo segundo, dupla combinada nem saida.
"""
import os, random, sys
from multiprocessing import Pool

T = int(sys.argv[1]) if len(sys.argv) > 1 else 5000
PONTOS = (3, 2, 2)
D, G = 0.5, 1 / 3
REGRAS = {
    "A plano v1: 3/2/2 + 2 por acusar cedo": dict(cedo=2, grupo=0, trava=False, dossie=0),
    "B sem bonus": dict(cedo=0, grupo=0, trava=False, dossie=0),
    "C caso encerrado (+3 e trava)": dict(cedo=0, grupo=3, trava=True, dossie=0),
    "D regras v1: C + dossie (+1 por rodada)": dict(cedo=0, grupo=3, trava=True, dossie=1),
    "E proposta v2: D + so vence quem acertou os tres": dict(cedo=0, grupo=3, trava=True, dossie=1, pleno=True),
}


def distribui(n, rng):
    """Mao de 24 cartas (dono, rodada) e as 6 decisivas em pares de donos diferentes."""
    cartas = []
    for r in range(3):
        ordem = rng.sample(range(n), n)
        cartas += [(ordem[i % n], r) for i in range(8)]
    while True:
        k = rng.sample(range(24), 6)
        pares = [k[0:2], k[2:4], k[4:6]]
        if all(cartas[a][0] != cartas[b][0] for a, b in pares):
            return cartas, pares


def sabe(n, cartas, pares, oculta, cala, q, rng, rodadas, antes=None):
    """Quem conhece cada conclusao depois de `rodadas`, partindo do que ja sabia `antes`.

    Cada carta e sorteada uma vez so por jogador; depois ha uma conversa."""
    s = [list(x) for x in antes] if antes else [[False] * 3 for _ in range(n)]
    for c, par in enumerate(pares):
        for k in par:
            dono, r = cartas[k]
            if r not in rodadas:
                continue
            for j in range(n):
                if (j == dono or not oculta(dono, r)) and rng.random() < q:
                    s[j][c] = True
        if any(s[j][c] and not cala[j] for j in range(n)):
            for j in range(n):
                if not s[j][c] and rng.random() < D:
                    s[j][c] = True
    return s


# Rodadas em que o jogador 0 esconde tudo o que recebeu. "ninguem" = todos escondem tudo.
MODOS = {"todos": (), "um": (0, 1, 2), "fim": (2,), "ninguem": (0, 1, 2)}


def partida(n, modo, q, rng):
    """Uma partida, pontuada por todas as regras: (1o lugar, 1o sozinho, encerrado, pontos)."""
    cartas, pares = distribui(n, rng)
    rodadas = MODOS[modo]
    age = [bool(rodadas) and (modo == "ninguem" or j == 0) for j in range(n)]

    def oculta(j, r):
        return age[j] and r in rodadas

    # So cala nas rodadas em que esconde.
    cala_cedo = [age[j] and 0 in rodadas for j in range(n)]
    cedo = sabe(n, cartas, pares, oculta, cala_cedo, q, rng, (0, 1))
    fim = sabe(n, cartas, pares, oculta, age, q, rng, (2,), cedo)
    acertos = [[fim[j][c] or rng.random() < G for c in range(3)] for j in range(n)]
    encerrado = 2 * sum(map(all, acertos)) > n
    saida = []
    for regra in REGRAS.values():
        pts = []
        for j in range(n):
            p = sum(v for v, ok in zip(PONTOS, acertos[j]) if ok)
            p += regra["cedo"] * all(cedo[j])
            p += regra["dossie"] * (3 - len(rodadas) * age[j])
            pts.append(p + regra["grupo"] * encerrado)
        disputa = [p for p, a in zip(pts, acertos) if all(a) or not regra.get("pleno")]
        topo = max(disputa, default=None)
        vence = (encerrado or not regra["trava"]) and pts[0] == topo and (all(acertos[0]) or not regra.get("pleno"))
        saida.append((vence, vence and disputa.count(topo) == 1, encerrado, pts[0]))
    return saida


def mede(args):
    n, modo, q = args
    rng = random.Random(f"{n}{modo}{q}")
    soma = [[0] * 4 for _ in REGRAS]
    for _ in range(T):
        for linha, r in zip(soma, partida(n, modo, q, rng)):
            for i in range(4):
                linha[i] += r[i]
    return args, [[v / T for v in linha] for linha in soma]


if __name__ == "__main__":
    casos = [(n, m, q) for q in (0.3, 0.5, 0.7) for n in range(3, 9) for m in MODOS]
    with Pool(min(4, os.cpu_count() or 1)) as pool:
        res = dict(pool.map(mede, casos, chunksize=1))
    print(f"{T} partidas por cenario. Jogador 0: colabora / esconde tudo / esconde so na rodada 3.")
    for q in (0.3, 0.5, 0.7):
        for k, nome in enumerate(REGRAS):
            print(f"\nQ={q} | {nome}")
            print(" n | 1o lugar | 1o sozinho | pontos medios | encerrado (e se todos esconderem)")
            for n in range(3, 9):
                t, u, f, z = (res[n, m, q][k] for m in MODOS)
                print(f" {n} | {t[0]:.0%} {u[0]:.0%} {f[0]:.0%} | {t[1]:.0%} {u[1]:.0%} {f[1]:.0%} | "
                      f"{t[3]:.1f} {u[3]:.1f} {f[3]:.1f} | {t[2]:.0%} {u[2]:.0%} {f[2]:.0%} ({z[2]:.0%})")
