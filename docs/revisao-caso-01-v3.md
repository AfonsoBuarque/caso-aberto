# Revisão de QA do Caso 1 (7 capítulos, regras v3)

> **AVISO DE SPOILER:** este relatório contém a solução do caso 1, o raciocínio às cegas e trechos de arquivos internos (`solucao.md`, `linha-do-tempo.md`, `revelacao-outras-pistas.md`, `delegado.md`, `pistas.json`). **Quem vai jogar não deve abrir.**

Data: 21/12/2026 · Revisora: GLaDOS · Referência: [REGRAS-v3-proposta.md](REGRAS-v3-proposta.md) e [DELEGADO-CHEFE.md](DELEGADO-CHEFE.md).
Nenhum arquivo do caso foi alterado; não houve geração de voz/imagem, gasto, commit ou push.

**Resumo executivo:** o caso 1 reescrito em 7 capítulos é sólido, envolvente e **resolvível às cegas** nos dois objetivos. A conta de combinações mínimas do Sherlock confere em todos os tamanhos de grupo (3 a 8). Foram encontrados **4 problemas graves**, **7 médios** e **9 leves** — a maioria fácil de corrigir antes de gravar voz ou montar o protótipo.

---

## 1. Resolução às cegas (feita antes de abrir a solução)

Usando apenas [material-do-jogador.md](../casos/caso-01/roteiro/material-do-jogador.md) e [REGRAS-v3-proposta.md](REGRAS-v3-proposta.md):

- **Quem (2026):** **S1 · Breno Salgueiro** (único sem álibi entre 22h28 e 22h42; mentiu em `Q07` dizendo ter aberto a cabine às 22h20, quando `P04` mostra 22h57; cortou o sinal da repetidora às 21h58 a partir da rádio; recebeu os volumes da nota `P10`).
- **Objeto (2026):** **A5 · Sino de mesa** (bronze sem pintura, em cúpula, sem quinas/dentes/borda fina; `E04` + `P05` eliminam todos os outros; estava na maleta às 20h56 em `E12` e sumiu dela em `E09`).
- **Lugar (2026):** **L2 · Discoteca** (piso de carpete antigo em `P17`, chave acessível no quadro em `E13`/`Q08`; os outros cinco são descartados por piso, câmera, tranca ou chuva).
- **Hora (2026):** episódio gravado entre 20h04 e 20h54 (`P03`) e desmentido pela chuva (`E14` + `E07`). Golpe entre **22h28 e 22h31** (`P19`, com `E16` às 22h19 e `E03` às 22h14). Corpo movido ao saguão entre **22h39 e 22h42** (`P08`).
- **Comparação com `solucao.md`:** **bateu em todos os itens** (S1, A5, L2 e horários).

### As 3 perguntas do pedido de revisão (às cegas)

| Pergunta | Resposta às cegas | Observação |
|---|---|---|
| **1. A hora** (Anselmo não morreu após 23h50) | `E29` (comum: laudo original dizia 22h–23h). Reforço: `E31` + `E22`/`E21` (gravação antes do jogo das 20h30/trem das 20h10), `P48` (temporizador 23h) e `P30` (relógio parado às 22h16). | `E20`/`P37` (álibi de Josué até 23h10) não bastam sozinhos para provar a hora da morte. |
| **2. A digital** (não prova o crime) | `E23` (comum: escala semanal de Josué) e `E29` (comum: pedestal não deixa aquela marca), mais `P31` (foto das 17h05). | `E19` sozinho aponta *contra* Josué; só ajuda quando cruzado com `E29`. |
| **3. A mesma pessoa** (detalhe igual nas duas noites) | `E09` + `E30` (rádio aceso fora de estação nas duas noites, foto de 1998 inédita) e `P29` + `E32` (óculos dobrados com lente partida no bolso). | Mais de um caminho válido; `E09` + `E30` é o único 100% comum. |

### Onde houve dúvida ou travamento na leitura às cegas

1. **Por que Téo estava na discoteca (`L2`)?** Nenhuma pista diz diretamente; deduz-se por `E15` ("Só falta a fita"), `E12` foto 2 (falta a fita 14) e `E13` ("A fita 14 está na casa"). Aceitável, mas sutil.
2. **Qual era o segredo de Josué em `M07`?** `E15` não descreve o que Josué contou; precisa-se deduzir que é o rádio (`E30`), pois os óculos estavam dentro do bolso (`P29`) e não no saguão.
3. **Na pergunta 3 da revisão**, tanto o rádio (`E30`/`E09`) quanto os óculos (`P29`/`E32`) quanto a marca curva (`E29`/`E04`) batem entre as duas noites.
4. **Dúvida física:** o carrinho de metal fica "embaixo da escada" (`E09`), mas o sensor do saguão (`P08`) acendeu uma única vez (22h39–22h42). Tudo coube numa única janela de 3 min (apertado, mas possível).

### Evidências sem uso em regras lógicas (33 de 80)

Segundo `pistas.json` (verificado por script):

- **Comuns fora de `regras`/`revisao`/`visita` (11):** `E01`, `E06`, `E08`, `E10`, `E12`, `E13`, `E15`, `E17`, `E26`, `E27`, `E28` (dão contexto, motivo, acesso, pista falsa e o caminho do celular).
- **Pessoais fora de `regras`/`revisao`/`visita` (22):** `P01`, `P04`, `P10`, `P16`, `P18`, `P23`, `P25`, `P26`, `P27`, `P28`, `P32`, `P34`, `P35`, `P36`, `P38`, `P39`, `P40`, `P41`, `P42`, `P44`, `P45`, `P47` (nota: `P04` é usada em `desmente` de `Q07`; `P33` abre `M01` na visita).
- **Observação:** as 33 incluem pistas falsas e ambientação; isso é saudável. Só `P25` e `P44` ficaram sem explicação concreta na tela pós-jogo (ver **C10**).

---

## 2. Achados detalhados

### Graves (4)

| ID | Problema | Onde | Exemplo | Correção sugerida |
|---|---|---|---|---|
| **C1** | **Contradição na narração final:** Breno ouve a gravação antes e, mesmo assim, liga o rádio para ouvir o próprio nome | `solucao.md` (linhas 55 e 57) | Linha 55: *"Breno já tinha ouvido a gravação: o nome só sairia na segunda"*. Linha 57: *"Às onze, religado o sinal, ligou o rádio para ouvir o próprio nome. E ouviu que o nome não seria dito."* Contraria também `revelacao-outras-pistas.md` e o ajuste em `nova-premissa-SPOILER.md`. | Reescrever a linha 57 para coerência (ex.: ele religa o sinal às 22h59 para sustentar o álibi da repetidora e liga às 23h55 para a portaria registrar que estava lá; a ironia do nome fica só em 1998). |
| **C2** | **Horário errado na linha do tempo (20h58 vs 21h58)** | `linha-do-tempo.md` (linha 40) | `20h58 \| A gravação entra na programação... Breno ouve. Corta o sinal da repetidora...` Em `E05` e `P04`, o sinal foi cortado às **21h58**. | Separar em duas linhas: `20h58` (entra na programação, Breno ouve) e `21h58` (corta o sinal da repetidora). |
| **C3** | **Pasta de revisão aceita provas incompletas e fecha 3/3 no capítulo 2** | `pistas.json` (`revisao.perguntas`) e `casos/verificador/logica.mjs:620` | `hora` aceita `E21` (jornal) ou `E22` (tabela de trem) **sozinhos**; `digital` aceita **`E19` sozinho** (o laudo que condenou Josué!); `mesma` aceita `E09` sozinho (só 2026). Com as comuns até o cap. 2 (`E21`/`E22`, `E23`/`E19`, `E09`), já se tira 3/3 antes da visita e do cap. 6 — contradizendo `mapa-de-pistas.md` (*"Nada disso fecha antes do capítulo 6, menos o lugar"*). | Exigir pares onde o raciocínio depende de duas peças (`[E31, E21]`, `[E31, E22]`, `[E19, E29]`, `[E09, E30]`, `[P29, E32]`, `[P30, GRAVADO98]`) ou só aceitar na lista `aceita` evidências que sustentam a resposta sozinhas (`E29` para hora; `E23`/`P31` para digital; `E30`/`E32` somente se a contraparte estiver no Arquivo). Atualizar `testeRevisao`. |
| **C4** | **Visita a Josué rejeita as duas provas mais literais para `M02` e `M03`** | `pistas.json` (`visita.lembrancas`) | `M02` (*"uma coisa fria e pesada nos braços. Só não sei dizer que dia foi"*) só aceita `E23` e **recusa `P31`** (foto de 14/08/98 às 17h05 com Josué carregando o pedestal nos braços!). `M03` (*"Anselmo levantou a voz... O motivo me escapa"*) só aceita `E18` e **recusa `P32`** (a advertência sobre o portão aberto!). | Incluir `P31` em `M02.abre` e `P32` em `M03.abre` (mantendo as comuns `E23` e `E18` como primeira dica). Conferir depois a proporção da regra de 15 pp da visita (`E18`/`P32` não estão em `regras`, `P31` está: 7/11 = 63,6%, diferença +8,6 pp sobre 55%, ainda dentro da regra!). |

### Médios (7)

| ID | Problema | Onde | Exemplo | Correção sugerida |
|---|---|---|---|---|
| **C5** | **Arma `A5` já fecha para um jogador humano no capítulo 1** | `material-do-jogador.md` (`E04`, `P14`, `P21`) vs `pistas.json` | `E04` diz morte entre **22h e 0h**; `P21` diz que `A4` esteve trancado das **21h58 às 0h40** (cobre 22h–0h inteiro!). Com `E04` + `P14` + `P21`, o grupo risca A1, A2, A3, A4 e A6 já no cap. 1. O verificador não pega porque `pistas.json` exige artificialmente `HORA` (cap. 6) em `A4`. | Se o objetivo é segurar a arma até o cap. 6, mudar `P21` para não cobrir 22h–0h (ex.: trancada às 22h05 ou aberta às 23h50) ou mudar `E04` para janela mais larga; se for aceitável fechar no cap. 1, ajustar a afirmação em `mapa-de-pistas.md`. |
| **C6** | **`revelacao-outras-pistas.md` contradiz `E09` sobre o chão molhado** | `revelacao-outras-pistas.md` (linha 50) vs `E09` foto 4 | Revelação: *"A foto foi tirada antes de qualquer outra pessoa passar por ali."* `E09`: *"pegadas misturadas, sem valor para identificar ninguém."* | Dizer que Breno passou mais de uma vez (entrada, ida à oficina, saída), ou que o saguão/corredor já tinha pegadas misturadas com a água das botas dele antes da perícia. |
| **C7** | **`revelacao-outras-pistas.md` confunde quem estava seco em `E04`** | `revelacao-outras-pistas.md` (linha 46) | `E04 \| A roupa seca. Breno chegou pela chuva, mas deixou a capa e as botas na oficina...` Na pista `E04`, a roupa/cabelo/sapatos secos são **de Téo**, provando que ele não foi atacado no terraço. | Corrigir o texto para separar as duas coisas: `E04` prova que Téo não apanhou na chuva (`L6`); Breno tirou capa e botas na oficina para não molhar Téo ao encontrá-lo. |
| **C8** | **Delegado no cap. 6: 3/3 `ajuda`, perguntas sobre suspeitos descartáveis e pista técnica** | `delegado.md` (`D20`–`D22`) e `logica.mjs:540` | No cap. 6, `D20` (`P05`), `D21` (`P08`) e `D22` (`P19`) são **100% `ajuda`** (zero `falsa`/`inútil`). Passa no verificador porque `P04` (usada só em `desmente`) entra na conta como útil (11/12 = 91,7%); sem `P04`, daria 10/12 = 83,3% (**+16,7 pp**, acima do limite de 15 pp). Além disso, quando `P08`/`P19` entram, S2–S6 já podem estar eliminados — então `D21` (Caio/Norma) e `D22` (Ivone/Lívia) perguntam por descartáveis. E `D20` (*"Breno ou Raul trabalham com isso?"*, sobre partículas de metal) pende para o chefe técnico. Além disso, todas as `inútil` (`E12`, `E10`, `E26`) são comuns e todas as `falsa` (`P25`, `P35`) são pessoais. | Trocar uma fala do cap. 6 por `P18` (`falsa`), suavizar `D20` (ex.: não perguntar "trabalham com isso?" sobre metal) e misturar ao menos uma `inútil` pessoal ou `falsa` comum para não criar padrão. |
| **C9** | **`M07` rejeita `P38` e `E15` omite o detalhe do saguão** | `pistas.json` (`M07`) e `material-do-jogador.md` (`E15`) | Na visita (cap. 3), `P38` é a carta de Josué convidando Téo (*"Pode vir"*), mas só `E24` abre `M07` (*"Contei uma vez só, faz pouco tempo"*). No cap. 4, `E15` não diz *o quê* Josué contou, exigindo inferência indireta até `E30`. | Adicionar `P38` em `M07.abre` (mantendo `E24` como comum/dica). Em `E15`, deixar opcionalmente uma pista sutil (ex.: *"falou do balcão"*), sem entregar "rádio". |
| **C10** | **Pistas misteriosas sem desfecho na tela "E as outras pistas?"** | `revelacao-outras-pistas.md` (`P25`, `P44`) | `P25` (coroa de flores: *"Alguém da casa pediu... Pesar não é prova"*) e `P44` (depósitos mensais desde 2001: *"Quem mandava não assinou"*) terminam sem dizer quem foi. | Definir e informar o autor na revelação (ex.: Dirce, Norma ou Ivone — ou assumir explicitamente que são ações anônimas de alguém com culpa/carinho, fechando a curiosidade). |
| **C11** | **Distribuição desigual com 6 jogadores** | `distribuicao.json` | Com 6 pessoas, a cadeira 1 recebe **6** pessoais e as cadeiras 4, 5 e 6 recebem **9** (+50%). Nos outros tamanhos, a diferença máxima é de 2 pistas (3p: 15–17; 4p: 12; 5p: 8–11; 7p: 6–8; 8p: 6). | Opcional: ajustar `distribuir.mjs` para deixar 6 jogadores em **8–8–8–8–8–8** (48 ÷ 6 = 8 exato!). |

### Leves (9)

| ID | Problema | Onde | Correção sugerida |
|---|---|---|---|
| **C12** | **Dica editorial em `E27` item 3:** só na linha de Breno aparece *"Ainda não chovia."* após a capa de chuva; em Lívia e Ivone não há comentário. | `material-do-jogador.md` (`E27`) | Manter neutro (*"com uma capa de chuva no banco"*) — quem cruzar com `E07` descobre sozinho. |
| **C13** | **Detalhe sem lastro na revelação:** *"escondeu o sino atrás dos livros dali"*, mas nenhuma evidência menciona livros na redação ou o sino achado. | `revelacao-outras-pistas.md` (`E12, E09`) | Citar uma estante/livros na foto `E09` da redação ou deixar a frase mais sóbria (*"escondeu o sino na redação"*). |
| **C14** | **Janela apertada do carrinho no saguão:** o carrinho fica *"embaixo da escada"* (`E09` foto 3), que termina no saguão, mas o sensor `P08` acendeu só uma vez (22h39–22h42). | `material-do-jogador.md` (`E09`, `P08`) | Colocar o carrinho no corredor do térreo ou mencionar na revelação que ele pegou o carrinho e voltou dentro dos 3 min. |
| **C15** | **Texto telegráfico e telefone da oficina:** `linha-do-tempo.md:46` diz *"levou 14."* sem *"minutos"*. `solucao.md` e `revelacao-outras-pistas.md` falam em telefone *"da oficina"*, mas nenhuma pista confirma um aparelho ali (só `E02` e `P28`). | `linha-do-tempo.md`, `solucao.md`, `revelacao-outras-pistas.md` | Escrever *"levou 14 minutos"* e citar um ramal na oficina (ex.: em `E09` foto 5). |
| **C16** | **Fórmula repetitiva e frases artificiais no Delegado:** todas as `D01`–`D07` começam com *"Este/Esta/Estas ... saiu/saíram..."* (*"Esta visita saiu do pedido"*, *"Esta hora saiu do relógio da sala"*). `D01` diz *"os dois nomes"* (soa como dois culpados). `D15` (`E12`) pergunta *"Caio ou Ivone aparecem em alguma?"* quando ninguém aparece nas fotos. `D12` (`P30`) e `D22` (`P19`) soam forçadas (*"usavam um igual?"*, *"usam uma dessas?"*). | `delegado.md` | Variar a abertura de `D01`–`D07`, trocar *"os dois nomes"* em `D01` por *"as duas respostas"* e ajustar as perguntas de `D12`, `D15` e `D22`. |
| **C17** | **Descompasso com `docs/DELEGADO-CHEFE.md`:** o guia ainda cita 16 falas (4 fixas + 12, 4 por rodada) e acusação de 5–8 s, mas o caso 1 usa 22 falas (7 fixas + 15, 3 por cap.) e `D07` tem 33 palavras (~12–13 s). | `docs/DELEGADO-CHEFE.md` e `delegado.md` | Atualizar o guia para casos com capítulos v3 (e encurtar `D07` se quiser manter 5–8 s). |
| **C18** | **Etiquetas de formato sem acento:** `transcricao` (`E14`, `P40`), `ligacoes` (`E03`), `video` (`E27`, `E28`, `P11`, `P15`, `P43`, `P46`, `P47`), `audio` (`E31`, `P07`, `P24`). | `material-do-jogador.md` | Se aparecerem na tela, acentuar (`transcrição`, `ligações`, `vídeo`, `áudio`). |
| **C19** | **Ponta solta em `Q01`:** Caio diz que Téo pediu para ele ler um trecho do final, sem eco em `E14` nem na revelação. | `material-do-jogador.md` (`Q01`) | Explicar em 1 frase na revelação (ex.: Téo acabou desistindo para manter em segredo) ou suavizar `Q01`. |
| **C20** | **Terminologia do mínimo:** os números `12, 24, 24, 36, 30, 30` são **combinações restantes (de 216)**, não pistas por jogador. | `mapa-de-pistas.md` / comunicado | Chamar sempre de *"mínimo de combinações restantes, sozinho e sem perguntas"*. |

---

## 3. Conferência da visita a Josué e do Delegado Chefe

### Visita a Josué (regras v3, seção 2)
- **Entrega o culpado?** **Não.** Josué nunca aponta ninguém nem cita detalhes que identifiquem Breno sozinho.
- **É a única fonte de alguma conclusão?** **Não.** Cada fato de 1998 (`MORTE98`, `DIGITAL`, `MESMA`, `ALIBI`, `GRAVADO98`, `PRESO`) tem pelo menos 2 caminhos independentes em `pistas.json`.
- **Proporção de provas que abrem lembranças:** 6 de 9 (66,7%) usam-se em `regras`, contra 44 de 80 (55,0%) no total (**+11,7 pp**, dentro do limite de 15 pp).
- **Lembranças com peso vs cor:** 4 pesam (`M02`, `M04`, `M06`, `M07`) e 3 são cor (`M01`, `M03`, `M05`). Boa mistura.
- **Calendário de 1998 e 2026:** conferido em Python — todas as datas de dia da semana batem nos dois anos (14/08/1998 e 14/08/2026 são sexta-feira; 10/08 segunda; 11/08 terça; 17/08 segunda; etc.).
- **Problemas reais:** **C4** (`P31` não abre `M02`, `P32` não abre `M03`) e **C9** (`P38` não abre `M07`).

### Delegado Chefe (`delegado.md`)
- **Contagem de palavras:** conferida em Python em todas as 22 falas (`D01`–`D22`); todas batem com a tabela e ficam entre 25 e 40 palavras.
- **Média de palavras por tipo:** `ajuda` = 25,7 (10 falas), `falsa` = 25,0 (2 falas), `inútil` = 25,7 (3 falas). Uniforme.
- **Equilíbrio de suspeitos citados:** exato (**5 menções para cada um** dos 6 suspeitos).
- **Total de caracteres de voz do Delegado:** 3.490 caracteres (dentro do teto de 300 s × 14 = 4.200).
- **Proporção de `ajuda` por capítulo:**
  - Cap. 1: 2/3 (66,7%) vs 9/14 (64,3%) -> +2,4 pp ✓
  - Cap. 2: 2/3 (66,7%) vs 8/14 (57,1%) -> +9,5 pp ✓
  - Cap. 4: 1/3 (33,3%) vs 7/19 (36,8%) -> -3,5 pp ✓
  - Cap. 5: 2/3 (66,7%) vs 7/11 (63,6%) -> +3,0 pp ✓
  - Cap. 6: **3/3 (100,0%)** vs 10/12 em `regras` (83,3%) -> **+16,7 pp** (passou no verificador por contar `P04` de `desmente`: 11/12 = 91,7%) — ver **C8**.

---

## 4. Conferência independente do mínimo por jogador

Recomputado em Python direto de `pistas.json` + `distribuicao.json` (sem depender de `medir.mjs`):

| Jogadores | Mín. combinações (Sherlock) | Mín. conferido | Por cadeira (de 216) | Pessoais por cadeira (mais 32 comuns) |
|---|---|---|---|---|
| **3** | 12 | **12** ✓ | 12, 12, 18 | 17, 15, 16 |
| **4** | 24 | **24** ✓ | 30, 36, 24, 36 | 12, 12, 12, 12 |
| **5** | 24 | **24** ✓ | 30, 108, 24, 27, 36 | 10, 11, 8, 9, 10 |
| **6** | 36 | **36** ✓ | 108, 48, 48, 36, 72, 36 | 6, 7, 8, 9, 9, 9 *(ver C11)* |
| **7** | 30 | **30** ✓ | 48, 108, 30, 108, 32, 36, 108 | 7, 6, 7, 8, 7, 7, 6 |
| **8** | 30 | **30** ✓ | 108, 108, 36, 108, 36, 30, 32, 108 | 6, 6, 6, 6, 6, 6, 6, 6 |

- **Duplicatas ou faltas em `distribuicao.json`:** nenhuma (0 duplicatas, todas as 48 `P` presentes em todos os grupos).
- **Esconder 1 mão inteira (3 a 8 jogadores):** em todos os cenários o restante ainda fecha **1 combinação única** e desmente `Q07` (inclusive em 3 jogadores sem a cadeira 1, onde `P04` falta, pois os outros 5 suspeitos caem).
- **Duas cadeiras juntas em 3 jogadores:** qualquer dupla já fecha **1 combinação única** (aceitável nas regras v3 cooperativas).
- **Eliminação por capítulo (todas as pistas até o cap. k):** fim do cap. 1–4 = 24 combos (`S1–S6`, `A4/A5`, `L2/L3`); fim do cap. 5 = 12 combos (`S1–S6`, `A4/A5`, `L2`); fim do cap. 6 = 1 combo (`S1`, `A5`, `L2`). *Obs.: ver **C5** para o comportamento humano no cap. 1.*

---

## 5. O que foi conferido vs o que não foi testado

- **Conferido:** resolução às cegas, comparação com `solucao.md`/`linha-do-tempo.md`/`mapa-de-pistas.md`/`revelacao-outras-pistas.md`, leitura integral de `material-do-jogador.md` e `delegado.md`, auditoria de `pistas.json`, `distribuicao.json` e regras de `logica.mjs`, execução de `verificar.mjs` (`RESULTADO: OK`, com aviso de 189 itens lidos só por agente) e `medir.mjs`, mais scripts independentes de datas, contagens, combinações e proporções.
- **Não testado:** leitura por uma pessoa humana que não conhece o caso, ritmo real de capítulos com grupo, usabilidade da visita na TV e no celular, vozes/áudios e imagens finais, servidor e reconexão.
