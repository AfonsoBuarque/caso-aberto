# Direção A, versão 2: pedidos prontos

Preparado em 21/12/2026 por Pixel. O Afonso escolheu a direção A (delegacia moderna em noite de chuva). **Nada foi gerado:** gerar só quando o Salomão avisar que os créditos chegaram (docs/EQUIPE.md, regra 4). Os pedidos de B e C ficam como estão em `LOTE-V2.md`.

Base: `FICHAS.md` (ficha A), a crítica em `docs/esbocos/revisoes/critica-design-delegacia.md` e as telas do Link em `docs/esbocos/telas/` (`tv-a-mural-cheio.html`, `celular-a-*.html`).

## Onde a interface fica em cima da foto

Medido no código das telas do Link, em uma TV de 1920 x 1080.

| Peça da interface | Esquerda a direita (px) | Topo a base (px) | Em % da imagem |
|---|---|---|---|
| Caixas da esquerda (relógio, Mural) | 96 a 328 | 54 a 694 | 5% a 17% x 5% a 64% |
| Caixas da direita (Arquivo do caso, legenda) | 1592 a 1824 | 54 a 694 | 83% a 95% x 5% a 64% |
| Mural com os cards | cerca de 330 a 1590 | cerca de 60 a 760 | 17% a 83% x 6% a 70% |
| Faixa dos jogadores | 48 a 1872 | 990 a 1068 | 2,5% a 97,5% x 92% a 99% |

No celular (390 x 844), a foto ocupa a tela com corte (`object-fit: cover`). Uma imagem 9:16 perde cerca de **9% de cada lado**; os painéis cobrem quase todo o meio.

## O que muda em relação à versão 1

| Problema | Origem | O que a foto nova faz |
|---|---|---|
| Caixas escuras somem sobre a sala escura | Crítica, A1 | A parede atrás das caixas fica lisa, em azul-acinzentado médio e com luz suave, mais clara que as caixas (`#0c1622`). A janela com chuva fica só numa tira fina na borda extrema |
| A faixa de baixo cobre cerca de 90 px | Crítica | Nos 9% de baixo, só chão e frente das mesas. Monitores e tampos inteiros acima disso |
| Marca borrada nos monitores | REGISTRO.md | Bordas lisas, sem marca |
| Pedaços de mesa cortados nas laterais | REGISTRO.md | Só mesas inteiras |
| Tampo do celular mais escuro que as mesas da TV | REGISTRO.md | Mesmo cinza das mesas da TV |
| Caneca de lado no celular | REGISTRO.md | Caneca vista bem de cima |
| Objetos do celular nas laterais seriam cortados | Telas do Link | Objetos só no topo e na base, longe das laterais |

A parte da interface (borda de 2 px nas caixas, texto mais claro e maior) é com o Link; a foto só ajuda.

## Modelo e custo

**GPT Image 2.5 Sunburst**, pelo MCP oficial da OpenArt, configuração: 2K, qualidade média, PNG. Preços consultados no MCP em 21/12/2026, sem gerar; o valor final é fechado na hora de gerar.

| Caminho | Pedido | Créditos |
|---|---|---|
| **Recomendado:** corrigir a imagem que o Afonso escolheu | TV: imagem para imagem a partir de `a-tv.png`, 16:9 | 12 |
| | Celular: imagem para imagem a partir de `a-celular.png`, com a nova TV como segunda referência, 9:16 | 12 |
| | **Par** | **24** |
| Plano B, se a correção não funcionar | TV do zero, 16:9 | 10 |
| | Celular a partir da nova TV, 9:16 | 12 |
| **Reserva sugerida** | par + 2 tentativas de TV + 1 de celular | **~60** |

- **Por que corrigir em vez de refazer:** o Afonso escolheu esta imagem; a correção mantém o clima e o mural, que já está com 66% x 63%, e mexe só no que a crítica apontou. O Sunburst é o modelo da OpenArt indicado para editar com precisão.
- **Saldo agora:** 14 créditos, plano Starter. Dá para uma imagem só.
- **Envio da imagem de referência:** pelo envio oficial do MCP, sem custo informado. Ainda não feito.
- **Licença:** o Starter não dá uso comercial (termos da OpenArt, seção 4.1).

Parâmetros comuns: `resolutionTier: 2k`, `quality: medium`, `outputFormat: png`, `imageCount: 1`, `autoEnhancePrompt: false`.

Ordem: primeiro só a TV; conferir o débito (12) e medir; depois o celular.

## Pedidos

### a-tv, correção (recomendado; referência: `a-tv.png`; 16:9)

```text
Edit the reference image. Keep its camera, framing, cold blue rainy-night light, materials and the large empty charcoal-grey felt board exactly as they are: the board keeps its size and position, its left edge at about 17 percent and its right edge at about 83 percent of the image width, its top at about 7 percent and its bottom at about 70 percent of the image height, one uniform colour, completely empty, softly backlit in blue. Only change these things. One: the zones beside the board, from the board's edges out to about 5 percent from the image edges and from the top down to about 65 percent of the image height, become a calm, plain, evenly lit medium blue-grey wall, clearly lighter than a very dark navy panel, with a soft vertical wash of light, no windows, no glints, no lamps, no objects. Two: the dark glass with rain remains only as a narrow sliver at the extreme left and right edges, about 4 percent of the width each, with raindrops and blurred city lights. Three: the desk rows keep their monitors and desk tops fully above the bottom 9 percent of the image; that bottom band shows only desk fronts, chair backs and dark floor. Four: every monitor bezel is plain and unmarked; only complete desks, no desk pieces cut at the image edges. Photorealistic, subtle film grain, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks, badges, flags, emblems, written papers, photos, maps, weapons or blood.
```

### a-tv, do zero (plano B; sem referência; 16:9)

```text
Wide 16:9 photorealistic cinematic photograph of a present-day police detectives' office at night during rain, empty of people. Straight-on symmetrical camera at standing eye height, 35 mm lens, facing the back wall squarely with no tilt. On the back wall hangs one huge completely empty pinboard of uniform charcoal-grey felt with a thin brushed-metal frame, softly backlit in blue: a perfect flat rectangle parallel to the picture, its left edge at 17 percent and its right edge at 83 percent of the image width, its top at 6 percent and its bottom at 70 percent of the image height. Beside the board, from the board's edges out to about 5 percent from the image edges and from the top down to about 65 percent of the image height, the wall is a calm, plain, evenly lit medium blue-grey, clearly lighter than a very dark navy panel, with a soft vertical wash of light, no windows, no glints, no lamps, no objects. Only at the extreme left and right edges, about 4 percent of the width each, a narrow sliver of dark floor-to-ceiling glass with raindrops and blurred city lights. Cool white light panels in the ceiling above the board. Between 71 and 91 percent of the image height, fully below the board and never touching it, eight modern metal desks in two tidy rows of four with grey tops, slim switched-off monitors with plain black screens and plain unmarked bezels, one black office chair neatly at each desk; only complete desks. The bottom 9 percent of the image shows only desk fronts, chair backs and dark floor. Cold blue palette of deep navy, charcoal, blue-grey and brushed steel, quiet tense late-night mood. Subtle film grain, natural materials, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks on screens, badges, flags, emblems, written papers, photos, maps, weapons or blood.
```

### a-celular, correção (recomendado; referências: `a-celular.png` e a nova `a-tv`; 9:16)

```text
Edit the first reference image, a strict top-down view of a detective's desk. Use the second reference image only for the colour of the desk tops, the materials and the cold blue rainy-night light. Keep the top-down camera, the cold blue light and the soft blue glow from the monitor at the top. Only change these things. One: the desk top becomes the same matte charcoal grey as the desks in the second reference, a little lighter than now, still dark. Two: the centre, from 12 to 88 percent of the height and the full width, stays empty, smooth, evenly lit and low contrast. Three: objects only at the top and bottom edges, partly cropped, all within the middle 80 percent of the width and nothing near the left or right edges: at the top the base of the switched-off monitor with its blue glow, beside it a plain dark mug seen exactly from above as a perfect circle; at the bottom a sliver of a keyboard with blank keys. Photorealistic, subtle film grain, no 3D-render look. No people, hands or shadows of people. Absolutely no text, letters, numbers, clocks, labels, logos, brand marks, badges, flags, written papers, photos, phones, weapons or blood.
```

### a-celular, do zero (plano B; referência: a nova `a-tv`; 9:16)

```text
Vertical 9:16 photorealistic photograph. Use the reference image only for the materials, the colour of the desk tops and the light of the same office; do not copy its composition. Strict top-down view of one detective's desk: matte charcoal-grey desk top, the same grey as the desks in the reference, filling the frame, cold blue rainy-night light. The centre, from 12 to 88 percent of the height and the full width, is empty, smooth, evenly lit and low contrast. Objects only at the top and bottom edges, partly cropped, all within the middle 80 percent of the width and nothing near the left or right edges: at the top the base of a switched-off monitor with a soft blue glow spilling on the desk, beside it a plain dark mug seen exactly from above as a perfect circle; at the bottom a sliver of a keyboard with blank keys. Subtle film grain, no 3D-render look. No people, hands or shadows of people. Absolutely no text, letters, numbers, clocks, labels, logos, brand marks, badges, flags, written papers, photos, phones, weapons or blood.
```

## Conferir em tamanho real

1. Mural com pelo menos 64% x 60%, entre 17% e 83% da largura, de frente, vazio, de uma cor. Medir em pixels e anotar em `REGISTRO.md` para o Link.
2. Atrás das caixas (5% a 17% e 83% a 95% da largura, até 64% da altura): parede lisa, sem janela, mais clara que `#0c1622`. Testar colocando a imagem em `docs/esbocos/telas/tv-a-mural-cheio.html`.
3. Nos 9% de baixo, nada importante; monitores inteiros acima disso.
4. Nada de texto, número, marca, brasão, pessoa, arma ou sangue, também nos reflexos.
5. Celular: centro calmo, nada nas laterais, mesmo cinza da TV.
