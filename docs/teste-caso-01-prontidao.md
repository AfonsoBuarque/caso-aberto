# Caso 1: partida inteira no servidor e no navegador (GLaDOS, 21/12/2026)

Sem spoiler: só contagens. A solução é lida do `segredo.json` na hora do teste e não é escrita em lugar nenhum. Detalhes com spoiler, se houver, ficam em `casos/caso-01/roteiro/revisao-glados.md`.

## Resultado
O caso 1 **joga do começo ao fim**, com 3, 6 e 8 detetives no teste automático e com 4 (1 humano no navegador + 3 virtuais) numa partida real, sem erro e sem vazar segredo.

Teste: `servidor/teste/glados-caso01-e2e.test.ts` (6 testes, ~3 min, banco `teste_*` próprio; o banco real não é tocado).

| O que foi conferido | Resultado |
|---|---|
| Os 7 capítulos rodam até a acusação (abertura, 5 investigações/visita/aparelho/interrogatório, decisão) | passa com 3, 6 e 8 |
| Pistas por capítulo (comuns acumuladas) | 6, 12, 14, 25, 28, 32 (cap. 7 não traz pista nova) |
| Pistas pessoais por mesa e capítulo | 1 a 3; com 8 detetives, 1 cada; ninguém fica sem pista |
| Textos: vazio, `undefined`, `null`, `{{`, pista de capítulo futuro | 0 achados |
| Visita (cap. 3), prova certa | as 7 lembranças abrem com a prova; a lembrança com erro é corrigida por contestação |
| Visita, tentando às cegas | 3 provas erradas + 2 dicas abrem cada lembrança (versão curta). É a regra "ninguém fica preso" (Zelda confirmou: intenção) |
| Pasta de revisão (3 perguntas) | aparece no cap. 2, aberta no cap. 7, todos registram |
| Acusação + revelação | final `resolvido`; promovidos = 2 por detetive (acusação e pasta) |
| Vazamento (antes da revelação) | texto da revelação, `solucao`, `pistas_falsas`, `aceita`, `abre`, `correcao` e pistas de capítulo futuro: 0 em TV e celulares |
| Guardar na visita, desligar o servidor, subir de novo, outra TV, continuar | mesma vez, mesmas provas tentadas, mesmas pistas; prova repetida segue recusada |
| Maior mensagem de estado | 57 KB (3 a 8 detetives) |

## Queda, volta e destaque (teste automático, 6 detetives)
| O que foi conferido | Resultado |
|---|---|
| Celular cai no cap. 4 | a TV marca a mesa "sem sinal"; ao voltar com o mesmo token as pistas são idênticas e o sinal volta |
| TV cai no cap. 5 | os celulares recebem "TV caiu" (relógio parado); a TV volta, o relógio volta a andar e capítulo e pistas são os mesmos |
| Revelação e destaque da equipe | 6 votantes; cada um vê 5 candidatos (nunca a si mesmo); com todos votando fecha sozinho, 1 mesa destacada |
| Textos (80 evidências, 23 falas, títulos de capítulo) | sem espaço duplo, sem texto cortado, sem caractere quebrado, sem título repetido; título mais longo 27 letras; texto mediano 220, 90% até 525, máximo 879 caracteres; quebras de linha (29 textos) aparecem no celular (`whitespace-pre-line`) |

## Partida no navegador (servidor do código atual, cópia isolada do banco)
Rodei numa instância isolada (servidor do código-fonte atual na porta 3100, banco copiado do backup `./jogo.sh backup`, TV e celular no Vite). **Não usei o servidor docker antigo (porta 3000, build antigo) nem o banco real**, que ficaram intocados. 1 celular de verdade (navegador) + 3 jogadores virtuais por Socket.IO.

| O que foi conferido | Resultado |
|---|---|
| Capítulos 1 a 7 e acusação no celular | tudo avança; diálogo "Terminou este capítulo?" e "Pronto" funcionam |
| Textos longos no celular (pistas de até 879 caracteres) | cabem e rolam, sem estourar a largura |
| Pasta no cap. 2 e "Anexar prova" | lista de provas ok; no cap. 2 só aparece o que o jogador já tem |
| Acusação | 6 suspeitos com foto, 6 armas, 6 lugares, relógio, "Anexar prova"; TV mostra "acusando…" para todos e o mural trava |
| Lacre com pista guardada | diálogo "Pistas guardadas, compartilhar todas agora?" com o aviso de que não concorre à promoção; sem prova anexada também avisa |
| TV depois que um jogador lacra | continua "acusando…" para todos (nenhuma pista de quem foi primeiro) |
| Revelação, fim e destaque | revelação lista os promovidos; celular mostra "Você acertou / marcou" por item; destaque com 4 votantes fecha quando todos votam; "Fim da partida" |
| **Visita, celular cai na vez** | recarregar a página na vez restaura sessão e vez. Com o celular da vez derrubado: a TV continua "na vez" sem "sem sinal" e **não pula sozinha** (≥20 s); os outros ganham "Emperrou? Passar"; 1 voto não passa, 2 votos (mais da metade dos outros presentes) passam a vez; ao religar, estado correto |
| Celulares caem juntos na acusação e voltam (`sala:recuperar`) | cap. acusação e as 12 pistas de cada um de volta |

## Achados
- **C1 (média): as 11 fotos não existem.** Todas as 11 imagens que o caso usa respondem 404 (`/midia/...`). Confirmado no celular: ícone de imagem quebrada nas provas e em "Fotos da cena". Pixel precisa entregar `ft01` a `ft11`.
- **C2 (baixa): sem áudio.** `casos/caso-01/audios` está vazio; as 23 falas do Delegado só aparecem em texto.
- **C3 (aparelho e pasta: CORRIGIDO; interrogatório segue aberto):** o capítulo 4 agora tem aparelho trancado. Teste com 3, 6 e 8 detetives: começa fechado, "Pronto" é recusado (`aparelho_fechado`), senha errada diz não, repetida é recusada, dica cedo é recusada, a certa abre e libera as pistas do capítulo. Pasta com `registro_desde` 6 (Sherlock/Cortana). Ainda aberto: as 18 perguntas do interrogatório estão num campo que o servidor ignora (mecânica ainda não existe). Não testei no navegador a tela do aparelho nem o caminho "3 erradas + dica abre".
- **C4: não é achado.** Visita abre sempre (3 provas erradas + 2 dicas abrem a versão curta): intenção confirmada pela Zelda.
- **C5 (baixa): aspas.** Os 36 textos com citação usam aspas retas (`"`), nenhuma curva.
- **C6 (baixa): suíte do servidor oscila sob carga.** Com a máquina em load 13 a 17, 10 de 54 testes falharam por tempo; os mesmos arquivos passam um a um. Não é bug de jogo.
- **C7: G1 e G2 do destaque estão corrigidos** (eram os mesmos que a Cortana corrigiu). `glados-destaque-e2e.test.ts`: 12 de 12 passam, o teste 10 já sem `.fails`. G1 também confirmado no navegador (TV sem pista de quem lacrou primeiro).
- **C8 (baixa/média): na visita, celular da vez caiu e a TV não avisa nem pula.** A TV da visita (`apps/tv/src/Visita.tsx`) só mostra "na vez"/"dá palpite"; o "sem sinal" existe só nas plaquinhas dos capítulos normais. A saída existe e funciona (voto de passar dos outros). Sugestão (Link): mostrar "sem sinal" na vez também; se quiser, pular sozinho depois de uns 30 s.
- **C9 (média): TV da visita, fala longa estoura a caixa de fala do personagem visitado.** As lembranças têm 238 a 302 caracteres (~3 linhas); a terceira linha passa por baixo das plaquinhas dos jogadores. As respostas curtas cabem. Sugestão (Link): fonte menor, caixa maior ou limite de linhas.
- **C10 (baixa): título de capítulo longo na TV.** Com 18 caracteres o título quebra em 2 linhas e invade o painel do Mural (até 16 cabe em 1 linha). O mais longo do caso 1 é "Os interrogatórios" (18).
- **C11 (média): TV da revelação corta o fim do texto.** O texto final da revelação (1030 caracteres) passa 57 px do fim da caixa (a caixa tem `overflow: hidden`; medi o parágrafo indo até y=1017 e a caixa até y=960, com a tela em 1005). As últimas 2 linhas, onde fica o fecho da história, ficam cortadas. É a tela mais importante do caso. Sugestão (Link): fonte menor/rolagem automática/dividir em dois quadros.
- **Outros (baixa):** o retrato do personagem visitado mostra o selo "imagem provisória"; a TV continua na tela da revelação durante o destaque e depois do fim (o celular já mostra "Fim da partida").

## Ainda não testado
- 189 textos e regras seguem sem leitura humana (aviso do verificador).
- TV caindo no cap. 3 (visita) e celular com a vez caindo na visita no 2º jogador seguido.
- Tela do aparelho (cap. 4) no celular e na TV, e o caminho "3 senhas erradas, dica, 2ª dica abre"; aparelho aberto pelo fim do capítulo.
- Visita: o texto de abertura do cap. 3 mudou (fala D03 virou abertura, sem voz); não reli no navegador.
- Campo `visita.vezSemSinal` da Cortana (C8): só o servidor foi feito; a TV ainda precisa mostrar.
- Fotos reais e áudio (C1, C2).
- Servidor docker antigo (build antigo, porta 3000): a rodada foi no código atual, numa cópia; ele só roda o caso novo depois de reconstruir (`./jogo.sh`).
