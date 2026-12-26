# design/ — mockups

**Regra (Design System 2.0, 2026-11-02, decisão do Nuno):** o mockup decide a **hierarquia e a disposição**
(o que existe, a ordem, o que pesa mais). **Os números vêm sempre da escala** (`data/constants.js`:
`TXT`, `TYPE`, `SPACE`, `RADIUS`, `ICON_BTN`) — nunca do píxel do HTML. Se o mockup diz 12,5 px, o ecrã
usa o estilo da escala mais próximo (tabela em `docs/design-system.md` §9).

Porquê: cada mockup foi desenhado com os seus números e portado "à letra"; a app acabou com 206
combinações de letra e 924 espaçamentos fora da escala (medido a 2026-11-02).

## O que está aqui

- **`*.html` nesta pasta** — os mockups que contam (aprovados, ou o mais recente de cada ecrã).
- **`icons.js`** — fonte única dos pictogramas (portada para `components/Icon.js`).
- **`arquivo/`** — explorações recusadas ou ultrapassadas, guardadas como história. **Não se seguem.**
  Arquivados a 2026-11-02 com prova na memória do projeto: as 6 rondas da navegação (a decisão final é a
  tab bar com ＋ central), FAB e dock (mortos), referências e variantes da pele (a canónica é
  `pele-tipografica-final.html`), `julgamento`, `fids-2-led`, `splash-2` (a escolha está em `splash-3`),
  `perfil-acesso`/`perfil-topo`/`perfil-sino` (a canónica é `perfil-final.html`, e o sino mudou-se para o
  header do Perfil), `icons-test`.

## Os esboços de 2026-12-23 (cada um com o ecrã de hoje e três maneiras; a escolhida manda no ecrã)

| Esboço | O que decide | Escolha do Nuno |
| --- | --- | --- |
| `calendario-perdido.html` | o aviso de que a app deixou de ler a escala | A2, no código |
| `primeira-vez.html` | a entrada e a primeira vez | B, no código |
| `rever-mudanca.html` | rever uma mudança da escala sem sair do Início | 1, no código |
| `opiniao-cartoes.html` | a opinião sobre os cartões do Início (não é uma escolha) | — |
| `atraso-e-letra.html` | o dia de atraso e a letra pequena | A e 1, no código |
| `validades-3.html` | Validades | A, no código |
| `hoteis-3.html` | Hotéis | A, no código |
| `familia-3.html` | Família | A, no código |
| `chegada-3.html` | a imagem da chegada e a página ao vivo | par 1, no código e publicada |
| `menu-dobra-3.html` → `menu-dobra-4.html` | o menu que se dobra (o 4 é o desenho do vídeo do Nuno) | B do 4, no código |
| `relatorios-3.html` | Relatórios | A, no código |
| `mudancas-3.html` | Mudanças da escala (era a Disrupção) | A, no código |
| `perfil-7.html` → `perfil-8.html` | o Perfil em lista (o 8 é o tamanho dos cartões) | A do 7 com a 1 do 8, no código |
| `mudar-companhia-3.html` | a página "Companhia" | B, no código |
| `botao-menu-3.html` | o que faz o botão do menu em cada página | 1 na app toda e 2 só nos Relatórios, no código |
| `bloqueio-3.html` | o bloqueio, a oferta do Face ID e a conta por apagar | A nos três, no código |

## Direção 3.0 · cartões de cor (aprovada pelo Nuno a 2026-11-11, por construir)

- **`inicio-cartoes.html`** é o mockup que manda no Início novo (16 estados medidos, a fila do iPhone pequeno, a barra de
  abas em cápsula, as regras e o contraste). As regras estão em `docs/design-system.md` §14.
- `inicio-v6.html` descreve o Início que ainda está no código; deixa de valer quando o novo for construído.
- `inicio-extremos.html` é o diagnóstico que abriu este trabalho (o estado mais cheio e o mais vazio do v6).
- Arquivados a 2026-11-11 (recusados no caminho): `inicio-v7`, `inicio-alternativas`, `inicio-mistura`,
  `inicio-instrumento`, `inicio-uau`, `app-painel-instrumento`.
- **`escala-cartoes.html`** (aprovado pelo Nuno a 2026-11-13; no código no mesmo dia, por ver no iPhone) é o mockup que manda na Escala nova: o mês
  na secretária, o dia numa folha (dobrado em mês, aberto na semana; no iPhone pequeno abre na semana), as peças B1–B4
  do §14 e o acerto 9. Seis estados medidos.
- `escala-dois-servicos.html` (2026-11-13) — três maneiras de marcar um dia com dois serviços; o Nuno escolheu a C (dois pontos), já no código.
- `escala-layouts.html` (2026-11-13) — três páginas novas para a Escala (A agenda · B o dia em foco · C o mês em miniatura), depois de o Nuno não gostar da página de `escala-cartoes` no iPhone. O Nuno gostou da A.
- **`escala-agenda.html`** (2026-11-13) — três variantes da A com ideias das imagens dele: A1 o ano em meses · A2 acordeão · A3 o mês inteiro. **Escolhida: A2 + o ano em meses da A1 — é o mockup que manda na Escala** (no código, por ver no iPhone).
- **`escala-passado.html`** (2026-11-13) — três maneiras de os dias que já passaram se distinguirem à vista, sem os apagar. **Escolhida: D** (cinzento com um ponto da cor do tipo), no código.
- **`numeros-3.html`** (2026-11-14, **N1 escolhida e construída**) — a página da aba Números no aspeto novo: N1 o topo do Início + cartões ("De onde vem" com a barra empilhada e os extras com os dias; os limites em "faltam"; Voo, Repouso, Auditoria; recomendada) · N2 a barra como herói (legenda em pílulas; limites em mosaicos) · N3 os movimentos datados. Por baixo, a folha dos limites (sem percentagem). Imagens 3421/3449/3433/3440/3441 (€), 3408/3415/3428/3431/3441/3462 (limites), 3412/3434 (Mês|Ano), 3431 (movimentos), 3424; Mobbin Lloyds, Turo, Ubank, Monarch.
- **`numeros-topo.html`** (2026-11-14, **T1 escolhida e construída**) — o topo dos Números com o € de cinco e seis algarismos (no iPhone os factos ao lado saíam cortados): T1 os factos numa fila por baixo do número (recomendada) · T2 em pílulas por baixo · T3 lado a lado com o número a encolher (48 / 36 px). Medido com as métricas da app. Imagens 3440/3432/3430/3433/3424; Mobbin Wise, Zopa, Crypto.com, Stake.
- **`topo-igual.html`** (2026-11-14, H1 construída e depois **substituída pela L1** de `topo-lado.html`) — o topo igual no Início, na Escala e nos Números (hoje: 86/279 · 62/236 · 86/332): H1 os factos por baixo nas três, 82 e topo 325 (recomendada) · H2 o número igual e os factos ao lado onde cabem (272 no Início, 325 nas outras) · H3 os factos descem para a folha (272 nas três). Imagens 3416/3424/3440/3412/3434; Mobbin Tonal, Neo Financial, Copilot.
- **`topo-factos.html`** (2026-11-14, F3 escolhida; **saiu com a L1** de `topo-lado.html`) — a forma dos factos por baixo do número (nas três abas): F3 um quadradinho com a cor do tipo por facto (recomendada) · F1 dois mosaicos brancos com o ícone num círculo · F2 a régua dividida, rótulo em cima; e a referência (a fila com o fio). Imagens 3440/3424/3412/3442/3409/3431; Mobbin Orb Social, Satispay, Shopee, GoHenry, Kit.
- **`perfil-cor.html`** (2026-11-14, **K1 escolhida e construída**) — a cor no Perfil sem partir o mapa B: K1 a carreira a azul (o voo) e o cartão de tripulante a tinta (o crachá), o resto neutro (recomendada) · K2 só acentos (a linha e o avião a azul, o "+") · K3 mais cor (também a família a azul e a validade num cartão laranja quando está perto). Em dois estados: tudo em dia · o médico a 12 dias. Imagens 3407/3444/3432/3440/3408/3424; Mobbin Orb Social, Satispay.
- **`perfil-paginas.html`** (2026-11-14, **G1 escolhida e construída**) — as páginas de cada definição do Perfil (a moldura `Pagina` e os `OptCard`, apagados a 2026-12-23, ainda 2.0; as gravações não mudam): G1 a mesa e a folha, as opções num só cartão (✓ a tinta, chip "ATUAL"), "A partir de" num campo, o histórico em linha do tempo, "Guardar" no fundo; o pós-voo com o seletor de pílula e o número grande (recomendada) · G2 os cartões de opção a tinta da entrada · G3 a lista simples. O chip "§" só onde a página já cita a lei. Imagens 3454/3442/3412/3434/3419/3431/3461/3424; Mobbin Future Pro, Claude, Waymo, Substack, Hypelist.
- **`perfil-6.html`** (2026-11-14, **W1 escolhida e construída**) — a V1 mais criativa, com ideias das imagens do Nuno parte a parte: W1 "como um voo" — a carreira como uma perna de voo (3422/3417/3444, o avião a andar), o trabalho como um cartão de embarque picotado (3418), a validade como cartão de progresso com um ponto por documento (3428/3462/3436), o acordo em três números (3419) com o chip "ABRANGIDO" (3424), a família em círculos com o anel azul a pulsar, o Face ID, os lembretes e o idioma em mini-cartões (a imagem "Settings" do Nuno · 3442 · 3426) (recomendada; 1 564 pt) · W2 os números grandes (1 509) · W3 o mosaico de meios cartões (3408/3415; 1 261).
- **`perfil-5.html`** (2026-11-14, **V1 escolhida**, a melhorar em `perfil-6.html`) — o Perfil curto: em cima a R1 (a validade mais perto + a carreira); o resto deixa de ser cartões iguais: V1 a ficha do trabalho (rótulo pequeno, valor grande, 2 colunas, "Mudar") + o acordo em pílulas + a família em círculos (iniciais, o "+", o ponto azul de quem segue o voo) + três atalhos + a conta numa linha escura (recomendada; 1 458 pt) · V2 os separadores Trabalho | Acordo | Conta (1 355) · V3 tudo em atalhos (1 225); a lista era 2 330. Imagens 3417/3449/3424/3412/3434/3442/3432/3454/3447 + as duas imagens da família que o Nuno mandou no chat; Mobbin X, Satispay, Fuse, Copilot, Careem.
- **`perfil-4.html`** (2026-11-14, **R1 escolhida**, o resto refeito em `perfil-5.html`) — a P1 com mais ar (linhas de uma linha a 56 pt, valor à direita; 12 entre cartões, 16 por dentro) e o que faltava, com movimento: R1 a validade mais perto (limite com barra, "faltam") + a carreira numa linha do tempo que se desenha (recomendada) · R2 um mosaico 2×2 (Validades, Família, Hotéis, Biblioteca) · R3 pílulas de estado. Em todas: Nome e Nº de tripulante no topo de "A tua conta" (a folha do `RecordIdentitySheet`), as outras companhias "EM BREVE" por baixo da Companhia. Movimento: entrada 820 ms escalonada 60 ms, barras e contagens 800 ms, a linha a desenhar-se, o interruptor 220 ms; reduzido = estado final (verificado). Imagens 3408/3415/3428/3431/3441/3462, 3412/3442, 3424/3449, 3454, GIF 7EEA, 3447/3432/3448/3426; Mobbin Orb Social, Satispay, Fuse, Copilot, Kit.
- **`perfil-3.html`** (2026-11-14, **P1 escolhida**, a completar em `perfil-4.html`) — o Perfil no aspeto novo (o conteúdo de hoje todo): P1 o topo das abas ("FO / LIS" a 62 e os factos à direita) + os grupos em cartões com o título dentro (recomendada) · P2 um cartão de identidade escuro · P3 a lista de definições com as secções por fora. Em todas: valor + ›, "Mudar" (Companhia, Base, Contrato), interruptores (Face ID, Lembretes), o ponto laranja onde falta confirmar, Apagar conta e Terminar sessão no fim. Imagens 3447/3432/3448/3426; Mobbin Meta AI, MoonPay, Base, Careem, TheFork.
- **`topo-frase.html`** (2026-11-14, **E2 escolhida e construída**) — a frase por cima do número estava colada (no iPhone ~5 pt dos pés do "p"/"g"/"ç" ao topo dos algarismos; ~20 por cima, até às pílulas): E1 +4 (9 pt) · E2 +8 (13 pt, recomendada) · E3 +12 (17 pt); simula a colocação do iOS (a linha do número abaixo da altura natural é cortada por cima). Imagem 3424; Mobbin Tonal, Wise.
- **`topo-lado.html`** (2026-11-14, **L1 escolhida e construída** — substitui a H1 e os quadradinhos) — o Nuno não gosta dos factos por baixo e quer o lado a lado de antes, sem os tamanhos diferentes: L3 uma linha grande a 66 e a 2.ª pequena, factos à direita com os quadradinhos (topo 210; recomendada) · L1 como antes, tudo a 62 com o fio (236) · L2 cada aba no seu tamanho e a folha no mesmo sítio (279). Em todas, os Números só com o total no topo (os factos vão para o "De onde vem"). Medido: lado a lado com os factos de hoje em todas, 36. Imagens 3424/3440/3416; Mobbin Tonal, Copilot, Kit.
- **`meteo-inicio.html`** (2026-11-14, **M1 escolhida e construída**) — a meteorologia no Início (hoje só na pernoita, a máxima de amanhã, sem crédito): M1 no cartão do sítio, à hora que conta (recomendada) · M2 um facto do topo (em voo já não cabe) · M3 um cartão do tempo; em todas, a previsão à hora que interessa, "°C" e o crédito "Meteorologia: MET Norway". Sem imagens do Nuno sobre tempo; Mobbin CLEAR, Air NZ, Fly Delta.
- **`meteo-amanha.html`** (2026-11-14, **D3 escolhida**; o Nuno quer o tempo no topo em todos os estados — por esboçar) — o tempo de amanhã já na folga (de dia o Início está em "Folga" e a M1 só
  aparece na véspera, às 18:00): D1 a linha da M1 no cartão do próximo serviço, sempre que é amanhã (recomendada; às 18:00 não se
  mexe) · D2 só quando o tempo pede atenção (com bom tempo não aparece nada) · D3 um facto do topo (às 18:00 salta para o cartão).
  Cada uma em três telemóveis: chuva, bom tempo, véspera. Imagens do Nuno 3412, 3424, 3419; Mobbin Apple Invites, AllTrails, Air NZ.
- **`meteo-topo.html`** (2026-11-14, **a) escolhida**) — o tempo no topo em todos os estados com serviço (folga com o serviço amanhã,
  véspera, antes do report, em voo, pernoita; sem serviço não há tempo), fora das linhas dos cartões (menos a cidade da pernoita à
  chegada). A hora UTC (no máximo 3 factos): a) junto do sítio, por baixo da hora do report (recomendada) · b) o tempo cede o lugar
  · c) o "PSV até" desce para o cartão. Medido: o topo mais largo ocupa 283 de 350 pt, o número fica a 62. Imagens do Nuno 3444,
  3419, 3453; Mobbin Fly Delta, The Weather Channel, Air NZ.
- **`cartoes-conteudo.html`** (2026-11-14, **o Nuno gostou da C2** e pediu melhor → `cartoes-c2.html`) — o que vai dentro dos cartões do Início (o Nuno: "bem visível e
  compreensível"; gosta do cartão do voo do Detalhe, "quando vemos tudo"): C1 só arrumar (nome em cada número, durações "1 h 35",
  o dia no Próximo serviço, a resposta inteira) · C2 o cartão do Detalhe no Início (nº do voo, cidades, a duração ao meio, a fila
  report · fim · PSV, "per diem" junto do €; avisos com a resposta em grande; a escala que mudou com a hora antiga riscada;
  recomendada) · C3 a C2 com a barra do PSV. Três telemóveis cada: folga, hoje, 3 setores. Imagens 3417, 3422, 3444, 3424, 3428,
  3462; Mobbin Qantas, Fly Delta, American Airlines.
- **`cartoes-c2.html`** (2026-11-14, **E3 escolhida** → `cartoes-e3.html`) — a C2, melhor (lida em três segundos: repetia o topo, não dizia o limite em
  palavras, estava pela ordem do passageiro, e as durações das pernas eram ruído): E1 a C2 afinada · E2 a C2 com a barra do limite ·
  E3 pela ordem do dia (report → parte → chega → fim numa linha, o limite em palavras; recomendada). Os números de cada cartão
  MEDIDOS no esboço (E3: 8 em todos os dias; E1/E2 chegam a 11 com 3 setores).
- **`cartoes-e3.html`** (2026-11-14, **V2 escolhida + a linha pequena com as cidades**) — a E3 afinada: os estados do limite pelas regras que já existem (dentro sem cor
  · incerto neutro tracejado com as duas pontas e o motivo · acima com o ✕ e quanto passa · sem report a linha começa na partida) e
  os dias de vários setores: V1 as escalas no título · V2 cada voo um traço na linha com os aeroportos por cima (recomendada) · V3 as
  escalas numa linha por baixo.
- **`cartoes-limite.html`** (2026-11-14, **L2 escolhida e construída**) — o limite num cartão à parte? (o Nuno) L1 sempre à parte · L2 à parte só
  quando pede atenção, dentro = uma linha discreta no cartão do voo (recomendada) · L3 igual, dentro = um selo. O cartão à parte É o
  aviso que já existe ('ftl'), escrito com a resposta em grande — sem o "acima" duas vezes. Alturas medidas: L2 dentro 341 pt, L1 394.
- **`estados-topo.html`** (2026-11-14, **S2 escolhida e construída**) — o estado em destaque no Início (o Nuno: "deviam estar mais destacados"):
  S1 a pílula maior com ícone · S2 o estado como título grande (34 pt; recomendada; o topo cresce 54 pt, de 259 para 313) · S3 a
  pílula na cor do tipo (mapa B; folga/férias/baixa a preto). O topo todo a cor continua recusado. Imagens 3424, 3406, 3444, 3407;
  Mobbin Oura, American Airlines, Slack.
- **`estados-s2.html`** (2026-11-14, **as palavras novas + T2 escolhidas e construídas**) — a S2 afinada: as palavras do título ("Hoje" em quatro situações → Dia de voo ·
  Em serviço · Aterrado · o tipo; "Amanhã" → Voo amanhã; "Novembro" → Fecho do mês; "Começar" → Bem-vindo) e onde fica o título:
  T1 como está (313 pt) · T2 na fila de cima, a pílula do dia na linha da frase (269 pt, recomendada) · T3 título e pílula na mesma
  fila (259 pt, mas a pílula sai com títulos compridos). Alturas medidas.
- **`a-seguir.html`** (2026-11-14, **B escolhida** → `a-seguir-amanha.html`; gerado a partir do código com os dados do teste do Nuno) — o próximo serviço noutro dia,
  num dia de serviço (o Nuno: "não devia aparecer 'a seguir'"). Em todas: "A seguir" só no mesmo dia; noutro dia "Próximo serviço"
  com o dia. A desaparece (a regra "nunca vazio" põe o mês) · B uma linha fina com o dia (recomendada) · C o mesmo cartão grande com o
  nome certo.
- **`a-seguir-amanha.html`** (2026-11-14, **B3 escolhida** → `a-seguir-b3.html`; gerado a partir do código) — a linha B a dizer que é AMANHÃ ("domingo 15" obriga
  a saber que hoje é sábado 14, e no Dia de voo a data de hoje não está no ecrã): B1 o dia no rótulo · B2 o dia no título, "Amanhã ·
  report às 05:40" (recomendada) · B3 um cabeçalho a separar. Em todas e na folga/dia fechado: "amanhã" em vez do dia da semana.
- **`a-seguir-b3.html`** (2026-11-14, **afinada escolhida e construída**; gerado a partir do código) — a B3 afinada: como está · afinada (a hora do report
  grande à direita com "report" por baixo; o cabeçalho junto da linha e alinhado com o texto; "Terça 17 · daqui a 3 dias"; título de
  secção no VoiceOver — recomendada) · a hora no cabeçalho. Em dois casos: amanhã e daqui a 3 dias.
- **`estados-todos.html`** (2026-11-14, GERADO — `node scripts/render-estados.js`) — todos os estados do Início desenhados a partir
  do código (`data/homeCards.js`) com os dados de teste do golden; a linha vermelha marca o fim do ecrã do iPhone. Não se edita à mão.
  A véspera e a pernoita saem com a paleta noturna (`CARD.night`), como na app.
- **`cores-decisoes.html`** (2026-11-14, **escolhidas G1 · O2 · S2 — O2 e S2 no código**; gerado a partir do código, só mudam as cores; o S1 mostra o laranja antigo) — as três decisões do capítulo
  "O padrão da cor" (`docs/design-system.md`): o verde (G1 fica no dinheiro, recomendado · G2 dinheiro a tinta · G3 verde = "normal") ·
  quanta cor num dia de serviço (O1 como está · O2 só o principal cheio, os outros com o quadradinho da cor, recomendado · O3 nenhum
  cheio, com a faixa) · os sinais (S1 como está · S2 âmbar #F2A33A + o ponto "ao vivo" com aro, recomendado · S3 âmbar + vermelho
  fundo com letra branca). Imagens 3424 (o chip de estado) e 3406 (os chips na cor do tipo); Apple HIG Color; CS 25.1322; no Mobbin,
  as companhias (cartões neutros, a cor nos selos de estado).
- **`modo-noite.html`** (2026-11-14, **escolhida a N3 — segue o claro/escuro do iPhone; por construir**; gerado a partir do código) — o Início no modo noite: N1 a paleta noturna de hoje
  (a da véspera e da pernoita) · N2 cartões escuros com a faixa da cor · N3 tons fundos com letra clara e os avisos vivos
  (recomendado). Apple HIG ("in dark environments, colors appear bright and saturated").
- **`tranquilidade.html`** (2026-11-14, **T2 escolhida** → `calma-uau.html`; gerado a partir do código) — o ponto 2 da análise da Living Interface: dizer que
  está tudo bem antes do report, só com o que os dados dizem (o voo, o avião que vem — `inboundGap` —, o aeroporto de partida).
  Três casos em cada (tudo bem · o avião a caminho, a tempo · antes das 02:15, quando a app ainda não vê o voo): T1 o selo "A horas"
  no cartão do voo · T2 a linha calma no lugar do aviso, com "visto 03:33" (recomendada; a pernoita passa a linha fina, como com um
  aviso) · T3 a frase por baixo do título. Medido: hoje a pernoita acaba 19 pt acima da dobra; T1/T3 25 pt abaixo; T2 47 pt acima.
  Imagens 3424/3417/3444; Mobbin Fly Delta, The Weather Channel, Air NZ, American Airlines, Singapore Airlines, Wanderlog.
- **`voz.html`** (2026-11-14, **V2 escolhida** → `calma-uau.html`; gerado a partir do código, as frases do motor `data/stateVoice.js`) — a voz da folga e das
  férias numa forma nova (o bilhete manuscrito saiu com o 3.0): V1 por baixo do título · V2 na folha, por cima dos cartões, na letra
  da app (recomendada) · V3 o bilhete manuscrito (Caveat) direito, no fim. Em três casos: folga, folga num marco (500 horas), férias.
  Imagens 3443/3407 e o GIF ED30; Mobbin Bevel, CapWords, Atoms (fora: Gusto, a mascote); a frase do Tempo da Apple.
- **`calma-uau.html`** (2026-11-14, **W1 escolhida — no código antes do report; a W2, como pormenor dela, no código a 2026-12-26**; a parte da folga entra com os esboços da folga; gerado a partir do código, com movimento) — a T2 e a V2 levadas mais longe (o Nuno:
  "queria algo uau, diferente e intuitivo"): W1 a verificação — três sinais que fecham um a um (Voo · Avião · Aeroporto; na folga,
  Escala · Validades · O mês, os avisos que estão calados), recomendada · W2 a folga do avião (a linha do tempo até à partida) · W3 a
  frase viva (palavra a palavra, no mesmo sítio). Medido a 390: W1 cabe (19 pt; folga 7 pt), W2 passa 21 pt, W3 na dobra. Movimento
  visto com e sem movimentos reduzidos. Imagens 3424/3453/3420/3443 e o GIF 7EEA; Mobbin Fly Delta, The Weather Channel, Bevel.
- **`escala-mudou.html`** (2026-11-14, **E2 escolhida — no código**; gerado a partir do código, as alterações na forma de `data/rosterDiff.js`) — "A
  escala mudou" a dizer o quê e quando (ponto 3 da análise da Living Interface): E1 a alteração mais próxima na linha · E2 a lista
  do antes → depois, com o dia grande à esquerda, "lido às 11:52" e "Rever e aceitar" (recomendada) · E3 a mudança dentro do
  cartão que ela muda. Em dois casos: a folga com 3 alterações (uma é o próximo serviço) e em voo com 1. Medido: a E2 na folga passa
  58 pt (a folga com 4 cartões — o ponto seguinte). Imagens 3409/3431/3435/3424; Mobbin Air NZ, Booking.com, Rivian, Revolut, Future Pro.
- **`folga-1-2.html`** (2026-11-14, **F2 escolhida — no código**; gerado a partir do código) — a folga com 1 principal + 2 (ponto 4 da análise da
  Living Interface), com a voz (V2), a verificação da folga (W1: Escala · Validades · O mês) e as alterações (E2). Prioridade dos
  secundários: o aviso que pede ação > a verificação > as férias (de novembro em diante, CT art. 240.º) > o mês; com um aviso, a voz
  cala-se. F1 o serviço em cima · F2 a calma em cima, o serviço numa linha como a B3 (recomendada) · F3 só o que pede. Em três casos:
  novembro sem avisos, a escala mudou, o mesmo dia sem as férias. Medido: F2 e F3 cabem nos três; a F1 com as alterações passa 59 pt.
  Imagens 3407/3415/3443; Mobbin Air NZ, Bevel.
- **`topo-porque.html`** (2026-11-14, **P2 escolhida e construída — o Nuno pôs em dúvida a linha por baixo do topo** → `topo-porque-2.html`; gerado a partir do código) — tocar num número do topo para ver o seu porquê
  (ponto 5 da análise da Living Interface; princípio 3): P1 o § e a folha da Prova (o padrão do Detalhe e dos Números) · P2 a conta
  numa linha por baixo do topo, com "§ … · a lei ›" para a Prova (recomendada) · P3 "Como se conta" — todos os números numa folha.
  Em três casos: o dia de voo (17:00 PSV até), o dia fechado (8:35 h), a folga (31 h de 60 em 7 dias). A lei conferida em `fontes/ftl/`:
  ORO.FTL.205(b) tabela 2 (05:15–05:29: 12:15 com 1–2 setores, 11:45 com 3), ORO.FTL.105 n.º 12 (o PSV), ORO.FTL.210(a)(1) (60 h em 7
  dias). Imagens 3417/3430/3424; Mobbin Spotify for Creators, Neo Financial, Crypto.com, Opendoor, FotMob, Tempo da Apple.
- **`topo-porque-2.html`** (2026-11-14, **Q3 escolhida — no código**; gerado a partir do código) — o porquê dos números do topo sem abrir uma linha por
  baixo do topo (o Nuno: "vê sugestões melhores"): Q1 a conta no lugar do número (o número vira-se) · Q2 o balão escuro das guias a
  apontar para o número · Q3 a folha do número — a folha da Prova a abrir com a conta desenhada (a soma, ou a barra do limite)
  (recomendada). Em todas, o sublinhado pontilhado nos números com porquê e a guia na 1.ª vez. Imagens 3417/3462/3408/3431; Mobbin
  Neo Financial, Spotify for Creators, Tempo da Apple, DoorDash Dasher, Whatnot.
- **`mudanca-estado.html`** (2026-11-14, **M2 escolhida pelo Nuno — no código**, com a cor da M3 quando a cor muda; gerado a partir
  do código, com movimento) — o Início a mudar de estado (ponto 8 da análise da Living Interface): M1 o cruzamento (220 ms) · **M2 o
  painel de partidas** — o título sai para cima e o novo entra de baixo, só os algarismos que mudam rolam · M3 a cor
  passa (o fundo, a folha e o cartão principal em 260 ms). Em duas passagens: Dia de voo → Em serviço (o report) e Aterrado →
  Pernoita (o dia fecha fora da base). Visto com e sem movimentos reduzidos. A imagem GIF 7EEA, o splash "painel de partidas", a
  transição de números da Apple; Mobbin Air NZ, American Airlines.
- **`barra-abas-2.html`** (2026-11-15, **a N2 afinada escolhida pelo Nuno — no código**; 2.ª ronda — a B2 construída não ficou bem no iPhone) — o porquê não era a cor:
  as formas não combinavam (o bloco quase quadrado dentro da cápsula redonda), dois contornos diferentes lado a lado e, por baixo,
  falta de espaço (4 abas + um botão escrito de 105 pt = 55–62 pt por aba). Estas dão espaço primeiro: N1 cinco abas iguais (o
  Simular uma delas, ao meio; a aberta a tinta com o ponto por baixo) · **N2 o botão redondo ao meio** — a estrutura de julho (a única
  aprovada no iPhone, o ＋ ao centro) com o Simular no lugar do ＋, 34 pt por dentro do fio · **N2 afinada** (o Nuno gostou da N2 e
  perguntou o que se podia melhorar): os nomes numa linha só (na N2 o "Simular" ficava 8 pt abaixo), o nome do Simular a cinzento
  (na N2, "Início" e "Simular" estavam os dois a tinta), os ícones e o círculo centrados na mesma linha (a mesma caixa para todos),
  a barra com 7 pt a mais (56 de altura útil) e o círculo de 32, 7 pt abaixo do fio; o toque é a aba inteira (recomendada) · N3 uma
  cápsula só, com as cinco. A 375, cada aba com ~72 pt (N1, N2) ou 66 (N3). Mobbin Marriott, Expedia, GetYourGuide, Waymo, Tripadvisor; imagem 3412.
- **`barra-abas.html`** (2026-11-15, B2 escolhida e construída, **depois substituída** — não ficou bem no iPhone → `barra-abas-2.html`; sem vidro; o Início gerado a partir do código, os ícones da app) — a barra de abas na linguagem
  3.0 (medida no iPhone: a cápsula bege lê-se como mais um cartão; a ativa é uma mancha branca; o "Simular" preto pesa mais do que
  tudo): B1 a cápsula branca do iOS (sombra leve, a escolhida numa pílula clara; o Simular branco à parte) · **B2 a escolhida a tinta**
  — cápsula de contorno, a aba escolhida numa pílula preta, o Simular de contorno (recomendada) · B3 a barra plana (fio em cima, um
  traço por cima da escolhida, o Simular numa pílula de tinta). De dia e de noite (o N3); a 375 cada aba tem 54–65 pt ("Números", 46,
  cabe). O que não volta: a linha de palavras, o vidro, os ícones sem nome. Imagens 3412 (recusada), 3406, 3414; Mobbin Waymo,
  Tripadvisor, Qantas, Apple Store, Marriott, Expedia, GetYourGuide.
- **`simulacao-3.html`** (2026-11-15, **S1 escolhida pelo Nuno — no código**, com o resultado por baixo dos campos; os cartões e os topos gerados a partir do código) — a Simulação na linguagem 3.0
  (hoje é a de julho: a lista dos 7 tipos com o "07", os passos em escada, o resultado em "poster"): **S1 o cartão constrói-se
  enquanto escreves** — uma folha só, sem "Simular"; o cartão do dia do Início em cima, a fazer-se ao vivo, e os campos por baixo
  (recomendada) · S2 passos com tracinhos → o veredicto no topo ("Dentro do limite", o PSV em grande) · S3 uma folha curta com os
  campos num cartão → o dia como o Início o mostraria. O mesmo serviço nas três (quinta 19 · LIS–FNC–LIS · report 06:00 · 13 h pela
  tabela 2 do 205(b)). Imagens 3417, 3460, 3442, 3454, 3462, 3408; Mobbin Jobber, Jira, Todoist, Toggl Track, X, Chime.
- **`simulacao-varias.html`** (2026-11-16, **V3 escolhida pelo Nuno — no código**; os cartões do dia gerados a partir do código) — várias simulações seguidas (uma troca, com a Folga) e o veredicto à vista com o teclado aberto: V1 a lista que cresce (o veredicto colado ao teclado) · V2 os dias em separadores · **V3 a linha do tempo (recomendada)**, a folha de cada dia com o veredicto no topo
- **`abrir-dia.html`** (2026-11-16, **F1 escolhida pelo Nuno — no código**; o Início e o cartão do dia gerados a partir do código) — o achado 3 do mapa da app (um dia abre de duas maneiras; do Início muda de aba): **F1 a mesma folha em todo o lado (recomendada)** · F2 empilhar na aba onde estás · F3 meia folha que cresce
- **`extras-mes.html`** (2026-11-16, **X2 escolhida pelo Nuno — no código, SÓ PARA VER** — o Nuno: "não faz sentido apagar, vem tudo do calendário") — o achado 4 do mapa da app (a lista dos extras sem entrada): X1 na própria linha do cartão "De onde vem" · **X2 uma folha "Os extras do mês" (recomendada)** · X3 o mês dos extras em pontos
- **`repouso-cumprido.html`** (2026-11-15, **R1 escolhida pelo Nuno — no código**, sem cor; gerado a partir do código) — o "repouso cumprido" que ainda está a correr
  (a véspera às 21:40; a folha "Tenho descanso?"; a Escala entre dois serviços, também em dias que vêm): **R1 "acima do mínimo"**
  (recomendada: verdade a qualquer hora, diz a lei e não o sono) · R2 os números ("repouso 14 h 15 (mín. 12 h)") · R3 a hora
  ("cumpre-se às 03:00"). Medido com as larguras da Hanken: na 1.ª fila do cartão só cabe o "cumprido" de hoje → nas três, o
  repouso desce para a fila do PSV (até 304 de 319 pt a 375). Imagens 3408, 3462, 3424, 3420; Mobbin The Outsiders, Eight Sleep.
- **`duracoes.html`** (2026-11-14, **D1 escolhida pelo Nuno — no código, na app toda** (`data/duration.js`); gerado a partir do código) — uma escrita só para as durações (no iPhone, o mesmo
  ecrã tinha "1:35 h" no topo e "2 h 35 de 12 h 30" no cartão; a app usa as duas — com dois pontos no número grande, no PSV a correr,
  no facto "PSV de hoje" e no da margem em voo; com "h" no resto): **D1 "1 h 35" em todo o lado** — os dois pontos só para as horas do
  relógio; no número grande o "h" pequeno ao meio (recomendada) · D2 "1:35" em todo o lado (o diário de bordo; a WHOOP) · D3 "1 h 35
  min" (por extenso). Em três estados: Dia fechado, Em voo, Voo amanhã. Imagens 3422 (a duração entre as duas horas), 3444 (o selo
  "30 Min"), 3419 (a unidade pequena); Mobbin Skyscanner, Delta, Qantas, Air NZ, American, Oura, The Outsiders, WHOOP.
- **`topo-factos-2.html`** (2026-11-14, A construída e depois **retirada com a L1** — os quadradinhos não cabem ao lado) — a F3 nos casos difíceis, a 375 (três factos com a hora UTC, a assistência, antes de ligar a escala, a Escala com 4 999,99 €, os Números com +55 512,34 €): A o quadradinho (32) só onde há tipo (recomendada) · B o quadradinho por cima do valor, em todos (o topo cresce 34) · C a cor no fio (4). Imagens 3409/3431/3412/3442/3424; Mobbin Kit, Satispay, Shopee.
- **`botao-simulacao.html`** (2026-11-14, **T2 escolhida e construída**) — com a regra nova (à mão só na Simulação), o ＋ abre a Simulação: T1 o redondo com o ícone da Simulação · T2 o botão escrito "Simular" (recomendada; a 375 cada aba fica com 57 pt) · T3 uma aba ao centro da cápsula. Mobbin: Subway, Otter, Preply, Tubi; nenhuma imagem do Nuno para barras.
- **`prova-campos.html`** (2026-11-14, **PA escolhida e construída**) — a Prova como o Hotel F2 (a regra proposta: nas folhas, campos à F2; nos ecrãs, cartões): PA tudo em campos · PB os curtos lado a lado (imagem 3460; recomendada) · PC campos e a regra num cartão. Com o Hotel F2 ao lado.
- **`hotel-form.html`** (2026-11-14, **F2 escolhida e construída**) — o hotel da pernoita, o 1.º formulário da 3.0: F1 os campos num cartão neutro com fios e ícone num círculo branco (imagem 3442; recomendada) · F2 rótulo pequeno, valor grande e fio (3417) · F3 cada campo na sua caixa (o iOS comum). Mobbin: AllTrails, foodpanda, Pangea, Careem.
- **`prova-cartoes.html`** (2026-11-14, **P1 escolhida e construída**) — a Prova na linguagem dos cartões do Detalhe (o Nuno: "organiza melhor e que seja do layout novo"): P1 três cartões, o número · a regra · a lei (recomendada) · P2 a regra em passos · P3 um cartão de linhas, como o pagamento. Exemplos: o PSV máximo e a paragem noturna.
- **`lista-calendario.html`** (2026-11-14, **L1 escolhida, com os três números da L3 em cima, construída**) — "O que a app leu do calendário" (a lista dentro de "Rever a escala"): L1 por dia, com o dia no quadradinho (recomendada) · L2 duas colunas, calendário → app · L3 o resumo por tipo primeiro. Em todas, a frase do topo ("22 eventos · 1 ficou de fora") e sem o painel cinzento.
- **`janela-sincronizar-3.html`** (2026-11-14, **V1 escolhida e construída**, com a H2) — a H2 sem perder a cor do tipo (o Nuno: "tens solução? quero que seja bom para o utilizador"): o quadradinho fica sempre na cor do tipo; o problema diz-se com V1 um selo no canto ("!" laranja / "✕" vermelho; recomendada) · V2 um anel · V3 uma faixa com a palavra.
- **`janela-sincronizar-2.html`** (2026-11-14, **H2 escolhida**, com o acerto V1 de `janela-sincronizar-3.html`) — "gosto da R2 mas com a organização da R1": as secções da R1 com a data grande da R2. H1 a data solta + um fio da cor do tipo · H2 a data dentro do quadradinho de cor (recomendada) · H3 a R2 tal e qual dentro das secções. Em todas, a linha do mês quando a secção muda de mês.
- **`janela-sincronizar.html`** (2026-11-14, **R1 escolhida e construída**) — a janela "Confirmar import" (`RosterImportSheet`: "Rever alterações", depois de sincronizar, o primeiro import) na linguagem C1: R1 por estado, como as notificações (recomendada) · R2 a data grande à esquerda (a imagem 3409) · R3 o resumo primeiro. Por baixo, "Escolher calendário" (`CalendarPickerSheet`) na C1, sem escolha.
- **`botoes-escritos.html`** (2026-11-13) — os botões do topo escritos como o "Fechar": **S1 escolhida e construída** ("Sincronizar" · "Notificações", as palavras inteiras; S2 "Atualizar" · "Avisos"; S3 "Sync" · "Notif."). Por baixo, **os meses na pílula: M3 escolhida e construída** (sem o ano deste ano: "Dezembro"; "Fevereiro 2027") · M1 abreviar só noutro mês · M2 sempre abreviado ("Nov. 2026").
- **`janelas-c.html`** (2026-11-13, **C1 escolhida e construída**) — o Nuno gostou da C ("gosto do botão Fechar assim escrito") com acertos: "Fechar" em todas as janelas; o detalhe do que mudou à vista; a ação principal destacada; novas e antes. C1 o detalhe por baixo da linha + o botão largo no fundo (recomendada) · C2 secções + a 1.ª linha escura + o detalhe ao tocar · C3 a lista agrupada.
- **`janelas-3.html`** (2026-11-13, escolhida a C, com acertos em `janelas-c.html`) — o ✕ e as duas janelas da 2.0 (as notificações do sino; o calendário do botão de sincronizar) no aspeto novo: A cartões neutros como o "Ver tudo" + ✕ redondo de 44 (recomendada) · B linhas finas de cor como o Início + ✕ de 30 · C lista com o quadradinho B7 + "Fechar" escrito.
- **`repouso-incerto-3.html`** (2026-12-26, **1 escolhida e construída**) — o lugar do repouso e da recuperação incertos no Início, com o ecrã de hoje ao lado, em cinco momentos: **1** uma linha própria (recomendada) · **2** dentro do cartão do voo · **3** um facto no topo.
- **`horas-3.html`** (2026-12-26, **a 1 escolhida**, no código, falta o iPhone) — as horas já voadas e as da escala nos Números (a folha "Voo", a página do ano, perto do limite, o mês em curso, no iPhone pequeno de noite e em inglês), com o de hoje ao lado: **1** uma barra, dois troços (escolhida) · **2** dois números lado a lado · **3** a conta até às 900 h.
- **`ano-3.html`** (2026-12-26, **a 3 escolhida**, no código, falta o iPhone) — o cartão do ano para partilhar, com o de hoje ao lado, em publicação e em história, com poucos voos, no iPhone pequeno de noite e em inglês: **1** o sol e as horas · **2** o ano em dias, um ponto por dia · **3** as tuas rotas, num mapa (escolhida).
- **`conta-3.html`** (2026-12-26, **1 e A escolhidas**, no código, falta o iPhone) — mudar a palavra-passe, mudar o e-mail, apagar a conta e a pergunta de sair, com as de hoje ao lado, no iPhone pequeno com o teclado aberto, de noite e em inglês: **1** uma folha com campos (escolhida) · **2** um passo de cada vez · **3** ali mesmo, na folha da conta. Para sair: **A** o aviso do iPhone (escolhida) · **B** uma folha pequena · **C** no próprio botão.
- **`icone-3.html`** (2026-12-26, **1 escolhida**, nos ficheiros da app; falta procurar nas marcas registadas; vetores em `design/icone/`, feitos por `scripts/build-icon.js`) — o ícone da app, com o de hoje e o "Amanhecer" de novembro ao lado, no ecrã principal e em claro, escuro e tingido: **1** a cauda e o sol (recomendada) · **2** as asas da farda · **3** o dia em anel.
- **`guia-inicio-3.html`** (2026-12-26, **2 escolhida**, no código, falta o iPhone) — a guia do Início na primeira vez, com a de hoje ao lado, por inteiro, no iPhone pequeno de noite e em inglês: **1** três balões seguidos · **2** um de cada vez, quando serve (recomendada) · **3** uma linha que abre uma folha.
- **`pdf-3.html`** (2026-12-26, **escolhidas a 1 e a A; no código**) — os PDF dos Relatórios (o registo do mês, a prova de um caso, a carreira), com os de hoje ao lado, também a preto e branco e em inglês: **1** uma folha limpa (recomendada) · **2** a régua do mês · **3** os cartões da app. E a marca da hora corrigida depois do voo: **A** por baixo, na linha (recomendada) · **B** riscada por cima · **C** nota no fim. Papéis A4 feitos com os motores verdadeiros e uma tripulante inventada.
- **`rever-escala-3.html`** (2026-12-26, **escolhidas a 1 e a C**, no código, falta o iPhone) — a janela "Rever a escala", com o ecrã de hoje ao lado, em cinco momentos. Um dia com dois motivos: **1** uma frase por motivo (recomendada) · **2** só o que se pode verificar · **3** o que falta, em cima. As horas que não batem certo: **A** na própria linha · **B** numa folha pequena · **C** não se corrige, espera pelo calendário (recomendada). Capturas do ecrã verdadeiro, com voos inventados e os números do motor.
- **`pormenores-3.html`** (2026-12-26, **2 e A escolhidas, no código**) — os "Pormenores" da Simulação, com o ecrã de hoje ao lado, em cinco momentos: **1** as pernas dentro do dia · **2** só a pausa longa em terra e o tempo de voo (recomendada) · **3** a linha do dia. E o sinal de um caso especial no cartão do dia: **A** uma frase (recomendada) · **B** uma pílula · **C** no rótulo. Capturas do ecrã verdadeiro, com voos inventados e os números do motor.
- **`calculadoras-3.html`** (2026-12-26, **1 escolhida, no código**) — as calculadoras da lei (a última folha da Simulação no desenho antigo, com os "Pormenores"), com o ecrã de hoje ao lado, em três momentos: **1** dentro do dia: "Standby antes" e "Report adiado" são campos da folha do dia, com o veredicto preso em cima (a escolhida) · **2** uma pergunta por linha, cada uma com a sua folha · **3** uma folha só, com as perguntas em pílulas. Capturas do ecrã verdadeiro, com um voo inventado e os números do motor.
- **`biblioteca-3.html`** (2026-12-24, **A escolhida e construída**) — a Biblioteca, com o ecrã de hoje ao lado: **A** por assunto, com uma folha por assunto (recomendada) · **B** tudo à vista, com três separadores · **C** pelas perguntas que fazes. Também a folha de uma regra e a procura aberta no círculo do menu, iguais nas três.
- **`topo-uma-linha-3.html`** (2026-12-24, **3 escolhida e construída**) — o topo da Escala e dos Números numa linha, com o de hoje ao lado: **1** igual ao das páginas novas · **2** os factos numa frase por baixo · **3** o mês é o título (recomendada).
- **`escala-codigo-novo-3.html`** (2026-12-24, **1 escolhida e construída**) — o sinal, no mês da Escala, de um dia com um código que a app não conhece: **1** o anel cinzento com o código por baixo (recomendada) · **2** um "?" no canto · **3** o anel pontilhado. Um dia só com o código e um dia com um voo e o código, de dia e de noite.
- **`escala-legenda-5.html`** (2026-11-13, **MANDA — a P1, no código**; a P3 esteve no código e saiu: o Nuno preferiu a P1) — três ideias com a guiada da 1.ª vez: **P1 o dia explica-se** (os sinais do dia por extenso ao tocar nele; o anel à frente de cada serviço) · P2 o mês numa barra · P3 "Mostrar" (Tudo · Voos · Terra · Folgas · Pernoitas · Por rever).
- **`escala-legenda-4.html`** (2026-11-13, recusadas: "não gosto de nenhum") — o Nuno não gostou da legenda pequena (o aspeto; não precisa de estar sempre à vista): fica a guiada da 1.ª vez e depois a legenda guardada, com cartões neutros por grupo (o sinal em grande, nome, frase, quantos dias); entradas: K1 uma linha "Legenda" por baixo do mês (recomendada) · K2 o botão ⓘ no topo · K3 a pílula que abre no sítio.
- **`escala-legenda-3.html`** (2026-11-13, escolhida a J3 e no código em `4ed88f5`; a pequena foi recusada depois: na 1.ª vez a guiada, depois a pequena; é o piloto das guias da app, `docs/guias.md`) — o Nuno gostou da M2 (a guiada) "no início, mas depois ter outra opção": na 1.ª vez os balões; depois J1 a chave numa folha (N1, com "Ver no meu mês") · J2 o mês num anel (M1, com "Rever"; recomendada) · J3 a pequena por baixo (N2).
- **`escala-legenda-2.html`** (2026-11-13, a M2 escolhida para o início) — mais três legendas do Mobbin: M1 o mês num anel (o resumo por tipo de dia é a legenda; recomendada) · M2 a legenda guiada (balões sobre os dias verdadeiros na 1.ª vez) · M3 "Mostrar no mês" (folha com caixas, como o Partiful).
- **`escala-legenda.html`** (2026-11-13, **por escolher**, com as M) — com o círculo A, três legendas novas do Mobbin: N1 a chave numa folha (uma linha "Legenda ›"; a folha com uma semana de amostra e cada sinal explicado numa frase; tocar acende os dias — Fitbit, Cal AI, Strava; recomendada) · N2 pequena por baixo do mês, uma linha por grupo, sem caixas (WHOOP, Ultrahuman) · N3 o botão ⓘ que abre um cartão por cima do mês (Stardust, Peerspace).
- **`escala-circulos.html`** (2026-11-13, **escolhido o círculo A — MANDA, no código** com a V1 de `escala-dia-por-baixo.html`; as legendas L1–L3 daqui ficam como opções) — com a V1 escolhida, o dia num círculo (a imagem "task tracking" do Nuno), uma fatia por serviço na cor do tipo: A o anel com as cores + o destino por baixo (recomendada) · B o interior com as cores + o destino · C só o anel, sem o destino (a lua no anel). 2.ª fila — a legenda completa (11 sinais, também os que não há no mês) em quatro grupos (Serviços · Ausências · No dia · Os dias), com as amostras = o sinal do mês: L1 em grupos, tudo à vista (recomendada) · L2 uma fila a deslizar · L3 um cartão "Legenda" em duas colunas.
- **`escala-dia-por-baixo.html`** (2026-11-13, **escolhida a V1**: o topo recolhe, os serviços por baixo do mês, tocar num serviço abre a folha dele) — o Nuno: sem a folha a subir ao tocar num dia; o mês fica inteiro, os serviços do dia aparecem por baixo da grelha e só tocar num serviço abre uma folha (o "Ver tudo"). Três maneiras de caber: V1 o topo recolhe (recomendada; 6 de 6 semanas e os 2 serviços à vista) · V2 a folha desliza sozinha (93 pt; 4 de 6 semanas) · V3 sem o número grande, "Novembro Dezembro" na folha. Em todas, a Q1 e a contagem nas pílulas.
- **`escala-mes-acertos.html`** (2026-11-13) — o mês com os acertos das imagens do Nuno (pocket cal, "Dec Jan"): a Q1 como está · R1 só a contagem nas pílulas · R2 o título do mês com o seguinte a espreitar · R3 os meses seguidos para baixo. Ficou para trás quando o Nuno mudou o gesto (o dia por baixo do mês); a contagem e o título vivem no `escala-dia-por-baixo.html`.
- **`inicio-a-seguir.html`** (2026-11-13, **RETIRADA** — a C esteve no código e saiu no mesmo dia: o Início fica com o essencial e a lista vive na Escala) — os próximos dias no Início (o que a Escala-mês perde): A dentro do cartão "A seguir" · B a semana em quadrados Q1 com a hora · **C cartões pequenos que deslizam** (escolhida: cada dia na cor do tipo; na A os dias herdavam a cor do cartão). No código com três acertos: título "Próximos dias", cartões de 132 × ≥ 84, até 7 dias.
- **`escala-semana.html`** (2026-11-13, **MANDA — a Escala no código; escolhida a Q1** e o gesto) — tocar num dia: o mês fica só na semana desse dia, em cima, e sobe uma folha com pega por baixo com o dia e os serviços (a pega ou o ✕ descem-na; o Nuno preferiu-o à janela) e o dia redesenhado SEM círculos e com a cor mais calma, das imagens do Nuno (3405, 3406, 3462) e do Mobbin (Binance, Jobber, Outlook, Google Calendar, Todoist): Q1 o quadrado neutro com uma fita de cor (recomendada) · Q2 o quadrado cheio num tom suave · Q3 o dia escrito (destino e hora do report; letra abaixo de 11).
- **`detalhe-3.html`** (2026-11-13, **escolhida a B — no código**) — o "Ver tudo" (o Detalhe de um serviço) no 3.0, com o mesmo conteúdo e a mesma ordem: A cartões por tema · B o voo em destaque (recomendada: o serviço tocado cresce para o cartão de cor — M1) · C lista agrupada. Com as peças das imagens do Nuno (B2 perna, B3 régua das 24 h, B9 barra do limite, A1 cêntimos, A2 ↗, B7 linha com o tipo) e o Mobbin (Qantas, American, Delta, Gojek, Wanderlog, Booking).
- **`escala-janela.html`** (2026-11-13, substituída pela `escala-semana.html` — a janela saiu do código; desenhada depois de construída a pedido do Nuno: "onde está o esboço?") — só o mês e o dia numa janela com o Detalhe inteiro de cada serviço. **A Escala final:** só o mês (o dia A + L2 de `escala-mes.html`) e o dia numa janela nativa com o Detalhe inteiro de cada serviço; os esboços `escala-so-mes`, `escala-mes-lista` e `escala-b-simples` ficam como o caminho até aqui.
- **`escala-b-simples.html`** (2026-11-13, não escolhido) — a B simplificada ("não achas que está muito confuso?"): S1 só o topo numa linha · S2 o topo e a lista calma (linhas brancas com uma faixa da cor; a cor fica no mês) · S3 tudo (quatro secções — Horas, Limites, Dinheiro, Hotel — e "Partilhar o voo" / "Está errado?" em botões; recomendada). Medido: a lista sobe de 679 para 556 pt; os blocos de cor a ler a lista passam de 8 para 2.
- **`escala-mes-lista.html`** (2026-11-13, **por escolher**) — a Escala com o mês em cima e a lista por baixo (a resposta franca ao Nuno: os dois no mesmo ecrã); tocar num dia leva a lista até ele; tocar num serviço abre por baixo tudo o que é dele. Três maneiras para o mês ao deslizar: A fica sempre (topo numa linha; ~3 dias de lista à vista) · B dá lugar à semana fixa (recomendada; em repouso ~1 linha de lista, a deslizar ~614 pt) · C a semana, e o mês num toque (~8 dias à vista).
- **`escala-so-mes.html`** (2026-11-13, **por escolher**) — a Escala só com o Mês (sem a Lista): tocar num dia abre-o com os cartões e, por baixo, o "Ver tudo" numa fila de ícones redondos que trocam o conteúdo no mesmo sítio (a imagem do Nuno). Três maneiras de dar lugar ao dia: 1 o mês encolhe para a semana (recomendada; medido: semana, 1.º cartão e ícones à vista sem deslizar) · 2 folha por cima do mês · 3 o topo dá lugar.
- **`escala-mes.html`** (2026-11-13, **por escolher**) — o Mês da Escala: os dias (como está · A número limpo + etiqueta · B círculo · C faixas sem códigos) e a legenda (L1 botão "Legenda" · L2 pílulas que filtram · L3 aberta na 1.ª vez, depois recolhe), com o movimento tocável. Recomendo A + L2.
- **`cores.html`** (2026-11-13, **escolhida a B, tom 2 — no código**) — manda nas cores: as cores dos esboços anteriores (areia = voo) estão substituídas por ele. — as cores da app toda: o que está mal hoje (contado no código), o mapa de cinco famílias (base · tipo · estado · dinheiro · ação) e três maneiras de o aplicar — A arrumar os sentidos · B frio e quente (o voo passa a céu; recomendada) · C só o estado tem cor —, medidas (contraste e daltonismo).
- **`escala-acertos.html`** (2026-11-13, **escolhidos 1B + 2B, no código**) — depois de o Nuno ver a agenda no iPhone: três maneiras de dizer "dois serviços" numa barra e três de mostrar o mês com as legendas.
- `escala-cartoes.html` foi a página aprovada e construída de manhã; substituída à tarde pela agenda (fica como história das peças B1–B4).
- `escala-v2.html` descrevia a Escala antiga; o código já é a 3.0 — passa a `arquivo/` quando a 3.0 for vista no iPhone.
- Arquivado a 2026-11-13: `escala-v3` (a ronda de 2026-11-03 que ficou sem escolha; a Escala seguiu a linguagem do Início).

## Referências de outras apps

Vêm do Mobbin (MCP) e guardam-se em `referencias/` na raiz do projeto, com a escolha do Nuno. São
inspiração: não se copiam imagens, textos nem marcas.
