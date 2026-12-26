import React, { useContext, useState, useRef, useEffect, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, Alert, Animated, Share, Linking, AppState, useWindowDimensions } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { StatusBar } from 'expo-status-bar';
import Storage from '../data/secureStorage';   // o mesmo caminho dos Relatórios e das Mudanças: o nome e o número têm de ser os mesmos
import { markDeletion } from '../data/accountPurge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScrollToTop, useIsFocused } from '@react-navigation/native';
import CenterDialog from '../components/CenterDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import OTPInput from '../components/OTPInput';
import ProofField, { PROOF0, proofReady } from '../components/ProofField';
import useTabBarSpace from '../hooks/useTabBarSpace';
import PrimaryButton from '../components/PrimaryButton';
import Icon from '../components/Icon';
import { HomeTop, pillWidth } from '../components/HomeCards';
import NotificationsBell from '../components/NotificationsBell';
import PeleSheet from '../components/PeleSheet';
import SheetHeader from '../components/SheetHeader';
import { WideButton } from '../components/PillButton';
import RecordIdentitySheet from '../components/RecordIdentitySheet';
import GuidesSheet from '../components/GuidesSheet';
import { ProfileHot, ProfileGroup, ProfileRow, AppSettings } from '../components/ProfileCards';
import { topGiant } from '../data/homeCards';
import { profileTop, nearestValidity, profileBoard } from '../data/profileCards';
import { hotelBoard, nowParts } from '../data/hotelBoard';
import { reportBoard, claimCards } from '../data/reportBoard';
import { changesBoard, claimMoney } from '../data/changesBoard';
import { disruptionsByDuty } from '../data/disruption';
import useEnter from '../hooks/useEnter';
import { t } from '../data/i18n';
import { select, success } from '../data/haptics';
import useReduceMotion from '../hooks/useReduceMotion';

import { PELE, PELE_FONT, TXT3, SPACE, RADIUS, CARD } from '../data/constants';
import { baseCityName } from '../data/countries';
import usePerfilActions from '../hooks/usePerfilActions';
import appJson from '../app.json';
import { changePassword, validatePassword, updateProfile, deleteAccount, proveOwnership, requestEmailChange, verifyEmailChange } from '../data/auth';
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
  const { user, company, crewType, ae, employment, aeCovered, duties, dayLog, crewCategory, crewContract, crewFleet, postFlightMin, postFlightSource, vacationDaysYear, crewHistory, companyHistory, baseHistory, serviceStart, largada, base, baseObj, lifestyle, instructorRated, aeExtras, aeEvents, lang, setLang, lockEnabled, remindersOn, toggleReminders, logout, setUser, validities, isPilot, hotels, homeBaseAt, rosterLog, aeAt, crewAt, claims: said, rawValidities, rosterUnknown, calendarName, serviceStartExact } = useContext(AppContext);
  const C = CARD.auto;
  const { width: winW, fontScale } = useWindowDimensions();
  const isFocused = useIsFocused();
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const tabSpace = useTabBarSpace();
  const perfilScrollRef = useRef(null);
  useScrollToTop(perfilScrollRef);   // re-tocar na aba Perfil → volta ao topo (convenção iOS)
  const seg = useEnter(); // entrada escalonada das secções
  const [logoutOpen, setLogoutOpen] = useState(false);
  // (aeModal morreu no v2 2026-07-11 — as definições vivem inline no grupo "Serviço & Acordo")
  // Família — vive na sua página (screens/FamiliaScreen); aqui o voo de hoje e o envio (2026-12-23: sem lista de pessoas).
  const arrival = useArrival();

  // (A estimativa AE do mês saiu do Perfil com o card "Companhia · AE" — 2026-07-11:
  //  o € do mês vive nos Números/fecho/sino; o Perfil não recalcula o motor a cada render.)

  const [pwModal, setPwModal] = useState(false);
  const [pwProof, setPwProof] = useState(PROOF0);   // prova de posse: palavra-passe atual OU código
  const [newPw, setNewPw]   = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwErr, setPwErr]   = useState('');
  const [pwShown, setPwShown] = useState({}); // { [index]: true } — mostrar/esconder por campo

  // Apagar conta (RGPD Art. 17) — ação DEFINITIVA. Gate por palavra escrita (trava toques
  // acidentais). A Edge Function valida o JWT e apaga só o próprio uid; logout() faz o resto.
  const CONFIRM_WORD = l('APAGAR', 'DELETE');
  const [delModal, setDelModal] = useState(false);
  const [delWord, setDelWord]   = useState('');
  const [delErr, setDelErr]     = useState('');
  const [delBusy, setDelBusy]   = useState(false);
  const [delProof, setDelProof] = useState(PROOF0); // prova de posse (auditoria 2026-09-03): palavra-passe OU código (2026-11-02)
  const delReady = delWord.trim().toUpperCase() === CONFIRM_WORD && proofReady(delProof);
  const handleDeleteAccount = async () => {
    if (delBusy) return;
    if (!delReady) { setDelErr(l(`Escreve ${CONFIRM_WORD} e confirma que és tu para continuar.`, `Type ${CONFIRM_WORD} and confirm it is you to continue.`)); return; }
    setDelBusy(true); setDelErr('');
    // Re-auth por password: a palavra escrita trava toques acidentais; a password trava quem
    // NÃO é o dono (telemóvel na mão). A graça de 7 dias continua a ser a rede de segurança.
    const re = await proveOwnership(user?.email, delProof, lang);
    if (!re.ok) { setDelBusy(false); setDelErr(re.error); return; }
    const uidDel = user?.id;
    const res = await deleteAccount(lang);
    if (!res.ok) { setDelBusy(false); setDelErr(res.error); return; }
    // passados os 7 dias, o telemóvel apaga também os dados locais desta conta (data/accountPurge.js); reativar antes tira a marca
    await markDeletion(Storage, uidDel, res.scheduledAt || null);
    setDelBusy(false);
    setDelModal(false); setDelWord(''); setDelProof(PROOF0);
    success();
    // Período de graça: a conta foi AGENDADA (não apagada já) → NÃO purgar o local (a reativação
    // precisa da escala). Mostra a data-limite e desloga. Entrar de novo dentro do prazo = reativar.
    const dateStr = res.scheduledAt ? new Date(res.scheduledAt).toLocaleDateString(lang === 'en' ? 'en-GB' : 'pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
    Alert.alert(
      l('Conta desativada', 'Account deactivated'),
      dateStr
        ? l(`A conta será eliminada de vez a ${dateStr}. Até lá, entra de novo para a reativar — a escala e os dados ficam intactos.`,
             `Your account will be permanently deleted on ${dateStr}. Until then, sign in again to reactivate it — your roster and data stay intact.`)
        : l('A conta será eliminada de vez dentro de 7 dias. Até lá, entra de novo para a reativar — a escala e os dados ficam intactos.',
             'Your account will be permanently deleted within 7 days. Until then, sign in again to reactivate it — your roster and data stay intact.'),
      [{ text: 'OK', onPress: () => logout() }],   // desloga SÓ depois de leres a data (a conta continua agendada)
    );
  };

  // Mudar e-mail (ação de segurança): re-auth password → email novo → código (1 código ao
  // novo; "Secure email change" OFF no dashboard; o Supabase avisa o email antigo). O
  // onAuthStateChange só trata SIGNED_OUT → metemos o user atualizado no contexto à mão.
  const [emModal, setEmModal]   = useState(false);
  const [emStep, setEmStep]     = useState('pw');   // 'pw' | 'email' | 'code'
  const [emProof, setEmProof]   = useState(PROOF0); // prova de posse: palavra-passe OU código
  const [emNew, setEmNew]       = useState('');
  const [emCode, setEmCode]     = useState('');
  const [emErr, setEmErr]       = useState('');
  const [emBusy, setEmBusy]     = useState(false);
  const [emLeft, setEmLeft]     = useState(0);       // cooldown do reenviar (s)
  const emInFlight = useRef(false);
  useEffect(() => {
    if (emLeft <= 0) return;
    const id = setTimeout(() => setEmLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [emLeft]);
  const openEmailChange = () => {
    setEmStep('pw'); setEmProof(PROOF0); setEmNew(''); setEmCode(''); setEmErr(''); setEmLeft(0); setEmModal(true);
  };
  const handleEmReauth = async () => {
    if (emInFlight.current) return;
    emInFlight.current = true; setEmBusy(true); setEmErr('');
    try {
      if (!proofReady(emProof)) { setEmErr(l('Confirma que és tu: palavra-passe atual ou código.', 'Confirm it is you: current password or code.')); return; }
      const res = await proveOwnership(user?.email, emProof, lang);
      if (!res.ok) { setEmErr(res.error); return; }
      setEmStep('email'); setEmErr('');
    } finally { emInFlight.current = false; setEmBusy(false); }
  };
  const handleEmRequest = async () => {
    if (emInFlight.current) return;
    emInFlight.current = true; setEmBusy(true); setEmErr('');
    try {
      const res = await requestEmailChange(emNew, user?.email, lang);
      if (!res.ok) { setEmErr(res.error); return; }
      setEmStep('code'); setEmErr(''); setEmLeft(30);   // arranca o cooldown do reenviar
    } finally { emInFlight.current = false; setEmBusy(false); }
  };
  const handleEmResend = async () => {
    if (emInFlight.current || emLeft > 0) return;
    emInFlight.current = true; setEmErr('');
    try {
      const res = await requestEmailChange(emNew, user?.email, lang);
      if (res.ok) { setEmLeft(30); success(); } else setEmErr(res.error);
    } finally { emInFlight.current = false; }
  };
  const handleEmVerify = async () => {
    if (emInFlight.current) return;
    emInFlight.current = true; setEmBusy(true); setEmErr('');
    try {
      const res = await verifyEmailChange(emNew, emCode, lang);
      if (!res.ok) { setEmErr(res.error); return; }
      if (res.user) setUser(res.user);   // atualiza o email no cabeçalho/cartão já
      setEmModal(false); success();
      Alert.alert(l('E-mail alterado', 'Email changed'),
        l(`O teu e-mail passou a ${emNew.trim().toLowerCase()}. Usa-o da próxima vez que iniciares sessão.`,
          `Your email is now ${emNew.trim().toLowerCase()}. Use it next time you sign in.`));
    } finally { emInFlight.current = false; setEmBusy(false); }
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

  const handleChangePw = async () => {
    setPwErr('');
    if (!newPw) { setPwErr(l('Escreve a nova palavra-passe.', 'Type the new password.')); return; }
    const err = validatePassword(newPw, true, lang);
    if (err) { setPwErr(err); return; }
    if (!confPw) { setPwErr(l('Repete a nova palavra-passe para confirmar.', 'Repeat the new password to confirm.')); return; }
    if (newPw !== confPw) { setPwErr(t('profile.pwMismatch', lang)); return; }
    // SEGURANÇA (auditoria 2026-09-03): prova de posse ANTES de trocar — sem isto, quem pegasse
    // no telemóvel desbloqueado trocava a password e trancava o dono fora (e passava depois o
    // re-auth do "mudar e-mail"). O campo "palavra-passe atual" já existia; agora é LIDO.
    if (!proofReady(pwProof)) { setPwErr(l('Confirma que és tu: palavra-passe atual ou código.', 'Confirm it is you: current password or code.')); return; }
    const re = await proveOwnership(user?.email, pwProof, lang);
    if (!re.ok) { setPwErr(re.error); return; }
    const res = await changePassword(newPw, lang);
    if (!res.ok) { setPwErr(res.error); return; }
    setPwModal(false); setPwProof(PROOF0); setNewPw(''); setConfPw('');
    success();
    Alert.alert(t('profile.pwOkTitle', lang), t('profile.pwOkMsg', lang));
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
        <AccField label={l('E-mail', 'Email')} value={user?.email || '—'} onPress={() => accDo(openEmailChange)} />
        <AccField label={l('Palavra-passe', 'Password')} value={l('Definir', 'Set')} onPress={() => accDo(() => { setPwProof(PROOF0); setNewPw(''); setConfPw(''); setPwErr(''); setPwModal(true); })} />
        <AccField label={l('Os teus dados', 'Your data')} value={l('Exportar (RGPD)', 'Export (GDPR)')} onPress={() => accDo(exportData)} />
        <AccField label={l('Apagar conta', 'Delete account')} value={l('Definitivo', 'Permanent')} sub={l('RGPD art. 17.º · 7 dias para voltar atrás', 'GDPR art. 17 · 7 days to undo')} danger last
          onPress={() => accDo(() => { setDelWord(''); setDelProof(PROOF0); setDelErr(''); setDelModal(true); })} />
        <WideButton glyph="logout" label={l('Terminar sessão', 'Log out')} onPress={() => accDo(() => setLogoutOpen(true))} style={s.accOut} />
      </PeleSheet>
      {/* AS GUIAS DA APP, para rever: a legenda da Escala abre-se lá, depois de a folha sair */}
      <GuidesSheet visible={guidesOpen} onClose={() => setGuidesOpen(false)} l={l} onLegend={monthHas ? () => { select(); toLegend.current = true; setGuidesOpen(false); } : null}
        onClosed={() => { if (toLegend.current) { toLegend.current = false; navigation.navigate('Escala', { screen: 'EscalaMain', params: { tour: Date.now() } }); } }} />
      <RecordIdentitySheet visible={recOpen} onClose={() => setRecOpen(false)} form={rec} setForm={setRec} onGenerate={saveRec} lang={lang}
        title={l('O teu nome e número', 'Your name and number')} sub={l('Vão para o Registo 245 e para as provas da Disrupção e da Estabilidade.', 'They go on the 245 record and on the Disruption and Stability proofs.')}
        cta={l('Guardar', 'Save')} />

      <ConfirmDialog visible={logoutOpen} danger icon="log-out-outline"
        title={l('Terminar sessão?', 'Log out?')}
        message={l('Vais sair da tua conta neste dispositivo.', 'You will be logged out on this device.')}
        cancelLabel={l('Não', 'No')} confirmLabel={l('Sim, sair', 'Yes, log out')}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => { setLogoutOpen(false); logout(); }} />

      {/* Apagar conta (RGPD Art. 17) — confirmação por palavra escrita + botão destrutivo */}
      <CenterDialog visible={delModal} onClose={() => { if (!delBusy) setDelModal(false); }}
        title={l('Apagar conta', 'Delete account')} closeLabel={t('common.close', lang)}>
        <View style={{ padding: 20 }}>
          <View style={s.delWarn}>
            <Icon name="clock" size={18} color={PELE.red} />
            <Text style={s.delWarnTxt}>{l('A conta é desativada e eliminada em 7 dias.', 'Your account is deactivated and deleted in 7 days.')}</Text>
          </View>
          <Text style={s.delBody}>
            {l('Tens 7 dias para mudar de ideias: entra de novo dentro do prazo e a conta reativa (a escala e os dados ficam). Passados os 7 dias, é eliminada de vez — perfil, escala, FTL e AE. Queres uma cópia? Exporta primeiro.',
               'You have 7 days to change your mind: sign in again within that window and the account reactivates (your roster and data stay). After 7 days it is permanently deleted — profile, roster, FTL and AE. Want a copy? Export first.')}
          </Text>
          <ProofField email={user?.email} value={delProof} onChange={(v) => { setDelProof(v); setDelErr(''); }} lang={lang} disabled={delBusy} styles={{ fieldLabel: s.fieldLabel, pwInputRow: s.pwInputRow, pwInput: s.pwInput, pwEye: s.pwEye, emErr: s.emErr }} />
          <Text style={s.fieldLabel}>{l(`Escreve ${CONFIRM_WORD} para confirmar`, `Type ${CONFIRM_WORD} to confirm`)}</Text>
          <View style={s.pwInputRow}>
            <TextInput accessibilityLabel={l(`Escreve ${CONFIRM_WORD} para confirmar`, `Type ${CONFIRM_WORD} to confirm`)} value={delWord} onChangeText={(v) => { setDelWord(v); setDelErr(''); }}
              autoCapitalize="characters" autoCorrect={false} placeholder={CONFIRM_WORD} placeholderTextColor={PELE.grey}
              style={s.pwInput} editable={!delBusy} />
          </View>
          {delErr ? <Text style={{ color: PELE.red, fontSize: 13, marginTop: 8 }}>{delErr}</Text> : null}
          <TouchableOpacity onPress={handleDeleteAccount} disabled={delBusy || !delReady} activeOpacity={0.85} accessibilityRole="button" accessibilityState={{ disabled: delBusy || !delReady, busy: !!delBusy }}
            style={[s.delBtn, (delBusy || !delReady) && s.delBtnOff]}>
            <Text style={s.delBtnTxt}>{delBusy ? l('A apagar…', 'Deleting…') : l('Apagar a minha conta', 'Delete my account')}</Text>
          </TouchableOpacity>
        </View>
      </CenterDialog>

      {/* Mudar e-mail — 3 passos: re-auth password → email novo → código (1 código ao novo) */}
      <CenterDialog visible={emModal} onClose={() => { if (!emBusy) setEmModal(false); }}
        title={l('Mudar e-mail', 'Change email')} closeLabel={t('common.close', lang)}>
        <View style={{ padding: 20 }}>
          {emStep === 'pw' && (
            <>
              <Text style={s.emSub}>{l('Confirma que és tu para continuar.', 'Confirm it is you to continue.')}</Text>
              <ProofField email={user?.email} value={emProof} onChange={(v) => { setEmProof(v); setEmErr(''); }} lang={lang} disabled={emBusy} styles={{ fieldLabel: s.fieldLabel, pwInputRow: s.pwInputRow, pwInput: s.pwInput, pwEye: s.pwEye, emErr: s.emErr }} />
              {emErr ? <Text style={s.emErr}>{emErr}</Text> : null}
              <PrimaryButton onPress={handleEmReauth} label={l('Continuar', 'Continue')} loading={emBusy} disabled={!proofReady(emProof)} style={{ marginTop: 14 }} />
            </>
          )}
          {emStep === 'email' && (
            <>
              <Text style={s.emSub}>{l('Escreve o teu novo e-mail. Vamos enviar-lhe um código de confirmação.', 'Enter your new email. We’ll send it a confirmation code.')}</Text>
              <Text style={s.fieldLabel}>{l('Novo e-mail', 'New email')}</Text>
              <View style={s.pwInputRow}>
                <TextInput accessibilityLabel={l('Novo e-mail', 'New email')} value={emNew} onChangeText={(v) => { setEmNew(v); setEmErr(''); }} keyboardType="email-address"
                  style={s.pwInput} placeholder="nome@exemplo.com" placeholderTextColor={PELE.grey} autoCapitalize="none" autoCorrect={false} editable={!emBusy} />
              </View>
              {emErr ? <Text style={s.emErr}>{emErr}</Text> : null}
              <PrimaryButton onPress={handleEmRequest} label={l('Enviar código', 'Send code')} loading={emBusy} style={{ marginTop: 14 }} />
            </>
          )}
          {emStep === 'code' && (
            <>
              <Text style={s.emSub}>
                {l('Introduz o código de 6 dígitos que enviámos para', 'Enter the 6-digit code we sent to')}{' '}
                <Text style={{ color: PELE.ink, fontFamily: PELE_FONT.body }}>{emNew.trim().toLowerCase()}</Text>.
              </Text>
              <OTPInput value={emCode} onChange={(v) => { setEmCode(v); setEmErr(''); }} />
              {emErr ? <Text style={s.emErr}>{emErr}</Text> : null}
              <PrimaryButton onPress={handleEmVerify} disabled={emCode.length < 6} loading={emBusy} label={l('Confirmar', 'Confirm')} style={{ marginTop: 4 }} />
              <TouchableOpacity onPress={handleEmResend} disabled={emLeft > 0} hitSlop={14} accessibilityRole="button" style={{ alignSelf: 'center', marginTop: 16 }}>
                <Text style={[s.emResend, emLeft > 0 && { color: PELE.grey }]}>
                  {emLeft > 0 ? l(`Reenviar em ${emLeft}s`, `Resend in ${emLeft}s`) : l('Reenviar código', 'Resend code')}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </CenterDialog>

      {/* Change password modal */}
      <CenterDialog visible={pwModal} onClose={() => setPwModal(false)} title={t('profile.pwTitle', lang)} closeLabel={t('common.close', lang)}>
        <View style={{ padding: 20 }}>
          <ProofField email={user?.email} value={pwProof} onChange={(v) => { setPwProof(v); setPwErr(''); }} lang={lang} styles={{ fieldLabel: s.fieldLabel, pwInputRow: s.pwInputRow, pwInput: s.pwInput, pwEye: s.pwEye, emErr: s.emErr }} />
          {[
            { label: t('profile.pwNew', lang), val: newPw, set: setNewPw, ph: l('nova palavra-passe', 'new password') },
            { label: t('profile.pwConfirm', lang), val: confPw, set: setConfPw, ph: l('repete a nova', 'repeat the new one') },
          ].map((f, i) => (
            <View key={i} style={{ marginBottom: 12 }}>
              <Text style={s.fieldLabel}>{f.label}</Text>
              <View style={s.pwInputRow}>
                <TextInput accessibilityLabel={f.label} value={f.val} onChangeText={f.set} secureTextEntry={!pwShown[i]}
                  style={s.pwInput} placeholderTextColor={PELE.grey} placeholder={f.ph} autoCapitalize="none" autoCorrect={false}
                  textContentType="newPassword" autoComplete="new-password" />
                <TouchableOpacity onPress={() => setPwShown(p => ({ ...p, [i]: !p[i] }))} hitSlop={10} style={s.pwEye} accessibilityRole="button"
                  accessibilityLabel={pwShown[i] ? t('profile.pwHide', lang) : t('profile.pwShow', lang)}>
                  <Icon name="eye" size={19} color={PELE.grey} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {pwErr ? <Text style={{ color: PELE.red, fontSize: 13, marginBottom: 10 }}>{pwErr}</Text> : null}
          <PrimaryButton onPress={handleChangePw} label={t('common.save', lang)} style={{ marginTop: 4 }} />
        </View>
      </CenterDialog>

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

  fieldLabel: { fontSize: 13, fontFamily: PELE_FONT.body, color: PELE.ink, marginBottom: 6 },
  pwInputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: PELE.line, borderRadius: 12, paddingHorizontal: 14 },
  pwInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: PELE.ink },
  pwEye: { padding: 4, marginLeft: 6 },
  // Apagar conta (destrutivo)
  delWarn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: PELE.redSoft, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginBottom: 14 },
  delWarnTxt: { flex: 1, fontSize: 13, fontFamily: PELE_FONT.body, color: PELE.ink, lineHeight: 16 },
  delBody: { fontSize: 14, color: PELE.ink, lineHeight: 20, marginBottom: 16 },
  delBtn: { backgroundColor: PELE.red, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 14 },
  delBtnOff: { opacity: 0.4 },
  delBtnTxt: { color: PELE.paper, fontSize: 15, fontFamily: PELE_FONT.bodyBold },   // sobre o vermelho: o papel (à noite o vermelho clareia e a letra escurece — N3)
  // Mudar e-mail
  emSub: { fontSize: 14, color: PELE.ink, lineHeight: 20, marginBottom: 16 },
  emErr: { color: PELE.red, fontSize: 13, marginTop: 8 },
  emResend: { fontSize: 14, fontFamily: PELE_FONT.bodyBold, color: PELE.red },
});
