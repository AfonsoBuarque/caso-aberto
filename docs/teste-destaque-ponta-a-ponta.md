# Teste de ponta a ponta até o voto do destaque

GLaDOS, 21/12/2026. Sem spoiler: só o caso de teste (`teste-00`, ids `S1..S3`, `A1..A3`, `L1..L3`). Nada do caso 1 foi aberto.
Servidor real em Node + Postgres, aparelhos simulados por Socket.IO (1 TV e de 3 a 6 celulares). **Não testei telas no navegador nem celular de verdade.**

## Como rodei

- Arquivo novo: `servidor/teste/glados-destaque-e2e.test.ts` (nenhum arquivo existente foi alterado). Rodar: `cd servidor && npx vitest run teste/glados-destaque-e2e.test.ts`.
- Cada arquivo de teste cria e apaga o próprio banco `teste_*`; o banco das partidas de verdade **não foi tocado** (3 partidas lá antes e depois). Mesmo assim fiz `./jogo.sh backup` antes: `backups/caso-aberto-2026-12-21-190955.dump`.
- Escala de tempo 0,02 (90 s do destaque viram 1,8 s; acusação 2,4 s; revelação 1,2 s; 120 s de "sem sinal" viram 2,4 s). O teste 11 roda em **tempo real** (escala 1) porque a janela de 12 s não escala.
- Resultado inicial: 11 passavam e 1 falha esperada (o achado G1, preso com `test.fails`). **Atualização (21/12, depois da correção da Cortana): 12 de 12 passam; G1 e G2 estão corrigidos** (ver abaixo).
- Na primeira rodada, a suíte inteira do servidor: 41 de 42 passam; o 1 que caiu é um teste frágil de outro arquivo (G3).

## O que foi conferido

| # | Pedido | Resultado |
|---|---|---|
| 1 | Caso resolvido, 3+ detetives, acusação com prova, promovidos na revelação | ✓ 6 detetives: Ana, Bia e Eva promovidas; Caio (acertou sem prova) e Duda (errou) fora; ordens 3, 4 e 5 vindas do servidor |
| 2 | Janela de 12 s | ✓ em tempo real: lacre a ~9 s e a ~11 s entram; a ~13,5 s não. Lacres simultâneos recebem números diferentes (teste já existente) |
| 3 | Voto secreto e definitivo | ✓ trocar, repetir, votar depois de abster, votar em si, em quem não jogou, mesa 0, 99 ou texto: tudo recusado com erro certo. Nenhuma mensagem de nenhuma tela contém alvo, eleitor ou contagem |
| 4 | Abstenção | ✓ aviso idêntico a voto (só tipo, mesa e número de ordem do aviso); conta para a maioria; não conta como voto no placar |
| 5 | Empate | ✓ 2 a 2 divide; exatamente 2 votos já dispara; 1 voto para cada um e abstenção: ninguém disparou |
| 6 | "Ninguém disparou" | ✓ todos se abstêm, e 1 voto cada com 3 detetives |
| 7 | Fecha 90 s depois da maioria | ✓ 4 de 6 liga o relógio (1,8 s na escala; medi entre 1,4 e 2,3 s). 3 de 6 e 2 de 5 não ligam e nada fecha mesmo esperando o dobro. Voto depois da maioria vale e não reinicia o relógio. Quando todos votam, fecha na hora |
| 8 | Caso guardado no meio da votação | ✓ o voto é aceito com o caso guardado, o relógio de 90 s fica parado, nada fecha. Servidor desligado e religado: votos continuam gravados e definitivos, e depois de "Continuar" fecha em ~1,8 s com o resultado certo |
| 9 | Final parcial sem voto | ✓ só o final "nenhum" é possível hoje (sem a pasta, não há final parcial de verdade): sem fase de destaque, sem mensagem de destaque, voto recusado |
| 10 | Nada de "primeiro" ou contagem antes da hora | ✗ na **promoção**, ver G1. Na votação do destaque: ✓ (a TV só sabe quem registrou; mesas do destaque só aparecem no fim) |
| 11 | Simultaneidade | ✓ dois votos juntos da mesma pessoa: um passa, o outro dá `voto_registrado`. Mesmo `idCliente` reenviado: sem erro. Os 4 últimos votos juntos: uma única fase de destaque no banco, `todos_votaram`, 4 votos |

## Achados

### G1 · Média · A ordem dos lacres aparece nas telas antes da revelação — CORRIGIDO
Confirmado em teste (teste 10 passa sem `.fails`) e no navegador (caso 1: depois do lacre de um jogador a TV segue com "acusando…" para todos).
- **O que acontece:** em `servidor/src/jogo/visao.ts:131` cada mesa leva `acusou` para a TV **e para todos os celulares** assim que lacra, e a TV escreve "acusação lacrada" na plaquinha da mesa (`apps/tv/src/App.tsx:532`). Provado: com 3 detetives, o Caio lacra e a TV e o celular da Ana já recebem `[3]`.
- **Por que importa:** a promoção é "quem registrou primeiro". Quem olha a TV sabe quem foi o primeiro e quando a janela de 12 s abriu, e a regra diz "só a revelação diz quem foi promovido". Reabre a corrida no botão (P3 da minha revisão da promoção) e é o "primeiro" que você pediu para não aparecer.
- **Exemplo:** Ana lacra; a Bia vê "Ana: acusação lacrada" e corre para lacrar dentro de 12 s, sem pensar na prova.
- **Correção simples:** a TV e os outros celulares só recebem `acusou` quando **todos** lacraram (ou nunca; a fase acaba sozinha). Cada celular continua vendo o próprio "Registro feito". Custo: não dá mais para ver na TV quem ainda falta; compensa com um texto sem nomes ("faltam lacres") **sem número**, ou nada.
- **Cobertura:** `test.fails` no teste 10. Quando corrigir, ele passa a falhar e é só tirar o `.fails`.

### G2 · Média · A votação abre com 2 pessoas de verdade — CORRIGIDO
Confirmado em teste: com 4 lacrados e 2 que saem, a votação fecha sem abrir (`destaque` nulo nas telas, `destaque:votar` recusa com `fase_errada`).
- **O que acontece:** o mínimo de 3 é medido com "presente" = com sinal **ou sem sinal há menos de 120 s**. A revelação dura 60 s, então quem saiu até ~1 min antes da revelação ainda conta. No teste, 4 lacram, 2 saem e a votação abre com 4 "votantes"; passada a espera, só 2 estão presentes.
- **Consequência:** com 2 votantes ninguém pode receber 2 votos (ninguém vota em si), então o resultado é "ninguém disparou" **garantido**. A tela de votação aparece, ocupa o grupo e nunca pode dar destaque. A regra diz "mínimo de 3 votando no fim".
- **Correção:** medir o mínimo também quando a espera de "sem sinal" vence (se ficarem menos de 3 presentes sem ninguém ter votado, fechar sem votação, como o caso de menos de 3 na abertura); ou abrir só com 3 **com sinal** agora. Custo no ritmo: nenhum.
- **Menor, mesma raiz:** a lista de quem vota na TV não se atualiza quando a espera vence (continuou mostrando 4 mesas até o próximo evento). Leve.
- Cobertura: teste 6, segunda metade (hoje só imprime e confirma que o jogo não trava: fecha com os 2 votos).

### G3 · Leve · Teste frágil fora do meu escopo
`servidor/teste/capitulos.test.ts:126` exige que um id sorteado do delegado **não contenha** "D0". Falhou na minha rodada completa (`r-ONttAWD0BoQx`). Chance estimada de ~0,3% por execução. Sugestão ao dono do arquivo: trocar por uma checagem do formato do id ou fixar o sorteio. Não toquei.

### Observações (não são defeito)
- **Continuar um caso depois de reiniciar sempre guarda:** mesmo com queda de 0,4 s, a TV nova abre com o caso "guardado" e o grupo precisa votar "Continuar" (2 de 3 ou mais da metade com sinal, mínimo de 2). É o que a regra manda; só aviso que vira um toque extra depois de qualquer reinício do Mac.
- **Quem não jogou nada vota e conta para a maioria e para o "todos votaram"**, mas não recebe voto. Está conforme a regra; pode atrasar o fechamento até os 90 s, como no teste 1 (a Fe não votou e o relógio fechou).
- **O destaque aceita voto de quem está com a partida guardada** (decisão do servidor, `tempo-real.ts:358`): ok, e o relógio de 90 s só anda depois de continuar.

## Não testado

- Telas no navegador (TV e celular): nada foi renderizado. Li o código de `Revelacao.tsx` e `Registro.tsx` e não vi contagem nem "primeiro" no destaque, mas texto de tela não foi executado.
- Aparelhos reais, Wi-Fi caindo no meio do voto, vozes e imagens.
- Final parcial verdadeiro (`so_culpado` e `so_inocentado`): depende da pasta de revisão, fora do servidor por enquanto.
- Janela de 12 s com Wi-Fi lento (a hora que vale é a do servidor, mas não medi atraso de rede real).
- Partida de 7 a 8 detetives com tempo real (os testes usam até 6).
