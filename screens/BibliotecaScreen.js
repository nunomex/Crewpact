// CrewPact · A BIBLIOTECA (a opção A "por assunto" de design/biblioteca-3.html, escolhida pelo Nuno a 2026-12-24; antes, o carrossel
// escuro da pele antiga, um assunto de cada vez e só em português). O topo é o das páginas do Perfil: o voltar, o nome e uma frase. Na
// folha branca, três grupos em cartões pequenos: a lei, o teu acordo e os textos oficiais; cada linha diz o que lá está dentro. Tocar
// num assunto abre a folha dele com os valores da tua categoria (components/RuleSheet.js).
// A PROCURA vive no círculo do menu ("Procurar", data/menuDock.js): o topo passa a campo e a página aos resultados. A página não a repete.
// Imagens do Nuno: 3447 (as listas em cartões) · 3416 (os textos com a seta para fora). O que vai para onde e o que cada regra diz
// decide-o data/libraryBoard.js (puro, com teste); as citações conferem-se no texto oficial.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, Keyboard } from 'react-native';
import { Text, TextInput } from '../components/Text';
import Lead from '../components/Lead';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import PillButton from '../components/PillButton';
import RuleSheet, { TextRow } from '../components/RuleSheet';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { select } from '../data/haptics';
import useTabBarSpace from '../hooks/useTabBarSpace';
import useMenuPage from '../hooks/useMenuPage';
import { AppContext } from '../data/appContext';
import { libraryBoard, searchLibrary } from '../data/libraryBoard';
import { openLibraryLink } from '../data/library';

const C = CARD.auto;
const MAX = 1.3;

export default function BibliotecaScreen({ navigation }) {
  const { lang, crewType, company, ae, crewCategory, crewContract, lifestyle, instructorRated } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const tabSpace = useTabBarSpace();
  const b = useMemo(() => libraryBoard({ company, isPilot: crewType !== 'cabin', ae, category: crewCategory, contract: crewContract || '12/12', lifestyle, instructorRated, lang }),
    [company, crewType, ae, crewCategory, crewContract, lifestyle, instructorRated, lang]);

  const [finding, setFinding] = useState(false);
  const [q, setQ] = useState('');
  const field = useRef(null), list = useRef(null);
  const found = useMemo(() => searchLibrary(b, q), [b, q]);
  useMenuPage({ press: () => { if (finding) field.current?.focus(); else { select(); setFinding(true); } } });
  const stop = () => { Keyboard.dismiss(); setFinding(false); setQ(''); };
  useEffect(() => { list.current?.scrollTo({ y: 0, animated: false }); }, [finding, q]);

  // A folha: o que mostra fica guardado enquanto desce, para não se ver vazia.
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({});   // { subject, rule, texts, from: veio de um assunto }
  const show = (x) => { select(); Keyboard.dismiss(); setAt(x); setOpen(true); };
  const go = (r) => (r.to === 'link' ? (select(), openLibraryLink(r.url)) : show(r.to === 'texts' ? { texts: b.texts } : { subject: b.subjects.find((x) => x.id === r.key) }));

  const line = ({ key, title, sub, right, end, onPress, first, hint, role = 'button' }) => (
    <TouchableOpacity key={key} style={[s.row, first ? null : s.sep]} onPress={onPress} activeOpacity={0.6} accessibilityRole={role} accessibilityLabel={[title, right, sub].filter(Boolean).join(', ')} accessibilityHint={hint}>
      <View style={s.flex}>
        <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{title}</Text>
        {sub ? <Text style={[TXT3.slimSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{sub}</Text> : null}
      </View>
      {right ? <Text style={[TXT3.lineVal, s.right, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{right}</Text> : null}
      <Icon name={end} size={end === 'chevron' ? 13 : 15} color={C.neutralSub} />
    </TouchableOpacity>
  );
  const heading = (t) => <Text style={[TXT3.pill, s.heading]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{t}</Text>;

  const asked = q.trim();
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      <View style={s.top}>
        {finding ? (
          <View style={s.topRow}>
            <View style={[s.input, { backgroundColor: C.sheet }]}>
              <Icon name="search" size={16} color={C.tabSub} />
              <TextInput ref={field} autoFocus style={[s.inputTxt, { color: C.ink }]} value={q} onChangeText={setQ} placeholder={l('Folga, noite, SNC', 'Day off, night, SNC')} placeholderTextColor={C.tabSub}
                autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" maxFontSizeMultiplier={MAX} accessibilityLabel={l('Procurar na lei e no acordo', 'Search the law and the agreement')} />
            </View>
            <PillButton label={l('Fechar', 'Close')} hint={l('Fecha a procura', 'Closes the search')} onPress={stop} />
          </View>
        ) : (
          <>
            <View style={s.topRow}>
              <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />
              <Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Biblioteca', 'Library')}</Text>
            </View>
            <Lead text={b.lead} />
          </>
        )}
      </View>
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView ref={list} style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets>
          <Lead sheet text={finding ? null : b.lead} />
          {finding && asked ? (
            <>
              <Text style={[TXT3.pill, s.heading]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX}>
                {found.total === 0 ? l(`Nada com “${asked}”`, `Nothing for “${asked}”`) : found.total === 1 ? l('1 resultado', '1 result') : l(`${found.total} resultados`, `${found.total} results`)}
              </Text>
              {found.total === 0 ? <Text read style={[TXT3.cardSub, s.foot]}>{l('Experimenta a sigla da escala, como SNC, ou uma palavra só, como noite.', 'Try the roster code, like SNC, or a single word, like night.')}</Text> : null}
              {found.rules.length ? (
                <View style={[s.card, { backgroundColor: C.neutral }]}>
                  {found.rules.map((r, i) => line({ key: r.id, title: r.name, sub: r.line, right: r.value, end: 'chevron', first: !i, hint: l('Mostra como se conta', 'Shows how it counts'), onPress: () => show({ rule: r }) }))}
                </View>
              ) : null}
              {found.texts.length ? (
                <View style={[s.card, { backgroundColor: C.neutral }]}>{found.texts.map((x, i) => <TextRow key={x.key} x={x} first={!i} lang={lang} />)}</View>
              ) : null}
            </>
          ) : b.groups.map((g) => (
            <View key={g.key} style={s.group}>
              {heading(g.title)}
              <View style={[s.card, { backgroundColor: C.neutral }]}>
                {g.rows.map((r, i) => line({ key: r.key, title: r.title, sub: r.sub, end: r.to === 'link' ? 'arrow-diag' : 'chevron', first: !i, role: r.to === 'link' ? 'link' : 'button',
                  hint: r.to === 'link' ? l('Abre no navegador', 'Opens in the browser') : r.to === 'texts' ? l('Mostra as fontes oficiais', 'Shows the official sources') : l('Mostra as regras', 'Shows the rules'), onPress: () => go(r) }))}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
      <RuleSheet visible={open} onClose={() => setOpen(false)} lang={lang} subject={at.subject} rule={at.rule} texts={at.texts}
        onRule={(r) => setAt((p) => ({ ...p, rule: r }))} onBack={at.subject && at.rule ? () => { select(); setAt((p) => ({ subject: p.subject })); } : null} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  top: { paddingHorizontal: SPACE.lgPlus, paddingBottom: SPACE.xxl },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingTop: SPACE.sm, paddingBottom: SPACE.md, minHeight: 64 },
  input: { flex: 1, minWidth: 0, minHeight: 44, borderRadius: RADIUS.pill, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingHorizontal: SPACE.lg },
  inputTxt: { flex: 1, minWidth: 0, fontFamily: TXT3.line.fontFamily, fontSize: TXT3.line.fontSize, paddingVertical: SPACE.sm },
  sheet: { flex: 1, marginTop: -SPACE.lg, borderTopLeftRadius: RADIUS.sheet, borderTopRightRadius: RADIUS.sheet, overflow: 'hidden' },
  sheetIn: { paddingHorizontal: SPACE.md, paddingTop: SPACE.md, gap: SPACE.md },
  group: { gap: SPACE.s },
  heading: { color: C.tabSub, paddingHorizontal: SPACE.lg },
  card: { borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xxs },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 52, paddingVertical: SPACE.s },
  sep: { borderTopWidth: 1, borderTopColor: CARD.rule },
  right: { textAlign: 'right', maxWidth: '46%' },
  foot: { color: C.tabSub, paddingHorizontal: SPACE.lg },
});
