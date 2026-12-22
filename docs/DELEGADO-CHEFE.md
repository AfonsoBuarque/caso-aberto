# Delegado Chefe

Regra proposta pela Zelda em 21/12/2026, a partir de uma ideia do Afonso. Este arquivo vale para qualquer caso e não tem spoiler. As falas de cada caso são spoiler para quem vai jogar: ficam em `casos/<caso>/roteiro/delegado.md`, são escritas pelo Sherlock e revisadas pela Zelda. O Afonso pode ler. O Afonso aprova a voz, o visual e o custo.

**Voz:** C, escolhida pelo Afonso em 21/12/2026. Foi criada no Design de Voz só para este personagem e não é usada por mais ninguém no jogo. Ajustes da amostra: `eleven_v4`, estabilidade 0,5 e similaridade 0,75, iguais em todas as falas. Nenhuma fala nova é gravada antes do roteiro fechado e do custo aprovado. Detalhes em [VOZ-DELEGADO-proposta.md](VOZ-DELEGADO-proposta.md).

**Em uma frase:** o Delegado Chefe aparece na TV para dar contexto e animar a sala, mas nunca diz se o grupo está no caminho certo.

## 1. O princípio

A regra do mural continua valendo: o jogo nunca diz se uma pista é importante nem se uma ligação está certa. Por isso, a aparição do delegado não pode funcionar como um "acertou".

Para isso:
- **Ele comenta pistas de todos os tipos.** Isso inclui as que resolvem o caso, as pistas falsas importantes e as que não servem para nada.
- **Ele fala com a mesma confiança em todas.** O tom é o mesmo para pistas verdadeiras e falsas.
- **Ele comenta a pista, nunca a ligação.** Ligar, desfazer ou mudar a etiqueta de uma ligação nunca chama o delegado.
- **O silêncio também não ensina nada.** Muitas pistas não têm fala, e entre elas há pistas de todos os tipos.

## 2. Quando ele aparece

| Momento | Fala | Duração |
|---|---|---|
| Abertura | Apresenta o caso e cobra o grupo | 15 a 20 s |
| Início dos capítulos do meio | Uma frase de passagem ("O celular da vítima chegou da perícia") | 8 a 12 s |
| **Primeira vez que uma pista com fala entra no mural** | Comentário sobre a pista | 8 a 15 s |
| Início da acusação | "Hora de decidir. Cada um na sua mesa." | 5 a 8 s |

- **Numa visita** (regras v3, seção 2), ele fala só na passagem do capítulo. Não comenta as provas mostradas nem as lembranças que voltam, para não competir com quem está contando.
- Só a **primeira** vez que cada pista entra no mural na partida. Tirar e prender de novo não repete a fala.
- Na abertura, na passagem de capítulo e na acusação, a fala é a mesma em toda partida, independentemente do que o grupo fez.
- Ele não aparece na revelação. Quem conta o final é o narrador, como já está nas regras.

## 3. Quantas falas por caso

A regra vale para casos em capítulos (regras v3): uma fala fixa na abertura, uma em cada passagem de capítulo e uma na acusação. Comentários: 3 em cada capítulo que tem pista, escolhidos pelo roteirista. O capítulo da visita e o da decisão só têm a passagem, sem comentário. A acusação pode passar de 8 segundos, porque toda fala tem pelo menos 20 palavras.

**No caso 1 (7 capítulos, roteiro fechado em 21/12/2026), o roteiro tem 24 falas e o jogo usa 23, todas na voz C.** A D03, passagem para o capítulo da visita, ficou fora do jogo.

| Tipo | Quantidade | Observação |
|---|---|---|
| Abertura, passagens dos capítulos 2 a 6 e acusação | 7 | Fixas |
| Comentários de pista | 17 | 3 nos capítulos 1, 2, 4 e 5, e 5 no capítulo 6, para a mistura não ficar só em pistas que ajudam |
| **Total no roteiro** | **24** | 3.598 caracteres |
| **No jogo, sem a D03** | **23** | 3.426 caracteres, cerca de 4 minutos de voz |

O verificador confere a quantidade em `casos/<caso>/roteiro/delegado.md`. A versão antiga desta regra, de três rodadas, tinha 16 falas (4 fixas e 12 comentários) e não vale mais.

**Mistura dos comentários (corrigida em 21/12/2026):** vale a proporção, não um número fixo. A parte de pistas que ajudam entre as comentadas fica perto da parte de pistas que ajudam entre todas, no total e em cada capítulo, com no máximo 15 pontos percentuais de diferença. Entre as que não ajudam, entram pistas falsas importantes e pistas inúteis. Assim, ouvir o delegado não muda a chance de a pista ser importante. O verificador confere.

## 4. O que ele pode e o que não pode dizer

| Pode | Não pode |
|---|---|
| De onde a pista veio e como a polícia a conseguiu | Dizer ou insinuar que a pista é importante, decisiva ou falsa |
| Contexto da cidade, do lugar ou da pessoa, que já esteja no material ou seja inofensivo | Citar suspeito, arma ou local como resposta |
| Uma pergunta que faça o grupo pensar, valendo para mais de um suspeito | Confirmar ou negar uma ligação |
| Animar o grupo, sem cobrar tempo | Trazer um fato novo necessário para resolver o caso |

- **Informação nova só como complemento.** Se o comentário traz um dado novo, ele nunca é a única prova de nada. Cada conclusão continua com as duas provas independentes de sempre, que existem sem o delegado. O texto da fala também vai para o Arquivo como "Recado do delegado", para quem estava distraído.
- **A mesma receita em todas as falas de pista:** de onde a pista veio, uma observação de bastidor e uma pergunta aberta. Nenhuma fala explica como ler a pista nem destaca um detalhe dela. Se uma fala traz dado novo, as outras também trazem, em todos os tipos.
- **Pergunta que não aponta.** Cada pergunta cita pelo menos dois suspeitos que continuam possíveis naquele momento, e nunca um suspeito já descartado ao lado de um que segue em jogo.
- **Pista falsa sem empurrão.** A fala não reforça a leitura errada nem a certa: o jogo não mente e não corrige.
- **Mesmo tamanho e mesma voz.** A média de palavras é parecida entre os tipos, e a gravação usa as mesmas configurações em todas as falas.
- **Equilíbrio entre suspeitos.** As perguntas que ele faz se espalham pelos seis suspeitos, para nenhum parecer escolhido.
- **Tamanho:** de 20 a 40 palavras, ou seja, de 8 a 15 segundos de voz.

## 5. Como ele entra na tela

- Entra num quadro no canto inferior esquerdo da TV, por cima da sala, sem cobrir o mural nem o relógio.
- Fala, e a legenda aparece embaixo dele, também para quem não ouve bem.
- Uma aparição por vez. Se duas pistas com fala entram juntas, a segunda espera a primeira terminar. Entre duas aparições, no mínimo 30 segundos. Se a fila passar de 2 falas, a mais antiga vai direto para o Arquivo, sem voz.
- Ele espera a resposta de um suspeito e o "Mostrar na TV" terminarem.
- Se o caso tiver relógio, ele não para enquanto o delegado fala.
- **O rosto não dá pista.** A expressão depende só do momento da partida: neutra na abertura e nos comentários de pista, desconfiada no início dos capítulos do meio e apressada só na acusação. Nunca depende do tipo da pista.
- Na acusação e na revelação, ele não comenta pistas.

## 6. No protótipo (etapa 2)

Imagem e texto provisórios, sem voz. O servidor manda o evento "delegado aparece" só com um id opaco, o texto e, depois, o áudio, nunca com o tipo da pista nem a ordem do roteiro; a TV mostra o quadro com a legenda pelo tempo da fala. Usar um caso de teste provisório com falas de exemplo marcadas "exemplo".

## 7. Para testar com gente

1. O grupo tenta adivinhar a importância da pista pela aparição do delegado?
2. 23 falas são poucas ou demais para o caso inteiro?
3. O quadro no canto atrapalha a leitura do mural?
