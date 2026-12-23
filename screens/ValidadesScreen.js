// CrewPact · AS VALIDADES (a opção A "por data" de design/validades-3.html, escolhida pelo Nuno a 2026-12-23; antes, uma carteira que
// mostrava um documento de cada vez). O topo é o das abas (components/HomeCards.js · HomeTop) com o voltar à esquerda e "Juntar" à
// direita: o documento mais perto de caducar, com os dias em grande. Na folha branca, os cartões por data: a cor só no que caduca em
// 30 dias (laranja "!") ou já caducou (vermelho "✕"); o que caduca no mesmo dia fica junto. Imagens do Nuno: 3409 (a data grande à
// esquerda) · 3428 e 3447 (as listas agrupadas) · 3408 e 3462. O que vai para onde decide-o data/validityBoard.js (puro, com teste);
// juntar, corrigir e "Já renovei" são a folha components/ValiditySheet.js. As contas dos prazos não mudaram (data/validities.js).
import React, { useContext, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import PillButton, { WideButton } from '../components/PillButton';
import ValiditySheet, { annualDraft } from '../components/ValiditySheet';
import { HomeTop, pillWidth } from '../components/HomeCards';
import { topGiant } from '../data/homeCards';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { select, success, warning } from '../data/haptics';
import useTabBarSpace from '../hooks/useTabBarSpace';
import { AppContext } from '../data/appContext';
import { validityLabel } from '../data/validities';
import { validityBoard, formOf, renewFormOf } from '../data/validityBoard';

const C = CARD.auto;
const MAX = 1.3;

// A data grande à esquerda do cartão: o dia e o mês.
const DateCol = ({ g, ink, sub }) => (
  <View style={s.date}>
    <Text style={[TXT3.fact, { color: ink }]} allowFontScaling={false}>{g.day}</Text>
    <Text style={[TXT3.kind, { color: sub }]} allowFontScaling={false}>{g.mon}</Text>
  </View>
);
const Heading = ({ text }) => <Text style={[TXT3.pill, s.heading]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{text}</Text>;

export default function ValidadesScreen({ navigation }) {
  const { validities, rawValidities, addValidity, updateValidity, removeValidity, isPilot, lang, notify, remindersOn } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { width: winW } = useWindowDimensions();
  const tabSpace = useTabBarSpace();
  const [open, setOpen] = useState(false);
  const [init, setInit] = useState(null);
  const b = validityBoard(validities, { isPilot, lang });

  const byId = (id) => (validities || []).find((v) => v.id === id);
  const show = (x) => { select(); setInit(x); setOpen(true); };
  const add = () => show({ step: 'pick' });
  const edit = (id) => { const v = byId(id); if (v) show({ form: formOf(v, { isPilot }) }); };
  const renew = (id) => { const v = byId(id); if (v) show({ form: renewFormOf(v, { isPilot }) }); };
  const save = (id, item) => { if (id) updateValidity(id, item); else addValidity(item); setOpen(false); };
  const saveMany = (list) => { list.forEach(({ id, item }) => (id ? updateValidity(id, item) : addValidity(item))); setOpen(false); };   // "Fiz os quatro no mesmo dia"
  // DESFAZER em vez de confirmar (design/desfazer.html, 2026-07-15): apaga já e o aviso traz "Desfazer" durante 5 s. Repõe-se o
  // documento GRAVADO (não a vista da lei), com o mesmo id.
  const del = (id) => {
    const kept = (rawValidities || validities).find((v) => v.id === id);
    warning();
    removeValidity(id);
    setOpen(false);
    if (kept && notify) notify(l('Validade apagada', 'Item deleted'), validityLabel(kept.type, isPilot, lang), 'del', { label: l('Desfazer', 'Undo'), onPress: () => { success(); addValidity({ ...kept }); } });
  };

  // Uma linha de documento: o nome (com o que o distingue), o que se diz dele e a seta. Tocar abre-o para ver ou corrigir.
  const row = (it, { right = null, sub = null, first = false, when = null }) => (
    <TouchableOpacity key={it.id} style={[s.row, first ? null : s.rowRule]} onPress={() => edit(it.id)} activeOpacity={0.7} accessibilityRole="button"
      accessibilityLabel={[it.name, it.detail, when, right, sub].filter(Boolean).join(', ')} accessibilityHint={l('Abre o documento', 'Opens the document')}>
      <View style={s.flex}>
        <Text style={[TXT3.line, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{it.name}</Text>
        {it.detail || sub ? <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{[it.detail, sub].filter(Boolean).join(' · ')}</Text> : null}
      </View>
      {right ? <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{right}</Text> : null}
      <Icon name="chevron" size={13} color={C.tabSub} />
    </TouchableOpacity>
  );
  const whenOf = (g, band) => (band === 'expired' ? l(`caducou a ${g.day} ${g.mon}`, `expired ${g.day} ${g.mon}`) : l(`caduca a ${g.day} ${g.mon}`, `expires ${g.day} ${g.mon}`));

  // O cartão de cor: um documento → a barra "Já renovei"; vários no mesmo dia → uma linha por documento, cada um com o seu.
  const hotCard = (g) => {
    const one = g.items.length === 1, bad = g.band === 'expired';
    const mark = <View style={s.mark}><Text style={[TXT3.badge, { color: CARD.onCard }]} allowFontScaling={false}>{bad ? '✕' : '!'}</Text></View>;
    const name = (it) => (
      <TouchableOpacity style={[s.flex, s.hotName]} onPress={() => edit(it.id)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={[it.name, it.detail, whenOf(g, g.band), one ? g.note : null].filter(Boolean).join(', ')} accessibilityHint={l('Abre o documento', 'Opens the document')}>
        <Text style={[TXT3.slimTitle, { color: CARD.onCard }]} maxFontSizeMultiplier={MAX}>{it.name}</Text>
        {it.detail ? <Text style={[TXT3.slimSub, { color: CARD.onCardSub }]} maxFontSizeMultiplier={MAX}>{it.detail}</Text> : null}
        {one && g.note ? <Text style={[TXT3.slimSub, { color: CARD.onCardSub }]} maxFontSizeMultiplier={MAX}>{g.note}</Text> : null}
      </TouchableOpacity>
    );
    const done = (it, style) => (
      <TouchableOpacity style={[s.act, style]} onPress={() => renew(it.id)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={l(`Já renovei: ${it.name}`, `I renewed it: ${it.name}`)}>
        <Text style={[TXT3.act, { color: CARD.onCard }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Já renovei', 'I renewed it')}</Text>
      </TouchableOpacity>
    );
    return (
      <View key={g.iso} style={[s.card, { backgroundColor: bad ? C.stop : C.alert }]}>
        <View style={s.cardRow}>
          <DateCol g={g} ink={CARD.onCard} sub={CARD.onCardSub} />
          {one ? name(g.items[0]) : <Text style={[TXT3.slimSub, s.flex, s.manyNote, { color: CARD.onCardSub }]} maxFontSizeMultiplier={MAX}>{[l(`${g.items.length} documentos`, `${g.items.length} documents`), g.note].filter(Boolean).join(' · ')}</Text>}
          {mark}
        </View>
        {one ? done(g.items[0]) : g.items.map((it) => <View key={it.id} style={s.hotRow}>{name(it)}{done(it, s.actSmall)}</View>)}
        {g.annual ? (
          <TouchableOpacity style={[s.act, s.actFour]} onPress={() => show({ form: annualDraft() })} activeOpacity={0.8} accessibilityRole="button">
            <Text style={[TXT3.act, { color: CARD.onCard }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Fiz os quatro no mesmo dia', 'I did all four on the same day')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const back = <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />;
  const addLbl = l('Juntar', 'Add');
  const addBtn = b.total ? <PillButton label={addLbl} onPress={add} a11yLabel={l('Juntar um documento', 'Add a document')} /> : null;
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      {b.top ? (
        <HomeTop top={b.top} C={C} size={topGiant(b.top, winW - 2 * SPACE.lgPlus).size} l={l} left={back} right={addBtn} rightW={pillWidth(addLbl)} />
      ) : (
        // Sem nenhuma data não há número em grande: o nome da página e uma frase.
        <View style={s.top}>
          <View style={s.topRow}>{back}<Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Validades', 'Currency')}</Text>{addBtn}</View>
          <Text style={[TXT3.what, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{b.lead || l('Escreves a data uma vez; a app avisa antes de caducar.', 'Enter the date once; the app warns you before it expires.')}</Text>
        </View>
      )}
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          {!b.total ? (
            <>
              <View style={s.empty}>
                <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{l('Ainda sem documentos', 'No documents yet')}</Text>
                <Text style={[TXT3.cardSub, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{isPilot
                  ? l('O médico, a licença, as qualificações e os controlos do operador. Só as datas e, se quiseres, o número: nenhuma foto, nenhum ficheiro.', 'Your medical, licence, ratings and operator checks. Only the dates and, if you like, the number: no photos, no files.')
                  : l('O médico, o passaporte e os refrescamentos anuais. Só as datas e, se quiseres, o número: nenhuma foto, nenhum ficheiro.', 'Your medical, passport and annual recurrents. Only the dates and, if you like, the number: no photos, no files.')}</Text>
                <WideButton label={l('Juntar o primeiro', 'Add the first one')} onPress={add} style={s.emptyBtn} />
              </View>
              <Text style={[TXT3.cardSub, s.foot]} maxFontSizeMultiplier={MAX}>{remindersOn
                ? l('A app avisa 30 dias antes, 7 dias antes e no próprio dia.', 'The app warns you 30 days before, 7 days before and on the day.')
                : l('O Início mostra o que caduca em 30 dias. Para receberes também um aviso no telemóvel, liga os lembretes no Perfil.', 'Home shows what expires within 30 days. To also get a phone alert, turn on reminders in Profile.')}</Text>
            </>
          ) : null}
          {b.hot.map(hotCard)}
          {b.undated.length ? (
            <>
              <Heading text={l('Falta a data', 'No date yet')} />
              <View style={[s.card, s.dashed]}>{b.undated.map((it, i) => row(it, { sub: it.missing, first: i === 0 }))}</View>
            </>
          ) : null}
          {b.groups.map((g) => (
            <React.Fragment key={g.iso}>
              {g.year ? <Heading text={g.year} /> : null}
              <View style={[s.card, s.cardRow, { backgroundColor: C.neutral }]}>
                <DateCol g={g} ink={C.ink} sub={C.neutralKind} />
                <View style={s.flex}>{g.items.map((it, i) => row(it, { right: i === 0 ? g.days : null, first: i === 0, when: whenOf(g, 'valid') }))}</View>
              </View>
            </React.Fragment>
          ))}
          {b.refs.length ? (
            <>
              <Heading text={l('Não expira', 'No expiry')} />
              <View style={[s.card, { backgroundColor: C.neutral }]}>{b.refs.map((it, i) => row(it, { right: it.number, first: i === 0 }))}</View>
            </>
          ) : null}
        </ScrollView>
      </View>
      <ValiditySheet visible={open} init={init} onClose={() => setOpen(false)} onSave={save} onSaveMany={saveMany} onDelete={del} />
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
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 44, paddingVertical: SPACE.sm },
  rowRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARD.rule },
  mark: { width: 24, height: 24, borderRadius: RADIUS.pill, backgroundColor: CARD.dur, alignItems: 'center', justifyContent: 'center', marginTop: SPACE.sm },
  hotName: { minHeight: 44, justifyContent: 'center', paddingVertical: SPACE.s },
  manyNote: { paddingTop: SPACE.md },
  hotRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 52, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARD.onCardTrack },
  act: { height: 44, borderRadius: RADIUS.lg, backgroundColor: CARD.act, alignItems: 'center', justifyContent: 'center', marginBottom: SPACE.sm, paddingHorizontal: SPACE.md },
  actSmall: { marginBottom: 0 },
  actFour: { marginTop: SPACE.sm },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub },
  heading: { color: C.tabSub, paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub, borderRadius: RADIUS.xxl, padding: SPACE.lg, gap: SPACE.sm, marginTop: SPACE.xs },
  emptyBtn: { marginTop: SPACE.sm },
  foot: { color: C.tabSub, paddingHorizontal: SPACE.lg },
});
