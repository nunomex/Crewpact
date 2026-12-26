# CrewPact — o mapa da app

Feito a 2026-11-16 a partir do código (`App.js`, `screens/`, `components/`), no ramo `calculos-repouso-2` (commit `0859035`). Mostra os
ecrãs, as folhas e janelas que cada um abre, e as ligações entre eles. Atualizar quando um ecrã, uma aba ou uma ligação mudar.

Legenda: **ecrã** = página da pilha (tem ‹ para voltar) · *folha* = sobe por cima (fecha com "Fechar" ou a arrastar) · → = leva a.

## 1. Antes da app (as portas)

A ordem é a do `App.js`. Cada porta só aparece se a condição se verificar.

```
Entrar (LoginScreen)            sem sessão — um dia de exemplo e o e-mail → código; palavra-passe como alternativa; o e-mail novo cria a conta
O bloqueio (LockScreen)         com o bloqueio ligado: ao abrir e depois de mais de 5 min fora da app (2026-12-24, a A de design/bloqueio-3.html)
  └ Outra forma (LockProof)     a palavra-passe ou um código por e-mail · Sair da conta
A conta por apagar (Reactivate) com o apagamento da conta pedido (7 dias): os dias que faltam em grande → manter a conta · sair e deixar apagar
A primeira vez (FirstRunScreen)  conta sem companhia (2026-12-23, a B de design/primeira-vez.html) — 3 passos: liga a tua escala →
                                qual é o calendário → confirma quem és (a escala diz a companhia e a base) → Guardar e entrar
  ├ folhas de resposta: companhia (só a easyJet se escolhe; as outras num cartão "Em breve") · base · categoria · contrato · frota · o mês e o ano (MonthYearWheel)
  └ importar o PDF (RosterImportSheet), depois de gravar o perfil
→ a app
  └ folha: Abrir com o Face ID? (FaceOffer)   uma vez por conta, por cima do Início, na 2.ª abertura (nunca quando se vem de uma notificação)
```

A capa do multitarefas é o mesmo desenho do bloqueio, sem se poder tocar. Qual das três se vê (fechada, a abrir, tapada) decide-o `data/lockDoor.js`.
Sem rede, a app abre com a sessão guardada no telemóvel, e sair da conta apaga-a logo de lá (`data/openSession.js`).

## 2. O menu — as quatro abas e o círculo da ação (2026-12-23)

`Início · Escala · Números · Perfil` numa cápsula e, ao lado, o círculo do **Simular** (`components/TabBar.js`; abre a Simulação por cima de tudo). No
código, a aba Números chama-se `Estatísticas`. Dentro de uma página, a cápsula encolhe para um círculo que volta à aba, abre-se a da página com o nome,
e o círculo de tinta passa a ser a ação do sítio (`data/menuDock.js`). **Uma coisa por página:** a página não repete a ação do círculo, e sem nada para
fazer o círculo sai e o nome da página vai até à margem (a 1 de `design/botao-menu-3.html`):

| Onde | O círculo |
|---|---|
| Início · Escala · Números · Perfil | Simular |
| Validades · Hotéis | Juntar (abre a folha) |
| Família | Enviar (a folha do 1.º voo). Sem voo para enviar, sem botão |
| Mudanças da escala (DisrupcaoScreen) | Prova (abre a folha do caso à espera). Sem nenhum, sem botão |
| Estabilidade | Prova (a folha do nome e número). Sem nada no mês, sem botão |
| Biblioteca | Procurar (o topo passa a campo, com o cursor lá) |
| Relatórios | Fazer (sobe a lista: registo de tempos · escala em tabela · processo de carreira; a 2 do mesmo esboço, 2026-12-24). Sem serviços feitos, sem botão |
| Companhia | Juntar (abre a folha de juntar uma companhia ou uma função) |
| O teu trabalho · definições | sem botão |

## 3. Cada aba

```
INÍCIO (HomeScreen)
  folhas: Porquê (QuestionDetailSheet) · Prova (ProvaSheet) · Auditoria do mês (AuditSheet) · Hotel da pernoita (HotelSheet, abre a ver)
          · Partilhar o voo (FlightShareCard) · Notificações (NotificationsBell)
  folha: Rever a escala (RosterReview → RosterImportSheet)   pelo cartão "A escala mudou"; confirma e fica no Início (2026-12-23); tocar num dia abre os motivos ali mesmo; nada se corrige à mão, o formulário antigo saiu (2026-12-26)
  folha: o serviço (ServiceSheet — a mesma da Escala)   tocar num dia; fecha e fica no Início (achado 3, feito)
  folha: Tenho descanso? · O voo de amanhã (QuestionDetailSheet)   pela linha tracejada do repouso, da recuperação ou do limite por conferir (2026-12-26); só com o limite de amanhã incerto abre a folha do serviço
  folha: Possível RDP (QuestionDetailSheet)   pelo aviso, só cabine; com a mudança já guardada, o botão "Fazer a prova em PDF" (2026-12-23)
  ├ Validades (ValidadesScreen)       empilha-se no Início (o ‹ volta cá) · folha: ValiditySheet (Juntar → o documento · corrigir · "Já renovei")
  └ Mudanças da escala (DisrupcaoScreen)  empilha-se no Início, no caso do mês do serviço
  a guia, um balão de cada vez (GuideBubble; `data/homeGuide.js`, 2026-12-26): o número sublinhado · a linha tracejada · o Simular
  → Escala › ligar o calendário · ler o PDF
  → Definições do iPhone               só pelo aviso "A app já não lê a tua escala", com a permissão desligada (2026-12-23)
  → Números                            o mês, os extras
  → Perfil

ESCALA (EscalaScreen) — o mês em círculos; tocar num dia mostra os serviços por baixo (e os extras desse dia: as férias e a doença, a
  SNC/RDP de um dia trabalhado — "Remover deste dia" corrige o que a app detetou mal, até a escala trazer o código dos extras; e o
  "Código novo" — um código que a app não conhece fica no dia, incerto (o Início leva cá, 2026-12-24); tocar → "Avisar a CrewPact", só o código, a companhia e o mês)
  folhas: o serviço (ServiceSheet — o Detalhe inteiro: a Prova, o hotel, os outros serviços do dia) · Importar escala (calendário |
          PDF) · ler a escala (RosterImportSheet) · escolher o calendário (CalendarPickerSheet) · Hotel (HotelSheet) · as guias da
          1.ª vez (GuideBubble)
  └ Mudanças da escala (DisrupcaoScreen)  pelo cartão da SNC/RDP de um dia ("A prova da mudança · Fazer o PDF"), se a mudança está guardada

[SIMULAR] — a Simulação (SimulationSheet), por cima de tudo
  a linha do tempo: um cartão por dia, o repouso entre os dias, ＋ Juntar outro dia, o resultado, Limpar
  folhas: o dia (SimDaySheet; num voo, com os casos especiais da lei: pausa longa em terra, standby antes, report adiado… — SimCases — e as horas de voo e o fim do serviço — SimHours)

NÚMEROS (StatsScreen; as horas já voadas e as que estão só na escala: data/flown.js)
  folhas: Prova (ProvaSheet) · Os extras do mês (ExtrasSheet — a linha "Extras ›"; só para ver) · Auditoria do mês (AuditSheet) →
          o serviço (ServiceSheet) · um limite do acordo (AeLimitSheet)
          · o ano para partilhar (YearShareCard: publicação ou história, e "Partilhar"; só com pelo menos 1 h já voada nesse ano)
  → Escala ("Ir para a Escala")

PERFIL (SettingsScreen)
  folhas: A tua conta → mudar o e-mail · mudar a palavra-passe · apagar a conta (AccountSheets) · sair da conta (pergunta do iPhone) · Nome e nº (RecordIdentitySheet) · Notificações
  em lista desde 2026-12-23 (`data/profileCards.js` · profileBoard; `design/perfil-8.html` · 1): os avisos (um documento a caducar → Validades; o que
  está por reclamar → Mudanças da escala, no mês) e grupos de linhas; Face ID, lembretes e idioma mudam na própria linha
  · "Guias da app" (GuidesSheet, 2026-12-26) → Escala › os balões da legenda
  ├ O teu trabalho (TrabalhoScreen) → Página do perfil (PerfilPaginaScreen: categoria, contrato, base, início, frota, largada, vínculo, abrangido,
  │   férias, pós-voo, instrutor, PPY). Do Perfil já não se vai direto a cada uma
  │   → Companhia (CompanhiaScreen, 2026-12-23) · folhas: juntar ou corrigir um período (CompanySheet) · o calendário da escala (CalendarPickerSheet)
  ├ Família (FamiliaScreen) · folha: Enviar a chegada (FlightShareCard, 2026-12-23; também na linha do Perfil e no Início) · a imagem: ArrivalImage · o link abre web/chegada (voo.crewpact.app)
  ├ Validades (ValidadesScreen) · folha: ValiditySheet (2026-12-23)
  ├ Hotéis (HoteisScreen) · folha: HotelSheet, a ver ou a escrever (2026-12-23; eram três ecrãs)
  │   (as validades, os hotéis, os casos, as mudanças e as férias também vivem na conta desde 2026-12-24: `hooks/useItemSync.js`)
  ├ Mudanças da escala (DisrupcaoScreen), quando o acordo as paga
  ├ Relatórios (RelatoriosScreen) · a lista do botão: Registo de tempos · Escala em tabela · Processo de carreira (2026-12-24) · folhas: Que período? (PeriodSheet, 2026-12-23) · Nome e nº (RecordIdentitySheet) · o serviço (ServiceSheet) → Mudanças da escala (DisrupcaoScreen, no caso do mês do que está por reclamar; folhas: o caso, ClaimSheet, 2026-12-23 → Nome e nº) · Estabilidade (EstabilidadeScreen, só TAP) — Nome e nº em cada um
  └ Biblioteca (BibliotecaScreen, 2026-12-24) · folha: RuleSheet, um assunto → uma regra na mesma folha, ou todos os textos → o texto oficial, no navegador
```

## 4. Por cima de tudo e de fora

- **A Simulação** (acima) e o **aviso no topo** (Toast, com "Desfazer" onde há apagar).
- **Sem rede** (OfflineBanner): uma pílula por baixo do relógio; envolve os ecrãs, que descem para lhe dar lugar.
- (A gestão dos extras, ExtrasManager, saiu a 2026-11-16 — os extras veem-se nos Números, achado 4.)
- **Notificações locais** (`data/reminders.js`): o lembrete para acordar · "Escala alterada · Toca para rever" · "Sincroniza a escala" · o próximo
  serviço · "Código novo na escala". Tocar numa delas leva ao sítio dela (achado 1, feito): a revisão na Escala · a Escala (no dia do código) · as Validades ·
  o Início. No sino do Perfil, "Código novo" abre também a Escala nesse dia.
- **Ligações de fora** (`crewpact://`): o esquema existe no `app.json`, mas nenhuma ligação abre um ecrã (não há ligações a usar por
  agora — a entrada é por código, não por link).

## 5. A verificação (2026-11-16)

**Está certo:**
- Todos os ecrãs registados têm por onde se chegar a eles, e todos os `navigate(...)` vão para ecrãs que existem.
- Os parâmetros que se mandam são todos lidos: na Escala `review`, `connect`, `pdf` e `flashDuty`; no Detalhe `date`, `edit` e `idx`.
- Os toques dos cartões têm todos quem os trate: os 13 destinos do Início, os 3 da Escala e o da Simulação.
- As páginas do perfil que o Perfil e o Trabalho pedem existem todas.
- As portas vêm pela ordem certa.
- Os cinco lugares da barra batem com as quatro abas mais o Simular.
- Nenhum ficheiro de `screens/` ficou fora, tirando as portas, que não são da pilha.

**Achados:**

1. ✅ **FEITO a 2026-11-16** (`notifRoute` em `data/notifications.js`, golden `test:notifications`; `onReminderTap` em
   `data/reminders.js`; a navegação no `App.js` espera pelas portas). Ver no dev build (as notificações não existem no Expo Go).
   **Tocar numa notificação não abre nada** (importante). "Escala alterada · Toca para rever" promete a revisão, mas a app não trata o
   toque numa notificação: abre onde estava. Corrigir: tratar o toque (`expo-notifications`). As alterações da escala abrem a revisão
   na Escala, e o lembrete para acordar abre o Início.
2. ✅ **FEITO a 2026-11-16** (e a dica saiu a 2026-12-26, com a guia do Início): a dica diz "Simula aqui. Um serviço ou uma troca — as contas antes de dizeres que sim." e a folha de
   boas-vindas tinha o mesmo erro ("Cria com o +") — passou a "Simula antes de aceitar" (com o ícone do Simular da barra; o dos
   limites passou ao relógio).
   **A dica da 1.ª visita ao Início está errada** (importante). Diz "Cria aqui. Serviços, simulações e eventos — tudo nasce no ＋", mas o
   ＋ já não existe (o meio da barra é o Simular, desde a N2), criar serviços à mão acabou ("só o calendário") e os eventos também.
   Corrigir: apontar para o Simular com um texto novo, ou tirar a dica.
3. ✅ **FEITO a 2026-11-16 (F1 de `design/abrir-dia.html`):** o dia abre na folha do serviço (`components/ServiceSheet.js`) em toda a app;
   o ecrã do Detalhe dentro da Escala saiu; as Validades empilham-se na aba onde se está (também pelo sino).
   **Um dia abre de duas maneiras, e o "voltar" perde o sítio.** Na Escala, tocar num serviço abre a folha dele. No Início e nos
   Números, abre o ecrã do Detalhe **dentro da aba Escala** — a app muda de aba, e o ‹ volta ao mês da Escala, não ao Início. O mesmo
   com as Validades vindas do Início, que levam ao Perfil. Corrigir: abrir a mesma folha do dia por cima de onde se está (escolha de
   desenho — 3 esboços).
4. ✅ **FEITO a 2026-11-16 (X2 de `design/extras-mes.html`, só para ver):** a linha "Extras ›" dos Números abre a folha "Os extras do
   mês" (`components/ExtrasSheet.js`): o total, cada evento com o seu € (as duas pontas onde as há) e, desde 2026-12-24, uma linha por cada tipo que vem da escala.
   Sem apagar: vem tudo do calendário (uma férias ou doença a mais tira-se no dia, na Escala). Saiu o `ExtrasManager`.
   **A gestão dos extras não tem entrada** (já se sabia: espera o seu lugar nos Números, decisão de 2026-11-14). O € dos extras já
   está nos Números; a lista para ver e apagar é que não se abre.
5. ✅ **FEITO a 2026-11-16:** apagados o `Banner`, o `DayBar` e o `Segmented`; saíram os ramos `idioma`, `lembretes` e `bloqueio` da
   Página do perfil e o parâmetro `hub` da Escala; o `hojeItems.js` passou para `data/`. A dívida do guardião desceu (116 · 252 · 32 · 46
   · 6) e a linha de base ficou trancada.
   **Código sem uso** (arrumação):
   - os componentes `Banner`, `DayBar` e `Segmented`;
   - os ramos `idioma`, `lembretes` e `bloqueio` da Página do perfil (passaram a mini-cartões no Perfil);
   - o parâmetro `hub` da Escala, que ninguém manda;
   - `screens/hojeItems.js`, que é um módulo de dados e está na pasta dos ecrãs.

**O que não foi verificado:** nada disto foi visto no iPhone; a ida e volta com o gesto de voltar do iOS e com o botão de trás do
Android; o que acontece a uma notificação com a app fechada.
