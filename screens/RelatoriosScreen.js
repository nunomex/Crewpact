// CrewPact · OS RELATÓRIOS (a opção A "o mês em cima" de design/relatorios-3.html, com a ideia 2 de design/botao-menu-3.html, escolhidas
// pelo Nuno a 2026-12-23; antes, quatro cartões iguais com o seletor Mês/Ano por cima). O topo é o das abas (components/HomeCards.js ·
// HomeTop): o registo de tempos do período, que se escolhe numa pílula. A página é para ler: o que está por reclamar (laranja, só quando
// há) e os serviços que vão no papel, um a um (num ano, os meses). Os três papéis fazem-se na lista do botão do menu, "Fazer".
// O que se diz decide-o data/reportBoard.js (puro, com teste), com a mesma lista de serviços do Registo e da tabela (data/ftlRecord.js ·
// doneServices): só os que já se fizeram. As mudanças da escala sem nada por reclamar abrem-se do Perfil. Imagens do Nuno: 3441 (o
// período numa pílula) · 3407 e 3439 (o ano em meses) · 3417 (a folha com campos). Mobbin: Venmo e Lightyear (o extrato: tipo, período,
// PDF) · Canva (a folha) · Ladder (a lista que sobe do botão redondo).
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet, Alert, Share, Keyboard, AppState, useWindowDimensions } from 'react-native';
import { Text } from '../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { getLocales } from 'expo-localization';
import AsyncStorage from '../data/secureStorage';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import PillButton from '../components/PillButton';
import PeriodSheet from '../components/PeriodSheet';
import RecordIdentitySheet from '../components/RecordIdentitySheet';
import ServiceSheet from '../components/ServiceSheet';
import { HomeTop } from '../components/HomeCards';
import { topGiant } from '../data/homeCards';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { baseCityName } from '../data/countries';
import { tidyLabel } from '../data/profileCards';
import useTabBarSpace from '../hooks/useTabBarSpace';
import useMenuPage from '../hooks/useMenuPage';
import { t } from '../data/i18n';
import { select, success } from '../data/haptics';
import { AppContext } from '../data/appContext';
import { buildRecordModel, recordHtml, doneCodes, doneServices, dutiesCsv } from '../data/ftlRecord';
import { buildCareerModel, careerHtml } from '../data/careerRecord';
import { reportBoard, reportPeriods, claimCards, signalCount, periodRange, csvName } from '../data/reportBoard';
import { claimMoney } from '../data/changesBoard';
import { loadTold, toldKey } from '../data/remoteCodes';
import { printToPdfAndShare } from '../data/pdf';
import { disruptionsByDuty, stabilityCandidates } from '../data/disruption';
// Fontes da pele embebidas nos PDFs — módulo partilhado (245 + disrupção).
import { warmFontsCss, fontsCssNow } from '../data/pdfFonts';
// CSV como FICHEIRO a sério (2026-07-10: funciona em Expo Go — o dev build é só para LER PDFs): escreve na cache → share → apaga.
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const C = CARD.auto;
const MAX = 1.3;

export default function RelatoriosScreen({ navigation }) {
  const { lang, duties, dayLog, user, company, notify, rosterLog, isPilot, ae, aeAt, crewAt, crewCategory, crewHistory, companyHistory, baseHistory, airlines, bases, serviceStart, base, postFlightMin, rosterUnknown, homeBaseAt, cabinGapMin, splitAdminMin, aeEvents, claims: said } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const lg = lang === 'en' ? 'en' : 'pt';
  const { width: winW } = useWindowDimensions();
  const tabSpace = useTabBarSpace();

  // `now` é um só para o ecrã e para o papel: um serviço que acabe com o ecrã aberto não pode dar 14 em cima e 15 no PDF. Acerta-se ao
  // voltar à app e ao abrir a folha.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const sub = AppState.addEventListener('change', (a) => { if (a === 'active') setNow(new Date()); }); return () => sub.remove(); }, []);
  const [period, setPeriod] = useState(null);            // null = o de abertura (o último mês completo)
  const [pickOpen, setPickOpen] = useState(false);
  const data = { duties, now, lang: lg, postFlightMin: postFlightMin || 0, isPilot, baseAt: homeBaseAt };
  const kindLabel = (k) => t(`duties.kind.${k}`, lang);
  // Os códigos por conhecer que já se avisaram na Escala: lê-se ao voltar à página, para a frase não o pedir outra vez.
  const [toldKeys, setToldKeys] = useState([]);
  useFocusEffect(useCallback(() => { if (user?.id) loadTold(user.id).then(setToldKeys); }, [user?.id]));
  const told = Object.values(rosterUnknown || {}).flat().map((u) => u && u.code).filter((code) => code && toldKeys.includes(toldKey(company?.slug, code)));
  const b = useMemo(() => reportBoard({ ...data, period, kindLabel, unknown: rosterUnknown, told }), [duties, now, lg, period, postFlightMin, isPilot, homeBaseAt, rosterUnknown, toldKeys, company?.slug]);   // eslint-disable-line react-hooks/exhaustive-deps
  const range = b.period ? periodRange(b.period) : null;
  const scroll = useRef(null);
  const pickPeriod = (id) => { setPeriod(id); scroll.current?.scrollTo({ y: 0, animated: false }); };
  const [svc, setSvc] = useState(null);                  // a folha do serviço em que se tocou, por cima da página (F1)

  // SNC/RDP — só quando o acordo os modela (easyJet). Cada caso pelo acordo e pela categoria DO SEU mês (linha do tempo do contrato).
  const hasDisruption = !!(ae && ae.SNC_EUR != null);
  const claims = useMemo(() => (!hasDisruption ? [] : claimCards({
    cands: disruptionsByDuty(rosterLog, { isPilot, duties }), events: aeEvents, claims: said, now, period: b.period, lang: lg,
    eurOf: claimMoney({ aeAt, crewAt, crewCategory }).eurOf,
  })), [hasDisruption, rosterLog, isPilot, duties, aeEvents, said, now, b.period, lg, crewCategory]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Guardião da estabilidade (TAP): a mesma fundação, outra lei — conformidade, não €.
  const hasStability = !!(ae && /^tap/.test(String(ae.AE_ID || '')));
  const signals = useMemo(() => (hasStability ? signalCount({ cands: stabilityCandidates(rosterLog, { isPilot }), now, period: b.period }) : 0), [hasStability, rosterLog, isPilot, now, b.period]);

  // Identidade dos PDFs (nome + nº), guardada na mesma chave de sempre. A MESMA folha serve o Registo e a Carreira.
  const [recOpen, setRecOpen] = useState(false);
  const [recFor, setRecFor] = useState('245');           // '245' | 'career' | 'csv' (o que se está a fazer)
  const [recForm, setRecForm] = useState({ name: '', crewId: '' });
  useEffect(() => {
    if (!user?.id) return;
    AsyncStorage.getItem(`cp_record_${user.id}`).then((v) => { if (v) { try { setRecForm(JSON.parse(v)); } catch { /* corrompido */ } } }).catch(() => {});
  }, [user?.id]);
  // Pré-carrega as fontes AO ENTRAR; se ainda não estiverem prontas, gera-se com as do sistema (nunca se trava por tipografia).
  useEffect(() => { warmFontsCss(); }, []);

  // ESCUDO anti-toque-fantasma (bug device 2026-07-10): o toque que fecha a folha de partilha ATRAVESSA e aterra nos cartões por baixo.
  // Enquanto `busy` (e ~600 ms depois de fechar), os cartões ficam surdos.
  const [busy, setBusy] = useState(false);
  const open = (what) => { if (busy) return; select(); setNow(new Date()); setRecFor(what); setRecOpen(true); };
  // O círculo do menu: "Fazer", com os três papéis na lista; sem serviços feitos, sai. Enquanto se faz um, diz-se no nome da página.
  useMenuPage({ sub: busy ? l('a fazer…', 'making it…') : b.can ? null : l('sem serviços feitos', 'no duties done yet'), busy,
    list: b.papers.map((x) => ({ ...x, press: () => (x.key === 'csv' ? onCsv() : open(x.key)) })) });

  const baseNameOf = (code) => { const x = (bases || []).find((y) => y.code === code); return x ? baseCityName(code, x.city, lg) : code; };
  const makeRecord = async () => {
    const model = buildRecordModel({
      duties: Object.fromEntries(Object.entries(duties || {}).filter(([d]) => d >= range.start && d < range.end)), dayLog, rosterLog,   // o arquivo das mudanças: as correções das horas vão com a linha
      // Serviço até ao sign-off/pós-voo e o repouso que houve até ao serviço seguinte, mesmo fora do período (A-168). Só o que já se fez.
      asOf: now, postFlightMin: postFlightMin || 0, isPilot, cabinGapMin, splitAdminMin, baseAt: homeBaseAt, baseName: baseNameOf, allDuties: duties,
      ...range, unknown: rosterUnknown,   // um código que a app não conhece pode ser um serviço: o papel di-lo, e não afirma o repouso à volta dele
      name: recForm.name, crewId: recForm.crewId, operator: company?.name || '', email: user?.email || '',
      generatedAt: new Date(),
    });
    await printToPdfAndShare(recordHtml(model, lang, fontsCssNow()), 'CrewPact · FTL.245');
    success();
    notify && notify(l('Registo gerado', 'Record generated'));
  };
  const makeCareer = async () => {
    // Linha do tempo do contrato: entradas em companhias, transferências de base e vínculo entram no Percurso, com os nomes do catálogo.
    const coNameOf = (id) => { const a = (airlines || []).find((x) => x.id === id || x.slug === id); return a ? a.name : null; };
    const model = buildCareerModel({
      duties, now, crewHistory, companyHistory, baseHistory, companyName: coNameOf, baseName: baseNameOf, serviceStart, postFlightMin,
      name: recForm.name, crewId: recForm.crewId, operator: company?.name || '', base: base ? baseNameOf(base) : '', categoryNow: crewCategory || '',
      generatedAt: new Date(),
      // A tabela salarial do AE PROVA a promoção (base superior à data da mudança), com o acordo da companhia DESSE mês.
      baseAt: ae && ae.monthlyBase ? (cat, ym) => { const a = aeAt(ym); return a && a.monthlyBase ? a.monthlyBase(cat, { ym }) : null; } : null,
    });
    // O nome de cada categoria pelo acordo da companhia DESSE mês (sem mês = o atual).
    const catLbl = (id, ym) => { const a = ym ? aeAt(ym) : ae; const n = a && a.categoryLabel ? a.categoryLabel(id, lg) : null; return n && lg === 'pt' ? tidyLabel(n) : n; };
    await printToPdfAndShare(careerHtml(model, lg, fontsCssNow(), catLbl), l('CrewPact · Carreira', 'CrewPact · Career'));
    success();
    notify && notify(l('Processo gerado', 'Record generated'));
  };
  const onGenerate = () => {
    if (busy) return;   // um segundo toque com a folha ainda a sair
    if (user?.id) AsyncStorage.setItem(`cp_record_${user.id}`, JSON.stringify(recForm)).catch(() => {});
    // O teclado e a folha têm de fechar ANTES de o print/share apresentar (o iOS trava com transições sobrepostas — 2026-07-10).
    Keyboard.dismiss();
    setRecOpen(false);
    setBusy(true);
    setTimeout(async () => {
      try { await (recFor === 'career' ? makeCareer() : makeRecord()); } catch { Alert.alert(recFor === 'career' ? CAREER : RECORD, t('duties.recErr', lang)); }
      setTimeout(() => setBusy(false), 600);   // engole o toque-fantasma da dispensa da partilha
    }, 450);
  };
  const onCsv = async () => {
    if (busy) return;
    select(); setRecFor('csv'); setBusy(true);
    const csv = dutiesCsv(doneServices({ ...data, ...range, asOf: now }).list, { lang: lg, kindLabel, decimal: getLocales()[0]?.decimalSeparator,
      codes: doneCodes({ unknown: rosterUnknown, duties, ...range, asOf: now, postFlightMin: postFlightMin || 0 }) }), file = csvName(b.period, lg);
    try {
      // FICHEIRO .csv real, que abre direto no Excel/Numbers. BOM UTF-8 para os acentos não partirem no Excel. Apaga-se depois.
      const uri = `${FileSystem.cacheDirectory}${file}`;
      await FileSystem.writeAsStringAsync(uri, `\uFEFF${csv}`);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: file });
      else await Share.share({ message: csv, title: file });
      try { await FileSystem.deleteAsync(uri, { idempotent: true }); } catch { /* a cache limpa-se sozinha */ }
    } catch {
      // Qualquer falha do caminho-ficheiro → o texto continua a sair (nunca fica preso).
      try { await Share.share({ message: csv, title: file }); } catch { /* cancelado */ }
    }
    setTimeout(() => setBusy(false), 600);
  };
  const go = (screen, params) => { if (busy) return; select(); navigation.navigate(screen, params); };

  const RECORD = l('Registo de tempos', 'Times record'), CAREER = l('Processo de carreira', 'Career record');
  // Um cartão que leva a outro ecrã: o nome e uma linha.
  const card = ({ key, title, sub, onPress, hint, hot }) => (
    <TouchableOpacity key={key} style={[s.card, { backgroundColor: hot ? C.alert : C.neutral }]} onPress={onPress} activeOpacity={0.7}
      accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} accessibilityHint={hint}>
      {hot ? <View style={s.mark}><Text style={[TXT3.badge, { color: CARD.onCard }]} allowFontScaling={false}>!</Text></View> : null}
      <View style={s.names}>
        <Text style={[TXT3.slimTitle, { color: hot ? CARD.onCard : C.ink }]} maxFontSizeMultiplier={MAX}>{title}</Text>
        <Text style={[TXT3.slimSub, { color: hot ? CARD.onCardSub : C.neutralSub }]} maxFontSizeMultiplier={MAX}>{sub}</Text>
      </View>
      <Icon name="chevron" size={13} color={hot ? CARD.onCard : C.tabSub} />
    </TouchableOpacity>
  );
  // Um serviço do papel (tocar abre a folha dele, para se corrigir o que estiver mal) ou, num ano, um mês (tocar mostra-o).
  const row = (r, i) => (
    <TouchableOpacity key={r.key} style={[s.row, i ? s.rule : null]} activeOpacity={0.7} onPress={() => { if (busy) return; select(); if (r.ym) pickPeriod(r.ym); else setSvc({ iso: r.iso, idx: r.idx }); }}
      accessibilityRole="button" accessibilityLabel={r.say} accessibilityHint={r.ym ? l('Mostra os serviços desse mês', 'Shows that month’s duties') : l('Abre o serviço', 'Opens the duty')}>
      {r.day ? <Text style={[TXT3.slimTitle, s.day, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{r.day}</Text> : null}
      <View style={s.names}>
        <Text style={[TXT3.lineVal, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{r.title}</Text>
        <Text style={[TXT3.cardSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{r.sub}</Text>
      </View>
      {r.val ? <Text style={[TXT3.lineVal, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{r.val}</Text> : null}
    </TouchableOpacity>
  );

  const back = <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />;
  const pill = b.pill ? <PillButton label={b.pill} chevron ink={C.ink} onPress={() => { select(); setPickOpen(true); }} hint={l('Escolher o período', 'Choose the period')} /> : null;
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      {b.top ? (
        <HomeTop top={b.top} C={C} size={topGiant(b.top, winW - 2 * SPACE.lgPlus).size} l={l} left={back} right={pill} rightW={0} />
      ) : (
        <View style={s.top}>
          <View style={s.topRow}>{back}<Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Relatórios', 'Reports')}</Text></View>
          <Text style={[TXT3.what, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{b.lead}</Text>
        </View>
      )}
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView ref={scroll} style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          {claims.map((c) => card({ key: `c${c.ym}`, title: c.title, sub: c.sub, hot: !c.done, onPress: () => go('Disrupcao', { ym: c.ym }), hint: l('Abre os casos desse mês', 'Opens that month’s cases') }))}
          {signals ? card({ key: 'sinais', title: l(signals === 1 ? '1 sinal fora dos limites' : `${signals} sinais fora dos limites`, signals === 1 ? '1 flag outside the limits' : `${signals} flags outside the limits`),
            sub: l('estabilidade do planeamento', 'roster stability'), hot: true, onPress: () => go('Estabilidade') }) : null}
          {b.can ? (
            <>
              <View style={s.heading} accessible accessibilityRole="header" accessibilityLabel={b.head.what}>
                <Text style={[TXT3.pill, s.flex, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{b.head.what}</Text>
                <Text style={[TXT3.cardSub, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{b.head.unit}</Text>
              </View>
              {b.doubt ? <Text style={[TXT3.cardSub, s.note]} maxFontSizeMultiplier={MAX}>{b.doubt}</Text> : null}
              <View style={[s.list, { backgroundColor: C.neutral }]}>{b.rows.map(row)}</View>
              {b.note ? <Text style={[TXT3.cardSub, s.note]} maxFontSizeMultiplier={MAX}>{b.note}</Text> : null}
            </>
          ) : (
            <View style={s.empty}>
              <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{l('Ainda sem serviços feitos', 'No duties done yet')}</Text>
              <Text style={[TXT3.cardSub, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{l('Quando acabares o primeiro, ele aparece aqui, e o botão do menu passa a fazer os papéis.', 'Once you finish the first one, it shows up here and the menu button makes the documents.')}</Text>
            </View>
          )}
          {hasStability && !signals ? card({ key: 'estabilidade', title: l('Estabilidade do planeamento', 'Roster stability'), sub: l('os limites do acordo, mês a mês', 'the agreement’s limits, month by month'), onPress: () => go('Estabilidade') }) : null}
          <Text style={[TXT3.cardSub, s.note]} maxFontSizeMultiplier={MAX}>
            {l(`Tudo é feito no teu telemóvel. A ${company?.name || 'companhia'} mantém os registos oficiais dela.`, `Everything is made on your phone. ${company?.name || 'Your airline'} keeps its own official records.`)}
          </Text>
        </ScrollView>
      </View>
      <PeriodSheet visible={pickOpen} onClose={() => setPickOpen(false)} lang={lang} year={(b.period || '').slice(0, 4)} onPick={pickPeriod}
        list={(year) => reportPeriods({ ...data, year, period: b.period })} />
      <ServiceSheet svc={svc} onClose={() => setSvc(null)} navigation={navigation} onPick={(i) => setSvc((c) => (c ? { ...c, idx: i } : c))} />
      {/* A identidade dos documentos (nome + nº de tripulante) — pedida ao gerar, guardada; uma peça só (2026-11-14). */}
      <RecordIdentitySheet visible={recOpen} onClose={() => setRecOpen(false)} form={recForm} setForm={setRecForm} onGenerate={onGenerate} lang={lang}
        title={recFor === 'career' ? CAREER : RECORD} sub={recFor === 'career' ? b.career : b.line} cta={l('Fazer o PDF', 'Make the PDF')}
        hint={recFor === 'career' ? l('Só entram serviços já feitos. O nome e o número ficam guardados para a próxima.', 'Only duties already done. Your name and number are kept for next time.')
          : l('Segue o ORO.FTL.245, só com serviços já feitos. O nome e o número ficam guardados para a próxima.', 'Follows ORO.FTL.245, with duties already done only. Your name and number are kept for next time.')} />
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
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 66, borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md },
  names: { flex: 1, minWidth: 0, gap: SPACE.xxs },
  mark: { width: 24, height: 24, borderRadius: RADIUS.pill, backgroundColor: CARD.dur, alignItems: 'center', justifyContent: 'center' },
  heading: { flexDirection: 'row', alignItems: 'baseline', gap: SPACE.sm, paddingHorizontal: SPACE.lg, paddingTop: SPACE.xs },
  list: { borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 52, paddingVertical: SPACE.s },
  rule: { borderTopWidth: 1, borderTopColor: CARD.rule },
  day: { minWidth: 22, textAlign: 'right' },
  note: { color: C.tabSub, paddingHorizontal: SPACE.lg },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub, borderRadius: RADIUS.xxl, padding: SPACE.lg, gap: SPACE.sm, marginTop: SPACE.xs },
});
