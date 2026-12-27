// Registo individual de tempos de voo e serviço (ORO.FTL.245) — modelo de dados +
// HTML para PDF assinável. Módulo PURO (sem expo) — testável por golden. A geração
// do PDF em si vive em data/pdf.js (expo-print). O operador continua obrigado aos
// seus próprios registos: este documento é um apoio individual ao tripulante.
import { ftlForDuty, restAfterDuty, computeDutyTime, computeFlightTime, dayFtlFromDuties, unknownDays } from '../ftl';
import { incompleteSpans, unknownOutside, unknownMaybe, unknownSpans, unknownInside, capDayMax } from '../ftl/unknownCodes';

import { durHM, durText } from './duration';
import { codeHours } from './codeText';
import { esc, paperDoc, topLine, fields, numbers, signature, monthTxt, monthWord, dayTxt, dateTxt, madeTxt, seenTxt, wd3 } from './paper';
export { esc };   // (o golden FTL lê-o daqui)

// Os textos do papel (bilingues, juntos: o PDF não depende do resto da app).
const LBL = {
  pt: {
    title: 'Registo de tempos de voo e serviço', kind: 'Registo pessoal · modelo do ORO.FTL.245', noData: 'Sem serviços feitos neste período.',
    crew: 'Tripulante', crewId: 'Número', operator: 'Companhia', base: 'Base', made: 'Feito em', since: 'desde',
    cols: ['Dia', 'Início e fim', 'Calços', 'Setores', 'Voo', 'PSV', 'Serviço', 'Repouso a seguir'],
    kinds: { standby_home: 'assistência em casa', standby_airport: 'assistência no aeroporto', positioning: 'posicionamento', office: 'escritório', training: 'formação' }, ground: 'serviço em terra',
    unit: { duties: ['serviço', 'serviços'], flying: 'de voo', sectors: ['setor', 'setores'] },
    from: (t) => `desde ${t}`, until: (t) => `até ${t}`, over: 'PSV acima do limite',
    fix: (many) => (many ? 'Horas corrigidas.' : 'Hora corrigida.'), was: (w) => `Na escala: ${w}.`, seen: (d) => `Mudança vista a ${d}.`, and: ' e ',
    rep: (t) => `apresentação às ${t}`, on: (t) => `último calço às ${t}`, start: (t) => `início às ${t}`, end: (t) => `fim às ${t}`,
    free: 'Dias sem serviço', reserve: 'Dias de reserva', none: 'nenhum', upTo: (d) => `até ${d}`, to: (a, b) => `${a} a ${b}`,
    note: 'PSV: período de serviço de voo. As horas são as do local.', sums: (d) => `Somas até ${d}, com os limites do ORO.FTL.210`,
    duty: 'Serviço', flight: 'Voo', of: (h) => `de ${h} h`, overWin: 'acima do limite', doubt: (h) => `incerto: até ${h}`,
    win: { '7d': '7 dias', '14d': '14 dias', '28d': '28 dias', year: 'Ano civil', '12m': '12 meses' },
    declaration: 'Declaro que os registos acima refletem os meus períodos de serviço, períodos de serviço de voo, tempos de voo e períodos de repouso tal como registados na aplicação, no período indicado.',
    codes: (one, days) => (one ? `A ${days}, a escala tem um código que a aplicação não conhece. Se for um período de serviço, não está neste registo.`
      : `A ${days}, a escala tem códigos que a aplicação não conhece. Se forem períodos de serviço, não estão neste registo.`),
    advisory: 'Documento gerado pela CrewPact para apoio ao registo individual. Não substitui os registos oficiais do operador.',
  },
  en: {
    title: 'Flight and duty time record', kind: 'Personal record · ORO.FTL.245 template', noData: 'No duties done in this period.',
    crew: 'Crew member', crewId: 'Number', operator: 'Airline', base: 'Base', made: 'Made on', since: 'since',
    cols: ['Day', 'Start and end', 'Blocks', 'Sectors', 'Flight', 'FDP', 'Duty', 'Rest after'],
    kinds: { standby_home: 'home standby', standby_airport: 'airport standby', positioning: 'positioning', office: 'office', training: 'training' }, ground: 'ground duty',
    unit: { duties: ['duty', 'duties'], flying: 'flying', sectors: ['sector', 'sectors'] },
    from: (t) => `from ${t}`, until: (t) => `until ${t}`, over: 'FDP over the limit',
    fix: (many) => (many ? 'Corrected times.' : 'Corrected time.'), was: (w) => `On the roster: ${w}.`, seen: (d) => `Change seen on ${d}.`, and: ' and ',
    rep: (t) => `report at ${t}`, on: (t) => `last on-block at ${t}`, start: (t) => `start at ${t}`, end: (t) => `end at ${t}`,
    free: 'Days without duty', reserve: 'Reserve days', none: 'none', upTo: (d) => `up to ${d}`, to: (a, b) => `${a}–${b}`,
    note: 'FDP: flight duty period. All times are local.', sums: (d) => `Totals up to ${d}, with the ORO.FTL.210 limits`,
    duty: 'Duty', flight: 'Flight', of: (h) => `of ${h} h`, overWin: 'over the limit', doubt: (h) => `uncertain: up to ${h}`,
    win: { '7d': '7 days', '14d': '14 days', '28d': '28 days', year: 'Calendar year', '12m': '12 months' },
    declaration: 'I declare that the records above reflect my duty periods, flight duty periods, flight times and rest periods as recorded in the app, for the period shown.',
    codes: (one, days) => (one ? `On ${days}, the roster has a code the app does not know. If it is a duty period, it is not in this record.`
      : `On ${days}, the roster has codes the app does not know. If they are duty periods, they are not in this record.`),
    advisory: 'Document generated by CrewPact to support the individual record. It does not replace the operator’s official records.',
  },
};

// O ARQUIVO COMO PROVA (sessão Fable 5.2, ponto 7, 2026-11-17). A companhia corrige as horas no calendário depois do voo; a
// importação guarda cada mudança confirmada no arquivo (`rosterLog`: antes → depois + `detectedAt`, o momento em que a app a
// viu — components/RosterImportSheet.js). Uma CORREÇÃO DAS HORAS é o que a app viu depois de o serviço começar (a hora de
// apresentação que estava na escala nesse momento): antes disso é uma mudança de escala (SNC/RDP, data/disruption.js), não as
// horas reais. Por dia: { plannedReport, plannedEnd (as da escala quando o serviço começou), realReport, realEnd (as que
// ficaram), seenAt (quando a app viu a última) } — só quando as horas mudaram mesmo. O carimbo é o da app, não o da companhia.
export const hourCorrections = (rosterLog = []) => {
  const byDay = new Map();
  for (const e of rosterLog || []) {
    if (!e || !e.dutyDate || !e.before || !e.after || !e.detectedAt) continue;
    // O serviço tinha começado quando a app viu a mudança? Pela apresentação ANTIGA e pela NOVA (2.ª revisão independente,
    // achado 9: adiada das 11:00 para as 15:00 e vista às 12:00, ainda não tinha começado). Sem horas do lado de depois (um
    // serviço a que faltam horas) não há "horas reais" para mostrar.
    const clk = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
    const r0 = clk(e.before.report), r1 = clk(e.after.report);
    const det = new Date(String(e.detectedAt));
    if (r0 == null || r1 == null || clk(e.after.end) == null || isNaN(det)) continue;
    const start = new Date(`${e.dutyDate}T00:00:00`); start.setHours(0, Math.max(r0, r1), 0, 0);
    if (+det < +start) continue;   // vista antes de o serviço começar: mudança de escala
    if (!byDay.has(e.dutyDate)) byDay.set(e.dutyDate, []);
    byDay.get(e.dutyDate).push(e);
  }
  const out = {};
  for (const [date, raw] of byDay) {
    const list = raw.slice().sort((a, b) => String(a.detectedAt).localeCompare(String(b.detectedAt)));
    const first = list[0], last = list[list.length - 1];
    const c = { plannedReport: first.before.report || null, plannedEnd: first.before.end || null, realReport: last.after.report || null, realEnd: last.after.end || null, seenAt: String(last.detectedAt) };
    if (c.plannedReport === c.realReport && c.plannedEnd === c.realEnd) continue;
    out[date] = c;
  }
  return out;
};

const at = (iso, hm, add = 0) => { const [h, m] = String(hm).split(':').map(Number); const x = new Date(iso + 'T00:00:00'); x.setDate(x.getDate() + add); x.setHours(h || 0, m || 0, 0, 0); return x; };
const hm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const svcOf = (d) => [d, ...(Array.isArray(d.extra) ? d.extra : [])]
  // (2.ª revisão, achado 7) também o serviço sem horas tem a sua linha (ORO.FTL.245(a)(1)) — desde que seja um serviço: com rota,
  // setores ou um tipo em terra; uma casca vazia ({ kind: 'flight' } sem mais nada) não cria uma linha inválida.
  .filter((sv) => sv && sv.kind !== 'reserve' && (sv.report_time || sv.block_on || sv.block_off || sv.flight_minutes > 0 || sv.route || sv.sectors > 0 || (sv.kind && sv.kind !== 'flight')))
  .sort((a, b) => String(a.report_time || '').localeCompare(String(b.report_time || '')));
// O fim do SERVIÇO em instantes: o sign-off, ou os calços e o pós-voo. null = a escala não o diz.
const endOf = (date, sv, { postFlightMin = 0, isPilot = false, base = null } = {}) => {
  const ra = restAfterDuty(sv, { postFlightMin, isPilot, base, date });
  if (!ra) return null;
  const from = sv.report_time || sv.block_off, end = at(date, hm(ra.endMin));
  return from && +end <= +at(date, from) ? at(date, hm(ra.endMin), 1) : end;
};

// SÓ O QUE JÁ ACONTECEU (2026-12-23). O tripulante assina "os registos acima refletem os meus períodos de serviço": um serviço que ainda
// não acabou não é um registo. Entra quando o serviço acaba (com o pós-voo); se a escala não diz o fim, quando o dia passa (convenção da
// app: o ORO.FTL.245 fala dos tempos de cada serviço, não de quando se passam ao papel). `asOf` null = sem corte.
const pad2 = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dayBefore = (d) => { const x = new Date(d); x.setDate(x.getDate() - 1); return isoOf(x); };
const pickBase = (baseAt, iso) => (typeof baseAt === 'function' ? baseAt(iso) : baseAt);
const happened = (date, sv, asOf, { postFlightMin, isPilot, baseAt }) => {
  if (!asOf || date < dayBefore(asOf)) return true;
  if (date > isoOf(asOf)) return false;
  const end = endOf(date, sv, { postFlightMin, isPilot, base: pickBase(baseAt, date) });
  return end ? +end <= +asOf : date < isoOf(asOf);
};

// Os serviços feitos de um período, um a um e por ordem: { list: [{ date, sv, idx, n }], ahead } — `ahead` = os que ainda não acabaram.
// É a mesma lista no Registo, na tabela (CSV) e nos números do ecrã.
export const doneServices = ({ duties = {}, start = null, end = null, asOf = null, postFlightMin = 0, isPilot = false, baseAt = null } = {}) => {
  let ahead = 0;
  const list = Object.entries(duties || {})
    .filter(([date, d]) => d && !d.deleted && (!start || date >= start) && (!end || date < end))
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .flatMap(([date, d]) => {
      const every = svcOf(d), done = every.filter((sv) => happened(date, sv, asOf, { postFlightMin, isPilot, baseAt }));
      ahead += every.length - done.length;
      return done.map((sv, idx) => ({ date, sv, idx, n: done.length }));
    });
  return { list, ahead };
};

// OS CÓDIGOS QUE A APP NÃO CONHECE, num período: { code, days } por ordem. Cada um pode ser um serviço que falta no que se assina, e então a
// página e o papel dizem-no (2026-12-24). Como os serviços, só os que já acabaram; sem horas, quando o dia passa. `end` = o dia a seguir ao
// último do período.
export const doneCodes = ({ unknown = null, duties = {}, start = null, end = null, asOf = null, postFlightMin = 0 } = {}) => unknownOutside(unknown, duties, { postFlightMin })
  .filter((u) => !((start && u.iso < start) || (end && u.iso >= end) || (asOf && !(u.end ? +u.end <= +asOf : u.iso < isoOf(asOf)))));
export const codesInDoubt = (o = {}) => {
  const by = new Map();
  for (const u of doneCodes(o)) by.set(u.code, [...(by.get(u.code) || []).filter((d) => d !== u.iso), u.iso]);
  return [...by].map(([code, days]) => ({ code, days }));
};

// O mapa dos dias só com o que se fez, na forma em que a app o guarda (o Processo de carreira, que também se assina).
export const doneDuties = (duties, { asOf, postFlightMin = 0, isPilot = false, baseAt = null } = {}) => {
  const out = {};
  for (const [date, d] of Object.entries(duties || {})) {
    if (!d || d.deleted) continue;
    const every = [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean);
    const done = every.filter((sv) => happened(date, sv, asOf, { postFlightMin, isPilot, baseAt }));
    if (done.length === every.length) out[date] = d;
    else if (done.length) out[date] = { ...done[0], extra: done.slice(1) };
  }
  return out;
};

// A escala em tabela: uma linha por serviço, a data mais recente em cima. Onde a vírgula é a das casas decimais (Portugal), o Excel separa as
// colunas com ";", e com vírgulas punha tudo numa coluna só (2026-12-24): conta a região do telemóvel (`decimal`; sem se saber, a língua da
// app). "1 de 2" e não "1/2", que ele lê como uma data. A rota vem do calendário: o que parta a tabela vai entre aspas, e um texto que
// comece como uma conta não pode virar fórmula.
const CSV = {
  pt: ['data', 'serviço do dia', 'tipo', 'rota', 'apresentação', 'calços fora', 'calços dentro', 'setores', 'minutos de voo'],
  en: ['date', 'duty of the day', 'type', 'route', 'report', 'off-block', 'on-block', 'sectors', 'flight minutes'],
};
const csvCell = (v) => { const x = String(v).replace(/^(?=[=+\-@\t\r])/, "'"); return /[;,"\r\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
// `codes` (doneCodes) = os códigos que a app não conhece: uma linha cada um, por baixo dos serviços do dia, com os setores e os minutos vazios (não zero).
export const dutiesCsv = (list, { lang = 'pt', kindLabel = (k) => k, decimal = null, codes = [] } = {}) => {
  const en = lang === 'en', sep = (decimal ? decimal === ',' : !en) ? ';' : ',', days = new Map();
  for (const x of list || []) days.set(x.date, [...(days.get(x.date) || []), x]);
  const clock = (t) => (t ? `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` : null);
  const duty = ({ date, sv, idx, n }) => [date, n > 1 ? `${idx + 1} ${en ? 'of' : 'de'} ${n}` : '', kindLabel(sv.kind || 'flight'), sv.route || '',
    sv.report_time || '', sv.block_off || '', sv.block_on || '', sv.sectors || 0, sv.flight_minutes || 0];
  const code = (u) => [u.iso, '', `${en ? 'unknown code' : 'código por conhecer'} (${u.code}, ${codeHours({ start: clock(u.start), end: clock(u.end) }, lang)})`, '', '', '', '', '', ''];
  const rows = [...new Set([...days.keys(), ...codes.map((u) => u.iso)])].sort().reverse().flatMap((d) => [...(days.get(d) || []).map(duty), ...codes.filter((u) => u.iso === d).map(code)]);
  return [CSV[en ? 'en' : 'pt'], ...rows].map((r) => r.map(csvCell).join(sep)).join('\n');
};

// Os acumulados (ORO.FTL.210) somam o dia inteiro e o ano civil inteiro: com `asOf`, tiram-se os dias por vir e refaz-se o dia que vai a
// meio. O que a app não sabe ler nesse dia (um código novo, horas em falta) continua a contar como dúvida.
// (2026-12-27; golden "a espera até ao posicionamento…".) A entrada de um dia também leva o que se passa entre ele e o seguinte (a espera de menos de
// 3 h, a hora em comum — ftl/index.js, settleDay): faz-se com os serviços FEITOS (`made`), e refaz-se se o dia seguinte tem algum por acabar. (O plano
// das assistências lê a escala inteira: a da véspera acaba na apresentação do voo chamado, mesmo que ele ainda decorra — CS FTL.1.225(b)(3).)
// Num dia já todo feito muda só isso, e o resto da entrada fica como está — com o que a app não sabe dele (golden "a dúvida de ontem fica no papel").
// (2.ª revisão independente, 2026-12-27; golden "papel às 15:00…".) O que um código pode acrescentar mede-se também contra o que se FEZ: na espera antes de
// um voo que ainda decorre não acrescia nada (a espera era do voo), e o papel dava o dia por certo. Um código dentro desse voo não é um serviço que falta.
const doneLog = (dayLog, duties, asOf, opts, unknown = null) => {
  const today = isoOf(asOf), out = {}, made = doneDuties(duties, { asOf, ...opts });
  const codes = unknown && Object.fromEntries(Object.entries(unknown).map(([k, l]) => [k, (Array.isArray(l) ? l : []).filter((u) => !unknownInside(unknownSpans({ [k]: [u] })[0], duties, opts))]));
  const near = codes ? unknownDays(codes, duties, { ...opts, baseAt: (iso) => pickBase(opts.baseAt, iso), made }) : {};
  for (const date in dayLog) if (date <= today) out[date] = dayLog[date];
  for (const date of [dayBefore(asOf), today]) {
    const d = duties[date], cur = out[date];
    if (!d || d.deleted || !cur) continue;
    const every = [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean), done = every.filter((sv) => happened(date, sv, asOf, opts));
    const nx = isoOf(new Date(+new Date(`${date}T12:00:00`) + 86400000)), open = duties[nx] && !duties[nx].deleted && made[nx] !== duties[nx];
    if (done.length === every.length && !(open && cur.src === 'duty')) continue;
    const { postFlightMin, isPilot, cabinGapMin, splitAdminMin, baseAt } = opts;
    // (Com um serviço a que faltam horas fica, pelo menos, a dúvida que já lá estava: ele não está entre os feitos.)
    const unkMin = codes && !cur.missN ? (near[date] ? near[date].min : 0) : Math.max(cur.unkMin || 0, near[date] ? near[date].min : 0);
    const withCodes = (e) => { const sure = e.servicoMin || 0, max = typeof e.servicoMaxMin === 'number' ? e.servicoMaxMin : null; return unkMin ? capDayMax(date, max == null ? sure : max, unkMin, { nextMin: e.servicoNextMin || 0, sureMin: sure, readings: !!e.servicoMaxReadings }) : max == null ? undefined : max; };
    const calc = (list, x) => dayFtlFromDuties(list, { postFlightMin, isPilot, base: pickBase(baseAt, date), date, cabinGapMin, splitAdminMin, duties, ...x });
    if (done.length === every.length) {
      const a = calc(every, {}), b = calc(every, { made }), by = (k) => ((b && b[k]) || 0) - ((a && a[k]) || 0), m = (cur.servicoMin || 0) + by('servicoMin');
      const same = unkMin === (cur.unkMin || 0), nextMin = Math.max(0, (cur.servicoNextMin || 0) + by('servicoNextMin')) || undefined;
      const most = same ? (typeof cur.servicoMaxMin === 'number' ? Math.max(m, cur.servicoMaxMin + by(typeof (a && a.servicoMaxMin) === 'number' ? 'servicoMaxMin' : 'servicoMin')) : undefined) : withCodes(b || { servicoMin: m, servicoNextMin: nextMin });
      if (!same || by('servicoMin') || by('servicoNextMin') || by('servicoMaxMin')) out[date] = { ...cur, servicoMin: m, servico: m / 60, servicoNextMin: nextMin, servicoMaxMin: most, unkMin: unkMin || undefined, unkCodes: cur.unkCodes || (near[date] && near[date].codes) };
      continue;
    }
    const e = done.length ? calc(done, { made }) : null;
    const vooUnk = typeof cur.vooMaxMin === 'number' ? cur.vooMaxMin - (cur.vooMin || 0) : 0;   // o tempo de voo que a escala não diz
    if (!e && !unkMin && !vooUnk) { delete out[date]; continue; }
    const day = e || { src: 'unknown', servicoMin: 0, servico: 0, vooMin: 0, voo: 0 };
    out[date] = !unkMin && !vooUnk ? day : { ...day,
      ...(unkMin ? { servicoMaxMin: withCodes(day), unkMin, unkCodes: near[date] && near[date].codes } : {}),
      ...(vooUnk ? { vooMaxMin: (day.vooMin || 0) + vooUnk } : {}),
      ...Object.fromEntries(['unkCodes', 'missN', 'vooMiss', 'unkSpill', 'unkLoose'].filter((k) => cur[k] !== undefined).map((k) => [k, cur[k]])) };
  }
  return out;
};

// Constrói o modelo estruturado a partir dos stores `duties` (tabela duties) e
// `dayLog` (store FTL, para os acumulados 210). Cada dia é recalculado pelo motor
// (PSV/serviço/repouso) — fonte única de verdade.
export const buildRecordModel = ({
  duties = {}, dayLog = {}, name = '', crewId = '', operator = '', email = '', generatedAt = null,
  postFlightMin = 0, isPilot = false, baseAt = null, allDuties = null, cabinGapMin, splitAdminMin, rosterLog = null, asOf = null, unknown = null,
  start = null, end = null,   // o período do papel (como em doneServices); sem ele, vai do primeiro ao último serviço
  baseName = null,            // (código) → o nome da base
} = {}) => {
  // As correções das horas depois do voo (o arquivo, ver hourCorrections): vão com a linha do serviço que ficou com essas horas.
  const fixes = rosterLog ? hourCorrections(rosterLog) : {};
  const fixOf = (date, d, idx) => { const c = fixes[date]; if (!c) return undefined; return (c.realReport ? d.report_time === c.realReport : idx === 0) ? c : undefined; };
  // Uma linha por PERÍODO DE SERVIÇO (não por dia): a EASA conta serviços (ORO.FTL.245/210),
  // por isso um dia com 2 serviços rende 2 linhas. Serviços do dia = primária + `extra`,
  // ordenados pelo report; cada um recalculado pelo motor (ftlForDuty, o mesmo do dayLog).
  // Auditoria A-168 — ORO.FTL.245(a)(1): "o início, a duração e o fim de cada período de serviço e de cada PSV" e
  // "os períodos de repouso". Por isso: Serviço = até ao sign-off (ou calços + pós-voo), não o PSV; Repouso = o que
  // HOUVE até ao report seguinte (em instantes), não o mínimo exigido; sem setores não há PSV nem vermelho.
  const baseOf = (iso) => pickBase(baseAt, iso);
  // Início e fim de cada serviço em instantes (para o repouso real entre eles, também fora do período).
  const timeline = (map) => Object.entries(map || {})
    .filter(([, d]) => d && !d.deleted)
    .flatMap(([date, d]) => svcOf(d).map((sv) => (sv.report_time ? { sv, start: at(date, sv.report_time), end: endOf(date, sv, { postFlightMin, isPilot, base: baseOf(date) }) } : null)).filter(Boolean))
    .sort((a, b) => +a.start - +b.start);
  const tl = timeline(allDuties || duties);
  // O que a escala não diz (serviços sem horas e códigos que a app não conhece, que podem ser serviços): como em data/today.js.
  // (2026-12-24: também os códigos sem as duas horas, pelo tempo que podem ter ocupado.)
  const holes = [...incompleteSpans(allDuties || duties, { postFlightMin }).filter((u) => u.rest), ...unknownMaybe(unknown, allDuties || duties, { postFlightMin })];
  const restAfter = (sv) => {
    const i = tl.findIndex((x) => x.sv === sv);
    if (i < 0 || !tl[i].end || !tl[i + 1]) return '—';
    if (asOf && +tl[i + 1].start > +asOf) return '—';   // o repouso ainda não acabou: não é um registo
    // Pelo meio há um serviço a que faltam horas ou um código por conhecer: o repouso não se afirma por cima dele.
    if (holes.some((u) => +u.start < +tl[i + 1].start && +u.end > +tl[i].end)) return '—';
    const m = Math.round((+tl[i + 1].start - +tl[i].end) / 60000);
    return m >= 0 ? durHM(m) : '—';   // (D1, data/duration.js: as durações com "h"; os dois pontos só nas horas do relógio)
  };
  const clockOf = (x) => (x ? hm(x.getHours() * 60 + x.getMinutes()) : null);
  const svcRow = (date, d, idx, nSvc) => {
    const r = d.report_time ? ftlForDuty(d, { postFlightMin, isPilot, base: baseOf(date), date, cabinGapMin, splitAdminMin, duties: allDuties || duties }) : null;
    const fdpOk = !!(r && r.isFdp && d.block_on);
    const over = fdpOk && !!(r.discretion ? r.discretion.over : r.fdp.over);
    const uncertain = fdpOk && !over && !!(r.discretion ? r.discretion.uncertain : r.fdp.uncertain);
    return {
      date: nSvc > 1 ? `${date} (${idx + 1}/${nSvc})` : date, iso: date, nth: nSvc > 1 ? `${idx + 1}/${nSvc}` : null, kind: d.kind || 'flight', end: clockOf(endOf(date, d, { postFlightMin, isPilot, base: baseOf(date) })),
      report: d.report_time || '—', off: d.block_off || '—', on: d.block_on || '—',
      sectors: d.sectors || 0, flightMin: d.flight_minutes || 0,
      fdp: fdpOk ? (durText(r.fdp.actualFdpStr) || '—') : '—',
      duty: (r && d.block_on && durText(r.dutyPeriodStr)) || '—',
      rest: restAfter(d),
      over, uncertain,
      corrected: fixOf(date, d, idx),
    };
  };
  const rows = doneServices({ duties, asOf, postFlightMin, isPilot, baseAt }).list.map((x) => svcRow(x.date, x.sv, x.idx, x.n));

  const totalFlightMin = rows.reduce((s, r) => s + r.flightMin, 0);
  const totalSectors = rows.reduce((s, r) => s + r.sectors, 0);
  const periodStart = rows.length ? rows[0].date : null;
  const periodEnd = rows.length ? rows[rows.length - 1].date : null;
  // (Com dois serviços no último dia a linha diz "2026-06-16 (2/2)": a data são os 10 primeiros; com o texto todo saía tudo a zero.)
  const ref = periodEnd ? new Date(periodEnd.slice(0, 10) + 'T12:00:00') : asOf || new Date();
  const log = asOf ? doneLog(dayLog || {}, allDuties || duties, asOf, { postFlightMin, isPilot, baseAt, cabinGapMin, splitAdminMin }, unknown) : dayLog;
  const until = periodEnd ? isoOf(at(periodEnd.slice(0, 10), '12:00', 1)) : null;

  // OS DIAS SEM SERVIÇO E A BASE (2026-12-26): o ORO.FTL.245(a)(1) pede, além das horas, "os dias de folga" (iii) e "a base de afetação" (iv).
  // Sem serviço = nesse dia não começa nem corre nenhum (o que passa a meia-noite conta nos dois) nem há um código por conhecer. A lei não diz como
  // se escreve um dia destes; o que não se sabe não se afirma: um código, ou um serviço, sem hora de fim conta no dia em que está. Um dia de
  // reserva não é serviço (ORO.FTL.230) nem folga: diz-se à parte. Hoje ainda não acabou: só até ontem. null = sem o período não há dias a contar.
  const next = (iso) => isoOf(at(iso, '12:00', 1)), stop = asOf && isoOf(asOf) < end ? isoOf(asOf) : end;
  const inside = []; if (start && end) for (let d = start; d < stop; d = next(d)) inside.push(d);
  const every = Object.entries(allDuties || duties || {}).filter(([, d]) => d && !d.deleted), busy = new Set();
  const taken = (date, e) => { busy.add(date); if (e && isoOf(new Date(+e - 1)) > date) busy.add(next(date)); };
  for (const u of unknownOutside(unknown, allDuties || duties, { postFlightMin })) taken(u.iso, u.end);
  for (const [date, d] of every) for (const sv of svcOf(d)) taken(date, endOf(date, sv, { postFlightMin, isPilot, base: baseOf(date) }));
  const held = new Set(every.filter(([date, d]) => !busy.has(date) && [d, ...(Array.isArray(d.extra) ? d.extra : [])].some((sv) => sv && sv.kind === 'reserve')).map(([date]) => date));
  const bases = [];
  for (const iso of inside.length ? inside : [...new Set(rows.map((r) => r.iso))]) {
    const code = baseOf(iso), nm = code ? (baseName && baseName(code)) || code : null;
    if (nm && (!bases.length || bases[bases.length - 1].name !== nm)) bases.push({ name: nm, from: iso });
  }

  return {
    header: { operator, name, crewId, email, periodStart, periodEnd, generatedAt, count: rows.length, corrected: rows.filter((r) => r.corrected).length,
      start, end, stop: start && end && stop < end ? stop : null, bases, sumsTo: isoOf(ref) },
    rows,
    free: start && end ? inside.filter((d) => !busy.has(d) && !held.has(d)) : null, reserve: inside.filter((d) => held.has(d)),
    codes: codesInDoubt({ unknown, duties: allDuties || duties, start: start || (periodStart && periodStart.slice(0, 10)), end: end || until, asOf, postFlightMin }),
    totals: { flightMin: totalFlightMin, sectors: totalSectors, duties: rows.length },
    cumulative: { duty: computeDutyTime(log, ref), flight: computeFlightTime(log, ref) },
  };
};

// ── O PAPEL (2026-12-26): a 1 e a A de design/pdf-3.html. A folha é a de data/paper.js. ──
const CSS = `.fs { margin-top: 12px; }
  .tt { margin: 10px 0; padding: 7px 0; }
  .t td { padding: 2px 0; line-height: 13px; border-top: .75px solid #D6D4CD; }
  .t tbody { break-inside: avoid; page-break-inside: avoid; }
  .t thead + tbody td { border-top: 0; }
  .t .wk td { border-top-color: #8E8D86; }
  .t .d { font-size: 11px; font-weight: 800; }
  .t .d i { font-style: normal; font-weight: 500; font-size: 9px; color: #5E5E57; }
  .t .se { font-weight: 700; }
  .t .kd { text-align: left; padding-left: 14px; color: #3A3A36; }
  .t .x td { font-weight: 800; }
  .t .f td { padding-bottom: 0; }
  .t .n td { border-top: 0; padding: 0 0 3px; text-align: left; white-space: normal; font-size: 8.5px; line-height: 12px; color: #3A3A36; }
  .t .n b { color: #141414; }
  .t .mo td { font-size: 11px; font-weight: 800; padding-top: 9px; border-top: 1.25px solid #141414; }
  .t thead + .mo td { padding-top: 4px; border-top: 0; }
  .t .em { text-align: center; padding: 16px 0; color: #5E5E57; }
  .fr { margin: 7px 0 8px; break-inside: avoid; }
  .cu { display: flex; gap: 28px; margin-top: 4px; break-inside: avoid; }
  .cu > div { flex: 1; }
  .cu h4 { font-size: 9.5px; line-height: 14px; font-weight: 800; }
  .cu .r { display: flex; gap: 4px; border-top: .75px solid #D6D4CD; padding: 2px 0; font-size: 9.5px; line-height: 13px; }
  .cu .r span:first-child { flex: 1; color: #3A3A36; }
  .codes { font-weight: 800; margin-top: 8px; break-inside: avoid; }
  .decl { margin-top: 8px; break-inside: avoid; }
  .codes + .decl { margin-top: 3px; }
  .end { break-inside: avoid; }
  .sig { margin-top: 28px; }`;
// "2, 4, 5, 7 a 9 e 28 a 30": três ou mais dias seguidos juntam-se.
const listOf = (xs, L) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')}${L.and}${xs[xs.length - 1]}`);
const runs = (isos, L) => {
  const g = [];
  for (const n of isos.map((d) => +d.slice(8, 10))) { const l = g[g.length - 1]; if (l && l[1] === n - 1) l[1] = n; else g.push([n, n]); }
  return listOf(g.flatMap(([a, b]) => (b - a >= 2 ? [L.to(a, b)] : a === b ? [a] : [a, b])), L);
};
const byMonth = (isos) => { const o = new Map(); for (const d of isos) o.set(d.slice(0, 7), [...(o.get(d.slice(0, 7)) || []), d]); return [...o]; };
const weekOf = (iso) => Math.floor((Math.round(Date.parse(`${iso}T00:00:00Z`) / 86400000) + 3) / 7);   // a semana começa à segunda
const span = (a, b, L) => (a && b ? `${a}–${b}` : a ? L.from(a) : b ? L.until(b) : '—');
const known = (v) => (v && v !== '—' ? v : null);

// A HORA CORRIGIDA (a A): por baixo da linha, a hora que estava na escala e quando a app viu a mudança.
const fixLine = (r, L, lang) => {
  const c = r.corrected; if (!c) return null;
  const fly = r.sectors > 0, was = [c.plannedReport && c.plannedReport !== c.realReport ? (fly ? L.rep : L.start)(c.plannedReport) : null, c.plannedEnd && c.plannedEnd !== c.realEnd ? (fly ? L.on : L.end)(c.plannedEnd) : null].filter(Boolean);
  return was.length ? `<b>${L.fix(was.length > 1)}</b> ${esc(L.was(was.join(L.and)))} ${esc(L.seen(seenTxt(c.seenAt, lang)))}` : null;
};
const rowHtml = (r, prev, L, lang) => {
  const kd = r.kind === 'flight' ? null : L.kinds[r.kind] || L.ground, blocks = known(r.off) && known(r.on);
  const notes = [r.over ? `<b>✕ ${esc(L.over)}</b>` : null, kd && r.sectors > 0 ? esc(kd) : null, fixLine(r, L, lang)].filter(Boolean);
  const mid = kd && !r.sectors ? (blocks ? `<td>${esc(r.off)}–${esc(r.on)}</td><td class="kd" colspan="3">${esc(kd)}</td>` : `<td class="kd" colspan="4">${esc(kd)}</td>`)
    : `<td>${esc(span(known(r.off), known(r.on), L))}</td><td>${esc(r.sectors || '—')}</td><td>${r.flightMin ? durHM(r.flightMin) : '—'}</td><td>${esc(r.fdp)}</td>`;
  const cls = [notes.length ? 'f' : '', r.over ? 'x' : '', prev && weekOf(prev.iso) !== weekOf(r.iso) ? 'wk' : ''].filter(Boolean).join(' ');
  return `<tbody><tr${cls ? ` class="${cls}"` : ''}><td class="d">${+r.iso.slice(8, 10)} <i>${esc(wd3(r.iso, lang))}${r.nth ? ` ${r.nth}` : ''}</i></td><td class="se">${esc(span(known(r.report), r.end, L))}</td>${mid}<td>${esc(r.duty)}</td><td>${esc(r.rest)}</td></tr>${notes.length ? `<tr class="n"><td></td><td colspan="7">${notes.join(' · ')}</td></tr>` : ''}</tbody>`;
};

// `fontsCss` = a letra embebida (data/pdfFonts.js), dada por quem faz o PDF.
export const recordHtml = (model, lang = 'pt', fontsCss = '') => {
  const L = LBL[lang] || LBL.pt;
  const { header: hd, rows, totals, cumulative, codes = [], free = null, reserve = [] } = model;
  // O período: um mês ("Novembro de 2026"), um ano ("2026"), ou, sem ele, do primeiro ao último serviço.
  const a = String(hd.start || hd.periodStart || '').slice(0, 10), z = hd.end ? isoOf(at(hd.end, '12:00', -1)) : String(hd.periodEnd || '').slice(0, 10);
  const oneMonth = a.slice(0, 7) === z.slice(0, 7), fullYear = hd.start && a.slice(5) === '01-01' && z.slice(5) === '12-31' && a.slice(0, 4) === z.slice(0, 4);
  const title = !a ? L.title : oneMonth ? monthTxt(a, lang) : fullYear ? a.slice(0, 4) : `${dateTxt(a, lang)} – ${dateTxt(z, lang)}`;
  const bases = (hd.bases || []).map((b, i) => (i ? `${b.name} ${L.since} ${dayTxt(b.from, lang)}` : b.name)).join(', ');

  const body = rows.length ? rows.map((r, i) => `${!oneMonth && (!i || rows[i - 1].iso.slice(0, 7) !== r.iso.slice(0, 7)) ? `<tbody class="mo"><tr><td colspan="8">${esc(a.slice(0, 4) === z.slice(0, 4) ? monthWord(r.iso, lang) : monthTxt(r.iso, lang))}</td></tr></tbody>` : ''}${rowHtml(r, oneMonth ? rows[i - 1] : (i && rows[i - 1].iso.slice(0, 7) === r.iso.slice(0, 7) ? rows[i - 1] : null), L, lang)}`).join('')
    : `<tbody><tr><td class="em" colspan="8">${esc(L.noData)}</td></tr></tbody>`;
  const cut = hd.stop ? `, ${L.upTo(dayTxt(isoOf(at(hd.stop, '12:00', -1)), lang))}` : '';
  const days = (what, isos) => {
    if (!isos.length || oneMonth) return `<span><b>${esc(what + cut)}:</b> ${esc(isos.length ? runs(isos, L) : L.none)}.</span> `;
    return `<div><b>${esc(what + cut)}</b></div>${byMonth(isos).map(([ym, ds]) => `<div>${esc(monthWord(`${ym}-01`, lang))}: ${esc(runs(ds, L))}.</div>`).join('')}`;
  };
  // As janelas do ORO.FTL.210: passada ou em dúvida, diz-se por palavras.
  const win = (w) => `<div class="r"><span>${esc(L.win[w.id] || w.id)}</span> <b>${w.over ? '✕ ' : ''}${durHM(w.doneMin != null ? w.doneMin : Math.round((w.done || 0) * 60))}</b> <span class="g">${esc([L.of(w.limit), w.over ? L.overWin : w.uncertain && w.doneMaxMin != null ? L.doubt(durHM(w.doneMaxMin)) : null].filter(Boolean).join(', '))}</span></div>`;

  // Um código por conhecer pode ser um serviço que falta: diz-se logo antes da declaração, só com os dias ("A 2 jul e 9 jul"). O papel vai para
  // outras pessoas, e um compromisso pessoal em maiúsculas também passa por código: o código em si só se vê na página dos Relatórios.
  const cd = [...new Set(codes.flatMap((c) => c.days))].sort();
  const doubt = cd.length ? L.codes(cd.length === 1 && codes.length === 1, listOf(cd.map((d) => dayTxt(d, lang)), L)) : null;
  const one = (n, [s1, sn]) => [n, n === 1 ? s1 : sn];

  return paperDoc({ lang, css: CSS, fontsCss, body: `${topLine(L.kind)}
  <h1>${esc(title)}</h1>${a ? `<h2>${esc(L.title)}</h2>` : ''}
  ${fields([[L.crew, hd.name], [L.crewId, hd.crewId], [L.operator, hd.operator], [L.base, bases], [L.made, hd.generatedAt ? madeTxt(hd.generatedAt, lang) : '']])}
  ${numbers([one(totals.duties, L.unit.duties), [totals.flightMin ? durHM(totals.flightMin) : '0 h', L.unit.flying], one(totals.sectors, L.unit.sectors)])}
  <table class="t"><colgroup><col style="width:58px"/><col style="width:76px"/><col style="width:82px"/><col style="width:44px"/><col style="width:58px"/><col style="width:58px"/><col style="width:58px"/><col/></colgroup>
    <thead><tr>${L.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>${body}</table>
  <div class="sm fr">${free ? days(L.free, free) : ''}${reserve.length ? days(L.reserve, reserve) : ''}<span class="g">${esc(L.note)}</span></div>
  <div class="end"><div class="lb">${esc(L.sums(dayTxt(hd.sumsTo, lang)))}</div>
  <div class="cu"><div><h4>${esc(L.duty)}</h4>${cumulative.duty.map(win).join('')}</div><div><h4>${esc(L.flight)}</h4>${cumulative.flight.map(win).join('')}</div></div>
  ${doubt ? `<p class="sm codes">${esc(doubt)}</p>` : ''}
  <p class="sm decl">${esc(L.declaration)}</p>
  ${signature(lang)}
  <p class="adv">${esc(L.advisory)}</p></div>` });
};
