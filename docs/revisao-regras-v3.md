# Revisão das regras v3

GLaDOS, 21/12/2026. Revisão de [REGRAS-v3-proposta.md](REGRAS-v3-proposta.md), comparada com [REGRAS-v2-proposta.md](REGRAS-v2-proposta.md), [DELEGADO-CHEFE.md](DELEGADO-CHEFE.md), [PLANO.md](PLANO.md) e a [premissa do caso 1](caso-01-nova-premissa.md). Sem spoiler: não abri nenhum arquivo de `casos/`. As regras não foram alteradas; quem decide e edita é a Zelda.

**Conclusão:** a base funciona, e esconder pista não ajuda ninguém. Mas há **5 problemas graves** para corrigir antes de programar a v3, **13 médios** e **10 leves**.

| Gravidade | O que significa aqui |
|---|---|
| Grave | É provável numa partida comum e trava o jogo, muda o resultado sem mérito ou esvazia um capítulo |
| Média | Atrapalha ou é injusto, mas é mais raro ou o grupo consegue contornar |
| Leve | Texto a completar ou detalhe a ajustar |

**O que é papel e o que foi testado:** tudo aqui é análise do texto, com contas simples feitas por programa. Nada foi jogado com gente nem em aparelho. Li três trechos do servidor atual, mas não rodei os testes dele.

## Respostas curtas às cinco perguntas

1. **A visita:** sim, dá para passar mostrando qualquer coisa (G5). A volta de uma lembrança dá uma dica de importância, que pode ser neutralizada (M1). Faltar prova pessoal não trava, porque há sempre uma prova comum. O que trava é a vez (G3). Com 3 a vez roda bem; com 7 ou 8 pode sobrar gente sem jogar (L2).
2. **Revisão e final:** "duas de três" é aceitável, mas falta dizer o que vale como resposta certa (G4). "Mais da metade" funciona com 3, é dura com 4 e vira unanimidade com 2 (M6). Com ausentes, abre um atalho para ganhar (G1).
3. **Pausa e volta:** a ideia está boa. Falta definir "presente" (G2) e dizer o que pode fazer quem cuida das pistas do ausente (M7).
4. **Esconder ou sabotar:** esconder não compensa. Sabotar também não dá prêmio, mas duas pessoas conseguem mudar a pasta no último segundo (M4).
5. **Contradições:** estão reunidas na tabela no fim.

## Graves

### G1. Sair antes da acusação ajuda o grupo a ganhar

- **Onde:** v3, linha 22 (o ausente não conta e ganha com o grupo). A v2, linhas 84 e 160, impedia exatamente isso.
- **Exemplo:** são 4 detetives. Lupa e Coruja sabem a resposta; Raposa e Gato não sabem. Se os quatro acusam, são 2 de 4, e o culpado escapa. Se Raposa desliga o celular antes, são 2 de 3: **os quatro ganham**, Raposa também. Quem não sabe não perde nada ao sair, porque já não seria promovido.
- **Tamanho:** se cada um tem 60% de chance de acertar, um grupo de 4 acerta 48% das vezes jogando normalmente e 82% se quem não sabe sair. Com 8, vai de 59% a 99%.
- **Correção:** "Quem jogou hoje conta hoje. Contam na maioria todas as cadeiras que estiveram presentes desde o último 'Continuar'. Quem saiu sem acusar conta como erro. Quem precisa ir embora pode deixar a acusação lacrada antes de sair. Só não conta quem não apareceu no dia."
- **Sobra:** o grupo ainda pode pausar e voltar só com quem sabe. O jogo não impede. Basta a revelação mostrar "resolvido por 2 de 8 mesas".

### G2. "Presente" não tem definição, e celular bloqueado parece ausência

- **Onde:** v3, linhas 11, 13, 21, 22 e 32. Quase toda votação usa "presentes", mas a regra só explica "sem sinal".
- **Exemplo:** 4 detetives conversam por cinco minutos sobre uma foto. Lupa e Coruja estão com o celular no bolso, tela apagada. Raposa e Gato tocam em "Pronto". Como quem está sem sinal não trava nada, o capítulo acaba com duas pessoas ainda investigando na mesma sala. Na acusação é pior: quem bloqueou o celular pode ser tratado como ausente e perder a promoção.
- **Por que piorou:** sem relógio, as conversas ficam longas e o celular dorme mais. A v2 esperava 2 minutos; no código atual, a espera é de 30 segundos (`compartilhado/src/regras.ts:35`).
- **Correção:** separar as duas coisas.
  - "**Presente** é quem entrou hoje e não foi embora. Tela apagada não tira ninguém da sala."
  - "Quando todos os outros estiverem prontos e alguém estiver sem sinal há 2 minutos, a TV pergunta: esperar ou seguir sem essa pessoa? Mais da metade dos outros decide. Ela volta a contar quando abrir o celular."
  - "O relógio da acusação só começa quando todos os presentes estiverem com sinal, ou quando o grupo decidir seguir sem alguém."

### G3. A vez pode parar para sempre

- **Onde:** v3, linhas 31 e 39. Também vale para as 6 perguntas. A v2 tinha 45 segundos e "se não escolher, a vez passa". A v3 tirou o tempo e não pôs nada no lugar.
- **Exemplo:** é a vez de Coruja na visita, e a bateria acaba. "Nada é automático" e "a cadeira espera", então ninguém mais mostra prova. O botão "Pedir dica" só aparece depois de 3 provas erradas, que ninguém pode mostrar. Pausar não resolve: a vez continua com Coruja no outro dia.
- **Correção:** "Quem está na vez pode passar. A vez pula sozinha as cadeiras ausentes ou sem sinal, e elas entram de novo quando voltarem. Se a pessoa está presente e a escolha emperra, mais da metade dos outros pode passar a vez."

### G4. A pasta de revisão não diz o que vale como resposta certa

- **Onde:** v3, linhas 55 a 58. Cada pergunta aceita **uma** evidência, e disso depende metade do "Caso resolvido".
- **Exemplo:** o grupo entende por que a hora da condenação está errada, juntando duas evidências, A e B. Põe A na pasta. O arquivo do caso esperava B. O grupo perde a pergunta sabendo a resposta, e não há onde explicar.
- **Segundo exemplo:** as provas aceitas são pistas pessoais. O dono de uma tocou em "guardar" e o da outra faltou. A pasta fica sem resposta possível. A visita promete "pelo menos uma prova comum"; a pasta não promete.
- **Correção:**
  - "Cada pergunta aceita **todas** as evidências que sustentam a resposta, inclusive cada parte de um raciocínio que junta duas."
  - "Pelo menos uma delas é comum."
  - "Lembrança contada em 2026 não vale sozinha: a TV avisa isso na hora, para qualquer lembrança."
  - O verificador confere as duas primeiras. O Sherlock escreve a lista aceita, e alguém que não a viu tenta responder.

### G5. Na visita, pensar e chutar dão o mesmo resultado

- **Onde:** v3, linhas 41 a 43.
- **Parte 1, abrir as lembranças.** Exemplo: o grupo mostra três provas quaisquer, pede duas dicas e a lembrança abre. Repete até acabar. No papel, uma visita com 5 lembranças termina em no máximo 15 provas, e em cerca de 14 se tudo for sorteado. O Arquivo fica **igual** ao de um grupo que pensou. Esforço nenhum, diferença nenhuma.
- **Parte 2, contestar.** Exemplo: como errar é grátis, o grupo mostra cada prova contra cada lembrança aberta. Com 12 provas e 5 lembranças são 60 tentativas, chatas, mas sem custo. Quando a pessoa se corrige, o jogo acabou de confirmar que "estas duas não batem". É o "acertou" que o mural e o delegado evitam. E a lembrança que resistiu a tudo fica confirmada como certa.
- **Correção sugerida,** sem castigo, sem relógio e sem prender ninguém:
  - **Mostrar com um motivo.** Quem está na vez escolhe a lembrança, a prova e uma razão: hora, objeto, lugar ou pessoa. O celular dos outros pode sugerir uma prova.
  - **Lembrança completa ou resumida.** Se volta pelo grupo, vem inteira, com voz e um detalhe de história. Se abre pela dica, vem curta. O que serve ao caso está nas duas; o que muda é a emoção.
  - **Contestar é raro.** Cada visita tem sempre 3 contestações, em qualquer caso, aprovadas por mais da metade. O número fixo não revela quantos erros há. Se não der certo, a resposta é "é assim que eu lembro", que não confirma nada. No chute, a chance de achar a troca cai de 100% para algo entre 2% e 10%, nas hipóteses que usei.
- **Vale manter:** contestar é a parte mais interessante da visita. É ali que o grupo realmente investiga.

## Médios

| # | Problema | Exemplo de partida | Correção |
|---|---|---|---|
| M1 | **A lembrança que volta dá dica de importância** (linhas 40 e 47). A frase "quer dizer só que ela lembrou" não basta se as provas que abrem forem quase todas úteis | O grupo mostra 12 provas, 5 fazem Josué reagir. Daí em diante, só discute essas 5 e larga as outras 7 | Usar a regra já feita para o delegado: entre as provas que abrem, a parte das que ajudam fica a no máximo 15 pontos da parte entre todas as que o grupo já tem. O verificador confere |
| M2 | **"Isso aí eu nunca vi" é um depoimento, não uma resposta neutra** (linha 41) | O grupo mostra a foto do pedestal que tem a digital do próprio Josué. Se ela não abre a lembrança atual, ele responde que nunca viu. Parece mentira, e o grupo passa a duvidar do inocente | Resposta neutra: "isso não me traz nada dessa noite". Frase sobre conhecer ou não o objeto só se for escrita para aquela prova. As provas do crime novo ficam fora da visita ou têm resposta própria |
| M3 | **Faltam passos da visita.** A prova vale para uma lembrança ou para todas? Acerto passa a vez? Repetir a mesma prova conta como erro? Pode contestar em capítulo posterior? E "Pronto" antes de abrir tudo contradiz a linha 42 | Lupa mostra a mesma foto três vezes para liberar a dica. Ou mais da metade toca em "Pronto" com duas lembranças fechadas, e o capítulo acaba | A prova vale para a lembrança escolhida. A vez passa sempre. Só contam 3 provas diferentes. "Pronto" só aparece com todas abertas. Dizer até quando se contesta; sugiro só durante a visita. A primeira dica aponta sempre para a prova comum |
| M4 | **Uma pessoa preenche a pasta e duas mudam no fim** (linhas 56 e 57). Ela fecha junto com a acusação, então disputa os mesmos 5 minutos | São 8 detetives. Faltando 10 segundos, dois trocam duas respostas por engano. Os outros seis perdem o final completo e ninguém tem tempo de desfazer | A pasta aparece desde o capítulo que apresenta a condenação. No último capítulo, fecha **antes** da acusação, com o "sim" de mais da metade. Só depois começam os 5 minutos |
| M5 | **"Duas de três" não combina com a premissa.** Ela diz que o grupo "precisa provar que foi a mesma pessoa" (premissa, linha 25). Pela regra, hora e digital bastam | O grupo erra a terceira pergunta, e a TV diz que Josué está livre. Alguém lembra que o jogo mandou provar aquilo | Manter duas de três, que perdoa um erro, e mudar a premissa para "provar que foi a mesma pessoa reforça o pedido". A revelação mostra qual resposta faltou |
| M6 | **Número par é mais difícil.** Precisam acertar 2 de 2, 2 de 3, 3 de 4, 5 de 8 | Com 3 amigos o grupo ganha 65% das vezes; com o quarto, que sabe tanto quanto os outros, cai para 48%. Um empate de 2 a 2 é derrota | Manter a maioria e pôr um aviso: se **nenhuma resposta igual** tiver mais da metade, a TV diz "a equipe está dividida" e abre mais uma chance, uma vez só. Não conta quem marcou o quê nem se está certo. Sem acordo, o grupo perderia de qualquer jeito |
| M7 | **As pistas do ausente podem ficar presas.** A regra do cuidador só vale "no dia de continuar". Não diz se ele pode compartilhar, se recebe as pistas novas daquela cadeira nem o que acontece se ele também faltar | De 4, dois vão embora às 22h sem pausar. Os 2 que ficam não veem as pistas deles até pausar e voltar | Vale a qualquer hora, depois de 2 minutos sem sinal. O cuidador lê e pode compartilhar as pistas antigas e as novas. Se houver empate, cuida quem tem menos pistas. Se ele faltar, o grupo escolhe outro. Quem volta vê uma lista do que foi compartilhado em seu nome |
| M8 | **Acusação lacrada e pausa** (linhas 12 e 22). Pela v2, a acusação confirmada vale mesmo se a pessoa sair. Pela v3, quem está ausente não conta | Coruja lacra a resposta certa, o grupo pausa. No outro dia Coruja falta. Perde a promoção que já tinha merecido, e o grupo perde um acerto | "Acusação lacrada sempre vale, para o grupo e para a promoção" |
| M9 | **"Maioria" com 2 e com 4 trava decisões simples** (linhas 13, 21, 30 e 42) | Com 2 presentes, um quer dica e o outro não: nada anda. Com 4, dois precisam pausar e dois não querem | Para **pausar** e **pedir dica**, basta metade dos presentes. Para **avançar** e **continuar**, mais da metade. Para **desfazer algo de outro** com 2 presentes, basta um; hoje a v2 fala em 2 "ativos", e o ausente é ativo |
| M10 | **Quem lê devagar é atropelado** (linha 11). Se mais da metade já está pronta, a votação está decidida antes de começar | São 3 detetives. Dois leram rápido e votam. O terceiro perde o capítulo no meio de um laudo e nem recebe a pergunta sobre compartilhar | Depois do voto, a pessoa tem 2 minutos com o aviso "o grupo quer seguir", e a pergunta de compartilhar aparece ali. Nenhum material some: tudo segue legível nos próximos capítulos |
| M11 | **Uma pessoa sozinha.** A v2 deixa 1 ativo seguir até o fim. A v3 pede 2 presentes | Dois se mudam e transferem o caso de vez. O último abre o jogo e não consegue continuar nunca mais | "Com 1 presente, dá para ler, não para avançar. Se só resta 1 cadeira ativa, porque as outras saíram de vez, ela pode ir até o fim" |
| M12 | **Uma pessoa apaga o caso de todos** (linha 15) | Alguém limpa a lista da TV e confirma sem perceber que era a partida de três noites | Escrever o nome do caso para apagar e deixar 7 dias numa lixeira. Se houver detetives presentes, mais da metade confirma |
| M13 | **A promoção pode virar cópia** (linhas 61 e 73). Sem disputa, não há motivo para guardar o palpite | Lupa resolve e diz a resposta em voz alta. Todos marcam igual e os 8 são promovidos. O segredo perde a função | A conversa acontece antes do relógio. Nos 5 minutos, ninguém fala da resposta, como combinação da sala. O Afonso ainda não comentou a vitória, então vale perguntar se a promoção em grupo é o que ele quer |

## Leves

| # | Problema | Correção |
|---|---|---|
| L1 | A senha do celular da vítima abre com dois pedidos de dica, sem nenhuma tentativa. Na visita são precisos 3 erros antes (linhas 30 e 42) | Usar a mesma regra: dica depois de 3 tentativas diferentes |
| L2 | A vez não diz onde começa. Se cada capítulo começar na mesa 1, com 6 lembranças e 6 perguntas as mesas 7 e 8 podem não jogar nenhuma vez | A vez continua de onde parou no capítulo anterior |
| L3 | "No capítulo anterior" é um texto fixo por capítulo, mas o grupo pode pausar no meio (linha 16) | Na pausa no meio, dizer só "vocês estavam neste capítulo". Salvar também a vez, as provas já tentadas e as dicas usadas |
| L4 | As cerca de 40 pistas pessoais previstas dão 1 por pessoa em 5 capítulos com 8 detetives. A visita também promete pistas pessoais (linha 50) | Prever pelo menos 48 para 6 capítulos, 8 em cada |
| L5 | O mural continua com 12 evidências, mas o caso passa de 41 para mais de 66 pistas, em duas épocas. Com 2 presentes, cabem só 8 novas, porque o limite é de 4 por pessoa | Testar na TV. Com 3 ou menos presentes, tirar o limite por pessoa |
| L6 | A seção 3 trata o pedido de revisão como regra de todo caso, mas nem todo caso terá um condenado | "O arquivo do caso diz se há um ou dois objetivos. Com um só, caso resolvido é achar o culpado" |
| L7 | Dias depois, o código de 6 letras pode ter sido perdido. O servidor já prevê mostrar na TV o da cadeira vazia, mas a regra não conta. Outra pessoa poderia sentar ali e ler as anotações | Escrever a regra e pedir que alguém da sala confirme quem está voltando |
| L8 | Quem acertou os três itens num final parcial não recebe nem uma menção | A TV mostra "acertou os três itens", sem promoção |
| L9 | Guardar pista deixou de ter custo, então o esquecimento passa batido até o fim | Antes de fechar a pasta, a TV avisa "ainda há pistas guardadas", sem dizer de quem nem quais. A regra diz que dá para compartilhar até ali |
| L10 | Pausar durante a acusação dá tempo de conversa sem limite (linha 12) | Aceitar. O relógio é só para dar tensão, e o jogo não tem limite de tempo |

## Esconder pista e sabotar

- **Esconder não compensa.** Só diminui a chance de todos, e não há prêmio por ser o único promovido. Quem esconde por vaidade ainda precisa que mais da metade acerte.
- **Um só escondendo não trava o caso,** se for mantida a promessa de duas provas em cadeiras diferentes (PLANO, seção 4). Dois ausentes ou calados podem esconder as duas. Por isso M7 e L9 importam mais do que parecem.
- **Sabotar a acusação dos outros** só é possível falando, e mentir sobre o texto de uma pista já é proibido.
- **O ponto fraco é a pasta,** porque poucas pessoas decidem por todas (M4).
- **A simulação da v2 não prova nada disso.** A v3 está certa ao descartá-la.

## Quantos precisam acertar

| Contam na maioria | Precisam acertar | Se cada um acerta 60% das vezes |
|---|---|---|
| 2 | 2 | 36% |
| 3 | 2 | 65% |
| 4 | 3 | 48% |
| 8 | 5 | 59% |

A conta supõe que cada um decide sozinho. Numa sala que conversa, as respostas ficam parecidas e o número real será outro. Serve para comparar tamanhos de grupo, não para prever vitórias.

## Contradições entre os textos

| Texto A | Texto B | Ver |
|---|---|---|
| v2, linha 84: quem perdeu o sinal conta como erro. Não fala em ponto nem prazo, então a linha 92 da v3 não a cancela | v3, linha 22: o ausente não conta | G1 |
| v2, linha 27: "se não escolher, a vez passa" | v3, linha 31: sem limite, sem saída | G3 |
| v3, linha 42: todo grupo termina com todas as lembranças | v3, linha 11: o capítulo acaba com "Pronto" ou votação | M3 |
| Premissa, linha 25: precisa provar que foi a mesma pessoa | v3, linha 58: duas de três | M5 |
| v2, linha 131: a pista recebida vai sozinha para o Arquivo no fim da rodada | v3, linha 20: o grupo escolhe quem cuida, e nada mais | M7 |
| v2, linha 145: acusação lacrada vale depois de sair | v3, linha 22 | M8 |
| v2, linha 148: 1 ativo pode seguir | v3, linha 21: 2 presentes | M11 |
| Delegado, linha 28: na visita, só fala na passagem | Delegado, linha 25: fala na primeira vez que a pista entra no mural, e o mural segue aberto na visita | Durante a visita, a fala espera o capítulo seguinte |
| Delegado, linha 37: 4 falas fixas | v3: sete capítulos. Abertura, 5 passagens e acusação somam 7, se todos os capítulos do meio tiverem passagem | O próprio texto já marca como "a rever" |
| Delegado, linhas 39, 41, 62 e 66: "por rodada" e "o relógio da rodada" | v3: capítulos, com relógio só na acusação | Trocar as palavras |

**Sugestão geral:** quando a v3 for fechada, juntar tudo num documento só. "O que não aparece aqui continua como na v2" obriga cada agente a adivinhar qual frase antiga ainda vale, e G1 e G3 nasceram assim.

## O que não conferi

- **Com gente:** se a visita diverte, se o grupo se arrasta sem relógio e se "duas de três" é fácil. Só uma mesa de verdade responde.
- **Em aparelhos:** se a tela fica acesa numa conversa longa. G2 depende disso.
- **No servidor:** a v3 ainda não está toda programada. Não rodei os testes, porque há trabalho em andamento nesses arquivos.
- **No caso reescrito:** não sei quantas lembranças a visita terá, quais provas abrem cada uma nem o que a pasta aceita. Os números de G5 usam hipóteses minhas: 5 ou 6 lembranças, 12 ou 22 provas e 1 ou 2 provas que servem para cada uma.
- **As correções:** são propostas no papel e também precisam de teste.
