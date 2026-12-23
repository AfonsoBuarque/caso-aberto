# Caso Aberto

Um jogo de investigação criminal para jogar em casa, com família e amigos.

A **TV** mostra o caso. Cada **celular** vira a ferramenta de um detetive. Juntos, vocês precisam descobrir **quem matou, com qual arma e em qual lugar**.

## Como é uma partida

- **De 3 a 8 detetives**, um celular por pessoa.
- Cerca de **45 minutos**, com pausa quando alguém precisar.
- Ninguém instala nada: o celular abre uma página do jogo, lendo o QR code que aparece na TV.

1. **Entrada:** cada um escolhe apelido e avatar.
2. **Abertura:** a TV apresenta a vítima, os suspeitos, as armas e os lugares.
3. **Capítulos:** cada detetive recebe pistas só no próprio celular. Quem **compartilha** põe a pista à vista de todos. O grupo prende evidências no **mural** da TV e liga uma à outra.
4. **Interrogatório:** o grupo escolhe as perguntas que vai fazer aos suspeitos.
5. **Acusação:** cada um acusa em segredo.
6. **Revelação:** a TV reconstrói o crime e mostra quem acertou.

O jogo não diz quais pistas são importantes. O caso só é resolvido se o grupo conversar, compartilhar e confiar uns nos outros.

## Como fica na tela

Prints de partidas de teste, com dados inventados (não são do caso 1).

**TV: o mural.** O grupo prende evidências e liga uma à outra: mesma pessoa, mesmo lugar, mesmo horário ou "não bate".

![Mural da TV](docs/prints/tv-mural.png)

**TV: o Delegado.** Ele comenta o caso e dá recados ao grupo, com voz.

![Delegado na TV](docs/prints/tv-delegado.png)

**TV: o interrogatório.** O grupo escolhe quais perguntas fazer a cada suspeito.

![Interrogatório na TV](docs/prints/tv-interrogatorio.png)

**Celular: o detetive.** Pistas só suas, o botão de compartilhar, o mural e a acusação em segredo.

![Telas do celular](docs/prints/celular-telas.png)

## Caso disponível

**Caso 1: A Última Frequência.** Numa cidade pequena de serra, o locutor mais querido da rádio é encontrado sem vida no saguão do casarão onde funciona a emissora. Seis suspeitos, seis armas, seis lugares. Suspense sério, sem violência explícita. Pessoas, cidade e rádio são inventadas.

## O que você precisa

| Item | Para quê |
|---|---|
| Um computador ligado na sua rede Wi-Fi | Roda o jogo |
| [Docker](https://www.docker.com/) | Sobe o servidor e o banco |
| Uma TV, ou tela grande, com navegador | Mostra o caso |
| Um celular por detetive, no mesmo Wi-Fi | As ferramentas de cada um |

## Como ligar

```bash
./jogo.sh iniciar   # sobe o jogo e mostra o endereço
./jogo.sh ip        # mostra o endereço de novo
./jogo.sh parar     # desliga (as partidas ficam guardadas)
./jogo.sh backup    # guarda uma cópia das partidas
```

Depois, com o endereço que o comando mostrar (por exemplo `192.168.1.17`):

- **TV:** abra `http://<endereço>:8080/tv/`
- **Celulares:** leiam o QR code da TV, ou abram `http://<endereço>:8080/m/`

Se algum aparelho não abrir, confira se está no mesmo Wi-Fi e se o firewall do computador deixa entrar conexões.

## Para quem quer mexer

| Pasta | O que guarda |
|---|---|
| `apps/tv` | Tela da TV |
| `apps/celular` | Tela do detetive |
| `servidor` | Salas, regras e tempo real |
| `compartilhado` | Tipos e formato dos casos |
| `casos` | Um caso por pasta: roteiro, imagens e áudios |
| `docs` | Regras, plano e relatórios de teste |

- [Regras do jogo](docs/REGRAS.md)
- [Plano do jogo](docs/PLANO.md)
- [Servidor e banco](docs/SERVIDOR-E-BANCO.md)

## Aviso de spoiler

A pasta `casos/` e os arquivos de `docs/` com **SPOILER** no nome revelam a solução dos casos. Quem vai jogar não deve abri-los.

## Situação

Em teste. O caso 1 já roda de ponta a ponta, com voz do Delegado e interrogatório. O nome do jogo ainda é provisório.
