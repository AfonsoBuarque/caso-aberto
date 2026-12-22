# Teste do mural de post-its da TV (commit 3daa40b)

GLaDOS, 21/12/2026. Sem spoiler: só dados inventados da prévia e o caso de teste. Nenhum código foi alterado.

**Como testei:** a prévia `/tv/?esboco=mural` (n=12 e n=24) no servidor de desenvolvimento (porta 5173), medições no navegador (tamanho de letra, caixa de cada texto, posição dos anéis), simulação do `prefers-reduced-motion`, e um teste de estresse do solver (`solver.ts` do repositório, lido sem alterar) em `/Users/afonsobuarque/OpenBot/Shared/caso-aberto/glados-estresse-mural.mjs`. As capturas do Link conferem com o que medi.

## Resumo

| # | Pedido | Resultado |
|---|--------|-----------|
| 1 | Leitura de longe | Passa. Título 36 px (40 quando cabe), "por X" e ano 28 px, medidos na tela. Falhas só em letras pequenas (L4) e títulos longos (L2). |
| 2 | 24 post-its e anéis | Confirmei os 2 anéis do Link. Na prévia não importa. **No jogo real (12), achei problema parecido: M1.** |
| 3 | Cor por época | Passa. Contraste 12,7 a 13,2 para 1. Ressalvas L3. |
| 4 | reduce-motion | Passa. Sem escala, giro, deslocamento nem linha se desenhando. Fica só um esmaecer de 0,15 s. |
| 5 | Contador "11/12 evidências" | Passa na fonte da TV (Mac). Ressalva L5. |

Também confirmei que o giro e o deslocamento são estáveis: recarregar a prévia deu os mesmos 12 giros e posições.

## Falhas por gravidade

### Média

**M1. No molde de 12 (o do jogo real), anel de linha pode cair em cima de post-it.**
A prévia com 12 post-its desenha só 10 linhas (os pares fixos de `EsbocoMural.tsx`), então o pior caso do jogo (12 evidências e 16 linhas) nunca foi visto. Simulei partidas ligando pares ao acaso, uma linha por vez, com o `arrumar()` e o `rotas()` de verdade:

| Cenário | Partidas com algum anel tocando post-it | Anéis que tocam |
|---------|------------------------------------------|-----------------|
| 12 post-its, 16 linhas | 95 de 150 (63%) | 153 de 2400 (6%) |
| 12 post-its, 12 linhas | 73 de 150 (49%) | 104 de 1800 (6%) |
| 12 post-its, 8 linhas | 42 de 150 (28%) | 50 de 1200 (4%) |

Em 158 casos o anel entra mais de 12 px no post-it (esconde título, autor ou ano; o pior chegou a 37 px). Para validar o método, rodei a prévia de 24 do Link no mesmo script: ele aponta exatamente as 2 colisões que o Link avisou (linha 1 no post-it 1, 25 px sobre o "1998"; linha 5 no post-it 4, 26 px sobre "Duda").
Ressalva: pares ao acaso são mais embolados do que um jogo de verdade (a turma liga o que se parece), então o número real deve ser menor. Não medi jogo real. A prévia de 12 com 10 linhas deu 0 colisões.
Sugestão ao Link: (a) deixar a prévia aceitar `linhas=16` e mostrar o pior caso; (b) o solver já pune anel sobre post-it (6000), mas só testa 7 pontos por curva; testar mais pontos, ou, quando não houver lugar limpo, usar anel menor (por exemplo raio 26) naquela linha; (c) usar o meu script como regressão (meta: 12 com 16 linhas sem anel dentro de post-it em quase todas as partidas).

### Baixa

**L1. 24 post-its (só prévia): vale como está.** O servidor só aceita 12 (`MURAL.maxCartoes`), e `prender` devolve `mural_cheio` no 13º. Por isso os 2 anéis do 24 não aparecem no jogo. Só passa a importar se o limite subir (a pergunta 7 de `docs/REGRAS-v3-proposta.md`, "12 basta para duas épocas?", ainda está aberta). Se subir, o 24 também tem: 12 de 24 títulos cortados com "…", palavra partida ("Depoi-mento") e letras de 12 a 15 px.

**L2. Título longo é cortado com "…" no molde de 12.** Com a fonte de mão a 36 px, cabem uns 28 caracteres em 2 linhas. Dos 24 títulos inventados, 3 não cabem ("Agenda com uma página arra…"). Nada no verificador de casos limita o tamanho do título. Sugestão: o Link avisa o limite (28 caracteres) e a Zelda/Sherlock põem a checagem no verificador. O caso de teste tem no máximo 24 caracteres, então não mostra isso.

**L3. Cor por época: só "1998" e "2026" têm cor.** Qualquer outro texto vira rosa, e o texto da época inteiro (até 16 caracteres, como em lembrança) é escrito no rodapé e aperta o "por X". O caso 1 só usa 1998 e 2026, então hoje não pega. Ressalva de daltonismo: rosa e verde-menta ficam quase iguais para protanopia e deuteranopia (distância de cor 30 e 17, contra 100 a 145 entre amarelo e os outros). O ano escrito resolve, e só o 1998 tem a dobra. O caso de teste não tem época, então a captura "ao vivo" (11 post-its) está toda rosa: **amarelo, verde e dobra nunca foram vistos ao vivo, só na prévia.** Sugestão: ao validar o caso, exigir época 1998 ou 2026 (ou decidir a cor para outras).

**L4. Letras pequenas.** Letra do autor no post-it: 15 px (12 px no 24). Letra no anel: 21 px (15 px no 24). Ficam abaixo dos 28 px do resto. Quem liga e quem prendeu também aparece pela cor e pelo "por X", então é leve. Sugestão: subir para 18 px ou mais, se couber.

**L5. Contador só cabe com a fonte do Mac.** "12/12 evidências" a 32 px mede 167 px na DIN Condensed (cabe em 192), 192 na Avenir Next Condensed (no limite), 197 na Arial Narrow (passa 5 px) e 240 na Arial (passa 48 px e sai da caixa, porque agora é `nowrap`). A decisão do projeto é notebook por HDMI (`docs/PLANO.md`), então fica baixo. Vale lembrar se trocar de computador.

**L6. A porta 8080 ainda serve o build antigo.** Hoje `/tv/fontes/patrick-hand-latin.woff2` na 8080 devolve a página inicial (HTML, 536 bytes), não a fonte; na 5173 devolve a fonte (14 224 bytes). Quando refizerem o contêiner `telas`, conferir que a resposta é `font/woff2`. Sem a fonte, o título cai em "Bradley Hand" (Mac) ou na fonte cursiva do sistema, e fica menor.

## O que passou, com número

1. **Leitura.** `font-size` na tela: título 36 (40 quando cabe em 2 linhas), rodapé 28. Altura do "x" da Patrick Hand a 36 px: 16,8 px (a DIN a 28 px dá 14,2). Dá para ler, mas a letra de mão é fina; olhar numa TV de verdade ainda é preciso.
2. **Cor.** Contraste com a tinta `#101a24`: 1998 amarelo 12,7; 2026 menta 13,2; sem época 13,1.
3. **reduce-motion.** Com a preferência ligada, 0 post-its com escala ou deslocamento, 0 linhas se desenhando e anéis sem escala. Sem a preferência, o "colar" aparece (escala 1,14, giro 6 graus). A preferência foi simulada trocando `matchMedia` num quadro de teste, não pelo sistema.
4. **Contador.** Dentro da caixa nas capturas e na medida (167 de 192 px com 12/12; 121 com 16/16).
5. **Estável.** Dois carregamentos seguidos deram os mesmos 12 giros e posições.

## Não testado

TV de verdade, jogo real com 12 evidências e 16 linhas feitas por gente, ligar e desligar linhas ao vivo com o servidor (só a captura do Link), pausa e retomada do caso, e distância real do sofá.
