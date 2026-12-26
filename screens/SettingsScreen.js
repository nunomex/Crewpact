import React, { useContext, useState, useRef, useEffect, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, Alert, Animated, Share, Linking, AppState, useWindowDimensions } from 'react-native';
import { Text } from '../components/Text';
import { StatusBar } from 'expo-status-bar';
import Storage from '../data/secureStorage';   // o mesmo caminho dos Relatórios e das Mudanças: o nome e o número têm de ser os mesmos
import { markDeletion } from '../data/accountPurge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScrollToTop, useIsFocused } from '@react-navigation/native';
import useTabBarSpace from '../hooks/useTabBarSpace';
import Icon from '../components/Icon';
import { HomeTop, pillWidth } from '../components/HomeCards';
import NotificationsBell from '../components/NotificationsBell';
import PeleSheet from '../components/PeleSheet';
import SheetHeader from '../components/SheetHeader';
import { WideButton } from '../components/PillButton';
import RecordIdentitySheet from '../components/RecordIdentitySheet';
import { PasswordSheet, EmailSheet, DeleteSheet } from '../components/AccountSheets';
import GuidesSheet from '../components/GuidesSheet';
import { ProfileHot, ProfileGroup, ProfileRow, AppSettings } from '../components/ProfileCards';
import { topGiant } from '../data/homeCards';
import { profileTop, nearestValidity, profileBoard } from '../data/profileCards';
import { hotelBoard, nowParts } from '../data/hotelBoard';
import { reportBoard, claimCards } from '../data/reportBoard';
import { changesBoard, claimMoney } from '../data/changesBoard';
import { disruptionsByDuty } from '../data/disruption';
import useEnter from '../hooks/useEnter';
import { select, success } from '../data/haptics';
import useReduceMotion from '../hooks/useReduceMotion';

import { TXT3, SPACE, RADIUS, CARD } from '../data/constants';
import { baseCityName } from '../data/countries';
import usePerfilActions from '../hooks/usePerfilActions';
import appJson from '../app.json';
import { updateProfile, deleteAccount } from '../data/auth';
import confirmSignOut from '../data/confirmSignOut';
import { AppContext } from '../data/appContext';
import { dataExportJson } from '../data/dataExport';
import useArrival from '../hooks/useArrival';
import FlightShareCard from '../components/FlightShareCard';
import { arrivalCard } from '../data/arrivalBoard';
import { getShares } from '../data/arrivalShares';

// A linha da folha "A tua conta" (a REGRA DAS FOLHAS, design-system §11): rótulo pequeno, valor grande, fio; toca → a ação.
function AccField({ label, value, sub, onPress, danger, last }) {
  const W = CARD.auto;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={[s.accField, last ? s.accLast : null]}
      accessibilityRole="button" accessibilityLabel={[label, value, sub].filter(Boolean).join(', ')}>
      <View style={s.flex}>
        <Text style={[TXT3.kind, { color: W.neutralKind }]}>{label}</Text>
        <Text style={[TXT3.slimTitle, s.accVal, { color: W.ink }]} numberOfLines={2}>{value}</Text>
        {sub ? <Text style={[TXT3.cardSub, { color: W.tabSub }]} numberOfLines={2}>{sub}</Text> : null}
      </View>
      {danger ? <View style={s.accStop}><Icon name="trash" size={14} color={W.ink} /></View> : <Icon name="chevron" size={14} color={W.caption} />}
    </TouchableOpacity>
  );
}

export default function SettingsScreen({ navigation }) {
  const { user, company, crewType, ae, employment, aeCovered, duties, dayLog, crewCategory, crewContract, crewFleet, postFlightMin, postFlightSource, vacationDaysYear, crewHistory, companyHistory, baseHistory, serviceStart, largada, base, baseObj, lifestyle, instructorRated, aeExtras, aeEvents, lang, setLang, lockEnabled, remindersOn, toggleReminders, logout, setUser, validities, isPilot, hotels, homeBaseAt, rosterLog, aeAt, crewAt, claims: said, rawValidities, rosterUnknown, calendarName, serviceStartExact, notify } = useContext(AppContext);
  const C = CARD.auto;
  const { width: winW, fontScale } = useWindowDimensions();
  const isFocused = useIsFocused();
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const tabSpace = useTabBarSpace();
  const perfilScrollRef = useRef(null);
  useScrollToTop(perfilScrollRef);   // re-tocar na aba Perfil → volta ao topo (convenção iOS)
  const seg = useEnter(); // entrada escalonada das secções
  // (aeModal morreu no v2 2026-07-11 — as definições vivem inline no grupo "Serviço & Acordo")
  // Família — vive na sua página (screens/FamiliaScreen); aqui o voo de hoje e o envio (2026-12-23: sem lista de pessoas).
  const arrival = useArrival();

  // (A estimativa AE do mês saiu do Perfil com o card "Companhia · AE" — 2026-07-11:
  //  o € do mês vive nos Números/fecho/sino; o Perfil não recalcula o motor a cada render.)

  // Mudar a palavra-passe, mudar o e-mail e apagar a conta: as folhas são components/AccountSheets.js. Aqui fica o que toca na app.
  const [accSheet, setAccSheet] = useState(null);   // 'pw' | 'mail' | 'del'
  const closeAcc = () => setAccSheet(null);
  const pwDone = () => { closeAcc(); notify(l('Palavra-passe mudada', 'Password changed')); };
  // o onAuthStateChange da app só reage a SIGNED_OUT: a conta com o e-mail novo mete-se no contexto à mão
  const mailDone = (u, mail) => { closeAcc(); if (u) setUser(u); notify(l('E-mail mudado', 'Email changed'), l(`Da próxima vez entras com ${mail}`, `Next time sign in with ${mail}`)); };
  // Apagar a conta (RGPD art. 17.º). Fica AGENDADA: 7 dias de graça, e entrar de novo reativa-a. Por isso não se limpa o telemóvel já;
  // passado o prazo, apaga também os dados locais desta conta (data/accountPurge.js) — reativar antes tira a marca.
  const doDelete = async () => {
    const uidDel = user?.id;
    const res = await deleteAccount(lang);
    if (!res.ok) return res;
    await markDeletion(Storage, uidDel, res.scheduledAt || null);
    closeAcc(); success();
    const dateStr = res.scheduledAt ? new Date(res.scheduledAt).toLocaleDateString(lang === 'en' ? 'en-GB' : 'pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
    Alert.alert(
      l('Conta desativada', 'Account deactivated'),
      dateStr
        ? l(`A conta será eliminada de vez a ${dateStr}. Até lá, entra de novo para a reativar — a escala e os dados ficam intactos.`,
             `Your account will be permanently deleted on ${dateStr}. Until then, sign in again to reactivate it — your roster and data stay intact.`)
        : l('A conta será eliminada de vez dentro de 7 dias. Até lá, entra de novo para a reativar — a escala e os dados ficam intactos.',
             'Your account will be permanently deleted within 7 days. Until then, sign in again to reactivate it — your roster and data stay intact.'),
      [{ text: 'OK', onPress: () => logout() }],   // sai SÓ depois de leres a data (a conta continua agendada)
    );
    return res;
  };

  // Gravações e condições das definições: hooks/usePerfilActions (partilhado com as páginas).
  const A = usePerfilActions();
  // ══ O PERFIL EM LISTA — a A de design/perfil-7.html com os cartões pequenos da 1 de design/perfil-8.html (escolhas do Nuno, 2026-12-23).
  // O que cada linha diz: data/profileCards.js (golden test:profilecards), com os quadros das próprias páginas; o desenho:
  // components/ProfileCards.js. O contrato, a base, o acordo e o pós-voo vivem em "O teu trabalho". ══
  // O nome e o nº de tripulante: os mesmos dos documentos (Registo 245, Disrupção, Estabilidade — `cp_record_<uid>`).
  const [rec, setRec] = useState({ name: '', crewId: '' });
  const [recOpen, setRecOpen] = useState(false);
  useEffect(() => {
    if (!user?.id || !isFocused) return;
    Storage.getItem(`cp_record_${user.id}`).then((v) => { if (v) { try { setRec(JSON.parse(v) || { name: '', crewId: '' }); } catch { /* corrompido */ } } }).catch(() => {});
  }, [user?.id, isFocused]);
  const saveRec = async () => {
    setRecOpen(false);
    if (user?.id) Storage.setItem(`cp_record_${user.id}`, JSON.stringify(rec)).catch(() => {});
    const nm = String(rec.name || '').trim();
    if (nm && nm !== user?.name) { const r = await updateProfile({ name: nm }, lang); if (r.ok && r.user) setUser(r.user); }   // o nome da conta segue o dos documentos
    success();
  };
  const catLbl = crewCategory && ae && ae.categoryLabel ? ae.categoryLabel(crewCategory, lang) : null;
  const displayName = String(rec.name || user?.name || '').trim() || null;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const sub = AppState.addEventListener('change', (a) => { if (a === 'active') setNow(new Date()); }); return () => sub.remove(); }, []);
  useEffect(() => { if (isFocused) setNow(new Date()); }, [isFocused]);
  const lg = lang === 'en' ? 'en' : 'pt';
  const topW = winW - SPACE.lgPlus * 2, big = Math.min(1.15, Math.max(1, fontScale || 1)), bellW = pillWidth(l('Notificações', 'Notifications'));   // a letra do topo cresce até 115 %
  const top = profileTop({ lang, crewType, name: displayName, category: crewCategory, categoryLabel: catLbl, base, baseCity: base ? baseCityName(base, baseObj?.city, lang) : null,
    companyName: company?.name || null, startISO: serviceStart, contract: ae ? crewContract : null, width: topW / big, nameWidth: (topW - bellW - SPACE.sm) / big });
  const giant = topGiant(top, topW);
  // As linhas: cada uma com a resposta do quadro da página que abre (os mesmos motores, para nunca dizerem coisas diferentes).
  const report = useMemo(() => reportBoard({ duties, now, lang: lg, postFlightMin: postFlightMin || 0, isPilot, baseAt: homeBaseAt }).short, [duties, now, lg, postFlightMin, isPilot, homeBaseAt]);
  const hotelsNow = useMemo(() => hotelBoard({ hotels, duties, base: homeBaseAt || base, now: nowParts(now), lang }), [hotels, duties, homeBaseAt, base, now, lang]);
  const hasClaims = !!(ae && ae.SNC_EUR != null);
  const owed = useMemo(() => {
    if (!hasClaims) return { claims: [], sub: null };
    const cands = disruptionsByDuty(rosterLog, { isPilot, duties }), money = claimMoney({ aeAt, crewAt, crewCategory }), data = { cands, claims: said, events: aeEvents, now, lang: lg };
    return { claims: claimCards({ ...data, eurOf: money.eurOf }), sub: changesBoard({ ...data, ...money, isPilot, who: company?.name || 'easyJet' }).sub };
  }, [hasClaims, rosterLog, isPilot, duties, aeAt, crewAt, crewCategory, said, aeEvents, now, lg, company?.name]);
  // O que a app assume no trabalho e pede para confirmar (os mesmos pontos laranja de screens/TrabalhoScreen.js).
  const toConfirm = (postFlightSource === 'assumed' ? 1 : 0) + (ae && typeof ae.seniority === 'function' && !largada ? 1 : 0);
  const b = profileBoard({ nv: nearestValidity(validities, { isPilot, today: now, lang }), hotels: hotelsNow, arrival: arrivalCard(arrival.board, lang), report,
    claims: owed.claims, changes: owed.sub, toConfirm, now: nowParts(now).iso, lang });
  const PAGE = { validades: 'Validades', hoteis: 'Hoteis', familia: 'Familia', relatorios: 'Relatorios', mudancas: 'Disrupcao', biblioteca: 'Biblioteca', trabalho: 'PerfilTrabalho' };
  const open = (k, params) => { select(); if (k === 'conta') setAccOpen(true); else navigation.navigate(PAGE[k], params); };
  // A folha da conta: cada ação abre a sua janela DEPOIS de a folha sair (PeleSheet · onClosed — nunca uma janela por cima de outra).
  const [accOpen, setAccOpen] = useState(false);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const toLegend = useRef(false);
  const monthHas = Object.keys(duties || {}).some((iso) => iso.startsWith(nowParts(now).iso.slice(0, 7)));   // sem serviços este mês, a Escala não tem o que explicar
  const accNext = useRef(null);
  const accDo = (fn) => { accNext.current = fn; setAccOpen(false); };

  // RGPD — exportar TODOS os meus dados num JSON (conta+perfil+escala+FTL+AE),
  // partilhado pela folha do sistema (sem sair para servidor; o user escolhe o destino).
  // 2026-12-24: leva também o que só vive neste telemóvel (validades, hotéis, casos, códigos por conhecer, links da chegada, calendário).
  const exportData = async () => {
    try {
      const arrivalLinks = await getShares(user?.id);
      const json = dataExportJson({
        account: { email: user?.email, name: user?.name },
        profile: { company: company?.slug || null, crewType, crewCategory, crewContract, crewFleet, crewHistory, companyHistory, baseHistory, base, serviceStart, serviceStartExact, largada, lifestyle, instructorRated, postFlightMin, vacationDaysYear, employment, aeCovered },
        duties, dayLog, aeExtras, aeEvents,
        validities: rawValidities, hotels, claims: said, rosterLog, unknownCodes: rosterUnknown, document: rec.name || rec.crewId ? rec : null, arrivalLinks, calendar: calendarName,
      });
      await Share.share({ message: json, title: 'CrewPact — ' + l('os meus dados', 'my data') });
      success();
    } catch { /* cancelado pelo utilizador */ }
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      {isFocused ? <StatusBar style="auto" /> : null}
      <HomeTop top={top} C={C} size={giant.size} l={l} rightW={bellW} right={<NotificationsBell variant="written" />}
        left={<Text style={[TXT3.cardTitle, s.name, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.15}>{top.title}</Text>} />
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView ref={perfilScrollRef} style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          {b.hots.length ? (
            <Animated.View style={[s.hots, seg(0)]}>
              {b.hots.map((h) => <ProfileHot key={`${h.k}-${h.ym || ''}`} hot={h} onPress={() => open(h.k, h.ym ? { ym: h.ym } : undefined)} />)}
            </Animated.View>
          ) : null}
          {b.groups.map((g, i) => (
            <Animated.View key={g[0].k} style={seg(i + 1)}>
              <ProfileGroup>
                {g.map((r) => (
                  <ProfileRow key={r.k} row={r} onPress={() => open(r.k)}
                    action={r.send ? { label: l('Enviar', 'Send'), a11y: l('Enviar a chegada', 'Send your arrival'), onPress: () => arrival.send(arrival.board.main) } : null} />
                ))}
              </ProfileGroup>
            </Animated.View>
          ))}
          <Animated.View style={seg(b.groups.length + 1)}>
            <AppSettings l={l} lang={lang} lockOn={lockEnabled} onLock={(v) => A.toggleLock(v)} remindersOn={remindersOn} onReminders={() => { select(); toggleReminders(); }}
              onLang={(k) => { if (k !== lang) { select(); setLang(k); } }} onGuides={() => { select(); setGuidesOpen(true); }} />
          </Animated.View>
          {/* Legal — acesso PERMANENTE aos termos e à privacidade (a aceitação vive na entrada) */}
          <View style={s.legalRow}>
            <Text style={[TXT3.cardSub, s.legalLink]} accessibilityRole="link" onPress={() => Linking.openURL('https://crewpact.app/termos').catch(() => {})}>{l('Termos', 'Terms')}</Text>
            <Text style={[TXT3.cardSub, { color: C.caption }]} accessible={false}>·</Text>
            <Text style={[TXT3.cardSub, s.legalLink]} accessibilityRole="link" onPress={() => Linking.openURL('https://crewpact.app/privacidade').catch(() => {})}>{l('Privacidade', 'Privacy')}</Text>
            <Text style={[TXT3.cardSub, { color: C.caption }]} accessibilityLabel={`${l('Versão', 'Version')} ${appJson.expo.version}`}>{`·  v${appJson.expo.version}`}</Text>
          </View>
        </ScrollView>
      </View>

      {/* A FOLHA DA CONTA (a regra das folhas: campos) — cada ação abre a sua janela depois de a folha sair */}
      <PeleSheet visible={accOpen} onClose={() => setAccOpen(false)} bg={C.sheet}
        onClosed={() => { const fn = accNext.current; accNext.current = null; if (fn) fn(); }}>
        <SheetHeader card title={l('A tua conta', 'Your account')} onClose={() => setAccOpen(false)} closeLabel={l('Fechar', 'Close')} style={s.accHead} />
        <AccField label={l('Nome e nº de tripulante', 'Name and crew number')} value={displayName || l('Por escrever', 'Not set')} sub={rec.crewId ? l(`nº ${rec.crewId} · vai para os documentos`, `no. ${rec.crewId} · goes on your documents`) : l('vai para o Registo 245 e as provas', 'goes on the 245 record and proofs')}
          onPress={() => accDo(() => setRecOpen(true))} />
        <AccField label={l('E-mail', 'Email')} value={user?.email || '—'} onPress={() => accDo(() => setAccSheet('mail'))} />
        <AccField label={l('Palavra-passe', 'Password')} value={l('Definir', 'Set')} onPress={() => accDo(() => setAccSheet('pw'))} />
        <AccField label={l('Os teus dados', 'Your data')} value={l('Exportar (RGPD)', 'Export (GDPR)')} onPress={() => accDo(exportData)} />
        <AccField label={l('Apagar conta', 'Delete account')} value={l('Definitivo', 'Permanent')} sub={l('RGPD art. 17.º · 7 dias para voltar atrás', 'GDPR art. 17 · 7 days to undo')} danger last
          onPress={() => accDo(() => setAccSheet('del'))} />
        <WideButton glyph="logout" label={l('Sair da conta', 'Sign out')} onPress={() => confirmSignOut(lang, () => accDo(logout))} style={s.accOut} />
      </PeleSheet>
      {/* AS GUIAS DA APP, para rever: a legenda da Escala abre-se lá, depois de a folha sair */}
      <GuidesSheet visible={guidesOpen} onClose={() => setGuidesOpen(false)} l={l} onLegend={monthHas ? () => { select(); toLegend.current = true; setGuidesOpen(false); } : null}
        onClosed={() => { if (toLegend.current) { toLegend.current = false; navigation.navigate('Escala', { screen: 'EscalaMain', params: { tour: Date.now() } }); } }} />
      <RecordIdentitySheet visible={recOpen} onClose={() => setRecOpen(false)} form={rec} setForm={setRec} onGenerate={saveRec} lang={lang}
        title={l('O teu nome e número', 'Your name and number')} sub={l('Vão nos papéis que a app faz: o registo do mês, a prova de uma mudança e o processo de carreira.', 'They go on the documents the app makes: the monthly record, the proof of a change and the career record.')}
        cta={l('Guardar', 'Save')} />

      <PasswordSheet visible={accSheet === 'pw'} onClose={closeAcc} email={user?.email} lang={lang} onDone={pwDone} />
      <EmailSheet visible={accSheet === 'mail'} onClose={closeAcc} email={user?.email} lang={lang} onDone={mailDone} />
      <DeleteSheet visible={accSheet === 'del'} onClose={closeAcc} email={user?.email} lang={lang} onExport={exportData} onDelete={doDelete} />

      {/* Enviar a chegada — a mesma folha do Início e da Família. */}
      <FlightShareCard {...arrival.sheet} />

      {/* Mudar de companhia (2026-11-03): abre a configuração em modo mudança; a 1.ª pergunta ("O que
          aconteceu?") e o "Cancelar" do canto substituem a janela de confirmação (Nuno, linha do tempo). */}

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  // a folha, como nos Números: raio 32, sobe 16 por cima do topo
  sheet: { flex: 1, marginTop: -SPACE.lg, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  sheetIn: { paddingHorizontal: SPACE.md, paddingTop: SPACE.lg, gap: SPACE.sm },
  hots: { gap: SPACE.sm },
  name: { flexShrink: 1 },
  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm, paddingTop: SPACE.xs },
  legalLink: { color: CARD.auto.ink, textDecorationLine: 'underline', paddingVertical: SPACE.xs },
  // a folha da conta (campos)
  accHead: { paddingHorizontal: 0, paddingTop: 0 },
  accField: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md, borderBottomWidth: 1, borderBottomColor: CARD.auto.round },
  accLast: { borderBottomWidth: 0 },
  accVal: { marginTop: 2 },
  accStop: { width: 28, height: 28, borderRadius: RADIUS.pill, backgroundColor: CARD.auto.stop, alignItems: 'center', justifyContent: 'center' },
  accOut: { marginTop: SPACE.lg },
});
