// CrewPact · As respostas do perfil numa lista: a companhia, a base (com procura), a categoria, o contrato e a frota. A MESMA lista na
// primeira vez (screens/FirstRunScreen.js) e na página "Companhia" (components/CompanySheet.js): tocar numa opção escolhe. As perguntas
// de cada companhia vêm de data/firstRun.js (profileShape). A data tem a roda própria, em cada folha.
import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput } from './Text';
import { getLocales } from 'expo-localization';
import Icon from './Icon';
import { ChoiceCard } from './SettingParts';
import { itemsOf } from '../data/optLabels';
import { basesByCountry } from '../data/firstRun';
import { isRosterPending, isRosterTrial } from '../data/rosterCodes';
import { countryName, baseCityName } from '../data/countries';
import { tx } from '../data/i18n';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';

const C = CARD.auto;
const MAX = 1.3;

// As opções da categoria, do contrato e da frota, com os nomes do acordo.
export function choicesOf({ ae, hasFleet }, lang) {
  return {
    crewCategory: ae ? itemsOf(ae.CATEGORIES, ae.categoryLabel, lang) : [],
    crewContract: ae ? itemsOf(ae.CONTRACTS, ae.contractLabel, lang) : [],
    crewFleet: hasFleet ? itemsOf(ae.FLEETS, ae.fleetLabel, lang) : [],
  };
}
export const cityOf = (shape, code, lang) => baseCityName(code, shape.companyBases.find((x) => x.code === code)?.city, lang);

// `k` = a pergunta aberta · `maxH` = a altura da lista. Com `key={k}` a procura começa vazia em cada uma.
export function AnswerList({ k, draft, shape, airlines = [], countries, lang, maxH, onPick }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const [query, setQuery] = useState('');
  if (k === 'base') {
    const deviceCC = getLocales?.()[0]?.regionCode || null;
    const groups = basesByCountry(shape.companyBases, { query, deviceCC, nameOf: (b) => baseCityName(b.code, b.city, lang), countryOf: (cc) => countryName(cc, lang, countries) });
    return (
      <>
        <View style={s.search}>
          <Icon name="search" size={16} color={C.tabSub} />
          <TextInput value={query} onChangeText={setQuery} style={[TXT3.line, s.searchIn]} placeholder={l('Procurar cidade ou código', 'Search city or code')} placeholderTextColor={C.tabSub}
            autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" accessibilityLabel={l('Procurar base', 'Search base')} />
        </View>
        <ScrollView style={{ maxHeight: maxH - 60 }} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {groups.map((g) => (
            <ChoiceCard key={g.cc} l={l} title={countryName(g.cc, lang, countries)} items={g.items.map((b) => ({ id: b.code, code: b.code, label: b.name, sub: b.seasonal ? l('base sazonal', 'seasonal base') : null }))}
              isSel={(id) => draft.base === id} onPick={(id) => onPick('base', id)} />
          ))}
          {groups.length ? null : <Text style={[TXT3.text, s.note]} maxFontSizeMultiplier={MAX}>{query.trim() ? l(`Nenhuma base com "${query.trim()}".`, `No base matches "${query.trim()}".`) : l('Não tenho as bases desta companhia. Vê a ligação à internet.', 'I don’t have this airline’s bases. Check your connection.')}</Text>}
        </ScrollView>
      </>
    );
  }
  if (k === 'company' && airlines.length) {
    // Só se escolhe a companhia cuja escala a app já sabe ler. As outras ficam à vista num cartão à parte (quem não vê a sua pensa que a
    // app não é para ele), sem escolha. Em desenvolvimento (Expo Go) a TAP deixa-se escolher, com a etiqueta TESTE, para o ensaio dela.
    const dev = typeof __DEV__ !== 'undefined' && __DEV__;
    const open = airlines.filter((a) => !isRosterPending(a) || (dev && isRosterTrial(a))), soon = airlines.filter((a) => !open.includes(a));
    const isSel = (id) => draft.company === id;
    return (
      <ScrollView style={{ maxHeight: maxH }} contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
        <ChoiceCard l={l} items={open.map((a) => ({ id: a.id, label: a.name, tag: isRosterPending(a) ? l('TESTE', 'TEST') : null }))} isSel={isSel} onPick={(id) => onPick(k, id)} />
        {soon.length ? <ChoiceCard l={l} title={l('Em breve', 'Coming soon')} items={soon.map((a) => ({ id: a.id, label: a.name, disabled: true }))} isSel={isSel} /> : null}
        {soon.length ? <Text style={[TXT3.cardSub, s.note, s.under]} maxFontSizeMultiplier={MAX}>{l('A app ainda não lê a escala destas companhias.', 'The app can’t read these airlines’ rosters yet.')}</Text> : null}
      </ScrollView>
    );
  }
  if (k === 'company') {
    return <Text style={[TXT3.text, s.note, s.list]} maxFontSizeMultiplier={MAX}>{l('Não tenho a lista das companhias. Vê a ligação à internet e volta a abrir a app.', 'I don’t have the airline list. Check your connection and reopen the app.')}</Text>;
  }
  const items = (choicesOf(shape, lang)[k] || []).map((it) => ({ ...it, label: tx(it.label, lang) }));
  return (
    <ScrollView style={{ maxHeight: maxH }} contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
      <ChoiceCard l={l} items={items} isSel={(id) => draft[k] === id} onPick={(id) => onPick(k, id)} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  list: { gap: SPACE.md, paddingBottom: SPACE.lg },
  note: { color: C.tabSub },
  under: { paddingHorizontal: SPACE.lg },
  search: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, height: 44, borderRadius: RADIUS.pill, backgroundColor: C.neutral, paddingHorizontal: SPACE.lg, marginBottom: SPACE.md },
  searchIn: { flex: 1, color: C.ink },
});
