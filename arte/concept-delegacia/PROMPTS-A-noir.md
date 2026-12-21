# Direção A noir: pedidos prontos

Preparado em 21/12/2026 por Pixel. O Afonso escolheu a direção A (Plantão da madrugada) e pediu um clima mais sombrio, de cidade noir. **Nada foi gerado:** gerar só pelo MCP oficial da OpenArt e só quando o Salomão avisar que os créditos chegaram (docs/EQUIPE.md, regra 4).

Substitui `A-V2.md` como próxima versão de `a-tv.png` e `a-celular.png`. As áreas livres para a interface do Link continuam as mesmas de `A-V2.md`.

## O clima, em palavras nossas

Uma metrópole inventada, à noite, sob chuva forte. Torres altas de pedra escura, arcos góticos e pináculos que somem na névoa. Postes de luz amarelada contra o azul frio, neon fraco e borrado refletido no vidro molhado, sombras duras de persiana. Dentro, uma delegacia de hoje: vidro, aço, monitores finos, celulares. Filme policial noir, mas atual.

**Original:** nenhum símbolo, emblema, holofote no céu, nome de cidade conhecida ou personagem reconhecível. Os prompts descrevem só arquitetura, luz e clima, sem citar obra, marca ou lugar existente.

## O que precisa continuar livre (medido nas telas do Link, TV 1920 x 1080)

| Área | Posição | O que a foto faz ali |
|---|---|---|
| Mural | 17% a 83% da largura, 6% a 70% da altura | Feltro grafite liso, vazio, de uma cor, **sem sombra de persiana nem reflexo** |
| Caixas laterais | 5% a 17% e 83% a 95% da largura, 5% a 64% da altura | Janela com **névoa densa e clara**: só silhuetas suaves de torres, pouco contraste, em azul-acinzentado médio, mais claro que as caixas (`#0c1622`). Nada de poste, neon ou ponto de luz forte ali |
| Abaixo das caixas | mesmas faixas, 64% a 92% da altura | Aqui aparece a cidade nítida: bases dos prédios com arcos góticos, postes amarelos, neon fraco borrado na água do vidro |
| Mesas | 71% a 91% da altura | Oito mesas inteiras, monitores apagados e inteiros, sombras duras de persiana no chão e nas mesas |
| Faixa dos jogadores | 92% a 100% da altura, cerca de 90 px | Só frente das mesas, encosto das cadeiras e chão molhado de reflexo. Nada importante |

**Por que a névoa atrás das caixas:** a crítica de design (A1) diz que as caixas escuras somem sobre a sala escura. A névoa iluminada pela cidade dá um fundo médio, liso e calmo, que destaca as caixas, e ainda deixa a cidade noir visível em volta. A borda de 2 px e o fundo a 92% continuam por conta do Link.

**No celular (390 x 844, com corte de cerca de 9% de cada lado):** centro livre de 12% a 88% da altura (76%), objetos só no topo e na base, dentro dos 80% do meio da largura.

## Modelo e custo

**GPT Image 2.5 Sunburst**, pelo MCP oficial, configuração: 2K, qualidade média, PNG, `autoEnhancePrompt: false`. Preços consultados no MCP em 21/12/2026, sem gerar; o valor final é fechado na hora de gerar.

| Imagem | Caminho | Modo | Formato | Créditos |
|---|---|---|---|---|
| `a-tv.png` | **Recomendado:** a imagem atual como guia de composição (mantém o mural no lugar certo) | imagem para imagem | 16:9 | 12 |
| `a-tv.png` | Plano B: do zero | texto para imagem | 16:9 | 10 |
| `a-celular.png` | A imagem atual do celular mais a nova TV como referências | imagem para imagem | 9:16 | 12 |
| **2 imagens da sala** | | | | **24** |
| Lote do Delegado Chefe (5 imagens, `arte/personagens/delegado-chefe/FICHA.md`) | | | | 58 |
| **Total: sala + delegado** | | | | **82** |
| Reserva sugerida: sala ~60 + delegado ~100 | | | | **~160** |

- **Por que partir da imagem atual:** a mudança de clima é grande, mas o mural já está no tamanho certo (66% x 63%). Usar a imagem atual como guia evita repetir o problema da versão 1, quando o mural saía pequeno.
- O preço de 12 supõe uma referência. O celular usa duas; ainda não deu para cotar com as referências reais. Conferir o débito no primeiro.
- **Ordem:** primeiro só a TV, conferir débito e medidas; depois o celular.
- **Saldo agora:** 14 créditos, plano Starter, sem uso comercial (termos da OpenArt, seção 4.1).

**Verificação de propriedade intelectual:** a ferramenta da OpenArt (`openart_ip_safety_check`) só analisa **imagens já geradas**, não textos, e cobra por arquivo. Por isso não foi rodada. Os prompts foram conferidos à mão: não citam obra, marca, personagem nem cidade existente. Depois de gerar, dá para cotar a verificação das imagens e pedir aprovação antes.

## Pedidos

### a-tv, a partir da imagem atual (recomendado; referência: `a-tv.png`; 16:9)

```text
Use the reference image as the layout guide: keep its straight-on symmetrical eye-level camera and keep the large empty charcoal felt board exactly in its size and position, its left edge at about 17 percent and its right edge at about 83 percent of the image width, its top at about 6 percent and its bottom at about 70 percent of the image height. Restyle the whole scene into a darker, moodier present-day detectives' office in an invented gothic metropolis at night, in the spirit of a modern film noir. The board stays one uniform matte charcoal colour, completely empty, softly backlit in cold blue, with no shadows, stripes or reflections on it. On both sides of the board, floor-to-ceiling windows in thin black steel frames, wet with heavy rain. In the upper part of these side windows, from the top down to about 65 percent of the image height, the view is dense, softly glowing blue-grey fog with only faint, low-contrast silhouettes of tall dark stone towers, pointed spires and gothic arches: a calm, even, medium-tone surface, lighter than a very dark navy panel, with no bright lamps, no neon and no sharp lights. Lower in the side windows, below about 65 percent of the image height, the city becomes clearer: the dark stone bases of the buildings with gothic arches, a few amber streetlamps glowing through the rain, faint blurred neon colours reflected on the wet glass. Between 71 and 91 percent of the image height, fully below the board, eight modern metal desks in two rows of four with switched-off slim monitors showing plain black screens and plain unmarked bezels, one black chair at each desk, only complete desks; hard striped shadows from window blinds fall across the desks and the floor, never on the board. The bottom 9 percent shows only desk fronts, chair backs and a dark floor with wet-looking reflections. Lighting: cold blue ambient night light against warm amber streetlight, hard shadows, deep blacks, light mist in the air. Present day, contemporary computers. Photorealistic, subtle film grain, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks, badges, flags, emblems, symbols in the sky, searchlight beams, written papers, photos, maps, weapons or blood.
```

### a-tv, do zero (plano B; sem referência; 16:9)

```text
Wide 16:9 photorealistic cinematic photograph of a present-day police detectives' office in an invented gothic metropolis at night during heavy rain, in the spirit of a modern film noir, empty of people. Straight-on symmetrical camera at standing eye height, 35 mm lens, facing the back wall squarely with no tilt. On the back wall hangs one huge completely empty pinboard of uniform matte charcoal felt with a thin black steel frame, softly backlit in cold blue: a perfect flat rectangle parallel to the picture, its left edge at 17 percent and its right edge at 83 percent of the image width, its top at 6 percent and its bottom at 70 percent of the image height, with no shadows, stripes or reflections on it. On both sides of the board, floor-to-ceiling windows in thin black steel frames, wet with heavy rain. In the upper part of these side windows, from the top down to about 65 percent of the image height, the view is dense, softly glowing blue-grey fog with only faint, low-contrast silhouettes of tall dark stone towers, pointed spires and gothic arches: a calm, even, medium-tone surface, lighter than a very dark navy panel, with no bright lamps, no neon and no sharp lights. Lower in the side windows, below about 65 percent of the image height, the city becomes clearer: the dark stone bases of the buildings with gothic arches, a few amber streetlamps glowing through the rain, faint blurred neon colours reflected on the wet glass. Between 71 and 91 percent of the image height, fully below the board and never touching it, eight modern metal desks in two rows of four with switched-off slim monitors showing plain black screens and plain unmarked bezels, one black chair at each desk, only complete desks; hard striped shadows from window blinds fall across the desks and the floor, never on the board. The bottom 9 percent shows only desk fronts, chair backs and a dark floor with wet-looking reflections. Lighting: cold blue ambient night light against warm amber streetlight, hard shadows, deep blacks, light mist in the air. Contemporary computers. Subtle film grain, natural materials, no 3D-render look. No people, hands or human shadows. Absolutely no text, letters, numbers, readable clocks, signs, labels, logos, brand marks, badges, flags, emblems, symbols in the sky, searchlight beams, written papers, photos, maps, weapons or blood.
```

### a-celular (referências: `a-celular.png` e a nova `a-tv`; 9:16)

```text
Edit the first reference image, a strict top-down view of a detective's desk, into the same darker film-noir mood as the second reference image. Keep the strict top-down camera. The desk top is a matte charcoal-grey surface, the same grey as the desks in the second reference, filling the frame. The centre, from 12 to 88 percent of the height and the full width, stays empty, smooth and low contrast: only very soft, faint diagonal stripes of shadow from window blinds and a faint, soft pattern of rain-streak shadows, both barely visible. Light: cold blue night light from the monitor at the top against a warm amber streetlight glow at the bottom. Objects only at the top and bottom edges, partly cropped, all within the middle 80 percent of the width and nothing near the left or right edges: at the top the base of a switched-off slim monitor with a soft cold blue glow spilling on the desk, beside it a plain dark mug seen exactly from above as a perfect circle; at the bottom a sliver of a keyboard with blank keys lit by the amber glow. Present day. Photorealistic, subtle film grain, no 3D-render look. No people, hands or shadows of people. Absolutely no text, letters, numbers, clocks, labels, logos, brand marks, badges, flags, emblems, symbols, written papers, photos, phones, weapons or blood.
```

## Conferir em tamanho real

1. Mural com pelo menos 64% x 60%, entre 17% e 83% da largura, liso, vazio, **sem sombra de persiana**. Medir em pixels e anotar em `REGISTRO.md` para o Link.
2. Atrás das caixas (5% a 17% e 83% a 95%, até 64% da altura): névoa lisa, mais clara que `#0c1622`, sem ponto de luz forte. Testar em `docs/esbocos/telas/tv-a-mural-cheio.html`.
3. Nos 9% de baixo, nada importante; monitores inteiros acima disso.
4. Original: nenhum símbolo no céu, holofote, emblema, letreiro, nome de cidade ou personagem reconhecível. Na dúvida, descartar.
5. Nada de texto, número, marca, brasão, pessoa, arma ou sangue, também nos reflexos e no neon.
6. Celular: centro calmo de 12% a 88%, nada nas laterais, mesmo cinza das mesas da TV.
