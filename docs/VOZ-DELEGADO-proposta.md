# Voz do Delegado Chefe: proposta

Proposta do Sonic, 21/12/2026, para a regra em `docs/DELEGADO-CHEFE.md`. Atualizada no mesmo dia com a **escolha da voz C pelo Afonso** (seção 3) e a conta fechada de voz do caso 1 (seção 6). Este arquivo não tem spoiler. A lista final de falas, que tem spoiler, ficou em `casos/caso-01/audios/lista-de-falas.md`.

**Em uma frase:** um homem de uns 58 anos, voz grave e um pouco rouca, fala seca e sem pressa, gravado com o modelo Eleven v4; a voz fechada do caso 1 custa 5.841 créditos na taxa medida e cabe no saldo de hoje, inclusive com a trilha e os efeitos.

## 1. O modelo eleven_v4 existe? (conferido na documentação oficial)

Sim. O id é `eleven_v4`, aceito em "Create speech" e "Stream speech". Conferi também na API da nossa conta, que lista o modelo.

| Ponto | O que a documentação e a API dizem |
|---|---|
| Português | Sim, "Portuguese (pt)". A voz mantém o sotaque regional da voz de referência, inclusive "Brazilian Portuguese". |
| Custo | Medido na nossa conta: cerca de 0,4 crédito por caractere. A página geral de preços diz 1 (ver seção 6). O `eleven_v4_turbo` custa metade, mas é menos caprichado. |
| Ajustes aceitos | Estabilidade e Similaridade. **Não** aceita os ajustes Style e Speed, nem SSML (as marcas de pausa do tipo `<break>`). |
| Pausas e emoção | Por pontuação (reticências) e "audio tags" entre colchetes, como `[sighs]` (suspira) e `[exhales]` (solta o ar). A própria documentação diz que as tags "ainda não são perfeitas". |
| Tamanho por pedido | A API diz 100.000 caracteres; a página de preços diz 10.000. Irrelevante para nós: cada fala tem uns 250. |
| Vozes que funcionam | Vozes da biblioteca, clones e vozes criadas no Design de Voz (modelo `eleven_ttv_v4`). |
| Aviso | "Eleven v4 is under active, continuous development": o modelo pode mudar com o tempo. Por isso, gravar todas as falas de um caso no mesmo dia, com os mesmos ajustes. |

Fontes: [Eleven v4](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4), [O que é o Eleven v4](https://elevenlabs.io/docs/help-center/product/core-capabilities/text-to-speech/what-is-eleven-v4), [Modelos](https://elevenlabs.io/docs/overview/models), [Preços da API](https://elevenlabs.io/pricing/api), [Design de Voz](https://elevenlabs.io/docs/eleven-creative/voices/voice-design).

## 2. O timbre

| Item | Proposta |
|---|---|
| Gênero e idade | Homem, entre 55 e 60 anos |
| Sotaque | Brasileiro neutro, sem marca forte de região |
| Altura da voz | Grave médio (barítono), com um pouco de rouquidão |
| Atitude | Autoridade cansada: firme, seca, sem pressa, sem gritar. Já viu muita coisa e não se impressiona |
| Ritmo | Calmo, com pausas curtas antes da frase final |
| O que evitar | Voz de locutor de rádio aveludada, voz de trailer épico, voz de "Deus" ou de vilão |

**Clima "Plantão da madrugada":** a voz é de quem está no plantão desde o fim da tarde, com chuva lá fora. Rouca, baixa e próxima, quase confidencial, sem nenhum tom heroico. A voz é gravada seca, sem eco nem chuva. Quem põe a delegacia em volta dela é o ambiente da TV (ver `docs/SOM-proposta.md`), que abaixa um pouco quando ele fala.

**Por que não "locutor de rádio":** o resumo sem spoiler do caso 1 gira em torno de uma voz de rádio conhecida na cidade. O delegado precisa soar como outra pessoa, nunca como essa voz.

**Mulher como alternativa:** uma "delegada" também funciona. Vale a pena se o narrador acabar sendo um homem de voz grave, porque aí a diferença entre os dois fica imediata.

## 3. A voz escolhida: C

**O Afonso escolheu a voz C em 21/12/2026.** Ela é só do Delegado Chefe: ninguém mais no jogo usa.

- **Onde está:** salva na conta da ElevenLabs como "Caso Aberto - Delegado Chefe" (id `CLgiBRBQO2WYKszwt076`), em 1 das 10 vagas. Conferido na API. Guardar e renomear não custou crédito.
- **Ajustes fixos em todas as falas:** `eleven_v4`, estabilidade 0,5 e similaridade 0,75.

### As três candidatas (registro; nenhuma imita pessoa real)

As duas primeiras são vozes da biblioteca da ElevenLabs, de dubladores brasileiros que as cederam. Ambas têm verificação para português com o `eleven_v4`. Descartei vozes que se vendem como "parecida com" alguém famoso ou como "voz de Deus".

| # | Voz | Por que | Risco |
|---|---|---|---|
| A | **Eliel** (biblioteca), "Deep, Gravelly and Commanding", meia-idade, pt-BR | Rouca e firme, é a mais perto da "autoridade cansada" | Muito usada em vídeos no YouTube (88 mil usos): pode soar "já ouvi isso" |
| B | **Sergio** (biblioteca), "Deep, Resonant and Clear", sênior, pt-BR | Mais velho, sério e decidido | Tem um pé no estilo "locutor de manchete"; é a que mais pode lembrar rádio |
| C | **Voz própria no Design de Voz** (`eleven_ttv_v4`) | Única, feita para o personagem, não toca em vídeo de ninguém | A primeira rodada pode errar o sotaque; talvez precise de 2 rodadas |

A e C foram testadas lado a lado (seção 7). A B não foi gerada, por causa do risco de lembrar rádio.

Descrição para o Design de Voz (em inglês, que o modelo entende melhor):

> Brazilian Portuguese man in his late fifties, a veteran police chief on a long night shift in a big rainy city. Neutral Brazilian accent. Low baritone, slightly husky and worn. Tired but firm authority, someone who has seen too much and is no longer impressed. Dry, unhurried, deliberate delivery, close and almost confidential, never heroic. Close microphone, clean studio sound, no reverb, no music, no rain.

Não uso as vozes que já estão na conta (são do OnlyChurch), para o jogo não soar como os vídeos.

## 4. Convivência com o narrador

O narrador ainda não tem voz escolhida. Para os dois não se confundirem na TV:

| | Delegado Chefe | Narrador (sugestão) |
|---|---|---|
| Altura | Grave, rouco | Médio, limpo |
| Ritmo | Seco, pausado | Fluido, contador de história |
| Distância | Perto do microfone, sem eco | Um pouco mais de ambiente |
| Quando fala | Durante as rodadas, no quadro do canto | Abertura do caso e revelação |

- Eles quase nunca falam no mesmo momento: o delegado não aparece na revelação.
- Escolher as duas vozes juntas, ouvindo a frase de teste de um logo depois da do outro.
- Volume: as duas vozes no mesmo nível (cerca de −16 LUFS, uma medida de volume percebido, com pico máximo de −1 dB), e a trilha abaixa uns 8 dB enquanto ele fala. Assim a fala funciona na TV e no celular.

## 5. Regra do mural aplicada ao som

A regra diz que ele fala "com a mesma confiança em todas as pistas". No som, isso quer dizer:

- **Os mesmos ajustes em todas as falas** (Estabilidade e Similaridade fixas).
- **As mesmas tags de emoção para todas as pistas.** Nada de `[surprised]` só numa pista que importa: isso entregaria a resposta pelo tom. Proponho uma lista curta e fixa de tags (por exemplo, só `[sighs]` e `[exhales]`), usada em pistas de todos os tipos.
- **Mesmo volume e duração parecida** em todos os comentários.
- Se uma fala sair mais animada ou mais séria que as outras, regravo, mesmo que o texto esteja certo. A GLaDOS pode conferir isso ouvindo as falas sem saber o tipo de cada pista.

## 6. Custo da voz do caso 1, com 7 capítulos

Atualizado em 21/12/2026 com a conta fechada do Sherlock. A última correção, no mesmo dia, mudou a narração e várias falas do delegado: o total subiu 253 caracteres, de 14.348 para 14.601. Nada foi gerado e nada foi gasto.

### Custo final (21/12/2026, roteiro fechado)

Lista final: **98 falas**, 23 delas do Delegado. O jogo (`casos/caso-01/jogo/caso.json`) tirou a D03, passagem para o capítulo da visita, e o roteiro ainda tem 24. Sem a D03 saem 172 caracteres: o texto fica com **14.429**. O plano agora é o Creator, com 149.056 créditos, e a taxa medida nele continuou em cerca de 0,44.

| | Taxa medida (0,44) | Taxa cheia (1), a pedida pelo Afonso |
|---|---|---|
| Só a voz (14.429 caracteres) | cerca de 6.350 | 14.429 |
| Voz + trilha e efeitos (13.500) | cerca de 19.850 | 27.929 |
| Contra o saldo de 147.938 | Cabe | Cabe, com 120 mil de sobra |

Sem regravação. Nada do caso foi gravado.

### A taxa por caractere

| De onde vem | Créditos por caractere | Peso |
|---|---|---|
| As 4 falas da amostra (338 caracteres, 136 créditos) | 0,40 | **Medição de uma amostra pequena** |
| 25 falas anteriores da conta, de 17/12, com o mesmo modelo | 0,40 | Reforça a medição |
| 31 falas mais antigas da conta, de 05 a 13/12 | 0,44 | A taxa já foi um pouco diferente |
| [Tabela de preços da API](https://elevenlabs.io/pricing/api): o Starter inclui 75.000 caracteres do v4, e o plano tem 30.000 créditos | 0,40 (conta minha) | Indica que é o preço normal do plano, não uma promoção |
| [Página geral de preços](https://elevenlabs.io/pricing): "Eleven v4 também custa 1 crédito" pela API | 1,00 | Contradiz a tabela acima |

**Leitura:** 0,4 é o cenário mais provável. Como as duas páginas oficiais se contradizem, o cenário de 1 crédito fica como teto. O Design de Voz (criar uma voz nova) custou 1 crédito por caractere na amostra: 103 créditos por 103 caracteres.

### O que o Sherlock fechou

Contagem do texto pronto, no ritmo de 14 caracteres por segundo. A previsão anterior (cerca de 17.500) fica substituída por esta.

| Parte | Caracteres | Duração |
|---|---|---|
| Josué, visita e lembranças | 4.187 | cerca de 5 minutos |
| Os seis suspeitos | 3.378 | |
| Delegado Chefe (voz C) | 3.598 | |
| O resto: abertura, trechos de áudio e narração final | 3.438 | |
| **Total** | **14.601** | **cerca de 17 minutos** |

O texto "No capítulo anterior" é legenda, não voz, e não entra. A soma das quatro partes dá exatamente 14.601. Dentro do resto, a narração foi de 979 para 1.027 caracteres. Josué e os suspeitos não mudaram.

**O que esta conta não inclui**, e é suposição minha:

- Escolher as vozes que faltam: criar uma voz custa 1 crédito por caractere da descrição (medido: 103 créditos numa rodada). Quatro vozes novas, uma ou duas rodadas, dão 400 a 800 créditos. Testar vozes da biblioteca soma mais algumas centenas. No total, **cerca de 500 a 1.600 créditos à parte**.
- Uma segunda gravação. Se metade das falas precisar ser refeita, soma cerca de metade do custo. Se todas forem refeitas, o custo dobra.

### Os dois cenários contra o saldo

Saldo lido de novo na API em 21/12/2026, só consulta: **28.056 créditos** (1.944 já usados de 30.000). Não mudou.

**Decisão do Afonso no mesmo dia:** não reservar nada desse saldo para o OnlyChurch. O caso 1 pode usar os 28.056, com trilha e efeitos, sem esperar a renovação de 14/01. Se faltar, ele sobe o plano. Nada foi comprado. Nada é gravado antes de o roteiro fechar (o verificador precisa passar, e o Sherlock ainda corrige o que a GLaDOS achou) e de ele aprovar o custo final.

A conta é 14.601 × 0,4 = 5.840,4, arredondada para cima em 5.841. Josué: 4.187 × 0,4 = 1.674,8, arredondado em 1.675. Sem a escolha das vozes e sem regravação. Esta correção não gastou crédito.

| Cenário | O texto | Parte do saldo | Cabe? | Só Josué (já incluso) |
|---|---|---|---|---|
| **0,4 crédito por caractere** (medido, o mais provável) | 5.841 | 21% | Sim. Sobram 22.215 | 1.675 |
| **1 crédito por caractere** (teto) | 14.601 | 52% | Sim. Sobram 13.455 | 4.187 |

**Com a trilha e os efeitos** (mais 13.500 créditos numa tomada, ainda sem aprovação, ver `SOM-proposta.md`):

| Cenário | Voz + som | Cabe no saldo de hoje? |
|---|---|---|
| 0,4 crédito por caractere | 19.341 | Sim. Sobram 8.715. Com a escolha das vozes (500 a 1.600), sobram 7.115 a 8.215 |
| 1 crédito por caractere | 28.101 | Não. Faltam 45. Com a escolha das vozes, faltam 545 a 1.645 |

**Conclusão:** na taxa medida, voz, som e a escolha das vozes cabem no saldo inteiro, com folga. Na taxa cheia, a voz sozinha cabe, mas voz mais trilha e efeitos passam do saldo em 45 créditos.

- **O que estoura:** 14.601 (voz na taxa cheia) mais 13.500 da trilha e dos efeitos dá 28.101. O saldo é 28.056. Faltam 45, antes mesmo da escolha das vozes. Com ela, faltam 545 a 1.645. A Zelda pediu para ser avisada disso antes de qualquer troca de plano.
- **Se a taxa cheia for a verdadeira:** o plano Starter não vende crédito avulso. O Creator tem 121.000 créditos por mês por US$ 22, com o primeiro mês a US$ 11, sem impostos (página oficial em 21/12/2026). A decisão de subir é do Afonso. Nada foi comprado.
- **O saldo renova** em 14/01/2027, às 18h03, com mais 30.000 créditos. Isso não é mais uma espera obrigatória. O caso pode gastar agora.

### As vozes cabem nas vagas?

**Cabem, se a maior parte vier da biblioteca.** O Sherlock lista 14 vozes diferentes. Restam 5 vagas. Só voz criada ou clonada ocupa vaga; voz da biblioteca não ocupa. Conferido na conta.

| Personagem | De onde vem | Vaga | Por quê |
|---|---|---|---|
| Delegado Chefe | Voz C, já salva | Já ocupada | Escolha do Afonso |
| Josué, 62 anos | Design de Voz | 1 | Precisa soar diferente do delegado, e os dois são graves |
| Narrador | Design de Voz | 1 | Fica o caso inteiro ao lado do delegado |
| Anselmo (rádio de 1998) | Design de Voz | 1 | A voz conhecida da cidade. Não pode lembrar o delegado |
| Téo (podcast de 2026) | Design de Voz | 1 | Trecho longo, homem mais novo |
| Os 6 suspeitos | Biblioteca | 0 | Nenhum pode soar mais caprichado que o outro |
| Porteiro de hoje | Biblioteca | 0 | Não pode soar como o Josué |
| Ouvinte | Biblioteca | 0 | Fala curta |
| Alto-falante | Filtro, não é voz nova | 0 | A mesma fala, abafada, como caixa de som |
| **Vagas novas** | | **4 das 5** | **Sobra 1** |

- Se o alto-falante for outra pessoa, e não um filtro, essa pessoa vem da biblioteca.
- Se Téo, Anselmo, o porteiro, o ouvinte e o alto-falante precisarem todos de voz exclusiva, faltam vagas: são 13 vozes novas para 5 lugares.
- Risco da biblioteca: a voz pode aparecer em vídeos de outras pessoas. Vou evitar as mais usadas.

**Josué ao lado do Delegado:** os dois são homens de idade parecida, então a diferença precisa vir do jeito de falar.

| | Delegado Chefe | Josué |
|---|---|---|
| Altura | Barítono (cerca de 110 Hz), rouco | Um pouco mais aguda, macia, com o ar de quem tem 62 anos |
| Jeito | Seco, firme, de quem manda | Simples, calmo, de quem procura a palavra |
| Pausas | Curtas, antes da frase final | Mais longas, no meio da frase, enquanto lembra |

O tom de Josué é o mesmo em todas as lembranças, também nas que têm erro: a voz não pode avisar que a memória está trocada.

## 7. Amostra gerada em 21/12/2026

Vozes A (Eliel) e C (Design de Voz), com as mesmas configurações: `eleven_v4`, estabilidade 0,5 e similaridade 0,75.

**Frase 1:**
> [sighs] Detetives, a noite vai ser longa. Ninguém sai desta sala sem um nome.

**Frase 2:**
> [exhales] Isto chegou da perícia agora há pouco. Olhem com calma antes de pendurar no mural.

| Item | Créditos |
|---|---|
| Design de Voz da C: uma rodada, 3 opções | 103 |
| 4 falas (31 + 37 em cada voz) | 136 |
| **Total** | **239**, com teto aprovado de 600 |

Os arquivos estão em `audio/amostras/delegado/`. O saldo foi de 28.295 para 28.056.

**Resultado:** o Afonso escolheu a voz C.

**Próximo passo:** nenhuma fala do caso é gravada antes de o roteiro fechar (verificador em ordem e as correções da GLaDOS feitas) e de o Afonso aprovar o custo final. Na taxa cheia, a trilha junto com a voz já passa do saldo em 45 créditos.
