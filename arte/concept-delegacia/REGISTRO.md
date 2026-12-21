# Registro do concept art da delegacia

Feito em 21/12/2026 por Pixel, na OpenArt, com a conta do Afonso (plano Starter).

## Atenção antes de usar

1. **O plano Starter não dá direito de uso comercial.** Os [termos da OpenArt](https://openart.ai/terms/), seção 4.1 (atualizados em 30/07/2026, lidos em 21/12/2026), dizem:
   > For all subscription levels, you may freely use Output you generate for non-commercial purposes [...] For subscription levels at, and above, the "Plus" level [...] you may also freely use Output you generate for commercial purposes

   A [página de planos](https://openart.ai/pricing), vista no mesmo dia, lista "Commercial use rights" em Plus, Pro e Wonder, e não no Starter. Estas imagens servem para escolher a direção. Para um jogo vendido, é preciso resolver isso antes.
2. **Os termos proíbem acesso automatizado.** A seção 4.4 diz "Only real human interactions are allowed" e "No automated access, bots, or scripts". As 12 imagens foram geradas por um agente operando o site no navegador. Pixel leu essa cláusula só no fim, enquanto a última imagem era gerada, e parou ali. O plano lista "Access to OpenArt MCP", o acesso oficial para agentes: é o caminho a avaliar antes de gerar mais.

## Posição do mural (para o Link)

Em pixels do arquivo entregue. É a área lisa, sem a moldura.

| Arquivo | Tamanho | Esquerda | Topo | Largura | Altura | Parte da imagem |
|---|---|---|---|---|---|---|
| `a-tv.png` | 2688x1512 | 457 | 107 | 1774 | 950 | 66,0% x 62,8% |
| `b-tv.png` | 2560x1440 | 427 | 70 | 1706 | 878 | 66,6% x 61,0% |
| `c-tv.png` | 2688x1512 | 444 | 38 | 1800 | 986 | 67,0% x 65,2% |

Em C, dois notebooks e uma cadeira entram cerca de 14 pixels na borda de baixo do painel. Para uma área sem nada na frente, use altura 968 (64,0%).

## O que ficou imperfeito

- **`a-tv.png`:** marca borrada e ilegível na borda dos monitores; as cadeiras do fundo não combinam bem com o lado das telas; além das 6 mesas inteiras, há um pedaço de mesa em cada lateral.
- **`a-celular.png`:** o tampo é mais escuro que o das mesas da TV; a caneca aparece um pouco de lado.
- **`b-tv.png`:** pouca sobra acima do mural, e a moldura encosta no teto; janela clara à esquerda, onde entra o relógio; arquivos do fundo com cartões em branco; restos finos de moldura em cima e embaixo do mural.
- **`b-celular.png`:** a faixa totalmente livre tem cerca de 63% da altura, abaixo dos 70% pedidos, porque o monitor desce até 22%.
- **`c-tv.png`:** o painel parece chapado, sem espessura; pouca sobra acima dele; janela clara à esquerda; um carrinho vazio sem função.
- **`c-celular.png`:** o cabo da esquerda desce até cerca de 62% da altura, só na borda; o tampo lembra mais papel do que plástico.

## Gasto

| | Créditos |
|---|---|
| Saldo antes | 110 |
| 12 imagens x 8 | 96 |
| Saldo depois | 14 |

- O débito da primeira imagem foi conferido (110 para 102) antes das outras. O saldo final de 14 foi lido na tela.
- A conta mostrava ainda 12 créditos "Trial" à parte, fora desta soma.
- O teto aprovado era 400. Nenhum crédito foi comprado e o plano não mudou.

## As 12 gerações

Todas com o modelo **Muse Image 2**, 8 créditos cada. "Montagem" é uma guia feita no computador, com o mural ampliado sobre uma imagem anterior. As descartadas estão em `/Users/afonsobuarque/OpenBot/Agents/agent-5eb50951-41b5-4d17-9a47-22f4222f4a74/concept/raw/`.

| Nº | Imagem | Resolução | Referência | Resultado |
|---|---|---|---|---|
| 1 | a-tv-1 | 2K, 2688x1512 | nenhuma | descartada: mural com 51% x 51% |
| 2 | b-tv-1 | 2K, 2688x1512 | nenhuma | descartada: mural com 41% x 35%, papéis e etiquetas |
| 3 | c-tv-1 | 2K, 2688x1512 | nenhuma | descartada: mural com 41% x 40%, escada e etiqueta |
| 4 | b-tv-2 | 2K, 2688x1512 | montagem sobre b-tv-1 | descartada: mural cortava monitores e luminárias |
| 5 | c-tv-2 | 2K, 2688x1512 | montagem sobre c-tv-1 | descartada: defeitos nos cantos do painel |
| 6 | a-celular-1 | 2K, 1512x2688 | a-tv-1 | **final: `a-celular.png`** |
| 7 | a-tv-3 | 2K, 2688x1512 | montagem sobre a-tv-1 | descartada: emenda horizontal nas janelas |
| 8 | b-tv-3 | 2K, 2688x1512 | montagem sobre b-tv-1 | **final: `b-tv.png`**, com corte local para 2560x1440 |
| 9 | c-tv-3 | 2K, 2688x1512 | montagem sobre c-tv-2 | **final: `c-tv.png`** |
| 10 | b-celular-1 | 2K, 1512x2688 | b-tv-1 | **final: `b-celular.png`** |
| 11 | c-celular-1 | 2K, 1512x2688 | c-tv-1 | **final: `c-celular.png`** |
| 12 | a-tv-4 | 2K, 2688x1512 | a-tv-3 com a emenda corrigida | **final: `a-tv.png`** |

## Prompts

**1. a-tv-1**

```text
Photorealistic cinematic concept art, wide 16:9 establishing shot of a present-day police detectives' office on a rainy night, empty of people. Straight-on symmetrical camera at eye level, facing the back wall squarely, no perspective tilt. Centered on the back wall hangs one huge completely empty rectangular pinboard of plain charcoal-grey felt with a thin metal frame: a perfect flat rectangle parallel to the picture, filling about 62 percent of the image width and 56 percent of the image height, evenly lit, nothing pinned on it. Below it, in the lower third only, six modern metal desks in two tidy rows seen from the front, each with a slim monitor switched off (plain dark screen), a keyboard and an office chair. Desks never overlap the board. Glass partitions and steel columns at the left and right edges, dark windows with raindrops. Cold blue night light, soft bluish glow from the ceiling panels and equipment, serious suspense mood, contemporary. Absolutely no text, letters, numbers, clocks, signs, logos, badges, flags, papers with writing, people, weapons or blood.
```

**2. b-tv-1**

```text
Photorealistic cinematic concept art, wide 16:9 establishing shot of a present-day police detectives' office inside a many-decades-old building still in use, empty of people. Elevated camera, as if standing on a mezzanine, looking across a deep room toward the far wall; the far wall is parallel to the picture. On the far wall hangs one huge completely empty cork pinboard with a thick dark wooden frame: a perfect undistorted flat rectangle facing the camera, dominating the picture, filling about 70 percent of the image width and 60 percent of the image height, in the upper part of the image, nothing pinned on it. Below, seen from above, six old solid wood desks receding in depth along a central aisle, each with a modern flat monitor switched off (plain black screen) and a brass desk lamp glowing warm. Desks never overlap the board. Walls with old glazed ceramic tiles in muted green up to mid height, worn wooden floor, tall windows on one side. Late afternoon, low amber sun, long shadows, warm lamps, serious suspense mood, contemporary times. Absolutely no text, letters, numbers, clocks, signs, logos, badges, flags, papers with writing, people, weapons or blood.
```

**3. c-tv-1**

```text
Photorealistic cinematic concept art, wide 16:9 establishing shot of a raw concrete warehouse hastily turned into a temporary present-day investigation room, empty of people. Low camera placed just behind the front row of desks, desk-top height, so two pale folding tables with the plain blank backs of laptops loom large and slightly out of focus along the bottom edge of the image; two more folding tables further back. Beyond them, facing the camera squarely, stands one huge completely empty pale off-white panel mounted on simple wooden trestles: a perfect undistorted flat rectangle parallel to the picture, dominating the picture, filling about 70 percent of the image width and 60 percent of the image height, fully visible, not covered by the desks, nothing pinned on it. Loose cables taped to the concrete floor, plain unmarked cardboard boxes, tall industrial windows. Overcast morning, hard almost colourless daylight, grey desaturated palette, serious suspense mood, contemporary. Absolutely no text, letters, numbers, clocks, signs, logos, badges, flags, papers with writing, people, weapons or blood.
```

**4. b-tv-2**

```text
Re-render the reference image as one clean, coherent photorealistic photograph, keeping its exact composition, elevated camera, warm late-afternoon light and the exact size and position of the giant empty cork pinboard with dark wooden frame (it spans 63 percent of the image width and 52 percent of the height; do not shrink it). The board is firmly mounted on the far wall, a perfect rectangle facing the camera, completely empty. Below it keep the green tiled wall base, low cabinets, and six old wooden desks with modern switched-off flat monitors with plain black screens and warm brass lamps, all fully below the board. Office chairs sit logically at each desk. Remove all papers, the coats, the coat rack, and every label or card on drawers and binders: plain unmarked surfaces. Present-day office. No text, letters, numbers, clocks, signs, logos, badges, flags, people, weapons or blood.
```

**5. c-tv-2**

```text
Re-render the reference image as one clean, coherent photorealistic photograph, keeping its exact composition, low camera behind the front tables, hard colourless overcast daylight and the exact size and position of the giant empty pale panel (it spans 63 percent of the image width and 53 percent of the height; do not shrink it). The panel is a perfect rectangle facing the camera, completely empty, standing on simple wooden trestles visible under its lower edge. The two laptops in the foreground have plain blank lids and sit on the front folding tables; behind them two more folding tables, taped cables on the concrete floor, plain cardboard boxes. Everything stays fully below the panel. Remove the ladder, tripods, backpack, black case, fire extinguishers and every label: plain unmarked surfaces. Raw concrete warehouse, present day. No text, letters, numbers, clocks, signs, logos, badges, flags, people, weapons or blood.
```

**6. a-celular-1**

```text
Photorealistic vertical 9:16 image, strict top-down view of one detective's desk in the same office as the reference image: same dark metal and glass materials, same cold blue rainy-night light. The desk top is a plain matte near-black surface filling the frame. The whole centre, about 70 percent of the height and almost the full width, is empty, smooth, calm and low contrast. Objects only touch the outer edges, partly cropped: at the top edge the base of a switched-off monitor and a soft blue glow of light spilling on the desk, at one top corner a plain dark mug, at the bottom edge a sliver of a blank-key keyboard with no letters. No text, letters, numbers, clocks, logos, badges, flags, papers with writing, phones, people, hands, weapons or blood.
```

**7. a-tv-3**

```text
Re-render the reference image as one clean, coherent photorealistic photograph, keeping its exact composition, eye-level symmetrical frontal camera, cold blue rainy-night light and the exact size and position of the giant empty dark grey felt panel with thin metal frame (it spans 67 percent of the image width and 62 percent of the height; do not shrink it). The panel is a perfect rectangle facing the camera, one uniform plain colour, completely empty, softly backlit, mounted on a plain calm grey wall that continues empty on its left and right. At the far left and far right, continuous dark glass walls with rain, correctly joined from ceiling to floor. In the bottom strip, fully below the panel, six modern metal desks in two rows with switched-off flat monitors showing plain black screens; one office chair logically at each desk. Plain unmarked bezels with no logo, no desk phones, no papers. Present-day police office. No text, letters, numbers, clocks, signs, logos, badges, flags, people, weapons or blood.
```

**8. b-tv-3**

```text
Re-render the reference image as one clean, coherent photorealistic photograph, keeping its exact composition, elevated camera as if from a mezzanine, warm late-afternoon light and the exact size and position of the giant empty cork pinboard with dark wooden frame (it spans 67 percent of the image width and 62 percent of the height; do not shrink it). The board is a perfect rectangle facing the camera, one uniform plain cork colour, completely empty, mounted flat on the plain plaster far wall, with calm empty plaster wall on its left and right. In the bottom strip, fully below the board, the green tiled wall base, plain low cabinets and six old wooden desks with modern switched-off flat monitors with plain black screens and warm brass lamps, every monitor and lamp complete and not cut by the board; one office chair logically at each desk. Remove all papers, the coats, the coat rack, the shelves of binders and every label: plain unmarked surfaces. Present-day office in an old building. No text, letters, numbers, clocks, signs, logos, badges, flags, people, weapons or blood.
```

**9. c-tv-3**

```text
Re-render the reference image as one clean, coherent photorealistic photograph, keeping its exact composition, low camera behind the front tables, hard colourless overcast daylight and the exact size and position of the giant empty pale panel (it spans 67 percent of the image width and 64 percent of the height; do not shrink it). The panel is a perfect rectangle facing the camera with straight clean edges and corners, one uniform plain pale colour, completely empty, standing on simple wooden trestles visible under its lower edge. Calm plain concrete wall and pillars on its left and right. The two laptops in the foreground have plain blank lids and sit on the front folding tables; behind them two more folding tables with one plain laptop and chairs, complete, in front of the panel; taped cables on the concrete floor, a few plain cardboard boxes. Remove the bottles, binders, plastic box and every label: plain unmarked surfaces. Raw concrete warehouse, present day. No text, letters, numbers, clocks, signs, logos, badges, flags, people, weapons or blood.
```

**10. b-celular-1**

```text
Photorealistic vertical 9:16 image, strict top-down view of one detective's desk in the same office as the reference image: same old dark worn wood, same brass lamp, same late-afternoon amber light. The desk top of worn wood fills the frame. The whole centre, about 70 percent of the height and almost the full width, is empty, calm, evenly lit and low contrast, with only subtle wood grain. Objects only touch the outer edges, partly cropped: at a top corner the round brass lamp shade seen from above with a soft warm glow, at the bottom edge the corner of a plain closed blank manila folder, at the other top corner the edge of a modern switched-off monitor. No text, letters, numbers, clocks, logos, badges, flags, papers with writing, phones, people, hands, weapons or blood.
```

**11. c-celular-1**

```text
Photorealistic vertical 9:16 image, strict top-down view of one folding table in the same temporary warehouse investigation room as the reference image: same pale plastic folding table, same hard colourless overcast daylight. The plain pale table top fills the frame. The whole centre, about 70 percent of the height and almost the full width, is empty, smooth, calm and low contrast. Objects only touch the outer edges, partly cropped: grey cables running along one side edge held down with strips of plain grey tape, at the top edge a sliver of a closed plain laptop with no logo, at a bottom corner a roll of plain tape. No text, letters, numbers, clocks, logos, badges, flags, papers with writing, phones, people, hands, weapons or blood.
```

**12. a-tv-4**

```text
Re-render the reference image as one clean, coherent photorealistic photograph, keeping its exact composition, eye-level symmetrical frontal camera, cold blue rainy-night light and the exact size and position of the giant empty dark grey felt panel with thin metal frame (it spans 67 percent of the image width and 63 percent of the height; do not shrink it). The panel is a perfect rectangle facing the camera, one uniform plain colour, completely empty, softly backlit. The plain grey wall is one continuous smooth surface from ceiling to baseboard with no seams, steps or stains. At the far left and far right, continuous dark glass walls with rain, from ceiling to floor. In the bottom strip, fully below the panel, six modern metal desks in two rows with switched-off flat monitors showing plain black screens and plain unmarked bezels, one office chair at each desk. Replace the small desk devices with blue lights by plain empty desk surface. Present-day office. No text, letters, numbers, clocks, signs, logos, badges, flags, people, weapons or blood.
```
