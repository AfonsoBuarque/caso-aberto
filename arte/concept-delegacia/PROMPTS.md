# Textos de pedido (prompts) da delegacia, versão 2

Preparados em 21/12/2026 por Pixel, sem gerar nada (pausa da OpenArt, docs/EQUIPE.md, regra 4). Base: as fichas em `FICHAS.md` e os defeitos anotados em `REGISTRO.md`.

## Como usar

- **Em inglês** porque os modelos de imagem seguem melhor. As notas ficam em português.
- **Três tipos por direção:**
  - **Estilo:** um bloco para colar no fim de qualquer pedido novo daquela direção (outra sala, corredor, outra mesa).
  - **TV e celular do zero:** sem imagem de referência, já corrigindo os defeitos da versão 1.
  - **Correção:** usa a imagem atual como referência e só conserta os defeitos. É o caminho mais barato quando a direção for escolhida.
- **Formato:** TV em 16:9 (1920 x 1080 ou maior), celular em 9:16. Se o modelo não tiver opção de formato, escreva o formato no começo do pedido, como abaixo.
- **Modelo:** ainda não escolhido. A versão 1 usou Muse Image 2, que não aparece no acesso oficial (programa e MCP); lá o mais barato visto foi o Seedream 5.5. Conferir preço e formato antes de gerar, com aprovação.
- **Gerar só depois que o Afonso liberar a OpenArt de novo.** Primeiro uma imagem, conferir o débito, depois o resto.

## Bloco comum (vai no fim de todos)

```text
Present day. Photorealistic cinematic photograph, subtle film grain, natural materials, no 3D-render look. Empty of people: no people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks on screens or laptops, badges, flags, emblems, written papers, photos, maps, weapons or blood.
```

## A. Plantão da madrugada

**Estilo A**

```text
Style: present-day police detectives' office at night during rain, glass partitions and brushed steel, dark floor, cold blue light from ceiling panels, soft blue backlight, rain-streaked windows with blurred city lights, palette of deep navy #0F1822, charcoal felt #333B47, blue-grey wall #535C6A and steel #6E7B8C, quiet tense late-night mood.
```

**A-TV do zero** (16:9)

```text
Wide 16:9 image. Straight-on symmetrical camera at eye level, 35 mm lens, facing the back wall squarely with no tilt. On a plain smooth blue-grey wall hangs one huge completely empty pinboard of uniform charcoal-grey felt with a thin brushed-metal frame, softly backlit in blue: a perfect flat rectangle parallel to the picture, filling 68 percent of the image width and 62 percent of the image height, centred, with a visible margin of plain wall above it and on both sides. The wall areas left and right of the board are calm, plain and evenly dim. Floor-to-ceiling dark glass walls with rain only at the far left and far right edges. In the bottom strip only, fully below the board, six modern metal desks in two tidy rows with grey tops, slim switched-off monitors with plain black screens and plain unmarked bezels, one black office chair neatly at each desk; no desk fragments cut at the image edges.
```
+ Estilo A + Bloco comum.

**A-celular do zero** (9:16)

```text
Vertical 9:16 image. Strict top-down view of one detective's desk in the same office: matte charcoal-grey desk top (the same grey as the desks seen from the front, not black) filling the frame, cold blue night light. The centre, 75 percent of the height and almost the full width, is empty, smooth, evenly lit and low contrast. Objects only at the outer edges and partly cropped: at the top edge the base of a switched-off monitor with a soft blue glow spilling on the desk, at one top corner a plain dark mug seen exactly from above as a circle, at the bottom edge a sliver of a keyboard with blank keys.
```
+ Estilo A + Bloco comum.

**A-correção** (referência: `a-tv.png`)

```text
Keep this exact image, composition, camera, light and the exact size and position of the empty felt board. Only fix: remove every mark, logo or blur on the monitor bezels so they are plain and unmarked; remove the partial desks cut at the far left and far right edges, replacing them with plain dark floor; make the back-row chairs face their desks.
```

## B. Delegacia antiga

**Estilo B**

```text
Style: present-day detectives' office inside a many-decades-old public building still in use, high ceiling, tall mullioned windows, muted green glazed tiles up to mid-wall, worn plank floor and old rug, solid dark wood furniture with brass desk lamps and modern flat monitors, late-afternoon low amber sun from the side, long shadows, palette of deep brown #1E140A, dark wood #4A2A12, mid wood #71401D and cork #7D5332, warm serious mood, not a museum, not a period film.
```

**B-TV do zero** (16:9)

```text
Wide 16:9 image. Elevated camera as if from a mezzanine, looking across a deep room toward the far wall, which is parallel to the picture. On the plain plaster far wall hangs one huge completely empty pinboard of uniform cork with a thick dark wooden frame: a perfect undistorted rectangle facing the camera, filling 68 percent of the image width and 60 percent of the image height, with a clear margin of plain wall between its top and the ceiling and on both sides. The wall areas left and right of the board are calm plain plaster in soft shade; the tall windows are on the side walls, out of the area beside the board, so the sunlight enters from the side and falls across the floor. In the bottom strip only, fully below the board, the green tiled wall base, plain low cabinets without labels, and six old wooden desks receding along a central aisle, each with a modern switched-off flat monitor with a plain black screen and a glowing brass lamp, one chair neatly at each desk.
```
+ Estilo B + Bloco comum.

**B-celular do zero** (9:16)

```text
Vertical 9:16 image. Strict top-down view of one old dark worn wooden desk in the same office, warm late-afternoon amber light. The wood fills the frame. The centre, 75 percent of the height and almost the full width, is empty, calm, evenly lit and low contrast, only subtle wood grain. Objects only at the outer edges and partly cropped, each within 12 percent of the edge: at a top corner the round brass lamp shade seen from above with a soft warm glow, at the other top corner just the edge of a switched-off monitor, at a bottom corner the corner of a plain closed blank manila folder.
```
+ Estilo B + Bloco comum.

**B-correção** (referência: `b-tv.png`)

```text
Keep this exact image, composition, camera, warm light and the exact size of the empty cork board. Only fix: lower the ceiling line or extend the wall so there is a clear band of plain plaster wall above the board's frame; turn the bright window area at the far left into calm shaded plaster wall; remove the thin frame remnants above and below the board; make the cabinets in the background plain with no cards or labels.
```

## C. Força-tarefa

**Estilo C**

```text
Style: raw concrete warehouse hastily turned into a temporary present-day investigation room, concrete pillars, tall industrial windows, a closed roller door, plain unmarked cardboard boxes, cables taped to the concrete floor with grey tape, pale plastic folding tables, overcast morning, hard almost colourless daylight, desaturated palette of dark concrete #2A2C29, concrete #555857, mid grey #747878 and pale panel grey #B6B9BE, urgent improvised mood.
```

**C-TV do zero** (16:9)

```text
Wide 16:9 image. Low camera just behind the front row of tables, at table-top height; the plain blank lids of two laptops on pale folding tables loom large and slightly out of focus along the bottom edge, kept below the bottom 15 percent of the image. Beyond them, facing the camera squarely, stands one huge completely empty pale grey panel with a visible thickness of a few centimetres along its edges, mounted on simple wooden trestles: a perfect undistorted rectangle parallel to the picture, filling 68 percent of the image width and 60 percent of the image height, with a visible margin of concrete wall and ceiling above it and on both sides, nothing in front of its lower edge. The areas left and right of the panel are calm plain concrete wall and pillars; the bright windows stay far to the side, never directly left of the panel. Two more folding tables with chairs stand further back, fully below the panel. A few plain cardboard boxes against the pillars. No carts or unused furniture.
```
+ Estilo C + Bloco comum.

**C-celular do zero** (9:16)

```text
Vertical 9:16 image. Strict top-down view of one pale plastic folding table in the same warehouse, hard colourless overcast daylight. The matte plastic table top, with a fine moulded texture, fills the frame. The centre, 75 percent of the height and almost the full width, is empty, smooth and low contrast. Objects only at the outer edges and partly cropped, each within 12 percent of the edge: a grey cable running along the top part of one side edge, held down with two strips of plain grey tape, ending before the middle of the height; at the top edge a sliver of a closed plain laptop; at a bottom corner a roll of plain grey tape.
```
+ Estilo C + Bloco comum.

**C-correção** (referência: `c-tv.png`)

```text
Keep this exact image, composition, camera, light and the exact size and position of the empty pale panel. Only fix: give the panel a visible edge thickness of a few centimetres so it reads as a real board, not a flat overlay; move the laptops and chair that touch the panel's lower edge slightly down so nothing overlaps it; remove the empty metal cart at the left; turn the bright window directly left of the panel into calm concrete wall.
```

## Cena nova na mesma delegacia (modelo)

Para outra sala da direção escolhida (corredor, sala de interrogatório, recepção):

```text
[Formato] image. [Câmera e enquadramento]. [O que a cena mostra, só objetos neutros]. Same building and materials as the main office.
```
+ Estilo da direção + Bloco comum. Conferir com a "Ficha de consistência" de `FICHAS.md`.
