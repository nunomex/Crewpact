# Vamos a dev build — lista canónica

> Documento a abrir quando se disser **"vamos a dev build"**. Tudo o que ficou
> deliberadamente à espera de sair do Expo Go está aqui; nada disto bloqueia o
> resto da app. Atualizado: 2026-07-03.

## Contexto

- **SÓ iOS por agora** — dev build no Mac/iPhone via `npx expo run:ios --device`.
  Android fica para o "dia Android" (SDK não montado neste PC; o código Android
  existente FICA — os guards são inertes no iOS).
- **CNG puro**: `android/` e `ios/` são efémeros (gerados pelo prebuild) — não se
  commitam nem se editam à mão.
- **Pin obrigatório**: `react-native-worklets` **0.5.1** no SDK 54 (mais recente
  crasha no arranque — "Exception in HostFunction").
- Convenção iOS 26: **nunca** `presentationStyle="fullScreen"` em Modais com
  inputs (SIGABRT com teclado pinado) — os Modais da app já são `transparent`.

## O que ESPERA o dev build

1. **Lembretes reais (expo-notifications)**
   Hard-gate em Expo Go (`data/reminders.js`: em `storeClient` nem faz require —
   toggle honesto, não liga). No dev build volta tudo sem mexer em nada: agendamento
   por-dia do report, deduped. Validar: ativar o toggle no Perfil e receber a
   notificação de teste.
   **+ Os códigos que a app não conhece (2026-12-24):** validar três avisos: o do serviço diz o código desse
   dia ("Antes disso, às 06:00, há um código que a app não conhece"); um dia só com código tem "Código novo
   amanhã"; uma leitura com um código novo avisa logo. Tocar abre a Escala nesse dia. Mudar a escala duas
   vezes seguidas não pode deixar avisos em duplicado.
   **+ Lembrete para acordar (Início v6, 2026-11-03):** a 1.ª tecla da véspera ("Lembrete
   05:05" = report − 75 min) chama `scheduleWakeUp` (`data/reminders.js`). Na Expo Go diz,
   num aviso âmbar, que só funciona na app instalada. No dev build: pede autorização, marca a
   notificação `cp-wake` e guarda-a (`cp_wake_reminder`) para o `syncReminders` não a apagar.
   Validar: tocar a tecla numa véspera → aviso "Lembrete às 05:05" → a notificação chega à hora;
   reabrir a app (sincroniza os lembretes) e confirmar que continua marcada; sair da conta apaga-a.
   **⚠️ Uma notificação NÃO é um despertador** (em silêncio ou no modo Dormir pode não tocar — às 4h é
   o tripulante atrasado). O aviso já diz "Não substitui o despertador". **Decidido (Nuno, 2026-11-03):**
   no dev build, trocar por um ALARME a sério com o **AlarmKit (iOS 26)**, que toca em silêncio e no
   modo Foco — confirmar primeiro que há módulo Expo/config plugin que o suporte e a permissão que pede.

2. **Voo ao vivo — superfície nativa (Dynamic Island / Live Activities)**
   O motor JÁ está na app (reconcile AirLabs, `liveFdpVerdict` crew-aware, card no
   Início, aviso "sincroniza eCrew"). Falta só a Live Activity/Dynamic Island (módulo
   nativo, fora do Expo Go). Edge Function AirLabs já deployed e ativa.
   *Bússola visual*: estética de painel de aeroporto (FIDS) — "uma linha por voo,
   50 anos a apurar o que é importante" (Flighty) — a mesma direção já escolhida
   para o card Serviços (`design/fids-*.html`).

2b. **Widgets — ecrã inicial + ecrã bloqueado (WidgetKit)**
   O widget que um tripulante quer: **próximo report** — serviço, hora de report
   (local + Zulu), countdown e estado "estou legal". Dados todos já calculados na
   app (Início/motores); falta só a superfície WidgetKit (target nativo, fora do
   Expo Go). Provavelmente o melhor rácio valor/esforço da lista.

3. **Import do PDF por ficheiro**
   Upload nativo com `expo-pdf-text-extract` (extração on-device, apaga a cópia;
   RGPD-limpo — a coluna Crew nunca é extraída). **Deps já instaladas**; o parser
   (`data/pdfRoster.js`) é puro e tem 65 golden — só a extração precisa do build.
   - **Extensão a fazer com isto**: detetar **LVE (férias)** no PDF e sugerir o
     bloco como eventos `vacDays` no "Confirmar import" — o registo em bloco
     (de–até) e o saldo anual já existem na app; o parser é testável golden-first
     ANTES do build.

4. **IAP / RevenueCat (premium)**
   Subscrição freemium (compras in-app exigem build nativo). Regra trancada:
   **nunca trancar segurança FTL** atrás do paywall; bundle adaptativo por perfil
   (live/insights/lembretes universais · salário=AE · logbook=pilotos ·
   validades=universal).

5. **Cifra-em-repouso v2 (nativa)**
   A v1 em JS puro (aes-js) REPROVOU no device (utf8 corrompe emoji + AES em Hermes
   congela o guardar) → `ENCRYPT=false` definitivo com o porquê no cabeçalho de
   `data/secureStorage.js`. v2 = cifra nativa (`react-native-quick-crypto` ou MMKV
   cifrado); a sessão (v1.1) vai atrás dela. Validar SecureStore no device na mesma
   passagem.

6. **Login social (Apple + Google)** — **CÓDIGO + UI FEITOS (2026-07-10), DESATIVADO
   à espera do build**: círculos G/ nas vistas login+signup (esbatidos, "brevemente");
   `data/auth.js` tem `loginWithApple` (nativo, `signInWithIdToken`, nome guardado na
   1.ª autorização) + `loginWithGoogle` (OAuth web → `WebBrowser` → `setSession`) +
   `appleAvailable()`; pacotes instalados (expo-apple-authentication/auth-session/web-browser).
   Social entra pelo gate `onboarded` → funil de 6 perguntas.
   - **Regra App Store:** oferecendo Google, o "Sign in with Apple" é OBRIGATÓRIO no
     iOS — já respeitada (os dois vêm juntos).
   - **PKCE já no código (auditoria 2026-09-03):** `flowType:'pkce'` em `data/supabase.js` (+ `data/cryptoShim.js` p/ S256 via expo-crypto) e
     `exchangeCodeForSession(code)` em `loginWithGoogle` — o callback traz `?code=`, nunca tokens.
   - **Para LIGAR (no dia do build):** 1) `SOCIAL_ENABLED = true` no LoginScreen;
     2) Supabase → Providers → Apple (Client IDs = bundle ID; p/ testar em Expo Go
     seria `host.exp.Exponent`) e Google (Client ID/Secret do Google Cloud, redirect
     `https://<ref>.supabase.co/auth/v1/callback`); 3) URL Configuration → Redirect
     URLs += `crewpact://**`; 4) Apple Developer: capability "Sign in with Apple";
     `app.json` já tem `scheme: crewpact`.

7. **Face ID (validação)** — o Expo Go NÃO suporta Face ID (docs do expo-local-authentication):
   cai sempre no código do telemóvel. O bloqueio está implementado e testado em Expo Go só pelo
   caminho do código + escape por password (2026-09-03); o Face ID real com o texto do
   `faceIDPermission` valida-se na 1.ª sessão do dev build. Com ele (2026-12-24): ~~a cor do arranque passa à do
   Início, senão há um clarão antes da porta~~ (feito no `app.json` a 2026-12-26, por ver); e um ícone próprio para o Touch ID.
   Dois limites conhecidos, pequenos: (1) ao trancar com uma folha aberta, a folha ainda desce por cima da porta cerca de meio segundo
   (só a capa do multitarefas vai para a janela do iPhone; a porta toda também pode ir, depois de se confirmar lá que os campos da página
   "Confirma que és tu" funcionam); (2) se a app tranca ao abrir por uma notificação, perde-se o ecrã para onde ela ia: não gastar o destino
   em `goTap` (`App.js`) enquanto a app não está 'active', e chamá-lo no fim do ramo 'active' quando não tranca.

8. **Apagar conta + graça + reativação — caminho feliz no device (conta DESCARTÁVEL)** — pedido do
   user 2026-09-03 ("para outra sessão, mete na parte do dev build"). Não depende do build; fica aqui
   como fila. Servidor verificado (Edges + cron no ar, sondas 401 ok; hoje redeploy c/ erro genérico);
   o diálogo (password + APAGAR + corpo a rolar) já foi visto no device. Falta: confirmar → popup com a
   data → login → ecrã de reativação → Reativar com a escala intacta. Guião completo:
   `docs/verificacao-device.md` §2.

9. **Hotel da pernoita — pesquisa do Apple Maps** (Nuno, 2026-11-03, no "testar os estados": "no hotel não
   dá para fazer pesquisa?"). Hoje a `HotelSheet` só tem campos para escrever (nome · telefone · nota) e o
   "Hotel · mapas" procura no Maps pelo nome escrito (pode falhar). Com o dev build: escrever "Gira…" →
   hotéis perto do aeroporto da pernoita (`MKLocalSearch`/`MKLocalSearchCompleter`, centrado nas
   coordenadas da estação, filtro hotel) → tocar guarda nome + telefone + morada (+ o identificador do
   sítio, para o "Hotel · mapas" abrir EXATAMENTE esse). Módulo Expo nativo pequeno (Swift). Grátis, sem
   chave, nada passa por nós; continua guardado só no telemóvel. Escrever à mão fica como alternativa.
   **Recusado:** Google Places (pago; as regras não deixam guardar os dados no telemóvel) · OpenStreetMap
   já no Expo Go (dados pobres, sem telefone, e deitava-se fora quando isto chegasse).

10. **A família com a app — de iPhone para iPhone** (Nuno, 2026-11-14, no Perfil: "há maneira de partilhar com o iPhone,
   de iPhone para iPhone?"). **Hoje (2026-12-23):** cada voo tem o seu link de 24 horas, sem nomes de ninguém (a lista de pessoas de julho saiu), que abre no
   navegador e vai por AirDrop ou Mensagens pela folha de partilha — e a app não sabe quem o abre (por isso o anel "a seguir"
   saiu dos círculos da família no Perfil novo). **Com o dev build:** a pessoa instala a CrewPact num "modo família" e recebe
   um aviso quando o tripulante aterra (push APNs) e a chegada no ecrã bloqueado (Live Activity atualizada por push) — como
   o Flighty faz com os amigos. Aí a app passa a saber quem segue, e o círculo pode voltar a ter o anel "a seguir".
   **Precisa:** o dev build · a chave APNs na conta Apple do Nuno · o servidor a mandar o push quando o voo aterra (o relógio
   da ideia "Notificações à família", abaixo, com a quota AirLabs) · o desenho do modo família (sem escala nem limites: só
   as chegadas de quem segue) · RGPD: a pessoa da família passa a ser utilizadora (consentimento, apagar, a política).

11. **App Clip da chegada (POR INVESTIGAR — não prometer)** (Nuno, 2026-11-14, a mesma pergunta). O link da família abria
   uma parte pequena da app, sem a instalar, com a chegada ao vivo. **Confirmar na documentação da Apple ANTES de decidir:**
   o que um App Clip pode fazer (avisos temporários sem pedir autorização, e por quanto tempo; Live Activities num App Clip),
   o tamanho máximo, e se o Expo o suporta (config plugin). Só depois disso entra no plano.

> Ideias Flighty→crew que NÃO precisavam de dev build (partilha com a família ·
> "Ano de voo" partilhável · inbound do avião) saíram desta lista — feitas já
> (2026-07-03). Descartado e registado: Shared with You · Friends' Flights ·
> milhas (não encaixam em crew/local-first).

## Depois do primeiro build — checklist de validação

- [ ] Lembretes: toggle liga + notificação chega
- [ ] Tocar em cada notificação leva ao sítio dela (o mapa da app, achado 1, 2026-11-16 — `notifRoute` + `onReminderTap`): "Escala
      alterada" → a revisão na Escala · "Sincroniza a escala" → a Escala · "Validade a expirar" → as Validades · "Próximo serviço" e o
      lembrete para acordar → o Início. Com a app aberta, em segundo plano e FECHADA (e trancada: vai depois de desbloquear)
- [ ] O ícone novo (2026-12-26): de dia, de noite e tingido no ecrã principal, na procura e nas Definições; a cauda nunca cortada onde não deve
- [ ] O ecrã de abertura, de dia e de noite: o ícone ao centro na cor do Início, sem clarão ao passar para a porta ou para o Início, e o relógio
      do iPhone sempre legível
- [ ] Android, quando houver: o ícone em círculo e em quadrado, a versão de uma só cor, e o desenho pequeno das notificações (ainda não existe;
      a cor delas no `app.json`, `#F5402C`, é a antiga)
- [ ] PDF: importar um roster real por ficheiro (e conferir a sugestão LVE quando feita)
- [ ] Dynamic Island: voo ao vivo aparece/atualiza
- [ ] Widget "próximo report": dados certos + atualiza à meia-noite/alteração de escala
- [ ] Cifra v2: gravar/ler com emoji na escala + tempos de arranque aceitáveis
- [ ] IAP sandbox: comprar/restaurar em conta de teste
- [ ] Login social: Sign in with Apple + Google entram e criam sessão Supabase
- [ ] VoiceOver em PORTUGUÊS na app toda (2026-11-11: na Expo Go lia com a voz inglesa; o `app.json` passou a declarar
      `CFBundleDevelopmentRegion` pt-PT + `CFBundleLocalizations` — confirmar em todos os ecrãs, e em inglês com a app em inglês)

## Ideias guardadas para mais tarde (também não é dev build)

- **Mapa na página da família** (`web/chegada`) — a evolução natural do live-share, ao
  estilo Flighty: posição do avião + rota num mapa. Custa o que o resto não custa:
  biblioteca de mapas + tiles externos (a página deixa de ser um ficheiro auto-contido)
  e mais 1 chamada AirLabs por minuto por página aberta (posição — quota). O countdown
  "aterra em ~N min" + barra de progresso (FEITOS 2026-07-03) dão ~80% do valor por ~0%
  do custo — o mapa só se a partilha ganhar tração.
- **Meteo — DECISÃO REVERTIDA no próprio dia (user: "vai buscar da europa uma API de
  borla, tu escolhes")**: escolhida a **MET Norway** (api.met.no locationforecast 2.0 —
  europeia, grátis INCL. comercial sob CC-BY 4.0, sem key; obrigações: atribuição
  visível na UI + User-Agent identificado, ambos tratados). **Canalização FEITA**:
  Edge flight-status modo `{wx, lat, lon}` (coords do airports.js; série trimada 48 h;
  cache `wx_cache` TTL 45 min — supabase/wx-cache.sql) + `data/weather.js` (digest PURO
  `wxDigest` + `wxSymbol`, golden `test:wx` 17). **UI FEITA (2026-07-10)**: selo no
  fantasma (folga/pernoita/férias) + chips úteis (véspera/pernoita "amanhã cedo X°") +
  **a meteo na VOZ** (bilhete manuscrito: frases de decisão casaco/trânsito quando amanhã
  há serviço, vento/calor/chuva de hoje — mockup `design/meteo-voz.html`, golden test:voice 22;
  cenografia dinâmica RECUSADA — ilustração decorativa viola a pele). NÃO metar/taf
  (duplica o briefing). Ground stops mantêm-se FORA (US-only grátis; ATFM europeu
  inacessível — o Airport Intelligence mostra o sintoma).
- **Notificações à família ("aterrou ✓")** — NÃO é dev build (a família não tem app;
  seria sempre servidor): web push é grátis mas no iPhone exige adicionar a página ao
  ecrã inicial (fricção); WhatsApp automático = API paga; a variante realista é EMAIL
  via o Resend já existente + um relógio no servidor (pg_cron a vigiar voos — come
  quota AirLabs). Adiado por custo/fricção; a página que atualiza sozinha e fixa o
  "Aterrou ✓" cobre o grosso. (A camada 1 — links permanentes — FICOU FEITA 2026-07-03.)

## Fora desta lista (não é dev build)

- **Dashboard do user (Supabase)**: desligar "Secure email change" + template
  `{{ .Token }}`; deploy `delete-account` (feito) + `reactivate-account` +
  `cron-purge-deletions.sql` — ver `docs/eas-backend-plan.md`.
- **Validades — formulário manual**: parado à espera de o user rever documentos
  reais (estrutura dos campos, nunca valores).
- **Dia Android**: QA visual + Live Update (equivalente Android do Dynamic Island).

## Privacidade na App Store (2026-11-04)
- Na ficha de privacidade da App Store Connect, declarar os dados **ligados à conta**: e-mail, nome e a **escala de
  trabalho** (serviços sincronizados na tabela `duties` da Supabase, para cópia de segurança e mudança de telemóvel).
  A app NÃO pode dizer "nada sai do telemóvel": o calendário é lido no telemóvel e os cálculos são feitos lá, mas a
  escala guarda-se na conta. Os hotéis ficam só no telemóvel (armazenamento local).
