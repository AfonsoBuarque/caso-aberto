# Servidor e banco do Caso Aberto

Versão 1, 21/12/2026, Cortana. **Proposta de desenho, sem código.** O código só começa na etapa 2, depois da aprovação do Afonso.
Baseado em [PLANO.md](PLANO.md) seção 5 (versão de 21/12, com MacBook Pro agora e Mac mini depois), [REGRAS.md](REGRAS.md) (v1, aprovada) e [REGRAS-v2-proposta.md](REGRAS-v2-proposta.md) (v2, ainda não aprovada). Sem spoiler: todos os ids de suspeito, arma, local e pista são genéricos (`s1`, `a3`, `l6`, `e-r2-05`).

**Em uma frase:** o servidor é o único que sabe a solução e o único que fala com o Postgres; TV e celulares só recebem, pelo Socket.IO, o que cada um pode ver, e toda jogada é gravada antes de ser repassada.

```
 TV (navegador)          celulares (navegador)
      \                        /
       \  http://IP:8080      /
        +--------------------+
        |  telas (nginx)     |  páginas /tv e /m, repassa /socket.io, /api e /midia
        +---------+----------+
                  |
        +---------v----------+      lê casos/ (só leitura)
        |  servidor (Node)   |----- solução fica aqui, na memória e no arquivo
        +---------+----------+
                  |
        +---------v----------+
        |  postgres          |  volume caso-aberto-pg (sobrevive a "down")
        +--------------------+
```

**Marcador usado no texto:** 🔒 *antes de abrir para fora de casa* = item que o Afonso deixou para depois (segurança) e que precisa voltar antes de o jogo sair da rede de casa. A lista completa está na seção 6.

---

## 1. Tabelas (Drizzle + Postgres)

### Princípios

- **Ninguém além do servidor lê o banco.** TV e celulares não têm acesso a tabela nenhuma; recebem só o que o servidor monta para cada um. O Postgres não abre porta para a rede de casa.
- **A solução nunca entra no banco.** Ela fica no arquivo secreto do caso (veja "Onde fica o segredo"). O banco guarda só o id e a versão do caso.
- **Duas camadas:** tabelas de estado (como a partida está agora) e a tabela `jogada` (o histórico, uma linha por ação). As duas são gravadas na **mesma transação**. Para remontar a partida, o servidor lê as tabelas de estado; a `jogada` serve para numerar as mudanças, evitar ação repetida e investigar erro.
- Ids: `uuid` gerado pelo Postgres (`gen_random_uuid()`). Datas: `timestamptz`. Toda tabela filha aponta para `partida` com `on delete cascade`: apagar a partida apaga tudo dela.
- Regras v1 e v2: a partida grava qual versão usa (`regras_versao`). As tabelas cobrem as duas; colunas só da v2 estão marcadas.

### Onde fica o segredo

| O quê | Onde | Quem lê |
|---|---|---|
| Solução (suspeito, arma, local), explicação das pistas falsas, mídia da revelação | `casos/<caso>/jogo/segredo.json`, montado só no contêiner `servidor`, só leitura | Só o módulo de revelação e pontuação do servidor |
| Senha do celular da vítima e respostas dos interrogatórios ainda não feitos | `casos/<caso>/jogo/publico.json` (público só no sentido de "não é a solução") | Servidor, que libera aos poucos |
| Acusação de cada detetive | Tabela `acusacao` | Só o servidor; nenhum outro celular nem a TV recebe o conteúdo antes da revelação |
| Quem acertou | Tabela `pontuacao`, **criada só no início da revelação** | Ninguém antes da revelação, porque antes ela não existe |

Regras de código para isso (para a etapa 2):

- O arquivo `segredo.json` é lido por um único módulo do servidor (`servidor/src/segredo/`). Uma regra de lint proíbe importá-lo de qualquer outro lugar, e a pasta `compartilhado/` (que vai para as telas) nunca o importa.
- Toda mensagem que sai para TV ou celular passa por um esquema Zod de saída que lista os campos permitidos. Campo novo que não está na lista não sai.
- Os arquivos do caso **nunca** são servidos como pasta. A rota `/midia/:id` usa um id opaco (ex.: `m-7f3k`), consulta o servidor e só entrega se aquele aparelho pode ver aquela mídia naquela fase. O nome real do arquivo não aparece na rede (nome de arquivo também pode entregar a resposta).
- Teste automático da GLaDOS: em uma partida simulada, nenhuma mensagem enviada antes da revelação contém dados do `segredo.json`.

### As tabelas

**`partida`**

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| codigo | text | 4 letras sem ambíguas (sem O/0, I/1), mostrado embaixo do QR |
| caso_id | text | ex.: `caso-01` |
| caso_versao | text | hash dos arquivos do caso; se mudar com a partida aberta, ela não é remontada sem aviso |
| regras_versao | text | `v1` ou `v2` |
| fase | text | `entrada`, `abertura`, `rodada`, `acusacao`, `revelacao`, `destaque` (v3, só com caso resolvido), `encerrada` (`abandonada` existe no tipo, mas nada vira abandonada sozinho) |
| rodada | integer, pode ser nulo | número do capítulo na fase `rodada`; nulo nas outras. A quantidade e o nome de cada capítulo vêm do caso |
| caso_dados | jsonb | cópia de caso.json e distribuicao.json (sem a solução) de quando a partida começou: o caso salvo continua igual mesmo que os arquivos mudem |
| apagada_em | timestamptz, pode ser nulo | na lixeira desde quando; some de vez 7 dias depois |
| ordem_registros | integer | contador dos registros de promoção (acusação lacrada; depois, a pasta). Cada registro ganha o próximo número, dentro da transação: dois toques juntos nunca empatam |
| pausa | enum | `nao`, `guardada` (o grupo votou guardar o caso), `tv_caiu`, `tecnica` (servidor reiniciou ou a máquina dormiu) |
| seq | integer | número da última jogada; sobe 1 a cada jogada |
| anfitriao_id | uuid → detetive | quem toca em "Começar"; passa para a mesa seguinte se sair |
| celular_dica_em, celular_aberto_em | timestamptz | senha do celular da vítima |
| caso_resolvido | boolean | só preenchido na revelação |
| ultimo_pulso_em | timestamptz | o servidor grava a cada 5 s com a partida rodando; usado para saber quanto tempo ficou fora |
| criada_em, iniciada_em, encerrada_em | timestamptz | |

Índices: único em `codigo` **só entre partidas abertas** (índice parcial `where fase not in ('encerrada','abandonada') and apagada_em is null`), para o código poder voltar a ser usado depois.

**`detetive`** (a mesa)

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| mesa | smallint | 1 a 8, ordem de entrada; define a vez das perguntas |
| apelido, avatar | text | apelido apagado depois da partida (seção 3) |
| situacao | enum | `ativa`, `saiu`, `transferida_sem_sinal`, `assistindo` |
| com_sinal | boolean | |
| sem_sinal_desde | timestamptz | conta os 2 minutos |
| minuto_garantido_usado | boolean | v2: o minuto extra de quem recebe uma transferência vale uma vez por mesa |
| contava_no_inicio_da_acusacao | boolean | v2: fotografia das mesas ativas quando a acusação começa |
| codigo_volta | text | código de volta à cadeira (seção 3) |
| anotacoes | text | caderno; gravado com atraso de 2 s, não a cada letra |
| anotacoes_vao_na_saida | boolean | v2: quem sai escolhe |
| entrou_em, saiu_em | timestamptz | |

Índices: único `(partida_id, mesa)`; único `(partida_id, lower(apelido))` para não ter dois "Lupa"; único `(partida_id, codigo_volta)`.

**`aparelho`** (um navegador ligado à partida)

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| papel | enum | `tv` ou `celular` |
| detetive_id | uuid → detetive, pode ser nulo | nulo para a TV |
| token | text | código longo gerado **no servidor**, guardado no navegador. 🔒 guardar só o hash |
| ultimo_contato_em | timestamptz | |
| substituido_em | timestamptz | quando outro aparelho assumiu a mesma mesa |
| proximo_id_cliente | integer | contador das jogadas deste aparelho (idempotência, seção 2) |

Índices: único em `token`; único parcial `(detetive_id) where substituido_em is null` (uma mesa, um aparelho ativo); `(partida_id)`.

**`rodada`** (toda fase com relógio: abertura, 3 rodadas, acusação, revelação)

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| fase | enum | igual à da partida |
| duracao_ms | integer | do caso ou das regras (ex.: 10 min) |
| comecou_em | timestamptz | |
| termina_em | timestamptz | **fim oficial da rodada**, o relógio de verdade |
| restante_ms_na_pausa | integer, pode ser nulo | preenchido enquanto pausada |
| terminou_em | timestamptz | |
| motivo_fim | enum | `tempo`, `todos_prontos`, `ultimo_ativo_pulou` |

Índice: único `(partida_id, fase)`.

**`pronto`**: chave `(rodada_id, detetive_id)`, coluna `em`. Quem tocou em "Pronto".

**`prazo`** (todos os outros temporizadores)

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| tipo | enum | `falta_1_min`, `lembrete_2_min` (v2), `senha_dica`, `senha_abre`, `vez_pergunta`, `sem_sinal`, `votacao`, `mostrar_tv`, `minuto_garantido`, `apagar_apelidos` |
| alvo_id | text, pode ser nulo | mesa, votação ou pedido a que se refere |
| vence_em | timestamptz | |
| pausavel | boolean | `apagar_apelidos` não para com pausa |
| restante_ms_na_pausa | integer | |
| resolvido_em | timestamptz | |

Índice parcial: `(partida_id) where resolvido_em is null`. É daqui que o servidor rearma os temporizadores depois de reiniciar.

**`evidencia_entregue`** (só pistas pessoais; as comuns vêm do arquivo do caso e da fase)

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| evidencia_id | text | id do arquivo do caso, ex.: `e-r1-03` |
| rodada | smallint | 1, 2 ou 3 |
| mesa_origem_id | uuid → detetive | quem recebeu no sorteio; nunca muda (v2: a pista continua sendo da mesa de origem) |
| detentor_id | uuid → detetive | quem tem agora; muda na transferência |
| liberada_em | timestamptz | nula até a rodada começar |
| compartilhada_em | timestamptz | |
| compartilhada_por_id | uuid → detetive | |
| via | enum | `botao`, `mural`, `lembrete_2_min`, `pronto`, `automatico_fim_rodada`, `automatico_acusacao`, `ultimo_ativo` |
| conta_ponto | boolean | decidido na hora de compartilhar, com o prazo da regra em vigor (v1: antes do fim; v2: até faltar 1 min, pela mesa de origem e por conta própria) |

Todas as 24 linhas são criadas quando a partida começa (o sorteio já reparte as três rodadas), com `liberada_em` nulo. Assim a transferência leva também as pistas das próximas rodadas.
Índices: único `(partida_id, evidencia_id)`; `(partida_id, detentor_id)`.

**`jogada`** (histórico)

| Coluna | Tipo | Nota |
|---|---|---|
| partida_id | uuid → partida | chave junto com `seq` |
| seq | integer | 1, 2, 3… sem buraco |
| tipo | text | igual ao nome do evento (seção 2) |
| autor_id | uuid → detetive, pode ser nulo | nulo = o próprio servidor (relógio, sorteio) |
| aparelho_id | uuid → aparelho, pode ser nulo | |
| id_cliente | integer, pode ser nulo | contador do aparelho |
| dados | jsonb | o pedido já validado; nunca a solução |
| criada_em | timestamptz | |

Chave: `(partida_id, seq)`. Índice único `(aparelho_id, id_cliente)`: o mesmo pedido mandado duas vezes (celular que reconectou e reenviou) é reconhecido e não vale duas vezes.

**`mural_cartao`**

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| item_ref | text | pista comum, pessoal ou item do Arquivo |
| numero | smallint | número que aparece na TV; nunca muda, e o mesmo item preso de novo recebe o mesmo número |
| autor_id | uuid → detetive | passa para quem recebe numa transferência (v1) |
| x, y | real | posição de 0 a 1 na área do mural; quem calcula é a TV |
| preso_em, removido_em | timestamptz | |
| removido_por_id | uuid → detetive | |

Índices: único parcial `(partida_id, item_ref) where removido_em is null`; `(partida_id)`. Limite de 12 presos (e 4 por detetive na v2) conferido dentro da transação.

**`mural_ligacao`**

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| cartao_a_id, cartao_b_id | uuid → mural_cartao | sempre gravados em ordem (a < b) para não ter a mesma linha duas vezes |
| etiqueta | enum | `mesma_pessoa`, `mesmo_lugar`, `mesmo_horario`, `nao_bate` |
| autor_id | uuid → detetive | |
| criada_em, removida_em | timestamptz | |
| removida_por_id | uuid → detetive | |

Índice único parcial `(cartao_a_id, cartao_b_id, etiqueta) where removida_em is null`. Limite de 16 (e 5 por detetive na v2).

**`mural_pedido`** (desfazer o que é de outro: um pede, outro confirma)

Colunas: `id`, `partida_id`, `alvo_tipo` (`cartao` ou `ligacao`), `alvo_id`, `pedido_por_id`, `pedido_em`, `confirmado_por_id`, `confirmado_em`, `cancelado_em`. Regra no banco: `confirmado_por_id <> pedido_por_id`.

**`pergunta_feita`** (interrogatório; feita em 21/12/2026, migração `0007`)

Colunas: `id`, `partida_id`, `pergunta_id` (do caso), `rodada`, `ordem` (1 a 6 na partida), `detetive_id`, `mesa`, `em`, `termina_em` (fim da resposta), `respondida_em` (quando o relógio fechou a resposta).
Índices únicos: `(partida_id, ordem)`, `(partida_id, pergunta_id)` e uma resposta tocando por vez (`respondida_em` nulo). De quem é a vez fica em `partida.vez_mesa`, a mesma da visita.

**`pedido_tv`** (fila do "Mostrar na TV")

Colunas: `id`, `partida_id`, `detetive_id`, `item_ref`, `pedido_em`, `mostrado_em`, `terminou_em`. Índice único parcial `(detetive_id) where mostrado_em is null` (v2: um pedido na fila por detetive).

**`votacao`** e **`voto`** (pausa, retomar e transferência de mesa sem sinal)

- `votacao`: `id`, `partida_id`, `tipo` (`pausa`, `retomar`, `transferencia_sem_sinal`), `alvo_id`, `aberta_em`, `fecha_em`, `resultado`, `fechada_em`.
- `voto`: chave `(votacao_id, eleitor_id)`, `escolha`, `escolhido_id` (quem recebe, se for o caso), `em`. Mudar o voto atualiza a mesma linha.

**`transferencia`**

| Coluna | Tipo | Nota |
|---|---|---|
| id | uuid, chave | |
| partida_id | uuid → partida | |
| de_id, para_id | uuid → detetive | regra no banco: diferentes |
| motivo | enum | `saida`, `voto_sem_sinal`, `automatica_fim_rodada`, `ultimo_ativo` |
| anotacoes_incluidas | boolean | |
| fase | enum | em que fase aconteceu |
| criada_em | timestamptz | |
| devolvida_em | timestamptz | quem saiu voltou antes da acusação e recuperou a mesa |

**`acusacao`**

Colunas: `detetive_id` (chave), `partida_id`, `suspeito_id`, `arma_id`, `local_id` (podem ficar nulos enquanto marca), `atualizada_em`, `confirmada_em` (lacrada), `ultima_completa` (jsonb: a última marcação com os três itens, que vale se o tempo acabar, v2).
Uma linha por mesa; mudar a marcação atualiza a linha. Depois de `confirmada_em`, o servidor recusa mudança.
v3 (promoção): `provas` (text[], as evidências anexadas; só o que o detetive pode ver), `ordem` (número do servidor ao lacrar, único por partida), `pistas_guardadas` (quantas pistas pessoais liberadas a pessoa ainda não tinha compartilhado ao lacrar). Nada disso sai do servidor antes da revelação.

**`destaque_voto`** (v3)

Colunas: `eleitor_id` (chave, um voto por detetive), `partida_id`, `alvo_id` (nulo = abstenção), `votado_em`. Gravado também com a partida guardada.

**`pontuacao`** (criada só no início da revelação)

Colunas: `detetive_id` (chave), `partida_id`, `pts_suspeito`, `pts_arma`, `pts_local`, `pts_rodadas` (0 a 3), `pts_caso_resolvido`, `total`, `acertou_tudo`, `conta_na_maioria`, `vencedor`, `calculada_em`.

### Resumo das chaves e índices

| Tabela | Chave | Índices únicos importantes |
|---|---|---|
| partida | id | codigo entre partidas abertas |
| detetive | id | (partida, mesa), (partida, apelido), (partida, codigo_volta) |
| aparelho | id | token; um aparelho ativo por mesa |
| rodada | id | (partida, fase) |
| pronto | (rodada, detetive) | |
| prazo | id | parcial: abertos por partida |
| evidencia_entregue | id | (partida, evidencia) |
| jogada | (partida, seq) | (aparelho, id_cliente) |
| mural_cartao | id | item preso uma vez |
| mural_ligacao | id | mesma linha uma vez |
| pergunta_feita | id | (partida, ordem), (partida, pergunta), uma com `respondida_em` nulo |
| pedido_tv | id | um pedido aberto por detetive |
| voto | (votacao, eleitor) | |
| acusacao | detetive | |
| pontuacao | detetive | |
| acusacao (v3) | | (partida, ordem) |
| destaque_voto | eleitor | |

### Regras v3: promoção e destaque (21/12/2026)

Regras em `docs/REGRAS-v3-proposta.md`, seção 4. Constantes em `compartilhado/src/regras.ts` (`PROMOCAO`, `DESTAQUE`, `OBJETIVOS`); a parte de vitória é provisória e muda ali.

**Promoção (feito para o objetivo `acusacao`):**
1. Lacrar a acusação é o registro individual do objetivo. Recebe `ordem` (contador `partida.ordem_registros`) e `confirmada_em` (hora do servidor).
2. Concorre só quem: acertou os três itens; anexou pelo menos `PROMOCAO.minProvasAcusacao` prova que **sustenta a acusação** (está em `revelacao.provas[].pistas` do segredo); não tinha pista guardada ao lacrar (`pistas_guardadas = 0`).
3. O primeiro registro que concorre abre a janela de `PROMOCAO.janelaS` (12 s), uma vez por objetivo. Quem também concorre e lacrou até 12 s depois é promovido junto, na ordem do servidor.
4. Só há promovidos com o caso resolvido (`PROMOCAO.soComCasoResolvido`).
5. Durante a acusação, `mesas[].acusou` é sempre false para todos (TV e celulares); cada celular vê o próprio lacre em `eu.acusacao.confirmada`.
6. Tudo é calculado na revelação (`servidor/src/jogo/promocao.ts`, `revelacao.ts`). Antes dela, nenhuma tela recebe ordem, hora, provas de outro, pistas guardadas ou promovidos (testado em `teste/promocao.test.ts`).

**Revelação v3** (`Revelacao` em `visoes.ts`, campos novos ao lado dos antigos): `final` (`resolvido`, `so_inocentado`, `so_culpado`, `nenhum`), `acusacao { achado, quem, arma, local }`, `revisao` (null até a pasta existir), `acertaram` (mesas), `promovidos [{ objetivo, mesa, apelido, ordem, em }]`.

**Destaque da equipe** (`servidor/src/jogo/destaque.ts`):
1. Fase `destaque` entre `revelacao` e `encerrada`. Só abre com o caso resolvido e pelo menos `DESTAQUE.minVotantes` (3) presentes; senão a revelação vai direto aos créditos.
2. Vota quem está presente. Voto secreto, definitivo, sem votar em si; `mesa: null` é abstenção. O aviso `destaque_votou { mesa }` é igual para voto e abstenção.
3. Recebe voto quem tocou em "Pronto" em pelo menos metade dos capítulos ou deixou a acusação lacrada (vale para quem já saiu).
4. Se a votação abriu contando quem acabara de sair e, vencida a espera de "sem sinal", sobram menos de 3 presentes sem nenhum voto, ela fecha sem votação (`destaque` volta null). Fecha quando todos os presentes votaram, ou `DESTAQUE.fechaS` (90 s) depois que a maioria votou. Com o caso guardado, o voto é gravado, o relógio fica parado e a votação só fecha depois de retomar.
5. Resultado: quem está no topo com pelo menos `DESTAQUE.minVotos` (2); empate divide; senão, lista vazia ("ninguém disparou").
6. Visão igual na TV e no celular: `destaque { estado: "votando" | "fechado", votantes [{ mesa, registrado }], fechaEm, mesas }`. No celular, `eu.destaque { candidatos (sem a própria mesa), registrado }`. Nunca sai contagem nem quem votou em quem (testado em `teste/destaque.test.ts`).

**Pasta de revisão individual** (`servidor/src/jogo/pasta.ts`, migração `0005`):
1. Formato no caso: `caso.json` `revisao { capitulo, perguntas [{ id, pergunta }] }` (2 a 5); `segredo.json` `revisao { basta, perguntas [{ id, aceita: [[ids]], explicacao? }] }`. Uma resposta é certa quando as provas trazem pelo menos uma comum (E..) e contêm um dos conjuntos de `aceita`. O celular só recebe `id` e texto.
2. Pedido `revisao:registrar { respostas [{ pergunta, provas }] }`: pelo menos n−1 perguntas, sem repetir; um registro por detetive, definitivo. Tabela `revisao_registro` (`detetive_id` PK, `respostas jsonb`, `ordem` do contador `ordem_registros`, `registrada_em`, `pistas_guardadas`).
3. Recusas, nesta ordem: `pasta_fechada`, `registro_feito`, `pergunta_desconhecida`, `respostas_poucas`, `item_indisponivel`, `prova_nova`, `so_lembranca`.
4. **Trava 5, por prova:** o capítulo acaba no instante em que o último toca em "Pronto", então ninguém consegue registrar "depois de todos os Prontos". Em vez disso, o que chegou no capítulo atual (comum do capítulo, pista compartilhada ou liberada nele, lembrança dele) não pode ser prova ainda: `prova_nova`. Na acusação, tudo o que veio antes vale.
5. Visão no celular: `eu.revisao { perguntas, aberto, faltam (mesas presentes sem Pronto), novas (ids que ainda não valem), registroDesde, feito }`, null antes do capítulo da pasta. `aberto` = dá para registrar agora (rodada a partir de `registroDesde`, ou acusação; partida andando; ainda sem registro).
7. **Fechar cedo demais:** `revisao.registro_desde` (opcional, entre `capitulo` e o último) faz a pasta aparecer em `capitulo` mas só aceitar registro a partir dele; antes, `pasta_fechada`. Sem o campo, vale `capitulo`. Para o caso-01, a sugestão é 6 (antes do capítulo 6 ninguém fecha a pasta).
6. Promoção: objetivo `revisao`, concorre quem acertou `basta` com no máximo `PROMOCAO.errosPasta` (1) erro e sem pista guardada; janela de 12 s, igual à da acusação.

**2ª chance da acusação** (`fases.ts`, `estado.ts`):
1. Fim da acusação com a equipe **dividida** (nenhum trio com mais da metade de quem lacrou ou está presente) abre uma 2ª tentativa, uma vez só (`ACUSACAO.tentativas`). Ninguém lacrou: não há 2ª tentativa.
2. Nova linha de `rodada` (fase `acusacao`, número 0) e coluna `acusacao.tentativa` (PK `detetive_id, tentativa`). Aviso `acusacao_dividida { tentativa }`; `VisaoComum.acusacao { tentativa, dividida }` (só isso, nunca o conteúdo).
3. Quem lacrou na 1ª começa da própria acusação (`eu.acusacao` preenchida, `lacrada: true`, `confirmada: false`) e lacra de novo. Quem lacrou e saiu fica com a da 1ª e não trava a 2ª.
4. Vale a acusação da tentativa mais nova em que a mesa lacrou. Todo lacre confirmado (das duas) é registro de promoção.

**Capítulo "aparelho" e senha** (`servidor/src/jogo/senha.ts`, migração `0006`):
1. Formato no caso: na rodada de `tipo: "aparelho"`, bloco `aparelho { nome, imagem?, tela?, dicas [1 a 3 textos], conteudo [ids do mesmo capítulo] }`. Em `segredo.json`: `aparelhos [{ capitulo, senhas [..] }]`. Capítulo "aparelho" sem bloco segue como investigação.
2. Enquanto fechado, o que está em `conteudo` não chega: comum fica fora de `comuns`, do mural e da visita; pessoal fica sem `liberada_em`. "Pronto" responde `aparelho_fechado`.
3. `senha:tentar { palpite }` (resposta `{ certa }`): comparação sem maiúsculas, acentos, espaços nem pontuação. Recusas: `sem_aparelho` (não há ou já abriu), `senha_invalida`, `senha_repetida`. Quem confere é `segredo/index.ts` (`senhaCerta`, só sim ou não); a senha nunca vai para uma tela.
4. `senha:pedir_dica { quero }`: só depois de `SENHA.erradasParaDica` (3) senhas erradas diferentes (`dica_senha_fechada`); vale com metade dos presentes. A dica a mais do que há abre o aparelho ("a segunda dica abre").
5. Abre por senha certa, pela dica a mais ou no fim do capítulo (linha `fim`): o conteúdo é liberado na hora.
6. Tabela `senha_acao` (`rodada`, `tipo` tentar/dica/fim, `detetive_id`, `palpite`, `normal`, `certa`, `em`; único `(partida, rodada, normal)`). Votos da dica em `visita_voto` (assunto `senha_dica:N`).
7. Visão igual na TV e no celular: `aparelho { nome, imagem?, tela?, aberto, abriu { como, mesa }, erradas [{ palpite, mesa }], dica { liberada, textos, abreNaProxima, mesas, precisa } }`, só no capítulo do aparelho. Avisos `senha_errada`, `senha_votou`, `senha_dica`, `aparelho_aberto`.

**Interrogatório** (`servidor/src/jogo/interrogatorio.ts`, migração `0007`; regras v3, linhas 34 e 42):
1. Formato no caso: `caso.json` `perguntas [{ id "Q..", suspeito, rodada, pergunta, resposta, duracao_s, audio? }]`. `rodada` precisa ser um capítulo de `tipo: "interrogatorio"`; o suspeito precisa existir. Capítulo "interrogatorio" sem perguntas segue como investigação.
2. A vez roda pelas mesas, como na visita (mesma `partida.vez_mesa`, os mesmos votos de passar, a mesma passagem sozinha de quem sumiu). `INTERROGATORIO.total` (6) perguntas por caso, somando todos os capítulos.
3. `pergunta:escolher { perguntaId }`: só na vez. Recusas: `fase_errada`, `respondendo`, `nao_e_sua_vez`, `pergunta_desconhecida`, `pergunta_feita`, `perguntas_acabaram`. O suspeito responde por `duracao_s`; depois o relógio do servidor fecha a resposta, ela vai para o Arquivo e a vez segue.
4. `pergunta:passar { quero }`: quem está na vez passa na hora; dos outros, mais da metade dos outros presentes.
5. "Pronto" vale a qualquer hora; com todos prontos, o capítulo espera a resposta que está tocando acabar. Perguntas não escolhidas ficam sem resposta: a resposta delas nunca sai do servidor.
6. Visão igual na TV e no celular, só no capítulo: `interrogatorio { total, feitas, vezMesa, vezSemSinal, passar, perguntas [{ id, suspeito, pergunta, feita }], respondendo { perguntaId, suspeito, pergunta, resposta, porMesa, ate, audio? } }`. No Arquivo, para sempre: `arquivo.depoimentos [{ perguntaId, ordem, capitulo, suspeito, pergunta, resposta, porMesa, audio? }]`. `audio` é `/midia/<id>`.
7. Depoimento (pergunta já respondida, id `Q..`): vai ao mural com `mural:prender` (título = a pergunta) e pode ser anexado, mas, como a lembrança, não sustenta sozinho uma resposta da pasta (`so_lembranca`) e nunca conta como prova da acusação (só pistas E/P contam). Decisão da Sherlock, 21/12/2026.
8. Avisos: `pergunta_escolhida` (mesa, `{ perguntaId }`), `pergunta_respondida` (`{ perguntaId }`), `pergunta_vez` (mesa), `pergunta_votou` (mesa, `{ quero }`).
9. Caso de ensaio sem spoiler: `casos/teste-interrogatorio` (`./jogo.sh iniciar teste-interrogatorio`).

**Voz do delegado:** `delegado.falas[].audio?` no `caso.json`, caminho dentro de `jogo/` (ex.: `audios/delegado/d01.mp3`). O servidor registra o arquivo como mídia e manda `audio: "/midia/<id>"` em `delegado:aparece` e em `delegado` da visão da TV; fala sem áudio não leva o campo (a TV mostra só o texto). O tempo na tela continua sendo `duracao_s`.

**`/midia/<id>` aceita Range** (um pedaço: `bytes=de-ate`, `bytes=de-`, `bytes=-últimos`): responde 206 com `content-range`, 416 fora do arquivo, e sempre `accept-ranges: bytes`. O Safari só toca áudio assim.

**Cuidador** (`servidor/src/jogo/cuidador.ts`): mesa ativa sem sinal há mais de `PRESENCA.esperaSemSinalS` é ausente. Na rodada e na acusação, `cuidador:propor { ausente, cuidador }` e `cuidador:votar { ausente, quero }`; mais da metade dos presentes decide. Quem cuida vê as pistas do ausente em `eu.cuido [{ mesa, pistas }]` e pode compartilhá-las; elas contam como guardadas dele (trava 3). Quem volta retoma tudo, o cuidado some e `eu.pistas[].compartilhadaPor` mostra a mesa de quem compartilhou. Tabela `cuidado` (PK `partida_id, ausente_id`). Visão igual para todos: `cuidados [{ ausente, cuidador, proposta { cuidador, mesas, precisa } }]`; aviso `cuidado_mudou`.

**Visita, vez sem sinal:** `visita.vezSemSinal { desde, passaEm }` quando o celular da vez está sem sinal (null com sinal). `passaEm` é quando a vez passa sozinha (`PRESENCA.esperaSemSinalS`); null se a pessoa não apareceu desde o "Continuar". A TV mostra "sem sinal" com a contagem.

**Relógio e presença:** quando vence a espera de "sem sinal" de alguém, o relógio do servidor manda a visão de novo (votantes do destaque, contas de voto e cuidados mudam sem ninguém tocar em nada).

**Lixeira:** apagar manda `sessao:invalida` com o texto `ERROS.partida_na_lixeira`; celular que volta com token de partida na lixeira recebe o mesmo texto. Depois de `partida:restaurar` o mesmo token volta a valer na hora.

Ainda falta: a **pasta coletiva na TV** e a revisão no cálculo de `final` (`revelacao.revisao` segue null), o aviso de compartilhar do fim do capítulo.

---

## 2. Eventos do Socket.IO

### Como a conexão funciona

- Um só caminho, `/socket.io`, pelo mesmo endereço das páginas (`http://IP:8080`).
- Na conexão, o navegador manda `auth: { token }` se já tem um. Sem token, só pode entrar numa sala ou pedir para recuperar uma mesa.
- Salas internas do Socket.IO: `p:<partida>:tv`, `p:<partida>:mesa:<detetive>` e `p:<partida>:todos`. **Nada sai para "todos" com conteúdo de uma pista pessoal ou de uma acusação.**
- Todo pedido do celular ou da TV usa **resposta de confirmação** do Socket.IO: o aparelho manda o pedido e espera `{ ok: true, seq }` ou `{ ok: false, erro }`. Pedido sem resposta em 5 s é reenviado com o mesmo `idCliente`.
- `idCliente` é um contador guardado no aparelho (1, 2, 3…), **não** `crypto.randomUUID`, que não existe em página sem https. Junto com o id do aparelho, ele torna cada pedido único.
- Detecção de queda: `pingInterval` 10 s e `pingTimeout` 10 s (o padrão do Socket.IO demora até 45 s). Valores a ajustar na etapa 2.

### Celular → servidor

| Evento | Dados | Fase |
|---|---|---|
| `sala:entrar` | código da sala, apelido, avatar | entrada; resposta traz token, mesa e código de volta |
| `sala:recuperar` | código da sala, código de volta | qualquer; seção 3 |
| `sala:comecar` | | entrada; só o anfitrião, com 3 ou mais |
| `rodada:pronto` | | rodadas |
| `pausa:pedir` | | qualquer fase com relógio |
| `votacao:votar` | votação, escolha, quem recebe | |
| `evidencia:compartilhar` | evidência | rodadas e acusação |
| `evidencia:lembrete_responder` | sim ou não | v2, nos 2 minutos finais |
| `senha:tentar` | palpite | capítulo "aparelho" fechado; resposta `{ certa }` |
| `senha:pedir_dica` | quero | capítulo "aparelho", depois de 3 senhas erradas |
| `pergunta:escolher` | perguntaId | capítulo "interrogatorio", na vez da mesa, sem resposta tocando |
| `pergunta:passar` | quero | capítulo "interrogatorio"; da vez passa na hora, dos outros é voto |
| `tv:mostrar` | item do Arquivo | rodadas |
| `mural:prender` | item | rodadas |
| `mural:ligar` | cartão A, cartão B, etiqueta | rodadas |
| `mural:desfazer` | cartão ou ligação | rodadas; se for de outro, abre um pedido |
| `mural:confirmar` | pedido | rodadas |
| `anotacoes:salvar` | texto | qualquer; não vai para ninguém |
| `saida:transferir` | quem recebe, levar anotações | até a acusação |
| `revisao:registrar` | respostas `[{ pergunta, provas }]` | rodada a partir de `registro_desde` (ou do capítulo da pasta), e acusação; uma vez |
| `cuidador:propor` | mesa ausente, mesa que cuida | rodadas e acusação |
| `cuidador:votar` | mesa ausente, quero | rodadas e acusação |
| `saida:voltar` | | até a acusação começar |
| `acusacao:marcar` | suspeito, arma, local (parcial), `provas` (lista inteira, opcional) | acusação |
| `acusacao:confirmar` | | acusação |
| `destaque:votar` | `mesa` (null = abster) | destaque; definitivo; aceito também com o caso guardado |
| `ultimo:escolher` | seguir ou pular | resta 1 ativo |
| `estado:pedir` | | qualquer; pede o estado completo de novo |

### TV → servidor

| Evento | Dados | Nota |
|---|---|---|
| `tv:criar_partida` | caso, versão das regras | resposta traz código da sala, endereço do QR e token da TV |
| `partidas:listar` | | "Continuar um caso": `{ partidas, lixeira }` (ver seção 3, "Salvar e continuar outro dia") |
| `tv:continuar` | partidaId | abre a partida salva nesta TV; a TV de antes deixa de valer |
| `tv:codigo_volta` | mesa | mostra o código de volta de uma cadeira sem sinal, para quem perdeu o próprio |
| `partida:apagar` | partidaId, código da sala | manda para a lixeira; recusa se o código não confere ou se a partida está aberta em uma TV |
| `partida:restaurar` | partidaId | tira da lixeira; resposta `{ codigo }` |
| `tv:som_ligado` | | botão "Ligar o som" |
| `tv:audio_terminou` | pergunta ou narração | não feito: o servidor usa `duracao_s` da pergunta |
| `mural:posicoes` | lista de cartões com x, y | só a TV manda; gravado no máximo 1 vez por segundo; não conta como jogada |
| `estado:pedir` | | |

### Servidor → TV e celulares

| Evento | Para quem | Dados |
|---|---|---|
| `estado` | cada aparelho, montado só para ele | `seq` e a visão completa daquele aparelho |
| `aviso` | TV, uma mesa ou todos | `seq`, tipo e dados para animação e som (ex.: `detetive_entrou`, `sinal_mudou`, `rodada_comecou`, `falta_1_min`, `evidencia_compartilhada`, `mural_mudou`, `transferencia`, `votacao_aberta`, `senha_dica`, `celular_aberto`, `pergunta_tocar`, `mostrar_na_tv`, `destaque_votou`). Não há aviso de lacre: ele contaria quem lacrou e quando) |
| `relogio` | todos | fase, `terminaEm`, `agora` (hora do servidor), pausa. Mandado na mudança de fase, na pausa e a cada 30 s |
| `revelacao` | todos, só na fase de revelação | solução, explicações e pontuação |
| `sessao:substituida` | aparelho antigo | outra aba ou outro celular assumiu esta mesa |

O aparelho calcula a diferença entre o próprio relógio e o `agora` do servidor e mostra `terminaEm` corrigido. Celular com relógio errado não muda nada no jogo.

**Estado completo, não pedaços:** na etapa 2, depois de cada jogada o servidor manda a visão inteira de cada aparelho (poucos KB, no máximo 9 aparelhos, rede de casa). Assim um celular nunca fica dessincronizado. O `aviso` serve só para animação e som. Se o `seq` pular, o aparelho pede `estado:pedir`. Mandar só pedaços fica para depois, se medir lentidão.

### Toda jogada é gravada antes de ser repassada

```mermaid
sequenceDiagram
  participant C as Celular
  participant S as Servidor
  participant B as Postgres
  participant T as TV e outros celulares
  C->>S: mural:prender (idCliente 17)
  S->>S: valida o formato (Zod) e entra na fila da partida
  S->>B: BEGIN; SELECT partida FOR UPDATE
  S->>S: confere a regra (fase, limite, autor)
  S->>B: INSERT jogada (seq 213); UPDATE tabelas de estado; UPDATE partida.seq
  S->>B: COMMIT
  S->>S: atualiza o estado na memória
  S-->>C: resposta { ok, seq 213 }
  S-->>T: estado e aviso (cada um com a sua visão)
```

- **Uma jogada por vez em cada partida:** uma fila na memória do servidor, mais o `FOR UPDATE` no banco.
- **Se a gravação falhar:** `ROLLBACK`, resposta `{ ok: false }` e nada é repassado. A memória só muda depois do `COMMIT`.
- **Pedido repetido** (mesmo aparelho e `idCliente`): o servidor responde o resultado da primeira vez e não grava de novo.
- **O que não passa por esse caminho:** posição dos cartões e anotações (gravadas com atraso, sem `seq`) e o pulso de 5 s.
- O relógio também é uma "jogada" do servidor: fim de rodada, dica da senha e fim de prazo são gravados do mesmo jeito, com `autor_id` nulo.

---

## 3. Reinício e volta à mesa

### Quando o servidor ou a máquina reinicia

```mermaid
flowchart TD
  A[Contêiner sobe] --> B[Aplica migrações do Drizzle]
  B --> C[Lê partidas abertas]
  C --> D{Versão do caso igual?}
  D -- não --> E[Partida fica parada com aviso na TV]
  D -- sim --> F[Monta o estado na memória a partir das tabelas]
  F --> G[Todas as mesas ficam sem sinal, contando de agora]
  G --> H[Pausa técnica: guarda o tempo que faltava no último pulso]
  H --> I[Rearma os prazos abertos]
  I --> J[TV volta] --> K[Relógio continua de onde parou]
```

1. **Volta sozinho:** todos os serviços com `restart: unless-stopped`, e o Kiri configurado para abrir no login. Se a máquina reiniciar, o jogo volta sem ninguém digitar nada.
2. **Remontagem:** o servidor lê `partida`, `detetive`, `aparelho`, `rodada`, `prazo`, `evidencia_entregue`, mural, perguntas, pedidos, votações, transferências e acusações das partidas abertas. Isso é o estado completo; não precisa refazer o histórico.
3. **Relógio:** o servidor grava `ultimo_pulso_em` a cada 5 s. Ao subir, se a partida estava correndo, ele entra em **pausa técnica** com `restante = termina_em - ultimo_pulso_em`. O tempo em que o servidor ficou fora não é descontado da rodada (perda máxima: 5 s). Quando a TV reconecta, `termina_em = agora + restante` e o jogo segue. Isso combina com a regra "se a TV cair, o relógio para".
4. **Prazos:** os pausáveis andam junto com o relógio. Os que não param (`apagar_apelidos`) disparam na hora se venceram enquanto estava desligado.
5. **Sem sinal:** todas as mesas começam "sem sinal" com `sem_sinal_desde = agora`, então a contagem de 2 minutos recomeça e ninguém é transferido por causa do reinício.
6. **Máquina que dormiu:** se o servidor perceber um salto maior que 10 s entre dois pulsos (tampa fechada, repouso), trata como reinício: pausa técnica e o mesmo cálculo.

### Quando a TV recarrega

A TV guarda o próprio token no navegador. Ao recarregar, reconecta, recebe `estado` e `relogio` e continua. Se a TV cair, o servidor marca `pausa = tv_caiu` depois de 10 s sem ela e retoma quando ela volta.

### Como um celular volta para a mesma mesa

O "código para voltar à cadeira" tem duas formas:

| Forma | O que é | Para quê |
|---|---|---|
| Token | código longo, gerado no servidor ao entrar, guardado no `localStorage` do celular | volta automática, sem o jogador fazer nada |
| Código de volta | 6 letras fáceis de ler (ex.: `KPM-72Q`), sempre visível no menu do celular | volta manual quando o token se perdeu |

1. **Volta automática:** celular bloqueou, Wi-Fi caiu ou a página recarregou. O Socket.IO reconecta sozinho com o token; o servidor acha o aparelho, marca a mesa com sinal e manda o estado completo daquela mesa.
2. **Volta manual:** o token se perdeu. Isso acontece em aba anônima, com dados apagados, com outro celular **e quando o IP do servidor muda**, porque o navegador guarda dados por endereço: em `http://192.168.0.10:8080` e `http://192.168.0.23:8080`, para o navegador, são sites diferentes. O jogador escaneia o QR de novo, toca em "Já estou na partida" e digita o código de volta. O servidor cria um token novo e o aparelho antigo recebe `sessao:substituida`.
3. **Duas abas da mesma mesa:** vale a última; a outra recebe `sessao:substituida`.
4. **Mesa que saiu:** se a acusação já começou, quem volta entra como `assistindo` (regra 5 de REGRAS).

🔒 Na rede de casa, quem vê o código de volta de outro pode assumir aquela mesa. É aceitável agora; para fora de casa, o código precisa de um segundo fator (confirmação de outro detetive ou da TV).

### Salvar e continuar outro dia (decisão do Afonso, 21/12/2026)

O tempo não é limite: o grupo pode guardar o caso, desligar tudo e continuar outro dia.

1. **Nada é apagado sozinho.** Partida pausada, guardada ou com a sala vazia, por 30 minutos ou 30 dias, continua no banco com os apelidos. Não existe mais prazo de sala vazia nem partida "abandonada". Ela só sai quando alguém, numa TV, pede `partida:apagar` e confirma com o código da sala; aí vai para a lixeira (abaixo).
2. **Guardar:** o voto de pausa do grupo (metade dos presentes) deixa a partida com `pausa = guardada`. Continuar pede mais da metade.
3. **"Continuar um caso" na TV:** `partidas:listar` devolve as partidas não encerradas em que alguém já entrou, da mais recente para a mais antiga. Cada uma traz `id`, `codigo`, `titulo` do caso, `exemplo`, `detetives` (mesa, apelido, iniciais, avatar), `ultimaEm` (última jogada de uma pessoa; quedas, reinícios e o relógio não contam), `criadaEm`, `onde` (`fase`, `rodada`, `totalRodadas`, `tituloRodada`), `emUso` (já tem TV ligada) e `impedimento` (texto quando os arquivos do caso não abrem; a partida continua salva). Tipos em `compartilhado/src/visoes.ts` (`PartidaSalva`, `PartidaNaLixeira`). A tela é do Link.
4. **Outra TV, outro IP:** `tv:continuar` abre a partida em qualquer TV. O QR mostra o endereço de agora.
5. **Volta à cadeira:** pelo mesmo celular (token), ou em qualquer celular com o código de volta de 6 letras, mesmo com outro IP. Quem perdeu o código pede na TV: `tv:codigo_volta` mostra o da cadeira sem sinal (nunca o de uma cadeira com sinal).
6. **Caso que mudou no disco:** a partida segue com a cópia `caso_dados` de quando começou.
7. **Duração de cada fase** vem do caso (`duracoes` em caso.json) e aceita `"sem_limite"`: a fase só passa quando todos os presentes tocam em "Pronto". Pela proposta v3, só a acusação tem relógio.

### Apagar os apelidos

Os apelidos só somem quando o caso é **encerrado** ou **apagado**: 1 hora depois de `encerrada_em` (dá para recarregar a tela final), a faxina troca o apelido por "Detetive N" e apaga anotações, tokens e códigos de volta. Partida aberta nunca perde apelidos, por mais tempo que fique parada. Backups antigos também têm apelidos: guardar só os 10 últimos.

**Lixeira:** `partida:apagar` não apaga mais de vez: marca `apagada_em`, a partida some de "Continuar um caso" e dos aparelhos e aparece em `lixeira[]` na resposta de `partidas:listar` (`apagadaEm`, `someEm`). `partida:restaurar { partidaId }` devolve a partida para a lista (resposta `{ codigo }`; o código muda só se outra sala aberta já usa o antigo). Depois de 7 dias a faxina tira do banco, com tudo o que é dela, ao subir o servidor e a cada minuto.

---

## 4. Contêineres

### Serviços

| Serviço | Imagem (a confirmar na etapa 2) | Porta para a rede de casa | Porta só na própria máquina | O que faz |
|---|---|---|---|---|
| `telas` | nginx com o build do React | **8080** | | Entrega `/tv` e `/m`; repassa `/socket.io`, `/api` e `/midia` para o servidor, com suporte a WebSocket |
| `servidor` | Node.js 24 LTS | | 127.0.0.1:3000 (opcional, para depurar) | Regras, relógio, Socket.IO, mídia, segredo |
| `postgres` | `postgres:17` | **nenhuma** | 127.0.0.1:5433 (para o Drizzle Studio) | Banco |

- Só **uma porta** fica aberta para os celulares: 8080. Neste MacBook ela está livre hoje; as portas 5000 e 7000 estão ocupadas pelo AirPlay do Mac e não devem ser usadas.
- O Postgres usa 5433 na máquina para não brigar com outro Postgres que já exista lá. **O jogo nunca usa banco, porta ou volume do OnlyChurch ou do CarsBroker.**
- Nome do projeto Compose fixo, `caso-aberto` (`name:` no arquivo), para os contêineres e o volume não dependerem do nome da pasta.
- `servidor` só sobe depois de o Postgres responder (`depends_on` com `condition: service_healthy` e `pg_isready`).
- O servidor tem `/saude`, que confere o banco. A TV e a GLaDOS usam essa página para testar se a rede chega.

### Nada preso ao MacBook

- O Compose só usa caminhos relativos (`./casos`, `./backups`) e o volume com nome. Nenhum caminho `/Users/...`.
- Configuração num `.env` ao lado do Compose (porta, nome do banco, usuário e senha simples). O repositório guarda um `.env.exemplo`; o `.env` fica fora do Git, como manda a regra 6 da EQUIPE. 🔒 senha forte.
- O servidor fala com o banco pelo nome do serviço (`postgres:5432`), nunca por IP.
- Os casos entram no `servidor` como `./casos:/app/casos:ro`. O contêiner `telas` **não** recebe a pasta `casos/`.

### O endereço do QR

O contêiner não enxerga o IP da casa: dentro do Kiri, ele só vê a rede interna da máquina virtual. Por isso o IP é descoberto **fora** do contêiner:

1. Um script `jogo.sh` na raiz do projeto descobre o IP da máquina na hora (interface da rota padrão do macOS) e grava em `runtime/endereco.txt`, montado no servidor.
2. `./jogo.sh iniciar [caso]` faz isso e sobe o Compose, montando as imagens com o código de agora. O caso das partidas novas é `caso-01` por padrão; `./jogo.sh iniciar teste-00` (ou `CASO_PADRAO` no `.env`) troca. Partidas salvas continuam no caso delas. `./jogo.sh ip` atualiza o endereço sem derrubar nada; a TV gera o QR de novo na hora.
3. Reserva: se a TV foi aberta pelo IP da rede (e não por `localhost`), o servidor usa o endereço que a própria TV usou. Se não souber o IP, a TV avisa em vez de mostrar um QR errado.
4. A etapa 2 testa também o nome Bonjour da máquina (ex.: `mac-mini.local`). Se iPhone e Android encontrarem esse nome, o QR pode usá-lo, e a troca de IP deixa de afetar quem já está no jogo.

### Dados que sobrevivem

- Volume com nome `caso-aberto-pg`, montado no caminho de dados do Postgres.
- Sobrevive a `docker compose down`, `stop`, recriar contêiner, reiniciar a máquina e atualizar o Kiri.
- **Some com `docker compose down -v`**, com apagar o volume no painel do Kiri ou com um reset do Kiri. O `jogo.sh` não tem nenhum comando que use `-v`.
- A imagem do Postgres fica presa na versão maior (17). A partir da 18, a imagem oficial mudou o caminho do volume; trocar de versão só com backup e restauração (a confirmar na documentação da imagem na etapa 2).

### Backup simples

| Ação | Comando (rodado na pasta do projeto) |
|---|---|
| Fazer backup | `docker compose exec -T postgres pg_dump -U caso -d caso_aberto -Fc > backups/caso-aberto-AAAA-MM-DD.dump` |
| Restaurar | `docker compose exec -T postgres pg_restore -U caso -d caso_aberto --clean --if-exists < backups/arquivo.dump` |
| Testar se o backup abre | `docker compose exec -T postgres pg_restore --list < backups/arquivo.dump` |

- O `-T` é obrigatório: sem ele, o terminal estraga o arquivo.
- `./jogo.sh parar` faz um backup e depois `docker compose stop`. Fica com os 10 últimos.
- A pasta `backups/` fica fora do Git (tem apelidos).

### Mudança para o Mac mini

1. **No MacBook:** encerrar as partidas abertas e rodar `./jogo.sh parar` (gera o backup).
2. **Copiar** a pasta do projeto inteira (com `casos/`, imagens e áudios, `.env` e o backup mais novo) para o Mac mini. Imagens e áudios podem não estar no Git; conferir que vieram.
3. **No Mac mini:** instalar o Kiri, abrir uma vez, marcar para abrir no login e conferir com `kiri doctor`.
4. Subir só o banco: `docker compose up -d postgres`.
5. Restaurar: o comando da tabela acima, com o arquivo copiado.
6. `./jogo.sh iniciar`. O script descobre o IP do Mac mini sozinho.
7. **Ajustes do Mac mini:** não dormir (Ajustes > Energia: impedir repouso automático), firewall (abaixo) e, de preferência, IP reservado no roteador.
8. **Teste:** de um celular, abrir `http://IP-do-mac-mini:8080/saude`; depois uma partida curta com 3 celulares.
9. **No MacBook**, só depois do teste: `docker compose down` (sem `-v`). Guardar o volume antigo por um tempo, até confirmar que o Mac mini está bem.

### Se o firewall do Mac bloquear os celulares

Hoje, neste MacBook, o firewall do macOS está **desligado** (conferido em 21/12/2026, só leitura). No Mac mini, não sei.

1. Teste: o celular abre `http://IP:8080/saude`. Se abre no próprio Mac e não no celular, o problema é rede ou firewall.
2. Ajustes do Sistema > Rede > Firewall > Opções: desligar "Bloquear todas as conexões de entrada" e permitir conexões de entrada para o Kiri (o processo que recebe a porta publicada).
3. Se o Mac perguntar "Permitir conexões de entrada?" na primeira partida, responder **Permitir**.
4. Não resolveu: o Wi-Fi pode estar isolando os aparelhos (rede de convidados ou "isolamento de clientes" no roteador). Usar a rede principal.
5. Ainda não: conferir no Kiri se a porta foi publicada para a rede e não só para `127.0.0.1` (`docker compose ps`).

Essas mudanças são do Afonso (pedem a senha do Mac). Eu não mexo no firewall.

---

## 5. Riscos sérios da troca

| Risco | Gravidade | Como tratar |
|---|---|---|
| **IP muda e o celular perde o token.** O navegador guarda dados por endereço; com IP novo, o token antigo não é encontrado, mesmo guardado no aparelho. A volta automática não funciona nesse caso | Alta | IP reservado no roteador antes do teste na mesa; código de volta de 6 letras para a volta manual; testar o nome `.local` |
| **O contêiner não sabe o IP da casa.** Se alguém subir com `docker compose up` direto, sem o script, o QR sai errado | Média | Script `jogo.sh`, reserva pelo endereço da TV e aviso na TV em vez de QR errado |
| **A máquina dorme ou desliga** e congela tudo, inclusive o relógio | Alta | Pausa técnica ao detectar salto, ajuste de energia, máquina na tomada |
| **Dados apagados por engano** (`down -v`, reset do Kiri, trocar a versão do Postgres) | Média | Volume com nome, script sem `-v`, backup ao parar, versão presa |
| **Celulares dormem mais, sem https** (não há como manter a tela acesa), então haverá muitas quedas curtas | Média | Servidor tolerante: 2 min de folga, volta automática, estado completo a cada volta. O vídeo em loop é do Link; a GLaDOS testa |
| **Solução vazar por arquivo** (pasta `casos/` servida inteira, nome de arquivo que entrega a resposta, mídia da revelação baixada antes) | Alta | Mídia por id opaco e conferida por fase e por mesa, `telas` sem acesso a `casos/`, teste da GLaDOS |
| **Wi-Fi que isola aparelhos** ou firewall do Mac mini | Média | Página `/saude` e passo a passo da seção 4 |
| **Etapa 7 "No ar, endereço público"** do plano não combina mais com servidor em casa | Baixa agora | Rever a etapa 7 quando for a hora: `kiri share` ou nuvem, mais a lista 🔒 |
| **Kiri publicar a porta só para a própria máquina** (não conferido) | Média | Primeiro teste da etapa 2, antes de qualquer tela |

Sem risco novo grave no Socket.IO: com um só processo de servidor, não precisa de adaptador nem de "sessão grudada". Isso muda só se um dia houver mais de um servidor.

## 6. 🔒 O que volta antes de abrir para fora de casa

1. https (também devolve "manter a tela acesa", app instalável e `crypto.randomUUID`).
2. Guardar só o hash dos tokens; código de volta com confirmação de outro detetive ou da TV.
3. Senha forte no Postgres, fora do repositório, e banco sem porta nem na própria máquina.
4. Limite de pedidos por aparelho e de tamanho de mensagem; proteção contra criar partidas em massa.
5. Só a TV pode criar partida (hoje, qualquer navegador da casa pode).
6. Links de mídia com prazo de validade.
7. Backups com senha ou fora da pasta do projeto.

## 7. O que este documento não testou

Nada foi instalado, subido nem programado. Conferi só, sem mudar nada: que o Kiri e o Docker estão instalados neste MacBook, que o firewall dele está desligado e que as portas 8080, 3000 e 5433 estão livres (5000 e 7000 estão ocupadas pelo macOS).
Não conferi: se o Kiri publica portas para a rede de casa, o caminho de volume do Postgres 18, a versão LTS atual do Node, o nome `.local` em Android e iPhone, e o firewall do Mac mini. Tudo isso entra no primeiro teste da etapa 2.

## 8. Decisões pedidas (Zelda ou Afonso)

1. Aprovar o código de volta de 6 letras como forma manual de voltar à mesa.
2. Aprovar a pausa técnica: servidor reiniciado ou máquina que dormiu não descontam tempo da rodada.

**Decidido pela Zelda (21/12/2026):** itens 1 e 2 aprovados. O item 3 é do Afonso, antes do teste na mesa. O item 4 foi levado ao Salomão.
3. Reservar no roteador um IP fixo para a máquina do servidor (ação do Afonso, antes do teste na mesa).
4. Rever a etapa 7 do plano, que ainda fala em endereço público.
