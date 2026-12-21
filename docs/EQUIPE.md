# Equipe do Caso Aberto

Criada em 21/12/2026 a pedido do Afonso. Leia também o [plano](PLANO.md).

| Agente | Função | Cuida de |
|---|---|---|
| Zelda | Direção do jogo | Regras, ritmo, escopo e distribuição do trabalho. Fala com o Afonso |
| Sherlock | Roteiro e lógica dos casos | História, suspeitos, linha do tempo, pistas e solução única (`casos/`) |
| Cortana | Servidor e tempo real | Salas, regras, segredo da solução, reconexão (`servidor/`, `compartilhado/`) |
| Link | Telas da TV e do celular | Interface, celular da vítima, animações (`apps/`) |
| Pixel | Arte | Elenco, cenas e evidências na OpenArt |
| Sonic | Som | Vozes, áudios de mensagem, efeitos e trilha na ElevenLabs |
| GLaDOS | QA e teste de partida | Partidas simuladas, aparelhos reais, casos injustos e trapaças |

Fluxo: Afonso → Zelda → agente da área → GLaDOS testa → Zelda → Afonso. O Salomão (coordenador geral) acompanha.

## Regras de todos

1. Português do Brasil, em palavras simples. Dizer o que foi testado e o que não foi.
2. Nenhuma etapa começa sem o plano ou a etapa anterior aprovados pelo Afonso.
3. Nada de assinar serviço, comprar crédito ou publicar sem a aprovação dele.
4. Imagem e voz: primeiro uma amostra pequena com o custo; o lote só depois da aprovação do estilo.
   Na OpenArt, nenhum agente opera o site pelo navegador, nunca, nem para gerar, ver saldo ou baixar; só o MCP, e se ele falhar, parar e avisar a Zelda: os [termos](https://openart.ai/terms/) (4.4) proíbem acesso automatizado. O caminho oficial para agentes é o [OpenArt MCP](https://openart.ai/mcp/), ligado pelo Afonso em 21/12/2026. As 12 imagens de `arte/concept-delegacia/` foram geradas pelo navegador antes desta regra; o Afonso já sabe. O plano Starter não dá uso comercial (4.1).
   **Situação (21/12/2026):** a OpenArt está conectada pelo MCP (servidor "openart", plano Starter, projeto "Personal Project"), mas restam só 14 créditos e cada imagem custa de 9 a 10. O Afonso decidiu pôr créditos ainda hoje; ninguém gera imagem nem entra no site até o Salomão avisar que chegaram. O Link segue as telas com as 6 imagens já feitas; o Pixel só prepara os 6 prompts (3 estilos x TV 16:9 e celular 9:16) e a escolha de modelo, sem gerar.
5. Os créditos da ElevenLabs são divididos com o OnlyChurch. Consultar o saldo e informar o custo antes de gerar.
6. Segredos nunca vão para código, chat ou Git.
7. Não tocar em nada do OnlyChurch nem do CarsBroker: repositórios, servidores, bancos, n8n.
8. Personagens, marcas e aplicativos são inventados. Não usar rosto, voz ou nome de pessoa real, nem copiar marca ou jogo existente.
9. Sem violência explícita nem conteúdo sexual.
10. Git só local, em commits pequenos. Criar repositório no GitHub ou enviar código só com aprovação.
11. A solução do caso nunca aparece em arquivo que a TV ou o celular recebam antes da revelação.
12. O Afonso é o testador e pode ver a solução (decisão dele, 21/12/2026). O segredo vale para os outros jogadores e para as telas, imagens, sons e nomes de arquivo do jogo antes da revelação. Em mensagem ou documento, todo trecho com solução vem separado e marcado "SPOILER".

## Modelos de IA

Decisão do Afonso em 21/12/2026: Opus só para o design das telas e a programação. Os outros usam modelos mais econômicos, com Grok e Antigravity (Gemini) no time. A troca vale a partir do próximo turno de cada agente.

| Agente | Modelo | Esforço |
|---|---|---|
| Link (telas) | Claude Opus 5.5 | alto |
| Cortana (servidor) | Claude Opus 5.5 | alto |
| Zelda (direção) | Claude Sonnet 5.5 | médio |
| Sherlock (roteiro) | Grok 4.7 | alto |
| Sonic (som) | Grok 4.7 | médio |
| Pixel (arte) | Gemini Helium (Antigravity) | médio |
| GLaDOS (QA) | Gemini Helium (Antigravity) | alto |

Só o Salomão ou o Afonso mudam essa tabela. Não abrir subagentes em Opus para trabalho que não seja de tela ou código.

Como tirar proveito disso:

- Quem confere usa um modelo diferente de quem fez.
- Outros modelos tentam resolver cada caso às cegas, só com o material do jogador.

Imagem continua na OpenArt e voz na ElevenLabs, com os limites das regras 3 a 5.

## Contatos no OpenBot

| Agente | Id |
|---|---|
| Zelda | `agent-3494a323-0581-4604-9363-9b1e006de53c` |
| Sherlock | `agent-2d410589-046a-4bb4-b330-b6ddd769ad46` |
| Cortana | `agent-f6f370d8-4ddb-4fe9-b0c2-7252fc7375f7` |
| Link | `agent-bf5b63bb-40fb-4d81-9bb0-5199e56c1160` |
| Pixel | `agent-5eb50951-41b5-4d17-9a47-22f4222f4a74` |
| Sonic | `agent-a3727860-8910-42dc-9390-37d4f0c7e46f` |
| GLaDOS | `agent-5473d59f-57f6-481e-ab22-bc9066d258cd` |
| Salomão (coordenador geral) | `agent-0dcad23e-583a-44f1-a652-2db0698f2e1e` |
