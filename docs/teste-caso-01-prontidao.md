# Caso 1: partida inteira no servidor e no navegador (GLaDOS, 21/12/2026)

Sem spoiler: só contagens. A solução é lida do `segredo.json` na hora do teste e não é escrita em lugar nenhum. Detalhes com spoiler, se houver, ficam em `casos/caso-01/roteiro/revisao-glados.md`.

## Resultado
O caso 1 **joga do começo ao fim**, com 3, 6 e 8 detetives no teste automático e com 4 (1 humano no navegador + 3 virtuais) numa partida real, sem erro e sem vazar segredo.

Teste: `servidor/teste/glados-caso01-e2e.test.ts` (6 testes, ~3 min, banco `teste_*` próprio; o banco real não é tocado).

| O que foi conferido | Resultado |
|---|---|
| Os 7 capítulos rodam até a acusação (abertura, 5 investigações/visita/aparelho/interrogatório, decisão) | passa com 3, 6 e 8 |
| Pistas por capítulo (comuns acumuladas) | 6, 12, 14, 25, 28, 32 (cap. 7 não traz pista nova) |
| Pistas pessoais por mesa e capítulo | 1 a 3; com 8 detetives, 1 cada; ninguém fica sem pista |
| Textos: vazio, `undefined`, `null`, `{{`, pista de capítulo futuro | 0 achados |
| Visita (cap. 3), prova certa | as 7 lembranças abrem com a prova; a lembrança com erro é corrigida por contestação |
| Visita, tentando às cegas | 3 provas erradas + 2 dicas abrem cada lembrança (versão curta). É a regra "ninguém fica preso" (Zelda confirmou: intenção) |
| Pasta de revisão (3 perguntas) | aparece no cap. 2, aberta no cap. 7, todos registram |
| Acusação + revelação | final `resolvido`; promovidos = 2 por detetive (acusação e pasta) |
| Vazamento (antes da revelação) | texto da revelação, `solucao`, `pistas_falsas`, `aceita`, `abre`, `correcao` e pistas de capítulo futuro: 0 em TV e celulares |
| Guardar na visita, desligar o servidor, subir de novo, outra TV, continuar | mesma vez, mesmas provas tentadas, mesmas pistas; prova repetida segue recusada |
| Maior mensagem de estado | 57 KB (3 a 8 detetives) |

## Queda, volta e destaque (teste automático, 6 detetives)
| O que foi conferido | Resultado |
|---|---|
| Celular cai no cap. 4 | a TV marca a mesa "sem sinal"; ao voltar com o mesmo token as pistas são idênticas e o sinal volta |
| TV cai no cap. 5 | os celulares recebem "TV caiu" (relógio parado); a TV volta, o relógio volta a andar e capítulo e pistas são os mesmos |
| Revelação e destaque da equipe | 6 votantes; cada um vê 5 candidatos (nunca a si mesmo); com todos votando fecha sozinho, 1 mesa destacada |
| Textos (80 evidências, 23 falas, títulos de capítulo) | sem espaço duplo, sem texto cortado, sem caractere quebrado, sem título repetido; título mais longo 27 letras; texto mediano 220, 90% até 525, máximo 879 caracteres; quebras de linha (29 textos) aparecem no celular (`whitespace-pre-line`) |

## Partida no navegador (servidor do código atual, cópia isolada do banco)
Rodei numa instância isolada (servidor do código-fonte atual na porta 3100, banco copiado do backup `./jogo.sh backup`, TV e celular no Vite). **Não usei o servidor docker antigo (porta 3000, build antigo) nem o banco real**, que ficaram intocados. 1 celular de verdade (navegador) + 3 jogadores virtuais por Socket.IO.

| O que foi conferido | Resultado |
|---|---|
| Capítulos 1 a 7 e acusação no celular | tudo avança; diálogo "Terminou este capítulo?" e "Pronto" funcionam |
| Textos longos no celular (pistas de até 879 caracteres) | cabem e rolam, sem estourar a largura |
| Pasta no cap. 2 e "Anexar prova" | lista de provas ok; no cap. 2 só aparece o que o jogador já tem |
| Acusação | 6 suspeitos com foto, 6 armas, 6 lugares, relógio, "Anexar prova"; TV mostra "acusando…" para todos e o mural trava |
| Lacre com pista guardada | diálogo "Pistas guardadas, compartilhar todas agora?" com o aviso de que não concorre à promoção; sem prova anexada também avisa |
| TV depois que um jogador lacra | continua "acusando…" para todos (nenhuma pista de quem foi primeiro) |
| Revelação, fim e destaque | revelação lista os promovidos; celular mostra "Você acertou / marcou" por item; destaque com 4 votantes fecha quando todos votam; "Fim da partida" |
| **Visita, celular cai na vez** | recarregar a página na vez restaura sessão e vez. Com o celular da vez derrubado: a TV continua "na vez" sem "sem sinal" e **não pula sozinha** (≥20 s); os outros ganham "Emperrou? Passar"; 1 voto não passa, 2 votos (mais da metade dos outros presentes) passam a vez; ao religar, estado correto |
| Celulares caem juntos na acusação e voltam (`sala:recuperar`) | cap. acusação e as 12 pistas de cada um de volta |

## Rodada 2 no navegador (instância isolada nova)
Servidor do código atual na porta 3100, banco vazio próprio (`caso_aberto_glados`), TV e celular no Vite. Banco real e servidor docker intocados (backup feito antes). 1 celular de verdade + 3 virtuais por Socket.IO, partida de 4 do começo ao fim.

| O que foi conferido | Resultado |
|---|---|
| Visita: celular da vez cai, 2 vezes seguidas (4527df4) | a TV mostra "está sem sinal, a vez passa sozinha em" com contagem de ~2 min e a plaquinha "sem sinal"; a vez passa sozinha; a 2ª queda seguida repete; a vez pula quem está sem sinal há mais de 2 min; ao religar, estado correto. **C8 corrigido** |
| TV cai no cap. 3 (visita) | o celular mostra "Relógio parado: a TV saiu do ar" em ~6 s; ao voltar, a TV recupera capítulo, vez e placar, e o aviso some |
| Fala longa da lembrança (3 linhas, 294 caracteres) | a caixa cresce para cima, sem tocar nas plaquinhas (fbdbff6). **C9 corrigido** |
| Selo "imagem provisória" | sumiu onde há retrato (visita e prova mostrada); documento com ícone ok |
| Título "Os interrogatórios" | 1 linha, sem invadir o Mural. **C10 corrigido** |
| Revelação (1030 caracteres) | termina antes do fim da caixa (antes passava 57 px). **C11 corrigido** |
| TV na revelação, destaque e fim (cc289df) | "no celular, toquem em Já vi: X de Y", depois "votem no destaque, no celular"; no fim, "Fim da partida" na TV e no celular, com o resultado de cada um |
| Aparelho do cap. 4 pelo protocolo (virtuais) | começa fechado; 3 palpites errados diferentes liberam a dica; 1 voto não abre, 2 votos dão a 1ª dica; mais 2 votos (2ª dica) abrem o aparelho; pistas de cada mesa de 6 para 8, comuns de 14 para 25 |
| Aparelho do cap. 4 pela tela | **não dá para testar: a tela não existe (C12)** |

## Rodada 3: tela do aparelho (commit 99bbe35 do Link), caso 1 no navegador
Instância isolada nova (servidor do código atual na porta 3100, banco vazio próprio, TV e celular no Vite); banco real e servidor docker intocados. 1 celular de verdade + 3 virtuais, partida de 4 até o capítulo 5.

| O que foi conferido | Resultado |
|---|---|
| Celular no cap. 4 | aba "Aparelho" abre sozinha, aviso "Aparelho trancado", campo de senha + Tentar, "faltam N" para a dica, caixa "Pronto só depois de abrir"; o botão Pronto some |
| TV no cap. 4 | quadro "Celular de Téo trancado" com o que fazer e "Faltam 3"; depois as erradas riscadas, a dica e os votos |
| Senha errada, repetida, vazia | errada entra em "Já tentaram" com quem tentou; repetida diz "Essa senha já foi tentada."; Tentar fica desligado com campo vazio |
| 3 erradas diferentes | aparece "Pedir dica"; 1 voto = "1 de 2 pediram" e não abre; "Desistir" tira o voto; 2 votos mostram a dica 1 no celular e na TV |
| Pronto com aparelho trancado | botão some no celular; pelo protocolo o servidor recusa os 3 virtuais (`aparelho_fechado`) |
| Dica extra (2 votos) | aparelho abre ("Abriu com a última dica"); celular passa a mostrar "Pronto, por mim pode seguir"; pistas pessoais 6 para 8 e comuns 14 para 25; TV mostra "Aparelho aberto" grande e, depois de ~20 s, uma linha |
| Pronto depois de abrir | avança para o cap. 5; sem aba "Aparelho" e sem quadro na TV |
| Celular estreito (360 px), 6 abas | as 6 abas cabem sem rolar (8 a 352 px), nenhuma letra cortada, sem estouro lateral; ficam coladas ("Arquivo" e "Caderno" sem folga) e o apelido vira "GLa…" |
| Senha certa pela tela | **não testei** (não leio a senha; protocolo e e2e cobrem). O Link testou "acertou" no navegador no caso de teste dele |

Achados novos (baixa): (a) o campo aceita letras ("abc" conta como tentativa errada) apesar do texto "senha de quatro números"; (b) com a dica 1 na TV, o quadro cresce para cima e passa uns 26 px por cima do painel "Cor e letra do anel"; (c) abas coladas e apelido cortado a 360 px. **C12 corrigido (bloqueio resolvido).**

## Rodada 4: as 11 fotos (celular e mural), instância isolada
Partida do caso 1 jogada até o capítulo 7 com 4 detetives (1 pelo navegador, 3 virtuais), banco e porta separados do jogo real.
- **Carregam: 11 de 11, nenhum 404 nem imagem quebrada** (`naturalWidth` maior que zero em todas). Tamanhos: 8 horizontais 1280×720 (ft01–ft05, ft09–ft11), 2 verticais 853×1280 (ft07, ft08) e ft06 vertical 1080×1350 (desenhada em código, `.png`). ft09 desenhada em código também carrega (1280×720). Os 6 retratos de suspeitos (480×640) carregam.
- **Cartões do Arquivo:** 11 de 11 com miniatura 66×66 dentro do cartão (440×82), título em 1 linha, nada cortado.
- **Diálogo da pista:** a foto fica em 448×240 com `object-fit: contain` (vertical não distorce nem estoura); nenhum diálogo tem rolagem lateral; títulos em 1 linha; "Fechar" sempre visível.
- **Mural do celular:** foto fixada vira miniatura 133×48 dentro do cartão, sem quebrar, sem rolagem lateral, 0 imagens quebradas na tela.
- **Achado baixo (F1):** na pista com texto mais longo o diálogo rola por dentro (conteúdo 928 px para área de 800 px) e "Prender no mural" fica abaixo da dobra até rolar. Alcançável, só não aparece de primeira. Não é culpa da foto.
- **Achado baixo (F2):** a foto vertical no diálogo mostra uma faixa estreita (448×240, `contain`); o detalhe das verticais (ft06, ft07, ft08) fica pequeno. Sugestão (Link): altura maior para fotos verticais.
- Não verificado: ler o conteúdo desenhado de ft06 e ft09 (não abri as imagens); mural da TV com foto fixada.

## Rodada 5: interrogatório, correções do Link (ff544ee, 173c8a1, 7a4bab5) e partida completa
Instância isolada (porta e banco separados, jogo real intocado), 4 detetives (1 pelo navegador, 3 virtuais).
- **Partida completa até "encerrada":** caps. 1 a 7, visita, aparelho (senha pelo protocolo), interrogatório, acusação, revelação, destaque (voto pela tela) e "Fim da partida". Sem erro de servidor nem tela presa.
- **Interrogatório (cap. 6):** o pool tem 18 perguntas (3 por suspeito), mas o servidor deixa **6 por partida** (`INTERROGATORIO.total`). TV mostra "Vez de X", "Perguntas do caso n de 6" e as 18 agrupadas por suspeito; escolher pela tela abre diálogo com "restam N no caso"; a resposta toca na TV por `duracao_s` (áudio com autoplay, sem erro) e o celular diz "Olhem a TV"; feitas ficam com ✓ e desabilitadas. Regras do servidor conferidas: `respondendo`, `perguntas_acabaram` depois da 6ª, voto de passar (maioria dos outros) troca a vez, ordem de vez coerente. O Arquivo ganha a seção "Depoimentos" (6) com "Prender no mural"; o depoimento fixado aparece na TV como cartão.
- **As 18 perguntas:** 6 jogadas ao vivo; as outras 12 só validadas em arquivo e dados (cada partida só permite 6). Os 18 áudios existem e a duração fica a menos de 1,5 s de `duracao_s` (0 divergentes, ffprobe).
- **F1 e F2 corrigidos (ff544ee):** foto vertical no diálogo agora 448×503 (antes 448×240); "Prender no mural" fixo no rodapé do diálogo e visível sem rolar (testado com 4 fotos).
- **Foto no mural da TV:** 4 fotos e 1 depoimento fixados; a TV mostra os cartões com miniatura dentro do cartão, título legível, sem imagem quebrada nem estouro.
- **(b) corrigido (173c8a1):** com 3 senhas erradas e a dica 1 liberada, o quadro do aparelho começa em y=655 e o painel "Cor e letra do anel" termina em y=646: sem sobreposição (antes passava uns 26 px). Dica e quadro dentro da tela (fim em 910 de 1005). Obs. (baixa): o limite de votos de dica só recalcula no voto novo; se alguém sai da sala depois de votar, é preciso "Desistir" e "Pedir dica" de novo.
- **(c) corrigido:** a 360 px as 6 abas cabem (8 a 348 px, vão de 4 px), apelido "GLaDOS" inteiro, sem rolagem lateral.
- **(a) fica como está:** o campo aceita letras, decisão registrada.
- **Revelação e final na TV:** parágrafo de 1030 caracteres termina em y=904 (tela 1005), sem corte; tela final sem filho passando do contêiner.
- **Áudio do Delegado (D01 a D24):** 23 de 23 falas têm `audio`, os arquivos existem e as durações conferem (0 divergentes).
  - **Achado novo (D1, média): a TV não toca a voz do Delegado.** O servidor manda `audio` em `delegadoNaTela`, mas `apps/tv/src/Delegado.tsx` e `App.tsx` não têm `<audio>` nem usam `delegado.audio` (só `Interrogatorio.tsx` toca). No cap. 2 o quadro do Delegado apareceu e nenhum elemento `<audio>` surgiu em 7 leituras. Tarefa do Link.
- **Nota de processo:** uma recarga da TV na revelação imprimiu o texto da revelação no log da minha ferramenta (navegação devolve o texto da página). Passei a medir só o DOM nessas fases.

## Rodada 6: voz do Delegado e interrogatório de novo (commit af77d88 do Link)
Instância isolada nova (porta e banco separados), 1 celular no navegador + 3 virtuais, TV no Vite de dev. A partida foi até a acusação do cap. 7 (não até o fim). O navegador de teste libera autoplay, então o bloqueio foi **simulado** na TV (o evento `play` pausa o áudio e `play()` rejeita com `NotAllowedError`).
- **Voz do Delegado toca (D1 resolvido):** abertura (11,9 s) tocou inteira, sem erro; fala do cap. 2 (10,2 s) e do cap. 4 (11,4 s) também; fala da acusação (7,9 s) tocou em ordem, com o tempo andando. Sem aviso quando o navegador deixa tocar.
- **TV recarregada no meio da fala (som liberado):** na fala do cap. 2 a voz voltou em ~8 s dos 10,2 s, no ponto certo e sem repetir do início. No interrogatório, recarga no meio de uma resposta de 15,4 s: voltou em 4,8 s com 00:11 restando (esperado ~4,8 s).
- **Aviso "Som bloqueado: clique na TV" (simulado):** aparece ao lado do nome do Delegado (caixa 270×24 px, dentro da tela) e na barra do interrogatório; o áudio fica parado em 0; some depois do clique e o som volta a tocar.
- **Achado novo (P1, média/baixa, ainda simulado): o clique que desbloqueia recomeça a voz do zero, não do ponto da fala.** Resposta de 10,5 s, clique com ~5 s restando: o áudio tocou de 0,7 s (esperado ~5,5 s); repeti em outra resposta (13,1 s, ~3 s decorridos) e também recomeçou do zero. No elemento parado `seekable` é `[0,0]` com `buffered` `[0,10.5]`: sem Range (`/midia`) o navegador não pula, e `tocar()` só tem o plano do arquivo baixado inteiro dentro de `onLoadedMetadata`, que não roda de novo no clique. Efeito: a voz acaba uns segundos depois da legenda. Sugestão (Link): no `tocar()`, se `el.seekable` não alcança o ponto, baixar o blob e tocar dele. Não confirmado num navegador que realmente barra o som.
- **D03:** não existe fala D03 em `casos/caso-01/jogo/caso.json` (virou o texto de abertura); o cap. 3 não tem `<audio>`. **Não observei D06 nem D08 a D24** (as de pista não dispararam ao compartilhar as pistas dos virtuais; mesmo caminho `fala.audio`).
- **Interrogatório ao vivo, 6 de 6:** 6 respostas jogadas (4 por jogadores virtuais, 1 pela tela do celular, 1 com a TV recarregada no meio), cada uma tocou na TV e acabou com "Perguntas feitas"; sem erro de servidor; o bloqueio simulado acima valeu também aqui.

## Rodada 7: clique que destrava o som (commit 883776d do Link) e as 23 falas do Delegado

Instância isolada (banco `caso_aberto_glados`, servidor na 3100, TV e celular em portas de teste), 8 detetives (1 pelo celular, 7 virtuais) e depois 8 virtuais. Só medi o DOM e o `<audio>`; nenhum texto do jogo foi impresso nem gravado aqui. A pilha docker (3000/8080) ficou intocada.

- **P1 corrigido no Delegado (bloqueio simulado):** abertura de 11,9 s, áudio parado em 0 com o aviso "Som bloqueado"; clique com ~3,7 s restando: o áudio tocou de 8,1 s (ponto certo, não do zero) e o aviso sumiu.
- **P1 corrigido no interrogatório do cap. 6 (bloqueio simulado):** resposta de 16,6 s; com o som bloqueado o aviso aparece e o áudio fica em 0 (`seekable` vazio); clique ~6 s depois: tocou de 7,2 s e seguiu até o fim, aviso some.
- **Cobertura das 23 falas (áudio medido na TV: `currentTime` chega ao fim da duração, sem erro):** 16 de 23 medidas: D01, D02, D04, D05, D07 e as de pista D08, D09, D10, D12, D13, D14, D15, D16, D17, D18, D19. Fora das medidas: D11 (1), D06 e D20 a D24 (6, não tocam, ver abaixo). Duração medida confere com o arquivo (D05: 10,64 s medido, 10,7 s no arquivo).
- **D11 (E22):** o servidor disparou nas duas vezes; a TV não foi medida (aba sem sinal naquele momento). **Sem teste de áudio.**
- **D03:** não existe fala D03 (virou texto de abertura, sem `<audio>`), como combinado.
- **P1 novo: D06 e D20 a D24 nunca tocam na TV.** `apps/tv/src/App.tsx` só desenha o `<Delegado>` quando `!v.visita && !v.interrogatorio`. No cap. 6 existe sempre interrogatório, então a abertura do capítulo (D06) e as 5 falas de pista (P05, P08, P19, P18, E30: D20 a D24) são marcadas como "tocadas" no servidor (`comecou_em` preenchido) mas a TV não mostra legenda nem toca áudio. Medido: durante D24 (9 s no servidor) a TV tinha 0 elementos `.delegado` e 0 `<audio>`; mesmo em D06 e D20 a D23. Total: 6 das 23 falas ficam mudas. Sugestão: desenhar o Delegado também na tela do interrogatório (ou não disparar falas de pista no cap. 6).
- **P2 novo: no fim de cada fala o áudio recomeça do zero por ~1 s.** Em 4 de 4 falas medidas depois de terminar (`ended`), o `currentTime` volta a 0 e toca 0,7 a 1,5 s antes de a caixa sumir (D04 1,5 s, D15 1,2 s, D18 0,9 s, D19 0,7 s). Pode vir do `tocar()` do 883776d. Precisa de ouvido humano para confirmar o som.
- **P3: erro de React no console da TV:** "Encountered two children with the same key" (chave 77), 15 ocorrências no cap. 4 e no início do cap. 5 quando prendi 2 pistas quase juntas. Não vi tela quebrada; causa não investigada.
- **Regra de pista (por desenho, não é bug):** a fala de pista só dispara na primeira vez que a pista vai ao mural; são 30 s entre falas e fila de 2 esperando. Passar de capítulo com fala na fila a joga no Arquivo (D11, D16, D18 e D19 foram ao Arquivo numa das rodadas por isso).
- **Limites do teste:** a aba do navegador de teste é estrangulada e o servidor de desenvolvimento do Vite recarregava a página (perdi amostras); para a parte final servi uma versão compilada da TV. Os jogadores virtuais perdiam o sinal sozinhos e foram religados; é problema da ferramenta, não do jogo.

## Rodada 8: reteste do commit 4e16bdd (Delegado no interrogatório, sem repetir, console limpo)

Instância isolada (banco `caso_aberto_glados`, servidor 3100, TV compilada em `vite preview`), 8 detetives virtuais, partida inteira do cap. 1 ao 6. Só medi o DOM e o `<audio>`; nenhum texto do jogo foi impresso. Pilha docker (3000/8080) intocada e de pé ao fim.

- **P1 corrigido: o Delegado fala no interrogatório do cap. 6.** D06, D22, D23 e D24 tocaram na TV durante o interrogatório (`.delegado` presente, legenda, áudio até o fim, duração conferindo com o arquivo). D20 e D21 não foram ao ar nesta partida (foram ao Arquivo porque apertei "pronto"/prendi pistas com a fila cheia; regra do servidor, não falha da TV): **D20 e D21 sem medida na TV.**
- **Quadro e legenda:** o quadro mede 558×186 em x47, y722 numa tela de 1792×1005 (equivale ao 600×200, x48, y776 do Link numa tela de 1920×1080). Legenda sem estouro (`scrollHeight` = `clientHeight`). Fica acima das plaquinhas dos detetives (y927 a 1001) e à esquerda do aviso de tempo (x671), sem tocar nelas.
- **Voz do suspeito baixa a 30% durante a fala e volta:** medido 3 vezes (resposta de 16,6 s com D22; de 12,3 s com D23; de 10,2 s com D24): `volume` 0,3 enquanto o Delegado fala e 1 depois (volta ~0,7 s após o fim da fala). O som do suspeito não é cortado, só abaixa.
- **Fim da fala sem repetir (P2 corrigido):** 12 falas do Delegado medidas do começo ao fim (D01, D02, D04, D05, D06, D14, D15, D18, D19, D22, D23, D24): cada uma teve 1 `play()`, 1 `playing`, 1 `ended`, e em 643 amostras de 250 ms o `currentTime` nunca voltou a 0 depois do fim (0 reinícios; antes eram 4 de 4). Nenhum `play()` chamado em áudio já terminado.
- **D11 (E22) segue sem medida completa:** o servidor disparou e a TV começou a tocar, mas o meu roteiro apertou "pronto" no mesmo instante e a troca de capítulo cortou a fala em 0,5 s (`termina_em` do servidor com 0,47 s). Não repeti porque a sala só recomeça com partida nova. Falha do meu roteiro, não do jogo (por desenho, uma fala que acabou de começar é cortada se o capítulo muda).
- **P3 corrigido: console com 0 erros.** Prendi 2 pistas por vez 3 vezes (E14+E12, P46+E26, P05+P08 e P19+P18) com a TV aberta: `console.error` e `onerror` = 0 do início ao fim (antes 15 do "chave 77").
- **Tela de Resposta, o que o quadro cobre (confirmado):** durante a fala do Delegado (~9 a 10 s, entra e sai deslizando) o quadro cobre **a faixa de baixo do retrato do suspeito (y722 a 800, ~11% do retrato; o rosto fica à mostra) e o nome do suspeito que fica embaixo do retrato (100% coberto)**. O nome **segue no topo**: o título "<nome> responde" fica no canto de cima à direita (x1305, y0) e não é tocado. Também ficam à mostra: a linha "<quem> perguntou:", a pergunta, o contador "Respondendo · 00:0x" e as plaquinhas. O suspeito continua identificado; só o rótulo sob a foto some por ~10 s. Aceitável; se quiser o rótulo sempre visível, subir o nome ou o quadro uns 100 px.

## Rodada 9: D11, D20 e D21 na TV, partida inteira e Safari de verdade (HEAD ca7588b)

Instância isolada (servidor na porta 3100 com banco temporário `teste_glados_r9_*`, TV compilada do `ca7588b` em `vite preview`, 6 detetives virtuais). Duas partidas completas, do cap. 1 até `encerrada` (cap. 7 com a pasta, acusação, revelação, destaque), mais duas partidas curtas no Safari. Só medi o DOM e o `<audio>`; nenhum texto de revelação ou de solução foi impresso ou guardado. Pilha docker (3000/8080) intocada e de pé; bancos e servidor temporários desligados no fim.

- **D11 (E22): passou.** 8,48 s, 1 `play()`, 1 `playing`, 1 `ended` (em 8,48/8,48), 0 reinícios, 0 saltos, volume 1. Servidor: "tocou". Não mudei de capítulo até a fala acabar.
- **D20 (P05) e D21 (P08): passaram.** D20 9,36 s e D21 9,2 s, cada um com 1 play, 1 ended, 0 reinícios. Servidor: os dois com `arquivada_em` vazio. A fila ficou sem estouro porque esperei a D06 acabar antes de prender P05 e P08 (na primeira tentativa prendi com a D06 ainda esperando, a fila encheu e a D20 foi só ao Arquivo: erro do meu roteiro, a regra do servidor está certa).
- **Falas do Delegado da partida inteira (segunda partida, aba mantida ativa):** D01, D02, D04, D05, D06, D20, D21 e D07, todas com 1 play, 1 ended, 0 reinícios e `arquivada_em` vazio.
- **Voz do suspeito baixa a 30% enquanto o Delegado fala e volta:** confirmado de novo, agora com a D20 e a D21 (volume 0,3 durante a fala, 1 depois).
- **Respostas do interrogatório:** 6 de 6 tocaram até o fim na segunda partida (Q17, Q14, Q07, Q10, Q02, Q11; 14,5 a 16,6 s), cada uma com 1 play, 1 ended, 0 reinícios. Na primeira partida jogaram Q13 a Q18 no servidor; a TV só foi medida na Q18 (ver limites).
- **Console:** 0 erros e 0 erros de página nas duas partidas.
- **Safari (WebKit de verdade, bloqueia autoplay): aviso e clique funcionam.** Abri a TV no Safari, cliquei em "Começar", deixei a D01 tocar, recarreguei a página sem clicar e esperei a D02 (cap. 2). Duas vezes apareceu "Som bloqueado: clique na TV" ao lado do "Delegado Chefe" com a fala em andamento. Na segunda vez cliquei na TV 3 s depois do começo da fala: o aviso sumiu com a barra de tempo ainda correndo e o macOS passou a registrar reprodução de mídia do WebKit e saída de áudio pelos alto-falantes (`pmset -g assertions`: "WebKit Media Playback" e `audio-out BuiltInSpeakerDevice`). O `/midia` com Range tocou no Safari.
- **Limites do teste:** (1) a aba do navegador de teste é estrangulada quando fica parada: na primeira partida a TV caiu (`tv_caiu`, relógio pausou ~2 min) e deixou de desenhar as respostas do cap. 6 e a D21; na segunda mantive a aba ativa e não houve queda. É da ferramenta, não do jogo. (2) No Safari não tenho acesso ao JavaScript, então não medi `currentTime`/`ended` lá: o "tocou" do Safari vem do desaparecimento do aviso e do estado de áudio do macOS. (3) A D01 no Safari após o "Começar" não mostrou aviso em tela, mas só olhei depois de ela acabar. (4) Não ouvi o conteúdo de nenhuma fala.

## Achados
- **C1 (CORRIGIDO e verificado na rodada 4): as 11 fotos.** Antes respondiam 404; agora as 11 existem e carregam (ver Rodada 4).
- **C2 (áudio: CORRIGIDO na rodada 6, resta P1):** os 23 áudios do Delegado e os 18 das perguntas existem e conferem; a TV agora toca a voz do Delegado e as respostas. P1 do clique que desbloqueia: CORRIGIDO no 883776d (rodada 7). Novos na rodada 7 (D06 e D20 a D24 mudas no cap. 6; áudio recomeçando ~1 s no fim): **CORRIGIDOS no 4e16bdd e verificados na rodada 8** (D06, D22, D23, D24 tocam no cap. 6; 12 falas sem replay; 0 erros no console). **Rodada 9: D11, D20 e D21 medidos na TV (1 play, 1 ended, 0 reinícios cada); partida inteira até `encerrada` com 0 erros no console; aviso "Som bloqueado" e clique confirmados no Safari.**
- **C3 (aparelho e pasta: CORRIGIDO; interrogatório segue aberto):** o capítulo 4 agora tem aparelho trancado. Teste com 3, 6 e 8 detetives: começa fechado, "Pronto" é recusado (`aparelho_fechado`), senha errada diz não, repetida é recusada, dica cedo é recusada, a certa abre e libera as pistas do capítulo. Pasta com `registro_desde` 6 (Sherlock/Cortana). Interrogatório agora existe e foi jogado (rodada 5). Pelo navegador, ver C12 (a tela do aparelho não existe).
- **C4: não é achado.** Visita abre sempre (3 provas erradas + 2 dicas abrem a versão curta): intenção confirmada pela Zelda.
- **C5 (baixa): aspas.** Os 36 textos com citação usam aspas retas (`"`), nenhuma curva.
- **C6 (baixa): suíte do servidor oscila sob carga.** Com a máquina em load 13 a 17, 10 de 54 testes falharam por tempo; os mesmos arquivos passam um a um. Não é bug de jogo.
- **C7: G1 e G2 do destaque estão corrigidos** (eram os mesmos que a Cortana corrigiu). `glados-destaque-e2e.test.ts`: 12 de 12 passam, o teste 10 já sem `.fails`. G1 também confirmado no navegador (TV sem pista de quem lacrou primeiro).
- **C8 (CORRIGIDO e verificado no navegador, rodada 2): na visita, celular da vez caiu e a TV não avisa nem pula.** A TV da visita (`apps/tv/src/Visita.tsx`) só mostra "na vez"/"dá palpite"; o "sem sinal" existe só nas plaquinhas dos capítulos normais. A saída existe e funciona (voto de passar dos outros). Sugestão (Link): mostrar "sem sinal" na vez também; se quiser, pular sozinho depois de uns 30 s.
- **C9 (CORRIGIDO e verificado, rodada 2): TV da visita, fala longa estoura a caixa de fala do personagem visitado.** As lembranças têm 238 a 302 caracteres (~3 linhas); a terceira linha passa por baixo das plaquinhas dos jogadores. As respostas curtas cabem. Sugestão (Link): fonte menor, caixa maior ou limite de linhas.
- **C10 (CORRIGIDO e verificado, rodada 2): título de capítulo longo na TV.** Com 18 caracteres o título quebra em 2 linhas e invade o painel do Mural (até 16 cabe em 1 linha). O mais longo do caso 1 é "Os interrogatórios" (18).
- **C11 (CORRIGIDO e verificado, rodada 2): TV da revelação corta o fim do texto.** O texto final da revelação (1030 caracteres) passa 57 px do fim da caixa (a caixa tem `overflow: hidden`; medi o parágrafo indo até y=1017 e a caixa até y=960, com a tela em 1005). As últimas 2 linhas, onde fica o fecho da história, ficam cortadas. É a tela mais importante do caso. Sugestão (Link): fonte menor/rolagem automática/dividir em dois quadros.
- **C12 (CORRIGIDO no commit 99bbe35 e verificado na rodada 3; texto original abaixo): a tela do aparelho (capítulo 4) não existe no celular nem na TV.** O servidor já manda `aparelho` e aceita `senha:tentar` e `senha:pedir_dica`, mas nenhum arquivo de `apps/tv`, `apps/celular` ou `apps/comum` fala em aparelho. No celular o capítulo 4 mostra só as pistas: sem campo de senha, sem botão de dica, sem aviso de "tela bloqueada" nem de "abriu". A TV mostra só o recado do Delegado e os contadores (pistas de todos 14 antes, 25 depois de abrir), sem aviso de abertura. Como "Pronto" é recusado com o aparelho fechado e a sala está sem relógio, **jogadores humanos não têm como abrir o aparelho e a partida fica presa no capítulo 4.** Preciso de: tela com tentativa de senha, lista de erradas, botão de dica e voto (`precisa`), aviso de "aparelho aberto" na TV, e o "Pronto" explicando por que está recusado.
- **Outros:** o selo "imagem provisória" some quando há retrato (verificado). A TV da revelação e do destaque agora acompanha o celular (verificado, ver tabela da rodada 2).

## Ainda não testado
- 189 textos e regras seguem sem leitura humana (aviso do verificador).
- Aparelho: senha certa digitada pela tela do celular (só pelo protocolo e no teste do Link).
- Visita: o texto de abertura do cap. 3 (D03 virou abertura, sem voz): visto no navegador, sem checagem de conteúdo aqui.
- Áudio: só verifiquei existência, duração e que a TV toca as perguntas; não ouvi o conteúdo de nenhuma fala. Safari: aviso e clique conferidos na rodada 9, mas sem medir `currentTime`/`ended` lá (sem acesso ao JavaScript do Safari); Chrome e Firefox de verdade sem teste; no Chrome headless com Mac em repouso é preciso `--disable-audio-output` (dica do Link), senão o relógio do áudio fica parado em 0.
- Perguntas do interrogatório: só 6 por partida; nas partidas da rodada 9 jogaram Q02, Q07, Q10, Q11 e Q13 a Q18 (11 de 18 no servidor); a TV mediu 6 delas na segunda partida e a Q18 na primeira. Sem medida na TV: as demais (Q01, Q03 a Q06, Q08, Q09, Q12 e as não medidas das partidas anteriores).
- Servidor docker (porta 3000/8080) e `./jogo.sh iniciar`: reconstruir é com a Cortana; testar depois com ela.
- Ferramenta: o daemon temporário de jogadores virtuais (`/tmp/glados-real`) não faz parte do repositório.
