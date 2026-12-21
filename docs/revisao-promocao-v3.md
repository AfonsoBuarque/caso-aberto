# Revisão da regra de promoção por primeiro registro (v3)

GLaDOS, 21/12/2026. Análise no papel da seção 4 de [REGRAS-v3-proposta.md](REGRAS-v3-proposta.md) e da decisão 14 de [PLANO.md](PLANO.md): **"é promovido quem registrou primeiro a prova no sistema"**. Sem spoiler (não cita nada do caso 1). As regras e o plano não foram alterados; não houve commit.

**Resumo:** sim, do jeito que está escrita, a regra abre brechas sérias e reintroduz o incentivo de **esconder pista** e de **não conversar em voz alta**, duas coisas que a v3 tinha eliminado. Encontrei **4 problemas graves**, **6 médios** e **5 leves**. Todas as travas sugeridas preservam a decisão do Afonso; só uma (velocidade vs cooperação) depende de escolha dele.

> **O que foi testado:** análise do texto e contas de probabilidade simples feitas por programa (valores ilustrativos). Nada foi testado com gente, em aparelho ou no servidor.

---

## 1. Tamanho do risco no chute (exemplos ilustrativos)

Mesmo sem olhar o caso 1, dá para ver por que **chutar rápido** compensa: como todos ganham se o resto do grupo acertar, o apressado tem **risco pessoal quase zero**.

| Cenário ilustrativo | Chance de roubar a promoção no chute |
|---|---|
| Pasta com **15 pistas** e **2 aceitas** por pergunta (1 chute em cada uma das 3 perguntas) | **34,9%** |
| Pasta com **15 pistas** e **3 aceitas** por pergunta (1 chute em cada uma das 3) | **48,8%** |
| Pasta com **20 pistas** e **4 aceitas** por pergunta (1 chute em cada uma das 3) | **48,8%** |
| Pasta com **30 pistas** e **2 aceitas** por pergunta (1 chute em cada uma das 3) | **18,7%** |
| Acusação com **4 combinações** restantes (1 apressado) | **25,0%** |
| Acusação com **2 combinações** restantes (1 apressado) | **50,0%** |
| Acusação com **2 combinações** restantes (2 apressados chutam no susto) | **75,0%** |
| Acusação com **2 combinações** restantes (3 apressados chutam no susto) | **87,5%** |

*Fórmulas:* pasta = `1 - (1 - k/N)^3` (aproximação independente, 1 tentativa por pergunta); acusação = `1 - (1 - 1/m)^r`, onde `m` é o número de combinações restantes e `r` o de apressados.

---

## 2. Problemas graves (4)

| ID | Brecha | Exemplo de partida | Trava sugerida e custo no ritmo |
|---|---|---|---|
| **P1** | **Tiro de metralhadora na pasta de revisão.** Com 3 perguntas e "primeiro a registrar **uma** evidência correta", o jogador faz 3 chutes (1 por pergunta) assim que a pasta abre. Como errar não desclassifica, basta acertar 1 de 3 para levar a promoção do objetivo inteiro. | Assim que o capítulo da pasta abre, Raposa joga 3 pistas comuns ao acaso nas 3 perguntas. Se 1 estiver na lista aceita, ela já garantiu a promoção sem ler o caso. | **Trava:** (a) promoção da pasta só vale para quem acertar **todas as perguntas necessárias** (ex.: 2 de 3) **ou** um erro em qualquer pergunta **desqualifica a pessoa para promoção naquele objetivo** (ela continua podendo ajudar o grupo); (b) se o caso aceita provas duplas, só contar prova **completa**, não peça isolada. **Custo no ritmo:** baixo (só pede confirmação *"este é seu registro para promoção"*). |
| **P2** | **Volta o incentivo de esconder pista.** A seção 4 afirma que *"esconder pista não traz vantagem"*, mas isso deixou de ser verdade: quem segura uma pista pessoal decisiva por 20 segundos registra primeiro e depois compartilha para a maioria ganhar. | Gato recebe no celular a pista final que fecha o culpado. Em vez de compartilhar na hora, ele lacra a resposta primeiro e só então aperta "Compartilhar". | **Trava:** no servidor, só concorre como "primeiro" quem **não tiver pista pessoal guardada** no instante do registro (com aviso neutro antes de confirmar: *"Você tem pistas guardadas. Compartilhar todas agora?"*). **Custo no ritmo:** zero para quem joga limpo; desarmado o atalho de esconder. |
| **P3** | **Corrida do botão "Lacrar" na acusação.** Com 2 a 4 combinações sobrando, o apressado tranca o palpite antes de o grupo fechar a conversa; mesmo no fim, o reflexo vence a dedução. | Quando sobram 2 suspeitos, Lupa escolhe um sem esperar a leitura da última prova e lacra. Se errar, os outros ainda ganham o caso por ela; se acertar (50%), leva a promoção sozinha. | **Trava:** (a) só liberar a acusação quando o grupo abrir a etapa final (todas as pistas já distribuídas); (b) exigir **pelo menos 1 evidência anexada** que sustente o palpite (chute sem prova ainda conta para a maioria, mas não concorre à promoção). **Custo no ritmo:** baixo a médio (+10 a 20 s por jogador na acusação; cabe nos 5 min). |
| **P4** | **Contradição entre a pasta da seção 3 e a seção 4.** A seção 3 descreve **3 espaços compartilhados na TV** (*"trocar a escolha de outra pessoa pede dois detetives"*). A seção 4 diz *"cada detetive tem um registro por pergunta da pasta"*. Não dá para saber se o registro de um trava a vaga do grupo ou se há registros individuais separados. | Lupa coloca uma pista errada na vaga 1 para ser rápida. Agora Coruja precisa de mais um detetive só para corrigir o erro na TV. Ou, se Lupa acertou no chute e alguém troca a vaga por outra prova certa depois, não está claro quem é o "primeiro". | **Trava:** separar **pasta do grupo** (na TV, coletiva, com regra de troca) do **registro individual de promoção** (no celular, secreto, 1 por objetivo). Assim um apressado nunca trava o trabalho da sala. **Custo no ritmo:** baixo (um toque extra no celular, sem engessar a TV). |

---

## 3. Problemas médios (6)

| ID | Brecha | Exemplo / impacto | Trava sugerida e custo no ritmo |
|---|---|---|---|
| **P5** | **Vantagem de mão pessoal (sorte do sorteio).** Quem recebe a última pista decisiva no celular lê antes dos outros (10 a 60 s de vantagem), mesmo querendo jogar limpo. Em grupos onde a quantidade de pessoais varia entre cadeiras, a chance também é desigual. | No último capítulo, só a cadeira 3 recebe a prova que derruba o último inocente. Ela registra antes mesmo de o restante ver o texto na TV. | **Trava:** abrir a etapa de registro individual só **depois** que todos tocarem em "Pronto" na leitura (ou após o compartilhamento automático aprovado no fim do capítulo). Para o sorteio desigual, nivelar a quantidade de pessoais por cadeira sempre que der. **Custo no ritmo:** baixo (evita atropelar quem não viu a pista). |
| **P6** | **Quem joga mais rápido, tem celular melhor ou Wi-Fi mais estável sempre vence.** A regra diz *"nunca há empate"* e usa o milissegundo de chegada no servidor. Tela apagada (sem HTTPS na rede de casa), aparelho lento ou leitor cuidadoso viram desvantagem permanente. | Duas pessoas chegam juntas à conclusão e tocam quase no mesmo segundo. Um atraso de 0,3 s no Wi-Fi entrega a promoção sempre ao mesmo amigo. | **Trava (escolha do Afonso):** manter a ordem do servidor com uma **janela de chegada curta** (ex.: 10 s) em que todos que acertarem dividem a promoção — ou manter 1 só e aceitar que velocidade faz parte do jogo. **Custo no ritmo:** zero. |
| **P7** | **Ouvir alguém raciocinar em voz alta e clicar antes.** A regra diz que *"falar a resposta em voz alta não dá vantagem"*, mas isso só vale para quem já lacrou. Quem **pensa em voz alta** para ajudar a sala entrega a conclusão no meio da frase para um ouvinte quieto de dedo rápido. | Coruja vai explicando: *"espera, se aquela hora era gravada, então quem tinha tempo..."*. Antes de ela terminar, Raposa liga o último ponto no celular e lacra em silêncio. | **Trava:** exigir **evidência anexada** (ver **P3**) ajuda, mas **não elimina** o problema enquanto houver corrida de tempo. A única solução completa é promover quem acertou com prova antes da revelação, sem disputa de relógio (ver seção 5). **Custo no ritmo:** zero; é decisão de design do Afonso. |
| **P8** | **Cuidador de ausente ganha duas mãos.** Pela seção 1, o cuidador lê até as pistas **novas** do ausente. Isso dobra a chance dele ver primeiro a peça-chave e registrar antes dos demais. | Numa mesa de 4 em que 1 faltou, o cuidador tem o dobro de pistas pessoais novas para correr até a pasta ou acusação. | **Trava:** o cuidador só vê/compartilha as pistas do ausente **na hora em que as coloca no Arquivo para todos** (ou não pode registrar para promoção enquanto estiver com pista do ausente não compartilhada). **Custo no ritmo:** zero. |
| **P9** | **Falta definir quando se pode lacrar, trocar ou ir à 2ª chance.** Se a acusação puder ser trocada, o apressado tranca cedo e corrige depois. Se houver *"a equipe está dividida"* (segunda chance), não fica claro se vale o 1º da primeira tentativa ou da segunda. E quem *"lacra e sai"* cedo pode vencer quem ficou para conferir. | Na primeira votação, só Lupa acerta (a equipe divide e vai à 2ª chance). Na segunda, Coruja acerta primeiro. Quem leva a promoção? | **Trava:** deixar escrito: (a) acusação lacrada é **definitiva** naquela rodada; (b) na 2ª chance, continua valendo quem acertou primeiro **em qualquer** rodada válida (ou zera tudo — escolher uma só); (c) se a pessoa saiu depois de lacrar certo, a promoção dela vale (coerente com a seção 1). **Custo no ritmo:** zero. |
| **P10** | **Trava por tempo no erro (se adotada).** Bloquear a pergunta **para o grupo** quando alguém erra pune a sala inteira por um clique apressado. Bloquear **só para quem errou** (ex.: 2 min) não impede que 1 chute sortudo vença antes. | Raposa clica errado e a pasta tranca por 2 minutos na TV; os outros ficam parados esperando o cronômetro. | **Recomendação:** não usar trava por tempo para o grupo. Se quiser uma espera, que seja **só para quem errou**, ou melhor ainda: **1 tentativa elegível por objetivo** (errou, continua ajudando o grupo, mas perde a chance de ser 1º naquele objetivo). **Custo no ritmo:** zero para a sala. |

---

## 4. Problemas leves (5)

| ID | Ponto | Correção sugerida |
|---|---|---|
| **P11** | **Pode ganhar as duas promoções?** A regra diz *"no máximo dois por caso"*, mas não diz se a mesma pessoa pode acumular pasta + acusação. | Escrever explicitamente se pode (mais fiel a "quem registrou primeiro") ou se cada pessoa ganha no máximo 1 (espalha melhor o mérito na sala). |
| **P12** | **Vazamento acidental pela tela.** A TV não avisa quem foi primeiro, ótimo. Mas nenhum ícone no celular (check verde, som diferente, botão desativado só quando acerta) pode denunciar se o registro foi aceito como correto. | Resposta visual idêntica para registro certo e errado até a revelação (*"Registrado"*). Testar na etapa 2. |
| **P13** | **Histórico após troca ou desfazimento.** Se Lupa acerta na pergunta 1, alguém troca por outra pista errada e depois Coruja repõe a certa, quem é "primeiro"? | Definir: vale o primeiro registro correto da pessoa, ou só se a resposta final continuar correta? Mais simples: no registro individual (ver **P4**), não existe troca de outra pessoa. |
| **P14** | **Pausa entre dias diferentes.** Um grupo pode pausar antes do capítulo decisivo e retomar dias depois com alguém ausente (ou entrando mais tarde). | Já coberto se valer o registro na hora do servidor e só quando todos os presentes do dia tiverem acesso às pistas abertas (ver **P5**). |
| **P15** | **Alinhamento entre `REGRAS-v3` e `PLANO.md`.** A decisão 14 ainda está como provisória e aponta este estudo. | Depois que o Afonso escolher as travas, atualizar os dois documentos juntos para não sobrar regra duplicada ou diferente. |

---

## 5. Pacote recomendado (e a pergunta real para o Afonso)

### Combinação mínima para fechar quase todas as brechas, com baixo custo no ritmo

1. **Separar pasta do grupo (TV) e registro individual de promoção (celular)** (**P4**). Ninguém trava a sala com palpite apressado.
2. **Proibir corrida com pista escondida:** se você ainda tem pista pessoal guardada (sua ou de ausente que você cuida), não concorre como primeiro; o celular avisa antes de confirmar (**P2**, **P8**).
3. **1 tentativa elegível por objetivo, com erro desclassificando só para promoção:** errou, ainda ajuda o grupo normalmente, mas perde o título de "1º" naquele objetivo (**P1**, **P10**).
4. **Exigir prova anexada na acusação** e só aceitar **provas completas** na pasta (**P1**, **P3**). Chutar nome sem prova conta para a maioria, não para promoção.
5. **Só abrir o registro da acusação quando o capítulo final for aberto para todos** (e, na pasta, só aceitar depois que a prova completa estiver disponível) (**P3**, **P5**).
6. **Tela neutra até a revelação** (**P12**) e regra clara para 2ª chance e acúmulo de promoções (**P9**, **P11**).

**Custo total no ritmo:** cerca de **10 a 20 segundos a mais por pessoa** no fechamento da acusação e **um toque de confirmação** ao registrar na pasta. Nenhum cronômetro extra travando a conversa.

### Ponto que só o Afonso pode decidir

Mesmo com todas as travas acima, uma disputa por **quem registra primeiro** continua premiando quem **clica em silêncio** sobre quem **pensa em voz alta e ensina o grupo** (**P7**), e continua favorecendo quem tem **celular/Wi-Fi mais rápido** (**P6**). Vale apresentar duas escolhas ao Afonso:

| Opção | Como funciona | Vantagem | Preço |
|---|---|---|---|
| **A. Ordem exata + travas 1–6** | Literal da decisão 14: no máximo 1 promovido por objetivo, na ordem do servidor | Tensão e prêmio claro para o primeiro | Ainda favorece dedo rápido e leitor silencioso |
| **B. Janela justa + travas 1–6** | Todos que acertarem com prova dentro de 10–15 s após o 1º (ou sem disputa de tempo) dividem a promoção | Mata lag de Wi-Fi e reduz medo de pensar em voz alta | Pode promover mais de 1 pessoa por objetivo |
