# Elenco de vozes do caso 1

Sonic, 21/12/2026. Sem spoiler: as frases de teste foram inventadas e não usam o roteiro. Nenhuma voz imita pessoa real.

**Situação:** amostras prontas, esperando a aprovação do Afonso. Nenhuma fala do caso foi gravada.

Plano da ElevenLabs: Creator, com 149.056 créditos e 30 vagas de voz. O Afonso pediu o orçamento na taxa cheia.

## Quem fala com qual voz

| Personagem | Voz | De onde vem |
|---|---|---|
| Delegado Chefe | Caso Aberto - Delegado Chefe (voz C) | Design de Voz, escolhida pelo Afonso |
| Narradora | Caso Aberto - Narradora | Design de Voz. Mulher, para contrastar com o elenco quase todo masculino |
| Josué, 62 anos | Caso Aberto - Josué | Design de Voz. Mais aguda e macia que o Delegado |
| Téo, 36 anos | Caso Aberto - Téo | Design de Voz |
| Anselmo, 1998 | Caso Aberto - Anselmo (1998) | Design de Voz, com filtro de rádio AM |
| Breno | Jairo Moraes | Biblioteca |
| Caio | Neto - Mature | Biblioteca |
| Ivone | Sara - Didactic & Reliable | Biblioteca |
| Lívia | Raquel | Biblioteca |
| Norma | Ester - Natural & engaging | Biblioteca |
| Raul | Francisco Goulart | Biblioteca |
| Adauto, porteiro de hoje | Davi - Friendly, Warm | Biblioteca |
| Ouvinte | Manoel Lopes | Biblioteca |
| Alto-falante | Fernanda - Formal, Polite | Biblioteca, com filtro de caixa de som |

- Caio, Raul e Lívia usam a mesma voz no interrogatório e nos áudios.
- Mesmas configurações em todas: `eleven_v4`, estabilidade 0,5, similaridade 0,75.
- Volume igual em todas: −16 LUFS, pico −1 dB.
- Uma transcrição automática confirmou o texto e o português de todas as 14 amostras.

## Amostras

Em `audio/amostras/elenco/`: um arquivo por personagem e `elenco-caso-01.mp3`, com todas em sequência, na ordem da tabela.

## Custo desta etapa

| Item | Créditos |
|---|---|
| Design de Voz, 4 vozes com 3 opções cada | 523 |
| 13 amostras com o `eleven_v4` | 450 |
| Outros débitos da conta no período | 145 |
| **Total** | **1.118** |

O saldo foi de 149.056 para 147.938. As vozes salvas foram de 5 para 9, de 30.

A taxa continuou em cerca de 0,44 crédito por caractere no plano novo. As 98 falas que o jogo usa (14.429 caracteres, sem a D03 do Delegado) devem custar de cerca de 6.350 a 14.429 créditos, conforme a taxa.

## Gravação do caso 1 (21/12/2026)

O Afonso aprovou o elenco e liberou os créditos. A Zelda pôs o teto de 20.000 créditos nesta gravação.

- **Texto:** conferido com `casos/caso-01/jogo/caso.json` e `jogo/segredo.json`. As 99 falas do roteiro aparecem iguais lá.
- **Gravadas: 98 falas**, com 14.292 caracteres, nos arquivos `casos/caso-01/audios/c01-*.mp3`. As 18 respostas do interrogatório (`c01-Q*`) foram gravadas em 22/12/2026, depois que o Sherlock fechou o texto.
- **Não gravada:** a D03, que virou texto de abertura do capítulo 3, sem voz.
- **Ajustes:** `eleven_v4`, estabilidade 0,5, similaridade 0,75 e a mesma semente em todas, sem tags de emoção. Volume a −16 LUFS e pico máximo de −1 dB.
  - A única exceção de volume é `c01-visita-6`, que ficou em −18 LUFS: a fala é muito curta e o pico limitou o ganho.
- **Filtros:**
  - Ligação de telefone fixo: ouvinte e caixa postal.
  - Celular: mensagens de voz.
  - Rádio de hoje: Caio no ar.
  - Rádio AM de 1998: cassete de Anselmo, com uma versão "longe do microfone".
  - Caixa de som: o alto-falante.
  - O resto ficou limpo.

| | Créditos usados na conta | Saldo |
|---|---|---|
| Antes | 1.118 | 147.938 |
| Depois da gravação | 5.927 | 143.129 |
| Depois de regravar 2 falas | 5.991 | 143.065 |
| Depois do interrogatório (18 falas + 1 regravação), 22/12 | 7.543 | 141.513 |
| **Gasto total** | **6.425** | Cerca de 0,44 crédito por caractere |

**Transcrição automática** (Whisper, um programa que transcreve áudio) das 98 falas, em `casos/caso-01/audios/transcricao-automatica.tsv`. Duas falas trocaram uma palavra ("duas" saiu como "duras" em `c01-M07-3`; "cortei" saiu como "portei" em `c01-P07-1`). Elas foram regravadas com outra semente e agora batem com o texto. As outras diferenças são de escrita: número por extenso, "Téo" escrito "Theo", "para" falado "pra". Os horários com h são falados como "23 horas e 55 minutos", e "0h05" como "zero hora e cinco minutos".

No interrogatório, a `c01-Q06` trocou "A Dirce achou" por "A Dir se achou" e foi regravada com outra semente; agora bate. As outras 17 só diferem na escrita dos números.

Para ouvir em sequência: `OpenBot/Shared/caso-aberto/caso-01-todas-as-falas-SPOILER.mp3`, com 18 min 41 s (98 falas).
