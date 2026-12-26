// CrewPact · A folha de um caso das Mudanças da escala (a opção A de design/mudancas-3.html, escolhida pelo Nuno a 2026-12-23): o que mudou,
// duas perguntas de sim ou não no lugar da frase comprida da lei, o que as respostas querem dizer, e o botão. As palavras e as regras vêm de
// data/changesBoard.js (`claimSheet`, golden test:changes); aqui só se desenha.
//
//   <ClaimSheet visible sheet={claimSheet(…)} lang onAnswer={(k, v) => …} onAct={(act) => …} onClose={…} />
//   onAct: 'proof' (fazer a prova) · 'out' (tirar da lista) · 'unlog' (tirar do mês)
import React, { useRef } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { WideButton } from './PillButton';
import Icon from './Icon';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { select } from '../data/haptics';
import { t } from '../data/i18n';

const W = CARD.auto;
const MAX = 1.3;

// O antes riscado, a seta e o depois; à direita, o que mudou e quanto. A mesma linha no cartão laranja e na folha.
export function ChangeRow({ change: c, ink = W.ink, sub = W.neutralSub, lang = 'pt' }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  return (
    <View style={s.chg} accessible accessibilityLabel={l(`${c.what}: estava ${c.from}, passou a ${c.to}, ${c.by}`, `${c.what}: was ${c.from}, now ${c.to}, ${c.by}`)}>
      <View style={s.col}>
        <Text style={[TXT3.kind, { color: sub }]} maxFontSizeMultiplier={MAX}>{l('estava', 'was')}</Text>
        <Text style={[TXT3.fact, s.was, { color: ink }]} maxFontSizeMultiplier={MAX}>{c.from}</Text>
      </View>
      <Icon name="arrow-r" size={18} color={ink} />
      <View style={s.col}>
        <Text style={[TXT3.kind, { color: sub }]} maxFontSizeMultiplier={MAX}>{l('passou a', 'now')}</Text>
        <Text style={[TXT3.fact, { color: ink }]} maxFontSizeMultiplier={MAX}>{c.to}</Text>
      </View>
      <View style={[s.col, s.end]}>
        <Text style={[TXT3.kind, s.right, { color: sub }]} maxFontSizeMultiplier={MAX}>{c.what}</Text>
        <Text style={[TXT3.slimTitle, s.right, { color: ink }]} maxFontSizeMultiplier={MAX}>{c.by}</Text>
      </View>
    </View>
  );
}

export default function ClaimSheet({ visible, sheet, lang = 'pt', onAnswer, onAct, onClose }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { height: winH } = useWindowDimensions();
  const last = useRef(null);
  if (sheet) last.current = sheet;   // ao fechar, a folha desce com o que tinha
  const d = sheet || last.current;
  if (!d) return null;
  const pick = (q, v, label) => {
    const on = q.v === v;
    return (
      <TouchableOpacity key={v} onPress={() => { select(); onAnswer(q.k, v); }} activeOpacity={0.7} style={[s.yn, { backgroundColor: on ? W.ink : W.round }]}
        accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} accessibilityHint={q.t}>
        <Text style={[TXT3.act, { color: on ? W.sheet : W.ink }]} allowFontScaling={false}>{label}</Text>
      </TouchableOpacity>
    );
  };
  return (
    <PeleSheet visible={visible} onClose={onClose} bg={W.sheet}>
      <SheetHeader card title={d.title.replace(/ (\S+)$/, '\u00a0$1')} titleLines={2} sub={d.sub} onClose={onClose} closeLabel={t('common.close', lang)} style={s.head} />
      <ScrollView style={{ maxHeight: Math.round(winH * 0.6) }} contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.card}><ChangeRow change={d.change} lang={lang} /></View>
        {d.note ? <Text style={[TXT3.cardSub, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{d.note}</Text> : null}
        {d.qs.map((q) => (
          <View key={q.k} style={s.q}>
            <View style={s.flex}>
              <Text style={[TXT3.slimTitle, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{q.t}</Text>
              <Text style={[TXT3.cardSub, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{q.s}</Text>
            </View>
            <View style={s.yns} accessibilityRole="radiogroup">{pick(q, 'y', l('Sim', 'Yes'))}{pick(q, 'n', l('Não', 'No'))}</View>
          </View>
        ))}
        <Text style={[TXT3.cardSub, s.verdict]} maxFontSizeMultiplier={MAX} accessibilityLiveRegion="polite">{d.verdict}</Text>
      </ScrollView>
      {d.cta ? <WideButton label={d.cta.label} disabled={!!d.cta.off} glyph={d.cta.act === 'proof' ? 'doc' : undefined} onPress={() => onAct(d.cta.act)} style={s.wide} /> : null}
      {d.unlog ? <WideButton outline label={d.unlog} onPress={() => onAct('unlog')} style={s.wide} /> : null}
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  flex: { flex: 1, minWidth: 0, gap: SPACE.xxs },
  body: { gap: SPACE.md, paddingBottom: SPACE.sm },
  card: { borderRadius: RADIUS.xl, backgroundColor: W.neutral, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md },
  chg: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  col: { gap: SPACE.xxs },
  end: { flex: 1, minWidth: 0, alignItems: 'flex-end' },
  right: { textAlign: 'right' },
  was: { textDecorationLine: 'line-through', opacity: 0.62 },
  q: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.md, paddingBottom: SPACE.md, borderBottomWidth: 1.5, borderBottomColor: CARD.rule },
  yns: { flexDirection: 'row', gap: SPACE.s },
  yn: { height: 44, minWidth: 52, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  verdict: { color: W.tabSub, minHeight: 2 * TXT3.cardSub.lineHeight },   // o lugar de duas linhas: a folha não salta quando a resposta muda a frase
  wide: { marginTop: SPACE.sm },
});
