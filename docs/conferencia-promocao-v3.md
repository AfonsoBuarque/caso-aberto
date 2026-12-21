# Conferência final da promoção (6 travas + janela de 12 s)

GLaDOS, 21/12/2026. Conferência curta da seção 4 de [REGRAS-v3-proposta.md](REGRAS-v3-proposta.md) e da decisão 14 de [PLANO.md](PLANO.md), sem spoiler. Nenhuma regra foi alterada; sem commit.

**Resumo:** a maioria das brechas P1 a P10 foi fechada bem. Sobraram **2 contradições internas** (trava 2 e trava 5), **2 lacunas médias** (janela de 12 s na 2ª chance; cuidador/evidência válida) e **3 frases antigas** fora da seção 4.

## 1. Status das brechas P1 a P10

| Brecha | Status | Observação |
|---|---|---|
| **P1** (metralhadora na pasta) | Parcial | Trava 2 fecha o chute de 1 pergunta, mas tem contradição interna (ver item 2 abaixo) e não cita **prova completa**. |
| **P2** (esconder pista) | Fechada | Trava 3 desqualifica quem tem pista pessoal guardada. |
| **P3** (corrida do "Lacrar") | Parcial | Travas 4 e 5 fecham quase tudo; falta dizer se a evidência anexada precisa **sustentar** a acusação (não valer qualquer foto). |
| **P4** (TV vs individual) | Fechada | Trava 1 separa pasta coletiva e registro secreto. |
| **P5** (mão pessoal) | Fechada | Trava 5 segura o registro até o "Pronto" de todos. |
| **P6** (Wi-Fi/velocidade) | Fechada | Janela de 12 s resolve atraso de aparelho/rede. |
| **P7** (pensar em voz alta) | Mitigada | A janela de 12 s protege quem explica em voz alta (risco residual aceito pela opção B). |
| **P8** (cuidador com duas mãos) | Parcial | Trava 3 fala só em "pista pessoal guardada"; não cita explicitamente as pistas **do ausente** que o cuidador segura. |
| **P9** (trocar / 2ª chance) | Parcial | Trava 6 fecha acusação definitiva e saída com acerto, mas não diz como a **janela de 12 s** funciona na 2ª chance. |
| **P10** (trava por tempo) | Fechada | Não usa bloqueio de tempo para o grupo. |

## 2. Contradições e lacunas no texto final

1. **Trava 2: "duas de três" vs "um erro tira a chance" (média).** Se **um único erro** na pasta já tira a chance de promoção, na prática o jogador precisa acertar **3 de 3**, e não 2 de 3 (senão poderia errar 1 e seguir elegível). Escolher uma redação só: *"só concorre quem acerta 2 de 3; errar uma pergunta não desclassifica, mas errar duas sim"* **ou** *"3 de 3 sem erro"*. Aproveitar para explicitar que peça isolada de raciocínio duplo não conta.
2. **Trava 5: "compartilhamento automático" contradiz a seção 1 (média).** A seção 1 diz *"Nada é automático"* e *"O celular pergunta quando a pessoa toca em 'Pronto'. Ela pode compartilhar ou guardar."* A trava 5 fala em *"compartilhamento automático do fim do capítulo"*. Trocar por *"depois que todos responderam ao aviso de compartilhar no fim do capítulo"*.
3. **Trava 3 + trava 5: quem guardou pista não trava os outros? (leve).** Está claro que quem guardou não concorre; vale confirmar em uma frase que **o registro abre mesmo assim** para quem compartilhou tudo (para ninguém travar a sala guardando uma pista).
4. **Janela de 12 s na 2ª chance (média).** A trava 6 diz *"vale quem acertou primeiro em qualquer rodada válida"*. Se alguém acertou na 1ª tentativa (janela fechou lá), a 2ª tentativa não abre outra janela; se ninguém acertou na 1ª, a janela abre no 1º acerto da 2ª. Explicitar em uma frase.
5. **Trava 4: evidência válida (leve).** Escrever *"evidência que sustente a acusação"* (no arquivo do caso), senão qualquer anexo aleatório libera a corrida em menos de 1 s.
6. **Trava 3: cuidador (leve).** Acrescentar *"(sua ou de ausente que você cuida)"*.

## 3. Frases antigas encontradas em `docs/`

| Arquivo e linha | Texto antigo | Ajuste sugerido |
|---|---|---|
| `docs/caso-01-nova-premissa.md:91` | *"É promovido cada detetive que acertar suspeito, arma e lugar do crime de 2026. Podem ser vários."* | Atualizar para remeter às regras v3 (promoção por primeiro registro + janela de 12 s, nos dois objetivos, e destaque da equipe). |
| `docs/PLANO.md:191` (decisão 10) | *"Quem conseguir resolver ganha uma promoção. Detalhes na próxima versão das regras."* | Acrescentar *"(detalhado na decisão 14)"*. |
| `docs/REGRAS-v3-proposta.md:5` | *"...quem registrar primeiro a prova certa ganha uma promoção."* | Citar rapidamente a janela de 12 s (e o destaque da equipe, se virar definitivo). |
| `docs/REGRAS-v3-proposta.md:128` | *"Se a acusação em segredo continua divertida sem competição."* | Rever o "sem competição" (agora há disputa leve com janela de 12 s e voto de destaque). |

*Verificado:* *"não há primeiro lugar"* e *"acertou tudo"* **não** sobraram em `REGRAS-v3-proposta.md` nem em `PLANO.md`. (`acertou_tudo` aparece só em `SERVIDOR-E-BANCO.md:249`, esquema antigo da v2, e `REGRAS-v2-proposta.md` é histórico.)
