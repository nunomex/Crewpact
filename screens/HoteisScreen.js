// CrewPact · OS HOTÉIS DAS PERNOITAS (a opção A "a próxima primeiro" de design/hoteis-3.html, escolhida pelo Nuno a 2026-12-23; antes,
// três ecrãs seguidos: os aeroportos, os hotéis de um e a ficha). O topo é o das abas (components/HomeCards.js · HomeTop) com o voltar à
// esquerda e "Juntar" à direita: a próxima pernoita, com os dias que faltam em grande. Na folha branca, um cartão da cor do repouso por
// pernoita marcada, com "Ligar" e "Mapas" à mão (é o que se quer às 23 h); sem hotel guardado, um tracejado que o pede; os outros
// aeroportos a seguir. Tocar num hotel abre a folha dele por cima (components/HotelSheet.js). Imagens do Nuno: 3418 (um cartão por
// hotel, o nome em duas linhas) · 3409 (a data à esquerda) · 3417 (a folha). O que vai para onde decide-o data/hotelBoard.js (puro,
// com teste); o catálogo e as estadias não mudaram (data/hotels.js).
import React, { useContext, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Linking, Platform, AppState, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import PillButton, { WideButton } from '../components/PillButton';
import HotelSheet from '../components/HotelSheet';
import { HomeTop, pillWidth } from '../components/HomeCards';
import { topGiant } from '../data/homeCards';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { select } from '../data/haptics';
import useTabBarSpace from '../hooks/useTabBarSpace';
import { AppContext } from '../data/appContext';
import { hotelMapsUrl, hotelTelUrl } from '../data/hotels';
import { hotelBoard, nowParts } from '../data/hotelBoard';

const C = CARD.auto;
const MAX = 1.3;

// A data grande à esquerda do cartão: o dia e o mês.
const DateCol = ({ x, ink, sub }) => (
  <View style={s.date}>
    <Text style={[TXT3.fact, { color: ink }]} allowFontScaling={false}>{x.day}</Text>
    <Text style={[TXT3.kind, { color: sub }]} allowFontScaling={false}>{x.mon}</Text>
  </View>
);

export default function HoteisScreen({ navigation }) {
  const { lang, hotels, duties, base, homeBaseAt } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { width: winW } = useWindowDimensions();
  const tabSpace = useTabBarSpace();
  const [open, setOpen] = useState(false);
  const [station, setStation] = useState(null);   // null = um hotel novo (a folha pede o aeroporto)
  // Ao voltar à app, a data e a hora podem já ser outras (a pernoita passa a "hoje" ou a "agora").
  const [, tick] = useState(0);
  useEffect(() => { const sub = AppState.addEventListener('change', (a) => { if (a === 'active') tick((n) => n + 1); }); return () => sub.remove(); }, []);
  const b = hotelBoard({ hotels, duties, base: homeBaseAt || base, now: nowParts(), lang });

  const show = (st) => { select(); setStation(st); setOpen(true); };
  const go = (url) => { select(); Linking.openURL(url).catch(() => {}); };
  const moreTxt = (n) => (n === 1 ? l('mais 1 hotel', '1 more hotel') : l(`mais ${n} hotéis`, `${n} more hotels`));

  // Uma barra de ação do cartão: o ícone e o que faz.
  const act = (glyph, label, a11y, onPress) => (
    <TouchableOpacity style={[s.act, s.flex, { backgroundColor: C.onFillAct }]} onPress={onPress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={a11y}>
      <Icon name={glyph} size={16} color={C.onFill} />
      <Text style={[TXT3.act, { color: C.onFill }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{label}</Text>
    </TouchableOpacity>
  );
  const nightCard = (x) => (
    <View key={x.st} style={[s.card, { backgroundColor: C.restFill }]}>
      <TouchableOpacity style={s.cardRow} onPress={() => show(x.st)} activeOpacity={0.7} accessibilityRole="button"
        accessibilityLabel={[x.hotel.name, x.place, x.when, x.more ? moreTxt(x.more) : null, x.hotel.note].filter(Boolean).join(', ')} accessibilityHint={l('Abre o hotel', 'Opens the hotel')}>
        <DateCol x={x} ink={C.onFill} sub={C.onFillSub} />
        <View style={[s.flex, s.names]}>
          <Text style={[TXT3.slimTitle, { color: C.onFill }]} numberOfLines={3} maxFontSizeMultiplier={MAX}>{x.hotel.name}</Text>
          <Text style={[TXT3.slimSub, { color: C.onFillSub }]} maxFontSizeMultiplier={MAX}>{[x.place, x.more ? moreTxt(x.more) : null].filter(Boolean).join(' · ')}</Text>
          {x.hotel.note ? <Text style={[TXT3.slimSub, s.note, { color: C.onFill }]} numberOfLines={3} maxFontSizeMultiplier={MAX}>{x.hotel.note}</Text> : null}
        </View>
        <View style={s.chev}><Icon name="chevron" size={13} color={C.onFill} /></View>
      </TouchableOpacity>
      <View style={s.acts}>
        {x.hotel.phone ? act('phone', l('Ligar', 'Call'), l(`Ligar a ${x.hotel.name}`, `Call ${x.hotel.name}`), () => go(hotelTelUrl(x.hotel.phone))) : null}
        {act('pin', l('Mapas', 'Maps'), l(`Abrir ${x.hotel.name} nos Mapas`, `Open ${x.hotel.name} in Maps`), () => go(hotelMapsUrl(x.hotel.name, x.st, Platform.OS)))}
      </View>
    </View>
  );
  const missingCard = (x) => (
    <View key={x.st} style={[s.card, s.dashed]}>
      <View style={s.cardRow} accessible accessibilityLabel={[l('Falta o hotel', 'No hotel yet'), x.place, x.when].join(', ')}>
        <DateCol x={x} ink={C.ink} sub={C.neutralKind} />
        <View style={[s.flex, s.names]}>
          <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{l('Falta o hotel', 'No hotel yet')}</Text>
          <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{x.place}</Text>
        </View>
      </View>
      <View style={s.acts}>
        <TouchableOpacity style={[s.act, s.flex, { backgroundColor: C.round }]} onPress={() => show(x.st)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={l(`Guardar o hotel de ${x.city || x.st}`, `Save the ${x.city || x.st} hotel`)}>
          <Text style={[TXT3.act, { color: C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Guardar o hotel', 'Save the hotel')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const back = <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />;
  const addLbl = l('Juntar', 'Add');
  const bare = !b.total && !b.up.length;
  const addBtn = bare ? null : <PillButton label={addLbl} onPress={() => show(null)} a11yLabel={l('Juntar um hotel', 'Add a hotel')} />;
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      {b.top ? (
        <HomeTop top={b.top} C={C} size={topGiant(b.top, winW - 2 * SPACE.lgPlus).size} l={l} left={back} right={addBtn} rightW={pillWidth(addLbl)} />
      ) : (
        // Sem pernoita marcada, ou na primeira vez, não há número em grande: o nome da página e uma frase.
        <View style={s.top}>
          <View style={s.topRow}>{back}<Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Hotéis', 'Hotels')}</Text>{addBtn}</View>
          <Text style={[TXT3.what, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{b.lead}</Text>
        </View>
      )}
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          {bare ? (
            <View style={s.empty}>
              <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{l('Ainda sem hotéis', 'No hotels yet')}</Text>
              <Text style={[TXT3.cardSub, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{l('A escala não tem pernoitas marcadas. Se já sabes um hotel onde costumas ficar, podes guardá-lo agora.', 'Your roster has no night stops coming up. If you already know a hotel you usually stay at, you can save it now.')}</Text>
              <WideButton label={l('Guardar um hotel', 'Save a hotel')} onPress={() => show(null)} style={s.emptyBtn} />
            </View>
          ) : null}
          {b.up.map((x) => (x.hotel ? nightCard(x) : missingCard(x)))}
          {b.rest.length && b.up.length ? <Text style={[TXT3.pill, s.heading]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{l('Sem pernoita marcada', 'No night stop coming up')}</Text> : null}
          {b.rest.map((x) => (
            <TouchableOpacity key={x.st} style={[s.card, s.row, { backgroundColor: C.neutral }]} onPress={() => show(x.st)} activeOpacity={0.7} accessibilityRole="button"
              accessibilityLabel={[x.name, x.st, x.sub, x.more ? moreTxt(x.more) : null].filter(Boolean).join(', ')} accessibilityHint={l('Abre o hotel', 'Opens the hotel')}>
              <Text style={[TXT3.lineVal, s.code, { color: C.ink }]} allowFontScaling={false}>{x.st}</Text>
              <View style={s.flex}>
                <Text style={[TXT3.lineVal, { color: C.ink }]} numberOfLines={3} maxFontSizeMultiplier={MAX}>{x.name}</Text>
                <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{x.sub}</Text>
                {x.more ? <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{moreTxt(x.more)}</Text> : null}
              </View>
              <Icon name="chevron" size={13} color={C.tabSub} />
            </TouchableOpacity>
          ))}
          {!b.total ? <Text style={[TXT3.cardSub, s.foot]} maxFontSizeMultiplier={MAX}>{l('As pernoitas vêm da tua escala. O nome, o telefone e a nota ficam só neste telemóvel.', 'Night stops come from your roster. The name, phone and note stay only on this phone.')}</Text> : null}
        </ScrollView>
      </View>
      <HotelSheet view visible={open} onClose={() => setOpen(false)} station={station} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  top: { paddingHorizontal: SPACE.lgPlus, paddingBottom: SPACE.xxl },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.sm, paddingBottom: SPACE.md, minHeight: 64 },
  sheet: { flex: 1, marginTop: -SPACE.lg, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  sheetIn: { paddingHorizontal: SPACE.md, paddingTop: SPACE.md, gap: SPACE.sm },
  card: { borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xs },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.md },
  date: { width: 36, alignItems: 'center', paddingTop: SPACE.sm, paddingBottom: SPACE.sm },
  names: { paddingVertical: SPACE.sm },
  note: { marginTop: SPACE.s },
  chev: { paddingTop: SPACE.md },
  acts: { flexDirection: 'row', gap: SPACE.sm, paddingBottom: SPACE.sm },
  act: { height: 44, borderRadius: RADIUS.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm, paddingHorizontal: SPACE.md },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub },
  heading: { color: C.tabSub, paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 60, paddingVertical: SPACE.sm },
  code: { width: 36, textAlign: 'center' },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub, borderRadius: RADIUS.xxl, padding: SPACE.lg, gap: SPACE.sm, marginTop: SPACE.xs },
  emptyBtn: { marginTop: SPACE.sm },
  foot: { color: C.tabSub, paddingHorizontal: SPACE.lg },
});
