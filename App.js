import React, { useState, useEffect, useRef, useContext, useCallback, useMemo } from 'react';
import { View, ActivityIndicator, Text, TextInput, TouchableOpacity, StyleSheet, AppState, Animated, Alert } from 'react-native';

// Acessibilidade: respeita a definição "Texto grande" do sistema, mas limita a
// ampliação a 1.4× — chega para melhorar a leitura sem partir os layouts de
// altura fixa (inputs, badges, cartões).
Text.defaultProps = Text.defaultProps || {};
Text.defaultProps.maxFontSizeMultiplier = 1.4;
TextInput.defaultProps = TextInput.defaultProps || {};
TextInput.defaultProps.maxFontSizeMultiplier = 1.4;
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import useDark from './hooks/useDark';
import useItemSync from './hooks/useItemSync';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from './data/secureStorage';   // wrapper de cifra-em-repouso (flag OFF por agora = passthrough)
import NetInfo from '@react-native-community/netinfo';
import { useFonts } from 'expo-font';
// Pele nova (2026): Barlow Condensed (display/números) + Hanken Grotesk (corpo) + Caveat (voz).
// Inter + Space Grotesk EXTINTOS (2026-07-10, tema antigo morto) — menos arranque/memória.
import { BarlowCondensed_500Medium, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed';
import { HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, HankenGrotesk_800ExtraBold } from '@expo-google-fonts/hanken-grotesk';
import { Caveat_600SemiBold } from '@expo-google-fonts/caveat';   // a VOZ manuscrita (o bilhete pessoal do Início — escolha final do user)
import { getLocales } from 'expo-localization';
import { PELE, PELE_DAY, PELE_DARK } from './data/constants';
import { AppContext, isoDay } from './data/appContext';
import { t } from './data/i18n';
import { supabase, savedSession } from './data/supabase';
import { startSession, soon, NET_WAIT_MS } from './data/openSession';
import { hasNoRestore } from './data/noRestore';
import { mapUser, updateProfile, isNetworkError, endSession } from './data/auth';
import { fetchProfile, fetchAirlines, fetchBases, fetchCountries } from './data/db';
import { getAeForProfile, aeStatus as aeStatusFor } from './ae';
import { capabilitiesFor, resolvePostFlight, resolveVacationDays } from './data/capabilities';
import { migrateCrew, resolveCrew, migrateCompany, resolveCompany, migrateBase, resolveBase, coveredBy, startsAfter } from './data/crewHistory';
import { fetchDuties, upsertDuty, deleteDuty } from './data/duties';
import { getDutiesInRange, getNonFlightInRange } from './data/calendar';
import { buildIncoming } from './data/rosterImport';
import { detectWindow, diffUpcoming } from './data/rosterDiff';
import { dutyToFtlDay, dayFtlFromDuties, reconcileDayLog } from './ftl';
import { freshUnknown, mergeUnknown, unknownAhead, unknownByDay } from './ftl/unknownCodes';
import { countersToEvents } from './data/aeEvents';
import { syncReminders, notifyRosterChange, notifyNewCodes, notifyLiveSync, cancelAllReminders, requestRemindersPermission, remindersUnavailableReason, clearWakeUp, validateWakeUp, onReminderTap } from './data/reminders';
import { notifRoute } from './data/notifications';
import { purgeDeletedAccounts, clearDeletionMark } from './data/accountPurge';
import { clearFamilyNames } from './data/arrivalShares';
import { loadRemoteCodes } from './data/remoteCodes';
import { legZulu } from './data/zulu';
import { storedMatchesReal } from './data/flightStatus';
import { hotelSetCurrent, hotelUpdateAt, hotelAddAsCurrent, hotelMakeCurrent, hotelRemoveAt } from './data/hotels';
import { lawfulValidities } from './data/validities';

// Nenhuma mudança da escala por rever (o ponto de partida, e o que fica quando alguém sai da conta).
const NO_CHANGES = { changed: [], conflict: [], added: [], removed: [], counts: { changed: 0, conflict: 0, added: 0, removed: 0, total: 0 } };

// ── Caixa-negra de crashes (setup sem adb): um erro FATAL de JS fica gravado ANTES de a app
// morrer e é mostrado num Alert na reabertura seguinte (efeito no App). Sem isto, "a app vai
// abaixo" no device não diz porquê. Não altera o comportamento: repassa ao handler original.
try {
  const prevFatalHandler = global.ErrorUtils && global.ErrorUtils.getGlobalHandler && global.ErrorUtils.getGlobalHandler();
  if (global.ErrorUtils && global.ErrorUtils.setGlobalHandler) {
    global.ErrorUtils.setGlobalHandler((e, isFatal) => {
      try {
        const msg = `${isFatal ? 'FATAL' : 'não-fatal'} · ${(e && (e.message || String(e))) || '?'}\n${String((e && e.stack) || '').split('\n').slice(1, 7).join('\n')}`;
        AsyncStorage.setItem('cp_lasterror', msg).catch(() => {});
      } catch { /* nunca piorar um crash */ }
      if (prevFatalHandler) prevFatalHandler(e, isFatal);
    });
  }
} catch { /* ambiente sem ErrorUtils */ }

import LoginScreen        from './screens/LoginScreen';
import FirstRunScreen     from './screens/FirstRunScreen';
import { sameAccount }    from './data/firstRun';
import { readClaims }     from './data/changesBoard';
import LockScreen         from './screens/LockScreen';
import ReactivateScreen   from './screens/ReactivateScreen';
import HomeScreen         from './screens/HomeScreen';
import EscalaScreen       from './screens/EscalaScreen';
import BibliotecaScreen   from './screens/BibliotecaScreen';   // a lei e o acordo, por assunto (2026-12-24)
import StatsScreen        from './screens/StatsScreen';
import SettingsScreen     from './screens/SettingsScreen';
import PerfilPaginaScreen from './screens/PerfilPaginaScreen';
import TrabalhoScreen from './screens/TrabalhoScreen';
import FamiliaScreen      from './screens/FamiliaScreen';
import CompanhiaScreen    from './screens/CompanhiaScreen';
import ValidadesScreen    from './screens/ValidadesScreen';
import HoteisScreen       from './screens/HoteisScreen';
import RelatoriosScreen   from './screens/RelatoriosScreen';
import DisrupcaoScreen    from './screens/DisrupcaoScreen';
import EstabilidadeScreen from './screens/EstabilidadeScreen';
import TabBar             from './components/TabBar';   // a navegação: barra convencional polida (padrão "melhores apps")
import OfflineBanner      from './components/OfflineBanner';
import Toast              from './components/Toast';
import FaceOffer          from './components/FaceOffer';
import { hasBiometrics }  from './data/biometrics';
import { asking }         from './data/ownPrompt';
import { doorOf, hides, mustLock } from './data/lockDoor';
import SimulationSheet    from './components/SimulationSheet';

// Segura o splash nativo no arranque e esconde-o assim que a app está pronta
// (sem animação — o splash estático nativo cobre a janela de auth + hidratação).
// Chamado uma vez, no load do módulo.
SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab   = createBottomTabNavigator();
// A navegação vista de fora dos ecrãs: tocar numa notificação leva ao sítio dela (o mapa da app, achado 1, 2026-11-16).
const navRef = createNavigationContainerRef();
const Stack = createStackNavigator();

// AppContext / isoDay vivem em data/appContext (módulo-folha) para QUEBRAR o
// ciclo de require App ↔ screens (que enchia os logs de WARN). São importados
// acima (uso interno) e reexportados aqui para compatibilidade.
export { AppContext, isoDay };

// Lê a preferência de bloqueio POR-UTILIZADOR (`cp_lock_<uid>`). Se não houver chave per-uid mas
// existir o global LEGADO (`cp_lock`, de builds antigos onde a preferência era única no device),
// CONSOME-o uma só vez: semeia a chave per-uid do utilizador atual E apaga o global — assim só a 1.ª
// conta após o upgrade (o dono do device) o herda; nenhuma conta seguinte o vê (senão o global, que
// nunca é reescrito, re-semeava o bloqueio em TODAS as contas novas — herança que isto vem eliminar).
// A leitura da preferência pode lançar (storage nativo indisponível) → deixa PROPAGAR para o chamador
// decidir (no restauro: fail-closed/tranca; no login fresco: manter estado). A migração é best-effort.
async function loadLockPref(uid) {
  const per = await AsyncStorage.getItem(`cp_lock_${uid}`);
  if (per != null) return per === '1';
  const legacy = await AsyncStorage.getItem('cp_lock');
  if (legacy == null) return false;
  const enabled = legacy === '1';
  try { await AsyncStorage.setItem(`cp_lock_${uid}`, enabled ? '1' : '0'); await AsyncStorage.removeItem('cp_lock'); } catch { /* migração best-effort */ }
  return enabled;
}

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home"      component={HomeScreen} />
      {/* as Validades vindas do Início empilham-se aqui (o ‹ volta ao Início — F1 de design/abrir-dia.html, 2026-11-16) */}
      <Stack.Screen name="Validades" component={ValidadesScreen} />
      {/* a prova do RDP e da SNC, a partir do aviso do Início e do dia na Escala (o ‹ volta a onde se estava — 2026-12-23) */}
      <Stack.Screen name="Disrupcao" component={DisrupcaoScreen} />
    </Stack.Navigator>
  );
}

// Escala — Lista (duties) ⇄ Mês (calendário) num só ecrã + a calculadora para
// registar/editar um dia a partir do calendário.
function EscalaStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="EscalaMain" component={EscalaScreen} />
      <Stack.Screen name="Disrupcao" component={DisrupcaoScreen} />
    </Stack.Navigator>
  );
}

// A antiga aba INFO/FTL virou o cartão "Biblioteca" DENTRO do Perfil (decisão do user
// 2026-07-09): a referência (lei FTL + AE + fontes oficiais) é consulta, não operação —
// mora no Perfil como as Validades. As rotas vivem na PerfilStack.

// A navegação é o MENU de peças soltas (components/TabBar.js, 2026-12-23): as quatro abas numa cápsula e o círculo da ação do sítio.
// O nome de cada página no menu e a sua ação vivem em data/menuDock.js; uma rota nova sem nome lá faz falhar o test:menu.

// Perfil (ABA desde 2026-07-09) — definições + sub-ecrãs próprios: Validades, Hotéis,
// e a BIBLIOTECA (a antiga aba INFO: lei FTL + AE explicados + fontes, com a procura).
function PerfilStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PerfilMain" component={SettingsScreen} />
      <Stack.Screen name="PerfilPagina" component={PerfilPaginaScreen} />
      <Stack.Screen name="PerfilTrabalho" component={TrabalhoScreen} />
      <Stack.Screen name="Companhia" component={CompanhiaScreen} />
      <Stack.Screen name="Familia" component={FamiliaScreen} />
      <Stack.Screen name="Validades"  component={ValidadesScreen} />
      <Stack.Screen name="Hoteis"     component={HoteisScreen} />
      <Stack.Screen name="Relatorios" component={RelatoriosScreen} />
      <Stack.Screen name="Disrupcao" component={DisrupcaoScreen} />
      <Stack.Screen name="Estabilidade" component={EstabilidadeScreen} />
      <Stack.Screen name="Biblioteca" component={BibliotecaScreen} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={props => <TabBar {...props} />}>
      {/* Ordem do user (2026-07-09): Início · Escala · ＋ · Números · Perfil */}
      <Tab.Screen name="Início"       component={HomeStack} />
      <Tab.Screen name="Escala"       component={EscalaStack} />
      <Tab.Screen name="Estatísticas" component={StatsScreen} />
      <Tab.Screen name="Perfil"       component={PerfilStack} />
    </Tab.Navigator>
  );
}

// Root: o Perfil voltou a ser ABA (decisão do user 2026-07-09) — os cabeçalhos das
// páginas ficaram SEM avatar e SEM sino (o sino vive no header do Perfil).
function RootNav() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={MainTabs} />
    </Stack.Navigator>
  );
}

// A SIMULAÇÃO (global, fora das abas) — S1 de design/simulacao-3.html (2026-11-15): uma folha só, o cartão do dia constrói-se
// enquanto se escreve e o resultado fica por baixo dos campos (components/SimulationSheet.js). Nada é guardado; fechar desmonta tudo
// (a próxima começa limpa).
function SimulationFlow({ visible, onClose }) {
  if (!visible) return null;
  return <SimulationSheet visible onClose={onClose} />;
}

export default function App() {
  // Auth state — null = not logged in
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  // Fonte Inter (1:1 com o mockup, igual em iOS+Android). Carrega os pesos que o
  // design usa; aplica-se por ecrã via PELE_FONT (fontFamily).
  const [fontsLoaded, fontError] = useFonts({
    BarlowCondensed_500Medium, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold,
    HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, HankenGrotesk_800ExtraBold,
    Caveat_600SemiBold });
  const fontsReady = fontsLoaded || !!fontError; // erro a carregar → arranca na mesma (fonte do sistema)
  const hydrated = useRef(false);

  // Profile filled during onboarding (pre-populated from user object if available)
  const [profile, setProfile] = useState({ company: null }); // FTL/cabine: só o operador (crewType fixo 'cabin')
  const [aeExtras, setAeExtras] = useState({});              // LEGADO: contadores antigos — migram p/ eventos no arranque e ficam vazios
  const [aeEvents, setAeEvents] = useState([]);              // Extras do mês como EVENTOS DATADOS [{id, date, type}] — a fonte única
  const [hotels, setHotels] = useState({});                  // Hotéis de pernoita POR ESTAÇÃO { IATA: {name, phone?, note?} } — na conta (useItemSync)
  // Multi-hotel (3 níveis): o ATUAL no topo, os outros em `others[]` (data/hotels.js).
  // saveHotel preserva os outros (o antigo substituía o registo inteiro e apagava-os).
  const saveHotel = (station, h) => setHotels((prev) => { const k = String(station).toUpperCase(); return { ...prev, [k]: hotelSetCurrent(prev[k], h) }; });
  const saveHotelAt = (station, idx, h) => setHotels((prev) => { const k = String(station).toUpperCase(); return prev[k] ? { ...prev, [k]: hotelUpdateAt(prev[k], idx, h) } : prev; });
  const addHotelAlt = (station, h) => setHotels((prev) => { const k = String(station).toUpperCase(); return { ...prev, [k]: hotelAddAsCurrent(prev[k], h) }; });
  const makeHotelCurrent = (station, idx) => setHotels((prev) => { const k = String(station).toUpperCase(); return prev[k] ? { ...prev, [k]: hotelMakeCurrent(prev[k], idx) } : prev; });
  const removeHotelAt = (station, idx) => setHotels((prev) => { const k = String(station).toUpperCase(); const r = hotelRemoveAt(prev[k], idx); const n = { ...prev }; if (r) n[k] = r; else delete n[k]; return n; });
  const restoreHotels = (station, reg) => setHotels((prev) => ({ ...prev, [String(station).toUpperCase()]: reg }));   // "Desfazer": o registo inteiro do aeroporto
  const removeHotel = (station) => setHotels((prev) => { const n = { ...prev }; delete n[String(station).toUpperCase()]; return n; });
  // ARQUIVO de alterações de escala (disrupção SNC/RDP): cada alteração CONFIRMADA no import
  // fica com antes→depois + carimbo de DETEÇÃO — a testemunha com memória (o eCrew reescreve
  // a história; a prova só existe se alguém guardar as versões). Na conta desde 2026-12-24 (useItemSync), cap 400 entradas.
  const [rosterLog, setRosterLog] = useState([]);
  const addRosterLog = (list) => setRosterLog((prev) => [...prev, ...(list || [])].slice(-400));
  // OS CÓDIGOS QUE A APP NÃO CONHECE, por dia (o mapa da app, 2026-11-16).
  // O dia mostra-os na Escala como "código novo" e o Início diz o limite desse dia incerto (unknownLegal).
  const [rosterReadAt, setRosterReadAt] = useState(null);   // a última vez que a app leu a escala NESTE telemóvel (ms) — o aviso do calendário perdido diz a data
  const [rosterUnknown, setRosterUnknown] = useState({});
  // 2026-12-24: guardam-se em CADA leitura, sem esperar por "Rever": não mexem nos serviços, e até lá o dia parecia uma folga. De hoje em
  // diante a escala manda; nos dias que já passaram só se acrescenta (ftl/unknownCodes.js · mergeUnknown).
  const saveRosterUnknown = (win, list) => setRosterUnknown((prev) => mergeUnknown(prev, list, { ...win, today: isoDay() }));
  const rosterUnknownRef = useRef(rosterUnknown);
  rosterUnknownRef.current = rosterUnknown;
  // O que o tripulante respondeu em cada mudança (as duas perguntas, a prova feita, o que não se aplica): data/changesBoard.js. Na conta.
  const [claims, setClaims] = useState({});
  const addAeEvents = (list) => setAeEvents((prev) => [
    ...prev,
    ...(list || []).filter((e) => e && e.type && e.date).map((e, i) => ({ id: e.id || `ev${Date.now().toString(36)}${prev.length + i}`, date: e.date, type: e.type })),
  ]);
  const removeAeEvent = (id) => setAeEvents((prev) => prev.filter((e) => e.id !== id));
  const [validities, setValidities] = useState([]);          // Validades & docs (premium v1) — na conta: [{ id, type, expiry, note }]
  const [remindersOn, setRemindersOn] = useState(false);     // Lembretes locais (premium · #3) — opt-in (precisa permissão + dev build)
  const [calendarId, setCalendarId] = useState(null);        // calendário do telemóvel ESCOLHIDO (id); null = não ligado. Lemos SÓ este.
  const [calendarName, setCalendarName] = useState(null);    // nome do calendário escolhido — só para o selo "Calendário · <nome>"
  const [splashHidden, setSplashHidden] = useState(false);   // splash nativo já escondido (controla a StatusBar)
  const [onboarded, setOnboarded] = useState(false);
  // (signupMode MORREU 2026-07-09: o criar-conta é uma vista do LoginScreen — conta primeiro.)

  const [lang, setLang]                 = useState(() => { const c = getLocales?.()[0]?.languageCode?.toLowerCase(); return c === 'pt' ? 'pt' : 'en'; });   // device: PT→PT, resto→EN
  // para a leitura do calendário, que corre fora do desenho: só avisa com os lembretes ligados, e na língua de agora
  const remindersOnRef = useRef(remindersOn), langRef = useRef(lang);
  remindersOnRef.current = remindersOn; langRef.current = lang;
  // (theme/setTheme EXTINTOS 2026-07-10 — a pele é paper + noturno POR-ESTADO da LI;
  //  o toggle do Perfil saiu; cp_theme deixa de se ler/gravar.)
  const [readNotifIds, setReadNotifIds] = useState(new Set());
  const [dayLog, setDayLog]             = useState({}); // cálculos FTL por dia: { 'YYYY-MM-DD': { psv, rest } }
  const [loadedUserId, setLoadedUserId] = useState(null); // uid cujo perfil já foi resolvido (gate de loading)
  const [airlines, setAirlines]         = useState([]);   // catálogo de companhias (tabela `airlines`)
  const [bases, setBases]               = useState([]);   // catálogo de bases (tabela `bases`, por companhia)
  const [countries, setCountries]       = useState([]);   // catálogo de países (tabela `countries`) — grupos do picker

  // Bloqueio biometria/PIN — preferência do dispositivo (opt-in, desligado por
  // omissão). `lockEnabled` = funcionalidade ativa; `locked` = app trancada agora.
  const [lockEnabled, setLockEnabled]   = useState(false);
  const [locked, setLocked]             = useState(false);
  const [bioAvailable, setBioAvailable] = useState(null);   // device tem biometria/código configurado?
  const [lockOffered, setLockOffered]   = useState(null);   // já ofereci o Face ID a este user? (por-uid)
  // A PRIMEIRA VEZ (2026-12-23): fica no seu ecrã até acabar, mesmo com o perfil já gravado; e o Face ID só se pergunta na abertura
  // seguinte (design/primeira-vez.html). Vive em memória: fechar a app acaba com ela.
  const firstRunToday = useRef(false);
  const [obscured, setObscured]         = useState(false);  // app em 2.º plano → tapa o conteúdo (app switcher)
  const [opening, setOpening]           = useState(false);  // desbloqueou: a capa sai quando a app por baixo estiver pronta
  const lockHydrated = useRef(false);
  const bgAt = useRef(null); // timestamp de ida a segundo plano (para o timeout de re-bloqueio)

  // Estado de ligação (NetInfo): controla o banner offline e dispara o flush da
  // outbox na transição offline→online. Otimista por omissão (começa online).
  const [online, setOnline] = useState(true);
  // TROCAR DE TELEMÓVEL SEM PERDER NADA (2026-12-24, docs/plano-troca-telemovel.md): estas cinco listas também vivem na conta. Os dias de
  // doença não: ficam só aqui (data/itemsSync.js).
  const [itemsUid, setItemsUid] = useState(null);   // a conta cujas listas já foram lidas deste telemóvel
  useItemSync({ uid: user?.id || null, readyUid: itemsUid, online,
    state: { rosterlog: rosterLog, claim: claims, validity: validities, hotel: hotels, ae_event: aeEvents },
    set: { rosterlog: setRosterLog, claim: setClaims, validity: setValidities, hotel: setHotels, ae_event: setAeEvents } });
  const onlineRef = useRef(true);

  // Duties (registo bruto da escala) — offline-first com sync Supabase. Mapa por
  // dia: { 'YYYY-MM-DD': { report_time, block_off, block_on, sectors, flight_minutes,
  // updated_at, dirty, deleted } }. `dirty`/`deleted` = pendente de envio.
  const [duties, setDuties]   = useState({});
  const dutiesHydrated        = useRef(false);
  const dutiesSyncing         = useRef(false);
  const dutiesRef             = useRef({});
  useEffect(() => { dutiesRef.current = duties; }, [duties]);
  // Fase 4 — Alterações de escala detetadas (calendário vs guardado). { changed, added, counts }.
  const [rosterChanges, setRosterChanges] = useState(NO_CHANGES);
  // Voo ao vivo — registo ATRASADO face às horas reais. Advisory; a app NUNCA escreve as horas
  // na duty (a fonte é a escala oficial, sincronizada pelo calendário). Mapa por dia:
  // { 'YYYY-MM-DD': { flightNo, realArrZ, schedArrZ, at } }. Persistido (sobrevive ao fecho);
  // limpo quando o on-block guardado apanha o real (sincronizaste). Só sinaliza (pontinho+notif).
  const [liveSync, setLiveSync] = useState({});
  const liveSyncHydrated = useRef(false);
  const lastLiveSyncDates = useRef(null);   // datas já notificadas (dedupe; semeado no load p/ não re-notificar ao arrancar)

  // ── Registo FTL por dia ──
  // dayLog: { 'YYYY-MM-DD': { psv, rest, … } }. As calculadoras registam num dia
  // (a data selecionada no calendário ou, por omissão, hoje).
  const updateDayLog = (date, key, val) =>
    setDayLog(prev => {
      const day = prev[date] || {};
      return { ...prev, [date]: { ...day, [key]: typeof val === 'function' ? val(day[key]) : val } };
    });
  const removeDayLog = (date, key) =>
    setDayLog(prev => {
      if (!prev[date]) return prev;
      const day = { ...prev[date] };
      delete day[key];
      const next = { ...prev };
      if (Object.keys(day).length) next[date] = day; else delete next[date];
      return next;
    });
  // Compat: o cartão do Início e as calculadoras ainda falam em "ftlSnap" = hoje.
  // (Fases seguintes ligam estes consumidores diretamente ao dia selecionado.)
  const ftlSnap = dayLog[isoDay()] || {};
  const updateFtlSnap = (key, val) => updateDayLog(isoDay(), key, val);

  // Toast global de feedback de sync (duties → Supabase). { kind: 'sync'|'warn', ts }.
  const [toast, setToast] = useState(null);
  const [simulateOpen, setSimulateOpen] = useState(false);   // fluxo de simulação aberto?
  // Tocar numa notificação (data/reminders.js → notifRoute): guarda o sítio e vai lá quando a navegação existir — com a app no
  // login, trancada ou na entrada, espera; a Simulação, se estiver aberta, fecha-se para se ver o sítio.
  // RGPD art. 17.º: uma conta cujo apagamento já venceu (os 7 dias de graça) deixa de ter dados neste telemóvel (data/accountPurge.js)
  useEffect(() => { purgeDeletedAccounts(AsyncStorage); }, []);
  // os nomes da família que estavam no servidor: apagam-se uma vez por conta (data/arrivalShares.js, a pedido do Nuno a 2026-12-23)
  useEffect(() => { clearFamilyNames(user?.id); }, [user?.id]);
  // os códigos da escala que a CrewPact acrescentou no Supabase (a última cópia já; a tabela de 12 em 12 h) — data/remoteCodes.js
  useEffect(() => { loadRemoteCodes(); }, []);
  const pendingTap = useRef(null);
  const goTap = () => {
    const r = pendingTap.current;
    if (!r || !navRef.isReady()) return;
    pendingTap.current = null;
    setSimulateOpen(false);
    navRef.navigate(r.root, r.screen ? { screen: r.screen, ...(r.params ? { params: r.params } : {}), ...(r.initial === false ? { initial: false } : {}) } : undefined);
  };
  const cameByTap = useRef(false);   // veio por uma notificação: hoje não se pergunta pelo Face ID por cima do que veio ver
  useEffect(() => onReminderTap((data) => { const r = notifRoute(data); if (r) { cameByTap.current = true; pendingTap.current = r; goTap(); } }), []); // eslint-disable-line react-hooks/exhaustive-deps
  // passadas as portas (entrar, desbloquear, a entrada), a navegação aparece: vai-se então ao sítio que ficou à espera
  useEffect(() => {
    if (!pendingTap.current) return undefined;
    const id = setTimeout(goTap, 300);
    return () => clearTimeout(id);
  }, [user, onboarded, locked]); // eslint-disable-line react-hooks/exhaustive-deps
  // O modo noite N3 segue o iPhone (2026-11-17): a navegação e a barra de estado escolhem a pele do modo.
  const dark = useDark();
  // Toast de AÇÃO genérico (confirma guardar/apagar/aplicar) — exposto via contexto.
  // `action` (mockup desfazer, 2026-07-15): { label, onPress } — o toast ganha a pílula
  // "Desfazer" (5 s fixos, box-none). Sem ação, o toast continua puramente informativo.
  const notify = (title, sub, kind, action) => setToast({ kind: kind || 'ok', title, sub: sub || null, action: action || null, ts: Date.now() });

  // Caixa-negra: a sessão anterior morreu com erro fatal de JS? Mostra-o UMA vez (e limpa).
  useEffect(() => {
    AsyncStorage.getItem('cp_lasterror').then((v) => {
      if (!v) return;
      AsyncStorage.removeItem('cp_lasterror').catch(() => {});
      Alert.alert('Último crash (JS)', String(v).slice(0, 900));
    }).catch(() => {});
  }, []);

  // ── Duties (escala) ──
  // Escrita imediata em local (offline-first), marcada `dirty` para sincronizar.
  const saveDuty = (date, fields) => {
    setDuties(prev => {
      const ex = prev[date];
      return {
        ...prev,
        [date]: {
          report_time: fields.report_time || null,
          block_off: fields.block_off || null,
          block_on: fields.block_on || null,
          sectors: fields.sectors || 0,
          flight_minutes: fields.flight_minutes || 0,
          route: fields.route || null,        // rota "LIS-OPO-LIS" (per diem AE)
          kind: fields.kind || 'flight',      // tipo de atividade (voo/standby/terra…)
          nightStop: !!fields.nightStop,      // paragem nocturna (abono AE, Art. 39)
          // Alojamento na pausa do split-duty (opt-in, CS FTL.1.220 d/e): conta a pausa toda (>6h/WOCL)
          // para a extensão. Preserva-se na edição que não lhe toca (como snap/legs). Persiste em roster_meta.
          accommodation: ('accommodation' in fields) ? (fields.accommodation || false) : (ex?.accommodation ?? false),   // false | 'basic' | true (220 d/e)
          // ORIGEM imutável + SNAPSHOT (Fase 4) + LEGS (nº de voo p/ "ao vivo"): só mudam
          // se vierem nos fields (import); a edição manual NÃO lhes toca → uma importada
          // editada continua 'calendar' e mantém os números de voo.
          source: fields.source !== undefined ? fields.source : (ex?.source || 'manual'),
          snap: ('snap' in fields) ? fields.snap : (ex?.snap ?? null),
          legs: ('legs' in fields) ? fields.legs : (ex?.legs ?? null),
          // Sign-off REAL (fim de serviço, depois do debrief) — alimenta as Duty hours/210/repouso.
          signOff: ('signOff' in fields) ? (fields.signOff || null) : (ex?.signOff ?? null),
          // Casos especiais FTL (Fase 1): repouso a bordo/aumentada (205c), delayed (205g),
          // standby anterior (225) — mexem no TETO do PSV. Persistidos em roster_meta (sem migração).
          special: ('special' in fields) ? fields.special : (ex?.special ?? null),
          // PAPEL desempenhado (instr/uprank/CCLT/CTI — €/dia ou €/setor conforme a lei) e
          // FOLGA PUBLICADA trabalhada (ddo/wfly). Persistem em roster_meta.
          role: ('role' in fields) ? (fields.role || null) : (ex?.role ?? (ex?.instructor ? 'instr' : null)),
          dayOffWorked: ('dayOffWorked' in fields) ? (fields.dayOffWorked || null) : (ex?.dayOffWorked ?? null),
          // Dia de escritório OFC4/OFC8 (Anexo I.14). Persiste em roster_meta.
          officeType: ('officeType' in fields) ? (fields.officeType || null) : (ex?.officeType ?? null),
          // Formação e-learning (sem pagamento variável, Art. 43). Persiste em roster_meta.
          eLearning: ('eLearning' in fields) ? !!fields.eLearning : (ex?.eLearning ?? false),
          // 2.º+ período de serviço no MESMO dia civil (a lei conta períodos, não dias — 210).
          // Array de duties-irmãs (mesma forma da primária); persistido em roster_meta.
          extra: ('extra' in fields) ? (fields.extra && fields.extra.length ? fields.extra : null) : (ex?.extra ?? null),
          duty_date: date,
          updated_at: new Date().toISOString(),
          dirty: true,
          deleted: false,
        },
      };
    });
    // Liga ao motor FTL: deriva o registo do dia (PSV/limites/repouso) a partir da
    // duty. `src:'duty'` marca-o como derivado; registos manuais (sem src) não são tocados.
    // Um dia pode ter N períodos de serviço (a lei conta por SERVIÇO — 210): junta a primária
    // com os `extra` (efetivos: dos fields, ou os já guardados se a edição não lhes tocou).
    const primary = {
      report_time: fields.report_time, block_off: fields.block_off, block_on: fields.block_on,
      sectors: fields.sectors, flight_minutes: fields.flight_minutes, kind: fields.kind, signOff: fields.signOff, special: fields.special,
      legs: fields.legs, route: fields.route, accommodation: fields.accommodation,   // split (legs) + base/fora (rota) + alojamento (220 d/e)
      snap: ('snap' in fields) ? fields.snap : (dutiesRef.current?.[date]?.snap || null),   // a escala publicada: o plano do 205(d)
    };
    const effExtra = ('extra' in fields) ? fields.extra : (dutiesRef.current?.[date]?.extra || null);
    const entry = dayFtlFromDuties([primary, ...((effExtra && effExtra.length) ? effExtra : [])],
      { postFlightMin, isPilot, base: homeBaseAt(date), date, cabinGapMin, splitAdminMin, duties: dutiesRef.current || {} });   // pós-voo EFETIVO (user>OM>assumido) + base DESSE dia p/ 12h/10h (235) + data (fusos) + 205(c)
    setDayLog(prev => {
      if (entry) return { ...prev, [date]: entry };
      if (prev[date]?.src === 'duty') { const n = { ...prev }; delete n[date]; return n; }
      return prev;
    });
  };
  // Apagar: marca `deleted` para propagar ao servidor (o flush remove no fim).
  const removeDuty = (date) => {
    setDuties(prev => (prev[date] ? { ...prev, [date]: { ...prev[date], deleted: true, dirty: true, updated_at: new Date().toISOString() } } : prev));
    // Remove o registo FTL derivado deste dia (preserva registos manuais sem src).
    setDayLog(prev => { if (prev[date]?.src === 'duty') { const n = { ...prev }; delete n[date]; return n; } return prev; });
  };
  // Um serviço-irmão (forma de `extra`) a partir dos campos do form. `source` por-SERVIÇO
  // (manual/calendar/pdf): distingue um 2.º serviço teu (sobrevive ao import) de um do calendário.
  const svcFromFields = (f, source = 'manual') => ({
    report_time: f.report_time || null, block_off: f.block_off || null, block_on: f.block_on || null,
    sectors: f.sectors || 0, flight_minutes: f.flight_minutes || 0, route: f.route || null,
    kind: f.kind || 'flight', nightStop: !!f.nightStop, signOff: f.signOff || null,
    legs: f.legs || null, special: f.special || null, accommodation: f.accommodation || false,
    role: f.role || null, dayOffWorked: f.dayOffWorked || null, officeType: f.officeType || null, eLearning: !!f.eLearning, source,
  });
  // A primária na forma de duty-irmã (p/ recalcular o dia com dayFtlFromDuties).
  const primaryOf = (cur) => ({ report_time: cur.report_time, block_off: cur.block_off, block_on: cur.block_on, sectors: cur.sectors, flight_minutes: cur.flight_minutes, kind: cur.kind, signOff: cur.signOff, special: cur.special, legs: cur.legs, route: cur.route, accommodation: cur.accommodation, snap: cur.snap || null });
  // Recalcula o FTL do dia (primária + extra) e grava no dayLog.
  const recomputeDay = (date, cur, extra) => {
    const entry = dayFtlFromDuties([primaryOf(cur), ...(extra || [])], { postFlightMin, isPilot, base: homeBaseAt(date), date, cabinGapMin, splitAdminMin, duties: dutiesRef.current || {} });
    setDayLog(prev => (entry ? { ...prev, [date]: entry } : prev));
  };
  // Adicionar um SERVIÇO ao dia (2.º+ período) — a EASA conta por SERVIÇO, não por dia (210).
  // Empilha em `extra` SEM tocar na primária e recalcula o FTL do dia com TODOS os serviços
  // (dayFtlFromDuties). Sem primária → é o 1.º serviço (cai no saveDuty normal).
  const addDutyService = (date, fields) => {
    const cur = dutiesRef.current?.[date];
    if (!cur || cur.deleted) { saveDuty(date, fields); return; }
    const newExtra = [...(cur.extra || []), svcFromFields(fields, 'manual')];   // novo 2.º serviço À MÃO
    setDuties(prev => (prev[date] ? { ...prev, [date]: { ...prev[date], extra: newExtra, updated_at: new Date().toISOString(), dirty: true } } : prev));
    recomputeDay(date, cur, newExtra);   // soma 210, pior PSV 205, repouso entre serviços 235
  };
  // Editar o SERVIÇO extra de índice `index` (0-based no array `extra`).
  const updateDutyService = (date, index, fields) => {
    const cur = dutiesRef.current?.[date];
    if (!cur || !Array.isArray(cur.extra) || index < 0 || index >= cur.extra.length) return;
    // Editar PRESERVA a proveniência do serviço (editar um do calendário à mão NÃO o torna manual).
    const newExtra = cur.extra.map((e, i) => (i === index ? svcFromFields(fields, e?.source || 'manual') : e));
    setDuties(prev => (prev[date] ? { ...prev, [date]: { ...prev[date], extra: newExtra, updated_at: new Date().toISOString(), dirty: true } } : prev));
    recomputeDay(date, cur, newExtra);
  };
  // Apagar o SERVIÇO extra de índice `index` — só os extra (a primária apaga-se no DutyDetail).
  const removeDutyService = (date, index) => {
    const cur = dutiesRef.current?.[date];
    if (!cur || !Array.isArray(cur.extra) || index < 0 || index >= cur.extra.length) return;
    const newExtra = cur.extra.filter((_, i) => i !== index);
    setDuties(prev => (prev[date] ? { ...prev, [date]: { ...prev[date], extra: newExtra.length ? newExtra : null, updated_at: new Date().toISOString(), dirty: true } } : prev));
    recomputeDay(date, cur, newExtra);
  };

  // Empurra pendentes (dirty/deleted) para o Supabase. Best-effort: o que falhar
  // (offline) fica pendente e tenta de novo no foreground / próxima alteração.
  const flushDuties = useCallback(async (uid) => {
    if (!uid || dutiesSyncing.current) return;
    const pend = Object.entries(dutiesRef.current).filter(([, d]) => d.dirty || d.deleted);
    if (!pend.length) return;
    dutiesSyncing.current = true;
    let okN = 0, failN = 0;
    try {
      for (const [date, d] of pend) {
        if (d.deleted) {
          const err = await deleteDuty(uid, date);
          if (!err) { setDuties(prev => { const n = { ...prev }; if (n[date]?.deleted && n[date]?.updated_at === d.updated_at) delete n[date]; return n; }); okN++; }
          else { console.warn('[duties] delete falhou', date, err); failN++; }
        } else if (d.dirty) {
          const err = await upsertDuty(uid, { duty_date: date, report_time: d.report_time, block_off: d.block_off, block_on: d.block_on, sectors: d.sectors, flight_minutes: d.flight_minutes, route: d.route, kind: d.kind, nightStop: d.nightStop, source: d.source, snap: d.snap, legs: d.legs, signOff: d.signOff, special: d.special, accommodation: d.accommodation, extra: d.extra });
          // Só limpa a flag se nada mudou entretanto (evita perder edições concorrentes).
          if (!err) { setDuties(prev => (prev[date] && prev[date].updated_at === d.updated_at ? { ...prev, [date]: { ...prev[date], dirty: false } } : prev)); okN++; }
          else { console.warn('[duties] upsert falhou', date, err); failN++; }
        }
      }
    } finally { dutiesSyncing.current = false; }
    // Feedback: tudo no servidor → "Sincronizado"; algo falhou (offline) → "Guardado offline".
    if (failN > 0) setToast({ kind: 'warn', ts: Date.now() });
    else if (okN > 0) setToast({ kind: 'sync', ts: Date.now() });
  }, []);

  // When a user logs in, pre-populate profile if they already have one saved
  const handleSetUser = (u) => {
    setUser(u);
    // A MESMA conta a gravar dados (nome, e-mail, perfil) não volta a entrar: o perfil e o ecrã ficam (golden test:firstrun, 2026-12-23).
    if (sameAccount(user, u)) return;
    if (u && u.company) {
      setProfile({ company: u.company });
      setOnboarded(true);
    } else {
      setOnboarded(false);
    }
  };

  const logout = () => {
    // Limpa o estado local PRIMEIRO → vai já para o Login (mesmo offline/rede lenta).
    setUser(null);
    setOnboarded(false);
    setProfile({ company: null });
    firstRunToday.current = false;
    setLocked(false); setOpening(false); // sai do estado trancado — o próximo login começa destrancado
    setLockEnabled(false);   // e o bloqueio é desta conta: a seguinte lê o seu (loadLockPref)
    clearWakeUp();    // o lembrete para acordar (Início, véspera) é da pessoa que sai — vai com ela
    // Tira a sessão do telemóvel e avisa o servidor em segundo plano: não espera pela rede (data/openSession.js · closeSession).
    endSession();
    // Os favoritos/notificações ficam guardados por utilizador no telemóvel;
    // limpamos apenas o estado em memória (o efeito de user?.id trata disso).
  };

  // Offline-first: a sessão é persistida (persistSession: true). No arranque restaura-se a que está
  // guardada no telemóvel, sem novo login e sem ficar preso à rede (data/openSession.js): um token
  // com mais de uma hora renova-se em segundo plano. O listener reage a logout / expiração (SIGNED_OUT) e à recuperação
  // de palavra-passe. Ler também a preferência de bloqueio (cp_lock) aqui evita
  // a corrida com o gate: se há sessão restaurada e o bloqueio está ativo, trancar.
  useEffect(() => {
    (async () => {
      try {
        const net = await soon(() => NetInfo.fetch(), null, 300);
        const ms = net && net.isConnected === false ? 0 : NET_WAIT_MS;   // sem rede (o avião) não há por que esperar
        // A de quem saiu, ou deixou a recuperação da palavra-passe a meio, NUNCA se restaura (data/noRestore.js).
        const session = await startSession({ ask: () => supabase.auth.getSession(), saved: savedSession, marked: hasNoRestore, close: endSession, ms });
        if (session?.user) {
          let u = session.user;
          // Se a sessão persistida traz marca de eliminação, VALIDA no servidor (o JWT local pode
          // estar stale: reativou mas o refresh falhou → getUser traz a marca já limpa; ou o cron já
          // apagou a conta → getUser dá erro → sai limpo p/ o login, sem cair no gate de reativação).
          if (u.app_metadata?.deletion_scheduled_at) {
            // sem rede não há resposta: mantém o local (conservador: mostra a conta por apagar, revalida quando houver rede)
            const r = await soon(() => supabase.auth.getUser(), null, ms);
            if (r && r.error && !isNetworkError(r.error)) { await endSession(); u = null; }
            else if (r && r.data?.user) u = r.data.user;
          }
          if (u) {
            // Preferência de bloqueio POR-UTILIZADOR (migra-e-limpa o global legado — ver loadLockPref).
            // Lida ANTES de mostrar qualquer ecrã → sem flash de conteúdo. FAIL-CLOSED: se a leitura
            // falhar, TRANCA (não expor dados na dúvida; recuperável pelo escape do LockScreen).
            let enabled = false;
            try { enabled = await loadLockPref(u.id); } catch { enabled = true; }
            // Sessão restaurada (reabertura), não login fresco → exigir desbloqueio já.
            if (enabled) { setLockEnabled(true); setLocked(true); }
            handleSetUser(mapUser(u));
          }
        }
      } catch { /* sem sessão guardada / storage indisponível */ }
      lockHydrated.current = true;
      setAuthLoading(false);
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') return;
      // Sign-in navigation is handled directly in the login handler so we control
      // the flow; here we only react to the server refusing the session (signing out in the app never
      // goes through here — data/openSession.js · closeSession).
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setOnboarded(false);
        setLocked(false); setOpening(false);
        setLockEnabled(false); // limpa a preferência em memória → o próximo login não herda a de outra conta
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // Persistir a preferência de bloqueio POR-UTILIZADOR (só depois de hidratar, e só com sessão: no
  // logout reseta em memória mas NÃO apaga a chave guardada, p/ o próximo login a reencontrar).
  useEffect(() => {
    if (lockHydrated.current && user?.id) AsyncStorage.setItem(`cp_lock_${user.id}`, lockEnabled ? '1' : '0').catch(() => {});
  }, [lockEnabled]); // eslint-disable-line react-hooks/exhaustive-deps -- user lido do closure atual (dep [lockEnabled] de propósito, p/ não escrever na troca de conta)

  // Recarrega a preferência de bloqueio quando o UTILIZADOR muda (novo login no mesmo device) →
  // ninguém herda a de outra conta; migra do global antigo. Trancar já (sessão restaurada) é do
  // arranque — aqui NUNCA se tranca (login fresco não pede desbloqueio).
  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      try { setLockEnabled(await loadLockPref(user.id)); }
      catch { /* falha de leitura: mantém o estado; login fresco nunca tranca por causa disto */ }
    })();
  }, [user?.id]);

  // Ligar o Face ID (components/FaceOffer.js): vê se o telemóvel o tem configurado e, POR-UTILIZADOR, se já se perguntou. Só se
  // pergunta uma vez.
  useEffect(() => { hasBiometrics().then(setBioAvailable); }, []);
  useEffect(() => {
    if (!user?.id) { setLockOffered(null); return; }
    AsyncStorage.getItem(`cp_lock_offered_${user.id}`).then((v) => setLockOffered(v === '1')).catch(() => setLockOffered(false));
  }, [user?.id]);
  const markOffered = () => { setLockOffered(true); if (user?.id) AsyncStorage.setItem(`cp_lock_offered_${user.id}`, '1').catch(() => {}); };
  // Quem o ligou no Perfil já respondeu: se o desligar, a app não volta a perguntar.
  useEffect(() => { if (lockEnabled && lockOffered === false) markOffered(); }, [lockEnabled, lockOffered]); // eslint-disable-line react-hooks/exhaustive-deps

  // Segundo plano: (1) privacidade — tapa a app enquanto não está à frente, para não se ver no multitarefas (menos quando a janela do
  // iPhone foi a própria app que a abriu: o Face ID, uma autorização — data/ownPrompt.js); (2) volta a bloquear se passaram mais de
  // 5 min. As regras são as de data/lockDoor.js (golden test:lock).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setObscured(false);
        if (mustLock({ lockOn: lockEnabled, awayAt: bgAt.current, now: Date.now() })) { setLocked(true); setSimulateOpen(false); }
        bgAt.current = null;
      } else if (hides(state, asking())) {
        setObscured(true);
        if (bgAt.current == null) bgAt.current = Date.now();
      }
    });
    return () => sub.remove();
  }, [lockEnabled]);

  // Idioma: por defeito segue a língua do TELEMÓVEL (PT→PT, qualquer outra→EN) — já resolvido no
  // useState acima (síncrono, sem flash no login). Aqui só uma ESCOLHA GUARDADA do utilizador
  // (no Perfil) prevalece; sem escolha, fica o detetado do dispositivo.
  const langHydrated = useRef(false);
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('cp_lang');
        if (saved === 'pt' || saved === 'en') setLang(saved);
      } catch { /* storage indisponível — mantém o detetado no useState */ }
      langHydrated.current = true;
    })();
  }, []);
  useEffect(() => { if (langHydrated.current) AsyncStorage.setItem('cp_lang', lang).catch(() => {}); }, [lang]);

  // Catálogo de companhias (global) — carrega já no ARRANQUE, também pré-login, para
  // o wizard de criação de conta poder mostrar as companhias antes de a conta existir.
  // Cache instantânea → refresca do servidor (precisa da política RLS anon, schema §10).
  useEffect(() => {
    AsyncStorage.getItem('cp_airlines').then((al) => { if (al) setAirlines(JSON.parse(al)); }).catch(() => {});
    fetchAirlines().then((fresh) => {
      if (fresh.length) { setAirlines(fresh); AsyncStorage.setItem('cp_airlines', JSON.stringify(fresh)).catch(() => {}); }
    });
  }, []);

  // Catálogo de BASES + PAÍSES (global) — carrega já no ARRANQUE, também pré-login, para o
  // wizard de criação de conta mostrar o picker de base agrupado por país. Cache instantânea
  // → refresca do servidor. Degrada com elegância ([] se as tabelas ainda não existirem).
  useEffect(() => {
    AsyncStorage.getItem('cp_bases').then((b) => { if (b) setBases(JSON.parse(b)); }).catch(() => {});
    AsyncStorage.getItem('cp_countries').then((c) => { if (c) setCountries(JSON.parse(c)); }).catch(() => {});
    fetchBases().then((fresh) => { if (fresh.length) { setBases(fresh); AsyncStorage.setItem('cp_bases', JSON.stringify(fresh)).catch(() => {}); } });
    fetchCountries().then((fresh) => { if (fresh.length) { setCountries(fresh); AsyncStorage.setItem('cp_countries', JSON.stringify(fresh)).catch(() => {}); } });
  }, []);

  // Favoritos / notificações lidas são guardados POR UTILIZADOR no telemóvel.
  // Carregam quando o utilizador entra; ficam gravados para esse utilizador.
  useEffect(() => {
    hydrated.current = false;
    setItemsUid(null);   // antes de ler: as listas ainda podem ser de quem saiu
    if (!user?.id) { setReadNotifIds(new Set()); setDayLog({}); setValidities([]); setRemindersOn(false); setCalendarId(null); setCalendarName(null); setRosterChanges(NO_CHANGES); cancelAllReminders(); setLoadedUserId(null); return; }
    let cancelled = false;
    (async () => {
      try {
        // entrou com uma conta viva (sem apagamento agendado): uma marca antiga de apagamento deste utilizador já não vale — reativou-a
        // (talvez noutro telemóvel); sem isto, passados os 7 dias apagava-se aqui uma conta que existe (data/accountPurge.js)
        if (!user.deletionAt) clearDeletionMark(AsyncStorage, user.id);
        const [r, dl, fs, pf, al, ax, vd, rm, ci, cn, ev, ht, rlg, runk, clm] = await Promise.all([
          AsyncStorage.getItem(`cp_read_${user.id}`),
          AsyncStorage.getItem(`cp_daylog_${user.id}`),
          AsyncStorage.getItem(`cp_ftlsnap_${user.id}`),
          AsyncStorage.getItem(`cp_profile_${user.id}`),
          AsyncStorage.getItem('cp_airlines'),
          AsyncStorage.getItem(`cp_ae_extras_${user.id}`),
          AsyncStorage.getItem(`cp_validities_${user.id}`),
          AsyncStorage.getItem(`cp_reminders_${user.id}`),
          AsyncStorage.getItem(`cp_calendar_id_${user.id}`),
          AsyncStorage.getItem(`cp_calendar_name_${user.id}`),
          AsyncStorage.getItem(`cp_ae_events_${user.id}`),
          AsyncStorage.getItem(`cp_hotels_${user.id}`),
          AsyncStorage.getItem(`cp_rosterlog_${user.id}`),
          AsyncStorage.getItem(`cp_rosterunknown_${user.id}`),
          AsyncStorage.getItem(`cp_claims_${user.id}`),
        ]);
        const rra = await AsyncStorage.getItem(`cp_roster_read_${user.id}`).catch(() => null);
        if (cancelled) return;
        setRosterReadAt(Number(rra) || null);
        setCalendarId(ci || null);   // calendário do telemóvel escolhido (id) ou null = não ligado
        setCalendarName(cn || null); // nome do calendário (para o selo "Calendário · <nome>")
        setReadNotifIds(r ? new Set(JSON.parse(r)) : new Set());
        // Extras do mês = EVENTOS DATADOS. Os CONTADORES antigos (cp_ae_extras) migram UMA
        // vez para eventos só-mês ("dia não registado") e o balde antigo esvazia-se —
        // um só modelo, tudo editável (nada fica "só leitura").
        try {
          let events = [];
          try { events = ev ? (JSON.parse(ev) || []) : []; } catch { events = []; }
          let counters = {};
          try { counters = ax ? (JSON.parse(ax) || {}) : {}; } catch { counters = {}; }
          if (Object.keys(counters).length) {
            events = [...countersToEvents(counters), ...events];
            setAeExtras({});   // migrado → esvazia (o efeito de persistência grava o vazio)
          } else {
            setAeExtras({});
          }
          setAeEvents(events);
        } catch { setAeEvents([]); setAeExtras({}); }
        try { setHotels(ht ? (JSON.parse(ht) || {}) : {}); } catch { setHotels({}); }   // hotéis de pernoita
        try { setRosterLog(rlg ? (JSON.parse(rlg) || []) : []); } catch { setRosterLog([]); }  // arquivo de alterações (disrupção)
        setClaims(readClaims(clm));
        try { setRosterUnknown(runk ? (JSON.parse(runk) || {}) : {}); } catch { setRosterUnknown({}); }  // os códigos que a app não conhece
        try { setValidities(vd ? (JSON.parse(vd) || []) : []); } catch { setValidities([]); }  // validades & docs
        setItemsUid(user.id);   // as cinco listas de cima já são desta conta: pode juntar-se com o que ela tem
        setRemindersOn(rm === '1');                                                          // lembretes opt-in
        // Catálogo de companhias (global): cache instantânea → refresca do servidor.
        if (al) setAirlines(JSON.parse(al));
        fetchAirlines().then(fresh => {
          if (!cancelled && fresh.length) { setAirlines(fresh); AsyncStorage.setItem('cp_airlines', JSON.stringify(fresh)).catch(() => {}); }
        });
        if (dl) {
          setDayLog(JSON.parse(dl));
        } else if (fs) {
          // Migração one-time: o snapshot único antigo passa para o dia de hoje.
          const old = JSON.parse(fs);
          setDayLog(old && Object.keys(old).length ? { [isoDay()]: old } : {});
        } else {
          setDayLog({});
        }
        // Perfil: tabela `profiles` (servidor) → cache local → metadata do Auth.
        const localProfile = pf ? JSON.parse(pf) : null;
        // Com a companhia já guardada neste telemóvel (ou na conta), não se fica preso a uma rede má: abre-se com o que há.
        const known = !!((localProfile && localProfile.company) || user.company);
        let resolved = known ? await soon(() => fetchProfile(user.id), null, onlineRef.current ? NET_WAIT_MS : 0) : await fetchProfile(user.id);
        if (cancelled) return;
        if (!resolved) resolved = localProfile;
        if (!resolved && user.company) resolved = { company: user.company, crewType: user.crewType || 'cabin' };
        if (resolved && resolved.company) {
          // crewCategory/crewContract (piloto) não existem na tabela `profiles` —
          // vêm da cache local ou do metadata do Auth.
          const crewCategory = resolved.crewCategory || localProfile?.crewCategory || user.crewCategory || null;
          const crewContract = resolved.crewContract || localProfile?.crewContract || user.crewContract || null;
          const serviceStart = resolved.serviceStart || localProfile?.serviceStart || user.serviceStart || null;
          const serviceStartExact = !!(resolved.serviceStartExact ?? localProfile?.serviceStartExact ?? user.serviceStartExact);
          // TAP: a antiguidade de serviço conta-se da LARGADA (cabine Cl. 14.ª, n.º 3; pilotos "largada conjunta") — anuidades e senioridade.
          const largada = resolved.largada || localProfile?.largada || user.largada || null;
          const base = resolved.base || localProfile?.base || user.base || null;
          // PPY como estilo de vida (Art. 66.9) → sem retenção. Metadata/cache (≠ tabela profiles).
          const lifestyle = resolved.lifestyle ?? localProfile?.lifestyle ?? user.lifestyle ?? false;
          const instructorRated = resolved.instructorRated ?? localProfile?.instructorRated ?? user.instructorRated ?? false;
          // Frota do piloto (WB/NB) — só os AE com `FLEETS` (TAP) a usam, p/ a coluna de per-diem.
          const crewFleet = resolved.crewFleet || localProfile?.crewFleet || user.crewFleet || null;
          // Serviço pós-voo / débrief (min) — definido pelo OM do operador (ORO.FTL.235c). Entra nas
          // Duty hours/210/repouso. NULL = "por definir" → a resolução efetiva (resolvePostFlight)
          // aplica o OM da companhia ou o assumido 30 (o default 0 antigo subcontava o serviço).
          const postFlightMin = resolved.postFlightMin ?? localProfile?.postFlightMin ?? user.postFlightMin ?? null;
          // Plafond ANUAL de férias (dias) — CT Art. 238.º: mínimo 22 dias úteis/ano; o AE/
          // contrato pode dar mais (ou menos, proporcional no ano de entrada). Alimenta o saldo.
          // NULL = "por derivar" → o resolver aplica AE (fonte BTE) ou a lei (Art. 238.º/239.º CT).
          const vacationDaysYear = resolved.vacationDaysYear ?? localProfile?.vacationDaysYear ?? user.vacationDaysYear ?? null;
          // Vínculo + cobertura do AE (lei: art. 496º CT). `employment` (por conta de outrem/agência/
          // independente) é o eixo legal; `aeCovered` é o override (raro: empregado não filiado).
          // Default: empregado + coberto → ZERO disrupção para quem já existe.
          const employment = resolved.employment || localProfile?.employment || user.employment || 'employee';
          // Só local (RGPD art. 9.º, bloco 8b): o cache do telemóvel manda; o servidor deixou de o guardar.
          const aeCovered = localProfile?.aeCovered ?? resolved.aeCovered ?? true;
          // Categoria/contrato EFFECTIVE-DATED: linha do tempo (metadados). Migração suave do
          // modelo antigo (escalar) → 1 período = valor atual cobre o passado (sem disrupção).
          const crewHistory = migrateCrew({ crewHistory: resolved.crewHistory || localProfile?.crewHistory || user.crewHistory, crewCategory, crewContract, crewFleet, serviceStart });
          // Companhia e base também com datas (linha do tempo do contrato, 2026-11-03). Mesma migração
          // suave: sem linha guardada → 1 período com o valor atual → todos os meses como antes.
          const companyHistory = migrateCompany({ companyHistory: resolved.companyHistory || localProfile?.companyHistory || user.companyHistory, company: resolved.company, crewType: resolved.crewType || 'cabin', employment, serviceStart });
          const baseHistory = migrateBase({ baseHistory: resolved.baseHistory || localProfile?.baseHistory || user.baseHistory, base, serviceStart });
          setProfile({ company: resolved.company, crewType: resolved.crewType || 'cabin', crewCategory, crewContract, crewFleet, crewHistory, companyHistory, baseHistory, serviceStart, serviceStartExact, largada, base, lifestyle, instructorRated, postFlightMin, vacationDaysYear, employment, aeCovered });
          setOnboarded(true);
          // Uma vez por conta: apaga dos metadados da conta o "Abrangido pelo AE" gravado antes do bloco 8b.
          AsyncStorage.getItem(`cp_aecov_local_${user.id}`).then((done) => {
            if (done) return;
            updateProfile({ aeCovered: null }).then((r) => { if (r && r.ok) AsyncStorage.setItem(`cp_aecov_local_${user.id}`, '1').catch(() => {}); }).catch(() => {});
          }).catch(() => {});
        } else {
          setOnboarded(false);
        }
      } catch { /* primeira execução / storage indisponível */ }
      finally { if (!cancelled) { hydrated.current = true; setLoadedUserId(user.id); } }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  // Persistir (só depois de hidratar e com utilizador, para não apagar o guardado).
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_read_${user.id}`, JSON.stringify([...readNotifIds])).catch(() => {}); }, [readNotifIds, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_daylog_${user.id}`, JSON.stringify(dayLog)).catch(() => {}); }, [dayLog, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_ae_extras_${user.id}`, JSON.stringify(aeExtras)).catch(() => {}); }, [aeExtras, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_ae_events_${user.id}`, JSON.stringify(aeEvents)).catch(() => {}); }, [aeEvents, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_hotels_${user.id}`, JSON.stringify(hotels)).catch(() => {}); }, [hotels, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_rosterlog_${user.id}`, JSON.stringify(rosterLog)).catch(() => {}); }, [rosterLog, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_claims_${user.id}`, JSON.stringify(claims)).catch(() => {}); }, [claims, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_rosterunknown_${user.id}`, JSON.stringify(rosterUnknown)).catch(() => {}); }, [rosterUnknown, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_validities_${user.id}`, JSON.stringify(validities)).catch(() => {}); }, [validities, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id) AsyncStorage.setItem(`cp_reminders_${user.id}`, remindersOn ? '1' : '0').catch(() => {}); }, [remindersOn, user?.id]);
  useEffect(() => { if (!hydrated.current || !user?.id) return; if (calendarId) AsyncStorage.setItem(`cp_calendar_id_${user.id}`, calendarId).catch(() => {}); else AsyncStorage.removeItem(`cp_calendar_id_${user.id}`).catch(() => {}); }, [calendarId, user?.id]);
  useEffect(() => { if (!hydrated.current || !user?.id) return; if (calendarName) AsyncStorage.setItem(`cp_calendar_name_${user.id}`, calendarName).catch(() => {}); else AsyncStorage.removeItem(`cp_calendar_name_${user.id}`).catch(() => {}); }, [calendarName, user?.id]);
  useEffect(() => { if (hydrated.current && user?.id && profile?.company) AsyncStorage.setItem(`cp_profile_${user.id}`, JSON.stringify(profile)).catch(() => {}); }, [profile, user?.id]);

  // Duties: cache local instantânea → merge com o servidor (histórico). Pendentes
  // locais (dirty/deleted) vencem sobre o servidor (ainda não foram enviados).
  useEffect(() => {
    dutiesHydrated.current = false;
    if (!user?.id) { setDuties({}); return; }
    let cancelled = false;
    (async () => {
      let local = {};
      try { const raw = await AsyncStorage.getItem(`cp_duties_${user.id}`); if (raw) local = JSON.parse(raw) || {}; } catch { /* primeira execução */ }
      if (cancelled) return;
      setDuties(local);
      dutiesHydrated.current = true;
      const server = await fetchDuties(user.id); // [] em erro/offline
      if (cancelled || !server.length) { if (!cancelled) flushDuties(user.id); return; }
      setDuties(prev => {
        const merged = { ...prev };
        for (const row of server) {
          const cur = merged[row.duty_date];
          if (cur && (cur.dirty || cur.deleted)) continue; // pendente local vence
          // roster_meta (Fase 4): JSON { source, snap, legs, signOff, special } — origem + snapshot
          // + nº de voo + fim de serviço + casos especiais FTL (205c/205g/225).
          let source = 'manual', snap = null, legs = null, signOff = null, special = null, extra = null, accommodation = false, role = null, dayOffWorked = null, officeType = null, eLearning = false;
          try { const m = row.roster_meta ? JSON.parse(row.roster_meta) : null; if (m) { source = m.source || 'manual'; snap = m.snap || null; legs = m.legs || null; signOff = m.signOff || null; special = m.special || null; accommodation = m.accommodation || false; role = m.role || (m.instructor ? 'instr' : null); dayOffWorked = m.dayOffWorked || null; officeType = m.officeType || null; eLearning = !!m.eLearning; extra = (m.extra && m.extra.length) ? m.extra : null; } } catch { /* meta inválida */ }
          merged[row.duty_date] = {
            report_time: row.report_time, block_off: row.block_off, block_on: row.block_on,
            sectors: row.sectors, flight_minutes: row.flight_minutes, route: row.notes || null,
            kind: row.kind || 'flight', nightStop: !!row.night_stop, source, snap, legs, signOff, special, accommodation, role, dayOffWorked, officeType, eLearning, extra,
            duty_date: row.duty_date, updated_at: row.updated_at, dirty: false, deleted: false,
          };
        }
        return merged;
      });
      flushDuties(user.id); // empurra pendentes acumulados offline
    })();
    return () => { cancelled = true; };
  }, [user?.id, flushDuties]);

  // Persistir a cache local sempre que mudar (depois de hidratar, com utilizador).
  useEffect(() => { if (dutiesHydrated.current && user?.id) AsyncStorage.setItem(`cp_duties_${user.id}`, JSON.stringify(duties)).catch(() => {}); }, [duties, user?.id]);

  // ── Voo ao vivo: marcadores de "registo atrasado face ao real" (load/save/mark/prune) ──
  // Persistidos à parte das duties (NÃO tocam na duty — só avisam). Carregar ao entrar.
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    AsyncStorage.getItem(`cp_livesync_${user.id}`).then((raw) => {
      if (cancelled) return;
      try { if (raw) { const parsed = JSON.parse(raw) || {}; setLiveSync(parsed); lastLiveSyncDates.current = new Set(Object.keys(parsed)); } } catch { /* corrompido → ignora */ }
      liveSyncHydrated.current = true;
    }).catch(() => { liveSyncHydrated.current = true; });
    return () => { cancelled = true; };
  }, [user?.id]);
  useEffect(() => { if (liveSyncHydrated.current && user?.id) AsyncStorage.setItem(`cp_livesync_${user.id}`, JSON.stringify(liveSync)).catch(() => {}); }, [liveSync, user?.id]);
  // O Início deteta e MARCA (o feed ao vivo só existe lá). Idempotente: mesmo real → no-op.
  const markLiveSync = useCallback((date, info) => {
    if (!date || !info || !info.realArrZ) return;
    setLiveSync((prev) => {
      const cur = prev[date];
      if (cur && cur.realArrZ === info.realArrZ) return prev;   // já marcado com o mesmo real
      return { ...prev, [date]: { flightNo: info.flightNo || null, realArrZ: info.realArrZ, schedArrZ: info.schedArrZ || null, at: isoDay() } };
    });
  }, []);
  const dismissLiveSync = useCallback((date) => setLiveSync((prev) => { if (!prev[date]) return prev; const n = { ...prev }; delete n[date]; return n; }), []);
  // LIMPA sozinho: quando o on-block guardado apanha o real (sincronizaste) ou a duty desaparece.
  // Corre a cada mudança das duties (a sincronização acaba sempre por mexer nelas).
  useEffect(() => {
    if (!liveSyncHydrated.current) return;
    setLiveSync((prev) => {
      const dates = Object.keys(prev);
      if (!dates.length) return prev;
      let changed = false; const next = { ...prev };
      for (const date of dates) {
        const d = duties[date];
        if (!d || d.deleted) { delete next[date]; changed = true; continue; }       // duty apagada → sinal morto
        const leg = Array.isArray(d.legs) && d.legs.length ? d.legs[d.legs.length - 1] : (d.block_on ? { on: d.block_on } : null);
        const storedOnZ = leg ? legZulu(date, leg, 'on') : null;
        if (storedOnZ && storedMatchesReal(storedOnZ, prev[date].realArrZ)) { delete next[date]; changed = true; }  // apanhou o real
      }
      return changed ? next : prev;
    });
  }, [duties]);

  // Reconstrói o histórico FTL (dayLog) a partir das duties SINCRONIZADAS — preenche só
  // os dias EM FALTA (dispositivo novo / pós-reinstalação: as duties vêm do servidor,
  // mas o dayLog é local). Corre quando a hidratação terminou (loadedUserId, com o
  // dayLog em cache já aplicado) e a cada mudança das duties. Fill-only e idempotente
  // (não toca em registos manuais nem nos derivados existentes; ref igual = no-op).
  useEffect(() => {
    if (!loadedUserId || !dutiesHydrated.current) return;
    // … e os códigos que a app não conhece (camada 2): contam para os limites com as duas pontas (ftl/unknownCodes.js).
    setDayLog(prev => reconcileDayLog(duties, prev, { postFlightMin, isPilot, base, baseAt: homeBaseAt, cabinGapMin, splitAdminMin, unknown: rosterUnknown }));
    // deps em profile.* (não na const postFlightMin, declarada ABAIXO — a dep array avalia
    // no render = TDZ); company muda a resolução OM/assumido → também é dep.
  }, [duties, rosterUnknown, loadedUserId, profile?.postFlightMin, profile?.company]); // isPilot/postFlightMin lidos por closure

  // Sincronizar pendentes: a cada alteração com pendentes e ao voltar ao foreground.
  useEffect(() => {
    if (!dutiesHydrated.current || !user?.id) return;
    if (Object.values(duties).some(d => d.dirty || d.deleted)) flushDuties(user.id);
  }, [duties, user?.id, flushDuties]);
  useEffect(() => {
    if (!user?.id) return;
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') flushDuties(user.id); });
    return () => sub.remove();
  }, [user?.id, flushDuties]);
  // Ligação de rede: atualiza o banner e, ao reconectar (offline→online), empurra
  // a outbox — o gatilho que faltava ("o wifi voltou com a app aberta").
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const next = state.isConnected !== false; // null (a determinar) → otimista
      const wasOnline = onlineRef.current;
      onlineRef.current = next;
      setOnline(next);
      if (next && !wasOnline && user?.id) flushDuties(user.id);
    });
    return () => unsub();
  }, [user?.id, flushDuties]);

  // Companhia resolvida a partir do catálogo `airlines`. Tolera id (novo) OU slug
  // (dados legados de utilizadores anteriores) — ponte de migração. O motor deriva
  // do `engine_code`.
  const company = airlines.find(a => a.id === profile.company || a.slug === profile.company) || null;
  // Papel da tripulação (onboarding → profiles.crew_type): adapta motor/UI.
  const crewType = profile?.crewType || 'cabin';   // 'cabin' | 'pilot'
  const isPilot = crewType === 'pilot';
  // As validades COMO DIZ A LEI (auditoria, bloco 3): nos prazos que a lei dá, a validade recalcula-se sempre da data feita
  // (uma correção chega às já gravadas); um prazo que a app inventava fica "sem data" até o tripulante escrever a do documento.
  const lawValidities = useMemo(() => lawfulValidities(validities, isPilot), [validities, isPilot]);
  // ORO.FTL.205(c): o PSV máximo da cabine baseia-se na apresentação DOS PILOTOS. Sem a diferença do Manual de
  // Operações da companhia, é DESCONHECIDA (null) → o motor dá o garantido e, perto do limite, "incerto"; cada serviço
  // pode trazer a hora dos pilotos (special.fcReport). Pilotos: não se aplica (undefined).
  const cabinGapMin = isPilot ? undefined : null;
  // CS FTL.1.220(b): o pré-voo + pós-voo + deslocação que o Manual de Operações desconta da pausa do repartido. Nenhum OM
  // lido ainda → desconhecido (null): o motor não dá a extensão como certa.
  const splitAdminMin = null;
  const crewCategory = profile?.crewCategory || null;  // CPT|SFO|FO|SO (pilotos com AE)
  const crewContract = profile?.crewContract || null;  // modalidade de contrato (AE) — ATUAL
  const crewFleet = profile?.crewFleet || null;        // frota WB/NB (só AE com `FLEETS`, ex. TAP) → coluna per-diem
  // Débrief/pós-voo EFETIVO (3 estados honestos, 2026-07-11): teu valor > OM da companhia
  // (easyJet 30) > 30 ASSUMIDO (conservador). O Perfil mostra o estado (postFlightSource).
  const pfResolved = resolvePostFlight(profile?.postFlightMin, company);
  const postFlightMin = pfResolved.min;
  // os códigos por dia, como os ecrãs os mostram (sem os que estão dentro de um serviço conhecido)
  const codesByDay = useMemo(() => unknownByDay(rosterUnknown, duties, { postFlightMin }), [rosterUnknown, duties, postFlightMin]);
  const postFlightSource = pfResolved.source;   // 'user' | 'om' | 'assumed'
  // (vacationDaysYear resolve-se ABAIXO, depois do `ae`/antiguidade — 3 camadas: teu > AE > lei.)
  // Categoria/contrato EFFECTIVE-DATED: a linha do tempo + um resolver por-mês. crewCategory/
  // crewContract (acima) = o ATUAL (último período); crewAt(ym) dá o que valia nesse mês — a
  // categoria escala o AE inteiro (base+per-diem+pernoita), por isso o passado fica congelado.
  const crewHistory = profile?.crewHistory || [];
  // A frota também tem datas (vive no mesmo período); sem frota no período → a do perfil.
  const crewAt = (ym) => { const r = resolveCrew(crewHistory, ym); return { ...r, fleet: r.fleet || crewFleet }; };
  // Antiguidade: guardamos a DATA de início (metadata, estável) e derivamos os anos
  // completos de serviço — alimenta o prémio de permanência (AE piloto, Anexo I.9).
  const serviceStart = profile?.serviceStart || null;  // 'AAAA-MM-DD'
  // O DIA da entrada só conta quando o tripulante o deu (a data guarda-se ao mês: AAAA-MM-01) — sem ele, o mês da entrada e os
  // subsídios desse ano ficam incertos (ae/tables.js: entryFrac, admissionRange, entryMonthBase).
  const serviceStartExact = !!profile?.serviceStartExact;
  const largada = profile?.largada || null;            // 'AAAA-MM-DD' — TAP: anuidades e senioridade contam daqui (bloco 6)
  // LINHA DO TEMPO DO CONTRATO (2026-11-03): a companhia e a base também têm datas — três linhas
  // separadas (categoria/contrato · companhia+tipo · base). `base` = a base EM VIGOR hoje;
  // `homeBaseAt(dia|mês)` = a de outro mês (repouso 12 h/10 h, pernoitas, Auditoria).
  const companyHistory = profile?.companyHistory || [];
  const baseHistory = profile?.baseHistory || [];
  const nowYm = isoDay().slice(0, 7);
  const base = (baseHistory.length ? resolveBase(baseHistory, nowYm) : null) || profile?.base || null;   // CÓDIGO IATA (ex. LIS)
  // Estável entre renders (useCallback): o Início tem-na nas dependências dos cálculos — uma função nova a cada render refazia a
  // recuperação e as noites seguidas a cada render (2.ª revisão de 2026-11-08). Depende do perfil, não do `|| []` (novo a cada vez).
  const homeBaseAt = useCallback((when) => (baseHistory.length ? resolveBase(baseHistory, when || nowYm) : base), [profile?.baseHistory, base, nowYm]);
  // Base completa resolvida do catálogo (cidade/país) por (companhia, código). null se
  // não houver base ou o catálogo ainda não tiver carregado — os consumidores usam `base`
  // (o código) como fallback, por isso nada parte sem o catálogo.
  const baseObj = base ? (bases.find((b) => b.code === base && b.airline_id === company?.id) || bases.find((b) => b.code === base) || null) : null;
  const lifestyle = !!profile?.lifestyle;              // PPY como estilo de vida (Art. 66.9) → sem retenção
  const instructorRated = !!profile?.instructorRated;  // qualificação de instrutor (Art. 42) — opt-in
  const serviceYears = (() => {
    if (!serviceStart) return null;
    const sd = new Date(`${serviceStart}T00:00:00`);
    if (isNaN(sd)) return null;
    const now = new Date();
    let y = now.getFullYear() - sd.getFullYear();
    if (now.getMonth() < sd.getMonth() || (now.getMonth() === sd.getMonth() && now.getDate() < sd.getDate())) y--;
    return Math.max(0, y);
  })();
  // COBERTURA pelo AE (lei: art. 496º CT — o IRCT abrange os TRABALHADORES da empresa, filiados/
  // aderentes, na categoria). O vínculo é o eixo legal: empregado (por conta de outrem) → coberto
  // por default; agência/independente → NÃO coberto (estrutural). `aeCovered` é o override (raro:
  // empregado não filiado). Default tudo coberto → ZERO disrupção p/ quem já existe.
  const employment = profile?.employment || 'employee';      // vínculo: 'employee' | 'agency' | 'independent'
  const aeCoveredOverride = profile?.aeCovered;              // override (raro: empregado não filiado). Default ON.
  const covered = coveredBy(employment, aeCoveredOverride);  // cobertura EFETIVA (hoje; cada mês usa o vínculo desse mês — aeAt)
  // AE (Acordo de Empresa) da companhia, por crewType — SPAC piloto / SNPVAC cabine. Companhia FTL
  // → null. SE não-coberto → ae = null também (degrada o PAGAMENTO em toda a app; FTL fica intacto).
  const companyAe = getAeForProfile({ company: company || profile?.company, crewType });
  const ae = covered ? companyAe : null;
  // O AE de OUTRO mês: a companhia e o tipo desse mês (uma mudança de companhia não reescreve os
  // meses antigos). Mesmo mês/companhia de hoje → o `ae` de sempre (o mesmo objeto).
  const companyAt = (when) => {
    const r = companyHistory.length ? resolveCompany(companyHistory, when || nowYm) : { company: null };
    return r.company ? r : { company: profile?.company || null, crewType };
  };
  // O VÍNCULO desse mês decide se o AE conta (agência/independente → não); "abrangido" não tem datas.
  // Antes da ADMISSÃO (o 1.º período da linha da companhia, ou o início de serviço) não há contrato → não há € desse mês
  // (auditoria A-182, bloco 5). O FTL não usa isto (a regra "antes do 1.º vale o 1.º" continua para o resto).
  const aeAt = (when) => {
    const wYm = String(when || nowYm).slice(0, 7);
    if (companyHistory.length ? startsAfter(companyHistory, wYm) : (serviceStart && wYm < String(serviceStart).slice(0, 7))) return null;
    const r = companyAt(when);
    if (!coveredBy(r.employment || employment, aeCoveredOverride)) return null;
    const sameCo = r.company === profile?.company || (company && (r.company === company.id || r.company === company.slug));
    if (sameCo && r.crewType === crewType) return companyAe;
    const co = airlines.find((a) => a.id === r.company || a.slug === r.company) || r.company;
    return getAeForProfile({ company: co, crewType: r.crewType });
  };
  // Matriz de capacidades — fonte única do que cada ecrã mostra/pede (AE↔FTL, piloto↔cabine).
  const caps = capabilitiesFor({ company: company || profile?.company, crewType, contract: crewContract || '12/12', lifestyle, aeCovered: covered });
  // Estado do AE (honesto): modeled (motor AE) / uncovered (companhia tem AE mas TU não estás
  // abrangido → FTL-only p/ pay) / pending (AE publicado por modelar) / none (sem AE). Ver ae/index.js.
  const aeStatus = aeStatusFor({ ae: companyAe, company, crewType, covered });

  // Férias/ano EFETIVO (3 camadas, 2026-07-11, BTE lido na fonte): teu valor > AE
  // (easyJet: pilotos Art. 68.º = 25 proporcional · cabine Cl. 72.ª = 25/26+contratos)
  // > lei (ano de admissão proporcional Art. 239.º · senão 22, Art. 238.º CT).
  const vacResolved = resolveVacationDays(profile?.vacationDaysYear, { ae, contract: crewContract || '12/12', serviceYears, serviceStart });
  const vacationDaysYear = vacResolved.days;
  const vacationSource = vacResolved.source;   // 'user' | 'ae' | 'law-first' | 'law'

  // Fase 4 — deteção de alterações de escala (calendário vs guardado). Best-effort:
  // lê o próximo ~mês do calendário, compara com as duties e expõe o diff. Sem
  // permissão de calendário → não faz nada. NÃO altera nada (o utilizador revê/aplica).
  // Devolve o diff ({changed,added,removed,counts,...}) para quem chama (ex.: botão Sincronizar
  // dar feedback "em dia" vs "X mudanças"); null quando não leu (sem calendário/sem leitura/erro).
  // A base em vigor de cada dia, lida na hora (uma ref: pô-la nas dependências relia o calendário a cada render).
  const homeBaseAtRef = useRef(homeBaseAt);
  homeBaseAtRef.current = homeBaseAt;
  const uidRef = useRef(null);
  uidRef.current = user?.id || null;
  const checkRosterChanges = useCallback(async () => {
    if (!calendarId) return null;   // só deteta se houver calendário LIGADO (sem prompt; sem leitura "às cegas")
    try {
      const co = company?.slug;
      // Janela da DETEÇÃO: de HOJE até ao fim do mês SEGUINTE — explícita, porque a opção
      // 'month' do rangeFromOption passou a ser o mês civil seguinte (2026-07-10) e herdá-la
      // aqui deixava a deteção CEGA para o resto do mês corrente (onde vive o RDP no-dia).
      // Lê-se com uns dias para trás (o contexto: um voo de ontem que atravessa a meia-noite vem INTEIRO, com o que veio antes
      // dele) e só contam os serviços de hoje em diante — senão o fim de ontem contava como alteração (iPhone, 2026-11-14).
      const { readStart, start, end } = detectWindow();
      const [fl, nf] = await Promise.all([getDutiesInRange(readStart, end, co, calendarId, { baseOf: (iso) => homeBaseAtRef.current(iso) }), getNonFlightInRange(readStart, end, co, calendarId)]);   // a mesma regra de agrupamento do import (ORO.FTL.235)
      if (!fl.ok && !nf.ok) return null;   // sem leitura válida → não marca cancelamentos
      const readAt = Date.now();
      setRosterReadAt(readAt);
      if (uidRef.current) AsyncStorage.setItem(`cp_roster_read_${uidRef.current}`, String(readAt)).catch(() => {});
      const incoming = buildIncoming({ activities: fl.duties || [], nonflights: nf.items || [] });
      const window = { start: isoDay(start), end: isoDay(end) };
      // SÓ DETETA (não grava): expõe o diff p/ o user rever e CONFIRMAR no import (decisão do
      // user — nada entra no `duties` sem confirmação). Gravar = RosterImportSheet → saveDuty.
      const res = diffUpcoming({ incoming, duties: dutiesRef.current, window });
      setRosterChanges({ ...res, at: Date.now() });   // `at`: a hora desta leitura — o "lido às" do cartão das alterações (E2)
      // os códigos que a app não conhece: `codes` diz quantos são novos e quantos há de hoje em diante (data/homeWarns.js · readResult)
      let codes = { fresh: 0, ahead: unknownAhead(rosterUnknownRef.current, dutiesRef.current, new Date()).length };
      if (nf.ok) {
        const prev = rosterUnknownRef.current, next = mergeUnknown(prev, nf.unknown || [], { ...window, today: window.start });
        const fresh = freshUnknown(prev, next, window.start), ahead = unknownAhead(next, dutiesRef.current, new Date());
        codes = { fresh: fresh.length, ahead: ahead.length };
        const news = ahead.filter((c) => fresh.some((f) => f.code === c.code && f.iso === c.iso0));   // os lembretes ligados: avisa quando aparece um código novo
        if (news.length && remindersOnRef.current) notifyNewCodes(news, langRef.current);
        rosterUnknownRef.current = next;
        setRosterUnknown(next);
      }
      return { ...res, codes };
    } catch { return null; /* best-effort */ }
  }, [company, calendarId]);
  // Corre quando o perfil fica pronto e ao voltar ao foreground (auto, ao focar) — SÓ se ligado.
  useEffect(() => { if (onboarded && company && calendarId) checkRosterChanges(); }, [onboarded, company, calendarId, checkRosterChanges]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') checkRosterChanges(); });
    return () => sub.remove();
  }, [checkRosterChanges]);

  // Validades & documentos (premium v1) — CRUD local simples.
  const addValidity = (item) => setValidities((prev) => [...prev, { id: `v${Date.now().toString(36)}${prev.length}`, ...item }]);
  const updateValidity = (id, patch) => setValidities((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  const removeValidity = (id) => setValidities((prev) => prev.filter((v) => v.id !== id));

  // Lembretes locais (premium · #3) — opt-in. Reagenda quando validades/duties mudam e
  // notifica quando a escala muda. (isPilot/lang lidos por closure → fora das deps p/ evitar TDZ.)
  const codesNow = () => unknownAhead(rosterUnknown, duties, new Date(), { postFlightMin });   // os códigos por conhecer que ainda não acabaram
  const lastRosterSig = useRef(null);
  const toggleReminders = async (on) => {
    if (on) {
      // Honesto, não mudo: no Expo Go o toggle não pode ligar (nativo amputado) — DIZ porquê
      // em vez de falhar em silêncio. No dev build este ramo nunca dispara.
      if (remindersUnavailableReason() === 'expo-go') {
        notify(
          lang === 'en' ? 'Reminders need the full app' : 'Lembretes precisam da app completa',
          lang === 'en' ? 'Notifications are disabled inside Expo Go — they will work in the final build.' : 'No Expo Go as notificações estão desativadas — ficam prontos na app final.',
          'warn',
        );
        return;
      }
      const granted = await requestRemindersPermission();
      if (!granted) return;                       // sem permissão → fica desligado
      setRemindersOn(true);
      syncReminders({ validities: lawValidities, isPilot, duties, codes: codesNow(), todayISO: isoDay(), lang });
    } else { setRemindersOn(false); cancelAllReminders(); }
  };
  useEffect(() => {
    if (remindersOn) syncReminders({ validities: lawValidities, isPilot, duties, codes: codesNow(), todayISO: isoDay(), lang });
  }, [remindersOn, lawValidities, duties, rosterUnknown]); // eslint-disable-line react-hooks/exhaustive-deps
  // Lembrete para acordar (Início v6): se a escala mudou o report ou apagou o serviço, o lembrete cai —
  // com ou sem o interruptor dos lembretes ligado (foi pedido à mão). Só depois de os dados carregarem.
  useEffect(() => { if (loadedUserId && user?.id && loadedUserId === user.id) validateWakeUp(duties); }, [duties, loadedUserId, user?.id]);
  useEffect(() => {
    if (!remindersOn) return;
    const rc = rosterChanges;
    if (!rc || !rc.counts || !rc.counts.total) return;
    const sig = [...(rc.changed || []), ...(rc.conflict || []), ...(rc.added || []), ...(rc.removed || [])].map((x) => x.date).sort().join(',');
    if (sig && sig !== lastRosterSig.current) { lastRosterSig.current = sig; notifyRosterChange(rc.counts, lang); }
  }, [rosterChanges, remindersOn]); // eslint-disable-line react-hooks/exhaustive-deps
  // Notifica quando aparece um serviço NOVO com o registo atrasado face ao real (dedupe por
  // conjunto de datas: só dispara nas datas FRESCAS, nunca ao limpar). NUNCA notifica ao resolver.
  useEffect(() => {
    if (!remindersOn) return;
    const dates = Object.keys(liveSync);
    const prevSet = lastLiveSyncDates.current || new Set();
    const fresh = dates.filter((d) => !prevSet.has(d));
    lastLiveSyncDates.current = new Set(dates);
    if (fresh.length) notifyLiveSync(dates.length, lang);
  }, [liveSync, remindersOn]); // eslint-disable-line react-hooks/exhaustive-deps

  const ctx = {
    user, setUser: handleSetUser, logout,
    profile, setProfile,
    airlines, bases, countries, company, crewType, isPilot, cabinGapMin, splitAdminMin, crewCategory, crewContract, crewFleet, postFlightMin, postFlightSource, vacationDaysYear, vacationSource, employment, aeCovered: aeCoveredOverride, covered, crewHistory, crewAt, companyHistory, baseHistory, companyAt, aeAt, homeBaseAt, serviceStart, serviceStartExact, largada, serviceYears, base, baseObj, lifestyle, instructorRated, ae, caps, aeStatus,
    aeExtras, setAeExtras,
    aeEvents, addAeEvents, removeAeEvent, claims, setClaims,
    hotels, saveHotel, saveHotelAt, addHotelAlt, makeHotelCurrent, removeHotelAt, restoreHotels, removeHotel,
    rosterLog, addRosterLog, rosterUnknown, codesByDay, saveRosterUnknown,
    validities: lawValidities, rawValidities: validities, addValidity, updateValidity, removeValidity,
    remindersOn, toggleReminders,
    lockEnabled, setLockEnabled,
    lang, setLang,
    readNotifIds, setReadNotifIds,
    ftlSnap, updateFtlSnap,
    dayLog, updateDayLog, removeDayLog,
    duties, saveDuty, removeDuty, addDutyService, updateDutyService, removeDutyService,
    notify,
    rosterChanges, checkRosterChanges, rosterReadAt,
    liveSync, markLiveSync, dismissLiveSync,
    openSimulation: () => setSimulateOpen(true),
    calendarId, setCalendarId,
    calendarName, setCalendarName,
    onboarded, setOnboarded,
    online,
  };

  // ── A porta (screens/LockScreen.js): UMA capa por cima de tudo, para o bloqueio, para o abrir e para o multitarefas ──
  const below = !!user && (!!user.deletionAt || loadedUserId === user.id);   // já há um ecrã verdadeiro para mostrar por baixo
  const door = doorOf({ user: !!user, lockOn: lockEnabled, locked, opening, hidden: obscured });
  const shut = door === 'locked' || door === 'opening';
  // Ligar o Face ID: uma vez por conta, por cima do Início, na abertura a seguir à primeira (nunca com a porta fechada).
  const askLock = below && !shut && splashHidden && onboarded && !user.deletionAt && !lockEnabled && lockOffered === false
    && bioAvailable === true && !firstRunToday.current && !cameByTap.current;

  // ── Render flow: Splash → Login → Onboarding → Main ──
  const renderScreen = () => {
    if (authLoading) return (
      <View style={{ flex: 1, backgroundColor: PELE.paper, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={PELE.ink} />
      </View>
    );
    // O criar-conta vive DENTRO do LoginScreen desde 2026-07-09 (conta primeiro → código →
    // sessão); a primeira vez e a mudança de companhia vêm depois do login (gate `onboarded` abaixo).
    if (!user)       return <LoginScreen />;
    // Com a porta fechada nada da app se monta: a capa (LockScreen, no fim) está por cima do vazio.
    if (lockEnabled && locked) return <View style={{ flex: 1, backgroundColor: PELE.paper }} />;
    // Conta AGENDADA para eliminação (período de graça): entrou (dentro do prazo, ou no lag antes do
    // cron correr) → oferece REATIVAR ou continuar a eliminação (sair). Camada por cima da app.
    if (user.deletionAt) {
      return <ReactivateScreen deletionAt={user.deletionAt} lang={lang}
        onReactivated={(u) => { clearDeletionMark(AsyncStorage, user.id); handleSetUser(u || { ...user, deletionAt: null }); }}
        onDismiss={logout} />;
    }
    // Espera a resolução do perfil (profiles → cache → metadata) antes de decidir
    // entre onboarding e app — evita "flash" do onboarding a quem já tem perfil.
    if (loadedUserId !== user.id) return (
      <View style={{ flex: 1, backgroundColor: PELE.paper, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={PELE.ink} />
      </View>
    );
    // Sem companhia no perfil = a primeira vez (a escala responde primeiro). Mudar de companhia é uma página do Perfil ("Companhia").
    if (!onboarded) {
      firstRunToday.current = true;
      return <FirstRunScreen />;
    }
    return <RootNav />;
  };

  // Navegação na pele do modo do iPhone (N3, 2026-11-17) — as cores em bruto: a navegação faz contas com elas.
  const NP = dark ? PELE_DARK : PELE_DAY;
  const navTheme = {
    ...(dark ? DarkTheme : DefaultTheme),
    dark,
    colors: { ...(dark ? DarkTheme : DefaultTheme).colors, background: NP.paper, card: NP.paper, text: NP.ink, border: NP.line, primary: NP.ink },
  };

  // Pronto = o renderScreen mostraria um ecrã REAL (não o spinner de carga). O
  // splash nativo (estático) cobre exatamente esta janela (auth + hidratação) e
  // só é escondido aqui — sem salto, porque o ecrã real já está montado por baixo.
  const appReady = fontsReady && !authLoading && (!user || (lockEnabled && locked) || loadedUserId === user.id);

  useEffect(() => {
    if (appReady && !splashHidden) {
      SplashScreen.hideAsync().catch(() => {}).finally(() => setSplashHidden(true));
    }
  }, [appReady, splashHidden]);

  return (
    <SafeAreaProvider>
      <AppContext.Provider value={ctx}>
        <StatusBar style={!splashHidden ? 'light' : 'auto'} />
        <OfflineBanner>
          <NavigationContainer ref={navRef} theme={navTheme} onReady={goTap} onStateChange={() => { if (pendingTap.current) goTap(); }}>
            {renderScreen()}
          </NavigationContainer>
        </OfflineBanner>
        {onboarded ? <SimulationFlow visible={simulateOpen && !shut} onClose={() => setSimulateOpen(false)} /> : null}
        <Toast toast={toast} lang={lang} onHide={() => setToast(null)} />
        <FaceOffer visible={askLock} lang={lang} onEnable={() => { setLockEnabled(true); markOffered(); }} onSkip={markOffered} />
        <LockScreen mode={door} lockOn={lockEnabled} seen={splashHidden} ready={below} onOpen={() => { setOpening(true); setLocked(false); }} onGone={() => setOpening(false)} />
      </AppContext.Provider>
    </SafeAreaProvider>
  );
}
