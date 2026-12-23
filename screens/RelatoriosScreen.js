// CrewPact · OS RELATÓRIOS (a opção A "o mês em cima" de design/relatorios-3.html, escolhida pelo Nuno a 2026-12-23; antes, quatro cartões
// iguais com o seletor Mês/Ano por cima). O topo é o das abas (components/HomeCards.js · HomeTop): o que vai no papel, com o período numa
// pílula. Na folha branca: o que está por reclamar (laranja, só quando há), os dois documentos do período e, à parte, os que não dependem
// dele. O círculo do menu é o "PDF" do Registo. O que se diz decide-o data/reportBoard.js (puro, com teste), com a mesma lista de serviços
// do Registo e da tabela (data/ftlRecord.js · doneServices): só os que já se fizeram. Imagens do Nuno: 3441 (o período numa pílula) ·
// 3407 e 3439 (o ano em meses) · 3417 (a folha com campos). Mobbin: Venmo e Lightyear (o extrato: tipo, período, PDF) · Canva (a folha).
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, Share, Keyboard, AppState, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '../data/secureStorage';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import PillButton from '../components/PillButton';
import PeriodSheet from '../components/PeriodSheet';
import RecordIdentitySheet from '../components/RecordIdentitySheet';
import { HomeTop } from '../components/HomeCards';
import { topGiant } from '../data/homeCards';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { baseCityName } from '../data/countries';
import useTabBarSpace from '../hooks/useTabBarSpace';
import useMenuPage from '../hooks/useMenuPage';
import { t } from '../data/i18n';
import { select, success } from '../data/haptics';
import { AppContext } from '../data/appContext';
import { buildRecordModel, recordHtml, doneServices, dutiesCsv } from '../data/ftlRecord';
import { buildCareerModel, careerHtml } from '../data/careerRecord';
import { reportBoard, reportPeriods, claimCards, signalCount, periodRange, csvName } from '../data/reportBoard';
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
  const { lang, duties, dayLog, user, company, notify, rosterLog, isPilot, ae, aeAt, crewAt, crewCategory, crewHistory, companyHistory, baseHistory, airlines, bases, serviceStart, base, postFlightMin, homeBaseAt, cabinGapMin, splitAdminMin, aeEvents, claims: said } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const lg = lang === 'en' ? 'en' : 'pt';
  const locale = lang === 'en' ? 'en-GB' : 'pt-PT';
  const { width: winW } = useWindowDimensions();
  const tabSpace = useTabBarSpace();

  // `now` é um só para o ecrã e para o papel: um serviço que acabe com o ecrã aberto não pode dar 14 em cima e 15 no PDF. Acerta-se ao
  // voltar à app e ao abrir a folha.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const sub = AppState.addEventListener('change', (a) => { if (a === 'active') setNow(new Date()); }); return () => sub.remove(); }, []);
  const [period, setPeriod] = useState(null);            // null = o de abertura (o último mês completo)
  const [pickOpen, setPickOpen] = useState(false);
  const data = { duties, now, lang: lg, postFlightMin: postFlightMin || 0, isPilot, baseAt: homeBaseAt };
  const b = useMemo(() => reportBoard({ ...data, period, serviceStart }), [duties, now, lg, period, serviceStart, postFlightMin, isPilot, homeBaseAt]);   // eslint-disable-line react-hooks/exhaustive-deps
  const range = b.period ? periodRange(b.period) : null;

  // SNC/RDP — só quando o acordo os modela (easyJet). Cada caso pelo acordo e pela categoria DO SEU mês (linha do tempo do contrato).
  const hasDisruption = !!(ae && ae.SNC_EUR != null);
  const claims = useMemo(() => (!hasDisruption ? [] : claimCards({
    cands: disruptionsByDuty(rosterLog, { isPilot, duties }), events: aeEvents, claims: said, now, period: b.period, lang: lg,
    eurOf: (c) => {
      const ym = String(c.dutyDate).slice(0, 7), a = aeAt(ym);
      if (!a) return 0;
      if (c.type === 'snc') return (a.snc ? a.snc(ym) : a.SNC_EUR) || 0;
      return a.rdp ? a.rdp(crewAt(ym).category || crewCategory, ym) : 0;
    },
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
  useMenuPage({ press: b.can ? () => open('245') : null });   // o círculo do menu: "PDF"; sem serviços feitos, o Simular

  const makeRecord = async () => {
    const model = buildRecordModel({
      duties: Object.fromEntries(Object.entries(duties || {}).filter(([d]) => d >= range.start && d < range.end)), dayLog, rosterLog,   // o arquivo das mudanças: as correções das horas vão com a linha
      // Serviço até ao sign-off/pós-voo e o repouso que houve até ao serviço seguinte, mesmo fora do período (A-168). Só o que já se fez.
      asOf: now, postFlightMin: postFlightMin || 0, isPilot, cabinGapMin, splitAdminMin, baseAt: homeBaseAt, allDuties: duties,
      name: recForm.name, crewId: recForm.crewId, operator: company?.name || '', email: user?.email || '',
      generatedAt: new Date().toLocaleString(locale),
    });
    await printToPdfAndShare(recordHtml(model, lang, fontsCssNow()), 'CrewPact · FTL.245');
    success();
    notify && notify(l('Registo gerado', 'Record generated'));
  };
  const makeCareer = async () => {
    // Linha do tempo do contrato: entradas em companhias, transferências de base e vínculo entram no Percurso, com os nomes do catálogo.
    const coNameOf = (id) => { const a = (airlines || []).find((x) => x.id === id || x.slug === id); return a ? a.name : null; };
    const baseNameOf = (code) => { const x = (bases || []).find((y) => y.code === code); return x ? baseCityName(code, x.city, lg) : code; };
    const model = buildCareerModel({
      duties, now, crewHistory, companyHistory, baseHistory, companyName: coNameOf, baseName: baseNameOf, serviceStart, postFlightMin,
      name: recForm.name, crewId: recForm.crewId, operator: company?.name || '', base: base || '', categoryNow: crewCategory || '',
      generatedAt: new Date().toLocaleDateString(locale),
      // A tabela salarial do AE PROVA a promoção (base superior à data da mudança), com o acordo da companhia DESSE mês.
      baseAt: ae && ae.monthlyBase ? (cat, ym) => { const a = aeAt(ym); return a && a.monthlyBase ? a.monthlyBase(cat, { ym }) : null; } : null,
    });
    // O nome de cada categoria pelo acordo da companhia DESSE mês (sem mês = o atual).
    const catLbl = (id, ym) => { const a = ym ? aeAt(ym) : ae; return a && a.categoryLabel ? a.categoryLabel(id, lg) : null; };
    await printToPdfAndShare(careerHtml(model, lg, fontsCssNow(), catLbl), l('CrewPact · Carreira', 'CrewPact · Career'));
    success();
    notify && notify(l('Processo gerado', 'Record generated'));
  };
  const onGenerate = () => {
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
    const csv = dutiesCsv(doneServices({ ...data, ...range, asOf: now }).list), file = csvName(b.period, lg);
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
  const making = l('a fazer…', 'making it…');
  // Um cartão: o nome, uma linha, e o tipo do ficheiro (ou a seta, quando leva a outro ecrã).
  const card = ({ key, title, sub, tag, onPress, hint, hot }) => (
    <TouchableOpacity key={key || title} style={[s.card, { backgroundColor: hot ? C.alert : C.neutral }]} onPress={onPress} activeOpacity={0.7}
      accessibilityRole="button" accessibilityLabel={[title, sub, tag].filter(Boolean).join(', ')} accessibilityHint={hint} accessibilityState={{ busy: busy && !!tag }}>
      {hot ? <View style={s.mark}><Text style={[TXT3.badge, { color: CARD.onCard }]} allowFontScaling={false}>!</Text></View> : null}
      <View style={s.names}>
        <Text style={[TXT3.slimTitle, { color: hot ? CARD.onCard : C.ink }]} maxFontSizeMultiplier={MAX}>{title}</Text>
        <Text style={[TXT3.slimSub, { color: hot ? CARD.onCardSub : C.neutralSub }]} maxFontSizeMultiplier={MAX}>{sub}</Text>
      </View>
      {tag ? <View style={[s.tag, { backgroundColor: C.round }]}><Text style={[TXT3.act, { color: C.ink }]} allowFontScaling={false}>{tag}</Text></View>
        : <Icon name="chevron" size={13} color={hot ? CARD.onCard : C.tabSub} />}
    </TouchableOpacity>
  );

  const back = <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />;
  const pill = b.pill ? <PillButton label={b.pill} chevron ink={C.ink} onPress={() => { select(); setPickOpen(true); }} hint={l('Escolher o período', 'Choose the period')} /> : null;
  const quiet = (hasDisruption && !claims.length) || (hasStability && !signals);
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
        <ScrollView style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          {claims.map((c) => card({ key: `c${c.ym}`, title: c.title, sub: c.sub, hot: !c.done, onPress: () => go('Disrupcao', { ym: c.ym }), hint: l('Abre os casos desse mês', 'Opens that month’s cases') }))}
          {signals ? card({ key: 'sinais', title: l(signals === 1 ? '1 sinal fora dos limites' : `${signals} sinais fora dos limites`, signals === 1 ? '1 flag outside the limits' : `${signals} flags outside the limits`),
            sub: l('estabilidade do planeamento', 'roster stability'), hot: true, onPress: () => go('Estabilidade') }) : null}
          {b.can ? (
            <>
              {card({ title: RECORD, sub: busy && recFor === '245' ? making : l('voo, serviço e repouso, para assinares', 'flight, duty and rest, for you to sign'), tag: 'PDF', onPress: () => open('245') })}
              {card({ title: l('Escala em tabela', 'Roster as a table'), sub: busy && recFor === 'csv' ? making : l('uma linha por serviço, para o Excel', 'one row per duty, for Excel'), tag: 'CSV', onPress: onCsv })}
              {b.note ? <Text style={[TXT3.cardSub, s.note]} maxFontSizeMultiplier={MAX}>{b.note}</Text> : null}
            </>
          ) : (
            <View style={s.empty}>
              <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{l('Ainda sem serviços feitos', 'No duties done yet')}</Text>
              <Text style={[TXT3.cardSub, { color: C.tabSub }]} maxFontSizeMultiplier={MAX}>{l('Quando acabares o primeiro, o registo de tempos e a tabela aparecem aqui.', 'Once you finish the first one, the times record and the table show up here.')}</Text>
            </View>
          )}
          {b.career || quiet ? <Text style={[TXT3.pill, s.heading]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{b.can ? l('Não depende do mês', 'Not tied to the month') : l('Também aqui', 'Also here')}</Text> : null}
          {b.career ? card({ title: CAREER, sub: busy && recFor === 'career' ? making : b.career, tag: 'PDF', onPress: () => open('career') }) : null}
          {/* Sem nada em aberto, o ecrã dos casos continua a abrir-se daqui (a prova de um caso já registado faz-se lá). Não se diz "nada por
              reclamar": o aviso só olha para o mês corrente, o anterior e o que está à vista. */}
          {hasDisruption && !claims.length ? card({ title: l('Mudanças da escala', 'Roster changes'), sub: isPilot ? l('SNC, mês a mês', 'SNC, month by month') : l('SNC e RDP, mês a mês', 'SNC and RDP, month by month'), onPress: () => go('Disrupcao', b.period && b.period.length === 7 ? { ym: b.period } : undefined) }) : null}
          {hasStability && !signals ? card({ title: l('Estabilidade do planeamento', 'Roster stability'), sub: l('os limites do acordo, mês a mês', 'the agreement’s limits, month by month'), onPress: () => go('Estabilidade') }) : null}
          <Text style={[TXT3.cardSub, s.note]} maxFontSizeMultiplier={MAX}>
            {l(`Tudo é feito no teu telemóvel. A ${company?.name || 'companhia'} mantém os registos oficiais dela.`, `Everything is made on your phone. ${company?.name || 'Your airline'} keeps its own official records.`)}
          </Text>
        </ScrollView>
      </View>
      <PeriodSheet visible={pickOpen} onClose={() => setPickOpen(false)} lang={lang} year={(b.period || '').slice(0, 4)} onPick={setPeriod}
        list={(year) => reportPeriods({ ...data, year, period: b.period })} />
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
  tag: { height: 32, paddingHorizontal: SPACE.lg, borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  heading: { color: C.tabSub, paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  note: { color: C.tabSub, paddingHorizontal: SPACE.lg },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.tabSub, borderRadius: RADIUS.xxl, padding: SPACE.lg, gap: SPACE.sm, marginTop: SPACE.xs },
});
