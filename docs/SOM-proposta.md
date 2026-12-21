# Trilha e efeitos: proposta

Proposta do Sonic, 21/12/2026, para o clima visual "Plantão da madrugada" escolhido pelo Afonso: uma delegacia numa metrópole noturna, noir e opressiva, com chuva forte e névoa, nos dias de hoje. **Nada foi gerado e nenhum crédito foi gasto.** A voz do Delegado Chefe está em `docs/VOZ-DELEGADO-proposta.md`.

**Em uma frase:** a chuva e a cidade ao longe tocam o tempo todo na TV, a trilha fica baixa e sem melodia marcante para não brigar com as falas, e os celulares só fazem sons curtos e discretos; o pacote completo custa cerca de 13.500 créditos numa tomada e serve para todos os casos.

## 1. Como o som se organiza

```mermaid
flowchart TB
  TV["TV (som principal)"] --> A["Ambiente em loop: chuva, cidade, delegacia"]
  TV --> M["Trilha baixa, muda por fase"]
  TV --> V["Vozes: narrador, delegado, suspeitos"]
  TV --> E["Efeitos de evento: pista nova, rodada, acusação"]
  CEL["Celulares (até 8 na sala)"] --> C["Só sons curtos e baixos: mensagem, compartilhar, voto"]
  V -. "quando alguém fala" .-> M
  V -. "quando alguém fala" .-> A
```

- **Fala manda.** Quando alguém fala, a trilha abaixa uns 8 dB e o ambiente uns 4 dB.
- **Volume:** falas em cerca de −16 LUFS (medida de volume percebido), trilha uns 10 dB abaixo, ambiente uns 14 dB abaixo, pico máximo de −1 dB.
- **Celulares:** nada de trilha nem de ambiente, porque 8 aparelhos tocando a mesma chuva com atraso viram eco. Os sons são curtos, baixos e podem ser desligados (com vibração no lugar).
- **Tudo original.** Os pedidos à ElevenLabs descrevem o som, nunca citam filme, herói, compositor ou trilha conhecida.
- **Compra única.** Ao contrário das falas, trilha e efeitos servem para todos os casos.

## 2. Ambiente (efeitos sonoros em loop, só na TV)

Custo dos efeitos: **40 créditos por segundo**, quando a duração é informada. Máximo de 30 s por geração. Existe a opção `loop`, para o som emendar sem corte.

| # | Som | Duração | Loop? | Créditos |
|---|---|---|---|---|
| A1 | Chuva forte batendo numa janela grande da delegacia, com calha escorrendo | 30 s | Sim | 1.200 |
| A2 | Cidade grande ao longe de madrugada: trânsito distante, pneu no asfalto molhado, uma buzina rara | 30 s | Sim | 1.200 |
| A3 | Sala da delegacia: lâmpada fluorescente zumbindo, ventilador de teto, ar parado | 20 s | Sim | 800 |
| A4 | Sirene distante passando e sumindo (toca de 1 a 3 minutos, em intervalos aleatórios) | 10 s | Não | 400 |
| A5 | Trovão distante, 2 variações (toca de vez em quando) | 6 s cada | Não | 480 |
| A6 | Chiado curto de rádio da polícia, sem fala reconhecível | 3 s | Não | 120 |
| | **Subtotal** | | | **4.200** |

## 3. Efeitos de evento

| # | Som | Onde | Duração | Loop? | Créditos |
|---|---|---|---|---|---|
| E1 | Pista nova: pasta de papel caindo na mesa | TV | 1,5 s | Não | 60 |
| E2 | Pista presa no mural: percevejo entrando na cortiça | TV | 1 s | Não | 40 |
| E3 | Ligação no mural: barbante esticado | TV | 1 s | Não | 40 |
| E4 | Delegado entra e sai do quadro: estalo de rádio abrindo e fechando | TV | 1 s + 0,7 s | Não | 80 |
| E5 | Começo de rodada: porta de metal pesada batendo, eco de corredor | TV | 2,5 s | Não | 100 |
| E6 | Último minuto: tique-taque grave de relógio de parede | TV | 10 s | Sim | 400 |
| E7 | Aviso "faltam 5 minutos": batida grave e seca | TV | 2 s | Não | 80 |
| E8 | Fim da rodada: batida grave com chuva aumentando | TV | 3 s | Não | 120 |
| E9 | Acusação: grade de cela fechando | TV | 2,5 s | Não | 100 |
| E10 | Revelação: trovão perto, impacto grave | TV | 4 s | Não | 160 |
| E11 | Mensagem nova no aplicativo "Papo" | Celular | 0,5 s | Não | 20 |
| E12 | Botão "Compartilhar" | Celular | 0,5 s | Não | 20 |
| E13 | Voto confirmado | Celular | 0,8 s | Não | 32 |
| | **Subtotal** | | | | **1.252** |

O chiado dos áudios de mensagem (para soar como gravação de celular) é feito aqui no computador, com filtro, sem gastar crédito.

## 4. Trilha (Eleven Music, só instrumental)

Custo da música: **cerca de 900 créditos por minuto** (dado da página de preços, "varia por plano"). Duração de 3 s a 10 min por geração. O modo `force_instrumental` garante música sem voz. **A ElevenLabs não oferece loop na música:** eu edito o arquivo para emendar o fim no começo.

Estilo comum a todas: piano grave e espaçado, contrabaixo tocado com arco, cordas baixas, sintetizador escuro de fundo, pulso lento. Pouca melodia, para não competir com as falas.

| # | Faixa | Quando toca | Duração | Loop? | Créditos |
|---|---|---|---|---|---|
| M1 | Tema de abertura | Tela inicial e apresentação do caso | 90 s | Sim (editado) | 1.350 |
| M2 | Investigação, versão calma | Rodadas 1 e 2 | 2 min | Sim (editado) | 1.800 |
| M3 | Investigação, versão tensa | Rodada 3 (interrogatórios) | 2 min | Sim (editado) | 1.800 |
| M4 | Último minuto | Último minuto de cada rodada, com E6 | 60 s | Sim (editado) | 900 |
| M5 | Acusação | Votação | 60 s | Sim (editado) | 900 |
| M6 | Revelação | Final contado pelo narrador | 90 s | Não | 1.350 |
| | **Subtotal** | | **9 min** | | **8.100** |

## 5. Custo total e saldo

| Bloco | Uma tomada | Com 2 tentativas por som |
|---|---|---|
| Ambiente (A1 a A6) | 4.200 | 8.400 |
| Efeitos de evento (E1 a E13) | 1.252 | 2.504 |
| Trilha (M1 a M6) | 8.100 | 16.200 |
| **Total** | **cerca de 13.550** | **cerca de 27.100** |

```chart
type: bar
title: Trilha e efeitos comparados ao saldo
unit: créditos
item,Créditos
Pacote numa tomada,13550
Pacote com 2 tentativas,27100
Saldo livre hoje,28295
```

- **Saldo hoje:** 28.295 créditos livres no plano Starter (30.000 por mês), que voltam a 30.000 em 14/01/2027, às 18h03. O saldo é dividido com o OnlyChurch.
- O pacote com 2 tentativas quase esvazia o mês, sem sobrar para as vozes. **Proposta:** fazer em 2 meses. Primeiro a amostra e o ambiente; depois a trilha.
- **Limite de música no Starter:** 17 minutos de geração por mês. A trilha tem 9 minutos; com 2 tentativas, vira 18. Também por isso, a trilha deve ser dividida em 2 meses.

## 6. Ponto de atenção: licença da música

Os termos do Eleven Music ([music-terms](https://elevenlabs.io/music-terms), Anexo A) dizem, para todos os planos menos o Enterprise: uso comercial permitido "except film, TV, radio, and Studio Games". No Starter e no Creator, o uso também aparece como "individual use only".

- Não está claro se um jogo de festa como o Caso Aberto conta como "Studio Game". **Isso precisa ser conferido pelo Afonso antes de gerar a trilha.** Não sou advogado e não vou decidir isso sozinho.
- **Plano B, se a música não puder ser usada:** fazer a trilha como camadas de som ambiente (texturas graves e pulsos) com a ferramenta de efeitos sonoros, em loops de 30 s, a 1.200 créditos cada. Também vale conferir os termos dos efeitos sonoros para jogos.
- Plano C: trilha de um banco de músicas livres de direitos, ou de um compositor contratado.

## 7. Amostra para o Afonso aprovar (ainda não gerada)

| Amostra | Duração | Créditos |
|---|---|---|
| A1 Chuva forte na janela, em loop | 15 s | 600 |
| A4 Sirene distante | 8 s | 320 |
| M2 Investigação calma (só depois de resolver a licença da seção 6) | 45 s | cerca de 680 |
| **Total** | | **cerca de 1.600** (6% do saldo livre) |

A amostra toca junto com a amostra de voz do delegado. Assim o Afonso ouve a voz já dentro do clima.

## 8. Fontes

- [Efeitos sonoros: duração, loop e custo](https://elevenlabs.io/docs/overview/capabilities/sound-effects)
- [Referência da API de efeitos](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert). O modelo `eleven_text_to_sound_v2` será desligado em 1º/03/2027; usar o `eleven_text_to_sound_v3`.
- [Eleven Music: modelos e duração](https://elevenlabs.io/docs/overview/capabilities/music). Usar o `music_v2_5`; o `music_v1` será desligado em 31/01/2027.
- [Preços](https://elevenlabs.io/pricing) e [preços da API](https://elevenlabs.io/pricing/api)
- [Termos do Eleven Music](https://elevenlabs.io/music-terms)
- O saldo e o plano foram consultados na API da conta em 21/12/2026.
