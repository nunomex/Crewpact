// CrewPact · Os calendários do telemóvel, para escolher o da escala: cada um numa linha com a cor dele no quadradinho e o visto a tinta no
// escolhido. A MESMA lista na folha "Escolher calendário" (components/CalendarPickerSheet.js) e na da companhia (CompanySheet.js).
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from './Text';
import Icon from './Icon';
import MarkRow from './MarkRow';
import { listCalendars } from '../data/calendar';
import { select } from '../data/haptics';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';

const W = CARD.auto;

// `onPick({ id, title })` ao tocar · `onLoad(lista)` quando a lista chega.
export default function CalendarList({ selected, onPick, onLoad, lang }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const [cals, setCals] = useState(null);   // null = a carregar; [] = sem calendários
  useEffect(() => {
    let on = true;
    const done = (list) => { if (!on) return; setCals(list); if (onLoad) onLoad(list); };
    listCalendars().then((list) => done(list || [])).catch(() => done([]));
    return () => { on = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (cals == null) return <View style={s.center}><ActivityIndicator color={W.tabSub} /></View>;
  if (!cals.length) return <View style={s.center}><Text style={[TXT3.text, s.centerTxt]}>{l('Não há calendários neste telemóvel.', 'No calendars on this phone.')}</Text></View>;
  return cals.map((c, i) => {
    const on = selected === c.id;
    return (
      <MarkRow key={c.id} first={i === 0} mark={{ dot: c.color || W.round }} onPress={() => { select(); onPick({ id: c.id, title: c.title }); }}
        a11yRole="radio" a11yState={{ selected: on }} a11yLabel={[c.title, c.source].filter(Boolean).join('. ')}
        title={c.title} sub={c.source ? `${c.source}${c.allowsModifications ? '' : ` · ${l('só leitura', 'read-only')}`}` : null}
        right={<View style={[s.tick, on ? { backgroundColor: W.ink, borderColor: W.ink } : { borderColor: CARD.rule }]}>{on ? <Icon name="check" size={13} color={W.sheet} /> : null}</View>} />
    );
  });
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: SPACE.xxl },
  centerTxt: { color: W.tabSub, textAlign: 'center' },
  tick: { width: 24, height: 24, borderRadius: RADIUS.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
