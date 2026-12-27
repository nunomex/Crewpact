# CrewPact — Decisões e pendências

Ficheiro vivo. Cada sessão acaba a atualizá-lo (regra 3 do método). As entradas mais recentes em cima.
A história anterior a novembro de 2026 vive na memória do Claude e nos docs de `docs/`; aqui fica o
ponto de situação consolidado a partir de 2 de novembro de 2026.

---

## O QUE FALTA (ler isto primeiro · lista única · atualizada 2026-12-27)

**ONDE FICÁMOS (2026-12-27: a soma das horas de serviço nos limites de 7, 14 e 28 dias; em Opus 5.6):** corrigido o ponto 1 do "Fica anotado" do bloco de
baixo (o Nuno: "sim"). **Gravado e enviado a 2026-12-27 (o Nuno: "sim").** Tudo com o teste primeiro (`ftl-golden`: 1355 → 1404 asserções, "soma: …"; `test:unknown`: 635 → 654, parte 12;
`test:record`: 157 → 168; `test:prova`: 41 → 49). O motor do dia passa à versão 26: os dias guardados recalculam-se sozinhos.
As 53 suites, as provas completas e a exportação para iOS passaram com o código final. No iPhone há um ponto novo, o 6.21 do guião (as frases novas em duas folhas da lei).
- **O erro.** O ORO.FTL.210(a) soma PERÍODOS de serviço, e um período só termina quando o tripulante "é libertado de todas as tarefas" (ORO.FTL.105(11)). A app somava
  as horas de cada serviço: voo 13:30–23:25 e posicionamento 00:10–03:15 davam 13 h, e são 13 h 45; um escritório por cima do fim do voo da véspera contava duas vezes
  (voo 19:00–04:30 e escritório 03:30–06:30: 12 h 30 em vez de 11 h 30).
- **A REGRA, uma só (`ftl/index.js`, `settleDay`), no mesmo dia e através da meia-noite:** cada minuto conta uma vez; menos de 3 h entre dois serviços contam (`GROUND_BREAK_MIN`, a
  mesma CONVENÇÃO do repouso); a assistência em casa não segura o período e, dentro dele, já está contada. O que passa de um dia para o outro fica na entrada do primeiro, com as horas depois
  da meia-noite à parte: cada dia local tem as suas (ORO.FTL.105(15)). Também no mesmo dia: escritório 08:00–10:00 e formação 12:00–14:00 são 6 h (eram 4 h).
- **A CONVENÇÃO DIZ-SE.** As folhas "Limites acumulados" e "Repouso mínimo" (`data/prova.js`) dizem agora que a lei não dá o número e que a app conta as esperas de menos de 3 horas, e que no dia de um voo contam também as mais longas, até ao repouso mínimo. Uma
  semana pode "exceder" só por essas esperas (59 h 30 e 45 min de espera): mantém-se, pela regra 2 do projeto (na convenção, o lado conservador) e por ser a mesma resposta do repouso.
- **O POSSÍVEL (os "incerto") segue a mesma regra** (`ftl/unknownCodes.js`, `unknownDayMax`): um código por conhecer pode juntar as esperas à volta dele. Era o lado perigoso: 57 h 55 certas e um código
  à 00:30, 1 h 05 depois do voo, diziam "dentro" e podem ser 60 h 30. E o que já conta sem ele deixou de se somar outra vez (um código na espera entre dois serviços dava um "incerto" falso).
  Um voo sem apresentação conta, no máximo, desde as 00:00 uma vez só (escritório 08–10 e voo com calços às 11: até 15 h, não 17 h).
- **NA MESMA VOLTA:** nas noites da mudança da hora conta o tempo que passou (21:00–04:00 em outubro são 8 h; voo de dia e posicionamento 18:20–03:05: 18 h 35 em outubro e 16 h 35 em março); a assistência declarada à mão na Simulação e a que vai até à apresentação
  não se somam por cima da espera; a assistência no aeroporto em duas entradas, depois de uma formação, já não ganha 30 min de pós-voo (dizia 12 h 30 onde são 12 h, e podia "exceder").
- **O PAPEL QUE SE IMPRIME (`data/ftlRecord.js`, `doneLog`)** só junta a espera quando o segundo serviço acaba, e não perde a dúvida dos códigos nos dias que refaz
  (também a de um código que cai na espera antes de um voo que ainda decorre: escritório 08–11, código 11:30–13:30 e voo às 14:00, pedido às 15:00, são 3 h, até 5 h 30).
- **PROVAS.** Nova: `scripts/provas/soma-dos-periodos.js`. Mais de 3000 escalas contra uma linha do tempo pintada ao minuto, sem usar o motor: 0 totais errados, 0 dias errados, a ordem não muda nada, e os
  períodos são os que o repouso mede. Com um código: o certo não muda e o possível nunca fica abaixo da maior leitura. O papel pedido a meio do dia: 1937 escalas, igual ao de uma escala sem os
  serviços por acabar. As provas do repouso, da ordem, do relógio e da meia-noite dão o mesmo que na versão gravada (`9b71f4a`): 62 128 veredictos iguais. O revisor não viu uma diferença de serviço em
  900 escalas normais da easyJet (17 335 dias).
- **DUAS REVISÕES INDEPENDENTES** (agentes Opus, com a sua conta feita a partir do regulamento). A 1.ª disse "ainda não gravava" (o possível curto com códigos, a dúvida perdida no papel, a mudança da hora);
  a 2.ª, "nada de grave", com dois casos em que o possível saía curto (o código na espera, no papel; e a assistência da véspera com um código antes do voo). Tudo corrigido com o teste primeiro.
- **FICA ANOTADO (não corrigido, nada em silêncio):**
  - **1 · De 3 h até ao repouso mínimo, com um voo:** no mesmo dia o intervalo conta (é um repartido, CS FTL.1.220); de um dia para o outro não. Voo 18:00–22:00 e voo 01:00–05:00 são 8 h; no mesmo dia, 11 h.
  - **2 · No aeroporto sem alojamento, de noite, com o voo chamado depois da meia-noite a acabar antes do fim previsto** (22:00–08:00 e voo 00:30–06:00): conta até às 08:00 (10 h em vez de 8 h). No mesmo dia está certo. Não aparece em Lisboa nem no Porto.
  - **3 · Um voo sem apresentação menos de 3 h depois do fim de um serviço da véspera que o tapa:** o possível pode sair até 2 h a mais (nunca a menos).
  - **4 · Uma assistência em casa por baixo de um código:** o possível conta os 25 % dela e o código (até 4 h 36 a mais em 3600 escalas; nunca a menos). Ao contrário, um código curto que fosse ele próprio uma
    assistência em casa antes de um voo pode sair abaixo, até cerca de 3 h.
  - **5 · Na noite em que a hora muda, com a apresentação entre as 00:00 e a 01:00 e os calços depois da mudança:** o voo com pernas conta pelo relógio (1 h a mais em março, a menos em outubro). É antigo.
  - **6 · Um serviço sem horas que pode passar a meia-noite:** o máximo fica todo no dia dele; uma janela que comece no dia seguinte não vê essa parte. É antigo.
- **O QUE NÃO FOI TESTADO:** os ecrãs; uma escala verdadeira.
- **A SEGUIR:** os seis casos do "Fica anotado" analisam-se noutro dia (o Nuno, 2026-12-27). Do lado do Nuno: a lista dos códigos da easyJet e um calendário verdadeiro; os testes no iPhone, no fim.

**ONDE FICÁMOS (2026-12-27: o serviço em terra depois da meia-noite; em Opus 5.6):** corrigido o ponto 1 do "Fica anotado" do bloco de baixo
(o Nuno: "sim"). **Gravado e enviado a 2026-12-27 (o Nuno: "sim").** Tudo com o teste primeiro (`ftl-golden`: 1316 → 1355 asserções, "depois da meia-noite: …"; `test:unknown`: 620 → 635, "3k: …").
As 53 suites e a exportação para iOS passaram com o código final. São contas: nenhum desenho e nenhuma frase mudou, e por isso o guião do iPhone não tem
pontos novos. O motor do dia não mudou (continua na versão 25).
- **O erro.** Um serviço em terra sem rota (escritório, formação, "POS") que começava depois da meia-noite, logo a seguir a um serviço da véspera, contava
  como um período de serviço novo. A lei não fala do dia civil: o período de serviço acaba quando o tripulante fica "free of all duties, including post-flight
  duty" (ORO.FTL.105(11)). Voo 13:30–23:25 (já com o pós-voo), "POS" 00:10–03:15 e voo às 16:15: a app media só o "POS" e dizia "Sim, 13 h de 12 h"; o
  período vai das 13:30 às 03:15, 13 h 45, e é "incerto" (13 h só chega como repouso reduzido, CS FTL.1.235(c)). O "Repouso até" passa das 11:25 para as 17:00.
- **A CONVENÇÃO DAS 3 HORAS (é da app, não é da lei).** Nenhum texto diz quanto tempo livre separa dois períodos de serviço quando o segundo não é um PSV
  (EASA, FAQ 47610: "does not contain requirements for off-duty periods prior to a duty without FDP"). As 3 h vêm do único intervalo em terra a que a lei dá um
  tamanho (CS FTL.1.220(a), o voo repartido), que serve para outra coisa. A menos de 3 h, o serviço em terra continua o período da véspera; a partir das 3 h
  fica como estava, um período à parte. A revisão independente aceitou-a como convenção e lembra que a resposta salta nesse ponto: com 2 h 55 pelo meio
  é "incerto, 13 h de 16 h", com 3 h é "Sim, 13 h de 12 h". Em aberto: dizer "incerto" das 3 h às 10 h, como já faz a conta das
  noites seguidas da Simulação (`data/simulation.js`, `dutyBetween`).
- **A MESMA FAMÍLIA, corrigida na mesma volta** (os achados da revisão, todos com o teste primeiro):
  - **O voo da véspera sem hora de apresentação** (o calendário nem sempre a traz): dizia "Sim"; diz "incerto, falta a apresentação", como já dizia no mesmo dia.
    E a Simulação, que lê o repouso DEPOIS de um serviço, passou a dizer o mesmo que as outras vistas — também no mesmo dia, onde dizia "Sim" (antigo).
  - **Uma assistência em casa entre os dois** (voo até às 22:00, assistência das 22:15 às 23:45, escritório às 00:15): escondia a ligação; é um período de 17 h.
  - **A assistência no aeroporto com alojamento** logo a seguir ao voo da véspera: conta toda como serviço (ORO.FTL.225(c)).
  - **O repouso reduzido antes de um voo seguido de um escritório:** o PSV acaba no último setor (ORO.FTL.105(12)); o escritório depois dele fazia "caber" um voo
    que não cabia, e um "Não" saía "incerto". No mesmo dia já era assim.
- **DOIS ERROS QUE A 1.ª VERSÃO CRIAVA, apanhados antes de gravar:** um voo 10 h ou mais depois do "POS" contava o dia inteiro como serviço ("Não, 12 h 30 de
  19 h 20", onde é "Sim, de 12 h"), e a assistência no aeroporto que ficava à parte abria uma dúvida que não havia. Corrigidos.
- **OS CÓDIGOS POR CONHECER** leem a mesma regra: um código que pode ser um serviço em terra, a menos de 3 h do fim da véspera, pode continuar o período.
- **PROVAS.** Nova no repositório: `scripts/provas/meia-noite.js` (a mesma escala deslocada de 3 em 3 horas dá a mesma resposta: 0 diferenças em 6300 comparações; no
  motor de antes, 475 em 2520). As outras provas, contra a versão gravada (`f3a51b1`): 200 escalas
  normais (1622 serviços) sem uma resposta diferente; nas geradas ao acaso, mudam 412 veredictos em 62 137. O revisor viu em 15 000 escalas que só 3 mudavam sem um
  serviço em terra colado à véspera, os 3 de "incerto" para "Não", e certos (o PSV que acaba no último setor); a ordem, o relógio, a assistência e as vistas continuam a 0 diferenças novas.
- **A REVISÃO INDEPENDENTE** (um agente Opus, com a sua conta feita a partir do regulamento; duas voltas, cerca de 117 000 escalas). Na 1.ª disse "ainda não gravava", pelo
  "Não" falso de cima; na 2.ª, "gravava" com duas emendas pequenas (a dúvida a mais depois de um voo do mesmo dia, e a vista da Simulação). As duas estão feitas,
  com o teste primeiro.
- **FICA ANOTADO (não corrigido, nada em silêncio):**
  - **1 · O REGISTO DO DIA não conta o intervalo entre os dois serviços.** **CORRIGIDO na sessão de cima (2026-12-27).** Os limites de 7, 14 e 28 dias (ORO.FTL.210) somam 13 h onde o período teve 13 h 45; e
    com um escritório por cima do fim do voo da véspera, a parte sobreposta conta duas vezes (13 h em vez de 11 h 30). É antigo. Mexe também no registo que se imprime.
  - **2 · Fuso de 4 h ou mais (só longo curso):** um escritório logo a seguir a um voo LIS-BOS deixa "incerto, 13 h de 14 h" onde o mínimo é 14 h (CS FTL.1.235(b)(3)(ii)).
    No mesmo dia já era assim. Fica para a vez da TAP.
  - **3 · Um código por conhecer numa cadeia comprida** (um voo que talvez tenha vindo depois de um repouso reduzido, e ainda um serviço em terra antes do voo): o teto do
    "Repouso até" pode sair baixo. Nas provas dos códigos, falham 70 escalas em 4640, eram 59. Espera pela lista dos códigos.
  - **4 · Uma assistência em casa que só começa depois da meia-noite**, entre o voo da véspera e um escritório (voo até às 23:00, assistência das 00:00 às 02:00,
    escritório às 02:10 e voo às 18:00): não se liga ao voo, e diz "Sim, 13 h de 12 h" onde são 15 h. Quase nunca acontece; é antigo.
  - **5 · Dois voos no mesmo dia com 10 h ou mais entre eles e um escritório colado depois da meia-noite:** a ponta de baixo do "12 h a 27 h 30" devia ser 13 h. É "incerto" na mesma.
  - **6 · Nas noites da mudança da hora, num sítio que não a muda com o telemóvel** (Tunes, Cabo Verde), o limite das 3 h mede-se no relógio no mesmo dia e em tempo verdadeiro
    de um dia para o outro: podem discordar 1 h.
- **O QUE NÃO FOI TESTADO:** os ecrãs; uma escala verdadeira; o voo sem apresentação com fusos ou com códigos; dois voos sem apresentação seguidos.
- **A SEGUIR (recomendado):** o ponto 1 deste "Fica anotado" (o registo do dia). É uma conta da lei: pela tabela do método, Fable 5.2 em Alto, numa sessão própria.
  O resto espera pela lista dos códigos e por um calendário verdadeiro.

**ONDE FICÁMOS (2026-12-27: o repouso depois de um serviço que acaba noutro fuso; em Opus 5.6):** corrigido o ponto 1 do "Fica anotado"
do bloco de baixo (o Nuno: "sim"). **Gravado e enviado a 2026-12-27 (o Nuno: "sim").** Tudo com o teste primeiro (`ftl-golden`: 1252 → 1316 asserções,
"fuso: …", "a hora muda: …", "a hora repetida: …", "horas do meio por saber: …", "sem hora de chegada: …", "intervalo: …"; `test:unknown`:
615 → 620; `test:zulu`: 47 → 52). As 53 suites e a exportação para iOS passaram com o
código final. São contas: nenhum desenho e nenhuma frase mudou, e por isso o guião do iPhone não tem
pontos novos. O motor do dia está na versão 25 (os dias guardados recalculam-se sozinhos).
- **O erro.** A escala escreve cada hora no relógio do aeroporto onde ela acontece, e o repouso media o "serviço precedente" por esses
  números. A lei mede tempo que passou: da apresentação até ficar "free of all duties, including post-flight duty" (ORO.FTL.105(11)), e o
  repouso é "at least as long as the preceding duty period" (ORO.FTL.235(a)(1)). Um serviço que acaba a oeste saía 1 h mais curto do que foi
  (2 h, vindo da Grécia ou do Egito) e o repouso podia dizer "Sim" sem chegar; a leste saía mais longo e pedia-se 1 h ou 2 h a mais.
  - Pernoita em Genebra e volta a Lisboa, 08:00–19:45: são 12 h 45 (o relógio diz 11 h 45). Com 12 h 15 de repouso dizia "Sim, de 12 h";
    agora é "incerto, 12 h 45" (só chegava como repouso reduzido, que a app não sabe se a companhia tem: CS FTL.1.235(c)). Abaixo de 12 h é "Não".
  - Lisboa 07:00 → Ponta Delgada, livre às 18:05: 12 h 05 (dizia 11 h 05). Com 11 h 30 dizia "Sim".
  - Lisboa 06:15 → Lyon e escritório em Lyon até às 20:00: 12 h 45. Com 13 h 40 dizia "incerto, 13 h 45"; é "Sim".
- **A regra (`ftl/index.js`, `dutyClock`; `ftl/utils/placeClock.js`).** Cada voo com as horas das pernas diz em que relógio começa e em que
  relógio acaba. Um serviço que não o diz (um escritório, uma assistência, um voo só com a rota) fica com o do voo mais perto no tempo, que
  é o do sítio onde o tripulante está. Só os PERÍODOS DE SERVIÇO passam a contar o tempo verdadeiro; um repouso começa e acaba no mesmo
  sítio e mede-se como sempre (menos numa noite, a seguir). Uma escala toda no relógio do telemóvel, com a hora universal nas pernas, dá o
  mesmo que a do sítio.
- **A MESMA CAUSA NOUTRAS CONTAS (foi além do pedido; o Nuno tem de o saber).** As provas e a revisão mostraram-nas uma a uma:
  - **O prolongamento planeado** (ORO.FTL.205(d); CS FTL.1.205(b)): a noite do fim do voo lia-se no relógio da chegada, e não no de
    referência (ORO.FTL.105(2) e (28)). Lisboa 08:00 → Genebra 21:55, 3 setores, planeado: dizia "excede 12 h 30"; cabe nas 13 h 30. E a
    contagem dos 2 prolongamentos em 7 dias errava com a mesma leitura.
  - **Um dia com dois voos que começa noutro fuso** perdia a hora de referência e a aclimatação do 1.º voo: Amã 06:30 → Lisboa e depois
    Lisboa–Porto–Lisboa até às 14:35 dizia "11 h 05 de 12 h 30, dentro"; o máximo é 10 h 30, "excede" (Quadro 1 do ORO.FTL.105(1)).
  - **O intervalo depois de um posicionamento** contava desde a última perna operada, e não desde que ele chega (ORO.FTL.105(6), "free of all
    tasks"): o máximo possível de um voo repartido saía até 1 h 10 a mais.
  - **As horas de um voo sem hora de apresentação** (ORO.FTL.210): Lisboa 09:00 → Genebra 12:35 contava 4 h 05 em vez de 3 h 05.
  - **Um voo sem hora de fim** diz onde chega: o que vem a seguir está no relógio de lá. Se as horas dele tanto podem ser as do sítio como as
    do telemóvel, quem o diz é a partida seguinte; sem ela, vale o teto maior.
  - **As horas do meio por saber** (a Simulação deixa-as em branco): Atenas → Porto → Sal e assistência até às 19:55 são 16 h 15, e dizia 14 h 15.
  - **As duas noites em que a hora muda** (25/10 e 29/03, à 01:00 universal). Da apresentação à 1.ª partida também é tempo que passou: 00:50 →
    01:05 a 25/10 são 1 h 15. O registo do dia contava 15 min: Lisboa 00:50 → Sal → Lisboa 11:10 dizia "10 h 20 de 11 h, dentro"; são 11 h 20,
    "excede" (em março ao contrário). E num sítio que não muda a hora com Lisboa o repouso dessa noite conta-se pelas horas verdadeiras: em
    Tunes, das 20:00 às 05:00 são 9 h, e pareciam 10.
  - **CONVENÇÃO (a escala não o diz):** na hora que se repete (01:00–01:59 de 25/10 em Lisboa) a apresentação é a mais perto da partida, salvo
    se deixar menos de 45 min até lá; aí é a outra (`data/zulu.js`, `reportLead`).
- **O QUE MUDA NUM MÊS NORMAL.** Em 6450 repousos de escalas parecidas com as verdadeiras (base Lisboa, 2 a 4 setores, pernoitas em Genebra,
  Lyon, Paris, Berlim, Amesterdão, Londres, Ponta Delgada e Funchal, com as horas das pernas), 63 mudam de resposta: 47 de "incerto" para "Sim",
  4 de "Não" para "Sim", 5 de "Não" para "incerto", 6 de "Sim" para "incerto" e 1 de "incerto" para "Não". Noutros 376 muda só o mínimo que
  se mostra. Em 7350 voos, 11 prolongados e planeados passam de "excede" a "dentro". Um serviço que começa e acaba na mesma hora não muda.
- **AS PROVAS (motor final; comandos em `scripts/provas/README.md`).** A nova, `relogio-do-sitio.js`: 1128 escalas no verão, 705 no
  inverno (com Amã e Istambul, a 3 h) e 444 com códigos por conhecer, cada uma escrita das duas maneiras: **0 diferenças** em 68 674 respostas
  (na versão gravada diferiam 1851 das 2277 escalas). Com serviços a que faltam horas ficam 8 em 773: em 6 muda só um número de uma resposta
  incerta, e em 2, com códigos por conhecer, a escrita à hora do sítio fica do lado da dúvida (já era assim). As antigas dão o mesmo que davam:
  **22 058 respostas iguais às de `6d79c78`, 0 diferentes**, em escalas sem fusos; as que mudam têm todas um voo Lisboa–Newark; a ordem na
  escala, o sítio, a véspera, o "dentro de outro", a grelha e a "uma entrada" continuam a dar 0; com códigos por conhecer, 0 falhas no gerador
  normal e 43 escalas no largo, como antes. Fora do repositório: em longo curso, o serviço precedente certo em 2568 de 2568 pares (na versão
  gravada, em 92 de 848); 1341 voos em que o registo do dia e o repouso têm de ler o mesmo serviço, 0 diferenças; e 4000 escalas com horas mal
  escritas ou em falta, em que o motor não rebenta onde o gravado não rebentava (apanhou as horas fora do formato HH:MM, como "08:00:00", corrigidas:
  golden "hora mal escrita: …").
- **A REVISÃO INDEPENDENTE (um agente Opus, com a sua conta feita a partir do regulamento, em cerca de 80 000 escalas).** Disse "ainda não gravava": a correção
  estava certa nas noites normais (a duração do serviço errada em 73 de 8788 serviços, eram cerca de 5300; "Sim" errados 0, eram 28; prolongamentos
  errados 0, eram 505), mas criava um "Sim" errado na noite de 25/10. Dos nove pontos dela, cinco estão corrigidos com o teste primeiro (a apresentação
  antes da mudança da hora, no repouso e no registo do dia; o repouso em Tunes; o voo sem hora de chegada; as horas do meio) e quatro ficam em
  baixo. Corri outra vez as sondas dela com o motor final: nas noites da mudança, 7139 escalas com a apresentação de um lado e a partida do outro
  dão todas a resposta da lei, e em 3625 repousos dessas noites nenhum ficou pior do que na versão gravada (8 continuam ao lado, eram 201: a chegada
  na hora repetida, sem a universal).
- **FICA ANOTADO (não corrigido, nada em silêncio):**
  - **1 · UM SERVIÇO EM TERRA SEM ROTA, DEPOIS DA MEIA-NOITE E LOGO A SEGUIR A UM VOO, NÃO SE JUNTA A ELE. ✅ CORRIGIDO a 2026-12-27
    (bloco de cima).** Voo de Lisboa às 13:30 ao Porto às 23:25, "POS" sem rota das 00:10 às 03:15 e voo às 16:15: é um só período de
    serviço de 13 h 45 (ORO.FTL.105(11)), e a app mede só o "POS" e diz "Sim, 13 h de 12 h"; é incerto. Antes da meia-noite, ou com a rota
    escrita ("DH OPO-LIS"), junta-se. É antigo (igual em `6d79c78`). `data/today.js`, os blocos do `buildLine`.
  - **2 · A hora de um serviço em terra fora de Lisboa, se o calendário escrever cada voo à hora do seu sítio.** Um escritório ou uma formação lê-se
    sempre à hora do telemóvel (o evento só traz o instante), e as contas põem-no na hora do sítio: 1 h ao lado em Milão. O texto conhecido
    da eCrew diz "All times in Local Base", tudo à hora da base, e aí está certo. Só um calendário verdadeiro o diz; se for preciso, guarda-se
    a hora universal ao importar (`data/calendarParse.js` · `mapNonFlight`).
  - **3 · Uma assistência no aeroporto fora da base** lê a tabela do PSV à hora do telemóvel, e não à do sítio (Sharm el-Sheikh 17:40: 11 h 45 em vez
    de 11 h). Antigo.
  - **O intervalo de um voo repartido nas duas noites da mudança da hora** mede-se no relógio (2 h 30 de verdade parecem 3 h 30): "incerto" onde é
    "excede". Antigo.
  - **Uma chegada na hora repetida de 25/10 sem a hora universal ao lado:** não se sabe qual das duas é; o serviço conta pela mais tarde.
  - **Um voo só com a rota, sem as horas das pernas:** não se sabe em que relógio estão; fica a conta do relógio, como era.
  - **Um repouso medido através de um voo SEM hora de apresentação entre dois fusos** fica 1 h ou 2 h ao lado. A resposta já é "incerto"; o que
    muda é a ponta de cima.
  - **Um PSV que começa por um serviço em terra fora da base** (escritório em Genebra e depois o voo) não leva a aclimatação desse sítio.
  - **Num repouso com um serviço em terra pelo meio, fora da base, na noite da mudança da hora** (Tunes, Marraquexe): a conta fica no relógio.
  - **O "Repouso até" do Início nessa noite, nesses sítios, com o telemóvel parado na hora de Lisboa:** 1 h ao lado (Tunes, livre às 20:00: diz 05:00,
    são 06:00). Com o telemóvel à hora de lá, que é o normal, está certo e diz o mesmo que o par.
  - **O índice de fadiga** lê a noite no relógio da chegada (é indicativo, não é um limite da lei).
  - Ficam como estavam os outros pontos do "Fica anotado" do bloco de baixo.
- **O QUE NÃO FOI TESTADO:** os ecrãs; uma escala verdadeira; as duas noites locais de recuperação depois de fusos de 4 h ou mais.
- **A SEGUIR:** o ponto 1 deste "Fica anotado" foi feito a 2026-12-27 (bloco de cima). O resto espera pela lista dos códigos e por um calendário verdadeiro.

**ONDE FICÁMOS (2026-12-27: a ordem na escala; começada em Fable 5.2, acabada em Opus 5.6):** corrigido o erro que estava em 1.º lugar no
"Fica anotado" (o Nuno: "sim", e depois "continue"). **Gravado e enviado a 2026-12-27 (o Nuno: "sim").** Tudo com o teste primeiro (`ftl-golden`: 1138 →
1252 asserções; `test:unknown`: 601 → 615; a Simulação e a folha do serviço também ganharam testes). As 53 suites e a
exportação para iOS passaram com o código final. São contas: nenhum desenho mudou, e o guião do iPhone não tem pontos novos. Há só três
frases novas, para casos raros: "O intervalo", na folha do serviço; o código por conhecer durante uma assistência no aeroporto; e as noites
seguidas com dois voos à mesma hora (estas duas no Início e na Simulação). O motor do dia está na versão 24 (os dias guardados
recalculam-se sozinhos).
- **O defeito era maior do que a nota dizia.** O calendário não promete ordem nenhuma dentro de um dia, e a lei não a tem. Com dois
  serviços a começar à mesma hora, a resposta mudava com a ordem em que vinham escritos (`duties[dia]` e o `extra`): no motor gravado
  (`4aa8649`), em 87 de 247 escalas de teste no repouso e em 113 no registo do dia. E as vistas da mesma escala desmentiam-se: assistência
  em casa 12:30–21:15 e escritório 12:30–17:15, voo às 07:15 — "Não, 10 h" no par e "Sim, 14 h" na folha do escritório.
- **A regra.** O serviço que se apresenta à hora exata a que a assistência começa é a chamada dela, como o que se apresenta um minuto
  depois: "standby ceases when the crew member reports at the designated reporting point" (CS FTL.1.225(b)(5)); no aeroporto, "if an
  assigned FDP starts during airport standby" (CS FTL.1.225(a)(2)). O empate dá o mesmo que o caso sem empate. No exemplo: "Sim, 14 h"
  (o repouso conta do fim do escritório, 17:15), nas duas ordens e em todas as vistas. Quando as horas não chegam para ordenar, ordena-se
  pelo que os serviços são, com uma chave só para todos os motores (`ftl/utils/tie.js`).
- **A LINHA DO DIA (`ftl/index.js`, `lineOf`).** Com serviços por cima uns dos outros, o registo do dia media cada serviço contra o
  VIZINHO da lista; mede agora contra o que ACABA MAIS TARDE até aí (o período só acaba quando se fica "free of all duties",
  ORO.FTL.105(11)). Dias que diziam "dentro" e excedem: escritório 08:00–16:30, com um posicionamento lá dentro, e voo às 14:45 ("10 h 45,
  dentro" onde são 14 h 45); assistência no aeroporto 06:00–14:00, posicionamento 13:00–14:30 e voo às 15:00 ("8 h, dentro" onde são
  14 h 30). As horas em comum de dois serviços sobrepostos deixam de contar a dobrar no ORO.FTL.210.
- **O QUE MUDA TAMBÉM EM ESCALAS SEM SOBREPOSIÇÕES (o Nuno tem de o saber; eram erros antigos do registo do dia — no repouso nada muda):**
  - **Assistência em casa e, antes do voo, uma formação, um escritório ou um posicionamento.** A chamada é para esse primeiro serviço, e a
    assistência acima de 6 h desconta no máximo do PSV (CS FTL.1.225(b)(5) e (b)(7)). Só se via com um voo logo a seguir: assistência
    08:15–14:30, formação 16:00–18:00 e voo às 18:15 dizia "dentro, 9 h 30 de 10 h 30"; é "incerto, 8 h 45 a 10 h 30", porque a escala não
    diz se foste chamado.
  - **Num dia com vários serviços** o PSV conta o tempo real quando há fusos (posicionamento MAD-LIS às 06:00 de Madrid e voo até às 12:00
    de Lisboa: 7 h, dizia 6 h), e não perde o intervalo de um voo repartido nem o prolongamento planeado (dizia "excede" a mais com um
    escritório a seguir ao voo). O intervalo é só o tempo livre (ORO.FTL.105(6)): uma formação ou uma assistência lá dentro corta-o.
  - **O repouso dentro do dia** mede-se contra o período de serviço inteiro (ORO.FTL.235(a)(1) e (b)), no sítio onde o tripulante ficou, e
    só antes de um voo: escritório 00:30–05:30, voo até às 11:00 e voo às 22:00 dizia "10 h 30, dentro" depois de 11 h de serviço; é incerto.
  - **24 horas ou mais sem repouso pelo meio** passam a exceder: davam a volta ao relógio ("PSV de 0 h 10, dentro" onde são 24 h 10).
  - **Assistência no aeroporto sem voo, seguida de um serviço em terra:** o que vem a seguir já não soma ao PSV (08:00–14:00 e formação
    15:00–22:00 dizia "14 h, excede"; são 6 h de PSV e 14 h de serviço). Sem voo atribuído, a formação não é parte de um PSV
    (ORO.FTL.105(12)); conta como serviço (ORO.FTL.105(11), 210).
- **O MESMO VOO ESCRITO DUAS VEZES** (um voo que mudou de hora e ficou nas duas versões) conta uma vez: setores, prolongamento e viagem.
  Dizia "excede", com o dobro dos setores, ou "falta uma viagem". Qual das versões vale não se sabe: "excede" só se as duas excedem,
  "dentro" só se as duas cabem, senão "incerto" (faltam as horas certas). O mesmo com **dois voos diferentes no ar ao mesmo tempo**, e nas
  noites seguidas com mais de 4 setores (Simulação e Início, frase nova).
- **O "REPOUSO ATÉ" DIZ O MESMO QUE O PAR.** Com a assistência chamada, conta do fim do primeiro serviço que se apresenta durante ela
  (também no aeroporto, com voo); saltava para o serviço do dia seguinte. Um serviço à mesma hora sem hora de fim: não há "Repouso até".
- **A FOLHA DO SERVIÇO** diz o mesmo PSV que o dia quando há uma assistência no intervalo de um voo repartido (linha "O intervalo";
  `data/serviceLimits.js`, golden `servicelimits`).
- **AS REVISÕES INDEPENDENTES (agentes Opus, sem verem as minhas conclusões).** A 1.ª deu 11 falhas (9 corrigidas logo). A 2.ª disse "não
  gravava já" e deu 12: a raiz era a mesma, cada serviço comparado com o vizinho, e daí a linha do dia. A 3.ª deu 8 e estão corrigidas (a
  assistência e o primeiro serviço chamado; as pernas, o horário publicado e o repartido num dia de vários serviços; as duas versões do
  mesmo voo; o sítio e o serviço precedente; as noites seguidas; as 24 h na fadiga). A 4.ª, só sobre o que mudou depois da 3.ª, disse
  "gravava, depois de corrigir" um ponto, e deu 7: 3 corrigidas logo (um período de 24 h ou mais que acaba a leste dizia "dentro, −1 h 45";
  a fadiga dessa noite; a folha de um voo repartido com uma assistência no intervalo) e 4 antigas, iguais na versão gravada (em baixo). Ela
  escreveu a sua conta a partir do regulamento, sem ver o motor: com o motor final, em 2137 dias sem serviços por cima uns dos outros só
  difere num, já anotado (as 10 a 12 h).
  Golden: `ftl-golden`, secção 13 ("ordem: …", "revisão 1" a "revisão 11", "linha: …", "anterior: …", "sítio: …", "apresentação: …",
  "pernas: …", "publicado: …", "repartido: …", "fusos: …", "versões: …", "dia: …").
- **AS PROVAS (motor final; comandos em `scripts/provas/README.md`).** A nova, `ordem-na-escala.js`: 1800
  escalas no modo de base e 1800 no largo, cada uma por três ordens de escrita: **0 diferenças** no repouso e no registo do dia (na versão
  gravada o repouso mudava em 545 e em 1224 delas). As antigas dão o mesmo que davam: em escalas sem serviços por cima uns dos outros,
  **62 010 respostas do repouso iguais às de `4aa8649`, 0 diferentes**; com códigos por conhecer, 0 falhas no gerador normal e nenhuma nova
  no largo (43 escalas com falha, eram 54). Fora do repositório: 2500 escalas em que o registo do dia e o repouso têm de ler os mesmos
  períodos, 4681 voos em que a folha tem de dizer o mesmo que o dia, e 4468 dias com dois voos, muitos a acabar noutro fuso, contra o tempo
  real contado à parte — só falham 3, com um voo sozinho de mais de 24 h, que não existe.
- **FICA ANOTADO (não corrigido, nada em silêncio):**
  - ~~**1 · O REPOUSO DEPOIS DE UM SERVIÇO QUE ACABA NOUTRO FUSO.**~~ **CORRIGIDO a 2026-12-27 (em cima).** O serviço precedente media-se pelas
    horas do relógio de cada sítio, e não pelo tempo real: Genebra 08:00 → Lisboa 19:15, "Sim, 12 h 15 de 12 h" onde a lei pede 12 h 45.
  - **O prolongamento planeado perde-se com um posicionamento ou um escritório ANTES do voo:** "excede, 12 h 55 de 12 h" onde cabem 13 h
    (CS FTL.1.205(b)); numa só entrada, com a perna de posicionamento lá dentro, está certo. Para o lado seguro.
  - **O mesmo voo em duas versões: o repouso a seguir diz "Não" firme** pela versão mais longa, onde devia ser "incerto".
  - **Voo, assistência em casa e outro voo no mesmo dia:** "incerto" em casos onde é "Não".
  - **Assistência no aeroporto e, chamado nela, um voo repartido:** a app aplica as 16 h da CS FTL.1.225(a)(2)(ii) também ao PSV
    prolongado pela pausa; o texto só fala do PSV do ORO.FTL.205(b) e (d). Leitura para o lado seguro.
  - **Voo e, 10 a 12 h depois no mesmo dia, um serviço em terra sem voo a seguir: "incerto" onde o PSV do voo é certo.** Voo até às 06:00
    na base e formação às 17:00: a app pergunta se foi um intervalo ou um repouso. A lei responde: um intervalo só existe dentro de um PSV
    (ORO.FTL.105(6)), e o mínimo do 235 é antes de um PSV. Erro antigo, para o lado da dúvida; o repouso a seguir também o tem.
  - **Assistência em casa, ou no aeroporto com alojamento, por cima de um serviço em terra sem voo:** as horas de serviço contam a mais
    (08–12 e escritório 10–18: 12 h onde são 10). Para o lado seguro.
  - **A chamada de uma assistência não se lê:** com um posicionamento na véspera, antes da meia-noite, e o voo depois dela; com um escritório
    a 10–12 h do voo e uma assistência antes.
  - **Assistência sem hora de fim a começar um minuto antes** de um voo (em casa) ou de um posicionamento (no aeroporto).
  - **Um código por conhecer durante uma assistência no aeroporto, antes do voo chamado nela.** E as 43 escalas do gerador largo com falha
    (eram 54): ficam para a vez dos códigos.
  - **Um dia só com serviço no aeroporto, sem setor nenhum, pode "exceder"** (convenção antiga: conta-se como PSV desde a apresentação).
  - **Dois voos diferentes no ar ao mesmo tempo** somam os dois tempos de voo no ORO.FTL.210.
  - **Com 10 h ou mais entre dois serviços do mesmo dia, a ponta de baixo do mínimo é só o piso** (12 h ou 10 h), mesmo quando o que vem
    depois já dura mais: pode dar "incerto" onde é "Não", nunca um "Sim" errado.
  - Ficam como estavam: as 3 diferenças da prova do sítio, a 1 do `views`, as classes do `mono` e as 8 + 8 escalas dos códigos sem horas.
- **O QUE NÃO FOI TESTADO:** as noites de mudança de hora, a cabine e a importação do calendário com serviços sobrepostos; duas
  assistências de tipos diferentes à mesma hora; códigos por conhecer com empates (além do gerador largo).
- **A SEGUIR (recomendado):** ~~o ponto 1 do "Fica anotado"~~ feito a 2026-12-27; o que vem a seguir está no bloco de cima.

**ONDE FICÁMOS (2026-12-26, sessão Fable 5.2: os dois erros do repouso sem códigos):** corrigidos os dois erros que o Nuno pediu
("corrige os dois erros do repouso sem códigos"), mais o que as duas revisões independentes e as provas mostraram por trás deles. Tudo com
o teste primeiro (`ftl-golden`: 1088 → 1138 asserções; `test:unknown`: 599 → 601). **Gravado e enviado a 2026-12-26 (o Nuno: "sim").** As 53
suites e a exportação para iOS passaram com o código final. São contas: mudam veredictos do repouso e horas de serviço, nenhum ecrã mudou,
e por isso o guião do iPhone não tem pontos novos. O motor do dia está na versão 23 (os dias guardados recalculam-se sozinhos).
- **1 · O sítio de um serviço em terra que começa durante um voo (os dois motores).** Um escritório ou uma formação sem rota fica onde o
  último voo deixou o tripulante; só contavam as chegadas até ao INÍCIO dele. Depois de LIS-MAD, um voo MAD-LIS com os calços às 23:30 e um
  escritório das 22:00 às 00:30 ficava "em Madrid": o mínimo a seguir saía 10 h em vez das 12 h do ORO.FTL.235(a)(1) (e ao contrário, a
  sair da base: 12 h onde são 10 h, 235(b)). Agora conta também a chegada de um voo que já ia a meio quando o serviço começa (começou antes
  dele, ou à mesma hora). `data/today.js` (o sítio, `places`) e `ftl/index.js`; golden "E1: o escritório começa a meio do voo…".
- **2 · O repouso negativo.** Assistência em casa das 20:00 às 08:00, escritório das 02:00 às 04:00 e voo às 10:00 do dia seguinte dava
  "Não: −6 h de 12 h". Um serviço que não é PSV a começar DURANTE a assistência em casa é a chamada dela (CS FTL.1.225(b)(5); a
  assistência é estar disponível para "a flight, positioning or other duty", ORO.FTL.105(25)), também de um dia para o outro: fica no
  mesmo bloco, e o repouso que conta é o de antes da assistência (ORO.FTL.105(21)). O repouso entre dois serviços nunca sai negativo
  (`restBetween`). No exemplo: um só período, e 12 h 30 de repouso a seguir. Golden "negativo: …".
- **3 · Por trás deles (1.ª revisão independente), corrigido:** o período de serviço só acaba quando o tripulante fica "free of all
  duties" (ORO.FTL.105(11)). (a) Um escritório, uma formação ou uma assistência sem rota INTEIRO dentro de outro serviço não muda nada: a
  escala dá o mesmo que sem ele (um voo das 09:00 às 19:00 com um escritório das 12:15 às 17:15 "acabava" às 17:15). (b) O repouso conta
  do fim do serviço que acaba MAIS TARDE, venham por que ordem vierem; dois serviços à mesma hora: primeiro o que acaba mais tarde. (c) Um
  serviço a começar durante um serviço da VÉSPERA e a acabar depois dele é um só período (voo das 19:00 às 04:30 e escritório das 03:30
  às 06:30 pediam 10 h onde são 11 h 30). No motor do dia, o serviço de dentro não soma horas duas vezes (`withoutInside`). Golden
  "dentro: …".
- **4 · A 2.ª revisão independente (agente opus, com gerador e oráculo próprios, perto de 100 000 escalas com serviços por cima uns dos
  outros) achou 7 regressões nestas regras. Todas corrigidas, com o teste primeiro (golden, secções 7 a 10):**
  - **Assistência no aeroporto com voo chamado:** uma formação DEPOIS do voo, ainda dentro das horas da assistência, perdia-se ("Sim, 13 h"
    onde é "Não, 11 h 15"; no motor do dia 12 h de serviço passavam a 5 h 30). A assistência acaba quando o voo atribuído se apresenta
    (CS FTL.1.225(a)(2); EASA, FAQ 47630, `fontes/easa/`): só está "dentro" dela o que acaba até aí (`sbCut`; no motor do dia `cutOf`).
    Sem voo atribuído vai até ao fim notificado e conta toda (ORO.FTL.225(b) e (c)): o "Repouso até" e o par voltam a dizer o mesmo.
  - **Um período que vem da véspera só continua com o que está POR CIMA dele.** Um voo, ou um serviço que começa depois de esse período
    acabar, é outro bloco, e o par diz o repouso que houve antes dele (um "Não" tinha desaparecido; e a junção com a regra do mesmo dia
    fazia "períodos" de 25 a 36 h, com um "Não" onde o repouso chegava). Esse bloco não fica mais curto do que era no motor gravado
    (`dutyFrom`: saía "Sim, 12 h 30 de 12 h" onde o dia pedia 14 h).
  - **Dois serviços à mesma hora, um sem hora de fim:** não se sabe quando o período acabou → incerto ("falta a hora de fim"), nas duas
    ordens e também com um voo a seguir no mesmo dia.
  - **Voo sem hora de apresentação com um serviço em terra por cima dele** (a começar durante o voo, à hora dos calços, ou com o voo
    dentro das horas do serviço): o período começou na apresentação desse voo, que não se sabe → incerto ("falta a apresentação"), onde
    saía "Sim, de 10 h". Curto continua curto.
- **5 · Um buraco antigo da mesma família, corrigido (não estava no pedido; era um "Sim" errado):** voo sem hora de apresentação e, no
  MESMO dia, um serviço conhecido a menos de um repouso dele (escritório 30 min depois do voo). Com a hora de apresentação o motor junta os
  dois e conta da apresentação do voo; sem ela contava só do escritório ("Sim, de 10 h" depois de um dia de 15 h). Agora incerto ("falta a
  apresentação"); com 12 h ou mais entre os dois são dois períodos, como era (`estUnder`, `apart`). Golden, secção 11.
- **6 · As provas antigas apanharam mais duas coisas, corrigidas:** a regra do voo sem apresentação falhava com o escritório a começar
  exatamente aos calços de saída (`sitio-a-meio-do-voo.js`); e a mesma assistência no aeroporto escrita em várias entradas dava horas de
  serviço diferentes de uma entrada só (233 min contra 413; `uma-entrada.js`): o voo chamado numa entrada acaba a série toda.
- **6b · O gerador largo dos códigos apanhou mais um erro das próprias correções, corrigido.** Com um escritório por cima do fim do voo da
  véspera, uma assistência em casa do mesmo dia fica à parte e guarda o início do serviço desse dia (`dutyFrom`). Um voo do dia SEGUINTE,
  na leitura "foi chamado durante ela", herdava esse início: depois de um voo de 4 h o "Repouso até" pedia "12 h a 26 h 30", e o repouso
  seguinte, de 22 h 30, ficava incerto. A chamada da assistência em casa mede-se pela apresentação do voo (GM1 CS FTL.1.225 (c)): o início
  guardado só vale para os serviços do mesmo dia da assistência (`dutyFor235`). Golden, secção 12 ("véspera: … as mesmas 12 h").
- **7 · O código sem horas (`test:unknown`, secção 3h).** Um código sem horas no dia de um serviço pode ter começado antes dele: o período
  conta das 00:00 desse dia (um "Sim" passava a incerto, e bem). A 2.ª revisão mostrou que a 1.ª versão pedia dúvida a mais (somava 4 h de
  prolongamento a um dia de 24 h, que nenhuma leitura dá: 162 "Sim" a incerto em 1500 escalas, só 32 com motivo). Ficou leitura a leitura:
  12 h a 21 h onde saíam 12 h a 25 h.
- **PROVAS (motor final, 2026-12-26; comandos em `scripts/provas/README.md`):** `contra-commit` contra o motor gravado (`179d585`), em
  escalas sem serviços por cima uns dos outros: **62 010 veredictos, 0 diferentes** (nada muda numa escala normal). `sitio-a-meio-do-voo`:
  1875 de 1878, 59 de 59 e 1812 de 1812. `assistencia-de-vespera`: 1703 de 1703. `dentro-de-outro`: 0 diferenças em 1391 escalas e 1334
  dias. `uma-entrada`, `assistencia-grelha`, `until`: 0 diferenças. `views`: a mesma 1 diferença de sempre. `mono`: as mesmas 394.
  `codigos-leituras`: 0 falhas com as duas horas; 8 e 8 escalas sem horas (iguais ao gravado). `meses-leituras`: igual (32, a classe
  menor). **Gerador largo dos códigos** (sementes 1, 2 e 3, 300 escalas, três modos): 54 escalas com falha, 58 no motor gravado; 7
  deixaram de falhar e 3 são novas — nas três a resposta da app é igual à do motor gravado, e o que mudou foi a leitura com que se
  compara (ver "Fica anotado"). **Geradores da 2.ª revisão, de novo, contra o motor final:** nenhum "Não" passa a "Sim" e nenhum "Sim" abaixo do mínimo que o
  motor gravado não tivesse; o que ainda marcam como diferente do gravado é sempre "a escala dá o mesmo que sem o serviço de dentro".
- **FICA ANOTADO (erros antigos, iguais no motor gravado; NÃO corrigidos nesta sessão, nada em silêncio):**
  - ~~**Uma assistência à mesma hora de um escritório ou de uma formação: o resultado depende da ordem na escala.**~~ **CORRIGIDO a
    2026-12-27 (em cima).** Assistência em casa 12:30–21:15 e escritório 12:30–17:15, voo às 07:15: era "Não, 10 h" ou "Sim, 14 h"
    conforme a ordem; é "Sim, 14 h". No aeroporto 08:00–12:00 com escritório 08:00–20:00, voo às 07:00: era "Sim, 19 h" ou "Não, 11 h"; é
    "Não, 11 h".
  - ~~**Assistência no aeroporto com voo chamado:** o par conta do fim do voo (é a leitura da FAQ 47630) e o "Repouso até" desse dia conta
    do fim notificado da assistência: duas vistas com horas diferentes.~~ **CORRIGIDO a 2026-12-27.**
  - **Um escritório ou uma formação dentro de uma assistência no aeroporto SEM voo atribuído:** o repouso a seguir lê-se como o da
    assistência sozinha (as duas leituras de sempre, "foi chamado ou não"), onde antes saía "Não" pela formação. 18 casos em 14 500
    escalas do gerador da revisão.
  - **A regra "a começar durante um serviço da véspera" não atua com uma assistência em casa pelo meio** (escritório 20:00–04:00,
    assistência em casa 23:00–06:00, posicionamento 03:00–12:00: mínimo 12 h; sem a assistência, 16 h).
  - **Serviço sem hora de fim seguido de outro que começa mais tarde:** o repouso conta do segundo (numa escala sem sobreposições é o
    certo; com eles por cima um do outro não se sabe).
  - ~~**Motor do dia: dois serviços em terra que se sobrepõem só em PARTE contam as horas comuns duas vezes** (escritório 15:00–21:30 e
    formação 14:00–16:45: 9 h 15, e a união são 7 h 30).~~ **CORRIGIDO a 2026-12-27.**
  - **As 3 escalas novas do gerador largo dos códigos** (códigos postos por cima de um serviço conhecido; a resposta da app com os
    códigos por conhecer não mudou). `ground` 1/15: o código lido como voo não tem rota e a assistência no aeroporto que começa durante
    ele fica na base por omissão (antes ficava onde estava antes do voo); o motor gravado falha igual quando a assistência começa logo a
    seguir ao voo — é a falha antiga do "voo sem rota". `sb` 1/170: o mesmo "Não, 3 h de 12 h" está na leitura, agarrado à 2.ª
    assistência do dia e não à 1.ª (os blocos juntam-se de outra maneira; é do conferidor). `mix` 1/219: dois códigos lidos como serviço
    em terra, com um escritório conhecido por cima do segundo — um período de 28 h pela regra do ponto 3(c); a app dá 10 h a 18 h. Antes
    essa leitura dava um repouso negativo e a falha não se via. Fica para a vez dos códigos.
  - **Com dúvida entre intervalo e repouso no bloco (10 h ou mais entre dois serviços do mesmo dia), a ponta de baixo do mínimo é só o
    piso** (12 h ou 10 h), mesmo quando o que vem depois desse intervalo já dura mais (regra antiga, igual no motor gravado). Com um
    escritório por cima do serviço da véspera o bloco fica maior e nota-se mais: "10 h a 38 h 45" onde a ponta de baixo certa são
    20 h 45. Não dá um "Sim" errado (o "Sim" exige a ponta de cima); pode dar "incerto" onde é "Não".
  - Ficam como estavam: as 3 diferenças da prova do sítio (uma assistência em casa cuja duração muda ao mexer-lhe no início), a 1 do
    `views`, as classes do `mono` e as 8 + 8 escalas dos códigos sem horas.
- **O QUE AS REVISÕES NÃO TESTARAM:** mudança de hora; fusos e noites locais com serviços sobrepostos; reservas; cabine; pós-voo diferente
  de 30 min; o "Repouso até" com códigos por conhecer; a recuperação de 2 dias locais; a TAP; a importação do calendário; a Simulação.
- **A SEGUIR (recomendado):** ~~a primeira linha do "Fica anotado" (a ordem na escala)~~ feito a 2026-12-27; o que vem a seguir está no
  bloco de cima.

**ONDE FICÁMOS (2026-12-26, sessão Opus 5.6: os ecrãs da easyJet):** os esboços escolhidos pelo Nuno estão todos no código, gravados e
enviados; o último foi o das horas já voadas nos Números, com a folha "Repouso" a dizer o que conta com a escala (`179d585`). Nada foi visto no
iPhone: o Nuno testa tudo no fim, pelo `docs/verificacao-iphone.md`.
- **FEITO a 2026-12-26 (bloco de cima) — "corrige os dois erros do repouso sem códigos":** (1) um serviço em terra que
  começa durante um voo fica no sítio de antes do voo, e a app pode pedir 10 h onde são 12 h (no motor e na Simulação); (2) o repouso
  negativo, com um escritório a meio de uma assistência em casa que passa a meia-noite (exemplo e artigos no ponto 5, "Sem códigos — um
  repouso NEGATIVO"). O teste primeiro, e revisão independente no fim: as últimas rondas destas regras trouxeram regressões. Os casos raros
  com códigos por conhecer ficam parados até à tabela dos códigos.
- **À espera do Nuno:** a lista dos códigos da easyJet e um calendário verdadeiro · procurar nas marcas registadas antes das lojas.

**ONDE FICÁMOS (2026-12-25, sessão Fable 5.2: a recuperação e o repouso com vários códigos):** os "2 dias locais duas vezes por mês"
contam-se agora de duas maneiras, e um mês de férias ou parado deixou de dar "Não" (ponto 5, "OS 2 DIAS LOCAIS DUAS VEZES POR MÊS: AS DUAS
CONTAS"). Com dois ou mais códigos por conhecer, o repouso mínimo deixou de dar "Sim" e "Não" certos que um código sozinho não dava (ponto 5,
"O REPOUSO MÍNIMO COM DOIS OU MAIS CÓDIGOS"). **Os dois blocos tiveram revisão independente no mesmo dia** (10 achados no primeiro, todos
corrigidos; 6 no segundo, 5 corrigidos e 1 anotado com o REP-6) — o que cada revisão mudou está dentro de cada bloco. Os dois conferidores
estão em `scripts/provas/` (`meses-leituras.js` e `codigos-leituras.js`). A lista das siglas que faltam está em `docs/siglas-em-falta.md`.
Nada disto foi visto no iPhone.
- **GRAVADO E ENVIADO a 2026-12-25, com o "podes gravar e enviar" do Nuno.** As 52 suites e a exportação para iOS passaram com o código
  final.
- **AS TRÊS RESPOSTAS DO NUNO (2026-12-25): "desde que esteja pela lei sim".** (1) "Mês" = mês do calendário: fica, dito no ecrã (a lei diz
  só "month"; é convenção). (2) A cadeia de códigos conta como um só serviço até 24 h: fica (convenção da app; a lei não diz o que é um
  código que ela não conhece). (3) Avançar com o que o conferidor do repouso ainda encontra (o REP-6 e o que a revisão lhe juntou), **com a
  condição dele: só o que estiver pela lei** — onde a lei decide, o artigo; onde não decide, "Incerto" com as duas pontas, nunca uma escolha
  da app. **FEITO a 2026-12-25 (à noite); GRAVADO E ENVIADO na mesma noite, com o "sim , grava e envia e corrige os 3" do Nuno; POR VER NO
  IPHONE:** sete regras, duas revisões independentes (a 1.ª: 13 achados, todos corrigidos; a 2.ª: 4 regressões do próprio dia, todas
  corrigidas, e 8 erros antigos, 2 corrigidos e 6 anotados) e mais três regras das verificações (R14, R15 e R21), com dois acertos no fim
  (R18 e R21). O conferidor com códigos com as duas horas dá zero (1190 escalas; eram 27 com falha em 510). **Um erro SEM códigos
  corrigido:** com um serviço em terra logo à chegada de um voo, o mínimo a seguir é o do sítio onde o voo chegou — 12 h depois de chegar à
  base (saía 10 h) e 10 h depois de chegar fora (saía 12 h); **a versão do motor subiu de 21 para 22**. O detalhe está no ponto 5, "O QUE O
  CONFERIDOR DO REPOUSO AINDA ENCONTRAVA: AS 27 ESCALAS". **Por corrigir, anotado no mesmo sítio ("Ficou anotado"):** os 6 erros antigos que
  a 2.ª revisão apontou; os códigos junto com serviços a que faltam horas (22 escalas inventadas em 2203 em que a app não chega ao máximo de
  uma leitura; em nenhuma ficou menos prudente do que o motor gravado); e um código sem horas que tira uma dúvida (1 escala em 900). As 52
  suites e a exportação para iOS passaram com o código final. **O Nuno, na mesma noite: "corrige os 3". FEITO a
  2026-12-26 (no código e com testes; GRAVADO E ENVIADO no mesmo dia, com o "sim" do Nuno; POR VER NO IPHONE):** os 6 erros antigos (as regras R22 a R28) e o código
  sem horas que tirava uma dúvida (R29) ficam corrigidos; dos códigos junto com serviços a que faltam horas corrigiram-se os erros
  claros (R30 e R31: um serviço sem hora de apresentação, ou um mínimo com teto incerto, antes de um código que pode ser um voo davam
  "sem mínimo") e ficam três causas por decidir, com recomendação. **Teve revisão independente no mesmo dia (a 3.ª): 12 achados** — 2
  regressões das regras novas (R29 e R22), 1 número errado no Início (R32) e frases e citações, tudo corrigido com o teste primeiro; 1
  efeito numa escala SEM códigos que fica de propósito (a R25 com um serviço a que falta uma hora); e **6 erros antigos que as regras
  novas não taparam, ANOTADOS e por corrigir** (em 4 a app pode dizer "cumprido" onde uma leitura fica incerta, em 2 "Não" onde uma
  leitura dá "Sim", e num deles o Início e a Simulação contradizem-se). **Depois dela viu-se um resto da regressão da R22** (com a ida
  e a volta lidas em dois códigos, o par dizia "incerto" onde todas as leituras dizem "curto", e o "Repouso até" descia às 10 h com a
  volta colada ao bloco): corrigido em três voltas, com o teste primeiro — as baterias apanharam dois enganos pelo caminho (a volta
  depois de uma assistência em casa; a volta colada à frente do voo conhecido). **E teve uma 4.ª revisão independente, só dessas
  correções: 16 achados** — 8 regressões face ao motor gravado (5 na regra do sítio, 2 nos códigos seguidos, 1 no "sem teto"), todas
  corrigidas com o teste primeiro e todas a APERTAR a regra (onde ela deixa de se aplicar fica o veredicto gravado); 2 frases e 1
  citação, corrigidas; e 5 erros antigos que ficam ANOTADOS (o mais grave: a volta durante a assistência em casa do bloco seguinte —
  um "Não" que uma leitura desmente). **Depois da 4.ª revisão as provas correram outra vez:** apanharam 1 caso pior do que o motor
  gravado (corrigido com o teste primeiro) e, com uma medida nova (as dúvidas que nenhuma leitura dá), 3 acertos na regra do sítio
  quando a ida é o voo da chamada; nenhum "incerto" novo esconde um "curto", e ficam 25 escalas inventadas em 13 267 em que o
  "Repouso até" aparece 2 h mais cedo do que qualquer leitura (ANOTADAS; 17 delas são do ponto B). As 52 suites e a exportação para
  iOS passaram com o motor final. Viram-se também dois erros antigos SEM códigos, por
  corrigir: um repouso negativo, e um serviço em terra que começa durante um voo e fica no sítio de antes dele (10 h onde são 12 h;
  é dos dois motores, prioridade baixa). O detalhe está no ponto 5, "OS TRÊS PONTOS ANOTADOS DO REPOUSO COM CÓDIGOS POR CONHECER".

**ONDE FICÁMOS (2026-12-24, sessão Fable 5.2: as contas dos códigos por conhecer):** as três contas (os limites, as 900 h do ano e as
pernoitas pagas) estão gravadas e enviadas (`b5dd1ae`); a recuperação passou a ler cada código por si (no código; o detalhe está no ponto 5,
em "A RECUPERAÇÃO LÊ CADA CÓDIGO POR SI" e "POR CORRIGIR, da mesma sessão"). Nada disto foi visto no iPhone: o Nuno testa tudo no fim.
- **À espera do Nuno:** a tabela dos códigos da easyJet (ponto 5, "À ESPERA DA LISTA DO NUNO: a tabela dos códigos da easyJet"). Ele vai
  enviar uma lista com os códigos todos certos, e os códigos novos só entram com um calendário verdadeiro (decisão de 2026-12-24). A
  leitura dos acordos, código a código, está feita e fica como referência. **A lista do que falta saber está em
  `docs/siglas-em-falta.md`** (pedida pelo Nuno a 2026-12-25: as siglas que a app não conhece, as que lê e estão por confirmar, os dias
  sem sigla nenhuma, e o que é preciso saber de cada uma; serve para ele levar a quem tem a legenda ou uma escala verdadeira).
- **CONSTRUÍDA A 1 (escolha do Nuno, 2026-12-26; por ver no iPhone): o repouso e a recuperação incertos no Início.** O que se diz é de
  `data/restDoubt.js` (novo; não recalcula nada: lê a resposta "Tenho descanso?"), o lugar é de `data/homeCards.js`, o golden é o
  `test:homecards`. **Onde aparece:** na véspera, na folga com serviço à frente e no estado "documento a caducar" (que é uma folga).
  **Onde não aparece, de propósito:** no dia de voo, no dia fechado e na pernoita (o cartão do repouso já o diz), no fecho do mês, nas
  férias e na baixa. **Nunca duas linhas pelo mesmo motivo:** com um código por vir, é a linha dele que diz "pode mudar o repouso"; com o
  limite de amanhã também incerto, uma só linha diz os dois e abre a folha "O voo de amanhã". O mesmo código noutro dia é outro motivo (duas
  linhas). Com esta dúvida, a folga deixa de dizer "Descansa — está tudo em dia" e a véspera deixa de dizer "repouso acima do mínimo".
  **Erro antigo corrigido de caminho:** na véspera, a linha "O limite de amanhã · Limite incerto" abria "Dentro dos limites?", que responde
  sobre hoje; agora abre a folha do voo de amanhã. Também: um valor comprido com sinal, nas folhas de resposta, cortava-se na margem; agora dobra.
- **O esboço, com as três ideias (2026-12-26):** `design/repouso-incerto-3.html`, com o ecrã de hoje ao lado:
  **1** uma linha própria, tracejada, por cima do voo na véspera e antes do próximo serviço na folga (recomendada: é o desenho do limite
  incerto e o sítio do aviso de repouso curto; a 375 é a única que se lê logo, com o motivo) · **2** dentro do cartão do voo, onde se lê
  "repouso acima do mínimo" (na véspera, a 375, fica atrás do menu; a recuperação não é de um só voo) · **3** um facto no topo (não diz
  porquê e tira o lugar ao tempo). Nas três: só na folga e na véspera; com um código por vir, a linha do código passa a dizer "pode mudar
  o repouso"; se o limite também for incerto, uma só linha; o toque abre "Tenho descanso?". **Erro de hoje, a corrigir com a escolhida:** na
  folga a voz diz "Descansa — está tudo em dia" com o repouso por conferir. Sem código da app ainda.
- **OS PDF DOS RELATÓRIOS: A 1 E A A (escolha do Nuno, 2026-12-26; `design/pdf-3.html`), NO CÓDIGO; falta o iPhone (7.1z, 7.1ae, 7.1au e 7.1av do
  guião):** a 1 é uma folha limpa, só preto e fios finos, com o mês, o dia ou o nome em título; a A diz a hora corrigida por baixo, na linha.
  Recusadas: 2 a régua do mês · 3 os cartões da app · B a hora riscada · C a nota no fim.
  - **Uma só folha para os três papéis:** `data/paper.js` (o tamanho, a letra, o topo, os campos, os números, a assinatura, as datas por extenso). O
    registo é `data/ftlRecord.js`, a carreira `data/careerRecord.js`, a prova de um caso `data/disruption.js` (`proofOf` = o antes e o depois, a lei por
    extenso e a dúvida; estava no ecrã, em abreviaturas e sem teste). A Estabilidade (TAP) usa a mesma folha, com as linhas já escritas.
  - **O tamanho:** A4 (a expo-print, sem ordem, usa o americano). No iPhone as margens vão na opção da expo-print; no Android vão no `@page`, com a letra
    aumentada para ficar do mesmo tamanho. Um mês até 16 serviços cabe numa folha; a mais do que isso, a tabela repete o cabeçalho e a declaração vai com as somas.
  - **O que o ORO.FTL.245(a)(1) pede e faltava no registo:** a base, o início e o fim de cada serviço, e os dias sem serviço. **Convenção nossa:** não conta como dia
    sem serviço um dia com um código por conhecer nem um dia em que acaba um serviço da véspera; no mês a decorrer, a lista vai até à véspera do dia em que se faz.
  - **Erros antigos corrigidos:** as somas em decimais ("37.1 / 60 h") passam a "37 h 05 de 60 h" · nada abaixo de 8 pontos · o serviço acima do limite diz-se
    por palavras ("✕ PSV acima do limite"), e não só a vermelho · na prova dos pilotos, a assistência que muda (n.º 10) citava a regra das 2 h · os setores a
    mais ou a menos dizem quantos · "Não me chamaram de assistência" serve a quem assina, homem ou mulher (e a pergunta no ecrã também) · com a app em inglês, tocar fora de
    uma folha lia-se "Fechar" no VoiceOver · na carreira, um ano com um só mês diz "só dez".
  - **Testes que mudaram de propósito** (`test:record`, `test:career`, `test:disruption`, `test:changes`, `test:ftl`): os textos do papel antigo, e saíram os dois do número
    fantasma "'18–'26", que era do desenho antigo.
  - **Verificado:** os três papéis feitos pelos botões da app, no ensaio do computador, sem erros; 15 folhas em PDF (mês, mês cheio, ano, nome comprido, sem serviços, SNC, RDP por
    confirmar, carreira, Estabilidade; português e inglês): nada cortado, letra mínima 8, contraste ≥ 6,5. **Não testado:** o PDF feito pelo iPhone e uma folha impressa.
  - Só um calendário verdadeiro dirá se a easyJet corrige as horas de todos os voos; se corrigir, o registo de um mês passa a duas folhas.
- **A REVISÃO DE ACESSIBILIDADE DOS ECRÃS DA EASYJET (2026-12-26, pedido "sim , começa a revisao"), NO CÓDIGO; GRAVADO E ENVIADO no mesmo dia; POR VER NO IPHONE (parte 13 do guião):** os erros
  claros corrigidos em todos os ecrãs, folhas, na entrada, no bloqueio e nas janelas da conta. Medido no ensaio do computador; o VoiceOver verdadeiro só no iPhone.
  - **A letra grande não tinha limite.** O `Text.defaultProps` deixou de valer no React 19, por isso o limite de 1,4 não se aplicava. O texto vem agora de
    `components/Text.js` (`Text`, `TextInput`, `FONT_MAX`), que o tem por omissão: 77 ficheiros trocados, e o guardião não deixa importar do `react-native`.
  - **Com o VoiceOver não se conseguia** terminar sessão, apagar a conta, mudar o e-mail ou a palavra-passe (o fundo da janela era um botão que engolia o que estava
    dentro), nem chegar ao campo do código de 6 dígitos. O guardião passa a recusar um botão dentro de um botão ou de um grupo (provado com o ficheiro antigo).
  - **O que se ouvia mal:** a rota ("LIS seta para a direita OPO" → "LIS, OPO", `data/spoken.js`, golden `test:spoken`); as linhas da folha do serviço e dos Números, que
    não diziam o valor; os dias da Escala sem o dia da semana; os títulos que não eram títulos; o gráfico do voo, agora numa frase. Uma folha fecha com o gesto de sair.
  - **Erros que se viam sem VoiceOver:** uma seta sem função ao lado do nome no Perfil; o eixo do gráfico do voo com "1. 1. 2." em vez de 10, 15, 20; "1 incertos"; em inglês,
    quatro sítios diziam "PSV" em vez de "FDP" (golden no `test:homecards`); os exemplos dos campos da conta quase não se liam (contraste 2,2 → 4,5).
  - **Letra no máximo:** nada se corta nos ecrãs vistos a 375 e a 390; o que é comprido passa para a linha de baixo ou encolhe. **Toques:** todos com 44 ou mais.
  - **O Nuno disse que sim às duas (2026-12-26, "sim aos dois , grava e começa"):**
    (1) **Os textos de leitura crescem até 2×, NO CÓDIGO, por ver no iPhone (13.10 e 13.11 do guião):** explicações, a lei, avisos e notas (`<Text read>`, `FONT_READ`); os números, os
    cartões, os títulos e os botões ficam em 1,4 ou menos. A frase por baixo do título não deslizava e, a 2×, enchia o ecrã e tapava o conteúdo: acima de 1,4× passa para
    dentro da folha (`components/Lead.js`, nas sete páginas e na moldura do Perfil). O guardião recusa um texto de leitura com linhas contadas.
    (2) **AS JANELAS DA CONTA: A 1 E A "A" (o Nuno, 2026-12-26), NO CÓDIGO, por ver no iPhone (7.2, 7.2a a 7.2d, 7.17, 7.18, 13.1 a 13.3 do guião):** esboço `design/conta-3.html`. **1** uma folha com campos
    (escolhida) · **2** um passo de cada vez, como na entrada · **3** ali mesmo, dentro da folha da conta. A pergunta de sair: **A** o aviso do iPhone (escolhida) · **B** uma folha
    pequena · **C** no próprio botão.
    - **As três folhas:** `components/AccountSheets.js`; o que exigem e as três datas de apagar, em `data/accountForms.js` (golden `scripts/accountforms.test.js`, dentro do `test:lock`).
      `CenterDialog` e `ConfirmDialog` saíram do código. Sair da conta pergunta-se da mesma maneira no Perfil e no bloqueio (`data/confirmSignOut.js`), e o nome é um só: "Sair da conta".
    - **Palavra-passe:** a nova escreve-se uma só vez; a folha diz as regras todas (o esboço só dizia "8 ou mais caracteres"), e a que já se tem é recusada com essas palavras.
    - **E-mail:** dois passos em vez de três. O 6.º dígito entra sozinho; voltar atrás não obriga a pedir outro código. O tempo para reenviar passou de 30 para 60 s, que é o que o
      Supabase aceita (antes, aos 30 s dava erro).
    - **Confirmar que és tu:** continua nas três, com a palavra-passe ou um código. Confirmado uma vez, a folha não volta a pedir: um código só serve uma vez, e um erro a seguir obrigava
      a pedir outro. A meio de um pedido, a folha não se fecha.
    - **Apagar:** as três datas, a cópia dos dados ao lado, a palavra "APAGAR" escrita e 7 dias para voltar atrás. O prazo mostrado é contado no telemóvel; o que vale é o do servidor, no aviso a seguir.
    (3) **O CARTÃO DO ANO PARA PARTILHAR: A 3, "AS TUAS ROTAS" (o Nuno, 2026-12-26), NO CÓDIGO, falta o iPhone (6.10 a 6.14 do guião):** `design/ano-3.html`. **1** o sol e as horas · **2** o ano em dias, um ponto por dia ·
    **3** as tuas rotas, num mapa (escolhida). A folha é igual nas três: `PeleSheet`, o seletor "Publicação / História" e "Partilhar" no fundo, sem deslizar.
    - **Erros do cartão antigo, corrigidos:** contava a escala do ano inteiro, também o que ainda não se voou (`yearStats` não corta em hoje; provado com o motor: 5,3 h feitas,
      o cartão dizia 13,8 h); a base aparecia como o destino mais voado; e na "Story" o último destino saía cortado.
    - **No código:** o que a imagem diz é `data/yearCard.js` (só o já voado, pelo critério dos papéis que se assinam; golden `yearcard.test.js`, dentro de `test:stats`, com 320 mapas ao acaso sem
      etiquetas sobrepostas), o desenho é `components/YearImage.js` e a folha `components/YearShareCard.js`. A costa é `data/coast.json` (35 KB, o mundo inteiro, Natural Earth, domínio público;
      refaz-se com `scripts/build-coast.js`). Sem 1 h voada nesse ano, a linha "Partilhar o meu ano de voo" não aparece.
    - **Diferente do esboço:** quando a escala começa a meio do ano, a imagem diz desde quando ("de 15 a 23 de dezembro"), e as linhas do mapa são mais grossas.
    (4) **AS HORAS JÁ VOADAS E AS DA ESCALA, NOS NÚMEROS: A 1, "UMA BARRA, DOIS TROÇOS" (o Nuno, 2026-12-26; achado A-269), NO CÓDIGO, falta o iPhone (6.15 a 6.19 do guião):** `design/horas-3.html`.
    **1** uma barra com dois troços (escolhida) · **2** dois números lado a lado · **3** a conta até às 900 h. Vale para o ano e para o mês em curso.
    - **O que estava mal:** com 5,3 h feitas e dois voos por fazer, os Números diziam 13,8 h; só uma nota pequena na folha "Os limites" o explicava. (Ao mostrar o esboço do cartão do ano, disse ao Nuno
      que esse ecrã só contava o que estava feito, e estava errado.) A folha "Voo" punha também a base como o destino mais voado.
    - **Agora:** o número é o já voado; o total com a escala fica no troço mais claro da barra e por baixo dela. Os voos, os setores, os tipos e os destinos são só os já feitos, e a base não é um destino.
      No gráfico, o que falta voar é mais claro. Um ano ou um mês que já acabou tem um só número.
    - **O limite não mudou:** as 900 h contam os setores atribuídos (ORO.FTL.210, alínea b)), por isso já com a escala, e o cartão "Limites · agora" di-lo no nome. As cores também contam com ela.
    - **Onde está:** `data/flown.js` (já voado + por voar = o total do limite, ao minuto; golden `flown.test.js`, dentro de `test:stats`, com 400 escalas ao acaso) e `screens/StatsScreen.js`. O cartão do ano
      usa o mesmo critério e as mesmas contas dos destinos.
    - **Outro erro corrigido:** no ano, a linha "Per diem" dizia os voos da escala inteira ao lado de um € que só soma até ao mês em curso. Agora diz os voos desses meses.
    - **As horas cortam-se sempre para baixo**, também no mês (antes o mês arredondava).
    - **A folha "Repouso" diz o mesmo (o Nuno, 2026-12-26):** as contas ficam (a dose a mais é o lado prudente), e o texto passa a dizer que a dose de radiação, as paragens noturnas, os repousos e a
      sequência já contam com a escala por voar. Os dias de folga contam-se só até hoje, e agora lê-se "até hoje": a mesma frase juntava os dois sem os distinguir.
- **O ÍCONE DA APP: A 1, "A CAUDA E O SOL" (o Nuno, 2026-12-26), OS FICHEIROS FINAIS NO CÓDIGO; falta procurar nas marcas registadas e vê-lo na versão instalada (a lista do fim de `docs/dev-build.md`):** esboço `design/icone-3.html`, com o de hoje e o "Amanhecer" de novembro ao lado. O Nuno mandou começar
  (a pausa de novembro, "depois das conversas com os sindicatos", acabou). **1** a cauda e o sol (escolhida: o "Amanhecer" em cores lisas da app; de noite a
  cauda é branca) · **2** as asas da farda nas três cores da escala · **3** o anel do dia com o sol ao meio. Contraste: cauda/céu 9,1, cauda/sol 10,6; sol/céu só
  1,2, por isso o sol é grande e a cauda recorta-o. **Antes de ir para as lojas:** procurar nas marcas registadas (abaixo).
  - **UM desenho, todos os ficheiros:** `node scripts/build-icon.js` (reescrito; o antigo fazia a seta) escreve os vetores em `design/icone/` e os PNG de 1024 em
    `assets/`: iPhone de dia, de noite e tingido (`ios.icon`), Android com a margem e a versão de uma só cor, e o ecrã de abertura. Mudar o desenho é lá, nunca no PNG.
  - **O ecrã de abertura** passou da cor antiga (`#1B1B1B`) às do Início (`CARD.desk`, de dia e de noite), com o ícone pequeno ao centro; a barra do relógio segue o
    modo (`App.js`). Fecha o clarão antes da porta, anotado em `docs/dev-build.md` a 2026-12-24.
  - **Conferido no computador:** os PNG contra o mesmo desenho feito pelo Chrome (só diferem no fio da borda), as máscaras do iPhone e do Android, os três ícones
    gerados pelo Expo, e a Expo Go a receber a configuração sem avisos. **Por ver:** tudo num telemóvel (a Expo Go não mostra o ícone nem este ecrã de abertura).
  - **Pesquisa nas apps, FEITA (2026-12-26):** 651 ícones públicos da App Store (Portugal e EUA; 15 pesquisas de aviação, escala e sol), vistos em miniatura e os mais próximos em grande. **Nenhum junta
    a cauda e o sol.** O mais perto pela ideia e pelas cores é a **Flight Crew View** (Flight Crew Apps, LLC; também para tripulantes): um avião inteiro, azul,
    contra um sol amarelo em céu azul. Pela forma da cauda: TailTag e Solairus AMS (caudas brancas em azul-escuro, sem sol). A Jumpseat (escala) tem uma cauda a traço num anel.
  - **Pesquisa de marcas registadas, POR FAZER à mão:** o TMview não abriu no navegador automático. Procurar em tmdn.org/tmview, classes 9 e 42, pelos códigos de
    Viena 18.5 (aviões e partes de aviões) com 1.3 (sol), e pela imagem. Não foi pesquisada a Play Store nem feita pesquisa por imagem inversa (obriga a enviar o desenho).
- **A GUIA DO INÍCIO, UM BALÃO DE CADA VEZ (a 2 de `design/guia-inicio-3.html`, escolhida pelo Nuno), NO CÓDIGO (2026-12-26); falta o iPhone (4.2, 4.18 a 4.20 e 7.1·e do guião):**
  - **O que se ensina:** o número sublinhado (na 1.ª visita), a linha tracejada (na 1.ª que aparecer) e o que faz o Simular (na 1.ª folga). Nunca dois no mesmo dia. A proposta
    de novembro (a pílula do estado, o número grande, as cores e o ＋) tinha caducado.
  - **Que balão e quando:** `data/homeGuide.js`, puro (golden `scripts/homeguide.test.js`, dentro do `test:homecards`); o que já se viu guarda-o `hooks/useHomeGuide.js`. Nunca em
    serviço, sem escala, no exemplo, com o voo atrasado ou de baixa; nunca por cima de um aviso laranja ou vermelho (espera por outro dia). Fecha-se com "Já percebi", ao tocar
    em qualquer sítio ou ao sair do Início. Se o serviço começar com o balão à vista, ele sai e volta noutro dia.
  - **Diferente do esboço, de propósito:** o do tracejado diz "a app não tem a certeza", e não "falta um dado na escala": a linha de um código novo também é tracejada, e nela não
    falta nada na escala.
  - **"Guias da app", no Perfil** (a seguir ao Idioma): a folha da ideia 3 do esboço, com os três sinais desenhados e "Os sinais da Escala", que abre os balões da legenda no mês
    de hoje (só se o mês tiver serviços). `components/GuidesSheet.js`.
  - **Saíram:** a dica "Simula aqui." e `components/Tip.js` (letras de 11,5 e 9 pontos). **Corrigido no balão, também na Escala:** os botões têm 44 de alvo, com o mesmo desenho; um
    balão sozinho já não diz "1 de 1"; a letra cresce até 130 %. Em inglês, "Documents" cortava-se nos três sinais a 375: passou a "Docs".
  - Quem já tinha visto as dicas antigas (as marcas são as mesmas) só vê o balão do tracejado. A faixa tracejada DENTRO do cartão do voo não conta como linha: já diz "Limite incerto".
  - **Verificado no ensaio, com toques verdadeiros:** os três balões, fechar, tocar fora, tocar na própria linha, sair do Início, voltar no mesmo dia, em serviço, com a entrada por
    acabar; dia e noite, 390 e 375, inglês; a folha e o salto para a Escala. **Não testado:** o VoiceOver e a letra do sistema no máximo.
- **TOCAR EM "AVIÃO" ABRE A FOLGA DO AVIÃO (a W2 de `design/calma-uau.html`), NO CÓDIGO (2026-12-26); falta o iPhone (4.16 e 4.17 do guião):**
  antes do report, o cartão "Tudo a horas" abre por baixo dos três sinais uma linha com três horas (aterra ou aterrou · pronto · partes), a
  folga em palavras e a conta por escrito ("A app conta 35 min entre aterrar e ficar pronto": é da app, não da lei nem da companhia).
  - **O cartão inteiro é o botão** (um só alvo, um só elemento no VoiceOver), só quando há dados do avião. A linha é a do cartão do voo
    (`DayLine`, com `fill`). Num iPhone pequeno a folha desliza até a resposta se ver (`onReveal`).
  - **As horas:** `planeLine` (`data/flightDelay.js`, golden `test:flightstatus`), com a conta do `inboundGap`. São as do nosso aeroporto; se não
    batem com as Zulu, vão as três em Zulu. O que se escreve: `planeMore` (`data/homeCards.js`, golden `test:homecards`).
  - **Erro antigo corrigido:** um avião que fica pronto até 14 min depois da partida dava "sem dados", e os dados existiam. Diz agora quando
    chega, sem o visto, e a linha diz "Pronto 7 min depois da tua partida". A partir de 15 min é o estado Atraso, como antes.
- **"REVER A ESCALA": A 1 E A C, NO CÓDIGO (o Nuno, 2026-12-26: "1 , C"); falta o iPhone (1.3 a 1.5b, 3.7, 3.12 e 3.13 do guião):** esboço
  `design/rever-escala-3.html`.
  - **Os motivos de um dia (a 1):** uma frase curta por motivo, até dois ("e mais N motivos"), e tocar na linha abre-os por extenso, com o
    artigo. A ordem: o que passa o limite → o que o tripulante pode verificar (o posicionamento que falta, as horas dos voos) → o que só o
    calendário resolve. As frases e a ordem: `data/reviewReasons.js` (golden em `scripts/import.test.js`); os textos por extenso são os da
    Simulação (`issueText`). A linha inteira é o botão (`pressAll` do `MarkRow`).
  - **As horas que não batem certo (a C): não se corrigem à mão.** Diz-se que voo parte antes de o anterior chegar, ou onde há 10 h ou mais em
    terra (`legsClash`, `ftl/index.js`: a mesma regra das contas, que não mudaram), e o dia entra incerto até o calendário mudar.
  - **Saiu da app:** `components/DutyFormSheet.js` (o formulário antigo), `Stepper.js` e `AirportRoute.js`, que só ele usava. Ficaram
    **sem ecrã que os use**, com os testes: `data/flightDetect.js`, `data/aeTexts.js` e os ramos `edited`/`promoteMissing`/`storedFacts` de
    `data/rosterImport.js`. Apagam-se quando se confirmar que a TAP não precisa deles.
  - **Mudou face ao esboço:** um dia com as horas trocadas conta em "Incertos", em cima (`goesUncertain`), e não em "Novos": o resumo dizia
    "3 prontos" e a linha "Entra incerto". A mesma conta no primeiro arranque. O título da secção é só "Incertos".
  - **Três erros antigos corrigidos:** as horas de um voo de quatro setores cortadas a 375 · um limite passado que ficava escondido num dia a
    que falta um dado · num dia que mudou e tem avisos, o que mudou não aparecia. Duas frases dos limites incertos mandavam corrigir horas
    à mão (`data/ftlUnknowns.js`): dizem agora que têm de vir do calendário.
- **Por corrigir, pela ordem recomendada:** ~~o "Não" vermelho falso de um mês sem serviços (REC-MESLIVRE)~~ FEITO a 2026-12-25 · ~~o
  repouso mínimo com dois ou mais códigos (REP-1 a REP-5 e REP-8)~~ FEITO a 2026-12-25, com a revisão · ~~o que o conferidor do repouso
  ainda encontra, a começar pelo REP-6 e pelo que a revisão lhe juntou~~ FEITO a 2026-12-25 (à noite), com duas revisões · ~~os 6 erros
  antigos do repouso com códigos que a 2.ª revisão apontou, o código sem horas que tirava uma dúvida e o erro claro dos códigos junto
  com serviços a que faltam horas~~ FEITO a 2026-12-26 (as regras R22 a R32) · os 6 erros antigos que a 3.ª revisão anotou, os 5 que
  a 4.ª anotou e o código durante a assistência em casa do mesmo bloco (ponto 5, "Ordem recomendada": só com revisão independente no
  fim; a tabela dos códigos tira-lhes quase todo o peso) · as três causas por decidir dos códigos junto com serviços a que faltam horas
  (levam consigo 17 das 25 escalas em que o "Repouso até" aparece 2 h mais cedo do que qualquer leitura; as outras 8 e as 11 que ficam
  como no gravado estão no ponto 5, "O que as provas mostraram DEPOIS destas correções") · o sítio de um serviço
  em terra que começa durante um voo (os dois motores; prioridade baixa) · os limites com dois ou mais códigos (LIM-1, LIM-2) · o
  resto da recuperação sem códigos (bloco A).
- **OS "PORMENORES" DA SIMULAÇÃO: A 2, "SÓ A PAUSA", E O SINAL A, NO CÓDIGO (o Nuno, 2026-12-26: "2 e A"); falta o iPhone (5.9 e 5.9f a
  5.9j do guião):** esboço `design/pormenores-3.html`. Os "Pormenores" saíram da Simulação: tudo se escreve na folha do dia.
  - **A pausa longa em terra** (`data/simPause.js`, puro; caso `pause` de `data/simCases.js`): num voo de dois ou mais setores, "Pausa
    longa em terra" abre ali mesmo com "Sim, 3 h ou mais", onde (só se houver mais do que um sítio), a chegada, a saída e o alojamento. As
    horas são as desse aeroporto. Diz quando não cabem no voo ("Por acertar"), quando são menos de 3 h (não muda o máximo) e quando são
    10 h ou mais (pode ser um repouso entre dois serviços, ORO.FTL.105(6): "Incerto"). Uma pausa por dia.
  - **Horas de voo e fim do serviço** (`simHours`, `components/SimHours.js`): dois campos que só aparecem com o último calço escrito. As
    horas de voo escritas contam como certas se couberem entre a partida e o último calço; com dois setores e a pausa, calculam-se
    ("pela pausa"). O fim é o último calço mais o pós-voo do acordo, e pode-se mudar.
  - **Em terra** (`simGround`): "Há quarto ou sala para descansar" no standby de aeroporto, e "Dormes fora a seguir" no standby de
    aeroporto, no posicionamento e na formação. Num voo, a noite fora é a da rota.
  - **O sinal A** (`simSignal`): no cartão do dia, uma frase com o que ele tem de especial ("8 h de standby em casa antes · report adiado").
  - **Conferido:** 656 voos ao acaso (piloto e cabine, com e sem o Manual, vários fusos): a pausa com as horas de voo escritas dá o mesmo que
    as pernas todas escritas, 0 diferenças (`CrewPact-temp/sessao/porm2/acaso.js`). Sem revisão independente.
  - **UM ERRO DO MOTOR CORRIGIDO (golden, 2 testes novos em `test:ftl`):** um voo de dois ou mais setores que acaba noutro fuso e passa da
    meia-noite contava 0 minutos de voo depois da meia-noite quando faltavam as horas do meio. Vinha da correção do fuso do mesmo dia
    (`vooAfterMidnightMin`, `ftl/index.js`); agora reparte-se pelos troços que se conhecem.
  - **Textos cortados, corrigidos:** o motivo do "Incerto" (na folha e na troca), o título de um voo de muitos setores, o título da troca em
    inglês, e o "€" que caía sozinho para a linha de baixo no dinheiro da troca.
  - **Diferente do esboço:** "Horas de voo" e "Fim do serviço" só com o último calço escrito; num voo de um setor só aparece o fim.
  - **O que se perde:** duas pausas longas no mesmo dia, e o tempo de voo por setor (escreve-se somado).
  - **Uma pausa longa com quarto dá sempre "Incerto"**, nunca "Dentro do limite" por si: falta o tempo que o Manual de Operações desconta da
    pausa (CS FTL.1.220(b); `splitAdminMin` é null). LIS–LGW–LIS, 06:00–19:30, com 7 h de pausa: máximo entre 13 h e 16 h 15.
  - **Anotado, por fazer:** (1) "Quanto recebes" na Simulação não soma o turnaround longo dos pilotos (Art. 37.º-A), que com a pausa já se
    podia saber. (2) `components/DutyFormSheet.js` ficou só para a correção de um serviço importado (`RosterImportSheet`), ainda no desenho
    antigo e com ramos sem uso (`append`, `editExtra`): limpar quando se redesenhar.
- **AS CALCULADORAS DA LEI: A 1, "DENTRO DO DIA", NO CÓDIGO (o Nuno, 2026-12-26: "1 , e sim"); falta o iPhone (5.9 a 5.9d do guião):**
  esboço `design/calculadoras-3.html`. Num voo simulado, a folha do dia tem "Standby antes" e "Report adiado"; os outros casos só
  aparecem quando contam (o report dos pilotos na cabine, a tripulação reforçada num voo longo acima do limite, o alojamento com uma
  pausa em terra de 3 h ou mais, o prolongamento planeado e a discrição acima do limite). Tocar abre o campo ali mesmo; o veredicto
  está preso em cima. `data/simCases.js` (puro, golden `test:simsheet`) + `components/SimCases.js`.
  - **As horas do standby e a hora a que começou são o mesmo facto:** o standby acaba quando te apresentas (CS FTL.1.225(b)(5)), por
    isso uma sai da outra e do report. Ao escolher o sítio começa em 6 h (o que a lei não desconta em casa) ou na hora do standby que a
    escala tem nesse dia. Os "Pormenores" perdiam a hora do início; deixou de acontecer.
  - **A frase da conta** ("O máximo desce de 11 h para 9 h: em casa contam as horas acima de 6") compara o máximo com e sem o caso, com a
    conta do dia (`dayFtlFromDuties`), e só leva números quando são os do veredicto. Conferida em 5360 dias ao acaso: 8385 frases com
    números, nenhuma errada (`CrewPact-temp/sessao/casos/ao-acaso.js`).
  - **Os casos só contam num voo:** mudar o tipo do dia não os leva para o motor (voltam se voltares a "Voo"); o alojamento sai com o tipo.
  - **Veredictos que mudaram de texto:** com a discrição usada, "Dentro do limite" diz "PSV 9 h 10 de 9 h · com a discrição do comandante"
    (antes, nada); na cabine sem o report dos pilotos, a margem com as duas pontas (antes, nada).
  - **Saíram do código:** `components/LawCalcsSheet.js`, `FtlCalcs.js`, `CalcCard.js`, o `Seg` do `Stepper.js` e 76 textos que só elas
    usavam. **O que se perde:** escolher à mão a aclimatação "desconhecida", uma conta sem um voo simulado e a conta ao contrário do
    repouso a bordo da cabine (quanto repouso é preciso para um PSV; é do longo curso: volta com a TAP, se fizer falta).
  - **Os "Pormenores" (`components/DutyFormSheet.js`)** saíram da Simulação no mesmo dia (o ponto acima); na correção da importação mantêm os
    casos especiais.
- **CORRIGIDO: UM VOO SIMULADO QUE ACABA NOUTRO FUSO (o Nuno, 2026-12-26: "temos que corrigir isto"); falta o iPhone (5.9e do guião).** Era um
  erro antigo: sem as horas das pernas, a Simulação contava pelo relógio. LIS–PDL, report 15:00, último calço 02:30: dizia "Dentro do
  limite" (PSV 11 h 30 de 12 h) e são 12 h 30, acima. Para oeste (Açores) dizia menos PSV do que há; para leste (Madrid) dizia mais. O
  PSV e o serviço são tempo decorrido (ORO.FTL.105(11) e (12)).
  - **Como ficou:** as horas que se escrevem são as locais de cada aeroporto, como na escala. Quando os relógios da partida e da chegada
    não batem, o motor recebe as pontas com o seu aeroporto (`clockEnds`, `data/simSheet.js`). Vale para um ou vários setores, para o
    posicionamento, para um voo que parte de fora e para a noite em que a hora muda. As pernas, quando as há, mandam sempre.
  - **A folha do dia diz porquê** (`simZoneNote`): "O último calço é a hora de PDL: 1 h a menos do que em LIS."
  - **Conferido:** 24 casos novos em `test:simsheet` (200), com as contas à mão. Ao acaso: 701 dias em que os relógios batem, resposta igual à
    de antes; 595 dias noutro fuso e 398 trocas de dois dias, iguais aos Pormenores com as pernas escritas (PSV, serviço, repouso e casos
    especiais); o dinheiro não muda (36 casos). Sem revisão independente. A escala do calendário nunca teve este erro (traz as pernas).
  - **O que fica como estava:** um aeroporto que a app não conhece, ou sem a rota, conta pelo relógio. O tempo de voo sem as horas das
    pernas continua com duas pontas, mesmo com um só setor.
  - **Para a vez da TAP (não toca na easyJet):** `longestSectorOf` (`ftl/index.js`) mede o setor mais longo pelo relógio quando a perna não traz a
    hora Zulu; num GRU–LIS escrito à mão dá 3 h a mais, e as 9 h do CS FTL.1.205(c)(4) podem contar sem dever.
- **Do desenho, por fazer desde novembro (conferido no código a 2026-12-25; o Nuno perguntou o que eram):** ~~tocar em "Avião" nos três
  sinais do Início abrir a linha da folga do avião~~ FEITO a 2026-12-26 · ~~a guia do Início
  (a 2 de `design/guia-inicio-3.html`)~~ FEITO a 2026-12-26. O modo noite N3 está construído desde 2026-11-17: só falta vê-lo no iPhone.

**ONDE FICÁMOS (2026-12-23, 2.ª conversa):** o Nuno escolheu **a B** (a primeira vez, no aspeto do Início) e **a 1** (rever uma mudança por
cima do Início), leu a opinião sobre o desenho (`design/opiniao-cartoes.html`: os cartões ficam) e aprovou esta ordem:
1. ~~O laranja dos "Limites com o atraso"~~ — **FEITO.** Dentro do limite já não leva cor; extensão "!", acima do limite "✕", incerto a
   tracejado (`data/homeCards.js`, golden `test:homecards` 752).
2. ~~A 1~~ — **CONSTRUÍDA** (`components/RosterReview.js`; a pergunta da SNC vem também). A notificação do telemóvel e o sino do Perfil
   continuam a abrir na Escala. Um serviço que deixou de aparecer e não foi marcado para apagar fica no cartão, de propósito.
3. ~~A B~~ — **CONSTRUÍDA** (`screens/FirstRunScreen.js`, `components/Entrada.js`, `hooks/useCalendarLink.js`, `data/firstRun.js` com golden
   `test:firstrun`, 41): entrada com um dia de exemplo → código → liga a tua escala → qual é o calendário → confirma quem és. A escala diz
   a companhia e a base; a app não adivinha (poucos voos ou dois candidatos próximos = pergunta-se). Nada se grava antes do último botão. O
   nome escreve-se no Perfil; saíram "Conta criada" e as boas-vindas; o Face ID pergunta-se na 2.ª abertura. "Mudar de companhia" é uma
   página do Perfil desde 2026-12-23 (ponto 5).
4. ~~O dia de Atraso e a letra maior~~ — **o Nuno escolheu a A e a 1 (`design/atraso-e-letra.html`); CONSTRUÍDAS** (golden primeiro,
   `test:homecards` 766; regras em `docs/design-system.md` §14, "O atraso, agora e depois"):
   - **A, agora e depois:** o limite vive dentro do cartão do voo. À espera do avião, a pernoita e o "Possível RDP" ficam sem cor em "Depois
     do voo"; só ao aterrar sobe o cartão laranja "Para tratares" (com uma só coisa a tratar, a linha laranja de sempre).
   - **1, a margem em grande:** as legendas passam de 11 e 12 para 13 **na app toda** (`TXT3`); no cartão do dia saem as cidades por
     extenso e os códigos por cima da linha (o título diz a rota inteira; o VoiceOver continua a dizer as cidades).
   - **Um erro antigo, encontrado e corrigido** (golden em `test:flightstatus`, 87): com o voo atrasado, reabrir a app depois da hora
     **planeada** de chegada dava o dia por fechado com o avião no ar. O atraso conhecido fica guardado (`cp_livehold_<uid>`) e segura o voo
     até 1 h depois da chegada prevista (`delayHold`/`heldEndMs`, `data/flightDelay.js`).
5. **EM CURSO: passar para o desenho novo, um a um.** **As Validades: a A, por data (escolha do Nuno, 2026-12-23;
   `design/validades-3.html`), no código e por ver no iPhone.** O mais perto de caducar em grande, um cartão por data, e o que caduca no mesmo dia
   junto; a cor só no que caduca em 30 dias ("!") ou já caducou ("✕"). A carteira saiu. O que vai para onde: `data/validityBoard.js` (golden em
   `test:validities`, 267); o ecrã: `screens/ValidadesScreen.js`; a folha de juntar, corrigir e renovar: `components/ValiditySheet.js`. As contas
   dos prazos não mudaram (`data/validities.js`).
   - **"Já renovei"** entrou, porque está desenhado na A: só no que está a cor. A data nova tem de ser depois da que havia. Na cabine, a validade que
     havia entra sozinha como a anterior (o tripulante disse que renovou), e a lei decide se conta (ORO.CC.140 e) 2)). Ao corrigir continua só a sugerir.
   - **"Fiz os quatro no mesmo dia"** (aprovado pelo Nuno, 2026-12-23; só cabine): uma data para os quatro anuais (SEP, CRM, primeiros socorros,
     segurança; ORO.CC.140), em "Juntar" e no cartão de cor quando os quatro caducam juntos (este sítio não estava no esboço). Cada um segue a sua
     conta (`annualForm`): o que já havia é uma renovação, o que falta junta-se, o que já tem essa data não se mexe, e uma data mais antiga é recusada.
   - **Não estava no esboço:** vários a caducar no mesmo dia ficam num só cartão de cor, cada um com o seu "Já renovei"; o que não tem data fica
     num cartão tracejado, "Falta a data", com o que falta; "já tens" abre o que está guardado; só o passaporte, o type rating e o instrutor se repetem.
   - **Dois erros antigos, corrigidos:** o inglês de nível 6, que não expira, contava no Perfil como documento sem data (golden em
     `test:profilecards`); e arrastar uma folha para fechar e escolher "Continuar a editar" deixava-a descida (`components/PeleSheet.js`, vale para todas).
   - **Os Hotéis: a A, a próxima primeiro (escolha do Nuno, 2026-12-23; `design/hoteis-3.html`), no código e por ver no iPhone.** Os 3 níveis de
     julho (aeroporto → hotéis → ficha) passaram a **um ecrã e uma folha, com o sim dele**. Em grande, onde se dorme a seguir e daqui a quantos
     dias; um cartão da cor do repouso por pernoita marcada, com "Ligar" e "Mapas"; sem hotel guardado, um tracejado que o pede; os outros
     aeroportos em baixo. O que vai para onde: `data/hotelBoard.js` (golden `test:hotels`, 55); o ecrã: `screens/HoteisScreen.js`; a folha (ver,
     escrever, juntar outro): `components/HotelSheet.js`. As estadias e o catálogo guardado não mudaram (`data/hotels.js`).
   - **A folha a ver também abre no Início** (tocar na pernoita com hotel mostrava o formulário). Na Escala e no Detalhe continua a abrir a escrever.
   - **Saíram** `HotelStationScreen` e `HotelDetailScreen`, e com eles a nota em letra manuscrita e a lista longa das estadias com o voo e as
     noites (ficam as datas deste ano, ou a última).
   - **Convenção da app, não lei:** a noite de ontem continua "agora" até ao report do dia seguinte, ou até ao meio-dia se não houver serviço.
   - **Cinco erros antigos, corrigidos:** Milão Malpensa aparecia "Ferno (VA)" e outras cidades em inglês (os nomes em português estão em
     `data/countries.js`, `cityName`); um nome de hotel comprido ficava cortado; procurar "Londres" ou "Milão" ao guardar um hotel não dava nada;
     juntar um hotel num aeroporto que já tinha um substituía o antigo sem avisar (agora ficam os dois); e depois da meia-noite a pernoita passava a
     passada com o tripulante ainda a caminho do hotel.
   - **Verificado:** 45 suites, guardião e exportação iOS verdes. Numa página de ensaio com o ecrã verdadeiro: 11 percursos (ligar, mapas, caminho,
     tornar o atual, editar, juntar outro, apagar e desfazer, procurar, erros, guardar o que falta, apagar o único) e medidas a 390 e 375, em
     português e inglês, e de noite a 390 em português: nada cortado, contraste ≥ 4,5. **Não testado:** o iPhone, o teclado, a letra do sistema no
     máximo, e a folha aberta a partir do Início.
   - **A Família: a A, um envio, sem lista de pessoas (escolha do Nuno, 2026-12-23; `design/familia-3.html`), no código e por ver no
     iPhone.** Em grande, onde e a que horas aterras; o último voo do serviço num cartão azul com "Enviar a chegada", os outros voos de hoje, e os
     links que ainda funcionam. Dois toques em vez de quatro; para quem vai escolhe-se no iPhone. O que vai para onde: `data/arrivalBoard.js` (golden
     `test:arrival`, 69, a 46.ª suite); o ecrã: `screens/FamiliaScreen.js`; a folha, igual no Início, na Família e no Perfil: `components/FlightShareCard.js`.
   - **Muda o modelo de julho (partilhar por pessoa), com o sim dele, e os nomes saem do servidor:** a app apaga-os uma vez por conta, na primeira
     abertura com rede (`data/arrivalShares.js` · `clearFamilyNames`; se um falhar, tenta na abertura seguinte). **Os links permanentes de julho que
     alguém ainda tenha deixam de funcionar.** Por fazer depois, no servidor: tirar a tabela `family_links` e as ações de família da `share-day`.
   - **O mesmo voo leva o mesmo link**, se ainda funcionar 1 h depois de aterrar; senão cria-se outro. Um voo sai da lista 1 h depois da chegada
     prevista (convenção da app). Com um atraso que o Início já conhece, a hora é a nova, e a imagem diz a que estava.
   - **Os cinco erros, corrigidos:** "Lisbon" e "Ferno" na imagem e no link; cancelar no iPhone contava como enviado; "os nomes ficam só contigo"
     não era verdade; remover uma pessoa dizia que o link parava logo; "Enviar à João". **E mais três:** enviar na véspera dizia "O meu voo de hoje";
     um voo que passa a meia-noite dizia "Aterrou" ainda no ar; e uma falha a preparar a imagem fechava a folha sem dizer nada.
   - **Verificado:** 46 suites, guardião e exportação iOS verdes. Numa página de ensaio com o ecrã verdadeiro: enviar, cancelar, reenviar, sem rede,
     um registo antigo com nome, e a limpeza dos nomes (sem rede, com uma falha, e outra vez); medidas a 390 e 375, em português e inglês, e de noite a
     390 em português: nada cortado, contraste ≥ 4,5. **Não testado:** o iPhone, a folha aberta a partir do Início, a letra do sistema no máximo, e o servidor
     verdadeiro (a função `share-day` não foi lida; o apagar definitivo é o que está anotado desde julho).
   - **A imagem que se envia e a página ao vivo: o par 1, "o cartão do voo" (escolha do Nuno, 2026-12-23; `design/chegada-3.html`), no código, e a
     página PUBLICADA a 2026-12-23** (como publicar: ver em baixo).
     - **A imagem** (`components/ArrivalImage.js`; os textos em `data/arrivalBoard.js` · `imageText`, golden `test:arrival`, 77): a hora em grande e a
       perna por baixo; azul, e salva quando já aterrou. Cores sempre de dia: é um ficheiro, igual para todos. Com atraso, a hora grande é a nova e a
       perna leva o horário. A aterrar noutro dia, diz o dia. **Já em terra diz "já aterrou · horário"**, nunca "aterrou às": a app só sabe a hora da
       escala. Saiu a meteorologia (e o pedido que ela fazia).
     - **A página** (`web/chegada/index.html`): a hora em grande e o que falta ao lado; "Ainda não partiu", "No ar", "Aterrou"; sem hora de partida diz
       "Partida por confirmar", e passada a hora prevista sem confirmação, "Por confirmar". A noite segue o telemóvel de quem abre. A letra está
       na própria pasta (nada se pede à Google). Se o servidor falhar, fica a última hora com o "atualizado às"; com a página escondida não pede dados.
       A imagem do link (`og.png`) é nova.
     - **Verificado no computador, com respostas inventadas:** 11 estados a 390, seis deles também de noite, quatro a 320, e "no ar" a 768 e 1280: nada
       cortado, contraste ≥ 4,5, nenhum pedido a terceiros; o tempo a passar (atrasa, falha a rede, aterra, deixa de pedir). A cidade cabe numa
       linha em 8366 dos 8372 nomes do catálogo. **Não testado:** o iPhone, o WhatsApp verdadeiro e o servidor verdadeiro. **A confirmar com um voo
       real:** se a hora de partida que o servidor manda é a real ou a do horário (com a do horário, um voo atrasado no chão diria "No ar").
   - **O MENU DO VÍDEO: a B, "o círculo é a ação do sítio" (escolha do Nuno, 2026-12-23; `design/menu-dobra-4.html`), no código. POR VER NO IPHONE.**
     Não há barra: há peças soltas por cima da página. Nas quatro abas, a cápsula com as abas e o círculo de tinta do Simular. Ao entrar numa página, a cápsula
     encolhe até ser um círculo (tocar volta à aba) e abre-se a da página, com o ícone, o nome e uma linha; o círculo passa a ser a ação dali, com o nome escrito.
     - **A ação em cada sítio** (a pergunta dele: "vão estar pela app toda, certo?" — sim): Início, Escala, Números e Perfil = **Simular** ·
       Validades, Hotéis e Companhia = **Juntar** · Família = **Enviar** · Mudanças da escala (abre o caso à espera) e Estabilidade = **Prova** ·
       Biblioteca = **Procurar** · Relatórios = **PDF**. Sem nada para fazer não há botão ("O botão do menu", mais abaixo); por isso "O teu
       trabalho" e as definições não têm nenhum. O "Guardar" das definições fica escrito na página, porque grava logo.
     - **A regra para este utilizador** (a minha opinião, dita ao Nuno): o círculo nunca faz nada de definitivo ao primeiro toque; abre uma folha ou põe o
       cursor. E o menu só se dobra dentro das páginas: nas quatro abas está sempre tudo à vista.
     - **Onde está:** `components/TabBar.js` (o desenho, com o Reanimated: é a 1.ª vez que a app o usa) · `data/menuDock.js` (medidas, tempos, nomes das páginas,
       que ação em cada sítio; golden `test:menu`, 270) · `hooks/useMenuPage.js` (cada página diz a sua linha e o seu toque). O menu flutua: o fundo de
       cada ecrã usa `useTabBarSpace` (84 a contar do fundo, com linha de casa).
     - **Saíram das páginas:** o "Juntar" do topo das Validades e dos Hotéis, o botão grande do primeiro voo na Família e a barra "Gerar prova" da Disrupção e da Estabilidade.
     - **Verificado:** 47 suites e exportação iOS verdes. Num ensaio no computador, com o menu, o Reanimated e os ecrãs verdadeiros: abrir e voltar passo a passo
       (as peças nunca se tocam: 8 pontos entre elas em todos os momentos), seis toques seguidos, a página sozinha na aba, os movimentos reduzidos, todas as
       ações, 390 e 375, português e inglês, de dia e de noite: nada cortado, contraste ≥ 4,5. **Não testado:** o iPhone, a fluidez verdadeira, o VoiceOver e a
       letra do sistema no máximo (no menu cresce até 1,2 vezes, porque a peça tem altura fixa).
     - **Custos:** de uma página para outra aba são dois toques. **Risco:** duas barras em cápsula falharam no iPhone em novembro; a N2 recupera-se do git
       (`551e3c2`) se esta não passar.
     - **Visto de passagem:** a Biblioteca tinha partes do texto só em português com a app em inglês (corrigido a 2026-12-24; a TAP continua só em português).
   - **Os temporários vivem no D: (regra do Nuno, 2026-12-23):** `D:\PROJECTOS\CrewPact-temp`, nunca no C: (encheu, e foi isso que fez falhar a publicação à
     primeira). O que era deste projeto no C: foi mudado para lá.
   - **A página ao vivo está PUBLICADA em voo.crewpact.app (2026-12-23, a pedido do Nuno).** Projeto `crewpact-chegada` na Cloudflare Pages (o outro,
     `crewpact-site`, não se tocou). Publicar outra vez, daqui: `npx wrangler pages deploy web/chegada --project-name crewpact-chegada --branch main`
     (com os temporários no D:). Confirmado no ar: a página, a imagem do link e as três letras iguais às do projeto; um link que não existe diz "Este
     link não existe". A versão antiga ficou em `D:\PROJECTOS\CrewPact-temp\voo-antigo` e na Cloudflare. **Não testado:** um link de um voo verdadeiro.
   - **Para "vamos às leis":** rever o que a política de privacidade diz da família (já não há nomes no servidor), e **juntar o que passou a ficar na conta**
     (2026-12-24: mudanças da escala, casos, validades, hotéis, férias e extras do mês). Duas perguntas para o advogado em `docs/plano-troca-telemovel.md`.
   - **O TOPO DA ESCALA E DOS NÚMEROS: O MÊS É O TÍTULO (a 3 de `design/topo-uma-linha-3.html`, escolha do Nuno, 2026-12-24). NO CÓDIGO, POR VER NO IPHONE.**
     Muda a escolha de 2026-11-14 (L1, o número em duas linhas, igual nas três abas); o Início fica como está.
     - **Escala:** "Dezembro ▾" em título, que é o botão do ano em meses, e uma linha por baixo ("13 serviços · 2 pernoitas · 756,00 € per diem"). O calendário sobe 120 pontos.
     - **Números:** o mês ou o ano em título, "Ganhos brutos, estimados" (ou "incertos") na frase, e o total sozinho numa linha.
     - **Fora do esboço:** noutro mês há também o "Hoje". Entra quando cabe com o título a 29 ou mais (a 390, em todos os meses deste ano); quando não cabe, tocar outra
       vez na aba Escala volta ao mês de hoje. O ano só aparece quando não é o deste ano, mais pequeno.
     - **Onde está:** `data/homeCards.js` (`titleFit`, golden `test:homecards`) · `data/escalaDay.js` (`monthTitle`, `rosterLine`, golden `test:escala`) · `HomeTop` (`top.title`, `top.line`).
     - **Conferido no ensaio** com os ecrãs verdadeiros: 390 e 375, português e inglês, dia e noite (a noite só a 390 em português). O 60 · 56 do número grande não mudou.
     - **O teste das citações** procurava a frase antiga ("Ganhos brutos de <mês>"); segue a nova, com a mesma regra: com número, sempre brutos e estimados (ou incertos).
   - **OS EXTRAS DIZEM O QUE SÃO (2026-12-24; fecha a "letra miúda" da opinião sobre o desenho). NO CÓDIGO, POR VER NO IPHONE.** Texto e um rótulo errado, sem esboço.
     - **A linha dos Números** explicava a lei, igual em todos os meses; agora conta o que há nesse mês ("1 DDO · 1 SNC · 2 dias de doença e mais 4").
     - **O erro:** tudo o que vem da escala chamava-se "papéis e escritório", na folha dos extras e no fecho do mês do Início, mesmo um DDO, uma assistência no
       aeroporto ou uma espera longa entre voos. Agora há uma linha por tipo, com o € de cada um. **Nenhum total mudou** (1500 meses inventados, antes e depois).
     - **A regra da baixa (CT, art. 255.º)** passou para a folha, só quando há doença, com o que ela dá no total: as linhas passam a somar o total.
     - **O que o total não conta** (umas férias ou uma doença num dia com serviço, um RDP no dia de um DDO) aparecia com valor; agora diz porque não conta. No ano, a
       folha só lista até ao mês em que o total vai.
     - **Acertos na folha:** o título alinhado e com o mês em minúscula; "Dia de doença" em vez de "Dias de doença"; saiu a conta "Extras · 3", que só contava os eventos.
     - **Onde está:** `data/extrasLine.js` (os nomes e a frase) · `perdiem.monthlyAe` (`extrasItems`) · `data/stats.js` (`extrasItems`, `eventsItems`) · golden `test:stats` (217).
     - **Fica como estava:** as partes da TAP (prestação complementar, e-learning "até mais") e a linha "Subsídios", que no ano ainda gasta quatro linhas.
   - **TROCAR DE TELEMÓVEL SEM PERDER NADA (plano aprovado pelo Nuno, 2026-12-24: `docs/plano-troca-telemovel.md`). NO CÓDIGO, POR VER NO IPHONE.**
     **O Nuno correu `supabase/user-items.sql` no Supabase a 2026-12-24** e a última linha deu **true** e **1** (a proteção ligada e uma regra; dito por ele, este PC não tem sessão no Supabase). Com a app verdadeira confirma-se
     no ponto 12.1 do guião). Sem a tabela a app segue só com o telemóvel, sem erros.
     - **Vão para a conta:** as mudanças da escala, os casos, as validades, os hotéis e os eventos do mês. **A doença não** (decisão do Nuno): a app não a envia
       e a tabela recusa-a. Num telemóvel novo volta a dos últimos 12 meses, se ainda estiver no calendário.
     - **As regras:** mudou num lado, vale esse; nos dois, a mais recente; o mesmo dia ou documento escrito em dois telemóveis é um só; só se apaga na conta o que
       alguém apagou com a app aberta. O arquivo das mudanças nunca se apaga.
     - **Os textos** "só no teu telemóvel" (Validades e Hotéis) passaram a "na tua conta".
     - **Conferido:** golden `test:itemsync` (50; três telemóveis e uma conta a fingir, 10 000 passos à sorte por semente, quatro sementes); a ligação verdadeira em
       React, com duas contas no mesmo telemóvel, sem rede, sem tabela e com ficheiros estragados; o SQL num Postgres local, a tentar ler e mudar o de outra
       conta (22 provas). **Não testado:** o Supabase verdadeiro e o iPhone.
     - **Corrigido no plano:** os dados no telemóvel não são cifrados pela app (`data/secureStorage.js`, `ENCRYPT = false` desde julho).
     - **Onde está:** `data/itemsSync.js` · `data/userItems.js` · `hooks/useItemSync.js` · `App.js` · `supabase/user-items.sql`.
   - **RELATÓRIOS: a A, "o mês em cima" (escolha do Nuno, 2026-12-23; `design/relatorios-3.html`), no código. POR VER NO IPHONE.** Abre no último mês
     completo e diz o que vai no papel (serviços, horas de voo, setores); a pílula abre "Que período?" (os meses, o ano, os outros anos); o círculo
     do menu é o "PDF" (abre a folha do nome, nunca faz logo o papel). O que está por reclamar sobe para cima a laranja e leva à Disrupção desse mês; o Processo
     de carreira ficou à parte, porque nunca dependeu do mês.
     - **Onde está:** `data/reportBoard.js` (o que se diz; golden `test:reports`, 39, a 48.ª suite) · `components/PeriodSheet.js` · `screens/RelatoriosScreen.js`.
     - **Os erros, corrigidos com o golden primeiro (`test:record` 48, `test:career` 69):** o Registo e o CSV levavam serviços por fazer, nas linhas e
       nos totais; quando o último dia tinha dois serviços, os acumulados saíam a zero; e a carreira contava um voo de hoje ainda por fazer. **"Feito" é uma
       convenção da app** (o ORO.FTL.245 pede registos, não diz a hora): o serviço conta quando acaba, com o pós-voo; sem hora de fim, quando o dia
       passa. O repouso até um serviço que ainda não começou fica "—".
     - **O que não estava no esboço:** sem nada por reclamar, uma linha "Mudanças da escala · SNC e RDP, mês a mês" (senão perdia-se a entrada para os casos
       antigos); e os outros anos na mesma lista, em vez de "Outro ano". O aviso laranja olha para o mês corrente, o anterior e o período à vista.
     - **Verificado:** 48 suites, guardião e exportação iOS verdes. No computador, com uma escala inventada: o PDF do mês e do mês a decorrer (linhas, totais e acumulados somados à mão), a carreira, o CSV, a
       falha ao fazer o PDF, o ano, outro ano, sem serviços feitos, o laranja e o destino dele; 390 e 375, português e inglês, dia e noite: nada
       cortado, contraste ≥ 4,5. **Não testado:** o iPhone, a partilha verdadeira, o VoiceOver, a letra do sistema no máximo, e o CSV aberto num Excel em
       português (usa vírgulas; o Excel de cá pode esperar ponto e vírgula).
     - O aspeto do PDF e a marca da hora corrigida (ponto 7 da sessão Fable): a 1 e a A de `design/pdf-3.html`, no código a 2026-12-26.
   - **A DISRUPÇÃO: a A, "um botão de cada vez" (escolha do Nuno, 2026-12-23; `design/mudancas-3.html`), no código. POR VER NO IPHONE.** A página
     chama-se "Mudanças da escala" (no menu, "Mudanças"). O topo diz quanto há por reclamar; o caso mais recente está aberto a laranja (o que mudou, quanto vale até, o
     passo a seguir) e os outros numa linha. Confirmar abre a folha do caso com duas perguntas de sim ou não; dois "não" dão a prova (um PDF por caso);
     com a prova feita, o cartão diz onde se entrega e tem "Pôr X € no mês"; um "sim" tira o caso da lista e diz a cláusula. Tudo com "Desfazer".
     - **Onde está:** `data/changesBoard.js` (o que se diz; golden `test:changes`, 86, a 49.ª suite) · `components/ClaimSheet.js` ·
       `screens/DisrupcaoScreen.js`. As respostas ficam no telemóvel (`cp_claims_<uid>`); se a mudança voltar a mudar, a resposta deixa de contar.
     - **Os erros, corrigidos com o golden primeiro:** o que já está no mês, ou não se aplica, deixou de contar como por reclamar (aqui, nos Relatórios, no
       Início e nos Números); as respostas já não se perdem ao sair; e **a prova de um SNC já não fala do RDF**: esse formulário só existe na Cl. 67.ª, n.º 7,
       da cabine (RDP). Nem a Cl. 66.ª nem os acordos dos pilotos (Art. 63.º e 65.º) dizem por onde se pede um SNC, e a app di-lo assim.
     - **Convenção da app, não da lei:** a laranja só ficam os casos do mês corrente, do anterior e do mês de onde se veio; os mais antigos em linhas sem cor.
     - **Verificado:** 49 suites, guardião e exportação iOS verdes. No computador, com casos inventados: confirmar → prova → pôr no mês → desfazer; não se
       aplica → desfazer; o caso incerto; a falha ao fazer o PDF; piloto; sem nada; 390 e 375, português e inglês, dia e noite: nada cortado, contraste ≥ 4,5.
       **Não testado:** o iPhone, a partilha verdadeira, o VoiceOver e a letra do sistema no máximo.
     - A Estabilidade (só TAP) fica como está: é para a vez da TAP.
   - **O PERFIL: a A, "tudo em lista" (escolha do Nuno, 2026-12-23; `design/perfil-7.html`); com os cartões da 1, "grupos pequenos"
     (`design/perfil-8.html`, escolha do Nuno no mesmo dia; as outras: 2 = dois números em cima; 3 = sem cartões). CONSTRUÍDA, falta o iPhone.** O Nuno achou os cartões da A grandes, e são: 368 pontos o maior. O problema: três estilos na mesma página, a mesma coisa dita várias
     vezes (a base três, a categoria três, a companhia quatro) e os sítios mais usados ao fundo. A = tudo em lista, os seis sítios à vista já com a
     resposta (recomendada); B = um cartão azul com quem és e os sítios em mosaicos; C = três separadores. Nas três: o topo numa linha, "Mudanças da
     escala" com entrada própria, e o laranja só com alguma coisa para tratar. Na A e na C a linha da carreira com o avião sai; na B fica, dentro do cartão.
     - **No código:** o que cada linha diz decide-o `data/profileCards.js` (`profileTop` + `profileBoard`, golden `test:profilecards`), com os quadros
       das próprias páginas, para a linha e a página nunca dizerem coisas diferentes. O desenho é `components/ProfileCards.js`.
     - **Saíram do Perfil:** a linha da carreira com o avião, o bilhete preto, o cartão do acordo e os mosaicos. O contrato, a base, a largada, o
       vínculo, o pós-voo e as férias ficam em "O teu trabalho", que diz na linha quantos estão por confirmar.
     - **O laranja** só com um documento a 30 dias (ou vermelho, já caducado) e com o que está por reclamar. Com o aviso em cima, a linha das
       Validades não repete o prazo.
     - **Dois acertos de verdade:** sem voos que se possam enviar, a Família diz "envia-se no dia do voo" (dizia "sem voos marcados" mesmo com voos
       sem número na escala); e sem contrato preenchido o topo não mostra "12/12".
     - **O nome no topo** nunca se corta: inteiro, ou o primeiro e o último. Inteiro continua em "A tua conta", que passou a ter duas linhas.
     - **Verificado:** 49 suites, guardião e exportação iOS verdes. No computador, com dados inventados: cada linha abre o seu sítio, o "Enviar" abre a
       folha, os avisos levam ao caso certo; cabine e piloto, com e sem nada para tratar, sem dados, nome comprido; 390 e 375, português e
       inglês, dia e noite: nada cortado, contraste ≥ 4,5, o maior cartão com cerca de 172 pontos. **Não testado:** o iPhone, o VoiceOver e a
       letra do sistema no máximo.
   - **A opinião sobre o desenho (pedida pelo Nuno, 2026-12-23):** está bonito e é uma só app; afinar, por esta ordem: o Perfil (feito, acima), os
     dois topos grandes (duas linhas na Escala e nos Números, uma nas páginas) e a letra miúda dos Números (a explicação dos Extras).
     Os dois últimos feitos a 2026-12-24 (acima).
     - **Dois erros corrigidos:** "1 paragem noturna" e "1 dia de folga" no singular (`screens/StatsScreen.js`); e o Perfil passou a contar todos os documentos
       guardados, como as Validades (`data/profileCards.js` · `saved`, golden `test:profilecards`).
   - **"Mudar de companhia": a B, "a tua linha do tempo" (escolha do Nuno, 2026-12-23; `design/mudar-companhia-3.html`). CONSTRUÍDA, falta o
     iPhone.** As outras: A, uma página por campos · C, passo a passo com o antes e o depois.
     - **A página chama-se "Companhia"** (`screens/CompanhiaScreen.js`; Perfil → "O teu trabalho" → "Mudar ou corrigir"): um cartão por companhia e
       função, a de agora em cima, com as datas, e o calendário da escala à vista. Juntar é o círculo do menu e a página não o repete. Tocar num
       cartão corrige só esse período, ou tira-o da lista, com "Desfazer". Mudar a companhia de agora pergunta também pelo calendário.
     - **Onde se decide:** o que a folha pergunta e as frases dos meses, `data/companyBoard.js`; as contas dos períodos, `data/crewHistory.js`
       (`jobsOf` · `addJob` · `fixJob` · `removeJob`); golden `test:company` (113, a 50.ª suite). A folha: `components/CompanySheet.js`. As
       respostas são as mesmas peças da primeira vez (`components/ProfileAnswers.js`, `components/CalendarList.js`).
     - **Saíram** `OnboardingScreen` e `OptCard`. A `Porta` ficou só para o bloqueio, o Face ID e o reativar, e acabou a 2026-12-24 (abaixo).
     - **Erros antigos, corrigidos (golden primeiro).** Três eram de dinheiro: (1) com uma só companhia, corrigir a entrada para mais cedo deixava
       esses meses "antes da admissão", sem salário; (2) com um vínculo mudado, a entrada na companhia era a do último vínculo, e corrigi-la
       apagava o antigo; (3) passar de cabine a piloto na mesma companhia reescrevia a entrada, e o subsídio de férias dos meses
       de cabine desaparecia (1 205 € no exemplo). E mais três: "Estou a corrigir" apagava a companhia anterior e as promoções; juntar uma companhia
       antiga apagava a de agora; e a app continuava a ler o calendário da companhia antiga.
     - **Um golden antigo mudou** (`test:stats`, "uma só companhia"): dizia que a linha ficava igual ao corrigir a entrada. Era o erro (1).
     - **A antiguidade é da companhia:** passar de cabine a piloto na mesma não a recomeça, e a folha diz onde se muda se houve contrato novo. Nos
       pilotos da easyJet conta "a data do contrato de trabalho em Portugal" (Art. 21.º, BTE 29/2026).
     - **Limites, de propósito:** um mês é todo de uma companhia; não se junta uma companhia com data futura; a categoria, o contrato e a base de um
       período antigo só se acertam tirando-o e juntando-o outra vez (as de agora mudam-se em "O teu trabalho").
     - **O aviso da app toda** (`components/Toast.js`): letras a 14 e 13 (eram 12,5 e 11) e até três linhas de apoio, porque ao tirar um período
       diz com que companhia ficam os meses.
     - **Verificado:** 50 suites, guardião e exportação iOS verdes. No computador, com dados inventados: juntar outra companhia, a outra função e uma
       antiga; corrigir; tirar e desfazer; sem rede; 390 e 375, português e inglês, dia e noite: nada cortado, contraste ≥ 4,5.
       **Não testado:** o iPhone, o VoiceOver e a letra do sistema no máximo.
   - **O BOTÃO DO MENU: a 1, "uma coisa por página" (escolha do Nuno, 2026-12-23; `design/botao-menu-3.html`), no código. POR VER NO IPHONE.** A
     regra dele: o botão tem utilidade, e a página não repete a mesma ação. É bom para navegar: está sempre no mesmo sítio, ao pé do polegar, com
     o nome escrito. As outras: 2, uma lista quando há várias opções · 3, sempre a mesma lista.
     - **O círculo faz logo o principal e a página já não o repete.** Saíram: o "Juntar" das Validades e dos Hotéis vazios (a frase diz "toca em
       Juntar, em baixo"), o botão redondo do voo principal na Família, o cartão "Registo de tempos" dos Relatórios (o topo passou a dizer
       "Registo de tempos de novembro") e a barra "Confirmar" das Mudanças (o cartão abre-se ao tocar e diz o que falta: "falta confirmares" ou
       "prova por fazer").
     - **Sem nada para fazer, o botão sai** e o nome da página vai até à margem: Família sem voo para enviar, Relatórios sem serviços feitos,
       Mudanças sem casos, Estabilidade sem nada no mês, "O teu trabalho" e as definições. O "Simular" fica só nas quatro abas. O botão volta
       sozinho quando há outra vez o que fazer (por exemplo, com o "Desfazer").
     - **Onde está:** `data/menuDock.js` (`solo`; golden `test:menu`, 317) · `components/TabBar.js` · a página diz `press: null` quando não há nada
       (`hooks/useMenuPage.js`).
     - **Verificado:** 50 suites, guardião e exportação iOS verdes. No computador, com dados inventados: 15 páginas com e sem botão; o movimento nos
       dois sentidos, fotograma a fotograma (dentro das páginas nunca aparece "Simular"); tirar o único caso e desfazer; o PDF do registo do
       princípio ao fim; 12 páginas a 390 e a 375, em português e inglês, de dia e de noite: nada cortado, contraste ≥ 4,5. **Não testado:** o
       iPhone, o VoiceOver e a letra do sistema no máximo.
     - **De fora:** a **Biblioteca** repetia a procura (o campo e o círculo); resolvida a 2026-12-24, com o desenho novo. A
       Estabilidade também é antiga, mas só aparece com a TAP.
   - **Companhias "em breve": FEITO (pedido do Nuno, 2026-12-23: "bloqueia também"). POR VER NO IPHONE.** Só a easyJet se escolhe, na primeira vez e na
     página "Companhia". A TAP, a Hi Fly, a Ryanair, a Jet2, a Volotea e a Wizz ficam à vista num cartão "Em breve", com "A app ainda não lê a
     escala destas companhias."; tocar nelas não faz nada.
     - **Onde se abre uma companhia:** `ROSTER_READY`, em `data/rosterCodes.js` (golden `test:pdf-roster`). É a lista das que se podem escolher: uma
       companhia nova no catálogo nasce fechada, e o teste não deixa abrir uma sem os códigos da escala dela. O bloqueio é no código e não no
       catálogo da base de dados (a ideia de novembro), porque ler uma escala nova pede sempre uma versão nova da app.
     - **Na Expo Go, a TAP continua a poder escolher-se**, com a etiqueta TESTE (`ROSTER_TRIAL`), para os ensaios do longo curso.
     - **Quem já está numa companhia fechada** continua nela, com o visto, e pode mudar para a easyJet. **Quem veio de outra** não a pode juntar ao
       histórico: os meses antes da easyJet ficam sem salário, como antes da admissão. Se a escala lida for de outra companhia, a app não a propõe.
     - **Verificado no computador:** a lista na primeira vez (390×844 e 375×667, cabe inteira) e na página "Companhia", em português e inglês, de dia
       e de noite; tocar numa fechada não a escolhe; uma conta que já é da Ryanair vê o visto na sua, com a easyJet por escolher.
   - **O botão, segunda volta: a 2 nos Relatórios (escolha do Nuno, 2026-12-23). NO CÓDIGO (2026-12-24), POR VER NO IPHONE.** Página a página, a 1 e a 2 só
     diferem em duas. Nos Relatórios a 2 é melhor: "PDF" não dizia que papel fazia (o Processo de carreira também é PDF). Na Família fica a 1: envia-se
     quase sempre a última chegada, e a lista punha um toque a mais em cada dia de voo. A regra: a lista só onde há coisas diferentes para escolher.
     - **O que se vê:** o círculo diz "Fazer" e sobe dele uma lista com os três papéis pelo nome; a página mostra, um a um, os serviços que vão no papel.
     - **Fora do esboço, decidido ao construir:** num ano, a página mostra os meses; tocar num serviço abre a folha dele; a linha "Mudanças da escala" saiu
       (abre-se do Perfil) e fica só o cartão laranja, quando há o que reclamar.
     - **O Processo de carreira diz "registos desde janeiro de 2025"**, o primeiro mês que a app conhece, e não a data de entrada na companhia: o papel só leva o
       que está na app. Mudou uma frase já decidida e um golden antigo (`test:reports`).
     - **A tabela para o Excel:** as colunas separam-se conforme a região do telemóvel (";" em Portugal; com vírgulas ia tudo para uma coluna só). Entram o
       tipo e a rota, e "1 de 2" em vez de "1/2", que o Excel lê como 1 de fevereiro.
     - **Erros antigos corrigidos (golden primeiro):** o Registo 245 afirmava o repouso à volta de um código que a app não conhece (agora "—"); na madrugada do
       dia 1 não se dizia que faltava o voo de ontem; dois toques seguidos pediam o PDF duas vezes.
     - **Um código que a app não conhece (com o sim do Nuno, 2026-12-24):** pode ser um serviço que falta num papel que se assina, e nada o dizia. Agora diz-se antes
       da lista ("A 5 e 25 de novembro a escala tem um código que a app não conhece (SBYX). Se for um serviço, falta aqui e no registo. Avisa a CrewPact na Escala.",
       ou "Já avisaste a CrewPact.") e no PDF, mesmo por cima da declaração. Contam os do período que já acabaram, como os serviços; um que está inteiro dentro de um
       serviço não é um serviço em falta; um evento de mais de 24 h conta em cada dia, como os códigos conhecidos (A-229), também no mês seguinte.
       **O PDF diz só os dias, nunca o código:** o papel vai para outras pessoas, e um compromisso pessoal em maiúsculas também passa por código.
       O Processo de carreira fica como está: já diz que são só os registos da app.
     - **Um erro antigo, corrigido com o golden primeiro:** na noite da mudança da hora, as contas dos códigos novos e dos serviços sem hora de início somavam 24 h
       certas em vez de passarem ao dia seguinte, e o máximo do ORO.FTL.210 ficava 1 h ao lado (`ftl/unknownCodes.js`).
     - **A FOLGA ERRADA (com o sim do Nuno, 2026-12-24; no código, por ver no iPhone):** um dia que só tem um código por conhecer aparecia como folga, e pode ser um
       serviço. **Uma regra só para a app toda** (`isDayOff`, `data/escalaDay.js`): folga é um dia sem serviço, férias, baixa nem código, entre dois serviços conhecidos.
       - **Escala:** o dia diz "1 código por conhecer" e mostra só o cartão "Código novo"; no ano em meses contam-se; o VoiceOver diz o código.
       - **Números:** uma frase no topo diz os dias e os códigos, e que faltam nas contas se forem serviços. As folgas, a maior sequência e o repouso mais curto levam as
         duas pontas ("9 a 11"). **Dois goldens antigos estavam errados e mudaram:** as folgas do ano de teste, de 101 para 70, e as de abril sem escala, de 15 para 0
         (contavam-se como folga os dias depois do último serviço conhecido, que só não têm escala).
       - **Início:** estado novo, "Código novo" (`codigo`, `data/crewState.js`), com a hora e o código em grande. Numa folga com um código antes do próximo serviço, a
         contagem é até ele e a voz e os três sinais calam-se. Num dia fechado com um código por conhecer, "Voo feito" em vez de "Dia fechado", sem "dentro dos limites".
         "A escala mudou" diz "Agora SBYX" em vez de "Cancelado". As horas de 7 dias levam as duas pontas quando podem passar o limite. Tocar leva ao dia na Escala.
       - **Ler a escala e a primeira vez:** "Escala em dia" deixou de calar um código novo. Os códigos guardam-se em cada leitura, e não só ao importar; um código de um
         dia passado não se perde quando a companhia apaga o evento do calendário (`mergeUnknown`).
       - **Onde está:** `ftl/unknownCodes.js` (`unknownByDay`, `unknownAhead`, `mergeUnknown`, `freshUnknown`) · `data/codeText.js` (as palavras, uma vez só) ·
         `data/homeCards.js` · `data/stats.js` · `App.js` (`codesByDay`).
     - **O sinal no mês: a 1 (`design/escala-codigo-novo-3.html`, escolha do Nuno, 2026-12-24). NO CÓDIGO, POR VER NO IPHONE.** O dia que só tem um código leva o anel
       cinzento com o código por baixo; com um voo, o código é a fatia cinzenta do anel, pela hora. Fica cinzento porque é incerto, não um aviso. A explicação do dia diz
       "anel cinzento: código novo" e a guiada da 1.ª vez ganhou um balão. Um código comprido corta-se com "…", para não invadir o dia ao lado; o VoiceOver di-lo inteiro.
       (`data/escalaDay.js` · `ringOf`, `daySigns`, `legendTour`; golden `test:escala`, 150.)
     - **A Biblioteca: a A, por assunto (`design/biblioteca-3.html`, escolha do Nuno, 2026-12-24). NO CÓDIGO, POR VER NO IPHONE.** Era o último ecrã da lista com o
       desenho antigo. Três grupos em cartões pequenos (a lei, o teu acordo, os textos oficiais); cada assunto abre uma folha com os valores da tua categoria, e cada regra
       diz o valor, como se conta, um exemplo e o texto oficial, na mesma folha, com "voltar". A procura vive só no círculo do menu.
       - **Corrigido com ela:** os exemplos eram sempre de um CM, mesmo a um FA; partes do texto só existiam em português; a página repetia a procura do menu.
       - **Diferente do esboço, e porquê:** o Voluntário em folga mostra euros (188,52 € para um FA), com "1 % da base anual" por baixo; "Atraso no fim do dia" passou a
         "Mudança no dia do voo", porque a Cl. 67.ª também conta acabar mais cedo e ganhar ou perder setores; "papéis" passou a "funções" (os papéis já são os documentos dos
         Relatórios). As funções (upranker, CCLT, instrutor) só aparecem a quem as pode ter.
       - **Uma dúvida do acordo da cabine:** a Cl. 35.ª diz que o CCLT recebe "por setor voado, de acordo com o anexo I", e o Anexo I.16 diz 25,00 € por dia de treino. A
         app segue o Anexo, como já seguia.
       - **Sem categoria no perfil** diz "exemplo de FA"; **sem acordo na app** mostra só a lei e os textos; **com o acordo fora de prazo** diz que acabou.
       - **Onde está:** `data/libraryBoard.js` (golden `test:library`, 1313; as citações conferem-se em `test:citacoes`) · `screens/BibliotecaScreen.js` ·
         `components/RuleSheet.js`. O `data/infoCatalog.js` ficou só com a TAP, para a vez dela. Saiu o `InfoScreen`.
     - **A folha do serviço diz o mesmo que o Início (2026-12-24; pedido do Nuno). NO CÓDIGO, POR VER NO IPHONE.** Não há contas novas: a folha passou a usar as que
       o Início já usa.
       - **O limite:** com um código por conhecer nesse dia fica "Incerto · 1 código por conhecer", com o que falta, sem "faltam" nem "garantido". Um limite já passado
         continua a vermelho: o código não o desfaz.
       - **O repouso a seguir:** é o do `restUntilAfter`, com as duas pontas ("12 h a 18 h 30") ou "ou mais", e o motivo. Por isso a folha passa também a contar as horas a
         mais de um voo com prolongamento (num exemplo, 14 h 10 passa a 18 h 10: ORO.FTL.205(d)(1)(ii)) e a dizer a viagem que falta na escala.
       - **A régua das 24 horas:** o código desenha-se a cinzento, com o nome por baixo.
       - **No Início:** um voo já acima do limite, com um código no mesmo dia, mostrava também um cartão "Limite incerto". Já não (`dayLegal`).
       - **Onde está:** `data/serviceLimits.js` (golden `scripts/servicelimits.test.js`, 74, dentro de `test:unknown`) · `data/homeCards.js` (`dayLegal`, `restWhyText`;
         848) · `data/escalaDay.js` (`dayRuler`; 155) · `screens/DutyDetailScreen.js` · `components/DayRuler.js`.
       - **O cartão laranja "Para a lei decidir, falta 1 dado" (sim do Nuno, 2026-12-24; NO CÓDIGO, POR VER NO IPHONE):** só aparece quando o limite é mesmo
         incerto (`ctx.uncertain`, `data/dutyComplete.js`; golden `test:dutycomplete`, 58). As horas de calços que faltam pedem-se sempre. Num voo da cabine com
         dois máximos, dentro ou fora do limite, o motivo fica numa linha sem cor: "Falta a hora de apresentação dos pilotos (ORO.FTL.205(c))".
       - **O PSV da folha é o do período inteiro (2026-12-24; "continua com a correção", do Nuno). NO CÓDIGO, POR VER NO IPHONE.** A folha fazia a conta só do
         serviço aberto. Com uma assistência no aeroporto antes do voo, ou dois serviços sem repouso no meio, dizia "Dentro do limite FTL" num dia que o Início dá
         como acima. Agora usa a conta do Início (`servicePsv`, que lê os blocos do `dayFtlFromDuties`) e uma linha "Um só PSV" diz porquê e desde que horas
         (ORO.FTL.225(d); ORO.FTL.105(12); CS FTL.1.220). As contas do motor não mudaram.
         - **Conferido:** 12 000 dias inventados com um a três serviços: a folha e o Início discordavam em 1319 e agora em nenhum.
         - **A frase diz só o que se conferiu:** "PSV dentro do limite", como no Início. Os 7, 14 e 28 dias dizem-se no Início e nos Números (`limitLine`).
         - **Um standby em casa acima de 16 h** (CS FTL.1.225(b)(1)) diz-se a vermelho também na folha; só o Início e a Simulação o diziam.
         - **Sem PSV** (formação, escritório, standby em casa) já não diz "Dentro do limite": uma linha explica porque não há máximo a conferir.
         - **Dois erros de desenho, corrigidos:** nesses serviços a palavra "PSV" ficava tapada pelo texto ao lado, e o cartão do pagamento aparecia vazio quando o
           acordo não paga nada por esse dia.
         - **Onde está:** `data/serviceLimits.js` (golden `scripts/servicelimits.test.js`, 90) · `screens/DutyDetailScreen.js`.
       - **A fadiga estimada conta com o período inteiro (2026-12-24; "grava e continua", do Nuno). NO CÓDIGO, POR VER NO IPHONE.** Contava só o serviço aberto,
         na folha e na Simulação: um voo depois de 4 h de assistência no aeroporto dava "Baixo" (7) e dá "Moderado" (47). O modelo e os pesos não mudaram, só o que
         entra nele. É uma estimativa da app, não é lei.
         - **Com um código por conhecer no dia não se estima**, na folha nem na Simulação: o período pode ser maior. Numa troca de vários dias também não se diz
           qual é o mais cansativo.
         - **Conferido:** um serviço sozinho dá o mesmo de antes (4000 dias inventados, 0 diferenças); a folha e a Simulação discordam em 3 de 2919 dias, todos do
           mesmo caso raro (duas assistências coladas no aeroporto, sem voo).
         - **Onde está:** `ftl/index.js` (`fatigueFromBlock`; `test:ftl`, 1021) · `data/serviceLimits.js` (91) · `data/simSheet.js` (115).
         - **O repouso que conta é o que houve antes do voo (2026-12-24; "sim", do Nuno).** Entrava o repouso mínimo da lei a seguir ao serviço, e uma noite fora
           somava sempre 10 pontos. Agora entra o repouso verdadeiro da escala: 10 h somam 10 pontos, 12 h ou mais não somam nada. Quando não se sabe, não conta:
           sem serviço antes, com um código por conhecer pelo meio, com uma viagem que falta, sem horas, ou com uma chamada na assistência.
           - **Conferido:** a folha e a Simulação deram o mesmo em 6000 voos inventados. Testes antigos mudados: o "repouso mínimo do período inteiro" do golden.
           - **Onde está:** `data/today.js` (`restBeforeSure`) · `data/serviceLimits.js` (`serviceFatigue`; 97) · `data/simulation.js` (128) · `ftl/index.js`.
     - **A faixa "sem ligação" dá lugar aos ecrãs (2026-12-24). NO CÓDIGO, POR VER NO IPHONE.** Era uma camada por cima da app: tapava o topo de cada ecrã e pintava de
       escuro a zona do relógio do iPhone, que de dia também é escuro. Agora é uma pílula de tinta por baixo do relógio, e o conteúdo desce a altura dela (25 pontos).
       Vale para todos os ecrãs de uma vez, porque a faixa os envolve (`components/OfflineBanner.js`, `App.js`). A letra passou de 11 para 13.
       - **Verificado no computador:** Início, Escala, Validades e Perfil, 390 e 375, português e inglês, dia e noite: nenhum botão tapado e nada cortado.
     - **Os lembretes e o sino contam com os códigos novos (2026-12-24; pedido do Nuno). NO CÓDIGO, POR VER NO IPHONE** (o sino vê-se na Expo Go; os
       lembretes só no dev build, `docs/dev-build.md` ponto 1).
       - **O sino:** "Código novo · SBYX", com o dia e as horas, neutro; tocar abre a Escala nesse dia. O "Mês fechado" diz os códigos que podem faltar nas
         contas. "Limite incerto" (neutro) quando 7, 14 ou 28 dias só passariam o limite se o código fosse um serviço.
       - **Os lembretes:** o do serviço diz o código desse dia, um dia só com código tem o seu, e uma leitura do calendário com um código novo avisa logo. A
         hora não mudou: véspera às 20:00, ou 3 h antes se for hoje. É convenção da app.
       - **Um erro antigo, encontrado e corrigido:** com a escala a mudar duas vezes seguidas ficavam avisos em duplicado, e desligar os lembretes a meio não os
         tirava. As marcações passaram a fazer fila, e só a última conta.
       - **Onde está:** `data/reminderPlan.js` (novo, o que se marca e quando) · `data/reminders.js` · `data/notifications.js` · `components/NotificationsBell.js`
         · `App.js`; golden `test:notifications`, 55.
     - **A Simulação, a Família, a tabela e a cópia dos dados contam com os códigos novos (2026-12-24; "continua", do Nuno). NO CÓDIGO, POR VER NO IPHONE.**
       - **A Simulação** já os contava no repouso e nos 7, 14 e 28 dias. Faltava o próprio dia: um serviço simulado num dia com um código diz "Incerto" e o
         código, em vez de "Dentro do limite" (um limite já passado continua a vermelho). Uma **Folga** simulada deixa o dia livre também do código: "No lugar do
         código SBYX", com o aviso de que a app não o conhece e, no dinheiro da troca, "sem contar o que o código SBYX possa pagar". As contas da lei são as mesmas.
       - **A Família** já não diz "Hoje não tens voo" num dia com um código: diz o código e que, se for um voo, a app não consegue enviar a chegada.
       - **A tabela para o Excel** tem uma linha por código que já passou ("código por conhecer (SBYX, 18:00–22:00)"), com os setores e os minutos vazios.
       - **A cópia dos teus dados (RGPD, art. 15.º e 20.º)** devia levar tudo e deixava de fora: os códigos por conhecer, o 2.º serviço de um dia, as validades, os
         hotéis, os casos e as mudanças da escala, o nome e o número dos papéis, os links da chegada, o calendário e a data da largada. Agora leva-os. Ficam de fora
         o que se experimentou na Simulação, as preferências (língua, bloqueio, lembretes) e as marcas internas da sincronização.
       - **Os Hotéis não precisam de nada:** as pernoitas vêm das rotas dos voos, e "nenhuma pernoita marcada" é verdade.
       - **O Perfil** lê agora o nome e o número pelo mesmo caminho dos Relatórios (`data/secureStorage.js`); hoje davam no mesmo.
       - **Onde está:** `ftl/unknownCodes.js` (`unknownWithout`; `scripts/unknown-codes.test.js`, 119) · `data/simulation.js` · `data/simSheet.js` (`test:simsheet`, 113)
         · `data/arrivalBoard.js` (`test:arrival`, 78) · `data/ftlRecord.js` (`doneCodes`, `dutiesCsv`; `test:record`, 74) · `data/dataExport.js` (golden, 35).
     - **As três contas dos códigos por conhecer (sessão Fable 5.2, 2026-12-24; "vamos a esses calculos", do Nuno). NO CÓDIGO, POR VER NO IPHONE.**
       Golden primeiro em tudo. No fim, revisão independente (4 revisores e 4 verificadores, Opus): cerca de 30 achados confirmados, corrigidos nesta
       mesma sessão; o que não se corrigiu está em "Por fechar", mais abaixo. Regra de sempre: "certo" e "curto" só o que o é em TODAS as leituras de
       um código (nada · serviço em terra · voo); o resto diz-se com as duas pontas e o motivo.
       - **1 · Os códigos sem as duas horas contam nos limites e no repouso.** Um código só com o início, com o início igual ao fim, ou sem horas
         não entrava em conta nenhuma: os 7, 14 e 28 dias, o repouso e a recuperação davam por certo um período que podia ter mais um serviço. Agora
         conta, **só no máximo**, o tempo que pode ter ocupado: sem hora de início, o dia local inteiro (ORO.FTL.105(15)); com início e sem fim, dessa
         hora até ao serviço seguinte da escala, ou 24 h depois. **É convenção da app** (a lei não dá teto ao período de serviço, ORO.FTL.105(11)), e
         as frases dizem-no. No mínimo não conta nada.
         - O tempo do código junta-se ao dos serviços conhecidos sem contar duas vezes (a união, `unknownDayMax`); um dia local nunca leva mais do que as
           suas 24 h de dúvida (`capDayMax`); e o **tempo de voo separa-se do de serviço**: um código dentro de uma assistência no aeroporto não
           acrescenta serviço (ORO.FTL.225(c): já conta por inteiro), mas pode acrescentar voo (ORO.FTL.210(b)).
         - O repouso e a recuperação fazem-se **por leituras**. "O dia inteiro" é o que mais pesa nas somas, mas a passagem de um fim tardio para um
           início matinal depende da hora a que o serviço começa (CS FTL.1.235(a)(1)): um código sem horas lê-se também "de manhã cedo" e "ao fim do
           dia". Quando o número não é nem um mínimo nem um máximo, a resposta diz o motivo sem número ("Incerto · código ZZ de 02/07 antes do report").
           "Pelo menos" só quando o início não se sabe; até um serviço só com a hora dos calços é "no máximo". As noites seguidas com 4 ou mais
           setores também contam com um código sem horas.
         - **A leitura do calendário** (`unknownDaysOf`, `data/calendarParse.js`): um evento COM horas usa as suas (e não as que estejam escritas no
           texto); um de dia inteiro usa as do texto; só com "RP 05:40" começa nessa hora e não tem fim; as horas em Zulu leem-se; e um evento de dia
           inteiro de **vários dias** fica em CADA dia (ficava só no 1.º).
         - Um dia com as DUAS razões (um código e um serviço a que faltam horas) conta nas duas, e a frase não o esconde.
       - **2 · As 900 h do ano civil** (ORO.FTL.210(b)(2): "in any calendar year"). A folha "Voo" dos Números dizia "faltam N h" pelas horas certas,
         mesmo com um código que pode ser um voo. Agora o que falta vem do motor (`flightYearWindow`), como os outros limites: se só o máximo possível
         passa as 900 h, diz "incerto · até", com o motivo por baixo. Os Números abrem no ano em curso (com a escala de janeiro já lida abriam no
         seguinte), e o VoiceOver lê o que falta e o motivo (`Field` ganhou `a11y`).
       - **3 · As pernoitas pagas** (`awayNightsRange` e `nightsLine`, `data/perdiem.js`). Paga-se o que é certo em todas as leituras do código e
         diz-se até onde pode ir, com o motivo. Pilotos: Art. 39.º e 44.º (a dúvida D15 do pacote do advogado continua aberta); cabine: Cl. 56.ª, que
         passa a ser citada na frase. Os motivos:
         - *serviço em terra* (só pilotos): um código num dia do meio de uma estadia é "o dia seguinte com serviço", e a estadia não se presume → "1 a 3".
         - *o regresso no mesmo dia*: um código DEPOIS do voo, no dia da ida, pode ser a volta à base. A noite marcada só é certa se o serviço seguinte
           com rota parte de onde se dormiu → "0 a 1". **Antes pagava-se como certa.**
         - *a ida à base e a volta*: códigos em dois ou mais DIAS de uma estadia; as noites entre o primeiro e o último saem do certo (cabine: "2 a 3").
           **Antes pagavam-se.** Um só dia de código não quebra a cadeia.
         - *um voo ou um posicionamento*: a estadia não se presume (o serviço seguinte parte de outro sítio, ou não existe) e há um código depois da
           noite marcada, que pode ser a saída de lá. No máximo contam as noites até à véspera dele, ou até à véspera do serviço seguinte se esse parte
           de outro aeroporto que não é a base → "1 a 3" (dizia "1", como certo). Sem a base no perfil fica o maior dos dois.
         - O que o código pagaria POR SI se fosse um voo (setores, per diem, a noite do próprio dia) não entra: é o aviso geral de que pode faltar um serviço.
         - **Um erro antigo, que pagava a mais (corrigido):** com a ida de manhã e o regresso CONHECIDO à noite do mesmo dia, pagava-se essa noite e ainda
           os dias seguintes passados em casa (no caso da revisão, 4 noites: 364,80 € a um FO, 184,00 € a um FA). Conta agora o ÚLTIMO serviço com rota do dia.
         - **O "no máximo" do mês** (com a base incerta) soma o que as parcelas podem acrescer, igual no Início e nos Números (`data/moneyRange.js`).
           Faltavam-lhe as pernoitas em dúvida e, já de antes, o posicionamento da cabine e os subsídios em duas pontas.
         - **O oráculo das leituras** (no golden, `scripts/dinheiro-menos.test.js`): em escalas ao acaso, cada código é trocado por tudo o que pode
           ser (nada, serviço em terra, voo para qualquer sítio, ida e volta) e a conta de sempre (`awayNights`) corre sobre cada leitura. O "certo"
           tem de ser pago em todas, e cada noite em dúvida nalguma. Não olha para os motivos: é a regra "nunca a mais" posta à prova por fora.
           No teste, 300 escalas; fora dele correu em 3 500 (cerca de 295 mil leituras) sem uma falha. A conta de antes falha em 368 de 1 200.
         - A linha da Escala diz as duas pontas só com acordo da easyJet; na TAP (paga por dias de calendário) e sem acordo fica a escala conhecida.
           No fecho da TAP, o rótulo volta a contar as noites fora.
       - **Testes antigos mudados de propósito (dito ao Nuno):** em `test:unknown`, "máximo por dia local" e a leitura "serviço em terra" passam a
         contar o código sem horas; em `test:record`, "num código novo de hoje, a dúvida fica" punha 60 h de código num só dia, que o teto das 24 h
         já não aceita (passou a 15 h por cima de uma semana carregada, mais um teste do teto).
       - **Verificado:** as 52 suites passaram com o código final e a exportação para iOS passou antes dos últimos acertos de comentários e de testes (2026-12-24). Ensaio no computador com os ecrãs verdadeiros e uma escala inventada: os
         Números (mês e ano), a Escala, o fecho do mês e a folha "Voo" do ano, a 390 e a 375, em português e em inglês; de noite só um caso (375, em
         inglês); nenhum texto cortado. Dos motivos das pernoitas viram-se três no ecrã (serviço em terra, o regresso no mesmo dia, a ida à base e a
         volta); o do voo ou posicionamento só passou nos testes. O calendário de teste (`docs/kit-teste/`, gerado para 23/12, com uma estadia em
         Madrid de 17 a 20 de dezembro e o `XGND` a 18) passou pelo caminho da leitura numa sonda: 12 dias novos, o piloto vê "2 a 4 pernoitas" em
         dezembro e a cabine "4 pernoitas". **Não visto:** iPhone, VoiceOver, letra do sistema no máximo; a folha "Voo" incerta do ano não se vê com
         o calendário de teste. `test:vigencia` avisa, sem bloquear, que o Reg. 83/2014 e a CS-FTL.1 foram reverificados há mais de 6 meses.
       - **Onde está:** `ftl/unknownCodes.js` (`unknownLoose`, `unknownMaybe`, `unknownDayMax`, `capDayMax`, `knownAround`; `test:unknown`, 230) ·
         `data/calendarParse.js` (`unknownDaysOf`; `test:calendar`, 83) · `ftl/index.js` · `ftl/calculators/` (`cumulativeCalculator` com `missOf`,
         `recoveryCalculator`, `flightTimeCalculator` com `flightYearWindow`) · `ftl/validators/validateLimits.js` · `data/today.js` · `data/hojeItems.js` ·
         `data/simulation.js` (128) · `data/ftlRecord.js` (`test:record`, 77) · `data/perdiem.js` (`nightAnchors`, `awayNightsRange`, `nightsLine`;
         `test:dinheiro-menos`, 372) · `data/moneyRange.js` (novo) · `data/stats.js` (`test:stats`, 233) · `data/homeCards.js` (`test:homecards`, 868) ·
         `data/escalaDay.js` (`test:escala`, 169) · `ae/easyjetSnpvac.js` e `ae/easyjetSpac.js` (`NIGHT_STOP_CITE`) · os ecrãs da Escala, do Início e dos
         Números · `components/Field.js` · `components/NotificationsBell.js`.
       - **Por fechar** (anotado, não corrigido):
         - os códigos CONHECIDOS num evento de dia inteiro de vários dias contam só o 1.º dia (`mapNonFlightDays`), o mesmo limite que se corrigiu nos
           desconhecidos;
         - nos dias que já passaram, uma leitura nova com horas diferentes do mesmo código pode deixá-lo em duplicado (`mergeUnknown`; a união não conta
           o tempo duas vezes);
         - um código todo dentro de um serviço em terra entra no motivo das 900 h, mas a Escala não o mostra (mostrá-lo punha "código novo" em cada
           subevento de um dia de formação: decidir com o Nuno se algum dia aparecer);
         - a resposta "Pernoita: Sim" dada à mão num serviço não fecha a dúvida do regresso no mesmo dia: a marca não se distingue da que vem da leitura
           da escala (precisava de um campo novo, também na conta);
         - o Registo de carreira usa as noites fora da escala conhecida, sem a dúvida dos códigos;
         - **para a vez da TAP:** `tapCalendarDays` não lê os códigos; o per diem e os extras da TAP também têm máximo (`perDiemMax`, `extrasMax`) e não
           entram no "no máximo" do mês.
     - **À ESPERA DA LISTA DO NUNO: a tabela dos códigos da easyJet.** É a peça dos pontos 1, 2, 5 e 6 da sessão Fable, "à espera dos códigos
       da easyJet". **O Nuno, a 2026-12-24: "vou ter uma lista mais tarde com os códigos todos certos e te envio"; e, sobre juntar códigos a
       partir dos acordos, "melhor esperar pelo calendário verdadeiro".** Fica então assim: um código novo só entra com um exemplo de um
       calendário verdadeiro ou com a legenda (a regra de `docs/verificacao-calendario.md`); o acordo de empresa sozinho não chega como fonte.
       Feito a 2026-12-24: a leitura dos três acordos, código a código (fica como referência, abaixo). Nada mudou no código.
       - **Postos e retirados no mesmo dia:** `WDO` como folga (os «wrap days off» dos pilotos "integram o direito legal dos pilotos a dias de
         descanso anuais", BTE 29/2026, Art. 73.º, n.º 1; a cabine escreve `WD/O`, que a app já lê) e `ALVE`, `PALV`, `ULV` como ausência ("LVE,
         ALVE, PALV, ULV ou qualquer outro código de licença ou ausência", Art. 60.º, n.º 9, a)). A alteração e os testes ficaram guardados em
         `D:\PROJECTOS\CrewPact-temp\sessao\codigos\quatro-codigos.patch` (pasta temporária), para quando houver o calendário verdadeiro.
         O `RESF` não é folga: "não será considerado como D/O" (Art. 60.º, n.º 12).
       - **O que a app faz hoje com cada código** (sonda de 2026-12-24, evento com horas): já lidos — `SBY`, `ADTY`, `ASBY`, `STBY` (assistência
         no AEROPORTO), `HSBY` (em casa), `WD/O`, `GDO`, `LVE`, `D/O`, `SICK` (folga ou ausência), `OFC4`/`OFC8` (terra). Caem em "código por
         conhecer" (o dia fica incerto): `ESBY`, `LSBY`, `RESF`, `EMED`, `OLAD`, `OLAC`, `UNN`, `UNNU`, `WDO` (sem barra), `ALVE`, `PALV`,
         `ULV`, `DDO`, `IDO`, `WIDO`, `WFLY`, `LATE`, `NSO`, `UNCT`, `RFSD`, `DECL`, `UNFT`, `RCON`, `SOC`, `EXPD`. De dia inteiro e sem
         horas, um código que a app não conhece é ignorado.
       - **O que os acordos dizem** (linhas do `.txt` em `fontes/ae-easyjet/`):
         - `EMED`: cabine — 60 min no local de trabalho ou 120 min fora, "tempo efetivo de trabalho", "adicionado mais tarde à escala… em
           data operacionalmente viável" (a hora do evento pode não ser a do exame); pilotos — "extensão de serviço com a duração máxima de 60
           minutos" (BTE 29/2026, n.º 5 do artigo dos exames médicos).
         - `UNN` / `UNNU` (só cabine): dia de crédito sindical pago, **3 setores nominais** / atividade sindical não paga.
         - `OLAD` / `OLAC` (só pilotos): tempo registado na escala para a autoaprendizagem (e-learning); sem pagamento.
         - `SOC` / `EXPD` (só pilotos, 2026): **2 setores nominais** por ocorrência, "exceto quando imputável" ao piloto (Anexo I.16). O
           acordo não diz o que são.
         - `LATE`, `NSO`, `RCON`, `UNCT`, `DECL`, `RFSD` (só cabine): uma destas indicações na escala tira o direito ao RDP (Cl. 67.ª, n.º 2).
           O acordo não diz o que cada uma é.
         - `DDO` / `IDO` / `WIDO` / `WFLY`: são pagamentos ligados a um dia de folga (pilotos: Anexo I.12; cabine: Cl. 68.ª e 69.ª), não serviços.
           Num dia `WFLY`, as horas de voo do piloto não contam para os limites de horas do Art. 61.º.
         - `RESF` (só pilotos, padrão 4-4, não estava na lista do Nuno): 12 por ano, 2 por mês; pode ser "como serviço STBY a partir das
           04:30 LT" ou 90 minutos dentro da 1.ª folga; não é folga.
         - **Não estão em nenhum acordo:** `ESBY`, `LSBY`, `UNFT`, e também `SBY` e `HSBY`, que a app já lê.
       - **A ver na lista do Nuno (só um tripulante ou uma escala verdadeira fecham):** (1) `SBY`, `ESBY` e `LSBY` são em casa ou no aeroporto? — é a mais importante:
         a app lê hoje o `SBY` sozinho como assistência no AEROPORTO, que conta como serviço, e em casa não conta (já anotado como leitura por
         confirmar, A-083); (2) em que eventos aparecem `LATE`, `NSO`, `UNCT`, `RFSD`, `DECL` e `RCON` (num evento próprio, ou no título do
         serviço?); (3) como vem escrito o título de cada código; (4) o que são `SOC` e `EXPD`; (5) como aparecem `RESF`, `DDO`, `IDO` e `WFLY`.
       - **Perguntas de lei, a ver ANTES de dar um tipo** (ORO.FTL.105 e `fontes/easa/`; não convencionar): `EMED` é "serviço" para o FTL
         (o acordo diz "tempo efetivo de trabalho", que é direito do trabalho)? A atividade sindical (`UNN`, `UNNU`) é tempo livre de serviço
         para a recuperação? `OLAD`/`OLAC` é "receber formação" (ORO.FTL.105(10))? O `RESF` é assistência ou reserva?
       - **Uma peça que falta ao motor:** um código que a app conhece mas cuja leitura a lei não fecha (o `ESBY`: assistência, em casa ou no
         aeroporto; o `EMED`: nada ou serviço em terra, nunca um voo). Hoje só há "conhecido" ou "por conhecer" (este lê-se como nada, terra ou
         voo). A recuperação já lê cada código com as SUAS leituras (`unknownReadings`); o repouso mínimo e os limites ainda não (o bloco B
         de "POR CORRIGIR, da mesma sessão"). As duas coisas fazem-se juntas.
       - **As notas completas da leitura** estão em `D:\PROJECTOS\CrewPact-temp\sessao\codigos\leitura.md` (pasta temporária).
     - **A RECUPERAÇÃO LÊ CADA CÓDIGO POR SI (sessão Fable 5.2, 2026-12-24; "corrige isso primeiro", do Nuno). NO CÓDIGO, POR VER NO IPHONE.**
       Era o erro visto ao medir o calendário de teste: `recoveryIssues` lia os códigos por conhecer todos como nada, ou todos como um serviço, e
       faltava a leitura em que UM é serviço e o outro não. Golden primeiro; no fim, 2.ª revisão independente (6 revisores e 6 verificadores, Opus).
       - **O que mudou.** Cada evento de código dá as SUAS leituras (`unknownReadings`, `ftl/unknownCodes.js`): nada, serviço em terra ou PSV; sem
         as duas horas, as pontas das convenções (o dia inteiro · cedo · tarde · de madrugada · até ao serviço seguinte ou 24 h). A conta
         (`data/recoveryReadings.js`, nova) percorre a escala linha a linha com o estado do motor (`recoveryStart`, `recoveryStep`, `recoveryEnd`,
         `ftl/calculators/recoveryCalculator.js`) e junta as leituras de todos os códigos: um aviso é POSSÍVEL se alguma leitura o dá e só é
         CERTO se todas o dão, em todas as corridas (tipo de horário × aclimatação). Cada aviso diz os códigos de que depende (`unkCodes`).
       - **Códigos sem as duas horas.** As leituras são pontas, não todas as horas possíveis: o que um código destes pode mudar nunca sai certo,
         e o troço da escala que ele deixa por conferir tem aviso próprio (`recoveryUnread`): "entre 17/12 e 30/12 não se consegue conferir a
         recuperação: falta a hora de fim ao código XGND".
       - **O teto.** Acima de 2 000 estados a app não lê os códigos um a um: nada sai certo e diz "há demasiados códigos que a app não conhece".
         Medido no PC: 4 códigos sem horas no mesmo dia e 8 em dias livres seguidos ainda se leem (cerca de 0,1 s); 5 no mesmo dia e 12 seguidos
         passam o teto. Um ano com 69 códigos: cerca de 50 ms. **Não medido no telemóvel.**
       - **Incluído a mais, dito ao Nuno (T-2, erro do motor, sem códigos):** o repouso conta do fim MAIS TARDIO dos serviços que uma chamada não
         corta. Com um serviço escrito dentro de outro (uma formação e uma parte dela à parte) contava do fim do último a começar, e inventava uma
         recuperação. Contra a versão gravada, em 6 500 escalas ao acaso, os avisos só mudam nas escalas que têm um serviço assim.
       - **A noite local com códigos sem horas (três buracos que o oráculo reforçado apanhou, fechados):** a leitura "de madrugada" (o código pode
         ser o serviço noturno antes do matinal conhecido do mesmo dia); a leitura "cedo" começa quando acaba o serviço que ainda decorre às
         05:00; e um código por cima de uma assistência com um voo matinal lá dentro, ou fora da base, fica sempre por conferir.
       - **Golden antigo mudado de propósito (dito ao Nuno):** em `scripts/unknown-codes.test.js`, o caso do código sem horas entre um tardio e um
         matinal: a noite local passa a contar-se a 08/07 e junta-se o aviso próprio do troço.
       - **A frase com dois ou mais códigos mudou (o teste primeiro):** dizia "(depende dos códigos X e Y que a app não conhece: se forem
         serviços, contam)", e o aviso pode só existir quando UM é serviço e o outro não. Agora: "(depende do que forem os códigos X e Y, que a
         app não conhece)". Com um só código fica como estava ("se for um serviço, conta").
       - **A 2.ª revisão independente:** 34 achados, corrigidos todos menos quatro (o T-3, o T-5, o L12 e o teto, V4: na lista de baixo). A troca
         de serviços na Simulação (`simSequence`) continua sem golden para o aviso próprio.
       - **O oráculo (no golden, `scripts/recovery-readings.test.js`, 136 asserções):** escalas ao acaso lidas de TODAS as maneiras, uma combinação
         de cada vez, contra a conta da app — 293 escalas, 9 236 leituras; para os códigos sem horas, horas ao acaso (1 176 amostras) e apontadas
         às fronteiras (3 242); em 127 escalas confere também os códigos nomeados e os números. Fora do teste: 680 escalas com 170 966 amostras
         apontadas e uma grelha de 30 em 30 minutos com 187 661, sem um erro.
       - **Verificado (2026-12-24):** as 52 suites e a exportação para iOS com o código final. Fora da recuperação nada mudou: o repouso mínimo e
         as leituras dos códigos, comparados com a versão gravada em 595 escalas (170 752 comparações), dão o mesmo. No ensaio com os ecrãs
         verdadeiros e o calendário de teste, a Simulação de um voo a 29/12 diz "Incerto · a recuperação não se consegue conferir: falta a hora de
         fim ao código XGND" (390 em português; 375, de noite, em inglês). **Não visto:** iPhone, VoiceOver, letra do sistema no máximo; a janela
         "Rever a escala" não foi aberta no ensaio: a linha de cada dia foi calculada por sonda, como o componente a calcula, na versão
         gravada e na de agora (e `test:import`, 185).
       - **NA JANELA "REVER A ESCALA" (calendário de teste, por sonda):** só muda a linha de 27/12, que passa a dizer "incerto — mais de 168 h
         sem repouso de recuperação (depende do que forem os códigos XGND e SBYX, que a app não conhece)". Antes dizia "parte de LIS, mas o
         serviço de 26/12 acabou em OPO — falta um posicionamento na escala?": esse motivo continua lá, mas a janela só mostra o PRIMEIRO de
         cada dia. Pela mesma razão, o aviso próprio do troço (17/12, e 24/12 ao aceitar a mudança do passo 3) é o 2.º motivo e não se vê.
         **POR DECIDIR com o Nuno (guião, 1.4): que motivo aparece quando um dia tem dois, ou os dois.**
       - **No calendário de teste:** as 168 h a 27/12 ficam incertas, com os dois códigos nomeados (`XGND` e `SBYX`), e de 17 a 30/12 a recuperação
         fica por conferir (falta a hora de fim ao `XGND`).
       - **ONDE SE VÊ, E ONDE NÃO.** Vê-se na Simulação e ao rever uma mudança da escala. **No Início não se vê:** o "Tenho descanso?" só sobe a
         cartão quando é um "Não" certo (decisão de desenho de novembro: o incerto fica neutro, sem cartão). Com esta correção, o que era dado por
         certo sem o ser passa a incerto e deixa de aparecer; a dúvida só tira o "repouso acima do mínimo" do cartão da véspera.
         **POR DECIDIR com o Nuno: dar um lugar à recuperação incerta no Início (3 esboços, numa sessão Opus).**
       - **O guião do iPhone estava errado na parte 8 (desde 23/12):** a coluna "Tenho descanso?" tinha respostas que o Início não mostra quando são
         só "incerto". Refeita com o que o ensaio mostra; o 8.7 ficou marcado como erro conhecido (REP-8, abaixo). Entraram o 5.12 (a
         Simulação) e o 8.7a (a pergunta do lugar no Início), e o 1.4 mudou (a linha de 27/12).
       - **Onde está:** `data/recoveryReadings.js` (novo) · `ftl/calculators/recoveryCalculator.js` · `ftl/unknownCodes.js` (`unknownReadings`,
         `withReading`) · `data/today.js` · `data/hojeItems.js` · `data/simulation.js` (`test:simsheet`, 115) · `data/rosterImport.js`
         (`test:import`, 185) · `scripts/recovery-readings.test.js` (136; corre dentro de `test:unknown`, com os 232 de `unknown-codes`).
     - **OS 2 DIAS LOCAIS DUAS VEZES POR MÊS: AS DUAS CONTAS (o REC-MESLIVRE; sessão Fable 5.2, 2026-12-25; "3- sim", do Nuno). NO CÓDIGO, POR
       VER NO IPHONE.** Era o "Não" vermelho de um mês sem serviços: com serviços até 28/1 e desde 3/3, fevereiro dava "0 de 2 recuperações com 2
       dias locais", certo, e o Início dizia "Não" de 15/2 a 1/3. Golden primeiro.
       - **A lei.** ORO.FTL.235(d), a última frase: "The recurrent extended recovery rest period shall be increased to 2 local days twice every
         month." Não diz se um repouso comprido conta uma vez ou uma por cada 2 dias, nem a que mês pertence um repouso que passa de um mês para
         o outro.
       - **O que se procurou (2026-12-25).** As FAQ da EASA sobre o 235(d) (47611 a 47614, guardadas à letra em `fontes/easa/faq-235d.txt`), o
         documento das FAQ de 15/11/2019 e o de 08/02/2022, e duas pesquisas na web: nenhuma trata desta frase. Os dois acordos da easyJet
         remetem as regras de voo para o manual de operações (pilotos: Art. 62.º e 57.º n.º 2, "Secção 07 do Manual de Operações"; cabine: Cl.
         4.ª e 5.ª) e só dão mínimos de folga (pilotos FRV144: 11 dias por mês, 10 em fevereiro; cabine FRV122: 122 dias por ano). O manual de
         operações não é público: a pergunta "como conta a easyJet os 2 dias locais duas vezes por mês?" fica para os sindicatos (ponto 4).
       - **A leitura da app (é convenção, e a app di-lo).** Por mês do calendário contam-se duas pontas e uma marca:
         - a ESTREITA (`countLo`): os repousos de recuperação com 2 dias locais inteiros TODOS dentro do mês, um por repouso. Um repouso que
           passa de um mês para o outro não é certo de nenhum dos dois;
         - a LARGA (`countHi`): um repouso de N dias locais inteiros vale N/2 blocos de 2 dias (por defeito) e conta-os por inteiro no mês em
           que começa e no mês em que acaba; num mês que o repouso cobre todo, o menor de N/2 e de k/2 por excesso (k = os dias desse mês);
         - a MARCA ("há uma recuperação que podia ter sido aumentada para este mês"): uma recuperação curta (menos de 2 dias locais inteiros)
           marca os meses para onde podia ter sido aumentada (com 1 dia inteiro, os meses da véspera e do dia seguinte; sem nenhum, do dia
           antes de começar até dois dias depois); um troço de mais de 168 h sem recuperação marca os meses dos seus SERVIÇOS, do primeiro que
           passa as 168 h ao último; e o mesmo no início da escala, sem recuperação conhecida antes (`late0`).
         Nem a larga chega a 2 → a falta é CERTA. A estreita chega a 2, ou não há marca nenhuma → nada. No meio → INCERTO, com o motivo `why:
         'count'`. É o `recoveryDaysVerdict` do motor.
       - **"Mês" é o mês do calendário.** A lei diz só "month". A app conta por mês do calendário e di-lo nas duas dicas ("A app conta por mês
         do calendário; a lei diz só "mês". Confirma com a companhia."). Quando nem a conta larga chega a 2, fica o "Não". A alternativa — dar
         "Incerto" a tudo o que fica junto à mudança de mês — foi pensada e NÃO adotada; fica em "Por decidir".
       - **O que muda para o tripulante.** Um mês de férias, um mês parado (contratos 10/12, 9/12, 8/12 e 9/3) e um mês com uma só semana de
         trabalho deixam de dar aviso. Passa a haver MAIS meses "Incerto": quando o mês tem uma folga simples e uma das duas folgas de 2 dias
         passa de um mês para o outro (30/11–1/12), ou quando há um repouso comprido com folgas simples à volta. A resposta dá as duas pontas —
         "Incerto · em 11/2026, 1 a 3 recuperações com 2 dias locais livres, conforme se conte — a lei pede 2 por mês" — com a dica "A lei não
         diz se um repouso comprido conta uma vez ou mais, nem a que mês pertence um que passa de um mês para o outro: fica para as regras da
         companhia (o manual de operações). A app conta por mês do calendário. Confirma com a companhia." Com um repouso muito comprido o
         intervalo é largo ("1 a 19") e mostra-se como é. O que tem só dias soltos, ou uma só folga de 2 ou 3 dias dentro do mês, continua
         "Não", certo.
       - **Efeito a saber.** Num mês só com um repouso comprido, um dia de folga solto no meio de uma semana de trabalho faz aparecer o
         "Incerto" (há uma recuperação que podia ter sido aumentada), e sem esse dia não há aviso. Segue a letra da frase (a lei fala de
         AUMENTAR recuperações), mas é a parte mais discutível da convenção.
       - **Com códigos por conhecer.** As leituras de cada código levam, por mês, todos os veredictos possíveis: todas a dar o mesmo → fica
         como é (a falta certa, ou a conta em aberto); senão a dúvida nomeia os códigos. O motivo é a conta (`'count'`) sempre que nenhuma
         leitura dá a falta por certa — a resposta diz então "conforme se conte e o que for o código" — e só é o código (`'unknown'`) quando
         alguma leitura dá a falta certa. Se os códigos só mudam SE o mês se confere (a escala cobri-lo ou não), nomeiam-se só esses. Um código
         num dia de folga simples conta para o aviso (pode tirar a recuperação curta); um código que começa por cima de uma assistência em
         casa ou de uma reserva também (a chamada corta-a); uma falta certa só deixa de o ser com um código que possa dar dias livres.
       - **A revisão independente (2026-12-25): 10 achados, todos corrigidos, golden primeiro.**
         1. Um repouso de 4 dias com 2 em cada mês contava como certo nos dois meses. Agora não é certo de nenhum (a conta estreita).
         2. Um repouso a cavalo dava à conta larga só os dias de cada lado. Agora dá os blocos todos ao mês em que começa e ao em que acaba.
         3. A app contava por mês do calendário sem o dizer. Agora di-lo nas dicas.
         4. Com códigos, nomeavam-se códigos a mais ou a menos quando só mudava se o mês se conferia. Agora só os que o decidem (`covers`).
         5. A escala que começa com mais de 168 h seguidas, sem recuperação conhecida antes, não marcava o mês. Agora marca (`late0`).
         6. Uma folga solta colada ao mês (a 31/10 ou a 1/12) não marcava novembro. Agora marca; a 30/10 não marca.
         7. **Erro antigo, fora desta conta:** na noite em que a hora muda, um serviço que passa a meia-noite acabava com 1 h de diferença na
            recuperação (somavam-se 24 h em vez de se ler a hora do relógio do dia seguinte). Corrigido em `recoveryRows`.
         8. Com a falta certa, qualquer código por cima de uma recuperação de 2 dias fazia-a sair "incerta". Agora só contam os que podem
            dar tempo livre (os que começam por cima de uma assistência em casa ou de uma reserva: a chamada corta-a) e os de fora da escala
            conhecida. A janela de cada mês passou a ter 3 dias para cada lado.
         9. O motivo saía "depende do código" sem nenhuma leitura dar a falta por certa. Agora é a conta, com os códigos nomeados.
         10. O troço de mais de 168 h marcava o mês pelo repouso que o fechava, e não pelos meses dos seus serviços. Agora pelos serviços.
       - **Goldens mudados de propósito** (davam por certa a conta antiga): na 1.ª versão, `recovery-readings`, parte 1 (agosto sem serviços
         deixa de dar aviso), parte 3(d) (o repouso de 6 dias passa a incerto pela conta, "1 a 3") e partes 6(c) e 10 (cenários acertados). Com
         a revisão: "o repouso de 4 dias com 2 em cada mês" (era "nada", agora os dois meses incertos); "férias com um código a 23/5" e "o
         aviso que só a leitura mista dá" (o motivo passa de `'unknown'` a `'count'`); `r8b` (os números da falta certa); e "o motor de uma vez"
         (julho passa a incerto, "1 a 19": o repouso de 28/7 a 1/9 conta agora para agosto e setembro). Os dois do `ftl-golden` (só dias soltos
         → 0, certo; duas folgas de 2 dias → nada) ficam.
       - **Verificado.** `recovery-readings` (195; a parte 12 tem o ORÁCULO DOS MESES e os casos da revisão um a um). O conferidor dos meses,
         agora no projeto (`scripts/provas/meses-leituras.js`): 1200 escalas ao acaso com códigos (sementes 7, 11 e 23), 1374 meses com aviso
         — nenhum aviso a mais, nenhum perdido, a certeza, o motivo e os números iguais aos das leituras, nenhum código que decide por nomear.
         Fica só "nomeado sem decidir" (72 casos: a dúvida nomeia um código que afinal não a muda; menor). `ftl-golden` (1022), `reststatus`
         (73), `import` (185), `incomplete` (49). No iPhone não há nada para ver com o calendário de teste, que não cobre um mês inteiro: a
         2026-12-25 o Início dá os mesmos avisos de recuperação de antes (guião, "O que este guião não cobre").
       - **Por decidir ou confirmar.** (a) Como conta a easyJet (o manual de operações; perguntar aos sindicatos). (b) A leitura "por maioria
         de razão" (mais repouso nunca cria uma falta: um repouso de 5 dias ou mais valer por dois) foi pensada e NÃO adotada, por falta de
         fonte. (c) "Mês" é o mês do calendário: a lei diz só "month"; a alternativa (incerto junto à mudança de mês) não foi adotada. (d) O
         lugar da recuperação incerta no Início continua por decidir (hoje só se vê na pergunta "Tenho descanso?"). (e) O "nomeado sem
         decidir" do conferidor dos meses.
       - **Onde está:** `ftl/calculators/recoveryCalculator.js` (`recoveryDaysVerdict`, `daysByMonth`, `recoveryEndOver`, `late0`; o passo e o
         fim; `recoveryRows` para a mudança da hora) · `data/recoveryReadings.js` (`M0`, `bump`, o mapa dos meses, `matters`, `covers`, `calls`,
         `monthWin`, `guaranteed`) · `data/hojeItems.js` e `data/simulation.js` (os textos, PT e EN) · `fontes/easa/faq-235d.txt` ·
         `scripts/recovery-readings.test.js` (parte 12) · `scripts/provas/meses-leituras.js`.
     - **O REPOUSO MÍNIMO COM DOIS OU MAIS CÓDIGOS (o bloco B; sessão Fable 5.2, 2026-12-25; "3- sim", do Nuno). NO CÓDIGO, POR VER NO
       IPHONE.** Com um só código por conhecer a app já dizia "incerto"; com dois, um tapava o outro e saía um "Sim" ou um "Não" certo. Golden
       primeiro; nenhum golden anterior a este bloco mudou. Teve revisão independente no mesmo dia (6 achados, mais abaixo).
       - **O que estava errado (confirmado por sonda antes de corrigir).**
         - **REP-1:** entre dois serviços, o repouso media-se do código que acabava MAIS TARDE. Bastava juntar um 2.º código a acabar perto do
           serviço seguinte para um "Incerto" passar a "Não" certo. Cada código pode não ser nada: o "Não" só é certo se o for com cada um
           sozinho. Agora mede-se do código que deixa MAIS repouso, e a dúvida leva o nome dele.
         - **REP-2 e REP-3:** antes do serviço anterior, a app via só o código colado a ele ou, sem esse, o mais perto. Um código comprido
           dois dias antes ficava tapado por um curto na véspera, e o "Incerto" passava a "Sim" certo. Agora contam todos, cada um por si e
           em cadeia.
         - **REP-4:** o repouso até um código A SEGUIR media-se sem o que os códigos de ANTES podem pedir. Agora conta.
         - **REP-5:** no "Repouso até", o teto podia cair em cima de um 2.º código. Agora o código à frente procura-se com o teto já aumentado
           pelos de trás; se lá estiver, não há teto.
         - **REP-8:** um código tapava a viagem em falta. No calendário de teste, a 26/12 (pernoita no Porto, o `SBYX` na véspera e o serviço
           seguinte a partir de Lisboa), o cartão dizia "mín. 10 h–11 h · 20:30 no máximo · a escala tem um código que a app não conhece
           (SBYX)". Agora diz "mín. 10 h ou mais · 19:30 no mínimo · falta na escala a viagem de OPO para LIS", igual ao que diz sem códigos.
         - **Um código por cima do fim do serviço da véspera (achado do conferidor; ACONTECIA TAMBÉM COM UM SÓ CÓDIGO):** um código que começa
           antes de o serviço da véspera acabar e passa do fim dele ficava fora da conta, e o repouso seguinte saía "Sim" certo. Agora conta,
           desde o seu início.
       - **As regras, como ficaram (já com a revisão independente).** Um código pode ser nada, um serviço em terra ou um voo, cada um por si.
         (1) "Curto" só é certo se o for com cada código sozinho. Um serviço CERTO a que faltam horas é um chão comum a todas as leituras: o
         repouso nunca conta de antes do fim (sem hora de início) ou do início (sem hora de fim) que se lhe conhece.
         (2) Códigos com menos de 12 h entre eles podem ser o MESMO período de serviço, até 24 h do início do primeiro ao fim do último. É
         CONVENÇÃO da app, a mesma do código "colado" a um serviço: um intervalo abaixo do repouso mínimo na base não separa dois períodos
         (ORO.FTL.105(11); ORO.FTL.235(a)), e a app nunca lê mais de 24 h como um só serviço (um evento de mais de 24 h é um serviço por dia:
         A-229). A revisão sugeriu 60 h (o máximo de serviço em 7 dias, ORO.FTL.210(a)(1)); ficou o limite que a app já usa.
         (3) Um período colado ao serviço (a menos de 12 h) pode alongá-lo: o teto do repouso a seguir é o de um serviço desde o início desse
         período (a duração ou 14 h, mais 4 h de um prolongamento). Antes de um voo soma-se ainda o que o repouso ANTES desse período pode ter
         ficado a dever: com o período a começar mais cedo, o repouso depois do que veio antes (outro período de códigos, 12 h ou mais atrás,
         ou o serviço conhecido anterior) foi mais curto do que se vê e pode ter sido um repouso reduzido (CS FTL.1.235(c)(3)).
         (4) Um período antes, não colado, pode ter tido um repouso reduzido até ao serviço: o repouso a seguir aumenta pela diferença (CS
         FTL.1.235(c)(3)). Só antes de um voo.
         (5) O repouso até um código à frente mede-se até ao primeiro evento que PODE SER UM VOO, não até ao primeiro evento (um escritório
         sem hora de início não é um voo e não tapa o código a seguir).
         (6) As dúvidas juntam-se: um código antes sobe o teto; um código à frente, antes desse teto, tira-o; a viagem em falta baixa a ponta
         de baixo para 10 h e tira o teto, haja ou não códigos. Com a viagem em falta e um código só de ANTES, o motivo é a viagem, em TODAS
         as vistas; com um código à frente, o motivo é o código (pode ser ele a viagem).
       - **A revisão independente (2026-12-25): 6 achados e 3 menores. Corrigidos o 1, 2, 3, 4 e 6, golden primeiro.**
         1. **(grave)** Um "Sim" certo com um código atrás e outro colado ao serviço: media-se o de trás até ao bloco e o colado só pelo seu
            período, nunca os dois juntos. Acontecia também com um só código colado quando atrás estava um serviço conhecido. Corrigido (regra
            3). Exemplo: um código das 01:00 às 15:00 na véspera e outro das 03:00 às 04:00 antes de um voo das 09:00 às 22:30 — o repouso a
            seguir fica "18 h a 30 h" (com o colado sozinho são 18 h a 24 h), e o par seguinte passa de "Sim" a "Incerto".
         2. **(grave, regressão desta sessão)** A cadeia de códigos não tinha limite: 9 dias seguidos com um código davam um teto de 236 h 30,
            e um ano de códigos demorava 44 s a contar. Corrigido: 24 h (regra 2), e só contam os códigos dos 7 dias antes do bloco. Um ano
            de códigos, dois por dia, conta-se agora em 31 ms. Com um código sem horas em dias seguidos, o teto é o de um dia: 44 h 30 com 1
            ou 2 dias; 48 h 30 com 3 ou mais (o código de dois dias antes pode ter deixado 4 h em falta).
         3. Um serviço sem hora de início escondia um código logo a seguir (só se olhava para o primeiro evento). Corrigido (regra 5).
         4. **(regressão do REP-1)** Um "Não" certo passava a "Incerto" quando havia um serviço certo sem hora de início. Corrigido (regra 1).
         5. O "+2 h ou +4 h" com dois códigos atrás de um voo prolongado: **POR CORRIGIR**, com o REP-6 (lista abaixo).
         6. O REP-8 tinha ficado só no "Repouso até": as outras vistas davam o código como motivo, e o Início dizia "15 h" como exato onde,
            com a viagem em falta, são "no máximo 15 h". Corrigido (regra 6).
         - **Dois goldens da 1.ª versão deste bloco mudaram com a revisão (secção 3b):** o REP-2 (dois códigos que somam 27 h do início de
           um ao fim do outro já não são um só período: o teto é "12 h a 18 h", o do código longo sozinho) e o REP-3 (o colado com outro
           atrás: o par fica incerto pelo colado e o teto sobe para 27 h 30).
         - **Menores, por corrigir (com o REP-6):** um "curto" falso com um só código (voo prolongado sem serviço anterior, com um código
           antes) · um serviço conhecido sem hora de início conta desde as 00:00 mesmo com um voo da véspera a acabar às 02:30 (o teto fica
           2 h 30 acima).
       - **O que muda para o tripulante.** Com dois ou mais códigos perto de um serviço, mais "Incerto" e menos "Sim" e "Não" certos. Com um
         código só mudam três casos: o código por cima do fim do serviço da véspera (passa a "Incerto"), a viagem em falta (volta a ver-se, em
         todos os ecrãs) e o código colado com um serviço conhecido atrás (o teto sobe).
       - **Verificado.** `unknown-codes` (294; eram 246 antes do bloco: os casos um a um nas secções 3b e 3c, e o conferidor dos subconjuntos na
         secção 13 — 200 escalas, 1704 leituras, 0 incoerências; com mais 600 escalas de outras sementes, também 0). Antes das correções da
         revisão, 17 das asserções novas falhavam. O conferidor por leituras (`scripts/provas/codigos-leituras.js`), ANTES e DEPOIS das
         correções da revisão: 510 escalas só com códigos com as duas horas, 27 com falha nas duas (as mesmas classes); 300 escalas também com
         códigos sem horas, 28 com falha nas duas — saiu uma falha de vários códigos e apareceu uma de um código (semente 7, escala 143: o
         período através de um serviço conhecido, da lista abaixo, que a cadeia sem limite tapava por acaso). Nenhuma classe nova. `reststatus`
         (73), `servicelimits` (97), `incomplete` (49) e `simsheet` (115) passam. O calendário de teste do guião dá o mesmo em todas as vistas
         antes e depois (o 26/12 continua "falta na escala a viagem de OPO para LIS").
       - **Onde está:** `data/today.js` (`unkBeforeBlock`, `unkPeriods`, `unkTopBefore`, `unkVerdict`, `pairBoth`, `needAhead`) ·
         `scripts/unknown-codes.test.js` (secções 3b, 3c e 13) · `scripts/provas/codigos-leituras.js` (o conferidor por leituras; não corre no
         `npm test` — desde a noite de 2026-12-25 a corrida das 7 sementes com as duas horas dá zero e pode entrar: proposta por fazer ao
         Nuno).
     - **O QUE O CONFERIDOR DO REPOUSO AINDA ENCONTRAVA: AS 27 ESCALAS (sessão Fable 5.2, 2026-12-25, à tarde e à noite; "desde que esteja
       pela lei sim", do Nuno). NO CÓDIGO, POR VER NO IPHONE.** O conferidor por leituras dava 27 escalas com falha em 510 (códigos com as
       duas horas). Vistas uma a uma, eram oito tipos: três eram do próprio conferidor e cinco da app, um deles sem códigos nenhuns. A
       condição do Nuno cumpriu-se assim: onde a lei decide, entrou o artigo; onde não decide, a app passou a dizer "Incerto" com as duas
       pontas e o motivo. Fez-se em quatro passos: as sete regras; a revisão independente delas (13 achados, todos corrigidos); uma
       verificação mais larga, com escalas invulgares, que trouxe mais duas regras; e uma 2.ª revisão independente, do conjunto, que
       apontou 4 regressões do próprio dia (todas corrigidas) e 8 erros antigos (2 corrigidos, 6 anotados), mais uma falha que o
       conferidor apanhou numa dessas correções (corrigida: R21) e dois acertos ao voltar a conferir as escalas dela com o motor final
       (a R18 e a R21). **Um só teste já gravado mudou, de propósito: a versão do motor, 21 → 22** (o resto são asserções novas).
       - **1 · O sítio conta desde os calços (um erro do motor, SEM códigos).** Um serviço em terra sem rota fica onde o último voo deixou o
         tripulante. A app contava a chegada pelo fim do serviço (com o pós-voo), por isso um serviço em terra que começa durante o pós-voo
         ficava no sítio de ANTES do voo: depois de um voo de regresso à base, o mínimo a seguir saía 10 h ("fora da base") em vez das 12 h
         do ORO.FTL.235(a)(1). E ao contrário: a sair da base, com o serviço em terra logo aos calços, saía 12 h ("na base") onde a lei dá
         10 h, porque o PSV seguinte começa fora da base (ORO.FTL.235(b)). Agora a chegada é a dos calços, no repouso (`arrOf`, em
         `buildLine`) e no cálculo do dia (`groundPlaceBefore`, em `ftl/index.js` — achado da revisão). **A versão do motor sobe para 22**:
         os registos guardados recalculam-se sozinhos. Golden: `ftl-golden`, "E1: … o escritório começa aos calços" e "E1: o motor do dia"
         (7 asserções, os dois sentidos).
       - **2 · Um código no dia de um serviço em terra pode fazer do dia um voo (`unkTailFdp`, `unkAfter`).** Antes de um serviço que não é
         PSV a lei não fixa mínimo (ORO.FTL.235(a)/(b): "antes de um PSV"), e a app dizia "sem mínimo". Mas um código no mesmo dia, sem o
         repouso mínimo pelo meio, se for um voo é do mesmo período de serviço (a regra dos blocos do `buildLine`), e o repouso antes desse
         PSV é o de antes do serviço em terra. Fica incerto quando antes do bloco não houve o mais que o serviço anterior pode pedir, nem
         as noites locais; o repouso que houve é exato ("Incerto · 9 h antes do report"). Com o repouso já cumprido, ou com o código só no
         dia seguinte, nada muda.
       - **3 · O repouso reduzido um serviço mais atrás (o REP-6; `unkReducedBefore`).** Um código antes do serviço S pode alongar o período
         de S; o repouso entre S e o serviço A pode então ter sido um repouso reduzido (CS FTL.1.235(c)(1)), e o repouso depois de A "is
         extended by the difference" ((c)(3)). A app dava o mínimo depois de A como certo; agora o teto sobe pela diferença ("12 h a 18 h"
         no exemplo do teste) e o par seguinte fica incerto dentro desse intervalo. Um nível só, como sem códigos (`reducedBefore`), e sem
         contar a mesma diferença duas vezes. Só conta quando esse repouso PODE ter sido um repouso reduzido: 12 h ou mais na base, 10 h ou
         mais fora ((c)(1)); abaixo disso foi curto, e o seguinte não aumenta (R9 da revisão). **Com isto saiu também "o período através de
         um serviço conhecido", nos códigos com as duas horas** (com códigos sem horas continua: ver "Ficou anotado").
       - **4 · Depois de uma assistência em casa num dia só dela (`unkSbTop`).** O mínimo a seguir é o piso ou o do último serviço
         verdadeiro (a app não escolhe: CS FTL.1.225(b)(4), EASA FAQ 47630). Os códigos de antes desse serviço sobem o mais que ele pode
         pedir, e a app não os via: "12 h a 12 h 30" passa a "12 h a 23 h 30" no exemplo do teste. Com a revisão (R3) e a verificação larga
         (R14) contam também os códigos ENTRE esse serviço e a assistência, um a um e seguidos.
       - **5 · O sítio em dúvida (`unkPlaceDoubt`, `unkPlace`).** O piso é do sítio onde começa o PSV seguinte: 12 h na base, 10 h fora
         (ORO.FTL.235(a)(1) e (b)). Com um código que pode ser um voo entre a última chegada e um serviço em terra sem rota, já não se sabe
         onde ele é: "10 h a 12 h", nos dois sentidos, e um "curto" pelo piso da base só fica certo se também for curto pelas 10 h. Salvo
         se o serviço seguinte tem rota: aí é ele que diz onde começa o PSV (e, se não bate com a última chegada, é o aviso da viagem em
         falta, que já existia).
       - **6 · Um código durante a assistência em casa (`unkInBlock`).** Se o código for o serviço da chamada, a assistência acabou quando
         ele começou ("standby ceases when the crew member reports", CS FTL.1.225(b)(5)), o período de serviço começou nele
         (ORO.FTL.105(11)) e o repouso conta do fim desse período (ORO.FTL.105(21)). Depois da revisão (R1, R4, R5 e R12): a ponta de baixo
         do "Repouso até" só desce quando, nessa leitura, o dia acaba MESMO mais cedo (com mais serviço depois, no mesmo bloco, não); o teto
         é o mais que o período com o código pode pedir, contado desde o início do bloco (a 1.ª versão dizia "sem teto"); e um "curto" só
         passa a incerto se o repouso chegar ao mínimo do repouso reduzido — 12 h na base, 10 h fora — nessa leitura. Com o código a acabar
         à hora da assistência, nada muda.
       - **7 · O conferidor compara serviço a serviço, não dia a dia (três tipos de falha que não eram da app).** Numa leitura, um código
         mais tarde no mesmo dia passava a ser "o último serviço do dia" e o "Repouso até" do dia mudava de pergunta (`untilOf`); o repouso
         ENTRE dois códigos não é de nenhum serviço conhecido e não entra (`codePair`); e quando o serviço seguinte tem rota é ele que diz
         o sítio, por isso a leitura que o perde não se compara (`placeLost`: pela lei, a resposta da app é a certa).
       - **A REVISÃO INDEPENDENTE DAS SETE REGRAS (no mesmo dia): 13 achados confirmados por sonda, TODOS CORRIGIDOS** (golden:
         `unknown-codes`, secção 3e, com o cenário exato de cada um). Seis eram regressões das regras novas (R1, R9, R10, R11, R12 e o sítio
         no motor do dia); os outros já existiam na fronteira delas.
         - **R1** — o código durante a assistência COM mais serviço depois dela no mesmo bloco: a regra 6 contava o repouso do fim do código
           mesmo quando o dia continuava (assistência das 06:00 às 10:00, código das 07:00 às 08:00, escritório das 14:00 às 18:00: dizia "a
           partir das 20:00", mais cedo do que em qualquer leitura).
         - **R12** — o par e o "Repouso até" diziam coisas diferentes (assistência das 06:00 às 18:00, código das 15:00 às 17:00, voo às
           04:00: curto em todas as leituras, e a app dava "incerto" porque lhe bastavam 10 h na base).
         - **R4** — o teto conta desde o início do BLOCO (voo da 01:00 às 07:30 e assistência das 09:00 às 23:00 com um código das 20:00 às
           22:30: se for o voo da chamada, o período é 01:00–22:30).
         - **R5** — o código na assistência antes de um voo do mesmo dia: o período do voo pode ter começado no código; e uma assistência em
           casa pelo meio já não esconde um código de antes do bloco (`unkBeforeBlock`).
         - **R3** — depois de uma assistência em casa, um código ENTRE o último serviço verdadeiro e ela (só se viam os de antes).
         - **R6** — o sítio em dúvida, mais longe: o código durante a assistência no aeroporto; entre o voo e a assistência em casa do mesmo
           dia; e sem chegada conhecida antes.
         - **R7** — um código antes e outro depois do início do bloco (via cada um por si e dizia "sem mínimo").
         - **R8** — à meia-noite: um código que começa durante a assistência é dela em qualquer dia do calendário.
         - **R9** — o repouso reduzido tem mínimo próprio (CS FTL.1.235(c)(1): 12 h na base, 10 h fora); a regra 3 usava as 10 h também na
           base.
         - **R10 e R11** — um código INTEIRO dentro de um serviço conhecido não é uma leitura (esse tempo já é serviço, seja o código o que
           for): não põe o sítio em dúvida nem faz do bloco "um PSV possível" (`unknownInside`, em `ftl/unknownCodes.js`).
         - **R13** — a frase: com o código durante a assistência em casa diz-se a assistência e a chamada, não "um serviço em terra" (PT e
           EN, no Início e na Simulação).
         - **O sítio no motor do dia** — o `between` do dia dava "fora da base, 10 h" a um escritório aos calços depois de um voo de
           regresso (e ao contrário): a regra 1 só tinha entrado no repouso.
         - **Três acertos no fim** — o repouso talvez reduzido um serviço mais atrás (regra 3) passou a contar também com o teto de depois
           de uma assistência e com os códigos de dentro do bloco anterior (R3, R4 e R5, "… depois do voo seguinte").
       - **A VERIFICAÇÃO MAIS LARGA (o gerador da revisão, agora no conferidor: `largo:sb`, `largo:ground`, `largo:mix`).** Escalas mais
         invulgares: dois serviços no mesmo dia, assistências a qualquer hora e a passar a meia-noite, serviços em terra, um ou dois
         códigos. Trouxe duas regras (golden: secção 3e):
         - **R14 · Os códigos seguidos antes da assistência (`unkSbTop` com `unkPeriods`).** Dois códigos com menos de 12 h entre eles podem
           ser um só período de serviço: formação das 03:00 às 07:00, um código colado a ela até às 12:00 e outro das 22:00 às 02:00 são 23
           h seguidas, e é isso que o repouso depois da assistência do dia seguinte pode ter de igualar (ORO.FTL.235(a)(1)). O teto lia cada
           código por si (18 h) e um voo 22 h depois saía "certo". Agora "12 h a 27 h".
         - **R15 · O código antes de uma assistência em casa com o voo logo a seguir (`unkHiBefore`, a leitura da chamada).** Se o voo é a
           chamada, a assistência acabou com ele (CS FTL.1.225(b)(5)) e não foi repouso: o período do voo pode ter começado num código de
           manhã cedo (código das 03:00 às 06:00, assistência das 15:00 às 19:30, voo às 20:00: das 03:00 ao fim do voo são 26 h). Com um
           escritório conhecido nessas horas a app já dava "12 h a 26 h"; com o código lia só a linha "sem chamada" e dava "12 h a 16 h".
           Agora lê os códigos de antes do bloco também na linha da chamada (`svcs.alt`): "12 h a 30 h".
       - **A 2.ª REVISÃO INDEPENDENTE (do conjunto, à noite; com um gerador próprio: escalas em linha do tempo, sem sobreposições, e com
         rota nas leituras "voo" — cerca de 13 200 escalas em 6 modos).** Apontou **4 regressões do trabalho do próprio dia, TODAS
         CORRIGIDAS** (R16 a R19), e **8 erros antigos** (o motor gravado em `1394f22` falha igual): **2 corrigidos** (um com a R16, o outro
         é a R20) e **6 anotados** (em "Ficou anotado", abaixo). Golden: `unknown-codes`, secção 3f, e `simsheet` (a R19).
         - **R16 · Um código pode ligar dois serviços do mesmo dia num só período (`unkTopBefore`, `joinOf`).** Um código colado DEPOIS de
           um serviço, no mesmo dia e sem o repouso mínimo pelo meio (a regra dos blocos do motor), pode ser a continuação do período dele:
           o período começa então no início do bloco desse serviço (ORO.FTL.105(11)), e é essa duração que o repouso seguinte pode ter de
           igualar (ORO.FTL.235(a)(1)). A app lia o código sozinho e dava "certo". Voo das 06:00 às 07:00, código das 17:30 às 18:30 e voo
           das 20:30 à 01:00: o mínimo a seguir passa a "12 h a 23 h 30". Com um escritório conhecido no lugar do código a app já contava o
           dia inteiro. De um dia para o outro os serviços não se juntam (aí o repouso entre eles é "curto", não o mesmo período), e um
           código que começa DENTRO do bloco do serviço anterior continua a ser lido pela regra 6, sem contar duas vezes. **Corrige também
           um dos erros antigos** (o código colado depois do serviço anterior lia-se sozinho): formação da 01:00 às 09:30, código das 13:30
           às 23:30 e voo no dia seguinte → "10 h a 17 h" fora da base, e o par a seguir incerto.
         - **R17 · Depois de uma assistência em casa que JÁ ACABOU não é "o mesmo período" (`unkTailFdp`).** A regra 2 juntava ao bloco um
           código vindo depois da assistência em casa (assistência das 05:00 às 13:00, código das 17:00 às 19:00) e punha em dúvida o
           repouso ANTES da assistência, com a frase da chamada. Mas a assistência que acaba sem chamada é seguida de um repouso (CS
           FTL.1.225(b)(4); EASA FAQ 47630): o código depois dela é outro período. Fica só o código que começa DURANTE a assistência (a
           chamada, CS FTL.1.225(b)(5)); com um serviço em terra conhecido no bloco a regra 2 continua como estava.
         - **R18 · A dúvida do sítio só desce até "o serviço precedente ou 10 h" (`unkPlaceDoubt`).** Fora da base o mínimo é o serviço
           precedente ou 10 h, o que for maior (ORO.FTL.235(b)). Se o código é o voo que levou o tripulante para fora, colado antes do
           serviço em terra no mesmo dia, o serviço precedente começa NELE: código das 05:00 às 08:00 e escritório das 09:00 às 17:00 são
           12 h, e fora da base o mínimo também são 12 h. A regra 5 dava "Incerto, 10 h a 12 h" onde todas as leituras dizem 12 h; agora dá
           "curto" quando o é em todas. Com o código na véspera, ou a 10 h ou mais do serviço, a dúvida fica. Com vários códigos conta o
           que mais faz descer o mínimo. **Acerto (as mesmas escalas da 2.ª revisão conferidas outra vez com o motor final):** a R18 tinha
           ficado estreita de mais num bloco que ACABA numa assistência em casa. Aí, numa das leituras, o mínimo é só o piso do sítio (a
           assistência em casa não é serviço para o repouso: GM1 CS FTL.1.225(c); EASA FAQ 47630) — 12 h na base, 10 h fora
           (ORO.FTL.235(a)(1)/(b)), por mais longo que seja o período de antes —, e com o sítio em dúvida a ponta de baixo desce às 10 h. A
           R18 somava o código ao "serviço precedente" também aí, e a ponta ficava 2 h acima do que uma leitura pede: assistência no
           aeroporto a 1/7; a 2/7 um código das 07:00 às 19:00 e assistência em casa das 21:00 às 07:30 → "12 h a 28 h 30" passa a "10 h a
           28 h 30". Vale também com um serviço de 12 h ou mais antes da assistência (escritório de 13 h e assistência em casa, com um
           código na véspera: "12 h a 13 h" passa a "10 h a 13 h", pelo código — a dúvida do sítio nem chegava a aparecer). E, com a
           assistência em casa a ABRIR o bloco, o período que o código faz conta até ao 1.º serviço verdadeiro (código das 03:00 às 04:00,
           assistência em casa 05:00–09:00 e escritório 10:00–18:00: são 15 h, e a ponta de baixo fica nas 12 h; descia às 10 h sem razão)
           — salvo com 10 h ou mais entre essa assistência e o serviço seguinte: fora da base a assistência pede 10 h e os dois já não
           são o mesmo período (assistência em casa 02:30–10:00, escritório 20:00–23:00 e um código da 01:00 à 01:30 → "de 10 h").
         - **R19 · Duas frases.** (a) Sem voo nenhum conhecido antes, a frase do sítio dizia "depois do teu último voo": agora diz só que
           não se sabe onde ficaste (`unkNoArr`; no Início e na Simulação, PT e EN). (b) Na folha da Simulação, com as duas pontas iguais,
           saía "mín. 12 h–12 h": agora "mín. 12 h" (`data/simSheet.js`; o que não se sabe é a hora de onde o repouso conta, não o mínimo).
         - **R20 · Depois de uma assistência em casa SEM serviço conhecido antes dela (`unkSbTop`; um erro antigo).** O mínimo depois da
           assistência pode medir-se pelo último serviço verdadeiro (regra 4), e esse pode ser um código. Com um serviço conhecido antes do
           código a app já o via; sem nenhum, saía da conta antes de olhar para os códigos e dava "certo". Código das 16:00 às 04:00,
           assistência em casa 12 h depois (16:00–22:00) e voo 14 h depois dela: "12 h a 18 h", incerto. Com 18 h entre o código e a
           assistência já houve o mais que ele pode pedir: fica certo. Contam os códigos dos últimos 7 dias (`UNK_BACK_MS`, a convenção já
           usada no `unkAlone`).
         - **R21 · O código que liga a assistência em casa a um voo do mesmo dia (`unkTailFdp`, `unkSbLink`; apanhado pelo conferidor por
           leituras ao voltar a verificar, depois da R17).** Um código logo depois de uma assistência em casa que já acabou, lido como um
           serviço em terra, fica no bloco dela (a regra dos blocos), e um voo a seguir a ele no mesmo dia — conhecido, ou outro código —
           fica no mesmo bloco sem bifurcação nenhuma: antes do voo está um serviço, não a assistência. O bloco passa a ter um PSV e começa
           na assistência, que não é repouso ("free of all duties, standby and reserve", ORO.FTL.105(21)): o repouso antes desse PSV é o de
           antes dela (ORO.FTL.235). Com um escritório conhecido nessas horas a app dá "curto"; com o código, a R17 tinha deixado de dizer
           fosse o que fosse (o conferidor voltou a dar 2 escalas com falha em 1190, e 7 falhas no gerador largo que a tarde tinha fechado).
           Agora "Incerto", com frase própria ("logo depois da tua assistência em casa…", PT e EN, no Início e na Simulação). O limiar
           entre o código e o voo é o do serviço em terra que o código seria (a duração dele ou o piso do sítio, o que for maior), como o
           motor faz com um escritório. Um código sozinho depois da assistência, sem voo nesse dia, continua sem dizer nada (a R17).
           **Acerto (idem):** também quando o serviço a seguir ao código JÁ ESTÁ no bloco da assistência — outra assistência em casa, ou
           um escritório. Lido como serviço em terra, o código cola a 2.ª assistência a um serviço verdadeiro do mesmo dia e o voo chamado
           durante ela passa a juntar-se ao bloco (voo até às 14:00 de 1/7; a 2/7 assistência em casa até às 04:30, código das 06:30 às
           14:30, assistência em casa às 16:00 e voo às 22:00: antes da 1.ª assistência só houve 10 h, e pedem-se 13 h 30); lido como voo, é
           ele o PSV desse período (chamado da assistência, o repouso que conta é o de antes dela; senão, o que houve desde o fim dela, que
           não chega). A app dizia "sem mínimo". A frase passou a servir as duas leituras: "…logo depois da tua assistência em casa, e o dia
           continua sem o repouso mínimo pelo meio. Se houver um voo nesse período, o repouso antes dele pode não chegar: a assistência não
           é repouso (ORO.FTL.235; ORO.FTL.105(21))". **Fica anotado:** o mesmo caso com o repouso de antes da assistência já cumprido —
           aí a app continua sem dizer nada, e na leitura "o código é um voo que não foi a chamada" o repouso antes dele são as horas desde
           o fim da assistência, que não chegam (precisa de um veredicto e de uma frase próprios).
       - **O que muda para o tripulante.** Um erro corrigido, nos dois sentidos: com um serviço em terra que começa logo à chegada de um
         voo, o mínimo a seguir é o do sítio onde o voo chegou — 12 h depois de chegar à base (saía 10 h) e 10 h depois de chegar fora dela
         (saía 12 h). E mais "Incerto" à volta de um código por conhecer: no dia de um serviço em terra; dois serviços depois de um código
         colado (o repouso reduzido); depois de uma assistência em casa; quando o código pode ter mudado o sítio ("10 h a 12 h"); e com um
         código durante a assistência em casa, que tem agora frase própria e um máximo em vez de "sem teto"; e com um código logo depois
         dela, quando o dia continua sem o repouso mínimo pelo meio (um voo, outra assistência, um escritório). Em troca, três "Incerto" que
         não tinham razão de ser saíram (um código sozinho depois da assistência em casa; o sítio em dúvida quando todas as leituras dão 12
         h; um "certo" que afinal era "curto"). Sem códigos por conhecer na escala, só muda o erro corrigido.
       - **Verificado (com o código final).** Os oito conjuntos do repouso e o guardião passam: `unknown-codes` 438 (eram 294), `ftl-golden`
         1028 (eram 1021), `reststatus` 73, `servicelimits` 97, `incomplete` 49, `simsheet` 118 (eram 115), `homecards` 868,
         `recovery-readings` 195, e o `design` sem dívida nova. O conferidor por leituras com códigos com as duas horas
         (`7,11,23,31,47,59,101 170 3 exact`): **0 falhas em 1190 escalas** (eram 27 escalas com falha em 510). O gerador largo (3 modos ×
         sementes 1, 2 e 3 × 300 = 2700 escalas): 72 escalas com falha, contra 558 no motor gravado; **nenhuma falha nova**. Códigos sem
         horas (`7,11 150`): 8 escalas com falha em 300 (26 no gravado); nenhuma nova. As escalas da 2.ª revisão, conferidas outra vez com o
         motor final (as mesmas 13 267, em 7 ficheiros): 1137 escalas com falha, contra 4583 no motor gravado e 1281 antes das regras R16 a
         R20. Face ao estado de antes dessas regras, **nenhuma falha nova em nenhum dos 7 ficheiros**; face ao motor gravado, nenhuma em 6
         deles e, no dos códigos junto com serviços a que faltam horas (2203 escalas), 26 falhas novas em 22 escalas — em nenhuma a app
         ficou menos prudente (está em "Ficou anotado"). Subconjuntos de códigos (sementes 1, 2 e 3, 900 escalas): 2 incoerências, as duas
         na mesma escala (a 162 da semente 2), que o motor gravado também tem (está em "Ficou anotado"). Meses (`7 400`): fica só o "nomeado
         sem decidir" (32 casos em 454 meses com aviso; menor, já anotado). Sem códigos, contra o `1394f22`: 18094 veredictos, todos iguais.
         O cálculo do dia sem códigos (1500 dias com um serviço em terra à volta dos calços): 103 mudam, todos com o serviço em terra a
         começar dentro do pós-voo (é a correção); nenhum fora dele. O calendário de teste do guião dá o mesmo que com o motor gravado em
         todas as vistas e no Início: os pontos do guião do iPhone não mudam. As 52 suites e a exportação para iOS passaram com o código
         final.
       - **Ficou anotado, por corrigir (em NENHUM a app ficou menos prudente do que o motor gravado em `1394f22`; os erros antigos existem
         todos nele).**
         - **Erros antigos apontados pela 2.ª revisão — FEITOS a 2026-12-26 (as regras R22 a R28, no bloco "OS TRÊS PONTOS ANOTADOS DO
           REPOUSO COM CÓDIGOS POR CONHECER", abaixo). Ficam aqui os cenários, que são os dos testes da secção 3g. O motor gravado em
           `1394f22` falhava igual; os números são os dela — o 6 e o 10 já tinham ficado corrigidos, com a R20 e a R16; os dias são de
           julho de 2026, na base LIS:**
           - **(5) A rota do voo seguinte tira a dúvida do sítio** (`unkPlaceDoubt`): escritório das 12:00 às 19:00 a 2/7 e voo MAD–LIS às
             06:00 de 3/7, com um código a 1/7 (15:00–18:00) → "curto" (11 h, mín. 12 h); se o código for o voo para Madrid, o PSV começa
             fora da base e bastavam 10 h (ORO.FTL.235(b)). É o único que dá "Não" onde uma leitura dá "Sim" (os outros dão "Sim" onde uma
             leitura dá "Não" ou incerto). Da mesma família: a ponta de baixo do "Repouso até" com o voo seguinte a partir de fora
             (assistência em casa 09:00–17:00 a 1/7, voo OPO–LIS–OPO às 20:00 de 4/7, código das 09:30 às 21:30 de 30/6) e dois códigos
             que mudam o sítio (escritório 09:00–17:00 a 2/7, voo LIS–MAD às 20:00 de 4/7, códigos das 09:30 às 13:30 de 1/7 e das 12:00
             às 16:00 de 3/7).
           - **(7) O repouso talvez reduzido não se lê na linha da chamada** (`unkReducedBefore`): voo das 16:00 às 04:00 a 3/7 com um
             código das 04:00 às 14:00 desse dia, assistência em casa das 22:30 às 08:00 a 4/7, voo das 11:00 às 18:30 a 5/7 e voo às 10:00
             de 6/7. Também: voo LIS–OPO 08:30–18:30 a 1/7 com um código das 00:00 às 02:00, assistência em casa 05:00–10:00 e voo OPO–LIS
             10:00–14:30 a 2/7, voo às 06:00 de 3/7.
           - **(8) Depois da assistência em casa** (`unkSbTop`) falta o repouso talvez reduzido um serviço mais atrás (voo LIS–OPO
             22:00–05:30 a 1/7 com um código da 01:00 às 13:00, voo OPO–LIS–OPO 19:00–00:30 a 2/7, assistência em casa 04:00–16:00 a 3/7,
             voo OPO–LIS às 12:00 de 4/7) e falta a linha da chamada (assistência em casa 03:30–14:00 e voo LIS–OPO 19:00–23:30 a 1/7 com
             um código das 00:30 à 01:00, assistência em casa 16:00–21:00 a 2/7, voo OPO–LIS às 12:00 de 3/7).
           - **(9) Um serviço em terra num bloco só dele entre o último PSV e o seguinte:** voo 08:30–16:00 a 1/7 com um código das 17:30
             à 01:30, voo 14:30–02:30 a 2/7, escritório 17:00–19:00 a 3/7 e voo às 10:00 de 4/7.
           - **(11) Um código colado antes de um bloco em terra pode fazer dele um PSV** (`unkTopBefore`, com `fdp0` falso; a correção
             sugerida é de uma linha: contar também os códigos do período que podem ser voo): assistência no aeroporto 14:00–20:30 a 3/7,
             código das 06:30 às 12:30 e formação 12:30–13:30 a 4/7, voo às 09:30 de 5/7.
           - **(12) O "antes" calado:** um código e depois um voo durante a mesma assistência em casa passada a meia-noite (assistência
             19:30–07:30 a 4/7 com o código das 23:00 às 00:00, voo às 05:30 de 5/7); e o `unkAlone` não vê que um código pode fazer do
             bloco um PSV (assistência em casa 06:30–13:30 a 1/7, códigos das 12:30 às 20:30 de 30/6 e das 12:00 às 14:00 de 1/7).
           - **Não chegou a ver:** o `groundPlaceBefore` com sonda própria; o `restStatus` sem serviço seguinte; 9 vistas que passaram de
             "Não" a incerto com o código no início de uma assistência; um par que passou a "certo" com serviços sem horas.
         - **Apanhado ao voltar a conferir com o motor final (a 2026-12-26: o 1.º FEITO EM PARTE, com a R30; o 2.º FEITO, com a R29; o
           3.º continua por corrigir):**
           - **Códigos por conhecer JUNTO com serviços a que faltam horas** (o modo "e" da 2.ª revisão, 2203 escalas). Com as regras deste
             dia, a LEITURA de um código como serviço conhecido passou a mostrar dúvidas que o motor gravado escondia em todas as vistas (um
             serviço sem hora de apresentação colado antes de um bloco sobe o teto do repouso seguinte), e a app, com o código por conhecer,
             nem sempre chega a esse teto: 22 escalas com falha nova em 2203 (26 falhas). Em nenhuma destas vistas a app ficou menos
             prudente do que o motor gravado: ou diz o mesmo (13 das 26 falhas que o gravado não tinha), ou passou de "certo" a um intervalo
             mais largo (as outras 13); o que falta é o teto certo, e 3 vistas em que uma leitura passou a dizer "incerto" e a app ainda diz
             "cumprido". Exemplo: assistência em casa sem hora de início a 1/7, código das 00:00 às 08:00 a 2/7, voo sem hora de
             apresentação (calços às 09:30) e voo das 17:00 às 23:00 a 3/7 → a app diz "12 h" depois de 3/7 e, com o código lido como
             serviço, o motor diz "12 h a 15 h". A raiz mais provável: sem serviço conhecido antes do bloco na linha, o serviço sem horas
             colado antes dele não entra no teto (`unkHiBefore`, `needAhead`). **A 2026-12-26:** corrigiu-se o erro claro deste grupo
             (a R30) e as vistas que ficam têm três causas conhecidas, com recomendação — ver "O ponto B", no bloco de baixo.
           - **Juntar um código SEM HORAS tira uma dúvida — FEITO a 2026-12-26 (a R29)** (o conferidor dos subconjuntos, semente 2, escala
             162; o motor gravado fazia igual): escritório das 14:00 às 20:00 a 4/7, assistência em casa às 06:00 de 7/7 e, a 6/7, dois códigos com horas (14:00–14:45
             e 20:00–21:00) → "incerto" antes de 7/7; com um 3.º código sem horas nesse dia a app deixa de dizer fosse o que fosse.
           - **A R21 com o repouso de antes da assistência já cumprido** (ver a R21, acima): falta o veredicto do código lido como um voo
             que não foi a chamada.
         - **Artefactos do conferidor (não são erros da app):** escalas com serviços sobrepostos, que não podem existir; a leitura junta
           blocos de dias diferentes, e o "Repouso até" de um dia passa a ser o de outro; a leitura "voo" não tem rota e perde o sítio num
           par.
         - **Reais, vistos com o gerador largo:** (a) o código logo a seguir ao fim de uma assistência em casa, colado antes de um serviço
           em terra do mesmo bloco (assistência 00:30–09:30, código 10:00–12:30, formação 10:30–18:00): a leitura "voo" dá a dúvida da
           chamada e a app não diz nada no par (CS FTL.1.225(b)(4) e (b)(5)); (b) o código dentro de uma assistência em casa que vem logo a
           seguir a outro serviço no MESMO bloco (voo 10:30–20:00 e assistência 21:00–08:00 com o código das 01:00 às 06:30; ou duas
           assistências a 11 h uma da outra, com o código na segunda): a leitura "voo" dá "curto" e a app só trata o caso em que a
           assistência começa um bloco (o "Repouso até" já sai incerto); (c) um "curto" que uma leitura "serviço em terra" desfaz quando o
           par começa numa assistência em casa (assistência 03:00–12:30, código 13:30–15:00, voo às 22:30; também assistência em casa
           07:00–19:00 e assistência no aeroporto 19:00–20:00 com o código das 10:30 às 15:30); (d) o teto não leva o aumento do repouso
           talvez reduzido ANTERIOR quando o código está dentro do bloco, ou colado antes dele, e o repouso de antes fica abaixo do mínimo
           do repouso reduzido (`largo:ground` semente 1, escalas 31, 78 e 99; `largo:sb` semente 1, escala 219: "10 h a 25 h 30" quando uma
           leitura pede 33 h).
         - **Anotado de antes:** o código DENTRO da assistência do bloco anterior (voo 07:00–19:00 e assistência 20:00–07:30 com o código
           das 22:00 à 01:00; no dia seguinte assistência 18:00–05:00; depois escritório): o teto fica 3 h 30 baixo (o 2.º caso do achado 3
           da 1.ª revisão) · um serviço em terra que começa ANTES dos calços · o motor do dia com serviços sobrepostos (decisão de
           2026-11-12) · um código "à frente" que acaba menos de 2 h depois do serviço pode baixar o mínimo pelo sítio · os códigos sem
           horas (14 escalas em 300), o DES-1 e a família do REP-12 · as três exclusões do conferidor (`untilOf`, `codePair`, `placeLost`) ·
           as vistas com serviços sem hora de apresentação (por analisar) · um limite posto no código por uma suspeita da 1.ª revisão, sem
           teste próprio (não se conseguiu construir o cenário) · o cartão do repouso com um código durante a assistência ("mín. 12 h" e uma
           hora que não soma com o "fim de serviço") · os três menores que vinham com o REP-6.
         - **Para reproduzir:** `node scripts/provas/codigos-leituras.js 1 300 3 largo:sb x` (e `largo:ground`, `largo:mix`; sementes 1, 2
           e 3; o 5.º argumento escreve as escalas). O conferidor continua fora do `npm test`: a corrida das 7 sementes com as duas horas
           já dá zero e pode entrar (proposta por fazer ao Nuno).
       - **Onde está:** `data/today.js` (`arrOf` em `buildLine`; `unkBeforeBlock`, `unkTopBefore`, `unkReducedBefore`, `unkSbTop`,
         `unkPlaceDoubt`, `unkHiBefore`, `unkInBlock`, `lowFloorOf`, `unkTailFdp`, `unkVerdict`, `withUnknown`, `unkBeforeNotFdp`,
         `needAhead`, `restUntilAfter`) · `ftl/index.js` (`groundPlaceBefore`, `ENGINE_VERSION` 22) · `ftl/unknownCodes.js`
         (`unknownInside`) · `data/hojeItems.js` e `data/simulation.js` (as frases de `unkPlace`, `unkNoArr`, `unkAfter`, `unkSb` e
         `unkSbLink`, PT e EN) · `data/simSheet.js` (o mínimo com as duas pontas iguais) · `components/QuestionDetailSheet.js` e
         `screens/HomeScreen.js` (uma linha cada) · `scripts/unknown-codes.test.js` (secções 3d, 3e e 3f) · `scripts/simsheet.test.js`
         (R19) · `scripts/ftl-golden.test.js` ("E1: … calços", "E1: o motor do dia", a versão do motor) ·
         `scripts/provas/codigos-leituras.js` (`untilOf`, `codePair`, `placeLost`, o gerador largo) e `scripts/provas/README.md`.
     - **OS TRÊS PONTOS ANOTADOS DO REPOUSO COM CÓDIGOS POR CONHECER (sessão Fable 5.2, 2026-12-26; o Nuno: "sim, grava e envia e corrige os
       3", e a condição de sempre: "desde que esteja pela lei").** Os três vinham de "Ficou anotado", acima: (A) os 6 erros antigos da 2.ª
       revisão, (B) os códigos junto com serviços a que faltam horas, (C) o código sem horas que tirava uma dúvida. Teste primeiro: a
       secção 3g de `scripts/unknown-codes.test.js` (cada regra com os seus controlos), a falhar antes de cada correção.
       - **O que mudou (A e C; as regras continuam a numeração da sessão anterior):**
         - **R22 · A partida do voo seguinte só tira a dúvida do sítio se a confirmar** (`unkPlaceDoubt`; o achado 5). Bastava o bloco
           seguinte ter rota para a dúvida sair, e ficava o piso do sítio por omissão: escritório sem chegada conhecida antes e voo que
           parte de Madrid 11 h depois davam "curto" (mín. 12 h) quando o código da véspera pode ser o voo para lá, e então o PSV começa
           fora da base e bastam 10 h (ORO.FTL.235(b)). Agora: a partida é do sítio que a app deu ao serviço e não há um código que possa
           ser um voo pelo meio → confirma, sem dúvida; é de outro sítio → com uma chegada conhecida é o buraco de sítio (já se dizia), sem
           ela a dúvida fica ("incerto", 10 h a 12 h); com um código pelo meio que pode ser a viagem de volta, a dúvida também fica. Era o
           único dos seis que dava "Não" onde uma leitura dá "Sim".
           **Acerto da 3.ª revisão (achado 9, uma regressão desta regra):** "a viagem de volta" pede DOIS códigos — um que pode ser a
           ida e outro, diferente e depois dele, que pode ser a volta. Um só código fazia os dois papéis (escritório até às 17:30, um
           código das 17:00 às 19:00 e um voo de Lisboa às 04:00: 10 h 30 para 12 h, "curto" em todas as leituras, e a regra dizia
           "incerto"); e um código que só começa depois da apresentação do bloco seguinte deixou de contar como candidato.
           **Afinação do mesmo dia (a sonda dos dois códigos, `...\sessao\rev10\k.js`, e as provas com o motor de antes e
           depois dela):** (1) o código da volta tem de poder ser um PSV À PARTE: no mesmo dia do último serviço do bloco e a menos
           de 10 h do fim dele é o mesmo período de serviço em todas as leituras (a regra dos blocos) — um código 1 h depois do
           escritório fazia o "Repouso até" descer às 10 h, que nenhuma leitura dá (o gravado dizia 12 h). Não depois de uma
           assistência em casa (não é serviço para o repouso e não se junta a um voo pela regra do mesmo dia: aí a volta conta
           sempre), nem com um código a que faltam horas. (2) NO PAR o mínimo só desce se a volta deixar, antes DELA, o repouso que
           fora da base chega (`backMin`, no `withUnknown`): o voo conhecido parte do sítio esperado em todas as leituras (na base:
           12 h); o que pode começar fora da base é a volta — o 1.º voo do período seguinte, se vier colada à frente dele, ou um PSV
           à parte — e o repouso que conta é o que houve até ela. Media-se até ao voo conhecido: escritório até às 17:00, a ida na
           véspera, a volta à 01:00 e um voo de Lisboa às 04:00 davam "incerto" com 8 h até à volta, "Não" em todas as leituras (o
           gravado dizia "Não"). Com 10 h até à volta fica "incerto", como deve (formação até às 21:30, a volta às 07:30, colada à
           frente do voo das 08:30: 11 h para 12 h na base, 10 h de 10 h fora — a escala 2339 das provas). Experimentou-se também
           "a ida acaba antes de a volta começar" (dois códigos por cima um do outro não são dois voos seguidos) e TIROU-SE: cada
           código lê-se por si em todo o motor, e a regra falhava com um serviço a que falta uma hora (a escala 1874).
         - **R23 · O repouso talvez reduzido lê-se também na leitura da chamada** (`unkReducedBefore`; o achado 7). Quando o voo foi,
           talvez, atribuído durante a assistência, o repouso de antes dele é o de antes da assistência (CS FTL.1.225(b)(5); no aeroporto,
           (a)(2)), e é esse que pode ter sido um repouso reduzido (CS FTL.1.235(c)(1)): o seguinte aumenta pela diferença ((c)(3)). Lia-se
           só a linha "sem chamada". A linha da chamada passou a levar os mesmos códigos (`alt.unk`, `alt.src`).
         - **R24 · Depois da assistência em casa, o teto completo do último serviço verdadeiro** (`unkSbTop`; o achado 8): com o repouso
           talvez reduzido um serviço mais atrás e com a leitura da chamada (tudo o que o `unkHiBefore` já juntava para o repouso logo a
           seguir a esse serviço). Um nível só (`deep`), para "voo, assistência, voo, assistência…" não encadear.
         - **R25 · Depois de um serviço em terra, o teto completo do último voo** (`unkGroundTop`, nova; o achado 9). É o espelho do
           'groundBetween' que o motor já tinha para serviços conhecidos: a EASA mede o repouso antes de um voo pelo serviço que vem logo
           antes (FAQ 47610), mas nenhum texto diz se as horas a mais do último voo ainda se pedem (ORO.FTL.205(d)(1); CS FTL.1.235(b)(3)
           e (c)(3)) → incerto até ao mínimo desse voo, se desde ele não houve um repouso assim. Marca e frase próprias (`unkGround`:
           "antes do teu último voo… pelo meio houve um serviço em terra"), em português e inglês.
         - **R26 · De um dia para o outro depois de uma assistência no aeroporto** (`joinOf`, no `unkTopBefore`; o achado 11). Um código
           que pode ser um voo e se apresenta antes de passar o repouso mínimo dela pode ter sido atribuído durante a assistência — a
           bifurcação que o motor já faz com um voo conhecido (CS FTL.1.225(a)(2)); a assistência no aeroporto conta por inteiro
           como período de serviço para o repouso (ORO.FTL.225(c); citava-se o (d), que é dos outros serviços no aeroporto: acerto da
           3.ª revisão). O período pode então ter começado na assistência da véspera. A correção "de uma linha" sugerida pela revisão
           não chegava para o caso dela: foi preciso ler a bifurcação, como o motor já faz com um voo conhecido.
         - **R27 · Um código durante a assistência em casa, antes do voo chamado durante ela, de um dia para o outro** (`unkSbCut`, nova;
           o achado 12a). Se o código for um serviço, a assistência acabou quando ele começou (CS FTL.1.225(b)(5)) e o repouso antes do voo
           conta do fim dele (ORO.FTL.235); as horas de assistência que a escala mostra a seguir não são repouso (ORO.FTL.105(21)). Um
           escritório conhecido nessas horas dava "curto" e o código não dava nada. Agora: "certo" só com o mais que o código pode pedir
           entre ele e o voo (senão incerto, "pelo menos" esse tempo); e um "curto" de antes da assistência passa a incerto ("no máximo")
           se, com o código como serviço, do fim dele ao voo houve o mínimo de todas as leituras desse sítio (12 h na base, 10 h fora).
           No mesmo dia do voo não muda nada: são um só período (a regra dos blocos). Marca e frase próprias (`unkSbCut`).
         - **R28 · Sem serviço anterior, um código também pode fazer do bloco um PSV** (`unkAlone`; o achado 12b). Assistência em casa
           com um código durante ela (pode ser o voo da chamada) e outro código que acaba 10 h antes: a app não dizia nada; agora
           "incerto", com a frase da assistência e "pelo menos 10 h" (conta do fim de um código).
         - **R29 · Dois códigos do mesmo dia não têm um repouso curto entre eles** (`unkVerdict`; o ponto C). São um só período (a regra
           dos blocos do motor, que é uma convenção da app: a lei não fala do dia civil). Dava-se "incerto" pelo intervalo entre os dois, e um 3.º código sem horas nesse dia, que os cobre,
           fazia a dúvida desaparecer. De um dia para o outro fica como estava.
           **Acerto da 3.ª revisão (achado 1, uma regressão desta regra):** só se juntam assim dois CÓDIGOS. Um serviço certo a que
           falta uma hora não: um escritório sem hora de início e um código 3 h depois, no mesmo dia, são um período que começou à
           hora — que a escala não diz — do escritório, e o repouso antes dele pode ter sido curto. Saía "sem mínimo"; voltou a
           "incerto", como no motor gravado.
         - **R30 · Um serviço sem hora de apresentação antes de um código que pode ser um voo** (`estJustBefore`, `estBehindSb`; no
           `unkVerdict`, no `unkBeforeNotFdp` e no `unkAlone`; o ponto B). Um voo de que a escala só traz os calços está fora da linha
           do repouso (`svcs.est`), mas existe: antes de um voo CONHECIDO a app já dizia "incerto, falta a hora de apresentação" — o mínimo
           é "o serviço precedente ou 12 h/10 h, o que for maior" (ORO.FTL.235(a)/(b)) e não se sabe quanto esse serviço durou. Antes de um
           CÓDIGO que pode ser esse voo as contas dos códigos não olhavam para ele, e saía "sem mínimo". Agora "incerto", sem número, com
           o código e o dia desse serviço (`unkEst`, `unkEstIso`) e frase própria em português e inglês ("Se for um voo, o repouso mínimo
           antes dele depende do serviço de 02/07. Esse serviço não tem hora de apresentação…"). Três sítios: o código entre o serviço
           anterior e um bloco que não é PSV; o código que pode fazer do próprio bloco um PSV; e sem serviço anterior na linha (até 7
           dias). Também com uma assistência em casa pelo meio (o mínimo mede-se pelo último serviço verdadeiro: a regra do
           `estBeforeStandby`) e com um código sem horas no dia desse serviço. Era um erro antigo: com um só código o motor gravado
           também dizia "sem mínimo"; com dois no mesmo dia a dúvida aparecia por outro motivo, que a R29 corrigiu — foi assim que se viu
           (a escala 2083 das provas). Como antes de um voo conhecido, não há teto: fica incerto mesmo com dias pelo meio.
         - **R31 · Antes de um bloco que não é PSV, o código que pode ser um voo mede-se pelo teto do "Repouso até"** (`needAfter`, no
           `unkBeforeNotFdp`; `open` no `unkVerdict`; o ponto B). Se o código for um voo, antes dele tem de ter havido o mais que o
           serviço anterior pode pedir EM TODAS AS LEITURAS — e esse "mais" é o que a app já mostrava no "Repouso até": com um serviço
           sem hora de fim antes do último serviço (voo sem fim a 1/7 e formação a 2/7: 12 h a 41 h), com o repouso de antes talvez
           reduzido (10 h a 14 h 30; CS FTL.1.235(c)(3)), ou sem teto conhecido (`open`). É o que o par diz antes de um voo CONHECIDO
           ('noEnd', 'reducedRestAfter'); com o código media-se só pelas 12 h/10 h e saía "sem mínimo". As frases são as que já
           existiam (antes do bloco: "Se for um serviço, muda o repouso que tiveste e o mínimo"; durante a assistência em casa: "Se for
           o voo da chamada… pode não chegar"). Viu-se ao abrir, uma a uma, as vistas do grupo "e" em que a app dizia "sem mínimo" e
           uma leitura ficava incerta (as escalas 2115 e 1358).
         - **R32 · Até um código, sem serviço seguinte, com um serviço sem hora de apresentação pelo meio** (`restStatus`; o achado 8
           da 3.ª revisão). O Início media o repouso desde o último serviço com as horas todas e dava o número como exato ("11 h 30
           antes do código"), quando pelo meio havia um voo só com os calços que acabou 4 h depois: são 7 h 30. Conta agora do fim
           desse voo, avisa sempre (o mínimo depende de um serviço de que não se sabe quanto durou) e a frase é a da R30.
         - **A R25 vale também, de propósito, para um serviço certo a que falta uma hora** (o achado 10 da 3.ª revisão). **É a única
           mudança numa escala SEM códigos:** escritório só com a hora de fim (06:00), voo no dia seguinte, formação 11 h 30 depois
           do voo e outro voo 21 h 30 depois da formação. O "Repouso até" do primeiro voo já ia de 10 h a 29 h 30 no motor gravado
           (a convenção `amb` do `ftl/unknownCodes.js`: sem hora de início e com o fim até ao meio-dia, o serviço pode ter acabado
           na madrugada seguinte); depois da formação dizia-se "10 h, cumprido", sem nenhum repouso desse tamanho pelo meio. Agora
           os dois dizem o mesmo teto e o repouso antes do segundo voo fica incerto, com a frase do serviço sem hora de início. Está
           trancado por um teste (secção 3g). O que parece de mais é a convenção `amb`, não a R25: apertá-la é uma decisão à parte
           (abaixo, "Depois de um serviço sem hora de apresentação nunca há 'cumprido'").
         - **Frases (o achado 11 da 3.ª revisão):** a Simulação escrevia "pelo menos 0 min" com um código só com a hora de início
           (o Início já escondia o número): sem número nas duas. Na frase do `unkGround` não se diz "se for um serviço" de um
           serviço que o é ("sem as horas dele"). E dois comentários do motor citavam mal (R26 e R29, acima).
       - **O ponto B (códigos junto com serviços a que faltam horas): o que se fez e o que fica.** A R30 e a R31 corrigiram o que eram
         erros claros: nas 2203 escalas inventadas deste grupo saíram 52 vistas (R30) e mais 17 (R31) em que a app dizia "sem mínimo"
         e uma leitura ficava incerta, e as escalas com alguma diferença desceram de 274 (o motor gravado) para 168 (eram 757
         antes das duas sessões). **O resto NÃO ficou resolvido.** Nas vistas em que a app não chega ao teto de uma leitura a dúvida vem do serviço a que faltam horas, não do
         código, e têm três causas:
         - **(1) Duas convenções que não batem certo.** Uma cadeia de eventos por conhecer nunca se lê com mais de 24 h
           (`UNK_CHAIN_MAX_MIN`, aprovado a 2026-12-25); um evento colado a um serviço CONHECIDO, ou um só evento com a janela larga, não
           tem esse limite. Na leitura em que o código passa a serviço conhecido, o serviço sem hora de início cola-se a ele e o período
           cresce (escala 324: 52 h). Na escala 2003, um posicionamento sem hora de início que "acaba às 05:30" lê-se até às 05:30 do
           dia SEGUINTE, por cima de um voo conhecido, e cola-se a um código das 16:00: um período de 42 h. A app, com o código por
           conhecer, diz "12 h, cumprido" — a resposta sensata — e é a única escala em que diz "cumprido" onde uma leitura fica incerta.
           **Recomendação:** as mesmas 24 h dos dois lados, e não ler o fim de um serviço sem hora de início no dia seguinte quando isso
           o põe por cima de um serviço conhecido. Muda números em escalas SEM códigos (serviços a que faltam horas colados a serviços
           conhecidos) e alguns testes já gravados: é decisão do Nuno, com o teste primeiro.
         - **(2) A mesma diferença do repouso reduzido contada duas vezes** (`unkHiBefore`: o `t1` soma o aumento de um evento atrás ao
           `red.delta` do mesmo repouso). Pela CS FTL.1.235(c)(3) é uma diferença só, e as duas são leituras alternativas do mesmo
           repouso. O excesso está do lado prudente (um teto alto de mais, numa leitura) e existe desde o motor gravado. Ensaio fora do
           projeto (passar o `hiA` em vez do `hiR` ao `t1` e ao `t3`), medido só no grupo "e": 4 escalas deixam de falhar (288, 842,
           1824, 2094) e 1 passa a falhar (1084) — aí a soma a mais tapava outro buraco: um código colado DEPOIS do último serviço
           verdadeiro antes de uma assistência em casa, com outro evento antes desse serviço (juntos pedem mais do que cada um: 29 h
           numa leitura, 26 h na app do ensaio). Corrigir uma coisa sem a outra baixava um teto: NÃO se fez. Fazem-se as duas juntas.
         - **(3) O teto completo do último voo só se lê quando esse voo é conhecido** (as R24 e R25). Quando o "último voo" é um código,
           não. São as 8 escalas com falha nova face ao motor gravado (511, 1133, 1496, 1712, 1883, 1890, 1923 e 2341): em 7 a resposta
           da app é igual à gravada (o que subiu foi a leitura) e em 1 a app ficou mais prudente ("12 h" → "10 h a 12 h"). Ler o teto
           completo também com um código alargava o "Incerto" em escalas comuns (um código na véspera e um escritório hoje): não se
           faz sem o Nuno.
       - **A 3.ª REVISÃO INDEPENDENTE (2026-12-26; agente opus, sem o raciocínio de quem escreveu as regras; não alterou ficheiros do
         projeto): 12 achados.** Achou certo: os casos de base das R22 a R28 e da R30, a R29 com dois códigos, as citações
         (ORO.FTL.105(11) e (21), 235(a)(1) e (b); CS FTL.1.225(b)(4) e (b)(5), 235(c)(1) e (c)(3); GM1 CS FTL.1.225(c); FAQ 47610,
         47630 e 47642), o português e o inglês a dizerem o mesmo, e 6000 escalas sem códigos iguais ao motor gravado nas quatro
         vistas. **Não conferiu:** códigos lidos como assistência ou reserva; mudança da hora, fusos e mais de uma base; a folha da
         pergunta e o iPhone. As sondas dela estão em `D:\PROJECTOS\CrewPact-temp\sessao\rev9\` (`bash rev9/run.sh aN.js <id>`;
         `-h` = o motor gravado); as das correções em `...\sessao\rev10\` (pastas temporárias).
         - **Corrigidos no mesmo dia, com o teste primeiro:** o 1 (regressão da R29) · o 9 (regressão da R22) · o 8 (o número até um
           código: a R32) · do 11, a frase da Simulação e as duas citações.
         - **Fica como está, de propósito:** o 10 (a R25 numa escala sem códigos, acima).
         - **ANOTADOS, POR CORRIGIR — erros ANTIGOS (iguais no motor gravado em `090c614`) que as regras novas não taparam.** Todos com
           um código por conhecer numa posição rara. Notação: Dn = 2026-07-0n; `F(apresentação, calços, rota)`, LIS-FNC-LIS por
           omissão; `off`/`trn`/`sbh`/`sba` = escritório, formação, assistência em casa e no aeroporto; `U(código, início, fim)`; base
           LIS; 30 min depois do voo.
           - **Achado 2 · As R24 e R25 não leem os códigos DENTRO do bloco do último serviço** (`unkSbTop`, `unkGroundTop`): a app
             diz "cumprido" onde uma leitura fica incerta. R24: `{D1:{...sbh('06:00','18:00'),extra:[F('12:00','22:00')]},
             D2:sbh('11:00','15:00'), D3:F('03:30','09:00')}` com `U('KA','07:00','08:00')` a D1 → app "cumprido" (12 h 30 de 12 h);
             leituras: incerto, 12 h a 15 h 30. R25: `{D1:{...sbh('05:00','16:00'),extra:[F('09:00','22:30','LIS-FNC-LIS',
             {snap:true,special:{plannedExt:true}})]}, D2:off('16:00','18:00'), D3:F('14:00','18:00')}` com `U('KA','05:30','06:30')`
             a D1 → app "cumprido" (20 h de 18 h); leituras: incerto, 12 h a 21 h 30. Proposta da revisão: juntar o teto do
             `unkInBlock` do último serviço, como o `unkReducedBefore` já faz. Sondas: `a1.js 24x`, `a3.js g2`.
           - **Achado 3 · A R25 quando o último voo É o código:** `{D1:trn('16:30','18:30'), D2:F('07:30','12:00')}` com
             `U('K0','15:30','03:30')` a 30/6 → app "cumprido" (13 h de 12 h); leitura "K0 é um voo": incerto, 12 h a 16 h. É a
             causa (3) do ponto B, acima: não se faz sem o Nuno. Sonda: `a3.js g1`.
           - **Achado 4 · A R23 com um código colado:** `{D1:{...off('04:30','10:00'),extra:[sbh('10:00','16:00'),
             F('19:00','03:30')]}, D2:F('22:30','00:00'), D3:F('20:30','23:00')}` com `U('KR','18:30','19:30')` a D2 → app "cumprido"
             no repouso D2→D3 (20 h de 17 h); leitura "KR é um serviço em terra": incerto, 12 h a 21 h. No `unkTopBefore`, o ramo do
             código colado só calcula o mínimo do serviço anterior na linha "sem chamada"; proposta: também na da chamada
             (`svcs.alt`). Sonda: `a2.js 23x`.
           - **Achado 5 · "Não" onde uma leitura dá "Sim", com a assistência de mais de 16 h** (`standbyOver16`). (a)
             `{D3:sbh('02:30','17:00'), D4:F('04:00','08:00','MAD-LIS')}` com `U('KM','09:00','12:00')` a D2 → app "Não" (11 h de
             12 h); leitura "KM é o voo para Madrid": "Sim" (11 h de 10 h) — o filtro `!out.v.kind` tira a dúvida do sítio. (b)
             `{D2:F('10:00','18:00'), D3:sbh('14:30','04:00'), D4:F('07:00','13:30')}` com `U('KN','02:30','03:00')` a D4 → app "Não"
             (3 h de 12 h); leitura "KN é um voo": "Sim" (20 h de 12 h; a assistência cessou às 02:30). A R27 só cobre os voos que
             se apresentam DURANTE a assistência. (c) Das provas (grupo "s", escala 498): `{D1:{...sbh('00:00','06:30'),
             extra:[sbh('07:30','11:30'), F('22:00','07:30','LIS-MAD')]}, D2:trn('20:30','05:00')}` com `U('K0','17:00','18:00')` a
             D1 → app "Não" (10 h 30 de 12 h, depois de 22 h de assistência); leitura "K0 é um serviço em terra": a assistência, o
             código e o voo são um só período (a regra dos blocos) e não há repouso nenhum para julgar. A R22 de antes da afinação
             dava aqui "incerto" por engano, pelo sítio (com outros dois códigos na escala). Sondas: `a2.js 22x`, `a3.js o1b`.
           - **Achado 6 · A R22 sem o piso do repouso reduzido:** `{D3:off('06:00','19:00'), D4:F('06:00','10:00','MAD-LIS')}` com
             `U('KM','09:00','12:00')` a D2 → app "Não" (11 h de 13 h); leitura "KM muda o sítio": incerto (fora da base o repouso
             reduzido vai até 10 h, CS FTL.1.235(c)(1)). Com o serviço anterior de 12 h ou mais o ganho do sítio dá zero e a dúvida
             sai. Variante "cumprido": `{D1:trn('17:00','01:30'), D2:F('13:00','23:30','OPO-FNC-OPO'), D3:F('13:00','16:00',
             'OPO-LIS')}` com `U('KP','10:00','13:00')` a D1 → app "cumprido" (13 h de 11 h); leitura: incerto, 11 h a 15 h.
             Sondas: `a3.js p1`, `a2.js 9x`.
           - **Achado 7 · A R27 e a Simulação contradizem-se:** `{D3:{...F(null,'02:00'),block_off:'22:00'}, D4:sbh('12:00','04:00'),
             D5:F('03:30','09:00')}` com `U('KN','12:30','13:00')` a D4 → o Início diz "incerto, pelo menos 14 h 30" e a Simulação
             "Não: 9 h 30 de 10 h"; leitura "KN é um serviço em terra": "Sim" (14 h 30 de 12 h). No motor gravado a Simulação dizia o
             mesmo e o Início "sem serviço anterior". Proposta: aplicar a R27 também no caminho do serviço sem hora de apresentação
             (no `restAround`, o veredicto desse serviço apaga a dúvida que já lá estava). Sonda: `a5.js q1`.
           - **Do achado 11 · A frase do sítio quando o voo seguinte parte de fora:** `{D2:off('12:00','19:00'),
             D3:F('06:00','10:00','MAD-LIS')}` com `U('KM','15:00','18:00')` a D1 → diz "12 h na base, 10 h fora", mas a rota já
             mostra que o PSV começa fora. Vai com "um serviço em terra sem sítio conhecido antes, seguido de um voo que parte de
             fora da base" (abaixo): a frase certa depende do que se decidir para esse caso, que existe sem código nenhum.
           - **O achado 12** é o repouso negativo sem códigos, já anotado abaixo.
         - **CORRIGIDO a 2026-12-26 (topo: "os dois erros do repouso sem códigos", ponto 1).** **VISTO NAS BATERIAS DEPOIS DESTAS CORREÇÕES, ANOTADO (erro antigo, igual no motor gravado): um serviço em terra que começa
           DURANTE um voo fica no sítio de ANTES do voo.** O sítio de um serviço em terra sem rota é o da última chegada (os calços)
           até ao INÍCIO dele (`restServices`, "o sítio"; o motor do dia segue a mesma regra, `ftl/index.js`). Se começa antes dos
           calços de um voo que ainda vai a meio — voo MAD-LIS com os calços às 23:30 e um serviço em terra das 22:00 às 00:30 —
           fica em Madrid, e o mínimo a seguir sai 10 h quando o dia acabou em Lisboa (12 h, ORO.FTL.235(a)(1)). Conferido sem
           códigos nenhuns (`...\sessao\rev10\sitio.js`): depois de LIS-MAD, um voo MAD-LIS com os calços às 23:30 e um escritório
           das 22:00 às 00:30 no mesmo dia → o mínimo a seguir sai 10 h; com o escritório às 23:30 ou às 23:45 → 12 h. Igual no
           motor gravado. Numa escala verdadeira dois serviços assim, um por cima do outro, são raros; no conferidor aparece quando
           um código lido como serviço em terra apanha o fim de um voo. **São as 3 escalas "a mais" do gerador largo** (sb3 escala
           43, mix3 escalas 82 e 190, "ponta de baixo" do "Repouso até"): aí a app está certa (12 h) e a leitura não. O motor gravado
           tem as mesmas 3; a R22, antes do acerto do achado 9, tapava-as por engano (dava uma dúvida de sítio que não existe) — é
           por isso que o gerador largo passou de 55 para 58 escalas com diferença sem nenhuma falha nova face ao gravado. Corrigir
           é mexer nos DOIS motores com o teste primeiro (ftl-golden, "E1: … o escritório começa aos calços") e subir a
           `ENGINE_VERSION`: fica para decidir, com prioridade baixa.
       - **A 4.ª REVISÃO INDEPENDENTE (2026-12-26; agente opus, só as alterações feitas depois da 3.ª; não alterou ficheiros do
         projeto): 16 achados** — 15 reproduzidos com sondas e 1 de citação. As sondas dela estão em
         `D:\PROJECTOS\CrewPact-temp\sessao\rev11\` (`p1.js` a `p9.js`; `t4.js` = os cenários na forma do teste, hoje e gravado).
         - **8 eram REGRESSÕES face ao motor gravado, todas corrigidas com o teste primeiro (golden secção 3g, "A 4.ª REVISÃO"):**
           - **Achados 1 a 5 — a R22 dava uma dúvida de sítio que nenhuma leitura dá** ("incerto" onde todas dizem "curto", ou o
             "Repouso até" a descer às 10 h onde todas dizem 12 h; o gravado estava certo): (1) a ida que acaba DEPOIS do fim do
             bloco — o repouso conta do fim dela, e a descida passou a medir-se daí (`extOf`): escritório até às 17:00, a ida até
             às 19:30 e o voo de fora às 03:30 davam "incerto, 10 h 30 para 10 h" com 8 h de repouso em todas as leituras; (2) a
             volta só com hora de início ('noEnd') lia-se como "não se sabe quando começou"; (3) a volta que começa antes do fim
             de uma assistência em casa (seria o voo da chamada); (4) o código que dava a descida sem volta nenhuma depois dele
             (cada ida com as suas voltas: `backOf`); (5) o fim do bloco contado pelo fim que a escala dá a uma assistência em casa
             que um voo chamado cortou (`liveEnd`). Todas APERTAM a regra: onde ela deixa de se aplicar fica o veredicto do motor
             gravado. (Com a ida a acabar 30 min depois do escritório a dúvida fica, e é certa: 10 h desde o código.)
           - **Achados 7 e 8 — "mais um código, menos dúvida" na cadeia de códigos (R29):** o "mesmo dia" juntava um código ao
             período quando o último a acabar era desse dia, mesmo com um código da véspera a acabar 6 h antes (7); e juntava dois
             códigos por baixo de um serviço certo a que faltam horas (8). Agora só junta quando TODOS os códigos do período são
             desse dia (ou já estão longe: `ends`) e nenhum serviço a que faltam horas fica por cima (`whyOver`); senão fica a
             dúvida do gravado.
           - **Achado 11 — um código inteiro DENTRO de um serviço conhecido (`inside`) trazia a dúvida do "sem teto" (R31):** não
             tem leitura própria; deixou de contar como o evento "que pode ser um PSV" (`psv`, no `unkVerdict`).
         - **Frases e citação, corrigidas:** (14) "sem as horas dele" → "sem essa hora" / "sem essas horas" (Simulação, PT e EN);
           (15) antes do serviço anterior ainda se dizia "se for um serviço" de um serviço certo (antigo); (16) dois comentários do
           `buildLine` citavam o ORO.FTL.225(d) para a assistência no aeroporto — é o CS FTL.1.225(a)(2)(i) e o ORO.FTL.225(c)
           (conferido em `fontes/ftl`; só comentários, o código não muda).
         - **5 ERROS ANTIGOS que as regras não taparam — iguais no motor gravado, ANOTADOS e por corrigir:**
           - **Achado 6 (o mais grave): a volta DURANTE a assistência em casa do bloco seguinte.** `{D3: off('09:00','17:00'), D4:
             {...sbh('04:00','14:00'), extra:[F('10:00','14:00','LIS-MAD')]}}` com K0 a D2 (09:30–13:30) e K1 a D4 (05:00–08:00):
             a app diz "Não, 11 h de 12 h" e "Repouso até às 05:00"; com K0 e K1 como a ida e a volta são 11 h para 10 h ("Sim") e
             o "Repouso até" são as 03:00. Proposta da revisão: quando o bloco seguinte abre com uma assistência em casa, aceitar
             a volta até ao 1.º PSV dele.
           - **Achado 9: um código que TOCA o fim de um escritório sem hora de início** (`{D1: F('14:00','21:30'), D2: escritório
             sem início até às 13:00, D4: off('10:00','12:00')}` com KQ às 13:00–15:00): nenhum par; com KQ como voo o repouso
             antes dele não se sabe. Com KQ às 13:30 a app já diz "incerto". É a razão do achado 1 da 3.ª revisão, na sobreposição.
           - **Achado 10: menos informação, mais certeza.** K1 a D3 só com hora de início (10:00) e K2 a D4 (08:00–09:00): nenhum
             par; com K1 a acabar às 02:00 a app diz "incerto". (Um código sem hora de fim cobre o seguinte, e a cadeia junta-os.)
           - **Achado 12: o Início cala-se ("sem serviço seguinte") em três casos com aviso nas leituras** — um voo só com os
             calços antes de uma assistência em casa e de um código; um voo sem hora de fim, um escritório e um código; e dois
             códigos seguidos depois de um voo (o 1.º já acabado).
           - **Achado 13 (menor):** um código sem horas no dia de um voo sem apresentação — o Início não fala desse voo.
         - **Três suspeitas que a revisão NÃO confirmou como erro** (para quem pegar nisto): a volta SEM horas no mesmo dia da ida,
           depois de uma assistência em casa (o "Repouso até" fica nas 12 h; com horas passa a 10 h); `off 08–13` a D3, K0 a D2,
           K1 às 23:15–23:45 e voo às 00:30 (agora "incerto", no gravado "curto": certo para o repouso depois do escritório, mas
           antes do voo todas as leituras são curtas); e o achado 6 com K1 até às 18:30.
         - **O que a revisão NÃO conferiu:** as suites e as provas (correram-se à parte, abaixo), as noites da mudança da hora,
           `ctx.inBase === false`, outras bases e rotações com fusos, o PSV prolongado na R22, códigos de vários dias, as FAQ da
           EASA e os ecrãs. As correções desta revisão NÃO tiveram, elas próprias, outra revisão independente: são apertos (onde a
           regra deixa de se aplicar fica o veredicto gravado), conferidos pelos testes, pelas sondas e pelas duas baterias.
         - **O que as provas mostraram DEPOIS destas correções, e o acerto (2026-12-26, de madrugada):**
           - **Uma falha nova face ao gravado, corrigida com o teste primeiro (golden secção 3g, "acerto").** A descida medida do fim
             do código (`xt`, achado 1) valia em TODOS os caminhos da regra do sítio, também nos que o gravado já tinha (sem bloco
             seguinte, ou com um sem rota). Aí a ponta de baixo do "Repouso até" subia para o que dá a leitura DESSE código e
             deixava de fora a de um código curto colado depois do fim do bloco. A escala 1542 do grupo "e": um voo, a assistência
             no aeroporto até às 10:30, K0 das 10:30 às 11:30 e K1 das 04:00 às 12:00 — a app dizia "Repouso até 22:00 ou mais" e,
             com K0 como voo de saída, são 21:30 (o gravado dizia 20:30). **Acerto: `xt` só onde a regra é nova (`routed`: o bloco
             seguinte tem rota); no resto a conta é a do gravado.**
           - **17 escalas em 15 267 em que a dúvida que o conferidor pede deixou de aparecer — ficam como no gravado, ANOTADAS
             (6 delas resolveram-se depois, com o acerto da ida chamada, abaixo; ficam 11).**
             Todas com o bloco a acabar numa assistência em casa e a volta a começar antes do fim que a escala dá a essa
             assistência (o achado 3). Em 7 a ida é o próprio voo da chamada (dentro da assistência): o resto da assistência já
             não existe, a volta é um PSV à parte e a leitura dá 10 h desde o fim da ida; em 9 a ida é antes da assistência e a
             volta é de madrugada, já no dia seguinte; numa a volta cobre a assistência inteira. A regra de antes da 4.ª revisão
             acertava nestas e errava no caso 3 dela (10 h onde todas as leituras dão 12 h); a de agora acerta no caso 3 e, nestas,
             diz as 12 h do gravado. Para as separar é preciso saber, em cada leitura, qual é o último bloco do dia (a volta pode
             ser dele ou do dia seguinte: com a ida das 10:00 às 12:00 dentro da assistência e a volta às 22:30 do mesmo dia, todas
             as leituras dão 12 h; com a volta colada aos serviços do dia seguinte, uma dá 10 h) — não se fez: é uma ronda nova de
             regras. As escalas: p 389, 856, 1225, 1510, 1767, 2410 · d 1654, 1707, 2415 · s 180, 833, 1359, 1597, 2260 · x 228,
             2132 · e 1756 (`rev8/esc.js <grupo> <i>`); a classificação de cada uma sai de `rev12/d1.js` com `DBG=1` sobre a cópia
             `exp6`; as sondas da família estão em `rev12/q2.js`.
           - **Um erro antigo que estas provas mostraram (igual no gravado), ANOTADO:** um código curto que começa NO FIM do bloco,
             ou logo depois no mesmo dia, não é candidato da regra do sítio. Se for o voo de saída, o período vai até ao fim dele e o
             mínimo são 10 h desde aí — menos do que 12 h desde o fim do bloco quando o código acaba menos de 2 h depois. Escritório
             das 09:00 às 17:00 e K0 das 17:00 às 18:00: a app diz "Repouso até 05:00 ou mais" e, com K0 como voo de saída, são
             04:00 (`rev12/q1.js`). Corrigir é fazer desses códigos candidatos, com a descida medida do fim deles (a conta do
             `xt`) — e então o `xt` pode valer em todo o lado.
           - **Uma medida nova — as dúvidas que nenhuma leitura dá (`rev12/falsas.js`) — e os três acertos que saíram dela.** O
             conferidor só aponta o que a app dá por CERTO e uma leitura desmente; não vê o contrário: a app dizer "incerto", ou
             alargar o "Repouso até", onde todas as leituras concordam. A medida lê o que a 2.ª bateria já guarda por escala e conta
             só o que é NOVO face ao motor gravado. Deu: **nenhum "incerto" novo onde todas as leituras dizem "curto"** (0 em
             13 267 escalas); e a ponta de baixo do "Repouso até" 2 h abaixo de todas as leituras em 172 escalas antes das
             correções da 4.ª revisão, 73 depois delas e **25 agora**. Os três acertos, todos só onde a regra é nova (`routed`) e com
             o teste primeiro (golden secção 3g, "acerto"):
             - **A ida é o voo da CHAMADA** (começa durante a assistência em casa que fecha o bloco; `called`): nessa leitura a
               assistência acaba com a apresentação (CS FTL.1.225(b)(5)), o bloco vai até ao fim da ida e é daí que conta o
               repouso. A descida media-se do fim que a escala dá à assistência (10 h desde aí, que nenhuma leitura dá quando a
               ida acaba mais tarde); mede-se agora do fim da ida.
             - **A volta julga-se em relação à ida chamada** (`isBackOf`): depois do fim dela, e sem ser do mesmo período dela (o
               mesmo dia e menos de 10 h: a regra dos blocos). Julgava-se pelo fim da assistência: a volta 6 h depois da ida
               passava (uma dúvida falsa) e a volta 10 h 30 depois dela, ainda dentro das horas da assistência, não (a dúvida
               certa perdia-se). **Recupera 6 das 17 escalas de cima** (d 1654, s 180, 1359 e 1597 por inteiro; p 1510 e 2410 em
               parte); as outras 11 ficam como no gravado.
             - **O período dessa leitura conta desde o 1.º serviço verdadeiro do bloco** (ORO.FTL.235(b), "o período de serviço
               precedente"; `pFrom`), não só o código: com um escritório ou um voo antes da assistência, no mesmo bloco, nada desce.
           - **As 25 que ficam, ANOTADAS** (a app mostra o "Repouso até" 2 h mais cedo do que qualquer leitura; o veredicto não
             muda). 17 são do grupo dos serviços a que faltam horas, com um deles entre a ida e a volta: um voo com rota e sem hora
             de apresentação fixa o sítio e a regra do sítio não o lê (a escala e 938) — é o ponto B, as causas por decidir. Em 3
             a ida começa antes do bloco e acaba dentro dele (p 2463, r 2358, x 1485); em 2 a ida é toda antes do bloco (d 2026,
             r 1751); em 2 há um voo conhecido dentro de uma assistência em casa que continua depois dele (d 1445, d 2403); e 1 é
             nova deste acerto, com duas assistências em casa no mesmo dia (x 1681: com uma só, a leitura dá exatamente o que a app
             mostra — `rev12/q5.js`). A lista está em `rev12/ateBaixoNovo3.txt`; a classificação sai de `rev12/d3.js` com `DBG=1`
             sobre a cópia `exp6`.
           - **O que esta medida NÃO vê:** os geradores não fazem buracos de sítio na escala conhecida, por isso o caminho "o voo
             seguinte parte de outro aeroporto" só está coberto pelos testes; e os "incertos" novos onde todas as leituras concretas
             estão bem (cerca de 400 em 13 267 escalas; o gravado tem perto de 12 000 da mesma classe, por convenção) não se abriram
             um a um. Estes acertos também NÃO tiveram revisão independente: só apertam ou afinam a regra nova e conferiram-se pelos
             testes, pelas sondas e pelas duas baterias, corridas de novo depois de cada um.
       - **Como se verificou (com o motor final):** `test:unknown` passou de 438 a 591 asserções (a secção 3g: cada regra com os seus
         controlos, mais os das correções das 3.ª e 4.ª revisões e dos acertos de depois; nenhum teste antigo mudou) · o conferidor por leituras, 7 sementes × 170
         escalas: 0 falhas · o gerador largo (2700 escalas): 58 com falha (72 no gravado), 0 falhas novas (as 3 a mais do que as 55
         de antes do acerto do achado 9 são as do serviço em terra que começa durante um voo, acima) · códigos sem horas (300): 8 e
         8, 0 novas · os subconjuntos (900 escalas): 0 (o gravado tinha 2 — o ponto C) · contra o commit, sem códigos e sem horas em
         falta: 18 094 veredictos iguais, 0 diferentes · o calendário de teste do guião do iPhone: igual, o guião não muda · as
         13 267 escalas da 2.ª revisão: com alguma diferença 669 (1137 no gravado; eram 661 antes das correções da 4.ª revisão — a
         diferença são as escalas "que ficam como no gravado", acima); nenhuma escala com falha nova em seis grupos, e as 8 de cima
         no grupo "e" · a medida das dúvidas que nenhuma leitura dá (`rev12/falsas.js`): 0 "incertos" novos onde todas as leituras
         dizem "curto", e 25 descidas de 2 h do "Repouso até" sem leitura que as dê (acima). **A afinação da R22 conferiu-se à parte:** as mesmas 13 267 escalas com o motor de antes e de
         depois dela dão as mesmas falhas, e mais uma: a escala 498 do grupo "s" (o caso (c) do achado 5, acima), que a regra de
         antes tapava por engano.
       - **Visto nesta sessão e POR CORRIGIR (nada se corrigiu em silêncio):**
         - **CORRIGIDO a 2026-12-26 (topo: "os dois erros do repouso sem códigos", ponto 2).** **Sem códigos — um repouso NEGATIVO.** Um escritório conhecido a meio de uma assistência em casa que passa a meia-noite, com
           um voo no mesmo dia (assistência das 20:00 às 08:00 a 1/7; escritório das 02:00 às 04:00 e voo às 10:00 a 2/7) dá "Não: −6 h
           de 12 h". O repouso conta-se do FIM da assistência, que é depois do início do escritório; o que conta é o de antes da
           assistência (ORO.FTL.105(21); CS FTL.1.225(b)(5)). É antigo: igual no `1394f22` e no `090c614`. Sonda:
           `D:\PROJECTOS\CrewPact-temp\sessao\rev8\g31.js`.
         - **Sem códigos:** um serviço em terra sem sítio conhecido antes, seguido de um voo que parte de fora da base, dá "Não" pelas
           12 h quando o PSV começa fora (10 h, ORO.FTL.235(b)). É a R22 sem código nenhum.
         - **Depois de um serviço sem hora de apresentação nunca há "cumprido"**, por muito tempo que passe: não há teto. É assim antes de
           um voo conhecido (`estBefore`) e a R30 faz igual antes de um código. Um teto seria uma convenção nova (o serviço não pode ter
           começado antes das 00:00 do seu dia, por exemplo).
         - **O "curto" fica preso ao bloco assistência + voo (R27):** com um código durante a assistência em casa e menos do que o mínimo
           entre ele e o voo, a app diz "Não" com o repouso de antes da assistência (10 h de 12 h); na leitura "o código é um serviço" o
           "Não" é o do repouso entre o código e o voo (6 h 30). A resposta é "Não" em todas as leituras; o que muda é o número.
         - **Na folha da pergunta** ("Repouso antes do report") a linha do número deixou de aparecer quando o número não é nem um mínimo
           nem um máximo (`unkNoNum`), como o Início já fazia.
         - **Por medir:** depois de uma assistência sem bifurcação possível a app pode ficar mais prudente do que todas as leituras (um
           teto acima do de qualquer uma). Não vai contra a regra ("certo" só quando o é em todas), mas é um "Incerto" a mais.
         - **Com códigos — a app não diz nada onde uma leitura diz "Não": um código durante uma assistência em casa que está NO MESMO BLOCO
           de um serviço anterior** (mesmo dia, sem o repouso mínimo pelo meio). Voo das 09:00 às 11:30 a 1/7, assistência em casa das
           23:30 às 14:30 e um código às 05:00 de 2/7: se o código for o voo da chamada, o repouso que conta é o de antes da assistência
           (CS FTL.1.225(b)(5)) — 11 h 30, menos do que as 12 h. Com a assistência a começar já no dia seguinte (outro bloco) a app diz
           "incerto", como deve; no mesmo dia não há par nenhum onde pôr a dúvida. É antigo (igual no `1394f22` e no `090c614`). Viu-se
           ao abrir, uma a uma, as vistas do grupo "e" em que a app diz "cumprido" (ou nada) e uma leitura diz "Não": são 9 (as escalas
           379, 1145, 761 e 1902); a prova só o mostra quando há mais serviço depois. A correção pede um veredicto DENTRO do bloco em
           três sítios (`restVerdicts`, `restAround`, `restStatus`); a frase já existe ("durante a tua assistência em casa. Se for o voo
           da chamada…"). **Recomendação: é o primeiro a corrigir a seguir, com o teste primeiro.** Sonda:
           `D:\PROJECTOS\CrewPact-temp\sessao\rev8\g33.js`.
         - **Com códigos — dois acontecimentos por conhecer seguidos, sem serviço conhecido antes** (um código e um serviço a que faltam
           horas): se o primeiro for um serviço e o segundo um voo, o repouso entre os dois pode não chegar, e a app só o diz quando há
           um serviço conhecido antes deles (com ele, a cadeia lê-se no `unkVerdict`). No grupo "e" são cerca de 30 vistas; em todas a
           escala tem um serviço sem hora de início, que a app já marca como incompleto no próprio dia.
         - **Vistas que são só da prova** (a app diz a dúvida, noutro sítio): a prova compara "antes" e "depois" de cada serviço pelo dia,
           e numa leitura os blocos compõem-se de outra maneira (as escalas 2386, 243 e 1243: a app dá "incerto" no repouso antes do
           bloco e a leitura mostra o "Não" depois da assistência).
       - **Onde está:** `data/today.js` (`buildLine`: `placedAp`, `baseAp`; `restServices`: `alt.unk`, `alt.src`; `blockDepOf`,
         `unkPlaceDoubt` (com `loEnd`, `sKnown`, `liveEnd`, `extOf`, `isBack`, `backOf`, `routed`, `called`, `isBackOf`, `pFrom`),
         `unkTopBefore` (`joinOf`), `unkReducedBefore`, `unkSbTop`, `unkGroundTop`, `unkHiBefore`, `estJustBefore`,
         `unkStartHi`, `estBehindSb`, `unkVerdict`, `unkTag` (`unkGround`, `unkSbCut`, `unkEst`), `withUnknown`, `unkSbCut`,
         `unkBeforeNotFdp`, `unkAlone`, `needAfter` no `unkBeforeNotFdp`, o ramo "até um código" do `restStatus`) · `data/hojeItems.js` e
         `data/simulation.js` (as frases `unkGround`, `unkSbCut` e `unkEst`, em português e inglês) · `components/QuestionDetailSheet.js` · `scripts/unknown-codes.test.js` (a secção 3g). O `ftl/index.js`
         não mudou (`ENGINE_VERSION` 22). As sondas e as provas estão em `D:\PROJECTOS\CrewPact-temp\sessao\rev8\` (pasta temporária).
     - **POR CORRIGIR, da mesma sessão (anotado, não feito).** Os cenários completos estão nos registos das duas revisões, em
       `D:\PROJECTOS\CrewPact-temp\sessao\rec\wf1.json` e `wf2.json` (pasta temporária: copiar antes de a limpar).
       - **A · A recuperação, sem códigos (erros antigos; confirmados por sonda a 2026-12-24, iguais na versão gravada):**
         - ~~REC-MESLIVRE: um mês civil sem serviços dá "faltam recuperações de 2 dias locais" CERTO~~ — **FEITO a 2026-12-25** (o bloco "OS 2
           DIAS LOCAIS DUAS VEZES POR MÊS: AS DUAS CONTAS", logo acima).
         - **REC-17: uma falta de recuperação que continua deixa de se ver ao 3.º dia.** Vinte dias seguidos de serviço dão um aviso com a data do
           limite (8/7); a 10/7 o Início já diz "ok", sem ter havido recuperação.
         - **REC-11: sem uma recuperação conhecida antes, não há aviso,** mesmo quando a própria escala prova mais de 168 h (9 dias seguidos no
           início da escala guardada).
         - **REC-INCOMPLETO: um serviço conhecido sem hora de apresentação é invisível para a recuperação** (sem aviso; com a hora dava as 168 h
           certas). Devia ficar incerto.
         - **T-11 (novo): o voo da chamada de uma assistência em casa, ou de uma reserva, a seguir a um tardio ou noturno não leva o aviso da
           noite local** (sem a assistência leva; no aeroporto leva). A regra fala de uma passagem PLANEADA: ver a lei e as FAQ antes de decidir.
         - **T-3:** a assistência em casa conta como matinal, tardio ou noturno para as 60 h, com aviso certo (ler antes `fontes/easa/faq-47630.txt`
           e `faq-47642.txt`) · **T-5:** um serviço em terra entre um tardio e um matinal cala a noite local (por medir) · **L12:** um código lido
           como PSV não leva o pós-voo (por medir) · a reserva com horas como linha da recuperação (CS FTL.1.230) · um código com as duas horas
           dentro de uma assistência no aeroporto, antes do voo da chamada, dá "noite local incerta" (conservador, talvez a mais).
         - **Por confirmar:** REC-12 (um incumprimento certo em todas as leituras, mas com datas diferentes, sai como dois incertos) ·
           REC-13 e DES-MESES (os meses avaliados mudam com a leitura do código) · REC-14 (um código por cima do voo matinal seguinte).
       - **B · O repouso MÍNIMO e os limites com dois ou mais códigos (a mesma família de erro):**
         - ~~REP-1, REP-2, REP-3, REP-4, REP-5 e REP-8~~ — **FEITOS a 2026-12-25** (o bloco "O REPOUSO MÍNIMO COM DOIS OU MAIS CÓDIGOS", logo
           acima).
         - **Confirmados pelo conferidor por leituras a 2026-12-25 (todos existem também com UM código). O Nuno aprovou-os no mesmo dia
           ("desde que esteja pela lei sim") e fizeram-se à noite — cada ponto diz o que ficou; o detalhe está em "O QUE O CONFERIDOR DO
           REPOUSO AINDA ENCONTRAVA: AS 27 ESCALAS", acima:**
           - **REP-6 (FEITO: a regra 3; os três menores que vinham com ele continuam anotados):** um código colado antes do serviço S alonga o período de S; o repouso de S até ao serviço A pode ter sido reduzido, e
             então o repouso depois de A aumenta pela diferença (CS FTL.1.235(c)(3)). A app dá o teto de depois de A como certo. Acontece com
             um código e em cadeia de dois. **Corrigir traz mais "Incerto" no dia a seguir a um código** (o teto conta 18 h ou mais): é o
             passo seguinte recomendado, com esse aviso. **Fazem-se com ele (da revisão independente do bloco, 2026-12-25):** o "+2 h ou
             +4 h" com dois códigos atrás de um voo prolongado (achado 5); um "curto" falso com um só código (voo prolongado sem serviço
             anterior, com um código antes); e um serviço conhecido sem hora de início a contar desde as 00:00 mesmo com um voo da véspera
             a acabar às 02:30.
           - **O período através de um serviço conhecido (FEITO com as duas horas: a regra 3 e a R16; com códigos sem horas continua):** um código colado DEPOIS de um serviço conhecido continua o período dele (e dos
             códigos colados antes); o teto só conta a duração do código. (Exemplo guardado: `node scripts/provas/codigos-leituras.js 7 150
             40`, escala 143 — um voo até às 22:00 em Madrid, um código às 23:00 sem hora de fim, e o voo de dois dias depois: a app dá 24 h
             de teto e uma leitura pede 26 h 58.)
           - **Um código colado depois de um serviço em terra pode fazer do bloco um voo (FEITO: a regra 2, a R17 e a R21):** a app dizia "sem mínimo" e numa leitura o repouso sai
             curto.
           - **Códigos antes de um 1.º bloco que não é voo, ou sem serviço seguinte** (a família do REP-12): a app cala-se. (POR CORRIGIR.)
           - **DES-1:** um código sem horas acaba às 24:00 no repouso, e pode passar a meia-noite. (POR CORRIGIR.)
           - **Assistência em casa com um código (FEITO em parte: a regra 6 e as R1, R4, R5 e R12; fica o "curto" que uma leitura "serviço
             em terra" desfaz, em "Ficou anotado"):** a ponta de baixo ficava alta de mais, e há um "curto" que uma leitura desfaz.
           - Os exemplos saem do conferidor: `node scripts/provas/codigos-leituras.js 7,11,23 300 3 exact 1`.
         - **Por confirmar:** REP-7 (um "curto" que depende de um repouso reduzido anterior) · REP-9 e REP-10 ("no máximo" e "pelo menos" errados)
           · REP-11 (um serviço só com a hora dos calços) · um código colado entre 10 h e 12 h antes de um serviço fora da base (a leitura
           "repouso reduzido" pode pedir mais do que a do colado; visto só por raciocínio) · LIM-1 (o "no máximo" dos 7, 14 e 28 dias não soma
           o intervalo entre o código e o serviço do mesmo dia) · LIM-2 (um código dentro do intervalo de um dia repartido soma-se a tempo já
           contado) · SL-1 e SL-2 (a folha do serviço) · HOJE-1 a 3 ("Dentro dos limites?" e o repouso sem serviço seguinte) · EST-1 a 3 (os
           Números: o repouso mais curto e as folgas) · SIM-2 a 4 (as noites seguidas na Simulação) · IMP-2 (o último serviço de uma leitura
           com um código a seguir).
         - **Como corrigir:** o mesmo método: o teste primeiro, cada código lido por si, e o conferidor por leituras
           (`scripts/provas/codigos-leituras.js`), que tem de acabar em zero.
       - **Ordem recomendada:** a tabela dos códigos da easyJet (à espera da lista do Nuno e de um calendário verdadeiro; com ela quase deixam de
         existir códigos por conhecer) · ~~o REC-MESLIVRE~~ e ~~o repouso com dois ou mais códigos~~ (feitos a 2026-12-25) · ~~o REP-6 e o resto
         do que o conferidor encontrava~~ (feito a 2026-12-25, à noite) · ~~os 6 erros antigos do repouso anotados pela 2.ª revisão, o código sem
         horas que tirava uma dúvida e o erro claro dos códigos junto com serviços a que faltam horas~~ (feitos a 2026-12-26: as regras
         R22 a R32) · **os 6 erros antigos que a 3.ª revisão anotou e o código durante a assistência em casa do mesmo bloco (o teste
         primeiro; os achados 7, 2 e 4, depois o 5 e o 6; o 3 vai com a decisão (3) do ponto B), e os 5 que a 4.ª revisão anotou (o 6
         dela primeiro: a volta durante a assistência em casa do bloco seguinte; depois o 9, o 10, o 12 e o 13) — todos com um código
         por conhecer numa posição rara: a tabela dos códigos tira-lhes quase todo o peso, e cada ronda de regras tem trazido
         regressões (2 achadas pela 3.ª revisão e 8 pela 4.ª), por isso só com revisão independente no fim** · o sítio de um serviço em terra que começa durante um voo (os dois
         motores; prioridade baixa) · **as duas decisões que ficaram para o Nuno, no bloco "OS TRÊS PONTOS ANOTADOS": o repouso negativo sem códigos (um
         erro antigo, corrige-se com teste) e as 24 h também para um serviço a que faltam horas colado a um serviço conhecido (muda
         números sem códigos)** · os limites com dois ou mais códigos (LIM-1, LIM-2) · o resto do A · e, numa sessão Opus, os 3 esboços
         do lugar da recuperação incerta no Início.
     - **Por fazer, visto agora:** o PDF importado com códigos novos (só no dev build).
     - **Onde está:** `data/menuDock.js` (a lista; golden `test:menu`, 350) · `components/TabBar.js` · `data/reportBoard.js` (`test:reports`, 79) ·
       `data/ftlRecord.js` (`test:record`, 72; `codesInDoubt` serve a página e o papel) · `ftl/unknownCodes.js` (`unknownOutside`; `test:unknown`, 88;
       `test:incomplete`, 49) · `data/remoteCodes.js` (o que já se avisou) · `screens/RelatoriosScreen.js`.
   - **Bloqueio, Face ID e conta por apagar: a A nos três (`design/bloqueio-3.html`, escolha do Nuno, 2026-12-23). NO CÓDIGO (2026-12-24), POR VER NO IPHONE.** Eram
     os últimos ecrãs da `Porta` (a placa de tinta), que acabou, com a `Pagina` e o `BiometricOfferScreen`. Se no iPhone o "Abrir" não se perceber logo,
     passa-se à B do bloqueio (o botão largo, por extenso).
     - **O bloqueio** (`screens/LockScreen.js`): o desenho do Início com três cartões iguais fechados num monte. O círculo do menu diz "Abrir", a cápsula "Outra
       forma", e ao abrir os cartões vão para os sítios. É a mesma capa no multitarefas, e tapa também as folhas abertas. As peças são as do menu
       (`components/MenuPieces.js`). Com a porta fechada, nada da app está montado por baixo.
     - **Outra forma** (`components/LockProof.js`): a palavra-passe ou um código por e-mail. "Sair da conta" está aqui e pergunta antes.
     - **Ligar o Face ID** (`components/FaceOffer.js`): uma folha por cima do Início, uma vez por conta, na 2.ª abertura.
     - **A conta por apagar** (`screens/ReactivateScreen.js` · `data/deletionBoard.js`): os dias em grande, em dias do calendário; no último, a hora.
     - **As regras:** `data/lockDoor.js` (que capa se vê, o que quer dizer cada resposta do iPhone, as palavras). A sessão: `data/openSession.js` ·
       `data/noRestore.js`. Golden `test:lock` (126, a 51.ª suite).
     - **Frases mudadas face ao esboço:** "usa outra forma" e não "usa a palavra-passe" (quem entrou com um código não a tem); sem o bloqueio ligado, a capa do
       multitarefas não promete que só tu vês.
     - **Erros antigos corrigidos (golden primeiro).** Face ID: cancelar contava como falha e abanava; a capa tapava o próprio pedido do iPhone e as autorizações; a
       pergunta repetia-se a quem o ligou no Perfil. Bloqueio: a Simulação e a faixa "sem ligação" ficavam por cima; depois de sair, o bloqueio e as
       mudanças por rever passavam para a conta seguinte. Sem rede: passada uma hora, a app ficava quase um minuto à espera e podia pedir para entrar; quem
       tinha a conta por apagar era posto fora; sair da conta não saía. Conta por apagar: os dias contavam-se em blocos de 24 horas. Um código errado
       dizia "expirou".
     - **Sair é sair, com ou sem rede:** apaga-se a sessão do telemóvel e só depois se avisa o servidor. O "sair" da biblioteca espera pela rede, até 30 s, e
       apagava a sessão de quem entrasse a seguir (reproduzido com a biblioteca verdadeira; o porquê está em `data/openSession.js`). Sem rede, a sessão
       antiga fica por terminar no servidor até expirar, mas já não está no telemóvel.
     - **Limites conhecidos:** em `docs/dev-build.md`, ponto do Face ID.
     - **Revisão independente:** 21 achados, 20 confirmados e corrigidos; o outro (um toque numa notificação que se perde ao trancar) está no dev build.
     - **Verificado (também para os Relatórios):** 51 suites, guardião e exportação iOS verdes. No computador, com a app inteira e dados inventados: abrir, falhar,
       cancelar, outra forma, sair, entrar com outra conta, mais de 5 minutos fora, folha aberta no multitarefas, sem rede e com a rede presa, conta por
       apagar, a lista, os PDF e a tabela; 390 e 375, português e inglês, dia e noite: nada cortado, contraste ≥ 4,5. **Não testado:** o iPhone, o
       VoiceOver, a letra do sistema no máximo e a tabela num Excel verdadeiro.
   - **A pasta `supabase/.temp` saiu do git (2026-12-23, com o "sim" do Nuno).** São notas que a ferramenta do Supabase escreve sozinha (a versão
     mais recente dela e a que projeto está ligada); a app não as usa. Ficam no PC e no `.gitignore`. Noutro PC, `npx supabase link` volta a criá-las.

**Verificado no ponto 4:** os 32 estados do Início, a Escala, os Números, o Perfil, o Detalhe e a Simulação desenhados com os componentes
verdadeiros numa página de ensaio, a 375 e 390, em português e inglês, comparados com a versão anterior. Texto cortado: nenhum novo (quatro
corrigidos). A 390 só desliza "Atraso, já aterrou" (7 pontos, a pernoita) e, em inglês, "tudo a horas" (4). A 375 ficou melhor do que
estava no dia de voo e na véspera, e pior em "Folga, a escala mudou" (as férias ficam a meio; vê-se ao deslizar). Contraste: todos os
textos do Início ≥ 4,5 de dia e de noite. **Não testado:** o iPhone e a letra do sistema no máximo.

**Um erro antigo, encontrado e corrigido (golden em `test:firstrun`):** gravar dados da própria conta era tratado como uma entrada nova
(`App.js`, `handleSetUser`). Mudar o nome no Perfil apagava o perfil da memória (um piloto passava a cabine até reabrir a app), e o passo da
escala não aparecia a quem entrava pela primeira vez. Agora só conta como entrada se a conta mudar (`sameAccount`).
**Verificado:** 44 suites, guardião e exportação iOS verdes. A B foi percorrida numa versão web de teste, com o calendário do guião: do
e-mail ao Início, recusar o calendário, calendário sem serviços, falha ao gravar, voltar atrás, "Agora não", modo noite, inglês e 375×667. O
contraste calculado passa em todos os textos, menos nas linhas não escolhidas da roda da data (esbatidas de propósito). **Por ver:** tudo no
iPhone (guião, partes 3 e 10), a letra do sistema no máximo e o PDF (só no dev build). As companhias "em breve" ficaram feitas
no mesmo dia (ponto 5).

**Os três avisos do Início que mandavam agir e não se tocavam — FEITOS (achado 6; sem esboço; golden primeiro, `test:homecards` 747; 43
suites + guardião + exportação iOS verdes; por gravar; por ver no iPhone, 4.9, 9.4 e 9.5 do guião).** `data/homeWarns.js` (novo) escreve-os:
- "Não consegui ler a escala" e "Faltam as horas reais" leem o calendário ao toque e dizem sempre o que deu. O segundo cala-se quando a
  mudança desse dia já foi lida (fala o cartão "A escala mudou"). Puxar o Início para baixo também passou a procurar mudanças.
- "Possível RDP" abre uma folha com o valor "até", a regra (Cl. 67.ª do acordo da cabine) e onde se reclama. Não vai direto à Disrupção
  porque no dia do atraso ela está vazia: só lista mudanças confirmadas. O botão da prova aparece quando há prova.
- A Disrupção abre também pela Escala, no cartão da SNC ou do RDP de um dia, e abre no mês certo.
Fica igual: na Auditoria do mês, a SNC e o RDP continuam com "Ver o dia".

**ANTES (2026-12-23, 1.ª conversa):** sessão em Opus 5.6; tudo gravado e enviado no ramo `calculos-repouso-2`. **Para a conversa nova:**
(1) **o Nuno percorre o guião do iPhone** (`docs/verificacao-iphone.md`, partes 1 a 11; se não for a 23/12, gerar antes o calendário com
`node scripts/kit-easyjet.js`) — nada desta sessão foi visto no iPhone; (2) **por decidir pelo Nuno:** o que se guarda na conta ao trocar de
telemóvel (achado 3; **feito a 2026-12-24, ver "Trocar de telemóvel"; o Nuno já correu o SQL; falta o iPhone**), o 1.7 e o 3.10 do guião; (3) **por fazer da auditoria do
percurso** (`docs/auditoria-percurso.md`): ~~os avisos que não se tocam (6)~~ (feito), ~~a primeira vez com 15 ecrãs (8), rever uma mudança
sem sair do Início (9)~~ (feitos), a leitura em segundo plano (2, no dev build); (4) ~~o Mobbin~~ (vê-se); (5) continua a fila de 2026-11-18, abaixo, e os códigos da easyJet que o Nuno
vai trazer (sessão Fable 5.2, pontos 1, 2, 5 e 6).
 **Feito: o guião do iPhone**
(`docs/verificacao-iphone.md`) — junta por ordem de ecrã as listas "Ver no iPhone" de 13 a 18 de novembro, com as respostas tiradas do
motor — e o calendário de teste dele (`node scripts/kit-easyjet.js` → `docs/kit-teste/easyjet-1-escala.ics` e `…-2-faltam-horas.ics`;
as datas contam a partir do dia em que se gera). Os 43 testes passam. **A seguir:** o Nuno percorre o guião.
**Dois erros encontrados ao preparar o guião — CORRIGIDOS (golden primeiro; 43 suites + guardião + exportação iOS verdes; por ver no
iPhone; sem revisão independente):**
(1) **o cartão "A escala mudou" preso no Início.** Uma releitura que perdeu horas fica com o que estava guardado, mas a deteção
automática contava esse dia como alteração, mesmo depois de confirmar. `missingOf` e `lostData` passaram de `data/rosterImport.js` para
`data/rosterDiff.js` (a importação reexporta-os), e o `diffRoster` põe esses dias em `kept`, fora do `counts`. Para não ficar calado, o
"Sincronizar" diz "Escala em dia" e, por baixo, "1 dia veio sem horas: fica o que estava guardado" (`test:diff` +9).
(2) **"serviços sem hora de apresentação" quando não era isso.** Com mais de uma razão no mesmo período, a app chamava assim a tudo o
que sobrava: às horas em falta e também aos dias com o tempo em terra a ler-se de duas maneiras (assistência em casa e voo), a que não
falta nada. Agora cada dia conta por UMA razão (`readDays` deixou de contar os dias que já são de código ou de horas em falta) e dizem-se
todas: na importação e na Simulação (`limitUnc`), no "Dentro dos limites?" e no "Quanto me falta para o limite?", que punha tudo na conta
do código (`test:incomplete` +17). Nenhum número da lei mudou: só as razões que se dizem.
**O método passou à versão 1.6:** o Opus 5.6 no lugar do 5.5, no método global e no `CLAUDE.md` daqui.
**A auditoria do percurso (o Nuno: "vê o user flow da app, está bom, correto?") — só análise, nada mudou:** `docs/auditoria-percurso.md`,
10 achados com o sítio no código. O uso diário está bem; os graves são: (1) se a app perde o acesso ao calendário, o Início não avisa;
(2) só vê mudanças com a app aberta, e os textos prometem mais; (3) trocar de telemóvel perde o arquivo das mudanças, as SNC, as validades
e os hotéis. **À espera do Nuno:** a decisão sobre o (3).
**As correções sem esboço — FEITAS (o Nuno: "sim começa pelas correções"; 43 suites + guardião + exportação iOS verdes; por ver no iPhone,
parte 10 do guião):** as frases que mandavam preencher à mão (golden `test:incomplete` +3); os dois textos que prometiam ver as mudanças
com a app fechada; "6 perguntas"; recusar o calendário explica-se e dá o botão, sem saltar para as Definições (entrada e Escala); a marca
das boas-vindas grava-se com o perfil (`saveProfile`), por isso sair a meio do passo da escala já não as perde, nem às guias; de volta à
app, a lista de calendários relê-se sozinha.
**O aviso do calendário perdido — o Nuno escolheu a A2 (2026-12-23) — CONSTRUÍDA (gravada e enviada; por ver no iPhone, parte 11 do guião):** golden
primeiro (`test:homecards`: quando se avisa, a data da última leitura, o texto e o botão dos três casos, o lugar em cada estado, nas
duas línguas). `data/calendarLost.js` (novo) diz porquê e o quê; `data/calendar.js` passa a dizer porque não leu (`why`: permissão ou
calendário apagado); a hora da última leitura guarda-se no telemóvel (`cp_roster_read_<uid>`, `App.js`). Na folga é um cartão com o botão
certo; nos outros estados a linha, antes do serviço (o cartão inteiro não cabia num dia de voo). Com o calendário perdido, o aviso "A escala
mudou" cala-se: não há como o rever. **Fica como estava:** sem calendário e sem serviços por vir, o Início mostra "Bem-vindo · Liga a escala".
Todos os estados regenerados (`design/estados-todos.html` e `…-noite.html`, 26).
**Duas decisões para o Nuno (estão no guião):** as férias e a doença contam como "de fora" em "O que a app leu do calendário" (1.7);
uma formação de vários dias num só evento deixa incertos os limites dos 14 dias à volta (3.10).
**Expo:** o SDK 59 já saiu; a Expo Go da App Store ainda é a 58.0.9 (visto a 2026-12-23). Não a atualizar até a app subir ao 59. O
`expo install --check` pede versões mais novas (entre elas o worklets 0.13.3), mas o worklets só compara 0.13: não impede o arranque.

**ONDE FICÁMOS (2026-11-18):** **a sessão Fable 5.2 fez os cinco pontos que não dependiam dos códigos — 3, 4, 7, 8 e 9** (a entrada logo
abaixo; GRAVADO E ENVIADO a 2026-11-18, no ramo `calculos-repouso-2`). Ficam para quando chegarem os códigos da easyJet: os pontos 1, 2, 5 e 6.
**Por ver no iPhone:** a lista da entrada abaixo, mais o N3 e tudo de 2026-11-16. **A seguir (Opus):** os 3 esboços da marca da
correção das horas no Registo 245 (ponto 7) · rever no iPhone a folha "Rever a escala" sem o "Corrigir ›" · as calculadoras da lei
na linguagem 3.0 · o "Avião" na verificação (W2) · a guia de três balões do Início · o guião `docs/verificacao-device.md`.

**A SESSÃO FABLE 5.2 — FEITA (2026-11-17/18; golden primeiro em tudo; 43 suites + guardião + exportação iOS verdes; gravada e enviada a 2026-11-18).**
O que mudou, ponto a ponto (o enunciado de cada um está no bloco "SESSÃO FABLE 5.2", mais abaixo):
- **Ponto 8 · o piso do repouso com um buraco de sítio.** O texto mede o piso pelo sítio onde COMEÇA o PSV seguinte ("before
  undertaking an FDP starting at home base" — 12 h; "starting away from home base" — 10 h; ORO.FTL.235(a)(1)/(b)). Numa escala sem
  buracos é o sítio onde o anterior acabou (como a app já fazia). Com um buraco (acaba em OPO, o seguinte parte de LIS, nada pelo
  meio) falta a viagem, e um posicionamento é serviço (ORO.FTL.215): o que se vê é o MÁXIMO do repouso e o mínimo não se sabe →
  **"Incerto · no máximo 25 h 10"**, com o que falta; curto só abaixo das 10 h (o mínimo de todas as leituras). O "Repouso até"
  fica só com a ponta de baixo; a noite local do tardio/noturno → matinal ("planned at home base", CS FTL.1.235(a)(1)) fica
  incerta com o buraco e a base num dos lados. A regra do sítio passou para `data/placeGap.js` (a mesma no repouso, na Simulação
  e na importação; um VOO sem rota pelo meio também é uma viagem para sítio desconhecido: deixou de dar "falta um posicionamento?").
- **Ponto 9 · a camada 2 dos códigos novos** (`ftl/unknownCodes.js`, suite nova `npm run test:unknown`). Um código que a app não
  conhece conta com as duas pontas em TODAS as contas: serviço em 7/14/28 dias — no mínimo nada, no máximo a duração fora do que
  já é serviço; **tempo de voo** (28 dias, ano civil, 12 meses) — no mínimo nada, no máximo a duração do código, porque pode ser um voo
  (desde 2026-12-24 conta-se à parte do serviço: dentro de uma assistência no aeroporto o código não acrescenta serviço, mas pode
  acrescentar voo); o repouso à volta dele — "certo" e
  "curto" só quando o são em todas as leituras (longe dos dois serviços: antes dele o mínimo do anterior, depois dele o mais que
  um serviço com a sua duração pode pedir — a duração ou 14 h, mais 4 h de prolongamento); a recuperação (três leituras: nada ·
  serviço em terra · PSV) e as noites seguidas. O "Dentro dos limites?" ganhou o **"Incerto — serviço em 7 dias entre 58 h e 66 h
  (máx. 60 h)"**; o "Quanto me falta?" e as Estatísticas deixaram de afirmar a folga quando o máximo passa o limite. Um evento de
  vários dias guarda o dia em que acaba (`endISO`); um evento com início igual ao fim não inventa 24 h.
  **De caminho (muda o que já existia):** o "Dentro dos limites?" do Início passa a dizer "incerto" também com um serviço SEM HORA
  DE APRESENTAÇÃO cujo máximo passe o limite (antes só a Simulação e a importação o diziam).
- **Ponto 3 · os dias "a corrigir" entram como incerto** (`incompleteSpans`, suite nova `npm run test:incomplete`). Um serviço sem
  hora de fim, sem hora de início ou sem horas já não fica fora dos limites nem invisível para o repouso: no mínimo nada, no máximo
  o tempo que pode ter ocupado. **Convenções da app, ditas no ecrã (a lei não dá um teto ao período de serviço):** sem fim → até ao
  serviço seguinte ou 24 h depois de começar; sem início → desde as 00:00 do dia (e, se o fim é até ao meio-dia, pode ser o da
  madrugada seguinte: conta até lá); sem horas → o dia inteiro. Na importação o que
  era "a corrigir" (`fix`) passou a "entra incerto" (`unc`): **entram todos, e o "Corrigir ›" saiu** da "Rever a escala" para
  estes (fica só nas pernas que não batem certo); a secção de cima chama-se "Incertos · falta um dado". O golden antigo "o dia sem
  horas fica fora dos 210" mudou de propósito (agora entra com o máximo do dia). **Duas guardas (2.ª revisão):** uma releitura que
  PERDEU horas que a escala guardada tem não a substitui ("a leitura veio sem horas — fica o que estava guardado", `keep`); e o
  arquivo das mudanças só guarda o que se lê dos dois lados (`archiveEntry`: um serviço a que faltam horas não é prova de nada).
- **Ponto 4 · o RDP da cabine e a correção das horas reais.** Relida a Cl. 67.ª (BTE 8/2024, p. 304): o n.º 1 mede "o término do
  tempo de serviço (calços mais 30 minutos)" contra "a escala de serviço programada" — é o fim REAL; nada o limita às mudanças
  avisadas antes do voo (o n.º 3 fala de "atraso"). **A correção depois do voo, vista no dia da operação (ou enquanto o serviço
  ainda corre, se passa a meia-noite), conta como candidato a RDP** — já era assim, fica com golden. **Novo:** vista só em dia
  posterior, o candidato já não se perde em silêncio — fica INCERTO ("vista a 15/07, depois do dia do serviço: conta se as horas
  mudaram no dia da operação"), e na Auditoria do mês o valor aparece como "até X €", fora do total. Também incerto quando a
  mudança do dia chega aos 119 min mas a correção vista depois põe o fim real abaixo disso ("o fim real … ficou a menos de 119 min
  do programado"): a cláusula pede as duas coisas. O ecrã Disrupção diz "incerto" e "até", e o incerto não se regista como dinheiro.
- **Ponto 7 · o arquivo como prova.** `hourCorrections` (`data/ftlRecord.js`): a correção das horas que a app viu depois de o
  serviço começar (pela apresentação antiga E pela nova) vai com a linha do Registo 245 (`corrected`: prevista → real · vista
  a …). O Registo passou a ter a linha de um serviço sem horas e deixou de afirmar um repouso por cima dele. **Falta o desenho da marca no PDF**
  (3 esboços, Opus): o modelo já a leva, o PDF ainda não a mostra.
**Revisão independente (Opus, só com o código, o diff e `fontes/`): feita DUAS vezes; as correções da 2.ª não foram revistas por
uma 3.ª.** Cada achado corrigido tem golden ("revisão N" e "revisão 2/N" nos testes).
- **1.ª (pontos 8 e 9), 15 achados.** Corrigidos: o buraco de sítio com assistência e chamada possível dava "curto" (agora incerto) ·
  um código entre as noites locais de uma rotação dava "certo" · a leitura do calendário verificava sem os códigos · o mínimo a
  seguir da Simulação não via o que o "Repouso até" via (agora é a mesma função, `needAhead`) · um código pelo meio escondia o
  código colado antes do serviço · dois códigos seguidos · o tempo de voo · a folga do "Quanto me falta?" · um código hoje no
  "Dentro dos limites?".
- **2.ª (as correções, o ponto 3, o 4 e o 7), 16 achados.** Corrigidos: a releitura que apagava horas guardadas e criava um RDP
  "certo" falso (as duas guardas do ponto 3) · um código ANTES do serviço anterior (o repouso entre os dois pode ter sido reduzido
  e o seguinte aumenta pela diferença, CS FTL.1.235(c)(3)) · o serviço sem início com o fim de madrugada · "no máximo" onde era
  "pelo menos" ou exato (o repouso que houve conta do fim de um serviço certo) · o voo que passa a meia-noite com um código amanhã ·
  os 12 meses vistos em todos os períodos · o Registo 245 · o RDP com o fim real abaixo dos 119 min · a mudança de escala lida
  como correção das horas · o ecrã Disrupção · "null – 17:00" no Detalhe · as barras "faltam X h" num período incerto.
  A revisão comparou um ano de escala COMPLETA antes e depois: tudo idêntico (as mudanças só aparecem com dados em falta).
**Ficou por fechar (dito pelas revisões, não corrigido — para a próxima sessão Fable):** (a) a recuperação de 36 h e as 60 h com um
buraco de sítio dentro delas (o repouso do par já diz incerto; o aviso de 168 h não) · (b) um dia com registo MANUAL antigo ignora
o código desse dia (hoje nada escreve registos manuais) · (c) o teto "14 h + 4 h" do código colado não soma a diferença de um
repouso reduzido anterior nem o "+4 h entre dois prolongados" (janela de 30 a 45 min) · (d) nas leituras "é um serviço" da
recuperação, um código de vários dias conta só com as horas do 1.º dia · (e) a guarda da releitura só vê horas perdidas, não uma
ROTA perdida (um voo relido sem rota ainda substitui o guardado) · (f) o teto do repouso depois de um serviço sem horas (a
duração ou 14 h, mais 4 h) não se diz no ecrã · (g) num dia com um voo só com calços dentro, o "Tenho descanso?" fala do repouso
antes do serviço seguinte da linha, não do de hoje. **Para o advogado (já era assim):** aos 119 min EXATOS a Cl. 67.ª não fecha
("119 minutos ou mais" e logo "superior a 119"); e "também incluirá perda ou ganho de setores" lido como motivo à parte.
**Ver no iPhone:** (1) o caso do buraco de sítio (um serviço que acaba fora e o seguinte a partir da base, sem posicionamento): o
"Tenho descanso?" incerto com o porquê, o cartão do repouso "mín. 10 h ou mais · falta na escala a viagem de OPO para LIS"; (2) um
calendário de teste com um código novo (SBYX 0600-1400) num dia livre perto de um voo: o "Tenho descanso?", o "Repouso até" e o
"Dentro dos limites?" incertos com o código; o detalhe da pergunta sem barra verde; (3) um evento de escritório sem hora de fim no
calendário: na "Rever a escala" aparece em "Incertos · falta um dado", entra ao importar, o dia fica na Escala, e o Início e os
Números não partem com ele (é a 1.ª vez que a app guarda um serviço sem fim vindo da importação); (4) o 7.º passo da entrada com um
serviço incerto ("1 serviço entra incerto"); (5) Disrupção e Auditoria do mês (cabine) com uma correção vista no dia seguinte:
"até X €" e a frase; no ecrã Disrupção o selo "RDP · incerto" e o valor com "até"; (6) reimportar um PDF pior do que a escala
guardada (uma perna sem horas): a linha diz "a leitura veio sem horas — fica o que estava guardado" e o dia não muda; (7) o
Detalhe de um serviço em terra sem hora de início ("— – 17:00").

**ONDE FICÁMOS (2026-11-17):** o "ONDE FICÁMOS" de ontem gravado (`6ab5ff8`); **o modo noite N3 construído** (gravado e enviado; a
entrada logo abaixo) — a app segue o claro/escuro do iPhone, na app toda. **Por ver no iPhone:** o N3 (a lista na entrada) e tudo de
2026-11-16. **Quarta-feira, 2026-11-18: a sessão Fable 5.2** (o bloco "SESSÃO FABLE 5.2", 9 pontos). **À espera do Nuno:** os códigos
da escala dos serviços e dos extras. **A seguir (Opus):** as calculadoras da lei na linguagem 3.0 · o "Avião" na verificação (W2) ·
a guia de três balões do Início · o guião `docs/verificacao-device.md` em dia com a v3 (com a noite).

**O MODO NOITE N3 — CONSTRUÍDO (2026-11-17, o Nuno: "avança para o N3"; gravado e enviado):** a escolha era de 2026-11-14 (N3 de
`design/modo-noite.html`, "segue o iPhone"; 2026-11-15: a véspera e a pernoita deixam de escurecer sozinhas). **A base do tema:**
cada paleta tem o dia e a noite em bruto e uma versão VIVA (`PELE`, `CARD.auto`, `BRAND`, `MONEY` — `data/constants.js`): no iOS cada
cor viva é uma `DynamicColorIOS` e o próprio iOS troca o claro pelo escuro, também nas folhas de estilo fixas (o React Native 0.88
redesenha as vistas quando o modo muda; os ícones nascem outra vez, `components/Icon.js`). O Início, a barra de abas e o sino escolhem
a paleta em bruto pelo gancho `useDark()` (`hooks/useDark.js`), porque animam e comparam cores. Fora do iOS fica de dia (o Android
ainda não está montado: quando estiver, o tema dele entra no gancho e nas cores vivas ao mesmo tempo). **A noite das páginas 2.0**
(`PELE_DARK`) usa as superfícies da noite do 3.0 (o papel = a folha #1F222A, o suave = o neutro #2A2E38). **N3 nos cartões:** os de
tipo pintam-se com o seu FUNDO (`flightFill`…: de dia a própria cor, à noite o tom fundo) e a letra clara (`onFill*`); os avisos
ficam vivos, com a tinta escura; o quadradinho, o anel do dia e as barras ficam na cor viva (no tom fundo não se viam: 1,5:1).
**Derivado das regras, sem esboço** (erros objetivos ou o N3 aplicado — se quiseres ver alternativas, faço os 3 esboços): a TINTA
inverte (os botões e as escolhas ficam claros à noite, com a letra escura); a PLACA (`PELE.slab`) não inverte — o que é sempre
escuro com letra branca (o aviso, os balões, o resultado das calculadoras, os cartões da Informação, a faixa sem rede, o disco das
iniciais) sobe à noite um degrau acima da folha (#383D48); a marcação amarela desce a um amarelo baço; o ícone do botão principal
passa à letra do botão (`BRAND.onAction`); o interruptor ligado à noite num cinzento médio (a bolinha branca sumia na tinta clara:
1,1:1); as pílulas brancas com tinta por cima passaram a `raised` (à noite a tinta clara ficava sobre o branco); o dia sem cor nos
quadradinhos (notificações, importação) com a tinta do modo; a carteira das Validades com cores da noite; o selo âmbar da
Disrupção e da Estabilidade passou ao âmbar de texto (o #B07840 dava 3,4:1 também de dia). **Sempre de dia:** o poster do ano
(vai como imagem) e a placa da Porta (é sempre de tinta; a folha por baixo segue o iPhone). **O guardião** (`test:design`): mede os
dois modos, par a par (a pele 2.0, o N3, a placa, o dinheiro), e uma regra dura nova — nenhum ecrã preso ao dia (`CARD.day`,
`PELE_DAY`… só nos sítios com motivo) e nenhuma barra de estado presa ao escuro; a dívida das cores soltas desceu de 46 para 38
(linha de base fixada). **Todos os estados do Início à noite**, desenhados a partir do código: `design/estados-todos-noite.html`
(`node scripts/render-estados.js` — também deixou de escurecer a véspera e a pernoita na página do dia). Regras em
`docs/design-system.md` §14 ("O modo noite no código"); `docs/living-interface.md` em dia. 41 suites + guardião + exportação iOS verdes.
**Ver no iPhone** (Definições → Ecrã e brilho → Escuro, e de volta, COM A APP ABERTA — a troca tem de ser imediata): o Início em
cada estado (os cartões de tipo no tom fundo, os avisos vivos, a barra de abas escura); a Escala (o mês, os círculos, a folha de um
serviço); os Números (os extras); o Perfil (o cartão da carreira no azul-noite, os interruptores); a Simulação; as folhas (o sino, a
Prova, o hotel); as páginas 2.0 (Validades com a carteira, Disrupção, Hotéis, Definições); o aviso com "Desfazer"; a Porta (a placa
escura, a folha escura); o teclado; **a troca a meio, com uma folha aberta** (os textos e os ícones mudam sem fechar nada?). Se
alguma coisa ficar na cor do modo antigo depois da troca, diz-me qual: é o sinal de que essa peça precisa do gancho.

**ONDE FICÁMOS (2026-11-16, fim do dia — continua amanhã):** tudo gravado e ENVIADO no ramo `calculos-repouso-2` (o GitHub até
`35b8bad`). Feito hoje: o teste das skills na Simulação e a regra 9 (as skills ao fazermos as coisas); a **Simulação V3** (um serviço
ou uma troca, na linha do tempo, com a Folga); **o mapa da app** (`docs/sitemap.md`) e os seus 5 achados (o toque nas notificações,
a dica do Simular, **um dia abre sempre na mesma folha (F1)**, os extras numa folha nos Números (X2, só para ver), o código sem uso);
a SNC detetada por engano tira-se no dia; o título das folhas cresce; **o que a app não conhece não desaparece** (camada 1: o
"Código novo" no dia e o Início incerto); apagar a conta limpa o telemóvel passados os 7 dias; **os códigos no Supabase e o "Avisar
a CrewPact"** (as tabelas JÁ CORRIDAS e verificadas: leitura sim, escrita pela app não). **Tudo por ver no iPhone** (as listas "Ver no
iPhone" nas entradas de 2026-11-16, abaixo; o toque nas notificações só no dev build). **Quarta-feira, 2026-11-18: a sessão Fable 5.2**
(o bloco "SESSÃO FABLE 5.2", 9 pontos — o 9 é a camada 2 dos códigos novos). **À espera do Nuno:** os códigos da escala dos serviços e
dos extras. **A seguir (Opus):** o modo noite N3 · as calculadoras da lei na linguagem 3.0 · o "Avião" na verificação (W2) · a guia
de três balões do Início · o guião `docs/verificacao-device.md` em dia com a v3.

**ONDE FICÁMOS (2026-11-15, fim do dia — continua amanhã):** gravado no ramo `calculos-repouso-2`: as durações com "h" na app
toda (D1), o repouso "acima do mínimo" (R1), a Simulação 3.0 (S1, `test:simsheet`) e a barra de abas (a N2 afinada). **Por
enviar:** `83c0bd7` e `bd2375f` (o resto está no GitHub até `bedd4f1`). **Tudo por ver no iPhone** (as listas "Ver no iPhone" nas
entradas de 2026-11-14/15, abaixo). **A seguir, por esta ordem:** o modo noite N3 (segue o iPhone — a véspera e a pernoita deixam
de escurecer sozinhas; Opus 5.5 Extra, é a base do tema) · simular vários serviços de uma vez (golden primeiro; o caminho da
importação, `scope: 'day'`; revisão independente no fim) · as calculadoras da lei na linguagem 3.0 · tocar em "Avião" na
verificação (W2) · a guia de três balões do Início · o guião `docs/verificacao-device.md` em dia com a v3. **Para a vez da TAP:**
as horas do relógio à portuguesa nos resumos das cláusulas ("18h00" → "18:00"); o limite de horas de bloco do acordo com as
duas pontas na Simulação; na troca, a folga num dia com dois serviços de voo desconta o per diem do dia duas vezes (na TAP é por dia
de calendário — o `seqMoney` paga cada serviço sozinho; na easyJet está certo).
**OS CÓDIGOS NO SUPABASE E O "AVISAR A CREWPACT" — FEITOS (2026-11-16, o Nuno: "vamos fazer estas"; por gravar):** (1) a tabela
`roster_codes` (`supabase/roster-codes.sql`): a CrewPact acrescenta no painel um código como vem na escala e um tipo; a app lê-a
(`data/remoteCodes.js` — a última cópia já, a tabela de 12 em 12 h, a cópia sem rede) e JUNTA-a aos seus códigos, nunca os tira
(`withRemoteCodes`/`setRemoteCodes` em `data/rosterCodes.js`; o ponto é um ponto, não uma fórmula; só os da companhia; golden
`test:calendar`, 12 casos). (2) o "Avisar a CrewPact": tocar no cartão "Código novo" da Escala → a pergunta → envia SÓ o código, a
companhia, o mês e a versão da app para `code_reports`, SEM o id da conta (a base de dados recusa o que não tiver a forma de um código;
os utilizadores enviam mas não leem); depois o cartão diz "avisaste a CrewPact" (`cp_reported_codes_<uid>`). (3) a política de
privacidade: duas linhas novas e a frase da conservação; as perguntas para o advogado em `docs/pack-advogado.md`.
**FALTA (o Nuno): correr `supabase/roster-codes.sql` no editor de SQL do Supabase (uma vez).** Sem as tabelas, a app segue com os seus
códigos e o aviso diz "Não foi possível enviar agora". Para acrescentar um código: o exemplo de `insert` no fim do ficheiro; os avisos
mais pedidos: a consulta logo a seguir.
**Ver no iPhone:** com a tabela corrida e uma linha (ex.: SBYX → standby aeroporto), reabrir a app e importar — o SBYX deixa de ser
"código novo"; um código novo → tocar → "Enviar" → "Obrigado" e "avisaste a CrewPact"; sem rede → "Não foi possível enviar agora".
**Fable 5.2 → quarta-feira, 2026-11-18** (a lista no bloco "SESSÃO FABLE 5.2", agora com a camada 2 dos códigos novos, ponto 9).
**2026-11-16 (fim):** gravado `0859035` (a V3 e os acertos; por enviar com `83c0bd7` e `bd2375f`). **O mapa da app:** `docs/sitemap.md`,
verificado contra o código — tudo liga, mas 5 achados à espera da escolha do Nuno: (1) tocar numa notificação não abre nada ("Escala
alterada · Toca para rever"); (2) a dica da 1.ª visita ao Início ainda aponta para o ＋ que já não existe; (3) do Início e dos Números,
um dia abre o Detalhe dentro da aba Escala (muda de aba; o ‹ não volta ao Início) — na Escala abre numa folha; (4) os extras sem
entrada (já se sabia); (5) código sem uso (Banner, DayBar, Segmented, ramos da Página do perfil, o parâmetro `hub`).
**O Nuno: "vamos fazer todos, começamos pelo 1 e 2". FEITOS o 1 e o 2** (por gravar): o toque nas notificações leva ao sítio
de cada uma (`notifRoute` com golden em `test:notifications`; `onReminderTap`; o `App.js` espera pelas portas e fecha a Simulação) —
só se vê no dev build (`docs/dev-build.md`); a dica da 1.ª visita e a folha de boas-vindas apontam para o Simular ("Simula aqui" ·
"Simula antes de aceitar"). **Decidido (o Nuno: "muda a frase, vê uma frase ótima"):** o 1.º ponto das boas-vindas dizia "sabes sempre se estás dentro deles"
(a app estima, não declara legalidade) — passou a "Os limites FTL da lei europeia, contados ao minuto com a tua escala — e a lei de
onde vêm, à distância de um toque." **A seguir:** o 3 (3 esboços: um dia abre por cima de onde se está), o 5 (arrumar) e o 4.
**Gravado `e46548e`** (o mapa, o 1, o 2 e a frase das boas-vindas). **O 3 — esboço feito:** `design/abrir-dia.html` — F1 a mesma folha
do serviço em todo o lado (por cima do Início e dos Números, como na Escala; "Fechar" volta onde estavas) — **recomendada** · F2 o
Detalhe empilha-se na aba onde estás (a maneira do iOS, mas a Escala ficava diferente) · F3 meia folha que cresce. Nas três, as
Validades vindas do Início empilham-se no Início. À espera da escolha do Nuno.
**O Nuno: "F1" — FEITA (por gravar):** `components/ServiceSheet.js` (a folha do serviço, tirada da Escala) abre por cima do Início
(tocar num dia, a Auditoria do mês) e dos Números (a Auditoria); a Escala usa a mesma peça. O ecrã do Detalhe dentro da Escala
saiu (a rota `DutyDetail`, o `DutyDetailScreen` e o empurrar "outro serviço do dia" que só ele usava). As Validades estão também na
pilha do Início (o card, o "porquê" e o sino abrem-nas na aba onde se está). A folha que abre depois da Auditoria espera
`SHEET_AFTER_MS` (450 ms — o iOS bloqueia um Modal a abrir com outro a fechar). 41 suites + guardião + exportação iOS verdes.
**Ver no iPhone:** no Início, tocar no cartão do dia → a folha sobe por cima, "Fechar" e puxar para baixo voltam ao Início; tocar num
outro serviço do mesmo dia dentro da folha; a Prova e o hotel dentro da folha; a Auditoria do mês → um dia (fecha e abre a folha sem
prender o ecrã) no Início e nos Números; o cartão das Validades no Início → empilha-se, o ‹ volta ao Início; o sino → Validades no
Início e no Perfil; a Escala continua igual.
**Gravado `a5a418f` e ENVIADO** (o GitHub até `a5a418f`). **O 5 — FEITO (por gravar):** apagados `components/Banner.js`, `DayBar.js` e
`Segmented.js` (ninguém os usava); os ramos idioma/lembretes/bloqueio da Página do perfil (são mini-cartões desde 2026-11-14); o
parâmetro `hub` da Escala; `screens/hojeItems.js` → `data/hojeItems.js`. A dívida do guardião desceu e ficou trancada (`--atualizar`).
**As skills (o Nuno: "devíamos usar as skills ao fazermos as coisas"):** regra 9 do `CLAUDE.md` — Impeccable (craft floor antes; crítica +
auditoria nativa no fim de cada ecrã), animacoes + emil-design-eng com movimento, Vercel + Pro Max na verificação final. **Falta: o 4**
(a lista dos extras nos Números — esboços).
**Gravado `f8100d0`** (a arrumação e a regra 9). **O 4 — esboço feito:** `design/extras-mes.html` — X1 a linha "Extras" abre no cartão com
o € e o "Apagar" em cada evento · **X2 uma folha "Os extras do mês" (o total em cima, cada evento num campo com "Apagar" e Desfazer) —
recomendada** · X3 um cartão com o mês em pontos. Valores de exemplo (a base é a do BTE 29/2026); os nomes são os do acordo. À espera da
escolha do Nuno.
**O Nuno: "X2" — e "não faz sentido apagar os extras, vem tudo do calendário". FEITA, SÓ PARA VER (por gravar):**
`components/ExtrasSheet.js` — a linha "Extras ›" dos Números (do mês ou do ano) abre a folha: o total (o mesmo da linha), cada evento num
campo com o seu € (as **duas pontas** onde o motor as dá: a SNC de abril a outubro, 60 € a 240 €; a DDO/IDO/WFLY a tempo parcial), "e até
mais X €" por baixo do total, e as partes que não são eventos (os papéis e o escritório, dos serviços; o abono para falhas). A lista
que abria dentro do cartão saiu; o `ExtrasManager` (a folha antiga, sem entrada) e o `openExtra` saíram. A dívida do guardião desceu
e ficou trancada. Revisão da regra 9 (Impeccable, em contexto): sem achados objetivos na folha; anotado — o título das folhas 3.0
(`SheetHeader card`) não segue a letra do sistema (peça partilhada, fora deste trabalho).
**Pendente (exceção):** uma SNC confirmada por engano deixou de ter onde se tirar (só a folha antiga o fazia). Raro; se fizer falta, o
sítio é o próprio dia na Escala, como as férias ("Remover deste dia").
**Gravado e ENVIADO `485c24a`.** **O Nuno: "corrigir isto" (as duas notas) — FEITO (por gravar):** (1) na Escala, a SNC/RDP de um dia
trabalhado passou ao cartão das ausências: o valor do dia (as duas pontas de abril a outubro), "Vem das mudanças da escala" e "Remover
deste dia" com confirmação (`rmOvAsk`) — corrige o que a app detetou mal; (2) o título das folhas (`SheetHeader`, as duas variantes)
cresce com a letra do sistema até 130 % e parte em duas linhas (estava desligado desde as janelas C1).
**A doutrina, outra vez (o Nuno: "vem tudo da escala, não se mete nada à mão; sei que na escala faltam códigos de serviços e extras, mas
vou arranjar"):** hoje a SNC/RDP é detetada pela app nas mudanças da escala porque a escala não traz o código dos extras. **Quando o
Nuno trouxer os códigos (serviços e extras), os extras passam a vir SÓ da escala** — a deteção, a confirmação e o "Remover deste dia"
deixam de fazer falta. Pendência no grupo 4 (à espera de documentos).
**Gravado e ENVIADO `3ecfc15`.** **A API do eCrew? (o Nuno perguntou — só análise):** não há API pública; entrar com a palavra-passe da
empresa do tripulante vai contra as regras da companhia e é um risco de segurança; uma API também muda. O calendário continua a fonte;
o que resolve é a app dizer o que não conhece. Pelo caminho oficial, mais tarde: a licença com os sindicatos como alavanca para pedir à
companhia um fornecimento autorizado dos dados.
**O que não se conhece nunca desaparece — CAMADA 1 FEITA (o Nuno: "faz o primeiro ponto já"; por gravar):** um evento com horas que a app
não reconhece e com a forma de um código da escala (2 a 6 maiúsculas, algarismos ou "/" no início) passa a ficar (`unknownOf` em
`data/calendarParse.js`, golden `test:calendar`, 8 casos); um título pessoal ou um dia inteiro sem horas ficam de fora como antes. A leitura
do calendário devolve-os (`getNonFlightInRange` → `readCalendarRoster`, na janela da leitura); a importação (e a entrada) gravam-nos com a
escala (`saveRosterUnknown` substitui os da janela; `cp_rosterunknown_<uid>`). **A Escala** mostra no dia o cartão incerto "Código novo ·
SBYX · 06:00–14:00 · a app não conhece este código: os limites e o repouso deste dia ficam incertos"; **o Início**, com um código
desconhecido no dia em destaque, deixa de dizer "Dentro do limite" — "Limite incerto · falta saber o que é o código SBYX (a app não o
conhece)" (`unknownLegal`, golden `test:homecards`, 5 casos); **a revisão da importação** diz "código novo · fica no dia, incerto".
**CAMADA 2 (por fazer):** o motor contar o evento desconhecido com as duas pontas — no repouso (antes/depois incerto) e nos limites do
ORO.FTL.210 (no mínimo nada, no máximo a duração) — e os dias à volta. Mexe nas contas da lei e na importação: pelo método, **sessão
própria do Fable 5.2, Alto** (golden primeiro, revisão independente).
**Achado de RGPD (já existia, por decidir):** apagar a conta não apaga do telemóvel as chaves locais por utilizador (`cp_hotels_`,
`cp_ae_events_`, `cp_rosterlog_`, agora `cp_rosterunknown_`…). Proposta: apagá-las todas (por `_<uid>`) no fim do "Apagar conta".
**O Nuno: "sim, faz" — FEITO (por gravar):** o "Apagar conta" agenda o apagamento com 7 dias de graça e de propósito não limpa o
telemóvel logo (reativar dentro do prazo recupera tudo). Agora: ao pedir, fica a marca `cp_deletion_due_<uid>` com a data-limite
(`markDeletion`); reativar, ou entrar com a conta viva (talvez reativada noutro telemóvel), tira-a (`clearDeletionMark`); em cada
arranque, uma marca vencida apaga TODAS as chaves locais desse utilizador — as que acabam em `_<uid>` — e só essas
(`purgeDeletedAccounts`; `data/accountPurge.js`, golden `test:export`, 4 casos). **De caminho, um erro meu:** a lista da Simulação V3
estava guardada para o telemóvel inteiro (outra conta no mesmo telemóvel via-a) — passou a por utilizador. Caso de bordo aceite: reativada
noutro telemóvel e este sem abrir durante 7 dias → aqui saem os dados locais (os do servidor voltam a sincronizar).
**Os códigos para quando a app for vendida (o Nuno perguntou o que recomendo), por esta ordem:** (1) a tabela de códigos de cada
companhia completa, com os códigos que o Nuno vai trazer e exemplos reais anonimizados como golden; (2) a camada 2 (o motor conta o
código novo com duas pontas — sessão do Fable 5.2); (3) a tabela no Supabase (só leitura, com a do código como reserva e em cache sem
rede) — corrige-se em minutos sem esperar pela loja; (4) "Avisar a CrewPact" opcional no cartão do código novo — só o código, a
companhia e o mês (sem nome nem escala), dito na política de privacidade.
**Ver no iPhone:** um calendário de teste com um evento "SBYX 0600-1400" (e um "Dentista 10:00"): na revisão, o SBYX "código novo · fica
no dia" e o Dentista "fica de fora"; depois de gravar, o dia na Escala com o cartão "Código novo"; se for o dia em destaque, o Início com
"Limite incerto · falta saber o que é o código SBYX".
**Ver no iPhone:** um dia com SNC na Escala (o cartão, as duas pontas num mês de abril a outubro, "Remover deste dia" → a pergunta →
sai do dia e dos Números); o título de uma folha com a letra do sistema no máximo (parte em duas linhas, o "Fechar" no sítio).
**Ver no iPhone:** Números → "Extras ›" num mês com SNC e doença (o € de cada um; a doença "no total do mês"); um mês de abril a
outubro com SNC (as duas pontas e o "e até mais"); a vista do ano; a cabine com o abono para falhas; VoiceOver nas linhas.
**2026-11-16:** testadas as skills novas na Simulação; o Nuno escolheu **C** (os erros objetivos já + os esboços do veredicto com o
teclado). **Feitos os erros objetivos** (por gravar, por ver no iPhone — ver a entrada de 2026-11-16). **A seguir:** os 3 esboços, que
passam a juntar o veredicto com o teclado e **várias simulações seguidas** (pergunta do Nuno; a recomendação está na entrada).
**Respondido:** seguidas (uma troca) e com a **Folga** nos tipos. **O Nuno escolheu a V3 (a linha do tempo) — FEITA no código**
(golden primeiro, revisão independente com 8 achados corrigidos; 41 suites + guardião + exportação iOS verdes). **Por gravar e por
ver no iPhone** (a lista na entrada de 2026-11-16).

Uma linha por pendência; o pormenor está na entrada indicada entre parênteses (as entradas ficam abaixo, como histórico).
Quando uma coisa se fizer, sai daqui. **Regra do Nuno: "a lei é que manda"** — sem um facto, "incerto" com o que falta; nunca
um valor inventado. A auditoria dos cálculos (blocos 1 a 8b, 300 achados) está feita: `docs/auditoria-calculos.md`.

**Ordem de trabalho (decisão do Nuno, 2026-11-12): uma companhia de cada vez, a easyJet primeiro.** As outras ficam na
app como "em breve" (visíveis, sem acesso) e fazem-se depois, uma a uma. **O lançamento para o mercado só acontece com as
companhias todas prontas.** Até lá, o que é só da TAP, da Hi Fly ou da Ryanair não entra na fila: fica anotado para a vez
delas. Pormenor na entrada "Uma companhia de cada vez", abaixo.

**O NOVO ACORDO DOS PILOTOS DA EASYJET — FEITO a 2026-11-13 (Fable 5.2, sessão própria; gravado no ramo `calculos-repouso-2`, commit `93aea15`, sem push).** É o BTE n.º 29, de
8 de agosto de 2026 (p. 124–156), assinado a 26 de junho de 2026, válido até 31 de janeiro de 2029. Está no motor
(`ae/easyjetSpac.js`), com o de 2023 na linha do tempo; a app deixou de dizer "AE expirado". A lista do que muda, artigo a
artigo, e o que o texto não fecha: `docs/ae-easyjet-pilotos-2026.md`. Pormenor na entrada de 2026-11-13, abaixo.
**O que ficou por fazer deste acordo:**
- **Ver no iPhone:** "Quanto recebo?" e os Números de novembro de 2026 (FO 12/12: base 5 059,26 €; setor nominal 45,60 €;
  paragem noturna 91,20 €; em novembro o subsídio de Natal 5 059,26 €), um mês de 2025 (não pode ter mudado), o contrato
  "Escala fixa 4-4" nas listas do Perfil e da entrada, a Biblioteca (o link abre o BTE n.º 29) e a Prova do per diem.
- **Rubricas novas — já na soma do mês (2.ª parte da sessão, pedida pelo Nuno: "como manda a lei"):** voo doméstico (+ 1 setor
  por aterragem, no per diem; em Portugal certo, no mesmo país estrangeiro só como máximo), turnaround planeado de 90
  minutos ou mais (pelas horas das pernas), SOC e EXPD (evento novo, 2 setores) e LTC (papel novo no voo, 0,33 setor por
  dia). **Ficam de fora, à espera de um dado no perfil:** o acréscimo à base de LTC / TRI / TRE (12,5 / 15 / 17,5 %), o
  comando a 90 %, a recência de inverno (1 %) e a formação longa do 4-4 a 100 %.
- **SNC reforçado (240 €, de abril a outubro) — a lei faz depender de um facto** (a estabilidade de escala do ano
  financeiro encerrado, que a easyJet comunica). O motor já lê o facto (`sncEnhanced`: ativo → 240 €; não ativo → 60 €; por
  saber → 60 € certos, até 240 €) e o detetor já conta as alterações entre 48 e 120 horas quando o regime está ativo.
  **Falta só a pergunta no Perfil** ("O regime reforçado do SNC está ativo em 2026?": sim / não / não sei), a guardar por
  ano e a passar aos cálculos — entra no layout do Perfil. Até lá fica "por saber".
- **Férias:** o acordo não diz em que ano de férias os dias novos começam (27 no 12/12). Até 31 de março de 2027 a app
  conta os do acordo de 2023 e o motor guarda os novos como máximo (`vacationRange`); desde 1 de abril de 2027 conta os
  novos. O máximo e a nota (`VAC_NOTE`; inclui os 18 dias do contrato 8/4 antigo de Faro) ainda não aparecem em nenhum ecrã.
- **DDO / IDO / WFLY a tempo parcial:** o motor dá o certo (a base do contrato) e o máximo (a base a tempo completo:
  `widoMax`, e `max` nos extras do mês); nenhum ecrã mostra o máximo.
- **Só do 4-4 e do comando, por fazer:** o dia RESF dentro da 1.ª folga paga WIDO (Art. 60.º, n.º 10); a formação de mais
  de 4 dias paga 100 % da base (n.os 13 e 14); a promoção a comandante a 90 % (Art. 36.º, n.º 4).
- **Fevereiro a junho de 2026:** a app põe os valores novos no próprio mês; a empresa pagou-os depois, como retroativos.
  O detetor do dinheiro esquecido pode acusar uma falta que já foi paga.
- **Em janeiro de 2027:** pôr o IPC de 2026 (média de 12 meses até dezembro, INE) em `IPC_2027`; até lá os meses desde
  fevereiro de 2027 contam com os valores de 2026 e os Números dizem que falta o IPC.
- **Quando sair a separata do Diário da República**, trocar o link da Biblioteca (hoje aponta para o boletim completo).
- **Para o advogado:** as dúvidas do ponto 8 de `docs/ae-easyjet-pilotos-2026.md` (a 11.ª, a data legal de entrada em vigor, ficou fechada pela lei: artigos 478.º e 519.º do Código do Trabalho, agora em `fontes/pt/`). A questão antiga "DDO/IDO/WFLY:
  a base do contrato ou a da tabela?" continua aberta: o Anexo novo diz "full time FRV", o articulado diz "proporcional".

**SESSÃO FABLE 5.2 (Alto, sessão própria) — AS CONTAS DA REGRA "SÓ O CALENDÁRIO" (registada a pedido do Nuno a 2026-11-14).**
Começa quando chegarem **os códigos todos da easyJet** (o Nuno pediu-os a um colega). A regra: a app só lê o calendário (e o arquivo
das mudanças que ela própria guarda) e calcula — nada à mão, exceto na Simulação (pormenor na entrada "A REGRA NOVA DO NUNO", abaixo).
O que fazer, cada coisa com golden primeiro e com o texto oficial aberto (`fontes/`):
1. **Os códigos novos em `data/rosterCodes.js`** (WFLY, SOC, EXPD, LTC, e o que o colega mandar) → os extras passam a contar sozinhos:
   SOC/EXPD "por cada código na escala" (BTE 29/2026, Art. 37.º n.º 9) · "dia WFLY" (Art. 61.º) · formação dada por LTC, 0,33 setor
   por dia (Art. 42.º) · ad-hoc = escritório, formação em terra, simulador (Art. 43.º).
2. **DDO / IDO calculados** pelo tempo do serviço no dia de folga (Art. 54.º; Anexo I.12: < 90 min = DDO, ≥ 90 min = IDO), com as
   horas reais que a companhia corrige no calendário.
3. **Os dias "a corrigir" da importação entram como "incerto"**, sem nunca perder um dia (aeroporto que a app não conhece, hora de fim
   ou de início em falta) — mexe nos acumulados do ORO.FTL.210 e no golden do bloco 4 (A-220: hoje "sem fim, fica a corrigir — fora dos
   210"). **Só depois disto sai o botão "Corrigir ›" da "Rever a escala"** (o Nuno: "regista isso sim, para a sessão Fable").
4. **O RDP da cabine (Cl. 67.ª) e a correção das horas reais no mesmo dia** — se uma correção depois do voo, vista no dia da
   operação, conta ou não como RDP (um atraso real pode ser RDP); o SNC já só conta mudanças vistas antes do início (verificado).
5. **A assistência antes do voo e o adiamento da apresentação tirados do calendário** (o evento HSBY/ADTY anterior; a hora original
   no arquivo das mudanças) — em vez de se perguntarem (o "Completar" saiu).
6. **Os SNC/RDP candidatos da Auditoria contam sozinhos** (ou ficam como candidatos com a regra dita) — hoje "Ver o dia".
7. **O arquivo como prova:** a correção das horas depois do voo guarda-se como "prevista → real · corrigida a …" e entra no Registo
   ORO.FTL.245 dos Relatórios (o desenho da marca: 3 esboços, Opus).
8. **O piso do repouso mínimo quando a escala tem um buraco de sítio** (visto no iPhone a 2026-11-14, Opus; não mexido). A app tira os
   12 h / 10 h do sítio ONDE SE REPOUSA (`data/today.js`, `stdFloor`, os sítios dos serviços); o texto diz "before undertaking an FDP
   starting at home base" / "away from home base" (ORO.FTL.235(a)(1)/(b), `fontes/ftl/reg-ue-83-2014-en.txt` l. 665–677) — pelo sítio
   onde COMEÇA o PSV seguinte. Numa escala sem buracos dão o mesmo; só diferem quando o serviço anterior acaba onde o seguinte não
   começa e não há nada no meio. O caso: 13/11 LIS→OPO com pernoita (fim 04:30 de 14/11) e 15/11 LIS→FNC — a app diz "mín 10:30"
   (fora), o texto daria 12:00 (na base); com 25:10 o veredicto não muda. Proposta a decidir com o texto aberto: com o buraco, o
   "Tenho descanso?" diz "Incerto" com o motivo (falta como foste de OPO para LIS: um posicionamento é serviço e muda o serviço
   precedente e o repouso), pelo `placeGapIssues` que a importação e a Simulação já usam; e ver a regra da noite local ("planned at
   home base", CS FTL.1.235(a)(1)) no mesmo caso.
9. **A camada 2 dos códigos novos (2026-11-16):** a camada 1 está feita (`00f4bb9`: um evento com horas e forma de código que a app não
   conhece fica no dia — `unknownOf`, `rosterUnknown` em `cp_rosterunknown_<uid>`, o cartão "Código novo" na Escala, o Início com o limite
   incerto via `unknownLegal`). Falta o MOTOR contá-lo com as duas pontas, sem nunca escolher: (a) o repouso antes e depois de um
   código novo → incerto (ORO.FTL.235: pode ser um PSV, ou um serviço que muda o "serviço precedente"); (b) os limites do ORO.FTL.210 →
   no mínimo nada, no máximo a duração do evento (a maquinaria de `doneMaxMin`/`uncertain` que os serviços sem apresentação já usam); (c)
   os dias à volta (a recuperação, as noites seguidas) pelo mesmo princípio; (d) o "Dentro dos limites?" e a Escala a dizerem o mesmo.
   Golden primeiro, com o texto oficial aberto (`fontes/ftl/`); `docs/sitemap.md` e `data/calendarParse.js` dizem onde está cada peça.
**FEITOS a 2026-11-17/18: os pontos 3, 4, 7 (os dados; falta o desenho da marca no PDF), 8 e 9** — a entrada "A SESSÃO FABLE 5.2 —
FEITA", no topo. **Ficam os pontos 1, 2, 5 e 6, à espera dos códigos da easyJet**; quando chegarem, abrir outra sessão em Fable 5.2,
esforço Alto, e dizer: "a sessão Fable 5.2 das decisões". Nessa sessão ver também o que a revisão deixou por fechar (a lista (a)–(d)
da mesma entrada) e, com os códigos, tirar a deteção de SNC/RDP pelas mudanças da escala.
Revisão independente no fim (Opus, só com o código, o diff e `fontes/`).

**O ASPETO NOVO — ONDE ESTÁ (fim da sessão de 2026-11-14; gravado e enviado até `81c2dfd`).** Feitos: o Início, a Escala, os
Números (N1, o total sozinho no topo), o topo igual nas três abas (L1, lado a lado, 62/58; a frase com 12 de ar, E2), as janelas
(Prova, Hotel, Auditoria, calendário, notificações, nome e número), a meteorologia no Início (M1, com o crédito do MET Norway) e o
Perfil inteiro (W1 com a cor K1, a página "O teu trabalho", as páginas de cada definição G1). **Falta migrar:** a Biblioteca (ecrã
e folha), a Simulação (a página e o formulário), as partilhas (voo, ano), a Família (ainda na moldura antiga `Pagina.js`), as
Validades e as outras páginas empurradas do Perfil (Hotéis, Relatórios, Disrupção, Estabilidade). **Pendente do Perfil:** a
pergunta do SNC reforçado (ver o acordo dos pilotos, acima). Tudo o que se fez hoje está por ver no iPhone (secção 1, abaixo).

**SESSÃO SEGUINTE (pedida pelo Nuno a 2026-11-13) — AS REFERÊNCIAS DE LAYOUT E O RESTO DAS PÁGINAS (Opus 5.5, Extra, sessão
própria; é design, não cálculo).** O Nuno pôs em `referencias/Para a app/` 57 imagens (54 JPG e 3 GIF) que escolheu como
referência para o layout das páginas que faltam e para o sistema de desenho. **Enunciado:**
- **Regra do Nuno (2026-11-13): uma só app.** O Início já está feito na direção 3.0 "cartões de cor" (esboço
  `design/inicio-cartoes.html`, regras em `docs/design-system.md` §14, código em `components/HomeCards.js` e
  `data/homeCards.js`). **Essa é a linguagem da app toda.** As imagens servem para a enriquecer e para resolver as páginas
  que faltam DENTRO dela; não trazem um estilo novo. O que se aproveitar de uma imagem traduz-se para os tokens e os
  componentes que já existem (`CARD`, `TXT3`, `TXT`, `SPACE`, `IconButton`, `SheetHeader`, `Porta`); o que só funcionar
  com outro estilo fica de fora, e diz-se porquê. Teste de cada página: posta ao lado do Início, parece a mesma app?
  Um elemento novo (um cartão, um gráfico, um ícone, um movimento) entra primeiro no sistema de desenho, e só depois nas páginas.
- **1 · Ver as imagens uma a uma** (todas; não por amostra) e escrever, para cada uma: o que é (ecrã, componente, ícone,
  animação), o que se pode aproveitar na CrewPact e onde (que página, que componente, que parte do sistema de desenho:
  cor, letra, espaço, cartões, listas, gráficos, ícones, estados vazios, movimento), e o que não serve e porquê. Os GIF
  são movimento: ver com a skill `animacoes`. A referência é inspiração: não se copiam imagens, textos nem marcas.
- **2 · Um índice em `referencias/Para a app/README.md`** (o índice é versionado; as imagens não vão para o GitHub — o
  `.gitignore` já deixa de fora `.jpg`; juntar `.gif` e conferir a maiúscula `.JPG`).
- **3 · Propor o que entra no sistema de desenho** (`docs/design-system.md` §14, direção 3.0 "cartões de cor") e em que
  páginas, por ordem; o Nuno escolhe. Só depois o esboço de cada página, uma de cada vez, com o "sim" antes de construir.
- **4 · As páginas levam consigo o que falta do acordo dos pilotos** (lista de cima): no Perfil, a pergunta do SNC
  reforçado e a qualificação de formação (LTC / TRI / TRE); nos Números, no Início e nos Extras, o "certo e máximo" (SNC,
  DDO/IDO/WFLY a tempo parcial, voo doméstico no estrangeiro); nas férias, o intervalo e a nota; e o "Incerto" (ponto 2 abaixo).
- **Não mexer** nos cálculos nessa sessão: o que for número novo volta ao Fable, com golden primeiro.
- **Estado (2026-11-13, sessão de layout, Opus 5.5):** passo 1 feito e aprovado (as 57 vistas uma a uma, os GIF em
  fotogramas); passo 2 feito: índice `referencias/Para a app/README.md` (a 3416(1) é duplicada da 3416; faltam na pasta
  3427, 3437, 3446, 3458, 3459), ligado de `referencias/README.md`; `.gitignore` com maiúsculas e `.gif` (neste PC o
  `.JPG` só ficava de fora pelo `core.ignorecase`). **Passo 3 escolhido pelo Nuno ("sim"):** A1–A4, B1–B4, B7–B12,
  M1–M4 e a B10 com as cores da origem — escrito em `docs/design-system.md` §14, "Peças escolhidas a 2026-11-13"; B5, B6
  e B13 para depois. Medido ao escrever: o neutro da B10 sobre a folha dá 1,15 (a base desaparece) — resolve-se no esboço
  dos Números. **A Escala:** referências escolhidas (Clue, Qantas, Natural AI, Fi, Weather Channel — em
  `referencias/escala/`, ronda 3, e na coleção do Mobbin); **esboço APROVADO pelo Nuno ("sim", 2026-11-13):**
  `design/escala-cartoes.html` (6 estados medidos; o dia dobrado em mês — régua + uma linha por serviço — e aberto na
  semana; o acerto 9), com as três propostas: a perna com as horas grandes (§14 B2 já corrigido); o iPhone pequeno abre
  na semana; o bloco junta só a rotação com pernoita fora e as férias seguidas. `escala-v3` arquivado.
  **A Escala 3.0 (cartões) esteve no código (2026-11-13) e foi substituída no mesmo dia pela agenda (abaixo):** `data/escalaDay.js` (puro: as células, a
  ordem pela hora, os intervalos do motor só no par certo, a régua, as linhas e os cartões; golden novo `npm run
  test:escala`, 61 casos, no `npm test`) · `components/DayRuler.js` (B3) · `components/HomeCards.js` ganhou as pernas no
  cartão grande (B2) e o toque longo na linha fina · `screens/EscalaScreen.js` refeito (a lógica ficou: importação, SNC,
  pega, mudar de mês, folhas) · token `TXT3.month`. `npm test` verde, guardião sem dívida nova, pacote iOS gera.
  **Acerto 9 corrigido:** os serviços pela hora; a linha entre serviços só com o intervalo do motor atribuído ao par certo
  (o motor ordena pelo report e filtra os intervalos à volta de uma assistência — o ecrã antigo cruzava-os pela posição e
  inventava "repouso ✓" quando faltava um). **Diferenças ao esboço, de propósito:** a Escala fica sempre de dia (a barra de
  abas só escurece no Início; o estado 5 do esboço espera pela noite da app toda) · a pílula entre serviços só aparece com
  o dia aberto (dobrado não cabe) · as pernas mostram-se todas (sai o "+ N setores") · apagar um serviço manual vive no
  Detalhe (sai da folha) · a WOCL desenha-se só num voo que começa na base (o motor não guarda a WOCL no registo do dia; a
  régua usa a constante e o relógio do report) · as janelas (ler a escala, escolher mês) seguem a 2.0 até migrarem.
  **Ver no iPhone:** o mês com as cores e os blocos (3–4, rotações, férias) · tocar num dia e puxar a pega (dobrado →
  aberto) · um dia com assistência e voo chamado (pela hora, sem linha) · um repartido (a pílula com o intervalo) · um
  LIS → BCN com pernoita (a régua acaba no relógio do report; a Zulu na perna) · um voo que passa a meia-noite (o resto no
  dia seguinte) · a WOCL num report antes das 06:00 · um mês sem escala (o estado vazio) · o iPhone pequeno abre na semana
  · a legenda · o VoiceOver numa célula, na régua e na pernoita (toque longo = editar).
  **1.ª foto do iPhone (2026-11-13, 17:31) — corrigido:** a folha do dia não chegava às bordas e os cartões ficavam cortados
  dos dois lados (a zona de deslizar tinha a margem de 16 e cortava a folha; a margem passou para cada peça) · "hoje 2
  serviços" → "hoje · 2 serviços". Bateu certo: blocos 3–4, hoje com contorno, régua (assistência 09–15, voo desde as 18:00,
  o "agora" às 17:31, "acaba às 04:30 de sábado"), as linhas finas. **Por escolher pelo Nuno:** a marca dos dois serviços
  no dia (a 2.ª camada parecia do dia de baixo) — três esboços em `design/escala-dois-servicos.html` (A camada agarrada, já no
  código · B faixa de duas cores · C dois pontos — recomendo C). **Regra nova do Nuno: sempre três esboços para escolher.**
  **O Nuno escolheu C** (dois pontos) — já no código (`cellTwo`, `dots`; a legenda tem "2 serviços no dia"). **E disse: "não
  estou a gostar do layout da página escala. faz 3 novos"** → `design/escala-layouts.html` (Mobbin primeiro): **A · Agenda**
  (o topo do Início com "11 serviços" e os factos; a escala em lista desde hoje; folgas numa linha; a grelha num botão) ·
  **B · O dia em foco** (a tira da semana com as células; o dia aberto por baixo; o mês no título) · **C · O mês em
  miniatura** (os três números, o mês pequeno só com cor, a lista dos dias com serviço). Recomendo A. **O Nuno gosta da A**
  e mandou 9 imagens de `referencias/Para a app/` (3439, 3450–3452, 3454, 3456, 3457, 3460, 3461) → três variantes da A em
  `design/escala-agenda.html`: **A1** o ano em meses (3439: cada mês com o n.º de serviços; o atual com contorno; sem escala a
  tracejado) · **A2** acordeão (3450–3452: hoje aberto, os outros dias numa barra de 52 pt da cor do tipo) · **A3** o mês
  inteiro (3457: o que passou apagado, o que não tem escala a tracejado). **ESCOLHIDO pelo Nuno: A2 (acordeão) + o ano em
  meses da A1.** Sobre apagar os dias passados (A3): medido, a transparência de 45 % deixa o texto a 2,35 e o € a 2,07 (pede
  4,5) e esconde o que conta para o dinheiro e os limites → três maneiras sem apagar em `design/escala-passado.html`: **A** só
  a estrutura ("Já feito" + barras iguais, o € à direita) · **B** a data a cinzento fora da barra + ✓ (6,53) · **C** um tom mais
  claro (passa, mas cria dois tons e um "claro" que também diria "incerto"). Recomendei A. **O Nuno quer diferença à vista
  nos dias passados** ("isto tudo é para ser fácil para o utilizador… ver sempre na perspectiva dele") → o mesmo esboço
  refeito com três maneiras COM diferença: **C** tom mais claro · **D** cinzento com um ponto da cor do tipo (o título
  16,03, o € 6,31) · **E** só o contorno. **ESCOLHIDO: D.**
  **A ESCALA EM AGENDA ESTÁ NO CÓDIGO (2026-11-13, por ver no iPhone; gravado no ramo `calculos-repouso-2`, commit `a2cb836`, sem push):** `data/escalaDay.js` ganhou
  `agendaRows` (as linhas da agenda), `yearMonths` (o ano em meses) e `prettyRoute` (LIS-OPO → LIS → OPO) — golden
  `test:escala` 82 casos · `components/DayBar.js` (a barra do dia, o passado em D, a linha das folgas, a coluna da data) ·
  `components/HomeCards.js` · `HomeTop` aceita o topo sem pílula preta e a de contorno como botão (seta ▾ e dica) ·
  `screens/EscalaScreen.js` refeito: o topo do Início ("11 serviços" + pernoitas + per diem), a agenda numa folha (o mês
  corrente abre em "Hoje"), o ano em meses na pílula, a grelha do mês (B1, com os dois pontos) no botão do calendário. A
  lógica ficou (importação, SNC, hotel, ler a escala, folhas). `npm test` verde, guardião sem dívida nova, pacote iOS gera.
  **Diferenças aos esboços, de propósito:** sem pega (nada se arrasta) · os dias vazios no princípio e no fim do que o
  calendário trouxe dizem "Sem serviços na escala", não "Folga" (a app não sabe se é folga) · no ano em meses, todos os meses
  sem dados dizem "sem escala" (o esboço dizia "por sair" em dezembro — a app não sabe quando sai) · nas barras dos dias que
  vêm, os voos dizem "report HH:MM" (o esboço tinha só a hora de partida) · se a fila do topo não couber, sai o "Hoje" e nunca
  a pílula do mês · re-tocar na aba leva a "Hoje" · a régua das 24 h sai da Escala (fica para o Detalhe do serviço).
  **Ver no iPhone:** abrir a Escala (abre em "Hoje", com o "Já feito" por cima ao deslizar para baixo) · os dias feitos a
  cinzento com o ponto de cor e o € · tocar numa barra (abre no sítio; tocar na data fecha) · as folgas tracejadas · tocar em
  "Novembro 2026 ▾" (o ano em meses) e noutro mês · o botão do calendário (a grelha; tocar num dia leva a agenda até ele) ·
  "Hoje" noutro mês · puxar para ler a escala · um mês sem escala (o estado vazio) · o iPhone pequeno · o VoiceOver numa
  barra.
  **Visto no iPhone pelo Nuno (2026-11-13, noite):** os dois pontos dos dois serviços não se percebem; e o mês (o botão do
  calendário) está escondido e sem legendas. → três esboços para cada em `design/escala-acertos.html`: **1A** pílula "2
  serviços" · **1B** a 2.ª linha com o outro serviço ("e Standby Casa · 09:00–15:00") · **1C** hoje e o próximo serviço
  abertos; **2A** botão "Mês" com nome (folha com a grelha e a legenda) · **2B** "Lista | Mês" no topo da folha (B11; a
  legenda debaixo da grelha, acaba 23 pt abaixo do ecrã) · **2C** a semana sempre à vista + "Ver o mês ›". Recomendo 1B + 2B.
  **ESCOLHIDO pelo Nuno: 1B + 2B — JÁ NO CÓDIGO (2026-11-13, por ver no iPhone; gravado no ramo `calculos-repouso-2`, commit `18328be`, sem push).** **1B:** a barra de um dia
  com dois serviços diz o outro por escrito numa 2.ª linha ("e Assistência em casa · 06:00–12:00"; um voo diz "e LIS → OPO ·
  report 18:00"; com três, "· e mais 1"); os dois pontos saem das barras (ficam na grelha, que tem legenda). O título é o
  serviço principal (o voo manda). `agendaRows` ganhou o campo `also` — golden `test:escala` 87 casos. **2B:** "Lista | Mês"
  no topo da folha, com a peça nova `components/Segmented.js` (B11: a pílula de tinta desliza 220 ms; com movimentos
  reduzidos, salta; leitor de ecrã: separadores). O "Mês" mostra a grelha (B1) e, por baixo, a legenda das cores e dos
  símbolos (voo · destino, serviço em terra, férias · baixa, pernoita fora, 2 serviços no dia, rotação seguida, hoje, por
  sincronizar). Tocar num dia volta à lista com esse dia aberto e a lista vai até ele. Saíram o botão do calendário e a folha
  da grelha. Re-tocar na aba, no Mês, volta à lista em "Hoje". **Diferença ao esboço, de propósito:** o Mês não repete o nome
  do mês (já está no topo). Medido: "Lista/Mês" por escolher 5,68 · escolhido 18,42 · texto da legenda 9,94 · a 2.ª linha
  da barra 7,16 (areia) e 6,92 (lilás). `npm test` verde (37), guardião sem dívida nova, pacote iOS gera.
  **Ver no iPhone:** um dia com dois serviços (a 2.ª linha; cabe sem cortar?) · "Lista | Mês" (a pílula desliza) · o Mês
  com a legenda inteira à vista ou a deslizar · tocar num dia do Mês (volta à lista, aberto, no sítio) · re-tocar na aba no
  Mês · outro mês no Mês · o VoiceOver no seletor e na legenda · com movimentos reduzidos.
  **AS CORES DA APP (2026-11-13, pedido do Nuno: "temos que organizar as cores para tudo… pensar no tipo de app").**
  Contado no código: o verde quer dizer dinheiro ganho, dentro do limite, fadiga baixa, "Ligar" e férias (61 sítios); o
  laranja quer dizer perto do limite, falta informação, "Incerto", por sincronizar e folga trabalhada (52); o vermelho quer
  dizer limite ultrapassado, apagar e erro (91) — **e nos Números a barra fica vermelha aos 90 %, antes de passar o limite,
  com a nota a escrever "Amarelo" pintado a laranja** (`StatsScreen.js` `barColor` e `baptismNote`); há quatro paletas a
  conviver (CARD, PELE, PLATE, o amarelo da marca). Medido: areia (voo) × laranja (atenção) ΔE 33, mas 12 com deuteranopia.
  Enquadramento: a gramática do cockpit (CS-25.1322 — vermelho aviso, âmbar cautela, vermelho/âmbar/amarelo limitados fora
  dos alertas; "cockpit escuro"). → Esboço `design/cores.html`: o mapa (base · tipo · estado — dentro sem cor, perto laranja
  + "!", passa vermelho + "✕", incerto neutro tracejado + "?" · dinheiro — verde só no que se ganha · ação — tinta; amarelo
  só no painel ao vivo) e três maneiras: **A** arrumar os sentidos (as cores dos cartões ficam) · **B** frio e quente (voo
  céu `#8DB4DE`, terra lilás claro `#D9CDEB`, repouso salva; voo × atenção passa a ΔE 68 no pior caso; voo × terra desce a
  14, os dois com o nome escrito) · **C** só o estado tem cor. Recomendei B.
  **ESCOLHIDA pelo Nuno: B — e "podes usar todas as cores que existem, caso seja necessário" (2026-11-13). JÁ NO CÓDIGO (por
  ver no iPhone; por gravar):** o mapa no `docs/design-system.md` §14 (antes das páginas) · tokens com nome de tarefa em
  `data/constants.js` (`CARD.flight/ground/rest/alert/stop` + noite; `MONEY` para as páginas 2.0) · o Início, a Escala e a
  régua do dia na B (goldens `test:homecards` 251 e `test:escala` 87 com os nomes novos) · 22 ficheiros 2.0 com os sentidos
  arrumados: verde só no dinheiro (o "dentro", o "Ligar", os escudos, o "Nova", o Face ID "Ligado", o "abrangido", as
  validades válidas passam a tinta) · incerto neutro e tracejado (Detalhe, Simulação) · folga trabalhada sem laranja · fadiga
  nunca vermelha (é risco, não limite) · Números: vermelho só acima de 100 %, perto aos 85 % (a regra do Início), a nota diz
  "Laranja" · radiação vermelha só acima de 20 mSv (o limite; os 6 mSv são classificação → laranja) · o ícone do medidor da
  segurança deixa de ser vermelho. **Guardião:** regra dura nova — o verde da PELE fora de `constants.js` falha (exceção: o
  medidor da palavra-passe). `npm test` verde, pacote iOS gera.
  **O tom (`design/cores.html` §4, procurado em milhares de tons frios e medido): ESCOLHIDO o tom 2** ("vou pelo que
  recomendas") — céu vivo `#6DBEFA` + lilás-rosado `#C3A1BE` (noite `#58AFEC` · `#B592B0`); voo × terra 37 · 31 · 23, voo ×
  atenção 97 · 92 · 80; mantém "lilás = terra". Já nos tokens. (Tom 1, o do esboço: 21 · 19 · 14; tom 3, petróleo: 27 · 27 · 26.)
  **Fica para a migração de cada página:** os laranjas e vermelhos da 2.0 que sobram, revistos um a um; o amarelo da marca
  como sinal de seleção nas páginas 2.0 (`BRAND.signal/marker`, 44 usos).
  **Visto no iPhone pelo Nuno (2026-11-13): no Mês, a coluna do domingo estava vazia** — a largura do dia ((largura − 6
  espaços) / 7) somava, em vírgula flutuante, uma ponta acima da grelha e o 7.º dia saltava para a linha de baixo (medido:
  acontece em iPhones de 375, 402 e 430 pt). Corrigido: a largura arredonda para baixo ao píxel do ecrã (`EscalaScreen`
  `cellW`); cabe em todos os tamanhos. A grelha do ano (percentagens) não tinha o problema.
  **O Mês (2026-11-13, o Nuno: "não estou a gostar dos desenhos dos números, dos quadrados e de como estão pintados" + "a
  parte das legendas, fazer com um atalho ou de outra maneira, alguma animação")** → esboço `design/escala-mes.html` (Mobbin:
  Lifesum, Structured, Flo, MacroFactor, Clue, Weverse, Ultrahuman): os dias — **A** número limpo + etiqueta da cor com o
  destino (pinta um terço do de hoje) · **B** o dia é um círculo (destino pequeno por baixo) · **C** faixas que juntam os dias
  seguidos, sem códigos; a legenda — **L1** botão "Legenda" com cartão por cima da grelha (200 ms) · **L2** pílulas que
  filtram: tocar acende esses dias e esbate os outros (180 ms) · **L3** aberta na 1.ª vez, depois encolhe para o botão
  (320 ms). Movimento só transform/opacity, a grelha nunca salta, reduzido = sem animação (verificado no esboço). Recomendo
  **A + L2**. **À espera da escolha.**
  **Escolhido pelo Nuno: A + L2** — a construir; feita e testada a parte de dados (`monthCells`: `past`, `twoKind`, o voo
  manda na célula como na Lista; `monthLegend` + `cellMatches` para a legenda que filtra; golden `test:escala` 99), o ecrã em
  pausa (por gravar). **A seguir o Nuno pensou em tirar a Lista da aba** ("se meto só a aparecer o mês… quando carregasse no
  número, abrir e aparecer o dia como a lista, e por baixo… como se fosse o ver tudo" + uma imagem com uma fila de ícones
  redondos que trocam o conteúdo no mesmo sítio) → esboço `design/escala-so-mes.html` (o dia A, L2, a fila de ícones com o
  nome no escolhido e contadores laranja só quando há alguma coisa): **1** o mês encolhe para a semana · **2** o dia numa folha
  por cima do mês · **3** o topo dá lugar. Medido (390 × 844, o número grande no tamanho do `fitGiant`): só a **1** mostra sem
  deslizar a semana, o 1.º cartão e os ícones (o dia começa a 345 pt); na 2 os ícones ficam meio escondidos até puxar a folha;
  na 3 a semana do dia sai de vista. Recomendo **1**. Na imagem fica de fora o degradé com vidro (A4), o avatar e os
  contadores vermelhos. **ESCOLHIDA pelo Nuno: a 1** ("gosto da 1 — achas que faz sentido?"). A minha resposta: faz, com uma
  perda — ler a semana de seguida (a Lista lia "sábado report 09:40, terça 08:00…" sem tocar) — e três condições, já no esboço:
  **deslizar no dia aberto** muda para o seguinte/anterior (folgas incluídas; a semana acompanha) · **os seis ícones com o
  nome por baixo** (a lição dos dois pontinhos; medido: cabem em 366 pt) · a aba **abre no mês fechado** e re-tocar em
  "Escala" volta ao mês; e a secção que abre depende do dia (Limites num dia que vem, Dinheiro num dia feito; o Hotel leva o
  contador com pernoita sem hotel). **E a aba ligada da imagem** (o Nuno: "gosto do ícone ter o seguimento da página… ao
  carregar noutro ele cola no outro"): o ícone escolhido assenta numa aba da mesma cor do painel, com curvas para dentro onde
  o encontra; ao tocar noutro, a aba desliza até ele (240 ms; reduzido = salta). Verificado no esboço: a aba centrada no ícone,
  as pontas sem curva de fora, o deslizar com o rato (13 → 14 → 13), o dia 11 (feito) abre no Dinheiro. **Medido com os nomes:**
  num dia de um serviço os ícones veem-se inteiros (sobram 135–165 pt do painel); num dia cheio (13: assistência + voo +
  pernoita) a fila fica 29 pt abaixo do ecrã. Proposta: o cartão "Pernoita" passa para dentro do ícone Hotel (repetia-o; o
  contador avisa que falta o hotel) — ganha ~60 pt. **APROVADA pelo Nuno ("aprovo e leva a pernoita para dentro do hotel"),
  com as cores da foto: os seis círculos do mesmo neutro da aba e do painel; o escolhido não muda de cor — está ligado pela aba
  e leva um anel fino de tinta.** A pernoita: sai o cartão à parte; fica a lua e "pernoita no Porto" no cartão do voo, e o
  hotel, o repouso até ao report de volta e o contador no ícone Hotel (o Início mantém o cartão salva da pernoita). Medido: no
  dia 13 a fila de ícones fica inteira à vista e sobram 26 pt do painel. **A construir.**
  **Em construção (2026-11-13, por gravar, em pausa):** o corpo do Detalhe separado (`DutyDetailBody` em
  `screens/DutyDetailScreen.js`: sem `section` = o ecrã de sempre; com `section` = só essa parte) · o "Partilhar" numa função
  comum (`data/shareLeg.js`, também no Início) · a Escala só com o mês (desenho A, L2, a semana, o dia; **por serviço**, como o
  Nuno pediu: "carregar em cada serviço e aparecer tudo o que é desse serviço" — a fila de ícones e o painel abrem por baixo da
  linha do serviço tocado). Compila (pacote iOS) e os goldens passam; não visto no iPhone. **Em pausa porque o Nuno perguntou,
  com franqueza, se o tripulante prefere o mês ou a lista** — a minha resposta: os dois no mesmo ecrã (o mês em cima como
  mapa, a lista por baixo com as horas), não um só nem um seletor. **"sim faz"** → esboço `design/escala-mes-lista.html`:
  o mês (A, L2) em cima e a lista por baixo; tocar num dia do mês leva a lista até ele e abre-o; tocar num serviço abre por baixo
  dele tudo o que é desse serviço (os seis ícones com a aba ligada). Três maneiras para o mês ao deslizar — **A** fica sempre
  (o topo numa linha; medido: ~3 dias de lista à vista, 235 pt) · **B** o mês dá lugar à semana fixa (o topo do Início e o mês
  em repouso, só ~1 linha de lista; a deslizar, a semana do dia lido fica fixa e a lista ganha ~614 pt; os dias feitos numa
  linha que se abre) · **C** a semana, e o mês num toque (~8 dias à vista, 519 pt). Recomendo **B** (abrir no mês; afinar no
  iPhone se abre já em "Hoje"). **O Nuno: "podemos ir para o B, mas não achas que está muito confuso?"** — sim: três resumos
  da mesma coisa (o número gigante, o mês, a lista), a cor em dobro, seis ícones a misturar ler com fazer, coisas que mudam
  sozinhas e gestos a disputar o dedo. → esboço `design/escala-b-simples.html`, três níveis de corte: **S1** só o topo (o resumo
  numa linha) · **S2** e a lista calma (linhas brancas com uma faixa da cor; a cor fica no mês) · **S3** tudo (quatro secções —
  Horas, Limites, Dinheiro, Hotel — e "Partilhar o voo" / "Está errado?" em botões no fim do painel). Medido: a lista sobe de
  679 para 556 pt (~205 pt à vista ao abrir, antes 82); blocos de cor em repouso 15 → 13 (a cor está no mês), a ler a lista
  8 → 2. E nos três: deslizar para o lado muda de mês só na grelha. Recomendo **S3**.
  **DECIDIDO pelo Nuno (2026-11-13): "quero que apareça só o mês, e ao carregar no dia abra… um modal com o que tem do dia",
  com voltar ao mês, deslizar para o dia seguinte/anterior, e dentro do dia, com mais de um serviço, tocar e abrir o "ver
  tudo" — que é TUDO o que cada serviço tinha no antigo "Ver tudo" (horário, FTL · Segurança, completar, outros serviços do
  dia, pagamento, pernoita…); sem a fila de ícones nem a aba ligada. Escolhida a janela que recomendei ("avança já").**
  **JÁ NO CÓDIGO (por ver no iPhone; por gravar):** `screens/EscalaScreen.js` — só o mês (o dia A, `monthCells`; a legenda que
  filtra L2, `monthLegend`/`cellMatches`, 180 ms; deslizar para o lado EM CIMA DA GRELHA muda de mês) · tocar num dia abre a
  JANELA nativa do iPhone (`Modal` `presentationStyle="pageSheet"`: sobe até quase ao topo, o mês espreita por trás, puxar para
  baixo fecha) com o cabeçalho (o dia · "hoje" · quantos serviços; ‹ › e ✕ à direita), uma linha por serviço pela hora (a
  pernoita vai na linha do voo) e, no serviço aberto — o único do dia, ou o que se tocar; tocar noutro troca, no aberto fecha —
  o corpo do Detalhe inteiro desse serviço (`DutyDetailBody` com `embedded`: tudo menos o herói; a pílula FTL fica; os outros
  serviços do dia trocam o aberto). Na janela, deslizar para o lado muda de dia (sai 140 ms · entra 200 ms; reduzido = troca
  logo; passa de mês na ponta). "Hoje" (noutro mês) abre hoje; voltar do Detalhe depois de editar abre o dia. A agenda (Lista) e
  o "Lista | Mês" saíram da aba (o `Segmented` fica para os Números). O ecrã do Detalhe continua para os outros caminhos
  (Início, notificações). `data/shareLeg.js` (o "Partilhar" do Início numa função pura). `npm test` verde, guardião sem dívida
  nova, pacote iOS gera.
  **Ver no iPhone:** o mês (o dia A: número limpo + etiqueta; os dias feitos com o ponto; a legenda a filtrar) · deslizar na
  grelha muda de mês · tocar num dia: a janela sobe, o mês por trás · um dia com um serviço (abre já com o Detalhe) e um com
  dois (tocar em cada um) · deslizar para o lado na janela (folgas incluídas; passar de novembro para dezembro) · ‹ › e ✕ ·
  puxar para baixo fecha · dentro do Detalhe: completar um dado, "o calendário está errado?", o hotel (as folhas por cima da
  janela) · VoiceOver na grelha e no cabeçalho. **O esboço que manda:** `design/escala-janela.html` (feito depois de construída, igual ao código).
  **Gravado no ramo `calculos-repouso-2`, commit `e47557e`, sem push.**
  **O "Ver tudo" no layout novo (o Nuno: "o ver tudo está com o layout novo?" — não, era a 2.0):** esboço `design/detalhe-3.html`,
  o mesmo conteúdo e a mesma ordem em três desenhos 3.0, com as peças das imagens do Nuno (`referencias/Para a app/`, §14: B2 a
  perna, B3 a régua das 24 h, B9 a barra do limite, A1 os cêntimos, A2 o ↗ só para fora, B7 a linha com o tipo, M1 a
  continuidade pela cor) e o Mobbin (Qantas, American, Delta, Gojek, Wanderlog, Booking): **A** cartões por tema (a linha fica;
  as pernas no cartão "Horário") · **B** o voo em destaque (o serviço tocado cresce para o cartão de cor com a perna B2; os
  Limites primeiro, com o PSV na barra B9) · **C** lista agrupada (os Ajustes do iPhone). Recomendo **B**. Medido: o "Ver tudo"
  de um voo ocupa 1565 / 1627 / 1134 pt (a janela mostra ~714 — desliza-se nas três). **ESCOLHIDA pelo Nuno: B. JÁ NO CÓDIGO
  (por ver no iPhone; gravado e ENVIADO para o GitHub no ramo `calculos-repouso-2`, commit `8b5c2df`, a 2026-11-13 — o push levou
  os 10 commits que estavam só neste PC, incluindo o acordo dos pilotos `93aea15`):** `DutyDetailBody` no 3.0 — o cartão de cor do serviço (o `dayCards` aberto: todas as pernas
  com a faixa do voo, as duas horas grandes, ✈ e a duração, a Zulu quando difere, o tempo no solo; **DH marcado na faixa**, que o
  cartão não marcava — `components/HomeCards.js` · `Legs`) · os cartões neutros: **Limites · FTL** (o PSV na barra B9 com o que
  falta e as duas pontas quando a lei não fecha; o estado numa linha; calços até às, PSV máximo, repouso mínimo, fadiga, os
  "incertos", os limites do acordo da TAP) · **Completar** (o aviso no laranja; antes do Horário quando falta um dado) ·
  **Horário** (a régua B3 com o dia todo; apresentação, calços, fim, horas) · **Pernoita** (o hotel com "Mapas ↗" e "Ligar"; ou
  guardá-lo) · **Pagamento** (as parcelas e o total com os cêntimos pequenos, só sem intervalos) · **Outros serviços** (a linha
  com o tipo, B7) · "o calendário está errado?" (a linha fina neutra) · apagar (manuais) e as notas. O ecrã do Detalhe (do
  Início) passa à folha branca com o ‹ e sem a faixa lateral PeleSide; as janelas (completar, correção, hotel) seguem a 2.0 até
  migrarem. Na Escala, a linha tocada é substituída pelo cartão de cor (tocar nele fecha). Guardião: −5 na dívida (linha de base
  baixada). `npm test` verde, pacote iOS gera.
  **Ver no iPhone:** abrir um voo de duas pernas (as duas pernas, o tempo no solo) e um com DH · um incerto (a barra com as duas
  pontas) · um que passa (a barra a vermelho) · completar um dado · guardar o hotel e "Mapas ↗" · o total do pagamento · os
  outros serviços (troca o aberto) · o ecrã do Detalhe vindo do Início.
  **Depois (2026-11-13, noite), o Nuno: "gostava do que tivemos — ao carregar no dia, o mês subia para a semana e apareciam os
  serviços" (prefere-o à janela) + "não estou a gostar de como os dias do mês aparecem, em círculos e as cores; vê outros".** →
  esboço `design/escala-semana.html` (o gesto de volta: tocar num dia encolhe o mês para a semana e o dia vem por baixo; ‹ ›,
  deslizar, ✕; tocar num serviço abre o "Ver tudo" B) com três desenhos do dia sem círculos, das imagens 3405 · 3406 · 3462 e
  do Mobbin (Binance, Jobber, Outlook, Google Calendar, Todoist): **Q1** quadrado neutro com o destino e uma fita fina na cor do
  tipo (o hoje um quadrado preto; o mês 356 pt) · **Q2** quadrado cheio num tom suave (céu `#DCEFFD`, lilás `#F0E6EF`; tinta
  ≥ 15:1, mas só 1,2:1 contra a folha) · **Q3** o dia escrito, destino + hora do report (o mês 507 pt; letra 9,5–10, abaixo do
  mínimo de 11). Legenda em pílulas com contagem que filtra (3406). Recomendo **Q1**. **Corrigido o gesto, a seguir (o Nuno: "subia
  um modal, ou assim… e ficava a semana em cima"):** tocar num dia recolhe o topo grande, o mês fica só na semana desse dia e
  **sobe uma folha com pega logo por baixo** (6 pt), com o dia e os serviços; tocar noutro dia da semana troca o dia; ‹ › e
  deslizar mudam de dia (e de semana); a pega ou o ✕ descem a folha (320/300 ms; reduzido = salta).
  **O Nuno perguntou se o tripulante prefere a lista (a A de `escala-layouts.html`) ao mês.** A minha resposta: depende da
  pergunta (a hora do report → lista; folgas, onde dorme, como é o mês, trocas → mês); o "agora e a seguir" já está no Início,
  por isso a Escala é o mês; o que o mês perde (ler os próximos dias seguidos com as horas) vai para o "A seguir" do Início.
  Disse com franqueza que não sou tripulante e propus um teste de 5 min com 2–3 tripulantes.
  **ESCOLHIDO pelo Nuno: "fica o mês. Q1" — JÁ NO CÓDIGO (2026-11-13, por ver no iPhone; gravado e enviado no ramo `calculos-repouso-2`, commit `014afe6`):** `screens/EscalaScreen.js`
  — o dia Q1 (56 pt, `RADIUS.sm`; neutro com o número a 15 e o destino; a fita de 5 pt: a cor do tipo, dois serviços em duas
  (o outro ~31 % à esquerda, um fio entre os dois), a rotação junta as fitas por cima do espaço (os cantos de baixo do lado da
  junção ficam retos), férias e baixa a tracejado, feito = fita `C.round` e número cinzento; hoje = quadrado a tinta, o
  escolhido um contorno). **Tocar num dia:** `HomeTop` ganhou `compact` (só a fila das pílulas), o mês fica só na semana do
  dia, em cima, e sobe a folha do dia por baixo (`Animated` translateY, 320 ms a subir · 300 ms a descer, sem animação com
  movimentos reduzidos; sombra `SHADOW.sm` virada para cima). Na folha: pega (toque = voltar ao mês), o cabeçalho de sempre
  (‹ › ✕), as linhas e o "Ver tudo" B. Tocar noutro dia da semana troca o dia; tocar no dia aberto fecha; **deslizar na semana
  muda de semana** (acrescento meu, o mesmo dia 7 dias depois/antes); **puxar a folha para baixo pela pega ou pelo cabeçalho
  fecha** (como fazia a janela nativa; abaixo de 90 pt ou depressa); tocar num dia a meio da descida faz a folha voltar a subir.
  Saiu a janela `pageSheet` (`Modal`). A legenda das cores (L2) mantém-se; a amostra das férias passou a tracejada. `npm test`
  verde (37), guardião sem dívida nova, `test:escala` 99, pacote iOS gera. **Por fazer:** o botão de voltar do Android não fecha
  a folha (a janela fechava; Android não está montado).
  **Ver no iPhone:** o mês na Q1 (a fita, dois serviços, a rotação junta, férias a tracejado, os dias feitos, hoje a tinta) ·
  tocar num dia (o topo recolhe, a semana em cima, a folha sobe sem saltos) · tocar noutro dia da semana · deslizar na folha
  (dia), na semana (semana) e na grelha (mês) · puxar a folha para baixo e largar a meio (volta) ou em baixo (fecha) · a pega e
  o ✕ · re-tocar na aba com a folha aberta · abrir um serviço e deslizar dentro dele · com movimentos reduzidos · VoiceOver.
  **Os próximos dias no Início (pedido na mesma escolha):** esboço `design/inicio-a-seguir.html` (Mobbin: Outlook, Google
  Calendar, Runna, Structured, Partiful, Polarsteps), dentro das regras do Início (dois cartões grandes, nada se repete, sem
  lista de linhas), em dois estados: **A** dentro do cartão "A seguir", três dias por baixo de um fio (folgas e férias seguidas
  juntam-se) · **B** a semana em quadrados Q1 com a hora do report · **C** cartões pequenos que deslizam. Medido (390 × 844):
  antes do report só a A cabe (sobram 7 pt; B faltam 51, C 59); na folga cabem as três (A 97, B 53, C 46). Recomendei **A**.
  **ESCOLHIDA pelo Nuno: C** ("na A não dá para distinguir esses dias" — os dias herdam a cor do cartão onde estão; antes do
  report a folga, a assistência e a formação ficavam a salva, a cor do repouso: contrariava o mapa das cores). Aceite que antes
  do report a fila fica abaixo da dobra (a folha do Início já desliza; o 1.º cartão vê-se inteiro). **JÁ NO CÓDIGO (por ver no
  iPhone; por gravar), com os três acertos:** título "Próximos dias" (não repete o "A seguir"), cartões de 132 × ≥ 84 pt, até 7
  dias depois de hoje. `data/homeCards.js` — entradas `ahead` (os 7 dias: serviços pela hora + ausência) e `aheadLast` (o último
  dia da escala), saída `{ t:'days' }`: começa depois do que os cartões dizem (o serviço do topo, o seguinte e o que um cartão
  abra), junta folgas, férias e baixa seguidas ("seg 16–17 · 2 dias"), acaba no último dia da escala (vazio depois disso não é
  folga), o 2.º serviço por escrito ("e Standby Casa 09:00"), ida e volta ("LIS → FNC" + "ida e volta"); só com alguma coisa
  além de folgas; não nas férias, baixa, fecho nem configuração; é o último da folha. Golden `test:homecards` 251 → 262.
  `components/HomeCards.js` · `Days` (a fila sai das margens; folga/férias a tracejado sem cor; "Escala ›" abre a Escala).
  `screens/HomeScreen.js` dá os dias (`brief` + `orderServices`); tocar num cartão abre o dia na Escala com a folha subida
  (`escalaDay` → `flashDuty`). `npm test` verde, guardião sem dívida nova, pacote iOS gera.
  **RETIRADO no mesmo dia (o Nuno: "acho que devíamos retirar isto do início"; concordei):** contrariava a regra do Início que
  ele aprovou ("o essencial e dois ou três factos"; "a lista vive na Escala"), ficava abaixo da dobra no estado mais cheio, e a
  Escala já o cobre (tocar num dia abre a folha; deslizar passa de dia). Saiu tudo: `homeCards` (`ahead`/`days`), os 11 casos do
  golden (volta a 251), `Days` em `HomeCards.js` e os dias do `HomeScreen` — esses ficheiros estão iguais ao último commit; só
  fica o `HomeTop compact` da Escala. O esboço `design/inicio-a-seguir.html` fica como registo. Perda aceite: as horas da semana
  só na Escala (um toque por dia).
  **Depois (gravado e enviado em `014afe6`), o Nuno mandou quatro imagens de calendários e perguntou qual serve o mês.** A minha
  resposta: o pocket cal (já é a base da Q1); dos círculos nada (não cabe "LGW" + lua); do "Dec Jan" o título do mês com o
  seguinte a espreitar; do pocket cal a contagem nas pílulas → esboço `design/escala-mes-acertos.html` (Q1 como está · R1 contagem
  · R2 título com o seguinte a espreitar · R3 meses seguidos). **A meio, o Nuno mudou o gesto: "sem subir a folha; aparecer só
  os serviços, e carregando num serviço é que pode abrir uma folha" + "os serviços a aparecer por baixo dos dias do mês, quando
  está selecionado o dia".** Concordei (é o calendário do iPhone e o "Dec Jan"; separa o leve — o dia — do pesado — o serviço),
  com uma condição: caber (topo ~300 + mês 356). → esboço `design/escala-dia-por-baixo.html`: o mês inteiro, o dia escolhido
  com contorno, os serviços por baixo da grelha (no lugar da legenda; ✕ ou tocar outra vez no dia volta à legenda), tocar num
  serviço abre a folha do serviço (o "Ver tudo"; ✕, a pega ou tocar fora fecham). **V1** o topo recolhe ao escolher um dia ·
  **V2** a folha desliza sozinha · **V3** sem o número grande ("Novembro Dezembro" na folha + os números numa linha). Medido
  (390 × 844, o dia 13 com 2 serviços): V1 os 2 à vista, sem deslizar, 6 de 6 semanas · V2 desliza 93 pt, 4 de 6 semanas · V3
  desliza 8 pt, 6 de 6. Recomendei **V1**. **ESCOLHIDA pelo Nuno: V1** — e, com uma imagem (task tracking), "os números podem ser
  em círculos; a linha do círculo pode ser pintada com os serviços, ou o interior; 2 serviços = duas cores, 3 = três, 1 = uma".
  Notas minhas: antes recusou os círculos cinzentos todos iguais — aqui só os dias com serviço têm cor; a cor é a do TIPO (dois
  voos = duas fatias céu com um fio branco); na app desenha-se com o `react-native-svg` que já existe (ícones). → esboço
  `design/escala-circulos.html` (o 18 com 3 serviços): **A** o anel com as cores + o destino por baixo · **B** o interior com as
  cores + o destino · **C** só o anel, sem o destino (a lua no anel). Medido: o 13 (2 serviços) à vista sem deslizar e o mês
  inteiro nos três; o 18 (3) mostra 2 de 3 na A e na B (o 3.º a um pequeno deslize), 3 de 3 na C. Recomendo **A**. Fica de fora
  a rotação junta (os círculos não se ligam). **E a legenda** (o Nuno: "pode estar melhor organizada; mete todas as que existem"):
  no mesmo esboço, 2.ª fila com o círculo A — os 11 sinais, também os que não há no mês (a baixa com 0, mais clara), em quatro
  grupos: Serviços (voo · terra · 2 ou mais) · Ausências (férias · baixa) · No dia (pernoita · por sincronizar) — estes filtram e
  contam — e Os dias (hoje · feito · escolhido · folga), que só explicam; a amostra é o próprio sinal do mês. **L1** em grupos,
  tudo à vista (285 pt; desliza-se 225 até ela) · **L2** uma fila a deslizar (9 de 11 escondidos para o lado) · **L3** um cartão
  "Legenda" em duas colunas (352 pt). Recomendei **L1**. **ESCOLHIDO pelo Nuno: o círculo A; a legenda não — "vê outras opções,
  pesquisa".** Mobbin (calendar key, legendas de calendário, folhas que explicam sinais) → esboço `design/escala-legenda.html`:
  **N1** a chave numa folha (por baixo do mês uma linha "Legenda ›", 64 pt; a folha com uma semana de amostra e os 11 sinais, cada
  um com uma frase e quantos dias tem; tocar acende esses dias e uma pílula preta por cima do mês diz o que está aceso — Fitbit
  "Calendar key", Cal AI "Ring Colors Explained", Strava) · **N2** pequena por baixo do mês, sem caixas, uma linha por grupo (163 pt;
  WHOOP, Ultrahuman) · **N3** o botão ⓘ em cima da grelha que abre um cartão por cima do mês (30 pt; o mês desce 36; Stardust,
  Peerspace). Recomendei **N1**. **O Nuno: "faz tudo menos a legenda ainda; quero mais opções das legendas".**
  **JÁ NO CÓDIGO (2026-11-13, por ver no iPhone; gravado e enviado em `4ed88f5`):** `screens/EscalaScreen.js` — **o círculo A** (react-native-svg, já
  na app pelos ícones: o anel de 38 pt com uma fatia por serviço pela hora — `orderServices` —, na cor do tipo; fio de 5° entre
  fatias; feito = `CARD.rule`; férias/baixa = anel tracejado; hoje = disco a tinta por dentro; escolhido = anel de tinta por fora;
  ponto laranja no anel; o destino e a lua por baixo; a rotação já não se junta) · **a V1**: o mês fica sempre inteiro; tocar num
  dia recolhe o topo (`HomeTop compact`, com LayoutAnimation 260 ms) e põe por baixo da grelha, no lugar da legenda, o cabeçalho
  do dia (✕) e as linhas dos serviços; a folha desliza o mínimo para os mostrar (só desce); escolher um dia repõe o filtro da
  legenda; tocar numa linha abre a **folha do serviço** (`Modal pageSheet`: o título do serviço, o dia, ✕ e o `DutyDetailBody`;
  "outros serviços" troca o serviço na folha; apagar fecha tudo). Saíram a semana sozinha, a folha do dia que subia, ‹ ›, os
  deslizes do dia e da semana. **A legenda NÃO mudou** (pedido do Nuno): continua a L2 (pílulas sem contagem) e as amostras ainda
  são as etiquetas antigas — fica para a escolha. `npm test` verde (37), guardião sem dívida nova, `test:escala` 99, pacote iOS gera.
  **Ver no iPhone:** os anéis (1, 2 e 3 serviços; dois voos no mesmo dia), hoje, feito, férias, o ponto · tocar num dia (o topo
  recolhe sem saltos; os serviços à vista) · tocar noutro dia · ✕ e re-tocar na aba · a folha do serviço (abrir, "outros
  serviços", puxar para baixo) · deslizar o mês para o lado · movimentos reduzidos · VoiceOver.
  **Mais legendas** → esboço `design/escala-legenda-2.html` (Mobbin): **M1** o mês num anel (o resumo por tipo de dia é a legenda:
  anel grande com voo 13 · terra 3 · férias e baixa 2 · folga 12, as linhas acendem; os outros sinais numa linha e "Legenda
  completa" — Buddy, Starling, Plum) · **M2** a legenda guiada (na 1.ª vez, 6 balões sobre os dias verdadeiros; depois "Rever a
  legenda" — Turo, Clue) · **M3** "Mostrar no mês" (um botão abre a folha com cada tipo, a explicação e uma caixa — Partiful).
  Recomendei **M1**. **O Nuno: "gosto da M2"** — avisei que a M2 não tem o filtro (acender os dias) — **e logo a seguir: "fazer
  junção com mais alguma? gosto que esteja no início, mas depois ter outra opção".** → esboço `design/escala-legenda-3.html`: na
  1.ª vez a guiada (os balões sobre os dias verdadeiros; o último ensina a tocar num dia, por isso substitui a dica "Toca num
  dia"); depois **J1** a chave numa folha (N1; a folha ganha "Ver no meu mês", que repete os balões) · **J2** o mês num anel (M1;
  "Rever" e "Legenda completa") · **J3** a pequena por baixo (N2; "Rever a legenda no meu mês"). Recomendo **J2** (responde a
  "quantas folgas tenho?" e acende os dias). Na app, os dias que os balões apontam escolhem-se dos dados do mês (um por sinal que
  exista no mês; só os que existem) — vai para `data/escalaDay.js` com golden. **ESCOLHIDA pelo Nuno: J3** ("eu gosto"; concordei:
  a guiada ensina no próprio mês, a pequena fica completa e acende com um toque; ~165 pt só com o mês em repouso). **E as guias
  para a app toda** (o Nuno: "gosto desses guias para a app toda, na 1.ª vez… mas onde faz sentido"; aprovou as regras e a
  Escala como piloto) → regras e sítios em `docs/guias.md`.
  **JÁ NO CÓDIGO (2026-11-13, por ver no iPhone; gravado e enviado em `4ed88f5`):** `data/escalaDay.js` · `legendTour` (um balão por sinal que exista no
  mês, num dia que vem e nunca hoje; ordem voo · terra · 2 ou mais · pernoita · por sincronizar · férias e baixa · feito, no máximo
  5; no fim "A tinta: hoje. Toca num dia…" sobre hoje) e `legendGroups` (os 4 grupos com todos os sinais; os que não há a 0) —
  golden `test:escala` 99 → 111, escrito antes · `components/GuideBubble.js` (o balão das guias, uma peça só) · `EscalaScreen`:
  a guiada na 1.ª vez com escala (depois das boas-vindas; chave `cp_tour_escala_<uid>`; conta como vista ao acabar, saltar, tocar
  num dia, mudar de mês ou sair da aba; o dia acende com um anel largo; a folha desliza para o balão; o VoiceOver lê-o) — saiu a
  dica "Toca num dia" (`Tip`) · a legenda pequena (uma linha por grupo; amostras = o sinal do mês em SVG; tocar acende, 0 = mais
  claro e não toca; "Os dias" só explicam; "Rever a legenda no meu mês"). `npm test` verde (37), guardião sem dívida nova, pacote
  iOS gera. **Ver no iPhone:** a 1.ª vez (apagar `cp_tour_escala_<uid>` para repetir) — os balões no sítio certo, a seta no dia,
  "Saltar", "Já percebi", o VoiceOver · "Rever a legenda" · a legenda pequena (acender, os 0) · o balão nas duas últimas semanas
  (por cima do dia).
  **Depois (gravado e enviado em `297d392`), o Nuno: "os dias que já passaram deixa as cores normais no mês"** e, a seguir, também o número e o
  destino ("sim, tira") — **os dias feitos ficam iguais aos outros** (substitui a escolha D de antes, "diferença à vista no
  passado"). "Feito" deixou de ser um sinal: saiu da legenda ("Os dias" = Hoje · Escolhido · Folga) e da guiada (o Nuno apanhou
  que a legenda ainda o mostrava). Golden escrito antes: `test:escala` 112. O VoiceOver continua a dizer "feito". Guardião sem
  dívida nova, pacote iOS gera.
  **A seguir, o Nuno: "só não estou a gostar da legenda"** — perguntei o quê: **o aspeto** (lista técnica) e **não precisa de
  estar sempre à vista**. → esboço `design/escala-legenda-4.html`: fica a guiada da 1.ª vez; depois a legenda guarda-se atrás de
  uma entrada e ganha o aspeto da app (cartões neutros por grupo, como o "Ver tudo"; o sinal em grande, nome, frase, quantos
  dias; tocar acende os dias e uma pílula preta por cima do mês diz qual): **K1** uma linha "Legenda" por baixo do mês (a linha
  fina do Início; abre a folha) · **K2** o botão ⓘ no topo (nada por baixo do mês; o último balão diz onde fica) · **K3** a pílula
  "Legenda ▾" que abre os cartões no sítio. Recomendei **K1**. **O Nuno: "não gosto de nenhum, faz outros 3, pesquisa".** → Mobbin
  (Clue "Tracked on…", Slopes, Fitbit exercício) → esboço `design/escala-legenda-5.html`, três ideias que não são lista nem folha
  de legenda, todas com a guiada da 1.ª vez: **P1** o dia explica-se (nada por baixo do mês; ao tocar num dia, os sinais desse dia
  por extenso — "o anel em 2 fatias: um serviço cada", "lua: dormes fora da base", "a tinta: hoje" — e o anel do tipo, num disco
  branco, à frente de cada serviço; "O que quer dizer cada sinal? Ver no meu mês") · **P2** o mês numa barra (as partes do mês numa
  barra fina e os números por baixo; acende) · **P3** "Mostrar" em quatro botões (Tudo · Voos · Terra · Folgas, a peça de escolher
  dos Números; "?" repete os balões). Recomendei **P1**. **ESCOLHIDA pelo Nuno: P3**, "mas podemos melhorar": (1) "dia 13 tem
  terra, e quando filtro por terra não aparece" — no esboço "Terra" só acendia os dias SÓ de terra; erro meu: "Terra" acende todos
  os dias com um serviço em terra, também os mistos; (2) "adicionar os filtros da pernoita e do botão laranja". Juntei, do lado do
  tripulante: "Folgas" só entre serviços que a escala conhece (um mês que ainda não saiu não é um mês de folgas).
  **JÁ NO CÓDIGO (2026-11-13, por ver no iPhone; por gravar):** `data/escalaDay.js` — `monthCells` ganhou `free` (sem serviço nem
  ausência, depois do 1.º e antes do último serviço da escala inteira), `cellMatches('free')`, `monthShow` (Tudo · Voos · Terra ·
  Folgas · Pernoitas · Por rever, com quantos dias e a frase de baixo); saiu `legendGroups` (a pequena) — golden `test:escala` 115,
  escrito antes · `components/Segmented.js` (B11) ganhou `tone="light"` (a pílula branca do esboço), `columns` (várias linhas; a
  pílula desliza também para baixo), `lead` (o sinal à frente) e `disabled` (sem dias: mais clara, não toca) — não era usado em
  mais lado nenhum · `EscalaScreen`: "Mostrar" em duas linhas de três por baixo do mês, o "?" ao lado (repete a guiada) e "N dias
  com…" por baixo; escolher outra opção esbate os outros dias (180 ms); escolher um dia volta a "Tudo". `npm test` verde (37),
  guardião sem dívida nova, pacote iOS gera. O esboço `escala-legenda-5.html` (P3) ficou igual ao código.
  **Ver no iPhone:** "Mostrar" (a pílula branca desliza entre as duas linhas; Terra acende os mistos; as opções a 0 apagadas;
  "N dias com…") · o "?" · escolher um dia e voltar.
  **Logo a seguir, o Nuno: "fazes o P1? prefiro o P1"** — a "Mostrar" saiu antes de ser gravada. **JÁ NO CÓDIGO (por ver no
  iPhone; por gravar):** `data/escalaDay.js` · `daySigns(cell, count)` (os sinais do dia por extenso: "anel azul: voo", "o anel em
  N fatias: um serviço cada, pela hora", "lua: dormes fora da base", "ponto laranja…", "tracejado: férias/baixa", "a tinta: hoje",
  "só o número: folga" ou "…sem serviços na escala"); saiu `monthShow`; o último balão da guiada diz "…ver os serviços dele e o
  que quer dizer cada sinal" — golden `test:escala` 117, escrito antes · `components/HomeCards.js` · a linha fina aceita `ring`
  (o anel do tipo num disco branco à frente) · `EscalaScreen`: nada por baixo do mês (saiu o filtro de acender os dias); o dia
  escolhido mostra os seus sinais em pílulas neutras por cima dos serviços, cada serviço com o anel à frente, e no fim "O que quer
  dizer cada sinal? Ver no meu mês" (fecha o dia e repete os balões); um dia vazio fora da escala conhecida diz "Sem serviços na
  escala — a app não sabe se é folga" (não "Folga"). `Segmented` fica com as opções novas (luz, linhas), sem uso por agora.
  **E os tamanhos** (o Nuno: "o mês, os dias e os círculos parecem pequenos; vê se estão em sincronia com a aba Início"): o
  círculo passa a 44 pt (os botões redondos do topo; era 38), o número do dia a 20 (TXT3.fact, os factos ao lado do número
  grande; era 15), o destino a 12 (TXT3.dur; era 11); os dias da semana ficam a 11 (o "kind" dos cartões); o anel 4,5. Contas: a
  375 pt o dia mede 46,7 (cabe); a 390, um mês de 6 semanas acaba ~8 pt acima da barra. `npm test` verde (37), guardião sem dívida
  nova, pacote iOS gera. **Ver no iPhone:** os tamanhos (375 e 390), o mês de 6 semanas inteiro em repouso, os sinais do dia, o
  anel à frente dos serviços, "Ver no meu mês". **Gravado e enviado em `f6a8591`.**
  **Depois (por gravar), o Nuno: "os números do calendário parecem não estar centrados nos círculos".** Causa: o número usava o
  `TXT3.fact` (lineHeight 22 para uma letra de 20 cuja caixa natural é 26) e o iOS desloca os algarismos quando a lineHeight fica
  abaixo da natural. Lido do .ttf: a Hanken tem 1,000 em por cima da linha de base, 0,303 por baixo e as maiúsculas (os
  algarismos) 0,697 — na caixa natural o meio dos algarismos é exatamente o meio da caixa (13,03 pt a 20). O número do círculo
  passou a não ter lineHeight (`s.numTxt`). Guardião, pacote iOS gera. **Ver no iPhone:** os números ao centro (1, 11, 28; hoje).
  **O ✕ e as janelas da 2.0** (pedido acima) → esboço `design/janelas-3.html`, três maneiras aplicadas às duas janelas
  (notificações; calendário) e ao ✕: **A** cartões neutros como o "Ver tudo" (os dias que mudaram com a pílula Alterada/Nova/
  Cancelada e o antes riscado; a ação principal na linha escura do Início) + ✕ redondo de 44 (o do sino e o de sincronizar) ·
  **B** linhas finas de cor como o Início ("Novas"/"Antes"; o detalhe abre ao tocar) + ✕ de 30 (o do iOS) com o título ao
  centro · **C** lista com o quadradinho B7 + "Fechar" escrito numa pílula de contorno. Recomendei **A**. **O Nuno: "gostei da C,
  mas com alterações, que achas? gosto do botão Fechar assim escrito".** Os meus acertos: "Fechar" escrito em todas as janelas
  (o `SheetHeader`) e também no ✕ de dentro do ecrã (fechar o dia), para ser uma peça só; o detalhe do que mudou à vista; a ação
  principal destacada; "Novas" e "Antes". → esboço `design/janelas-c.html`: **C1** o detalhe por baixo da linha + a ação num botão
  largo no fundo · **C2** secções + a 1.ª linha escura + o detalhe ao tocar · **C3** a lista agrupada (Ajustes). Recomendo **C1**.
  **E os botões escritos (o Nuno: "os botões da sincronização, podes meter escrito Sync, em português sincro ou vê como escrevem, e
  nas notificações vê como escrevem a abreviação").** Pesquisa: em pt-PT as interfaces escrevem a palavra inteira ("Sincronizar",
  "Notificações"); não há abreviatura corrente ("Sinc.", "Notif.") e "Sync" é inglês. → esboço `design/botoes-escritos.html`:
  **S1** as palavras inteiras · **S2** "Atualizar" · "Avisos" · **S3** "Sync" · "Notif." — todas cabem a 375 pt (o pior caso, a
  Escala noutro mês com "Hoje", 332 de 335). Recomendei **S1**.
  **O Nuno escolheu C1 e S1 (2026-11-13) — CONSTRUÍDO e gravado em `01a06f0`, sem enviar (por ver no iPhone):**
  - **`components/PillButton.js`** (novo): a pílula de contorno escrita (38 pt, contorno 1,5, `TXT3.pill`, toque 44, contagem num
    círculo laranja no canto) + `WideButton` (o botão largo no fundo das janelas: tinta, 54 pt, `TXT3.slimTitle`, ícone opcional).
  - **"Fechar" escrito em todas as janelas** no lugar do ✕: `SheetHeader` (todas as páginas modais), o dia e a folha do serviço da
    Escala, as Validades, a `CenterDialog` e o formulário de serviço. O ‹ voltar continua `IconButton`. Os ✕ pequenos de remover
    (chip de aeroporto, limpar a pesquisa, tirar uma perna) não são fechos e ficam.
  - **`SheetHeader card`**: o cabeçalho das janelas 3.0 — sem rótulo, título `TXT3.month` (26), "Fechar" à direita.
  - **`components/MarkRow.js`** (novo): a linha das janelas — o quadradinho de 36 (mapa B: laranja "!" olhar · vermelho "✕" parar
    · neutro com o ícone = informação), título, linha de baixo, à direita a hora ou a seta, o ponto do que é novo e o que vem por
    baixo (os dias que mudaram).
  - **As notificações (C1):** folha branca, "Novas" e "Antes" (os rótulos só quando há das duas), os dias que mudaram À VISTA por
    baixo da linha (pílula Alterada laranja / Nova azul / Cancelada vermelha + o antes riscado), "Rever N alterações" largo no
    fundo. A linha da escala diz "2 dias · toca para rever" (saíram os "alterada(s)"). **O nível de cada uma vem dos dados**
    (`level` em `data/notifications.js`; golden novo **`test:notifications`**, 15 casos, no `npm test`): escala mudou = olhar ·
    documento caducado = parar, a caducar = informação · limite FTL ultrapassado = parar, a aproximar-se = olhar · mês e acordo =
    informação.
  - **O calendário da Escala (C1):** `PeleSheet bg` branca + `SheetHeader card` ("Calendário" / "Importar escala") · "Rever N
    alterações" (laranja, quando há) · "Mudar calendário" (diz a que está ligado) · "Importar o PDF" · o cadeado · "Sincronizar
    agora" largo no fundo (sem calendário: "Ligar ao calendário").
  - **Os botões do topo (S1):** o Início tem "Notificações" escrito (a contagem por ler no círculo laranja); a Escala tem
    "Sincronizar" (sem calendário, "Importar"; a contagem do que falta rever no círculo). As contas da fila do topo usam a largura
    escrita (`pillWidth`), por isso a pílula do meio sai primeiro se não couber.
  - Guardião (dívida desceu: tipo 198→196, espaço 384→380; chão novo gravado) · `test:escala` 117 · `test:homecards` 251 · pacote
    iOS gera.
  **Ver no iPhone:** o "Fechar" em todas as janelas (cabe ao lado dos títulos compridos?) · o "Notificações" do Início com e sem
  número, de dia e de noite · o "Sincronizar" da Escala noutro mês com o "Hoje" (iPhone de 375) · a janela das notificações com
  uma alteração de escala (os dias por baixo) e o botão largo · a janela do calendário, ligado e sem calendário.
  **A seguir, os meses (o Nuno: "Escala noutro mês, podemos abreviar o nome dos meses, que achas?")** → no mesmo esboço
  (`design/botoes-escritos.html`, "Os meses na pílula"): **M1** abreviar só noutro mês ("Dez. 2026") · **M2** sempre abreviado
  ("Nov. 2026") · **M3** sem o ano quando é o deste ano ("Dezembro"; "Fevereiro 2027"), como o Calendário do iPhone. Medido:
  hoje já cabe tudo (pior caso 331 de 335); abreviar dá folga. A abreviatura pt-PT é "dez." (com ponto; é o que o iPhone
  escreve). Recomendo **M3** (palavras inteiras, como a S1). **O Nuno escolheu a M3 — CONSTRUÍDO e gravado:** `monthPillLabel` em
  `data/escalaDay.js` (golden primeiro: 6 casos em `test:escala`, agora 123) — o mês por extenso e o ano só quando não é o deste
  ano ("Dezembro"; "Fevereiro 2027"; inglês igual). **Ver no iPhone:** a pílula do mês em novembro ("Novembro"), noutro mês deste
  ano com o "Hoje" e num mês de 2027.
  **E o Nuno (2026-11-14): "a janela do sincronizar, falta essa também".** É a "Confirmar import" (`RosterImportSheet`: abre em
  "Rever alterações", depois de sincronizar com mudanças e no primeiro import) — ainda 2.0 (papel, rótulo, `PrimaryButton` azul,
  Ionicons, "Confirmar N duties" em inglês). E a "Escolher calendário" (`CalendarPickerSheet`, de "Mudar calendário"), também 2.0.
  → esboço `design/janela-sincronizar.html`, na C1: **R1** por estado, como as notificações ("A corrigir" primeiro; o antes
  riscado; Rocket Money) · **R2** a data grande à esquerda, pela ordem do calendário (a imagem 3409 do Nuno) · **R3** o resumo
  primeiro (Formula 1, Deel). Em todas sai a escolha Calendário | PDF do topo (escolhe-se na janela do calendário). Recomendo
  **R1**. A "Escolher calendário" vai na C1 sem escolha (linhas com a cor de cada calendário, visto a tinta, "Usar este
  calendário" largo). **O Nuno escolheu a R1 — CONSTRUÍDO e gravado em `ec2e8d7`, sem enviar (por ver no iPhone):**
  - **`importSections`** em `data/rosterImport.js` (golden primeiro: 8 casos em `test:import`, agora 158): "A corrigir" (ganha a
    qualquer estado) · "Mudou" (alterado e editado por ti) · "Novo" (com e sem aviso) · "Deixou de aparecer" · "Relido"; os
    iguais não aparecem; dentro de cada secção, pela data.
  - **`RosterImportSheet`** (a lógica não mudou): `SheetHeader card` "Rever a escala" · a linha do resumo ("Li 4 dias do
    calendário · 2 prontos · 1 a corrigir · N iguais ficam como estão") · as secções com `MarkRow` (quadradinho da cor do tipo; "!"
    laranja a corrigir ou com aviso; "✕" vermelho o que saiu, com o círculo de marcar para apagar) · o antes riscado por cima
    (a rota de antes; as outras mudanças na linha de baixo, "report 06:10 → 07:00") · o per diem a verde à direita (e a pernoita
    por baixo) · "Também no calendário": férias e doença com o círculo marcado · o cadeado "Nada entra sem ti · o passado só
    acrescenta" e "Confirmar N serviços · +€" largo no fundo (era "Confirmar N duties", em inglês). Saiu a escolha
    Calendário | PDF do topo; no PDF, a janela abre com "Escolher o PDF da escala".
  - **O link "Ver o que está no meu calendário"** (o Nuno: "podes meter melhor? isso é tipo botão, não é?") → uma linha como as
    outras, **"O que a app leu do calendário"** · "cada evento até ao fim do próximo mês e como foi reconhecido", com a lupa e a
    seta que roda; abre a lista por baixo.
  - **`CalendarPickerSheet`** na C1: "Escolher calendário" · cada calendário com a cor dele no quadradinho (`MarkRow mark.dot`) e
    o visto a tinta · a dica numa linha neutra · "Usar este calendário" largo no fundo.
  - `MarkRow` ganhou `old` (o antes riscado), `right` (um nó à direita) e `mark.dot`. Guardião (dívida desceu: cores soltas
    59→55, Ionicons 9→8 e mais; chão novo) · pacote iOS gera.
  **Ver no iPhone:** sincronizar com uma alteração (o antes riscado), um dia novo, um que deixou de aparecer (marcar para apagar)
  e um a corrigir (abre a correção) · o primeiro import (muitos novos numa secção) · "O que a app leu do calendário" a abrir e
  fechar · "Mudar calendário" (a cor de cada um, o visto) · o PDF (no Expo Go diz que precisa do dev build).
  **Depois, o Nuno: "gosto da R2 mas com a organização da R1, que dizes?"** → esboço `design/janela-sincronizar-2.html`: as
  secções da R1 com a data grande da R2 — **H1** a data solta + um fio da cor do tipo · **H2** a data DENTRO do quadradinho de
  cor ("14 sáb"; a cor diz o tipo ou o problema) · **H3** a R2 tal e qual (com a pílula) dentro das secções. Em todas, uma linha
  pequena com o mês quando a secção passa de um mês para o outro. Recomendo **H2**. **À espera da escolha** (a R1 já construída
  muda pouco: o quadradinho ganha a data e as linhas do mês).
  **O Nuno: "qual das 3 é a melhor para o utilizador?"** → a H2 (o dia, o tipo e o problema num só sítio). O único custo: um dia a
  corrigir perdia a cor do tipo. **"Tens solução? quero que seja bom para o utilizador"** → esboço `design/janela-sincronizar-3.html`:
  o quadradinho fica SEMPRE na cor do tipo e o problema diz-se com **V1** um selo no canto ("!" laranja a corrigir, "✕" vermelho o
  que saiu — o sinal do número do "Notificações" e do ponto laranja da Escala; não depende só da cor) · **V2** um anel (mas o
  contorno já é "o dia escolhido" na Escala) · **V3** uma faixa com a palavra (10 pt, pequeno). Recomendo **V1**.
  **O Nuno: "sim" (H2 + V1) — CONSTRUÍDO e gravado em `ec2e8d7`:**
  - **A regra das linhas das janelas:** o quadradinho diz **o dia quando a linha é um dia**, o ícone quando não é. O dia fica
    SEMPRE na cor do tipo (azul voo, lilás terra) e o problema é um **selo no canto** ("!" laranja a corrigir ou com aviso; "✕"
    vermelho o que saiu/cancelado). Peça: `DayTile` em `components/MarkRow.js` (44 × 48; o pequeno 34 × 38; o número sem
    lineHeight, ao centro) e `MarkRow mark.day/wd/badge`.
  - **"Rever a escala":** o dia no quadradinho, o título é só a rota (ou o tipo), a linha do mês quando a secção passa de um mês
    para o outro (`importSections` devolve `multiMonth`; golden: 3 casos novos em `test:import`, agora 161).
  - **Notificações:** os dias por baixo de "A escala mudou" passaram da pílula ao quadradinho pequeno com o dia (o cancelado com
    o selo "✕") e a palavra a dizer o que aconteceu ("Alterada · LIS → LGW → LIS", o antes riscado por cima).
  - Guardião passa · pacote iOS gera.
  **Ver no iPhone:** o número ao centro do quadradinho (1, 14, 28) · o selo bem visível a deslizar · a linha do mês num primeiro
  import · os dias da notificação da escala.
  **Visto no iPhone (2026-11-14, o Nuno, 2 fotos): "não sei se parece muito pequeno, vê se está certo comparado com a Escala e o
  Início; e na segunda, mete melhor a listagem".** Medido: as linhas das janelas tinham título 15 e quadradinho 36; a Escala e o
  Início usam título 16 (`TXT3.slimTitle`) e 44 pt (os botões redondos do topo, o círculo do dia com o número a 20). **Corrigido:**
  `MarkRow` com o quadradinho de 44 (ícone 20, "!" a 20), título `slimTitle` 16 e linha de baixo `slimSub` 12; os dias das
  notificações com o quadradinho grande (44 × 48, número 20 — o mesmo da Escala), a rota a 15 e "alterada"/"nova" por baixo.
  **E três erros objetivos:** o dia da semana dizia "sexta" (o do iPhone em pt-PT) → "sex", o da Escala (`wdShort` em
  `data/escalaDay.js`); a rota dizia "LIS-OPO" → "LIS → OPO" (`prettyRoute`); **"O que a app leu do calendário" mostrava os nomes
  internos em inglês** ("flight", "standby_home") → agora a frase-resumo ("21 eventos, todos reconhecidos" / "… · 2 não
  reconhecidos (ficam de fora)"), os eventos por dia ("SEX 13"), o título do evento como está no calendário e por baixo como foi
  lido em português ("→ Voo · LIS → OPO", "→ Standby Casa", "→ não reconhecido · fica de fora"), num painel com a largura toda.
  Guardião (chão novo) · testes todos · pacote iOS gera. **Ver outra vez no iPhone.**
  **O Nuno: "a lista 'O que a app leu do calendário', muda o layout dessa parte, não achas?"** → esboço
  `design/lista-calendario.html`: **L1** por dia, com o dia no quadradinho da cor do que foi lido (a regra da H2), o evento como
  está no calendário e por baixo "lido como voo · LIS → OPO"; o que ficou de fora com o selo "!" · **L2** duas colunas, calendário →
  a leitura numa pílula de cor (aperta a 375) · **L3** o resumo por tipo (9 voos · 12 standby · 1 de fora) e o que ficou de fora em
  cima (esconde o dia). Em todas: a frase do topo ("22 eventos · 1 ficou de fora") e sem o painel cinzento. Recomendo **L1**.
  **O Nuno: "L1, com a descrição em cima — 9 voos · 12 standby · 1 de fora — que achas?" — CONSTRUÍDO; o Nuno: "está ok";
  gravado em `ec2e8d7`:** os três números em cima (azul voos · lilás **em terra** · laranja de fora, neutro quando é 0), uma linha com o total
  até ao fim do próximo mês (e as folgas, se as houver), e um dia por linha com o dia no quadradinho da cor do que foi lido (selo
  "!" se alguma coisa ficou de fora), o evento como está no calendário e "lido como voo · LIS → OPO" por baixo. **Dois acertos
  meus:** "em terra" em vez de "standby" (conta também escritório e formação — a palavra da legenda da Escala; "standby" deixava de
  ser verdade num dia de escritório) e o "de fora" só laranja com algum de fora. A contagem é `diagSummary` em
  `data/rosterImport.js` (golden primeiro: 6 casos em `test:import`, agora 167). Sem o painel cinzento. Testes todos · guardião ·
  pacote iOS gera.
  **Enviado** (o Nuno: "envia primeiro, depois vamos às janelas"): `f6a8591..9f0a4e5`, pre-push verde.
  **AS OUTRAS JANELAS NO PADRÃO (2026-11-14), uma a uma — a 1.ª: a PROVA** (`components/ProvaSheet.js`, usada no Detalhe, nos
  Números e na Auditoria): "Fechar" escrito (as folhas também passam a levá-lo — §11 atualizado), folha branca, o número grande
  com a etiqueta da lei (§ ORO.FTL.205) numa pílula neutra, o resumo a 14, o artigo e a referência, o esquema da companhia numa
  linha (`MarkRow`), a nota consultiva e "Abrir a fonte oficial" largo no fundo. A ordem do esboço `design/prova.html` mantém-se;
  só a ação desceu (regra C1). Guardião (dívida desceu; chão novo) · `test:prova` · pacote iOS gera. **Por ver no iPhone; por
  gravar.** A seguir (a mesma família de folhas): Hotel · Detalhe de um facto · corrigir o serviço (Detalhe) · Auditoria · Evento
  e Extras · a pergunta da Biblioteca · o limite do acordo; depois as páginas (Simulação, partilhas), as janelas do meio (Família,
  Definições), o formulário de serviço e as Validades.
  **Visto no iPhone (3 fotos, o Nuno): "tenta organizar melhor e que seja do layout novo".** O que estava mal: o resumo num bloco
  comprido, a pílula da lei a repetir o artigo ("§ FTL · Universal (piloto e cabine)" e logo "ORO.FTL.205(b) · Reg. (UE)
  83/2014"), o esquema da companhia a pesar tanto como o resto. → esboço `design/prova-cartoes.html`, na linguagem dos cartões do
  Detalhe: **P1** três cartões (o número grande · a regra · a lei em linhas: artigo, texto, fonte, vale para) com o esquema numa
  nota pequena · **P2** a regra em passos numerados · **P3** tudo num cartão de linhas, como o pagamento. Recomendo **P1**. **À
  espera da escolha.** **Erro objetivo corrigido:** a Prova dizia "Paragem nocturna" e o Detalhe "Paragem noturna" → "noturna"
  (`data/prova.js`; a tradução inglesa aceita as duas).
  **O Nuno: "gosto da P1, só quero saber se está a seguir o nosso layout novo".** Medido contra o código do Início e do Detalhe: a
  estrutura sim (cartões neutros com o rótulo em cima, linhas com o valor à direita, Hanken, mapa B, "Fechar", ação larga no
  fundo); quatro números do esboço não — **acertados na construção:** cantos 24 e margem 16 (`RADIUS.xxl`, `SPACE.lg`; o esboço
  tinha 22/14), o rótulo a 80 % da tinta (`neutralKind`), o dinheiro com os euros grandes e os cêntimos mais pequenos como o "Este
  serviço" (verde `gainOut`), e a folha com os cantos de 32 (`RADIUS.sheet`; `PeleSheet bg` agora dá-os). **CONSTRUÍDO (por ver
  no iPhone; por gravar):** `components/LineCard.js` (novo: `LineCard` + `LineRows`, as medidas dos cartões do Detalhe — para as
  outras folhas) e a Prova em P1: "Neste serviço" com o número (`TXT3.unit` 34) · "A regra · resumo da app" · "A lei" em linhas
  (lei, artigo, texto, fonte ou "em vigor", vale para — a pílula repetida saiu) · o esquema numa nota com a frase principal a
  negrito · a nota informativa · "Abrir a fonte oficial" largo no fundo; a lista desliza (até 62 % do ecrã) e o botão fica.
  **As imagens do Nuno** (`referencias/Para a app/`, lembrado por ele): 3424 (rótulo em cima, número em baixo) e 3447 (cartões
  agrupados, `RADIUS.xxl`). Guardião · `test:prova` · pacote iOS gera. **Dívida a pagar:** o Detalhe tem o seu `Card`/`Panel`
  local com as mesmas medidas — passar a usar o `LineCard` quando se mexer nele (uma só peça).
  **A Prova: o Nuno "está bem".** **Regra nova (o Nuno): consultar as imagens dele em CADA janela, página e esboço** — gravada na
  memória (`referencias-sempre`) e no `CLAUDE.md`.
  **A 2.ª: o HOTEL DA PERNOITA** (`components/HotelSheet.js`) — o 1.º formulário da 3.0, por isso com esboço: `design/hotel-form.html`.
  Imagens do Nuno: **3442** ("campos agrupados num cartão neutro com fios, ícone num círculo branco → formulários em folha") e
  **3417** ("rótulo pequeno, valor grande e fio"). Mobbin: AllTrails, foodpanda, Pangea, Careem. **F1** os campos num cartão
  (3442) · **F2** rótulo pequeno, valor grande e fio (3417) · **F3** cada campo na sua caixa. Em todas: o aeroporto em cima no
  quadradinho da cor do repouso (vem da escala), a explicação curta, "Guardado só no teu telemóvel" e "Guardar" largo. Recomendo
  **F1**. **O Nuno escolheu a F2, "só se mudarmos o da Prova para ficar igual a este, que achas?"** → a minha resposta: sim, com uma
  regra — **nas FOLHAS por cima (Prova, Hotel, Evento, Validades…) os campos são à F2 (rótulo pequeno, valor grande e fio, como
  uma ficha dos Contactos); os CARTÕES ficam nos ECRÃS (Início, Escala, Detalhe, Números)**; o custo: a Prova deixa de parecer um
  pedaço do Detalhe de trás. → esboço `design/prova-campos.html` (o Hotel F2 ao lado; imagens 3417 e 3460): **PA** tudo em campos
  (um por linha; a do PSV desliza) · **PB** os campos curtos da lei lado a lado (Lei e Artigo; Texto e Fonte) · **PC** os campos
  e a regra num cartão. Recomendo **PB**. **O Nuno escolheu a PA — CONSTRUÍDO com o Hotel F2 (por ver no iPhone; por gravar):**
  - **`components/Field.js`** (novo): `Field` (ler) e `FieldInput` (escrever) — rótulo `TXT3.kind`, valor 20 (`TXT3.fact`), fio
    1,5 na cor dos fios, a tinta no campo onde se escreve, vermelho no que falta (a frase do erro por baixo, a tinta).
  - **A Prova (PA):** um campo por linha — "Neste serviço" (o número grande; o dinheiro com os cêntimos mais pequenos, a verde) ·
    "A regra · resumo da app" · Lei · Artigo · Texto · Fonte/Em vigor · Vale para — a nota do esquema e a informativa, "Abrir a
    fonte oficial" largo no fundo; a lista desliza, o botão fica. (O `LineCard` da P1 fica para os ecrãs.)
  - **O Hotel (F2):** "Hotel da pernoita" (ou "Outro hotel") + "Fechar"; o aeroporto no quadradinho da cor do repouso (vem da
    escala; sem ela, o campo de procura e as sugestões no mesmo quadradinho, e "Trocar"); a explicação com a cidade ("na próxima
    pernoita em Funchal já cá está"); Nome · Telefone · Nota em `FieldInput`; o cadeado "Guardado só no teu telemóvel" (era um
    emoji 🔒) e "Guardar" largo no fundo. A lógica (gravar, encadear o teclado, validar) não mudou.
  - Guardião (dívida desceu; chão novo) · `test:prova` · pacote iOS gera.
  **A REGRA DAS FOLHAS — CONFIRMADA pelo Nuno ("para as próximas folhas igual", depois de eu explicar ecrãs vs folhas):** nas
  folhas que sobem por cima, os dados em campos (rótulo pequeno, valor grande, fio — `Field`/`FieldInput`); nos ecrãs, os cartões.
  Escrita no design system §11.
  **A 3.ª e a 4.ª, na regra (sem esboço — é o padrão escolhido; imagem 3417):** o **Detalhe de um facto** (`components/FactSheet.js`
  — o "Completar" e as horas reais / o dado em falta): folha branca, "Fechar", a introdução, as horas em `FieldInput` (HH:MM, o erro
  por baixo), a escolha em linhas com o visto a tinta (o de "Escolher calendário"), as horas de assistência com o valor grande
  entre − e + (botões redondos de 44), a nota e "Guardar" largo no fundo · **"O calendário está errado?"** (a folha de corrigir do
  Detalhe): as duas portas nas linhas das janelas (`MarkRow`, relógio e calendário, com a seta) e a nota da fonte por baixo.
  Guardião (chão novo) · testes todos · pacote iOS gera. O Nuno: "estão bem" → **gravado em `7201a60`**.
  **A Auditoria** (`components/AuditSheet.js`, na regra das folhas; imagens 3409/3435/3417): cada item no `MarkRow` — o dia no
  quadradinho (a pernoita na cor do repouso) com o selo "!" de "por confirmar", vários dias com o ícone; o € a tinta (candidato) e
  a ação à direita; o § por baixo abre a Prova; o total num `Field`. **Por ver no iPhone; por gravar.** `DateField` acrescentado ao
  `components/Field.js` (para as Validades).

**A REGRA NOVA DO NUNO (2026-11-14): A APP SÓ LÊ O CALENDÁRIO E CALCULA — NADA À MÃO, EXCETO NA SIMULAÇÃO.** ("os extras do mês
não são para introduzir manualmente porque vem tudo do calendário … o completar também … outros serviços igual … só o botão da
simulação é que podemos inserir para simular"). Parei a migração do "Extra do mês". Pesquisa (pedida por ele, "pesquisa na lei"):
- **FTL:** o ORO.FTL.110(a) obriga a publicar a escala; o **ORO.FTL.245** obriga a companhia a guardar o início/fim REAIS de cada
  serviço e PSV, os repousos e os relatórios dos PSV prolongados, e a dar cópia ao tripulante. A lei garante os dados, não diz que
  vão no calendário. **O Nuno: "eles corrigem as horas depois, no calendário"** — mas convém registar como prova: a app já guarda
  o arquivo das mudanças (antes → depois + quando a viu; o Detalhe mostra real vs prevista) → passa a registar a correção como
  prova ("prevista 06:10 → real 06:55 · corrigida a 14/11 09:20"). **A acertar nas contas:** uma correção DEPOIS do serviço não é
  SNC (o SNC é uma mudança antes do serviço) — separar pela hora a que foi vista.
- **AE pilotos 2026 (BTE 29/2026):** SOC/EXPD = "por cada código SOC ou EXPD na escala" (Art. 37.º n.º 9); "dia WFLY" (Art. 61.º);
  DDO/IDO calculam-se pelo tempo do serviço no dia de folga (Art. 54.º, Anexo I.12: < 90 min / ≥ 90 min); ad-hoc = escritório,
  formação em terra, simulador (Art. 43.º); LTC 0,33 setor por dia (Art. 42.º); funções "devidamente registadas na escala" (OLAD/OLAC).
  **A app hoje NÃO lê WFLY, SOC, EXPD nem LTC do calendário** (só HSBY/ADTY/DH/POS/OFC/SIM/folgas/SICK…). **O Nuno pediu a um colega
  todos os códigos da easyJet** → acrescentar a `data/rosterCodes.js` (golden primeiro).
- **Net:** o feed iCal da easyJet traz standby, standby de aeroporto e posicionamento (guia de terceiros); não encontrei prova de que
  traga as horas reais (o Nuno confirmou que a companhia as corrige depois).
- **Aeroportos (o Nuno):** "a app tem que reconhecer todos; o calendário vem sempre correto; se não, corrige-se no calendário" → o
  catálogo (hoje 5 400 comerciais, OurAirports) passa a todos os que têm IATA (~9 000); sai o "Corrigir ›"; um aeroporto ainda
  desconhecido = dia "incerto" com o aviso (o tripulante nunca escreve).
- **O Nuno disse "sim" a tirar o "Evento", o "Completar" e o "Corrigir".** Plano desta sessão (só desenho, sem contas): (1) o botão
  do centro passa a ser a Simulação → esboço `design/botao-simulacao.html` (**T1** ícone · **T2** "Simular" escrito, recomendada ·
  **T3** aba) — **o Nuno escolheu a T2 — CONSTRUÍDA** (`components/TabBar.js`: o botão de tinta 56 com o ícone da Simulação e
  "Simular" escrito; tocar abre a Simulação; saíram o speed-dial, o "Evento" e o clone ×; por ver no iPhone; por gravar); (2) sai o "adicionar extra" (os já registados continuam a contar); (3) saem o "Completar" e
  os formulários do "O calendário está errado?" (golden do Início primeiro: fala na barra "Completar"); (4) sai o "Corrigir ›" da
  "Rever a escala" + catálogo de aeroportos completo. **Depois:** os extras mostrados nos Números (esboços); a Simulação também com
  extras (esboços); **as contas novas (DDO/IDO pelas horas reais, WFLY/SOC/EXPD/LTC pelos códigos, SNC vs correção, a assistência
  anterior e o adiamento tirados do calendário) numa SESSÃO PRÓPRIA em Fable 5.2 (Alto)** — o método: regras de lei que o Nuno não
  consegue conferir sozinho; quando os códigos chegarem.
- **O SNC e a correção das horas (o Nuno: "sim, temos que corrigir isto"):** visto no código — o detetor do SNC JÁ só conta mudanças
  vistas ANTES da hora planeada (nas 48 h antes; `data/disruption.js`), por isso uma correção depois do voo nunca é SNC (eu tinha dito
  o contrário sem ver o código). **O risco está no RDP da cabine** (mudanças vistas NO DIA da operação, |Δ fim| ≥ 119 min): uma
  correção das horas reais feita no mesmo dia, depois do voo, pode contar como RDP — se deve ou não depende da Cl. 67.ª (um atraso
  real no dia pode ser RDP) → **para a sessão Fable, com o texto da Cl. 67.ª.**
- **Os Relatórios (o Nuno: "não é onde ficam os registos?")** — sim: Registo ORO.FTL.245 (PDF), Disrupção (SNC/RDP do arquivo),
  Estabilidade, Carreira (PDF para assinar), CSV. **Falta:** o 245 mostra as horas guardadas mas não "prevista → real · corrigida a
  …" (o caderno de prova). Proposto e recomendado: **(a) a marca dentro do próprio Registo 245**, só nos serviços com diferença
  (a prova ao lado da hora; o documento que a lei pede) — com 3 esboços quando lá chegarmos.
- **Passo 2 — os extras à mão saíram (o Nuno: "sim"):** golden primeiro (`test:homecards`: no fecho do mês só a auditoria, sem "Falta
  algum extra? regista antes do fecho") · `data/homeCards.js` sem a linha · `screens/HomeScreen.js` sem `canExtra` nem a ação 'extra'
  · a Auditoria: o SNC/RDP passa de "Registar" a "Ver o dia" (a contagem automática destes candidatos fica para a sessão Fable) · a
  lista dos extras (`ExtrasManager`) sem "adicionar extra" (fica sem entrada até ter o seu lugar nos Números, com esboços — o € já
  está nas contas dos Números) · `components/ExtraEventSheet.js` APAGADO (no histórico do git) · `App.js` sem o formulário. Os extras
  já registados continuam a contar. **Consequência aceite pelo Nuno:** até aos códigos e à sessão Fable, WFLY, SOC/EXPD, LTC, DDO/IDO
  e os SNC/RDP candidatos não contam (a app não está nas mãos de ninguém; só dados de teste). Testes todos · guardião (chão novo) ·
  pacote iOS gera. **Por ver no iPhone; por gravar.**
- **O Nuno: "tenho que mudar o agente para o Fable 5.2 agora?"** → não: o que se faz agora (tirar o que é à mão, desenho) é Opus 5.5.
  O Fable 5.2 entra numa SESSÃO NOVA (esforço Alto), quando os códigos do colega chegarem, para as contas novas (lista acima).
- **Gravado em `3abbd50`** (o botão "Simular", os extras, a Auditoria).
- **Passo 3 — o "Completar" e as horas à mão saíram:** golden primeiro (`test:homecards`: o cartão incerto sem a barra "Completar" — fica
  a seta, que abre o dia; o "Completar" do MÊS fica, leva ao Perfil — a data de entrada na companhia é do Perfil, à mão; o pós-voo SEM a
  barra "Registar sign-off" — o fim de serviço vem do calendário). **No Detalhe:** sai o cartão "Completar" (preencher); fica o aviso,
  só informação: "Para a lei decidir, falta 1 dado — <facto> — tem de vir do calendário"; saem as duas portas do "O calendário está
  errado?" (horas reais, dado em falta) e o atalho `editReq`; fica uma nota: "A escala vem do calendário. Se algo estiver errado,
  corrige-se no eCrew e a app atualiza ao sincronizar" (ou "importa o PDF atualizado"). `components/FactSheet.js` APAGADO (só servia
  isto). `data/dutyComplete.js` fica (o `completeRows` diz o que falta; `test:completar`).
- **Passo 4 — os aeroportos:** o catálogo passa de 5 458 (comerciais) a **9 057** (todos os com IATA, exceto os fechados;
  `scripts/build-airports.js`). **Cuidado encontrado:** o OurAirports é editado pela comunidade e a versão de hoje trazia mudanças por
  confirmar (o PBI com outro nome e o código DJT; o VTZ passado para um aeroporto novo) → o script passa a **nunca perder nem mudar** um
  aeroporto que já existia (0 perdidos, 0 mudados; só se acrescentam os novos). **46 dos novos** davam o fuso do país vizinho (perto de
  fronteiras) → `data/tzOverride.js` com o fuso certo de cada um, conferido contra a IANA pelo `test:zulu` (47/47). Regenerados
  também os catálogos das Edge Functions (`supabase/functions/flight-status` e `share-day/airports-coords.ts`) — **ENVIADOS pela CLI
  a 2026-11-14 com o "sim" do Nuno** (`npx supabase functions deploy flight-status --project-ref xfclgmfafkcfylgrogza --yes` e o
  `share-day` com `--no-verify-jwt --yes`; o CLI novo pede `--yes` em modo agente, e só com o consentimento do Nuno). O `share-day`
  levou também as mudanças de julho que talvez não tivessem ido (a página de erro dos links na pele, 04f559b; e b47377e). **Verificado
  por pedidos de teste:** share-day com link inventado → 200 `{"ok":true,"found":false}` (a página pública abre sem login) ·
  flight-status OPTIONS 200 · sem sessão 401. **O "Corrigir ›" da "Rever a escala" FICA, por agora:** sem ele, um dia "a corrigir" (aeroporto desconhecido, hora de
  fim em falta) ficava FORA da escala sem ninguém saber — a importação guarda-os de fora até corrigidos, e o golden do bloco 4 (A-220)
  tranca isso ("sem fim, fica a corrigir — fora dos 210"). A solução certa (importá-los como "incerto", sem perder um dia) mexe nos
  acumulados do ORO.FTL.210 → **para a sessão Fable.** Testes todos · guardião · pacote iOS gera. **Gravado em `53d4c22` e enviado.**
- **Mais folhas na regra (2026-11-14, o Nuno: "continua"):**
  - **O "porquê" das perguntas do Início** (`components/QuestionDetailSheet.js`): a resposta grande a tinta com o sinal do mapa B ao
    lado ("!" / "✕", nunca a letra a cor); as barras na peça "limite com barra" das imagens do Nuno (3408 · 3415 · 3428 · 3431 · 3441 ·
    3462): o valor com o máximo pequeno, a barra a tinta (laranja aos 85 %, vermelho só quando passa) e "faltam X h" / "cumprido" —
    nunca percentagem; as linhas em `Field`; as alterações da escala com o dia no quadradinho; o caminho ("Rever na Escala", "Gerir
    validades") largo no fundo.
  - **A identidade dos documentos** (nome + nº de tripulante, antes de gerar o Registo 245, a prova da Disrupção e a da Estabilidade):
    era a MESMA folha copiada à mão em 3 ecrãs → uma peça, `components/RecordIdentitySheet.js` (dois `FieldInput`, "Gerar" largo); o
    título passa a "O teu nome e número" (na Disrupção e na Estabilidade dizia "Registo ORO.FTL.245" — errado); dívida do guardião
    desceu 10.
  - **Fica para a vez da TAP:** o limite do acordo (`AeLimitSheet` — só regras e ligações da TAP).
  - **Ficam para o redesenho do ECRÃ, com esboços:** as 3 folhas dos **Números** (Segurança, Voo, Corpo — as barras mostram
    PERCENTAGEM, contra a regra das imagens "faltam X, nunca percentagem"; e o lugar dos extras) e a folha da **Biblioteca** (o ecrã
    Info ainda é 2.0; a imagem 3416 dá os cartões da Biblioteca). Ainda por migrar: Simulação (página), partilhas (voo, ano), as
    janelas do meio (Família, Definições), o formulário de serviço (Simulação) e as Validades.
  Testes todos · guardião (chão novo) · pacote iOS gera. **Gravado em `714f101`.**
- **OS NÚMEROS (a página da aba; o Nuno: "sim" e "tenho que mudar a página da aba números também"):** esboço `design/numeros-3.html`.
  O ecrã era 2.0 (um mostrador de percentagens à volta do total, mosaicos com %, notas soltas; as folhas com barras em %). Imagens do
  Nuno: o € numa barra empilhada, cêntimos mais pequenos, nunca abreviar (3421 · 3449 · 3433 · 3440 · 3441) · limite com barra,
  "faltam", sem percentagem (3408 · 3415 · 3428 · 3431 · 3441 · 3462) · Mês | Ano em pílula (3412 · 3434) · movimentos (3431) · número
  em duas linhas (3424). Mobbin: Lloyds (Breakdown), Turo, Ubank, Monarch. **N1** o topo do Início + cartões ("De onde vem": a barra
  empilhada e as linhas base/per diem/pernoitas/extras — os extras abrem com os dias, do calendário; "Limites · agora": os dois mais
  cheios em "faltam"; linhas finas Voo, Repouso, Auditoria) · **N2** a barra como herói (legenda em pílulas número + palavra; limites
  em mosaicos) · **N3** os movimentos datados (cada per diem, pernoita, extra no seu dia). Por baixo, a folha dos limites na regra das
  folhas (sem percentagem). O Ano: o mesmo ecrã com o total do ano e o ano em meses (3407/3439). Recomendo **N1**.
  **O Nuno escolheu a N1 — CONSTRUÍDA (`screens/StatsScreen.js`; as contas não mudaram — data/stats.js, o motor FTL, o AE; por ver no
  iPhone; por gravar):** o topo do Início (`HomeTop`: a pílula do período abre a escolha do mês — os 12 do ano com ‹ › — ou do ano;
  o seletor Mês | Ano à direita; "Ganhos brutos de novembro", o total em duas linhas com "estimado", e os factos "+X € acima da base"
  e as horas de voo; com a base incerta, "Incerto" e as duas pontas; sem acordo, as horas de voo); a folha branca com: as notas
  honestas de sempre (tabela em falta, antiguidade, subsídio de férias, voos sem rota, índice, acordo expirado) · **"De onde vem"**
  (`LineCard`: a barra empilhada — base a tinta, per diem azul do voo, pernoitas salva, posicionamento lilás, subsídios e extras
  cinzentos — e as linhas com a lei (§, abre a Prova) e a explicação de cada parcela; os **extras abrem e mostram os dias**, do
  calendário) · **"Limites · agora"** (os dois mais cheios: o valor, o máximo pequeno, "faltam" e a barra — laranja aos 85 %,
  vermelho só quando passa — e "Os limites todos") · a nota "Primeira vez com cor?" (as cores num ponto ao lado da palavra) · as
  linhas finas (`HomeCards`) Voo, Repouso, Auditoria e (no Ano) "Partilhar o meu ano de voo" · os limites do acordo da TAP como
  estavam · as Férias do ano (`LineRows`). **As folhas na regra:** "Os limites" (Serviço e Voo, cada janela num campo, sem
  percentagem; a nota passou a "laranja a partir de 85 %, vermelha só quando passa" — dizia "≥ 90 % assinala atenção", errado
  desde o mapa das cores; § ORO.FTL.210) · "Voo" (as horas em grande; no Ano "faltam X h" para as 900 h, sem percentagem; o gráfico
  a tinta, o mês/dia atual a azul; por tipo; destinos) · "Repouso" (os três campos e a radiação cósmica com os textos de sempre). Abre
  no Mês (era o Ano). O teste das citações confere agora "Ganhos brutos de" + "estimado" (procurava a frase antiga). Testes todos ·
  guardião (dívida desceu: amarelo em texto 2→0, cores soltas, raios) · pacote iOS gera.
  **Visto no iPhone (2026-11-14, duas fotos):** com 15 137,64 € no mês e 127 912,70 € no ano, **os factos ao lado do número saíam
  cortados** ("+5 170,…", "de voo · 12 set…"; no ano "+5 5…") — o `fitGiant` só encolhia o número até 60 e, lado a lado, eram
  precisos 382 px (mês) e 423 px (ano) para 350; para caberem, o número teria de descer a 48 / 36. Esboço `design/numeros-topo.html`
  (imagens 3440 · 3432 · 3430 · 3433 · 3424; Mobbin Wise, Zopa, Crypto.com, Stake — todos põem os factos de um total comprido por
  baixo): T1 os factos numa fila por baixo · T2 em pílulas por baixo · T3 lado a lado com o número a encolher. **O Nuno escolheu a
  T1 — CONSTRUÍDA (por ver no iPhone; por gravar):** golden primeiro (`test:homecards`, "Números": o mês a 86, o ano nunca abaixo
  de 78, cada facto cabe na sua metade, até 199 999,99 €; e que lado a lado não cabia) · `fitGiant(t, w, { below: true })` e
  `factsBelowFit` em `data/homeCards.js` · `HomeTop factsBelow` (duas metades com o mesmo fio, 12 de recuo; o valor encolhe até 70 %
  antes de alguma vez se cortar) · os Números usam-no nos dois modos (€ e horas). O Início fica como está (lado a lado; os números
  dele cabem — golden). **E dois erros de texto das fotos:** "paragens nocturnas" → "noturnas" (também na Biblioteca e no catálogo
  dos extras) e "salário base · Novembro" → minúscula.
  **O TOPO IGUAL NAS TRÊS ABAS (o Nuno: "o header tem tamanhos diferentes"):** medido, Início 86 / topo 279 · Escala 62 / 236 (o
  número encolhia para "serviços" e o per diem caberem ao lado) · Números 86 / 332. Esboço `design/topo-igual.html` (imagens
  3416 · 3424 · 3440 · 3412 · 3434; Mobbin Tonal, Neo Financial, Copilot): H1 os factos por baixo nas três · H2 ao lado onde cabem
  · H3 os factos descem para a folha. **O Nuno escolheu a H1 — CONSTRUÍDA (por ver no iPhone; por gravar):** golden primeiro
  (`test:homecards`, "o topo igual nas três abas": os 18 estados do Início em português e em inglês, a Escala e os Números — todos
  no tamanho comum e cada facto na sua parte; o 3.º facto Zulu cabe) · `data/homeCards.js`: UM tamanho por largura de ecrã e por
  língua, o maior em que cabe o € do ano (até 199 999,99 €) — 82 a 390, 78 a 375 (em inglês o € vai à frente e grande: 78 / 74) —
  `commonGiant`/`topGiant`; o `fitGiant` mede só o número (saiu o "ao lado" e o `factsWidth`) · `HomeTop` com os factos sempre numa
  fila por baixo · Início, Escala e Números passam a `topGiant(top, w, lang)`. Topo com 325 nas três (a 390). O Início desce de 86
  para 82; a Escala sobe de 62 para 82. **E o Nuno: "os dois factos numa fila por baixo — podias ver outra maneira, mais
  apelativa?"** Esboço `design/topo-factos.html` (imagens 3440 · 3424 · 3412 · 3442 · 3409 · 3431; Mobbin Orb Social, Satispay,
  Shopee, GoHenry, Kit): F3 um quadradinho com a cor do tipo por facto (recomendada; topo 328) · F1 dois mosaicos brancos (387) ·
  F2 a régua dividida (353). **O Nuno escolheu a F3 e perguntou "achas que fica bom?"** Medida com TODOS os factos da app: com
  três factos (a hora UTC) não cabe o quadradinho de 40; o € do ano (+55 512,34 €) não cabe a 375; e muitos factos do Início não têm
  tipo ("Em dia", "Só leitura", "Com o teu sim", "7° amanhã · chuva") — levariam um ícone só para encher; o quadradinho claro
  quase não se vê no fundo. Esboço `design/topo-factos-2.html` (a 375): A o quadradinho (32) só onde há tipo (recomendada) · B por
  cima do valor, em todos (+34) · C a cor no fio. Nas três cabe tudo. **O Nuno escolheu a A — CONSTRUÍDA (por ver no iPhone; por
  gravar):** golden primeiro (`test:homecards`, "o quadradinho dos factos": o PSV é voo/escudo em antes, véspera, standby, em voo,
  incerto e aterrado; o ganho de hoje é dinheiro/carteira; o "falta", a hora UTC, a meteorologia, a formação, a disrupção e as
  frases ficam só texto; cada tipo com o seu ícone; tom verde ⇔ tipo dinheiro; e os factos com quadradinho cabem a 375) ·
  `data/homeCards.js`: `fact(v, l, tone, k, ic)` (o tom "gain" dá o tipo dinheiro) e `psvFact`; `GIANT.sq` 32 e `sqGap` 6 (com 8,
  o "PSV até, se chamarem já" passava meio ponto a 375); a fila com 12 entre factos · `HomeTop`: o quadradinho (raio dos pequenos
  das linhas, ícone 18; no dinheiro verde com o ícone branco) e o texto; sem fio · Escala: pernoitas = repouso/cama, per diem =
  dinheiro/carteira (agora verde) · Números: acima da base = dinheiro, horas de voo e voos = voo/avião; as pontas do total incerto
  ficam a tinta, como o número. Testes todos · guardião · pacote iOS gera.
  **E o Nuno: "a meteorologia onde aparece na aba Início?" (análise, sem código):** só na PERNOITA, como 2.º facto do topo (a
  máxima de amanhã e o tempo — "7° · amanhã · chuva"), da estação onde se está; MET Norway pela Edge `flight-status`, cache 45 min.
  **Falta a atribuição CC-BY 4.0** (`WX_ATTRIBUTION` existe em `data/weather.js` mas não aparece em nenhum ecrã — a licença
  exige-a visível). Pendente: decidir onde.
  **O Nuno: "sim" (tratar do crédito e dos dois acertos) + "onde deve mostrar mais? e não podia vir do telemóvel, por causa da
  licença?"** Visto nas fontes oficiais: o iPhone não dá a meteorologia da app Tempo a outras apps; a alternativa "do telemóvel" é o
  **WeatherKit** da Apple — um serviço (rede, como o MET Norway), 500 000 chamadas/mês incluídas na conta de programador, só no dev
  build (o Expo Go não o tem; REST para o Android) e **também pede crédito, mais pesado**: a marca " Weather" e a ligação às fontes
  (developer.apple.com/weatherkit/get-started). O MET Norway é grátis para uso comercial e só pede «Data from MET Norway»
  (docs.api.met.no/doc/License; sem regra de sítio nem tamanho). **Fica o MET Norway, com o crédito.** A antiga "voz" do Início
  (`data/stateVoice.js`, chuva/frio antes do report) já não aparece em nenhum ecrã. Esboço `design/meteo-inicio.html` (sem imagens
  do Nuno sobre tempo; Mobbin CLEAR, Air NZ, Fly Delta): M1 no cartão do sítio, à hora que conta (a base à hora do report no
  cartão do dia; a cidade da pernoita no cartão da pernoita; o destino à chegada em voo; a pernoita fica no topo, à hora do report)
  — recomendada · M2 um facto do topo (em voo já não cabe) · M3 um cartão do tempo. Em todas: "°C", a hora que interessa e o
  crédito "Meteorologia: MET Norway". Não nas folgas, férias, baixa nem standby (a app do tempo do telemóvel já o faz).
  **O Nuno escolheu a M1 e perguntou se há outra grátis sem crédito.** Visto: Open-Meteo grátis só NÃO comercial e CC BY 4.0 mesmo
  pago (open-meteo.com/en/terms) · NOAA GFS é domínio público (CC0; o crédito é pedido, não exigido — registry.opendata.aws/noaa-gfs-pds)
  mas são ficheiros do modelo em bruto (GRIB/netCDF): teríamos de montar e pagar um serviço só para os ler, e é mais grosseiro para a
  Europa · Pirate Weather (dados da NOAA, 10 000 pedidos/mês) não publica termos de uso comercial nem de crédito — não serve · o
  WeatherKit pede mais (marca + ligação) · o telemóvel não dá a meteorologia a outras apps. **Fica o MET Norway com a linha do crédito.**
  **M1 CONSTRUÍDA (por ver no iPhone; por gravar):** golden primeiro — `test:wx` (`wxAt`: a entrada da série mais perto da hora,
  até 3 h; mais longe → nada) e `test:homecards` ("a meteorologia": a véspera e o antes do report com o tempo da base à hora do
  report no cartão do dia; a pernoita com o tempo da cidade à chegada; em voo o destino à chegada; a pernoita com o facto à hora do
  report, "8 °C · às 14:05 · chuva"; o crédito sempre que há tempo; nada nas folgas, férias, baixa, standby, fecho e vazia; o inglês)
  · `data/weather.js`: `wxAt` · `data/homeCards.js`: `H.wx = { report, arrival, night }` → `card.wx` (ícone + texto), a cauda do
  cartão da pernoita, o facto da pernoita e `credit` (saiu o `wxTmw`, a máxima de amanhã) · `HomeCards`: a linha do tempo no cartão
  grande · `HomeScreen`: até três pedidos (a partida à hora do report pelo fuso do aeroporto, `airportUtcMs`; o destino do setor nas
  fases em terra e no ar — pede-se em terra; a cidade da pernoita à chegada) e o crédito por baixo dos cartões. Testes todos ·
  guardião · pacote iOS gera. **Por ver no iPhone:** em voo, o tempo só aparece se veio antes de descolar (sem rede, nada se inventa);
  a hora de chegada do setor usa a hora do telemóvel (±1 h num destino com outro fuso — chega para o tempo hora a hora).
  **O Nuno: "o topo não estou a gostar. gostava de como estava antes, num lado esquerdo e outro no lado direito. mas temos que ver
  como ajustar."** Medido (métricas da app, todos os estados): lado a lado com o MESMO tamanho nas três abas e os factos de hoje → 36
  (32 a 375; o € do ano). Sem factos no topo dos Números: duas linhas grandes com o fio 62 (58); com os quadradinhos ao lado 50 (46,
  a Escala trava); uma linha grande + a 2.ª pequena com os quadradinhos 66 (60, o standby trava). Esboço `design/topo-lado.html`:
  L3 uma linha grande a 66, a 2.ª pequena ("LIS · report 04:15 UTC", "serviços", "estimado"), factos à direita com os quadradinhos,
  topo 210 (recomendada) · L1 como antes, tudo a 62 com o fio, 236 · L2 cada aba no seu tamanho (86 · 62 · 82), a folha no mesmo
  sítio, 279. Em todas, os Números só com o total no topo (o "acima da base" e as horas vão para o "De onde vem"). **Por escolher.**
  O código continua com a H1 (factos por baixo, 82) até à escolha.
  **O Nuno escolheu a L2 e logo a seguir "L1, afinal" — L1 CONSTRUÍDA (por ver no iPhone; por gravar):** golden primeiro
  (`test:homecards`, "o topo lado a lado e igual nas três abas": o tamanho comum 62 a 390 e 58 a 375; os 18 estados do Início em
  português e em inglês, a Escala e os Números no comum com os factos ao lado; o 3.º facto Zulu cabe ao lado) · `data/homeCards.js`:
  `GIANT_REFS` (os topos mais compridos: a Escala com "serviços" e 4 999,99 € de per diem, em PT e EN, e o € do ano dos Números sem
  factos), `fitGiant` volta a medir com os factos ao lado (`factsWidth`), `commonGiant`/`topGiant` sem língua, `GIANT.min` 40; os
  factos deixam de ter tipo e ícone (os quadradinhos da A saem do topo: não cabem ao lado na Escala) e o `psvFact` saiu; em inglês, o
  ecrã antes de ligar a escala diz "Link" (o "Connect" só cabia a 52) · `HomeTop` volta ao lado a lado com o fio · Escala: o per
  diem a verde, sem quadradinhos · Números: o topo só com o total (em € e em horas); o "acima da base" é a última linha do "De onde
  vem" e, com a base incerta, "O total fica entre X e Y" é a primeira; as horas e os voos estão na linha "Voo", o limite mais cheio
  no "Limites · agora". Testes todos · guardião · pacote iOS gera. **Gravado (`01085eb`, por enviar).**
  **O Nuno: "a frase por cima dos números está muito perto"** ("Próximo serviço daqui a", "A tua escala de novembro", "Ganhos
  brutos de novembro"). Medido com as métricas da Hanken (fontTools: subida 1000, descida 303, algarismos 708): pelas contas do
  navegador 14,5 pt da linha de base da frase ao topo dos algarismos (16,4 a 86 — mudou pouco com o tamanho); mas a linha do número
  é 1,1 em, abaixo da altura natural (1,303 em), e o iOS corta a diferença POR CIMA (o comentário do `GIANT_LINE`: "abaixo do tamanho o
  iOS cortou letras no v6"), o número sobe ~6 pt: no iPhone ~8 pt da linha de base e ~5 pt dos pés do "p"/"g"/"ç"; por cima da
  frase até às pílulas ~20. Esboço `design/topo-frase.html` (simula a colocação do iOS): E1 +4 (9 pt) · E2 +8 (13 pt, recomendada;
  topo 236 → 244 nas três abas) · E3 +12 (17 pt). **O Nuno escolheu a E2 — CONSTRUÍDA (por ver no iPhone; por gravar):** `HomeTop`
  `s.hero` com `marginTop: SPACE.md` (era `SPACE.xs`), o mesmo nas três abas. A confirmar no iPhone (a simulação segue o corte por cima).
  **Gravado e enviado (`1d24c33`).**
- **O PERFIL (a aba; o Nuno: "agora quero fazer a página perfil, da aba perfil"):** o ecrã é o 2.0 (`screens/SettingsScreen.js`,
  esboço `design/perfil-v3.html`; as páginas de cada definição em `screens/PerfilPaginaScreen.js`). Esboço `design/perfil-3.html`
  (imagens 3447 · 3432 · 3448 · 3426 · 3408/3415/3454; Mobbin Meta AI, MoonPay, Base, Careem, TheFork; sem avatares): P1 o topo das
  abas ("FO / LIS" a 62, factos "2019 · na easyJet desde" e o contrato) + os grupos em cartões (recomendada) · P2 um cartão de
  identidade escuro · P3 a lista de definições com as secções por fora. O conteúdo fica todo; em todas, "Mudar" na Companhia, na Base
  e no Contrato, interruptores no Face ID e nos Lembretes, o ponto laranja onde falta confirmar. **Por escolher.** As páginas de cada
  definição (`PerfilPaginaScreen`) vêm a seguir.
  **O Nuno escolheu a P1 e disse: "falta mais coisas, e parece muito junto em cima… vê ideias, das minhas imagens e tuas, coisas
  diferentes e animações"; e depois "devia ter também a opção de editar o nome".** Esboço `design/perfil-4.html`: MAIS AR (as
  linhas em duas linhas eram o que juntava tudo → uma linha a 56 pt com o valor à direita; 12 entre cartões, 16 por dentro; o topo
  é o das outras abas) e três maneiras de pôr o que faltava, com o que a app já guarda: R1 a validade mais perto de caducar (o limite
  com barra e "faltam", laranja com "!" a partir de 85 %) + a carreira numa linha do tempo (`crewHistory`: entrada, promoções, há
  quanto tempo) — recomendada · R2 um mosaico 2×2 (Validades com mini-barra, Família, Hotéis, Biblioteca) · R3 pílulas de estado.
  Em todas: **Nome e Nº de tripulante** no topo do grupo "A tua conta" (abre o `RecordIdentitySheet`, a mesma folha do Registo 245 e
  das provas — um só sítio), as outras companhias "EM BREVE" por baixo da Companhia. Movimento (skill animacoes + motion §3):
  entrada 820 ms out(cubic) escalonada 60 ms, a barra e as contagens 800 ms, a linha do tempo a desenhar-se (stroke-dashoffset) e os
  pontos 180 ms escalonados, o interruptor 220 ms; verificado no navegador: com movimento vai do início ao fim e para (~1,3 s); com
  movimentos reduzidos tudo no estado final; sem JS tudo visível. **O Nuno escolheu a R1 e disse: "nos outros cards parece tudo igual,
  sempre o mesmo tipo de cards; não queria que fosse extensa; vê coisas novas e diferentes"; e "para a família, ter aqueles círculos"
  (duas imagens no chat: a fila de pessoas com o nome por baixo e o "+").** Esboço `design/perfil-5.html`: em cima a R1; o resto com
  uma forma por grupo — V1 a ficha do trabalho (rótulo pequeno, valor grande, 2 colunas, "Mudar"; 3417) + o acordo em pílulas (3449)
  + a família em círculos (as INICIAIS — a app não guarda fotos, RGPD; `familyInitials` já existe; o "+" a tracejado; o ponto azul de
  quem segue o voo agora) + três atalhos (Hotéis, Biblioteca, Relatórios) + a conta numa linha escura que abre a sua página (nome,
  nº, e-mail, palavra-passe, Face ID, idioma, lembretes, exportar, apagar a conta, terminar a sessão) — recomendada, 1 458 pt · V2 os
  separadores Trabalho | Acordo | Conta (1 355) · V3 tudo em atalhos (1 225); a lista da R1 tinha 2 330. Movimento: a entrada
  escalonada, as células da ficha uma a uma (40 ms), os círculos da família a aparecer (260 ms, 60 ms), a pílula do seletor (260 ms),
  os atalhos a encolher ao toque (0,97); reduzido = estado final. **O Nuno: "gosto da V1. mas podes fazer ainda melhor. analisa as
  minhas imagens e retira coisas para certas partes, sê criativo."** Esboço `design/perfil-6.html`, parte a parte do índice: W1
  "como um voo" — a carreira como uma PERNA DE VOO (partida 2019 cadete, chegada hoje FO, a escala de 2021, a duração no selo; 3422 ·
  3417 · 3444; o avião percorre a perna ao entrar) · o trabalho como um CARTÃO DE EMBARQUE picotado (3418; rótulo pequeno, valor grande
  3417; o nome e o nº em cima, contrato/frota/largada/companhia em baixo; "Mudar") · a validade como o CARTÃO DE PROGRESSO (o chip em
  cima, o número à direita, a barra — 3428/3462/3408 — e um PONTO por documento — 3436) · o acordo em TRÊS NÚMEROS (3419) com o chip
  "ABRANGIDO" (3424) · a família em círculos com um ANEL azul a pulsar em quem segue o voo (loop 650 ms/perna; reduzido = parado) ·
  o Face ID, os lembretes e o idioma em MINI-CARTÕES com interruptor (a imagem "Settings" do Nuno · 3442 · 3426) — recomendada,
  1 564 pt · W2 os números grandes (1 509) · W3 o mosaico de meios cartões dois a dois (3408/3415; 1 261).
  **O Nuno escolheu a W1 — CONSTRUÍDA (por ver no iPhone; por gravar).** Três acertos pela verdade dos dados (vistos no código antes
  de escrever): (1) a BARRA da validade só quando a lei dá o prazo e se sabe a data feita (OPC, line check, SEP…); no médico, no
  passaporte e na licença a app só tem o "válido até" → sem barra; o "a expirar" é o da app (30 dias, `validityStatus`), não 85 % ·
  (2) a família guarda só o nome e o link (`family_links`: id, label, url) — a app não sabe quem segue o voo → o anel "a seguir" SAI ·
  (3) as companhias "em breve" = `isRosterPending` (então só a TAP; desde 2026-12-23 todas menos a easyJet), como na entrada. Golden primeiro — `scripts/profilecards.test.js`
  (`npm run test:profilecards`, 47; na cadeia do `npm test`, agora 39 suites): o topo (o galão e a base; "na <companhia> desde" e o
  CÓDIGO do contrato — o nome por extenso, "14 dias de trabalho, 14 de folga", não cabia ao lado na cabine; cabe no tamanho comum),
  a validade mais perto (bandas, barra só com prazo da lei, um ponto por documento, o caducado primeiro), a carreira (a entrada na
  companhia atual, as promoções como escalas no sítio certo da perna, "7 anos e 8 meses"), o acordo (pós-voo com o ponto quando
  assumido, férias, vínculo; o chip), a família (as iniciais — UMA regra, a que a Família já usava: "Mãe" → M, primeira e última
  palavra; `FamiliaScreen` importa-a; até 3 círculos e "+N"; nunca "a seguir") e as companhias "em breve" · `data/profileCards.js`
  · `components/ProfileCards.js` (ValidityCard, CareerCard com o avião a percorrer a perna, CrewPass picotado, AgreementCard,
  FamilyCard, QuickSettings com Face ID — o `toggleLock` com a verificação — lembretes e PT|EN, QuickTiles, AccountRow; movimento
  com o reduzido) · `screens/SettingsScreen.js`: o topo das abas (`HomeTop`, o sino escrito), a folha com os cartões, a folha "A tua
  conta" (campos: nome e nº — o mesmo `cp_record_<uid>` dos documentos, e o nome da conta segue-o —, e-mail, palavra-passe, exportar,
  apagar a conta, terminar a sessão; cada janela abre DEPOIS de a folha sair, `onClosed`) · `screens/TrabalhoScreen.js` (rota
  `PerfilTrabalho`, o "Mudar"): todas as definições do trabalho e do acordo em cartões de linhas, cada uma a abrir a sua página;
  "Mudar de companhia" e as "em breve". Os estilos antigos do Perfil saíram (a dívida do desenho desceu 3; chão novo gravado).
  Testes todos · guardião · pacote iOS gera. **Por fazer:** as páginas de cada definição (`PerfilPaginaScreen`) no aspeto novo.
  **E o Nuno: "há maneira de partilhar de iPhone para iPhone?" → "sim" (pôr na lista do dev build):** `docs/dev-build.md` itens 10
  (a família com a app: o aviso quando aterras e a chegada no ecrã bloqueado por push, como o Flighty — aí a app sabe quem segue) e
  11 (App Clip da chegada, POR INVESTIGAR na documentação da Apple antes de prometer). Hoje o link já vai por AirDrop/Mensagens.
  **As páginas de cada definição (o Nuno: "vamos pôr no aspeto novo?"):** `screens/PerfilPaginaScreen.js` usa a moldura
  `components/Pagina.js` (2.0) e os `OptCard`; quatro tipos (cartões que gravam ao tocar · roda de mês · escolha rápida/contador · dois
  passos na base e no vínculo). Esboço `design/perfil-paginas.html` (o contrato e o pós-voo): G1 a mesa e a folha com as opções num só
  cartão (✓ a tinta, "ATUAL"), "A partir de" num campo, o histórico em linha do tempo, "Guardar" no fundo, o pós-voo com o seletor
  de pílula (recomendada) · G2 os cartões a tinta da entrada · G3 a lista simples. O chip "§" SÓ onde a página já cita a lei (PPY art.
  66.9 AE, instrutor art. 42.º, abrangido CT 496.º/497.º) — duas citações inventadas no 1.º esboço (contrato, pós-voo) saíram.
  **O Nuno escolheu a G1 — CONSTRUÍDA (por ver no iPhone; por gravar):** `components/Pagina3.js` (a moldura nova: a mesa, o voltar,
  o título e a explicação; a folha branca; a ação larga no fundo; a `Pagina.js` antiga fica para a Família até à vez dela) ·
  `components/SettingParts.js` (ChoiceCard — as opções num só cartão, ✓ a tinta, "ATUAL"; MonthField — o "A partir de" que abre a
  roda numa folha; HistoryLine — o histórico em linha do tempo; PillSelect; BigValue; SourceNote; Stepper; SettingCard) ·
  `screens/PerfilPaginaScreen.js`: todas as páginas trocadas (categoria, contrato, frota, entrada, largada, base com a pesquisa e o
  2.º passo, vínculo, pós-voo, férias, PPY, instrutor, abrangido, idioma, lembretes, Face ID); as gravações e as regras NÃO mudaram
  (`usePerfilActions`); os históricos passaram de frase a lista. Sem chip "§" à parte (as explicações já trazem as citações).
  Testes todos · guardião (sem dívida nova) · pacote iOS gera.
  **E o Nuno: "a página perfil tem pouca cor… achas que tá bom assim?"** É sóbria de propósito (o mapa B: a cor diz o TIPO da escala
  ou pede ATENÇÃO; as definições não têm tipo), mas pode ter cor com significado. Esboço `design/perfil-cor.html`: K1 a carreira a
  azul (é a vida a voar — o azul do voo) e o cartão de tripulante a tinta (o crachá), o resto neutro, o laranja só quando pede atenção
  (recomendada) · K2 só acentos · K3 mais cor (a família a azul e a validade num cartão laranja). Nunca cores sem significado.
  **O Nuno escolheu a K1 — CONSTRUÍDA (por ver no iPhone; por gravar):** `components/ProfileCards.js` — a `CareerCard` no azul do voo
  (`CARD.day.flight`; o rótulo e as legendas em `CARD.onCardKind`/`onCardSub`, a escala com o fundo azul) e o `CrewPass` a tinta (o nome
  e os valores na letra da folha, as legendas em `darkSub`, o picotado em `darkGo`, o "Mudar" branco); o resto neutro. Guardião sem
  dívida nova · testes todos · pacote iOS gera.
  **Também gravado nesta ronda:** a centragem dos números nos círculos (`s.numTxt`, acima) e os esboços `janelas-3.html`,
  `janelas-c.html` e `botoes-escritos.html`.
  **E o Nuno: "depois vê os botões das notificações, o X para fechar e o de sincronizar — não estão com o layout novo, pois não?"**
  Visto no código: **o ✕** (`components/IconButton.js`, 31 sítios) é o da 2.0 — 36 pt, fundo `PELE.soft`, ícone `PELE.ink` (na
  Escala passa-se o `C.round` por cima); **o sino** do Início já é o redondo de 44 do 3.0, mas **o número por ler não tinha fundo**
  — usava `CARD.day.warn`, que deixou de existir com o mapa das cores (agora `alert`): **corrigido** (erro objetivo; guardião, pacote
  iOS gera; por gravar) — e a lista de notificações que abre ainda é 2.0 (PELE); **o de sincronizar** da Escala é o redondo do 3.0,
  mas a janela que abre (Calendário · Sincronizar agora · Rever · Mudar calendário · Importar PDF) é a `PeleSheet` da 2.0. **A
  fazer depois da legenda:** o ✕ e as duas janelas no 3.0, com esboços.
  **Ver no iPhone:** o Início (voo a céu, assistência a lilás, o aviso laranja com "!") · a Escala (barras, legenda do Mês, os
  dias feitos com o ponto azul) · o Detalhe de um serviço dentro (sem verde), incerto (pílula tracejada) e com fadiga · os
  Números (barras a tinta, laranja aos 85 %) · as Validades.
  Visto de passagem (de antes): o onboarding diz "brevemente" e o Perfil "Em breve" (i18n
  `onb.soon` existe mas o `OnboardingScreen` escreve à mão) — acertar quando o Perfil e a entrada migrarem.

**O que se faz a seguir (combinado com o Nuno a 2026-11-12, noite):**
1. **Fechar o ramo dos cálculos — a função única está FEITA (2026-11-12, sessão em Fable 5.2; entrada "A série de
   assistências num só sítio", abaixo).** A assistência antes de um voo lê-se de `ftl/standbySeries.js`; o PSV e o repouso
   leem dela. Os 13 casos da 3.ª revisão estão corrigidos, e a 4.ª revisão independente está feita: a propriedade "várias
   entradas = entrada única" confirmada pelos dois revisores (cerca de 25 000 escalas deles, 0 diferenças); o que
   encontraram ficou corrigido, salvo o que está na lista abaixo. As três dúvidas que ficaram (P3, as duas assistências
   no mesmo dia, R8) fecharam-se pela regra do Nuno — "a lei é que está certa" — e estão na entrada. A **5.ª passagem**
   (só sobre o que ninguém tinha revisto) também está feita: nenhum "dentro" nem "certo" falso vindo das correções; o que
   apanhou ficou corrigido. Gravado no ramo `calculos-repouso-2` (commit `8f4bcfb`, mais o dos três pontos da lista que o
   Nuno mandou corrigir) e **passado ao `main` a 2026-11-12**, com push. **Visto no iPhone a 2026-11-13** (grupo 1,
   1.ª linha); o motor está na versão 21. As correções da 5.ª passagem e as dos três pontos têm teste
   mas não foram, elas próprias, revistas por outro. **Quando parar de rever:** quando uma revisão já não encontrar nenhum "dentro" ou "certo" falso num
   cenário que um tripulante da easyJet possa mesmo ter; o resto fica escrito na lista.
2. **Decidir uma vez como se mostra um "Incerto"** (sistema de desenho): onde vai o motivo, quantas linhas, se abre uma
   folha com o texto inteiro, a cor — e o cartão que falta no Início. Foi o que falhou em todas as fotos do iPhone.
3. **Layout, um ecrã de cada vez, na linguagem do Início:** Escala (grelha e folha do dia), Detalhe do serviço, folha de
   importação, e os restantes. Mobbin primeiro e o "sim" do Nuno antes de construir. Os nove acertos vistos no iPhone
   entram como requisito do ecrã a que pertencem (não se remendam antes no desenho antigo: não há utilizadores).
   Sessões em Opus 5.5 (Extra para ecrã novo). O Início ainda não está todo: faltam a disrupção, o aterrado, a hora Zulu,
   o iPhone pequeno, a altura das linhas do número e o movimento.

### 0. Repouso — o que ficou depois da verificação de 2026-11-12 (ramo `calculos-repouso-2`)
A verificação está feita e os dois pontos maiores estão corrigidos (entradas "Verificação do repouso" e "A lei não olha
para a data", "Como diz a lei", "Revisão independente das correções de hoje" e "2.ª revisão independente", abaixo). O
motor está na versão **21**. **O que falta, por ordem:**
1. **Os ecrãs** (grupo 2, 1.ª linha: nove acertos vistos no iPhone; sessão em Opus 5.5). Os que escondem informação
   primeiro: o motivo do "Incerto" cortado no Detalhe e na importação, o veredicto tapado num dia alterado, a linha verde
   "Repouso ✓" inventada na Escala.
2. **Assistência e voo: a app não diz as duas coisas juntas.** Com a assistência a acabar antes da apresentação e o PSV
   entre o máximo reduzido e o inteiro, "Dentro dos limites?" e "Tenho descanso?" dizem os dois "incerto" — mas o dia
   está fora em qualquer leitura (com chamada excede o PSV; sem chamada o repouso é curto). O texto do PSV já o diz; falta
   um veredicto que junte as duas perguntas. (As 16 h de assistência ficaram decididas a 2026-11-12: "Não", com o motivo
   das duas leituras — entrada "Revisão independente", no fim.)
3. **(Para a vez de quem usar reserva.) A reserva entre um serviço e o PSV:** o repouso mede-se através dela ("certo" com 13 h quase todas em reserva), mas a
   reserva não é repouso (ORO.FTL.105(21)) e a FAQ 47645 só fala da reserva sem atribuição. Devia ser "incerto" quando nem
   antes nem depois da reserva há um repouso inteiro. Nenhuma companhia da app usa reserva hoje: pode esperar.
4. **(Para a vez da TAP.) Lei portuguesa — é o DL 25/2022, não o 139/2004** (revogado; `fontes/pt/dl-25-2022.txt`). Só para operadores com
   estabelecimento principal em Portugal (TAP, Hi Fly): o repouso a seguir a um PSV que excedeu os limites aumenta o
   DOBRO do excesso (art. 9.º, b)); o repartido tem condições a mais (art. 8.º); 7 folgas por mês e 96 por ano (art. 11.º,
   n.º 2 — é o "diploma por confirmar" do D11 de `docs/ae-tap-limites.md`). Nada disto está no motor. Entra com a TAP.
5. **Menores:** dois serviços que NÃO são assistência em casa (voo, escritório, assistência no aeroporto) com menos do
   que o mínimo entre eles continuam a ler-se de forma diferente no mesmo dia (um só período de serviço, julga-o o PSV do
   dia) e de um dia para o outro ("curto") — um repartido que passa a meia-noite sai "curto"; o
   `lastArrivalBefore` da aclimatação erra com dados incompletos (uma formação com a rota de um só aeroporto, ou um
   regresso sem apresentação no próprio dia); um serviço sem fim seguido de outro sem apresentação: o Início diz "sem
   dados" e a Simulação "incerto"; depois de a assistência começar, o Início já não mostra o repouso do voo chamado
   durante ela (passa ao serviço seguinte). As noites locais "incertas" sem limite
   de tempo ficam como estão (nenhum texto dá um limite); dois VOOS com as horas sobrepostas no mesmo dia continuam a ler-se como "23 h de repouso"
   entre eles (já era assim; tentei juntá-los e dava pior — revisão independente); com várias bifurcações seguidas
   só se veem as leituras "todas com chamada", "nenhuma" e "só a última"; o motivo mostrado num incerto que junta duas
   leituras pode não ser o exato; o registo dos dias demora mais num ano de escala (128 ms contra 75; sem mudanças 9 ms
   contra 1,5). A app não julga o tempo livre antes de um serviço que não é PSV (FAQ 47610; DL 25/2022, art.
   11.º, n.º 1).
- **No iPhone:** os passos do grupo 1 (as três primeiras linhas) e o passo 16 de `docs/verificacao-calendario.md`, com o
  calendário sintético — por fazer.
   **Das revisões independentes (2.ª a 4.ª), por corrigir — todos "dentro" ou "certo" a mais em cenários raros, já eram
   assim:** (PSV) o serviço no aeroporto SEM alojamento da véspera não se junta ao voo do dia seguinte (21:00–00:00 e voo
   às 00:00: "dentro" com 9:00, são 12:00 desde as 21:00); a assistência seguida de OUTRO serviço (escritório,
   posicionamento sem rota, serviço no aeroporto) e só depois do voo não reduz o PSV; com dois voos no mesmo bloco, cada um com a sua assistência, só conta a do 1.º; o PSV não vê a leitura "chamado na assistência ANTERIOR" quando há duas
   com tempo livre (o repouso vê, e diz "incerto"); um voo sem pernas que passa a noite da mudança de hora mede-se pelo
   relógio. (Repouso) o motivo das 16 h mostra as horas da série inteira e falta quando a assistência vem colada a outra;
   "Repouso até" depois de uma assistência no aeroporto com voo durante ela conta do fim notificado e o "Tenho descanso?"
   do fim do voo; a noite de 25/10 na hora repetida; assistência no aeroporto com dois voos durante ela dá "curto" no 2.º;
   depois de uma assistência (em casa ou no aeroporto) o veredicto passa de "incerto" a "curto" quando o repouso cresce para
   lá do mínimo simples e o mínimo verdadeiro é maior (131 casos em 177 760 na prova "nunca piora"); um voo sem apresentação antes de duas assistências com tempo livre
   dá "curto" sem ver a leitura da 1.ª. **A mais (lado seguro):** voo e escritório
   horas depois no mesmo dia contam o tempo livre do meio para o 210; "escritório cedo + voo de noite" com 10 h ou mais
   pelo meio, lido como um PSV só, passa as 24 h e a conta dá a volta. **Limite da regra da série:** uma entrada de
   assistência que comece depois de uma chamada mas ainda dentro das horas da assistência anterior lê-se como o resto
   dessa (que acabou na apresentação), não como uma assistência nova; uma entrada das 06:00 às 06:00 lê-se como 24 h.
   O repouso com assistências demora cerca do dobro.
- **Sem revisão independente:** as correções feitas depois da 4.ª revisão (lista na entrada de 2026-11-12, "A série de
  assistências num só sítio").
- Gravado e no `main` (2026-11-12); a versão do motor (20) recalcula o registo dos dias no telemóvel.

### 1. Ver no iPhone (conta de teste: easyJet, piloto)
- **Antes de tudo: a app arranca no Expo Go?** A 2026-11-14 a Expo passou de 58.0.23 para 58.0.25, com 19 pacotes `expo-*`,
  tudo pelo `npx expo install --fix` (regra 7). O react-native (0.88.1), o reanimated (4.7.1) e o worklets (0.13.0) não mudaram;
  os 39 testes e o pacote iOS passam. O `npm audit` aponta 13 vulnerabilidades em dependências: não se corrigem com
  `npm audit fix --force` (subia pacotes por cima das versões da Expo); veem-se de novo na próxima versão da Expo.
- **"Tenho descanso?" (corrigido a 2026-11-14, por gravar):** visto no iPhone — o mínimo cumprido (25:10) com a noite local
  falhada (tardio/noturno → matinal, CS FTL.1.235(a)(1)) dizia "Sim · …" ao lado do ✕. Agora a 1.ª palavra é a do veredicto
  ("Não · falta uma noite local antes do matinal de 15/11"; incerto → "Incerto"; se o repouso também é incerto, a dúvida fica a
  seguir), o "Porquê" leva a linha da regra que falhou, a dica cita essa regra (antes era a lista de todas) e, no Início, os
  avisos fora do limite (FTL e documento expirado) são vermelhos com o ✕ (mapa B); os outros continuam laranja. A resposta é
  `restItem` em `screens/hojeItems.js` (golden `test:reststatus`, +12); a cor, `tone: 'stop'` nos avisos (`test:homecards`, +2).
  **Ver no iPhone:** o cartão vermelho com o ✕ e a folha. O "mín 10:30" da folha: o serviço de 13/11 era LIS→OPO com pernoita
  (calendário de teste) — a app conta o repouso no Porto; o texto da lei mede pelo sítio do PSV seguinte (LIS) → item 8 da
  sessão Fable, acima.
- **"A escala mudou · 1 alteração por rever" com a "Rever" vazia (corrigido a 2026-11-14, por gravar):** o aviso lia o calendário
  desde a meia-noite de hoje e apanhava o FIM do voo de ontem (13/11, 19:00 → 04:00) sem a assistência das 09:00 desse dia — o dia
  lido ficava diferente do guardado e contava; a "Rever" lê 12 meses e via o dia inteiro, igual. Agora a deteção lê 3 dias para
  trás (o contexto) e só conta os serviços de hoje em diante (`detectWindow` + `diffUpcoming` em `data/rosterDiff.js`, golden
  `test:diff` +6, a reproduzir o erro). **Ver no iPhone:** ao reabrir a app o aviso deve sumir (se não houver outra mudança).
  Causa deduzida do código e da foto do Detalhe ("Da escala: assistência em casa desde as 09:00"), não lida no telemóvel.
- **O cartão do voo E3 (construído a 2026-11-14, por gravar; E3 + V2 + cidades + L2):** na véspera, antes do report e no cartão grande
  do próximo serviço (folga, "A seguir", "No regresso"): a linha do dia (report → parte → chega → fim), as escalas por cima nos dias
  de vários setores, as cidades em pequeno, o nº do voo e o per diem com o nome, e o limite numa linha discreta; o limite incerto
  num cartão à parte (tracejado, por cima) e o acima no aviso vermelho com "O limite de hoje". O "Próximo serviço" diz o dia. Golden
  `test:homecards` (293). **Ver no iPhone:** a linha do dia (os pontos e os textos não se tocam, sobretudo a 375 e com letra
  grande), as cidades ("Porto → Lisboa"), o selo EZY1010 e "per diem", a linha discreta, e um dia de vários setores. O cartão em voo
  e o da disrupção ficam como estavam. **A seguir (2.ª parte):** os avisos com a resposta em grande ("Tenho descanso?", "A escala
  mudou" com o quê e quando); a lista das cidades em português para a rede da easyJet.
- **O tempo no topo (construído a 2026-11-14, por gravar; D3 + a)):** o tempo é o último dos três factos ao lado do número, com o
  ícone, em todos os estados com serviço (folga e pós-voo com o voo amanhã, véspera, antes do report, em serviço e em voo,
  pernoita); os cartões já não o repetem (a M1 saiu), menos a cidade da pernoita à chegada; a hora UTC do report passou de 3.º
  facto para junto do sítio, por baixo da hora ("LIS 04:15Z"). Golden `test:homecards` (290; o número fica a 62/58 com o tempo e a
  hora UTC). **Ver no iPhone:** a folga de hoje com o voo de amanhã (o 3.º facto "… às 05:40"), a véspera às 18:00, o ícone ao
  lado do valor, e a hora UTC só no verão ou fora de Lisboa (no inverno em Lisboa não aparece).
- **A meteorologia antes do report — vista ✅ no iPhone a 2026-11-14:** "16 °C · aguaceiros fracos em OPO às 15:15" no cartão do
  dia e "Meteorologia: MET Norway" por baixo. Falta ver: a véspera (depois das 18:00), a pernoita, em voo o destino (está no guião
  do iPhone desde 2026-12-25: ponto 4.7a).
  No mesmo dia, o "+154,51 €" igual em LIS→OPO (13/11) e OPO→LIS (14/11) conferido no motor: conta de CPT, 68,67 € pela
  distância + 85,84 € do setor nominal doméstico (BTE 29/2026, Art. 37.º, n.º 8) — a mesma distância nos dois sentidos; certo.
- **A meteorologia não aparece na folga:** a véspera começa às 18:00 (report a ≤ 14 h, `data/crewState.js`); de dia, com o
  serviço amanhã, o Início está em "Folga" e a M1 não mostra o tempo. Esboço `design/meteo-amanha.html`: **o Nuno escolheu a D3**
  (um facto do topo) e quer o tempo **no topo em todos os estados** — por esboçar: os estados sem serviço (sem sítio nem hora), o
  conflito com o facto da hora UTC (no máximo 3 factos), o que sai dos cartões (a M1) e o tamanho comum do número (62/58).
  Esboço `design/meteo-topo.html`: **o Nuno escolheu a a)** (a hora UTC junto do sítio, por baixo da hora do report).
  Depois: os 3 esboços do conteúdo dos cartões (C1 arrumar · C2 a resposta em grande · C3 o cartão do dia com menos camadas). **O
  Nuno: gosta do cartão do voo do Detalhe ("quando vemos tudo"), mais preenchido do que o do Início** — o rumo dos esboços.
  **Esboço feito: `design/cartoes-conteudo.html`** (C1 arrumar · C2 o cartão do Detalhe · C3 com a barra do PSV) — **o Nuno gostou da
  C2** e pediu melhor/combinações → `design/cartoes-c2.html` (E1 a C2 afinada · E2 com a barra do limite · E3 pela ordem do dia,
  recomendada) — **o Nuno escolheu a E3** → `design/cartoes-e3.html` — **V2 escolhida (cada voo um traço na linha) e a linha pequena
  com as cidades (só com o nome em português; senão, o código)**. Depois perguntou se o limite vai num cartão à parte →
  `design/cartoes-limite.html` — **L2 escolhida e construída** (ver "O cartão do voo E3", acima). As cidades: a app só tem nomes em
  português para ~30 aeroportos (`data/countries.js` CITY_PT) e os portugueses do catálogo; os outros ficam sem a linha — por fazer:
  a lista para a rede da easyJet. **Os estados mais destacados:** esboço `design/estados-topo.html` (S1 a pílula maior com ícone ·
  S2 o estado como título grande · S3 a pílula na cor do tipo) — **S2 escolhida e construída** (por gravar; `HomeTop titled`, só no
  Início; o topo cresce ~50 pt). **Ver no iPhone:** o título grande em cada estado e o ponto amarelo nos estados ao vivo. O Nuno perguntou se dava para melhorar →
  `design/estados-s2.html` (as palavras do título + T1/T2/T3) — **o Nuno escolheu as palavras novas e a T2 — construídas** (por gravar; golden
  homecards 301; o título na fila de cima, a pílula do dia na linha da frase; o número sem "livre"/"fechado"; "Ganhos brutos de
  novembro" no fecho; a véspera volta a dizer "repouso cumprido"). **Ver no iPhone:** cada título (sobretudo os compridos, que
  encolhem), a pílula pequena na linha da frase, o ponto amarelo.
- **A Living Interface (análise de 2026-11-14, pedida pelo Nuno; `docs/living-interface.md`):** o coração cumpre (o estado muda
  sozinho ao longo do dia, 13 estados, golden, honesto, estrutura fixa, interativo). Falta, por ordem: (1) ~~a véspera sem "repouso
  cumprido"~~ — corrigido; (2) **a tranquilidade antes do report** ("avião a horas · aeroporto normal": a app tem os dados e só fala
  quando há problema) — 3 esboços; (3) "A escala mudou" sem o que mudou — a 2.ª parte dos avisos; (4) **a folga chega a 4 cartões**
  (a lei: 1 principal + 2) — 3 esboços; (5) **os números do topo não abrem o seu porquê** (a Prova existe noutros ecrãs) — 3
  esboços; (6) ~~as repetições do título no número~~ — corrigido; (7) **o documento da LI está desatualizado** (v3: a voz manuscrita,
  o FAB/criar à mão e os nudges morreram com o 3.0 e com "só o calendário") — e **pergunta ao Nuno: a voz volta numa forma nova?**;
  (8) ver no iPhone se a mudança de estado anima como a lei pede (220 ms, sem saltos).
  **Todos os estados num só sítio:** `design/estados-todos.html`, gerado a partir do código por `node scripts/render-estados.js`
  (21 estados com os dados do golden). **Corrigido no iPhone (2026-11-14):** o selo do voo do cartão novo tinha o avião por cima do
  número — dois estilos `fno` no mesmo ficheiro, o segundo apagava o primeiro; o guardião `test:design` passa a recusar estilos com
  o nome repetido (regra dura). **Acertado a seguir (visto na página de todos os estados):** a linha do dia com a partida e a chegada a 30 % e
  70 % (o menor espaço entre duas horas passou de ~5/~2 pt para 26/21 pt a 390/375, medido) e a linha do limite em duas filas fixas
  (o veredicto e o repouso em cima com a margem; o PSV em baixo) — nunca se parte onde calha.
  **"A seguir" num dia de serviço** (o Nuno: o voo de domingo aparecia como "A SEGUIR" no Dia de voo): esboço `design/a-seguir.html`
  (A desaparece · B uma linha fina "Próximo serviço · domingo 15 · report 05:40", recomendada · C o cartão grande com o nome certo; em
  todas, "A seguir" só no mesmo dia) — **o Nuno escolheu a B** e perguntou se se percebe que é amanhã → `design/a-seguir-amanha.html`
  (B1 o dia no rótulo · B2 "Amanhã · report às 05:40" no título, recomendada · B3 um cabeçalho; em todas, "amanhã" em vez de
  "domingo 15", também na folga e no dia fechado) — **o Nuno escolheu a B3** (um cabeçalho "Amanhã · domingo 15") e pediu as minhas
  sugestões num esboço → `design/a-seguir-b3.html` — **a B3 afinada escolhida e construída** (por gravar; golden homecards 309): "A
  seguir" só no mesmo dia; noutro dia, o cabeçalho "Amanhã · quinta 12" / "Sábado 14 · daqui a 3 dias" e a linha com o report à
  direita; "Próximo serviço · amanhã" na folga e no dia fechado. **Ver no iPhone:** o Dia de voo de hoje (o cabeçalho "Amanhã ·
  domingo 15" e "05:40 report" à direita).
  **As cores (pedido do Nuno: "ter um padrão no design system… como as melhores apps fazem"; análise com a Apple HIG, o 14 CFR /
  CS 25.1322 e as companhias no Mobbin) — o Nuno: "vamos pelo recomendado" (por gravar):** (a) **corrigido já** (erros objetivos):
  os avisos laranja ganharam o "!" (o vermelho já tinha o ✕ — a cor nunca sozinha); as férias saíram do laranja para o neutro (o
  laranja é só para olhar); o vermelho da noite passou de #DC6B5E para **#DF7366** (o texto a 82 % dava 4,38:1, agora 4,64:1);
  (b) **o guardião `test:design` mede as cores**: o texto dos cartões ≥ 4,5:1, de dia e de noite (regra dura), e duas dívidas que
  só podem descer — o ponto "ao vivo" #FFB800 a 1,33:1 de dia, e o laranja/vermelho a ΔE 19,7 em deuteranopia (Machado 2009);
  (c) **o capítulo "O padrão da cor"** em `docs/design-system.md` (7 regras + o que está por decidir); (d) **3 esboços para cada
  decisão** em `design/cores-decisoes.html` (gerado a partir do código): o verde (G1 fica no dinheiro, recomendado · G2 dinheiro a
  tinta · G3 verde = "normal"), quanta cor num dia de serviço (O1 como está · O2 só o principal cheio, recomendado · O3 nenhum
  cheio, com a faixa) e os sinais (S1 como está · S2 âmbar #F2A33A + o ponto com aro, recomendado · S3 âmbar + vermelho fundo com
  letra branca). **O Nuno escolheu G1 · O2 · S2 — O2 e S2 construídas (por gravar):** o golden primeiro (homecards 421: no máximo um
  cartão de tipo cheio; os outros neutros com o quadradinho `swatch`); o âmbar #F2A33A de dia e #EDA03A de noite; o aro de tinta no
  ponto "ao vivo" de dia e nos pontos "por confirmar" da Escala (o âmbar sozinho dá 2,08:1 sobre o branco); as palavras "laranja"
  dos ecrãs passaram a "âmbar" (a nota dos Números, a barra, o ponto da Escala; golden `test:escala` primeiro); as duas dívidas das
  cores no guardião a 0. **Ver no iPhone:** o Início num dia de voo (o voo cheio, a pernoita neutra com o quadradinho), os avisos
  âmbar, o ponto com aro, a Escala com uma alteração por rever.
  **O modo noite (o Nuno: "a app vai ter modo noite… como fica a app"):** esboço `design/modo-noite.html` (N1 a paleta noturna que
  o Início já usa na véspera e na pernoita · N2 cartões escuros com a faixa da cor · N3 tons fundos com letra clara, os avisos
  vivos — recomendado). **O Nuno escolheu a N3 e "segue o iPhone".** Pergunta aberta: no modo claro, a véspera e a pernoita
  continuam a escurecer sozinhas? (recomendação: não — ver a resposta de 2026-11-14). **Respondida a 2026-11-15: "concordo, segue o
  iPhone"** — a véspera e a pernoita deixam de escurecer sozinhas; a passagem de cor dia → noite da M2 deixa de acontecer nelas. O
  Nuno pediu antes a Simulação (`design/simulacao-3.html`) e a barra de abas. **Por construir:** é a base do tema (cada
  ecrã lê as cores de um sítio que muda com o iPhone) — Opus 5.5 Extra, pela tabela do método. **O Nuno pediu primeiro o resto da
  análise da Living Interface** (a N3 fica depois). **CONSTRUÍDA a 2026-11-17** (a entrada no topo).
  **A tranquilidade antes do report (ponto 2 da LI):** esboço `design/tranquilidade.html` — T1 o selo "A horas" no cartão do voo ·
  **T2 a linha calma no lugar do aviso** (recomendada: "Tudo a horas" · "o avião já está em LIS · aeroporto normal" · "visto 03:33";
  a pernoita passa a linha fina, como com um aviso) · T3 a frase por baixo do título. Regras em todas: só o que os dados dizem ("a
  horas" com o voo a horas E o avião a tempo; "aeroporto normal" com 8 voos ou mais e abaixo dos limites do aviso); sem um dado, cala
  essa parte; com um problema, entra o que já existe; com qualquer aviso, sai; antes das 02:15 (4 h antes da partida) diz quando a
  app começa a ver o voo. **O Nuno escolheu a T2** e pediu "algo uau, diferente e intuitivo" → `design/calma-uau.html`. Para construir: uma função pura "o aeroporto está normal?" (hoje `airportDisruption`
  devolve nada para "normal" e para "sem dados").
  **A voz (pergunta do ponto 7 da LI) — o Nuno: "que achas de voltar com uma forma nova?":** a minha opinião é que volta, só com
  frases verdadeiras e sem repetir o ecrã (saem as do tempo e a do aviso; ficam as calmas, os marcos e o último dia de férias).
  Esboço `design/voz.html` (as frases do motor `data/stateVoice.js`): V1 por baixo do título · **V2 na folha, por cima dos cartões,
  na letra da app** (recomendada) · V3 o bilhete manuscrito direito, no fim. **O Nuno escolheu a V2** (e o "uau", abaixo). Entra com o ponto 4 (a folga com
  1 principal + 2): os esboços da folga levam a voz escolhida.
  **A calma, uau (a T2 e a V2 mais longe):** esboço `design/calma-uau.html`, com movimento — **W1 a verificação** (recomendada: três
  sinais que fecham um a um quando o dado chega — Voo · Avião · Aeroporto antes do report; na folga, por baixo da voz, Escala ·
  Validades · O mês, os avisos que estão calados; sem verde; um falha → a linha passa a ser o aviso âmbar desse item) · W2 a folga
  do avião (a linha do tempo até à partida; fica como pormenor da W1) · W3 a frase viva. Medido: a W1 cabe a 390 (19 pt; folga 7).
  **O Nuno escolheu a W1 — construída antes do report (por gravar):** golden primeiro — `airportCalm` em `data/flightDelay.js`
  (`test:flightstatus` 74: 8 partidas ou mais e sem aviso), o cartão `checks` em `data/homeCards.js` (`calmOf`; `test:homecards` 435:
  tudo bem · o avião a caminho · sem o avião ou o aeroporto = "sem dados" e "Voo a horas" · o voo não a horas = sem linha · antes da
  janela "O voo ao vivo às hh:mm" · com aviso ou limite incerto = sem linha · só antes do report · em inglês); o desenho `Checks` +
  `CheckRing` em `components/HomeCards.js` (o anel desenha-se com o `Animated`, reduce = já fechado; token `TXT3.checkK`); o ecrã passa
  `calm` (`screens/HomeScreen.js`: o "visto" = a hora da resposta do voo; "já em LIS" só com o avião aterrado na nossa estação).
  **Ver no iPhone:** um dia de voo com nº de voo — antes das 4 h, "O voo ao vivo às hh:mm" com os três por ver; dentro da janela,
  os anéis a fechar um a um e o "visto"; com os movimentos reduzidos, já fechados. **Fica para a folga:** os três sinais por baixo
  da voz (Escala · Validades · O mês).
  **"A escala mudou" com o quê e quando (ponto 3 da LI):** esboço `design/escala-mudou.html` — E1 a alteração mais próxima na linha
  ("Sexta 13: report às 06:45 · era às 05:30 · e mais 2") · **E2 a lista do antes → depois** (recomendada: cartão âmbar com "!", o dia
  grande à esquerda, o novo a cheio e o antigo riscado, "lido às 11:52", "Rever e aceitar") · E3 a mudança dentro do cartão que ela
  muda. A app sabe o dia, o tipo e o antes/depois de cada campo (`data/rosterDiff.js`) e a hora a que leu o calendário; não sabe quando
  a empresa mudou (o calendário não o diz). Medido: a E2 na folga passa 58 pt (a folga com 4 cartões, o ponto seguinte).
  **O Nuno escolheu a E2 — construída (por gravar):** golden primeiro (`test:homecards` 447: as linhas pela data, o campo que mais
  pesa, os dois mexeram, uma perna, mais de 3 = "e mais N", sem diff = a linha de antes, em inglês); o cartão `changes` em
  `data/homeCards.js` (`changesCard`, no lugar do aviso da escala); o desenho `Changes` em `components/HomeCards.js`; `App.js` guarda
  a hora da deteção (`at`) e o ecrã passa o diff (`changes`). **Ver no iPhone:** mudar um serviço no calendário de teste e abrir o
  Início — o cartão âmbar com o dia, o antes riscado, "lido às" e "Rever e aceitar" (abre a revisão). **Na folga ainda passa a
  dobra** (59 pt) — resolve-se no ponto seguinte (a folga com 1 principal + 2).
  **A folga com 1 principal + 2 (ponto 4 da LI), com a V2, a W1 da folga e a E2:** esboço `design/folga-1-2.html` — F1 o serviço em
  cima (o cartão azul grande; com as alterações, as férias passam 59 pt) · **F2 a calma em cima** (recomendada: a voz e os três sinais
  primeiro; o próximo serviço numa linha como a B3, "Sexta 13 · daqui a 2 dias", o report à direita; mais um secundário) · F3 só o que
  pede (o mês e as férias saem do Início). Regras: secundários pela prioridade — o aviso que pede ação > a verificação > as férias
  (de novembro em diante, com dias por gozar; CT art. 240.º) > o mês (nos Números); com um aviso, a voz cala-se.
  **O Nuno escolheu a F2 — construída (por gravar):** golden primeiro (`test:homecards` 465: a calma em cima, sem dados, sem as férias
  entra o mês, a escala mudou = o aviso é o principal, dois avisos, os avisos à frente das férias, a voz que leva aos Números, a voz
  nas férias e na baixa e nunca num dia de voo); `data/homeCards.js` (a folga 1 + 2, `voiceItem`, `watchOf`, os avisos que pedem ação
  primeiro); `components/HomeCards.js` (`Voice`, os sinais `plain`; tokens `TXT3.voiceB`/`voiceT`); `screens/HomeScreen.js` passa
  `voice` (o motor `stateVoice`, sem o tempo) e `watch` (a escala com a hora da deteção; as validades; a auditoria). **Mudou de
  comportamento:** a auditoria do mês corre também na folga e o aviso dela aparece lá (o sinal "O mês" só é verdade assim). **Ver no
  iPhone:** a folga com a frase e os três sinais; o próximo serviço numa linha; com uma alteração na escala, o cartão âmbar em cima
  e a frase calada; as férias e a baixa com a frase por cima.
  **O porquê dos números do topo (ponto 5 da LI):** esboço `design/topo-porque.html` — P1 o § e a folha da Prova · **P2 a conta numa
  linha por baixo do topo** (recomendada: "17:00 = report 05:15 + 11 h 45 de máximo · 3 setores, aclimatado" e "§ ORO.FTL.205(b) · a
  lei ›" para a Prova) · P3 "Como se conta", todos numa folha. A lei conferida no texto oficial (`fontes/ftl/`): a tabela 2 do
  ORO.FTL.205(b) (o texto inglês extraído está desalinhado uma linha — vale o português e a ordem das linhas), ORO.FTL.105 n.º 12,
  ORO.FTL.210(a)(1). **O Nuno escolheu a P2 — construída (por gravar):** golden primeiro (`test:homecards` 476: a saída `why` alinhada
  com os factos — o "PSV até", a margem, as horas de 7 dias sem datas, o número grande do dia fechado só quando o report e os calços
  somam o PSV; `test:prova`: a entrada nova `psvDef`, ORO.FTL.105(12)); `components/HomeCards.js` (o § no rótulo, o número tocado
  realçado, a linha por baixo do topo com a LayoutAnimation — reduce = aparece —, "§ artigo · a lei ›" abre a Prova com o valor
  dessa lei); `screens/HomeScreen.js` (a folha da Prova no Início; o report e os calços do dia fechado). **Pergunta aberta do Nuno:**
  "o utilizador percebe que é para carregar lá?" — a análise: o § sozinho não chega (diz "lei", não "toca"; os números do topo
  não parecem botões). **Depois, o Nuno pôs em dúvida a própria linha por baixo do topo** ("vê sugestões melhores") → esboço
  `design/topo-porque-2.html`: Q1 a conta no lugar do número · Q2 o balão das guias · **Q3 a folha do número** (recomendada: a folha da
  Prova a abrir com a conta desenhada — a soma, ou a barra do limite —, o porquê e onde está escrito); em todas, o sublinhado
  pontilhado e a guia na 1.ª vez. **O Nuno escolheu a Q3 — construída (por gravar):** golden primeiro (a `why` ganha `title` e `calc`
  — a soma ou a barra do limite, acima do limite a barra cheia e "passa"; `test:homecards` 476); `components/HomeCards.js` (a linha da
  P2 saiu; o sublinhado pontilhado nos números com porquê; tocar abre a folha; o balão das guias na 1.ª vez, por cima da folha dos
  cartões); `components/ProvaSheet.js` (o título da conta e a conta desenhada em cima; com ela, o "Neste serviço" não se repete);
  `screens/HomeScreen.js` (a folha da Prova no Início; a guia `cp_tour_porque_<id>`, depois das boas-vindas e da dica do ＋);
  `docs/guias.md`. **Ver no iPhone:** o 17:00 sublinhado antes do report → a folha com a soma; as 31 h na folga → a barra; o 8:35 do dia
  fechado; a margem em voo; o balão na 1.ª vez; a folha à noite (véspera, pernoita).
  **Os dois cuidados, corrigidos a pedido do Nuno (por gravar):** (1) **o PSV do dia fechado fecha sempre** — o início e o fim vêm do
  motor (`ftlForDuty`: `reportMin`/`endMin`, os calços do último setor em funções — no modelo da app, um posicionamento no fim vai
  para o `signOff`, e o motor já o deixava fora: 8 h 35 de PSV, 9 h 30 de serviço, conferido com um serviço de teste); a diferença
  entre "fim − report" e o PSV passa a ser uma linha da conta — "começou antes do report (2.ª notificação)" (`startEarlierMin`) e
  "acerto do tempo decorrido (hora de verão ou fusos)". O meu aviso antigo ("o posicionamento no fim esconde a conta") estava errado:
  o caso real eram estes acertos. (2) **as horas de 7 dias com as datas**: `computeDutyTime` (motor FTL) devolve o `from`/`to` do
  período escolhido (o que acaba hoje, ou o de amanhã se o serviço de hoje passar a meia-noite e pesar mais) — golden primeiro
  (`test:ftl` 1013, nenhum número mudou); a conta diz "31 h de serviço de 5 a 11 nov" e a barra da folha "ficam 29 h · de 5 a 11
  nov" (`test:homecards` 482).
  **O documento da Living Interface v3 (ponto 7 da LI) — feito (por gravar):** `docs/living-interface.md` reescrito a partir do código
  (os princípios revistos — "a calma prova-se", "só o calendário", "a cor tem um significado"; os dois motores; a anatomia do 3.0;
  os 17 estados como estão; o que morreu da v2, com a data; onde está cada coisa; o que falta). **Achado ao escrever:** o Início 3.0
  **não anima a mudança de estado** (nenhuma animação no código) — o ponto 8 da LI ("ver no iPhone se anima") passa a "por fazer,
  com esboço". O guião `docs/verificacao-device.md` está por pôr em dia com a v3.
  **A mudança de estado animada (ponto 8 da LI):** esboço `design/mudanca-estado.html` — M1 o cruzamento · **M2 o painel de partidas**
  (recomendada: o título sai para cima e o novo entra de baixo; só os algarismos que mudam rolam — 05:15 → 06:15 rola um, 13:50 →
  14:05 rolam três; com a passagem de cor da M3 quando a cor muda) · M3 a cor passa. **O Nuno escolheu a M2 — construída (por
  gravar):** sem golden (só movimento: nenhum número nem conteúdo muda; o guardião `test:design` tranca o contrato dos movimentos
  reduzidos). `hooks/useStateShift.js` decide quando há passagem — só quando o estado (`homeState` + a fase do dia) muda com o
  Início à vista; nunca ao abrir nem no 1.º desenho depois de carregar; com os movimentos reduzidos, nunca — e guarda a fotografia do
  estado anterior (o topo, os cartões, a paleta, o tamanho do número); `useColorPass` passa a cor do fundo e da folha em 260 ms.
  `components/HomeCards.js`: o título anterior sobe e desvanece e o novo entra de baixo; `GiantLine` — só os algarismos que mudam
  rolam, numa cópia por cima da linha (posta pelas larguras da Hanken; a linha não muda de medidas, o algarismo dela fica
  transparente até ao fim); a frase, os factos, a unidade e a hora UTC aparecem só se mudaram; com a tinta mudada (dia ↔ noite)
  rola tudo. `screens/HomeScreen.js`: os cartões novos sobem 8 e aparecem com uma cópia dos anteriores a desvanecer por cima (sem
  toque nem leitura; os anéis da verificação não se redesenham nela) — o cartão principal cruza da cor antiga para a nova.
  Guardião, 39 suites e o pacote iOS passam. **Ver no iPhone:** o report a chegar (o título "Dia de voo" → "Em serviço", o "5" a rolar
  para "6"); o voo a aterrar fora da base à noite (o ecrã a escurecer, o cartão de azul a verde); que não anima ao abrir a app nem
  ao voltar de outra aba (se o estado mudou lá, a troca já aconteceu); de volta do segundo plano com o estado mudado, anima (de
  propósito: o ecrã muda à frente de quem olha); com os movimentos reduzidos ligados (troca seca); que nada salta nem fica cortado
  no fim (a linha do número volta a ser uma só sem mexer). Para provocar sem esperar (na Expo Go, com o Início aberto): mudar a
  constante `FORCE_HOME_STATE` em `screens/HomeScreen.js` (por exemplo `'vespera'` → `'pernoita'`) e gravar — o Fast Refresh guarda
  o estado anterior e a passagem corre à frente; voltar a `null` no fim. **Gravado e enviado (`65aa118`).**
  **Visto no iPhone às 22:07 ("Dia fechado") — três acertos (por gravar):**
  (1) **os sublinhados pontilhados, medidos:** o do número grande eram traços de 5 × 3,7 pt a 16 pt do número (o do iOS cresce com a
  letra) e o das "19 h" tinha 0,67 pt e passava 16 pt para lá do texto. Os pontos passam a ser desenhados (`DotRule` em
  `components/HomeCards.js`) com as medidas do esboço Q3, medidas no navegador: no número, 3 pt com passo de 6,5 a 8 pt do pé dos
  algarismos; nos factos, 1,5 pt com passo de 4 a 1 pt do pé, com a largura do texto; a tinta a 50 %. O pé fica a `lineHeight −
  0,303 em` do topo da caixa (conferido nas duas medições do iPhone: o sublinhado do iOS caía no fundo da caixa).
  (2) **os textos, escolhidos pelo Nuno** (golden primeiro, `test:homecards` 486): "o dia fechou **dentro dos** limites" ("nos
  limites" soava a "no limite", à justa) e o repouso **"cumpre-se"** enquanto não chega à hora — "cumprido" só depois (a barra a
  100 %); a mesma regra na frase do repouso incerto ("cumpre-se entre 12:00 e 14:00"). Fica um caso igual por decidir: **"repouso
  cumprido" no cartão da véspera** (às 21:40 o repouso ainda está a correr). **2026-11-15:** a mesma frase está em três sítios —
  o cartão da véspera, a folha "Tenho descanso?" (a barra diz "cumprido") e a Escala entre dois serviços (`betweenText`, também em
  dias que vêm). Esboço `design/repouso-cumprido.html`: **R1 "acima do mínimo"** (recomendada) · R2 os números · R3 "cumpre-se às
  03:00". Medido com as larguras da Hanken: na 1.ª fila do cartão, ao lado da margem, "acima do mínimo" e "cumpre-se às 03:00" não
  cabem (335 e 348 pt para 319 a 375; 334 a 390) → nas três, o repouso desce para a fila do PSV. "Suficiente" fica de fora (lê-se
  como sono, e a app estima a lei, não a fadiga). **O Nuno escolheu a R1 — construída (por gravar):** golden primeiro
  (`test:homecards` 493 — o repouso na fila do PSV, em inglês, com o PSV por confirmar, o curto sem a frase; `test:escala` 124 — a
  pílula entre dois serviços, na base e fora); `data/homeCards.js` (o campo `quiet.rest` saiu: "· repouso acima do mínimo" vai no
  `sub`); `data/escalaDay.js` (`betweenText`: "repouso acima do mínimo (12 h na base)"); `components/QuestionDetailSheet.js` (a barra:
  "acima do mínimo"); `components/HomeCards.js` e `scripts/render-estados.js` (a 1.ª fila só com o veredicto). **Sem cor**, a pedido
  de opinião do Nuno: o mapa B diz dentro sem cor; o curto já sobe como aviso vermelho ("Tenho descanso?"), o incerto fica neutro.
  40 suites e o pacote iOS passam. **Ver no iPhone:** a véspera (a fila de baixo "PSV … · repouso acima do mínimo" cabe a 375);
  a folha "Tenho descanso?"; a pílula entre dois serviços na Escala.
  (3) **as durações com duas escritas** ("1:35 h" no topo, "2 h 35" no cartão): esboço `design/duracoes.html` — **D1 "1 h 35" em
  todo o lado** (recomendada: os dois pontos só para as horas do relógio; no número grande o "h" pequeno ao meio) · D2 "1:35" em todo
  o lado · D3 "1 h 35 min". Achado ao fazer o esboço: o facto da margem em voo também usa dois pontos ("3:10 de margem no PSV",
  `F.hm`). **O Nuno escolheu a D1 — construída no Início (por gravar):** golden primeiro (`test:homecards` 491: o número grande
  `{ l1: '8', unit: 'h', l1b: '35' }`, menos de 1 h em "min", horas certas sem minutos; o PSV previsto, a correr, projetado e acima
  do limite com "h"; a margem em voo — o facto, o porquê e "ainda dentro" —; o selo dos cartões nunca com dois pontos);
  `data/homeCards.js` (`giantDur`, `durOf`; a largura do número conta os minutos depois da unidade); `components/HomeCards.js`
  (`GiantLine` com a 2.ª parte grande depois da unidade — os pontos do porquê e os algarismos que rolam na mudança de estado
  contam com ela; o VoiceOver lê "8 h 35"); `scripts/render-estados.js` (os esboços gerados). Os dados continuam "h:mm".
  **Depois, na app toda (o Nuno: "devia mudar na app toda para ficar tudo igual"; e os três sítios que eu deixava de fora —
  "mudamos também") — feito (por gravar):** uma só função, `data/duration.js` (`durHM`, `durText`, `parseDur`, `maskDur`; golden
  novo `test:duration`, 31 casos — 40 suites). Passaram para ela: o Detalhe do serviço (o topo "PSV 7 h 30 /11 h 45", as horas de
  voo e de serviço, o PSV máximo, a discrição, o excesso, o repouso mínimo, a assistência antes do voo); os Números (as janelas do
  210: "60 h 10", "excede 10 min"); as perguntas do dia e a folha delas (o repouso "10 h 30 (mín 12 h)", o PSV, o excesso, o chip da
  margem); a Simulação (os textos do motor e o resultado; o cartão de cálculos FTL — os quatro campos de duração com a máscara nova,
  as saídas com "h"); o formulário (o repouso a bordo num campo de duração — `DurField`; as horas de bloco e de serviço; o teto do
  PSV); o "completar"; as alterações da escala ("Tempo de voo 3 h 15 → 6 h 15"); o sino (as horas de voo do mês); a voz ("10 h 30
  de 12 h — fala com a escala"); o PDF dos 245 (PSV, serviço, repouso, horas de voo); **o PDF do processo de carreira** ("2 140 h 05",
  com os milhares); **a imagem de partilha** e a da família ("2 h 35"); os limites TAP (só a escrita da duração e "média acima de
  12 h"). Os motores continuam a guardar "h:mm" (o golden FTL não mexe). Os testes que fixavam o formato antigo mudaram só na escrita
  (conferido caso a caso — nenhum número): dutyLine 3, alterações 1, registo 245 5, carreira 1, TAP 3, restStatus 3. **Para a vez da
  TAP:** os resumos das cláusulas escrevem as horas do relógio à portuguesa ("18h00", "TSV acima de 10h15") — passam a "18:00" e
  "10 h 15". 40 suites e o pacote iOS passam. **Ver no iPhone:** o número do dia fechado "1 h 35" (o "h" pequeno ao
  meio, o mesmo espaço dos dois lados) com os pontos finos por baixo do grupo todo; os pontos das "19 h" (só debaixo do texto); a
  folga "18 h 30"; em voo, "PSV 7 h 30 de 11 h 45" e "3 h 10 de margem"; "dentro dos limites"; "05:20 cumpre-se".
  **2026-11-15 — a Simulação na linguagem 3.0 (pedido do Nuno, antes da N3):** hoje é a de julho (`DutyFormSheet` em modo
  `simulate`: a lista dos 7 tipos com o "07" de fundo, os passos em escada; `SimulationResult`: o "poster"). Esboço
  `design/simulacao-3.html`: **S1 o cartão constrói-se enquanto escreves** (recomendada: uma folha só, sem "Simular" — o cartão do
  dia do Início em cima, ao vivo, e os campos por baixo; o motor `simulateDuty` já corre enquanto se escreve) · S2 passos com
  tracinhos → o veredicto no topo · S3 uma folha curta → o dia como o Início o mostraria. Os "Casos especiais" (as calculadoras)
  numa ronda à parte. **O Nuno escolheu a S1** e explicou o propósito: "inserir um serviço e ver se podes fazer ou não consoante o
  teu calendário; no fim, os avisos, o que diz se posso ou não, o que recebo… a informação toda". **Acerto ao S1:** em cima só o
  cartão do dia (o veredicto numa linha); o resultado completo **por baixo dos campos** (no fim, para nada saltar enquanto se
  escreve). **Construída (por gravar):** golden primeiro — `test:simsheet` novo (45 casos, com resultados reais do motor: "PSV 5 h 20
  de 13 h", margem 7 h 40, repouso 13 h antes e "até às 23:50" depois; o repouso curto com o "✕" e o 1.º motivo em cima; o que falta;
  as validades; os títulos; a reserva) — 41 suites; `data/simSheet.js` (o formulário curto → o serviço do motor; **o tempo de voo
  com as duas pontas** — o Nuno: "se está como a lei, ok"; a 1.ª versão contava da partida ao último calço "por excesso", e isso não
  é a lei (ORO.FTL.105(13): o tempo de voo conta-se por setor, sem o tempo no solo; "o mais restritivo não é a lei") — sem as horas
  das pernas, a conta corre com o máximo (da partida ao último calço; sem a partida, do report) e sem voo deste serviço, e onde a
  resposta muda fica INCERTO com as duas pontas e o motivo ("Voo em 28 dias: 98 h a 102 h 20 de 100 h — faltam as horas das
  pernas"; `simFlightRange`); a linha dos limites mostra as duas pontas; com as horas das pernas (Pormenores) é exato (**para a vez da TAP:** o limite de horas de bloco por mês do acordo também depende do tempo de voo e ainda não tem as duas pontas); a rota manda nos setores; acaba
  fora da base → pernoita; o cartão do dia pedido ao `homeCards`, sem partilhar nem abrir; a reserva diz o que a lei diz — CS
  FTL.1.230(a) e (b), conferido em `fontes/ftl/`); `components/SimulationSheet.js` (a folha); `components/LawCalcsSheet.js` (as
  calculadoras, tiradas do resultado antigo sem mexer); `App.js` (o fluxo passa a uma folha só); **`components/SimulationResult.js`
  apagado** (o "poster" — tudo o que fazia está na folha nova; fica no histórico do Git). O formulário antigo continua nos
  "Pormenores" (as pernas, os casos especiais, o papel — o que devolve fica por cima; mudar uma hora depois tira as horas por perna,
  o tempo de voo e a pernoita que vinham dele). A dívida do guardião desceu (tipo 119 → 117, espaço 265 → 255, raio 34 → 33).
  **Ver no iPhone:** abrir a Simulação ("Simular"); escrever o report e o último calço e ver o cartão fazer-se; mudar o último calço e
  ver a margem mudar; um repouso curto (o "✕" em cima); um dia que já tem serviço ("fica no lugar"); uma reserva; o teclado não
  tapa o campo; "Pormenores" (o formulário completo por cima, e voltar); "Calculadoras da lei". **A seguir:** a barra de abas (3
  esboços); depois os vários serviços de uma vez (golden primeiro; o caminho da importação, `scope: 'day'`, que já verifica vários
  serviços novos juntos; revisão independente no fim) e as calculadoras na linguagem 3.0. **A barra de abas** (o Nuno: "não está a combinar com o layout novo") — medida no ecrã do
  iPhone: a cápsula é o mesmo bege dos cartões neutros (#F1EFEA) e lê-se como mais um cartão; a aba ativa é uma mancha branca com
  sombra (no 3.0, escolhido = tinta); ícones cheios genéricos; o "Simular" preto pesa mais do que tudo. **Esboços a seguir à
  Simulação** (um de cada vez). **Esboço `design/barra-abas.html`:** B1 a cápsula branca do iOS · **B2 a escolhida a tinta** (recomendada: cápsula
  de contorno, a aba escolhida numa pílula preta, o Simular de contorno — a gramática do topo e dos chips) · B3 a barra plana. No
  Início real de dia e de noite; a 375 cada aba tem 54–65 pt. O que não volta (julho): a linha de palavras, o vidro, os ícones sem
  nome. **O Nuno escolheu a B2 — construída (por gravar):** só `components/TabBar.js` — a cápsula de contorno (`CARD.rule`, sem
  bege nem sombra), a escolhida numa pílula de tinta (o ícone e o nome na cor da folha; o ponto âmbar da Escala com o aro da cor do
  fundo), o Simular de contorno de tinta; o pop do ícone, o encolher do Simular e os movimentos reduzidos ficam. **O vidro** (o Nuno
  perguntou): fica de fora — o 3.0 é plano (papel, tinta, cartões de cor) e o vidro é outro material: teria de ir para a app toda
  (as pílulas do topo, as folhas, o Simular) e numa barra em layout só mostraria a folha branca por trás; já tinha sido recusado em
  julho; se um dia se quiser o aspeto do iOS 26, é uma ronda própria para a app toda. **Depois, o Nuno no iPhone: "a aba Números, o nome
  não fica direito dentro"** — medido: a aba é quase quadrada (55–62 × 45) e a cápsula arredondava o fundo onde está o nome; a 375
  o "Números" (45 pt) tocava nas pontas e com a letra maior (1,2×) saía da pílula. Corrigido: canto de 16 (`RADIUS.lg`) em vez da
  cápsula, e o nome com a largura da aba, a encolher se não couber (`adjustsFontSizeToFit`, até 0,8). Visto no navegador a 402 e a
  375, com a letra normal e a maior: cabe nos quatro. **Ver no iPhone:** a barra de dia (a escolhida a tinta na aba aberta — o
  "Números" dentro; o Simular de contorno) e de noite na véspera (a escolhida clara); o ponto âmbar da Escala. **Depois, o Nuno: "não gosto de como está, não fica bom a barra assim"** — a análise: não
  era a cor — as formas não combinavam (um bloco quase quadrado dentro da cápsula redonda), dois contornos diferentes lado a lado
  (cinzento e preto) e, por baixo, falta de espaço (4 abas + um botão escrito de 105 pt = 55–62 pt por aba; por isso a A e a B2
  ficaram forçadas). **2.ª ronda, `design/barra-abas-2.html`:** N1 cinco abas iguais · **N2 o botão redondo ao meio** (recomendada:
  a estrutura de julho, a única aprovada no iPhone, com o Simular no lugar do ＋; 34 pt, por dentro do fio) · N3 uma cápsula só.
  **O Nuno gostou da N2 e perguntou o que se podia melhorar** → a **N2 afinada** no mesmo esboço (medida no navegador): os nomes
  numa linha só (na N2 o "Simular" ficava 8 pt abaixo — as abas têm o ponto, o botão não), o nome do Simular a cinzento (na N2,
  "Início" e "Simular" a tinta — de relance não se sabia onde se está), os ícones e o círculo centrados na mesma linha, a barra com
  7 pt a mais (56 de altura útil) e o círculo de 32 a 7 pt do fio; o toque é a aba inteira (72 pt ≥ 44). **O Nuno: "sim" — construída (por gravar):** `components/TabBar.js` reescrito — a
  barra plana com o fio em cima (`CARD.rule`, hairline), cinco lugares (Início · Escala · Simular · Números · Perfil), a aberta a
  tinta com o ponto, o Simular num botão redondo de tinta (32, o ícone da Simulação) com o nome a cinzento, a mesma caixa de 32 para
  todos os ícones, altura útil 56 (era 49); o pop do ícone, o encolher do botão, o háptico, o ponto âmbar da Escala e os movimentos
  reduzidos ficam. A B2 saiu (estava por gravar). Nenhum ecrã mede a barra (está em layout). 41 suites e o pacote iOS passam.
  **Ver no iPhone:** a barra de dia e na véspera; o círculo do Simular por dentro do fio; os nomes numa linha; o "Números" aberto;
  tocar no Simular (abre a folha); o ponto âmbar da Escala. A B2 continua no código, por gravar, até à escolha.
- **Do dia 2026-11-14 (gravado e enviado até `81c2dfd`) — tudo por ver:** os Números (o total sozinho no topo; "Acima da base" no
  fim do "De onde vem"; com a base incerta, "O total fica entre"); o topo lado a lado igual no Início, na Escala e nos Números
  (o número do mesmo tamanho; a frase com ar por cima); a meteorologia (na véspera e antes do report, a base à hora do report no
  cartão do dia; a cidade da pernoita à chegada; em voo, o destino — só se veio antes de descolar; na pernoita, o facto à hora do
  report; a linha "Meteorologia: MET Norway"); o Perfil (o avião a percorrer a carreira azul; o cartão de tripulante a tinta e o
  "Mudar"; a validade mais perto; a folha da conta a abrir cada janela DEPOIS de fechar; o nome e o nº que vão para os documentos;
  Face ID, lembretes e PT/EN nos mini-cartões); "O teu trabalho"; as páginas de cada definição ("A partir de" abre a roda; o
  histórico; o pós-voo; as férias; a base com a pesquisa e o 2.º passo).
- **Números, novembro — visto ✅ a 2026-11-13:** 9 voos, 43,1 h, os períodos do ORO.FTL.210 e o "1 curto · 2 incertos"
  batem com o motor. **Por decidir pela lei (pergunta nova, fica para o advogado / EASA):** "60 duty hours in any 7
  consecutive days" (ORO.FTL.210(a)) — o texto não diz se os "dias" são dias locais das 00:00 (a única definição que o
  Regulamento dá, ORO.FTL.105(15), e a que a app usa) ou quaisquer 168 horas seguidas; nenhuma FAQ da EASA o esclarece
  (página das FAQ do ORO.FTL consultada a 2026-11-13). A diferença só aparece perto do limite: um período de 168 h a
  começar a meio do dia pode somar mais do que qualquer período de 7 dias locais. A app conta por dias locais e mostra o
  mais carregado dos períodos que contêm o serviço de hoje (o que acaba hoje e o que acaba amanhã, se passa a meia-noite).
- **A série de assistências — visto ✅ a 2026-11-13 (motor v21):** os sete cenários do passo 17 de
  `docs/verificacao-calendario.md` batem (importação e Detalhe). Dessa sessão saíram, já corrigidos e vistos: o motivo do
  "Incerto" e dos "Dois máximos" em texto inteiro no Detalhe; a linha "Assistência antes do voo" a dizer de onde vem a
  redução do máximo; "Da escala · hh:mm" no Completar; o motivo inteiro e sem repetir a palavra na folha de importação;
  o "Split duty" falso entre uma assistência e um voo na folha do dia. **Início, visto ✅:** assistência 09:00–15:00 e voo
  com apresentação às 18:00 no mesmo dia → "Incerto" e "limites incertos · falta se o voo te foi atribuído durante a
  assistência…", sem "repouso cumprido" nem "curto"; corrigido e visto: o cartão "A seguir" mostra o serviço seguinte do
  MESMO dia (saltava para outro dia) e um voo sem apresentação mostra a hora de partida. **Para o desenho do "Incerto"
  (grupo 2):** no Início o motivo corta às duas linhas ("…assistência de ante…") e o topo diz "Incerto · PSV até" sem as
  duas horas. Ficou por ver: os Números de um mês com assistências depois do recálculo.
- **Sessão de 2026-11-11 — visto ✅:** Perfil "Na … desde" com a coluna do dia (os 6 pontos); Escala sem toque longo; Detalhe
  do serviço só de leitura com "do calendário", secção Completar, "Tocou numa folga?" com WFLY + DDO, "O calendário está
  errado?" → horas reais. **Retomar no bloco 3** (dinheiro): Números de um mês SEM serviços (o bloco do dinheiro com a base e, por
  baixo, "Sem escala neste mês" + "Ir para a Escala"); Início "Quanto recebo?" e cartão do mês com o Natal; Números de
  novembro (linha Subsídios, cêntimos) e do ano (férias + Natal, % das 900 h); o mês da entrada (Perfil → novembro de 2026 com
  o dia em "—" → base "incerto"; com o dia 5 → um valor; repor a data).
- **A regra sem exceção (2026-11-12 — nada visto no iPhone):** assistência em casa 14:00–22:00 e voo às 04:00 do dia
  seguinte → "Incerto · 6:00 (mín 12:00)" com o texto da chamada; prolongado, assistência em casa e voo 12 h depois →
  "Incerto (mín. entre 12:00 e 18:00)"; prolongado, escritório e voo 14 h depois → "Incerto (mín. entre 12:00 e 18:00)";
  os textos cabem.
- **Correções da 5.ª revisão do repouso (2026-11-12 — nada visto no iPhone):** com eventos sintéticos — voo com fuso
  (LIS→EWR), assistência no hotel e voo de volta: "Tenho descanso?" sem "noites locais na base" e o "Repouso até" a 10 h ou
  14 h; regresso de EWR, assistência em casa no dia seguinte e voo no outro: "Não · 1 de 2 noites locais na base";
  prolongado, assistência em casa, e ver o cartão do repouso depois dela com as duas pontas ("mín. 16 h–18 h", "no
  máximo", "cumprido entre … e …" — cabe em duas linhas num iPhone pequeno?), o topo da pernoita com "Incerto" e a
  Simulação com "16:00 a 18:00"; um voo sem apresentação,
  assistência em casa e voo: "Incerto — falta a hora de apresentação do serviço de …"; o texto novo do prolongado depois
  de uma assistência ("aumenta 2 h … senão aumenta 4 h") cabe no cartão.
- **Repouso depois do prolongamento, assistência em casa, Estatísticas, partir um serviço em dois, 2 repousos reduzidos
  (2026-11-12, noite, 11 — nada visto no iPhone):** passos 13 a 15 de `docs/verificacao-calendario.md` — Detalhe de um serviço
  com 10 h ou mais em terra entre pernas: "Horas das pernas" com as duas saídas ("As horas estão erradas" / "As horas estão
  certas: são dois serviços") e a apresentação do 2.º; "Tenho descanso?" depois de 14 h de assistência em casa com 13 h de
  repouso ("Sim"; antes "Não"); Números → Corpo com "N curtos · M incertos".
- **Repouso reduzido, assistência + voo, mudança de hora e horas das pernas no Detalhe (2026-11-11, noite, 10 — nada visto no
  iPhone):** passos 10 a 12 de `docs/verificacao-calendario.md` — Detalhe de um serviço com as pernas a não bater certo:
  secção Completar com "Horas das pernas · Não batem certo" em primeiro, a folha com a partida e a chegada de cada perna,
  gravar só quando batem; "Tenho descanso?" com 12 h 30 depois de um serviço de 13 h ("Incerto · 12:30 (mín 13:00)" e o texto
  do repouso reduzido); assistência em casa + voo 10 h 30 depois ("incerto", com o repouso antes da apresentação).
- **Dois serviços no mesmo dia com 10 a 12 h entre eles (2026-11-11, noite, 9 — nada visto no iPhone):** passo 9 de
  `docs/verificacao-calendario.md` — na Escala, a linha entre os dois diz "Incerto · 10:00 entre serviços (mín 12:00 base) →
  serviço repartido ou repouso curto"; no Detalhe e no Início o PSV fica "incerto" (não "excede"), com o que falta.
- **Pernas que não batem certo e perna do meio (2026-11-11, noite, 8 — nada visto no iPhone):** passos 7 e 8 de
  `docs/verificacao-calendario.md` — a volta a sair antes de a ida chegar → o dia ENTRA com "Incerto — falta saber as horas
  certas das pernas… · toca para corrigir", corrigir → o aviso sai; sem corrigir, o dia conta e o Detalhe e o Início dizem
  "incerto" com o máximo do Quadro 2; a pausa pela meia-noite entra sem aviso; mudar só a chegada do 1.º voo de um dia já
  importado → "Perna 1 …→…".
- **Importação e formulário (2026-11-11, nada visto no iPhone):** folha de importação com "Incerto — parte de LIS, mas o
  serviço de 10/3 acabou em LGW" (calendário sintético: pernoita fora e o serviço seguinte a partir da base); corrigir um
  candidato "a corrigir" e ver os avisos dos OUTROS dias mudar; Simulação com Detetar de duas pernas pela meia-noite (a rota
  não inverte) e de um voo com fusos diferentes (Block e Duty hours pelo tempo decorrido); "Registar as horas reais" num voo
  que acaba noutro fuso; corrigir um candidato de um dia que já tinha papel ou alojamento guardados (a correção abre com
  eles; apagar um e confirmar que sai).
- **Detalhe do serviço (v2), o que falta:** a hora REAL ao lado da prevista; repartido sem alojamento (Incerto → Completar →
  folha das 3 opções); cabine com a apresentação dos pilotos; "Faltou um dado" (só aparece num serviço sem apresentação); dia
  com 2 serviços (o 2.º abre o seu Detalhe); DH ("DH ·" e sign-off derivado); estadia de 2 noites; "não se aplica — sem
  setores" (2026-11-08 Editar saiu · BLOCO 4 · BLOCO 6 · BLOCO 1).
- **Início:** "Dentro dos limites?" com 5 setores na 2.ª noite seguida ("Não — 5 setores em noites seguidas") e com uma reserva
  pelo meio ("Incerto"); "Registar o sign-off" → horas reais; serviço noturno pela meia-noite; "incerto" e "dentro, com prolongamento";
  "Tenho descanso?"/"Repouso até"; baixa (conta TAP e conta de cabine, "dia N do episódio"); 9/3 com "incerto"; fecho de novembro
  com o Natal; limites com DH antes, 2 voos no dia e assistência antes; "o que registaste está válido"; repouso depois de um
  repartido; folga sem nada marcado; disrupção e aviso de RDP (precisa de um atraso real); barra de baixo de dia e de noite;
  iPhone pequeno, letra grande, VoiceOver (2026-11-08 · 8b · A LEI É QUE MANDA · BLOCOS 1–7 · 2026-11-02/04).
- **Limites TAP cabine:** com um voo entre fusos pela meia-noite, o "agora" do mês/trimestre/ano e o gráfico dos 7 dias pela
  leitura maior; trimestre com assistência em casa E a hora local — "Entre X e Y" com os dois motivos (2026-11-08 C34).
- **Escala:** sem toque longo, "Ver" nos serviços extra; conta TAP cabine com um voo dos Açores pela meia-noite; alerta de SNC
  com o texto longo (2026-11-08 · BLOCO 7).
- **Simulação:** duas noites com uma folga pelo meio; dia livre e dia com serviço; "Quanto falta aos limites?"; resultado em
  poster; validades (AVSEC a cair num sábado; validades num serviço futuro) (2026-11-08 Os 4 · BLOCO 2 · BLOCO 3).
- **Importação:** o calendário sintético do guião (repartido de 7 h, DH antes e depois, HSBY + voo, dia inteiro com horas,
  formação de 3 dias, aviso ⚠, repouso curto); reimportar com sign-off ("relidos", sem SNC); apagar e reimportar a doença de
  teste; formulário de correção (comandante instrutor, voo depois da meia-noite → DDO/IDO); validades (BLOCO 4 · 5 · 6 · 3).
- **TAP (2026-11-11):** uma rotação de longo curso com as horas das pernas — os dias de A/AC1 e de B/AC2 pela hora de Lisboa
  (Escala, Detalhe, Números); assistência lá fora depois do voo sem apagar a estadia; registar um cancelamento tardio (cabine) e
  uma baixa (o "Quanto recebo?" com a base incerta e o motivo); piloto com menos de 5 dias de per diem (linha Extras com a
  prestação complementar). **easyJet:** Completar → "Tocou numa folga?" com WFLY + DDO e WFLY + IDO; uma formação fora da base
  entre dois posicionamentos (3 noites na cabine); Números de um ano com mudança de companhia (subsídios da antiga e a saída).
- **Números, Estatísticas, "Quanto recebo?":** Natal proporcional da cabine easyJet com "baixa de mais de 30 dias (Cl. 86.ª,
  n.º 2)"; % das 900 h e "faltam h:mm"; meses de 2024/25 e antes de fev-2024; "Extras do
  mês"; subsídios (junho, novembro, abril, 14/14); conta TAP piloto e cabine com o motivo do incerto (BLOCO 1 · 5 · 6 · 8b).
- **Relatórios, Prova, Biblioteca:** o rótulo "Registo pessoal" cabe; PDF 245, CSV, logbook; Prova do PSV, standby e radiação;
  Biblioteca (bónus, ADTY, FTL, valor horário TAP) (8b · BLOCO 1 · BLOCO 7 · 2026-11-08).
- **Disrupção:** 2 alterações ao mesmo serviço (1 candidato); o visto longo cabe; cabine com repouso a bordo e diferença de
  apresentação; repartido com sala (BLOCO 5 · BLOCO 7 · 8b).
- **Perfil e contas:** a coluna do dia no ONBOARDING (no Perfil já foi vista); "Abrangido pelo AE" grava e repõe; TAP piloto (anuidades, formação) e TAP cabine (VS, chefia, tempo
  parcial); configuração (§0c, §0f), Perfil e Família (§0e), linha do tempo (§0g), limites TAP (§0h, kit de longo curso §0i);
  entrada (reenviar código, código errado, palavra-passe, mudar e-mail); reset de palavra-passe e reativar conta apagada; janelas
  com o cabeçalho novo (8b · BLOCO 6 · 2026-11-02/03 · `docs/verificacao-device.md`).
- **Guiões completos:** passeio fino (Prova, Auditoria do mês, radiação, relatórios, SNC/RDP, morph da pílula, Desfazer, marcos,
  hotéis v2); "testar o calendário"; duas contas (quem vê o quê), modo avião, permissões, cópias de segurança (2026-11-02 Ponto
  de situação · `docs/05-verificacao.md`).

### 2. Acertos de código por fazer
- **Ecrãs — o que as fotos do iPhone de 2026-11-12 mostraram (por fazer; são acertos de ecrã: sessão em Opus 5.5):**
  (1) Detalhe do serviço, linha "Incerto": o texto do que falta fica numa só linha e corta ("falta a hora a que a empresa
  te contactou durant…"); o 2.º motivo nunca aparece e a palavra "Incerto" à esquerda desaparece. Com um texto comprido a
  etiqueta da esquerda também se parte ("PS" / "V"). (2) Detalhe: com três aeroportos no título (LIS → TFS → LIS) o título
  fica por cima do número grande cinzento. (3) Detalhe: "FDP realizado" e "PSV máx (FDP)" misturam as duas siglas.
  (4) Detalhe: a etiqueta vertical "VOO · EZY1001" entra na zona da barra de estado — confirmar se é de propósito.
  (5) Detalhe de um voo sem apresentação: a etiqueta diz "SEM DADOS DE FIM" e o que falta é a apresentação. (6) Folha de
  importação: num dia ALTERADO a linha da alteração ocupa o lugar do veredicto — um dia que mudou e passou a exceder entra
  com visto verde e sem "⚠"/"Incerto" (erro silencioso); e chama "On-block" à hora de fim de uma assistência. Num dia
  NOVO a linha do veredicto aparece mas corta às duas linhas ("⚠ repouso antes 9:30 de 12:00 — curto se o voo já estava na
  e…": a 2.ª hipótese, a das 16 h, nunca se lê), e o dia fica com visto verde e "1 prontas" ao lado do "⚠". (7) Início
  3.0: uma resposta "Incerto" (repouso ou limites) não tem cartão — só o primeiro "Não" aparece. Decisão de desenho.
  (9) Escala, folha do dia: quando a assistência se junta ao voo (chamada), a linha entre os dois serviços diz "Repouso
  entre serviços ·  (mín  base) ✓" a verde, com os números em branco — um repouso inventado (`EscalaScreen.js`: sem
  intervalo calculado cai num "repouso ✓" de recurso); e os serviços aparecem pela ordem em que foram guardados (o voo das
  11:00 antes da assistência das 06:00), não pela hora.
  (8) Importação: uma apresentação nas notas a mais de 6 h da partida, no mesmo dia, é aceite (a regra das 6 h só se
  aplica quando a hora cai na véspera): `RP 00:00` num voo das 19:00 deu um PSV de 19 h. Por corrigir com teste (`test:calendar`).
  Visto e certo: o alerta de SNC com o texto longo cabe; a folha de importação diz "⚠ repouso antes 9:30 de 12:00 — curto
  se o voo já estava na e…" no caso das 16 h (os números certos, o texto cortado); o Detalhe do voo depois de uma assistência mostra "Incerto",
  máximo 07:30–11:30 e "Calços até às (garantido) 23:30", como o motor calcula.
- ~~**Companhias "em breve"** (2026-11-12)~~ — **FEITO a 2026-12-23** (em cima, ponto 5): na primeira vez e na página "Companhia" só a easyJet
  se escolhe; as outras aparecem como "em breve" (não escondidas: quem não vê a sua companhia escolhe outra e recebe números errados). O
  bloqueio ficou no código (`ROSTER_READY`) e não no catálogo. Quem veio de outra não a junta ao histórico, e esses meses ficam sem
  salário; as contas de teste que já têm TAP ficam como estão.
- **Repouso — o que as correções da 5.ª revisão deixaram (2026-11-12; ramo `calculos-repouso-2`, por gravar e por passar
  ao `main`):** as leituras que a lei não fecha — a assistência em casa, as horas a mais de um voo depois de uma
  assistência ou de um serviço em terra, as noites locais, a chamada durante a assistência — vão para a ANAC e para a
  pergunta aos sindicatos (o esquema de cada companhia, ORO.FTL.225(f)(3)): com a resposta, os "incertos" passam a certos;
  um serviço sem apresentação DENTRO de uma rotação não entra na conta das noites locais (só fecha a rotação se acabar
  na base); o texto do "incerto" do repouso seguinte diz "o repouso anterior ficou abaixo do mínimo" mesmo quando só
  ficou numa das leituras (`ux-copy`).
- **Repouso depois de uma assistência em casa sem chamada — falta o que diz cada companhia (2026-11-11):** a lei não diz
  por que serviço se mede (ORO.FTL.225(f)(3): fixa-o o esquema da companhia) e a app dá "incerto" entre o piso e o mínimo do
  último serviço. Pedir a frase do OM-A da easyJet e da TAP (SPAC/SNPVAC, ou um tripulante) → regra por companhia.
- **Repouso — o que a 4.ª revisão deixou (2026-11-11):** dois serviços com a MESMA hora de apresentação, ou um dentro do
  outro (dados sobrepostos): o "anterior" é o que começa por último, não o que acaba por último — Início, Simulação e
  Estatísticas concordam mas podem medir o repouso do serviço errado (junta-se ao caso dos serviços sobrepostos, abaixo);
  um serviço só com a hora de partida, ou sem horas, não interrompe a recuperação; um serviço sem apresentação que acaba
  depois da meia-noite a menos de 10 h do voo seguinte dá "curto" (no mesmo dia dá "incerto") — decidir com o caso da
  assistência que passa a meia-noite; a nota das Estatísticas ("menos do que o serviço anterior ou 12 h…") não cobre a
  assistência em casa; a lei portuguesa do tempo de trabalho da aviação (a EASA remete para ela na FAQ 47610) não foi vista.
- **Repouso — o que a 3.ª revisão deixou (2026-11-11/12):** partir um serviço em dois quando o 2.º parte no dia seguinte
  (o Detalhe grava um dia de cada vez: hoje só pela importação); a resposta "Não" do "Tenho descanso?" não diz PORQUÊ quando
  o motivo é o repouso reduzido (o 3.º entre recuperações, o 2.º seguido, o PSV seguinte que não cabe) e o conselho "deve
  estender e o PSV seguinte reduz" não serve esses casos — pede textos novos (`ux-copy`); sem NENHUM serviço anterior nos
  dados, o repouso depois de um PSV prolongado assume as +4 h (opção ii) — a opção (i), +2 h, é possível: devia ficar
  incerto entre as duas; um serviço sem apresentação antes do 1.º serviço com apresentação dá vistas diferentes (Início
  "sem dados", Simulação incerto); as Estatísticas de um ano sem recuperações nenhumas demoram segundos (caso extremo; um
  ano normal, 77 ms), e o Processo de carreira paga essa conta sem a usar.
- **Repouso — o que as revisões da noite 11 deixaram (2026-11-12):** as Estatísticas só contam os repousos ENTRE serviços do
  mesmo mês ou ano (o de dia 31 para dia 1 não aparece em nenhum mês; já era assim) — decidir se passa a contar no mês do
  serviço que se segue; a conta dos 2 repousos reduzidos entre recuperações (CS FTL.1.235(c)(5)) olha para trás até 80
  serviços no Início, 2 meses nas Estatísticas e 15 dias na Simulação de um serviço hipotético — podem discordar numa
  escala sem recuperações à vista; depois de um serviço SEM hora de apresentação o repouso fica sempre "incerto", por maior
  que seja (falta um teto certo para o que esse serviço pode ter durado); uma assistência em casa que passa a meia-noite
  antes de um voo de madrugada não se junta ao voo (são de dias diferentes) e dá "curto" — pela GM1 CS FTL.1.225 (b) a
  chamada durante a assistência não pede repouso (já era assim). **2026-11-12:** o "sempre incerto" depois de um serviço
  sem apresentação passou a valer também quando há só assistência em casa entre ele e o voo (antes dava "certo" — E3):
  aparecem mais "incertos" até se pôr a apresentação desse serviço; o teto certo continua por fazer.
- **Pernas e sincronização — o que ficou depois de 2026-11-11 (noites 8 a 10):** o formulário (Simulação e correção) não
  avisa das pernas que não batem certo enquanto se escreve, só o resultado; o repouso reduzido (noite 10): a app não mostra o
  máximo do PSV seguinte já reduzido — só decide se cabe; partir um serviço em dois (noite 11) só no serviço principal do dia,
  não num extra, só no 1.º intervalo de 10 h ou mais, e o 2.º serviço não herda o alojamento nem os casos especiais do 1.º
  (uma sincronização com um registo antigo pode voltar a juntá-los); pernas guardadas FORA DE ORDEM (a 2.ª toda antes da 1.ª) com menos de um repouso para a frente leem-se como um
  intervalo (só à mão: o calendário ordena-as); dois SERVIÇOS do mesmo dia com horas sobrepostas (`restBetweenDuties`) têm a
  mesma conta "+24 h" entre serviços — por ver com um caso real (uma assistência com um voo chamado a meio é legítima); a
  cadeia (`legsChainMs`, `data/zulu.js`) passa para o dia seguinte uma perna com mais de 3 h de sobreposição (voo "depois da
  meia-noite" inventado nesse caso); um dia corrigido na folha reaparece em cada sincronização enquanto o calendário estiver
  errado; um serviço à mão sem pernas passa a "alterado" quando o tempo de voo do calendário difere; a alteração só de pernas
  entra no arquivo sem dizer o que mudou; PDF com pernas fora de ordem; na hora repetida (a noite em que a hora atrasa), sem
  Zulu, uma partida até 2 h antes da chegada pode não se ver; o aviso de OUTROS serviços incertos do mesmo dia (alojamento por
  indicar num extra) não aparece na folha — só o das pernas; o serviço e o voo de um dia de PERNAS erradas contam pelo
  máximo, dados como certos (o PSV e o repouso a seguir é que ficam incertos; nos dias de duas leituras já há o certo e o
  possível, noite 10); quando o dia é ilegal nas duas leituras mostra-se só o "excede" do PSV único (na outra o que
  falha é o repouso entre os dois); as horas entre serviços medem-se pelo relógio do DISPOSITIVO (certo em Portugal; noutro
  fuso com outra mudança de hora pode falhar 1 h nessas duas noites); a pergunta do alojamento no Completar não diz que
  também decide "intervalo ou repouso";
  no Detalhe, "Calços até às" de um PSV incerto sem "(garantido)".
- **Cálculos (à espera do advogado):** na prestação complementar, quanto se desconta ao passar os 50 dias de baixa (n.º 3) e
  se as férias dão a prestação por inteiro — pergunta D27 (até lá: só como máximo); mudar de cabine para piloto na MESMA
  companhia é saída ou continuidade — pergunta D28 (até lá: continuidade).
- **Campos por fazer (com Mobbin):** o DIA da saída de uma companhia (a linha do tempo guarda só o mês: contam-se meses
  inteiros; a coluna do dia já existe no "Na … desde" do Perfil); formação inicial (A-218); subsídio de idioma; exercício efetivo do VE (TAP); datas de
  atividade dos 9/3 e sazonais; reserva na configuração para o pós-voo da Ryanair/Hi Fly e para os números do Manual de Operações
  se os sindicatos não os derem (BLOCO 5 · 6 · 2026-11-08 Manual de Operações).
- **Importação e formulário (o que ficou depois de 2026-11-11):** A-241 (MTG/GND) e R3 (DH marcado só nas notas) precisam de
  uma escala real; R5 (serviço sem apresentação no mesmo PSV repartido); R6, 2.ª parte (o Início e os Números ignoram o máximo
  dos serviços sem apresentação); R7 (um ADTY sem fim paga o garantido sem dizer "incerto" — só em dados antigos: desde o
  bloco 4 fica "a corrigir" e não entra); manual com a saída ligeiramente diferente fica duplicado (R11, parte)
  (BLOCO 4 · 2026-11-11 noite).
- **Simulação:** "Juntar ao dia" (Mobbin primeiro) (BLOCO 2).
- **Desenho — Início "cartões de cor" (2026-11-11): CONSTRUÍDO e meio visto no iPhone** (noite, 6: configuração, folga,
  véspera, hoje, fecho, férias, baixa, documento ✅; noite, 7: em voo, entre setores, pós-voo, pernoita, standby, formação,
  VoiceOver em português ✅). Falta: disrupção (atraso real), aterrado, hora Zulu, iPhone pequeno; afinar a altura das linhas do número
  (`GIANT_LINE`); o movimento (skill `animacoes`); depois levar a linguagem aos outros ecrãs, janelas e menus (um de cada
  vez, com Mobbin) (2026-11-11 noite, 5).
- **Desenho:** modo escuro da app toda (prioridade, projeto próprio) (2026-11-04 tarde); Escala "na linguagem do Início" e a etiqueta de um dia com 2 serviços; Validades e formulário de evento na escala
  DS 2.0; mosaico "NOV · ESTIMADO" sem "bruto"; modelos de e-mail do Supabase com o cabeçalho antigo; cor das notificações
  `#F5402C` no `app.json` (2026-11-02/03/04 · BLOCO 7).
- **Plataforma:** @react-navigation v7 (e apagar a camada `shims/`); "Secure email change" e o modelo de mudar e-mail no
  Supabase; tabelas órfãs `rest_periods` e `user_additional_roles`; pasta `android/` desatualizada (2026-11-02).

### 3. À espera do advogado — `docs/pack-advogado.md` (Word: `docs/pack-advogado.docx`)
- **Acrescentada a 2026-11-11 (noite), D28:** passar de cabine a piloto na mesma companhia (saída ou continuidade).
- **Acrescentadas a 2026-11-11 (D24–D27):** o mês da entrada (÷ 30) e o ano da admissão; o ano da saída (acordo contra CT
  art. 245.º); a "média do pagamento variável" nos subsídios easyJet (que rubricas — sem isso a app só mostra a parte certa); a
  "disponibilidade" na prestação complementar dos pilotos TAP.
- Falta o teu apelido na linha de autor e enviar. Temas: A (entidade, termos, privacidade, art. 9.º, saúde, PDFs, sincronia de
  folgas) · B (licença e marca dos sindicatos) · C (citações) · D1–D23 (dúvidas dos acordos) · E0–E8 (limites TAP/FTL) + anexo
  E-A (perguntas para a ANAC). Depois da resposta: tirar a marca RASCUNHO da política e dos termos, preencher os 【…】, publicar.

### 4. À espera dos sindicatos, da empresa ou de documentos
- **Os códigos da escala dos serviços e dos extras (o Nuno vai arranjar, 2026-11-16).** Com eles, os extras (SNC, RDP, DDO…) vêm só da
  escala e sai a deteção da SNC/RDP com o "Remover deste dia" (entrada de 2026-11-16).
- **SPAC e SNPVAC** (anexo D-A do pack): os dois números do Manual de Operações (desconto da pausa no repartido; diferença de
  apresentação pilotos/cabine), easyJet e TAP; **e uma pergunta nova (2026-11-11): a companhia tem repouso reduzido
  (ORO.FTL.235(c), com gestão do risco de fadiga)?** — com a resposta, o "incerto" do repouso abaixo do mínimo passa a
  "curto" ou a "repouso reduzido" (por juntar ao pack); deliberações sobre "consecutivos" e as gralhas do BTE da TAP; autorização escrita
  da marca; prova de pertença (2026-11-08 · 2026-11-02/03). **E outra (2026-12-25): como conta a companhia os "2 dias locais duas vezes por
  mês" do ORO.FTL.235(d)** — um repouso comprido conta uma vez ou mais? um repouso que passa de um mês para o outro conta para qual? Com a
  resposta, o "incerto pela conta" passa a "Sim" ou a "Não" (por juntar ao pack).
- **Escala real da TAP** com os códigos (desbloqueia a TAP na importação); **recibos** com dias de baixa e o mês do variável;
  códigos SBY/STBY/MTG/GND da easyJet; lista de distâncias do per diem; documentos reais para as Validades (paradas) (BLOCO 4 · 8).

### 5. Pesquisa — `docs/pesquisa-pendente.md`
- **Feita a 2026-11-11** (ver a entrada "Pesquisa" abaixo). Fica: o tipo matinal/tardio da ANAC e da Austro Control (pedir
  por escrito, ou abrir os sites no navegador) e o certificado da Ryanair em Portugal; **o salário mínimo de 2027 — voltar
  a ver no fim de dezembro**; as duas interpretações que a EASA não esclarece (repartido sem alojamento adequado; "7 dias
  consecutivos").
- (lista antiga) Tipo matinal/tardio em Portugal (ARO.OPS.230); tabela geotime do ROV da TAP; salário mínimo de 2027 (`fontes/pt/rmmg.txt`);
  plataforma europeia de litígios (encerrada em 2025?); interpretações da EASA ainda não conferidas.

### 6. Decisões tuas
- **Negócio:** data de lançamento; CI; marca CrewPact (INPI/EUIPO, App Store Connect, `.pt`/`.eu`); ícone (em pausa até aos
  sindicatos); edições por sindicato (login neutro com "Em parceria com…" recomendado); líquido estimado e comparação com o recibo.
- **Produto:** mês do variável ("Ganhos da escala de novembro" ou modo recibo, A-200); aviso "hora da sincronização" no SNC
  (A-085); radiação e estatísticas (A-268/269/275/276); linha do dia de serviço no pré-report; limites de escala de outros acordos
  além da TAP; passkeys e palavras-passe vazadas; prateleira (relógio solar, reconciliação v1.1, sino fase 3, Radar).

### 7. No fim: versão de teste (dev build) e lojas — `docs/dev-build.md`
- Face ID real, PDF por ficheiro, voo ao vivo nativo, compras (RevenueCat), login Apple e Google, widgets, Live Activities, alarme
  (AlarmKit), hotel pelo Apple Maps, passkeys; Android; iPhone pequeno e grande; beta com 2–3 tripulantes no TestFlight;
  declaração de dados nas lojas; Supabase/Resend pagos e limites (e-mails por hora, DMARC).
---

## 2026-11-16 — Teste das skills novas na Simulação (só revisão, nada mudou no código)

O Nuno instalou três skills e pediu para as testar num ecrã: a **Impeccable** (crítica + auditoria nativa iOS), a **UI/UX Pro
Max** (pesquisa para React Native + a lista para apps nativas) e as **regras da Vercel** (só as que valem numa app). Alvo:
`components/SimulationSheet.js`, com o esboço S1 (`design/simulacao-3.html`) medido no navegador. A Impeccable descarregou o
motor dela (autorizado). Não se guardou o relatório em `.impeccable/` (para não sujar o repo).

**O que valem nesta app:** a Impeccable foi a única que leu o ecrã como um todo (deu os dois achados maiores); a Vercel é
quase toda web, mas apanhou o anúncio ao VoiceOver; a base de dados da UI/UX Pro Max para React Native é genérica (o útil
foi a lista final: toques de 44, contraste dos fios, modo escuro).

**Os achados (candidatos; nada decidido):**
- **O veredicto sai do ecrã enquanto se escrevem as horas** (medido no esboço: o teclado numérico deixa ~406 pt de folha; o
  cartão + a fila do report pedem ~440 pt dentro do limite e ~520 pt fora) — escolha de desenho, 3 esboços.
- **O VoiceOver não ouve o veredicto mudar** (já há precedente: `AccessibilityInfo.announceForAccessibility` no `Toast.js`).
- Toques pequenos: os tipos com 34 pt e o − + com 40 pt, sem `hitSlop` (erro objetivo).
- O + dos setores não faz nada quando a rota manda nos setores (erro objetivo).
- 3 dos 7 tipos ficam fora do ecrã (só Voo, Standby Aeroporto e Standby Casa inteiros; o esboço S1 tinha 4) — escolha.
- O dia só de um em um (sem calendário) — escolha.
- Fechar perde a simulação toda (cada abertura começa limpa) — decisão do Nuno.
- Uma hora trocada que passa da meia-noite vira um serviço de 23 h sem aviso "(+1)" ao lado do campo.
- Menores: o tamanho de letra do sistema bloqueado nos tipos; o dia e os setores não dizem o número ao VoiceOver; o tema
  escuro preso no dia (segue o N3); o fio dos campos a 1,41:1.

**O Nuno escolheu C.** O gancho da Impeccable ficou desligado (`.impeccable/config.json`, `hook.enabled: false` — o detetor só lê
web). **Feito (erros objetivos, sem esboço; 41 suites + guardião + exportação iOS verdes):** os toques de 44 (pílulas e − +, com área
de toque); com a rota escrita o − + sai e fica "pela rota"; o − e o + apagam-se em 1 e 8; o dia e os setores são, para o VoiceOver,
um controlo que se ajusta; **o veredicto anuncia-se ao VoiceOver quando muda** (golden primeiro: `voice` de `simCards`, 7 casos novos
em `test:simsheet`); as pílulas seguem a letra do sistema; a frase do topo em duas linhas. **De caminho:** em inglês a linha do
limite do Início dizia "PSV" — passou a "FDP" (golden novo em `test:homecards`).
**Ver no iPhone:** tocar à volta das pílulas e do − +; escrever uma rota (o − + sai, "pela rota"); 1 e 8 setores; com o VoiceOver
ligado, deslizar para cima e para baixo no dia e nos setores, e escrever as horas até o veredicto mudar (ouve-se uma vez, sem
cortar a escrita); a letra do sistema no máximo (as pílulas crescem, a frase do topo em duas linhas).
**Várias simulações (pergunta do Nuno, 2026-11-16) — a recomendação:** uma lista na mesma folha — o serviço que se escreve é um; "Juntar
outro serviço" fecha-o numa linha curta (o dia, a rota, as horas e o veredicto dele) e abre o seguinte no dia a seguir; cada um conta
com os anteriores como se já estivessem na escala (o repouso entre eles, os limites acumulados); no fim, um só resultado (o pior
veredicto, o repouso entre os simulados, os limites à volta com todos, o dinheiro somado). A lista fica até "Limpar" ou ao fim do
dia (resolve o "Fechar perde tudo"); nada vai para a escala. O motor: golden primeiro e revisão independente no fim. Por decidir:
se "várias" é isto (seguidas, uma troca) ou comparar alternativas (A contra B); e se entra "Folga" nos tipos (dar um dia numa troca).
**O Nuno respondeu:** seguidas, uma troca; e sim à Folga. **Esboço:** `design/simulacao-varias.html` — V1 a lista que cresce (o veredicto
numa barra colada ao teclado) · V2 os dias em separadores (o veredicto pregado em cima) · **V3 a linha do tempo (recomendada):** a
data grande à esquerda, um cartão por dia, o repouso entre os dias; tocar num dia abre a folha dele com o veredicto no topo (fica
sempre por cima do teclado). Medido nos três: com o teclado aberto, o veredicto e o campo que se escreve ficam à vista. Exemplo com
dados de teste; os máximos conferidos (ORO.FTL.205(b) tabela 2: 05:15–05:29 = 12:15); o dinheiro e os limites acumulados são exemplo.
**Um erro meu no esboço, apanhado pelo motor:** o PSV acaba no último calço (ORO.FTL.105(12)), não no fim do serviço — o sábado dá
8 h 35 (margem 3 h 40) e, com o último calço às 18:10, 12 h 55 (escrevi 9 h 05, 3 h 10 e 13 h 25). Corrigido no esboço.
**A V3 no código (o Nuno: "V3"):** `data/simSheet.js` — `simSequence` (cada dia no `simulateDuty` numa escala com os outros dias da
troca lá dentro: a folga tira o dia; o simulado fica no lugar do guardado; um dia por acabar deixa a escala; o registo desses dias
sai; as duas pontas do voo com todos os voos sem pernas no máximo e sem voo; **uma memória das contas por dia e pelos outros dias** —
a do motor guarda o que só depende da escala, e cada dia corre numa escala diferente), `seqCards` (o veredicto, a linha do tempo, o
resultado), `seqDayCards`, `seqMoney`, `nextFreeDate`; `simCards` ganhou o `verdict` (o cartão do veredicto de um dia) e a Folga
(`FOLGA`) entra no `simMissing`. Golden: secções 12–18 de `test:simsheet` (103). Ecrã: `components/SimulationSheet.js` reescrito (a
linha do tempo, a lista guardada até "Limpar" ou ao fim do dia, Desfazer no Limpar e no Tirar) e `components/SimDaySheet.js` novo (a
folha do dia, sobre a `PeleSheet`, com o veredicto pregado em cima). O cartão fino do Início ganhou `a11yPre` (o dia dito primeiro).
**A revisão independente (Opus) achou 8 coisas, todas corrigidas com o golden primeiro:** a reserva passava a "dentro" com um voo
sem pernas ao lado (o `simFlightRange` agora deixa o "sem veredicto"); o mesmo dia duas vezes (pelos Pormenores) verificava-se como
se o outro não existisse (agora diz-se e espera-se que mude; os Pormenores não levam um dia para uma data já na troca); a folga num
dia com dois serviços só tirava o dinheiro do principal; **faltava o "(+1)" no "até às" quando o serviço passa a meia-noite (também
na Simulação de um serviço, desde o S1)**; o repouso entre duas linhas podia vir de um serviço teu que não está na troca (agora só se
diz quando vem da linha de cima); um repouso curto entre dois dias contava como duas falhas; "o repouso entre eles" aparecia sem
nada medido; e, no ecrã, a memória das contas renovava-se depois da conta. Na 2.ª passagem, mais dois: a folga repetida mostrava a chave do texto
em bruto, e o "falta" com dois sábados não dizia qual — corrigidos. Confirmado: a memória entre teclas é segura (150
mudanças ao acaso, com e sem TAP, deram sempre o mesmo que a conta de novo).
**Ver no iPhone (a V3):** a 1.ª abertura (a folha do 1.º dia já aberta); escrever as horas com o teclado aberto — o veredicto do dia
fica sempre à vista e o VoiceOver diz-o quando muda; fechar e ver o cartão na linha do tempo; "＋ Juntar outro dia"; a Folga num dia
com serviço ("No lugar de…") e num dia sem; o repouso entre os dias; o dinheiro da troca; tocar num dia para o mudar; "Tirar este
dia" e "Limpar a simulação" com o Desfazer; fechar a Simulação e voltar (a lista fica); no dia seguinte começa limpa; arrastar a folha
para baixo; a letra do sistema no máximo.

---

## 2026-11-13 — O novo acordo dos pilotos da easyJet: BTE n.º 29 de 2026 (Fable 5.2, sessão própria)

O enunciado combinado de manhã, feito. **Gravado no ramo `calculos-repouso-2` (commit `93aea15`), sem push.**

**A pergunta de "antes de tudo" respondeu-a o próprio PDF:** é o texto publicado — Boletim do Trabalho e Emprego n.º 29, de
8 de agosto de 2026, p. 124–156, "Revisão global"; assinado em Lisboa a 26 de junho de 2026, depositado a 23 de julho
(n.º 182/2026). É só o dos pilotos. Entra em vigor "na data da sua assinatura" e vale até 31 de janeiro de 2029 (Art. 2.º,
n.º 1); as cláusulas "especificamente designadas" valem desde 1 de fevereiro de 2026 (n.º 2, a)).

1. **Fonte.** `fontes/ae-easyjet/easyjet-spac-2026.pdf` (só neste PC; SHA-256 em `fontes/README.md`) e o `.txt` extraído
   como o de 2023. O PDF foi conferido contra o boletim completo do portal oficial do BTE: o texto das p. 124–156 é igual,
   palavra por palavra. As tabelas do Anexo I (BTE 152–155) e o quadro do Art. 61.º (BTE 142) foram lidos na imagem.
2. **Comparação com 2023:** `docs/ae-easyjet-pilotos-2026.md` (vigência, Anexo I, contratos, regras de pagamento, férias,
   a numeração nova, as cláusulas de escala que não são dinheiro, e o que o texto não fecha).
3. **Golden primeiro:** `scripts/ae-easyjet-2026.test.js` (`npm run test:ae-2026`), 244 asserções — cada número com a
   citação literal na página do BTE, e o motor a dá-lo no mês certo (263 depois da revisão). `npm test` passa a 34 suites.
4. **Código — acrescentar, não substituir.** `TABLE_VERSIONS` ganhou dois degraus: 2026-02-01 (salário base, setor nominal e
   prestação de benefícios — o que o Anexo I designa "A partir de 1 de fevereiro de 2026") e 2026-06-26 (o resto: doença a
   80 %, o máximo de DDO/IDO/WFLY (a base a tempo completo), 14-14 a 53 %, 21-7 a 77 %, o contrato 4-4 a 83 %, o máximo do SNC, a
   retenção em percentagem desde maio de 2027, as rubricas novas). As tabelas resolvem ao mês: as regras de 26 de junho
   contam desde julho; de 26 a 30 de junho ficam as antigas (a menos, nunca a mais). O IPC: 2,3 % de fevereiro de 2025 a
   janeiro de 2026; 1 desde fevereiro de 2026 (os valores novos são finais); 2027 e 2028 à espera do INE, sem mínimo nem
   máximo. Vigência até 2029-01-31; o reconhecimento de expiração (`AE_EXPIRY_ACK`) saiu. Férias pela data: 27 / 25 / 23 /
   19 / 14 / 21 e PPY 19 / 21, certos desde 1 de abril de 2027 (antes, o máximo). Os meses até janeiro de 2026 não mudaram: os testes antigos ficam presos
   ao acordo de 2023 (`__pinTablesForTests`), e onde tinham cenários em meses de 2026 os valores foram refeitos à mão, com a
   conta no próprio teste.
5. **Citações:** a Biblioteca ("O teu AE"), a Prova, os rótulos dos Cálculos e a tradução passam à numeração nova (SNC:
   Art. 65.º e Anexo I.11; DDO/IDO/WFLY: Anexo I.12; escritório: Anexo I.13; retenção: Anexo I.14; WFLY: Art. 64.º;
   gravidez: Art. 49.º com o valor no 80.º, n.º 2). O detetor de alterações de escala cita o artigo do acordo em vigor na
   data do serviço (63.º até 25 de junho de 2026, 65.º depois). O link da Biblioteca é o boletim completo no portal do BTE
   (a separata do Diário da República não apareceu na pesquisa).
6. **O que NÃO é do acordo:** o FTL não mudou. As cláusulas de escala mais apertadas do que a lei estão listadas à parte
   (ponto 7 do documento) e não entraram no motor FTL.

**Onde a app passou a ler diferente, por o texto novo decidir:** a retenção deixa de ter intervalo — o texto já não fala
em pagar "proporcionalmente" a quem está a tempo parcial, e diz "calculada sobre a respetiva remuneração base a tempo
completo".

**Onde o texto não fecha e a app diz o que falta:** o SNC de abril a outubro (60 € certos, até 240 €); DDO/IDO/WFLY nos
contratos a tempo parcial (a base do contrato certa, a base a tempo completo como máximo); o IPC de 2027; o ano de férias
em que os dias novos começam (os de 2023 até 31 de março de 2027, os novos como máximo); a data em que o prémio de permanência passa a mensal (não antes de 26 de junho de
2027 — até lá fica no mês do aniversário, com nota desde julho de 2027); o retroativo da retenção de fevereiro de 2026.

**Revisão independente (Opus, no fim):** leu o acordo todo e as imagens das tabelas e refez à mão as contas do golden —
nenhum número errado. Apontou 16 pontos; corrigidos no mesmo dia, com o golden primeiro: a retenção já não se paga a quem
saiu antes de 30 de abril (era assim também na regra de 2023); um contrato 4-4 com datas anteriores ao acordo já não fica a
100 %; DDO/IDO/WFLY e os dias de férias passaram de "o novo" a "certo e máximo", porque o texto tem duas leituras; a regra
de 2023 da retenção cita o artigo certo no PPY 9/12. Os que ficam (rubricas do 4-4, os "(*)" sem nota do Anexo, os
benefícios que as partes podem adiar, a data legal de entrada em vigor, os retroativos de fevereiro a junho) estão na lista
de cima e no ponto 8 do documento. **Não conferido por ninguém:** os artigos 478.º e 519.º do Código do Trabalho (não estão
em `fontes/pt/`); se algum ecrã calcula meses depois da saída da companhia; os ecrãs no iPhone.

**2.ª parte, no mesmo dia (o Nuno: "faz como manda a lei" e "é fazermos"):** as rubricas novas entraram na soma do mês
com o golden primeiro (308 asserções no teste do acordo novo): voo doméstico, turnaround, SOC/EXPD e LTC; o SNC passou a
ler o facto do regime reforçado (falta a pergunta no Perfil); os artigos 478.º e 519.º do Código do Trabalho entraram em
`fontes/pt/` e fecharam a data legal: os dias de férias novos só são possíveis depois da publicação (8 de agosto de 2026),
o dinheiro vale desde as datas do acordo. **Esta 2.ª parte não teve revisão independente.** A separata do Diário da
República continua por encontrar. O Nuno pediu também a análise das 57 imagens de `referencias/Para a app/` e o layout das
páginas que faltam: é design, fica para a sessão seguinte (enunciado no topo).

**Testes:** `npm test` passa (34 suites). Não foram tocados: o FTL, a cabine, a TAP.

---

## 2026-11-12 — A série de assistências num só sítio (Fable 5.2, sessão própria) e a 4.ª revisão independente

O enunciado da entrada de baixo, feito. **Gravado no ramo e passado ao `main` (sem push).** Golden 917 → 1008;
`npm test` verde (33 suites); motor na versão **20**.

**O que mudou**
- **`ftl/standbySeries.js` (novo, puro): a única leitura da assistência antes de um voo.** As entradas do mesmo tipo
  contíguas ou sobrepostas — de qualquer dia, por qualquer ordem, duplicadas, uma dentro da outra — são uma série, do
  início ao MAIOR fim; a série que precede um voo; a relação (durante → chamada certa; do fim até ao repouso mínimo → duas
  leituras; depois → nada); e o 210 de cada entrada (o seu pedaço, até à apresentação se a chamada é certa; a soma dos
  pedaços arredonda-se uma vez). Saíram `foldStandbyIntoFlight`, `takeRun`, `carriedStandbyOf`, `standbyBeforeOf` (PSV) e
  `sbRun`/`sbCont`/`earlierCallOk` (repouso).
- **PSV (`ftl/index.js`, `sbDayPlan`):** a assistência ligada a um voo fica à parte (conta para o 210 no seu dia, fora dos
  blocos de PSV) e o voo leva o tempo de assistência; nenhuma assistência entra num bloco de PSV; um bloco sem voo não é
  PSV; o PSV de um bloco acaba no último voo (ORO.FTL.105(12)); a assistência de antes de um voo reduz o máximo mesmo com
  um escritório antes dela; o registo de um dia passa a depender também dos 2 dias seguintes (a assistência acaba na
  apresentação do voo do dia seguinte).
- **Repouso (`data/today.js`):** a série entra na linha como UMA entrada (no dia em que começa); a leitura "chamado na
  assistência anterior" (`calledInOk`) refeita; o voo durante uma assistência no aeroporto junta-se a ela em qualquer dia
  (salvo se ela vem colada a um serviço de outro dia).

**Os 13 casos da 3.ª revisão** (cada um com teste no golden, bloco "A SÉRIE DE ASSISTÊNCIAS NUM SÓ SÍTIO"):
P1 véspera em duas entradas → máximo 4:00, excede · P2 entrada dentro de outra → 9:00, excede, por qualquer ordem · P3
ver abaixo · P4 sobrepostas → 210 uma vez (90 e 405 por dia local) · P5 voo sem hora de fim → o dia tem registo (135) ·
R1 → curto 7:00 · R2 → incerto · R3 → incerto (o golden mudou de propósito) · R4 → incerto · R5 → curto 10:00 e 11:00 ·
R6 → curto · R7 → curto · R8 → certo acima do teto que a lei dá (ver "As três dúvidas").

**De caminho, o que as provas e a 4.ª revisão puseram à vista e ficou corrigido** (com teste): dois voos seguidos e
assistência no aeroporto depois davam "dentro" com um PSV de 17:30 (o bloco passava as 24 h e lia-se 3:45); voo e
assistência em casa depois, ou escritório e formação seguidos, eram um "PSV" que excedia; a assistência de dois dias
atrás (começa às 23:30 e dura 16 h 45) nem se via; uma assistência de mais de 16 h com um voo a seguir não dava o aviso;
o dia com assistência e voo separados por um repouso guardava o PSV da assistência; a assistência da véspera contava as
horas todas no 210 mesmo acabando na apresentação; a assistência no aeroporto que passa a meia-noite com o voo durante
ela dava "curto, −2:00"; duas assistências em casa no mesmo dia com tempo livre e o voo durante a 2.ª davam "certo".

**4.ª revisão independente** (dois revisores Opus, só com o código, o diff e `fontes/`; geradores próprios).
- *Confirmaram:* várias entradas = entrada única em cerca de 12 300 escalas (PSV, voo sozinho, 210 por dia local) e
  12 664 (repouso, quatro vistas), 0 diferenças; o PSV contra o oráculo deles em 21 700 casos, 0 erros (o código anterior
  tinha 103 a 125 "dentro" falsos em cada 3 000); o 210 em 6 000 casos, 0 erros (antes: 1 298 em 3 000); dias sem
  assistência iguais ao commit anterior, salvo os blocos sem voo; o repouso sem assistência em casa: 14 223 serviços, 0
  diferenças; R7 coerente; 2 700 escalas estragadas, 0 exceções; nenhuma regra decidida contraria os textos.
- *Erros meus desta sessão que apanharam — corrigidos:* (1) uma entrada de assistência duplicada sem hora de fim tirava a
  redução ("dentro"); (2) a assistência dentro da janela de um PSV de vários serviços contava duas vezes no 210; (3) o voo
  à hora exata do início da assistência contava-a toda; (4) **um "certo" falso**: voo até às 19:30, assistência no
  aeroporto às 20:00 e chamada às 02:00 → agora curto (0:30 de 18:00); (5) a leitura "chamado na 1.ª assistência" aceitava
  como repouso um tempo com outra assistência inteira lá dentro → agora só a assistência DURANTE a qual o voo se apresenta
  fica de fora (é o caso do R3).
- *Antigos que apanharam — corrigidos:* o PSV prolongado por um serviço em terra depois do último voo; o repouso negativo
  com um voo sem apresentação antes de duas assistências; o "incerto" num dia sem voo.
- *Ficam na lista* (topo, grupo 0): os que já eram assim e pedem mais do que um remendo.
- **As correções desta lista não foram revistas por ninguém.**

**As três dúvidas, fechadas pela lei** (o Nuno, 2026-11-12: "quero que seja seguido como a lei diz; a lei é que está
certa"). Devolvi-as como perguntas e não devia: nenhuma era uma escolha — a lei decidia as três. **Mudaram 5 goldens além
do R3**, todos de propósito e antes do código:
1. **P3 — a declarada à mão que não bate com a da escala.** A lei pede um facto — o tempo de assistência até à
   apresentação (CS FTL.1.225(b)(7)) — e há duas fontes que não batem. Nenhum texto diz qual vale: a app não escolhe, dá
   as duas pontas e o motivo (`standbyDeclared`: "as horas que indicaste não batem com a assistência da escala — corrige a
   que estiver errada"). A menos de 1 h de diferença vale a declarada (o formulário é em horas inteiras); de outro tipo é
   outra assistência e as duas contam. *2 goldens:* 7 h declaradas contra 11 h na escala davam "máximo 10:00"; dão "6:00 a
   10:00" (excede nas duas; o 210 continua 765, com 825 no possível).
2. **Duas assistências em casa no MESMO dia com tempo livre e o voo durante a 2.ª** (04–08, 1 h, 09–12, voo às 11:00). A
   lei não tem "o mesmo dia": a assistência "is followed by a rest period in accordance with ORO.FTL.235" (CS
   FTL.1.225(b)(4)) e acaba na apresentação ((b)(5)). Chamado na 2.ª, a 1.ª não foi seguida de um repouso; chamado na 1.ª,
   conta desde o início dela (no máximo 16 h, (b)(1)). "Certo" não sai de nenhuma leitura → incerto, ou curto se as duas
   falham. *1 golden* ("certo" → "incerto").
3. **R8 — o serviço sem hora de fim.** A lei dá um teto: o período de serviço começa na apresentação e acaba quando o
   tripulante fica livre de todos os serviços (ORO.FTL.105(11)) — não pode ser mais longo do que o tempo da apresentação
   dele ao fim do último serviço antes do repouso. O mínimo a seguir é esse período ou o piso (ORO.FTL.235(a)(1); no máximo
   as 14 h da CS FTL.1.235(b)(3)(ii) e da CS FTL.1.205(c)(6)), mais 4 h de um prolongamento (ORO.FTL.205(d)(1)) e o
   aumento depois de um repouso talvez reduzido antes dele (CS FTL.1.235(c)(3)). Um repouso acima disso chega em qualquer
   leitura → "certo"; abaixo, "incerto" com as duas pontas (antes: "incerto, sem teto", sempre). Um repouso conhecido pelo
   caminho (44 h entre duas assistências) também cobre. *2 goldens:* "60 h livres depois da assistência: incerto" → certo
   (teto 35:00); "Repouso até: 12:00 ou mais, sem teto" → "12:00 a 35:00". **Sem revisão independente.**

**5.ª passagem independente** (um revisor Opus, só sobre as dez correções feitas depois da 4.ª e o teto do R8; cerca
de 80 cenários dele e as provas, todas com 0 diferenças). No teto do serviço sem hora de fim não encontrou nenhum "certo"
abaixo de uma leitura da lei. **Apanhou e ficou corrigido** (com teste): (1) *erro meu* — o desconto da assistência dentro
de um PSV de vários serviços tirava-a também do 210 certo quando o bloco tem duas leituras (5:30 em vez de 15:30): agora
só sai do possível; (2) *erro meu* — um voo sem apresentação antes de duas assistências dava "curto" onde o mesmo voo
conhecido dá "incerto"; (3) *antigo* — um serviço com apresentação e sem hora de fim antes de um voo do mesmo dia saía
das contas e o PSV ficava "dentro": agora "incerto", com o motivo novo `noEndBefore`; (4) *antigo, "certo" falso* — um
escritório colado depois de um voo prolongado apagava as 4 h do prolongamento (e os pisos de 14 h): agora valem com o
voo em qualquer sítio do bloco (ORO.FTL.205(d)(1)); (5) *antigo, "certo" falso* — o repouso DEPOIS de um PSV que veio a
seguir a um serviço sem hora de fim: o de antes pode ter sido reduzido (CS FTL.1.235(c)(3)) → incerto até ao teto.
Ficaram na lista do topo os que pedem mais do que um remendo.

**Três pontos da lista, corrigidos a pedido do Nuno ("vamos corrigir isto")** — com teste, sem revisão independente:
1. **O intervalo do repartido passado em assistência.** O intervalo é tempo "free of all tasks" (ORO.FTL.105(6)); em
   assistência o tripulante tem de estar disponível (105(25)). Conta só o maior troço LIVRE de assistência: voo 06–08,
   assistência 09–17 e voo chamado às 16:00 → sem prolongamento, 14:00 contra 11:00, excede (era "dentro", máximo 15:45).
   Um golden de hoje acompanhou: escritório | assistência | voo tinha o possível em 17:00, fica em 13:00.
2. **A assistência no aeroporto e o voo do dia seguinte, à hora do fim ou antes de passar o repouso mínimo.** A lei tem
   "if not leading to the assignment of an FDP … followed by a rest period" (CS FTL.1.225(a)(1)) e "if an assigned FDP
   starts during airport standby" ((a)(2)); sem alojamento, o PSV conta desde a apresentação no aeroporto (ORO.FTL.225(d)).
   A escala não diz se o voo foi atribuído durante ela → as duas leituras, "incerto", como a de casa e como o PSV já fazia
   (era "curto, 0:00"). No mesmo dia fica como estava; colada a um serviço da véspera continua "curto". O golden do R5 com
   serviço no aeroporto passou de "curto" a "incerto" (os mesmos 11 h desde as 20:00). O "Repouso até" depois de uma
   assistência destas passou a ver as leituras de uma bifurcação anterior (uma 3.ª linha; 1 caso na prova).
3. **O Detalhe do voo com um serviço sem hora de fim antes dele:** fica "incerto" com o mesmo motivo do dia (`noEndBefore`).

**Provas no fim** (`scripts/provas/`, README atualizado; a nova é `uma-entrada.js`): uma entrada contra a mesma partida
2 966 escalas, 0 diferenças; a regra da assistência 10 158 casos, 0, e o voo sozinho igual ao dia; vistas 18 327, 0;
"Repouso até" 36 330, 0; mais repouso nunca piora: as mesmas classes de antes (394 casos; eram 388); o repouso contra `3c217a5` sem assistência
em casa: só os 33 "curto" falsos de sempre; contra o commit anterior sem assistência em casa: 0 diferenças.

## 2026-11-12 (noite) — 3.ª revisão independente e o enunciado da sessão seguinte (nada mudou no código)

Dois revisores Opus sobre o commit `4966a6b`, só com o código e `fontes/`. Reproduzi os achados principais de cada um.
**Decisão do Nuno: não remendar mais nesta sessão; a correção faz-se numa sessão nova, de uma vez.**

**O que confirmaram estar certo**
- PSV: a série no mesmo dia em 2, 3 e 4 entradas igual à entrada única, no dia e no voo sozinho; a assistência partida à
  meia-noite com UMA entrada na véspera; a janela da noite pela hora a que a série começou; `sbOver` só com a chamada
  certa; o registo recalcula e é idempotente; 0 diferenças nos dias sem assistência ou com uma só (814 dias).
- Repouso: uma entrada contra a mesma partida (meia-noite, a meio, sobreposta, três pedaços), 0 diferenças em cerca de
  3 600 comparações fora das classes abaixo; `earlierCallOk` contra o oráculo deles em cerca de 3 000 casos, salvo os
  achados 3 e 6; a assistência colada, de um dia para o outro, sempre "curto" e nunca negativo; "Repouso até" contra
  "Tenho descanso?" em cerca de 7 000 testes; vistas coerentes; sem assistência em casa só muda o `noEnd`; sem exceções.

**O que fica errado — PSV (`ftl/index.js`)**
- P1 · Duas ou mais entradas de assistência NA VÉSPERA (14–21 + 21–04) e voo às 03:00: máximo 11:00, "dentro"; a entrada
  única dá 4:00, excede. `carriedStandbyOf` só vê a última entrada da véspera (já era assim). A janela da noite usa a
  hora dessa última entrada.
- P2 · Uma entrada dentro de outra, ou com o mesmo início (aeroporto 06–14 + 07–08, voo 13:00): máximo 13:00, "dentro";
  só a 06–14 dá 9:00, excede. O resultado muda com a ordem das entradas. Mede-se tudo pela última entrada por
  apresentação; o fim máximo da série não entra (regressão de veredicto: antes dava "excede" com um PSV mal contado).
- P3 · Assistência de 12 h na escala e 2 h declaradas à mão no voo: máximo 11:00, "dentro"; a da escala sai sem se
  conferirem horas, tipo nem véspera (novo; "vale a declarada" foi decisão, mas quando as duas não batem devia ser
  incerto). Também tira do 210 uma assistência da escala que é OUTRA (casa 06–08, voo 14:00 declarado de aeroporto).
- P4 · Entradas sobrepostas contam a dobrar no 210 (véspera 18–01 + hoje 00–06). P5 · Voo sem hora de fim depois de uma
  série: o dia inteiro fica sem registo.

**O que fica errado — repouso (`data/today.js`)**
- R1 · Assistência da noite partida à meia-noite (17–00 | 00–02) com OUTRA assistência na manhã seguinte (09–13) e voo às
  10:00: "certo" (30:30); numa entrada (17–02) dá "curto" (7:00), que é o que a lei dá. O pedaço de depois da meia-noite
  junta-se à assistência da manhã pela regra do mesmo dia.
- R2 · Duas assistências que começam no mesmo dia com tempo livre (20–21 e 22–06) e voo às 02:00 do dia seguinte:
  "curto" (1:00); chamado na 1.ª são 6 h de assistência e 33 h de repouso antes → devia ser incerto. `glued` trata a
  assistência anterior como um serviço verdadeiro.
- R3 · O teto das 16 h de `earlierCallOk` não vê o repouso mínimo antes da apresentação (GM1 CS FTL.1.225 (b)): 06–14,
  11 h livres, 01–08 e voo às 07:00 dá "curto" — e há um golden a exigir isso; chamado na 1.ª houve 17 h livres antes
  da apresentação, a assistência conta só 8 h → devia ser incerto. **O golden "assistência, 11 h livres, assistência e
  voo durante ela (25 h desde a 1.ª): curto" está a fixar um erro.**
- R4 · A conta dos 2 repousos reduzidos (`reducedSinceRecovery`) não usa o `strict`: o 3.º repouso de 12:30 depois de
  "escritório + voo" dá "curto"; devia ser incerto (já era assim em `b6f6fa8`).
- R5 · O repouso mede-se do fim do serviço que COMEÇOU por último, não do que acabou por último: chamada antes da
  meia-noite e pedaço de depois (20–00 + voo 23:00 | 00–02 + voo 15:00) dá "certo" 13:00 (uma entrada: "curto" 10:00);
  uma entrada duplicada dentro de outra (08–20 + 09–10) dá "certo" onde era "curto" (já era assim).
- R6 · `earlierCallOk` ignora a série colada a um voo: voo até 10:30 + assistência 12–16 | assistência 00–08 + voo 02:00
  dá "incerto"; não houve repouso nenhum → curto. R7 · O `strict` trata voo→escritório como repartido possível (não é:
  o escritório vem depois do último setor) → "incerto" onde é "curto". R8 · O `noEnd` ignora um repouso conhecido de 44 h
  depois do serviço sem fim → "incerto" a mais.

**ENUNCIADO DA SESSÃO SEGUINTE (Fable 5.2, Alto, sessão própria)**
- **O problema:** "a assistência antes de um voo" calcula-se em três sítios com regras diferentes —
  `foldStandbyIntoFlight`/`takeRun` (PSV, mesmo dia), `carriedStandbyOf` (PSV, véspera) e `buildLine` com
  `sbRun`/`glued`/`callFork` (repouso). Cada remendo num sítio desalinhou os outros (três rondas).
- **O que se quer:** UMA função pura, em `ftl/`, que dada a escala e um voo devolve a assistência que o precede como um
  intervalo — início, fim (o MAIOR fim das entradas), tipo, que entradas a compõem, e em que dias caem — juntando entradas
  do mesmo tipo contíguas ou sobrepostas, de qualquer dia, em qualquer ordem. O PSV e o repouso passam a ler essa função e
  mais nenhuma regra própria. Entradas duplicadas ou aninhadas, uma em cada dia, várias na véspera: o mesmo resultado que
  a entrada única (é o teste a escrever primeiro, em grelha).
- **As regras já decididas (não reabrir):** só o voo que se apresenta DURANTE a assistência é chamada de certeza; à hora
  do fim ou depois, e antes de um repouso mínimo, há as duas leituras (PSV: garantido reduzido, possível inteiro;
  repouso: incerto, `standbyCall`); acima das 16 h com a apresentação depois do fim: "Não" com o motivo `standbyOver16`
  (corrigir pelo R3: se houve um repouso mínimo antes da apresentação, esse tempo não é assistência); a chamada certa
  acima das 16 h marca-se no PSV (`sbOver`); a assistência no aeroporto acaba no fim do período notificado; a declarada à
  mão manda (P3: decidir o que fazer quando contradiz a escala — proposta: incerto); assistências com tempo livre entre
  elas não são uma série: são leituras (chamado numa ou noutra).
- **O que tem de continuar a passar:** `npm test` (golden 917), salvo o golden do R3, que muda de propósito; os cenários
  P1–P5 e R1–R8 de cima entram como testes ANTES do código.
- **As provas a repetir:** uma entrada contra a mesma partida (o PSV, o 210 somado pelos dias, o repouso e o "Repouso
  até"); as vistas iguais; o voo sozinho igual ao registo do dia; mais repouso nunca piora; contra `3c217a5` sem
  assistência em casa. Os scripts destas provas estão em `scripts/provas/` (ver o README de lá); falta um para "uma
  entrada contra a mesma partida", que os revisores fizeram e não ficou guardado.
- **No fim:** revisão independente (dois revisores Opus, repouso e PSV), e só depois o `main`.

## 2026-11-12 (noite) — Voo sem hora de fim, iPhone e 2.ª revisão independente (Fable 5.2, a mesma sessão)

O Nuno: "vamos fazer esses 3 passos" (ver no iPhone; revisão independente das correções que não a tinham tido; o voo sem
hora de fim). Testes primeiro em tudo. Golden 889 → 917.

**1 · Um serviço sem hora de fim antes de uma assistência ou de um serviço em terra** (`data/today.js`, `openIso`, motivo
`noEnd`). Voo sem hora de fim, assistência em casa (ou escritório), 12 h, voo: era "certo" pelo piso; agora "Incerto —
falta a hora de fim do serviço de DD/MM", sem teto (o mínimo pode medir-se por esse serviço e não se sabe quanto durou).
Abaixo do piso continua "Não". Texto novo no Início, no cartão do repouso e na Simulação.

**2 · iPhone** (conta de teste, calendário sintético). Os cálculos bateram em tudo o que se viu: o Detalhe do voo depois
de uma assistência mostra "Incerto", máximo 07:30–11:30 e "Calços até às (garantido) 23:30"; a importação mostra "⚠
repouso antes 9:30 de 12:00" no caso das 16 h; o alerta de SNC com o texto longo cabe. O que falhou foi a apresentação:
nove acertos de ecrã e de importação, no grupo 2. Não se viu: o texto do voo sem hora de fim; o voo durante a assistência
com um só máximo reduzido; o "Tenho descanso? Incerto" (o Início 3.0 não tem cartão para ele).

**3 · 2.ª revisão independente** (dois revisores Opus, só com o código e `fontes/`; reproduzi cada achado). Confirmaram:
as vistas do repouso iguais (4 693 pares, 0 diferenças); "Repouso até" contra "Tenho descanso?" (4 511 dias, 0 erros);
sem assistência em casa, só mudam os casos esperados (cerca de 150 000 comparações); o PSV com a assistência antes do voo
conferido à mão, mesmo dia contra véspera (3 360 pares) e zero diferenças face ao commit anterior nos dias sem assistência
antes de um voo (cerca de 5 200 dias). **Erros corrigidos:**
- **PSV — a assistência em várias entradas.** Duas assistências seguidas antes de um voo (07–11 e 11–17, voo às 16:00)
  davam um PSV de 19:00 contado desde a 1.ª (erro meu da 1.ª revisão); uma assistência partida à meia-noite pelo
  calendário (18–00 e 00–06, voo às 05:00) perdia a parte da véspera e dava "dentro" (já era assim). Agora as contíguas
  contam como uma: 10:00 contra 8:30, e máximo 7:00 — excede, como a entrada única.
- **PSV — a assistência da escala e a mesma declarada à mão no voo** davam um PSV de 21:30 e o 210 a dobrar. Vale a
  declarada, uma vez.
- **PSV — o registo dos dias** não recalculava quando a assistência da véspera entrava como 2.º serviço desse dia.
- **PSV — uma assistência de mais de 16 h com a chamada durante ela** não era assinalada em lado nenhum; o dia passa a
  marcar "assistência acima de 16 h" (CS FTL.1.225(b)(1)).
- **Repouso — só as assistências contíguas são uma série.** Com tempo livre entre duas (erro meu da 1.ª revisão: juntava
  tudo o que tivesse menos de 12 h pelo meio) há duas leituras — chamado na 1.ª, ou na 2.ª depois de um "repouso" que pode
  não chegar: 11 h livres e 25 h desde a 1.ª → "Não" (era "Sim"); 10 h livres e 16 h desde a 1.ª → "Incerto" (era "Sim").
- **Repouso — a assistência 10 h depois de um serviço e a chamada no dia seguinte:** "Sim" (erro meu); agora "Não" (ou
  as 10 h são um repouso curto, ou é um PSV só de 21 h).
- **Repouso — "só podia ser um repouso reduzido"** exige agora que o bloco seguinte não possa ser um repartido (a
  correção do "curto" falso tinha criado outro "curto" falso, 3 a 6 casos em 1 500 escalas).
- **"Repouso até" depois de uma chamada** contava do fim da assistência que estava na escala; conta do fim do voo.
**A versão do motor sobe para 19.**

**Provas no fim:** `npm test` verde (33 suites; golden 917, cartões 251); exportação iOS sem erros; todos os cenários das
duas revisões com o resultado que a lei dá; a regra da assistência 10 158 combinações, 0 diferenças, e o voo sozinho igual
ao registo do dia; vistas 37 050 comparações, 1 diferença (a de sempre); "Repouso até" 32 824, 0; mais repouso nunca piora:
as mesmas classes; contra o commit `3c217a5` sem assistência em casa: só o "curto" falso corrigido (33 e 35 casos).

**O padrão destas duas noites, para não o esconder:** cada ronda de correções minhas no caso "assistência antes de um voo"
abriu falhas novas que só a revisão seguinte apanhou. As correções desta 2.ª revisão não foram revistas.

## 2026-11-12 — Revisão independente das correções de hoje (dois revisores Opus) e o que se corrigiu

O Nuno: "revisão independente nas correções de hoje". Dois revisores em paralelo, cada um só com o código, o diff e
`fontes/` (sem esta lista nem as minhas conclusões): um para o repouso (`data/today.js`), outro para o PSV
(`ftl/index.js`). Correram cenários próprios e compararam com o último commit. Reproduzi cada achado antes de mexer.

**O que confirmaram estar certo:** sem assistência em casa antes de um voo, o repouso e o PSV dão exatamente o mesmo que o
último commit (repouso: 996 escalas aleatórias em quatro conjuntos, 0 diferenças; PSV: 2 669 dias e 2 652 voos sozinhos,
0 diferenças); a regra "durante a assistência → chamada; do fim até ao repouso mínimo → duas leituras; depois → nada"
contra a leitura deles da CS FTL.1.225 em cerca de 5 400 cenários; o voo sozinho igual ao registo do dia; o registo dos
dias recalcula quando a assistência da véspera entra ou sai e não entra em ciclo; nenhuma exceção com dados incompletos.

**Erros que eu tinha introduzido hoje — corrigidos (teste primeiro; bloco "REVISÃO INDEPENDENTE DAS CORREÇÕES" no golden,
golden 867 → 886):**
1. **PSV — a regra dos serviços sobrepostos apanhava qualquer par.** Um dia com assistência e formação sobrepostas, sem
   voo, passava a "excede"; um voo encaixado noutro ficava "dentro"; três voos davam um PSV de 0:07. Agora só vale para
   uma assistência seguida de um voo; o resto fica como era.
2. **PSV — voo, assistência e outro voo no mesmo dia, com 8 h 30 entre os voos:** tinha passado de "excede" a "incerto".
   Menos de 10 h não é repouso em nenhuma leitura: um PSV só de 18:00, excede. (Na leitura "sem chamada" a assistência
   deixa de partir o dia em dois.)
3. **Repouso — duas assistências seguidas** (ou uma partida em duas entradas, como o calendário faz à meia-noite) e um
   voo: "curto" onde era "certo". Agora são uma série: o repouso de antes do voo é o de antes da 1.ª.
4. **Repouso — uma assistência entre um escritório e um voo do mesmo dia:** "curto" onde era "certo". Agora "incerto"
   (com chamada é como se a assistência não estivesse lá; sem chamada é curto). De um dia para o outro, a assistência
   colada a um serviço continua "curto".
5. **"Repouso até" e mínimo a seguir:** com a assistência escolhida, misturava o repouso depois dela com o do voo seguinte
   ("12:00 a 16:00" onde o voo pedia 16:00 a 18:00). Agora cada um mede o seu, e o "Repouso até" conta do fim do bloco.

**Outros achados corrigidos:**
6. **PSV — a assistência da véspera acima das 16 h** dava "dentro" (eu tirava a leitura da chamada); no mesmo dia dava
   "incerto". Agora "incerto" nos dois.
7. **PSV — assistência no aeroporto com o voo depois do fim:** contava 9 h de assistência; ela acaba no fim do período
   notificado (ORO.FTL.225(b)): 6 h → máximo 10:00 a 12:00, dentro (era "incerto"; no último commit, "excede").
8. **"18 h acordado" como erro na Simulação e na importação:** passou a aparecer para as assistências da escala. A app
   não sabe a que horas o tripulante acordou: o aviso fica só para a assistência declarada à mão.
9. **Repouso — um serviço sem apresentação antes da assistência** tirava a leitura da chamada ("curto"; já era assim de
   um dia para o outro). Agora "incerto". Uma expectativa antiga (E3) mudou de propósito.
10. **Repouso — duas bifurcações seguidas:** a leitura "sem chamada na 1.ª, chamada na 2.ª" não se via ("curto"; já era
    assim). Agora "incerto".
11. Na noite da mudança de hora a assistência do mesmo dia conta-se pelo tempo real, como a da véspera.
**A versão do motor sobe para 18.**

**As 16 h no repouso — decidido com o Nuno ("o que diz a lei nesses casos?" → "concordo").** Assistência 14:00–22:00 e
voo às 07:00 (9 h depois do fim, 17 h depois do início). A lei não diz "o repouso é curto": diz que a sequência não é
permitida, por uma de duas regras. Sem chamada, a assistência é seguida de um repouso do 235 (CS FTL.1.225(b)(4)) e 9 h
não chegam. Com chamada não é preciso repouso, mas esse tempo conta como assistência (GM1 CS FTL.1.225 (b)) e ela passa
das 16 h ((b)(1)). O veredicto continua "Não", agora com o motivo certo (`standbyOver16`, `data/today.js` `over16`): no
Início e na Simulação o texto diz as duas hipóteses e que em qualquer delas está fora. Teste primeiro (golden 886 → 889).
Só texto e motivo: nenhum veredicto mudou.

**O que NÃO mudei:** os menores do ponto 5 do grupo 0.

**Provas depois das correções:** `npm test` verde (33 suites; golden 889, cartões 251); exportação iOS sem erros; os cenários dos dois revisores,
todos com o resultado que a lei dá; a regra da assistência 10 158 combinações, 0 diferenças; o voo sozinho contra o
registo do dia 10 158, 0 diferenças; repouso contra o último commit sem assistência em casa: só mudam os casos do "curto"
falso da manhã (o escritório seguido de voo já não é um repartido certo) e a consequência deles; vistas 36 859
comparações, 1 diferença (a de sempre); "Repouso até" 32 824, 0 diferenças; mais repouso nunca piora: as mesmas classes.

**Estas últimas correções não tiveram, elas próprias, revisão independente.** Nada visto no iPhone.

## 2026-11-12 — Uma companhia de cada vez (decisão do Nuno)

A pergunta dele: "quantas companhias temos?" A resposta, pelo código: a funcionar de ponta a ponta, uma — a easyJet
(limites de fadiga, dinheiro de pilotos e cabine, importação da escala), e só experimentada com a conta de teste. A TAP
tem o dinheiro e os limites do acordo modelados, mas não importa a escala (faltam os códigos); a Ryanair tem acordo
publicado e não modelado; Hi Fly, Jet2, Volotea e Wizz só têm os limites da lei europeia. A importação só conhece os
códigos da easyJet e usa-os por omissão para qualquer companhia.

**Decidido:** "vamos fazer só para a easyJet… uma de cada vez… mete em breve, porque vou fazer mais tarde… quando tiver
tudo pronto, as companhias todas é que lanço para o mercado."
- A easyJet primeiro, até ficar pronta; depois a seguinte, uma a uma.
- Na app as outras ficam "em breve": visíveis, sem acesso. Feito a 2026-12-23 (`ROSTER_READY`).
- O lançamento só com todas prontas. Enquanto isso, o "em breve" serve os testes (a versão de teste com 2 ou 3
  tripulantes): quem não é da easyJet percebe que ainda não é para ele.
- Nada do que está feito para a TAP se apaga.
- Consequência para a lista: a lei portuguesa (DL 25/2022), os limites e a importação da TAP e a reserva ficam para a vez
  de cada companhia. A conversa com os sindicatos (SPAC e SNPVAC também representam a TAP) faz-se sabendo isto.

## 2026-11-12 — Como diz a lei: a assistência a acabar à hora do voo, e o Detalhe (Fable 5.2, a mesma sessão; por gravar)

O Nuno, sobre a minha escolha de ler como chamada certa a assistência que acaba na escala no minuto da apresentação: "tem
que ser como diz a lei". E sobre o Detalhe do voo, que calculava o voo sozinho: "corrige isto". Testes primeiro (golden
858 → 867; 4 expectativas mudadas de propósito). Nada visto no iPhone.

**1 · Só a apresentação DURANTE a assistência é uma chamada de certeza.** A lei dispensa o repouso entre a assistência e o
voo, e reduz o máximo do PSV, quando o voo foi atribuído durante a assistência (CS FTL.1.225(b)(5) e (7); FAQ 47642). A
escala não diz quando foi atribuído. Com a apresentação dentro do período de assistência só há uma leitura; com a
apresentação à hora em que ela acaba, ou depois, há duas — e a app não escolhe:
- **o repouso** (`data/today.js`): a assistência a acabar às 12:00 e a apresentação às 12:00 → "Incerto · 0:00 (mín
  12:00)", chamada ou repouso curto (a minha versão de há pouco dizia "Sim");
- **o PSV** (`ftl/index.js`, `computeDuty`, `foldStandbyIntoFlight`, `carriedStandbyOf`): abaixo das 10 h entre o fim da
  assistência e a apresentação o motor lia sempre uma chamada e reduzia o máximo de certeza. Agora o garantido é o máximo
  reduzido e o possível o inteiro: assistência 07:00–18:00, apresentação às 18:00, PSV de 10:30 → máximo entre 6:00 e
  11:00, **incerto** (antes: "excede"), com o que falta: "se o voo te foi atribuído durante a assistência… se já estava na
  escala, não reduz — mas então o repouso antes do voo é curto" (dúvida nova `standbyCall`, `data/ftlUnknowns.js`). Dentro
  do garantido continua "dentro"; acima do possível continua "excede". O ORO.FTL.210 fica entre as duas contas. Vale igual
  para a assistência da véspera. **Mudança de número. A versão do motor sobe para 17.**
Expectativas mudadas: A-167 (o possível passa de 12:15 a 12:45), A-234 na importação (HSBY até às 11:00 e apresentação às
11:00: veredicto "incerto", antes "ok"), e duas desta sessão.

**2 · O Detalhe do voo, o pós-voo do Início, o registo 245 e a importação veem a assistência de antes do voo**
(`ftlForDuty` → `standbyBeforeOf`). Quem calcula o voo sozinho, com a escala à mão, procura a assistência do mesmo dia ou
da véspera com a mesma regra do registo do dia. Assistência 07:00–19:00 e apresentação às 18:00: o Detalhe mostrava máximo
11:00, "dentro"; agora 6:00, excede — o mesmo que "Dentro dos limites?". A assistência declarada à mão no voo (Completar →
"Assistência antes do voo") manda sobre a da escala.

**Provas:** `npm test` verde (33 suites; golden 867, cartões 251). A regra (durante → certa; do fim até ao repouso mínimo
→ duas leituras; depois → nada) contra a assistência declarada à mão e contra o voo sem assistência: 9 666 combinações, no
mesmo dia e de um dia para o outro, 0 diferenças. O voo sozinho contra o registo do dia: 9 486 combinações, 0 diferenças.
Vistas do repouso 37 050 comparações, 1 diferença (a de sempre); "Repouso até" 32 967, 0 diferenças; mais repouso nunca
piora: as mesmas três classes.

**Sem revisão independente.**

## 2026-11-12 — A lei não olha para a data: assistência em casa logo antes de um voo (Fable 5.2, a mesma sessão; por gravar)

O Nuno: "sim, avança" (os pontos 1 e 2 da verificação, juntos). Testes primeiro (bloco "A ASSISTÊNCIA EM CASA LOGO ANTES
DE UM VOO" no golden, 30 casos; 3 expectativas antigas mudadas de propósito; golden 828 → 858). Nada visto no iPhone.

(**Corrigido na entrada de cima:** abaixo das 10 h depois do FIM da assistência o máximo já não se reduz de certeza —
fica entre o reduzido e o inteiro, incerto. Só a apresentação durante a assistência reduz de certeza.)

**1 · O PSV com a assistência da véspera** (`ftl/index.js`, `carriedStandbyOf`). O motor do dia passa a ver a assistência
que foi o último serviço da véspera (em casa, ou no aeroporto com alojamento) quando o 1.º voo de hoje se apresenta antes
de passar um repouso mínimo desde o fim dela:
- apresentação durante a assistência, ou menos de 10 h depois do fim → a assistência vai até à apresentação e reduz o
  máximo (CS FTL.1.225(b)(5) e (7)), como já acontecia no mesmo dia. Assistência 14:00–02:00, apresentação à 01:00, PSV
  de 10:30: era máximo 11:00, "dentro"; agora máximo 6:00, excede. **Mudança de número;**
- 10 h ou mais, mas menos do que as 12 h (10 h fora da base) → as duas leituras, PSV incerto ("falta saber se houve um
  repouso mínimo"), como no mesmo dia;
- mais de 16 h do início da assistência à apresentação, com a apresentação depois do fim dela → não pode ter sido uma
  chamada: o PSV não muda, e o que falha é o repouso;
- ORO.FTL.210: hoje só conta 25 % do tempo que vai do fim da assistência à apresentação (a véspera já contou o resto);
- o registo de cada dia guarda sempre a assinatura dos seis dias antes: se a assistência da véspera entrar na escala
  depois, o dia do voo recalcula-se. **A versão do motor sobe para 16.**
Prova: a assistência da véspera contra a mesma assistência declarada à mão no voo, 5 538 combinações de horas, 0 diferenças.

**2 · O repouso: chamada ou repouso curto, no mesmo dia como no dia seguinte** (`data/today.js`). Com menos do que o
repouso mínimo entre o fim de uma assistência em casa e um PSV, a app não sabe se o voo foi atribuído durante a
assistência (a apresentação pode ser depois do fim dela — EASA, FAQ 47642 — e não há repouso entre os dois) ou se já estava
na escala (repouso curto). O repouso passa a ter duas linhas do tempo, com chamada e sem chamada (`buildLine`, `svcs.alt`),
e o veredicto só é certo quando as duas concordam (`pairBoth`):
- **no mesmo dia: "Incerto" (antes: "Sim")**, com o texto que já existia para o dia seguinte. Assistência 06:00–12:00 e
  voo às 16:00 → "Incerto · 4:00 (mín 12:00)". **Mudança de número;**
- curto nas duas leituras continua "Não": mais de 16 h do início da assistência à apresentação; o repouso antes da
  assistência também curto; a assistência colada a outro serviço (menos de 10 h depois dele);
- o voo apresenta-se durante a assistência → chamada de certeza, em qualquer dia: mede-se o repouso de antes da
  assistência. De um dia para o outro o Início mostrava "Incerto · −1:00"; agora "Sim". (Nesta entrada lia-se também
  como chamada certa a assistência que acaba no minuto da apresentação: era uma escolha minha, retirada na entrada de
  cima — fica "incerto".);
- a leitura da chamada chega ao repouso SEGUINTE: se o repouso de antes da assistência foi, talvez, um repouso reduzido,
  o que vem depois do voo fica "incerto entre 12:00 e 12:30" (antes, de um dia para o outro: "certo"); o mesmo no "+2 h ou
  +4 h" do prolongamento e no "Repouso até";
- as três vistas passam pela mesma conta (`pairOne`), em vez de cada uma repetir a sua.
Expectativas antigas mudadas: "prolongado, 16 h, assistência + prolongado" (lia-se sempre como chamada; agora incerto) e o
caso do "curto" falso de cima (o voo depois da assistência é agora a própria bifurcação).

**Provas:** `npm test` verde (33 suites; golden 858, cartões 251); exportação iOS sem erros. Vistas: 37 050 comparações,
1 diferença (a mesma de antes: serviço sem fim seguido de serviço sem apresentação). "Repouso até" contra "Tenho
descanso?": 32 967 comparações, 0 diferenças. Mais repouso nunca piora: 177 760 veredictos, 384 retrocessos — com uma
assistência em casa antes do voo só fica a regra das 16 h (120); os outros (264) são de voos, escritório, formação e
assistência no aeroporto no mesmo dia, que não mudaram (ponto 5 do grupo 0).

**Sem revisão independente.** O que ficou por fazer está no grupo 0, em cima.

## 2026-11-12 — Verificação do repouso (Fable 5.2, sessão própria; duas correções, por gravar)

O combinado: verificar tudo o que mudou no repouso no ramo `calculos-repouso-2` antes de passar ao `main`. Sessão sem o
contexto das anteriores: só o código, `fontes/` e esta lista. Os cenários ficaram fora do repositório.

**O que foi conferido e bate certo**
- **`npm test`** antes e depois: 33 suites, saída 0 (golden 817 → 828 com os casos desta sessão; cartões 251).
- **A lei, regra a regra**, lida de novo nos textos (ORO.FTL.105(21), 205(d), 225, 230, 235; CS FTL.1.205(c)(6), 225, 230,
  235; GM1 CS FTL.1.225; FAQ 47610, 47630, 47642, 47645): E1 a E5 e M1 a M5, 6.ª passagem (1 a 5 e 7), "a regra sem
  exceção" (A, B, C) e 7.ª passagem (1 a 3). As expectativas do golden dessas quatro rondas dão o que os textos dão; onde
  o texto não fecha, a app dá "incerto" com as duas pontas. Grelha própria da assistência em casa (3 posições × 7
  repousos): o piso, o serviço anterior e a chamada saem como a regra escrita.
- **As vistas** (Início, Simulação, Estatísticas): 77 610 comparações em 7 sementes, com dados incompletos; 2 diferenças,
  as duas do mesmo caso (serviço sem fim seguido de serviço sem apresentação: "sem dados" no Início, "incerto" na Simulação).
- **"Repouso até" contra "Tenho descanso?"**: um voo posto à hora do "Repouso até" dá sempre "Sim" e um minuto antes da
  ponta de baixo nunca dá "Sim" — 38 426 comparações, 0 diferenças (fora os voos que caem no mesmo dia do serviço e se
  juntam a ele: é o ponto 2 do grupo 0).
- **Mais repouso nunca piora**: 223 090 veredictos, 560 retrocessos, todos de três classes conhecidas — a chamada deixa de
  ser possível acima das 16 h de assistência (125; é a regra A); mesmo dia → dia seguinte (419); limiar de juntar no
  mesmo dia (16). Nenhuma classe nova.
- **`main` contra o ramo, por classe**: sem longo curso nem assistência em casa, 27 534 veredictos, 531 diferentes — todos
  das mudanças escritas (repouso reduzido com as horas do prolongamento, "só antes de um PSV", regra C). Com longo curso e
  assistência, as classes são as do sítio (E1), das noites locais, da assistência (A, B) e da regra C. Vi um exemplo de
  cada classe, não cada caso.
- **FAQ 47642 completa** lida e guardada (`fontes/easa/faq-47642.txt`): não fecha a dúvida "chamada ou repouso curto".
- **Lei portuguesa**: o DL 139/2004 está revogado; vale o DL 25/2022 (guardado em `fontes/pt/`). Para o repouso remete
  para o ORO.FTL.235 (art. 11.º, n.º 1): não há mínimo antes de um serviço que não é PSV. O que traz a mais está no
  ponto 5 do grupo 0.

**Dois erros corrigidos (teste primeiro; bloco "VERIFICAÇÃO DO REPOUSO" no golden, +11)**
1. **Um "curto" falso** (`data/today.js`, `nextFitsReduced`). 13 h de serviço, 12 h de repouso (só legal como repouso
   reduzido), assistência em casa 06:00–10:00 e voo 9 h 30 depois: "Não". A app tomava a assistência seguida de voo por
   um serviço repartido, que não pode vir depois de um repouso reduzido (ORO.FTL.220(c)). Não é um repartido: o
   intervalo é "dentro de um PSV" (ORO.FTL.105(6)). Agora "Incerto" (repouso reduzido); o mesmo com escritório ou
   formação antes do voo. Dois voos com um intervalo pelo meio continuam "curto".
2. **Um "dentro" falso no PSV** (`ftl/index.js`, `restBetweenDuties`; já vinha do `main`). Assistência em casa
   07:00–19:00 na escala e chamada com apresentação às 18:00, PSV de 10:30: o motor lia "23 h de repouso" entre os dois (a
   conta dava a volta à meia-noite), não juntava a assistência ao voo e dizia máximo 11:00, "dentro". São 11 h de
   assistência: máximo 6:00, excede (CS FTL.1.225(b)(5) e (7)) — como já saía com a assistência a acabar às 18:00.
   Vale para qualquer serviço que se apresenta antes de o anterior do mesmo dia acabar (dois voos sobrepostos deixam de
   ter "23 h 45 de repouso"). **Mudança de número. A versão do motor sobe para 15.**

**O que ficou por corrigir:** os pontos do grupo 0, em cima (os dois primeiros ficaram feitos na entrada acima desta).

**O que não foi visto:** os ecrãs no iPhone; cada caso das diferenças `main` contra ramo (só as classes); o motor do PSV
fora da assistência e dos serviços sobrepostos.

## 2026-11-12 — As correções da 5.ª revisão do repouso (Fable 5.2, a mesma sessão; por gravar)

O Nuno: "avança. e quero tudo corrigido". Testes primeiro em cada um (bloco "5.ª REVISÃO INDEPENDENTE DO REPOUSO" no fim de
`scripts/ftl-golden.test.js`, 45 casos; o golden passou de 713 para 758). Nesta ronda só `data/today.js` mudou contas; na
6.ª passagem (abaixo) mudou também o motor do PSV do dia, e a versão do motor subiu para 13. Nada visto no iPhone.

**Os nove achados (entrada de baixo), como ficaram:**
- **E1 · O sítio de um serviço em terra sem rota.** A assistência em casa ou no hotel, a assistência no aeroporto, a
  formação e o escritório não levam o tripulante a lado nenhum: ficam onde o último serviço com rota o deixou (com ou sem
  apresentação). Dali sai o piso (12 h na base, 10 h fora — ORO.FTL.235(a)(1)/(b)), o limiar de juntar serviços do mesmo dia e
  as noites locais "na base", que num hotel já não se pedem. Depois de um voo sem rota não se sabe onde ele acabou: fica o
  valor de antes. **Mudança de número, grande:** fora da base, os mínimos depois de formação, escritório e assistência no
  aeroporto sem rota passam de 12 h para 10 h; e as rotações com fuso deixam de se "partir" nesses serviços — voltam a
  pedir noites locais onde antes não pediam (LIS→EWR, assistência no aeroporto de lá, EWR→LIS: 2 noites na base).
- **E2 · Os pisos de 14 h são desse PSV** ("the minimum rest following that FDP", CS FTL.1.235(b)(3)(ii); "the minimum
  rest at destination", CS FTL.1.205(c)(6)): sem nenhum repouso de 14 h desde ele, uma assistência pelo meio não os apaga,
  antes ou depois da meia-noite. Com o serviço acima das 14 h: entre as 14 h e o serviço → incerto.
- **E3 · Serviço sem apresentação antes da assistência.** O veredicto passa a "incerto — falta a apresentação do serviço
  de …" (curto abaixo do piso do sítio); o sítio da assistência vem dele. Também entre duas assistências.
- **E4 · "Repouso até" e o mínimo da Simulação** nunca ficam antes de o "Tenho descanso?" deixar de dizer "Não". **E não
  escolhem (o Nuno, 2026-11-12: "não faz mal mexer no desenho do cartão. tem é que seguir a lei"):** quando o mínimo
  depende de uma leitura que a lei não fecha — a assistência em casa, o prolongamento depois dela, pernas que não batem
  certo, serviço repartido ou dois, repouso anterior talvez reduzido, serviço sem apresentação —, o motor devolve as duas
  pontas e o motivo (`restUntilAfter`: `untilLoMs`/`untilHiMs`, `requiredLoMin`/`requiredHiMin`, `why`) e os ecrãs
  mostram-nas: o cartão do repouso ("mín. 16 h–18 h" · "14:00 no máximo" · "cumprido entre 12:00 e 14:00 · a companhia
  fixa o repouso depois da assistência"), o topo da pernoita ("Incerto", com "no mínimo" e "no máximo"), a pernoita a
  seguir ("mínimo 10 h a 13 h") e a Simulação ("16:00 a 18:00", com o artigo). Com as peças que o cartão já tinha (a
  regra ficou em `docs/design-system.md` §14); golden `test:homecards` (+18).
- **E5 · Noites locais depois de uma rotação com fuso.** Têm de caber num só repouso (ORO.FTL.105(21): contínuo, livre de
  assistência); uma assistência em casa interrompe-o. Com 2 noites antes da assistência estão dadas; senão pedem-se ao
  repouso depois dela. **Mudança de número, para o lado mais exigente** (antes: "Sim").
- **M1** opção (i) ou (ii) do prolongamento incerta quando o repouso antes dele veio depois de uma assistência — caso novo
  `extAfterStandby`, com texto no Início e na Simulação; **M2** dois prolongados com um dia só de assistência pelo meio
  continuam "consecutivos"; **M3** o repouso a seguir a um "incerto" por assistência pode levar a diferença da
  CS FTL.1.235(c)(3); **M4** uma reserva que começa durante o serviço anterior e continua depois dele corta a recuperação
  (a que o envolve, não).

**Mais três que apareceram ao corrigir (com teste):**
- **M5** · depois de um repouso "incerto" por assistência no mesmo dia do serviço, o repouso seguinte abaixo do mínimo saía
  "curto" como se o anterior tivesse sido de certeza um repouso reduzido; na leitura do piso não foi → incerto.
- Uma formação sem rota num hotel continuava "na base" e, com a correção do E1, passava a apanhar as noites locais → o E1
  foi alargado a todos os serviços em terra (acima).
- Uma rotação fechada por um regresso SEM apresentação não se via fechada: os voos locais seguintes herdavam as noites
  (LIS→EWR, regresso sem apresentação, voo local, voo: "1 de 3 noites"; já era assim) → um serviço sem apresentação que
  acaba na base fecha a rotação.

**Provas:** `npm test` verde (33 suites); exportação iOS sem erros. Motor antigo contra o novo, escalas aleatórias: sem
sair da base e sem assistência em casa nem reserva, 32 002 veredictos e 0 diferenças; sem assistência nem reserva mas com
longo curso, as diferenças são todas do sítio dos serviços em terra (E1); com assistência, vistas por classe (as maiores:
noites locais, sítio, serviço sem apresentação). As três vistas (Início, Simulação, Estatísticas): 68 394 comparações com
longo curso, 0 diferenças, 0 exceções. Mais repouso nunca piora o veredicto, salvo o caso já pendente (assistência e voo
em dias diferentes).

**Revisão independente destas correções — 6.ª passagem** (Opus, só com o código e a lei, sem as minhas conclusões). 0
diferenças entre as três vistas, 0 exceções com dados incompletos, custo aceitável (um ano de escala: 209 → 332 ms). Achou
seis erros e uma suspeita; cinco erros e a suspeita corrigidos com teste primeiro (bloco "6.ª PASSAGEM" no golden, +19; o
golden está em 777), o sexto ficou como estava, com a razão:
1. depois de um prolongado com "+2 h ou +4 h" incerto, o repouso seguinte saía "certo" quando na leitura das +4 h o anterior
   só era legal como repouso reduzido (CS FTL.1.235(c)(3)) → incerto, entre 12:00 e 13:30 no cenário (era novo);
2. a opção (i)/(ii) do prolongamento ignorava as outras dúvidas do repouso antes dele (repouso anterior talvez reduzido,
   pernas, repartido ou dois) → caso novo `extPreRest`, "16:00 a 18:00" (já vinha de antes);
3. noites locais depois de uma rotação com fuso, com formação, escritório ou assistência no aeroporto pelo meio: dava
   "certo" (com a assistência em casa, "curto"). São períodos de serviço: a FAQ 47610 da EASA mede o repouso antes do PSV
   pelo serviço que vem logo antes, e a CS FTL.1.235(b)(3)(i) não diz se as noites ainda se pedem → **incerto** ("1 de 2
   noites locais na base", caso novo `rotationNights`; o "Repouso até" dá as duas pontas). O regresso e a formação no MESMO
   dia são um só período de serviço: as noites pedem-se de certeza (antes perdiam-se). Só assistência em casa: continua curto;
4. a resposta mudava com a meia-noite quando o serviço antes da assistência vinha depois de um repouso talvez reduzido
   (12 540 pares: 967 diferenças → 0 no estado e nos números; fica só o motivo mostrado) (já vinha de antes);
5. o sítio de um serviço em terra media-se contra a base do dia do VOO; com a base a mudar ficava trocado → guarda-se o
   aeroporto e compara-se com a base do dia do serviço em terra;
6. **não alterado nesta passagem — mudado ao fim do dia (ver "A regra sem exceção", B: passa a incerto).** A revisão diz
   que manter as 14 h (fuso, repouso a bordo) na leitura do piso depois de uma assistência
   é meia frase: "at least as long as the preceding duty period, or 14 hours". Fica como está porque é a mesma construção
   da leitura do piso no caso geral — no ORO.FTL.235(a)(1), "the preceding duty period, or 12 hours", a leitura B também
   dá por ausente o serviço precedente e fica com as 12 horas — e porque em qualquer leitura falta um repouso de 14 h
   entre esse voo e o seguinte (ou o que vem logo a seguir ao voo, ou o que vem antes do PSV). Vai com o resto para a ANAC;
7. (suspeita, confirmada) o motor do PSV do dia ainda lia a assistência no hotel "na base": voo 10 h 30 depois → "repouso
   ou chamada?" e PSV incerto entre 8:00 e 13:00, quando fora da base 10 h já são um repouso → `gapInBaseOf` no `ftl`
   (a última chegada, como no repouso). **A versão do motor sobe para 13** (o registo dos dias recalcula-se no telemóvel).
Depois destas correções: três vistas 68 394 comparações, 0 diferenças; sem sair da base e sem assistência nem reserva,
31 995 veredictos iguais e 7 que mudam só o mínimo mostrado (o `extPreRest`). **Estas últimas correções estão em revisão
(7.ª passagem, só sobre elas).**

**A regra sem exceção (2026-11-12, fim do dia).** O Nuno perguntou se estava tudo como a lei diz; a resposta foi "ainda
não", com três sítios onde a app dizia "curto" ou "certo" por uma leitura sua. "Avança": os três passam a **incerto**, com
teste primeiro (bloco "A REGRA SEM EXCEÇÃO" no golden; 18 casos novos e 12 expectativas mudadas de propósito; golden 795).
- **A · Assistência em casa num dia e voo no dia seguinte, abaixo do mínimo** (antes: "curto"). Pode ter sido uma chamada:
  "standby ceases when the crew member reports at the designated reporting point" (CS FTL.1.225(b)(5)). Incerto
  (`standbyCall`). Só é curto quando a leitura da chamada também falha: mais de 16 h do início da assistência à
  apresentação (CS FTL.1.225(b)(1)), ou o repouso ANTES da assistência já é curto.
- **B · Depois de uma assistência em casa, o que vinha do último voo** — as 14 h, as horas do prolongamento, as noites
  locais (antes: "curto" abaixo delas; decisão da 4.ª revisão para o prolongamento, estendida por mim às 14 h e às noites,
  contestada na 6.ª). Na leitura do piso o repouso depois da assistência é só o piso do sítio (12 h / 10 h): incerto entre
  o piso e o mínimo do voo; curto só abaixo do piso. **Mudança de número:** prolongado, assistência, 12 h → era "Não (mín
  16:00)", agora "Incerto, entre 12:00 e 18:00".
- **C · Escritório, formação ou assistência no aeroporto entre um voo com horas a mais e o PSV seguinte** (antes: "certo",
  pela resposta da EASA, FAQ 47610). Sem um repouso com o mínimo desse voo desde ele: incerto (`groundBetween`), entre o
  mínimo pelo serviço em terra e o do voo. Sem horas a mais no voo fica como estava (é o caso a que a FAQ responde).
Três vistas: 68 394 comparações, 0 diferenças. Textos novos no Início e na Simulação; o cartão do repouso mostra as duas
pontas também nestes casos. **Estas alterações não tiveram revisão independente: entram na verificação de amanhã.**

**7.ª passagem (2026-11-12, noite): a revisão independente das correções da 6.ª (agente Opus, cenários corridos).** Chegou
depois de "a regra sem exceção". Três erros confirmados — reproduzidos com os cenários do revisor e corrigidos com teste
primeiro (bloco "7.ª PASSAGEM" no golden, 22 casos; golden 817):
1. **O "+2 h ou +4 h" do prolongamento mudava com a meia-noite.** 13 h de serviço → 12 h 30 → D → assistência em casa num
   dia próprio → 14 h 15 → prolongado. O mínimo antes do prolongado é 12:00 ou 12:30 (D veio de um repouso talvez reduzido,
   CS FTL.1.235(c)(3)); com 14 h 15 a opção (i) só cabe numa das leituras (ORO.FTL.205(d)(1)). A app dizia "certo" com
   16:00 a seguir ao prolongado; com a assistência no mesmo dia de D já dizia "incerto, 16:00–18:00". Causa: a cadeia da
   assistência só via o aumento de D ao nível de cima (`requirementAfter`, `lvl === 0` → `lvl <= 1`). Agora dá o mesmo
   incerto nos dois casos, e no "Repouso até". **Acrescento meu, sem revisão:** o mesmo com um escritório no lugar da
   assistência, e o aumento do repouso reduzido passa a contar como "hora a mais" de D na regra C (repouso talvez
   reduzido, D, 11 h, escritório, 12 h 15 → era "certo", agora "incerto entre 12:00 e 12:30", `groundBetween`).
2. **O motor do PSV situava o serviço em terra com outra regra** (`lastArrivalBefore`: saltava um voo sem rota, não via um
   serviço sem apresentação do próprio dia, não aceitava uma rota de um só aeroporto, só 14 dias para trás) e dizia "fora
   da base" com certeza — 10 h 30 entre assistência no aeroporto e voo davam "repouso" e PSV certo, quando o repouso
   (`data/today.js`) dizia "na base" ou "não se sabe". Agora `groundPlaceBefore` no `ftl`, com a regra do repouso: o
   último serviço a acabar antes, com ou sem apresentação, sem limite de dias; voo sem rota = não se sabe = valor por
   omissão. **A versão do motor sobe para 14.** Motor contra repouso com dados incompletos (voos sem rota, sem
   apresentação, formação com rota de um aeroporto): 3 844 pares, 0 discordâncias.
3. **Um serviço em terra SEM FIM na cadeia** (rotação com fuso → formação sem hora de fim → escritório → voo): as noites
   locais deixavam de se pedir ("certo") e o "Repouso até" discordava ("incerto"). Agora o serviço sem fim não pára a
   cadeia (o repouso depois dele não conta, porque não se sabe quanto foi) e dá "incerto" nas quatro vistas; o mesmo nas
   cadeias da assistência em casa e do serviço em terra (prolongado → formação sem fim → escritório → 14 h: era "certo",
   agora "incerto entre 12:00 e 18:00"). O "Repouso até" passa a usar a mesma linha das outras vistas (antes tirava os
   serviços sem fim e contava o tempo deles como repouso).

Suspeitas do revisor: (4) as noites da rotação pedem-se como "incerto" sem limite de tempo — **não mexi**, vai para a
verificação (grupo 0); (5) o repouso estava 2 a 4 vezes mais lento do que no `main` — o mínimo de cada serviço passa a
guardar-se por linha (`RQ_MEMO`) e a procura do serviço anterior deixa de ordenar a escala a cada pergunta: um ano de
escala volta ao tempo do `main` (cerca de 100 ms no PC), com os resultados iguais (impressão digital de 2 000 escalas,
antes e depois).
**Fica por fazer (não é desta passagem, já era assim no `main`):** um serviço que VOA sem hora de fim, seguido de
assistência em casa ou escritório e depois de um voo, dá "certo" pelo piso — o mínimo desse serviço não se sabe; devia
ser "incerto" sem teto, com um texto novo ("falta a hora de fim do serviço de …"). Está no grupo 0.
Provas: `npm test` verde (golden 817, cartões 251); três vistas 62 110 comparações em 3 sementes, 0 diferenças; com
serviços sem fim, 59 654 comparações e 45 622 do "Repouso até" contra a Simulação, 0 diferenças; exportação iOS sem erros.
**Nada visto no iPhone. Estas correções não tiveram revisão independente: entram na verificação de amanhã.**

## 2026-11-11 (noite, 12) — 5.ª revisão independente do repouso (Fable 5.2, sessão própria; só revisão, nada mudou no código)

Revisto: `data/today.js` no ramo `calculos-repouso-2` (a regra da assistência em casa — `requirementAfter`, 'standbyHome',
`refOf`; `recoveryIn`; `estBefore`) contra `fontes/ftl` e `fontes/easa`, com cenários corridos (os ficheiros de cenários
ficaram fora do repositório). `npm test` verde antes e depois (saída 0). Contexto de todos os cenários: pós-voo 30 min,
base LIS, piloto. **Os achados foram corrigidos a seguir, na entrada de cima (2026-11-12).**

**Erros (cada um com o cenário corrido):**
- **E1 · A assistência no hotel ainda é lida "na base" em dois sítios.** A 4.ª passagem corrigiu o piso (`refOf`), mas o
  `ra.inBase` da própria assistência (sem rota → "na base") continua a ser lido em:
  - `rotationNights` (noites locais na base, CS FTL.1.235(b)(3)(i)): voo LIS→EWR a 10/1 (10:00–19:00), assistência no
    hotel a 11/1 (00:30–02:00), voo de volta 14 h depois → "Não · 0 de 2 noites locais na base" (curto, com 14:00 de
    repouso e mínimo mostrado 10:00). Com a assistência no hotel a 11/1 das 12:00 às 14:00, o "Repouso até" depois dela
    salta para 13/1 às 06:00 (2 noites). No `main` já dava.
  - juntar serviços do mesmo dia (`restServices`, limiar `p.ra.requiredMin` = 12 h): voo LIS→FNC (fim 21:30), assistência
    no hotel 00:30–01:00, voo FNC→LIS 10 h 30 depois, no mesmo dia → "curto 3:00 (mín 13:00)"; a mesma assistência às
    23:00–23:30 da véspera → "incerto, entre 10:00 e 13:00".
- **E2 · Os pisos de 14 h apagam-se com uma assistência depois da meia-noite.** Voo reforçado LIS→FNC (07:30, calços
  20:00, repouso a bordo: piso 14 h, CS FTL.1.205(c)(6)); assistência no hotel 21:00–22:00 do mesmo dia e voo 12 h depois →
  "curto (14:00)"; assistência às 00:30–01:30 e voo 12 h depois → "incerto, entre 10:00 e 14:00". Pelo código, o mesmo com
  o fuso de 4 h ou mais (CS FTL.1.235(b)(3)(ii): "the minimum rest following that FDP") — no cenário corrido fica tapado
  pelo E1. É o caso que a 4.ª passagem corrigiu só para o
  prolongamento e para os pisos de 12 h / 10 h (`if (ref.ra.floorMin === std)`; no bloco só de assistência o piso volta ao normal).
- **E3 · Um serviço sem apresentação antes de uma assistência em casa é esquecido** (a regra só anda para trás pelos
  serviços com apresentação):
  - o mínimo: serviço sem apresentação 06:00–20:00 (14 h 30 à vista), assistência no dia seguinte 10:00–14:00, voo 12 h
    depois → "certo (12:00)" nas três vistas; sem a assistência o mesmo repouso dá "incerto" (falta a apresentação);
  - o sítio: LIS→FNC sem apresentação, assistência no hotel 08:00–14:00, voo FNC→LIS 11 h depois → "curto (12:00, base)";
    com a apresentação → "certo (10:00, fora)".
- **E4 · O "Repouso até" e o `need` da Simulação num dia só de assistência não acompanham o "Tenho descanso?"**
  (`restUntilAfter` lê `requiredMin`, não o mínimo de todas as leituras). Prolongado a 2/11 (07:00, calços 20:30),
  assistência a 3/11 (08:00–20:00): "Repouso até 08:00" (12 h), mas um voo às 08:00 dá "Não (mín 16:00)". Depois de um
  serviço de 13 h e 12 h livres: "Repouso até" a 12 h, e o "Tenho descanso?" incerto até às 13 h.
- **E5 · As noites locais na base depois de uma rotação com fuso perdem-se com uma assistência em casa pelo meio.**
  Rotação LIS–EWR, regresso a 13/1 às 07:30, voo a 14/1 às 08:00 → "Não (1 de 2 noites)"; com uma assistência em casa a 13/1
  (12:00–20:00) pelo meio → "Sim". Já era assim no `main`; é o lado permissivo.

**Menores (terceira ordem; confirmados):**
- **M1** · PSV prolongado a seguir a um bloco só de assistência: a opção (i) (+2 h) sai como certa quando, na leitura A, o
  repouso antes não teve as +2 h (serviço de 13 h, 12 h, assistência, 14 h 30, prolongado → depois dele "certo com 16:00";
  devia ficar entre 16:00 e 18:00).
- **M2** · Dois prolongados com uma assistência num dia próprio pelo meio perdem o "consecutivos" (ORO.FTL.205(d)(2)):
  "certo com 16:00"; sem a assistência, 18:00. A 2.ª passagem tratou só a assistência no mesmo dia do 2.º.
- **M3** · Depois de um repouso "incerto" por assistência em casa, o repouso seguinte não leva a diferença da
  CS FTL.1.235(c)(3): "certo com 12:00"; o mesmo caso sem a assistência dá "incerto, entre 12:00 e 12:30".
- **M4** · Uma reserva que começa 1 minuto antes do fim do serviço (pós-voo incluído) é ignorada na conta da recuperação
  (09:59–23:00 → há recuperação; 10:00–23:00 → não há).

**Sem erro:**
- `recoveryIn`: 17 cenários (reserva com e sem horas, só com início, a acabar depois do serviço seguinte, assistência,
  escritório, serviço sem apresentação) — todos como a regra escrita.
- `estBefore`: o teto das 10 h (9:59 curto, 10:00 incerto), mesmo dia e dia seguinte.
- A regra da assistência com os pisos normais e com o prolongamento: grelha de 4 serviços × 5 posições da assistência (mesmo
  dia, a atravessar a meia-noite, dia seguinte) × 12 repousos — o mesmo veredicto dos dois lados da meia-noite, salvo o E1.
- Início, Simulação e Estatísticas: 54 902 comparações em 4 000 escalas aleatórias, 0 diferenças, 0 exceções.
- Mais repouso nunca piora o veredicto: 67 016 veredictos, 45 retrocessos, todos do caso já pendente (assistência e voo em
  dias diferentes não se juntam: voo às 23:45 do dia da assistência "certo", às 00:00 "curto").
- A lei: as citações batem com `fontes/` (CS FTL.1.225(b)(4), ORO.FTL.225(c) e (f)(3), ORO.FTL.105(21), ORO.FTL.235(d),
  CS FTL.1.235(c)(5), GM1 CS FTL.1.225(c)). "Se já houve um repouso com o mínimo do último serviço, chega o piso" é regra
  da app, não texto da lei (já estava dito).

**Não visto:** os ecrãs no iPhone; a reserva entre um serviço e o PSV seguinte (o repouso mede-se através dela — regra
anterior a este ramo); o texto completo da FAQ 47642 da EASA (em `fontes/easa/` só está o extrato).

## 2026-11-12 (noite, 11) — Os cinco que tinham ficado: prolongamento, assistência em casa, Estatísticas, dois serviços, (c)(5)

O Nuno: "temos que corrigir isto". Testes primeiro em cada um. Nada visto no iPhone. (O que vinha de antes está gravado: `1fdae68`.)

1. **Repouso depois de um PSV prolongado.** "os períodos mínimos de repouso pré-voo e pós-voo devem ser aumentados de duas
   horas, ou o período de repouso pós-voo deve ser aumentado de quatro horas" (ORO.FTL.205(d)(1)): o que aumenta é o mínimo, e
   nada proíbe que seja o do repouso reduzido. Entre o reduzido mais as horas do prolongamento (12 h + 4 h = 16:00 na base) e
   o exigido (17:30 no exemplo) o repouso passa de "curto" a **incerto**; abaixo, curto. Um golden mudou de propósito
   (reststatus "205(d) … com 16:00").
2. **A assistência em casa não é "serviço precedente" do repouso.** "Standby other than airport standby counts (partly) as
   duty for the purpose of ORO.FTL.210 only" (GM1 CS FTL.1.225 (c)); a seguir a ela o repouso é o do ORO.FTL.235 (CS
   FTL.1.225(b)(4)) — o piso: 12 h na base, 10 h fora. Depois de 14 h de assistência em casa, 13 h de repouso eram "curto"
   (exigia 14 h); agora "certo". Num dia com assistência em casa e voo, o serviço precedente conta da apresentação do voo. A
   do aeroporto conta toda (ORO.FTL.225(c)). **Mudança de número, para o lado menos restritivo** — a regra de antes pedia
   mais do que a lei.
3. **Estatísticas.** "Curtos" passam a ser os repousos curtos de certeza; os que só são legais como repouso reduzido contam
   à parte: "N curtos · M incertos" no mosaico Corpo; na folha, "Repousos abaixo do mínimo" conta só os curtos e os incertos
   dizem-se na nota (acerto da 3.ª revisão).
4. **Partir um serviço em dois no Detalhe.** Com 10 h ou mais em terra entre pernas e as horas certas, a linha "Horas das
   pernas" oferece "As horas estão certas: são dois serviços" (ORO.FTL.105(6): não é um intervalo). O 1.º fica com a
   apresentação e as pernas até aí; o 2.º entra como serviço extra do dia, com a apresentação que escreveres (sem ela fica
   por indicar). Só no serviço principal do dia. Na folha que já existe, com os campos que ela já tem (sem Mobbin).
5. **No máximo 2 repousos reduzidos entre recuperações.** "There is a maximum of 2 reduced rest periods between 2 recurrent
   extended recovery rest periods" (CS FTL.1.235(c)(5)); a recuperação são "36 horas, incluindo 2 noites locais"
   (ORO.FTL.235(d)). A app conta para trás até à última recuperação: o 3.º repouso da banda reduzida é "curto".

**Provas (no fim, depois das quatro revisões):** `npm test` verde (33 suites; FTL 713, completar 53, estatísticas 185). Motor
antigo contra o novo: dias de um só serviço, 58 359 com 0 diferenças; dias de dois serviços fora das zonas novas, 36 720
iguais e 0 diferentes.

**Revisão independente — 1.ª passagem** (Opus, sem ver as minhas conclusões). Confirmou a leitura da lei nos cinco pontos e
0 diferenças fora dos casos novos. Achou cinco erros, corrigidos com teste primeiro:
- uma assistência em casa no fim do dia escondia o prolongamento do voo (o repouso a seguir perdia as 4 h) — o piso, o
  prolongamento e o sítio vêm agora do último serviço do bloco que não é assistência em casa;
- um repouso (talvez) reduzido depois de um PSV prolongado não aumentava o repouso seguinte (CS FTL.1.235(c)(3));
- as Estatísticas davam "incerto" a repousos que o Início dava "curto" — passam a usar o MESMO veredicto do Início;
- a apresentação do 2.º serviço (ao partir em dois) não era validada;
- um dia de reserva dentro das 36 h contava como recuperação.

**2.ª passagem** (Opus, sobre essas correções). Achou sete erros, corrigidos com teste primeiro:
- a correção da reserva estava larga de mais: qualquer reserva no intervalo anulava a recuperação. A lei pede UM período de
  "36 horas, incluindo 2 noites locais" (ORO.FTL.235(d)) livre de serviço e de reserva (ORO.FTL.105(21)): basta um troço
  contínuo antes, depois ou entre reservas. Uma reserva sem horas conta na leitura mais favorável;
- o repouso antes de um serviço que NÃO é PSV (escritório, formação) contava como repouso reduzido — a lei só fixa mínimo
  "antes de um PSV" (ORO.FTL.235(a)/(b));
- quando o repouso anterior só era reduzido numa das leituras (pernas que não batem certo), o seguinte saía "curto" em vez
  de "incerto";
- as Estatísticas não sabiam se o tripulante é piloto (o máximo do PSV seguinte depende disso) e discordavam do Início;
- ao partir em dois, a apresentação do 2.º aceitava-se ainda dentro do 1.º serviço (contavam os calços, não o fim do
  serviço com o pós-voo);
- partir em dois SEM a apresentação do 2.º fazia o Início e as Estatísticas saltarem esse serviço (davam "Sim" a um repouso
  de 8 h). Um serviço sem apresentação entre os dois dá agora "curto" abaixo de 10 h e "incerto" acima, nos três sítios;
- com uma assistência antes do 2.º PSV prolongado, os repousos adicionais não saíam "consecutivos" (ORO.FTL.205(d)(2)).

**Onde é leitura e não lei (para a ANAC, com o resto do pack):**
- *Assistência em casa (sem chamada) entre um serviço e o PSV — os textos NÃO decidem; fica "incerto" (4.ª revisão).*
  História, para não se repetir: a 2.ª revisão pôs o caso "incerto"; o Nuno perguntou "como corrigimos isto?"; eu concluí
  que os textos e as FAQ da EASA decidiam ("o piso, sempre") e tirei o incerto; a 4.ª revisão, pedida de propósito para
  atacar essa decisão, mostrou que não se aguenta, e repus o incerto com a regra completa. O que é certo nos textos:
  o repouso antes do PSV só começa quando a assistência acaba (ORO.FTL.105(21)) e é "a rest period in accordance with
  ORO.FTL.235" (CS FTL.1.225(b)(4)); a assistência em casa não é período de serviço para o 235 (só a do aeroporto,
  ORO.FTL.225(c); EASA FAQ 47630). O que NÃO dizem: por que serviço se mede esse repouso — pelo último serviço verdadeiro
  (leitura A: o mínimo dele) ou por nenhum (leitura B: o piso, 12 h na base / 10 h fora). As FAQ que citei tratam de outros
  casos (47630: assistência seguida de PSV; 47610: serviços sem PSV; 47645: reserva) e nenhuma responde a este.
  **Quem decide é o esquema de cada companhia:** "O período mínimo de repouso após um serviço de assistência que não conduz
  à atribuição de um PSV" é um dos elementos que o esquema tem de especificar (ORO.FTL.225(f)(3)).
  **Regra da app:** se depois do último serviço verdadeiro já houve um repouso com o mínimo dele (antes da assistência ou
  entre duas), chega o piso; senão, entre o piso e esse mínimo → incerto; abaixo do piso → curto. Depois de um PSV
  prolongado as horas do 205(d)(1) não se apagam com uma assistência pelo meio (o piso sobe-as nas duas leituras). Vale
  igual com a assistência no mesmo dia do serviço ou nos seguintes, e com várias seguidas. O sítio do repouso (base ou
  fora) é onde o último serviço deixou o tripulante.
  **Como se resolve de vez (pendente, grupo 2):** a frase do OM-A de cada companhia (easyJet, TAP) sobre o repouso depois
  de uma assistência sem chamada → uma regra por companhia, e o incerto passa a veredicto certo.
  As FAQ 47630, 47610, 47642 e 47645 ficaram em `fontes/easa/`, com o teste a conferir as frases citadas.
- *Repouso reduzido depois de um PSV prolongado.* Nenhum texto o proíbe (o ORO.FTL.220(c) só proíbe o repartido); a app dá
  "incerto" entre o reduzido mais as horas do prolongamento e o exigido.

**3.ª passagem** (Opus, sobre as correções da 2.ª). Uma expectativa do `HEAD` mudou (a do 205(d), já justificada); as três
vistas (Início, Simulação, Estatísticas) deram o mesmo em cerca de 10 600 comparações. Achou cinco erros; quatro corrigidos
com teste primeiro e o quinto desapareceu com a decisão de cima:
- partir em dois com o 2.º serviço a partir DEPOIS DA MEIA-NOITE gravava-o no dia do 1.º, antes dele (o Início dava "Sim" a
  um repouso de 10 h 30 na base) — a linha deixa de oferecer "são dois serviços" nesse caso (fica só corrigir as horas);
- um serviço sem apresentação no MESMO dia e a menos de 10 h do seguinte dava "curto" (0:30 de "repouso") — pode ser o mesmo
  PSV (intervalo, ORO.FTL.105(6); posicionamento antes do voo, ORO.FTL.215(a)): passa a "incerto";
- uma reserva que começa dentro do intervalo e só acaba depois de o serviço seguinte começar era ignorada na conta da
  recuperação — o troço livre acaba no início dela;
- um serviço sem apresentação no meio do intervalo não interrompia a recuperação;
- (o "incerto" da assistência em casa só olhava um bloco para trás — saiu com a decisão de cima).
Mais dois acertos: as Estatísticas usam o mesmo "serviço anterior" do Início; e "Repousos abaixo do mínimo" (folha das
Estatísticas) passa a contar só os curtos — os incertos dizem-se à parte, na nota.

**4.ª passagem** (Opus, pedida pelo Nuno, sobre a ronda da 3.ª). Conferiu no site da EASA que as citações de `fontes/easa/`
são literais. Deitou abaixo a decisão da assistência em casa (ver acima) e achou mais:
- depois de um PSV prolongado, 12 h a seguir a uma assistência em casa davam "certo" — as 4 h do ORO.FTL.205(d)(1)
  desapareciam; agora "curto" abaixo de 16:00 e "incerto" até às 18:00;
- a resposta mudava com a meia-noite (assistência no mesmo dia do voo: mínimo do voo; no dia seguinte: o piso) — a mesma
  regra nos dois casos;
- num bloco só de assistência o repouso contava sempre como "na base" (12 h), mesmo num hotel fora — passa a ser onde o
  último serviço deixou o tripulante (10 h fora, ORO.FTL.235(b));
- um serviço sem apresentação no mesmo dia tinha ficado "incerto" mesmo quando o repouso antes dele não pode chegar às 10 h
  (do fim do serviço da véspera aos calços dele) — volta a "curto" nesse caso;
- uma reserva a começar no minuto exato em que o serviço acaba era ignorada na conta da recuperação.
Um golden desta sessão mudou de valor: "prolongamento + assistência em casa no mesmo dia, 15 h" continua "curto", mas o
mínimo mostrado passa de 18:00 para 16:00 (o de todas as leituras; as 18:00 são o da leitura mais exigente).
Sem erro: a regra de não oferecer "são dois serviços" quando o 2.º parte no dia seguinte (7 casos corridos); o custo das
contas novas (um ano de serviços: Início 10 ms, Estatísticas 52 ms); cerca de 11 900 repousos aleatórios sem exceções.
**As correções desta 4.ª passagem não tiveram nova revisão independente.**

**Visto e mantido:** assistência em casa e voo no mesmo bloco (chamada), com menos do que o mínimo antes da assistência →
"curto": o repouso é livre de assistência (ORO.FTL.105(21), vinculativo), por isso acaba quando ela começa.

## 2026-11-11 (noite, 10) — Repouso reduzido, assistência + voo, mudança de hora, pernas no Detalhe (Fable 5.2)

O Nuno: "vamos corrigir isto" — os quatro pontos que tinham ficado por tratar. Testes primeiro em cada um. Nada visto no iPhone.

**1 · O repouso reduzido.** Um repouso abaixo do mínimo do ORO.FTL.235(a)/(b) dava sempre "curto".
- **A lei:** ORO.FTL.235(c) — "os planos que especificam os tempos de voo podem prever reduções dos períodos de repouso
  mínimos"; CS FTL.1.235(c): (1) mínimo de 12 h na base e 10 h fora; (2) "used under fatigue risk management"; (3) o repouso
  seguinte aumenta pela diferença; (4) o PSV seguinte reduz-se pela diferença; (5) no máximo 2 entre recuperações.
- **Agora** (`data/today.js` `reducedBand`, `restVerdict`): entre o mínimo reduzido e o mínimo normal o repouso é
  **incerto** — "só é legal como repouso reduzido, se a companhia o tiver", com a diferença. É "curto" abaixo do mínimo
  reduzido, e também quando o PSV seguinte não cabe no máximo menos a diferença. O repouso a seguir ao serviço seguinte fica
  com o mínimo entre o normal e o normal mais a diferença. Não se aplica depois de um PSV prolongado (205(d)(1)) nem com os
  pisos de 14 h (fuso, repouso a bordo).
- **MUDANÇA DE NÚMERO, grande, a saber:** nove expectativas auditadas passaram de "curto" a "incerto" — A-160 (a) (13:45
  depois de 14:00 de serviço), os repartidos do bloco 2 (12:30 depois de 13:30), A-242(3) (12:00 depois de 14:00) e a E1 da
  importação (10:45 fora da base depois de 12:00). Na prática: depois de um serviço longo, um repouso de 12 h ou mais na
  base (10 h fora) já não diz "curto"; diz "incerto" até se saber se a companhia tem repouso reduzido (pergunta nova para os
  sindicatos, grupo 4).
- **Fica dito:** a app não conta o máximo de 2 entre recuperações (di-lo no texto) nem mostra o máximo do PSV seguinte reduzido.

**2 · Assistência seguida de voo com 10 h ou mais entre o fim dela e a apresentação.**
- **A lei:** a assistência só acaba na apresentação (CS FTL.1.225(b)(5)) e o máximo reduz-se no que passa das 6 h ((b)(7));
  mas "If a minimum rest period as specified in ORO.FTL.235 is provided before reporting for the duty assigned during the
  standby, this time period should not count as standby duty" (GM1 CS FTL.1.225 (b)).
- **Agora** (`ftl/index.js` `dayFtlFromDuties` → `dayFtlCore`): com 10 h ou mais e menos do que o repouso do caso, o PSV só
  "excede" se excede nas duas leituras e só está "dentro" se está nas duas; senão incerto (`standbyRest`). Exemplo:
  assistência 08:00–10:00 e voo às 20:30 com PSV 5:30 → antes "excede 1:00" (máximo 4:30); agora incerto. As contas do dia
  (serviço, voo) são as de antes.

**3 · A noite da mudança de hora.** O tempo entre dois serviços do mesmo dia media-se pelo relógio (00:50 → 13:00 = 12:10) e
o repouso pelos instantes (11:10 reais a 29/03): podiam discordar. `restBetweenDuties` mede agora pelo tempo real quando
tem o dia (o relógio do dispositivo, como o repouso). Só muda nessas duas noites.

**4 · As horas das pernas no Detalhe.** Um serviço já guardado com as pernas a não bater certo só se corrigia pela
importação. O Completar ganha a linha "Horas das pernas" (`data/dutyComplete.js` `legTimesPatch`), que aparece quando o
motor diz que faltam as horas certas: a partida e a chegada de cada perna, na folha que já existe (sem ecrã novo — por isso
sem Mobbin; se a quiseres desenhada de outra maneira, é uma sessão de design). Só grava quando as horas passam a bater; os
calços, o tempo de voo e o fim de um posicionamento acompanham.

**O serviço do dia nos limites (ORO.FTL.210), nas duas leituras.** Num dia com dois serviços a 10 h ou mais (noite 9) ou com
assistência + voo, o serviço conta de duas maneiras (como um PSV repartido o intervalo conta todo, ORO.FTL.220(b); como dois
PSV não; a assistência até à apresentação ou só o que durou). Fica o CERTO (o menor) e o POSSÍVEL (o maior): um limite só
"excede" com o certo; com o possível fica incerto, e o texto diz "depende de como se lê o tempo em terra de N dia(s)". O
exemplo auditado do repartido ilegal passou de 17 h certas a 7 h certas e 17 h possíveis.

**Provas:** `npm test` verde (33 suites; FTL 658, completar 41). Serviços de um só serviço: 58 359 comparados com o motor
antigo, 0 diferenças. Dias de dois serviços fora das zonas novas: 36 720 iguais, 0 diferentes; nas zonas, o voo é sempre o de
antes, o serviço possível é o de antes e o certo nunca fica acima.

**Revisão independente (Opus, sessão própria):** confirmou a leitura da lei nas quatro ("incerto" é a saída certa para o
repouso reduzido: o 235(c) diz "podem prever" e a CS exige gestão do risco de fadiga; a GM1 da assistência lê-se como o
código lê) e as nove expectativas alteradas. Achou sete erros, corrigidos com teste: (1) dois repousos abaixo do mínimo
seguidos davam "incerto" — o que se segue a um reduzido aumenta, não pode ser outra vez reduzido → "curto"; (2) um repartido
no dia a seguir não era testado — "Após um repouso reduzido não pode ser prestado serviço de voo repartido" (ORO.FTL.220(c))
→ "curto"; (3) com o serviço anterior sem apresentação a app ficava mais severa → incerto; (4) os limites do 210 só usavam
uma leitura → o certo e o possível (acima); (5) na 2.ª leitura da assistência, o voo de antes juntava-se a ela num PSV
inventado; (6) na noite da mudança de hora o serviço anterior ainda se contava pelo relógio; (7) a correção das pernas
aceitava uma partida antes da apresentação. E uma leitura: o prolongamento planeado não é proibido depois de um repouso
reduzido → o PSV seguinte testa-se contra o máximo com prolongamento menos a diferença. Estes acertos já não tiveram uma
passagem independente a seguir.

**Ficou por tratar:** os cinco pontos que aqui estavam foram corrigidos na entrada de cima (noite 11).

## 2026-11-11 (noite, 9) — Dois serviços no mesmo dia: intervalo ou repouso (Fable 5.2, golden primeiro)

O Nuno perguntou se era para corrigir ("fazes depois disto"). Achado ao fechar a noite 8: a leitura do calendário lê dois
serviços quando há 10 h ou mais entre eles, mas o motor juntava-os num PSV só, como repartido, sempre que o intervalo era menor
do que o repouso do caso (12 h na base) — e dava "excede". Exemplo: 05:00 → 08:40 e 19:10 → 21:55 em Lisboa (10 h depois do
pós-voo) → "excede", PSV 16:55 de 11:30–16:30. Nada visto no iPhone.

- **A lei:** "intervalo" é inferior a um período de repouso (ORO.FTL.105(6)) e 10 h já são um repouso possível (ORO.FTL.235(b);
  na base com alojamento adequado, 235(a)(2); CS FTL.1.235(c)(1)). Com 10 h ou mais e menos do que o repouso do caso, o texto
  admite duas leituras: A = um PSV repartido (CS FTL.1.220); B = dois PSV com um repouso no meio. A app não escolhe.
- **Motor** (`ftl/index.js`): `restBetweenDuties` ganha o tipo `either` (antes `split`). `dayFtlFromDuties` mantém os dois
  juntos para o serviço e o voo do dia (o máximo, como antes) e decide o veredicto pelas duas leituras: "excede" só se o dia
  é ilegal nas duas (em A o PSV excede; em B um PSV excede ou o repouso é curto de certeza — fora da base, ou menor que o
  serviço anterior, ou sem alojamento adequado dito pelo tripulante); "dentro" só se é legal nas duas (em B: na base, com
  alojamento adequado dito, e repouso não inferior ao serviço anterior); senão **incerto**, com o facto em falta `breakOrRest`.
- **Repouso a seguir** (`data/today.js`): depois de um dia assim o mínimo depende da leitura (um PSV de 17 h, ou só o último
  serviço): "curto" só abaixo do piso, "certo" só acima do exigido pelo PSV único, no meio incerto.
- **Ecrãs:** na Escala, a linha entre os dois serviços diz "Incerto · X entre serviços (mín Y) → serviço repartido ou repouso
  curto"; Início, Detalhe, Simulação e importação dizem "incerto" com o que falta (texto novo em `data/ftlUnknowns.js`).
- **Golden alterados, de propósito:** "11 h na base", "12 h 45 depois de 13 h de serviço" e "10 h na base" passaram de
  `split` a `either`. O exemplo auditado do repartido ilegal (10 h com sala, ou sem alojamento) continua "excede": é ilegal
  nas duas leituras.
- **Provas:** `npm test` verde (FTL 623). Motor antigo contra o novo em 38 837 dias de dois serviços: fora da zona das duas
  leituras, 36 720 iguais e 0 diferentes; o serviço e o voo nunca mudam; na zona (2 117), 1 116 passam de "excede" a "incerto",
  820 continuam "excede", 120 já eram incertos e 61 continuam "dentro".
- **Revisão independente (Opus, sessão própria):** confirmou as duas leituras e as citações (o `accommodation` do serviço
  serve para a leitura B: "alojamento adequado" tem a mesma definição no repartido e no repouso), as três expectativas
  alteradas, e 0 diferenças fora da zona em 32 572 dias de 2 e 3 serviços (com não-voos, assistência, sem apresentação).
  Achou dois erros, corrigidos com teste: (1) num dia de 3 serviços, um bloco incerto perdia para outro que estava dentro e o
  dia ficava "dentro" — o pior bloco passa a ser excede > incerto > dentro; (2) na leitura dos dois PSV, o "serviço
  precedente" do repouso era só o último serviço e não o PSV inteiro antes dele (que pode já ser um repartido) — dava
  "incerto" quando era ilegal nas duas leituras. Estes dois já não tiveram uma passagem independente a seguir.
- **MUDANÇA a saber, fora do caso das 10 h:** a regra "excede > incerto > dentro" vale para qualquer dia com vários PSV. Um
  dia com um PSV dentro e outro incerto (por exemplo um repartido sem o alojamento indicado) dizia "dentro"; agora diz
  "incerto". Já era um defeito antes desta sessão.
- **Ficou dito e por tratar (grupo 2):** o repouso reduzido (ORO.FTL.235(c), com FRM) não se modela — como no resto da app,
  um repouso abaixo do mínimo do 235(a)/(b) é curto; nas duas noites da mudança de hora, a classificação do dia (pelo
  relógio) e a do repouso (pelos instantes) podem discordar numa hora; uma assistência seguida de um voo com 10 h ou mais
  entre os dois continua dobrada no voo (só a leitura do PSV único); a pergunta do alojamento no Completar só fala do
  repartido, mas a resposta também decide a outra leitura.

## 2026-11-11 (noite, 8) — As pernas que não batem certo e a perna do meio (Fable 5.2, golden primeiro)

Os dois defeitos achados no iPhone na ronda anterior. Os testes novos falharam antes da correção e passam depois. Nada visto no
iPhone (passos 7 e 8 de `docs/verificacao-calendario.md`). **O Nuno, a meio: "tem que ser como está na lei" e "seguir o que diz
a lei"** — a 1.ª versão tinha uma convenção minha (um serviço dura menos de 24 h) e deixava o dia de fora; ficou como abaixo.

**1 · Pernas que não formam um PSV** (a volta sai antes de a ida chegar: 17:30–20:35 e 19:50–21:30; o motor somava 24 h à
pausa negativa e dava "repartido" com máximo 11:15–22:37).
- **A lei, e só a lei:**
  - ORO.FTL.105(13) e (24): o setor vai do primeiro movimento da aeronave à sua imobilização. O mesmo tripulante não está em
    dois setores ao mesmo tempo (impossibilidade de facto): uma partida antes da chegada anterior são horas erradas.
  - ORO.FTL.105(6): "Intervalo" é um período "durante um período de serviço de voo **inferior a um período de repouso**". O
    repouso mais curto que a lei admite é de 10 h: longe da base (ORO.FTL.235(b)), na base com alojamento adequado
    (235(a)(2)) e no repouso reduzido fora da base (CS FTL.1.235(c)(1)). 10 h ou mais em terra entre duas pernas já podem ser
    um repouso: não são, de certeza, um intervalo do PSV. É o limiar com que a leitura do calendário já separa os serviços
    (bloco 4). Entre as 10 h e o repouso que se aplicaria ao caso (o serviço precedente, ou 12 h na base) o texto admite
    duas leituras — a app não escolhe, o PSV fica incerto. Uma "pausa" de 23 h 15 não é um intervalo em leitura nenhuma.
  - CS FTL.1.220(a), (b) e (c): só o intervalo de 3 h seguidas ou mais prolonga o máximo, até 50 % dele, tirados os 30 min de
    pré e pós-voo. Sem intervalo conhecido fica o Quadro 2 (ORO.FTL.205(b)(1): 16:30–16:59, 1–2 setores → 11:15).
  - ORO.FTL.210: as escalas e os setores atribuídos contam todos para os limites. O dia não sai da conta.
- **Motor** (`ftl/index.js`): `legsBrokenKind` (nova) diz porque é que as pernas não formam um PSV — `before` (uma partida
  antes da chegada anterior, pelos instantes da cadeia do serviço, a que dá o PSV real) ou `rest` (10 h ou mais em terra).
  `splitFromLegs` não tira repartido dessas pernas. `ftlForDuty`: o serviço CONTA (serviço, voo, repouso) e o PSV fica
  **incerto**, com o facto em falta `legTimes` ("as horas certas das pernas"), entre o máximo GARANTIDO (Quadro 2) e o
  POSSÍVEL em todas as leituras: um repartido que as horas erradas não deixam ver (o intervalo cabe no PSV e é inferior a
  10 h) ou o prolongamento planeado, se cabia. No teu caso: 11:15 a 13:30 (antes: 11:15 a 22:37). Nunca "dentro" (uma hora
  está errada, e pode ser a do fim). "Excede" só acima do máximo possível e só quando é de certeza um PSV único (`before`);
  com 10 h ou mais em terra podem ser dois serviços: incerto. `ENGINE_VERSION` 12 (os dias guardados recalculam-se sozinhos).
- **O repouso a seguir** (`data/today.js`): depois de um serviço destes o mínimo depende da leitura (se eram dois serviços, o
  precedente é mais curto; se cabia no prolongamento, leva as horas do ORO.FTL.205(d)(1)). "Curto" só abaixo do mínimo de
  todas as leituras, "certo" só acima de todas; no meio, incerto ("o mínimo fica entre X e Y").
- **Os "2 em 7 dias" do prolongamento (ORO.FTL.205(d)(1)):** um dia anterior com as pernas erradas não se sabe se foi um
  prolongamento. Se disso depender o 3.º, o serviço fica incerto entre o Quadro 2 e o prolongamento (facto em falta
  `extCount`); com dois prolongamentos certos antes, é recusado como sempre.
- **"Dentro dos limites?"** (`legalStatus`): um limite do ORO.FTL.210 excedido de certeza vem antes do "PSV incerto" (um
  incerto escondia-o; já era assim antes desta sessão, mas agora há mais incertos).
- **Importação** (`data/rosterImport.js`, `components/RosterImportSheet.js`): o dia **entra** (antes ficava "a corrigir" e de
  fora) e a linha diz "Incerto — falta saber as horas certas das pernas: as da escala não batem certo (ORO.FTL.105) · toca
  para corrigir"; tocar abre o formulário com as horas lidas. A lei não tem tolerâncias: 1 minuto de sobreposição também fica
  incerto; a chegada e a partida à mesma hora estão certas. **PDF** (`data/pdfRoster.js`): a perna que saía antes de a
  anterior chegar passava para o dia seguinte e o dia partia-se em dois serviços com 23 h de "repouso"; agora é um serviço
  só, que entra incerto. **Completar** (`data/dutyComplete.js`): não pergunta pelo alojamento de uma pausa que não existe.
- **Continua certo (golden):** chega 23:50, sai 00:30 → 40 min de intervalo, sem repartido; chega 19:00, sai 23:30 →
  repartido de 4 h 30; chega 22:00, sai 02:00 → repartido de 4 h; dois serviços no mesmo dia do PDF com o 2.º depois da
  meia-noite.
- **MUDANÇA DE NÚMERO a saber (serviços postos à mão; a leitura do calendário nunca junta pernas com 10 h ou mais entre
  elas):** 10 h ou mais em terra entre duas pernas do mesmo serviço davam um repartido (por exemplo 11 h 30); agora o serviço
  fica incerto, sem repartido. O exemplo do golden da importação com 11 h 30 no Porto passou a 9 h 30. Entre dois SERVIÇOS do
  mesmo dia o motor usava outra regra (12 h na base) — alinhado na entrada seguinte (noite, 9).
- **O que fica de leitura ou de convenção, dito:** o voo de um serviço com as pernas erradas conta pela soma das pernas (a
  mais, nunca a menos) e o serviço conta da apresentação aos últimos calços, mesmo quando podiam ser dois serviços (a mais,
  nunca a menos); a cadeia deixa no mesmo dia uma partida até 3 h antes da chegada anterior (regra de 2026-11-07); no PDF, uma
  perna do bloco de um dia que só cabe 24 h depois da 1.ª saída é do mesmo serviço com as horas erradas (é uma regra de
  leitura do documento, não de FTL).

**2 · A mudança de uma perna do meio não se detetava.**
- **A lei:** as horas de cada perna decidem o tempo de voo (ORO.FTL.105(13), somado nos limites do ORO.FTL.210) e o intervalo
  do repartido (CS FTL.1.220(a)); o posicionamento não é setor (ORO.FTL.215) e a app não o conta como tempo de voo (leitura da
  casa, bloco 4).
- **`data/rosterDiff.js` `diffDuty`:** além das pontas (`DIFF_FIELDS`), compara perna a perna e pela ordem a partida, a chegada
  e se é posicionamento → "Perna 1 06:40-08:15→06:40-11:15"; se o número de pernas mudou, uma linha só ("Pernas 2→1"). A Zulu,
  o número de voo e a aeronave não contam. Sem as horas das pernas de um dos lados compara-se o tempo de voo, se os dois o têm.
- **O snap** (`data/rosterImport.js` `snapOfCandidate`) passa a levar as pernas e o tempo de voo publicados. A versão da leitura
  não muda (o agrupamento é o mesmo). **Snaps antigos** (sem pernas): valem as pernas do serviço guardado se o tripulante não
  lhes mexeu (calços iguais aos do snap e a Zulu do calendário intacta em cada hora); se mexeu — horas reais, ou uma perna do
  meio corrigida à mão — ou se vieram do PDF (sem Zulu), não se comparam, como antes: nunca um "alterado" ou um conflito
  inventado sobre o que o tripulante escreveu.
- **O "refresh" fica:** um snap da leitura antiga com os mesmos voos agrupados de outra maneira continua "relido" (golden).
- **De caminho:** a chegada de um posicionamento no fim do serviço (que não estava em `DIFF_FIELDS`) também passa a detetar-se.
- **SNC/RDP:** não mudam — uma perna do meio alterada não mexe na apresentação, no fim nem nos setores (o arquivo guarda-a,
  sem candidato).

**Provas:** `npm test` verde (33 suites; FTL 545 → 605, diff 33 → 61, importação 135 → 150). Motor antigo contra o novo em
58 359 serviços certos ao acaso (13 543 com repartido; um terço à volta das mudanças de hora; intervalos em terra até 9 h 20):
0 diferenças, 0 serviços certos dados como errados. 39 394 sobreposições metidas à força: contam o mesmo serviço e o mesmo voo
de antes, todas as de voo ficam incertas ou "excede", e o máximo garantido novo nunca fica acima do antigo; ficaram por ver
33, todas na hora repetida da noite em que a hora atrasa e em pernas sem Zulu (nenhuma do calendário).

**1.ª revisão independente (Opus, sessão própria, só com o código e a lei):** confirmou o núcleo e as citações. Achados
tratados: (1) snap antigo + perna do meio corrigida à mão dava "alterado" e aplicá-lo desfazia a correção → só valem as pernas
guardadas com a Zulu intacta; (2) um posicionamento longo no fim de um serviço posto à mão dava um falso erro; (3) a noite da
mudança de hora (apanhada ao repetir a comparação). Os testes destes foram escritos logo a seguir à correção (a falha de antes
ficou demonstrada pelas sondas da revisão).

**2.ª revisão independente (depois de a regra passar a sair só da lei e de o dia passar a entrar):** confirmou as citações nas
duas línguas, "entra e fica incerto" contra "fica de fora" e "tolerar minutos" (sem base na lei), e 0 diferenças em 30 000
serviços sem problema (com intervalos de 9 a 13 h, sem base, sem apresentação, posicionamentos, assistência antes, cabine).
Achados tratados, com teste: (1) um "PSV incerto" escondia um limite do 210 excedido de certeza → a ordem mudou; (2) o repouso
a seguir dizia "ok" quando a leitura do prolongamento o dava curto → incerto entre as leituras; (3) o limiar dependia da base
e do serviço precedente, e os "2 em 7" não os recebiam → 10 h fixas, a leitura conservadora e a que a casa já tinha; (4) a
promoção punha à frente o serviço errado → primeiro o que tem uma hora em falta; (5) "nunca excede" não se aguentava (um PSV
de 20 h ficava "incerto") → o máximo possível que sai da lei; acima dele, "excede".

**Verificação dos acertos da 2.ª revisão (3.ª passagem independente, âmbito fechado):** o limiar das 10 h, a ordem no
"Dentro dos limites?", a promoção e os "2 em 7" estão certos; 29 690 serviços sem pernas erradas comparados com o código de
antes: 0 diferenças. Achou cinco defeitos pontuais, corrigidos com teste: o máximo possível não contava com a aclimatação
por saber (dava "excede" fora da base sem o ser em todas as leituras); a discrição declarada transformava o incerto em
"excede"; o prolongamento entrava como leitura possível mesmo com dois prolongamentos certos antes (devia ser "excede"); o
repouso antes de um serviço sem apresentação usava o mínimo de uma leitura só; e a voz e o cartão da véspera do Início
diziam "repouso curto" no caso incerto. Estes cinco já não tiveram uma passagem independente a seguir (`npm test` verde e a
comparação motor antigo/novo repetida: 0 diferenças).

**Ficou por tratar (na lista do que falta, grupo 2):** um serviço já guardado com as pernas erradas só se corrige pela
importação (no Detalhe só se registam a 1.ª saída e a última chegada reais); entre dois SERVIÇOS do mesmo dia o limiar
intervalo/repouso é o do caso (12 h na base), não as 10 h das pernas e da leitura do calendário; o serviço e o voo de um dia
assim contam pelo máximo (certos, não "incertos"); a cadeia (`legsChainMs`) passa para o dia seguinte uma perna com mais de 3 h
de sobreposição (voo "depois da meia-noite" inventado nesse caso); corrigir na folha um dia assim volta a aparecer em cada
sincronização enquanto o calendário estiver errado; um serviço posto à mão SEM pernas passa a "alterado" se o tempo de voo do
calendário for diferente; uma alteração só de pernas entra no arquivo de alterações sem mostrar o que mudou; no PDF, pernas
fora de ordem (10:00–15:00 e 09:00–11:00) ficam dois serviços; dois SERVIÇOS do mesmo dia com horas sobrepostas; no Detalhe,
"Calços até às" de um PSV incerto sem dizer "(garantido)".


## 2026-11-11 (noite, 7) — "Testar o calendário": os estados do Início com serviço hoje (Opus 5.5) — eventos SINTÉTICOS

Calendário "CrewPact Teste" com eventos sintéticos (EZY7841/7842 LIS-FNC-LIS, ADTY LIS, SEP TRAINING LIS), a mudar as horas
entre rondas. **Visto no iPhone ✅ (o Nuno):** antes do report · em voo (com e sem report) · entre setores · pós-voo · pernoita
(escura, hotel guardado, tempo de amanhã) · standby no aeroporto · formação · a linha do mês quando há um só cartão · VoiceOver
em português no Início · letra grande. As contas conferidas no ecrã: PSV, limites (report + máximo), margens, fim de serviço (+30 min), repouso
mínimo na base (12 h) e fora (10 h, ORO.FTL.235), per-diem, pernoita e standby (2 setores nominais), formação (3), o mês, e as
9 h dos 7 dias (5 h 25 de hoje + 3 h 30 do dia 5 = 8 h 55).

**Corrigido nesta sessão:**
- **Em voo sem report:** o cartão ficava só com o título → partida — duração — última chegada.
- **Em voo, a linha pequena** (Nuno: "o tripulante quer ver"): "próximo setor às 19:50 · última chegada 21:35" (a margem era até
  à última chegada, mas a hora não aparecia); sem uma 2.ª fila de horas. **O limite depois da meia-noite** diz "limite · amanhã".
- **Nunca vazio** (Nuno: "sim"): num estado com serviço, se a folha fica com um só cartão, junta-se a linha do mês. A baixa fica
  de fora. Golden: 226 ✓.
- **VoiceOver lia português com a voz inglesa:** na Expo Go a app corre dentro da Expo Go (só inglês) e o projeto não declarava o
  português. `app.json` → `CFBundleDevelopmentRegion` pt-PT + `CFBundleLocalizations` (pt-PT, en) — vale no dev build e na
  App Store; e `accessibilityLanguage` pela língua da app no Início, nos cartões, na barra de abas e no sino (vale já na Expo Go
  e para quem escolhe inglês na app).

**Achados que ficam para uma sessão Fable 5.2 (golden primeiro), escritos na lista do que falta:** pernas sobrepostas inventam
uma pausa de 23 h (`splitFromLegs`); a mudança de uma perna do meio não se deteta na sincronização (`diffDuty`).

**Falta:** disrupção (precisa de um atraso real no voo ao vivo) · aterrado antes do sign-off · hora Zulu (verão ou fora de Lisboa)
· iPhone pequeno · os outros ecrãs com `accessibilityLanguage` (na Expo Go ainda falam com a voz inglesa) · no dev build, confirmar
o VoiceOver em português na app toda. Os eventos sintéticos podem ficar no "CrewPact Teste" (ou apagar).

## 2026-11-11 (noite, 6) — "Testar os estados" do Início 3.0 no iPhone (Opus 5.5) — 1.ª ronda

**Visto no iPhone ✅ (o Nuno: "tudo ok"):** o estado real de hoje · configuração · folga · véspera e hoje antes do report (com
o voo de exemplo, porque a conta de teste não tem serviços nos próximos dias) · fecho do mês (as parcelas somam o total:
7 726,08 + 483,37 + 322,24 + 1 386,73 + 60,00 = 9 978,42 €) · férias · baixa (evento de teste) · documento a caducar
(validade de teste a 6 dias) · a barra de abas A de dia e de noite.

**Corrigido no iPhone:**
- **"Ver um exemplo" fazia a página subir 6 pt:** o sino (44) dava lugar à pílula "Exemplo · sair" (38). A fila das pílulas
  tem agora sempre a altura do sino.
- **As pílulas saíam cortadas** ("Novem…", "fecha em 19…") quando não cabiam as três. Nunca se cortam: se não cabem, sai a de
  contorno (a secundária). Medido com as larguras da Hanken: com o sino cabem em todos os estados, também a 375; só o modo
  exemplo pode tirar a de contorno.
- **O último algarismo do número gigante saía cortado** (o "8" de "9 978"): o aperto entre letras (−0,046 em) também conta
  depois da última e o iOS cortava-a. Devolve-se esse aperto à direita da caixa (e a conta da largura inclui-o; quatro
  estados descem um degrau do tamanho quando os factos estão apertados, todos cabem).
- **Estado forçado sem serviço caía num ecrã de recurso** ("A ler a escala" e um "—" a 86 pt que parecia uma barra). Hoje,
  véspera e disrupção sem serviço, baixa sem dia de episódio, pós-voo sem o dia fechado e pernoita sem a estação mostram
  agora a FOLGA honesta. Golden: 220 ✓.
- **O voo de exemplo dizia "2 setores" com uma só perna** (LIS → FNC; vinha do v6): passa a 1 setor.
- **Os 60,00 € de diferença** entre o fecho (9 978,42) e as férias (9 918,42), 5 minutos depois: eram os dados da conta a
  mudar entre as leituras (o Nuno confirmou que o fecho e os Números batiam certo); não há diferença entre estados.

**Falta ver no iPhone (precisa de um serviço hoje no calendário → sessão "testar o calendário", eventos sintéticos):** em
voo · entre setores · aterrado · standby · formação · disrupção · pós-voo · pernoita · a hora Zulu (só no verão ou fora de
Lisboa). E, em todos: letra grande, VoiceOver e iPhone pequeno.
- ~~Para depois: a atualização da Expo 58.0.23 → 58.0.24 (e 18 pacotes)~~ — feita a 2026-11-14 (58.0.25, 19 pacotes; ver
  "O QUE FALTA" §1). Fica a regra: nunca `npm audit fix --force` (sobe pacotes por cima das versões da Expo).

## 2026-11-11 (noite, 5) — Início 3.0 "cartões de cor" CONSTRUÍDO (Opus 5.5) — falta o iPhone

Construído a partir do esboço aprovado `design/inicio-cartoes.html` (plano da entrada "noite, 4"). Nada foi visto no
iPhone: só testes, o pacote iOS (`expo export`, compila) e um desenho feito a partir do código.

- **O que ficou no código:**
  - `data/homeCards.js` (novo, PURO): de um estado e dos factos já calculados dá o topo (pílula, número em duas linhas,
    dois factos) e os cartões. Nenhum número novo: os factos vêm dos motores de sempre (crewState, FTL, dutyLine,
    restUntilAfter, monthStats/monthSplit, serviceMoney, liveFdpVerdict).
  - `scripts/homecards.test.js` (novo golden, `npm run test:homecards`, na suite antes do guardião — são agora 33): os 16
    estados do esboço com os dados de teste do esboço + as regras (nada se repete entre o topo e os cartões · nunca mais de
    dois cartões grandes · com um aviso o 2.º passa a linha fina · o selo entre duas horas é o intervalo · € com cêntimos ·
    "estimado · bruto" · Incerto com o que falta e "Completar" · o número e os factos cabem a 390 e a 375) + inglês + um caso por achado da revisão. 206 ✓.
  - `data/fontMetrics.js` (novo): as larguras da Hanken lidas do `.ttf`. O número gigante começa em 86 e desce de 2 em 2 até
    60 até os dois factos caberem ao lado (o esboço fazia o mesmo no navegador). Medido: a 390 só o pós-voo (70), a
    configuração (70) e o documento (80) encolhem.
  - `components/HomeCards.js` (novo): topo, cartão grande, linha fina, linhas (parcelas, passos), texto. O cartão inteiro
    abre o detalhe; partilhar e a barra de ação são botões à parte (o VoiceOver chega aos três).
  - `screens/HomeScreen.js`: os cálculos de cima ficaram; a apresentação foi reescrita (1909 → ~1130 linhas). Saíram do
    Início: a placa do painel, os dígitos Solari, a frase da voz (o esboço não a tem; `stateVoice` e o seu golden ficam no
    código, sem uso no ecrã), os secundários em mosaico, as 3 teclas e o tempo no topo. O tempo só se pede na pernoita (o
    facto "7° · amanhã · chuva").
  - `components/TabBar.js`: a barra A (cápsula neutra, a aba ativa numa pílula clara, o ＋ redondo de tinta).
  - `components/NotificationsBell.js`: variante redonda de 44 com a contagem a laranja. `data/constants.js`: `CARD`, `TXT3`,
    `RADIUS.sheet` (32). `ftl/index.js`: só se exportou o `splitFromLegs` (para o "repartido" do cartão; nenhuma conta mudou).
  - `scripts/citacoes-tap-ftl.test.js`: a verificação "o € do mês diz bruto" passou a ler `data/homeCards.js` (o texto mudou de ficheiro).
- **Diferenças ao esboço, de propósito:** (1) a folga a menos de 48 h continua a contar em HORAS (regra da auditoria do
  tripulante de 2026-11-04; o esboço mostrava "2 dias" com 40 h pela frente); (2) "Certificado médico caduca em", sem
  artigo (o artigo muda com o documento: o/a); (3) o standby diz "PSV estimado a 1 setor (225) · confirma na Simulação" em
  vez de "não chamado até agora" (a estimativa tem de dizer que o é); (4) dois pares de contraste corrigidos: o rótulo do
  cartão a 80 % (a 72 % o laranja dava 4,35) e as abas inativas #5E5E57 (o #77776F dava 3,93); (5) o per-diem do dia aparece
  como pílula verde no cartão do dia de serviço quando o acordo o dá (o esboço não o mostrava; o v6 mostrava-o num secundário).
- **Revisão independente (subagente Opus, sem as minhas conclusões) — 9 achados, todos corrigidos e com caso no golden:**
  (1) o posicionamento de hoje ficava preso em "Report às" (o ecrã trata-o como serviço sem fases, o homeCards tratava-o
  como voo) → agora "Termina às", com a cor de voo; (2) na disrupção o PSV com o atraso aparecia como facto → "projeção:"
  e "PSV projetado" enquanto o último setor não aterra (como no v6); (3) pernoita num dia com 2 serviços perdia o hotel e
  o € da noite → já não dependem da hora do fim do repouso; (4) o "Incerto" desaparecia depois do report → continua (com
  "Completar"); (5) um serviço que só está no calendário perdia a hora do fim → vem do calendário; (6) depois de aterrar o
  PSV continuava a contar → fecha nos calços do último setor; (7) o "Completar" dentro de um cartão tocável ficava fora do
  alcance do VoiceOver → a ligação é um botão próprio e o cartão deixa de ser um botão inteiro; (8) sem hora de report,
  depois da partida, voltou "sem hora de report — PSV não calculado"; (9) um repouso que acaba daqui a 2 dias ou mais
  (noites da rotação) diz o dia ("cumprido · dom 15").
- **A hora Zulu do report — decidido pelo Nuno (opção A, depois do Mobbin e das medidas):** um 3.º facto na coluna ao lado
  do número, "04:15Z · report em UTC", SÓ quando é diferente da hora local (verão em Portugal, pernoitas fora, longo curso)
  e só quando o número grande é o report (antes do report, véspera, pernoita). O fuso é o do aeroporto de partida
  (`airportZulu`, como no v6). Medido: não encolhe o número nem acrescenta altura (3 factos = 135 pt ao lado de um número
  de 155; no desenho feito a partir do código a folha fica onde estava). Recusadas: ao lado do sítio na 2.ª linha (na
  pernoita em LGW o número encolhia de 86 para 80, 74 no iPhone pequeno) e uma linha por baixo do número (+24 pt; o Incerto
  tem 23 livres). Refs: Tide Guide no Mobbin (hora + "• UTC−7"; a hora local pequena por baixo da principal) — as apps de
  passageiros não mostram UTC e o Mobbin não tem apps de tripulantes. Golden: 214 ✓.
- **Medido no desenho feito a partir do código** (saída real do `homeCards` no CSS do esboço, 390 × 844): os 18 casos cabem
  sem deslizar; o mais apertado é o Incerto (23 pt livres), depois o fecho (32) e o pós-voo (37).
- **Por fazer:** "testar os estados" no iPhone (guião reescrito em `docs/verificacao-device.md`), com letra grande, VoiceOver
  e o iPhone pequeno; a altura das linhas do número (`GIANT_LINE` em `components/HomeCards.js`) afina-se no iPhone; o
  movimento (skill `animacoes`, depois de a página estar certa); levar a linguagem aos outros ecrãs, um a um, com Mobbin.

## 2026-11-11 (noite, 4) — Início novo: a direção "cartões de cor" (Fable 5.2) — só esboços, nada no código

**ESBOÇO APROVADO pelo Nuno ("sim", 2026-11-11).** Acaba a fase de design do Início; a seguir é a construção.

**PRÓXIMA SESSÃO — construir o Início 3.0** (sessão nova; pelo método: Opus 5.5, esforço Extra — é a base de uma linguagem
nova). Ler primeiro `design/inicio-cartoes.html` e `docs/design-system.md` §14. O que fica e o que muda:
- **Fica:** o motor dos estados (`cs.state` em `screens/HomeScreen.js`, `data/today.js`), as frases, todos os cálculos e as
  folhas que o Início abre. Nenhum número novo: o que os cartões mostram já existe no ecrã de hoje.
- **Muda:** a pele e a anatomia do Início (`screens/HomeScreen.js`, 1909 linhas) e a barra (`components/TabBar.js`).
- **Ordem proposta:** (1) tokens em `data/constants.js`: as cinco cores dos cartões de dia e de noite, o raio 32 da folha,
  os estilos de texto em Hanken para título de cartão e facto; (2) uma função pura que, de um estado, dá o topo e os
  cartões (o que é o número, os dois factos, os cartões e a ordem), com teste golden ANTES, a trancar as regras do esboço
  (nada se repete, o selo é o intervalo, "incerto" com o que falta, "estimado · bruto", cêntimos); (3) os componentes
  (topo, cartão, linha fina, barra de ação, pílula do ganho) e a barra em cápsula; (4) o `HomeScreen` estado a estado,
  com `FORCE_HOME_STATE`; (5) `npm run test:design` (o roquete só desce) e `npm test`; (6) atualizar o guião
  `docs/verificacao-device.md` e ver no iPhone ("testar os estados"), incluindo letra grande e VoiceOver.
- **Estados do esboço que hoje não são estados próprios no código** (confirmar ao construir): Formação e Documento a
  caducar existem nas fichas da Living Interface; "Incerto" é uma variante de qualquer estado, não um estado.
- **Movimento:** nada foi desenhado. Decidir com a skill `animacoes` depois de a página estar parada e certa.
- Os esboços recusados foram para `design/arquivo/`.

- **Porquê:** o estado mais cheio do Início v6 (em voo, com pernoita e aviso) pede 771 pt em 714 (medido no desenho feito a
  partir do código, não no iPhone). O Nuno trouxe 22 referências (`referencias/newref`) e pediu uma página que aguente todos
  os estados, "algo uau, e bom para o utilizador", para depois refazer a app a partir daí.
- **Recusados pelo Nuno:** `design/inicio-v7.html` (faixas) e `design/app-painel-instrumento.html` (painel de abas + linhas:
  "tem coisa a mais", a arrumação, as linhas por baixo). Ficam como registo: `inicio-alternativas`, `inicio-instrumento`,
  `inicio-uau`. As 3 teclas do fundo do v6 deixam de ser obrigatórias (Nuno).
- **Escolhido: `design/inicio-cartoes.html`** ("gostei deste"). Pílula do estado + número gigante em duas linhas + dois
  factos ao lado; folha branca com o cartão do momento e o do que vem a seguir. A cor é o tipo: areia = voo, salva =
  repouso/pernoita, lilás = serviço em terra, neutro = dinheiro, laranja = atenção. Regra da quantidade: o essencial e dois
  ou três factos.
- **Regras fixadas no esboço:** nunca mais de dois cartões grandes (com um aviso, o segundo passa a linha fina) · a segunda
  linha do número é a tinta quando é o sítio e a cinzento quando qualifica ("estimado", "fechado", "livre", "de 22") · o
  repouso mostra o intervalo real, o mínimo da lei vai na linha pequena · a ação com nome é uma barra ao fundo do cartão
  (Nuno), partilhar é o ícone do canto · **nada se repete:** o topo é o próximo marco, o cartão é o resto do dia (em voo, o
  topo é o setor e o cartão é o dia de serviço do report ao limite do PSV) · **o dinheiro que entra vai sempre a verde numa
  pílula branca**, em qualquer cor de cartão · fecho do mês: valor inteiro com cêntimos, "estimado" por baixo, as parcelas
  somam o número de cima, "Como é calculado?".
- **Barra de abas: a A** (Nuno: "A.") — cápsula com as 4 abas (a ativa numa pílula clara) + o ＋ num botão redondo. A barra
  plana com fio vinha do desenho anterior.
- **Revisão dos estados (Nuno: "vê se é preciso afinar mais algum estado") — corrigido:** a pernoita mostrava "+142,30 €"
  (era o dia todo; a noite rende 45,40 €) · folga "daqui a 2 dias" com o serviço a 3 dias · o selo entre duas horas passa a
  ser sempre o intervalo entre elas (o PSV e o limite vão na linha pequena, em h:mm como na app) · "Vais receber cerca de"
  → "Ganhos brutos do mês" e "estimado · bruto" em todo o lado (a app já o diz, A-198) · disrupção dizia "prevista" duas
  vezes · folga vazia dizia "hoje" duas vezes · a configuração tem as três ações da app (ligar, PDF, exemplo) · a véspera
  passa a pernoita a linha fina · letra mínima 11, tamanhos e espaços da escala do design system, sino a 44.
- **Quatro estados que faltavam, desenhados:** Incerto (falta um dado: "Incerto" no lugar do número, o que falta na linha
  pequena, barra "Completar"; o mês com mínimo e máximo), Formação, Documento a caducar (≤ 7 dias toma o topo) e Baixa (texto
  do acordo, Art. 48.º). São 16 estados.
- **Medido no esboço (390×844, 714 pt úteis):** os 16 estados cabem (os mais apertados: pós-voo e fecho do mês, 32 pt
  livres). Contraste WCAG calculado na página: 12 pares passam (o mais baixo: a segunda linha a cinzento, 3,24 para 3
  pedidos em texto muito grande; o verde na pílula branca 6,31). **Não visto no iPhone; não testado com letra grande nem
  VoiceOver.**
- **Decidido pelo Nuno ("faz o recomendado" · "sim" · "sim"):** (1) **iPhone pequeno (375×667):** a folha desliza; o topo
  e a barra ficam; medido com `?se=1`: 11 dos 16 deslizam (5 a 104 pt) e o primeiro cartão vê-se inteiro em todos. (2) **A
  letra:** Hanken Grotesk em tudo; o design system mudou (`docs/design-system.md` §14, "Direção 3.0"); a Barlow sai de cada
  ecrã quando esse ecrã migrar — os tokens do código (`TXT`, `PELE_FONT`) NÃO foram tocados. (3) **Pílulas do topo:** a do
  estado não se toca; a de contorno abre esse dia na Escala.
- **Barra de abas: a A** (Nuno: "A.") — cápsula com as 4 abas (a ativa numa pílula clara) + o ＋ num botão redondo. A barra
  plana com fio vinha do desenho anterior.
- **Revisão dos estados (Nuno: "vê se é preciso afinar mais algum estado") — corrigido:** a pernoita mostrava "+142,30 €"
  (era o dia todo; a noite rende 45,40 €) · folga "daqui a 2 dias" com o serviço a 3 dias · o selo entre duas horas passa a
  ser sempre o intervalo entre elas (o PSV e o limite vão na linha pequena, em h:mm como na app) · "Vais receber cerca de"
  → "Ganhos brutos do mês" e "estimado · bruto" em todo o lado (a app já o diz, A-198) · disrupção dizia "prevista" duas
  vezes · folga vazia dizia "hoje" duas vezes · a configuração tem as três ações da app (ligar, PDF, exemplo) · a véspera
  passa a pernoita a linha fina · letra mínima 11, tamanhos e espaços da escala do design system, sino a 44.
- **Quatro estados que faltavam, desenhados:** Incerto (falta um dado: "Incerto" no lugar do número, o que falta na linha
  pequena, barra "Completar"; o mês com mínimo e máximo), Formação, Documento a caducar (≤ 7 dias toma o topo) e Baixa (texto
  do acordo, Art. 48.º). São 16 estados.
- **Medido no esboço (390×844, 714 pt úteis):** os 16 estados cabem (os mais apertados: pós-voo e fecho do mês, 32 pt
  livres). Contraste WCAG calculado na página: 12 pares passam (o mais baixo: a segunda linha a cinzento, 3,24 para 3
  pedidos em texto muito grande; o verde na pílula branca 6,31). **Não visto no iPhone; não testado com letra grande nem
  VoiceOver.**
- **Por decidir:** (1) **iPhone pequeno (375×667, medido com `?se=1`):** 11 dos 16 não cabem sem deslizar (faltam 5 a
  104 pt) — a folha desliza nesse tamanho, ou o segundo cartão passa sempre a linha fina; (2) **a letra dos títulos:** o
  esboço usa Hanken em tudo; o design system manda Barlow nos títulos e nos números (`TXT.title`, `TXT.num`) — ou muda o
  design system, ou o esboço; (3) o que fazem as pílulas do topo ao toque (proposta: a do estado não faz nada; a segunda abre
  o dia na Escala).
- **Mobbin (ligações no esboço):** Lloyds e DoorDash (total e parcelas), Amie e Structured (blocos de cor com duração),
  Singapore Airlines e American Airlines (ecrã vazio), Fresha, Truecaller e Shop (barra em cápsula).
- **Outra coisa desta sessão:** `CLAUDE_CODE_SUBAGENT_MODEL=opus` no `settings.json` global (os subagentes sem modelo
  explícito deixam de herdar o Fable); pesquisa continua em Haiku.

## 2026-11-11 (noite, 3) — Pesquisa do grupo 5 (3 agentes de pesquisa Haiku; fontes conferidas pelo Fable 5.2)

- **Tipo de horário irregular:** Irlanda = matinal, com documento oficial (IAA, OAM 06 de 11.08.17, lido e guardado em
  `fontes/autoridades/`). ANAC e Austro Control: não encontrado. Malta: não confirmado (o site recusa a leitura). Nada mudou
  no código: falta saber sob que certificado voam os tripulantes da Ryanair em Portugal; a app continua a avaliar os dois tipos.
- **EASA:** a discrição do comandante conta do quadro do 205(b)(1), sem o prolongamento (FAQ 47599, guardada em
  `fontes/easa/`) — é o que a app já faz; sai da lista do advogado. As outras duas dúvidas não têm FAQ.
- **Salário mínimo de 2027:** ainda não publicado (pista de imprensa: 970 €). Voltar a ver no fim de dezembro.
- **Plataforma europeia de litígios:** encerrada a 20 de julho de 2025 (Regulamento (UE) 2024/3228, guardado em
  `fontes/eu/`). A frase que remetia para ela saiu do rascunho dos termos (§12) e a pergunta A2.4 do pacote foi reescrita
  (Word gerado de novo). **Os termos publicados no site só mudam quando o Nuno os republicar** ("vamos às leis").
- **Tabela geotime do ROV da TAP:** não é pública.
- Pormenor em `docs/pesquisa-pendente.md` (secções 4, 5 e a nova 6).

## 2026-11-11 (noite, 2) — "Sem telemóvel": os cálculos raros do grupo 2 (Fable 5.2)

- **TAP, serviço em terra fora da base:** conta no dia de calendário DA BASE (cabine Cl. 7.ª, pilotos RUPT Cl. 6.ª, n.º 9), como
  os voos. O sítio é o da última chegada (até 14 dias antes); as horas da escala são as de lá. Exemplo do teste: formação em
  São Paulo às 22:00 de lá = 01:00 de Lisboa → o dia seguinte. Na base, sem base ou sem sítio: o dia da escala, como antes.
  Dinheiro 166 ✓.
- **Simulação mais rápida (era "TAP ~45 ms por cálculo"):** o que só depende da escala guardada (os avisos de recuperação e os
  problemas dos limites TAP sem o simulado) calcula-se uma vez por abertura do formulário (`ctx.memo`), não a cada tecla. Com
  um ano de escala: TAP de 49 para 24 ms, easyJet de 22 para 12 ms; o resultado é igual com e sem memória (teste).
- **Cabine → piloto na mesma companhia:** não é erro de código, é dúvida jurídica (saída ou continuidade) → pergunta D28 do
  pacote; a app continua a seguir a continuidade (a leitura que não inventa um acerto de saída).
- **O dia da saída de uma companhia:** não se resolve sem o perguntar (a linha do tempo guarda o mês) → passou para os
  "Campos por fazer (com Mobbin)".
- **Plataforma, não feita sem telemóvel:** a navegação v7 muda o comportamento do `navigate` e tem de ser vista no iPhone
  (regra 7: versões nativas só as do `expo install`); o "Secure email change" e o modelo de e-mail fazem-se no painel do
  Supabase; apagar as tabelas órfãs é irreversível — nenhum código as usa (conferido), e o SQL, para o Nuno correr no
  editor SQL do Supabase se quiser, é `drop table if exists public.rest_periods;` e
  `drop table if exists public.user_additional_roles;`; a pasta `android/` é local (está no `.gitignore`).

## 2026-11-11 (noite) — Importação e formulário (Fable 5.2) — o Nuno: "sim"

- **Ordem das pernas (A-249, A-250):** `aggregateLegs(legs, { report })` deixou de ordenar pela hora do relógio — com a
  apresentação, pelos minutos depois dela (3 h de folga para trás); sem ela, o serviço começa depois do maior intervalo sem
  voo; uma perna à mão (sem horas) fica onde foi introduzida. O formulário guarda as pernas pela MESMA ordem da rota (antes a
  rota era reordenada e as horas ficavam pelo índice). Exemplo do achado: LIS-FNC 22:30 + FNC-LIS 01:05 dava "FNC-LIS-FNC"
  (pernoita a mais, +157,50 € no comandante).
- **Durações pelo tempo decorrido (A-251, A-179):** `serviceRealMin` (data/zulu.js) — os minutos de cada perna e o PSV pelos
  instantes (o fuso de cada aeroporto no seu dia), não pela diferença dos relógios. LIS 10:00 → TLV 17:50 = 5:50 (dava 7:50);
  LIS 10:00 → PDL 11:20 = 2:20 (dava 1:20). Usam-no o formulário (Block hours, Duty hours e o `flight_minutes` que se grava) e
  o "Registar as horas reais" do Detalhe (`realTimesPatch` com a data).
- **Dois erros encontrados pelo caminho:** (1) no formulário, mudar a hora de uma perna importada deixava a Zulu antiga do
  calendário — o PSV ficava o do plano (chegada 12:20 em vez de 10:20: PSV 4:20 em vez de 6:20); a Zulu da hora editada passa
  a sair. (2) uma perna detetada pelo histórico ou pela API trazia a Zulu de OUTRO dia (hora de verão diferente = 1 h ao
  lado); `legForDate` tira-a quando o fuso do aeroporto é conhecido.
- **O sítio não bate (pendência de 2026-11-04):** aviso novo `placeGap`, "incerto" — "parte de LIS, mas o serviço de 10/3
  acabou em LGW — falta um posicionamento na escala?". Na importação cada dia olha para trás; na Simulação também para o
  serviço seguinte. Só serviços com sítio (pernas ou rota), até 7 dias de intervalo. Cita ORO.FTL.235(a)/(b) (o repouso
  depende de onde se está); a app não inventa a viagem.
- **Riscos do bloco 4:** R6 (1.ª parte) a folha de importação mostra "Incerto — …" (só mostrava o "⚠ excede"); R8 depois de
  corrigir um candidato a verificação corre outra vez para todos (`verifyCandidates`); R10/R11 o papel, a folga trabalhada, os
  casos especiais e o alojamento seguem o SERVIÇO em que foram registados (casam-se principal e extras lidos com os
  guardados; um serviço único por casar de cada lado é o mesmo com a hora mudada), e a pernoita ligada à mão numa formação
  fica; R12 fechado sem código (um candidato sem rota fica "a corrigir" e não entra; o formulário recalcula a pernoita pela
  rota corrigida).
- **Revisão independente (agente Opus, só com o código) — 6 erros confirmados, corrigidos no mesmo dia:** E1 sem apresentação,
  um repartido com a pausa maior ao meio do dia começava à tarde (regressão minha) → sem apresentação vale a ordem do relógio,
  a menos que o intervalo da noite tenha menos de 8 h; e a apresentação escrita DEPOIS das pernas volta a ordená-las (na
  Simulação; na correção de um candidato não, que já vem na ordem da escala). E2 um principal lido sem par apagava o papel, a
  folga trabalhada, os casos especiais e o alojamento (regressão minha) → casa-se também por tipo, o principal sem par
  substitui o principal como sempre foi, e a folga trabalhada é do DIA (fica no principal se o serviço dela saiu da escala).
  E3 aviso do sítio falso com um posicionamento sem rota pelo meio. E4 aviso do sítio em falta quando o dia seguinte já está
  guardado e é lido igual → o aviso fica no dia novo. E5 um aeroporto do meio sem fuso: o PSV do formulário caía no relógio
  (o motor usa as pontas) → igual ao motor. E6 `legForDate` tirava a Zulu só de uma ponta → as duas ou nenhuma. O formulário
  bate com o motor (`ftlForDuty`) em 25 casos conferidos pelo revisor.
- **Os 4 riscos da revisão, corrigidos a seguir (o Nuno: "vamos corrigir isto"):** (1) depois de corrigir um candidato a
  lista volta à ordem da 1.ª leitura (`sortCandidates`: um aviso novo sobe para junto dos avisos). (2) Com a apresentação e a
  data, a ordem das pernas é pelos INSTANTES (o fuso de cada aeroporto): experimenta-se cada perna como 1.ª e fica a que sai
  em 1.º com a partida mais perto depois da apresentação — LIS→SIN e de lá às 07:30 já não troca; 356 ordens baralhadas de 12
  serviços (Açores, leste, oeste, noite, repartido, mudança de hora) deram todas certas; sem fuso em alguma perna, o relógio.
  (3) A cauda de um posicionamento (o sign-off é a chegada do DH) conta pelo tempo decorrido, no MOTOR e no formulário
  (ORO.FTL.215(b)): LIS-OPO e depois DH para PDL dava 4 h de serviço, são 5 h. `ENGINE_VERSION` 11 (o dayLog recalcula-se). O
  posicionamento sozinho e o DH antes de operar já estavam certos (conferido). (4) O papel, a folga trabalhada, os casos
  especiais e o alojamento escritos na correção da importação gravam-se no serviço principal (só o que foi escrito: vazio não
  apaga o guardado), e a verificação da folha usa o alojamento escrito.
- **Os dois limites que ficavam (o Nuno: "como corrigimos isso?"):** uma só ideia — o que está GUARDADO acompanha o
  candidato (`storedFacts`: o papel, a folga trabalhada, os casos especiais e o alojamento do serviço guardado que casa com
  cada serviço lido). (a) A verificação da folha conta com os casos especiais e o alojamento guardados (um repartido de
  11 h 30 com alojamento adequado guardado dava "incerto"; agora "dentro"). (b) A correção abre já com o que está guardado, e
  um serviço que passou pela correção leva a marca `edited`: manda o que lá ficou escrito e vazio APAGA o guardado (a marca
  não se grava nem entra no snap). Um serviço corrigido que passa a extra não perde o que se escreveu.
- **Testes:** flightDetect 55, zulu 47, FTL golden 545, completar 28, importação 135, Simulação 113; 34 suites verdes; export
  iOS ✓. **Nada visto no iPhone.**

## 2026-11-11 — Os grupos TAP e easyJet dos acertos de código (Opus 5.5 → Fable 5.2 a meio) — o Nuno: "vamos aos dois"

**TAP (5):**
- **Estadia depois de outro serviço:** a estadia conta do último VOO (ou posicionamento) do dia — uma assistência lá fora depois
  do voo apagava-a (`tapCalendarDays`).
- **Dias de calendário na hora da BASE** (cabine Cl. 7.ª "das 0h00 às 23h59, horas locais da base"; pilotos RUPT Cl. 6.ª, n.º 9):
  pelos instantes das pernas (`baseDaysOf`); sem pernas com horas ou sem a base, as horas da escala (como antes). `baseAt` passa
  a `monthlyAe`, `aeMonthTotal`, `serviceMoney`, `payStatus`, estatísticas e ecrãs. Golden: GRU 21:00 de 4/4 = 01:00 de Lisboa de
  5/4 → 3 A + 2 B (dava 4 A + 1 B).
- **Doença:** `sickDays` regista-se nos dois acordos (estado do Início, suspensão); sem prestação em € — a base dos dias de baixa
  fica incerta, de base − dias × base ÷ 30 ao máximo, motivo `tapSick` (a TAP paga o líquido ou completa a Segurança Social).
- **AC2 por cancelamento tardio** (cabine Cl. 7.ª, n.º 2, a)): extra `lateCancelDays` à AC2; num dia com voo não conta (n.º 3).
- **Prestação retributiva complementar** dos pilotos (regulamento de retribuições, Cl. 10.ª): menos de 5 dias de per diem A/B
  (ou simulador como verificador) → o per diem A por dia em falta; com férias, baixa ou entrada no mês → só como máximo
  (`prestCompl`; linha Extras dos Números).

**easyJet (4):**
- **Ano da saída** ("proporcionalmente nos anos de contratação e cessação", Cl. 51.ª/1 e Art. 36.º/1; TAP Cl. 17.ª e Cl. 8.ª/2):
  `leavingAt` + `serviceEnd` nos quatro acordos — o Natal no mês da saída pelos meses do ano; as férias (easyJet) entre a leitura
  do acordo e a do CT art. 245.º (vencidas + proporcionais), certo e máximo. **Erro maior apanhado:** os meses de uma companhia
  ANTERIOR usavam a data de entrada da atual → os anos passados na antiga ficavam SEM subsídios; agora a linha da companhia dá
  a entrada e a saída de cada mês (`companySpanAt`, `tenureAt` nas estatísticas; os Números passam `companyHistory`).
- **WFLY + DDO/IDO no mesmo serviço** (cabine Cl. 67.ª/5): `dayOffWorked` aceita `wfly+ddo` e `wfly+ido`; Completar ganha as duas
  opções; o formulário mostra o WFLY sem desfazer a combinação.
- **Formação fora da base** (cabine Cl. 56.ª "em voo, formação e outras funções"): `awayNights` com `throughGround` — os dias de
  terra entre dois serviços com rota não quebram a estadia; pilotos como estavam (Art. 39.º "entre serviços de voo", D15).
- **Média das variáveis:** não se resolve por código — a Cl. 51.ª/2 dá o período (12 meses) mas nenhum acordo diz as rubricas →
  pergunta D26 do pacote; a nota do subsídio diz o que falta.
- **Pacote:** D24–D27 novas, Word gerado.
- **Revisão independente (os 3 commits + o do mês da entrada):** 14 erros confirmados, todos corrigidos com golden primeiro —
  (1) Natal com baixa no ano da saída/entrada: as reduções SOMAM-SE (meses − dias suspensos ÷ dias do ano, `servedShare`), não se
  multiplicam; (2) as baixas e as férias de OUTRA companhia já não mexem nos subsídios desta (`tenureEvents`); (3) TAP na saída:
  as férias vencidas dão o subsídio inteiro (AE Cl. 22.ª, n.º 6/n.º 3), o proporcional do ano como máximo; (4) as férias da
  companhia anterior tiravam o subsídio de férias da TAP; (5–6) entra e sai no mesmo ano: junho nunca além da saída, e a saída
  paga o resto como certo (`leavingAt` com `juneFrac`/`venc`; CT art. 245.º, n.º 3 no ano seguinte ao da admissão); (7) baixa
  TAP no mês da entrada pela base inteira ÷ 30; (8) prestação complementar com formação sem tipo: os três casos juntos (certo
  945, máximo 1 012,50), e só certa num mês passado com escala antes dele; (9) cancelamento tardio num dia com complemento:
  o maior, e um por dia; (10) RDP não soma com DDO nem com WFLY+DDO/IDO; IDO antes de DDO; (11) o sino com a entrada e a saída
  da companhia do mês; (12) o serviço TAP acaba aos calços + 30 min ou no sign-off se for mais tarde; (14) o 1.º mês de uma
  companhia anterior conta inteiro. Itens repetidos no mesmo mês juntam-se (`mergeItems`); os motivos do incerto somam-se
  (`reasons`); o art. 245.º do CT entrou em `fontes/pt/` (do mesmo PDF oficial, SHA conferido). O revisor confirmou sem erros:
  os dias na hora da base, a doença TAP no total do mês e do ano, o `dayOffWorked` composto e as noites de formação.
- **Os três que ficavam (o Nuno: "vamos ao que falta"):** (a) a Disrupção, os Relatórios e a Auditoria já não sugerem o RDP de
  um serviço com DDO ou de um WFLY que entrou na folga (`disruptionsByDuty` com `duties`; a mesma regra dos eventos,
  `rdpBarredBy`); (b) o valor de cada serviço TAP soma ao mês — o dia de calendário é do 1.º serviço que o toca (`owners`;
  `serviceMoney` com `duties` no Detalhe, na Escala e no Início); (c) prestação complementar: a baixa do 11.º ao 50.º dia do
  ano conta como disponível (Cl. 10.ª, n.º 2, b)) → só os 10 primeiros dias, os que passam dos 50 e o mês a seguir deixam a
  prestação em dúvida.
- **Testes:** dinheiro 161, dinheiro a menos 279, stats 183, ae-golden, disruption; 34 suites verdes; export iOS ✓.
- **iPhone (sessão guiada, blocos 1 e 2 ✅; o Nuno adiou o resto):** dois erros só visíveis no telemóvel, corrigidos e
  confirmados lá — (1) a roda do dia saltava de 31 para 29 ao mudar para um mês de 30 (a lista encolhe e o iOS reajusta a
  posição; a coluna do dia passou a ouvir só o dedo); (2) "O calendário está errado?" → "Registar as horas reais" prendia o
  ecrã (a 2.ª folha abria com a 1.ª ainda a fechar, temporizador de 280 ms) → `PeleSheet.onClosed`. Na Escala há 4
  encadeamentos iguais com 320–350 ms que nunca prenderam — passar para o `onClosed` se algum falhar.
- **Números de um mês sem serviços (o Nuno: "convém mostrar"):** o ecrã vazio escondia o dinheiro, mas o vencimento base paga-se
  na mesma → com acordo e total > 0 fica o bloco do dinheiro e, por baixo, a nota "Sem escala neste mês" com "Ir para a Escala"
  (refs Mobbin: Cash App, Chime, Fiverr — o número no topo, uma frase e um botão). Sem acordo, o ecrã vazio de sempre.

---

## 2026-11-08 — C34 da cabine TAP: o "agora" pela leitura maior e o trimestre com as duas dúvidas (Opus 5.5) — o Nuno: "vamos a esses dois"

Os dois reparos que a 2.ª revisão dos "4 da triagem" deixou (R3: o Dia da cabine começa às 0h00 do sítio onde se descansa —
Cl. 4.ª, n.os 9 e 13 — e num voo entre fusos pela meia-noite há duas leituras, a da partida e a da chegada):
- **O "agora"** (o valor do período em curso nos Limites): só os 7 dias usavam a leitura maior; o mês, o trimestre e o ano (voo e
  serviço) ficavam pela hora da partida → agora todos pela MAIOR (no voo, cada ponta do intervalo da meia-noite pela maior), e o
  gráfico dos 7 dias também, ponto a ponto (o ponto de hoje = o "agora"). Golden: LIS→PDL a 31/03 23:30 → 00:30 locais, março
  94h25 ou 95h25 → o "agora" 95h25.
- **O trimestre com assistência em casa** (A-140: a 25 % "nos limites semanais, mensais e anuais", Cl. 17.ª, n.º 11 c); o
  trimestre não está na lista → 25 % ou 100 %): as duas dúvidas juntam-se no MESMO aviso — o certo é a leitura menor a 25 %, o
  possível a maior a 100 %; o motivo diz qual decide, ou os dois (`reasons`: hora local + assistência), e o texto diz os dois.
  Antes, se a leitura a 25 % já era incerta pela hora local, o máximo a 100 % perdia-se. Golden: 59 dias de escritório + 3
  assistências + o LIS→PDL → de 479h15 a 498h15, incerto pelos dois motivos (dava até 480h15).
- **Testes:** ae-tap-limits (+4); 34 suites verdes; export iOS ✓. Sem revisão independente (acerto pequeno, com os casos no
  golden). **Nada visto no iPhone.**

---

## 2026-11-08 — O mês da entrada pelos dias (Opus 5.5) — o Nuno: "corrige isso" · "Pedir o dia (Recomendado)"

**O problema:** o `serviceStart` guarda só o mês (`AAAA-MM-01`) → quem entra a meio do mês recebia na app o vencimento do mês
inteiro, e o mês da entrada contava inteiro nos subsídios do ano da admissão. **Decidido (Nuno):** pedir o DIA, opcional, com
Mobbin primeiro; até ser dado, o mês da entrada fica "incerto". **Feito (o motor):**
- `ae/tables.js`: `entryFrac` (a parte trabalhada do mês da entrada: com o dia, (dias do mês − dia + 1) ÷ dias do mês; sem ele, de
  1 dia ao mês todo), `admissionRange` (a fração do ano da admissão, certo e máximo — "proporcional nos anos de contratação",
  Cl. 51.ª/Art. 36.º; RRRGS Cl. 8.ª/17.ª; CT art. 263.º, n.º 2, a)) e `entryMonthBase` (o vencimento do mês da entrada: base ÷ 30
  × os dias desde a entrada, nunca mais do que o mês — a convenção dos acordos já usada na doença; no pacote do advogado).
- Os quatro acordos: Natal e férias do ano da admissão com o certo e o máximo e a marca `admission`; `monthlyAe` reduz o
  vencimento do mês da entrada e dá o intervalo (`baseRange`, motivo `admission`). Sinal novo `startExact` (perfil
  `serviceStartExact`), levado a `monthlyAe`, `aeMonthTotal`, `monthStats`, `yearStats`, `payStatus`, Início, Números e sino.
- Textos: "Quanto recebo?" ("é o mês em que entraste e falta o dia"), Números ("falta o dia em que entraste"; "até mais X
  conforme … o dia em que entraste").
- **O campo do dia** (Nuno escolheu a opção 1 do Mobbin: Open + Lifesum, em `referencias/perfil-dia-entrada/`): a roda de mês
  e ano (`MonthYearWheel`, `withDay`) ganha a coluna do dia à esquerda, a começar em "—" = não sei (o valor dos perfis antigos);
  no Perfil ("Na … desde") e no onboarding; grava `serviceStartExact` nos metadados da conta (e na exportação RGPD). Medido com a
  Hanken Grotesk: cabe a 390, 375 e 320 pt; dívida de desenho igual.
- **Testes:** Dinheiro a menos 258 (o ano da admissão pela regra nova: sem o dia, certo e máximo; com o dia, um valor), stats 180
  (o ano = a soma dos meses, com e sem o dia); 34 suites verdes; export iOS ✓. **Nada visto no iPhone.**

---

## 2026-11-08 — Os três que ficavam: terra fora da base, hora repetida e os fusos de todos os aeroportos (Opus 5.5) — o Nuno: "corrige isto"

- **Serviço em terra sem pernas fora da base** (assistência em GRU): o `nightClockOf` situa-o como o Quadro 1 já fazia — pela
  rota, ou pelo aeroporto da última chegada antes dele — e lê-o pela aclimatação como os voos (B → hora da base). Golden: uma
  assistência em GRU às 20:30 locais, 35 h depois da apresentação em Lisboa, é noturna pela hora de Lisboa → 4.º irregular.
- **A hora repetida da noite em que a hora atrasa** (pernas sem Zulu do calendário): a cadeia escolhe a ocorrência que dá uma
  duração de voo possível para a distância entre os aeroportos (distância/960 km/h + 10 min a distância/600 km/h + 60 min);
  se as duas servem, a conservadora (partida mais cedo, chegada mais tarde); num posicionamento (pode ser por terra) não se
  julga a duração. Antes resolvia-se sempre para a 2.ª — também na partida, onde a 2.ª dá um voo de 1h50 num Lisboa–Faro.
  Fora dessa noite nada muda: 20 000 cadeias aleatórias iguais às de antes.
- **Os fusos de TODOS os aeroportos** (5458) contra a tabela oficial da IANA (`fontes/iana/`, tzdb, 2026-11-08): o tz-lookup
  errava 49 — Pago Pago (um dia inteiro: Apia em vez de Pago Pago), Holguín e Moa (hora das Baamas), Díli (−1 h), Bahrein, Eilat,
  Taba, Kastelorizo, Lampedusa, Saint-Pierre e Miquelon, quatro em Venezuela, Trail (BC, que passou a hora de verão permanente),
  Yukon… → `data/tzOverride.js` (48; Hyder fica com a hora do Pacífico, que é a que usa). O teste do zulu tranca o catálogo
  todo: cada aeroporto num fuso do seu país, ou com as mesmas horas que um deles.
- **Testes:** zulu (+ a verificação dos 5458), ftl-golden, Simulação 102; 34 suites verdes; export iOS ✓; recuperação de um ano
  46 ms. ENGINE_VERSION continua 10 (ainda não saiu do PC). **Nada visto no iPhone.**

---

## 2026-11-08 — Três acertos de cálculo e a recuperação no fuso de aclimatação (Opus 5.5) — o Nuno: "sim" · "vê bem se consegues corrigir"

**Pedido:** os três acertos de segurança ou dinheiro sem desenho da lista (suspensão, noites no Início, noite pelo fuso de
aclimatação); depois, a falha da mesma família que encontrei na recuperação. **Feito:**
- **Suspensão do contrato na cabine easyJet:** a Cl. 86.ª, n.º 2 diz "superior a 30 (trinta) dias" — mais específica do que o "mais
  de um mês" do Código do Trabalho (art. 296.º, que continua nos outros acordos). `suspensionShare(…, { minDays: 30 })`. Golden:
  31 dias suspende, 30 não; um caso antigo do Natal FA passou de 1235,89 € para 1232,20 € (1346,55 × 334/365). Os Números citam a
  cláusula (`suspShort`).
- **Início, "Dentro dos limites?":** os 4 setores em noites seguidas (CS FTL.1.205(a)(1), FAQ EASA 47617) pela MESMA regra da
  Simulação (`nightSectorIssues`): "Não — 5 setores em noites seguidas (máx. 4)" ou "Incerto" (o que pode quebrar a sequência, ou
  a aclimatação). Vê todos os PSV noturnos do dia (um dia pode ter dois).
- **Noite no fuso de aclimatação (ORO.FTL.105(9)):** `nightClockOf` no motor, pelo Quadro 1 como o PSV — B → hora da base; D →
  hora local; X ou por saber → as duas leituras → incerto se discordam. **Em faixa (≤ 2 h da base) a "faixa de 2 h" é convenção
  → o conservador:** noturno se a hora da partida, a da base ou a da chegada (ainda na faixa) o der. O tempo decorrido é o real
  (Zulu), até aos calços da última perna (o posicionamento conta, é período de serviço); um bloco de vários serviços também.
  Ex.: LIS 17:00 → GRU 00:30 locais acaba às 05:00 de Lisboa → noturno (pelas horas da escala não era).
- **Recuperação (ORO.FTL.105(8)):** noturno, matinal e tardio no mesmo fuso, para as 60 h depois de 4 irregulares e a noite de
  transição. O `recoveryIssues` corre matinal/tardio × as duas leituras (estas só quando há aclimatação X ou por saber); o incerto
  diz o motivo (tipo de horário, aclimatação ou os dois). Com o tipo conhecido, a dúvida da aclimatação fica. Os intervalos e as
  noites locais continuam nas horas da escala (o fim de cada serviço está no fuso de onde se repousa).
- **Aclimatação (Quadro 1 — mexe no PSV, ENGINE_VERSION 10):** um serviço dos 6 dias antes sem pernas com horas situa-se pela rota
  (ou na base, se for em terra); sem forma de o situar e se a letra mudasse com ele → por saber (antes saltava-se e dava D).
- **Rapidez:** o desvio de cada fuso guarda-se por quarto de hora UTC (exato: as mudanças de hora caem sempre no início de um) e
  o `nightClockOf` faz um só `zuluTimingOf`. Recuperação de uma escala de um ano: 24 → 44 ms; a janela da Simulação, 12 ms.
- **Revisão independente (1.ª):** 4 erros confirmados — dia com 2 PSV noturnos (só se via o 1.º); serviço anterior sem pernas →
  D; blocos de vários serviços pelo relógio; o texto do Natal proporcional nos Números com a regra do CT — e uma interpretação
  (em faixa para leste a leitura nova era menos conservadora; decidido o conservador). Tudo corrigido, com golden primeiro.
  **2.ª revisão (só ao que mudou):** 1 erro ALTO meu — um serviço em terra sem rota era dado como feito na base, mesmo fora (uma
  assistência em Newark virava a referência do Quadro 1: B em vez de X, PSV com 2 h a mais) → situa-se no aeroporto da última
  chegada antes dele. Mais: o fuso de um bloco que começa com uma assistência sem pernas (vem agora do 1.º serviço com pernas);
  sem base, só a hora local; dois PSV noturnos no mesmo dia com um aviso cada; motivo "os dois" no incerto das noites; os desvios
  no instante da apresentação (dia da mudança de hora). Fora do âmbito mas real, corrigido: o Bahrein caía no fuso de Teerão
  (+3:30) e o desvio por aeroporto guardava-se por hora (30 min errados na mudança de hora da Terra Nova e de Adelaide) → por
  quarto de hora. O `homeBaseAt` passou a estável (`useCallback`): o Início refazia a recuperação a cada render. A revisão
  confirmou o resto: sem longo curso, a recuperação e a Simulação dão exatamente o mesmo de antes (1440 + 3000 escalas
  aleatórias); a cache de fusos é exata (418 fusos, 2020–2030). **Por convenção:** com a chegada noutro fuso dentro da faixa
  (BCN, MAD, TLV) aparecem avisos novos CERTOS (noites, transição tardio → matinal) — é a leitura conservadora escolhida.
- **Testes:** Simulação 102, Dinheiro a menos 247, ftl-golden e zulu com os casos das duas revisões; 34 suites verdes; export
  iOS ✓. **Nada visto no iPhone** (ver a lista: Início e Números).

---

## 2026-11-08 — Os dois números do Manual de Operações vão aos sindicatos

O desconto da pausa no repartido (`splitAdminMin`, CS FTL.1.220(b)) e a diferença de apresentação pilotos/cabine
(`cabinGapMin`, ORO.FTL.205(c)) estão desconhecidos (null) para todas as companhias: os repartidos e a cabine perto do limite dão
"incerto". **Decidido (Nuno, por recomendação):** pedir os valores da easyJet e da TAP ao SPAC e ao SNPVAC (Anexo D-A do pack,
na mesma conversa da licença) — é um número por companhia, não por tripulante. O campo na configuração (como o pós-voo da Ryanair
e da Hi Fly) fica de reserva para as companhias de que nunca se consiga o valor. Quando chegarem: pô-los em `App.js` por
companhia, com a citação do manual, golden primeiro.

---

## 2026-11-08 — O "Editar serviço" saiu: a escala só se lê, o resto completa-se (Opus 5.5)

**Pergunta do Nuno:** "a opção editar serviço não faz sentido, pois não? A escala vem do calendário ou do PDF." **Análise:** metade
certa — as horas, a rota e os setores vêm da fonte (regra 4: o que se mudasse à mão a sincronização repunha); mas o formulário
também era o único sítio para os factos que a lei (FTL) ou o acordo precisam e o calendário nunca traz (discrição, adiamento,
assistência antes, tripulação reforçada, alojamento na pausa, apresentação dos pilotos, prolongamento planeado, pernoita, papel,
DHC em económica, folga trabalhada, tipo de escritório/formação). **Decidido (Nuno: "faz o recomendado"):**
- **Referências** (Mobbin, em `referencias/servico-completar/`): N26 (secções da fonte vs. o que acrescentas), Starling (o cartão
  que diz onde completar), Apple Wallet (a saída discreta quando a fonte está errada). Esboço `design/detalhe-servico.html` v2
  (o v1 foi para `design/arquivo/`), medido: 390 pt sem nada a passar, letra ≥ 11, toque ≥ 44, contraste calculado.
- **Construído:** `data/dutyComplete.js` (puro, `test:completar` 27 — que linhas, valor, `need`, folha, o que gravar; horas reais
  e dado em falta) · `components/FactSheet.js` (a folha de UM dado: escolha, hora, horas) · Detalhe do serviço: Horário e Setores
  só leitura com "do calendário"/"do PDF" e a hora REAL ao lado da prevista (a escala publicada `snap`); secção **Completar**
  (sobe para logo a seguir ao FTL quando falta um dado, com o cartão); pílula **Incerto** (antes dizia "Dentro" com um incerto);
  a saída "O calendário está errado?" com duas portas (horas reais · faltou um dado) — o resto corrige-se na fonte. Os serviços
  extra abrem o seu Detalhe (`idx`). Estilos do ecrã migrados para `TXT`/`SPACE` (dívida de design −3, chão gravado). Cores novas
  na pele: `warnText` #9A4508 (5,51 sobre o warnSoft) e `affordance` #86847D (3,74).
- **Saiu:** o botão "Editar serviço", o toque longo na Escala, o "Editar" dos serviços extra (passou a "Ver"), o formulário na
  Escala. O formulário inteiro fica só na Simulação e na correção da importação (título "Corrigir a leitura"). O Início ("Registar
  o sign-off") abre as horas reais.
- **Não testado:** nada visto no iPhone; sem revisão independente (é UI — a verificação é no device). **Ver no iPhone:** Detalhe de
  um voo (Horário com "do calendário"; uma hora real registada com o selo REAL e a prevista); um repartido sem o alojamento
  (pílula Incerto, Completar a seguir ao FTL, cartão, folha das 3 opções → o PSV deixa de ser incerto); conta de cabine (linha da
  apresentação dos pilotos); "O calendário está errado?" → horas reais e "faltou um dado" num serviço sem apresentação; um dia com 2
  serviços (o 2.º abre o seu Detalhe e grava no sítio certo); a Escala sem o toque longo; o Início → "Registar o sign-off".

---

## 2026-11-08 — Os 4 que ficavam da triagem (Opus 5.5) — o Nuno: "corrigir isto"

Golden primeiro em cada um; `npm test` verde; pacote iOS gerado sem erros.
- **Noites seguidas (CS FTL.1.205(a)(1), 4 setores):** pela FAQ EASA 47617 ("'Consecutive' is referring to two night duties only
  separated by a rest period"): seguidas se só houver repouso entre elas → "excede" (antes "incerto" com noites livres pelo
  meio); quebra-se com uma recuperação (235(d)) ou um serviço não noturno pelo meio — PSV, escritório, formação, posicionamento
  ou assistência (105(10)); a reserva não conta (230). `dutyBetween` em data/simulation.js.
- **A-138 (TAP cabine):** a Cl. 23.ª, n.º 1, a) resolve — a folga de 48 h vale depois de QUALQUER PSV da rotação com 4
  aterragens → "excede" (antes "incerto", leitura estrita).
- **R3 (TAP cabine, C34):** os dias começam "às 0h00 locais" (Cl. 4.ª, n.º 9), hora "do local de onde o tripulante de cabine se
  encontra e realiza o descanso" (n.º 13), não a da base. Num voo entre fusos pela meia-noite, as duas leituras (partida e
  chegada): excede nas duas → excede; só numa → incerto, motivo `hora-local`. Pilotos ficam na base (Cl. 6.ª, n.º 9).
- **AVSEC (pilotos):** deixou de alargar o fim de semana para segunda (Reg. 1182/71, art. 3.º, n.º 4 — dúvida no pack, E8); a
  nota explica. Pack E4 e E8 atualizados (o que a app faz agora); Word gerado.
- **Revisão independente:** 5 erros + 6 reparos, corrigidos. Noites: o que fica ENTRE as duas noites decide-se em 3 casos —
  quebra (serviço claro de dia com ≥ 10 h de cada lado), não quebra (só repouso, ou serviço a < 3 h de um PSV: faz parte dele,
  ORO.FTL.215(a)), incerto (serviço sem horas, reserva ou assistência em casa — não são repouso, ORO.FTL.105(21) — ou 3–10 h);
  o texto do aviso diz qual. C34: as duas leituras combinam-se JANELA A JANELA (`rollingCheck2`/`calendarCheck2`/
  `calendarCheckU2`) — sem avisos duplicados nas janelas de 7 dias, e o "incerto" leva o intervalo. A-138: a Cl. 23.ª é de
  médio curso → no longo curso continua a dúvida. FAQ 47617 copiada para `fontes/easa/` (teste confere a citação); AVSEC: a
  Prova mostra o art. 3.º, n.º 4 citado na nota; saiu o código do salto de fim de semana.
  2.ª revisão: 4 erros, corrigidos — um PSV de dia pelo meio segue as mesmas regras dos intervalos (antes quebrava sempre);
  reserva/assistência em casa noturna também é dúvida; serviço sem horas no dia de uma das noites é dúvida; A-138 só certa
  com médio curso SABIDO (aeroporto desconhecido → incerto). O "agora" das 7 dias da cabine mostra a leitura maior. Fica (reparo):
  o valor "agora" do voo do mês continua pela leitura da partida; o máximo da assistência a 100 % no trimestre perde-se quando
  a leitura a 25 % já é "incerto" pela hora local (o estado está certo).
- **Ver no iPhone:** Simulação com duas noites e uma folga pelo meio; Escala/limites de uma conta TAP cabine com um voo
  dos Açores pela meia-noite; validade AVSEC a cair num sábado.

---

## 2026-11-07 — AUDITORIA, BLOCO 8b: os erros novos da triagem (Opus 5.5) — o Nuno: "corrige isto"

Golden primeiro em cada um; `npm test` verde (33 suites); pacote iOS gerado sem erros. ENGINE_VERSION 5 (o dayLog recalcula).
- **Segurança 1 — cabine com repouso a bordo:** a diferença de apresentação (ORO.FTL.205(c)) somava-se DEPOIS do teto da
  tabela CS FTL.1.205(c)(3) → classe 3 a 16:45 "dentro" ("Not allowed" acima de 16:00). Agora a classe e o repouso a bordo
  da cabine limitam o total já com a diferença; só o PSV da técnica recebe a diferença por cima (`cabCap`, `ftl/index.js`).
- **Segurança 2 — serviço pela meia-noite (A-173):** cada entrada do dayLog guarda `servicoNextMin`/`vooNextMin` (a parte
  depois das 00:00; o voo pelas pernas ou pelos calços, sem pernas fica no dia da apresentação) e as somas das janelas 7/14/
  28 dias, ano civil e 12 meses passam-na para o dia seguinte (`dayMin`, `nextMin`, `sumRangeMin`). A dúvida dias civis vs
  168 h continua no pack (anexo E-A, ANAC).
- **Segurança 3 — repartido com "Sala":** garantido = FAQ EASA 47628 (pausa ≥ 6 h ou no WOCL sem alojamento adequado não
  prolonga; sem a hora de início assume que toca o WOCL), possível = AESA ((e)(2)); facto em falta `splitAccRule`, só quando as
  leituras diferem. A 8 h de pausa com sala: 13:00 a 16:00 (a app dava 16:00 certo).
- **SNC da cabine:** `sncToRegister` (Escala) passa a ser `disruptionsByDuty` filtrado — uma só regra nos dois ecrãs.
- **VB dos pilotos TAP:** `indexRange` — mínimo (adiamento 2024/25 + só 2 %: 2024 ×1, 2025 ×1,02, 2026 ×1,02³) e máximo (+3 %
  a 1-jan: ×1,03, ×1,03², ×1,03³); o índice do motor é o MÍNIMO; `baseRange` com `reason: 'tapRaise'` → "incerto" com o
  motivo certo no "Quanto recebo?" e nas Estatísticas. 2024 passou a estimado. CTE 2024: 8 125,00 a 8 368,75 €.
- **Também:** texto "sem estimativas" da TAP cabine (A-101) → diz que o KPI de 2 % fica de fora; comentário das férias TAP.
- **RGPD/legal (o Nuno: "também vais corrigir isto?"):** "Abrangido pelo AE" SÓ no telemóvel (cache `cp_profile_*`; o Perfil
  manda `aeCovered: null` ao servidor e a app limpa a cópia antiga uma vez por conta, flag `cp_aecov_local_<uid>`); Termos §2
  sem "de legalidade"; PDF do 245 = "Registo pessoal · modelo do ORO.FTL.245" + declaração "tal como registados na
  aplicação"; Privacidade §3 com a linha do tempo, o vínculo, a largada, a entrada por código, o "Abrangido" (dispositivo) e
  as datas de baixa (dispositivo); marcadores dos e-mails tirados. Copiado para `web/site/` — **NÃO publicado** (falta o OK).
- **Pack:** `docs/pack-advogado.md` atualizado com estas mudanças; Word em `docs/pack-advogado.docx`.
- **Revisão independente (2.º agente, só com o código e as fontes):** 5 erros + 10 reparos. Corrigidos no mesmo dia, golden primeiro:
  E1 o Início/Números/notificações só viam o período que acaba hoje → com a parte de amanhã, o pior dos dois (`computeDutyTime`,
  `computeFlightTime`); E2 a Simulação/importação não viam o período que começa no dia seguinte → `limitsAround` com mais um
  período e o ano seguinte num voo de 31/12; E3 as 6 h da sala medem-se na pausa LÍQUIDA (CS 220(b)); E5 (já vinha de antes) a
  chegada depois da meia-noite convertia-se para Zulu com o fuso do dia anterior → na noite da hora de inverno o PSV saía com
  1 h a menos (22:00→04:00 = 7 h, dava 6 h) — `zuluTimingOf` usa o dia de cada hora; reparo 1 (a parte depois da meia-noite
  conta desde o início real do PSV na 2.ª notificação), 3 (rótulo da sala), 4 (Estatísticas pelo `AE_ID`), 6 (comentários do VB:
  a nota diz "mínima adicional" de 1 %).
- **Feito depois, no mesmo dia (o Nuno: "corrige isto"):** E4 — TAP pilotos: Natal, férias, subsídio pendente e `hourlyRange`
  (3 %/6 %) com o máximo do VB do ano (flag `tapRaise`; só com o índice do motor). Reparo 5 — TAP cabine 2026: o KPI dá
  "10 % face aos valores em vigor no final do ano de 2025" (a coluna tem 8 %) → máximo = fim de 2025 × 1,10 (CAB 3: 2 020,73 a
  2 058,16 €); S/C 1–7 (só existem desde 2026) = coluna × 1,10/1,08, leitura; CAB 0 fora (RMMG); `baseRange` reason `tapKpi`
  com o texto próprio no "Quanto recebo?". Reparo 2 — o voo depois da meia-noite reparte-se pelas horas Zulu das pernas no
  relógio da escala. Reparo 8 — a barra das 900 h das Estatísticas usa a soma legal do ano (`sumCalendarYearMin`, dia local);
  as horas do ano continuam pelo dia do serviço (logbook). Reparo 10 — CS FTL.1.225(b)(8): standby antes de um PSV com repouso
  a bordo ou repartido → 8 h. Reparo 7 — não se aplica: nenhum ecrã grava entradas manuais (as calculadoras foram apagadas).
  **Publicado** em crewpact.app (termos e privacidade novos, ainda com a marca RASCUNHO), verificado HTTP 200 e o texto novo.
  **2.ª revisão independente** (destes acertos): 6 erros + 9 reparos. Corrigidos: ENGINE_VERSION → 6 (sem isso os registos
  gravados não recalculavam); o relógio do voo depois da meia-noite é o da 1.ª perna do SERVIÇO (com posicionamentos);
  **tempo decorrido no longo curso** (já vinha de antes, GRAVE: o limite de 3 h ao ajuste deitava-o fora → LIS→GRU 21:15→05:30
  dava PSV 8:15 em vez de 12:15; agora até 12 h); **standby noturno (CS 225(b)(9))** sem a hora do contacto → garantido com a
  noite a contar, possível sem ela, facto em falta `standbyContact` (já vinha de antes); KPI da TAP cabine pela leitura MAIOR
  (coluna × 1,02, toda a tabela, também o CAB 0 — CAB 3 2 061,14 €; a outra leitura, fim de 2025 × 1,10, vai no pack D23);
  o texto do "até mais" separa a leitura do acordo da atualização do VB; o intervalo da base dos pilotos TAP só com o índice
  do motor.
  Ficam (reparos): `hourlyRange` e o `kpi` do `vh` sem ecrã que os mostre; o aviso das 18 h acordado do standby recalcula sobre
  o teto já reduzido e com 6 h (conservador); na barra das 900 h o número grande é pelo dia do serviço e a percentagem pelo dia
  local (podem não bater num voo de 31/12); o "incerto" do ANO nas Estatísticas atribui-se à TAP se a companhia atual é TAP;
  repartido com adiamento pode dar 8 h no standby sem a extensão (raro, não reproduzido); as telas que mostram Zulu ainda
  convertem a chegada depois da meia-noite com o dia da partida (só a vista).
  **Pack:** D23 (a leitura dos 2 % do KPI da TAP cabine e o CAB 0); Word num só ficheiro, `docs/pack-advogado.docx`.
  **Os reparos que ficavam — FEITOS (o Nuno: "corrigir isto"), ENGINE_VERSION 7:** a hora Zulu nos ecrãs (`legDay`/`legZulu`
  com `ref`: a partida antes da apresentação e a chegada antes da partida são do dia seguinte → o fuso desse dia; Detalhe,
  Escala e Início passam a apresentação); o aviso das 18 h acordado do standby deixou de reduzir o teto duas vezes (podia
  NÃO avisar — não era conservador); com adiamento o standby não leva as 8 h do repartido; o número das horas ao lado do
  teto de 900 h é a soma legal do ano; o motivo do "incerto" do ano vem dos meses (`uncertainReasons`). Ficam sem ecrã, mas
  certos e testados: `hourlyRange` (TAP pilotos) e o `kpi` do `vh` (TAP cabine) — depois mostrados na Biblioteca (ver abaixo).
  3.ª revisão (curta): apanhou a chegada passada para o dia seguinte DUAS vezes no motor (PSV errado 1 h nas VÉSPERAS das
  mudanças de hora) — corrigido, o motor usa o `legDay` uma só vez; golden de 23/10 e 27/03.
  **Limite do relógio e contas sem ecrã — FEITOS (o Nuno: "temos que corrigir isto"), ENGINE_VERSION 8:** a CADEIA do serviço
  (`legsChainMs`/`legsZulu`, data/zulu.js): cada hora é um instante UTC — a partida o 1.º candidato (D−1..D+2) que não vem antes
  do momento anterior (a apresentação ou a chegada anterior), a chegada o 1.º entre 0 e 22 h depois da partida. Já não depende
  de voo + fuso caber em 24 h nem da linha de mudança de data (LIS→NRT 16 h: PSV 17:15; NRT→HNL 7:30). O motor usa-a no tempo
  decorrido do PSV e no voo depois da meia-noite; Detalhe, Escala e Início nas horas Zulu. O valor horário (TAP pilotos L1/L2 e
  TAP cabine) aparece em € da tua categoria, com o intervalo, na Biblioteca → O teu AE (a explicação de cada item).
  4.ª revisão: a partida marcada uns minutos antes da chegada anterior saltava 24 h (PSV 9:00 em vez de 13:00) → folga de 3 h
  na cadeia, e o motor volta ao relógio se os instantes não fizerem sentido; "para ti" só com a categoria do perfil; a cadeia
  uma vez por serviço na Escala. Aeroporto da 1.ª partida sem fuso conhecido: com a Zulu do calendário, o fuso da apresentação
  sai da própria perna (`chainReportMs`, ENGINE_VERSION 9). Sem fuso NEM Zulu não há como saber: fica o relógio do telemóvel.
- **Era para depois (da revisão):** E4 — na TAP pilotos só a BASE mostra o intervalo; Natal, férias, `pendingAnnual` e as
  horas L1/L2 (3 %/6 % do VB) saem no mínimo como certos (conservador, mas devia ser intervalo); reparo 5 — TAP cabine 2026 sem
  o intervalo do KPI de 2 %; reparo 2 — o voo depois da meia-noite reparte-se pelas horas locais de cada aeroporto (longo curso:
  ~20 min mal repartidos; o total certo); reparo 7 — entradas manuais sem `src:'duty'` não repartem; reparo 8 — "horas do ano"
  nas Estatísticas (por data) e o ano civil do 210 (à meia-noite) diferem num voo de 31/12; reparo 10 (já vinha de antes) —
  standby anterior com repouso a bordo/repartido devia dar 8 h e não 6 h (CS 225(b)(8)), erro conservador. As telas que mostram
  Zulu (Detalhe, Escala, Família, Início) ainda convertem a chegada depois da meia-noite com o dia da partida (só a vista).
- **App.js:** o `.gitattributes` diz LF mas o ficheiro estava guardado com CRLF → normalizado num commit à parte.
- **Ver no iPhone:** Relatórios (o rótulo novo cabe?); "Quanto recebo?" e Estatísticas numa conta TAP piloto (incerto com o
  motivo); Perfil → Abrangido (grava e repõe ao reabrir); um repartido com Sala ("incerto" com o texto da sala); cabine com
  repouso a bordo e diferença de apresentação; Início/Números com um serviço noturno a passar a meia-noite.

---

## 2026-11-07 — AUDITORIA, BLOCO 8: o pack do advogado (Opus 5.5) — "vamos ao advogado"

**Feito:** `docs/pack-advogado.md`, escrito para o advogado (direito do trabalho + RGPD), com as perguntas numeradas:
A (antes do lançamento: entidade, Termos, Privacidade, art. 9.º, saúde, PDFs que o tripulante assina, sincronia de folgas) ·
B (licença SPAC/SNPVAC, marca) · C (citação de textos oficiais, CDADC art. 7.º) · D (22 dúvidas dos AE, com € e a leitura
conservadora) · E (8 dúvidas de limites TAP/FTL + peso das FAQ EASA + anexo de 5 perguntas para a ANAC). Nenhum código mudou.
Triagem feita por 2 agentes (Opus) contra o código atual e `fontes/`: das ~50 dúvidas da auditoria e ~30 pendências
"advogado", muitas já estavam RESOLVIDAS pelos blocos 1–7 ou pelo próprio texto (A-013, A-047, A-055, A-133, A-136, A-137,
A-141, A-157, A-175/257, A-176, A-177, A-219, A-283/284/287, Cl. 51.ª/4, abono dos 9/3, FA1 1345 €).

**Factos novos apurados:**
- A política publicada está DESATUALIZADA: não lista a linha do tempo, o vínculo, o "Abrangido pelo AE" (vai para o servidor
  em `user_metadata` — indício de filiação, art. 9.º), largada, frota, instrutor; nem a entrada por código. Os marcadores
  "confirmar/criar este endereço" já não fazem sentido (os e-mails existem). Corrigir depois da resposta do advogado.
- Os dias de doença (`aeEvents`) ficam SÓ no telemóvel (AsyncStorage); não vão para o servidor.
- Termos §2 diz "cálculo FTL de legalidade" (contradiz o §3); §12 remete para a plataforma europeia de litígios (encerrada
  em 2025, a confirmar).
- O PDF do 245 diz "registo legal" e o tripulante declara "com exatidão… em conformidade com o ORO.FTL.245" → advogado (A6).
- FAQ EASA respondem: 47617 ("consecutive" = só separados por repouso), 47599 (discrição sobre prolongamento), 47628
  (repartido pede alojamento ADEQUADO — a AESA espanhola diz o contrário).

**Erros novos encontrados na triagem (NÃO corrigidos — bloco 8b):**
- **Segurança:**
  1. Cabine com repouso a bordo: o gap de apresentação soma-se DEPOIS do teto, e passa o "Not allowed" da CS FTL.1.205(c)(3)
     (classe 3, PSV 16:40 → app "dentro"; `ftl/index.js:155`).
  2. A-173: o serviço que passa a meia-noite soma-se todo no dia do report → as janelas de 7/14/28 dias perdem horas
     (`sumWindowDaysMin`, `limitsAround`).
  3. Repartido com "Sala": a app dá a leitura da AESA como certa → devia ser intervalo/"incerto" (`splitCountedBreakMin`).
- Noites seguidas: "incerto" onde a FAQ 47617 diz consecutivo; `fdpsBetween` não vê serviços não-PSV; `nightOf` pelo
  relógio do telemóvel, não pelo fuso de aclimatação.
- TAP: A-138 a Cl. 23.ª n.º 1 a) resolve (devia dar "excede", dá "incerto"); R3 "Dia" da cabine pela base, contra a Cl. 4.ª
  n.º 13; AVSEC alarga pelo Reg. 1182/71 sem base clara.
- **Dinheiro:**
  1. SNC da cabine: `disruptionsByDuty` (Disrupção/Relatórios/Auditoria) e `sncToRegister` (Escala) dão respostas diferentes.
  2. Suspensão do contrato na cabine easyJet: a Cl. 86.ª/2 diz "superior a 30 dias", `suspensionShare` usa "mais de um mês".
  3. VB dos pilotos TAP 2024/2025 abaixo do mínimo do BTE (adiamento não publicado), 2024 sem marca de estimativa.
  4. `infoCatalog.js:120` "sem estimativas" (A-101).
  5. O `serviceStart` guarda SÓ o mês (`AAAA-MM-01`) — a linha 246 deste ficheiro dizia que tinha o dia.
  6. Comentário obsoleto em `ae/tapSpac.js:203`.
- Leituras não-conservadoras ainda em uso, à espera do advogado: RDP ≥ 119 e atraso operacional; ADTY de 4h00; CMP pela
  linha do chefe; bandas do per diem nos decimais; SBY/STBY pagos como ADTY.

**Decisões pendentes do Nuno (produto, não lei):** aviso "hora da sincronização" no SNC (A-085); campo "formação inicial"
(A-218); dia de admissão (ou "incerto" no 1.º mês, e o dia da largada em janeiro na TAP); mês do variável ("Ganhos da escala
de novembro" vs modo recibo, A-200); aplicar já a FAQ 47617 ("excede" em vez de "incerto"); aclimatação de partida = base;
radiação/estatísticas A-268/269/275/276. No pack ficaram 3 intenções a confirmar: E4 (passar o "Dia" da cabine TAP à hora do
local de descanso), D9 ("a confirmar" no SNC depois de 31-01-2027), D22 (mostrar os dois VB da TAP).
**Para preencher pelo Nuno no pack:** o apelido na linha de autor. **Pedir aos sindicatos/empresa:** Anexo D-A.
**Sugestão:** passar `aeCovered` a só-local já (cabe sem esperar pelo advogado).

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 7: textos e citações (Opus 5.5)

Golden primeiro: `scripts/citacoes-tap-ftl.test.js` (334 asserções), que corre no `npm run test:citacoes` depois do da
easyJet. Procura cada citação que o tripulante lê no texto oficial de `fontes/`. `npm test` verde (33 suites); pacote iOS
gerado sem erros. Nenhum valor em € nem nenhum limite mudou: só o que se lê.
- **TAP — o regulamento em cada citação.** No BTE da TAP cada regulamento recomeça a numeração. Uma "Cl. 7.ª" solta abria a
  "Direito à atividade sindical" (A-104). Agora: "RRRGS Cl. 9.ª", "RUPT Cl. 45.ª", "AE Cl. 37.ª" (clausulado geral, como o
  próprio BTE escreve "cláusula 49.ª do AE"). Corrigido na Biblioteca, na Prova, nos Cálculos dos módulos, nas prestações do
  mês (`cite`), no formulário, no valor do serviço (`perdiem.js`), no detalhe do serviço (limites do RUPT) e nos Números.
  O teste lê o BTE por regulamento e confirma a cláusula e o assunto.
- **Férias dos pilotos TAP (A-113):** "piso de 38 mesmo com faltas" estava errado. As ausências longas reduzem até 30 dias
  (RUPT Cl. 45.ª, n.os 5 e 6); os 38 são o piso da troca de faltas injustificadas por férias (AE Cl. 33.ª, n.º 2).
- **Baixa no Início (A-103, A-205):** a regra vem do acordo do perfil (`SICK_STATE` em cada módulo). TAP pilotos: AE Cl. 37.ª;
  TAP cabine: RRRGS Cl. 20.ª. Nos dois, dias 1–3 = o líquido, só em 3 ocorrências por ano; depois a TAP completa o subsídio
  da SS até ao líquido (a app não calcula líquidos, só diz a regra). Sem acordo modelado (Ryanair, Hi Fly): nenhuma frase
  sobre pagamento. "de 3 pagos" só nos pilotos easyJet.
- **Formulário do serviço (A-207, A-211):** as notas saíram para `data/aeTexts.js` (testável). ADTY dos pilotos pelo Anexo
  I.5 (não chamado 1 NS até 3h59, 2 a partir de 4 h; chamado: os setores, + 2 NS a partir de 4 h); ADTY da cabine pela Cl.
  58.ª; assistência em casa da cabine = Cl. 59.ª. A pernoita diz a regra de cada acordo; sem acordo, não diz "abono AE". A
  lista dos tipos deixou de prometer € ("+2 setores", "sem abono").
- **Biblioteca easyJet (A-012, A-048, A-073, A-210):** bónus dos pilotos = alvo de 10 % (CPT, SFO), 7,5 % (FO), 5 % (SO)
  da base anual (Art. 46.º, n.º 3), não "~2 semanas"; ADTY pilotos e cabine pelo texto; IDO da cabine = paragem noturna
  não programada num dia de folga, a folga é devida (Cl. 68.ª, n.º 3).
- **FTL:** Biblioteca com a alínea de cada número (1000 h = ORO.FTL.210(b)(3), A-213; 900 h (b)(2); 100 h (b)(1); 60/110/190
  h (a)(1)–(3); 12 h = 235(a)(1); PSV = 205(b)). Prova do PSV máximo com a hora de referência e o estado desconhecido
  (Quadro 3) (A-299); Prova do standby pela CS FTL.1.225 (25 %, 4 h e 6/8 h), sem o "230" da reserva (A-294); "calendar
  months" em inglês (A-300). Textos latentes do ecrã FtlDetail (corrigidos e, a seguir, apagados com o ecrã — ver abaixo): definição 8 em inglês copiada
  do JO, "CS FTL.1.205(g)" → (d), "psvExt" 205(b) → 205(d), ORO.FTL.205 c) com a frase da hora dos pilotos (A-298),
  repouso a bordo com 90 min consecutivos, 2 h aos comandos e os tetos dos pilotos (A-297), recuperação com 60 h, 2 dias
  locais e 72 h (A-295). O teste varre todo o código: cada "ORO.FTL.NNN(x)(n)(i)" / "CS FTL.1.NNN(…)" tem de existir.
  Apanhou "ORO.FTL.225(d)(e)" e "CS FTL.1.220(d)(e)" (escritos como subalíneas) → "(d) e (e)".
- **Radiação (A-277):** fontes novas — Diretiva 2013/59/Euratom (`fontes/eu/`) e DL 108/2018 republicado em 2022
  (`fontes/pt/`). Prova: 20 mSv = art. 9.º/2; acrescentado o nível de referência português, 10 mSv/ano (DL 108/2018, art.
  92.º e 93.º), também nos Números e na Biblioteca. A Prova da radiação deixou de dizer "FTL".
- **Valores brutos (A-198):** "estimado · bruto" no Início, "estimados · brutos" nos Números, "Total estimado (bruto)" no
  Perfil (os Anexos I dizem "valores brutos").
- **SNC/RDP (A-081):** a declaração do visto (ecrã e PDF) é a de cada acordo (`declarationFor`): SNC pilotos Art. 63.º, n.os
  4 e 5; SNC cabine Cl. 66.ª, n.os 3 e 4 (chamado de assistência; perturbação externa nas 12 h); RDP cabine Cl. 67.ª, n.º 2
  (os códigos LATE/NSO/…). A proposta "Registar SNC" da Escala diz as exclusões.
- **FtlDetail APAGADO (A-296; decisão do Nuno a 2026-11-07, por recomendação do Claude):** o ecrã do texto integral da lei não
  tinha entrada desde julho. A lei abre-se na fonte oficial (Biblioteca → Fontes; Prova de cada número), e uma cópia à mão
  desatualiza-se em silêncio (a auditoria encontrou lá erros). A tabela do repouso a bordo da cabine já vive no calculador da
  Simulação. Saíram: `screens/FtlDetailScreen.js` e as rotas; `FTL_SECTIONS`, `FTL_LIMITS`, `FTL_DEFINITIONS`, `FTL_ARTICLES` e
  `ftlSectionTitle` de `data/ftl.js` (as tabelas do motor ficam); as calculadoras desmontadas PsvCalc, LimitsCalc e RestCalc.
  O teste tranca a ausência (se voltar, volta com teste). Guardião do design: a dívida desceu (novo chão gravado).
  **Limpeza feita (2026-11-07):** 68 chaves `ftl.*` do i18n sem uso apagadas (pt e en; nenhum uso dinâmico; ficam as 78 em uso).
- **Revisão independente (2.º agente, só com o código e as fontes):** 0 erros, 7 reparos, todos aplicados — a exclusão do
  e-learning da TAP cabine é do RUPT Cl. 38.ª, n.º 5, b) e c) (só e-learning, não a formação presencial); a Prova do standby
  diz a regra da noite (CS FTL.1.225(b)(9)); "greve de uma agência externa ou de um subcontratante" na Escala; repouso mínimo
  = ORO.FTL.235(a)(1) e (b); cabine "45 % da base diária" (Cl. 61.ª); as 9 chaves do `VALUE_I18N` seguem os rótulos TAP novos;
  o lawTag do detalhe não repete "RUPT". Não conferido: a numeração dos artigos no texto original do DL 108/2018 (só na
  republicação de 2022, que está em `fontes/`).
- **Pendente:** o mosaico do mês no Início ("NOV · ESTIMADO") não diz "bruto" — não cabe; a linha por cima já diz. A-218
  (formação inicial sem pernoita, pilotos Art. 39.º/44.º e cabine Cl. 56.ª) é dinheiro, fica fora deste bloco.
- **Ver no iPhone:** Início em baixa (conta TAP e de cabine); notas do formulário por tipo (easyJet piloto/cabine, TAP);
  Biblioteca (bónus, ADTY, FTL); Prova do PSV, standby e radiação; Disrupção (o visto mais longo cabe?); o alerta do SNC na
  Escala (texto mais longo).

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 6: o dinheiro a menos, L1–L13 (Opus 5.5)

Golden primeiro (`scripts/dinheiro-menos.test.js`, 204, a 33.ª suite, `npm run test:dinheiro-menos`): cada valor sai do texto
oficial e o teste confirma a frase em `fontes/` (as linhas com acentos decompostos do BTE normalizam-se). `npm test` verde (33
suites); pacote iOS gerado sem erros. O L12 já tinha ficado no bloco 4. Achados fechados: L1–L11 e L13 (A-001, A-004, A-007,
A-015, A-021, A-022, A-026, A-033, A-039, A-040, A-043, A-044, A-046, A-049, A-050, A-054, A-063, A-065 a A-068, A-070, A-071,
A-091, A-093, A-095 a A-097, A-099, A-107, A-108, A-111, A-112, A-118, A-181, A-183, A-188 a A-191, A-193, A-196, A-206, A-208,
A-209, A-215, A-225, A-235 em parte, A-239, A-259, A-274).
- **Peças novas do motor:** `annualItems` em cada acordo (o que cai num mês certo: subsídios, prestação de abril, permanência,
  retenção) somado no `monthlyAe` (`annual`, `annualItems`) e nos Números/Início; `seniority` na TAP (VE e VS); `positioningOf`;
  `awayNights` (a noite de cada dia que acaba fora + a estadia até ao serviço seguinte que parte dali); `serviceMoney` (o € de
  UM serviço, com o índice do mês — os ecrãs deixaram de fazer contas à parte); `aeIndex`; `dayOffKind`/`minutesIntoNextDay`
  (pilotos); `pendingAnnual` (TAP: o subsídio de férias sem mês); ajudas em `ae/tables.js` (`ymShift`, `vacationPayYm`,
  `admissionShare`, `beforeStart`). `monthlyAe`, `aeMonthTotal`, `monthStats`, `yearStats` e `payStatus` aceitam
  `serviceStart`, `history`, `events` e `lifestyle`.
- **L1 subsídios:** easyJet (pilotos e cabine) 1/14 em junho e novembro, proporcional no ano da contratação; a média das
  variáveis (o acordo não diz que rubricas) e o 1/14 do subsídio de idioma (a app não sabe as línguas) ficam de fora e a linha
  diz "parte certa". Cabine no ano da contratação: junho paga os meses até junho, janeiro seguinte o resto (Cl. 51.ª/4). Pilotos
  contratados depois de junho: férias em dezembro (o Art. 36.º/2 manda a diferença desse ano para dezembro). 9/3: a média do
  ano. TAP: Natal em dezembro (pilotos RB; cabine VB + VS), férias no mês antes do 1.º dia de férias registado (cabine + 675 €;
  2024: 675 × 10/12, Cl. 39.ª); sem férias registadas, os Números dizem o valor e pedem as férias.
- **L2 posicionamento:** pilotos easyJet pelos setores (bandas do per diem, Art. 44.º); cabine easyJet pela tabela do Anexo
  I.18 (corrigida: 3 linhas × 3 colunas, sem CMP nem 'extra') — conta o curto (o mínimo) e mostra até ao longo (o acordo não
  define as durações); o CMP usa a linha do chefe (Cl. 33.ª/7). TAP: o dia de DHC já era AC1/per diem A (bloco 5). Cada DH
  dentro de um serviço de voo também paga. O formulário deixou de dizer "sem abono".
- **L3/L4 TAP:** pilotos RB = VB + VE (2 % × anuidades técnicas: a 1.ª no 1 de janeiro depois do ano completo, máx. 32) + VS
  (1,5 % × anos de companhia, todos os pilotos); cabine VB + VS (1 % por anuidade, à categoria de cada aniversário, pela linha
  do tempo). Sem a data de entrada: só o VB e os Números dizem que falta.
- **L5 TAP:** pilotos — assistência no aeroporto e simulador como aluno = A (coluna da frota); refrescamento/e-learning = B;
  formação sem o tipo = B certo, A possível (`perDiemMax`); o formulário pergunta o tipo (simulador · refrescamento ·
  e-learning, campo `trainingType`); médio/longo curso pela área do RUPT (`isMediumHaul`, a mesma regra dos limites; os 2000 NM
  só sem a posição de um aeroporto). Cabine — complemento da escala (aeroporto não acionado 2 × 40 €; casa, formação presencial,
  escritório 40 €; prevalece o maior, também sobre a AC2); chefia 8 % das AC1 + AC2 do mês anterior (S/C); tempo parcial do RTTP
  (`TP 10` … `TP 6`, 83,3 % … 50 %, vencimento e subsídios; férias pelo quadro).
- **L6** CTI-Flexi = 4 NS do chefe para todos · **L7** DDO/IDO: pilotos pelos 90 min (o formulário sugere pela hora do fim),
  cabine pela Cl. 68.ª/69.ª (textos por acordo) · **L8** férias 14-14 = 14, 21-7 = 21, 7-7 = 18 · **L9** SNC: pilotos com
  assistência antecipada ou trocada por serviço antes de início + 90 min (Art. 63.º/10); fim depois da meia-noite (SNC, RDP e
  a estabilidade da TAP) · **L10** índice do mês em todos os valores por serviço (Detalhe, Escala, formulário, importação,
  Simulação, Início, Auditoria; o cartão da Biblioteca mostra o NS com o IPC) · **L11** pilotos easyJet: prestação complementar
  em abril (× contrato nos PPY/14-14/21-7/7-7; o 5/4 inteira), prémio de permanência no mês do aniversário, retenção em maio
  (PPY não estilo de vida, contrato a 31 de agosto do ano anterior); o bónus (discricionário) não entra · **L13** noites fora
  com a estadia; posicionamento que acaba fora marca pernoita (importação, com a base e a rota).
- **Revisão independente** (2.º agente, só com o código e as fontes): 7 erros, todos corrigidos no mesmo dia (golden 216) — o
  € da TAP por serviço em vez de por dia (2 voos no dia = 2 AC1 na importação; um serviço a cruzar a meia-noite = um só A); a
  formação dos pilotos TAP sem tipo dava o B como certo (Cl. 10.ª/2 d): há formação sem per diem → 0 certo, até ao A; o
  formulário mostrava "Refrescamento" e gravava nada); o VE ignorava a mudança de função (Cl. 4.ª/10: CTE desde maio de 2025 →
  14 anuidades de OP + 1 de CTE); um aeroporto desconhecido tirava a AC1/A do dia inteiro; a antiguidade da TAP conta-se da
  LARGADA (cabine Cl. 14.ª/3; pilotos "largada conjunta"), não da entrada — o motor aceita `largada` e diz quando contou da
  entrada (`fromEntry`; os Números avisam); faltavam dependências (Início e Números ficavam com valores antigos ao mudar a
  data de entrada); a TAP mostrava "N paragens" ao lado do € das estadias. Também: a chefia pela categoria do mês das ajudas; o
  complemento registado à mão num dia de e-learning volta a contar.
- **Data da largada (TAP) — FEITO no mesmo dia** (o Nuno: "sim, quero"; `2a195bc`): linha "Largada" no Perfil, a mesma página da
  antiguidade (roda de mês e ano; não pode ser antes da entrada), gravada nos metadados e na exportação RGPD; o motor conta as
  anuidades e a senioridade dela. Sem ela conta da entrada e os Números pedem-na (ponto âmbar na linha).
- **Depois, também no mesmo dia** (o Nuno: "vê se consegues corrigir"):
  - **Natal numa baixa longa — deixou de ser dúvida:** o Código do Trabalho (PDF oficial do DR, arts. 263.º e 296.º juntos a
    `fontes/pt/`) diz que a doença de mais de um mês suspende o contrato e o Natal fica "proporcional ao tempo de serviço
    prestado no ano civil". Nos 4 acordos (`suspensionShare` em `ae/tables.js`): certo = a suspensão desde o 1.º dia; máximo =
    só depois do 1.º mês (n.º 3: suspende antes "no momento em que seja previsível" — a app não sabe quando). Os Números e o
    Início mostram o intervalo.
  - **TAP, rubricas que faltavam:** e-learning da cabine (Cl. 13.ª: 18,125 €/h até 24 h/ano, no mês seguinte; se as 24 h
    contam as 8 primeiras é dúvida); DHC fora de C/CL (Cl. 12.ª/4: 20 % da AC1 no mês seguinte — interruptor "DHC em
    económica" no posicionamento e no voo com DH); ato médico (escritório marcado "Ato médico": pilotos per diem B, Cl. 9.ª/1
    b) iii); cabine o complemento, Cl. 8.ª/1 f) e g)). Golden 238.
  - **Retenção do PPY e limite do e-learning — lidos no acordo inteiro, ficam como INTERVALO** (o Nuno: "descobrir na lei"):
    o acordo chama ao PPY "contrato de trabalho a tempo parcial" (Art. 25.º; Art. 66.º "Outras modalidades de trabalho a tempo
    parcial"), e a retenção paga-se "proporcionalmente para os que se encontrem em regime de tempo parcial" → certo = proporcional
    ao PPY (FO 8/12: 4 000 €), máximo = inteiro (6 000 €). E-learning (RUPT Cl. 38.ª, n.º 5, a), igual à Cl. 13.ª): "As demais
    horas (...) até ao limite de 24 horas por ano" → certo 24 h no total, máximo 8 + 24 h; e o n.º 5, b) e c): não pagam os
    cursos de qualificação ou conversão nem as ações só informativas. O texto não decide nenhuma das duas: continuam no pacote
    do advogado, mas a app já não escolhe uma leitura (golden 243).
- **Goldens antigos acertados à lei:** TAP pilotos (a base sem antiguidade = só o VB; VS para todos; assistência no aeroporto
  paga A), estatísticas (subsídio de Natal no fecho e no ano; a TAP do ano da mudança com Natal 8/12), doença do mês inteiro
  passou para outubro (em novembro entra o subsídio de Natal).
- **Pendências (para o advogado):** a divisão junho/janeiro das férias da cabine no ano da contratação; as férias dos pilotos contratados depois de junho em
  dezembro; o CMP na linha do chefe no Anexo I.18; a Cl. 68.ª/1 da cabine (DDO ou IDO?); a 1.ª anuidade técnica da TAP com a
  entrada em janeiro (a app conta o 1 de janeiro do ano a seguir ao ano completo); o 5/4 nas férias; da revisão: o valor das
  anuidades técnicas da função antiga (a app usa o VB da categoria de então, na tabela atual); a retenção do PPY 9/12 inteira ou
  proporcional (Art. 25.º/21 a)); o subsídio de férias da TAP no ano de admissão ("ajustado à totalidade dos dias de férias");
  as noites dos pilotos easyJet de estadia e depois de um posicionamento (Art. 39.º "entre serviços de voo").
- **Pendências (produto/código):** a média das variáveis nos subsídios easyJet (que rubricas e que período); o subsídio de
  idioma (campo no Perfil); a saída da companhia (subsídios proporcionais no ano da cessação); TAP: a AC2 por cancelamento
  tardio, a prestação complementar dos pilotos (Cl. 10.ª) e o exercício efetivo do VE (o recibo diz as
  anuidades: campo no Perfil, com Mobbin); WFLY + DDO no mesmo serviço (Cl. 67.ª/5: o modelo guarda um por dia); a formação
  fora da base da cabine na importação (o toggle à mão existe); a formação inicial (Art. 39.º/44.º, Cl. 57.ª/2) a app não
  sabe.
- **Ver no iPhone:** Números de junho e novembro (linha "Subsídios"), do ano (14/14) e de abril (prestação, piloto); fecho do
  Início em novembro (linha do subsídio de Natal); um posicionamento (Detalhe, Escala, Simulação — cabine com o intervalo);
  uma conta TAP piloto (RB com anuidades; formação com o tipo) e TAP cabine (VS, complemento de uma assistência, S/C com
  chefia, tempo parcial no Perfil); o formulário de um piloto easyJet com um voo que acaba depois da meia-noite (sugestão DDO/IDO);
  uma estadia de 2 noites (Pernoitas = 2).

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 5: o dinheiro a mais, M1–M11 (Opus 5.5)

Golden primeiro (`scripts/dinheiro.test.js`, 128, a 32.ª suite, `npm run test:dinheiro`): cada valor sai do texto oficial e
o teste confirma a frase em `fontes/`. Fontes novas em **`fontes/pt/`**: Código do Trabalho (art. 255.º), salário mínimo
2024–2026 (DL 107/2023, 112/2024, 139/2025) e o IPC de nov-2024 (2,3 %, DREM com o valor do INE). `npm test` verde (32
suites); pacote iOS gerado sem erros. Achados fechados: M1–M11 (A-002, A-003, A-005, A-006, A-009, A-016 a A-020, A-023,
A-024, A-041, A-042, A-045, A-047, A-052, A-060, A-064, A-072, A-076, A-078, A-079, A-084, A-088, A-089, A-092, A-109, A-110,
A-182, A-184 a A-187, A-192, A-194, A-203, A-204, A-219).
- **Decisões do Nuno:** doença — "faz como diz a lei": nos dias de baixa a empresa NÃO paga a base (Código do Trabalho, art.
  255.º, n.º 2, a): a falta por doença "determina a perda de retribuição"), pilotos e cabine; 9/3 e sazonais — "faz como
  achares melhor, e seguir a lei": o motor aceita as datas de atividade (`fullShare`) e, sem elas, o mês é a média com
  "incerto" e o intervalo. O campo das datas no Perfil fica para uma sessão de design (Mobbin primeiro).
- **Doença (M1, M2):** regista-se SEMPRE o episódio inteiro (à mão e na importação — o bloco 4 tirava os 3 primeiros dias da
  cabine; deixou de tirar). O motor (`eventCounts`) conta os dias PAGOS pela regra do acordo — pilotos: dias 1 a 3 a 60 %
  (Art. 48.º; do 4.º em diante só a Segurança Social) · cabine: do 4.º dia, 45 %, até 90 dias nos 12 meses para trás (Cl.
  61.ª; "12 meses em cada ano civil" → a leitura que nunca paga mais, advogado) — e TODOS os dias de baixa (`sickAbsentDays`)
  tiram a base do dia (base ÷ 30; o mês inteiro tira a base toda). Exemplo: FO com 10 dias de baixa em out-2025 → 2 535,45 €
  (a app dava 3 702,12 €). O subsídio da Segurança Social não entra (a app diz isso). Textos da regra vêm do acordo (`SICK_HINT`).
- **Contratos parciais (M3):** abono para falhas e doença da cabine pela base do contrato (9/3: a fórmula do Anexo I.4); o
  WFLY da cabine fica a tempo inteiro (Anexo I.14 o diz). Pilotos: DDO/IDO/WFLY e doença × fator do contrato (Art. 24.º/14,
  66.º/1 — a que não promete a mais; advogado).
- **9/3 e sazonais (M11):** `monthlyBase(..., { fullShare })` 100 %/25 % (9/3) ou 100 %/50 %/75 % (sazonais); sem datas,
  `baseRange` {min, max} → Números, Início e "Quanto recebo?" dizem "incerto" com o intervalo.
- **Tabelas dos meses passados (M4):** easyJet cabine fev-2024, abr-2024 (SNC), fev-2025, abr-2025 (benefícios 425 €),
  nov-2025; FA1 = salário mínimo de cada ano. Pilotos easyJet set-2023, fev-2024, abr-2024 (férias a 2 NS; antes € fixos e o
  SO sem valor); o IPC por MÊS (desde fev-2025) e 2,3 % (era 2,4 %). TAP cabine nov-2023 (VB 2024/2025 e AC), 2024
  (complemento), 2025; os S/C de 2026 não correspondem aos C/C e S/C antigos → sem valor antes de 2026. ANTES da 1.ª tabela
  → `null`, "sem tabela" (o `pickTable` deixou de usar a 1.ª): o mês não dá € e os Números dizem porquê.
- **Antes da admissão (M5):** `aeAt` dá null antes do 1.º período da linha da companhia (ou do início de serviço) → sem €.
- **TAP por dia de calendário (M6):** `tapCalendarDays` — um AC1/per diem A por dia com voo ou DHC a começar ou em curso
  (fim = sign-off ou calços + 30 min), por muitos serviços que tenha; AC2/B só nos dias SEM voo entre um serviço que acaba
  fora e o seguinte que parte dali. O "+ estadia" desapareceu dos dias de voo (formulário, Detalhe, Escala, Importação,
  Simulação, Início, radar da Auditoria) e a Prova diz a regra. O complemento extraordinário não conta num dia com AC1.
- **Instrutor (M7):** pilotos easyJet só em formação (terra/simulador), uma vez por dia; o formulário já não o oferece num voo.
  Os papéis por dia da cabine (CCLT, CTI) também uma vez por dia. **Upranker (M8):** só FA1 e FA.
- **"Soma ao mês" (M9):** `extrasMonthEur` — os extras que entram no mês corrente, pelo caminho do total ("Entra em <mês>").
- **SNC/RDP (M10):** `disruptionsByDuty` — um SNC e um RDP por serviço, o plano contra o final, no ecrã Disrupção, nos
  Relatórios e na Auditoria (a Escala já fazia assim).
- **Sem valor ≠ 0 €:** um item sem valor na tabela desse mês fica "sem valor", fora da soma.
- **Revisão independente** (2.º agente, só com o código e as fontes): 6 erros, todos corrigidos no mesmo dia — o mês inteiro
  de baixa mostrava a base no "Quanto recebo?"; a Escala mostrava o complemento cheio em cada dia de doença; o Início sem o
  "incerto" do 9/3; "sem valor" a 0,00 €; o complemento extraordinário da TAP somado à AC1; a linha da base dos dias de baixa
  com o código interno.
- **Pendências (do bloco e da revisão):**
  - **Dados antigos de cabine** gravados só com os dias pagos (bloco 4) perdem mais 3 dias ao serem lidos agora. Só há dados
    de teste: apagar e reimportar a doença de teste. Antes de haver contas reais não é preciso migração.
  - **Para o advogado:** a leitura dos 12 meses do teto; a base ÷ 30 por dia de baixa; DDO/IDO/WFLY dos pilotos parciais ×
    fator; o SNC da cabine contado antes das mudanças do próprio dia (mudança em D-1 desfeita em D dá SNC + RDP); o FA1 de
    fev-2024 impresso "1345,00 €" (usado 13,45 €).
  - **Mês da admissão:** quem entra a meio do mês recebe o mês inteiro na app (o `serviceStart` tem o dia) — proporcional ou "incerto".
  - **Abono dos 9/3 e sazonais** com as datas: fica na média do ano (Cl. 54.ª: 12 prestações); o Anexo I.4 deixa dúvida.
  - **TAP:** dias de estadia perdem-se se depois do voo houver outro serviço no mesmo dia; as horas da escala podem vir na hora
    do destino (a lei conta na hora da base). TAP doente: a Cl. 20.ª assegura a retribuição líquida (a app não tira a base —
    a TAP não tem eventos de doença).
  - **FA1 em 2027:** fica "sem tabela" até se juntar o salário mínimo de 2027 a `fontes/pt/rmmg.txt` e `NMW_BY_YEAR`.
  - **Perfil:** o campo das datas de atividade (9/3/sazonais), com Mobbin.
- **Ver no iPhone:** Números de um mês de 2024/2025 (valores da tabela da altura) e de antes de fev-2024 ("sem valores do
  acordo"); uma baixa de 5 dias numa conta de cabine (Extras, Início "dia N do episódio", total do mês com a base a sair); um
  FA 9/3 (Início e Números com "incerto"); o formulário de um voo de um comandante instrutor (sem o papel de instrutor); o
  ecrã Disrupção com duas alterações ao mesmo serviço (1 candidato); "Extras do mês" ("Entra em novembro").

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 4: a importação da escala (Opus 5.5)

Golden primeiro (`scripts/import.test.js`, 106, a 31.ª suite, `npm run test:import`), escrito a partir de `fontes/`;
`npm test` verde (31 suites); pacote iOS gerado sem erros. Achados fechados: S6 do lado da importação (A-220, A-221, A-222,
A-227, A-228), M12 (A-230, A-231, A-232), L12 (A-223, A-229, A-236), o DH (A-224, A-225, A-226, A-263) e ainda A-233, A-234
(pela importação), A-237, A-238 e A-254; a importação passa a usar o `simulateDuty`. ENGINE_VERSION 4.
- **Nenhum serviço sai dos acumulados (ORO.FTL.210):**
  - pernas do mesmo serviço: o limiar de 6 h morreu. Duas pernas são o mesmo serviço só quando o intervalo CERTAMENTE não é
    um repouso: menos de 10 h, o mínimo mais baixo que a lei admite (fora da base, ORO.FTL.235(b), e na base com alojamento
    adequado, 235(a)(2)) — o repartido de 7 h é um PSV ("O intervalo em terra deve contar todo como PSV", 220(b)). 10 h ou mais
    é um repouso, mesmo mais curto do que o serviço anterior (aí é um repouso CURTO, que a verificação aponta); e nunca um
    serviço de 24 h ou mais. Calendário e PDF usam a mesma regra (`buildDuties`);
  - evento de dia inteiro com horas no texto: as horas do texto (era a meia-noite: 24 h de voo, 0 h de assistência);
  - não-voo sem hora de fim (PDF) ou formação de vários dias num só evento: **a corrigir**, nunca "pronto" e fora dos 210.
    Um voo sem as horas das pernas também (o PDF não deixou casar rotas e horas);
  - dia com standby, formação ou escritório e voos: ficam os dois. O standby que acaba é a apresentação do voo (CS FTL.1.225(b)(5));
    o ADTY sem horas é serviço no aeroporto e o PSV conta desde a sua apresentação (225(d));
  - PDF: a apresentação é só a hora antes da 1.ª perna (nunca o Debrief, o bloco ou o atraso); as horas casam com a rota da
    mesma linha; perna "CNX" não é setor; um noturno partido em duas datas é um serviço (sem a pernoita inventada).
- **Posicionamento (DH) = perna `dh`** (calendário e PDF): fora dos setores e do tempo de voo; antes de operar é PSV (215(a));
  depois do último setor o PSV acaba nos calços desse setor (105(12)) e o serviço vai até à chegada do DH (`signOff`, 215(b));
  conta na rota (onde se dorme: a pernoita fica certa) mas não no per-diem (as distâncias saem só das pernas operadas,
  `sectorDistancesNM`: o per-diem é "em serviço de voo (setor)"); um DH sozinho é um serviço de posicionamento. A rota é feita
  perna a perna: pernas que não encadeiam ficam a corrigir (A-226). O motor ignora as pernas `dh` no setor mais longo, na
  pausa do repartido e no fim do PSV; o formulário guarda-as (setores, voo e calços só das operadas; o sign-off deriva da
  chegada do DH); o Detalhe e o "ao vivo" do Início também.
- **Reimportar:** o sign-off antigo sai quando as horas mudam; e-learning e OFC vão sempre e o 3-vias vê a mudança só do código
  (os snaps antigos não dão mudanças falsas); o manual igual ao lido não fica a dobrar; o extra guarda o papel, a folga
  trabalhada, os casos especiais e (com as mesmas horas) o sign-off.
- **Férias e doença:** cada dia do evento, com ou sem horas; o PDF também as sugere. A doença da **cabine** só sugere os dias
  pagos (do 4.º dia de cada episódio, Cl. 61.ª: "após os 3 (três) dias de ausência iniciais"); os pilotos o episódio (Art. 48.º).
  Isto fecha o lado da importação do M1; o registo manual em bloco fica para o bloco 5.
- **ADTY sem hora de fim:** paga o garantido (< 4 h). Antes presumia ≥ 4 h (A-220).
- **Verificação de cada candidato = a da Simulação** (`simulateDuty`, modo `scope: 'day'`): numa escala com TODOS os candidatos
  da leitura (24 dias seguidos davam 0 avisos na 1.ª leitura) e com o pós-voo do perfil. A linha mostra o 1.º aviso ("⚠ serviço
  64:00 em 7 dias (máx. 60 h)"). Os avisos que a leitura cria num dia que ela não aplica (ex.: o "mais de 168 h" num dia já
  guardado) passam para o candidato mais perto. 280 candidatos (12 meses) em 0,67 s no PC (era 4,2 s antes de calcular a escala
  uma vez).
- **Serviços sem apresentação:** o serviço deles é um MÍNIMO (calços a calços + pós-voo) e o máximo começa à meia-noite do dia.
  Um período do 210 só excede quando o mínimo passa; quando só o máximo passa, **incerto** ("falta a hora de apresentação de N
  serviços"). O PSV desses serviços é incerto ("falta a hora de apresentação"); o repouso a seguir/antes de um deles é incerto,
  ou curto se nem o mínimo mais baixo cabe (pendente do bloco 2).
- **Dados gravados pela leitura anterior** (snap sem versão; o snap novo leva `v: 2` e o fim do DH): com os mesmos voos e
  serviços, agrupados de outra maneira, o dia fica **"refresh"** — aplica-se (os dados ficam certos), mas não conta como mudança
  nem vai para o arquivo do SNC/RDP. O OFC e o e-learning a mudar são sempre mudança.
- **Revisão independente (2.º agente, só com o código e as fontes) — 7 erros confirmados, corrigidos no mesmo dia:** E1 o
  agrupamento juntava dois serviços separados por um repouso curto (e o serviço junto dava a volta ao relógio: PSV 03:25,
  "dentro"); E2 o DH entrava no per-diem da cabine como setor; E3 editar um serviço com DH transformava-o em setor; E4 um
  prolongamento planeado dava "excede" na importação (faltava o snap); E5 os avisos que caem num dia guardado perdiam-se; E6 o
  sign-off de um DH que saiu da escala ficava; E7 os dados da leitura anterior davam mudanças falsas que viravam SNC/RDP. E
  também os riscos R1 (PDF: fim de standby depois da saída), R2 (PDF: perna cancelada que parte o dia) e R9 (o DH no Detalhe e
  no "ao vivo"). **Riscos que ficam:** R3 um DH marcado só nas notas, com o nº de voo no título, conta como voo (sem amostra
  real); R5 um serviço sem apresentação no mesmo PSV repartido (só com dados manuais ou antigos); R6 o "incerto" não aparece na
  folha (só o "⚠ excede") e o Início/Números ignoram o máximo dos serviços sem apresentação; R7 o ADTY sem fim paga o garantido
  sem dizer "incerto"; R8 um candidato corrigido na folha não volta a ser verificado com os outros; R10/R11 papéis num serviço
  que mudou de lugar ou de hora; R12 pernoita pela paridade num candidato sem rota; a radiação reparte a dose pelo DH; os
  limites da TAP com pernas `dh` (a TAP está bloqueada na importação).
- **Fica de fora (outros blocos):** pagar o posicionamento (L2, bloco 6), a pernoita em posicionamento e formação (L13, A-235),
  o € do Confirmar import sem o IPC (L10, A-239), as dúvidas A-240 (ADTY de 4h00 na cabine) e A-241 (MTG/GND), e o formulário
  manual (A-249 a A-251: ordem das pernas e fusos no "Detetar").

**Ver no iPhone:** Confirmar import com o calendário sintético do guião (pausa de 7 h num repartido, DH antes e depois do voo,
HSBY + voo, evento de dia inteiro com horas, formação de 3 dias → 3 linhas "a corrigir", aviso "⚠" num dia que excede, um
repouso curto entre dois dias); o tempo de leitura de 12 meses; a linha da doença na cabine ("só os dias pagos, do 4.º dia");
reimportar depois de mudar as horas de um voo com sign-off; a 1.ª sincronização depois desta versão (dias "relidos com a regra
nova", sem SNC); editar um serviço com DH no formulário (a linha "DH ·", o sign-off derivado).

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 3, os pendentes (o Nuno: "tenta corrigir isto")

`npm test` verde (limites TAP 572); pacote iOS gerado sem erros.
- **Jornal Oficial (era para o advogado):** as 37 citações das validades, em pt e en, foram conferidas no PRÓPRIO ato publicado
  no JO de onde vem cada secção (a marca ▼/► da versão consolidada diz qual) — todas lá estão. Tabela em `fontes/README.md`.
- **Hora de referência da cabine no médio curso (era para o advogado):** o AE resolve-a — a Cl. 4.ª, n.º 14 define "Hora de
  referência" para todo o acordo ("Hora do local a que o tripulante de cabine está aclimatizado"). O quadro passa a uma só
  leitura: na base, a da base; depois de descanso num local a ≤ 2 h, a desse local (Cl. 23.ª, n.º 3 a) i)).
- **Assistência no aeroporto, pilotos (era para o advogado):** o texto resolve-o — o n.º 7 da Cl. 19.ª abre com "contam para os
  limites de serviço de voo" e a alínea a) diz "para todos os limites"; a b) tira a de casa "dos restantes limites". O n.º 5 diz
  de onde se conta e que linha do quadro. A app mantém os 50 % somados (citações e convenção na regra P27). Fica só a
  confirmação do advogado.
- **Tempo de voo sem as horas de cada perna, a passar da meia-noite:** a parte de cada dia fica num intervalo e os limites de voo
  (P25, P28, C34) dão "incerto" quando só o máximo passa (motivo `meia-noite`).
- **A-133** resolvido pelo texto: a Cl. 6.ª, n.º 53 define a zona horária como a faixa de 15° "geralmente coincidente com o
  fuso horário" — as zonas centradas que a app já usava (uma só contagem). A tabela geotime do ROV (Cl. 43.ª, n.º 5) não é pública. **A-134** um dia livre de 24 h não é folga semanal: mais de 5 dias entre duas folgas
  de 48 h → incerto. **A-135** RAD de 12 h com 36 a 39 h livres (o transporte) na leitura estrita. **A-136** já estava (bloco 1).
  **A-137** regra nova **P28** (pilotos: 75 h A320 / 80 h A330 de block por mês no planeamento, Cl. 15.ª, n.º 9; desde 1 ago
  2023). **A-138** folga de 48 h no regresso depois de um PSV de 4 aterragens que acabou fora — "incerto" (o AE não diz se é o
  PSV do regresso ou qualquer da rotação; o mesmo para o longo curso do n.º 13 b) e o n.º 14). **A-139** período crítico dos
  pilotos no longo curso pela Cl. 6.ª, n.º 21 (`pilotCritShifts`). **A-140** assistência em casa no trimestre a 25 % e a 100 %
  (incerto). **A-141** 5.º dia com assistência: chegada até às 20h00, entre as 18h00 e as 20h00 incerto.
- As regras P27, C23, C11, C15, C34, P32 e P53 ganharam as citações (conferidas na página do BTE) e as convenções das leituras.
- **Revisão independente — 5 erros, corrigidos:** o ecrã das horas mostrava o voo da meia-noite todo num dia (agora o
  intervalo, "Incerto · pode chegar a X"); o P28 contava voos saídos de assistências, que não são do planeamento (Cl. 15.ª, n.º 3);
  férias/doença pelo meio davam falso "folga-24h"; a assistência ativada contava duas vezes (acaba na apresentação: pilotos
  Cl. 19.ª, n.º 4; cabine Cl. 17.ª, n.º 5 a)); o A-138 dava "excede" por uma só leitura. **Depois, relidos no AE (o Nuno: "pesquisa novamente"):** o mês
  do P28 é o de calendário (Cl. 19.ª, n.º 16: "por cada mês de calendário ... em sede de planeamento mensal publicado"); o voo
  saído da assistência do 5.º dia segue só a alínea b) (a regra própria dele — a a) deixá-la-ia sem efeito); o P38 vale com as duas
  rotações de longo curso (Cl. 39.ª, "Rotações no longo-curso"), com uma de médio curso dá "incerto". **Fica só a tabela geotime
  do ROV** (Cl. 43.ª, n.º 5): não está publicada (pesquisa na internet sem resultado); a app segue a definição do AE (Cl. 6.ª, n.º 53).

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 3: limites TAP e validades "como diz a lei" (Opus 5.5)

Golden primeiro (`scripts/ae-tap-limits.test.js` 526, `scripts/validities.test.js` 211), escrito a partir de `fontes/`;
`npm test` verde (30 suites); pacote iOS gerado sem erros.

**Validades — decisão do Nuno: "não quero nada inventado. quero que seja como diz a lei" (e o OPC "sempre como diz a lei").**
- **Fontes novas em `fontes/eu/`** (extratos literais da EUR-Lex, pt e en, ver `fontes/README.md`): Reg. 965/2012 (ORO.FC,
  ORO.CC, ORO.GEN.110), Reg. 1178/2011 (Parte-FCL, MED, CC, ARA), Reg. 2015/1998 (11.4.3) e Reg. 1182/71 (art. 3.º, prazos).
  Cada prazo de `data/validities.js` cita o texto; o teste confere cada citação na secção, nas duas línguas.
- **Três maneiras, pela lei:** calculado da data feita onde a lei dá o prazo (OPC 6 m; line check 12 m; SEP do piloto 12 m;
  formação anual da cabine 12 m — SEP, CRM, primeiros socorros, segurança; módulos trienais da cabine 36 m; segurança do
  piloto 5 anos até ao mesmo dia); **data escrita** onde a lei manda escrever a data no documento ou deixa o prazo ao
  operador (type rating/LPC, IR, inglês e instrutor: ARA.FCL.215 c); médico; passaporte; DG — as Instruções Técnicas da ICAO
  não são públicas; CRM e primeiros socorros do piloto — o regulamento não lhes dá prazo); **referência** (licença: FCL.040;
  atestado de cabine: CC.CCA.105).
- **OPC, line check e SEP do piloto dependem do programa do operador:** regra geral (6/12/12), ATQP com prorrogação aprovada
  (12/24/24, ORO.FC.A.245 e)) ou EBT (módulo 12 m; line check e SEP valem 12 m mas o operador pode prorrogá-los com aprovação → data do operador, ORO.FC.231 h) e i)). O formulário pergunta;
  sem programa não há prazo. O antigo "Type rating · OPC/LPC" separou-se em OPC + Type rating · LPC.
- **Cabine, renovação nos 3 últimos meses** (ORO.CC.140 e) 2)): conta a partir da validade anterior, + 12 meses até ao mesmo dia
  (1182/71). Campo "Validade anterior"; ao renovar um item guardado a app SUGERE a guardada (só conta se o tripulante a escolher).
- **Segurança do piloto (AVSEC):** 5 anos até ao mesmo dia; sábado/domingo passa a segunda (1182/71, art. 3.º, n.º 4); feriados: nota.
- **"Expirado"** só no dia seguinte à validade (dias de calendário, A-281); datas impossíveis recusadas (A-288); lembretes por
  dias de calendário (A-286); o rótulo da cabine é "Médico" (A-217).
- **As validades já gravadas passam pela lei ao abrir a app** (`lawfulValidities`): os prazos calculados recalculam-se; um
  prazo que a app inventava (data feita num tipo de data escrita) fica "sem data" até o tripulante escrever a do documento.
- **Simulação:** avalia as validades no DIA DO SERVIÇO (A-253, A-280); Início e Simulação dizem "O que registaste está válido"
  (nunca "Tudo válido", A-285).

**Limites TAP (`ae/tapLimits.js`):**
- **Período de serviço de voo inteiro (`fdpChainsOf`):** no mesmo dia, menos de 11 h entre serviços = UM período; entre dias,
  só com menos de 8 h (o repouso mais curto que um AE admite, pilotos Cl. 36.ª) — de 8 h para cima é repouso e a regra do
  repouso julga-o. Entram o posicionamento antes do voo (A-124), dois voos do mesmo dia (A-126) e o DH depois do último voo no
  mesmo dia (cabine a 100 % desde calços + 30 min, Cl. 28.ª, n.º 3; pilotos a 50 %, Cl. 16.ª, n.º 1 b)). Pilotos: com e sem a
  espera entre o DH e a apresentação, e o quadro pela apresentação do DH ou do voo (o AE não diz; também no longo curso); mais de 3 h entre setores = split duty, só com autorização do SPAC
  (incerto). Cabine: o intervalo não pode ser na base; fora dela, o repartido (Cl. 25.ª) é uma segunda leitura.
- **Despertar (A-122):** o limite de 6 h fora da base também pela hora de despertar — pilotos apresentação − 30 min − transporte,
  cabine transporte − 1 h; o transporte não se vê, mas os dois AE limitam os dois sentidos a 3 h → "sim / talvez / não".
- **Cabine médio curso (A-123):** a janela das 2h00–5h59 na hora local da partida; o quadro na hora da base e na de referência
  (Cl. 23.ª, n.º 3 — vem depois do longo curso, por isso as duas leituras).
- **Assistência antes do voo (A-125):** pilotos +50 % da assistência no aeroporto; cabine nas instalações = limite pela hora de
  ativação (entre o início e a apresentação) + 16 h; em casa = redução depois de 6 h (8 h com descanso a bordo/split) e 22 h.
- **Repouso:** depois de posicionamento como depois de voo (A-128); +2 h depois de simulador de noite só na leitura estrita
  (a escala não separa o simulador da sala, A-127); dois serviços de voo no mesmo dia com repouso entre eles (A-126).
- **Noites "consecutivas"** pela noite que o serviço toca (A-129); **folga que atravessa o trimestre** conta onde acaba ou onde
  começa (A-130); **média da rotação** pela soma, sem arredondar (A-131); **horas repartidas pelos dias** (A-132).
- **Início e detalhe do serviço** passam o mapa inteiro ao `fdpForDuty` (antes tiravam os outros serviços do dia).
- **Revisão independente (2.º agente, só com o código e as fontes) — 13 erros confirmados, corrigidos no mesmo dia:** juntar
  serviços escondia repousos curtos entre dias (E1–E3: limiar de 8 h entre dias; o DH solto volta ao repouso); DH depois do voo
  (E4); DH antes no longo curso e o quadro pela apresentação do voo (E5–E7); assistência em casa até ao fim marcado (E8) e o
  contacto de madrugada (n.º 11 d)); média da rotação por períodos (E9); tempo de voo exato sem pernas UTC (E10); AVSEC ao fim de
  semana (E11); a nota do EBT dizia o contrário do ORO.FC.231 (E12); datas escritas antigas apagadas (E13); a validade anterior
  preenchida sozinha (R5); "Desfazer" repunha a vista da lei (R6); o resumo dizia "válido" com datas em falta (R7); rótulos sem
  o programa (R8). **Riscos que ficam:** R1 pilotos, 50 % da assistência no aeroporto somados ao TSV (Cl. 19.ª, n.os 5 e 7 a)) —
  advogado; R3 cabine, a meia-noite do "Dia" na hora local do tripulante (a app usa a da base); R4 a fronteira das 22h00/6h00 da
  Cl. 35.ª, n.º 3 (já era assim).

**Pendentes fechados no mesmo dia** — ver a entrada "BLOCO 3, os pendentes" acima.
**Ver no iPhone:** formulário das validades (programa do operador, validade anterior, a linha da lei, data escrita); validades
antigas que ficam "sem data"; "Validades em dia?" da Simulação num serviço futuro; limites TAP com DH antes do voo, dois voos
no mesmo dia e assistência antes do voo (Início, detalhe, Limites do acordo).

---

## 2026-11-06 (noite) — AUDITORIA, BLOCO 2: a Simulação ("Posso aceitar?") verifica tudo (Opus 5.5 Extra)

Golden primeiro (`scripts/simulation.test.js`, 77, a 30.ª suite), escrito a partir de `fontes/ftl/`; `npm test` verde; pacote
iOS gerado sem erros. Achados fechados: A-242, A-243, A-244, A-245, A-165, A-258 e o resto do A-248.
- **Motor novo `data/simulation.js` → `simulateDuty`**: o serviço entra na escala e verifica-se, com os MESMOS cálculos do
  Início: o PSV do seu bloco do dia (o herói mostra esse mesmo resultado), os outros dias que muda (ex.: o 3.º prolongamento
  em 7 dias), o repouso antes e depois, a recuperação (36 h com 2 noites locais, 168 h, 60 h, 2 dias locais, mudança de base —
  só os avisos que o simulado cria ou que caem no dia), 4 setores em noites seguidas, TODOS os períodos do 210 que contêm o dia
  (para trás e para a frente; ano civil; 12 meses) e, na TAP, o limite do acordo (o mais apertado dá a hora-limite de calços) e
  as outras regras do acordo que o simulado muda. O resultado e a projeção do formulário usam-no (os mesmos textos, `issueText`).
- **Dia ocupado = TROCAR (decisão do Nuno):** o preenchido fica no lugar do serviço guardado; os outros serviços do dia contam.
  O resumo diz "no lugar do serviço guardado". O motor já sabe juntar (`mode: 'append'`) — a UI fica para depois, com o Mobbin.
- **"Quanto falta aos limites?"** mostra o período mais apertado de cada limite que contém o dia, em h:mm (ex.: "Serviço
  52:30/60 h (7 d)"); **"Descanso mínimo a seguir?"** usa a regra do "Repouso até" do Início.
- **Extensão do repartido para baixo** (CS FTL.1.220(c), "up to 50 %"): 4:15 contáveis → +2:07 (era +2:08); as contas em
  minutos inteiros (as horas decimais perdiam 1 minuto).
- **Revisão independente (um 2.º agente, contra o texto oficial) — corrigido no mesmo dia, também no Início:**
  - Depois de um PSV REPARTIDO, o "período de serviço precedente" é o do bloco inteiro (ORO.FTL.235(a)(1)). O "Tenho
    descanso?" media só o último serviço. O golden A-160 (b) mudou: 06:00–10:00 + 18:00–23:30 → mínimo 17:30 (era 12:00).
  - O mínimo de 12 h/10 h é "antes de um PSV" (ORO.FTL.235(a)/(b)). Antes de um escritório, formação ou standby em casa a
    lei não fixa mínimo. O Início diz "sem mínimo (não é voo)". A noite local da CS 235(a)(1) é "between the 2 FDPs".
  - Duas noites com noites livres pelo meio, sem recuperação entre elas → INCERTO (o texto não define "consecutive").
  - Entre as duas metades de um repartido, o "Tenho descanso?" olha para o serviço seguinte, não para a 2.ª metade.
- **A importação** (`prospectiveDuty`, estado ok/aviso de cada candidato) ficou com a verificação leve, mas já com todos os
  períodos do 210. O repouso, a recuperação e as noites passam para ela no bloco 4.

**Para o advogado:** o que é "consecutive night duties" (CS FTL.1.205(a)(1)) — noites em dias seguidos? quebra-as uma
recuperação? e com noites livres pelo meio? (a app: seguidas = excede; com recuperação = não; com noites livres = incerto).
**Pendências:** UI "Juntar ao dia" na Simulação (com o Mobbin) · o import passa para o `simulateDuty` (bloco 4) · os períodos do
210 com serviços sem apresentação ("estimados") não dão "incerto" (bloco 4) · os 4 setores em noites seguidas ainda não entram
no "Dentro dos limites?" do Início nem no import · na TAP a Simulação demora ~45 ms no PC por cálculo (as regras do acordo
correm duas vezes); quando a TAP abrir, guardar o cálculo da escala sem o simulado.
**Por ver no iPhone:** Simulação num dia livre e num dia com serviço ("no lugar do serviço guardado"; simular o guardado sem
mudar nada = o mesmo do Início) · repouso antes curto (ex.: serviço até às 23:30 e simulado às 05:00 → "Excede · repouso antes
5:00 de 12:00") · o serviço de amanhã fica curto ("repouso antes de DD/MM") · "Quanto falta aos limites?" com o período mais
apertado · "Descanso mínimo a seguir?" · a projeção do formulário com os mesmos avisos · Início: "Tenho descanso?" depois de
um repartido e antes de um escritório.

---

## 2026-11-06 (fim) — "A LEI É QUE MANDA": sem valores inventados (Opus 5.5)

O Nuno recusou os valores por omissão "pelo lado seguro" do bloco 1. 7 commits (`1f36af7` … `2cf8776`), golden primeiro,
`npm test` verde (29 suites). ENGINE_VERSION = 3.
- **Intervalo e "incerto":** o motor dá o PSV máximo GARANTIDO e o POSSÍVEL quando falta um facto; "excede" só acima do
  possível. Factos: alojamento na pausa, dados da cabine com repouso a bordo, setor mais longo, apresentação dos pilotos,
  desconto do OM no repartido. Início, Detalhe, Simulação, formulário, importação, voo ao vivo e 245 dizem o que falta.
- **Cabine com repouso a bordo:** pilotos extra, classe deles e o seu repouso — obrigatórios no formulário.
- **ORO.FTL.205(c):** o PSV máximo da cabine baseia-se na apresentação dos pilotos (+ a diferença, até 1 h). Campo novo
  "Apresentação dos pilotos"; sem ele, 0 a 60 min → intervalo.
- **Repartido:** alojamento "por responder" por omissão (os registos antigos também), com as definições do 105(3)/(4);
  desconto da pausa = o do OM (desconhecido → sem extensão garantida).
- **205(d) prolongamento planeado (A-256):** a escala publicada (snap) é o plano → "dentro, com prolongamento" quando cabe
  na tabela, sem repouso a bordo nem repartido, e até 2 em 7 dias; +4 h de repouso entre dois seguidos (205(d)(2));
  marca "planeado pela companhia" para os serviços à mão. "Repouso até" do Início com a mesma regra da pílula.
- **105(2) hora de referência + 105(12) tempo decorrido:** pela Zulu das legs — a faixa lê-se na hora do aeroporto de
  apresentação (≤ 2 h da base); o PSV conta-se em tempo decorrido (hora de verão).
- **235(d) recuperação:** 36 h com 2 noites locais, ≤ 168 h, 60 h depois de 4 irregulares, tardio→matinal com noite
  local; no "Tenho descanso?". Tipo matinal/tardio desconhecido (≠ easyJet) → incerto.

**Feito depois (mesmo dia, 6 commits `6868725` … `fee412c`):** aclimatação no longo curso (Quadro 1 → B/D/X, Quadro 3; a
referência é a última apresentação a ≤ 2 h da base, 6 dias para trás; sem histórico → intervalo); noites locais na base
depois de rotações com 4 h ou mais e 3 noites entre rotações oeste/leste (CS 235(b)(3)(i)/(4)); 2 dias locais duas vezes por
mês (235(d)); 72 h com 3 noites ao mudar de base (CS FTL.1.200(b)); 2.ª notificação do adiamento (CS 205(d)(1)(ii)); o tipo
matinal/tardio só com fonte oficial (a easyJet deixou de ser assumida); pós-voo da TAP pelo AE (30 min).
**Ponto 4 completo.** Para o advogado: as duas leituras da CS 220(d)/(e); o serviço que passa a meia-noite nas janelas de
7 dias (dias civis ou 168 h); que hora adiada conta no máximo depois de uma 2.ª alteração.
**Limite assumido (escrito no código):** a aclimatação de partida é a da base (rotações que saem da base e voltam a ela).
**Por ver no iPhone (além da lista do bloco 1):** "Incerto" no Início/Detalhe/Simulação; os campos novos (pilotos,
apresentação dos pilotos, alojamento por responder, prolongamento planeado); "dentro, com prolongamento".

---

## 2026-11-06 — AUDITORIA, BLOCO 1: motor FTL corrigido (Opus 5.5)

Golden primeiro em todas as partes, escrito a partir de `fontes/ftl/`; 8 commits (`993bd2d` … `af4736a`); `npm test` verde
(29 suites). `ENGINE_VERSION` = 2: as entradas antigas do dayLog recalculam-se sozinhas ao abrir a app.
- **Repouso a bordo (S1, S2, A-149):** pilotos classe 3 a 14:00/15:00 (eram 14:15/15:15); +1 h com 1 setor de mais de 9 h
  e ≤ 2 setores (CS 205(c)(4)); cabine = o menor entre o PSV dos pilotos, a classe da cabine e o seu repouso a bordo.
  Formulário: a cabine indica pilotos extra, classe dos pilotos e o seu repouso. **Sem esses dados: o mais restritivo**
  (+1 piloto, classe 3, 1:30 → 14:00) — os registos antigos de cabine com repouso a bordo baixam para 14:00.
- **Standby (S3, A-166/167/234/246/247):** aeroporto = min(Quadro 2 − standby acima de 4 h, 16 h − standby); avisos com o
  PSV real; standby em casa, formação, escritório e posicionamento isolado já não são julgados pelo Quadro 2 (o standby em
  casa acima de 16 h tem aviso próprio); standby colado a um voo passa a `preStandby` do voo (PSV desde o report do voo).
- **Um só cálculo por serviço:** `ftlForDuty` (motor) — Início, Detalhe, importação, Simulação e registo 245 usam-no (A-175).
- **Repouso (S4, S8, S10):** `restAfterDuty` = a regra única ("Tenho descanso?", "Repouso até", intervalo entre serviços):
  desde o sign-off ou calços + pós-voo, o último serviço do dia, base/fora pela localização, em instantes; 14 h depois de
  repouso a bordo e fora da base com fuso ≥ 4 h (fuso tirado das legs); +2 h (ou +4 h sem saber o repouso antes) depois de
  PSV prolongado; os "2 em 7 dias" olham também para a frente; a discrição aplica-se sem o prolongamento de 205(d).
  Números: "repousos abaixo do mínimo" (acabou o limiar de 11 h e a frase "sem quebra do mínimo"). Prova e Biblioteca corrigidas.
- **Acumulados (S5, S6 no motor, A-174):** dayLog em minutos (`servicoMin`/`vooMin`), janelas somadas ao minuto, "faltam"
  nunca arredonda para cima, excesso em h:mm (também nos limites TAP, A-136), % das 900 h sem teto no texto. Voo sem report
  conta o voo e o serviço estimado. O dayLog recalcula-se quando mudam o motor, o pós-voo, a base ou o serviço.
- **Repartido (S9):** WOCL com a volta da meia-noite; sem hora, só até 6 h; alojamento em 3 níveis (Nenhum · Sala · Quarto).
  **Por omissão: nenhum → sem extensão** (CS 220(e)(1)). Os registos antigos "com alojamento" contam como quarto.
- **Registo 245 e carreira (S13):** Serviço até ao sign-off, Repouso = o que houve até ao serviço seguinte, sem PSV nos
  não-voos; carreira só com o que já aconteceu, serviço pesado como no FTL, horas do herói para baixo.
- **Teste novo `test:ftl-fontes`** (179 asserções): lê os `.txt` oficiais e confere cada número do motor (Quadros 1–4,
  prolongamento, repouso a bordo, fusos, 210, definições, 205/220/225/235). Com a classe 3 antiga falha (provado).

**Não feito no bloco 1** (ficam no relatório): estado de aclimatação e Quadro 3 no longo curso, hora de referência
(A-152/A-170), noites locais na base depois de rotações (235(b)(3)(i)), aviso das 36 h/168 h (A-151), segunda notificação do
adiamento (A-154), diferença de report cabine/pilotos (A-156/A-178), pré-voo do OM no repartido (A-158), PSV em relógio na
hora de verão (A-171, só o repouso passou a instantes), janelas pelo dia do report (A-173), correção manual com fusos (A-179).

**Por ver no iPhone:** formulário da cabine (pilotos e repouso a bordo) e o alojamento em 3 níveis; Início (Tenho descanso?,
Repouso até, PSV de um dia de escritório/standby); Detalhe ("não se aplica — sem setores"); Números (abaixo do mínimo,
faltam h:mm, % das 900 h); PDF 245 (Serviço/Repouso) e Processo de carreira; recálculo do dayLog na 1.ª abertura.

---

## 2026-11-04 a 06 — AUDITORIA DOS CÁLCULOS contra o texto oficial (Opus 5.5 · UltraCode)

- **Fontes FTL novas em `fontes/ftl/`:** Reg. (UE) 83/2014 (PT e EN, do Cellar, porque a EUR-Lex recusa descargas automáticas),
  CS-FTL.1 inicial (ED 2014/002/R) e a Alteração 1 (ED 2023/023/R), com SHA-256 e marcas de página. Um auditor conferiu o
  consolidado do 965/2012 de 25-05-2026: desde 2014 a subparte FTL só mudou no âmbito e na definição de tempo de voo (nenhum limite).
  O PDF PT original tem o Quadro 1 corrompido (só B e ≥48); vale o EN e o consolidado.
- **Workflow `auditoria-calculos`** (617 agentes, 3 retomas por limite do plano): 11 auditores por área + 5 que o crítico de
  completude pediu (importação, simulação, PDFs/radiação, validades, Biblioteca/Prova); cada achado com 2 verificadores
  (texto oficial + código em node).
- **O que está certo:** os números de hoje das tabelas principais (bases, setores nominais, bandas, pernoita, DDO/IDO/WFLY, SNC,
  RDP, matrizes ADTY, Quadros 1–4 do FTL, tabela de repouso a bordo da cabine) e o eixo piloto/cabine (nenhum valor trocado).
- **O que está errado:** as regras, o que falta modelar e os textos. Ver o relatório.
- **Não conferido:** nada no iPhone; IPC do INE, SMN e RMMG (não estão em `fontes/`); escalas reais eCrew/PDF; interpretações da EASA.
- Nada corrigido ainda. Ficheiros por gravar: `docs/auditoria-calculos*.md`, `fontes/ftl/`, `fontes/README.md`.

---

## 2026-11-04 (noite) — CITAÇÕES easyJet conferidas no texto oficial (Opus 5.5)

**Novo golden `npm run test:citacoes`** (`scripts/citacoes-easyjet.test.js`, 174 asserções, na cadeia do `npm test`): cada
citação da Biblioteca, da Prova e dos rótulos dos acordos é procurada em `fontes/ae-easyjet/` — prefixo certo (pilotos SPAC
numeram por **Artigo** → "Art. N"; cabine SNPVAC por **Cláusula** → "Cl. N.ª"), o artigo/cláusula/ponto do Anexo I existe, e
o título oficial bate com o assunto. Também confere que cada rótulo citado tem tradução no i18n.
- **Erro a sério (pilotos):** DDO/IDO citavam "Cl. 68" e WFLY "Cl. 69" — números da CABINE; no SPAC os Arts. 68/69 são
  férias. Corrigido: DDO/IDO → **Art. 54.º** ("Trabalho em dias de descanso"; valor no Anexo I.13 WIDO), WFLY → **Art. 62.º**
  ("Contacto em dias de folga", n.º 2). Nenhum valor € mudou.
- **Cabine:** "Art." → "Cl." em 14 rubricas da Biblioteca, 5 da Prova, nos rótulos do `ae/easyjetSnpvac.js` (+ i18n, chaves pt
  e valores en juntos) e no comentário de `data/aeEvents.js`. Os números estavam todos certos.
- **Formulário do serviço:** "Per-diem da rota (Art. 53)" aparecia também aos pilotos → agora Art. 37.º (pilotos) / Cl. 53.ª
  (cabine). Faltavam traduções de 4 rótulos da cabine (€115/€140 Cl. 68.ª, Cl. 34, Cl. 35) — acrescentadas.
- `npm test` verde (28 suites) · guardião do design sem dívida nova.

---

## 2026-11-04 (tarde) — SNC UM POR SERVIÇO · doença pela lei (Opus 5.5)

**Estados vistos ✅ no iPhone nesta tarde:** doença (piloto) · **standby** ("Se te chamarem agora: PSV até ~04:00" —
conservador: conta do início do standby) · **em voo com a linha do dia de serviço** (2 troços, ✈ no agora, "aterras com 6:00
de margem"; o alerta "Tenho descanso? Não · 10:15 (mín 12:00)" apareceu certo) · **pós-voo com o gráfico dos 7 dias** (7
letras, ontem a cinzento, hoje a tinta, "10 h de 60"). Afinações: o corte por baixo dos dígitos passa a depender do que vem
a seguir (rota 0,22 · frase 0,13 — o standby ficava a ~11 pt) · o recorte do ✈ a 16 pt (tapava o troço já voado) · o mosaico
do mês "NOV · ESTIMADO" (cortava). **Falta só:** a disrupção e o aviso de RDP (precisam de um atraso verdadeiro) e a conta de
CABINE (a doença Cl. 61.ª e o RDP só aparecem lá).

- **SNC — erro corrigido (golden primeiro, `test:disruption` 66):** o aviso "Registar +N SNC" depois da importação usava
  `shortNoticeCandidates` (qualquer mudança a ≤ 7 dias, sem 48 h nem 2 h, sem ver os já registados) → 3 SNC num só serviço
  de teste. Lei lida no BTE: **Art. 63.º SPAC n.º 4** (BTE 40/2023, agora em `fontes/ae-easyjet/`) e **Cl. 66.ª SNPVAC n.º 3**:
  "o pagamento será devido comparando o novo serviço com o planeado em escala nas 48 horas antecedentes" → **no máximo UM
  por serviço**, ≥ 2 h, sem assistência. Agora `sncToRegister` (data/disruption.js) no arquivo das mudanças; tira os dias
  já com SNC. Os SNC de teste a mais apagam-se à mão (a app nunca apaga registos).
- **Doença:** cabine passa a dizer o que recebe pela **Cl. 61.ª** (era "Art. 61" e uma instrução para a app): dias 1–3 sem
  complemento; do 4.º, 45 % do salário diário além do subsídio da SS (BTE 8/2024 p. 302). O número sem o "º" gigante:
  piloto "1 · de 3 pagos" (Art. 48). ✅ no iPhone (conta de teste = PILOTO).
- **Pendência:** a Biblioteca da cabine escreve "Art." em todas as rubricas (54, 61, 62, 65, 68, 69…) — o AE da cabine usa
  "Cl." — passagem própria com teste de citações contra `fontes/ae-easyjet/` (como o da TAP).

---

## 2026-11-04 — A BARRA DE BAIXO COMBINA COM O INÍCIO v6 (Opus 5.5)

Nuno: "o menu da app combina com o layout novo da aba Início?" No essencial sim (paleta, ícones, ponto amarelo = realce,
noturno herdado, 49 pt nativos, ícones inativos 4,51:1). Corrigido em `components/TabBar.js`:
- **＋ calmo** (escolha do Nuno; refs Breathwrk/Oura/Wabi/Paramount+ no Mobbin): fundo suave (`soft2`), ＋ a tinta, **sem
  sombra** — antes era um círculo preto com sombra a 20 pt da 1.ª tecla preta do Início (dois primários lado a lado).
  O primário do ecrã é a tecla. **Nas edições SPAC/SNPVAC o ＋ fica neutro** (a cor do sindicato fica na 1.ª tecla e no
  ponto da aba) — muda a nota de 2026-11-03 que punha o `action` também no ＋.
- Rótulos das abas **11 pt** (eram 9,5 — mais pequenos que tudo no Início) · espaço/cores/letra pelos tokens.
  Guardião: dívida **−4**, chão regravado.
**Logo a seguir — A PLACA FLUTUANTE (Nuno escolheu, mesma sessão; substitui o ＋ calmo):** a barra passa a ser uma
cápsula ESCURA como a placa do painel do Início (`PLATE.day`/`.night`), a aba ativa em `BRAND.onDark` (amarelo; nas
edições, a cor do sindicato sobre placa) com o ponto por baixo, inativas em `PLATE.sub` (~7:1), e o ＋ num círculo À
PARTE, à direita, da mesma placa, ＋ claro, sem sombra (refs Apple Fitness · Oura · Wabi). Continua EM LAYOUT e com a
mesma altura (o Início não perde espaço); o menu do ＋ abre à direita, por cima do círculo. Recusados: "painel de
partidas" só com palavras (pesa, lê-se pior sem ícones) e a barra plana afinada.
**Por ver no iPhone:** a placa de dia e de noite, o ponto amarelo na aba ativa, o ponto laranja da Escala, o menu do ＋
(o × cai em cima do círculo).

---

## 2026-11-04 (madrugada) — AUDITORIA DO TRIPULANTE · fecho do mês · RDP confirmado no BTE (Opus 5.5)

**Princípio novo (Nuno):** "todos os estados são informação para os tripulantes — piloto ou cabine". Escrito como
**princípio 8** em `docs/living-interface.md` §1 (5 perguntas) e aplicado em `docs/auditoria-tripulante.md` (11 estados).
- **Fecho do mês** (crítica externa, 6 pontos aceites): "Até hoje X € · resto do mês Y €" no lugar de "As parcelas somam o
  total" (`data/stats.js` monthSplit, golden `test:stats` 173) · Extras abrem a lista do que incluem · 2.º cartão =
  próximo serviço · "Tempo de voo · últimos 28 dias" com ✈ · teclas Registar um extra · Relatório do mês · Auditoria/Ver a
  escala · o tempo no topo só na folga e nos estados ao vivo.
- **Auditoria aplicada:** frases da véspera/pernoita só dizem "verificado/tratado" com o repouso ✓ (golden
  `test:statevoice` 73) · **a pílula REPOUSO da pernoita/pós-voo media o repouso errado — corrigido** (`data/today.js`
  restStatus, golden NOVO `test:reststatus`) · disrupção por papel (205 f: comandante vs FO/cabine) + margem com o atraso ·
  folga "Livre até … · report …" e horas com < 48 h · "Escala em dia" · "Partilhar o voo" · "Ver o serviço" · standby e
  férias com texto do tripulante.
- **RDP confirmado no texto oficial:** AE easyJet × SNPVAC, BTE 8/2024, **Cl. 67.ª** (p. 304–305) — descarregado do DRE
  para `fontes/ae-easyjet/` (SHA-256 no `fontes/README.md`, `.txt` versionado). Mede "o término do tempo de serviço (calços
  mais 30 minutos)" contra a escala programada e o n.º 3 fala de "atraso" → **um atraso operacional ≥ 119 min conta**.
  Na disrupção da cabine: "Possível RDP · Cl. 67.ª — reclama no RDF; a base aprova · até 23,00 €" (`liveRdp`, golden
  `test:disruption` 54 com a citação conferida). **Para o advogado:** a empresa pode ler "alterado" como mudança de
  escala; e o n.º 1 diz "119 ou mais" e logo a seguir "superior a 119" (a app usa "119 ou mais").
**Vistos ✅ no iPhone:** o fecho novo (Nuno "confirmo") · a folga com as horas ("11 h", "Escala em dia", Próximos serviços sem
repetir o herói, "Ver o serviço") · as **férias** (25 de 25, "pelos dias de férias que registaste", sem teclas nem cartões).
**Depois disso (por ver no iPhone):** a folga com "Livre até hoje/amanhã às 06:00" numa linha (partia em 2 ao lado da
pílula) · o cartão do mês **sem a barra** de dias (também no cartão largo) · a frase da folga à noite com serviço amanhã
passou a "Noite tranquila. Report amanhã às 08:15." (dizia "dorme sem alarmes"; golden `test:statevoice` 75).
**Falta ver (próxima sessão):** standby · disrupção e o aviso de RDP (precisam de dados verdadeiros) · doença · o gráfico
dos 7 dias no pós-voo · a linha do dia de serviço no em voo.
**Mais duas críticas externas (Nuno colou, 2026-11-04 ~01h) — aplicado:** férias com o PERÍODO ("férias de 28 out a 4 nov",
no lugar de "pelos dias que registaste") · ÚLTIMO dia de férias: "Último dia de férias. Amanhã: report às 08:15." (golden
`test:statevoice` 77) + Próximos serviços, sem repetir o regresso na linha cinzenta (✅ iPhone) · coluna ROTA com "→" (como o
resto) · folga em "11 h 28" (nunca "11:28", que se lê como hora) · férias por gozar a LARANJA de novembro em diante, com
"o ano acaba daqui a N dias" · cartão do mês com "variável até hoje +X €" (o total igual dia após dia é a PREVISÃO do mês,
não um número fixo). **Não era erro:** "25 de 25" no teste (não havia dias de férias registados) e "report daqui a 7 h"
(o BCN era quinta, a 31 h). **Pendência alargada:** os setores que não encaixam também ENTRE dias (pernoita em LGW e o
serviço seguinte a partir de LIS, sem posicionamento) — avisar na importação.

---

## 2026-11-03/04 (noite) — "TESTAR OS ESTADOS" NO IPHONE · Início v6 afinado (Opus 5.5)

**Vistos ✅ no iPhone:** configuração (com os 3 passos) · folga (com serviço) · véspera (com e sem report) · hoje
pré-report · em serviço antes da partida (com e sem report) · em voo · pernoita · pós-voo (o estado mais cheio: cabe sem
deslizar, ~48 pt de folga). Afinações e correções, todas por escolha do Nuno (refs do Mobbin em `referencias/inicio/`):
- **Configuração:** os 3 passos do 7.º passo da configuração (mesmas palavras) enchem o meio.
- **Arrumação "documento" + teclas presas ao fundo:** placa do tamanho do conteúdo, tudo encostado ao topo; as 3 teclas
  ficam no fundo (sempre no mesmo sítio para o polegar) — o espaço livre fica entre os cartões e as teclas. Recusado: o
  número centrado numa placa que crescia (flutuava numa caixa com aresta).
- **Ritmo da placa, MEDIDO nas capturas** contra o Tempo da Apple (~20 pt visíveis de cada lado do número): `TUNE.rhythm`
  (rótulo→número 12 · número→rota 8) · aparo assimétrico dos dígitos `TUNE.trimBottom` (ao vivo 0,22 · calmo 0,13 — por
  baixo dos dígitos há mais vazio) · `TUNE.destTrim` 0,15 (a rota e a linha de baixo são um grupo: ~9 pt). Lição: o
  espaço no código não é o que se vê — os dígitos grandes trazem vazio dentro da caixa; medir na captura.
- **Barra do em voo → a LINHA DO DIA DE SERVIÇO** (`data/dutyLine.js`, golden `test:dutyline` 25/25, 26.ª suite): do report
  ao limite do PSV (o MESMO "PSV até"), setores como troços, ✈ = agora, "aterras com 8:30 de margem" (vermelho se passa).
- **Pós-voo:** o número é uma DURAÇÃO — "5:00 h" + rótulo "PSV de hoje" ("05:00" lia-se cinco da manhã) · "Repouso até
  amanhã às 10:45" em destaque · sem a frase (repetia "Dia fechado") · teclas Registar o sign-off · Limites · Ver o
  serviço (saíram "Amanhã", que repetia o painel, e o € como tecla).
- **Mosaicos lado a lado** quando os 2 secundários são números (7 dias com 7 barrinhas do mesmo `dayLog` · mês só
  tipografia, "+€ hoje" a verde, sem a barra que contava dias); avisos de texto continuam com a largura toda.
- **"A seguir" aberto até 3** (desce para 2 se não couber — o ecrã mede-se), "Mais N ⌄" abre o resto; cabeçalho
  "REPORT" (era "HORA").
- Tempo no destino sem "19° a 19°".
**Erros a sério corrigidos (golden primeiro onde há motor):**
- Dia com 2 serviços: o Início só lia o 1.º (o 2.º voo aparecia sem rota, pernoita, hotel nem ganhos) → lê todos e
  mostra o próximo que ainda não acabou (`dayFlights`; quem lê o registo usa `flight.svc`, nunca `duties[dia]`).
- Serviço gravado sem hora de report: o Início largava o registo → usa-o, o relógio conta à partida, PSV "não calculado".
- Motor dos estados (`data/crewState.js`, `test:crewstate` 44 → 51): a pernoita decide-se pelo serviço que acaba por
  ÚLTIMO (não o 1.º) · um serviço sem report já "acaba" (âncora = partida) e o dia pode fechar.
**Pendências novas:**
- **Importação não avisa setores que não encaixam** (achado: "EZY9991 LIS-FNC" depois de aterrar em FNC deu
  "LIS-FNC-FNC" e pernoita em FNC, sem aviso) — avisar "o 2.º parte de LIS mas o 1.º aterrou em FNC".
- **3 × "Alteração de escala (SNC) +60,00 €"** no mesmo dia (das mudanças de teste) — confirmar no AE se cada mudança
  soma um SNC ou se conta a mais. Mexe em €: golden primeiro.
- **Voo noturno que aterra depois da meia-noite:** depois das 00:00 o Início já olha para o dia seguinte → a pernoita /
  pós-voo desse voo não aparece (o motor pensa dia a dia). Decidir a regra (o "dia de serviço" até ao repouso).
- **Escala:** a etiqueta do dia mostra a estação do 1.º serviço (dia com 2 serviços → errado) — rever com a Escala nova.
- **Pesquisa de hotel do Apple Maps** → `docs/dev-build.md` item 9 (Google recusado; OpenStreetMap recusado).
- **Linha do dia de serviço** também no pré-report e em serviço antes da partida (proposta, por decidir).
- **Atualizar o esboço `design/inicio-v6.html`** com o que mudou (teclas no fundo + documento, mosaicos, "A seguir",
  pós-voo, linha do dia) — os mockups mandam na hierarquia; e o guião `docs/verificacao-device.md` (pós-voo, em voo).
**Testado no PC:** `npm test` verde (26 suites) · guardião sem dívida nova. **Não verificado:** a coluna de hoje do
gráfico dos 7 dias (último ajuste, passou a meia-noite) · iPhone pequeno · letra dinâmica grande · VoiceOver.
**Depois da meia-noite (✅ no iPhone, no "hoje" pré-report):** os mosaicos alinhados (cima com cima, fundo com fundo) ·
**regra de cores** (Nuno "está bem"; escrita em `docs/design-system.md`): amarelo = agora/realce · **verde = bom** (dentro
dos limites e os **+€ de um dia** — ganhos de hoje/amanhã, esta noite; o total do mês fica a tinta) · laranja = atenção ·
vermelho = excede · tinta = o resto · a linha do dia de voo perdeu "pernoita em …" (a tecla Hotel já o diz). Gravado
`83dc3a4` + `ce81204` (ramo `inicio-v6`, sem push).
**A seguir (✅ no iPhone, Nuno "está tudo ok"):** a lista do que vem a seguir ganhou o título **"PRÓXIMOS SERVIÇOS"**
("serviços", não "voos": também há standby/formação) por cima das colunas, e a coluna **ROTA** mostra a rota inteira como
no eCrew ("LIS–FNC–LIS"; encolhe se for longa) — só o destino escondia os setores do meio (refs Fly Delta/Air NZ).
**PENDÊNCIA COM PRIORIDADE — MODO ESCURO DA APP TODA (decidido 2026-11-04, opção 2):** hoje a app ignora o modo escuro
do iPhone (`app.json` está em `automatic`, mas nenhum ecrã lê `useColorScheme`): os ecrãs ficam brancos e só o teclado,
os avisos (21 `Alert`) e a folha de partilhar ficam escuros. O problema real: às 4h, no pré-report, o Início está claro
(o noturno só entra na véspera/pernoita) e encandeia num quarto às escuras. **Projeto próprio, depois de acabar os
estados:** todos os ecrãs com versão escura (os tokens `PELE_NIGHT` são o ponto de partida), contraste medido, guardião
do design, refs do Mobbin ecrã a ecrã. Rever então a regra do canon ("o noturno é conduzido pelo ESTADO do dia, não pelo
sistema") — o significado "véspera/pernoita" tem de sobreviver (ex.: a placa noturna continua a dizê-lo). Recusado: só o
Início seguir o telemóvel (resolvia metade e mudava o significado do noturno).

---

## 2026-11-03 (noite, construção) — INÍCIO v6 NO CÓDIGO (Opus 5.5 Extra)

**Feito:** `screens/HomeScreen.js` reescrito pela anatomia aprovada (`design/inicio-v6.html`). Ficaram intactos o motor
(`data/crewState.js`), as frases (`data/stateVoice.js`), os cálculos (PSV, repouso 235, per-diem, pernoita, mês) e as
folhas (porquê, hotel, partilha, auditoria, boas-vindas, dica do ＋).
- **A placa:** ao vivo (véspera · hoje · disrupção · pernoita) escura, com a hora do próximo marco a amarelo (104) e a
  contagem no rótulo; calmo (folga · pós-voo · férias · doença · fecho · configuração) no papel, com o número a tinta (até
  150, encolhe pelo comprimento: "1 284,50 €" cabe). Fases do dia de voo: antes do report → hora do report; em serviço em
  terra → hora de partida; no ar → hora de chegada + barra do setor; aterrado → "falta o sign-off".
- **Linhas do painel:** hora do report · destino (ida-volta = a estação de fora; standby = SBY) · dia. No fecho do mês,
  as parcelas ocupam esse lugar.
- **Frase:** em letra normal; agora também na véspera, no pós-voo e na pernoita (as frases já existiam no motor, só
  estavam caladas). A disrupção não tem frase; as do "hoje" foram feitas a seguir (ver "Decidido a seguir").
- **Secundários (máx. 2):** fila de prioridade — calendário ilegível · alerta de lei (vermelho) · documento expirado ·
  limites com o atraso · voo desviado/atrasado · registo atrás do real · escala mudou (cala-se quando a frase já fala
  disso) · aeroporto com atrasos · documento a expirar · o que o momento pede (avião, tempo no destino, ganhos do dia,
  pernoita, semana de 7 dias, auditoria) · e nunca vazio: o mês estimado (sem acordo: voo em 28 dias).
- **3 teclas** (tabela da v4): folga Ver a escala · Limites · Simular | véspera **Lembrete 05:05** · Limites · Partilhar o
  voo | hoje Família · Limites · Hotel/Simular | em voo Partilhar a chegada | disrupção Avisar a família · Limites com o
  atraso · Simular | pernoita Hotel · mapas · Serviço de amanhã · Partilhar | pós-voo Registar o sign-off · **+€ hoje** ·
  Amanhã | fecho Registar um extra · Ver nos Números · Auditoria/Simular | configuração Ligar o calendário · Importar o
  PDF · Ver um exemplo | férias e doença: nenhuma. "Limites" abre o porquê de hoje (ou a margem, ou os Números).
- **Saíram:** halo/véu/candeeiro (sistema de luz), bilhete manuscrito, fantasma pálido, saudação, chip das horas, barra
  de ações, colunas de estado da folga (o saldo de férias deixou de aparecer na folga).
- **Tokens novos (`data/constants.js`):** `PLATE` (placa dia/noite e as pílulas sobre ela) · `PELE.greyOnSoft` ·
  `PELE.okText` · `PELE.plate` · **`BRAND.panel`** (a hora do painel, fixa no amarelo em todas as edições — opção 2).
  A 1.ª tecla usa `BRAND.action` (à noite, a tinta clara); o ponto "ao vivo" usa `BRAND.onDark`.
- **Movimento:** dígitos Solari (rotateX, 460 ms, cascata de 70 ms, native driver) ao entrar e quando um dígito muda;
  ponto "ao vivo" a pulsar só com o ecrã à vista; movimentos reduzidos = seco. A passagem calmo ↔ ao vivo com o
  ecrã aberto é uma troca seca (a "placa a escurecer do topo" do esboço **não foi feita**: rara, e a letra mudava de
  cor a meio).
- **Barra de estado do iPhone:** clara sobre a placa e à noite (corrige também a noite antiga, que tinha letra escura
  sobre fundo escuro).
- **Lembrete para acordar:** `scheduleWakeUp` em `data/reminders.js` (sobrevive ao `syncReminders`; sair da conta
  apaga). Na Expo Go diz, num aviso âmbar, que só funciona na app instalada → entra na lista do dev build. Dois tipos
  novos de aviso no `Toast` ('bell', 'alert').
**Medido no PC:** `npm test` verde (25 suites) · pacote iOS gera · guardião: Início 73 → 0 (chão gravado; total tipo
238→218 · <11 118→109 · espaço 463→434 · raio 61→57 · cores 76→65) · **contraste calculado** em 26 pares novos: falhavam
a pílula vermelha calma (4,47 → vermelha cheia com letra branca, 5,30) e a vermelha na placa noturna (4,04 → `#EC857B`
com fundo a 16 %, 5,07); a mais baixa que fica: pílula laranja na placa noturna 4,64 · **altura calculada** com as
métricas lidas das fontes (Barlow 1,2 em de linha e dígitos de 0,7 em; Hanken 1,30 em): o estado mais alto (pós-voo com
frase, 2 secundários com barra e 2 linhas) dá 703 pt nos 714 úteis a 390 × 844 (com 16 pt entre blocos dava 715 → 12).
**Não verificado:** nada no iPhone. iPhone pequeno (SE) vai deslizar · letra dinâmica grande · VoiceOver · o lembrete
(dev build). A posição dos dígitos dentro da caixa depende de como o iOS assenta a Barlow: o `TUNE.trim` (0,08) afina.
**Decidido a seguir (Nuno: "sim" às minhas recomendações, mesma sessão):**
- **Lembrete para acordar:** fica a tecla; o aviso de sucesso diz "Não substitui o despertador" (uma notificação pode
  não tocar em silêncio/modo Dormir). No dev build passa a **alarme a sério com o AlarmKit (iOS 26)** — `docs/dev-build.md`.
- **Placa a escurecer do topo:** não se faz (rara; os dígitos que mudam já viram). Revê-se só se no iPhone parecer brusco.
- **Saldo de férias:** vive nos Números (cartão "Férias 2026", já existia). No Início volta só na folga, **de outubro a
  dezembro, se sobram dias** ("Ficam 9 de 22 dias · gozam-se no ano (CT 240.º)" → Números), só com acordo que regista férias.
- **Frases do dia de serviço — FEITAS, golden primeiro** (`test:voice` 60 → 68): "Tudo pronto." só com o voo ao vivo sem
  atraso E os limites cumpridos; casaco a ≤ 10° e chuva com o tempo de AGORA no destino (nunca previsão inventada);
  em voo "Está a correr como previsto." só com o feed; aterrado/não-voo/tempo ameno sem feed = sem frase. A
  disrupção continua sem voz. O secundário do tempo no destino cala-se quando a frase já falou dele.
**Revisão independente do código (um agente à parte, só erros reais) — 0 que rebentem; corrigidos depois de os
confirmar no código:** o lembrete para acordar era apagado em cada arranque a frio (`cancelAllReminders` com o
utilizador ainda vazio) e ao desligar os lembretes → agora vive à parte (só sair da conta o apaga, `clearWakeUp`), com o
mesmo id (nunca duplicado) e ligado ao dia + report (`validateWakeUp` a cada mudança da escala: report mudado ou
serviço apagado → cai) · véspera sem hora de report mostrava a partida como "Report amanhã" → "Partida amanhã · sem hora
de report" · pernoita de 2 noites dizia "Report amanhã" → diz o dia · o cartão partilhado na véspera dizia "Hoje às" →
sem pílula para outro dia · as parcelas do fecho não somavam (faltava o abono para falhas) → entra nos Extras, como nos
Números · "Atraso +0" e hora riscada igual à nova → "Atrasado" e sem riscado · "rotação sem atraso" sem dados do inbound →
só a matrícula · o standby dizia "tempo de standby descontado (225)" sem o motor o aplicar → "Estimativa: PSV a 1 setor
desde o início do standby (225). Confirma na Simulação." · "Ver um exemplo" antes das 18h mostrava "Sem serviços
marcados" → a folga lê o voo de exemplo · VoiceOver: o herói e os secundários sem toque eram botões "esbatidos" (e o link
da privacidade ficava inalcançável) → blocos normais · em voo, "A seguir" repetia a 1.ª linha → só a pernoita · a tecla
"Registar o sign-off" abria o detalhe só de leitura → abre logo o formulário (`DutyDetail` aceita `edit`); com o sign-off já
registado diz "Ver o dia" · as interpolações do Solari passaram a ser criadas uma vez (sem saltos a meio).
**Ficou como está (decidido):** a tecla "Amanhã" do pós-voo repete a 1.ª linha do painel, mas está no esboço aprovado.
**Voo ao vivo segue o SETOR ATIVO — CORRIGIDO (Nuno: "corrigir isto", mesma sessão):** antes seguia o nº do 1.º setor
o dia todo e um atraso dele punha os setores seguintes em disrupção. Agora `activeLegIndex` (`data/flightDelay.js`,
teste primeiro em `test:flightstatus`, 51 → 66): o setor ativo avança pela chegada REAL/ESTIMADA do voo seguido (um setor
atrasado já não "acaba" no ar à hora planeada) e nunca volta atrás no mesmo dia (um setor que aterrou cedo fazia o feed
oscilar). Setor sem número → não se segue nada (nunca o de outro setor). O estado só vale para o voo pedido. O aviso
"o registo ainda tem o planeado" só se marca com o ÚLTIMO setor (é com os calços dele que o App o limpa); o PSV com o
atraso só é "facto" quando o último aterrou (antes é projeção). As horas reais do feed passam a valer em dias de
vários setores. O estado é pedido outra vez ao voltar ao Início (o servidor guarda 60 s) — antes só ao puxar.
**Pendente:** a Caveat continua no arranque (o detalhe do hotel usa-a) · a Escala na linguagem do Início · confirmar no
iPhone que `alignItems: 'baseline'` alinha a unidade com os dígitos animados.

---

## (feito acima) CONSTRUIR O INÍCIO v6 — o plano que esta sessão seguiu

**Modelo:** sessão nova em **Opus 5.5 Extra** (base nova de um ecrã — tabela do método).
**O que está aprovado:** `design/inicio-v6.html` (https://claude.ai/artifact/UBfuuAehZRYjjSbfR2TPJh, versão 3) — o
sistema "ao vivo / calmo", os 2 secundários, as 3 teclas e o Solari; detalhe nas duas entradas abaixo. A tabela de
atalhos por estado está em `design/inicio-v4.html`; os outros momentos desenhados também.
**Como:** `screens/HomeScreen.js` (1885 linhas) ganha a anatomia nova; ficam o motor `data/crewState.js`, as frases
`data/stateVoice.js` (golden), os cálculos e os avisos. Saem o halo (sistema de luz), o bilhete manuscrito, o fantasma
pálido, o chip das horas e a barra de ações. Tokens novos: `PELE.greyOnSoft`, `PELE.okText`, `PELE_NIGHT.plate` e os
fundos das pílulas. Movimento com a skill `animacoes`. Golden e guardião verdes; ver no iPhone ("testar os estados").
**Gravado nesta sessão:** `63726c9` (versões do Expo que o `expo start` propôs) · `ed2fd87` (Escala v2 + esboços).
**Depois:** a Escala segue a linguagem do Início (a escolha A/B/C da `escala-v3` fica para lá).
**Edições SPAC/SNPVAC no Início v6 (Nuno: "vamos usar as cores deles?") — estudo LOCAL `design/edicoes-inicio.html`
(não publicar):** Opção 1 = a cor deles em tudo (a hora fica azul: SNPVAC 7,5/6,6 noite · SPAC 5,6/**4,9** noite) ·
**Opção 2 (recomendada) = a hora do painel fica AMARELA em todas** (convenção do aeroporto, 10,6) e a cor deles vai para
o que se toca (1.ª tecla 6,4/5,0 · ＋ · aba) e para o ponto "ao vivo" (SNPVAC usa o tom do escuro #6FAAE3: o cobalto dá
2,9 na placa). Pede um papel novo em `BRAND` (cor do painel, separada de `onDark`). **✅ DECIDIDO: Opção 2 (Nuno,
2026-11-03).** Na construção do Início: criar o papel do painel (fixo no amarelo em todas as edições) e usar `action`
na 1.ª tecla e no ＋, `signal` na aba, `onDark` no ponto "ao vivo".
Continua a valer: só com autorização escrita de cada sindicato; advogado.

---

## 2026-11-03 (noite, mais tarde) — INÍCIO v4: "mais moderna e clean", informação certa para cada momento

**Contexto:** a Escala v2 FUNCIONA no iPhone (16/16) mas o Nuno achou-a "genérica"; ronda 3 da Escala (letra da casa ·
fantasma · poster no dia, `design/escala-v3.html`, https://claude.ai/artifact/FPXPLFY5bkPDFpqfoYBybj) ficou SEM escolha
porque o Nuno pediu a app inteira "mais moderna e clean, com animações e sugestões, acessos rápidos e atalhos" e quis
começar pelo Início. **A Escala segue a linguagem que o Início fixar.** O código da Escala v2 continua por gravar.
**Escolhido (Nuno):** direções 1 (cartão do momento) + 2 (sugestões do momento) e ver a 3 (mosaico). Pediu a minha
recomendação sobre o que fica → **fica** o tema noturno e o fantasma PROMOVIDO a número do momento; **sai** a letra
manuscrita (a frase fica em letra normal) e o halo de luz (o tempo fica como dado). Refs em `referencias/inicio/`.
**Esboço:** `design/inicio-v4.html` (https://claude.ai/artifact/29hpznanZfKssbwQikVY4Q): folga · véspera (noturno) ·
pré-report · folga+mosaico. Cartão escuro "ao vivo" quando há serviço, claro quando é calmo; atalhos por estado numa
tabela (regras fixas, sem AI); movimento com propósito. **Versão 2 do artifact (Nuno: "faz outras variantes" — li como os
outros estados):** + em voo (barra do setor), disrupção (+25, hora riscada, sem frase), standby (fim da janela + "se te
chamarem agora"), formação + aviso de documento, pós-voo (claro, sign-off), pernoita (noturno, estação + hotel), fecho do
mês + escala mudou (total + parcelas), férias e doença (sem atalhos), configuração.
**Depois (Nuno: "outras versões do desenho · gosto das coisas grandes · lembra-te do tipo de utilizador"):**
`design/inicio-v5.html` (https://claude.ai/artifact/AyCUmV1SeLYKEqN7fxSN8d) — 3 versões × 2 momentos (pré-report, folga):
**A · Uma coisa só** (Brick, Cash App: número de 150 pt, botão largo + 2 redondos ao polegar, o resto a deslizar) ·
**B · Cartão de embarque** (Apple Wallet: códigos a 72 pt, horas, picotagem, atalhos no cartão, próximos empilhados) ·
**C · Painel de partidas** (o aeroporto: hora amarela a 96 pt, destino, estado, linhas dos próximos dias, 3 teclas).
Regras para quem usa (valem para as três): um número enorme por ecrã · hora/sítio/"está tudo bem?" sem deslizar ·
atalhos ≥ 48 pt na metade de baixo · contraste alto · letra dinâmica.
**Nuno: "misturar. que achas?" → proposta (minha), `design/inicio-v6.html` (https://claude.ai/artifact/UBfuuAehZRYjjSbfR2TPJh):**
um só sistema com duas intensidades. AO VIVO (véspera, pré-report, em serviço, em voo, disrupção, standby, pernoita) =
placa escura do painel de partidas (C), a HORA do relógio a amarelo (104 pt), a contagem no rótulo, o estado numa
pílula (a horas · atraso +25 · repouso ✓). CALMO (folga, pós-voo, férias, doença, fecho, configuração) = fundo claro
e o número enorme a tinta (A, 150 pt: "2 dias", "7:45"). Sempre: as linhas do painel com o que vem a seguir (hora ·
destino · dia) e 3 TECLAS no mesmo sítio, ao polegar (a 1.ª a tinta; tabela de atalhos da v4). Movimento: dígitos
viram como o painel Solari quando a hora muda; calmo↔ao vivo escurece do topo; reduzido = seco. O cartão de embarque
(B) sai do Início → proposta para o cartão que a família recebe. Mostrado em 6 momentos.
**Versão 2 (Nuno: "na parte das frases tem imenso espaço até abaixo"):** o meio passa a ser os **2 SECUNDÁRIOS** da fila de
prioridades do motor (living-interface §2): documento a expirar, escala mudou, o avião, o tempo no destino, os
limites, a semana, o dinheiro do mês. Nunca vazio (sem nada urgente → o dinheiro do mês). O que está num secundário
não se repete numa tecla (folga: tecla do € → Limites; véspera: tecla do tempo → Limites). Medido: tudo cabe nos 714 pt
(a folga passou a 2 linhas no painel). **✅ APROVADO pelo Nuno ("sim gosto", 2026-11-03).**
**Cores e letra (Nuno: "fica assim?") — fica a identidade, com acertos MEDIDOS:** papel/tinta/amarelo e Barlow Condensed
+ Hanken Grotesk como hoje. Amarelo SÓ sobre a placa escura (= `BRAND.onDark`, 10,62; noturno 9,36 → as edições por
sindicato trocam-no sozinhas); no claro os números são a tinta. Placa: rótulos #A3A39B 7,25 · pílulas verde 6,26 /
laranja 5,27. **Falhavam e foram corrigidos no esboço (v3 do artifact):** cinzento sobre o suave 4,03 → **#5E5E57 (5,84)**;
verde de texto sobre o suave 3,92 → **#0B6E43 (5,64)**. **Tokens novos a criar na construção:** `PELE.greyOnSoft`,
`PELE.okText`, `PELE_NIGHT.plate` (#18212D) e os fundos das pílulas sobre a placa. Letra: números 104 (hora ao vivo) e
150 (calmo) = escala decorativa ≥ 48 (TUNE); 44 · 26 · 24 e os `TXT` estão na escala. A Caveat (letra manuscrita)
deixa de ser usada no Início → ver se sai do arranque (menos uma fonte a carregar).
**Construção (quando aprovado):** é a BASE do Início novo (HomeScreen tem 1885 linhas) → sessão própria em Opus 5.5
Extra; o motor `crewState`, as frases (`stateVoice`, golden) e os cálculos ficam; muda a pele e a anatomia.
**Respondido ao Nuno:** o Início tem 10 estados no motor (`data/crewState.js`) + 4 variantes do "hoje" (pré-report,
em serviço/voo, standby, formação) + 2 avisos (escala mudou, documento) = 15 situações, em 2 temas (dia/noite).

---

## 2026-11-03 (noite) — Escala: esboço v2 APROVADO ("sim") e passado para o código — falta o iPhone

**Código (por gravar no git):** `screens/EscalaScreen.js` reescrito pelo esboço; cálculos intactos (€, repouso 235/220,
pernoita, linha do tempo). Sai a folha "Detalhe do dia" (Modal): o dia vive por baixo da grelha, com a pega
(PanResponder + Animated no driver JS: altura e deslocação; scroll desligado durante o arrasto; toque alterna;
movimentos reduzidos = troca seca; VoiceOver = botão "Mostrar só a semana / Mostrar o mês"). Tocar num dia desliza
só o necessário (200 pt da folha à vista, sem esconder a linha tocada). Emoji fora (🏨 🗺 🌙 → ícones `bed`/`pin` e
"pernoita"). Folhas do hub e do seletor de meses passadas a `TXT`/`SPACE` (‹ › do ano = `IconButton`).
**Verificado no PC:** guardião 181 → 0 na Escala (total: tipo 275→238 · <11 136→118 · espaço 552→463 · raio 78→61 ·
cores 96→76), chão gravado (`--atualizar`) · `npm test` verde · pacote iOS gera. **Não verificado:** nada no iPhone
(lista no bloco C de `docs/05-verificacao.md`). `design/escala*.html` antigos → `design/arquivo/`; §9 sem exceção.
**A seguir:** o Nuno vê no iPhone; afinações; depois o formulário de serviço (107 de dívida).

**Medido** (fontes da app, 390 pt): código a 11 pt cabe ("LGW" 25,9 px em 35,7 úteis; 33,6 a 375), "2× LGW" não
(42,9) · "folga" nos dias vazios 1,78:1 · hoje = borda amarela 1,73:1 (indicador pede 3) · tons pastel dos tipos
1,05–1,31 · dias de fora do mês 1,35 · cinzento sobre o fundo suave 4,03 · laranja da faixa de repouso 2,74 · folha do
dia com emoji (🏨 🗺 🌙) e tamanhos soltos · rótulo lateral ainda lá. Noturno: a Escala não tem.
**Escolhido (Nuno):** opções 1 + 2 do Mobbin → `referencias/escala/` (Tonal, Todoist, Google Calendar) + coleção.
Etiqueta por baixo do número (não a célula pintada) · por baixo da grelha SÓ o dia escolhido (não a agenda).
**Esboço:** `design/escala-v2.html` (artifact https://claude.ai/artifact/CbE66bEiaQEbi1SNiA5oV7). Hoje = círculo de
tinta, escolhido = anel, dia vazio = só o número, etiqueta 11 pt (preta no voo, um tom claro no resto), lua dentro da
etiqueta, 2 serviços = segunda camada, "€" extra sai da grelha, uma ação "Ver tudo", Zulu só quando difere da local,
resumo a tinta. Medido no esboço: célula 47,7 × 46 · grelha de 6 semanas 286 · cartão do dia com 132 pt à vista ao abrir.
**Ronda 2 (Nuno: "mês está enorme", Mobbin outra vez):** escolhidos título "Novembro 2026" a 30 pt + ‹ › redondos
(IconButton) + resumo numa linha ("17 serviços · 2 pernoitas · 418,60 € per-diem"; sai "folgas") — Orbit/pliability;
botão "Hoje" fora do mês corrente — Joi; o dia é uma folha encaixada com pega que encolhe o mês para a semana —
Outlook/Todoist. Sai o fantasma "2026" da Escala (as outras abas mantêm o PeleHeader grande; a linha de cima fica
alinhada). Medido: do topo à grelha 228 → 154 pt; cartão do dia com 193 pt à vista ao abrir (mês de 6 semanas).
Mesmo artifact (versão 2). Refs em `referencias/escala/` + coleção.
**Feito a seguir ao "sim":** ver o bloco do código acima (a pega ficou com Animated + PanResponder, sem Reanimated: a app
não tem `GestureHandlerRootView` e o gesto é só um).

---

## (histórico) LAYOUT: a ESCALA (Nuno: "vamos ao layout", 2026-11-03) — passos 1–4 feitos (ver acima)

**Modelo:** sessão nova em **Opus 5.5 Extra** (ecrã com referências e esboço — tabela do método). O Nuno escreve
"vamos à Escala".
**Onde ficou o layout (bloco C, `docs/05-verificacao.md`):** feitos a entrada (Porta), a configuração (+ "Liga a tua
escala"), o Perfil em índice + Família e o Início em folga (no código, por ver no iPhone). Próximo ecrã: **Escala** —
a maior dívida do guardião (181: tipo 37 · espaço 89 · letra < 11 18), depois formulário de serviço (107), Números
(101) e Início (73).
**Passos (método, fase 4):**
1. Medir o ecrã (`screens/EscalaScreen.js`): tamanhos, espaços, contraste, 390 px, noturno.
2. Mobbin: 3 a 5 referências de calendários/escalas das melhores apps → o Nuno escolhe → `referencias/escala/`.
3. Esboço em `design/` (o mockup manda na hierarquia; os números vêm de `TXT`/`SPACE`).
4. Aprovado → código; baixar o chão do guardião (`node scripts/design.test.js --atualizar`).
**Decisão pendente que entra aqui:** a exceção da grelha da Escala (etiquetas a 8–9,5 pt, abaixo da escala) —
decidir no iPhone.
**Ainda por ver no iPhone (não bloqueia):** §0b–§0i do `docs/verificacao-device.md` (o §0i com o kit de longo curso).

---

## Sessão seguinte (dia 4, continuação) — LIMITES DA TAP, motor v2: LONGO CURSO (gravado: `602e004`)

**Pedido do Nuno:** "continua e fazemos só o longo curso por agora". Mesma regra: tudo do texto oficial; "Excede" só
quando viola o texto em qualquer leitura.

**FEITO:**
- **Horas locais pela UTC.** A escala importada traz a hora UTC de cada perna. O motor passa as horas para o relógio
  da base e calcula a hora legal de cada aeroporto (`airportOffsetMin` em `data/zulu.js`, com cache dos fusos:
  um ano de escala passou de 109 ms para 38 ms em Node). Sem UTC, o longo curso fica em "Ainda não avaliado"
  ("Longo curso sem hora UTC").
- **7 regras novas**, só quando há longo curso:
  - pilotos: P32 (tempo de serviço de voo, Cl. 43.ª, com aclimatização e reforço), P36 (rotações, Cl. 33.ª e 39.ª),
    P39 (noite antes do longo curso, Cl. 39.ª, n.º 5), P49 (repouso, Cl. 41.ª);
  - cabine: C26 (PSV, Cl. 23.ª, n.os 2 a 5, 10 e 11), C41 (repouso, Cl. 29.ª, n.os 8 a 10), C15 (folga e RAD no
    regresso, Cl. 20.ª e 30.ª).
- **Lacunas da v1 corrigidas:**
  - pilotos Cl. 34.ª: 9 h de voo para solo ("incerto" até às 12 h da Cl. 25.ª); +2 h se o voo tocar as 2h00–5h59
    de Lisboa, também na "próxima saída de calços";
  - cabine Cl. 20.ª, n.º 3: a folga só começa na hora certa seguinte ao repouso e à transição (C14);
  - a hora de Lisboa vem da UTC.
- **Ecrãs:** a secção dos Números deixa de dizer "Só o médio curso". O detalhe do serviço e o Início usam o limite
  do longo curso com a rotação (`fdpForDuty`) e explicam o "incerto" (aclimatização, reforço, descanso a bordo).
  Os Números passam a frota de cada dia (`crewAt(d).fleet`) para o reforço.
- **Golden 230 → 443.** Cada citação, linha e valor dos quadros novos confirmados no texto oficial; casos à mão
  de GRU, EWR e SFO, no inverno e no verão. 26 suites verdes · guardião sem dívida nova · pacote iOS.
- Detalhe em `docs/ae-tap-limites.md`, §8.

**Para o Nuno saber (leituras do texto):**
- **Pilotos, zonas geográficas (Cl. 43.ª, n.º 3):** Lisboa é a zona −1 e GRU a −3 → 2 zonas. Por isso, numa rotação
  a São Paulo o piloto fica aclimatizado pela alínea c), embora a hora legal difira 3 h. É o que o texto diz.
- **Cabine, "4" em duas linhas do quadro do n.º 4:** com 4 h de diferença (GRU no verão), a app faz as duas leituras.
- **"N/A" e "-" nos quadros** (4 aterragens a partir das 16h00): "incerto", porque o AE não dá valor.
- **Acima do quadro:** pilotos num wide-body (ou frota desconhecida) → "incerto" (reforço até +5 h); num
  narrow-body → excede. Cabine com 1 setor até 16h30 → "incerto" (descanso a bordo); mais setores ou mais de 16h30 →
  excede.

**Continua de fora:** os setores em DHC dentro de um serviço de voo (precisa dos códigos da escala da TAP).

**Continuação (Nuno: "ok avança. e faz a (a)"):**
- **4 regras novas dos pilotos:** P22 (folgas depois do longo curso, Cl. 38.ª), P38 (fusos entre rotações, Cl. 39.ª,
  n.º 2), P33 (20 h de reforço por mês, Cl. 42.ª, n.º 4), P37 (Atlântico Norte, Cl. 39.ª, n.º 1).
- **Atlântico Norte = (a):** a região da ICAO, NAT Doc 007 V.2026-1 (texto e SHA-256 em `fontes/icao/` e
  `fontes/README.md`; a citação é conferida pelo teste). Certas: EUA, Canadá, Islândia, Gronelândia. "Incerto": o resto
  a norte do equador e a oeste dos 20°W. **Diferença do que eu tinha dito:** o norte do Brasil fica de fora do
  "Incerto" (está a sul do equador).
- **Kit de teste:** `docs/kit-teste/longo-curso-tap.ics` (10 voos inventados, 16 nov a 23 dez 2026), gerado por
  `node scripts/kit-longo-curso.js`; a TAP fica escolhível na configuração **só em desenvolvimento** (Expo Go,
  `__DEV__`, etiqueta "teste"). Guião §0i reescrito com os resultados esperados à letra; o caminho
  .ics → leitura do calendário → importação → motor foi corrido no PC e bate certo.
- Golden 443 → 481. 26 suites verdes · guardião sem dívida nova · pacote iOS.

**Corrigido (Nuno: "temos que corrigir o 1 e o 2. o que diz as leis?"):**
1. **Importação:** saída depois da meia-noite com a apresentação na véspera → a apresentação passa para a véspera e o
   serviço fica com o dia da apresentação (o serviço começa na apresentação: pilotos Cl. 6.ª, n.º 40; cabine Cl. 4.ª,
   n.º 25). Golden do calendário 44 → 48. Quem já tinha um destes voos importado vê, na próxima sincronização, o
   serviço na véspera como novo e o antigo como cancelado: confirmar os dois. O kit de teste tem um (Newark, 22 dez).
2. **Hora local:** pilotos pela Cl. 6.ª, n.º 14 (base nas 48 h depois de sair da zona da base, depois a origem do voo;
   médio curso sempre base) no trabalho noturno (P53) e como uma das leituras do repouso do longo curso (P49); cabine
   pela Cl. 4.ª, n.º 13 (partida ou chegada → duas leituras) no serviço noturno (C36). Golden 481 → 488.
   - **Continua "incerto":** a ida e volta de longo curso com os dois voos a tocar o período crítico, porque o AE não
     define "consecutivos" (Cl. 22.ª e 27.ª). Confirmado (Nuno: "não há nada na lei sobre isso?"): também não o
     definem a regra europeia (ORO.FTL.105 define "serviço noturno", não "consecutivos") nem o Código do Trabalho.
     Quem interpreta é a **comissão paritária** de cada AE (CT art. 493.º; pilotos Cl. 10.ª, n.º 6: as deliberações
     "vinculam as partes nos mesmos termos deste AE"; cabine Cl. 35.ª, n.º 6: integram o AE e publicam-se no BTE). A
     única deliberação TAP × SPAC encontrada (20 jun 2023) é sobre a utilização externa (RRCE), não sobre isto.
     **Pendência:** perguntar ao SPAC e ao SNPVAC (e ao advogado) se há deliberação ou leitura assente; até lá, "incerto".

**A seguir:** device (guião §0i, com o kit); os códigos da escala da TAP quando houver um exemplo do calendário.

---

## Sessão seguinte (dia 4) — LIMITES DE ESCALA DA TAP, motor v1 (sem ecrãs ainda)

**Decisões do Nuno:** D1–D12 todas como recomendado. E a regra por cima de tudo: **"tem que ser seguir os pdfs
oficiais. tem que ser tudo oficial, nada inventado"**.

**FEITO:**
- **Fontes no repo:** `fontes/README.md`. Os PDF do BTE ficam no PC, identificados por SHA-256; o texto extraído
  é versionado.
- **Motor `ae/tapLimits.js`, puro, golden-first.** 15 grupos de regras, cada um com a cláusula, a página e a
  citação literal, e as convenções escritas em pt e en.
- **Teste `scripts/ae-tap-limits.test.js`** (`npm run test:taplimits`, no `npm test`), com 211 asserções:
  - Parte 1: cada citação existe letra a letra na página indicada do texto oficial, e os valores das tabelas
    aparecem no quadro (o teste já apanhou uma página errada);
  - Parte 2: casos calculados à mão.
- **Tudo no `docs/ae-tap-limites.md`, secção 7.**

**O que o texto oficial mostrou (para o Nuno saber):**
- Os limites de PSV dos dois AE contam até 30 min depois dos calços (pilotos Cl. 6.ª, n.º 40; cabine Cl. 4.ª,
  n.os 25 e 44). Hora-limite de calços pelo AE = apresentação + limite − 30 min.
- D2 e D3 ficaram respondidas pelas definições oficiais (mês, ano, semana, "duty time").
- **Convenções novas, a confirmar:**
  - C10: a folga seguinte começa até 120 h depois do fim da anterior;
  - "consecutivos" = em dias seguidos;
  - P06: o 6.º dia conta a partir do dia em que acaba o descanso anterior;
  - C14: uma folga por cada 48 h livres.

**Fora da v1, por falta de dados (nada inventado):**
- P07, P08 e P10 (folgas dos pilotos): a app não guarda os dias de folga assinalados na escala.
- A app só conhece os códigos da escala da easyJet: na TAP, as assistências, as reservas e as folgas não são
  reconhecidas. É preciso um exemplo do calendário da TAP (títulos dos eventos, com dados inventados).

**Respostas do Nuno (mesmo dia):**
1. **"não tenho ainda da TAP. podemos é bloquear enquanto a opção de escolher a TAP até termos isso."**
   FEITO: `ROSTER_PENDING = ['tap']` e `isRosterPending` em `data/rosterCodes.js`. Na configuração, a TAP aparece
   esbatida, com "brevemente" e "A app ainda não lê a escala desta companhia.", e não se escolhe. O `OptCard`
   ganhou o estilo inativo. Golden +3. (Desde 2026-12-23 a lista é a das que se PODEM escolher, `ROSTER_READY`.)
2. **"temos que seguir sempre os acordos. o que está na lei."** "Excede" só quando o caso viola o texto em
   qualquer leitura; o resto fica "incerto".
   - **C10 saiu:** o prazo de 120 h entre folgas era nosso; fica o n.º 4 da Cl. 20.ª (C11) e as 13 folgas por
     trimestre (C14).
   - **"Consecutivos" pelo próprio AE:** um serviço ou uma folga/descanso semanal pelo meio separa-os; em noites
     seguidas são consecutivos; o resto fica "incerto".
   - **P06:** a leitura com mais tempo.
   - **C14:** as equivalências do AE (96 h = 2 folgas, 72 h = 1 folga + 24 h).

   Golden 213. Detalhe no `docs/ae-tap-limites.md`, §7.

**Esboço dos ecrãs ("faz o esboço"):**
- **Referências escolhidas pelo Nuno ("vamos à tua recomendação"):** lista agrupada pelo resultado (Credit
  Karma) + gráfico com a linha do limite (bunq) + aviso no topo (YNAB). Estão em `referencias/limites/` e na
  coleção do Mobbin.
- **Esboço** `design/limites-ae.html` (https://claude.ai/artifact/NKER48N36sqPF31D2v3tmr), com 4 ecrãs:
  - a lista nos Números;
  - a folha de um limite de horas;
  - a folha de uma regra que excede;
  - o detalhe do serviço, com o mais apertado entre AE e EASA (D1).
- **APROVADO (Nuno):** os 4 ecrãs, com a etiqueta "Incerto".

**FEITO no código (o motor ligado aos ecrãs):**
- **`components/AeLimitsSection`:** a lista nos Números.
  - Aparece por baixo de Voo e Corpo, só com meses na TAP.
  - No topo, o aviso curto leva à 1.ª regra; depois os grupos Excede, Incerto e Dentro.
  - Cada cartão tem a regra · cláusula, a frase e "e mais N".
- **`components/AeLimitSheet`:** a folha da regra.
  - **Limite de horas:** o valor de hoje e quanto falta ou passou; o gráfico do mês (a soma da janela em cada
    dia, a escala publicada a cinzento, a linha tracejada do limite); as outras janelas; a regra europeia ao lado.
  - **Outras regras:** a palavra do resultado, a frase e, nos noturnos, os 7 dias em causa.
  - **Sempre:** o resumo do que o AE pede, a citação literal do BTE com a cláusula e a página, o botão para a
    fonte oficial (DRE, confirmado por SHA-256) e as convenções.
- **`data/tapLimitsText.js`:** as frases (pt e en), puras. O "incerto" da v1 (longo curso, 5+ aterragens,
  trimestre em curso) não é problema da escala e fica fora do grupo Incerto.
- **Detalhe do serviço:**
  - "PSV máx." e "Calços até às" mostram o mais apertado entre AE e EASA, com a marca "AE" e a Prova do acordo;
  - linha nova "Próxima saída de calços" (na base: repouso + 4 h);
  - "Excesso (acordo)";
  - a explicação com os dois valores e as duas fontes.
- **Início:** o "Dentro dos limites?" e a hora-limite de calços usam o mais apertado ("(acordo)"). Um PSV acima
  do AE dá "Não — excede o limite do acordo".
- **Motor:** `current` (o valor de hoje em cada janela), `series` (o mês para o gráfico), `nextOffBlockAfter`,
  e `where`/`dates`/`fromAt`/`toAt` nos resultados.
- **Golden:** 213 → 224 (frases, grupos, próxima saída de calços). Ensaio com um mês inventado de piloto e de
  cabine: nenhuma frase vazia, "undefined" ou "NaN".
- **Fontes:** os PDF em `fontes/` são os do DRE (mesmo SHA-256) — os mesmos endereços da Biblioteca.

**Correção pedida pelo Nuno ("os casos que a v1 não avalia não aparecem — corrigir isto?"):** nada fica em silêncio.
- **Longo curso e aeroporto desconhecido:** linha à parte no fim da lista, "Ainda não avaliado", com o número de
  serviços e "vale a regra europeia, que a app já calcula". Não é "Incerto": não é o AE que deixa a dúvida.
- **5 ou mais aterragens (cabine):** o AE não tem coluna. O resumo diz "N só pela regra europeia" e o detalhe do
  serviço explica-o (Cl. 23.ª, n.º 1). O detalhe também avisa no longo curso e no aeroporto desconhecido.
- **Trimestre em curso:** se a escala publicada cobre o trimestre todo, há veredicto "pela escala publicada"; se
  não cobre, fica "x de 13 até agora".
- Golden 224 → 230.

**Para testar no iPhone:** é preciso uma conta de teste na TAP. Como a TAP está bloqueada na configuração, usar
uma conta de teste que já esteja na TAP ou, na Expo Go, escolhê-la com a etiqueta TESTE (`ROSTER_TRIAL`).
Guião §0h.

**Verificado no PC:** 26 suites verdes · guardião · pacote iOS. O motor ainda não está ligado a nenhum ecrã.
**A seguir:**
1. Os códigos da escala da TAP, quando o Nuno tiver um exemplo do calendário (desbloqueia a TAP e as regras de
   assistência e folgas).
2. O esboço de onde os limites aparecem (Início "Dentro dos limites?", detalhe do serviço, Números), com D1: o mais
   restritivo entre AE e EASA, com as duas citações.
3. Device.

---

## Sessão seguinte (dia 3) — LINHA DO TEMPO DO CONTRATO (companhia e base com datas) — FEITA

**Decisões do Nuno:**
- **3 linhas separadas** em vez de 1: categoria/contrato (a de sempre) · companhia+tipo · base. Cada mudança mexe só
  na sua linha, por isso uma transferência de base não estraga uma promoção posterior. Mudança em relação à proposta
  de ontem (1 linha com tudo), por esse motivo.
- **"Mudei ou corrigi"**, com o motor e os testes golden primeiro e o esboço depois.
- **Esboço** `design/linha-do-tempo.html` (https://claude.ai/artifact/5xJZWax4RgoDTuyxEmeCtL) **APROVADO** (5 ecrãs).
- **A janela "Mudar de companhia?" saiu:** a pergunta "O que aconteceu?" e o "Cancelar" do canto fazem esse papel.

**FEITO — motor (golden-first):**
- **`data/crewHistory.js`:** funções `resolveCompany`, `migrateCompany`, `companyStartYm`, `resolveBase`,
  `migrateBase`, `addBaseChange` (com `correct`, que corrige só desde a entrada na companhia atual),
  `startEmployment` ("mudei": períodos novos no mês de entrada; o que a antiga tinha marcado depois cai) e
  `moveEmploymentStart` (corrigir depois a data de entrada mexe na fronteira; com uma só companhia não muda nada).
- **`yearStats` aceita `aeAt`:** cada mês é somado com o seu acordo.
- **`reconcileDayLog` e `buildImportCandidates` aceitam `baseAt`:** a base em vigor em cada dia decide o repouso
  (12 h ou 10 h, ORO.FTL.235) e a pernoita.
- **Testes golden:**
  - stats 134 → 141;
  - FTL +3 (316);
  - importação +2 (67);
  - caso de referência: ano 2026 com jan–abr na easyJet FA e mai–dez na TAP CAB2. Dá 18 716,64 €
    (base 4×1346,57 + 8×1627,02, mais o abono só nos meses da easyJet). O cálculo antigo dava 19 524,24 €.
- **Migração suave:** sem linha guardada, fica 1 período com o valor atual, e os perfis antigos calculam como antes.
  As linhas vivem nos metadados da conta, como a `crewHistory`, e entram na exportação RGPD.

**FEITO — app:**
- **`App.js`:** `companyHistory`, `baseHistory`, `companyAt`, `aeAt` e `homeBaseAt` no contexto. `base` passa a
  ser a base em vigor hoje. O repouso de cada serviço gravado usa a base desse dia.
- **Cada ecrã usa o acordo, a companhia e a base do mês ou dia que mostra:**
  - Estatísticas (mês, ano, Auditoria e o nome da companhia no topo);
  - Escala (resumo, dia, códigos da grelha, hotel);
  - detalhe do serviço (€, Prova e hotel);
  - Extras;
  - folha do evento;
  - sino (resumo do mês);
  - Relatórios (disrupção e prova da promoção);
  - Disrupção;
  - formulário do serviço;
  - Simulação;
  - importação (base e € de cada dia);
  - hotéis.
- **Ecrãs:**
  - configuração em modo mudança com a pergunta "O que aconteceu?" e a data de entrada "Na TAP desde?" (com
    explicação easyJet/TAP e aviso se a data for antes da entrada na antiga);
  - Base no Perfil em 2 passos: a lista, com a atual marcada "atual", e "Porto, desde quando?" com "Mudei de base"
    (roda até ao mês atual, "Até … fica Lisboa", histórico) ou "Sempre foi esta";
  - o histórico da Categoria mostra só a companhia atual, por extenso;
  - "Na TAP desde" no Perfil mexe na fronteira das linhas.

**Verificado no PC:** 25 suites verdes · guardião sem dívida nova · pacote iOS.

**Fase 2, no mesmo dia (Nuno: "os três sim") — os limites que tinham ficado, também FEITOS:**
- **Frota com datas.** Vive no período da linha da categoria, como parte do posto:
  - `fleet` opcional;
  - uma promoção mantém a frota em vigor;
  - `yearStats`/`monthStats` usam a frota de cada mês;
  - os ecrãs usam `crewAt(data).fleet`;
  - Perfil → Frota no modelo da Categoria: cartões, "A partir de que mês?" e histórico.
  - Golden: piloto TAP OP3C, maio NB 202,50 + junho WB 225,00 = 427,50 (sem datas dava 450,00).
- **Vínculo com datas.** Vive no período da linha da companhia, porque faz parte da relação de trabalho:
  - `employment` opcional, `addEmploymentChange` e `coveredBy` (a regra do art. 496.º CT num só sítio);
  - o `aeAt` usa o vínculo de cada mês;
  - Perfil → Vínculo em 2 passos, como a Base: "Mudei de vínculo" ou "Sempre foi assim".
  - Golden: agência até 12/2024 → 2024 sem salário do AE; 2025 = 12×1346,57.
- **"Abrangido pelo AE" fica SEM datas.** Datar a filiação sindical é dado sensível (RGPD art. 9.º); vai para o
  pacote do advogado.
- **PDF da carreira.** O Percurso ganha três momentos novos:
  - "Entrada na TAP · categoria · Base Porto";
  - "Base Faro · transferência";
  - "Vínculo · contrato com a companhia".

  Também muda:
  - o "Início de serviço" mostra a companhia de então;
  - o fantasma do cabeçalho cobre a carreira toda;
  - o cabeçalho diz "Na companhia desde" depois de uma mudança;
  - a mudança de categoria do mês da entrada não aparece como promoção;
  - os nomes das categorias vêm do acordo de cada mês.

  Golden da carreira 45 → 60.
- **Verificado no PC:** 25 suites verdes (stats 161, FTL 316, AE 453, carreira 60) · guardião · pacote iOS.

**Falta:** iPhone (guião §0g). Não está no git (o Nuno pede quando quiser gravar).

---

## Sessão seguinte (dia 2) — a escala entra na configuração (ANTES da linha do tempo e da TAP, decisão do Nuno)

**Nuno (captura do Início vazio):** "falta esta parte da configuração". Ligar a escala acontecia depois das 6
perguntas, no Início, com o desenho antigo, e o rótulo "PRIVACID…" aparecia cortado.
- **Corrigido já:** a coluna do rótulo do Início tinha largura fixa de 70; passou a mínima.

**Esboço do 7.º passo:** `design/configuracao-escala.html` (https://claude.ai/artifact/PpoqP1hQTBuh24VWHwiVgk).
- O passo: título, 3 passos numerados e a linha do escudo; "Ligar ao calendário", "Importar o PDF" e "Agora não".
- A autorização do iPhone: proposta de frase nova, que fala dos limites e do salário.
- Escolher o calendário: a dica do eCrew vem ANTES; o calendário com serviços fica "sugerido".
- A escala encontrada: o número grande, a divisão por tipo e os voos sem rota; "Guardar a escala" e "Rever um a um".

Nada se grava sem confirmar. **APROVADO (Nuno):** os 4 ecrãs e o "sugerido".

**FEITO no código:**
- **`OnboardingScreen` tem a fase "escala" depois das perguntas, na mesma Porta:**
  - "Liga a tua escala" → autorização → escolher o calendário, com o sugerido contado → a escala encontrada →
    "Guardar a escala";
  - o perfil grava-se no fim das perguntas e só se entra na app no fim do passo 7 (ou com "Agora não");
  - "Guardar a escala" grava só o NOVO e PRONTO, mais férias e doença;
  - voos por corrigir, conflitos e cancelados ficam para "Rever um a um", que é a folha de sempre;
  - em "mudar de companhia" com calendário ligado, o passo salta-se.
- **Motor partilhado, sem cópias:**
  - `data/rosterRead.js`: janela, leitura e contagem;
  - `candidateKind` em `data/rosterImport.js`, golden +6;
  - a `RosterImportSheet` passou a usar os dois.
- **Correções de verdade:**
  - o esboço dizia que voos sem rota "entram e contam para os limites" — FALSO: ficam de fora até corrigir, e
    assim fica;
  - a frase do iPhone e a folha da Escala diziam "Nada sai do telemóvel", mas a escala sincroniza com a conta
    (tabela `duties`). Agora: "lê a tua escala… para calcular os limites e o salário" e "Lido no telemóvel".

**Verificado no PC:** testes (FTL golden 313) · pacote iOS · guardião; a configuração continua a zero.
**Mais 3 frases falsas corrigidas** (pergunta do Nuno):
- no Início sem escala, duas vezes, "Os teus dados ficam no teu telemóvel" → "O calendário é lido no teu telemóvel";
  a explicação passa a dizer que a escala fica na tua conta;
- na folha do PDF, "Nada sai do dispositivo" → "o ficheiro nunca sai do dispositivo".

"Guardado só no teu telemóvel" nos hotéis é VERDADE (só armazenamento local) e fica. A declaração à Apple foi para
`docs/dev-build.md`. **Regra:** nunca prometer "nada sai do telemóvel"; o que é verdade é que o calendário é LIDO no
telemóvel e os cálculos são feitos lá.
**Falta:** iPhone (guião §0f, com calendário de teste sintético).

---

## PRÓXIMA SESSÃO (Nuno: "amanhã, junto com a TAP") — ler isto primeiro

**1. Linha do tempo do contrato — ✅ FEITA (ver "dia 3", em cima). Fica aqui a proposta original, como registo.**
- **Problema:** só a categoria e o contrato têm linha do tempo (`crewHistory`, `crewAt(ym)`, 7 sítios). A companhia e a
  base valem o valor de hoje para todos os meses. Mudar de companhia faz os meses antigos serem calculados com o AE
  novo, e uma transferência de base mexe nas ajudas de custo, na Auditoria e no "fora da base" dos meses antigos. As
  pernoitas já gravadas por serviço estão a salvo.
- **Proposta:**
  - cada período de `crewHistory` passa a ter também `company`, `crewType` e `base` (os antigos herdam os atuais);
  - `aeAt(ym)` e `baseAt(ym)`; ~12 ficheiros que calculam dinheiro passam de `ae` para "o AE do mês".
- **Ecrãs:**
  - "Mudar de companhia" pergunta primeiro "Mudaste ou é correção?". Mudei = período novo a partir da data de entrada
    na nova companhia; correção = substitui tudo.
  - A base ganha "a partir de que mês?", com "sempre foi esta".
- **Golden-first:**
  - maio/2025 easyJet + maio/2026 TAP → o AE certo em cada mês;
  - transferência LIS→OPO em março não mexe em fevereiro.
- **Decisões do Nuno:** (1) o modelo; (2) a pergunta mudança/correção e a base com mês.

**2. Limites de escala do AE da TAP** — `docs/ae-tap-limites.md`: 69 regras de pilotos e 61 de cabine; as 12 decisões
D1–D12 estão resumidas no chat de 2026-11-03, com as minhas recomendações. Construir por cima da linha do tempo (os
limites dependem da companhia de cada mês).

**Ordem proposta:** linha do tempo (golden) → TAP v1 (as ~23 regras com os dados que já temos). Modelo: é arquitetura
de dados — o método pede Fable 5.1 Alto para arquitetura, ou Opus 5.5 Extra se for tratado como construção; dizer ao
Nuno ao abrir a sessão.

**Por ver no iPhone (de 2026-11-03):** §0c configuração · §0d hora-limite de calços e palavras · §0e Perfil e Família ·
§0f escala na configuração · §0g linha do tempo do contrato.
**A seguir:** limites de escala da TAP (D1–D12 por decidir), construídos com o `aeAt(mês)` da linha do tempo.

---

## 2026-11-03 — Perfil (índice em grupos) + limites de escala do AE da TAP (levantamento)

**Perfil — escolhida a opção 1 (Nuno): índice em grupos.**
- Identidade em cima.
- Grupos de linhas, cada uma com o valor atual: O teu trabalho · Acordo e serviço · Família · Ferramentas · Conta e
  segurança · Terminar sessão.
- Cada linha abre uma página à Flighty: título, explicação e os cartões da configuração, ou uma escolha rápida.
- Os diálogos "Segurança" e "Idioma & avisos" passam a linhas à vista.

Referências em `referencias/perfil/` e no Mobbin. **Esboço:** `design/perfil-v3.html`
(https://claude.ai/artifact/BrG9V5yDBHXccp8gyiYZxL).
**APROVADO (Nuno):** o índice, as 2 páginas-modelo e "Mudar de companhia" (reabre a configuração).

**FEITO no código:**
- **`SettingsScreen` = índice:**
  - `Linha`: ícone · rótulo · valor · ›;
  - saíram os mosaicos, as linhas com interruptores e os diálogos de categoria, contrato, base, data, "Segurança" e
    "Idioma & avisos";
  - ficaram as janelas de conta, que funcionam: e-mail, palavra-passe, apagar, terminar sessão e família.
- **`PerfilPaginaScreen` (rota `PerfilPagina`, 13 páginas):**
  - categoria e contrato: cartões + mês da promoção + Guardar;
  - antiguidade: roda + Guardar (o título deixou de dizer "na easyJet" a toda a gente);
  - base com pesquisa;
  - pós-voo em escolha rápida, com a fonte à vista;
  - férias com contador;
  - frota, PPY, instrutor, vínculo, abrangido, idioma, lembretes e bloqueio em cartões que gravam.
- **`hooks/usePerfilActions`:** as gravações de sempre, partilhadas.
- **`components/OptCard`:** o cartão da configuração, agora partilhado.
- **`components/Pagina`.**
- **`MonthYearWheel`:** `monthsAhead` (uma promoção pode estar marcada até 12 meses à frente).
- **Mudar de companhia:**
  - a configuração em modo mudança, com "Cancelar" no canto;
  - as respostas juntam-se ao perfil;
  - sem boas-vindas repetidas;
  - histórico de categoria NOVO — sem isto, o histórico da companhia antiga continuava a mandar.

**Verificado no PC:** testes · pacote iOS · guardião: dívida 284→278 tipo, 590→569 espaço, 105→100 cores; páginas,
hook e componentes a zero; o Perfil desceu (espaço 49→28).
**Fase 2 FEITA (Nuno, mesmo dia): página da Família** (`screens/FamiliaScreen`, rota `Familia`):
- uma pessoa por linha, com a última partilha;
- "Adicionar pessoa" no fundo;
- aviso no dia de voo;
- as janelas (partilhar um voo, registo, remover) e o cartão de envio vieram do Perfil com a lógica intacta;
- "Partilhar um voo" passou a ser o botão principal da app;
- no Perfil fica a linha "Chegada ao vivo", com o número de pessoas.

O Perfil passou de 1068 para 499 linhas. Dívida 278→275 tipo, 569→552 espaço, 100→96 cores; Família a zero.
**Falta:** iPhone (guião §0e). **A seguir (Nuno):** datas da companhia (effective-dating); TAP amanhã.
**Limitação conhecida (para depois):** a companhia não é effective-dated — ao mudar de companhia, os meses antigos
passam a ser calculados com o AE da companhia nova.

**Limites de escala do AE da TAP — levantamento FEITO:** `docs/ae-tap-limites.md`.
- 69 regras de pilotos e 61 de cabine, cada uma com a cláusula, a citação, o valor, a comparação com a EASA e um caso
  para teste golden. Quase tudo está no RUPT.
- Conferido por mim no texto oficial: pilotos 111 folgas/ano e 90/270/850 h de voo; cabine 13 h de repouso na base e
  285/900 h.
- O AE é mais restritivo que a EASA em quase tudo, mas mais permissivo em algumas tabelas de PSV (longo curso), por
  isso o motor tem de aplicar o mais apertado dos dois.
- O texto oficial tem gralhas e contradições (D5). Os dois AE vigoram até 31/12/2026.
- 12 pontos de decisão, D1–D12, no fim do documento.

**Próximo:** o Nuno decide os D1–D12 (resumo no chat). A construção (golden-first) fica para uma sessão própria.

---

## 2026-11-03 — Análise da concorrência (cálculos e apresentação)

**Análise em `docs/concorrencia-calculos.md`**, com fontes.

**Concorrentes diretos em Portugal, os dois só para a TAP:**
- **Roster Mate:** FTL + limites do AE da TAP + ajudas de custo; marca "legal/aviso/ilegal"; 5,99 €/mês.
- **FTLmate:** FTL + TAP-SPAC 2023, sem salário.

O SPAC e o SNPVAC não têm calculadora. Nenhuma app tem o AE da easyJet, da Ryanair ou da Hi Fly.

**Estamos à frente em:**
- 4 AE com a cláusula de cada número;
- tabelas datadas e tempo parcial;
- Auditoria do mês;
- 100/900/1000 h e horários disruptivos;
- escala automática e atrasos ao vivo.

**Lacunas, por prioridade:**
1. hora-limite de calços ("aterrar até às");
2. as palavras "Legal / Não legal / Ilegal" (Simulação, chip do Início), incoerentes com "a app estima, nunca declara
   legalidade";
3. aviso na Prova de que o esquema aprovado da companhia prevalece;
4. limites de escala do AE, começando pela TAP;
5. líquido estimado;
6. comparar com o recibo (v1.1).

**Decidido (Nuno): os pontos 1, 2 e 3 primeiro — FEITOS no mesmo dia:**
1. **Hora-limite de calços** = apresentação + PSV máximo efetivo, na mesma hora de relógio da apresentação, com "+1"
   se passa da meia-noite. A discrição não entra (é para imprevistos, 205 f).
   - **Golden-first:** 5 asserções novas no `ftl-golden` (06:00 → 19:00 · 18:00 → 05:00 +1 · sem apresentação →
     sem hora), escritas e a falhar antes do motor.
   - `computeDuty` devolve `latestOnBlock*`; `dutyToFtlDay` guarda-a no dia.
   - Aparece no detalhe do serviço ("Calços até às"), no chip do Início ("Calços até · 19:00"), na resposta
     "Dentro dos limites?" e na Simulação.
2. **Sem "legal/ilegal" como veredicto:**
   - "Estou legal?" → "Dentro dos limites?";
   - chip "Legal/Ilegal" → "Calços até" / "Limites · Dentro/Excede";
   - chip "Limite" → "Margem";
   - Simulação "Legal/Não legal" → "Dentro/Excede";
   - boas-vindas "A legalidade, calculada" → "Os limites, calculados";
   - mensagens do motor "Ilegal — acima…" → "Excede…";
   - formulário (discrição) e Validades reescritos.

   Ficam os termos da lei ("mínimo legal", "registo legal", "limite legal" da radiação, "base legal").
3. **Prova:** as provas FTL universais (PSV, repouso, limites, standby) mostram "O esquema da tua companhia prevalece"
   (OM-A, cap. 7). A radiação e as provas do AE não. Testado no `prova.test` (+6 asserções).

Verificado no PC: `npm test` verde · pacote iOS gera · guardião sem dívida nova. **Falta:** iPhone (guião §0d).
**Commit `1033b8a`.** **Próximo da lista:** limites de escala do AE (TAP primeiro). Em curso: um agente extrai as
cláusulas dos 2 AE da TAP (SPAC 2023, SNPVAC 2024); cada cláusula é conferida no texto oficial antes de entrar.

**Boas-vindas na Porta (Nuno, captura do iPhone):**
- O ecrã de boas-vindas ainda tinha o desenho antigo:
  - a marca ficava por baixo do relógio;
  - título em maiúsculas de 40 e botão feito à mão;
  - números 01–04 a amarelo sobre papel (1,7:1);
  - "ao CrewPact" e "Per-diems".
- Passou para a `Porta`, com o mesmo conteúdo aprovado:
  - "Bem-vindo, <nome>";
  - 4 linhas com ícones da casa;
  - `PrimaryButton` "Começar";
  - fade pelo driver JS.
- Dívida a zero no ficheiro. A captura mostrava também o texto antigo ("A legalidade, calculada"): o iPhone tinha um
  pacote antigo, por isso é preciso fazer Reload no Expo Go antes de testar.

---

## 2026-11-03 — Configuração (onboarding) na Porta

**Escolhida a opção 3 (Nuno): "toca e avança".** Cartões de opção com círculo vazio; tocar mostra o visto amarelo e, um
instante depois, passa à pergunta seguinte. Só a antiguidade tem botão ("Entrar").
**Detalhes recomendados:**
- progresso "Configuração · 2 de 6" + barra amarela na faixa de tinta;
- "Sair" no canto da faixa;
- títulos Barlow 30 sem maiúsculas;
- base com pesquisa e nomes em português (hoje "Lisbon");
- sem bandeiras emoji;
- antiguidade numa roda de mês e ano, feita por nós (a do iOS não tem "só mês e ano").

Referências em `referencias/onboarding/` e na coleção do Mobbin.
**Esboço:** `design/onboarding-v2.html` (https://claude.ai/artifact/9UAXxoN7JcW6cciqgxEk6D).
**Achado RGPD:** perguntar "és sócio de um sindicato?" = recolher filiação sindical (art. 9.º, dado sensível). Como a
licença serve sócios e não-sócios, a edição pode vir do tipo de tripulante (piloto → SPAC · cabine → SNPVAC), sem
pergunta. **Para o advogado** ("vamos ao advogado").
**APROVADO (Nuno).** SPAC = pilotos · SNPVAC = cabine (confirmado; o código já os separa assim: `easyjetSpac`/`tapSpac`
· `easyjetSnpvac`/`tapSnpvac`). Sindicato fora da configuração: a edição sairá do tipo de tripulante.

**FEITO no código:**
- **`OnboardingScreen` sobre a `Porta`:**
  - toca e avança (280 ms para se ver o visto);
  - cartões com círculo vazio;
  - ‹ com a escolha marcada;
  - na última pergunta, tocar grava e entra;
  - mudar de companhia limpa categoria, contrato, frota e base.
- **`Porta`:**
  - `progress` mostra "Configuração · 2 de 6" + barra amarela;
  - `stepKey` volta a folha ao topo a cada pergunta.
- **`components/MonthYearWheel.js`:**
  - mês e ano, nunca no futuro;
  - o valor só nasce quando a pessoa mexe;
  - o VoiceOver ajusta-a deslizando para cima e para baixo.
- **`baseCityName` em `data/countries.js`:** 26 cidades das bases em português.
- Contratos sem o código repetido no nome; bandeiras emoji fora.
- Gravação do perfil igual (caminho auditado).

**Verificado no PC:** `npm test` verde · pacote iOS gera · dívida 300→289 tipo, 610→598 espaço; configuração, roda e
Porta a zero.
**Falta:** iPhone (guião §0c, precisa de uma conta nova).

---

## 2026-11-02 — Layout do sistema de entrada (Mobbin + Flighty)

**Commit `6f068dc`** (login por código + prova de posse + DS 2.0 + Início + papéis da cor), antes de mexer no layout.
**Problemas medidos (6 ecrãs: Login, Conta criada, Face ID, Bloqueio, Reativar, OTP):**
- 3 formas de botão e 3 estilos de título;
- o alinhamento salta entre centro e esquerda;
- voltar é um link no meio do ecrã e o botão principal fica a meio (os dois contra o §10);
- a marca repete-se em cada passo;
- ícones dentro dos campos;
- 21 tamanhos de letra e 47 espaços fora da escala;
- o código não entra sozinho;
- o bloqueio só aceita a palavra-passe (não serve contas só-código).

**Flighty:** não tem login. Padrões tirados: e-mail em letra grande, linha do escudo, botão apagado até o e-mail estar certo.
**Escolhida a A (Nuno), passos limpos:** ‹ à esquerda, título Barlow 30 à esquerda, botão largo no fundo, código entra
sozinho, "Abrir o Mail". Referências em `referencias/login/` e na coleção do Mobbin.
**Nuno pediu também ver A+B.** A B "céu à Flighty" bate na recusa de julho (céu a ecrã inteiro no Início: mata o
tinta e amarelo, contraste variável, decoração). Por isso a A+B do esboço usa a **placa de tinta** + folha de papel.
**Esboço:** `design/login-v4.html` (https://claude.ai/artifact/5QoSNGwZf8WHWrhmaaxXgx).
**DECIDIDO (Nuno, "avança"): A+B + código entra sozinho.** Regra: a placa só existe **antes da app** (ecrã com
barra de abas nunca leva placa); dentro da folha manda o esqueleto da A, que é o da app toda (§10).

**FEITO no código:**
- **`components/Porta.js`:** placa `half`/`tall`/`band` + folha + ‹ + `footer`. A placa encolhe com o teclado (sem
  animar com os movimentos reduzidos) e a barra de estado fica branca. Exporta `portaTxt` (título, texto, rótulo,
  erro, ligação).
- **Login (7 vistas):**
  - na Porta;
  - e-mail grande + linha do escudo + Continuar apagado até o e-mail estar certo;
  - os 2 códigos entram sozinhos (código errado: abana e limpa);
  - "Abrir o Mail" (iOS);
  - rótulos por cima dos campos, sem ícones;
  - o "esqueci-me" leva o e-mail já escrito.
- **Bloqueio:** placa alta, "Sair da conta" no canto. A saída aceita palavra-passe OU código (`ProofField` +
  `proveOwnership`); antes não servia contas só-código.
- **Face ID:** símbolo a amarelo na placa, "Ligar o Face ID".
- **Reativar:** selo com a data, "Manter a minha conta".
- **Conta criada:** ícone da casa.
- **Botões:** `PrimaryButton` e `GhostButton` ganharam `glyph` (ícones da casa).
- **`OTPInput`:** caixas a toda a largura, 56 de altura (vale também no Perfil).
- **Texto corrigido:** "código de 8 dígitos" → 6.

**Verificado no PC:**
- `npm test` verde;
- pacote iOS gera;
- dívida de design 320→300 tipo, 652→610 espaço, Ionicons 14→10; os 6 ecrãs da entrada a zero (o login guarda só os
  logótipos Google/Apple).

**Falta:** iPhone (guião §0b) · onboarding na mesma Porta (próximo).
**1.º teste no iPhone (Nuno, captura):** ao passar do e-mail para o código, a folha ficava branca e depois o conteúdo
aparecia 28 pt à direita, com as caixas a sair do ecrã. Causa: a `LayoutAnimation` da placa, na arquitetura nova do
iOS, repunha o valor inicial da transição nativa entre passos (28 pt e transparente). Correção: a placa anima pelo
`Animated` (JS), e a transição do login e o véu do bloqueio passaram ao driver JS. O abanar do login passou a respeitar
os movimentos reduzidos. Testes ✓ · pacote iOS ✓. **Regra:** nunca `LayoutAnimation` num ecrã com animações nativas
de transparência ou posição. **Confirmado no iPhone (Nuno): corrigido ✓.**
**Commit `cc4fce2`.** **iPhone (Nuno) ✓:** a placa encolhe e cresce com o teclado · o código entra sozinho · "Abrir o
Mail" · bloqueio com "palavra-passe ou um código". **Próximo: onboarding na Porta** (referências do Mobbin primeiro).

---

## 2026-11-02 — Passo 2 das edições (papéis da cor) + revisão do login

**Ícones: em pausa** (decisão do Nuno). Ficam no quadro `design/icone-direcoes.html` (preferência: Amanhecer; o gosto dele
pende para o plano nas cores da app). Retomar depois das conversas com os sindicatos.

**Passo 2 FEITO — a cor de marca tem PAPÉIS (`BRAND` em `data/constants.js`):** `signal` (50 usos) · `onDark` (28) ·
`marker` (11) · `action` (1, fundo do botão principal). Na base todos valem o amarelo de hoje (e `action` a tinta) →
nada visível mudou. Incluídos os 3 PDFs (careerRecord · disruption · ftlRecord) e o catálogo da Biblioteca. Valores de
referência das edições SNPVAC/SPAC comentados ao lado. Guardião: **regra dura** — `PELE.yellow`/`#FFB800` fora do
`constants.js` falha (screens · components · data · hooks); `amareloTexto` 7 → 5 (moeda do Perfil e avatar passaram a
`onDark`, legítimos). Verificado: `npm test` verde · pacote iOS gera · imports todos presentes · regra provada.

**Revisão do login (análise; nada mudado):** bem feito — autofill completo (porta-chaves, palavra-passe forte, código do
Mail), código de 6 dígitos com cooldown, política NIST, sessão no SecureStore + PKCE, re-auth, apagar conta com graça.
Falta/desatualizado: Apple e Google desenhados mas DESLIGADOS com "brevemente" (controlos mortos no 1.º ecrã) · sem
passkeys (Supabase em beta desde 28/05/2026; `react-native-passkeys` exige dev build) · sem Associated Domains
(`webcredentials:crewpact.app` — passkeys, palavras-passe ligadas ao site, links universais) · login e criar conta
separados (as melhores apps: um campo de e-mail + Continuar) · proteção de palavras-passe vazadas (dashboard, plano pago).
**Decidido (Nuno "sim avança"):** avança a parte do Expo Go. FEITO: os botões Apple/Google "brevemente" deixaram de
aparecer (`SOCIAL_ENABLED` continua a ser o interruptor para o dev build). ESBOÇO publicado `design/login-v3.html`: um
campo de e-mail + Continuar → código de 6 dígitos para entrar E criar conta (sem dizer se o e-mail existe — evita
descobrir quem usa a app) · conta nova pede nome/apelido e segue para as 6 perguntas · palavra-passe como alternativa.
**APROVADO pelo Nuno, código primeiro — FEITO no código:** `data/auth.js` ganhou `requestEmailCode` · `verifyEmailCode`
(tipo 'email', com recurso a 'signup' para contas novas com confirmação) · `saveName`; saíram `register` · `verifySignupCode`
· `resendSignup`. `LoginScreen` abre na vista 'entry' (e-mail → CONTINUAR) → 'emailCode' (6 dígitos, reenviar aos 60 s) →
conta nova → 'name' → "Conta criada" → onboarding; o login com palavra-passe ficou como alternativa ('login'), e os
links de "criar conta" passaram a "entrar com um código". Termos aceites na entrada. Mensagem nova "aguarda um minuto".
Modelo `supabase/email-magic-link.html`. Verificado no PC: testes · pacote iOS · sintaxe · imports.
**Falta (Nuno):** colar o modelo "Magic Link" no dashboard · confirmar limites de envio (Supabase + Resend) · testar no
iPhone (`docs/verificacao-device.md` §0). **Pendência nova:** os 4 modelos de e-mail ainda têm o cabeçalho azul do tema
antigo — passá-los à pele de uma vez.
**Resolvido na mesma sessão — prova de posse por código:** apagar conta, mudar e-mail e mudar palavra-passe exigiam a
palavra-passe atual → contas criadas só por código ficavam SEM conseguir apagar a conta (a Apple exige-o dentro da app).
Novo `components/ProofField.js` (palavra-passe OU "Não tens palavra-passe? Confirmar com um código") + `proveOwnership`
em `data/auth.js`, nos 3 diálogos do Perfil. Contas só com código CRIAM a palavra-passe no "Mudar palavra-passe".
Verificado no PC: testes · pacote iOS · sintaxe · imports · guardião.
**Limites da Supabase vistos (captura do Nuno, 2026-11-02):** e-mails 30/h (projeto todo) · intervalo por pessoa 60 s
(= cooldown da app) · verificações 30/5 min por IP · entradas 30/5 min por IP · refresh 150/5 min. Campos editáveis →
SMTP próprio (Resend) ligado. Público: confirmação de e-mail LIGADA, registos permitidos. **Antes do lançamento:**
e-mails/h para centenas · entradas por IP acima de 30/5 min (salas e Wi-Fi partilhados) · Resend pago (o grátis pára
aos 100/dia). **Modelo "Magic Link" colado no dashboard pelo Nuno (2026-11-02).** Falta só o teste no iPhone (guião §0).
**1.º teste no iPhone:** o código não aparecia sugerido por cima do teclado e o toque longo nas caixas não dava "Colar".
Causas: (1) o campo invisível do `OTPInput` tinha `opacity: 0` → o iOS ignora toques em vistas com alpha < 0.01 (o
toque longo nunca chegava) — agora o campo é opaco e o TEXTO é transparente, com altura explícita; (2) teclado
`numeric` (decimal) → `number-pad`; (3) o assunto sugerido do "Magic Link" não tinha "código"/"code" — o iPhone
reconhece o e-mail por aí. Modelos "Magic Link" e "Confirm signup" ganharam o código também numa frase. **Nuno:**
voltar a colar os 2 modelos + pôr o assunto "O teu código CrewPact: {{ .Token }} · Your CrewPact code".
**Confirmado no iPhone (Nuno):** conta existente + código escrito à mão → ENTRA ✓ (o `verifyEmailCode` funciona). Por
confirmar depois da correção: sugestão "Do Mail" e "Colar"; conta nova; apagar conta só-código.
**2.º teste no iPhone — 2 erros meus, corrigidos:** (1) ecrã vermelho "setDelPw doesn't exist" ao tocar em Apagar conta —
restou uma chamada antiga (a procura não apanhou o D maiúsculo); (2) "Palavra-passe é obrigatória" no Mudar
palavra-passe em modo código — era a palavra-passe NOVA em falta; os exemplos "••••••••" pareciam já preenchidos. Agora:
exemplos com texto ("nova palavra-passe" · "repete a nova" · "a tua palavra-passe atual") e mensagens que dizem o que falta.
O código foi aceite (as 6 caixas encheram). **Guardião ganhou regra dura:** nenhum nome usado sem estar definido (apanha
exatamente este tipo de ecrã vermelho, que o pacote não apanha).
**Confirmado no iPhone (Nuno):** sugestão "Do Mail" e "Colar" no código funcionam ✓. Falta: conta nova · apagar
conta só-código · mudar palavra-passe por código (depois das correções).
**LOGIN FECHADO no iPhone (Nuno, 2026-11-02):** conta nova (e-mail → código → nome → "Conta criada" → 6 perguntas →
Face ID → Início) ✓ · mudar palavra-passe por código ✓ · apagar conta só-código ✓ (sem ecrã vermelho). Ficam para a
verificação completa (§0 do guião, não bloqueiam): reenviar aos 60 s · código errado · entrar com palavra-passe ·
mudar e-mail por código. **Próximo: onboarding** (depois o tema por edição e a app toda, ecrã a ecrã).
**SMTP visto (captura, 2026-11-02):** ligado · `noreply@crewpact.app` "CrewPact" · smtp.resend.com:465 · user `resend` ✓.
DNS: DKIM do Resend ✓ · SPF em send.crewpact.app ✓ · DMARC `p=none` (apertar depois do lançamento) · MX de crewpact.app =
encaminhamento Cloudflare (dá para criar suporte@/privacidade@ sem caixas pagas). **Para as leis:** o Resend envia da
região **eu-west-1 (Irlanda, UE)** — preenche o placeholder da região do subcontratante na Política de Privacidade.

---

## 2026-11-02 — DECISÃO: uma app, licenciada ao SPAC e ao SNPVAC

**Decidido pelo Nuno:** a app fica dele e **licencia-se** (não se vende) aos dois sindicatos — uma só app, edição por
sindicato (pilotos = SPAC, cabine = SNPVAC, escolha confirmada no onboarding; "nenhum" = edição base). Razões: um só
código/manutenção (AE já modelados por sindicato, FTL universal), os sindicatos não competem (segmentos diferentes),
serve não-sócios, tripulação inteira na mesma app. App própria de um sindicato só como extra pago, a partir do mesmo
código e na conta de programador DESSE sindicato (App Store 4.2.6). Ao advogado: responsável pelos dados = Nuno
(sindicatos não veem dados individuais); contrato de licença; números com marca do sindicato.
**Nome: FICA CrewPact** (decisão do Nuno, 2026-11-02). Verificado: nenhuma app com o nome (App Store PT/EUA/RU), nenhum
produto/empresa na web; `crewpact.app` é teu; `crewpact.com` é de terceiros e está à venda (Afternic); `.pt`/`.eu` parecem
livres. A fazer: pesquisa de marca INPI + EUIPO · reservar o nome na App Store Connect · registar `.pt`/`.eu`.
**Ícone REABERTO:** o Nuno não gosta do aprovado em julho (letra C + sublinhado). Novas direções em `design/icone-direcoes.html`.

---

## 2026-11-02 — Cores do SNPVAC? (estudo, decisão em aberto)

**Contexto (Nuno):** a app é, em princípio, para vender ao SNPVAC; pensar em usar as cores deles.
**Medido:** a cor do SNPVAC é **`#005EB8` azul-cobalto** (logótipo monocromático + 195 usos no CSS do site oficial),
NÃO azul-céu. Comporta-se ao contrário do nosso amarelo: texto sobre papel 6,38 ✓ · branco sobre ela 6,38 ✓ ·
mas tinta sobre ela 2,89 ✗ (marcador) · sobre a noite 2,92 ✗ · sobre placa preta 2,89 ✗.
**Estudo:** `design/snpvac-cores.html` (ficheiro LOCAL — marca de terceiros, não publicar). Três caminhos:
hoje · azul em tudo (falha 3 papéis) · **edição parceira (recomendada):** a pele CrewPact fica; o cobalto marca o que
se toca (botão, links, aba, ＋, barras); tinta clara `#C7DCEF` como marcador (13,08); `#6FAAE3` no escuro (7,57).
**Antes de decidir:** a app serve pilotos (SPAC) · com a marca do SNPVAC os números passam a ler-se como a palavra
do sindicato (→ advogado) · uso da marca exige autorização escrita · preparar o código: papéis de cor com nome
(86 usos do amarelo em 36 ficheiros) + 105 cores soltas.
**Achado à parte:** a cor das notificações no `app.json` é `#F5402C` (vermelho fora do tema) — corrigir.

**Evolução (Nuno: "fazemos o SPAC e o SNPVAC"):** SPAC = **`#0097D4` celeste** (+ marinho `#19232D`; logótipo com cruz
vermelha). Celeste: branco sobre ele 3,29 ✗ → no que se toca usa `#0077A8` (5,00); no escuro o original serve (5,66);
marcador `#C7E8F6` (14,30). Os dois azuis entre si = 1,94 (parecem o mesmo). **Recomendação:** login NEUTRO CrewPact
(Slack/Navan/Granola/Instacart Business não pintam o login) com uma linha "Em parceria com SNPVAC · SPAC" no fundo
(à Air NZ "A Star Alliance member"); a edição vem do SINDICATO (pergunta no onboarding, sugerida pelo tipo, "nenhum" =
CrewPact), não do tipo de tripulante. Esboço local `design/edicoes-sindicatos.html`. Pendente: autorização escrita dos
dois sindicatos, advogado, prova de pertença (código/n.º de sócio).

---

## 2026-11-02 (madrugada) — Início em folga passado para o código

**O Nuno aprovou o esboço** e entregou as três escolhas ao critério das melhores apps:
- **Sem nada marcado → sem fantasma** (o Flighty vazio mostra só duas linhas e a ação; nada decorativo).
- **Rótulo lateral sai do Início** (nenhuma app de referência roda texto; a data passou para o topo). Nos outros ecrãs
  sai na migração de cada um (design-system §2); onde é selo funcional (Simulação, exemplo) vira rótulo visível.
- **"OK" → "Em dia"** (palavra de estado concreta, como o "On Time" do Flighty) — escala e validades.

**Feito no código (`screens/HomeScreen.js`, `screens/hojeItems.js`):**
- Linha do topo: data legível + tempo (todos os estados; o tempo em folga/pernoita/férias). O brilho motivado do
  sistema de luz passou a nascer do tempo no topo (`TUNE.haloMot`).
- Saíram de TODOS os estados: o rótulo lateral, a seta/ícone amarelo do canto, o emoji da lua.
- Ênfase dos kicks a tinta em todos os estados (o amarelo sobre papel falhava a 1,73).
- Folga: fantasma = dias até ao próximo serviço + kick legível + linha com data/report/rota; sem nada = sem fantasma.
- Folga: estado em colunas rótulo + valor; "A seguir" à Flighty depois do dinheiro (absorve o cartão preto);
  atalho "Abrir a Escala" quando não há nada.
- Linha do dinheiro (todos os estados que a têm): número a tinta com € cinzento; anel → barra que diz o que mede
  ("Dia 2 de 30" no mês, "62%" no PSV).
- Outros estados: a frase de estado passou a "Legal: Sim · Escala: Em dia" (pergunta + resposta).
- Verificado no PC: `npm test` verde · pacote iOS gera · imports todos presentes · contagem de dias certa nas
  mudanças de hora e na passagem de ano · guardião: dívida desceu (tipo −5, letra<11 −5, espaço −5, amarelo −1).

**Por ver no iPhone (NÃO testado):** a folga sem nada marcado (o teu caso), a folga com serviço (precisa de um serviço
importado), e os outros 14 estados — mexi no topo, no canto, nos kicks e na linha do dinheiro de todos. É a sessão
"testar os estados".

---

## 2026-11-02 (fim de noite) — Revisão do Início com Flighty e as apps "do dia"

**Pedido do Nuno:** corrigir o layout da app toda, guiada pelas melhores (Flighty no Mobbin + concorrência),
mantendo a Living Interface. Análise feita sobre uma captura do Início em folga (20:14).

**Medido:** amarelo `#FFB800` sobre papel = **1,73:1** (chumba em qualquer tamanho); tinta sobre amarelo 10,62;
cinzento 4,51. 11 estilos de texto amarelo em 8 ficheiros (8 apanhados pela métrica nova).

**Feito (aprovado: "faz o que propões"):**
- **Regra nova (design-system §2 e §6):** o amarelo nunca é texto nem ícone informativo sobre papel; dinheiro e
  números herói a tinta. Exceção legítima marcada `// sobre-tinta` (placa preta).
- **Guardião:** métrica `amareloTexto` na roquete (chão = 8). Métrica nova não conta como subida até ao próximo
  `--atualizar`.
- **Referências** do Início guardadas: Flighty (lista e faixa de estado), Gentler Streak, The Outsiders, Oura —
  coleção Mobbin + `referencias/inicio-folga/` + índice em `referencias/README.md`.
- **Esboço** `design/inicio-folga-v3.html` (publicado como página privada): Agora · Proposta com serviço ·
  Proposta sem nada marcado, 10 mudanças numeradas e o contraste medido.

**Concorrência:** RosterBuster, CrewLog, Wingman, DutySheet, CONNECT, BeCrew, Layvr — nenhuma no Mobbin; vendem
funções, não desenho. A referência visual certa é o Flighty + apps de saúde que mudam com o dia.

**À espera do Nuno (o código do Início NÃO mudou):**
1. Aprovar a direção do esboço para o Início em folga.
2. Sem nada marcado: fantasma = dia do mês, ou sem fantasma.
3. Rótulo lateral (PeleSide): fica a cinzento/tinta com a contagem, ou sai do Início.
4. Pequena mudança de texto proposta: o valor da escala "OK" passa a "Em dia".

---

## 2026-11-02 (noite) — Design System 2.0 (ramo `design-system-2`, por guardar no git)

**Porquê:** o Nuno sentia problemas de layout, espaçamento, tipografia e posição dos botões. Medido:
675 tamanhos de letra à mão (29 pela escala), 149 estilos abaixo de 11, 924 espaçamentos fora da escala,
105 cores soltas, ✕ em 4 tamanhos e 2 formas, cabeçalho de janela copiado à mão em 6 sítios. Causa: cada
mockup portado "à letra" com os seus números.

**Decisões (aprovadas pelo Nuno: "faz o que recomendas"):**
- **Regra dos mockups mudou:** o mockup manda na hierarquia e na disposição; os números vêm da escala.
- **Escala fechada** em `data/constants.js`: `TXT` (13 estilos de texto com nome), `SPACE` em grelha 2/4,
  `TYPE` com os números condensados, `ICON_BTN`, `SCALE`. Densidade da casa mantida (corpo 13).
- **Componentes canónicos:** `IconButton` (36 redondo, toque 44, rótulo obrigatório) e `SheetHeader`.
- **Regras de posição** escritas (design-system §10) e **folha contra página modal** (§11).
- **Reanimated** alinhado com a skill `animacoes`: o `Animated` core fica; o Reanimated entra para
  animações de layout e gestos, ecrã a ecrã (motion §2). A razão antiga (SDK 54) acabou.
- **Guardião** `npm run test:design` no `npm test` e no pre-push: regras duras + roquete da dívida.
- **Mobbin** como referência em cada ecrã do bloco C (escolha do Nuno, guardada em `referencias/`).

**Feito e verificado no PC:**
- 13 ficheiros migrados para `IconButton`/`SheetHeader` (todas as janelas e ecrãs com ✕ ou ‹ de navegação).
  O ‹ do `PeleHeader` passa a seguir o tema noturno. O ponto do rótulo passa a amarelo (o vermelho era
  decoração, contra §2). Formulário de serviço: o ‹ que fechava a janela passou a ✕; o ‹ dos passos só
  aparece quando há para onde voltar (antes havia dois fechos).
- 6 animações de layout passaram a respeitar os movimentos reduzidos (formulário de serviço, calculadora FTL).
- 23 mockups recusados movidos para `design/arquivo/` (índice em `design/README.md`).
- `npm test` verde (25 suites) · pacote iOS gera · verificador de imports apanhou 2 erros reais
  (`SheetHeader` em falta nos cartões de partilha) — corrigidos e a regra entrou no guardião.

**Por ver no iPhone (não testado):** os cabeçalhos das 6 janelas (calendário, importar, notificações,
partilha de voo, partilha do ano, Simulação e o Avançado), o ✕/‹ novos (36 redondo) em todos os ecrãs, o
formulário de serviço (passo 1 com ✕ à direita; passos sem ‹ quando não há para onde voltar).

**Decididas pelo Nuno ("está bem", 2026-11-02):** 1 → **A** (✕ à direita) · 2 → **opção 2** (Guardar largo no
fundo; já é o padrão da app, exceto Validades e formulário de evento, que migram no bloco C). Referências em
`referencias/README.md` e na coleção do Mobbin. Fica pendente só o ponto 3.

**Opções que foram apresentadas (Mobbin, 2026-11-02):**
1. **✕ das janelas:** A) título à esquerda, ✕ à direita — Alan, Polarsteps, Beside, pliability
   (**recomendado**, é o que a app já faz) · B) ✕ à esquerda — Tinder, ElevenLabs, Insight Timer.
2. **Guardar nos formulários:** 1) Cancelar à esquerda e Guardar à direita no topo — Fi (iOS clássico) ·
   2) ✕ em cima e Guardar largo no fundo, acima do teclado — AllTrails, Mindtrip, Hypelist
   (**recomendado**: ao alcance do polegar e igual ao `PrimaryButton`) · 3) Cancelar e Guardar lado a lado
   no fundo — Perplexity · 4) Guardar e Cancelar empilhados — Expedia, X.
3. **Exceção da grelha da Escala** (etiquetas a 8–9,5): decidir no device na migração da Escala.

**Próximo:** bloco B (contas) continua primeiro. Depois o bloco C já com a revisão e a migração por ecrã.

---

## 2026-11-02 (tarde) — Atualização para o SDK 58

**Porquê:** a Expo Go do iPhone atualizou para o SDK 58 e recusa projetos no 57 ("Project is incompatible").
Sem isto, nenhuma verificação no device era possível.

**Feito no ramo `sdk-58` (por guardar no git):** `npx expo install expo@^58.0.0 --fix`. RN 0.86→0.88.1 ·
React 19.3 · reanimated 4.7.1 · worklets 0.13.0 · gesture-handler 2→3.3 · view-shot 5→6.1.1 · screens 4.30.
- `expo-doctor` 20/20 ✅ · `npm test` verde (exit 0) ✅ · pacote iOS gera sem erros (`expo export`) ✅.
- Revisto contra as mudanças do SDK 58: nenhuma API removida está em uso (InteractionManager, Modal
  `animated`, deep imports); file-system já usa `/legacy` (continua exportado); notificações têm handler
  explícito; o stack v6 ainda encontra o `PanGestureHandler` no gesture-handler 3; o view-shot 6 continua
  em pontos no iOS → a correção dos 1080 px de setembro mantém-se.
- Os 22 pacotes atrasados do bloco A ficaram resolvidos com a atualização.

**1.º arranque no iPhone → ecrã vermelho:** "InteractionManager has been removed" no `@react-navigation/stack`
v6 (Card, em cada transição). A revisão tinha procurado só no código da app, não nas bibliotecas.
- **Correção (sem tocar em `node_modules`):** `metro.config.js` faz o `react-native` resolver para
  `shims/react-native-sem-interaction-manager.js` **só** dentro do `@react-navigation/stack`; a camada devolve
  um InteractionManager vazio, igual ao que a v7 faz (`InteractionManager?.`). Provado no pacote dev: o Card
  usa a camada, nenhum outro módulo a usa. `expo-doctor` 20/20.
- **Pendência nova:** migrar para @react-navigation v7 (stack 7.12 já protege isto) e apagar a camada.
  Não agora: a v7 muda o `navigate` entre abas e ecrãs empilhados (42 chamadas a rever) — fazer depois da
  verificação, numa sessão própria.
- Lição: numa subida de RN, procurar as APIs removidas também em `node_modules` (`grep -rl` sem o próprio RN).

**2.º arranque:** compila e carrega. Aviso do Metro: `data/auth.js` importava `expo-auth-session/build/QueryParams`,
caminho interno que o SDK 58 fechou. A função (15 linhas) passou para dentro do `auth.js`; provada igual à
original em 5 URLs de retorno OAuth. Sem outros imports internos na app.

**Smoke no iPhone (Expo Go 58): ✅ confirmado pelo Nuno.** Ramo `sdk-58` junto ao `main` (local, sem push).
A pasta `android/` gerada está desatualizada; regenera-se com `npx expo prebuild --clean` quando o
Android entrar.

---

## 2026-11-02 — Ponto de situação e plano de verificação

**Estado do código:** `main` limpo, último commit 2026-09-03 (SDK 57 oficial + auditoria de segurança
corrigida). `npm test` → 24 suites, 0 falhas (FTL 302 · AE 453 · pdfRoster 65 · stats 104 · rosterDiff 33 ·
capabilities 56 · export 24 · flightDetect 33 · zulu 12 · registo 9 · disrupção 42 · biblioteca 26 ·
vigência ok · flightStatus 51 · calendar 44 · validades 54 · meteo 17 · radiação 38 · prova 33 ·
auditoria 18 · carreira 45 · voz 50 · crewState 43).

**Decisões desta sessão:**
- Criados `CLAUDE.md` do projeto e este `docs/decisoes.md` (o projeto é anterior ao método; passa a segui-lo).
- **Dev build fica para o FIM.** Tudo o que depende de build nativo (Face ID real, PDF por ficheiro, voo ao
  vivo nativo, IAP, login social, widgets, Live Activities, Android) espera. Lista canónica: `docs/dev-build.md`.
- **Verificação do resto primeiro**, por blocos, no Expo Go. Plano mestre em `docs/05-verificacao.md`
  (bloco A feito do PC hoje; B–G no device/leis).
- **Não atualizar os 22 pacotes Expo** que o `expo-doctor` aponta antes de fechar o bloco B: o smoke do
  SDK 57 (2026-09-03) foi feito com as versões atuais.

**Medido hoje do PC:** Hi Fly `long_haul=true` ✅ (pendência 5 fechada); 4 Edge Functions no ar (401 sem
sessão) ✅; `crewpact.app/termos` e `/privacidade` respondem mas com placeholders (5 e 4) ⚠️; links EUR-Lex ok ✅.

**Pendências (fora do dev build), por ordem:**
1. **Device · contas e segurança** — `docs/verificacao-device.md` §1–§3: reset de palavra-passe (OTP +
   cooldown), apagar conta + graça 7 dias + reativação (conta DESCARTÁVEL), mudar e-mail (2 passos no
   dashboard primeiro). Servidor já verificado (Edges + cron no ar).
2. **Device · passeio fino de julho/setembro** — tudo o que foi construído sem ser visto no telemóvel:
   Simulação em poster · Prova (§ inline + ProvaSheet) · Auditoria do mês · Radiação cósmica · Relatórios
   (PDF 245, CSV, logbook de carreira) · SNC/RDP (DisrupcaoScreen) · morph da pílula na Escala · Desfazer
   (3 fluxos) · marcos na voz + primeiro alerta · sistema de luz no Início · hotéis v2.
3. **Device · "testar os estados"** — estados da Living Interface 1 a 1, afinações no bloco `TUNE`.
4. **Device · "testar o calendário"** — pipeline com eventos sintéticos (`docs/verificacao-calendario.md`).
5. **Dashboard Supabase** — Auth → Email: desligar "Secure email change" + colar `email-change-address.html`
   (antes do bloco B §3). ~~Hi Fly long_haul~~ confirmado 2026-11-02.
6. **Leis** — `legal/termos.html` e `legal/privacidade.html` prontos com 7 placeholders 【…】: entidade
   responsável, e-mails suporte@/privacidade@, data de publicação, remover "RASCUNHO". Depois advogado, depois publicar.
7. **Nome novo da app** — rebatismo planeado; o ícone final e o PNG esperam a decisão. Bundle ID não muda.
8. **Prateleira (não bloqueia):** relógio solar real no Início · reconciliação na auditoria (v1.1) ·
   Validades parada à espera de documentos reais · sino fase 3 · Radar (ideia A).

**Do método global (análise 2026-11-02), a acrescentar ao caminho:**
- Verificação ganhou 4 itens que o método pede às aplicações: quem vê o quê com duas contas, modo avião,
  permissões do telemóvel, cópias de segurança. Já no `05-verificacao.md`.
- **Revisão de fora antes das lojas:** beta com 2–3 tripulantes reais pelo TestFlight (lição do Hub: quem
  desenha não deve ser o único a aprovar). Fica para a fase do dev build.
- **Página curta de descoberta** (opcional): que problema a app resolve, para quem, como se mede. As fases
  1–3 completas não se fazem retroativamente.
- **Para o método v1.4:** a CrewPact é o 1.º projeto completo. Candidatos a entrar no caminho das
  aplicações: golden-first, portão `pre-push`, citar a fonte legal, ficheiro de errata.
- Testar num Android verdadeiro e num iPhone pequeno e grande fica no fim, com o dev build.

**Prova sem sessão (PC):** todas as tabelas com dados pessoais devolvem vazio à chave pública. Encontradas
2 tabelas órfãs na BD (`rest_periods`, `user_additional_roles`), sem código nem SQL no repo: decidir.

**Sem decisão ainda:** data de lançamento; se há CI (a Constituição §9 diz que o `pre-push` local não chega).
