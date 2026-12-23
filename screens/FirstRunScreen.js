// A PRIMEIRA VEZ (2026-12-23) — a opção B de design/primeira-vez.html ("a escala responde por ti"), no aspeto do Início
// (design/opiniao-cartoes.html, secção 3), escolhidas pelo Nuno. Aparece depois do código do e-mail, a quem ainda não tem companhia.
//   1 · Liga a tua escala      — o iPhone pergunta pelo calendário (ou o PDF, ou "Agora não")
//   2 · Qual é o calendário?   — o que tem serviços vem primeiro e já marcado
//   3 · Confirma quem és       — a escala responde pela companhia e pela base (data/firstRun.js · whoFromRoster: a app não adivinha);
//                                o resto, numa só página · "Guardar e entrar"
// Os avisos e os erros ficam no rodapé, por cima do botão: num ecrã pequeno, no fim da folha não se viam.
// Nada se grava antes do último botão. Aí, por esta ordem: o perfil; depois a escala, lida outra vez com a companhia, a base e o tipo
// confirmados (os cálculos dependem deles); só então se entra. Se essa leitura falhar entra-se na mesma, e o Início avisa.
// Referências do Nuno (referencias/Para a app): 3412/3434 o seletor com a pílula · 3417 os campos · 3454 a opção escolhida a tinta.
import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Linking, useWindowDimensions } from 'react-native';
import { getLocales } from 'expo-localization';
import AsyncStorage from '../data/secureStorage';
import Icon from '../components/Icon';
import Entrada, { StepNote, entradaTxt as E, useSlide } from '../components/Entrada';
import MarkRow from '../components/MarkRow';
import MonthYearWheel from '../components/MonthYearWheel';
import PeleSheet from '../components/PeleSheet';
import PillButton, { WideButton } from '../components/PillButton';
import RosterImportSheet from '../components/RosterImportSheet';
import SheetHeader from '../components/SheetHeader';
import { ChoiceCard, PillSelect } from '../components/SettingParts';
import { itemsOf } from '../components/OptCard';
import useCalendarLink from '../hooks/useCalendarLink';
import { AppContext, isoDay } from '../data/appContext';
import { updateProfile } from '../data/auth';
import { countryName as countryNameOf, baseCityName } from '../data/countries';
import { upsertProfile } from '../data/db';
import { basesByCountry, isRealMonth, hasDay, missingFields, profilePayload, profileShape, readSummary, readyCands, whoFromRoster } from '../data/firstRun';
import { select, success, warning } from '../data/haptics';
import { tx } from '../data/i18n';
import { candidateKind, importSaveFields } from '../data/rosterImport';
import { isRosterPending } from '../data/rosterCodes';
import { importWindow, readCalendarRoster } from '../data/rosterRead';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';

const C = CARD.auto;
const MAX = 1.3;
const EMPTY = { company: null, crewType: null, crewCategory: null, crewContract: null, crewFleet: null, base: null, serviceStart: '' };

export default function FirstRunScreen() {
  const { user, profile, airlines, bases, countries, setProfile, setOnboarded, setUser, logout, lang, setCalendarId, setCalendarName,
    duties, dayLog, aeEvents, saveDuty, addAeEvents, rosterUnknown, saveRosterUnknown, homeBaseAt, isPilot, cabinGapMin, splitAdminMin, postFlightMin, ae: ctxAe } = useContext(AppContext);
  const { height } = useWindowDimensions();
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const { slide, go } = useSlide();
  const [step, setStep] = useState('link');         // 'link' | 'pick' | 'who'
  const [draft, setDraft] = useState(EMPTY);
  const [read, setRead] = useState(null);           // o que a escala disse: { cal, who, sum } (null = sem escala lida)
  const [reading, setReading] = useState(false);
  const [readErr, setReadErr] = useState(null);     // 'failed' | 'empty'
  const [viaPdf, setViaPdf] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [sheet, setSheet] = useState(null);         // a folha aberta: 'company' | 'base' | 'crewCategory' | 'crewContract' | 'crewFleet' | 'serviceStart'
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveErr, setSaveErr] = useState(null);
  const savingRef = useRef(false);

  const cal = useCalendarLink({ stage: step === 'who' ? null : step, onLinked: () => go(() => setStep('pick')) });
  const shape = profileShape(draft, { airlines, bases });
  const missing = missingFields(draft, shape);

  // ── 2 → 3 · ler o calendário escolhido. Ainda sem companhia: serve para saber quem é e quantos serviços há; não grava nada. ──
  const readRoster = async () => {
    if (!cal.sel || reading) return;
    select(); setReadErr(null); setReading(true);
    try {
      const r = await readCalendarRoster({ calendarId: cal.sel.id, companySlug: null, duties, dayLog, aeEvents });
      if (!r.ok) { setReadErr('failed'); return; }
      const cands = readyCands(r.cands);
      if (!cands.length && !r.vacDates.length && !r.sickDates.length) { setReadErr('empty'); return; }
      const who = whoFromRoster(r.flown, { airlines, bases, todayISO: isoDay() });
      setRead({ cal: cal.sel, who, sum: { n: cands.length, vac: r.vacDates.length, sick: r.sickDates.length, unc: cands.filter((c) => candidateKind(c).kind === 'unc').length } });
      // quem voltou atrás para ler outro calendário não perde o que já respondeu
      setDraft((d) => (!who.company ? d : who.company === d.company ? { ...d, base: who.base || d.base } : { ...EMPTY, crewType: d.crewType, company: who.company, base: who.base }));
      setViaPdf(false);
      go(() => setStep('who'));
    } catch { setReadErr('failed'); } finally { setReading(false); }
  };
  const withoutRoster = (pdf) => { select(); setRead(null); setViaPdf(pdf); go(() => setStep('who')); };

  // ── 3 · as respostas ──
  const pick = (patch) => { select(); setSaveErr(null); setDraft((d) => ({ ...d, ...patch })); };
  const pickCompany = (id) => pick(id === draft.company ? {} : { company: id, base: null, crewCategory: null, crewContract: null, crewFleet: null });
  const pickType = (id) => pick(id === draft.crewType ? {} : { crewType: id, crewCategory: null, crewContract: null, crewFleet: null });

  // ── Guardar e entrar ──
  const save = async () => {
    if (savingRef.current || missing.length) return;
    savingRef.current = true; setSaving(true); setSaveErr(null);
    try {
      const payload = profilePayload(draft, shape);
      const r = await updateProfile(payload, lang).catch(() => ({ ok: false }));
      if (!r.ok) { warning(); setSaveErr(l('Não consegui gravar. Vê a ligação à internet e tenta outra vez.', 'I couldn’t save. Check your connection and try again.')); setSaving(false); savingRef.current = false; return; }
      await upsertProfile(user?.id, payload);
      // As guias da app esperam por esta marca (docs/guias.md): só ensinam depois de a entrada acabar.
      if (user?.id) await AsyncStorage.setItem(`cp_welcome_${user.id}`, 'seen').catch(() => {});
      if (read) { setCalendarId(read.cal.id); if (setCalendarName) setCalendarName(read.cal.title || null); }
      if (r.user) setUser(r.user);
      setProfile(payload);
      setSaved(true);
    } catch { warning(); setSaveErr(l('Alguma coisa falhou. Tenta outra vez.', 'Something went wrong. Please try again.')); setSaving(false); savingRef.current = false; }
  };
  const enter = () => { success(); setOnboarded(true); };
  const saveRoster = async () => {
    if (viaPdf) { setSaving(false); setPdfOpen(true); return; }
    if (read) {
      try {
        const r = await readCalendarRoster({ companySlug: shape.airline?.slug, calendarId: read.cal.id, duties, dayLog, base: draft.base, baseAt: homeBaseAt, aeEvents,
          isPilot, cabinGapMin, splitAdminMin, postFlightMin, sickFirst3: !ctxAe || ctxAe.SICK_FIRST3 !== false, rosterUnknown });
        if (r.ok) {
          for (const c of readyCands(r.cands)) saveDuty(c.duty.duty_date, importSaveFields(c, 'calendar', duties[c.duty.duty_date]));
          const abs = [...r.vacDates.map((date) => ({ date, type: 'vacDays' })), ...r.sickDates.map((date) => ({ date, type: 'sickDays' }))];
          if (abs.length) addAeEvents(abs);
          if (r.window) saveRosterUnknown(r.window, r.unknown || []);   // os códigos que a app não conhece
        }
      } catch { /* o Início avisa quando não consegue ler a escala */ }
    }
    enter();
  };
  // Só depois de o contexto ter o perfil novo: a companhia, a base e o tipo de que a leitura depende.
  const saveRosterRef = useRef(saveRoster); saveRosterRef.current = saveRoster;
  const inContext = saved && profile?.company === draft.company;
  useEffect(() => { if (inContext) saveRosterRef.current(); }, [inContext]);

  // ── os textos ──
  const endLabel = (() => { const e = importWindow().end; e.setDate(e.getDate() - 1); return e.toLocaleDateString(lang === 'en' ? 'en-GB' : 'pt-PT', { day: 'numeric', month: 'long' }); })();
  const dateLabel = (v) => {
    if (!isRealMonth(v)) return null;
    const [y, m, d] = v.split('-').map(Number);
    return new Date(y, m - 1, d || 1).toLocaleDateString(lang === 'en' ? 'en-GB' : 'pt-PT', { ...(hasDay(v) ? { day: 'numeric' } : {}), month: 'long', year: 'numeric' });
  };
  const deviceCC = getLocales?.()[0]?.regionCode || null;
  const cityOf = (code) => { const b = shape.companyBases.find((x) => x.code === code); return baseCityName(code, b?.city, lang); };
  const { ae } = shape;
  const choices = {
    crewCategory: ae ? itemsOf(ae.CATEGORIES, ae.categoryLabel, lang) : [],
    crewContract: ae ? itemsOf(ae.CONTRACTS, ae.contractLabel, lang) : [],
    crewFleet: shape.hasFleet ? itemsOf(ae.FLEETS, ae.fleetLabel, lang) : [],
  };
  const nameOf = (k) => { const it = choices[k] && choices[k].find((x) => x.id === draft[k]); return it ? tx(it.label, lang) || it.code : null; };
  const FIELDS = {
    company: { label: l('Companhia', 'Airline'), value: shape.airline?.name || null },
    base: { label: l('Base', 'Base'), value: draft.base ? `${cityOf(draft.base)} · ${draft.base}` : null },
    crewCategory: { label: l('Categoria', 'Rank'), value: nameOf('crewCategory') },
    crewContract: { label: l('Contrato', 'Contract'), value: nameOf('crewContract') },
    crewFleet: { label: l('Frota', 'Fleet'), value: nameOf('crewFleet') },
    serviceStart: { label: l('Na companhia desde', 'With the airline since'), value: dateLabel(draft.serviceStart) },
  };
  // O que a escala disse e ainda está como ela disse (mudar à mão tira-lhe o visto e passa para baixo).
  const told = { company: !!(read && read.who.company && read.who.company === draft.company), base: !!(read && read.who.base && read.who.base === draft.base) };
  const toldNote = { company: l('pelos números de voo', 'from the flight numbers'), base: l('é onde os teus serviços começam e acabam', 'it is where your duties start and end') };

  // Uma linha da página: rótulo pequeno, valor grande, a seta (ou o visto do que a escala disse). Esbatida enquanto não se pode responder.
  const row = (k, off = false) => {
    const f = FIELDS[k];
    return (
      <TouchableOpacity key={k} style={[s.field, off ? s.off : null]} disabled={off || saving} activeOpacity={0.7} onPress={() => { select(); setSheet(k); }}
        accessibilityRole="button" accessibilityState={{ disabled: off || saving }} accessibilityLabel={[f.label, f.value || l('por escolher', 'not chosen'), told[k] ? toldNote[k] : null].filter(Boolean).join(', ')}
        accessibilityHint={off ? l('Escolhe primeiro piloto ou cabine', 'Choose pilot or cabin first') : undefined}>
        <View style={s.flex}>
          <Text style={[TXT3.kind, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{f.label}</Text>
          <Text style={[TXT3.fact, s.fieldVal, { color: f.value ? C.ink : C.tabSub }]} numberOfLines={2} maxFontSizeMultiplier={MAX}>{f.value || l('Escolher', 'Choose')}</Text>
          {told[k] ? <Text style={[TXT3.cardSub, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{toldNote[k]}</Text> : null}
        </View>
        {told[k] ? <View style={s.tick}><Icon name="check" size={14} color={C.sheet} /></View> : <Icon name="chevron" size={14} color={C.tabSub} />}
      </TouchableOpacity>
    );
  };

  // ── os três passos ──
  const LINK_STEPS = [
    [l('Autorizas o calendário', 'You allow calendar access'), l('o iPhone pergunta uma vez', 'your iPhone asks once')],
    [l('Escolhes o da escala', 'You pick the roster one'), l('no eCrew, é o que a sincronização preenche', 'with eCrew, the one its sync fills')],
    [l('Confirmas o que a app leu', 'You confirm what the app read'), l('nada se grava sem o teu sim', 'nothing is saved without your yes')],
  ];
  const signOut = <PillButton label={l('Sair', 'Sign out')} onPress={logout} />;
  const STEPS = {
    link: {
      pill: l('1 de 3', '1 of 3'), left: signOut,
      title: l('Liga a tua escala', 'Connect your roster'),
      sub: l('A app lê os teus serviços no calendário do telemóvel e faz as contas a partir daí.', 'The app reads your duties from your phone’s calendar and does the maths from there.'),
      body: () => (
        <>
          {LINK_STEPS.map(([a, b], i) => <MarkRow key={a} first={i === 0} mark={{ glyph: String(i + 1) }} title={a} sub={b} />)}
          <Text style={[E.note, s.after]} maxFontSizeMultiplier={MAX}>{l('Os calendários são lidos no teu telemóvel, para encontrar a escala. Só se guarda o que vem do que escolheres.', 'Your calendars are read on your phone, to find the roster. Only what comes from the one you pick is saved.')}</Text>
        </>
      ),
      footer: () => (
        <>
          {cal.refused === 'settings' ? <StepNote>{l('A app não tem acesso ao calendário. Liga-o nas Definições do iPhone e volta: continuas daqui.', 'The app has no calendar access. Turn it on in iPhone Settings and come back: you carry on from here.')}</StepNote>
            : cal.refused ? <StepNote>{l('Sem acesso ao calendário. Toca outra vez para autorizar.', 'No calendar access. Tap again to allow it.')}</StepNote> : null}
          {cal.refused === 'settings'
            ? <WideButton label={l('Abrir as Definições', 'Open Settings')} onPress={() => { select(); Linking.openSettings(); }} loading={cal.busy} />
            : <WideButton glyph="cal" label={l('Ligar ao calendário', 'Connect calendar')} onPress={() => { select(); cal.connect(); }} loading={cal.busy} />}
          <WideButton outline glyph="doc" label={l('Importar o PDF da escala', 'Import the roster PDF')} onPress={() => withoutRoster(true)} disabled={cal.busy} />
          {textButton(l('Agora não', 'Not now'), () => withoutRoster(false), cal.busy)}
        </>
      ),
    },
    pick: {
      pill: l('2 de 3', '2 of 3'), back: () => { select(); setReadErr(null); go(() => setStep('link'), false); },
      title: l('Qual é o calendário da escala?', 'Which calendar has your roster?'),
      body: () => (
        <>
          <View accessibilityRole="radiogroup">
            {cal.cals.map((c, i) => {
              const on = cal.sel?.id === c.id;
              return (
                <MarkRow key={c.id} first={i === 0} mark={{ dot: c.color || C.round }} title={c.title} onPress={() => { select(); setReadErr(null); cal.setSel(c); }}
                  a11yRole="radio" a11yState={{ checked: on }}
                  sub={c.n > 0 ? `${i === 0 ? l('Sugerido · ', 'Suggested · ') : ''}${c.n} ${c.n === 1 ? l('serviço', 'duty') : l('serviços', 'duties')} ${l('nos próximos 2 meses', 'in the next 2 months')}` : (c.source || null)}
                  right={<View style={[s.tick, on ? null : s.ring]}>{on ? <Icon name="check" size={14} color={C.sheet} /> : null}</View>} />
              );
            })}
          </View>
          {cal.cals.length ? null : <Text style={E.note}>{l('Não há calendários neste telemóvel.', 'No calendars on this phone.')}</Text>}
          <View style={s.tip}>
            <Icon name="bulb" size={18} color={C.ink} />
            <Text style={[E.note, s.flex, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{l('Não vês a escala? Ativa no eCrew a sincronização com o calendário do telemóvel. Quando voltares, a lista atualiza-se.', 'Can’t see your roster? Turn on the sync to your phone’s calendar in eCrew. When you come back, the list updates.')}</Text>
          </View>
        </>
      ),
      footer: () => (
        <>
          {readErr ? (
            <StepNote>{readErr === 'empty'
              ? l(`Não encontrei serviços em "${cal.sel?.title || ''}". Escolhe outro calendário.`, `I found no duties in "${cal.sel?.title || ''}". Pick another calendar.`)
              : l('Não consegui ler este calendário. Tenta outra vez.', 'I could not read this calendar. Please try again.')}</StepNote>
          ) : null}
          <WideButton label={l('Ler a escala', 'Read the roster')} onPress={readRoster} loading={reading} disabled={!cal.sel} />
          {readErr || !cal.cals.length ? textButton(l('Continuar sem escala', 'Continue without a roster'), () => withoutRoster(false), reading) : null}
        </>
      ),
    },
    who: {
      pill: l('3 de 3', '3 of 3'), back: saving || saved ? undefined : () => { select(); setSaveErr(null); go(() => setStep(read ? 'pick' : 'link'), false); },
      title: read ? l('Confirma quem és', 'Confirm who you are') : l('Diz quem és', 'Say who you are'),
      sub: read ? readSummary({ ...read.sum, company: !!read.who.company, base: !!read.who.base, end: endLabel }, lang)
        : viaPdf ? l('A app precisa disto para ler o teu PDF, que escolhes a seguir.', 'The app needs this to read your PDF, which you pick next.')
          : l('Os limites e o salário dependem disto. Ligas a escala depois, no Início.', 'Your limits and pay depend on this. You connect the roster later, on Home.'),
      body: () => {
        const top = ['company', 'base'].filter((k) => told[k]);
        const rest = ['company', ...(shape.airline ? ['base'] : [])].filter((k) => !told[k] && (k === 'company' || shape.companyBases.length));
        // antes de se saber o tipo, mostram-se à mesma as perguntas que a companhia vai fazer (esbatidas)
        const after = draft.crewType ? shape.fields.filter((k) => !['company', 'crewType', 'base'].includes(k))
          : [...(shape.airline?.requires_category ? ['crewCategory'] : []), ...(shape.airline?.requires_contract ? ['crewContract'] : []), ...(shape.airline?.requires_category ? ['serviceStart'] : [])];
        return (
          <>
            {top.length ? <Text style={[E.section, s.firstSection]} accessibilityRole="header">{l('Lido na escala', 'Read from the roster')}</Text> : null}
            {top.map((k) => row(k))}
            {top.length ? <Text style={E.section} accessibilityRole="header">{l('Falta dizeres', 'Still needed')}</Text> : null}
            {rest.map((k) => row(k))}
            <View style={s.seg}>
              <PillSelect options={[l('Piloto', 'Pilot'), l('Cabine', 'Cabin')]} value={draft.crewType === 'pilot' ? l('Piloto', 'Pilot') : draft.crewType === 'cabin' ? l('Cabine', 'Cabin') : null}
                onPick={(o) => { if (!saving) pickType(o === l('Piloto', 'Pilot') ? 'pilot' : 'cabin'); }} l={l} />
            </View>
            {after.map((k) => row(k, !draft.crewType))}
          </>
        );
      },
      footer: () => (
        <>
          {saveErr ? <StepNote tone="stop">{saveErr}</StepNote> : null}
          <WideButton label={viaPdf ? l('Guardar e abrir o PDF', 'Save and open the PDF') : l('Guardar e entrar', 'Save and enter')} onPress={save} loading={saving} disabled={!!missing.length} />
        </>
      ),
    },
  };
  const textButton = (label, onPress, off) => (
    <TouchableOpacity style={s.textBtn} onPress={onPress} disabled={off} hitSlop={{ top: 8, bottom: 8, left: 20, right: 20 }} accessibilityRole="button" accessibilityState={{ disabled: !!off }}>
      <Text style={E.link}>{label}</Text>
    </TouchableOpacity>
  );
  const S = STEPS[step];

  return (
    <>
      <Entrada left={S.left} onBack={S.back} backLabel={l('Voltar', 'Back')} pill={S.pill} title={S.title} sub={S.sub} footer={S.footer()} stepKey={step} slide={slide}>
        {S.body()}
      </Entrada>
      <AnswerSheet which={sheet} onClose={() => setSheet(null)} l={l} lang={lang} maxH={height * 0.62} label={sheet ? FIELDS[sheet].label : ''}
        draft={draft} choices={choices}
        companies={airlines.map((a) => {
          // A escala que a app ainda não sabe ler fica à vista, sem escolha; só em desenvolvimento (Expo Go) se deixa escolher, para testes.
          const pending = isRosterPending(a), dev = typeof __DEV__ !== 'undefined' && __DEV__;
          return { id: a.id, label: a.name, disabled: pending && !dev, tag: pending ? (dev ? l('TESTE', 'TEST') : l('EM BREVE', 'SOON')) : null, sub: pending && !dev ? l('a app ainda não lê esta escala', 'the app can’t read this roster yet') : null };
        })}
        groupsFor={(query) => basesByCountry(shape.companyBases, { query, deviceCC, nameOf: (b) => baseCityName(b.code, b.city, lang), countryOf: (cc) => countryNameOf(cc, lang, countries) })
          .map((g) => ({ ...g, title: countryNameOf(g.cc, lang, countries) }))}
        onPick={(k, v) => { if (k === 'company') pickCompany(v); else pick({ [k]: v }); setSheet(null); }} />
      {/* O PDF abre a folha de sempre, já com o perfil gravado: a mesma leitura e as mesmas regras. */}
      <RosterImportSheet visible={pdfOpen} initialSource="paste" onConnect={() => { setPdfOpen(false); enter(); }} onClose={() => { setPdfOpen(false); enter(); }} onDone={() => { setPdfOpen(false); enter(); }} />
    </>
  );
}

// A folha de cada resposta: tocar numa opção escolhe e fecha; só a data tem botão (a roda não diz quando acabaste).
function AnswerSheet({ which, onClose, l, lang, maxH, label, draft, choices, companies, groupsFor, onPick }) {
  const [shown, setShown] = useState(which);        // o conteúdo fica enquanto a folha desce
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  useEffect(() => { if (which) { setShown(which); setQuery(''); setDate(draft.serviceStart || ''); } }, [which]); // eslint-disable-line react-hooks/exhaustive-deps
  const titleRef = useRef(label); if (label) titleRef.current = label;
  const k = which || shown;
  const groups = k === 'base' ? groupsFor(query) : [];
  return (
    <PeleSheet visible={!!which} onClose={onClose} bg={C.sheet}>
      <SheetHeader card title={titleRef.current} onClose={onClose} closeLabel={l('Fechar', 'Close')} style={s.sheetHead} />
      {k === 'serviceStart' ? (
        <>
          <Text style={E.note} maxFontSizeMultiplier={MAX}>{l('Roda até ao mês em que entraste. O dia é opcional: o traço quer dizer "não sei". A antiguidade entra no salário.', 'Scroll to the month you joined. The day is optional: the dash means “I don’t know”. Seniority counts towards your pay.')}</Text>
          <MonthYearWheel withDay value={date} lang={lang} onChange={setDate} />
          <WideButton label={l('Escolher', 'Choose')} onPress={() => onPick('serviceStart', date)} disabled={!isRealMonth(date)} hint={isRealMonth(date) ? undefined : l('Escolhe primeiro o mês na roda', 'Pick the month on the wheel first')} style={s.sheetBtn} />
        </>
      ) : k === 'base' ? (
        <>
          <View style={s.search}>
            <Icon name="search" size={16} color={C.tabSub} />
            <TextInput value={query} onChangeText={setQuery} style={[TXT3.line, s.searchIn]} placeholder={l('Procurar cidade ou código', 'Search city or code')} placeholderTextColor={C.tabSub}
              autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" accessibilityLabel={l('Procurar base', 'Search base')} />
          </View>
          <ScrollView style={{ maxHeight: maxH - 60 }} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {groups.map((g) => (
              <ChoiceCard key={g.cc} l={l} title={g.title} items={g.items.map((b) => ({ id: b.code, code: b.code, label: b.name, sub: b.seasonal ? l('base sazonal', 'seasonal base') : null }))}
                isSel={(id) => draft.base === id} onPick={(id) => onPick('base', id)} />
            ))}
            {groups.length ? null : <Text style={E.note}>{query.trim() ? l(`Nenhuma base com "${query.trim()}".`, `No base matches "${query.trim()}".`) : l('Não tenho as bases desta companhia. Vê a ligação à internet.', 'I don’t have this airline’s bases. Check your connection.')}</Text>}
          </ScrollView>
        </>
      ) : k === 'company' && !companies.length ? (
        <Text style={[E.note, s.list]}>{l('Não tenho a lista das companhias. Vê a ligação à internet e volta a abrir a app.', 'I don’t have the airline list. Check your connection and reopen the app.')}</Text>
      ) : k ? (
        <ScrollView style={{ maxHeight: maxH }} contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
          <ChoiceCard l={l} items={k === 'company' ? companies : (choices[k] || []).map((it) => ({ ...it, label: tx(it.label, lang) }))} isSel={(id) => draft[k] === id} onPick={(id) => onPick(k, id)} />
        </ScrollView>
      ) : null}
    </PeleSheet>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  after: { marginTop: SPACE.sm },
  firstSection: { paddingTop: 0 },
  field: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 60, paddingTop: SPACE.sm, paddingBottom: SPACE.md, borderBottomWidth: 1.5, borderBottomColor: CARD.rule },
  fieldVal: { marginTop: SPACE.xxs },
  off: { opacity: 0.4 },
  seg: { paddingVertical: SPACE.sm },
  tick: { width: 26, height: 26, borderRadius: RADIUS.pill, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  ring: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.caption },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, backgroundColor: C.neutral, borderRadius: RADIUS.xl, padding: SPACE.md, marginTop: SPACE.md },
  textBtn: { alignSelf: 'center', paddingVertical: SPACE.xs },
  sheetHead: { paddingHorizontal: 0, paddingTop: 0 },
  sheetBtn: { marginTop: SPACE.lg },
  list: { gap: SPACE.md, paddingBottom: SPACE.lg },
  search: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, height: 44, borderRadius: RADIUS.pill, backgroundColor: C.neutral, paddingHorizontal: SPACE.lg, marginBottom: SPACE.md },
  searchIn: { flex: 1, color: C.ink },
});
