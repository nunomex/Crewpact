// "GUIAS DA APP" (no Perfil): os sinais que as guias ensinam, para rever a qualquer altura (a 2 de design/guia-inicio-3.html, 2026-12-26;
// docs/guias.md, regra 4). A folha é a da ideia 3 do mesmo esboço: um desenho por linha (Mobbin: Venmo). Os três sinais do Início leem-se
// aqui; a legenda da Escala abre-se lá, sobre o mês verdadeiro.
import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from './Text';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import Icon from './Icon';
import { DotRule, DOTS, dotsTop } from './HomeCards';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';

const C = CARD.auto, MAX = 1.3;

const Row = ({ sign, title, sub, first, onPress }) => {
  const Box = onPress ? TouchableOpacity : View;
  return (
    <Box style={[s.row, first ? null : s.rule]} {...(onPress ? { onPress, activeOpacity: 0.7, accessibilityRole: 'button' } : { accessible: true })} accessibilityLabel={`${title}. ${sub}`}>
      <View style={s.sign}>{sign}</View>
      <View style={s.txt}>
        <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{title}</Text>
        <Text style={[TXT3.cardSub, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{sub}</Text>
      </View>
      {onPress ? <View style={s.go}><Icon name="chevron" size={14} color={C.tabSub} /></View> : null}
    </Box>
  );
};

// onLegend = abre a Escala com os balões da legenda (null: o mês não tem serviços, não há o que mostrar)
export default function GuidesSheet({ visible, onClose, onClosed, onLegend, l }) {
  return (
    <PeleSheet visible={visible} onClose={onClose} onClosed={onClosed} bg={C.sheet}>
      <SheetHeader card title={l('Guias da app', 'App guides')} onClose={onClose} closeLabel={l('Fechar', 'Close')} />
      <Row first title={l('Número sublinhado', 'Underlined number')} sub={l('Toca para veres a conta e a lei.', 'Tap to see the sum and the law.')}
        sign={<View><Text style={[TXT3.fact, { color: C.ink }]} allowFontScaling={false}>17:30</Text><DotRule color={C.ink} d={DOTS.fact.d} pitch={DOTS.fact.pitch} style={s.dots} /></View>} />
      <Row title={l('Linha tracejada', 'Dashed line')} sub={l('A app não tem a certeza, e não adivinha. Toca para veres porquê.', 'The app is not sure, and won’t guess. Tap to see why.')}
        sign={<View style={s.dash} />} />
      <Row title={l('Simular', 'Simulate')} sub={l('Antes de aceitares um serviço ou uma troca, vê se cumpre os limites e quanto recebes.', 'Before you accept a duty or a swap, see if it is within limits and what it pays.')}
        sign={<View style={s.sim}><Icon name="gauge" size={22} color={C.sheet} /></View>} />
      {onLegend ? (
        <Row title={l('Os sinais da Escala', 'The Schedule signs')} sub={l('Um balão em cada sinal do teu mês.', 'A note on each sign in your month.')} onPress={onLegend}
          sign={<View style={s.ring}><Text style={[TXT3.pill, { color: C.ink }]} allowFontScaling={false}>14</Text></View>} />
      ) : null}
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.lg, paddingVertical: SPACE.lg },
  rule: { borderTopWidth: 1, borderTopColor: CARD.rule },
  sign: { width: 72, alignItems: 'center' },
  txt: { flex: 1, minWidth: 0, gap: SPACE.xxs },
  go: { alignSelf: 'center' },
  dots: { left: 0, right: 0, top: dotsTop(TXT3.fact.lineHeight, TXT3.fact.fontSize, DOTS.fact.below) },
  dash: { width: 64, height: 36, borderRadius: RADIUS.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.neutralKind, backgroundColor: C.neutral },
  sim: { width: 44, height: 44, borderRadius: RADIUS.pill, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 40, height: 40, borderRadius: RADIUS.pill, borderWidth: 4, borderColor: C.flight, alignItems: 'center', justifyContent: 'center' },
});
