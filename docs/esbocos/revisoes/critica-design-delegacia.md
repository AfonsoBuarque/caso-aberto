# Crítica: três direções da delegacia (Caso Aberto)

**Tela:** mural da TV (1920x1080) e celular (390x844), três direções: A moderna, B antiga, C galpão
**Tarefa:** a pessoa no sofá, a 3 m, lê as evidências e as ligações do mural; no celular, prende e liga duas pistas
**Fonte:** 10 PNGs em `Shared/Transfers/58002d9a-f21e-4f9c-891f-3b6dbd243b14/`. A página `concept-delegacia.html` tem só 7 cores e nenhum script; li o código, não renderizei.

**Como medi:**
- Contraste: estimativa visual a partir das imagens. Não há leitor de pixels neste ambiente. Os 2,9:1 de C são do autor.
- Tamanho a 3 m: supus TV de 55 pol. (1920 px ≈ 1,2 m, então 1 px ≈ 0,64 mm). Maiúscula de ~25 mm lê bem a 3 m, o que dá ~39 px de altura de maiúscula na tela.
- Confirmado na imagem: a faixa de jogadores cobre só a foto da sala, não o mural (o mural termina em y≈760 e a faixa começa em y≈990).

---

## Direção A: delegacia moderna (noite de chuva)

| # | Impacto | Esforço | Onde | Problema | Mudança |
|---|---|---|---|---|---|
| 1 | 2 | 1 | Caixas laterais (timer, Mural, Arquivo do caso) | Painéis escuros sobre a sala escura: o corpo some, só o cabeçalho azul se destaca | Fundo `#0c1622` a 92% de opacidade e borda de 2 px `#5a7a94` |
| 2 | 2 | 1 | Faixa inferior, "Bússola" e "caso com Raposa" | Texto cinza apagado sobre fundo escuro, estimado abaixo de 3:1 | Texto `#f5f6f4` a 100%; a cor do jogador fica só na barra lateral |
| 3 | 2 | 1 | "por X" e "exemplo" nos cards | Maiúscula de ~10 mm, bem abaixo dos ~25 mm para 3 m | "por X" de ~20 px para ≥28 px; tirar "exemplo" de cada card e manter o selo EXEMPLO da legenda |
| 4 | 2 | 2 | Mural cheio: arco Corvo (4 a 12) | O símbolo de horário do Boné (8) fica em cima do arco | Deslocar o símbolo para fora da linha, com fundo sólido de ≥64 px |

**Pontos fortes:** o melhor contraste do mural. Cards claros contra o quadro escuro são legíveis de longe. Azul frio e chuva reforçam o clima sério.

---

## Direção B: delegacia antiga (cortiça, fim de tarde)

| # | Impacto | Esforço | Onde | Problema | Mudança |
|---|---|---|---|---|---|
| 1 | 2 | 1 | Pontos de ligação no topo dos cards creme | Brancos sobre creme: somem (confirmado na imagem) | Pino `#2a1a0e` com halo creme de 2 px |
| 2 | 2 | 2 | Luz e cor do ambiente | Luz âmbar forte e sala quente: clima aconchegante, não tenso; a luz compete com o mural | Escurecer a sala e reduzir o âmbar; manter a cortiça |
| 3 | 2 | 1 | "por X" e "exemplo" | Mesmo problema de tamanho de A | Mesma correção de A, item 3 |
| 4 | 2 | 2 | Pontos de ligação e símbolos de meio caminho | Pequenos (~8 px nos pontos); o meio-caminho some no creme | Pontos de 14 px; símbolo de 64 px com fundo sólido |

**Pontos fortes:** a cortiça e o papel creme contam a história de investigação de forma clara. A hierarquia dos cards é boa.

---

## Direção C: galpão adaptado (manhã, painel cinza)

| # | Impacto | Esforço | Onde | Problema | Mudança |
|---|---|---|---|---|---|
| 1 | 3 | 1 | Linhas de ligação vermelho-escuras sobre o painel cinza | Contraste estimado ~2:1; as linhas do jogo somem a 3 m | Laranja claro como A (`#ff6a3d`) ou branco com halo escuro de 2 px |
| 2 | 2 | 1 | Cards brancos sobre o painel cinza | 2,9:1 (medido pelo autor); os cards perdem a borda | Escurecer o painel para ~`#3a3d40`, ou contorno escuro de 3 px nos cards |
| 3 | 2 | 1 | Bússola (rosa claro com texto cinza) | Estimado ~2,5:1 | Texto `#1a1a1a` |
| 4 | 2 | 2 | Clima geral | Luz de manhã, sala vazia e cinza: parece inacabada e sem tensão | Escurecer e usar luz lateral; manter o galpão |

**Pontos fortes:** os textos dos cards são bem legíveis, e a luz do dia é calma.

---

## Problemas comuns às três

| # | Impacto | Esforço | Onde | Problema | Mudança |
|---|---|---|---|---|---|
| 1 | 3 | 2 | Cores dos oito jogadores | Coruja (dourado), Faísca (amarelo) e Raposa (laranja) são quase iguais. O anel "quem ligou" é a única pista de quem fez a ligação, e é pequeno | Paleta de 8 tons separados por matiz e luminosidade; anel com inicial do jogador (C, F, R...) |
| 2 | 2 | 1 | "por X" e "exemplo" | Pequenos para 3 m, nas três direções | "por X" ≥28 px; títulos de card ≥36 px (estimativa) |
| 3 | 2 | 2 | Pontos de ligação | ~8 px; quase invisíveis a 3 m | 14 px com borda de 2 px |
| 4 | 2 | 2 | Mural cheio (16 linhas) | Símbolos de meio caminho ficam em cima de outras linhas | Símbolo de ≥64 px com fundo sólido; posição deslocada do cruzamento |
| 5 | 1 | 1 | "exemplo" repetido em cada card | 12 selos repetidos: ruído | Um selo EXEMPLO só, na legenda |

**Celular (2 pistas, 2 mural):**
- **Seleção ao ligar (A):** só uma borda fina laranja, estimada em 2,5:1 (medida do autor). Mudança: preenchimento na cor do estado e ícone de check. Impacto 2, esforço 1.
- **Painéis cobrem quase toda a foto (A, B, C):** é escolha de estilo. Opcional.

---

## Resposta às duas perguntas

**Melhor para ler na TV a 3 m: A.** Tem o maior contraste entre cards e quadro, e as linhas laranja aparecem bem no escuro. As correções de A são de tamanho e de caixas, sem mudar o layout.

**Melhor para suspense sério: A.** Noite, chuva e azul frio dão tensão. B é o mais acolhedor, e C é o mais plano. Se B for a escolha por clima, precisa escurecer e esfriar a luz primeiro.

---

## Não testado
- Leitura real na TV a 3 m (tudo acima é estimativa a partir de imagens).
- Contraste medido por pixel (estimado visualmente, exceto os 2,9:1 de C).
- Daltonismo: a separação entre os 8 jogadores não foi simulada.
- Leitor de tela, teclado e toque real no celular.
- Renderização da página `concept-delegacia.html` (só código lido).

## Opcional
- Painéis dos celulares mais transparentes para mostrar a foto.
- Luz e cor da sala da direção B, se a escolha for por clima.
