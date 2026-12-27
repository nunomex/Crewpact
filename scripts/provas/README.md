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
| `codigos-leituras.js` | com códigos que a app não conhece: o que a app dá por certo no repouso (antes, depois e o "Repouso até") sai igual quando cada código é lido como nada, serviço em terra ou voo | `node scripts/provas/codigos-leituras.js 7,11,23,31,47,59,101 170 3 exact` (tem de dar 0; ver abaixo) |
| `meses-leituras.js` | com códigos que a app não conhece: o aviso dos "2 dias locais duas vezes por mês" (ORO.FTL.235(d)) de cada mês é o que as leituras dos códigos dão — nem a mais, nem a menos, com a certeza, o motivo, os números e os códigos certos | `node scripts/provas/meses-leituras.js 7 400` (ver abaixo) |
| `sitio-a-meio-do-voo.js` | um serviço em terra que começa a meio de um voo, ou à mesma hora dele, fica onde o voo o deixa: dá o mesmo que a começar aos calços (o repouso antes do voo seguinte, o "Repouso até", o motor do dia), e um serviço em terra inteiro dentro do voo não muda o sítio | `node scripts/provas/sitio-a-meio-do-voo.js 1,2,3,4 500` (a 2.ª e a 3.ª linhas têm de dar 0 diferenças; ver abaixo) |
| `assistencia-de-vespera.js` | uma assistência em casa que passa a meia-noite, com um serviço em terra a começar durante ela no dia seguinte, dá o mesmo que a mesma escala empurrada para caber num só dia | `node scripts/provas/assistencia-de-vespera.js 1,2,3,4 500` (tem de dar 0 diferenças) |
| `dentro-de-outro.js` | um escritório, uma formação ou uma assistência sem rota que começa e acaba dentro de outro serviço não muda nada: a escala dá o mesmo que sem ele (os veredictos do repouso, o repouso antes e depois de cada serviço, o "Repouso até", e o registo do dia) | `node scripts/provas/dentro-de-outro.js 1,2,3 600` (tem de dar 0 diferenças nas duas linhas) |
| `ordem-na-escala.js` | a ordem em que os serviços de um dia vêm escritos não muda nada: a mesma escala como veio, com os serviços de cada dia ao contrário e baralhados dá as mesmas respostas (os pares do repouso, o repouso antes e depois de cada serviço, o "Repouso até" e o registo do dia); o gerador faz muitos serviços a começar à mesma hora, e no modo `largo` também dois serviços com sítio no mesmo empate, serviços sem hora de fim, assistências iguais e o mesmo voo escrito duas vezes | `node scripts/provas/ordem-na-escala.js 1,2,3 600` e `… 1,2,3 600 3 largo` (têm de dar 0 nas três linhas) |
| `relogio-do-sitio.js` | o relógio em que a escala está escrita não muda nada: a mesma escala com cada hora no relógio do seu aeroporto e com todas no do telemóvel (e a hora universal nas pernas) dá as mesmas respostas (o repouso antes e depois de cada serviço, o que falta a seguir, o "Repouso até" e o registo do dia: as horas de serviço, o PSV e o máximo dele) | `node scripts/provas/relogio-do-sitio.js 1,2,3 400`, e com `3 codigos` e `3 inverno` (têm de dar 0); com `3 faltas` ficam poucas, só em respostas incertas (ver abaixo) |
| `meia-noite.js` | a meia-noite não muda o repouso: a mesma escala, deslocada de 3 em 3 horas, com serviços em terra a menos de 3 h do serviço anterior, dá o mesmo repouso e o mesmo mínimo antes de cada voo | `node scripts/provas/meia-noite.js 1,2,3 200` (contra outro motor: `ROOT=<cópia> PROJ="$PWD" NODE_PATH="$PWD/node_modules"`; a 2026-12-27: 0 diferenças, 475 em 2520 no motor de antes) |
| `soma-dos-periodos.js` | as horas de serviço dos limites de 7, 14 e 28 dias (ORO.FTL.210) são as de uma linha do tempo pintada ao minuto, sem usar o motor: o total, cada dia local e a mesma escala por outra ordem; o período que os limites somam é o que o repouso mede; e, com um código por conhecer, o certo não muda e o possível é o da maior das leituras (voo, posicionamento, escritório, formação) | `node scripts/provas/soma-dos-periodos.js 1,2,3 300` (tem de dar 0 em tudo, menos no "acima", que é uma dúvida a mais de poucos minutos) |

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

## Serviços por cima uns dos outros (2026-12-26)

Dois erros antigos, sem códigos nenhuns, corrigidos com o teste primeiro (`ftl-golden`, "começa a meio do voo" e
"negativo: …"), e um terceiro que a revisão independente mostrou por trás deles ("um serviço em terra inteiro dentro de
outro serviço não muda nada"). Cada um com a sua prova:

- `sitio-a-meio-do-voo.js` — o sítio de um serviço em terra sem rota é o da última chegada até ao início dele, **ou a de um voo
  que já ia a meio** (começou antes dele ou à mesma hora). Três linhas: a meio do voo contra os calços (as poucas diferenças
  que ficam são de uma assistência em casa cuja duração muda ao mexer-lhe no início), um escritório ou uma formação a começar
  à mesma hora do voo (0 diferenças; uma assistência à mesma hora do voo não se compara: o voo é a chamada dela) e inteiro
  dentro do voo contra sem ele (0 diferenças).
- `assistencia-de-vespera.js` — um serviço que não é PSV (escritório, formação, posicionamento) a começar durante uma
  assistência em casa de outro dia é a chamada dela: fica no mesmo bloco, como já ficava no mesmo dia, e o repouso entre os
  dois deixa de sair negativo (CS FTL.1.225(b)(5); ORO.FTL.105(21)).

- `dentro-de-outro.js` — o período de serviço só acaba quando o tripulante fica "free of all duties" (ORO.FTL.105(11)): um
  serviço em terra sem rota inteiro dentro de outro serviço sai das contas (o repouso e o registo do dia), e o repouso a seguir
  conta do fim do serviço que acaba MAIS TARDE, venham por que ordem vierem na escala. A regra está escrita outra vez por fora
  do motor e compara-se a escala com e sem esse serviço. Dentro de uma assistência no aeroporto só conta o que acaba até ao voo
  atribuído durante ela: a assistência acaba quando esse voo se apresenta (CS FTL.1.225(a)(2); EASA, FAQ 47630).

A 2026-12-26, com o motor final destas correções: 1875 de 1878, 59 de 59 e 1812 de 1812 na primeira (638, 0 e 825 no motor de
antes); 1703 de 1703 na segunda, com 297 postas de parte (0 iguais antes); 0 diferenças em 1391 escalas e em 1334 dias na
terceira (1205 e 1344 antes). As provas antigas (`views`, `until`, `mono`, `uma-entrada`, `assistencia-grelha`,
`codigos-leituras`, `meses-leituras`) dão o mesmo que davam, e o `contra-commit` contra o `179d585` dá 0 diferenças em escalas
sem sobreposições (62 010 veredictos, com `1,2,3 1200` nos três modos).

Duas destas provas apanharam erros das próprias correções, já corrigidos: o `sitio-a-meio-do-voo.js` (um voo sem hora de
apresentação com o escritório a começar exatamente aos calços de saída: 20 diferentes em vez de 3) e o `uma-entrada.js` (a
assistência no aeroporto escrita em várias entradas dava outras horas de serviço: 1 diferença em 1485). Se uma delas voltar a
dar mais do que estes números, a regra nova está a falhar num caso.

A 2.ª revisão independente deixou geradores com oráculo próprio fora do repositório (escalas com serviços por cima uns dos
outros, comparadas com o motor gravado). Com o motor final já não mostram nenhum "Não" que passe a "Sim"; o que ainda marcam
é sempre "a escala dá o mesmo que sem o serviço de dentro". O que ficou por corrigir está em `docs/decisoes.md` ("Fica
anotado").

O que fica como estava, de propósito, está em `docs/decisoes.md` ("Os dois erros do repouso sem códigos" → "Fica anotado").

## A ordem na escala (2026-12-27)

O calendário não promete ordem nenhuma dentro de um dia, e a lei não a tem. Dois serviços a começar à mesma hora davam
respostas diferentes conforme a ordem em que vinham escritos (`duties[dia]` e o seu `extra`), e as vistas da mesma escala
desmentiam-se: assistência em casa das 12:30 às 21:15 e escritório das 12:30 às 17:15, voo às 07:15 — "Não, 10 h" no par e
"Sim, 14 h" na folha do escritório, ou ao contrário.

- `ordem-na-escala.js` — cada escala corre por três ordens de escrita e compara-se a app com ela própria. As diferenças saem
  em três linhas: com uma assistência no empate, com o empate só entre outros serviços, e sem empate. Têm de dar 0 as três,
  no modo de base e no `largo`.

A regra (golden `ftl-golden`, secção 13): o serviço que se apresenta à hora a que a assistência começa é a chamada dela, como
o que se apresenta um minuto depois (CS FTL.1.225(b)(5); no aeroporto, (a)(2)) — o empate dá o mesmo que o caso sem empate. O
que as horas não ordenam, ordena-o a chave de `ftl/utils/tie.js` (o que o serviço é), a mesma no motor do dia, na linha do
repouso e no sítio. No registo do dia cada serviço mede-se contra o que acaba mais tarde até aí (`lineOf`), e não contra o
vizinho da lista.

A 2026-12-27, com o motor final: 0 diferenças em 1800 escalas no modo de base e em 1800 no largo. Com o motor do commit
`4aa8649`, o repouso mudava com a ordem em 545 e em 1224 delas, e o registo do dia em 663 e em 1223. As outras provas dão o mesmo
que davam (os números estão na secção de cima), o `contra-commit` contra o `4aa8649` dá 0 diferenças nos três modos (62 010
veredictos), e o gerador largo dos códigos tem 43 escalas com falha (54 com o `4aa8649`), nenhuma nova.

## O relógio do sítio (2026-12-27)

A escala escreve cada hora no relógio do aeroporto onde ela acontece; quando o calendário só dá instantes, a app escreve-as todas
no do telemóvel, com a hora universal ao lado (`offZ`/`onZ`). A lei mede tempo que passou (ORO.FTL.105(11) e (12), ORO.FTL.235),
por isso a mesma escala escrita das duas maneiras tem de dar as mesmas respostas. Não dava: o "serviço precedente" do repouso
media-se pelos números, e um serviço que acaba noutro fuso contava a mais ou a menos (Genebra 08:00 → Lisboa 19:45, livre às
19:45, são 12 h 45 e não 11 h 45).

- `relogio-do-sitio.js` — o gerador faz a escala em instantes, com o tripulante sempre num sítio, e escreve-a das duas maneiras. Saltam-se
  as escalas em que um serviço muda de dia entre os dois relógios (a regra do mesmo dia é outra pergunta) e as que têm um serviço de 20 h
  ou mais (não existem, e a hora de fim, que não traz a data, lia-se no dia errado).

A regra (golden `ftl-golden`, "fuso: …" e "intervalo: …"): cada voo com as horas das pernas diz em que relógio começa e em que relógio acaba
(`ftl/index.js`, `dutyClock`); quem não o diz fica com o do voo mais perto no tempo (`ftl/utils/placeClock.js`).

Números de 2026-12-27 (motor na versão 25): 1128 escalas no verão, 705 no inverno e 444 com códigos, 0 diferenças em 68 674 respostas; com o motor
de `6d79c78` diferem 917, 579 e 355 dessas escalas. Com `faltas` (sementes 1,2,3 × 100): 0 escalas no verão, 1 no inverno e 7 com códigos também — todas
em respostas incertas numa das escritas, pelo menos; são um repouso medido através de um voo sem apresentação entre dois fusos, um voo sem hora de fim de
que não se sabe em que relógio está escrito, e um código por conhecer ao pé deles.

## Os códigos que a app não conhece, leitura a leitura (2026-12-25)

`codigos-leituras.js` gera escalas com dois a quatro códigos postos junto dos serviços e lê cada código, por si, como nada, um
serviço em terra ou um voo (`ftl/unknownCodes.js`, `unknownReadings`). A escala assim conhecida passa pelas mesmas contas, e
compara-se com o que a app disse sem saber o que os códigos eram. Classes: `certoFalso` (a app disse "Sim" e uma leitura dá
"Não" ou incerto), `curtoFalso` (disse "Não" e uma leitura dá "Sim"), `ateBaixo` e `ateCima` (a hora de uma leitura cai fora do
intervalo do "Repouso até"). O prefixo diz se a falha já existe com um código sozinho (`um:`) ou só com vários (`varios:`).

Argumentos: as sementes, o número de escalas por semente, quantos exemplos por classe, as opções (`exact` = só códigos com as
duas horas; `flights` = só voos; `max2`, `max3` = códigos por escala; `largo:sb`, `largo:ground`, `largo:mix` = o gerador
largo, abaixo) e, com um 5.º argumento qualquer, as escalas dos exemplos por extenso. O irmão pequeno, que só confere que
juntar um código nunca tira uma dúvida, corre dentro de `npm run test:unknown` (secção 13 de `scripts/unknown-codes.test.js`)
e dá zero.

**O que dá, a 2026-12-25 (fim do dia):**

- Códigos com as duas horas, gerador normal: **0 falhas** em 1190 escalas (`7,11,23,31,47,59,101 170 3 exact`). Eram 27 escalas
  com falha em 510. Tem de continuar em zero.
- Códigos sem horas (`7,11 150 1`) e o gerador largo: **ainda não dão zero.** O que encontram está em `docs/decisoes.md` ("O que
  o conferidor do repouso ainda encontrava: as 27 escalas" → "Ficou anotado"). Uma correção tem de baixar os números sem trazer
  uma falha que o motor anterior não tinha.

**O gerador largo** (`largo:sb` com mais assistências em casa, `largo:ground` com mais serviços em terra, `largo:mix`) vem da
revisão independente de 2026-12-25: 3 a 5 serviços com horas ao acaso, dois serviços no mesmo dia em 30 % dos dias (o segundo
pegado ao primeiro ou até 11 h depois), assistências a qualquer hora e a passar a meia-noite, e um ou dois códigos com as duas
horas postos durante, depois ou antes de um serviço. Faz também escalas que não podem existir (serviços com as horas
sobrepostas): muitas das falhas que mostra são dessas, ou do próprio conferidor (numa leitura os blocos juntam-se de outra
maneira e o "Repouso até" de um dia passa a ser o de outro). Serve para comparar dois motores: as falhas de agora têm de
existir todas no motor anterior.

Para comparar com o motor de outra versão, copia `data/`, `ftl/` e `ae/` dessa versão para uma pasta fora do projeto e corre
com `ROOT=<essa pasta> PROJ=<a raiz> NODE_PATH=<a raiz>/node_modules`. A 2026-12-25, com as sementes 1, 2 e 3, 300 escalas
cada, nos três modos do gerador largo (2700 escalas): 72 escalas com falha agora, 558 com o motor do commit `1394f22`, e
nenhuma falha nova. A 2026-12-26 (as regras R22 a R32): 58 escalas com falha, 72 com o motor do commit `090c614`, e nenhuma
falha nova; o gerador normal continua em zero. Três das 58 (sb3 escala 43, mix3 escalas 82 e 190) não são da app: um código
lido como serviço em terra que começa durante um voo fica, no motor, no sítio de antes do voo — está anotado em
`docs/decisoes.md` ("um serviço em terra que começa DURANTE um voo"). A 2026-12-26 (os dois erros do repouso sem códigos): 54 escalas
com falha, 58 com o motor do commit `179d585`; 7 deixaram de falhar e 3 são novas (`ground` 1/15, `sb` 1/170, `mix` 1/219) — nas
três a resposta da app é igual à do motor gravado e o que mudou foi a leitura com que se compara (explicadas em
`docs/decisoes.md`, "Fica anotado"). Uma 4.ª (`mix` 1/270) era um erro das correções, já corrigido (golden, secção 12).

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
