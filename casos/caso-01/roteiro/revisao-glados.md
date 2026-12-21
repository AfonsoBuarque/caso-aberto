# Revisão da GLaDOS: roteiro do caso 1

> **SPOILER. ESTE ARQUIVO REVELA O CASO INTEIRO. Afonso e quem for jogar: não leiam.**

.

.

.

.

.

.

.

.

.

.

## Parte 1. Resposta às cegas

Escrita depois de ler só `material-do-jogador.md`, sem usar as perguntas Q01 a Q18. Nenhum outro arquivo do roteiro foi aberto antes. Esta parte não foi mudada depois.

**Resposta:** S1, A5, L2.
**Confiança:** suspeito 95%, objeto 97%, lugar 97%.

### Raciocínio

1. **Hora.** A fala das 23h (E14) descreve noite seca e estrelas, mas chove desde 22h05 (E07, E05). Era gravação. P03 confirma. A voz das 22h19 (E16) prova que ele estava vivo a essa hora. P19 fecha o golpe entre 22h28 e 22h31. P08 mostra o corpo chegando ao saguão das 22h41 às 22h44.
2. **Suspeito.** S2 está no ar (E05, P13). S3 discursa (P06, P20). S4 está na pousada (P09, P24). S5 está na rodoviária (P12, P15). S6 está no pronto-socorro (P07, P22). S1 disse às 22h05 que ia ao morro, a 12 minutos (E08, E11), mas só abriu a cabine às 22h57 (P04) e religou às 22h59 (E05). Alguém ligou do ramal da oficina às 22h14 (E03). Saindo às 22h45, depois da luz do saguão, ele chega às 22h57.
3. **Objeto.** Superfície lisa e abaulada (E04) tira A1, A3 e A6. Metal sem tinta nem pó (P05) tira A2, A3 e A4. Outro caminho: A2 estava fora (P14) e A4 estava trancado (P21). O sino estava na maleta às 20h56 (E12) e sumiu dela na cena (E09).
4. **Lugar.** Fibras de carpete da hora da queda (P17) deixam L2 e L3. L3 estava no ar (E05, P13), e o carrinho só anda no térreo (E09). Outro caminho: L1 trancada (P21), L4 sem registro (P11), L5 sem abertura (P02), L6 sob chuva com o corpo seco (E04, E07).
5. **Motivo.** S1 assinou o recebimento da entrega (P10), e as caixas estavam na unidade móvel (E12, E08).

### O que ainda parece possível

- **Sem P19 e sem P08**, um leitor pode pôr a morte depois das 22h46. Aí S2 volta a caber, com L3 junto.
- **Só com as comuns**, S3, S4, S5 e S6 não têm álibi; restam A2, A4 e A5; e restam L1, L2, L4 e L5. Mesmo assim, E05 com E08 e E11 já aponta S1, por palpite.
- Nenhuma outra combinação completa resiste ao conjunto inteiro.

## Parte 2. Um jogador escondendo e um jogador sozinho

Escrita antes de abrir `solucao.md`, `mapa-de-pistas.md`, `linha-do-tempo.md` e `pistas.json`. Usa só o texto e `distribuicao.md`.

**Um jogador escondendo tudo:** o texto ainda basta em todos os grupos de 3 a 8, seja quem for. Em 3 e em 8 conferi cadeira por cadeira.

| Grupo | Ponto mais frágil | Caminho que sobra |
|---|---|---|
| 3 | Cadeira 1 esconde P05, P08, P17 | P14 + P21 no objeto; P21 + P11 + P02 no lugar; P19 na hora |
| 3 | Cadeira 3 esconde P19, P06, P09, P21, P02 | P08 na hora; P20 e P24 nos álibis; P05 e P17 no resto |
| 8 | Cadeira 3 esconde P17 | P21 + P11 + P02, em três cadeiras diferentes |
| 8 | Cadeira 5 esconde P19 | P08, com a cadeira 2 |

Tudo depende da hora: sem P19 e sem P08 ao mesmo tempo, os cinco álibis caem juntos. Elas nunca estão na mesma cadeira.

**Dupla escondendo:** com 3 e 4 jogadores, qualquer dupla torna o caso insolúvel por exclusão. Com 8, 19 das 28 duplas ainda deixam solução.

**Um jogador sozinho** (as suas pistas mais as comuns, sem perguntas), quantas opções restam por exclusão:

| Grupo | Cadeira | Suspeitos | Objetos | Lugares |
|---|---|---|---|---|
| 3 | 1 | 2 (S1, S4) | 1 | 1 |
| 3 | 2 | 6 | 2 | 4 |
| 3 | 3 | 3 (S1, S5, S6) | 2 | 2 |
| 8 | melhor caso | 4 | 1 | 2 |

Ninguém fecha os três por exclusão pura. A cadeira 1 de 3, porém, sai da **rodada 1** com objeto e lugar resolvidos: P05, P08 e P17 vieram juntas. No fim só faltam S1 e S4, e as comuns (E05, E08, E11) já pesam contra S1. Na prática, resolve sozinha. A cadeira 3 de 3 tem P04 e P19 juntas, que quase entregam S1.

## Parte 3. Comparação com a solução

**A resposta às cegas bateu: suspeito, objeto e lugar.** A Parte 1 está como foi escrita (SHA-1 dos primeiros 2157 bytes: `c016baf7...`).

As 31 regras que eliminam suspeito, objeto ou lugar (15 itens eliminados) têm apoio no texto. Refiz as contas de horário e distância à mão: fecham. Não achei solução dupla nem contradição de horário que mude o resultado. As mais contestáveis:

| Eliminação | O que um leitor pode dizer | Peso |
|---|---|---|
| S4 por P09, S6 por P07, se a hora vier só de P08 | 22h27 + 20 min = 22h47, e a luz apagou às 22h44. A folga é de 3 minutos: "dá para correr". Acontece com S6 nos grupos de 4 (cadeira 3 escondendo) e 5 (cadeira 2 escondendo) | leve |
| L6 por roupa seca | S1 chegou molhado de moto às 22h11 e carregou o corpo. Por que nada molhou a roupa? | leve |
| L3 por E05 | Sustenta bem: ao vivo, sem pausa | nenhum |
| A2, A3 e A4 por P05 | Sustenta bem, as fichas explicam as lascas e o pó | nenhum |

## Parte 4. Achados

### Graves

**F1. S1 fica óbvio cedo, só com as comuns.**
E08: às 22h05 diz que está saindo. E11: são 12 minutos. E05: o sinal só volta às 22h59, "religamento manual, feito no local". E03: às 22h14 alguém liga da oficina, o lugar de trabalho dele. Tudo comum, até a rodada 2. Ele é também o único que mente (Q07) e o único com prova direta contra si (P04). Foi o meu primeiro palpite, antes de fechar a hora.
*Correção:* em E05, trocar por "22h59: o sinal da repetidora volta", sem o "religamento manual, feito no local", que passa a ficar só em P04 (rodada 3). Q07 continua desmentida por E05. Em E03, trocar "ramal 7 (oficina)" por "ramal interno". Nenhuma eliminação usa essas palavras. Ajustar o trecho de E05 em `pistas.json`.

**F2. Com 3 jogadores, a cadeira 1 praticamente resolve sozinha.**
Recebe P05, P08 e P17 na rodada 1. Pelo próprio programa, no fim sobram só 2 das 216 combinações: objeto e lugar únicos, S1 ou S4. As outras cadeiras ficam com 72 e 12.
*Correção:* o teste d deve exigir um mínimo, não só "mais de uma". Sorteando distribuições que passam no teste c, achei mínimo de 12 combinações por cadeira com 3 jogadores e de 24 com 4. Pedir 12 e 24 e gerar de novo.

### Médios

**F3. O objeto sai por comparação de palavras.** O laudo (E04) diz "lisa e abaulada", e só a ficha A5 usa "Liso e abaulado". Além disso, a maleta aparece com o sino (E12, foto 6) e sem ele (E09, foto 5). Tudo comum.
*Correção:* na ficha A5, descrever a forma sem repetir a palavra, por exemplo "Em forma de cúpula, sem quinas".

**F4. O motivo se contradiz.** Na linha do tempo, Anselmo já deu prazo até segunda (semana do crime) e repete o prazo às 22h22. Em `solucao.md`, S1 mata por achar que o nome sairia às 23h e só descobre o prazo pelo rádio. Se já sabia, a virada final perde o sentido.
*Correção:* S1 pediu tempo e Anselmo não respondeu. Às 22h22, Anselmo só diz "hoje eu termino isso", e S1 entende errado.

**F5. As explicações das pistas falsas não chegam ao jogador.** O PLANO promete explicação honesta no final, mas a narração da revelação não trata de nenhuma. P01, P16 e P23 dependem de perguntas opcionais (Q17, Q11, Q06). As apagadas P07 e P12 só têm explicação no mapa. Em P18, o mapa diz que a minuta foi ideia de Anselmo, mas Q01 não menciona a minuta.
*Correção:* uma tela "E as outras pistas?" na revelação, com uma linha para cada.

**F6. O verificador confia numa janela de horário digitada à mão.** Mudei em P08 o horário da luz para 22h58 às 23h01, no texto e no trecho: passou. Mudei a viagem de 20 para 5 minutos em E11 e E02: passou. Apaguei a lista de coberturas: passou. O caso de hoje está certo, mas uma edição futura pode quebrá-lo com "OK".
*Correção:* cada horário que forma a janela e a distância deve apontar para o id de onde sai e ser conferido no texto. Toda regra com HORA deve exigir cobertura.

**F7. O verificador não vê o que está fora dos trechos.** Passaram: uma evidência extra que não existe nos dados; uma frase nova em E10 inocentando o culpado; P08 com a frase contrária "o sensor falhou a noite toda"; e uma regra com a prova trocada por outra sem relação.
*Correção:* reprovar id desconhecido e guardar um código do texto de cada evidência já lida por uma pessoa. Se o texto mudar, o teste pede nova leitura. O sentido das regras só gente confere, e a saída deve dizer isso.

**F8. A rodada 2 pode apertar.** São 807 palavras no total, cerca de 4,5 minutos de leitura a 180 palavras por minuto (velocidade suposta). Se a senha só abrir aos 5 minutos, restam 6, e pela regra proposta a pergunta de compartilhar chega 2 minutos antes do fim.
*Correção:* liberar as pessoais da rodada 2 com o aparelho ainda bloqueado não serve, porque saem dele. Melhor dar a dica aos 2 minutos e abrir aos 3.

### Leves

- **F9.** O destino do sino (escondido na redação) só está na linha do tempo. Contar na revelação.
- **F10.** Folga de 3 minutos nos álibis de 22h27 (ver Parte 3). Em E11, acrescentar "ninguém faz em menos tempo".
- **F11.** S1 anunciou o sensor de luz no grupo (E10) e mesmo assim passou por ele. Uma linha na revelação resolve. A roupa seca com S1 molhado também: ele deixou a capa de chuva na oficina.
- **F12.** O caminho do dinheiro (S1 inventou o fornecedor) não aparece para o jogador; Q13 fala do fornecedor como real. E S1 oferece as caixas em E08 sem explicação. Contar na revelação.
- **F13.** Q12 diz "na semana passada"; a linha do tempo diz "semana do crime". Combinar as duas.
- **F14.** "Repetidora" não é explicada. Na ficha S1: "a antena que leva o sinal mais longe".
- **F15.** O material fala em 6 a 8 perguntas; a proposta de regras v2 fixa 6.
- **F16.** A senha do parêntese e `distribuicao.md` não são conferidos: troquei os dois e passou. Hoje `distribuicao.md` e `distribuicao.json` estão iguais.

### Resumo sem spoiler

- **F17.** (médio) Na coluna "O que pesa", cinco suspeitos têm motivo concreto e S1 só "mal se falaram". Leitor de mistério desconfia do vago. Dar a ele algo do mesmo tipo, como "Tinha uma conversa pendente com Anselmo sobre a campanha", ou deixar os seis vagos.
- **F18.** (leve) "O lugar" cita discos e fitas (L2) e antena (L6), e nenhum outro lugar. Usar: "Um casarão antigo de dois andares, no alto da serra".
- **F19.** (leve) Diz que ele foi encontrado "na mesma sexta"; foi à 0h05 de sábado.

### Esboço do Link

- **F20.** (leve) Trocar: Foto do corredor, Câmera da portaria, Livro de visitas, Chave sem etiqueta, Ligação perdida, Mapa rabiscado. Motivo: lembram E09, E02, Q08 e E13, E03 e E11. O pior é a chave, que toca no acesso a L2.

## O que passou

Conhecimento raro: nenhum. Dias da semana de agosto de 2026: certos. Trocar a combinação em `solucao.md`: percebido. Leitura: rodada 1 com 999 palavras (5,5 min de 10), rodada 3 com 312 (1,7 min de 13). Seis respostas somam cerca de 1,3 min.

## Não conferi

Gente de verdade, tempo real de leitura, fotos e vozes (ainda não existem), aparelhos. Li o material inteiro de uma vez, sem a divisão por rodadas: a dificuldade real pode ser maior.

---

# Segunda conferência (21/12/2026)

Feita depois das correções do Sherlock. As partes acima ficaram como estavam. Ainda é spoiler.

## 1. Achados da primeira revisão

| Achado | Situação | O que vi |
|---|---|---|
| F1 | Resolvido | E05 diz só "o sinal da repetidora volta" e E03 diz "ramal interno". Continua visível, nas comuns da rodada 1, a demora de S1 (saiu 22h04, sinal às 22h59). É uma dúvida justa, do mesmo peso das outras do mapa §6. O atalho que sobrou está em Q07 (F23) |
| F2 | Resolvido | Com 3 jogadores, cada cadeira sozinha termina com 12 combinações (4x1x3, 2x3x2, 6x1x2). Com 4 ou mais, nunca menos de 24. Nenhuma dupla fecha com 4 ou mais |
| F3 | Resolvido | A5 agora é "Em forma de cúpula, sem quinas". A comparação das fotos da maleta (E12 foto 6 e E09 foto 5) continua, mas compete com outros dois sumiços nas fotos (suporte e peso). A arma ainda fecha na rodada 1 para quem tem P05, por desenho |
| F4 | Resolvido | Segunda: S1 pede tempo e fica sem resposta. 22h22: só "hoje eu termino isso". Batem `solucao.md`, `linha-do-tempo.md`, Q12 e E08 |
| F5 | Resolvido | `revelacao-outras-pistas.md` cobre P01, P07, P12, P16, P18, P23 e todas as pistas falsas do mapa §5. Duas pontas leves no F26 |
| F6 | Resolvido | Meus três estragos de antes (janela da luz, distância, lista de coberturas) agora são pegos |
| F7 | Resolvido | Meus quatro estragos de antes (evidência extra, frase nova, frase contrária, regra trocada) agora são pegos. Mas há outros buracos (F28) |
| F9 | Resolvido | Revelação, página 3 |
| F10 | Resolvido | Luz agora 22h39 às 22h42: folga de 5 minutos para quem estava no centro às 22h27, e E11 diz "Em menos tempo, ninguém faz" |
| F11 | Resolvido | Página 3: sensor e roupa seca (capa e botas na oficina) |
| F12 | Resolvido | Páginas 2 e 3: fornecedor inventado e caixas de sucata |
| F13 | Resolvido | Q12: "no começo daquela semana" = segunda, 10/08 |
| F14 | Resolvido | Ficha S1: "a antena que leva o sinal da rádio mais longe" |
| F15 | Resolvido | "o grupo escolhe 6" no material e nas regras |
| F16 | Resolvido | Tabela trocada e senha trocada são pegas. `distribuicao.md` = `distribuicao.json` |
| F8 (regras) | Resolvido | Dica aos 2 min, abre aos 3. Sobram 6 min até a pergunta de compartilhar, para cerca de 3,6 min de leitura na pior cadeira |
| F17 | Parcial | Virou F21 |
| F18, F19 | Resolvidos | |

Não sobrou nenhum horário antigo (22h41, 22h44, "ramal 7", "religamento", "semana passada", "6 a 8") em nenhum arquivo.

## 2. Contradições entre os arquivos

`solucao.md`, `linha-do-tempo.md`, `mapa-de-pistas.md`, `revelacao-outras-pistas.md` e `material-do-jogador.md` batem em horários, caminho do culpado (22h04 frente, 22h11 fundos, 22h14 ramal, 22h22 discoteca, 22h28 a 22h31 golpe, 22h39 a 22h42 saguão, 22h43 saída, 22h57 cabine, 22h59 sinal, 23h55 ligação) e motivo. Não achei contradição nova.

## 3. Regras de eliminação

Li o sentido das 43 regras. As que dependem de texto que mudou:

- **HORA por P08:** "o corpo só chegou ao saguão entre 22h39 e 22h42". Sustenta, porque a polícia confirmou que quem atacou levou o corpo.
- **S2 e L3 por E05 com a chuva:** o ouvinte das 22h26 fala da chuva de 20 minutos antes, então era ao vivo. Sustenta. Só a palavra "gravado" atrapalha (F25).
- **Álibis do centro com P08 sozinho:** 22h27 + 20 = 22h47, depois do apagar da luz (22h42). Sustenta, com 5 minutos de folga.
- **L6 por chuva e roupa seca:** a hora fica toda dentro da chuva. Sustenta.

Nenhuma regra confia em algo que uma pessoa comum contestaria com razão.

## 4. Estragos novos no verificador

Cópia temporária fora do repositório, apagada depois. Script: `qa-caso-aberto/estragos2.mjs`, na pasta da GLaDOS. Original: passa. Antes, rodei de novo os 10 estragos da primeira revisão: os 10 são pegos.

| # | Estrago novo | Resultado |
|---|---|---|
| 1 | A narração de `solucao.md` cita outra pessoa saindo às 22h04 | Passou |
| 2 | `revelacao-outras-pistas.md` apagado | Passou |
| 3 | A revelação diz que outra pessoa tirou a fita | Passou |
| 4 | Blocos de perguntas de S1 e S2 com os nomes trocados | Pego (nova leitura) |
| 4b | Q07 muda para o bloco de S2, com o mesmo texto | **Passou**: a fala muda de dono e nada percebe |
| 5 | Trava da senha apagada dos dados | Passou |
| 6 | Lista de mentiras desmentidas esvaziada | Passou |
| 7 | Marca de pista falsa apagada | Passou |
| 8 | P21 isenta de horário e a conta dela apagada | Pego |
| 9 | Laudo: morte entre 23h e 1h (contra P19) | Pego só pela nova leitura |
| 9b | O mesmo, com nova leitura registrada por agente | **Passou** |
| 10 | Portaria: S3 sai às 22h35 (contra P20 e P06), com nova leitura | **Passou** |
| 11 | Hora do golpe trocada em `linha-do-tempo.md` | Passou |
| 12 | Luz até 22h52, com nova leitura | Pego |
| 13 | Lista de estragos de texto esvaziada | Passou |

## 5. Mãos na mesa, com 3 jogadores

Duas cadeiras juntas fecham o caso em todas as três duplas. Até a rodada 2, uma dupla já tem objeto e lugar e fica com 2 a 4 suspeitos.

**É aceitável.** É o outro lado do teste c: se o caso tem que sobreviver a um jogador que esconde tudo, os outros dois juntos têm que resolver. Não dá para ter as duas coisas com 3 pessoas. E a dupla que se fecha paga caro:

- perde até 3 pontos de compartilhar, e a mesa mostra isso a todos;
- fica com 10 pontos; se o terceiro acertar sozinho e tiver compartilhado tudo, ele faz 13 e vence sozinho;
- jogando junto, os três tendem a empatar em 13 e todos vencem.

Esconder só compensa para quem quer vencer **sozinho** e aposta que o terceiro vai errar. Isso já está na lista "testar com gente" das regras. Se o teste mostrar que acontece, a saída mais simples é exigir, só com 3 jogadores, que **todas** as mesas acertem para o grupo resolver.

**As 6 perguntas.** As respostas são públicas, então ajudam todos por igual e não dão vantagem a ninguém. Medi o mesmo que o Sherlock: acreditando nas 18, uma cadeira sozinha fica com 3, 6 ou 12 combinações em 3 jogadores e no mínimo 6 a 9 nos outros grupos. Em uma cadeira de 4 jogadores, o suspeito fecha sozinho (9 = 1x3x3). Ninguém fecha os três.

O problema é outro: em todas as cadeiras, S1 sempre está entre os suspeitos que restam, e Q07 é a única mentira, desmentida por uma comum (E05). Com Q07 entre as 6, quase todo mundo acerta o suspeito sem compartilhar nada (F23).

## 6. Resumo sem spoiler

F18 e F19 resolvidos. Ainda não está equilibrado (F21, F22).

## 7. Regras v2

A espera de 2 e 3 minutos da senha cabe na rodada 2. As duas linhas novas do mural (símbolo com legenda; cartões que se mexem devagar e números fixos) não quebram nada: na acusação o mural fica travado, e desfazer não mexe nos cartões. Um detalhe de redação no F29.

## 8. Achados novos

**F21 (médio). O resumo liga só S1 à campanha.** S1 tem "conversa pendente sobre a campanha"; S5 virou "Uma fita sumiu" e S6 "Ia perder o contrato de patrocínio", sem o laço com a campanha que eles têm no material. E a palavra "campanha" nem aparece antes, na história. Quem lê vê um suspeito só ligado ao dinheiro da enchente, fora S3, que só quer adiar.
*Correção:* em "A história", "doações que a cidade juntou doze anos atrás, na campanha Mãos na Água". S5: "Uma fita da campanha sumiu, e ele desconfiou dela". S6: "A loja dele participou das compras da campanha, e ia perder o patrocínio".

**F22 (leve). O resumo traz um dado do caso.** "Fica a vinte minutos do centro, por uma estrada só" é a distância que move cinco eliminações. Cortar a frase.

**F23 (médio). Q07 entrega o suspeito a todos.** "e o sinal voltou logo em seguida" bate com E05 (22h59), que é comum desde a rodada 1. É a única mentira do caso. Com ela, cada jogador sozinho fica com 1 a 3 suspeitos, sempre com S1 entre eles (medido em todas as cadeiras de 3 a 8). A Cortana achou o mesmo (ponto 3 dela).
*Correção:* tirar "e o sinal voltou logo em seguida". A mentira passa a cair só com P04 (pessoal, rodada 3), e `relogio.desmente` fica só com P04.

**F24 (médio). A chuva sem número pode inocentar o culpado.** E11: "Com chuva forte pode demorar mais". S1 tem 15 minutos (22h42 a 22h57) para um caminho de 12. Um grupo cuidadoso pode achar que, na chuva, não dá, e descartar a pessoa certa. A Cortana achou o mesmo (ponto 1 dela).
*Correção:* "Com chuva forte, leva até 3 minutos a mais. Em menos tempo, ninguém faz." Os álibis continuam de pé (mínimo de 20).

**F25 (leve). "Trecho gravado às 22h26" (E05) usa a palavra da virada.** Um leitor pode achar que o Linha Aberta também era gravado. Trocar por "Trecho que foi ao ar às 22h26".

**F26 (leve). Duas pontas soltas na revelação.** Como a maleta foi do estúdio (20h56) para a discoteca e depois para a redação (o ponto 10 da Cortana); e o chão molhado do corredor (E09, foto 3). Uma linha: "Anselmo levou a maleta para a discoteca. Depois do golpe, Breno a largou na redação. O chão molhado era dele, vindo da chuva."

**F27 (leve). A revelação aperta os 4 minutos.** Narração com 171 palavras (cerca de 1,1 min de voz), três telas com 458 palavras (cerca de 2,5 min de leitura), e ainda os pontos. Na TV, mostrar só as pistas do mural; o resto fica no celular, como o próprio arquivo já sugere.

**F28 (médio). O verificador ainda deixa passar 10 de 14 estragos novos.** Quatro grupos:
1. Não vigia `solucao.md` (narração), `revelacao-outras-pistas.md` e `linha-do-tempo.md` (estragos 1, 2, 3 e 11).
2. Não percebe uma fala que muda de suspeito com o texto igual (4b).
3. Apagar partes do próprio `pistas.json` que só servem para conferir (`desmente`, `fato_senha`, `falsa`, `estragos_de_texto`) passa sem pedir leitura (5, 6, 7 e 13).
4. Horários fora do relógio (laudo E04 e saídas da portaria E02) podem contradizer um álibi e passar depois de uma nova leitura feita por agente (9b e 10).
*Correção mais simples:* pôr esses três arquivos e o `pistas.json` inteiro no código de leitura; guardar no código de cada pergunta o suspeito que fala; ler no relógio a faixa do laudo e as saídas da portaria. Não bloqueia o caso no papel; precisa estar pronto antes de o verificador virar trava de outros casos.

**F29 (leve). Regras v2: "Senha do celular" pode ser lido como o celular do jogador.** Escrever "Senha do celular da vítima".

## 9. Conclusão

- **O caso pode fechar** depois de duas trocas de texto: F23 e F24. O resto é leve ou é do verificador.
- **O resumo ainda não vai ao Afonso:** falta o F21 e, de preferência, o F22.
- **Leitura por pessoa:** o verificador diz que 122 textos e regras foram lidos só por agentes. Quem joga não pode ler. Falta decidir quem será essa pessoa ou aceitar a leitura por agentes.

## 10. Não conferi

Gente de verdade e o tempo real de leitura; rodadas entregues aos poucos; fotos, vozes e aparelhos (ainda não existem); o esboço do Link (F20) não foi revisto; a resolução às cegas é da Cortana, não minha.

# Terceira conferência (21/12/2026)

Pedido da Zelda: fechar F23, F24 e F28 com estragos novos, ver se a troca de rodada de P05 e P13 criou prova única ou rodada morta, procurar contradição entre os arquivos e dizer se o caso fecha para a etapa 1. Também li `docs/DELEGADO-CHEFE.md`. Não abri `delegado.md` (só a Zelda revisa).

## 1. Verificador e estragos

- Verificador no estado atual: RESULTADO OK. PENDENTE: 127 textos e regras lidos só por agente.
- Meus 14 estragos antigos (`estragos2.mjs`): **14 de 14 pegos**. Na segunda conferência, 10 passavam.
- 17 estragos novos (`estragos3.mjs`, `estragos3b.mjs`, cópia temporária fora do repositório, a maioria com nova leitura registrada por agente):

| Estrago | Resultado |
|---|---|
| N3 fala de Q07 muda para 22h58, cabendo no painel | pego (relógio) |
| N4 porta do painel às 22h55, antes do que a estrada com chuva permite | pego |
| N5 porta às 22h56, no limite exato e ainda válida | marcado pelo trecho fixo de P04. Conservador, não é furo |
| N6 estrada até a repetidora passa de 12 para 14 minutos | pego (relógio) |
| N7 dono de Q07 trocado só nos dados | pego (falas) |
| N8 desmentido de Q07 só pela exclusão, sem P04 | pego (P04 vira falsa sem marca, e o relógio) |
| N9 desmentido do relógio trocado por uma comum | pego (relógio) |
| N11 golpe fora da janela na solução | pego (história) |
| N13 só uma nota de `pistas.json`, sem leitura | pego (leitura de `pistas.json` inteiro) |
| N15 P05 de volta à rodada 1 só nos dados | pego (rodadas e distribuição) |
| N1c tela da revelação muda, sem leitura | pego (leitura) |
| N1 tela da revelação muda a frase da fita 14, relida | só pego porque o estrago embutido usa a mesma frase e quebrou. Não conta |
| N1b tela da revelação põe a mentira da cabine em Caio, relida | **passou** |
| N2 tela da revelação: "levou 9 minutos" em vez de 14, relida | **passou** |
| N10 portaria: Breno sai às 22h30 em vez de 22h04, contra a própria fala de Q07, relida | **passou** |
| N12 linha do tempo: Breno sai às 22h50 e mesmo assim chega às 22h57, relida | **passou** |
| N14 `tende_a_eliminar` de Q07 apagado, relido | **passou** |

Todos os que passaram precisam de uma nova leitura registrada, e o verificador continua dizendo PENDENTE enquanto nenhuma pessoa lê. Por isso são leves.

## 2. F23, F24 e F28

- **F23: fechado.** Nenhuma comum desmente Q07. O relógio só aceita P04 como desmentido (N9 pego), e a mentira de culpado precisa de dois caminhos, nenhum deles comum (N8 pego). Mapa e solução contam os dois caminhos: P04 e os cinco álibis.
- **F24: fechado.** E11 dá o número da chuva (até 2 minutos por caminho), e o relógio usa esse número para ver se a chegada cabe (N4 e N6 pegos, mais os dois estragos embutidos de chuva). Sobra zero: Breno sai às 22h43 e leva 14, chegando às 22h57, exatamente a hora do painel. Pela luz do saguão (sai às 22h42), sobra 1 minuto. As duas contas fecham. Os álibis usam o mínimo de 20 minutos, o lado certo da dúvida.
- **F28: fechado no que é conta.** Sobram furos só em texto de história depois de uma releitura (abaixo, F30 e F31).

## 3. Achados novos

- **F30 (leve, verificador).** Os horários contados nos arquivos da história só são conferidos dentro da janela do golpe. A saída e a estrada do culpado na linha do tempo (N12) e na tela da revelação (N2), a linha de Breno na portaria contra a fala dele em Q07 (N10), e quem a tela da revelação acusa de mentir (N1b) passam com uma releitura.
  Sugestão: ler pelo relógio "saída + estrada ≤ porta do painel" na linha do tempo e no "levou {num} minutos" da revelação, e comparar a saída de S1 na portaria com o "Saí daqui às {em}" de Q07.
- **F31 (leve, verificador).** Dá para apagar `tende_a_eliminar` de uma fala desmentida sem que nada acuse (N14). Aí a conta "cadeiras que zeram com Q07" perde o efeito da mentira.
  Sugestão: toda resposta com `desmentida_por` precisa de `tende_a_eliminar` não vazio, e o contrário também.
- **F32 (leve, roteiro).** A tela da revelação tem duas linhas sobre a mesma ligação do ramal interno: uma em E03 ("Era Breno, já de volta…") e outra em E03 e E02 ("A guarita só tem telefone da rua…"). Dá para juntar as duas numa linha só.
- **Observação, sem achado.** Um leitor que usa a faixa larga do laudo (E04) no lugar da hora exata, nas regras de lugar de P21, P11 e P02, chega a 18 (6x1x3) na cadeira 3 com 5 jogadores. É abaixo da meta de 24, mas fecha só a arma, com os 6 suspeitos abertos. Não é prova única. O verificador não modela esse atalho.

## 4. Troca de rodada de P05 e P13

Grupo que divide tudo (programa, sem perguntas), e provas indispensáveis em cada momento:

| Até | Grupo | Indispensáveis |
|---|---|---|
| R1 | 6x2x2 (antes da troca, 6x1x2: a arma fechava na rodada 1) | E04, P14, P17 |
| R2 | 2x1x1 | E04, P14, P21 (arma); P07, P12, P24 (suspeitos) |
| R3 | 1x1x1 | **nenhuma** |

- **No fim do jogo, nenhuma conclusão depende de uma prova só.** É o que conta para a prova única.
- Na rodada 2, a arma fecha só por P21, como o mapa prevê. A segunda prova (P05) chega na rodada 3. Se quem tem P21 não falar, a arma fica aberta até a rodada 3. Aceitável.
- **Nenhuma rodada morta.** A R2 risca 4 suspeitos, uma arma e um lugar. A R3 risca o último suspeito e traz a segunda prova da arma.
- P13 na rodada 1 tirou a dependência de E05 e E07 na rodada 2: Caio agora tem duas saídas.
- Cadeira sozinha: os mínimos são os mesmos e batem com a tabela da seção 9 do mapa: 12, 12 e 12 com 3 jogadores; 24 ou mais com 4 a 8. As duplas que fecham também não mudaram: 3 de 3 com 3 jogadores, nenhuma com 4 ou mais.
- O teste da rodada 1 passa em todos os tamanhos de grupo.
- Palavras: R1 comuns 704 (antes 684), pessoais 375. R2 sem mudança. R3 pessoais 341.

## 5. Contradições entre os arquivos

Conferi horários e fatos novos entre material, `pistas.json`, mapa, solução, linha do tempo e revelação, mais `distribuicao.md` e `distribuicao.json`. Nada se contradiz:

- **Corte do sinal (21h58):** o mesmo em E05, P04, linha do tempo e revelação.
- **Volta de Breno pelos fundos (22h11), chão molhado e capa na oficina:** linha do tempo, mapa e revelação contam igual.
- **Ramal das 22h14, da oficina:** E02, E03, linha do tempo, mapa e revelação contam igual.
- **Saída às 22h43 e 14 minutos de estrada até 22h57:** linha do tempo e revelação contam igual. O mapa usa o pior caso, 22h42 a 22h56, e também cabe.
- **Q07:** "saí 22h04, doze minutos" bate com E02 e E11. Só a parte das 22h20 é mentira.
- **Distribuições:** `distribuicao.md` e `distribuicao.json` são iguais (verificador). A tabela de mínimos do mapa bate com `medir.mjs`.
- **Arquivo novo** `teste-de-leitura-2.md`: resolução às cegas da Cortana, com o aviso de spoiler no topo. Está dentro de `roteiro/`, que já é a pasta com spoiler.

O resumo sem spoiler não usa nenhum dado mudado: não tem horários, distâncias, rodadas nem essas pistas. Não precisa mudar.

## 6. O caso fecha para a etapa 1?

**Sim.** F30, F31 e F32 são leves e podem ficar para depois.

Continua aberto o que já estava: a leitura por pessoa (PENDENTE 127). Quem joga não pode ler, então a Zelda decide quem lê ou aceita a leitura por agentes.

## 7. Delegado Chefe: pode virar um "acertou"?

Pode, de quatro jeitos principais.

- **D1 (médio): a mistura 4/4/4 contradiz a regra da proporção, e neste caso a mistura não cabe.**
  - Das 41 pistas do caso 1, 28 são usadas por alguma regra ou desmentido: cerca de 2/3.
  - Por rodada, a parte das pistas que ajudam é 14 de 15 na R1, 7 de 18 na R2 e 7 de 8 na R3.
  - Com "4 por rodada", não há 4 falsas mais 4 inúteis na R1 nem na R3.
  - Se a mistura for forçada para 1/3 de pistas que ajudam, o delegado vira um sinal ao contrário: "se ele falou, provavelmente é falsa".
  - E, como o grupo prende mais as pistas atraentes, as falas de pistas inúteis pouco atraentes quase nunca tocam.
  - **Como evitar:** equilibrar dentro de cada rodada e entre as pistas que o grupo tende a prender (as que riscam ou parecem riscar algo), não entre todas. Pôr as falas "inúteis" em pistas que parecem importantes. Permitir número de falas diferente por rodada. O verificador deve comparar P(ajuda | tem fala) com P(ajuda | sem fala) por rodada.
- **D2 (médio): pergunta que aponta.** "Valendo para mais de um suspeito" é pouco: uma pergunta que serve para o culpado e para um suspeito já riscado aponta para um só.
  - **Como evitar:** exigir pelo menos 2 suspeitos ainda abertos naquela rodada, para um grupo típico. O culpado não pode aparecer em mais perguntas do que a média. O verificador conta isso.
- **D3 (médio): dado novo só nas pistas que ajudam.** Se as falas das pistas verdadeiras trazem complemento e as outras só cor local, o conteúdo da fala vira sinal.
  - **Como evitar:** na etapa 1, nenhum dado novo. Se houver, a mesma frequência de dado novo em todos os tipos.
- **D4 (médio, servidor): o evento não pode carregar o tipo.** "Delegado aparece" deve levar só o texto, a voz e um id opaco, sem nada como "ajuda", "falsa" ou a ordem do roteiro.
  - A lista de pistas com fala não pode ir para a TV nem para os celulares antes da hora. A TV é um navegador, e qualquer um pode abrir as ferramentas do desenvolvedor.
  - O Arquivo ("Recado do delegado") também não mostra o tipo.
  - É a mesma regra de "a solução nunca sai do servidor".
- **D5 (leve): tamanho, entonação e momento.** Média de palavras e duração iguais entre os três tipos (o verificador mede). A gravação da voz não pode mudar a ênfase entre os tipos.
- **D6 (leve): fala de pista falsa.** Não pode reforçar a leitura errada, porque aí o jogo mente, nem a certa.

Os outros pontos do documento estão bons: o rosto depende só do momento, nada é dito sobre ligações, a fala não se repete, ele não aparece na revelação, e abertura, passagens e acusação são fixas.
