# Arte: créditos gastos na OpenArt

Feito por Pixel em 21/12/2026. Fonte: saldo da conta lido no MCP da OpenArt antes e depois de cada rodada, e a pasta "Caso Aberto" (Personal Project). Plano Starter, 4.000 créditos no início.

**Geração parada** a pedido da Zelda até o Salomão liberar (nenhuma imagem nem checagem de IP).

## O que foi gerado e cobrado

A OpenArt mostra o saldo, não o preço de cada imagem. Por isso, o valor por imagem dentro de uma rodada é estimado pela cotação; o total de cada rodada é exato (diferença de saldo).

| Rodada | Arquivo | Créditos | Refeita? | Situação |
|---|---|---|---|---|
| 1 | `arte/personagens/delegado-chefe/delegado-base.png` | ~10 (cotado) | não | aprovada pelo Afonso |
| 1 | `arte/concept-delegacia/a-tv-noir.png` | ~18 | não | reprovada (trocar por quadro branco) |
| 1 | checagem de IP de `a-tv-noir.png` | 30 | não | `undetected` |
| 1 | checagem de IP de `delegado-base.png` | 30 | 1 tentativa falhou (erro 400) e foi reembolsada | `undetected` |
| **1 total exato** | | **88** (4.000 → 3.912) | | |
| 2 | `arte/concept-delegacia/a-tv-quadro-rodinhas.png` | ~13 a 16 | não | substituída pela v2 |
| 2 | `arte/concept-delegacia/a-tv-quadro-parede.png` (+ recorte local, sem custo) | ~13 a 16 | não | descartada (Afonso preferiu rodinhas) |
| 2 | `arte/personagens/delegado-chefe/delegado-retrato-tv.png` | ~13 a 16 | não | aprovada pelo Afonso (21/12) |
| 2 | `arte/personagens/delegado-chefe/delegado-verde-neutra.png` | ~13 a 16 | não | aprovada pelo Afonso (21/12) |
| **2a total exato** | | **58** (3.912 → 3.854) | | |
| 2 | `arte/personagens/delegado-chefe/delegado-verde-desconfiada.png` | 16 | não | aprovada pelo Afonso (21/12), fundo transparente |
| 2 | `arte/personagens/delegado-chefe/delegado-verde-apressada.png` | 16 | não | aprovada pelo Afonso (21/12), fundo transparente |
| **2b total exato** | | **32** (3.854 → 3.822) | | |
| 3 | `arte/concept-delegacia/a-tv-quadro-rodinhas-v2.png` (+ `-recorte.png` local, sem custo) | 16 | sim, refaz a rodinhas v1 | escolhida pelo Afonso |
| **3 total exato** | | **16** (3.822 → 3.806) | | |

**Total desde o início: 194 créditos** (4.000 → 3.806). Saldo atual: **3.806** (conferido no MCP, igual ao do Salomão).

Imagens cobradas: 9 (8 diferentes + 1 refeita). Checagens de IP cobradas: 2. Recortes feitos no computador: sem custo.

## O que ainda falta e custo estimado

| Item | Quantidade | Estimativa |
|---|---|---|
| Checagem de IP da sala escolhida (`a-tv-quadro-rodinhas-v2-recorte.png`) | 1 | 30 |
| Checagem de IP das 4 imagens do delegado (aprovadas; escopo ainda não definido; recomendação: só o retrato) | 1 a 4 | 30 a 120 |
| Sala noir do celular (9:16), com quadro branco igual ao da TV | 1 | ~16 |
| Josué Damasceno (ficha em `arte/personagens/josue-damasceno/FICHA.md`) | 6 | 68 cotados antes; ~96 pelo preço real com referência (16 cada) |
| Refazer, se alguma sair fora da medida (folga) | ~2 a 3 | ~32 a 48 |

Sem checagens: ~112 a 160. Com a checagem recomendada (sala + retrato, 60): ~172 a 220. Com a sala e as 4 do delegado (150): ~262 a 310. Escopo da checagem: o Afonso escolheu sala + as 4 do delegado (feito, ver abaixo). Checagem de Josué (6 × 30 = 180) só se a Zelda pedir.

Fora desta leva, ainda sem ficha: os 6 suspeitos em duas idades, ~132 cotados antes (~192 pelo preço real), sem tentativas refeitas.

## Checagem de IP aprovada pelo Afonso (21/12): sala + 4 do delegado

Cobrado: **150 créditos** (3.806 → 3.656). Total desde o início: **344**. Saldo: **3.656**. A checagem relata semelhanças; não é liberação jurídica.

| Arquivo | Resultado | Semelhança apontada |
|---|---|---|
| `a-tv-quadro-rodinhas-v2.png` (sala escolhida) | **detected** | castelo de um filme famoso (dono: grande estúdio), 0,95, nas torres da janela |
| `delegado-retrato-tv.png` | **warning** | Palácio de Westminster (UK Parliament), 0,85, nos prédios do fundo |
| `delegado-verde-neutra.png` | undetected | nenhuma |
| `delegado-verde-desconfiada.png` | **detected** | rosto parecido com um ator real, 0,95 |
| `delegado-verde-apressada.png` | undetected | nenhuma |

Proposta (sem gerar até liberar): na sala e no retrato, trocar a cidade das janelas por prédios genéricos sem torres de castelo (~16 cada, ou editar só as janelas). Na desconfiada, refazer o rosto a partir da base aprovada (~16) e checar de novo (30 cada).

## Refazer das 3 reprovadas (aprovado pelo Afonso em 21/12, teto 140)

| Arquivo novo | Créditos | Refeita? | Checagem de IP (30) |
|---|---|---|---|
| `arte/concept-delegacia/a-tv-quadro-rodinhas-v3.png` (+ `-v3-recorte.png` para a TV, 1920x1080, superfície x 321–1599, y 57–761) | 16 | sim, refaz a v2 (cidade comum nas janelas) | undetected |
| `arte/personagens/delegado-chefe/delegado-retrato-tv-v2.png` | 16 | sim, refaz o retrato (cidade comum ao fundo) | undetected |
| `arte/personagens/delegado-chefe/delegado-verde-desconfiada-v2.png` | 16 | sim, refeita a partir da neutra | undetected |

O modelo desenhou um xadrez no fundo da desconfiada v2, em vez de transparência; removi o xadrez no computador (sem custo) e o arquivo final tem fundo transparente de verdade.

Cobrado nesta leva: **138** (48 imagens + 90 checagens), teto 140. Total desde o início: **482**. Saldo: **3.518**.

Substituídas (não usar): `a-tv-quadro-rodinhas-v2*.png`, `delegado-retrato-tv.png`, `delegado-verde-desconfiada.png`.

**Aprovadas pelo Afonso (21/12):** as 3 refeitas acima.

## Arte do caso 1, bloco (a): 6 suspeitos nas duas idades + Josué (orçamento aprovado pelo Afonso em 21/12, teto 1.277)

Fichas novas (sem custo): `arte/personagens/{breno-salgueiro,caio-fontoura,ivone-tavares,livia-quintela,norma-lacerda,raul-pimenta}/FICHA.md`. Roupas são proposta do Pixel; a Sherlock confere.

| Personagem | Hoje (texto, 10) | 1998 (a partir de hoje, 16) | Checagem de IP (30 cada) |
|---|---|---|---|
| Breno Salgueiro (62/34) | `breno-2026-base.png` | `breno-1998-base.png` (v2) | hoje: undetected; 1998 v1: **detected** (personagem de filme e ator real, 0,95), refeita uma vez; v2: undetected |
| Caio Fontoura (50/22) | `caio-2026-base.png` | `caio-1998-base.png` | undetected / undetected |
| Ivone Tavares (64/36) | `ivone-2026-base.png` | `ivone-1998-base.png` | undetected / undetected |
| Lívia Quintela (54/26) | `livia-2026-base.png` | `livia-1998-base.png` | undetected / undetected |
| Norma Lacerda (63/35) | `norma-2026-base.png` | `norma-1998-base.png` | undetected / undetected |
| Raul Pimenta (61/33) | `raul-2026-base.png` | `raul-1998-base.png` | undetected / undetected |
| Josué Damasceno (62/34) | `josue-hoje-base.png` | `josue-1998-base.png` | undetected / undetected |

Cobrado no bloco (a): **648** = 182 imagens (7 × 10 + 7 × 16) + 420 checagens (14 × 30) + 46 refazer Breno 1998 (16 + 30). Saldo: 3.518 → **2.870**. Restam **629** do teto de 1.277 para os blocos (b) e (c) (previstos ~530 + folga). Piso de 2.241 respeitado.

Observações para a aprovação: Lívia (26) e Breno (34) em 1998 parecem um pouco mais velhos; a cicatriz de Josué na sobrancelha quase não aparece. A checagem relata semelhanças; não é liberação jurídica.

### Bloco (a), ajuste da Sherlock (21/12): Breno sem óculos nas duas idades

| Arquivo | Como | Créditos | Checagem de IP (30) |
|---|---|---|---|
| `arte/personagens/breno-salgueiro/breno-2026-base.png` (v3) | imagem para imagem da anterior, só tirando os óculos | 16 | undetected |
| `arte/personagens/breno-salgueiro/breno-1998-base.png` (v3) | a partir da nova de hoje, sem óculos e com cara de 34 anos | 16 | undetected |

Cobrado: **92** (32 imagens + 60 checagens). Saldo: 2.870 → **2.778**. Gasto na leva até agora: **740** de 1.277; restam **537**. Lívia e Josué de 1998 continuam como estão até o Afonso decidir (custaria 46 cada, 92 os dois, com checagem). As versões com óculos foram substituídas.

### Bloco (a): FINAIS (aprovado pelo Afonso em 21/12)

Bases finais, nas duas idades: `breno-salgueiro/breno-{2026,1998}-base.png` (a versão sem óculos, a que a Zelda chamou de v2), `caio-fontoura/caio-*`, `ivone-tavares/ivone-*`, `livia-quintela/livia-*`, `norma-lacerda/norma-*`, `raul-pimenta/raul-*`, `josue-damasceno/josue-{hoje,1998}-base.png`, todas em `arte/personagens/`. Lívia e Josué de 1998 foram trocados pelas versões rejuvenescidas abaixo, que o Afonso pediu.

### Rejuvenescer Lívia e Josué de 1998 + bloco (b), sala do celular (aprovado em 21/12)

| Arquivo | Como | Créditos | Checagem de IP (30) |
|---|---|---|---|
| `arte/personagens/livia-quintela/livia-1998-base.png` (v2) | a partir da Lívia de hoje, com cara de 26 anos | 16 | undetected |
| `arte/personagens/josue-damasceno/josue-1998-base.png` (v2) | a partir do Josué de hoje, com cara de 34 anos e cicatriz visível na sobrancelha esquerda dele | 16 | undetected |
| `arte/concept-delegacia/a-celular-v2.png` (9:16, 1296x2304) | mesa vista de cima, a partir da sala da TV v3; centro calmo de 12% a 88% | 16 | undetected |

Na sala do celular, as sombras de chuva no canto de cima à esquerda pareciam linhas de letras borradas. Suavizei esse trecho no computador, sem custo. A checagem foi feita na imagem original da OpenArt; a suavização só apaga sombra.

Cobrado: **138** (48 imagens + 90 checagens). Saldo: 2.778 → **2.640**. Gasto na leva: **878** de 1.277; restam **399** para o bloco (c). Piso de 2.241 respeitado.

### Josué: cicatriz e idade (pedido do Salomão, 21/12)

| Arquivo | Como | Créditos | Checagem de IP (30) |
|---|---|---|---|
| `arte/personagens/josue-damasceno/josue-1998-base.png` (v3) | edição a partir da v2: rosto de ~34 anos (sem rugas nem vincos) e cicatriz clara cortando a ponta de fora da sobrancelha esquerda dele | 16 | undetected |
| `arte/personagens/josue-damasceno/josue-hoje-base.png` | retoque no computador, sem custo: a mesma cicatriz, discreta, no mesmo lugar (a ficha pede nas duas idades) | 0 | não refeita (só a sobrancelha mudou; a original veio undetected) |

Cobrado: **46**. Saldo: 2.640 → **2.594**. Gasto na leva: **924** de 1.277; restam **353** para o bloco (c). Recortes do rosto antes e depois em `Shared/caso-aberto/bloco-a/josue-*-rosto-antes-depois.png`.

### Bloco (b): FINAL (aprovado pelo Afonso em 21/12)

Sala do celular final: `arte/concept-delegacia/a-celular-v2.png`. As versões `a-celular.png`, `b-celular.png` e `c-celular.png` ficam só como histórico.

### Bloco (c): conta antes de gerar (21/12, nada gasto)

Saldo real na OpenArt: **2.594** (conferido). Teto: restam **353** de 1.277. Piso: 2.594 − 2.241 = **353**, o mesmo limite. Preços cotados hoje no `openart_model_cost` (GPT Image 2.5 Sunburst, 2k, média, 1 imagem).

| ID | Gerar | Referências | Checagem (30) | Subtotal |
|---|---|---|---|---|
| FT01 hall 2026 | 10 | 0 | não | 10 |
| FT02 crachá | 10 | 0 | sim | 40 |
| FT03 hall 1998 | 10 | 0 | não | 10 |
| FT04 festa 1998 | 32 | 4 (Breno, Raul, Caio, Norma de 1998) | sim | 62 |
| FT05 câmera do presídio | 16 | 1 (Josué de hoje) | sim | 46 |
| FT06 print do Papo | 10 | 0 | sim | 40 |
| FT07 selfie da Norma | 16 | 1 (Norma de 2026) | sim | 46 |
| FT08 Lívia e a chave | 16 | 1 (Lívia de 2026) | sim | 46 |
| FT09 câmera de rua | 10 | 0 | sim | 40 |
| FT10 balcão e rádio | 10 | 0 | não | 10 |
| FT11 estúdio | 10 | 0 | sim | 40 |
| **Total** | **150** | | **240** | **390** |

390 passa 37 do que resta, e não sobra reserva para refazer. Aumentar o teto não resolve sozinho, porque o piso de 2.241 trava no mesmo ponto. Opções enviadas à Zelda; nada gerado até ela decidir.

### Bloco (c): fotos das provas (opção A, aprovada pelo Afonso em 21/12)

Sem texto, horas, números ou carimbos nas imagens: as plaquinhas e cartões de perícia saem lisos, o crachá sai liso e o painel da rodoviária sai borrado. O Link escreve por cima no jogo. A FT06 (print do Papo) fica com o Link, em código. Arquivos em `arte/evidencias/caso-01/` (PNG) e `casos/caso-01/jogo/imagens/ftNN.jpg` (1280 px, JPEG 78, de 165 a 262 KB).

| ID | Como | Créditos | Checagem de IP (30) |
|---|---|---|---|
| FT01 hall 2026, 4 plaquinhas lisas | texto para imagem | 10 | não (opção A) |
| FT02 crachá liso, presilha quebrada | texto para imagem | 10 | não (opção A) |
| FT03 hall 1998, P&B, 3 cartões lisos | texto para imagem | 10 | não (opção A) |
| FT04 festa 1998 com Breno, Raul, Caio e Norma | 4 referências (rostos de 1998) | 32 | undetected |
| FT05 câmera do presídio, Josué | 1 referência (Josué de hoje) | 16 | undetected |
| FT07 selfie da Norma na rodoviária | 1 referência (Norma de 2026) | 16 | undetected |
| FT08 Lívia fechando o registro | 1 referência (Lívia de 2026) | 16 | undetected |
| FT09 câmera de rua, carro na chuva | texto para imagem | 10 | **detected**: Volkswagen (marca, 0,9). Refeita uma vez, apagando o emblema no computador e reenviando: **detected** de novo, BMW Série 3 E90 (desenho, 0,9). **Volta para a Zelda.** Guardada como `ft09-reprovada-ip.png`, fora do jogo. |
| FT09, nova checagem | arquivo corrigido enviado | 0 | 30 |
| FT10 balcão com rádio, 1998 | texto para imagem; a 1ª versão tinha tapete na escada e no hall (proibido), refeita só com balcão e parede | 10 + 10 | não (opção A) |
| FT11 estúdio, 1998 | texto para imagem; no computador: ponteiro do temporizador virado para as 11 (23h), etiqueta borrada da mesa apagada e recorte para tirar o tapete do canto | 10 | não (opção A) |

Cobrado: **330** (150 imagens + 180 checagens). Saldo: 2.594 → **2.264** (conferido na OpenArt). Gasto na leva: **1.254** de 1.277; restam **23**. O saldo está 23 acima do piso de 2.241; parei aqui.

### Bloco (c): FINAIS (aprovado pelo Afonso em 21/12)

FT01, FT02, FT03, FT04, FT05, FT07, FT08, FT10 e FT11 estão finais. FT06 e FT09 ficam com o Link, desenhadas em código, sem créditos. A OpenArt está parada: restam 23 créditos e o saldo de 2.264 está no piso combinado. Só volto a gerar ou checar com um teto novo aprovado pelo Afonso.
