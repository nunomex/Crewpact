// CrewPact · O campo das folhas (2026-11-14 — esboços design/hotel-form.html F2 e design/prova-campos.html PA, escolhidos pelo Nuno).
//
// A REGRA: nas FOLHAS que sobem por cima (Prova, Hotel, Evento, Validades…) os dados são CAMPOS — rótulo pequeno, valor grande e um
// fio por baixo, como uma ficha dos Contactos do iPhone (a imagem 3417 do Nuno); os CARTÕES ficam nos ECRÃS (Início, Escala,
// Detalhe, Números). Uma peça para ler (`Field`) e para escrever (`FieldInput`), com as mesmas medidas:
//   rótulo `TXT3.kind` (11, maiúsculas) a cinzento · valor 20 (`TXT3.fact`, sem lineHeight no campo de escrever) · fio 1,5 na cor
//   dos fios, a tinta no campo onde se escreve, vermelho no que falta (com a frase do erro por baixo).
//
//   <Field label="Artigo" value="ORO.FTL.205(b)" />
//   <Field label="Neste serviço" value="02:00 (+1)" big />
//   <Field label="A regra · resumo da app" text="Aclimatado, …" />
//   <FieldInput label="Nome do hotel" value={name} onChangeText={setName} error={attempted && !name ? 'Falta o nome.' : null} />
import React, { forwardRef, useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text, TextInput } from './Text';
import Icon from './Icon';
import MonthYearWheel from './MonthYearWheel';
import { CARD, TXT3, SPACE } from '../data/constants';

const W = CARD.auto;

// Ler. `big` = o número da folha (34, `TXT3.unit`); `text` = um parágrafo (a regra) no lugar do valor; `children` = um valor feito
// à mão (o dinheiro com os cêntimos mais pequenos); `a11y` = o que o VoiceOver lê quando os `children` dizem mais do que o valor
// (o campo é lido como um só elemento: sem isto, o que está dentro não se ouve).
export function Field({ label, value, big = false, text, color, children, last = false, sub = null, a11y = null }) {
  if (value == null && !text && !children) return null;
  return (
    <View style={[s.field, last ? s.last : null]} accessible accessibilityLabel={`${label}: ${a11y || [text || value, sub].filter(Boolean).join(', ')}`}>
      <Text style={[TXT3.kind, s.label]}>{label}</Text>
      {children || (text
        ? <Text read style={[TXT3.line, s.text]}>{text}</Text>
        : <Text style={[big ? TXT3.unit : s.value, { color: color || W.ink }]} allowFontScaling={!big}>{value}</Text>)}
      {sub ? <Text style={[TXT3.cardSub, s.label]}>{sub}</Text> : null}
    </View>
  );
}

// Ler e agir: o campo inteiro é o botão, com o ícone num círculo à direita (a imagem 3417: o telefone liga, o mapa abre). `empty` = o
// que se lê, mais leve, quando ainda não há valor ("Juntar o telefone"); `small` = um valor que não é o principal (15).
export function FieldAction({ label, value, empty, glyph, onPress, hint, small = false }) {
  return (
    <TouchableOpacity style={[s.field, s.actRow]} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`${label}: ${value || empty}`} accessibilityHint={hint}>
      <View style={s.dateMain}>
        <Text style={[TXT3.kind, s.label]} maxFontSizeMultiplier={1.3}>{label}</Text>
        <Text style={[value && !small ? s.value : TXT3.line, { color: value ? W.ink : W.tabSub }]} maxFontSizeMultiplier={1.3}>{value || empty}</Text>
      </View>
      <View style={s.actIc}><Icon name={glyph} size={17} color={W.ink} /></View>
    </TouchableOpacity>
  );
}

// Escolher: o campo inteiro abre a lista (ou a roda, com `open`). `empty` = o que se lê enquanto não há valor; `a11y` = o valor por extenso
// quando à vista está só o código ("FA").
export function FieldPick({ label, value, empty, a11y, onPress, hint, open, error, disabled = false, style }) {
  return (
    <TouchableOpacity style={[s.field, s.actRow, open ? s.focus : null, error ? s.err : null, style]} onPress={onPress} disabled={disabled} activeOpacity={0.7}
      accessibilityRole="button" accessibilityState={{ disabled, ...(open == null ? {} : { expanded: !!open }) }} accessibilityLabel={`${label}: ${a11y || value || empty}`} accessibilityHint={hint}>
      <View style={[s.dateMain, s.pickMain]}>
        <Text style={[TXT3.kind, s.label]} maxFontSizeMultiplier={1.3}>{label}</Text>
        <Text style={[s.value, { color: value ? W.ink : W.tabSub }]} numberOfLines={2} maxFontSizeMultiplier={1.3}>{value || empty}</Text>
      </View>
      <View style={open == null ? null : open ? s.up : s.down}><Icon name="chevron" size={14} color={W.tabSub} /></View>
    </TouchableOpacity>
  );
}

// Escrever. O fio fica a tinta enquanto se escreve; com `error`, vermelho e a frase por baixo. `right` = uma peça à direita do valor
// (o olho da palavra-passe). `invalid` = só o fio vermelho: a frase escreve-se por baixo do par, à largura toda (components/SimHours.js).
export const FieldInput = forwardRef(function FieldInput({ label, error, invalid = false, style, right = null, ...input }, ref) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[s.field, focus ? s.focus : null, error || invalid ? s.err : null, style]}>
      <Text style={[TXT3.kind, s.label]} accessible={false}>{label}</Text>
      <View style={s.inRow}>
        <TextInput ref={ref} {...input} style={[s.input, s.inFlex]} placeholderTextColor={W.caption} accessibilityLabel={label}
          onFocus={(e) => { setFocus(true); input.onFocus && input.onFocus(e); }}
          onBlur={(e) => { setFocus(false); input.onBlur && input.onBlur(e); }} />
        {right}
      </View>
      {error ? <Text style={[TXT3.cardSub, s.errTxt]}>{error}</Text> : null}
    </View>
  );
});

// A palavra-passe, com o olho para a ver (o login e a porta da app).
export const PasswordInput = forwardRef(function PasswordInput({ lang, ...props }, ref) {
  const [show, setShow] = useState(false);
  return (
    <FieldInput ref={ref} {...props} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false}
      right={(
        <TouchableOpacity onPress={() => setShow((v) => !v)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} accessibilityRole="button"
          accessibilityLabel={show ? (lang === 'en' ? 'Hide password' : 'Esconder a palavra-passe') : (lang === 'en' ? 'Show password' : 'Mostrar a palavra-passe')}>
          <Icon name="eye" size={20} color={show ? W.ink : W.tabSub} />
        </TouchableOpacity>
      )} />
  );
});

// Uma data: o campo (rótulo pequeno, valor grande, fio) que abre a roda do dia, do mês e do ano por baixo dele (as Validades,
// 2026-12-23 — antes três caixas DD/MM/AAAA). `shown` = a data já escrita; `empty` = o que se lê enquanto não há data; `error` = a
// frase por baixo; `onClear` = tirar uma data opcional; o resto (`value`, `start`, `yearsBack`, `monthsAhead`) é da roda.
export function DateWheel({ label, shown, empty, open, onToggle, value, start, onChange, onClear, clearLabel, error, hint, lang = 'pt', yearsBack = 10, monthsAhead = 0 }) {
  return (
    <View>
      <View style={[s.field, s.dateRow, open ? s.focus : null, error ? s.err : null]}>
        <TouchableOpacity style={s.dateMain} onPress={onToggle} activeOpacity={0.7} accessibilityRole="button" accessibilityState={{ expanded: !!open }}
          accessibilityLabel={`${label}: ${shown || empty}`} accessibilityHint={hint}>
          <Text style={[TXT3.kind, s.label]}>{label}</Text>
          <Text style={[s.value, { color: shown ? W.ink : W.caption }]} maxFontSizeMultiplier={1.3}>{shown || empty}</Text>
        </TouchableOpacity>
        {onClear && shown ? (
          <TouchableOpacity onPress={onClear} hitSlop={14} accessibilityRole="button" accessibilityLabel={`${clearLabel}: ${label}`}>
            <Text style={[TXT3.act, { color: W.ink }]}>{clearLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={[TXT3.cardSub, s.errTxt, s.dateErr]} accessibilityLiveRegion="polite">{error}</Text> : null}
      {open ? <MonthYearWheel withDay value={value} start={start} onChange={onChange} lang={lang} yearsBack={yearsBack} monthsAhead={monthsAhead} /> : null}
    </View>
  );
}

export default Field;

const s = StyleSheet.create({
  field: { paddingTop: SPACE.sm, paddingBottom: SPACE.md, borderBottomWidth: 1.5, borderBottomColor: CARD.rule, gap: SPACE.xxs },
  last: { borderBottomWidth: 0 },
  focus: { borderBottomColor: W.ink },
  err: { borderBottomColor: W.stop },
  label: { color: W.tabSub },
  value: { fontFamily: TXT3.fact.fontFamily, fontSize: TXT3.fact.fontSize, lineHeight: 26 },
  text: { color: W.soft, marginTop: SPACE.xxs },
  input: { fontFamily: TXT3.fact.fontFamily, fontSize: TXT3.fact.fontSize, color: W.ink, paddingVertical: SPACE.xxs, paddingHorizontal: 0 },
  inRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  inFlex: { flex: 1, minWidth: 0 },   // o campo cede: o olho da palavra-passe nunca sai do ecrã
  errTxt: { color: W.ink },
  dateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.sm },
  dateMain: { flex: 1, gap: SPACE.xxs },
  pickMain: { alignSelf: 'flex-start' },   // dois campos lado a lado: os rótulos alinham mesmo quando um dos valores ocupa duas linhas
  dateErr: { paddingTop: SPACE.xs },
  actRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  down: { transform: [{ rotate: '90deg' }] },
  up: { transform: [{ rotate: '-90deg' }] },
  actIc: { width: 44, height: 44, borderRadius: 999, backgroundColor: W.round, alignItems: 'center', justifyContent: 'center' },
});
