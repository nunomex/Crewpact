// A CONTA POR APAGAR (2026-12-24) — o A "os dias em grande" de design/bloqueio-3.html, escolhido pelo Nuno: quem pediu para apagar a conta e
// voltou a entrar dentro dos 7 dias vê quanto falta, como nas Validades, e o que acontece em cada caso. O laranja está só no que se perde
// (o mapa B). O que diz decide-o data/deletionBoard.js (golden test:lock). Aparece no lugar da app (App.js) até se escolher.
// Manter = cancelar o apagamento no servidor; sair = deixar correr o prazo. Prazo terminado: só se sai (o servidor recusa).
import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { HomeTop } from '../components/HomeCards';
import { StepNote, entradaTxt as E, say } from '../components/Entrada';
import { WideButton } from '../components/PillButton';
import { topGiant } from '../data/homeCards';
import { deletionBoard } from '../data/deletionBoard';
import { reactivateAccount } from '../data/auth';
import { success, warning } from '../data/haptics';
import useDark, { cardsFor } from '../hooks/useDark';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';

const MAX = 1.3;

export default function ReactivateScreen({ deletionAt, onReactivated, onDismiss, lang }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const C = cardsFor(useDark());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [expired, setExpired] = useState(false);
  const b = deletionBoard({ deletionAt, now: new Date(), lang, expired });

  const keep = async () => {
    if (busy) return;
    setBusy(true); setErr('');
    const res = await reactivateAccount(lang);
    setBusy(false);
    if (!res.ok) {
      warning();
      if (!res.expired) { setErr(res.error); return; }
      setExpired(true);   // o prazo acabou entretanto: o ecrã muda todo, e diz-se em voz alta
      const [c] = deletionBoard({ deletionAt, now: new Date(), lang, expired: true }).cards;
      say(`${c.title}. ${c.sub}`);
      return;
    }
    success();
    onReactivated && onReactivated(res.user);
  };

  const fill = { alert: C.alert, stop: C.stop, calm: C.neutral };
  return (
    <View style={[s.root, { backgroundColor: C.desk, paddingTop: insets.top }]}>
      <StatusBar style="auto" />
      <HomeTop top={b.top} C={C} size={topGiant(b.top, winW - 2 * SPACE.lgPlus).size} l={l} rightW={0} right={null}
        left={<Text style={[TXT3.slimTitle, { color: C.ink }]} allowFontScaling={false}>CrewPact</Text>} />
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView style={s.flex} contentContainerStyle={s.in} showsVerticalScrollIndicator={false}>
          {b.cards.map((c) => {
            const calm = c.tone === 'calm', ink = calm ? C.ink : CARD.onCard;
            return (
              <View key={c.title} style={[s.card, { backgroundColor: fill[c.tone] }]} accessible accessibilityLabel={`${c.title}. ${c.sub}`}>
                <View style={[s.mark, { backgroundColor: calm ? C.round : CARD.dur }]}><Text style={[TXT3.badge, { color: ink }]} allowFontScaling={false}>{c.glyph}</Text></View>
                <View style={s.flex}>
                  <Text style={[TXT3.slimTitle, { color: ink }]} maxFontSizeMultiplier={MAX}>{c.title}</Text>
                  <Text style={[TXT3.slimSub, { color: calm ? C.neutralSub : CARD.onCardSub }]} maxFontSizeMultiplier={MAX}>{c.sub}</Text>
                </View>
              </View>
            );
          })}
          {b.note ? <Text style={[TXT3.cardSub, s.note, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{b.note}</Text> : null}
          {err ? <StepNote tone="stop" style={s.note}>{err}</StepNote> : null}
        </ScrollView>
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, SPACE.md) }]}>
          {b.keep ? (
            <>
              <WideButton label={b.act} onPress={keep} loading={busy} />
              <TouchableOpacity style={s.exit} onPress={onDismiss} disabled={busy} hitSlop={{ top: SPACE.s, bottom: SPACE.s, left: SPACE.lg, right: SPACE.lg }} accessibilityRole="button">
                <Text style={E.link} maxFontSizeMultiplier={MAX}>{b.exit}</Text>
              </TouchableOpacity>
            </>
          ) : <WideButton label={b.exit} onPress={onDismiss} />}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  sheet: { flex: 1, marginTop: -SPACE.lg, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  in: { paddingHorizontal: SPACE.md, paddingTop: SPACE.md, paddingBottom: SPACE.lg, gap: SPACE.sm },
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.md, borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md },
  mark: { width: 24, height: 24, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  note: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  footer: { paddingHorizontal: SPACE.lgPlus, paddingTop: SPACE.sm, gap: SPACE.md },
  exit: { alignSelf: 'center', minHeight: 32, justifyContent: 'center' },
});
