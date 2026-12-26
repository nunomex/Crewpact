// CrewPact · A FOLHA DA BIBLIOTECA (a opção A de design/biblioteca-3.html, escolhida pelo Nuno a 2026-12-24). Uma só folha com dois
// andares, para nunca abrir uma janela por cima de outra (no iOS dois Modals seguidos bloqueiam o ecrã):
//   · um ASSUNTO: as regras em linhas, com o valor da tua categoria à direita; tocar numa abre-a aqui mesmo, com "voltar" à esquerda;
//   · uma REGRA: o valor em grande, como se conta, um exemplo quando ajuda, e "Abrir o texto oficial" largo no fundo;
//   · TODOS OS TEXTOS: as fontes oficiais, cada uma abre no navegador.
// Segue a regra das folhas (docs/design-system.md §11): campos e linhas, sem cartões. Os textos vêm prontos de data/libraryBoard.js.
import React from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import Icon from './Icon';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { Field } from './Field';
import { WideButton } from './PillButton';
import { CARD, TXT3, SPACE } from '../data/constants';
import { openLibraryLink } from '../data/library';
import { select } from '../data/haptics';

const W = CARD.auto;
const MAX = 1.3;

export default function RuleSheet({ visible, onClose, subject = null, rule = null, texts = null, onRule, onBack = null, lang = 'pt' }) {
  const { height: winH } = useWindowDimensions();
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const max = { maxHeight: Math.round(winH * (rule ? 0.56 : 0.66)) };   // a regra tem ainda o botão largo por baixo
  const open = (url) => { select(); openLibraryLink(url); };
  if (!subject && !rule && !texts) return <PeleSheet visible={false} onClose={onClose} />;

  const head = (title, sub, back) => <SheetHeader card title={title} sub={sub} onBack={back} backLabel={l('Voltar', 'Back')} onClose={onClose} closeLabel={l('Fechar', 'Close')} style={s.head} />;
  let body;
  if (rule) {
    // O dinheiro com os cêntimos mais pequenos, como na Prova; duas pontas ("16,80 a 52,50 €") ficam por inteiro.
    const cents = /^(€?[\d\u00a0,]+)([.,]\d{2}\u00a0?€?)$/.exec(rule.value);
    body = (
      <>
        {head(rule.name, rule.where, onBack)}
        {/* a chave volta ao cimo quando se troca de regra */}
        <ScrollView key={rule.id} style={max} contentContainerStyle={s.body} showsVerticalScrollIndicator={false} bounces={false}>
          <View style={s.value} accessible accessibilityLabel={[rule.value, rule.tag, rule.per].filter(Boolean).join(', ')}>
            <Text style={[TXT3.stateTitle, { color: W.ink }]} maxFontSizeMultiplier={MAX}>
              {cents ? cents[1] : rule.value}{cents ? <Text style={[TXT3.cardNum, { color: W.tabSub }]}>{cents[2]}</Text> : null}
            </Text>
            {rule.tag || rule.per ? <Text style={[TXT3.what, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{[rule.tag, rule.per].filter(Boolean).join(', ')}</Text> : null}
          </View>
          <Field label={l('Como se conta', 'How it counts')} text={rule.how} last={!rule.example} />
          {rule.example ? <Field label={l('Exemplo', 'Example')} text={rule.example} last /> : null}
        </ScrollView>
        <WideButton glyph="arrow-diag" label={l('Abrir o texto oficial', 'Open the official text')} hint={l('Abre no navegador', 'Opens in the browser')} onPress={() => open(rule.url)} style={s.btn} />
      </>
    );
  } else if (subject) {
    body = (
      <>
        {head(subject.title, subject.sub, null)}
        <ScrollView style={max} contentContainerStyle={s.body} showsVerticalScrollIndicator={false} bounces={false}>
          {subject.rules.map((r, i) => (
            <TouchableOpacity key={r.id} style={[s.row, i ? s.sep : null]} onPress={() => { select(); onRule(r); }} activeOpacity={0.6} accessibilityRole="button"
              accessibilityLabel={[r.name, r.value, r.line].join(', ')} accessibilityHint={l('Mostra como se conta', 'Shows how it counts')}>
              <View style={s.flex}>
                <Text style={[TXT3.slimTitle, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{r.name}</Text>
                <Text style={[TXT3.slimSub, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{r.line}</Text>
              </View>
              <Text style={[TXT3.lineVal, s.right, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{r.value}</Text>
              <Icon name="chevron" size={13} color={W.tabSub} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </>
    );
  } else {
    body = (
      <>
        {head(l('Todos os textos', 'All the texts'), l('Só fontes oficiais. Abrem no navegador.', 'Official sources only. They open in the browser.'), null)}
        <ScrollView style={max} contentContainerStyle={s.body} showsVerticalScrollIndicator={false} bounces={false}>
          {texts.map((sec, k) => (
            <View key={sec.key}>
              <Text style={[TXT3.kind, s.sec, k ? s.secGap : null]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{sec.title}</Text>
              {sec.items.map((x, i) => <TextRow key={x.key} x={x} first={!i} lang={lang} />)}
            </View>
          ))}
        </ScrollView>
      </>
    );
  }
  return <PeleSheet visible={visible} onClose={onClose} bg={W.sheet}>{body}</PeleSheet>;
}

// Um texto oficial: o nome, o que é e a seta para fora (a imagem 3416). Serve a folha e os resultados da procura.
export function TextRow({ x, first = false, lang = 'pt' }) {
  return (
    <TouchableOpacity style={[s.row, first ? null : s.sep]} onPress={() => { select(); openLibraryLink(x.url); }} activeOpacity={0.6} accessibilityRole="link"
      accessibilityLabel={`${x.label}, ${x.sub}`} accessibilityHint={lang === 'en' ? 'Opens in the browser' : 'Abre no navegador'}>
      <View style={s.flex}>
        <Text style={[TXT3.slimTitle, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{x.label}</Text>
        <Text style={[TXT3.slimSub, { color: W.neutralSub }]} maxFontSizeMultiplier={MAX}>{x.sub}</Text>
      </View>
      <Icon name="arrow-diag" size={15} color={W.neutralSub} />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  head: { paddingHorizontal: 0, paddingTop: 0 },
  body: { paddingBottom: SPACE.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 56, paddingVertical: SPACE.sm },
  sep: { borderTopWidth: 1, borderTopColor: CARD.rule },
  right: { textAlign: 'right', maxWidth: '46%' },
  value: { gap: SPACE.xxs, paddingTop: SPACE.xs, paddingBottom: SPACE.sm },
  sec: { color: W.tabSub, paddingTop: SPACE.xs },
  secGap: { paddingTop: SPACE.lg },
  btn: { marginTop: SPACE.sm },
});
