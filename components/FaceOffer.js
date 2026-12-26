// CrewPact · "ABRIR COM O FACE ID?" (2026-12-24) — o A "uma folha por cima do Início" de design/bloqueio-3.html, escolhida pelo Nuno: a
// pergunta tem o tamanho que merece e a app vê-se por trás. Faz-se uma vez por conta, na abertura a seguir à primeira (App.js); fechar é
// responder "agora não", e muda-se no Perfil. Ligar experimenta o sensor uma vez. As palavras vêm de data/lockDoor.js · offerWords.
import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { WideButton } from './PillButton';
import Icon from './Icon';
import { say } from './Entrada';
import { askOwner, readSensor, lastSensor } from '../data/biometrics';
import { offerWords } from '../data/lockDoor';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { success, warning } from '../data/haptics';

const W = CARD.auto;
const MAX = 1.3;

export default function FaceOffer({ visible, lang, onEnable, onSkip }) {
  const [sensor, setSensor] = useState(() => lastSensor(lang));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let on = true; if (visible) readSensor(lang).then((x) => { if (on) setSensor(x); }); return () => { on = false; }; }, [visible, lang]);
  const w = offerWords(sensor, lang);
  const enable = async () => {
    if (busy) return;
    setBusy(true); setFailed(false);
    const v = await askOwner(t('lock.enablePrompt', lang), lang);
    setBusy(false);
    if (v === 'ok') { success(); onEnable(); return; }
    if (v !== 'cancel' && v !== 'away') { warning(); setFailed(true); say(w.failed); }   // cancelar não é falhar: a pergunta continua
  };
  return (
    <PeleSheet visible={visible} onClose={onSkip} bg={W.sheet}>
      <SheetHeader card title={w.title} onClose={onSkip} closeLabel={w.later} style={s.head} />
      <Text style={[TXT3.line, { color: W.soft }]} maxFontSizeMultiplier={MAX}>{w.why}</Text>
      <View style={s.rows}>
        {w.rows.map((r, i) => (
          <View key={r.title} style={[s.row, i ? s.rule : null]} accessible accessibilityLabel={`${r.title}, ${r.sub}`}>
            <View style={s.disc}><Icon name={r.icon} size={19} color={W.ink} /></View>
            <View style={s.flex}>
              <Text style={[TXT3.slimTitle, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{r.title}</Text>
              <Text style={[TXT3.cardSub, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{r.sub}</Text>
            </View>
          </View>
        ))}
      </View>
      <WideButton glyph={sensor.icon} label={w.on} onPress={enable} loading={busy} />
      <Text style={[TXT3.cardSub, s.foot, { color: failed ? W.ink : W.tabSub }]} maxFontSizeMultiplier={MAX} accessibilityLiveRegion="polite">{failed ? w.failed : w.foot}</Text>
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: SPACE.sm },
  flex: { flex: 1, minWidth: 0 },
  rows: { paddingTop: SPACE.s, paddingBottom: SPACE.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 60, paddingVertical: SPACE.sm },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARD.rule },
  disc: { width: 36, height: 36, borderRadius: RADIUS.pill, backgroundColor: W.neutral, alignItems: 'center', justifyContent: 'center' },
  foot: { textAlign: 'center', paddingTop: SPACE.md },
});
