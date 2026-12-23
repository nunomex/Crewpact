// CrewPact · A FOLHA DAS VALIDADES (a opção A de design/validades-3.html, escolhida pelo Nuno a 2026-12-23): juntar, corrigir e
// "Já renovei". A regra das folhas (F2): campos com o rótulo pequeno, o valor grande e o fio; a data escolhe-se na roda (a imagem
// 3461); "Guardar" largo no fundo. O que o formulário pede e o que se grava decide-o data/validityBoard.js (puro, com teste), e as
// contas dos prazos são as da lei (data/validities.js).
//   init: { step: 'pick' }  → a lista da função; tocar num tipo passa ao formulário na mesma folha (o ‹ volta à lista)
//   init: { form }          → o formulário (formOf = corrigir · renewFormOf = "Já renovei" · annualDraft() = "Fiz os quatro no mesmo dia")
import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Keyboard, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { Field, FieldInput, DateWheel } from './Field';
import { WideButton } from './PillButton';
import Icon from './Icon';
import { CARD, TXT, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { select, success, warning } from '../data/haptics';
import { confirmDiscard } from '../data/confirmDiscard';
import { AppContext } from '../data/appContext';
import { PROGRAMS, programLabel, LANG_LEVELS, INSTRUCTOR_KINDS, medCodes, medCodeHint } from '../data/validities';
import { validityPicker, validityForm, formItem, blankForm, formOf, docName, shortDate, annualForm } from '../data/validityBoard';

const W = CARD.auto;
const MAX = 1.3;
const CHROME = 230;          // o que a folha tem além do corpo (a pega, o título em duas linhas, o "Guardar" e as margens)
const CHIP_SLOP = { top: 4, bottom: 4 };
const YEARS_BACK = 10;       // a roda: 10 anos para trás; nas validades, 20 para a frente (um passaporte vale até 10)
const MONTHS_AHEAD = 240;

export const TYPE_IC = { medical: 'medical', licence: 'doc', cca: 'doc', opc: 'check', lineCheck: 'plane', typeRating: 'plane', ir: 'gauge', lang: 'book', sep: 'shield', triennial: 'shield', crm: 'fam', dg: 'alert', asec: 'restricted', faid: 'heart', passport: 'passport', instructor: 'user' };

const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

// "Fiz os quatro no mesmo dia" (cabine): uma data só para os quatro refrescamentos anuais (data/validityBoard.js · annualForm).
export const annualDraft = (fromList = false) => ({ mode: 'annual', type: 'annual', date: null, start: thisMonth(), fromList });

// As escolhas em pílulas (o programa, o nível, as limitações): a escolhida a tinta.
function Pills({ label, options, on, onPick, many = false, a11y }) {
  return (
    <View style={s.group}>
      <Text style={[TXT3.kind, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{label}</Text>
      <View style={s.pills} accessibilityRole={many ? undefined : 'radiogroup'}>
        {options.map((o) => {
          const sel = on(o.v);
          return (
            <TouchableOpacity key={String(o.v)} onPress={() => { select(); onPick(o.v); }} activeOpacity={0.8} hitSlop={CHIP_SLOP} style={[s.pill, sel ? s.pillOn : null]}
              accessibilityRole={many ? 'checkbox' : 'radio'} accessibilityState={{ checked: sel }} accessibilityLabel={a11y ? a11y(o) : o.l}>
              <Text style={[TXT3.pill, { color: sel ? W.sheet : W.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{o.l}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function ValiditySheet({ visible, init, onClose, onSave, onSaveMany, onDelete }) {
  const { validities, isPilot, instructorRated, lang } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const [f, setF] = useState(null);                 // o formulário; null = a lista de "Juntar"
  const [wheel, setWheel] = useState(null);         // a roda aberta: 'date' · 'prev' · null
  const [tried, setTried] = useState(false);
  const [kb, setKb] = useState(0);
  const snap = useRef('null');
  const scRef = useRef(null);
  const ys = useRef({});

  const show = (form) => {
    setF(form); snap.current = JSON.stringify(form); setTried(false);
    setWheel(form && !form.date ? 'date' : null);   // sem data, a roda já aberta; a corrigir, fechada
    if (scRef.current) scRef.current.scrollTo({ y: 0, animated: false });
  };
  useEffect(() => { if (visible) show((init && init.form) || null); }, [visible]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Com o teclado aberto a folha sobe: o corpo encolhe para o título não sair do ecrã.
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setKb((e.endCoordinates && e.endCoordinates.height) || 0));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);

  const dirty = !!f && JSON.stringify(f) !== snap.current;
  const close = () => { if (dirty) { confirmDiscard(lang, onClose); return; } onClose(); };
  const back = () => { if (dirty) { confirmDiscard(lang, () => show(null)); return; } select(); show(null); };
  const set = (patch) => setF((p) => ({ ...p, ...patch }));
  const annual = !!f && f.mode === 'annual';
  const st = !f ? null : annual ? annualForm(f.date, validities, { lang }) : validityForm(f, { isPilot, lang });
  const ff = (st && st.ff) || {};
  const day = (iso) => shortDate(iso, lang);
  // O que a roda já tem: a data inteira, ou só o mês e o ano enquanto falta o dia.
  const shownOf = (v) => (!v ? null : v.length === 10 ? day(v) : `— ${day(`${v}-01`).replace(/^1 /, '')}`);
  const toggle = (k) => { select(); Keyboard.dismiss(); setWheel((x) => (x === k ? null : k)); };
  const save = () => {
    if (!st.canSave) { setTried(true); warning(); if (st.error) setWheel('date'); else if (st.prevBad) setWheel('prev'); if (scRef.current) scRef.current.scrollTo({ y: 0, animated: true }); return; }
    success();
    if (annual) onSaveMany(st.saves); else onSave(f.id, formItem(f, { isPilot }));
  };
  const lastProgram = () => { const v = (validities || []).find((x) => x && x.program); return v ? v.program : null; };   // o último escolhido vem preenchido
  const pick = (it) => {
    select();
    const have = it.openId ? (validities || []).find((v) => v.id === it.openId) : null;
    show(have ? formOf(have, { isPilot }) : { ...blankForm(it.type, { program: lastProgram() }), start: thisMonth() });
  };
  // Um campo de escrever: ao tocar, sobe para ficar à vista por cima do teclado.
  const input = (key, label, props) => (
    <View key={key} onLayout={(e) => { ys.current[key] = e.nativeEvent.layout.y; }}>
      <FieldInput label={label} value={f[key]} onChangeText={(v) => set({ [key]: v })} autoCorrect={false}
        onFocus={() => { setWheel(null); setTimeout(() => { if (scRef.current) scRef.current.scrollTo({ y: Math.max(0, (ys.current[key] || 0) - SPACE.sm), animated: true }); }, 280); }} {...props} />
    </View>
  );

  const title = annual ? l('Os quatro anuais', 'The four annuals') : f ? docName(f, isPilot, lang) : l('Juntar', 'Add');
  const wasDate = f && f.mode === 'renew' && f.oldExpiry ? l(`até agora, ${day(f.oldExpiry)}`, `until now, ${day(f.oldExpiry)}`) : null;
  const bodyMax = Math.max(180, Math.min(Math.round(winH * (f ? 0.64 : 0.72)), winH - kb - insets.top - CHROME));
  const opt = (pt, en) => l(`${pt} · opcional`, `${en} · optional`);

  return (
    <PeleSheet visible={visible} onClose={close} bg={W.sheet}>
      <SheetHeader card title={title} sub={annual ? l('SEP, CRM, primeiros socorros e segurança', 'SEP, CRM, first aid and security') : wasDate} onClose={close} closeLabel={t('common.close', lang)}
        onBack={f && (f.mode === 'add' || f.fromList) ? back : null} backLabel={l('Voltar à lista', 'Back to the list')} style={s.head} />
      <ScrollView ref={scRef} style={{ maxHeight: bodyMax }} contentContainerStyle={s.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {!f ? (
          <>
            {validityPicker(validities, { isPilot, instructorRated, lang }).map((g) => (
              <View key={g.key}>
                <Text style={[TXT3.kind, { color: W.tabSub }]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{g.title}</Text>
                {g.items.map((it) => {
                  const state = it.openId ? l('já tens', 'saved') : it.has ? l('juntar outro', 'add another') : null;
                  return (
                    <TouchableOpacity key={it.type} style={s.row} onPress={() => pick(it)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={[it.name, state].filter(Boolean).join(', ')}
                      accessibilityHint={it.openId ? l('Abre o que já guardaste', 'Opens the one you saved') : undefined}>
                      <View style={s.ic}><Icon name={TYPE_IC[it.type] || 'doc'} size={16} color={W.ink} /></View>
                      <Text style={[TXT3.line, s.flex, { color: it.openId ? W.tabSub : W.ink }]} numberOfLines={2} maxFontSizeMultiplier={MAX}>{it.name}</Text>
                      {state ? <Text style={[TXT3.slimSub, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{state}</Text> : null}
                      <Icon name="chevron" size={13} color={W.tabSub} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
            {isPilot ? null : (
              <TouchableOpacity style={s.four} onPress={() => { select(); show(annualDraft(true)); }} activeOpacity={0.7} accessibilityRole="button">
                <View style={s.flex}>
                  <Text style={[TXT3.lineVal, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{l('Fiz os quatro no mesmo dia', 'I did all four on the same day')}</Text>
                  <Text style={[TXT3.slimSub, { color: W.tabSub }]} maxFontSizeMultiplier={MAX}>{l('uma data para os quatro anuais', 'one date for the four annuals')}</Text>
                </View>
                <Icon name="chevron" size={13} color={W.tabSub} />
              </TouchableOpacity>
            )}
            <Text style={[TXT.caption, s.note]}>{l('Fica só no teu telemóvel. Nenhuma foto, nenhum ficheiro.', 'Stored only on your phone. No photos, no files.')}</Text>
          </>
        ) : annual ? (
          <>
            <DateWheel label={l('Feitos em', 'Done on')} shown={shownOf(f.date)} empty={l('Escolhe na roda', 'Pick on the wheel')} open={wheel === 'date'} onToggle={() => toggle('date')}
              value={f.date} start={f.start} onChange={(v) => set({ date: v })} lang={lang} yearsBack={YEARS_BACK} error={tried || (f.date && f.date.length === 10) ? st.error : null} hint={l('Abre ou fecha a roda', 'Opens or closes the wheel')} />
            {/* Uma validade para os quatro, ou uma por documento quando a lei lhes dá datas diferentes. */}
            {st.same ? <Field label={l('Válidos até', 'Valid until')} value={day(st.same)} big last /> : st.rows.map((r) => <Field key={r.type} label={r.name} value={day(r.expiry)} />)}
            <Text style={[TXT3.cardSub, s.sub]}>{st.law}</Text>
          </>
        ) : (
          <>
            {ff.program ? (
              <View style={s.group}>
                <Pills label={l('Programa do operador', 'Operator programme')} options={PROGRAMS.map((p) => ({ v: p, l: programLabel(p, lang) }))} on={(p) => f.program === p} onPick={(p) => { set({ program: p }); setTried(false); }} />
                <Text style={[TXT3.cardSub, s.sub]}>{st.needsProgram && tried ? l('Escolhe o programa: o prazo depende dele.', 'Choose the programme: the period depends on it.')
                  : l('ATQP: só com a prorrogação aprovada pela autoridade (ORO.FC.A.245 e)). EBT: programa aprovado (ORO.FC.231).', 'ATQP: only with the extension approved by the authority (ORO.FC.A.245(e)). EBT: approved programme (ORO.FC.231).')}</Text>
              </View>
            ) : null}
            {ff.level ? (
              <View style={s.group}>
                <Pills label={l('Nível ICAO', 'ICAO level')} options={LANG_LEVELS.map((v) => ({ v, l: v === 6 ? l('6 · não expira', '6 · no expiry') : String(v) }))} on={(v) => f.level === v} onPick={(v) => set({ level: v })} />
                {st.needsLevel && tried ? <Text style={[TXT3.cardSub, { color: W.ink }]}>{l('Escolhe o nível.', 'Choose the level.')}</Text> : null}
              </View>
            ) : null}

            {st.isRef ? <Text style={[TXT3.line, s.sub]}>{l('Não expira. A app guarda-o para o teres à mão.', 'It does not expire. The app keeps it at hand.')}</Text>
              : st.needsProgram ? null : (
                <DateWheel key={f.type} label={ff.done ? l('Feito em', 'Done on') : l('Válido até', 'Valid until')} shown={shownOf(f.date)} empty={l('Escolhe na roda', 'Pick on the wheel')}
                  open={wheel === 'date'} onToggle={() => toggle('date')} value={f.date} start={f.start || thisMonth()} onChange={(v) => set({ date: v })} lang={lang}
                  yearsBack={YEARS_BACK} monthsAhead={ff.done ? 0 : MONTHS_AHEAD} error={tried ? st.error : null} hint={l('Abre ou fecha a roda', 'Opens or closes the wheel')} />
              )}
            {ff.done && st.expiry && !st.error ? (
              <View>
                <Field label={l('Válido até', 'Valid until')} value={day(st.expiry)} big last />
                {st.from === 'prev' ? <Text style={[TXT3.cardSub, s.sub]}>{l(`Conta a partir de ${day(f.prev)}, a validade anterior.`, `Counted from ${day(f.prev)}, the previous expiry.`)}</Text> : null}
              </View>
            ) : null}
            {st.law && !st.isRef ? <Text style={[TXT3.cardSub, s.sub]}>{st.law}</Text> : null}
            {st.isRef && st.law ? <Text style={[TXT3.cardSub, s.sub]}>{st.law}</Text> : null}

            {ff.prev && !st.needsProgram ? (
              <View>
                <DateWheel label={opt('Validade anterior', 'Previous expiry')} shown={shownOf(f.prev)} empty={l('Só se foi uma renovação', 'Only if it was a renewal')}
                  open={wheel === 'prev'} onToggle={() => toggle('prev')} value={f.prev} start={f.oldExpiry || thisMonth()} onChange={(v) => set({ prev: v })} lang={lang}
                  onClear={() => { select(); set({ prev: null }); setWheel(null); }} clearLabel={l('Tirar', 'Clear')}
                  yearsBack={YEARS_BACK} monthsAhead={MONTHS_AHEAD} error={tried && st.prevBad ? l('Falta o dia.', 'The day is missing.') : null} hint={l('Abre ou fecha a roda', 'Opens or closes the wheel')} />
                {st.prevSuggest ? (
                  <TouchableOpacity onPress={() => { select(); set({ prev: st.prevSuggest }); setWheel(null); }} activeOpacity={0.7} accessibilityRole="button" style={s.suggest}>
                    <Text style={[TXT3.cardSub, { color: W.soft }]}>{l('Foi uma renovação? ', 'Was it a renewal? ')}<Text style={[TXT3.act, { color: W.ink }]}>{l(`Usar ${day(st.prevSuggest)}`, `Use ${day(st.prevSuggest)}`)}</Text></Text>
                  </TouchableOpacity>
                ) : f.prev && st.from === 'done' ? (
                  <Text style={[TXT3.cardSub, s.sub, s.under]}>{l('Não entra na conta: não o fizeste nos 3 últimos meses dessa validade.', 'Not used: you did not do it in the last 3 months of that validity.')}</Text>
                ) : null}
              </View>
            ) : null}

            {ff.instrKind ? <Pills label={opt('Tipo', 'Kind')} options={INSTRUCTOR_KINDS.map((v) => ({ v, l: v }))} on={(v) => f.instrKind === v} onPick={(v) => set({ instrKind: f.instrKind === v ? null : v })} /> : null}
            {ff.limitations ? (
              <View style={s.group}>
                <Pills many label={opt('Limitações', 'Limitations')} options={medCodes(isPilot).map((c) => ({ v: c.code, l: c.code }))} on={(c) => f.limitations.includes(c)}
                  onPick={(c) => set({ limitations: f.limitations.includes(c) ? f.limitations.filter((x) => x !== c) : [...f.limitations, c] })} a11y={(o) => `${o.l}, ${medCodeHint(o.v, isPilot, lang)}`} />
                {f.limitations.map((c) => <Text key={c} style={[TXT3.cardSub, s.sub]}>{`${c} · ${medCodeHint(c, isPilot, lang)}`}</Text>)}
              </View>
            ) : null}
            {ff.aircraft ? input('aircraft', opt('Avião', 'Aircraft'), { placeholder: l('ex. A320', 'e.g. A320'), autoCapitalize: 'characters', maxLength: 12 }) : null}
            {ff.nationality ? input('nationality', opt('Nacionalidade', 'Nationality'), { placeholder: l('ex. PRT', 'e.g. PRT'), autoCapitalize: 'characters', maxLength: 20 }) : null}
            {ff.number ? input('number', opt('Número', 'Number'), { placeholder: f.oldNumber ? l(`antes, ${f.oldNumber}`, `before, ${f.oldNumber}`) : l('do documento', 'on the document'), autoCapitalize: 'characters', maxLength: 40 }) : null}
            {input('note', opt('Nota', 'Note'), { placeholder: l('o que quiseres lembrar', 'anything to remember'), maxLength: 80, returnKeyType: 'done' })}
            {f.mode === 'edit' ? (
              <TouchableOpacity onPress={() => onDelete(f.id)} activeOpacity={0.7} style={s.del} accessibilityRole="button" accessibilityLabel={l(`Apagar ${title}`, `Delete ${title}`)}>
                <Icon name="trash" size={16} color={W.ink} />
                <Text style={[TXT3.act, { color: W.ink }]}>{l('Apagar', 'Delete')}</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>
      {f ? <WideButton label={t('common.save', lang)} onPress={save} style={s.save} /> : null}
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  body: { gap: SPACE.lg, paddingBottom: SPACE.sm },
  flex: { flex: 1, minWidth: 0 },
  group: { gap: SPACE.sm },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
  pill: { minHeight: 36, minWidth: 44, paddingHorizontal: SPACE.md, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: W.ink, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: W.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 48, paddingVertical: SPACE.s, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: CARD.rule },
  ic: { width: 32, height: 32, borderRadius: RADIUS.sm, backgroundColor: W.round, alignItems: 'center', justifyContent: 'center' },
  sub: { color: W.tabSub },
  under: { paddingTop: SPACE.sm },
  suggest: { minHeight: 44, justifyContent: 'center' },
  four: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 56, borderWidth: 1.5, borderStyle: 'dashed', borderColor: W.tabSub, borderRadius: RADIUS.lg, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.sm },
  note: { color: W.tabSub },
  del: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm, minHeight: 44 },
  save: { marginTop: SPACE.sm },
});
