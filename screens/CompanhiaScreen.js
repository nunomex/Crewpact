// CrewPact · COMPANHIA — "a tua linha do tempo" (a opção B de design/mudar-companhia-3.html, escolhida pelo Nuno a 2026-12-23; antes, até
// oito perguntas em sequência, e "Estou a corrigir" apagava a companhia anterior). Um cartão por companhia e função, a de agora em cima,
// com as datas; tocar num corrige só esse (components/CompanySheet.js). Juntar é o círculo do menu: a página não o repete (o Nuno,
// 2026-12-23). O calendário da escala fica à vista, porque mudar de companhia pode mudar de calendário. As contas dos períodos e as
// frases vêm de data/companyBoard.js (puro, com teste). Imagens do Nuno: 3431 (a linha do tempo) · 3447/3448 (as listas).
import React, { useContext, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Text } from '../components/Text';
import Lead from '../components/Lead';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import IconButton from '../components/IconButton';
import Icon from '../components/Icon';
import CompanySheet from '../components/CompanySheet';
import CalendarPickerSheet from '../components/CalendarPickerSheet';
import askCalendar from '../components/askCalendar';
import useTabBarSpace from '../hooks/useTabBarSpace';
import useMenuPage from '../hooks/useMenuPage';
import { AppContext } from '../data/appContext';
import { updateProfile } from '../data/auth';
import { upsertProfile } from '../data/db';
import { companyBoard, removeNote, removePatch, snapshotOf } from '../data/companyBoard';
import { select, success } from '../data/haptics';
import { t } from '../data/i18n';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';

const C = CARD.auto;
const MAX = 1.3;

export default function CompanhiaScreen({ navigation }) {
  const { user, profile, airlines, bases, lang, setProfile, setUser, notify, calendarId, setCalendarId, calendarName, setCalendarName } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const tabSpace = useTabBarSpace();
  const [sheet, setSheet] = useState(null);     // null · { mode: 'add' } · { mode: 'fix', index }
  const [calOpen, setCalOpen] = useState(false);
  const cat = { airlines, bases };
  const list = companyBoard(profile || {}, cat, lang);
  const lead = list.length > 1
    ? l('Cada mês conta com a companhia em que estavas.', 'Each month counts with the airline you were at.')
    : l('Se mudares de companhia ou de função, junta a nova: os meses antigos ficam como estão.', 'If you change airline or role, add the new one: past months stay as they are.');
  useMenuPage({ sub: list[0]?.name || null, press: () => { select(); setSheet({ mode: 'add' }); } });   // o círculo do menu: "Juntar"

  // Grava-se primeiro na conta: sem rede nada muda, e diz-se. (O perfil comanda todas as contas da app.)
  const offline = l('Não consegui gravar. Vê a ligação à internet e tenta outra vez.', 'I couldn’t save. Check your connection and try again.');
  const commit = async (patch) => {
    const r = await updateProfile(patch, lang).catch(() => ({ ok: false }));
    if (!r.ok) return offline;
    await upsertProfile(user?.id, patch);
    if (r.user) setUser(r.user);
    setProfile((p) => ({ ...p, ...patch }));
    return null;
  };
  // "Desfazer": o perfil e o calendário de antes, inteiros.
  const undo = (before, cal) => ({ label: l('Desfazer', 'Undo'), onPress: async () => {
    const err = await commit(before);
    if (err) { notify(l('Não deu para desfazer', 'Could not undo'), err, 'alert'); return; }
    if (cal) { setCalendarId(cal.id); setCalendarName(cal.name); }
    success();
  } });
  const onSave = async (f, cal, { add, name }) => {
    const before = snapshotOf(profile), was = cal ? { id: calendarId, name: calendarName || null } : null;
    const err = await commit(f.patch);
    if (err) return err;
    if (cal) { setCalendarId(cal.id); setCalendarName(cal.title || null); }
    notify(add ? l('Ficou na tua linha do tempo', 'Added to your timeline') : l('Período corrigido', 'Period corrected'), name, 'ok', undo(before, was));
    return null;
  };
  const onRemove = async (index, name) => {
    const patch = removePatch(profile, index, cat);
    if (!patch) return l('É a única: não se pode tirar.', 'It is the only one: it cannot be removed.');
    const before = snapshotOf(profile);
    const err = await commit(patch);
    if (err) return err;
    notify(l(`${name} tirada da lista`, `${name} removed from the list`), removeNote(profile, index, cat, lang), 'del', undo(before, null));
    return null;
  };
  const pickCalendar = async () => { select(); if (await askCalendar(l)) setCalOpen(true); };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      <View style={s.top}>
        <View style={s.titleRow}>
          <IconButton icon="back" onPress={() => navigation.goBack()} label={t('common.back', lang)} style={{ backgroundColor: C.round }} />
          <Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{l('Companhia', 'Airline')}</Text>
        </View>
        <Lead text={lead} />
      </View>
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          <Lead sheet text={lead} />
          <View style={s.list}>
            {list.map((j, i) => (
              <View key={`${j.company}${j.crewType}${j.index}`} style={s.row}>
                {list.length > 1 ? (
                  <View style={s.rail}>
                    {i < list.length - 1 ? <View style={s.line} /> : null}
                    <View style={[s.dot, j.now ? s.dotOn : null]} />
                  </View>
                ) : null}
                <TouchableOpacity style={s.card} onPress={() => { select(); setSheet({ mode: 'fix', index: j.index }); }} activeOpacity={0.7} accessibilityRole="button"
                  accessibilityLabel={[j.name, j.now ? l('agora', 'now') : null, j.sub, j.when].filter(Boolean).join(', ')} accessibilityHint={l('Corrige só este período', 'Corrects only this period')}>
                  <View style={s.head}>
                    <Text style={[TXT3.cardTitle, s.shrink, { color: C.ink }]} numberOfLines={2} maxFontSizeMultiplier={MAX}>{j.name}</Text>
                    {j.now ? <View style={s.badge}><Text style={[TXT3.badge, { color: C.sheet }]} allowFontScaling={false}>{l('AGORA', 'NOW')}</Text></View> : null}
                    <View style={s.chev}><Icon name="chevron" size={13} color={C.tabSub} /></View>
                  </View>
                  <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{j.sub}</Text>
                  <Text style={[TXT3.lineVal, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{j.when}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
          <TouchableOpacity style={s.cal} onPress={pickCalendar} activeOpacity={0.7} accessibilityRole="button"
            accessibilityLabel={`${l('Calendário da escala', 'Roster calendar')}, ${calendarId ? calendarName || l('ligado', 'connected') : l('por ligar', 'not connected')}`}>
            <View style={s.flex}>
              <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{l('Calendário da escala', 'Roster calendar')}</Text>
              <Text style={[TXT3.slimTitle, { color: C.ink }]} numberOfLines={2} maxFontSizeMultiplier={MAX}>{calendarId ? calendarName || l('Ligado', 'Connected') : l('Por ligar', 'Not connected')}</Text>
            </View>
            <Icon name="chevron" size={13} color={C.tabSub} />
          </TouchableOpacity>
        </ScrollView>
      </View>
      <CompanySheet init={sheet} profile={profile || {}} onClose={() => setSheet(null)} onSave={onSave} onRemove={onRemove} />
      <CalendarPickerSheet visible={calOpen} onClose={() => setCalOpen(false)} currentId={calendarId}
        onSelect={(id, name) => { setCalendarId(id); setCalendarName(name || null); notify(l('Calendário ligado ✓', 'Calendar connected ✓'), name || null, 'ok'); }} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  top: { paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.sm, paddingBottom: SPACE.xxl + SPACE.xs, gap: SPACE.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  sheet: { flex: 1, marginTop: -SPACE.lg, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  sheetIn: { paddingHorizontal: SPACE.md, paddingTop: SPACE.lg, gap: SPACE.lg },
  list: { gap: SPACE.sm },
  row: { flexDirection: 'row', gap: SPACE.sm },
  rail: { width: 14, marginLeft: SPACE.xs, alignItems: 'center' },
  dot: { marginTop: SPACE.lgPlus, width: 14, height: 14, borderRadius: RADIUS.pill, borderWidth: 2.5, borderColor: C.tabSub, backgroundColor: C.sheet },
  dotOn: { borderColor: C.ink, backgroundColor: C.ink },
  line: { position: 'absolute', top: SPACE.xxl, bottom: -(SPACE.xxl + SPACE.sm), width: 2, backgroundColor: C.round },
  card: { flex: 1, minWidth: 0, backgroundColor: C.neutral, borderRadius: RADIUS.xxl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md, gap: SPACE.xxs },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  badge: { height: 22, paddingHorizontal: SPACE.sm, borderRadius: RADIUS.pill, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  chev: { marginLeft: 'auto' },
  cal: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 60, backgroundColor: C.neutral, borderRadius: RADIUS.xxl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.sm },
});
