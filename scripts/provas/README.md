# Provas do repouso e do PSV

Scripts para comparar o motor consigo próprio em milhares de escalas geradas. Não fazem parte do `npm test`: correm-se
à mão, a partir da raiz do projeto, antes e depois de mexer em `data/today.js` ou `ftl/index.js`.

| Script | O que prova | Como correr |
|---|---|---|
| `escalas-aleatorias.js views` | Início, Simulação e Estatísticas dão o mesmo veredicto do repouso | `node scripts/provas/escalas-aleatorias.js views 1,2,3,4 1000` |
| `escalas-aleatorias.js until` | um voo posto à hora do "Repouso até" dá "Sim"; um minuto antes da ponta de baixo nunca dá | `node scripts/provas/escalas-aleatorias.js until 1,2,3 600` |
| `escalas-aleatorias.js mono` | mais repouso nunca piora o veredicto (lista as classes em que piora) | `node scripts/provas/escalas-aleatorias.js mono 1,2,3 400` |
| `assistencia-grelha.js` | a regra da assistência antes do voo (durante → certa; do fim até ao repouso mínimo → duas leituras; depois → nada), no mesmo dia e na véspera; e o voo calculado sozinho igual ao registo do dia | `node scripts/provas/assistencia-grelha.js` |
| `uma-entrada.js` | a mesma assistência numa entrada só e partida em várias (contíguas, sobrepostas, duplicadas, uma dentro da outra, por outra ordem, cortada à meia-noite) dá o mesmo: o PSV do dia e do voo sozinho, o ORO.FTL.210 por dia local, o repouso, as Estatísticas e o "Repouso até" | `node scripts/provas/uma-entrada.js 1,2,3 500` (um 3.º argumento = quantos exemplos; um 4.º qualquer mostra as duas escalas) |
| `contra-commit.js` | o repouso do código atual contra o de outro commit, por classe de diferença | ver abaixo |
| `codigos-leituras.js` | com códigos que a app não conhece: o que a app dá por certo no repouso (antes, depois e o "Repouso até") sai igual quando cada código é lido como nada, serviço em terra ou voo | `node scripts/provas/codigos-leituras.js 7,11 300 3 exact` (ver abaixo) |
| `meses-leituras.js` | com códigos que a app não conhece: o aviso dos "2 dias locais duas vezes por mês" (ORO.FTL.235(d)) de cada mês é o que as leituras dos códigos dão — nem a mais, nem a menos, com a certeza, o motivo, os números e os códigos certos | `node scripts/provas/meses-leituras.js 7 400` (ver abaixo) |

Os argumentos de `escalas-aleatorias.js` são: o modo, as sementes (separadas por vírgulas), o número de escalas por
semente, quantos exemplos mostrar e, opcionalmente, um texto para filtrar os exemplos.

## Comparar com outro commit

Tira-se uma cópia do motor desse commit para uma pasta fora do repositório e aponta-se para ela:

```sh
mkdir -p /tmp/base && git archive 3c217a5 data ftl ae | tar -x -C /tmp/base
NODE_PATH="$PWD/node_modules" MAIN=/tmp/base node scripts/provas/contra-commit.js plain 1,2,3 1200
```

Modos: `plain` (sem longo curso nem assistência em casa), `lh` (com longo curso, sem assistência em casa), `all` (tudo).
Um quarto argumento qualquer mostra um exemplo de cada classe.

## A série de assistências (2026-11-12)

A assistência antes de um voo lê-se num só sítio, `ftl/standbySeries.js`; o PSV (`ftl/index.js`) e o repouso
(`data/today.js`) leem dele. A prova que guarda essa regra é `uma-entrada.js`: tem de dar **0 diferenças**. No gerador só
um voo começa durante uma assistência (a chamada); serviços diferentes com as horas sobrepostas são outro assunto.

## Os códigos que a app não conhece, leitura a leitura (2026-12-25)

`codigos-leituras.js` gera escalas com dois a quatro códigos postos junto dos serviços e lê cada código, por si, como nada, um
serviço em terra ou um voo (`ftl/unknownCodes.js`, `unknownReadings`). A escala assim conhecida passa pelas mesmas contas, e
compara-se com o que a app disse sem saber o que os códigos eram. Classes: `certoFalso` (a app disse "Sim" e uma leitura dá
"Não" ou incerto), `curtoFalso` (disse "Não" e uma leitura dá "Sim"), `ateBaixo` e `ateCima` (a hora de uma leitura cai fora do
intervalo do "Repouso até"). O prefixo diz se a falha já existe com um código sozinho (`um:`) ou só com vários (`varios:`).

Argumentos: as sementes, o número de escalas por semente, quantos exemplos por classe, as opções (`exact` = só códigos com as
duas horas; `flights` = só voos; `max2`, `max3` = códigos por escala) e, com um 5.º argumento qualquer, as escalas dos exemplos
por extenso. **Ainda não dá zero:** o que encontra está em `docs/decisoes.md` ("O repouso mínimo com dois ou mais códigos").
Uma correção tem de baixar os números sem fazer aparecer uma classe nova. O irmão pequeno, que só confere que juntar um código
nunca tira uma dúvida, corre dentro de `npm run test:unknown` (secção 13 de `scripts/unknown-codes.test.js`) e dá zero.

Para comparar com o motor de outra versão, copia `data/`, `ftl/` e `ae/` dessa versão para uma pasta fora do projeto e corre
com `ROOT=<essa pasta> PROJ=<a raiz> NODE_PATH=<a raiz>/node_modules`. A 2026-12-25, antes e depois das correções da
revisão: 27 escalas com falha em 510 (`7,11,23 170 2 exact`) e 28 em 300 (`7,11 150 1`), as mesmas classes.

`meses-leituras.js` faz o mesmo para a recuperação de 2 dias locais: escalas de 66 a 81 dias com folgas de 1 a 36 dias,
assistências em casa e 1 a 3 códigos (em dias de folga, em dias de serviço, antes e depois da escala). Compara, mês a mês, o
aviso que a app dá com os avisos de todas as leituras. Classes: `A MAIS`, `PERDIDO`, `CERTEZA/NÚMEROS`, `DECIDE SEM NOME` (um
código muda o veredicto e a dúvida não o nomeia) e `NOMEADO SEM DECIDIR` (a dúvida nomeia um código que não a muda). A
2026-12-25, com as sementes 7, 11 e 23 e 400 escalas cada, só a última classe aparece (32, 20 e 20 vezes): é a menor, e está
anotada em `docs/decisoes.md` ("Os 2 dias locais duas vezes por mês: as duas contas").

## O que estes scripts não são

Não têm respostas certas escritas: comparam o motor com ele próprio. Um resultado "0 diferenças" quer dizer que duas
vistas concordam, não que o número está de acordo com a lei. Para isso servem os testes golden
(`scripts/ftl-golden.test.js`) e a revisão independente.

`h.js` é só o carregador (transpila os módulos e dá ajudas para escrever serviços: `F` voo, `G` outro serviço, `sbD`
assistência em casa). Lê `ROOT` (de onde carrega o código; por omissão a raiz) e `PROJ` (onde está o `node_modules`).
