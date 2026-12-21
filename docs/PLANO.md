# Plano do jogo Caso Aberto (nome provisório)

Versão 2, 21/12/2026. Direção aprovada pelo Afonso (decisões na seção 10). Etapa 1 em andamento, com nova versão do caso 1 e das regras em escrita: [premissa](caso-01-nova-premissa.md), já com o capítulo de Josué, e [regras v3](REGRAS-v3-proposta.md), provisórias até o Afonso confirmar a vitória.

## 1. O jogo

- **Objetivo:** descobrir quem matou, com o quê e onde. No caso 1, também inocentar quem foi condenado por engano.
- **Jogadores:** 3 a 8 detetives, cada um com o próprio celular.
- **Duração:** sem limite fixo (mudou em 21/12/2026). A partida fica salva no banco: o grupo pausa e continua quando quiser, até em outro dia.
- **Sem mestre:** a TV narra, controla o tempo e revela o final.
- **Modo:** cooperativo com promoção. Se o caso for resolvido, todos ganham. Cada um ainda faz a sua acusação em segredo, e é promovido quem registrou primeiro a prova certa (decisão 14, opção B).

Cada detetive recebe algumas evidências que só aparecem no celular dele. É isso que obriga o grupo a conversar.

| Tela | Mostra |
|---|---|
| TV (todos veem) | Cena do crime, suspeitos, mural de evidências, narração, relógio, votação e revelação |
| Celular (só o jogador vê) | Evidências pessoais, celular da vítima, caderno de anotações, acusação secreta |

### A sala da delegacia

Ideia do Afonso: o cenário da TV é uma sala de delegacia, com mesas, computadores e um mural na parede.

- **Mesas:** cada detetive ativo ocupa uma mesa, com o apelido dele.
- **Computadores:** proposta, a detalhar na etapa 1: mostram laudos, fichas dos suspeitos e o celular da vítima.
- **Mural:** pelo celular, o detetive prende uma evidência no mural e liga duas evidências com uma linha. Todos veem na TV.
- O mural mostra o que o grupo ligou, sem dizer se está certo. A resposta só aparece na revelação.

### Quando um detetive sai

Regra do Afonso: antes de sair, o detetive transfere o caso para outro detetive ativo.

- Ele escolhe quem recebe. Passam as pistas e as anotações dele.
- Se a pessoa sumir sem transferir ou faltar no dia de continuar, a cadeira espera. Proposta das regras v3: o grupo escolhe quem cuida das pistas dela até a volta.

## 2. Uma partida

1. **Entrada:** a TV mostra um QR code. O jogador aponta a câmera, escolhe apelido e avatar. Não instala nada.
2. **Abertura:** narração, foto da cena e apresentação da vítima e dos suspeitos.
3. **A cena:** fotos com zoom, objetos e laudo inicial.
4. **O celular da vítima:** o grupo descobre a senha por uma pista e libera o aparelho.
5. **Os interrogatórios:** áudios dos suspeitos; o grupo escolhe quais perguntas fazer, porque o número é limitado.
6. **Acusação:** cada um marca suspeito, arma e local no celular.
7. **Revelação:** a TV reconstrói o crime, mostra quem acertou e quais pistas provavam cada resposta.

Caso 1: sete capítulos sem limite de tempo, com um de provas de 1998 e uma visita a Josué, o condenado. A quantidade de capítulos vem do arquivo do caso. O grupo pode pausar em qualquer ponto. Detalhes nas [regras v3](REGRAS-v3-proposta.md).

## 3. O celular da vítima

Aparelho fictício, aberto dentro do celular do jogador:

- **Galeria:** fotos com data, hora e local. Detalhes no fundo da foto também são pista.
- **Ligações:** feitas, recebidas e perdidas.
- **Mensagens:** conversas, áudios e mensagens apagadas, num aplicativo inventado (nome provisório "Papo").
- **SMS e e-mail:** pedidos pelo Afonso em 21/12/2026. As imagens de câmera de vigilância ficam no Arquivo do caso.
- **Extras possíveis:** notas, agenda, mapa e lixeira da galeria.

O app de mensagens tem visual e nome próprios, sem copiar a marca WhatsApp. O jogo também não usa nome, personagens nem tabuleiro de jogos existentes, como Detetive ou Clue.

## 4. Regras de um caso justo

- 6 suspeitos, 6 armas e 6 locais: 216 combinações e só uma verdadeira.
- Toda conclusão tem pelo menos 2 pistas independentes. Se uma passar despercebida, o caso ainda tem solução.
- Essas 2 pistas nunca ficam com o mesmo jogador nem dependem de um interrogatório opcional. Vale para qualquer grupo de 3 a 8 detetives.
- Cada pista falsa tem uma explicação honesta no final.
- Um programa confere que as pistas deixam uma única solução. Depois, gente de verdade testa.
- Sem violência explícita nas imagens (classificação indicativa a definir).
- Limite conhecido: quem já resolveu um caso sabe a resposta. O valor cresce com casos novos; finais alternativos ficam para depois.

## 5. Stack recomendada

| Parte | Escolha | Motivo |
|---|---|---|
| Linguagem | TypeScript em tudo | As mesmas regras valem na TV, no celular e no servidor |
| Telas | React + Vite, duas páginas web | Roda no navegador, sem loja de aplicativos |
| Visual e animação | Tailwind + Motion | Interface de fotos, cartas e textos; não precisa de motor 3D |
| Servidor (backend) | Node.js + TypeScript, com Fastify e Socket.IO | Guarda as regras e a solução, e fala em tempo real com a TV e os celulares; cada partida é uma sala |
| Banco de dados | PostgreSQL, acessado com Drizzle ORM | Grava partidas, detetives, jogadas, mural e transferências de caso; a partida sobrevive a um reinício |
| Onde roda | Agora: MacBook Pro, com Kiri e Docker Compose. Depois: Mac mini da casa | Três contêineres: telas, servidor e Postgres; sobe tudo com um comando, sem nuvem e sem custo. A mudança para o Mac mini é copiar o projeto e subir o mesmo Compose |
| Imagens e áudios | Pasta do projeto, servida pelo próprio servidor | Ficam na máquina que roda o jogo; nada depende de internet durante a partida |
| Casos | Arquivos JSON validados com Zod | Caso novo entra sem mexer no código |
| Testes | Vitest + Playwright | Simula uma TV e vários celulares ao mesmo tempo, contra o Postgres de verdade |
| Imagens | OpenArt | Personagens consistentes. Só pelo MCP oficial: nenhum agente opera o site da OpenArt pelo navegador (termos, seção 4.4) |
| Vozes e efeitos | ElevenLabs | Narrador, suspeitos, áudios de mensagem e efeitos |

**Decidido em 21/12/2026:** o Afonso trocou a Cloudflare por servidor próprio com Postgres, rodando na rede de casa: primeiro tudo no MacBook Pro (onde o Kiri já está instalado), depois transferido para o Mac mini. Os HTML de `docs/esbocos/` são só esboços de visual; o jogo de verdade é feito em React.

**Segurança fica para depois (Afonso, 21/12/2026):** o jogo só roda na rede de casa. Nesta fase não há login, https, senha forte no Postgres nem proteção contra ataques. Continuam valendo só as regras que fazem parte do jogo: a solução não sai do servidor, cada celular vê só as próprias pistas e o código de volta à cadeira. Antes de abrir o jogo para fora de casa, a segurança volta ao plano.

**Equipe do backend:** a Cortana cuida do servidor e do Postgres. Se o backend ficar grande demais para ela na etapa 2, o Afonso aceita contratar um agente só para o backend.

**Como os celulares entram**

- A máquina do servidor (hoje o MacBook Pro, depois o Mac mini), a TV e os celulares ficam na mesma rede. O QR code da TV aponta para o endereço do servidor na rede de casa (exemplo: `http://192.168.0.10:8080`).
- Os endereços `*.kiri.local` servem só dentro da máquina do servidor; os celulares podem não encontrá-los, por isso o QR usa o endereço de rede.
- **Mudança para o Mac mini (depois):** instalar o Kiri lá, copiar o projeto, subir o Compose e levar os dados do Postgres com um backup. Nada no código pode depender de caminhos ou nomes do MacBook.
- Se o Mac bloquear a conexão, o firewall precisa liberar a porta do jogo. Isso entra no teste da etapa 2.
- A máquina do servidor não pode entrar em repouso durante a partida.
- Sem https na rede de casa, o celular desliga o recurso de manter a tela acesa. Decisão provisória (Zelda, 21/12/2026): vídeo mudo em loop para o celular não dormir, com aviso na entrada para aumentar o tempo de bloqueio como reserva; sem certificado instalado nos celulares. Também não há instalação como app nem uso sem rede. A GLaDOS confere em iPhone e Android na etapa 2.
- O IP do servidor pode mudar quando o roteador reinicia: o QR é gerado na hora com o IP atual, e a volta de um celular à partida não depende do endereço. Reservar um IP fixo para ele no roteador evita isso.
- Jogar fora de casa (amigos em outro lugar) fica para depois: `kiri share` ou um servidor na nuvem, nunca o servidor do OnlyChurch.

**Alternativas avaliadas**

| Opção | Quando faria sentido |
|---|---|
| Cloudflare Durable Objects | Plano original; volta a fazer sentido se o jogo precisar ficar na internet sem um computador de casa ligado |
| Colyseus (servidor Node) | Se o controle de salas do Socket.IO ficar pequeno para as regras |
| Supabase Realtime | Bom para avisos; as regras secretas ainda precisariam de um servidor |
| Unity ou Godot | Jogo 3D ou de ação; pesado demais para este |

**Regras técnicas**

- A solução do caso fica só no servidor até a revelação. Nunca vai para a TV nem para os celulares.
- O servidor manda a cada celular só o que aquele jogador pode ver.
- Celular que bloqueou ou perdeu o Wi-Fi volta para a mesma cadeira.
- Se a TV recarregar, a partida continua de onde estava.
- Cada jogada é gravada no Postgres na hora, não só na memória do servidor. Se o servidor reiniciar, a partida é remontada a partir do banco.
- O relógio da rodada roda no servidor, não na TV nem no celular, e o fim de cada rodada fica gravado no banco.
- O Postgres guarda os dados num volume do Kiri, que não some quando o contêiner é recriado.
- Cada jogador recebe um código secreto, guardado no celular, para voltar à própria cadeira.
- A etapa 2 testa isso de propósito: reiniciar a sala e bloquear os celulares no meio da partida.
- O jogo não usa nenhum recurso dos projetos OnlyChurch ou CarsBroker (servidor, banco ou n8n).
- Coletamos só o apelido, apagado quando o caso é encerrado ou apagado pelo grupo.

## 6. A TV

**Decidido:** notebook ligado na TV por HDMI. O jogo roda no navegador atualizado do notebook. Os limites abaixo só valem se um dia usarmos o navegador da própria TV.

- O navegador da TV é antigo e não se atualiza. Nas Samsung, a versão depende do ano: 2026 usa Chromium 130, 2024 usa 108, 2022 usa 85.
- O Tailwind 4 pede Chrome 111 ou mais novo, e o Vite usa o mesmo mínimo por padrão (documentação oficial, 21/12/2026). Nas Samsung, só os modelos de 2025 e 2026 atendem; de 2024 para trás, o visual pode quebrar.
- Com HDMI, vale o navegador do notebook. O Tailwind 4 pode ser usado.
- Nos iPhones, o mínimo do Tailwind 4 é o Safari 16.4.
- Som automático pode ser bloqueado. A tela inicial terá um botão "Começar", que libera o áudio.
- Textos grandes e margem de segurança, para ler do sofá.

## 7. Custos

Preços vistos em 21/12/2026 nas páginas oficiais, no plano mensal.

| Serviço | Situação | Preço |
|---|---|---|
| Kiri + Postgres | Rodam no MacBook Pro, já instalado; depois no Mac mini | US$ 0 |
| OpenArt Starter | 4.000 créditos por mês; a página de preços não lista uso comercial | US$ 14/mês |
| OpenArt Plus | 12.000 créditos por mês, com uso comercial | US$ 34/mês |
| ElevenLabs Starter | Já assinado; licença comercial incluída; 28.295 créditos livres em 21/12 | sem custo novo |

Os créditos da ElevenLabs são divididos com os vídeos do OnlyChurch. Efeito sonoro custa 200 créditos por geração. O gasto de voz do caso 1 só será estimado com o roteiro pronto.

## 8. Etapas

| Etapa | Entrega | Quem | Pronto quando |
|---|---|---|---|
| 0. Decisões | Modo, plataforma e tom aprovados | Afonso | Plano aprovado |
| 1. Caso no papel | Roteiro, linha do tempo e mapa de pistas do caso 1; simulação da pontuação no papel | Sherlock, Zelda | Solução única conferida e Afonso aprova |
| 2. Protótipo feio | Sala, QR code, 1 rodada e acusação, com imagens provisórias | Cortana, Link | TV e 4 celulares reais jogam até o fim |
| 3. Teste na mesa | Partida com pessoas que não conhecem o caso | GLaDOS, Afonso | O grupo se diverte e entende as regras |
| 4. Arte e som | 3 imagens e 3 vozes de amostra; depois da aprovação, o pacote completo | Pixel, Sonic | Afonso aprova o estilo antes do gasto maior |
| 5. Jogo completo | Celular da vítima, interrogatórios, mural, revelação | Link, Cortana | Partida completa sem travar |
| 6. Testes finais | Queda de Wi-Fi, 8 jogadores, Android, iPhone e a TV escolhida | GLaDOS | Nenhum erro que impeça terminar |
| 7. Mac mini da casa | Mudança do MacBook Pro para o Mac mini, com backup do Postgres e IP reservado no roteador | Cortana | Partida completa roda no Mac mini e o Afonso aprova. Jogar fora de casa fica para uma etapa futura |

O protótipo feio vem antes da arte de propósito: se o jogo não for divertido com desenho provisório, imagem bonita não resolve.

## 9. Riscos

| Risco | Como tratamos |
|---|---|
| Caso fácil ou impossível | Verificação por programa e teste com gente antes da arte |
| Rosto de personagem muda entre fotos | Ficha visual fixa de cada personagem e aprovação do elenco antes das cenas |
| Foto contradiz o caso (objeto, relógio ou detalhe de fundo errado) e vira pista falsa sem querer | Sherlock confere cada foto com o mapa de pistas antes de ela entrar no jogo |
| Pista falada se perde (som bloqueado ou vários celulares tocando na mesma sala) | Legenda em toda fala com pista, botão de repetir e teste em aparelhos reais |
| Regravações gastam créditos divididos com o OnlyChurch | Gerar voz só com roteiro fechado, custo informado e aprovação do Afonso |
| Jogador sai de vez e leva pistas que só ele tinha | Transferência do caso para outro detetive ativo (seção 1) |
| Texto errado dentro de imagem gerada | Textos, telas e documentos são feitos no jogo, não na imagem |
| TV antiga | Resolvido: notebook por HDMI |
| Pontos individuais e bônus por acusar cedo premiam quem esconde pista | Confirmado na simulação da etapa 1. Resolvido na proposta das regras v3: não há pontos, e ninguém é promovido se o grupo falhar |
| Jogador parado | Cada detetive sempre tem uma pista só dele em cada rodada |

## 10. Decisões do Afonso (21/12/2026)

1. **Modo:** cooperativo com promoção (mudou em 21/12/2026, ver item 10). Antes: semicooperativo.
2. **Uso:** amigos e família, por enquanto. Se virar produto, rever antes a licença das imagens: a página de preços da OpenArt não lista uso comercial no Starter.
3. **Tom:** suspense sério.
4. **Spoiler:** mudou em 21/12/2026. O Afonso vai testar o caso e pode ver a solução. O segredo continua valendo para os outros jogadores e para as telas do jogo antes da revelação.
5. **OpenArt:** plano Starter.
6. **TV:** notebook por HDMI, 100% no navegador.
7. **Cenário:** sala de delegacia com mesas, computadores e mural de evidências ligadas por linhas.
8. **Saída:** quem sai transfere o caso para outro detetive ativo.
9. **História do caso 1 (21/12/2026):** gostou de A Última Frequência e pediu uma mudança. O caso é reaberto 28 anos depois. A equipe nova descobre que a pessoa presa não é a culpada e precisa inocentar o condenado e achar o verdadeiro culpado, com a tecnologia de hoje aplicada às evidências antigas. **Ideia dele, a detalhar na premissa:** o caso reabre porque um novo assassinato repete o padrão do antigo. Os detetives cruzam as provas de 28 anos atrás com as novas: e-mail, SMS, app de mensagens, ligações, imagens de vigilância e áudios. Roteiro em revisão.
10. **Vitória (21/12/2026):** o jogo não é exatamente uma competição. Se o caso for resolvido, todos ganham. Quem conseguir resolver ganha uma promoção (detalhado nas decisões 14 e 15).
11. **Tempo (21/12/2026):** sem problema se o caso for longo. A partida fica salva no banco, e o grupo pode pausar e voltar a jogar a qualquer momento. O alvo de 45 minutos deixa de valer.
12. **Voz do Delegado Chefe (21/12/2026):** voz C, criada no Design de Voz só para o personagem.
13. **Capítulo novo no caso 1 (21/12/2026):** os detetives interrogam de novo Josué, o condenado, para conseguir mais detalhes do dia do crime de 1998. O objetivo do Afonso é ter mais conteúdo.
14. **Promoção (21/12/2026):** "promoção é quem registrou primeiro a prova no sistema". **Aprovado pelo Afonso:** opção B, com janela de 12 s (escolhida entre os 10 e 15 s dele) em que todos que registrarem certo, com prova, dividem a promoção de cada objetivo (pasta de revisão e acusação), e as 6 travas da GLaDOS (docs/revisao-promocao-v3.md): pasta da TV separada do registro individual; pasta exige todas as perguntas necessárias; pista guardada não concorre; acusação com evidência anexada; registro só depois do "Pronto" de todos; acusação lacrada definitiva. Detalhes na seção 4 das regras v3.
15. **Destaque da equipe (21/12/2026):** "ao final da partida os investigadores podem votar em quem teve a melhor atuação". Aprovado pelo Afonso (empate pela opção B): soma-se às promoções por objetivo. Só com caso resolvido, voto secreto no celular, ninguém vota em si, só vale com pelo menos 2 votos (senão "ninguém disparou"), empate no topo divide, vota quem está presente ao fim (mínimo de 3 votando), recebe voto quem jogou metade dos capítulos ou lacrou a acusação, voto definitivo, botão Abster. Revisado pela GLaDOS. Seção 4 das regras v3.
