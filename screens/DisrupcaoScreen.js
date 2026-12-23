// CrewPact · MUDANÇAS DA ESCALA (a Disrupção; a opção A de design/mudancas-3.html, escolhida pelo Nuno a 2026-12-23): um caso de cada vez.
// A app viu a escala mudar em cima da hora; o acordo paga (SNC: Cl. 66.ª da cabine, Art. 65.º dos pilotos · RDP: Cl. 67.ª, só cabine).
//   em cima   — quanto falta reclamar, sem o que já está no mês nem o que não se aplica
//   a laranja — o caso mais recente aberto, com o que mudou e o que falta; os outros por confirmar numa linha
//   o círculo do menu, "Prova", abre a folha desse caso (tocar no cartão também; a página não repete o botão — a ideia 1 de
//   design/botao-menu-3.html): duas perguntas no lugar da frase da lei → a prova em PDF → onde se entrega → pô-lo no mês
//   em baixo  — os mais antigos, os que já estão no mês e os que não se aplicam (tudo se abre e se desfaz)
// O que se decide está em data/changesBoard.js (golden test:changes); os casos, em data/disruption.js. Referências: as imagens 3409, 3435,
// 3432 e 3417 do Nuno e as do Mobbin citadas no esboço.
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Keyboard, AppState, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '../data/secureStorage';
import { AppContext } from '../data/appContext';
import { CARD, TXT3, SPACE, RADIUS } from '../data/constants';
import { t } from '../data/i18n';
import { select, success } from '../data/haptics';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import ClaimSheet, { ChangeRow } from '../components/ClaimSheet';
import RecordIdentitySheet from '../components/RecordIdentitySheet';
import { HomeTop } from '../components/HomeCards';
import useTabBarSpace from '../hooks/useTabBarSpace';
import useMenuPage from '../hooks/useMenuPage';
import { topGiant } from '../data/homeCards';
import { disruptionsByDuty, disruptionDelta, disruptionHtml } from '../data/disruption';
import { claimMoney, changesBoard, claimSheet, claimKey, answer, mark, euros } from '../data/changesBoard';
import { printToPdfAndShare } from '../data/pdf';
import { warmFontsCss, fontsCssNow } from '../data/pdfFonts';

const C = CARD.auto;
const MAX = 1.3;
const MON3 = { pt: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'], en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] };

export default function DisrupcaoScreen({ navigation, route }) {
  const { lang, rosterLog, duties, isPilot, aeAt, crewAt, crewCategory, user, company, notify, aeEvents, addAeEvents, removeAeEvent, claims, setClaims } = useContext(AppContext);
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const lg = lang === 'en' ? 'en' : 'pt';
  const who = company?.name || 'easyJet';
  const { width: winW } = useWindowDimensions();
  const tabSpace = useTabBarSpace();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const sub = AppState.addEventListener('change', (a) => { if (a === 'active') setNow(new Date()); }); return () => sub.remove(); }, []);
  useEffect(() => { warmFontsCss(); }, []);

  // O mês do serviço de onde se veio (o aviso do RDP no Início, a SNC no dia da Escala, os Relatórios): o caso dele abre primeiro.
  const from = /^\d{4}-\d{2}$/.test(String(route?.params?.ym || '')) ? route.params.ym : null;
  // Um SNC e um RDP por serviço: o plano contra o serviço final (auditoria A-024). Cada caso pelo acordo e pela categoria DO SEU mês; os
  // valores do Anexo I já estão modelados no AE: snc(ym) · rdp(cat, ym) = 1 setor nominal ou o mínimo, o maior (golden test:ae).
  const cands = useMemo(() => disruptionsByDuty(rosterLog, { isPilot, duties }), [rosterLog, isPilot, duties]);
  const { eurOf, pays } = claimMoney({ aeAt, crewAt, crewCategory });
  const b = useMemo(() => changesBoard({ cands, claims, events: aeEvents, eurOf, pays, isPilot, now, from, lang: lg, who }),
    [cands, claims, aeEvents, isPilot, now, from, lg, who, aeAt, crewAt, crewCategory]);   // eslint-disable-line react-hooks/exhaustive-deps

  // A folha de um caso, e a do nome e do número (a mesma do Registo: `cp_record_<uid>`), que faz o PDF.
  const [caseKey, setCaseKey] = useState(null);
  const [caseOpen, setCaseOpen] = useState(false);
  const cur = cands.find((c) => claimKey(c) === caseKey) || null;
  const sheet = cur ? claimSheet(cur, { claims, events: aeEvents, eurOf, lang: lg, who, now }) : null;
  const [recOpen, setRecOpen] = useState(false);
  const [recForm, setRecForm] = useState({ name: '', crewId: '' });
  useEffect(() => {
    if (!user?.id) return;
    AsyncStorage.getItem(`cp_record_${user.id}`).then((v) => { if (v) { try { setRecForm(JSON.parse(v)); } catch { /* corrompido */ } } }).catch(() => {});
  }, [user?.id]);
  const [busy, setBusy] = useState(false);   // o escudo: o toque que fecha a partilha não aterra nos cartões (ver RelatoriosScreen)

  const openCase = (key) => { if (busy) return; select(); setNow(new Date()); setCaseKey(key); setCaseOpen(true); };
  const openProof = (key) => { if (busy) return; select(); setCaseKey(key); setRecOpen(true); };
  // O círculo do menu é a "Prova": abre o caso que está à espera. Sem nenhum, o botão sai.
  useMenuPage({ sub: b.sub, press: b.next ? () => openCase(b.next) : null });

  const undo = (f) => ({ label: l('Desfazer', 'Undo'), onPress: () => { success(); f(); } });
  const unlog = (key) => {
    const e = b.logged.find((r) => r.key === key), ev = e && (aeEvents || []).find((x) => x.id === e.id);
    if (!ev) return;
    removeAeEvent(ev.id);
    notify && notify(l('Tirado do mês', 'Taken off the month'), e.title, 'del', undo(() => addAeEvents([ev])));
  };
  const act = (what) => {
    if (!cur) return;
    const key = caseKey, before = (claims || {})[key], title = sheet.title;
    setCaseOpen(false);
    if (what === 'proof') { setTimeout(() => setRecOpen(true), 350); return; }   // uma folha de cada vez: a 2.ª sobe depois de a 1.ª descer
    success();
    if (what === 'unlog') { unlog(key); return; }
    setClaims((all) => mark(all, cur, { out: true }));
    notify && notify(l('Fora da lista', 'Off the list'), title, 'del', undo(() => setClaims((all) => ({ ...all, [key]: before }))));
  };
  const log = (r) => {
    if (busy) return;
    const [type, date] = r.key.split('|'), id = `clm-${type}-${date}`;
    success();
    addAeEvents([{ id, date, type }]);
    notify && notify(l('Já conta no mês', 'Now in the month'), r.title, 'ok', undo(() => removeAeEvent(id)));
  };

  const generate = () => {
    const c = cur;
    if (!c) return;
    if (user?.id) AsyncStorage.setItem(`cp_record_${user.id}`, JSON.stringify(recForm)).catch(() => {});
    // O teclado e a folha têm de fechar ANTES de o print/share apresentar (o iOS trava com transições sobrepostas — 2026-07-10).
    Keyboard.dismiss();
    setRecOpen(false);
    setBusy(true);
    setTimeout(async () => {
      try {
        await printToPdfAndShare(disruptionHtml({ header: header(c), events: [evidence(c)] }, lang, fontsCssNow()), `CrewPact · ${c.type.toUpperCase()} ${c.dutyDate}`);
        const at = new Date();
        setNow(at);
        setClaims((all) => mark(all, c, { doneAt: `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}` }));
        success();
        notify && notify(l('Prova feita', 'Proof made'));
      } catch { Alert.alert(TITLE, t('duties.recErr', lang)); }
      setTimeout(() => setBusy(false), 600);   // engole o toque-fantasma da dispensa da partilha
    }, 450);
  };
  const header = (c) => ({
    name: recForm.name, crewId: recForm.crewId, operator: company?.name || '', generatedAt: new Date().toLocaleString(lang === 'en' ? 'en-GB' : 'pt-PT'),
    ghost: `${MON3[lg][+c.dutyDate.slice(5, 7) - 1]} ’${c.dutyDate.slice(2, 4)}`,
  });
  const evidence = (c) => {
    const eur = eurOf(c), nominal = c.type === 'rdp' ? l(' (1 setor nominal ou o mínimo do Anexo I — o maior)', ' (1 nominal sector or the Annex I floor — whichever is higher)') : '';
    return {
      dutyDate: c.dutyDate, route: c.route || null, type: c.type, clause: c.clause, declared: true,
      beforeLine: l(`report ${c.before.report || '—'} · fim do serviço ${c.before.end || '—'}+30`, `report ${c.before.report || '—'} · end of duty ${c.before.end || '—'}+30`),
      afterLine: disruptionDelta(c, lang), detectedAt: String(c.detectedAt || '').replace('T', ', '),
      valueLabel: eur != null ? `${euros(eur, lg)}${nominal}` : l('ver Anexo I do AE', 'see CLA Annex I'),
      lawLine: c.type === 'rdp'
        ? (c.uncertain
          ? l('AE easyJet×SNPVAC (BTE 8/2024), Cl. 67.ª: alteração ≥119 min — INCERTO: a app não viu a alteração no dia da operação, ou o fim real ficou abaixo dos 119 min · Anexo I/11', 'easyJet×SNPVAC CLA (BTE 8/2024), Cl. 67: change ≥119 min — UNCERTAIN: the app did not see the change on the day of operation, or the actual end was below 119 min · Annex I/11')
          : l('AE easyJet×SNPVAC (BTE 8/2024), Cl. 67.ª: alteração ≥119 min no dia da operação · Anexo I/11', 'easyJet×SNPVAC CLA (BTE 8/2024), Cl. 67: change ≥119 min on the day of operation · Annex I/11'))
        : isPilot
          ? (String(c.dutyDate || '') >= '2026-06-26'
            ? l('AE easyJet×SPAC (BTE 29/2026), Art. 65.º: SNC nas 48h (início −2h / fim +2h) · Anexo I/11', 'easyJet×SPAC CLA (BTE 29/2026), Art. 65: SNC within 48h (start −2h / end +2h) · Annex I/11')
            : l('AE easyJet×SPAC (BTE 40/2023), Art. 63.º: SNC nas 48h (início −2h / fim +2h) · Anexo I/12', 'easyJet×SPAC CLA (BTE 40/2023), Art. 63: SNC within 48h (start −2h / end +2h) · Annex I/12'))
          : l('AE easyJet×SNPVAC (BTE 8/2024), Cl. 66.ª: SNC nas 48h (início −2h / fim +2h) · Anexo I/10', 'easyJet×SNPVAC CLA (BTE 8/2024), Cl. 66: SNC within 48h (start −2h / end +2h) · Annex I/10'),
    };
  };

  const TITLE = l('Mudanças da escala', 'Roster changes');
  const badge = <View style={s.mark}><Text style={[TXT3.badge, { color: CARD.onCard }]} allowFontScaling={false}>!</Text></View>;
  const names = (r, ink, sub) => (
    <View style={s.names}>
      <Text style={[TXT3.slimTitle, { color: ink }]} maxFontSizeMultiplier={MAX}>{r.title}</Text>
      <Text style={[TXT3.slimSub, { color: sub }]} maxFontSizeMultiplier={MAX}>{r.sub}</Text>
    </View>
  );
  const value = (r, ink) => (r.val ? <Text style={[TXT3.slimTitle, { color: ink }]} maxFontSizeMultiplier={MAX}>{r.val}</Text> : null);
  // Uma linha: o caso, o que mudou e quanto; tocar abre a folha dele. Sem a mudança guardada neste telemóvel, só se lê.
  const row = (r, { hot = false, key = r.key, id = r.key } = {}) => {
    const ink = hot ? CARD.onCard : C.ink, sub = hot ? CARD.onCardSub : C.neutralSub;
    const inner = <>{hot ? badge : null}{names(r, ink, sub)}{value(r, ink)}{key ? <Icon name="chevron" size={13} color={hot ? ink : C.tabSub} /> : null}</>;
    const look = [s.card, s.row, { backgroundColor: hot ? C.alert : C.neutral }];
    return key ? (
      <TouchableOpacity key={id} style={look} onPress={() => openCase(key)} activeOpacity={0.7} accessibilityRole="button"
        accessibilityLabel={[r.title, r.sub, r.val].filter(Boolean).join(', ')} accessibilityHint={l('Abre este caso', 'Opens this case')}>{inner}</TouchableOpacity>
    ) : <View key={id} style={look} accessible>{inner}</View>;
  };
  const heading = (txt) => <Text style={[TXT3.pill, s.heading]} accessibilityRole="header" maxFontSizeMultiplier={MAX}>{txt}</Text>;
  const back = <IconButton icon="back" onPress={() => navigation.goBack()} label={l('Voltar', 'Back')} style={{ backgroundColor: C.round }} />;
  const quiet = !b.top && !b.open && !b.done.length;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.desk }]} edges={['top']}>
      <StatusBar style="auto" />
      {b.top ? (
        <HomeTop top={b.top} C={C} size={topGiant(b.top, winW - 2 * SPACE.lgPlus).size} l={l} left={back} rightW={0} />
      ) : (
        <View style={s.top}>
          <View style={s.topRow}>{back}<Text style={[TXT3.month, s.flex, { color: C.ink }]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={MAX}>{TITLE}</Text></View>
          <Text style={[TXT3.what, { color: C.soft }]} maxFontSizeMultiplier={MAX}>{b.lead}</Text>
        </View>
      )}
      <View style={[s.sheet, { backgroundColor: C.sheet }]}>
        <ScrollView style={s.flex} contentContainerStyle={[s.sheetIn, { paddingBottom: tabSpace + SPACE.lg }]} showsVerticalScrollIndicator={false}>
          {/* Com a prova feita: onde se entrega, e pô-lo no mês. */}
          {b.done.map((r) => (
            <View key={r.key} style={[s.card, { backgroundColor: C.neutral }]}>
              <View style={s.line}>{names(r, C.ink, C.neutralSub)}{value(r, C.ink)}</View>
              <Text style={[TXT3.cardSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{r.text}</Text>
              <View style={s.btns}>
                {r.log ? (
                  <TouchableOpacity style={[s.btn, s.flex, { backgroundColor: C.ink }]} onPress={() => log(r)} activeOpacity={0.85} accessibilityRole="button">
                    <Text style={[TXT3.act, { color: C.sheet }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{r.log}</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity style={[s.btn, r.log ? null : s.flex, { backgroundColor: C.round }]} onPress={() => openCase(r.key)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={l('Ver o caso', 'See the case')}>
                  <Text style={[TXT3.act, { color: C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>{l('Ver', 'See')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.btn, r.log ? null : s.flex, { backgroundColor: C.round }]} onPress={() => openProof(r.key)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={l('PDF, fazer a prova outra vez', 'PDF, make the proof again')}>
                  <Text style={[TXT3.act, { color: C.ink }]} numberOfLines={1} maxFontSizeMultiplier={MAX}>PDF</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {/* O caso aberto: a mudança e o que falta. Abre-se com o círculo do menu ou tocando no cartão. */}
          {b.open ? (
            <TouchableOpacity style={[s.card, { backgroundColor: C.alert }]} onPress={() => openCase(b.open.key)} activeOpacity={0.85} accessibilityRole="button"
              accessibilityLabel={[b.open.title, b.open.sub, b.open.val, `${b.open.change.what}: ${b.open.change.by}`].filter(Boolean).join(', ')} accessibilityHint={l('Abre este caso', 'Opens this case')}>
              <View style={s.line}>
                {badge}
                <View style={s.names}>
                  <View style={s.line}><Text style={[TXT3.slimTitle, s.flex, { color: CARD.onCard }]} maxFontSizeMultiplier={MAX}>{b.open.title}</Text>{value(b.open, CARD.onCard)}<View style={s.chev}><Icon name="chevron" size={13} color={CARD.onCard} /></View></View>
                  {/* À largura do cartão: num dia de quatro voos, a rota e o que falta cabem numa linha. */}
                  <Text style={[TXT3.slimSub, { color: CARD.onCardSub }]} maxFontSizeMultiplier={MAX}>{b.open.sub}</Text>
                </View>
              </View>
              <ChangeRow change={b.open.change} ink={CARD.onCard} sub={CARD.onCardSub} lang={lg} />
            </TouchableOpacity>
          ) : null}
          {b.rest.map((r) => row(r, { hot: true }))}
          {quiet ? heading(l('O que conta', 'What counts')) : null}
          {quiet ? b.rules.map((r) => (
            <View key={r.t} style={[s.card, s.rule, { backgroundColor: C.neutral }]} accessible>
              <Text style={[TXT3.slimTitle, { color: C.ink }]} maxFontSizeMultiplier={MAX}>{r.t}</Text>
              <Text style={[TXT3.cardSub, { color: C.neutralSub }]} maxFontSizeMultiplier={MAX}>{r.s}</Text>
            </View>
          )) : null}
          {b.older.length ? heading(l('Mais antigos', 'Older')) : null}
          {b.older.map((r) => row(r))}
          {b.logged.length ? heading(l('Já no mês', 'Already in the month')) : null}
          {b.logged.map((r) => row(r, { key: r.cand, id: r.id }))}
          {b.out.length ? heading(l('Não se aplicam', 'Don’t apply')) : null}
          {b.out.map((r) => row(r))}
          <Text style={[TXT3.cardSub, s.foot]} maxFontSizeMultiplier={MAX}>{b.foot}</Text>
        </ScrollView>
      </View>
      <ClaimSheet visible={caseOpen && !!sheet} sheet={sheet} lang={lg} onClose={() => setCaseOpen(false)} onAct={act}
        onAnswer={(k, v) => setClaims((all) => answer(all, cur, k, v))} />
      <RecordIdentitySheet visible={recOpen} onClose={() => setRecOpen(false)} form={recForm} setForm={setRecForm} onGenerate={generate} lang={lang}
        title={l('A prova', 'The proof')} sub={sheet ? [sheet.title, cur.route].filter(Boolean).join(' · ') : null} cta={l('Fazer o PDF', 'Make the PDF')}
        hint={l('O PDF leva o antes, o depois e quando a app viu a mudança. O nome e o número ficam guardados para a próxima.', 'The PDF has the before, the after and when the app saw the change. Your name and number are kept for next time.')} />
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
  card: { borderRadius: RADIUS.xl, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md, gap: SPACE.md },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 66 },
  rule: { gap: SPACE.xs },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.md },
  names: { flex: 1, minWidth: 0, gap: SPACE.xxs },
  chev: { height: 20, justifyContent: 'center' },   // ao meio do título (slimTitle, linha de 20)
  mark: { width: 24, height: 24, borderRadius: RADIUS.pill, backgroundColor: CARD.dur, alignItems: 'center', justifyContent: 'center' },
  btns: { flexDirection: 'row', gap: SPACE.sm },
  btn: { height: 44, borderRadius: RADIUS.pill, paddingHorizontal: SPACE.lg, alignItems: 'center', justifyContent: 'center' },
  heading: { color: C.tabSub, paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  foot: { color: C.tabSub, paddingHorizontal: SPACE.lg },
});
