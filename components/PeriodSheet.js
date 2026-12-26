// CrewPact · "Que período?" (design/relatorios-3.html, a pílula do mês da A, 2026-12-23): os meses com serviços feitos, o ano inteiro e os
// outros anos. Tocar escolhe e fecha; tocar noutro ano mostra os meses dele. Quem está na lista decide-o data/reportBoard.js.
//   <PeriodSheet visible onClose={…} list={(year) => reportPeriods({ year, … })} year="2026" onPick={(id) => …} lang={lang} />
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import Icon from './Icon';
import { CARD, TXT3, SPACE } from '../data/constants';
import { select } from '../data/haptics';

const W = CARD.auto;
const MAX = 1.3;

export default function PeriodSheet({ visible, onClose, list, year, onPick, lang = 'pt' }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { height: winH } = useWindowDimensions();
  const [yr, setYr] = useState(year);
  useEffect(() => { if (visible) setYr(year); }, [visible]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Só se conta com a folha aberta (contar o ano inteiro a cada letra escrita noutra folha era trabalho deitado fora); ao fechar fica a
  // última lista, para a folha não encolher enquanto desce.
  const fresh = useMemo(() => (visible && yr ? list(yr) : null), [visible, yr]);   // eslint-disable-line react-hooks/exhaustive-deps
  const kept = useRef({ rows: [], years: [] });
  if (fresh) kept.current = fresh;
  const p = kept.current;
  const row = (key, title, sub, right, onPress, a11y) => (
    <TouchableOpacity key={key} style={s.row} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} {...a11y}>
      <Text style={[TXT3.lineVal, s.flex, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{title}</Text>
      <Text style={[TXT3.cardSub, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{sub}</Text>
      <View style={s.end}>{right}</View>
    </TouchableOpacity>
  );
  return (
    <PeleSheet visible={visible} onClose={onClose} bg={W.sheet}>
      <SheetHeader card title={l('Que período?', 'Which period?')} sub={yr !== year ? yr : null} onClose={onClose} closeLabel={l('Fechar', 'Close')} style={s.head} />
      <ScrollView key={yr} style={{ maxHeight: Math.round(winH * 0.62) }} showsVerticalScrollIndicator={false}>
        {p.rows.map((x) => row(x.id, x.title, x.sub, x.on ? <Icon name="check" size={18} color={W.ink} /> : null, () => { select(); onPick(x.id); onClose(); }, { accessibilityState: { selected: x.on } }))}
        {p.years.map((x) => row(`y${x.year}`, x.year, x.sub, <Icon name="chevron" size={13} color={W.tabSub} />, () => { select(); setYr(x.year); }, { accessibilityHint: l('Mostra os meses desse ano', 'Shows the months of that year') }))}
      </ScrollView>
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 50, paddingVertical: SPACE.sm, borderBottomWidth: 1, borderBottomColor: CARD.rule },
  end: { width: 22, alignItems: 'flex-end' },
});
