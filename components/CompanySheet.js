// CrewPact · A FOLHA DA COMPANHIA (a opção B de design/mudar-companhia-3.html, escolhida pelo Nuno a 2026-12-23): juntar uma companhia ou
// uma função, e corrigir só um período. A regra das folhas (F2): campos com o rótulo pequeno, o valor grande e o fio; cada campo abre a
// lista na MESMA folha (o ‹ volta), e a data abre a roda por baixo. O que se pergunta, a frase que diz que meses mudam e o perfil que se
// grava decide-os data/companyBoard.js (puro, com teste).
//   init: { mode: 'add' } · { mode: 'fix', index }   (null = fechada)
//   onSave(form, calendar) → devolve null, ou a frase do erro   ·   onRemove(index) → o mesmo
// Imagens do Nuno: 3417 (os campos) · 3412/3434 (o seletor com a pílula) · 3461 (a roda dentro da folha) · 3408 ("em breve").
import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PeleSheet from './PeleSheet';
import SheetHeader from './SheetHeader';
import { FieldPick } from './Field';
import { WideButton } from './PillButton';
import { PillSelect } from './SettingParts';
import { AnswerList, choicesOf, cityOf } from './ProfileAnswers';
import CalendarList from './CalendarList';
import askCalendar from './askCalendar';
import MonthYearWheel from './MonthYearWheel';
import Icon from './Icon';
import useKeyboardHeight from '../hooks/useKeyboardHeight';
import { AppContext } from '../data/appContext';
import { companyForm, companyBoard, draftOf, blankJob } from '../data/companyBoard';
import { hasDay } from '../data/firstRun';
import { shortDate } from '../data/validityBoard';
import { confirmDiscard } from '../data/confirmDiscard';
import { select, success, warning } from '../data/haptics';
import { t } from '../data/i18n';
import { CARD, TXT3, SPACE } from '../data/constants';

const W = CARD.auto;
const MAX = 1.3;
const CHROME = 230;   // o que a folha tem além do corpo (a pega, o título em duas linhas, o botão e as margens)
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

export default function CompanySheet({ init, profile, onClose, onSave, onRemove }) {
  const { airlines, bases, countries, lang, calendarId, calendarName } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const kb = useKeyboardHeight();
  const cat = { airlines, bases };
  const [at, setAt] = useState(init);           // o conteúdo fica enquanto a folha desce, e com o perfil de quando se abriu: gravar muda-o
  const [prof, setProf] = useState(profile);    // (tirar um período deixava a folha a descer com um que já não existia)
  const [draft, setDraft] = useState(blankJob());
  const [pick, setPick] = useState(null);       // a lista aberta: 'company' · 'base' · 'crewCategory' · 'crewContract' · 'crewFleet' · 'calendar'
  const [wheel, setWheel] = useState(false);
  const [cal, setCal] = useState(null);         // outro calendário escolhido aqui: { id, title }
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(null);   // a gravação falhou: a frase
  const busyRef = useRef(false);
  const snap = useRef('');

  useEffect(() => {
    if (!init) return;
    const d = init.mode === 'fix' ? draftOf(profile, init.index, cat) || blankJob() : blankJob();
    setAt(init); setProf(profile); setDraft(d); snap.current = JSON.stringify(d);
    setPick(null); setWheel(false); setCal(null); setTried(false); setBusy(false); setFailed(null); busyRef.current = false;
  }, [init]);   // eslint-disable-line react-hooks/exhaustive-deps

  const add = !at || at.mode === 'add';
  const f = companyForm({ mode: add ? 'add' : 'fix', index: add ? null : at.index, draft, profile: prof, ...cat, lang });
  const board = companyBoard(prof, cat, lang);
  const job = add ? null : board.find((j) => j.index === at.index);
  const dirty = JSON.stringify(draft) !== snap.current || !!cal;
  const close = () => { if (busyRef.current) return; if (dirty) { confirmDiscard(lang, onClose); return; } onClose(); };
  const set = (patch) => { setFailed(null); setDraft((d) => ({ ...d, ...patch })); };
  const reset = { crewCategory: null, crewContract: null, crewFleet: null };
  const answer = (k, v) => {
    select(); setPick(null);
    if (k !== 'company') set({ [k]: v });
    else if (v !== draft.company) set({ company: v, base: null, ...reset });
  };
  const setType = (v) => { select(); if (v !== draft.crewType) set({ crewType: v, ...reset }); };
  const open = async (k) => { select(); if (k === 'calendar' && !(await askCalendar(l))) return; setWheel(false); setPick(k); };
  // A juntar, a roda abre neste mês e ele fica logo escrito: vê-se no campo e na frase dos meses, antes de gravar. A corrigir, a data só
  // muda quando se mexe na roda.
  const toggleWheel = () => { select(); if (!wheel && add && !draft.serviceStart) set({ serviceStart: thisMonth() }); setWheel(!wheel); };

  const save = async () => {
    if (busyRef.current) return;
    if (!f.patch) { warning(); setTried(true); return; }
    busyRef.current = true; setBusy(true); setFailed(null);
    const err = await onSave(f, f.calendar ? cal : null, { add, name: nameOf(draft.company) });
    if (err) { warning(); setFailed(err); setBusy(false); busyRef.current = false; return; }
    success(); onClose();
  };
  const remove = async () => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setFailed(null);
    const err = await onRemove(at.index, job.name);
    if (err) { warning(); setFailed(err); setBusy(false); busyRef.current = false; return; }
    onClose();
  };

  // ── os textos ──
  function nameOf(id) { const a = (airlines || []).find((x) => x.id === id || x.slug === id); return a ? a.name : null; }
  const choices = choicesOf(f.shape, lang);
  const opt = (k) => (choices[k] || []).find((x) => x.id === draft[k]) || null;
  const date = !draft.serviceStart ? null : hasDay(draft.serviceStart) ? shortDate(draft.serviceStart, lang) : shortDate(`${draft.serviceStart.slice(0, 7)}-01`, lang).replace(/^\S+ /, '');
  const FIELDS = {
    company: { label: l('Companhia', 'Airline'), value: nameOf(draft.company) },
    // Em meia largura cabe o código ("FA"), que é o que a tripulação usa; o VoiceOver diz o nome.
    crewCategory: { label: l('Categoria', 'Rank'), value: opt('crewCategory') ? opt('crewCategory').code || opt('crewCategory').label : null, a11y: opt('crewCategory')?.label },
    crewContract: { label: l('Contrato', 'Contract'), value: opt('crewContract') ? opt('crewContract').label || opt('crewContract').code : null },
    crewFleet: { label: l('Frota', 'Fleet'), value: opt('crewFleet') ? opt('crewFleet').code || opt('crewFleet').label : null, a11y: opt('crewFleet')?.label },
    base: { label: l('Base', 'Base'), value: draft.base ? cityOf(f.shape, draft.base, lang) : null },
    serviceStart: { label: l('Desde', 'Since'), value: date },
    calendar: { label: l('Calendário da escala', 'Roster calendar'), value: cal ? cal.title : calendarName || l('o de agora', 'the current one') },
  };
  const choose = l('Escolher', 'Choose');
  const field = (k) => {
    const isDate = k === 'serviceStart', x = FIELDS[k];
    return (
      <FieldPick key={k} label={x.label} value={x.value} a11y={x.a11y} empty={choose} disabled={busy} style={s.field}
        error={(tried && f.missing.includes(k)) || f.errorOn === k} open={isDate ? wheel : undefined}
        onPress={() => { if (isDate) toggleWheel(); else open(k); }} />
    );
  };
  // Aos pares, como no esboço: a categoria com o contrato, a base (ou a frota) com a data.
  const rest = f.fields.filter((k) => k !== 'company' && k !== 'crewType');
  const rows = [];
  for (let i = 0; i < rest.length; i += 2) rows.push(rest.slice(i, i + 2));
  const title = pick ? FIELDS[pick].label : !add ? l('Corrigir', 'Correct') : draft.company && draft.company === prof?.company ? l('Juntar função', 'Add a role') : l('Juntar companhia', 'Add an airline');
  const say = (k) => (k === 'crewType' ? l('piloto ou cabine', 'pilot or cabin') : k === 'serviceStart' ? l('data', 'date') : FIELDS[k].label.toLowerCase());
  const missingTxt = tried && f.missing.length ? `${l('Falta', 'Missing')}: ${f.missing.map(say).join(', ')}.` : null;
  const alert = failed || f.error || missingTxt;
  const bodyMax = Math.max(180, Math.min(Math.round(winH * 0.66), winH - kb - insets.top - CHROME));
  const types = [l('Piloto', 'Pilot'), l('Cabine', 'Cabin')];

  return (
    <PeleSheet visible={!!init} onClose={close} bg={W.sheet}>
      <SheetHeader card title={title} sub={!pick && job ? `${job.name}, ${job.when}` : null} onClose={close} closeLabel={t('common.close', lang)}
        onBack={pick ? () => { select(); setPick(null); } : null} backLabel={l('Voltar aos campos', 'Back to the fields')} style={s.head} />
      {pick === 'calendar' ? (
        <ScrollView style={{ maxHeight: bodyMax }} showsVerticalScrollIndicator={false}>
          <CalendarList selected={cal ? cal.id : calendarId} onPick={(c) => { setCal(c.id === calendarId ? null : c); setPick(null); }} lang={lang} />
        </ScrollView>
      ) : pick ? (
        <AnswerList key={pick} k={pick} draft={draft} shape={f.shape} airlines={airlines} countries={countries} lang={lang} maxH={bodyMax} onPick={answer} />
      ) : (
        <>
          <ScrollView style={{ maxHeight: bodyMax }} contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
            <View style={s.pair}>{field('company')}</View>
            <PillSelect options={types} value={draft.crewType === 'pilot' ? types[0] : draft.crewType === 'cabin' ? types[1] : null} onPick={(o) => { if (!busy) setType(o === types[0] ? 'pilot' : 'cabin'); }} l={l} />
            {rows.map((r) => (
              <View key={r[0]}>
                <View style={s.pair}>{r.map(field)}</View>
                {r.includes('serviceStart') && wheel ? <MonthYearWheel withDay value={draft.serviceStart} start={add ? thisMonth() : null} lang={lang} onChange={(v) => set({ serviceStart: v })} /> : null}
              </View>
            ))}
            {f.calendar && calendarId ? (
              <View>
                <View style={s.pair}>{field('calendar')}</View>
                <Text style={[TXT3.cardSub, s.under]} maxFontSizeMultiplier={MAX}>{l('Se a escala nova vem noutro calendário, troca-o aqui.', 'If the new roster comes in another calendar, change it here.')}</Text>
              </View>
            ) : null}
          </ScrollView>
          {alert ? <Text style={[TXT3.line, s.alert]} accessibilityLiveRegion="polite" maxFontSizeMultiplier={MAX}>{alert}</Text>
            : f.note ? <Text style={[TXT3.cardSub, s.note]} maxFontSizeMultiplier={MAX}>{f.note}</Text> : null}
          <WideButton label={!add ? t('common.save', lang) : f.shape.airline && draft.company !== prof?.company ? l(`Juntar ${f.shape.airline.name}`, `Add ${f.shape.airline.name}`) : l('Juntar', 'Add')}
            onPress={save} loading={busy} disabled={!!f.error || (!add && !f.changed)} style={s.save} />
          {job && board.length > 1 ? (
            <TouchableOpacity onPress={remove} disabled={busy} activeOpacity={0.7} style={s.del} accessibilityRole="button" accessibilityLabel={l(`Tirar ${job.name} da lista`, `Remove ${job.name} from the list`)}>
              <Icon name="trash" size={16} color={W.ink} />
              <Text style={[TXT3.act, { color: W.ink }]} maxFontSizeMultiplier={MAX}>{l('Tirar da lista', 'Remove from the list')}</Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 0, paddingTop: 0 },
  body: { gap: SPACE.md, paddingBottom: SPACE.sm },
  pair: { flexDirection: 'row', gap: SPACE.lg, alignItems: 'stretch' },
  field: { flex: 1, minWidth: 0 },
  under: { color: W.tabSub, paddingTop: SPACE.xs },
  note: { color: W.tabSub, paddingTop: SPACE.sm },
  alert: { color: W.ink, paddingTop: SPACE.sm },
  save: { marginTop: SPACE.md },
  del: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm, minHeight: 44, marginTop: SPACE.xs },
});
