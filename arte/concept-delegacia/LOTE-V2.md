# Lote 2 da delegacia: 6 pedidos prontos

> **Atualização (21/12/2026):** o Afonso escolheu a direção A. Os pedidos de A que valem agora estão em `A-V2.md`. B e C ficam aqui como referência.

Preparado em 21/12/2026 por Pixel. **Nada foi gerado.** Gerar só quando o Salomão avisar a decisão do Afonso sobre créditos (docs/EQUIPE.md, regra 4). Base: `FICHAS.md`, `PROMPTS.md` e os pedidos do Link sobre o mural.

## Modelo recomendado

**GPT Image 2.5 Sunburst**, pelo MCP oficial da OpenArt, configuração: resolução 2K, qualidade média, PNG.

Preços consultados no MCP em 21/12/2026, sem gerar. O preço muda com a configuração e é fechado na hora de gerar.

| Modelo | Configuração | Créditos por imagem | Observação |
|---|---|---|---|
| **GPT Image 2.5 Sunburst** | 2K, qualidade média, 16:9 ou 9:16 | **10** | Recomendado: o mais forte em seguir composição e editar com precisão |
| GPT Image 2.5 Sunburst | mesma, a partir de uma imagem de referência | **12** | Para o celular, usando a TV como referência |
| GPT Image 2.5 Sunburst | 2K, qualidade alta | 35 | Caro demais para esta etapa |
| GPT Image 2.5 Flare | 2K, qualidade média | 10 | Mesmo preço, mais rápido e um pouco menos fino |
| Kling 3 Omni | 2K, 16:9 | 10 | Alternativa; não testado |
| Seedream 5.5 | 1K, 16:9 | 9 | 1K é pequeno para uma TV de 1920 pixels de largura |
| Seedream 5.5 | 2K, 16:9 | 24 | Caro |

Por que o Sunburst: o difícil da versão 1 foi o tamanho do mural (as primeiras tentativas deram de 41% a 51% da largura, e precisamos de pelo menos 64%). O que mais importa aqui é obedecer ao enquadramento, e é nisso que esse modelo se destaca, segundo a descrição da própria OpenArt.

## Custo

| | Imagens | Créditos |
|---|---|---|
| 3 TVs, sem referência | 3 x 10 | 30 |
| 3 celulares, com a TV de cada direção como referência | 3 x 12 | 36 |
| **Lote de 6** | | **66** |
| Folga para refazer, cerca de 3 tentativas | | ~34 |
| **Total a reservar** | | **~100** |

- **Saldo agora:** 14 créditos, plano Starter. Dá para uma imagem só.
- **Sem referência:** se o celular for feito sem a TV como referência, o lote cai para 60 créditos, mas o par TV e celular fica menos parecido.
- **Licença:** o Starter não dá uso comercial (termos da OpenArt, seção 4.1). Serve para escolher o estilo, não para o jogo vendido.

## Configuração de cada pedido

| Arquivo | Modo | Formato | Referência | Custo |
|---|---|---|---|---|
| `a-tv.png` | texto para imagem | 16:9 | nenhuma | 10 |
| `a-celular.png` | imagem para imagem | 9:16 | a nova `a-tv` | 12 |
| `b-tv.png` | texto para imagem | 16:9 | nenhuma | 10 |
| `b-celular.png` | imagem para imagem | 9:16 | a nova `b-tv` | 12 |
| `c-tv.png` | texto para imagem | 16:9 | nenhuma | 10 |
| `c-celular.png` | imagem para imagem | 9:16 | a nova `c-tv` | 12 |

Parâmetros comuns: `resolutionTier: 2k`, `quality: medium`, `outputFormat: png`, `imageCount: 1`, `autoEnhancePrompt: false` (para o modelo não reescrever o pedido).

Ordem: primeiro só `a-tv`, conferir o débito real (10) e o mural; depois as outras.

## Mural: o que todos os pedidos de TV exigem

- No mínimo 64% da largura e 60% da altura; pedimos **70% x 62%**, quanto maior melhor.
- De frente, vazio, de uma cor só, com **sobra de parede** em cima e dos lados, para o Link cortar.
- **Laterais calmas:** à esquerda entra o relógio, à direita o Arquivo do caso. Nada de janela clara ali.
- **Mesas só na faixa de baixo**, sem encostar no mural.

## Pedidos

### a-tv (16:9)

```text
Wide 16:9 photorealistic cinematic photograph of a present-day police detectives' office at night during rain, empty of people. Straight-on symmetrical camera at eye level, 35 mm lens, facing the back wall squarely with no tilt. On a plain smooth blue-grey wall hangs one huge completely empty pinboard of uniform charcoal-grey felt with a thin brushed-metal frame, softly backlit in blue: a perfect flat rectangle parallel to the picture, centred, filling 70 percent of the image width and 62 percent of the image height, with a clear margin of plain wall above it and on both sides. The wall areas directly left and right of the board are calm, plain and evenly dim, with no windows, lights or objects. Floor-to-ceiling dark glass walls with raindrops and blurred city lights only at the far left and far right edges of the image. In the bottom strip only, fully below the board and never touching it, six modern metal desks in two tidy rows with grey tops, slim switched-off monitors with plain black screens and plain unmarked bezels, one black office chair neatly at each desk; no desk fragments cut at the image edges. Cold blue light from ceiling panels, palette of deep navy, charcoal, blue-grey and brushed steel, quiet tense late-night mood. Subtle film grain, natural materials, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks on screens, badges, flags, emblems, written papers, photos, maps, weapons or blood.
```

### a-celular (9:16, referência: a nova a-tv)

```text
Vertical 9:16 photorealistic photograph. Use the reference image only for the materials, colours and light of the same office; do not copy its composition. Strict top-down view of one detective's desk: matte charcoal-grey desk top, the same grey as the desks in the reference, filling the frame, cold blue rainy-night light. The centre, 75 percent of the height and almost the full width, is empty, smooth, evenly lit and low contrast. Objects only at the outer edges and partly cropped, each within 12 percent of the edge: at the top edge the base of a switched-off monitor with a soft blue glow spilling on the desk, at one top corner a plain dark mug seen exactly from above as a circle, at the bottom edge a sliver of a keyboard with blank keys. Subtle film grain, no 3D-render look. No people, hands or shadows of people. Absolutely no text, letters, numbers, clocks, labels, logos, brand marks, badges, flags, written papers, photos, phones, weapons or blood.
```

### b-tv (16:9)

```text
Wide 16:9 photorealistic cinematic photograph of a present-day detectives' office inside a many-decades-old public building still in use, empty of people. Elevated camera as if standing on a mezzanine, looking across a deep room toward the far wall, which is parallel to the picture. On the plain plaster far wall hangs one huge completely empty pinboard of uniform cork with a thick dark wooden frame: a perfect undistorted rectangle facing the camera, centred, filling 70 percent of the image width and 62 percent of the image height, with a clear band of plain plaster wall between its frame and the ceiling and on both sides. The wall areas directly left and right of the board are calm plain plaster in soft shade, with no windows, lamps or objects. Tall mullioned windows only on the side walls, so the low amber late-afternoon sun enters from the side and falls across the floor in long shadows. In the bottom strip only, fully below the board and never touching it, muted green glazed tiles up to mid-wall, plain low cabinets with no labels, and six old solid wooden desks receding along a central aisle on a worn plank floor with an old rug, each with a modern switched-off flat monitor with a plain black screen and a glowing brass desk lamp, every monitor and lamp complete, one chair neatly at each desk. Palette of deep brown, dark wood, warm cork and amber light, serious mood, not a museum, not a period film. Subtle film grain, natural materials, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks on screens, badges, flags, emblems, written papers, photos, maps, weapons or blood.
```

### b-celular (9:16, referência: a nova b-tv)

```text
Vertical 9:16 photorealistic photograph. Use the reference image only for the materials, colours and light of the same office; do not copy its composition. Strict top-down view of one old dark worn wooden desk, warm late-afternoon amber light. The wood fills the frame. The centre, 75 percent of the height and almost the full width, is empty, calm, evenly lit and low contrast, only subtle wood grain. Objects only at the outer edges and partly cropped, each within 12 percent of the edge: at a top corner the round brass lamp shade seen from above with a soft warm glow, at the other top corner just the edge of a switched-off monitor, at a bottom corner the corner of a plain closed blank manila folder. Subtle film grain, no 3D-render look. No people, hands or shadows of people. Absolutely no text, letters, numbers, clocks, labels, logos, brand marks, badges, flags, written papers, photos, phones, weapons or blood.
```

### c-tv (16:9)

```text
Wide 16:9 photorealistic cinematic photograph of a raw concrete warehouse hastily turned into a temporary present-day investigation room, empty of people. Low camera just behind the front row of tables, at table-top height; the plain blank lids of two laptops on pale folding tables loom large and slightly out of focus, kept inside the bottom 15 percent of the image. Beyond them, facing the camera squarely, stands one huge completely empty pale grey panel with a visible edge thickness of a few centimetres, mounted on simple wooden trestles: a perfect undistorted rectangle parallel to the picture, centred, filling 70 percent of the image width and 62 percent of the image height, with a visible margin of concrete wall and ceiling above it and on both sides, and nothing in front of its lower edge. The areas directly left and right of the panel are calm plain concrete wall and pillars in even shade; the tall industrial windows stay at the far edges, never directly beside the panel. Two more folding tables with chairs further back, fully below the panel. A few plain unmarked cardboard boxes against the pillars, cables taped to the concrete floor with plain grey tape. No carts or unused furniture. Overcast morning, hard almost colourless daylight, desaturated palette of dark concrete, mid grey and pale panel grey, urgent improvised mood. Subtle film grain, natural materials, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks on laptops, badges, flags, emblems, written papers, photos, maps, weapons or blood.
```

### c-celular (9:16, referência: a nova c-tv)

```text
Vertical 9:16 photorealistic photograph. Use the reference image only for the materials, colours and light of the same room; do not copy its composition. Strict top-down view of one pale plastic folding table, hard colourless overcast daylight. The matte plastic table top, with a fine moulded texture, fills the frame. The centre, 75 percent of the height and almost the full width, is empty, smooth and low contrast. Objects only at the outer edges and partly cropped, each within 12 percent of the edge: a grey cable along the upper part of one side edge, held down with two strips of plain grey tape, ending before the middle of the height; at the top edge a sliver of a closed plain laptop; at a bottom corner a roll of plain grey tape. Subtle film grain, no 3D-render look. No people, hands or shadows of people. Absolutely no text, letters, numbers, clocks, labels, logos, brand marks, badges, flags, written papers, photos, phones, weapons or blood.
```

## Conferir em cada imagem, em tamanho real

1. Mural com pelo menos 64% x 60%, de frente, vazio, de uma cor, com sobra em volta. Medir em pixels e anotar em `REGISTRO.md` para o Link.
2. Laterais do mural calmas, sem janela clara.
3. Mesas só embaixo, fazendo sentido, sem encostar no mural.
4. Nada de texto, número, marca, brasão, pessoa, arma ou sangue, também nos reflexos.
5. Celular com o centro calmo, e o par TV e celular parecendo o mesmo lugar.
