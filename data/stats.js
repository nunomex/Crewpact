// Estatísticas anuais (YTD) a partir das duties (mapa { 'YYYY-MM-DD': duty }).
// Módulo PURO (sem React/expo) → testável por golden. Para companhias AE, estima os
// ganhos pelo MESMO caminho da vista Mês (monthlyAe mês a mês + eventos do mês via
// ae.monthExtras) — Ano = soma dos Meses. Fonte: o store cru `duties` (não o dayLog
// do motor FTL), para contar TUDO o que está na escala, importado ou manual.
import { monthlyPerDiem, monthlyAe, awayNights } from './perdiem';
import { eventCounts } from './aeEvents';
import { eventExtras, mergeExtras } from './extrasLine';
import { resolveCrew, tenureAt } from './crewHistory';
import { restVerdicts } from './today';
import { isDayOff } from './escalaDay';
import { codeGroups } from './codeText';
import { unknownByDay, unknownOutside } from '../ftl/unknownCodes';

// Os repousos abaixo do mínimo ENTRE serviços do período `prefix` ('YYYY' ou 'YYYY-MM'; como o "menor repouso"), com o MESMO
// veredicto do "Tenho descanso?" (data/today.js restVerdict — ORO.FTL.235, o repouso reduzido da CS FTL.1.235(c) com o (c)(3),
// (c)(4) e (c)(5), a assistência em casa): `short` = curtos de certeza; `uncertain` = só legais numa leitura.
const restCounts = (duties, prefix, { postFlightMin = 0, baseAt = null, isPilot = false, unknown = null } = {}) => {
  const y = +String(prefix).slice(0, 4), m = String(prefix).length > 4 ? +String(prefix).slice(5, 7) : null;
  const p2 = (n) => String(n).padStart(2, '0');
  const iso = (t) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
  // dois meses para trás (a conta dos repousos reduzidos vai até à última recuperação) e um mês para a frente (a rotação
  // seguinte, para as noites locais da CS FTL.1.235(b)(4))
  const from = iso(new Date(y, (m ? m - 1 : 0) - 2, 1)), to = iso(new Date(m ? y : y + 1, m ? m + 1 : 1, 0));
  const fn = typeof baseAt === 'function';
  const list = restVerdicts(duties, { postFlightMin, isPilot, base: fn ? null : baseAt, baseAt: fn ? baseAt : null, from, to, unknown }).filter((v) => String(v.nextIso).startsWith(prefix) && String(v.prevIso).startsWith(prefix));
  return { short: list.filter((v) => v.status === 'bad').length, uncertain: list.filter((v) => v.status === 'unc').length };
};

// A FOLGA, A SEQUÊNCIA E O REPOUSO MAIS CURTO de um período ('AAAA' ou 'AAAA-MM'), até hoje. 2026-12-24: a folga é a da Escala (data/escalaDay.js
// · isDayOff) — antes era "dias do período − dias com serviço" e contava como folga as férias, os dias depois do último serviço conhecido
// e os dias que só têm um código que a app não conhece. Esses podem ser um serviço: dão-se as duas pontas (`offMax`, `streakMax`) e
// diz-se que o repouso mais curto pode ser menos (`minRestUnc`). `entries` = os serviços do período em minutos desde a época.
const restMin = (entries) => {
  const e = [...entries].sort((a, b) => a.start - b.start);
  let min = null;
  for (let i = 1; i < e.length; i++) { const rest = e[i].start - e[i - 1].end; if (rest > 0 && (min == null || rest < min)) min = rest; }
  return min;
};
const streakOf = (nums) => {
  let best = 0, run = 0, prev = null;
  for (const n of [...new Set(nums)].sort((a, b) => a - b)) { run = (prev != null && n === prev + 1) ? run + 1 : 1; best = Math.max(best, run); prev = n; }
  return best;
};
const offAndRest = (duties, prefix, { events, unknown, postFlightMin, now, dutyDayNums, restEntries }) => {
  const byDay = unknownByDay(unknown, duties, { postFlightMin });
  const absences = {};
  for (const e of events || []) if (e && (e.type === 'vacDays' || e.type === 'sickDays') && e.date) absences[e.date] = e.type;
  const sure = isDayOff({ duties, absences, codes: byDay }), most = isDayOff({ duties, absences });
  const p2 = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
  const y = +prefix.slice(0, 4), m = prefix.length > 4 ? +prefix.slice(5, 7) : null;
  let offDays = 0, offMax = 0;
  for (let t = new Date(y, m ? m - 1 : 0, 1, 12); ; t.setDate(t.getDate() + 1)) {
    const iso = `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
    if (!iso.startsWith(prefix) || iso > today) break;
    if (sure(iso)) offDays++;
    if (most(iso)) offMax++;
  }
  const inP = unknownOutside(unknown, duties, { postFlightMin }).filter((u) => u.iso.startsWith(prefix));
  const minOf = (iso, d) => dayNum(iso) * 1440 + d.getHours() * 60 + d.getMinutes();
  const spans = inP.filter((u) => u.start && u.end).map((u) => { const start = minOf(u.iso, u.start); let end = minOf(u.iso, u.end); if (end <= start) end += 1440; return { start, end }; });
  const min = restMin(restEntries), withCodes = restMin([...restEntries, ...spans]);
  return { offDays, offMax, longestStreak: streakOf(dutyDayNums), streakMax: streakOf([...dutyDayNums, ...inP.map((u) => dayNum(u.iso))]),
    minRestH: min != null ? +(min / 60).toFixed(1) : null, minRestUnc: min != null && (inP.some((u) => !u.start || !u.end) || withCodes < min),
    codes: codeGroups(byDay, prefix) };
};

export const STAT_KINDS = ['flight', 'standby_airport', 'standby_home', 'positioning', 'office', 'training'];
// ORO.FTL.210(b): 900 h de voo por ANO CIVIL — é este o limite da vista Ano (ano civil).
// Os outros dois da alínea (100 h/28 d e 1000 h/12 meses consecutivos) vivem no motor ftl/.
export const ANNUAL_FLIGHT_LIMIT_H = 900;

const toMin = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
// Duração de serviço (report → FIM), overnight-aware. Fim = sign-off REAL; senão block_on +
// débrief do perfil (ORO.FTL.235c). null sem dados. `pf` = serviço pós-voo (min) do perfil.
const dutyMinutes = (d, pf = 0) => {
  const r = toMin(d.report_time), e = toMin(d.block_on);
  if (r == null || e == null) return null;
  if ((d.kind || 'flight') !== 'flight') pf = 0;         // débrief é pós-VOO (235c) — não-voo acaba no fim registado
  const so = toMin(d.signOff);
  const end = so != null ? so : e;                       // fim = sign-off real, senão block_on
  let dur = end >= r ? end - r : (end + 1440 - r);
  if (so == null) dur += (pf || 0);                       // sem sign-off → soma o débrief do perfil
  return dur;
};
// Nº do dia (desde a época) p/ sequências/repouso.
const dayNum = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null; };

// Anos com duties (mais recente primeiro) — para o seletor de ano.
export const availableYears = (duties = {}) => {
  const ys = new Set();
  for (const date in duties) { const d = duties[date]; if (d && !d.deleted) ys.add(String(date).slice(0, 4)); }
  const out = [...ys].filter((y) => /^\d{4}$/.test(y)).sort((a, b) => b.localeCompare(a));
  return out;
};

// Agrega o ano `year`. now = referência (meses decorridos p/ a base AE; testável).
export const yearStats = (duties = {}, { year, ae = null, aeAt = null, category = null, contract = '12/12', crewHistory = null, companyHistory = null, fleet = null, postFlightMin = 0, events = [], now = new Date(), baseAt = null, unknown = null, serviceStart = null, startExact = false, largada = null, lifestyle = false, isPilot = false } = {}) => {
  const y = String(year || now.getFullYear());
  const months = Array.from({ length: 12 }, () => ({ flightMin: 0, dutyMin: 0, sectors: 0, count: 0, flights: 0 }));
  const byKind = {}; STAT_KINDS.forEach((k) => { byKind[k] = 0; });
  const dest = {};
  let flightMin = 0, dutyMin = 0, sectors = 0, count = 0, flights = 0, withRoute = 0, nightStops = 0;
  const dutyDayNums = [], restEntries = [];   // p/ sequências e repouso entre serviços

  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    if (!String(date).startsWith(y + '-')) continue;
    const mi = +String(date).slice(5, 7) - 1;
    if (mi < 0 || mi > 11) continue;
    count++; months[mi].count++;                 // DIA com serviço (folgas contam-se por dia)
    const dn = dayNum(date);
    if (dn != null) dutyDayNums.push(dn);          // sequência de dias seguidos (day-level)
    // A EASA conta por PERÍODO DE SERVIÇO (ORO.FTL.210): horas/voo/setores/tipo somam a
    // primária + TODOS os `extra` do dia (multi-serviço). Pernoita fica day-level (1 noite/dia).
    const svcs = [d, ...(Array.isArray(d.extra) ? d.extra : [])];
    for (const s of svcs) {
      if (!s) continue;
      const kind = s.kind || 'flight';
      byKind[kind] = (byKind[kind] || 0) + 1;
      const rm = toMin(s.report_time), bo = toMin(s.block_on);
      if (dn != null && rm != null && bo != null) {
        // Fim p/ REPOUSO = mesma convenção do dutyMinutes (sign-off real; senão block_on
        // + débrief nos voos, 235c) — o repouso só começa depois do pós-voo.
        const so = toMin(s.signOff);
        const clk = so != null ? so : bo;
        const end = dn * 1440 + clk + (clk < rm ? 1440 : 0) + (so == null && (s.kind || 'flight') === 'flight' ? (postFlightMin || 0) : 0);
        restEntries.push({ start: dn * 1440 + rm, end });
      }
      const dm = dutyMinutes(s, postFlightMin);
      if (dm != null) { dutyMin += dm; months[mi].dutyMin += dm; }
      if (kind === 'flight') {
        flights++; months[mi].flights++;
        const fm = s.flight_minutes || 0; flightMin += fm; months[mi].flightMin += fm;
        const sc = s.sectors || 0; sectors += sc; months[mi].sectors += sc;
        const codes = String(s.route || '').split('-').map((c) => c.trim().toUpperCase()).filter(Boolean);
        for (let i = 1; i < codes.length; i++) { const a = codes[i]; if (a) dest[a] = (dest[a] || 0) + 1; }
        if (codes.length >= 2) withRoute++;
      }
    }
  }
  const topDest = Object.entries(dest).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([code, n]) => ({ code, n }));
  // Noites fora da base: a noite de cada dia que acaba fora + a estadia até ao serviço seguinte que parte dali (bloco 6, L13).
  nightStops = awayNights(duties, null, { throughGround: true }).filter((d) => d.startsWith(y + '-')).length;   // o facto: noites fora, com a formação

  // AE YTD (estimativa) — só companhias AE com categoria. A categoria escala o AE inteiro
  // e é EFFECTIVE-DATED: somamos MÊS A MÊS com a categoria/contrato que valia em cada mês
  // → uma promoção NÃO reescreve os meses anteriores. Cada mês soma pelo MESMO caminho da
  // vista Mês (monthlyAe: base + abono p/ falhas + per-diem + pernoita + OFC4/ADTY/papéis/
  // DDO-WFLY) + eventos do mês (ae.monthExtras) — o Ano bate com a soma dos Meses. AEs
  // mínimos sem computeAeMonth caem no cálculo antigo (base + per-diem) — retrocompatível.
  // LINHA DO TEMPO DO CONTRATO (2026-11-03): `aeAt(ym)` dá o AE da companhia DESSE mês — um ano com
  // mudança de companhia soma cada mês com o seu acordo. Sem `aeAt`, o `ae` vale para todos (como antes).
  let aeYtd = null;
  const history = (Array.isArray(crewHistory) && crewHistory.length)
    ? crewHistory
    : (category ? [{ category, contract: contract || '12/12', from: '0000-01' }] : []);
  const aeOfMonth = typeof aeAt === 'function' ? aeAt : () => ae;
  const cyA = now.getFullYear();
  const monthsElapsed = (+y < cyA) ? 12 : (+y > cyA ? 0 : now.getMonth() + 1);
  const monthsAe = Array.from({ length: monthsElapsed }, (_, mo) => {
    const a = aeOfMonth(`${y}-${String(mo + 1).padStart(2, '0')}`);
    return a && typeof a.monthlyBase === 'function' ? a : null;
  });
  const anyAe = typeof aeAt === 'function' ? monthsAe.some(Boolean) : !!(ae && typeof ae.monthlyBase === 'function');
  if (anyAe && history.length) {
    const lastAe = [...monthsAe].reverse().find(Boolean) || ae;
    const index = lastAe && lastAe.indexFactor ? lastAe.indexFactor(`${y}-12`) : 1;   // o índice do fim do ano (só para mostrar)
    let estimated = false;
    let baseY = 0, cashY = 0, perDiemY = 0, nightY = 0, extrasY = 0, eventsY = 0, totalY = 0, wrY = 0, missY = 0, noTable = false, uncertain = false;
    const uncReasons = new Set();   // o motivo de cada mês incerto (datas de atividade, atualização do VB da TAP…)
    let posY = 0, annualY = 0, incomplete = false, seniorityUnknown = false;
    const annualItemsY = [], extrasItemsY = [], eventsItemsY = [];   // de que são feitos os extras (data/extrasLine.js)
    // As pernoitas com um código por conhecer (2026-12-24; data/perdiem.js · awayNightsRange): paga-se o que é certo em todas as leituras;
    // o motivo do ano é o dos meses quando é um só, senão 'mixed' ("conforme o que os códigos forem").
    const codesBy = unknownByDay(unknown, duties, { postFlightMin });
    let nightDaysY = 0, nightDaysMaxY = 0, nightMaxY = 0; const nightCodesY = [], nightWhyY = new Set();
    for (let mo = 0; mo < monthsElapsed; mo++) {
      const ym = `${y}-${String(mo + 1).padStart(2, '0')}`;
      const ae = monthsAe[mo];   // o AE DESTE mês (sombra intencional: o resto do ciclo usa-o)
      if (!ae) continue;
      const index = ae.indexFactor ? ae.indexFactor(ym) : 1;   // por MÊS: o IPC dos pilotos easyJet conta desde 1-fev-2025 (A-041)
      if (ae.isIndexEstimated && ae.isIndexEstimated(ym)) estimated = true;   // também com o fator a 1: pilotos easyJet desde fev-2027, à espera do IPC (BTE 29/2026)
      const { category: catM, contract: ctrM, fleet: fleetM } = resolveCrew(history, ym);   // posto DESSE mês (categoria, contrato, frota)
      if (!catM) continue;
      if (ae.hasTableFor && !ae.hasTableFor(catM, ym)) { noTable = true; continue; }   // sem tabela nesse mês: não soma (bloco 5)
      const m = monthlyAe(duties, catM, ctrM || '12/12', ae, { ym, index, fleet: fleetM || fleet, ...tenureAt(companyHistory, ym, serviceStart, startExact), largada, history, events, lifestyle, baseAt, codesBy });   // à categoria e à frota desse mês (frota → coluna A no TAP)
      if (m) {
        if (m.baseRange) { uncertain = true; for (const r of (m.baseRange.reasons || [m.baseRange.reason || 'activity'])) uncReasons.add(r); }
        if (m.seniority && m.seniority.unknown) seniorityUnknown = true;
        baseY += m.base || 0; cashY += m.cashHandling || 0; perDiemY += m.perDiem || 0;
        nightY += m.nightStops || 0; extrasY += m.extras || 0; totalY += m.total || 0;
        nightDaysY += m.nightStopDays || 0; nightDaysMaxY += m.nightStopDaysMax || m.nightStopDays || 0; nightMaxY += m.nightStopsMax != null ? m.nightStopsMax : (m.nightStops || 0);
        for (const c of (m.nightCodes || [])) if (!nightCodesY.includes(c)) nightCodesY.push(c);
        if (m.nightStopDaysMax) nightWhyY.add(m.nightWhy || 'ground');
        posY += m.positioning || 0; annualY += m.annual || 0;
        extrasItemsY.push(...(m.extrasItems || []));
        (m.annualItems || []).forEach((it) => { annualItemsY.push({ ...it, ym }); if (it.incomplete) incomplete = true; });
        wrY += m.withRoute; missY += m.missing;
      } else {
        const b = ae.monthlyBase(catM, { contract: ctrM, index, ym }) || 0;
        baseY += b; totalY += b;
        const pd = monthlyPerDiem(duties, catM, ae, { ym, index, fleet: fleetM || fleet });
        if (pd) { perDiemY += pd.total; totalY += pd.total; wrY += pd.withRoute; missY += pd.missing; }
      }
      if (ae.monthExtras) {
        const xt = ae.monthExtras(catM, eventCounts(events, ym, duties, ae.SICK_FIRST3 !== false), { index, ym, contract: ctrM || '12/12' });
        if (xt && xt.total) { eventsY += xt.total; totalY += xt.total; }
        if (xt) eventsItemsY.push(...eventExtras(xt.items));
      }
    }
    // O subsídio de férias da TAP sem férias registadas no ano: o mês não se sabe (fica fora dos meses; diz-se à parte).
    const lastYm = `${y}-${String(Math.max(1, monthsElapsed)).padStart(2, '0')}`;
    const lastCrew = resolveCrew(history, lastYm);
    const pendAe = monthsAe[monthsElapsed - 1] || null;
    const pendingAnnual = (pendAe && typeof pendAe.pendingAnnual === 'function' && lastCrew.category && monthsElapsed === 12)
      ? pendAe.pendingAnnual(lastCrew.category, { year: +y, contract: lastCrew.contract || '12/12', index: pendAe.indexFactor ? pendAe.indexFactor(lastYm) : 1, serviceStart, largada, history, events })
      : [];
    aeYtd = {
      base: +baseY.toFixed(2), cash: +cashY.toFixed(2), perDiem: +perDiemY.toFixed(2),
      nightStops: +nightY.toFixed(2), extras: +extrasY.toFixed(2), events: +eventsY.toFixed(2),
      nightStopDays: nightDaysY, ...(nightDaysMaxY > nightDaysY ? { nightStopDaysMax: nightDaysMaxY, nightStopsMax: +nightMaxY.toFixed(2), nightCodes: nightCodesY, nightWhy: nightWhyY.size === 1 ? [...nightWhyY][0] : 'mixed' } : {}),
      extrasItems: mergeExtras(extrasItemsY), eventsItems: mergeExtras(eventsItemsY),
      positioning: +posY.toFixed(2), annual: +annualY.toFixed(2), annualItems: annualItemsY, incomplete, pendingAnnual, seniorityUnknown,
      total: +totalY.toFixed(2), monthsElapsed, index,
      estimated, noTable, uncertain, uncertainReasons: [...uncReasons],
      withRoute: wrY, missing: missY,
    };
  }

  // ── Repouso & folgas ── (a sequência de dias seguidos de serviço é um indicador de fadiga; os repousos abaixo do mínimo são os do ORO.FTL.235)
  const body = offAndRest(duties, y, { events, unknown, postFlightMin, now, dutyDayNums, restEntries });
  const { short: reducedRests, uncertain: uncertainRests } = restCounts(duties, y, { postFlightMin, baseAt, isPilot, unknown });

  return {
    scope: 'year', year: y,
    flightMin, flightHours: +(flightMin / 60).toFixed(1),
    dutyMin, dutyHours: +(dutyMin / 60).toFixed(1),
    sectors, count, flights, withRoute, nightStops,
    ...body, reducedRests, uncertainRests,
    byKind, months, topDest, aeYtd,
  };
};

const daysInMonth = (y, m0) => new Date(y, m0 + 1, 0).getDate();

// Agrega UM mês (`ym`='YYYY-MM') — a MESMA família de números do `yearStats`, para a
// vista de Mês das Estatísticas. `days` = horas de voo por dia (gráfico diário); `aeMonth`
// = ganhos estimados do mês (base + per-diem + pernoita, via monthlyAe, à categoria/contrato
// EFFECTIVE-DATED desse mês). Módulo PURO (testável por golden).
export const monthStats = (duties = {}, { ym, ae = null, category = null, contract = '12/12', crewHistory = null, companyHistory = null, fleet = null, postFlightMin = 0, events = [], now = new Date(), baseAt = null, unknown = null, serviceStart = null, startExact = false, largada = null, lifestyle = false, isPilot = false } = {}) => {
  const [Y, M] = String(ym || '').split('-').map(Number);
  const y = Y || now.getFullYear();
  const m0 = M ? M - 1 : now.getMonth();
  const ymStr = `${y}-${String(m0 + 1).padStart(2, '0')}`;
  const dim = daysInMonth(y, m0);
  const days = Array.from({ length: dim }, (_, i) => ({ day: i + 1, flightMin: 0, count: 0 }));
  const byKind = {}; STAT_KINDS.forEach((k) => { byKind[k] = 0; });
  const dest = {};
  let flightMin = 0, dutyMin = 0, sectors = 0, count = 0, flights = 0, withRoute = 0, nightStops = 0;
  const dutyDayNums = [], restEntries = [];

  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    if (!String(date).startsWith(ymStr + '-')) continue;
    const di = +String(date).slice(8, 10) - 1;
    count++;                                      // DIA com serviço (day-level)
    const dn = dayNum(date);
    if (dn != null) dutyDayNums.push(dn);
    // Primária + extra (ORO.FTL.210 conta por serviço); pernoita day-level (1 noite/dia).
    const svcs = [d, ...(Array.isArray(d.extra) ? d.extra : [])];
    for (const s of svcs) {
      if (!s) continue;
      const kind = s.kind || 'flight';
      byKind[kind] = (byKind[kind] || 0) + 1;
      const rm = toMin(s.report_time), bo = toMin(s.block_on);
      if (dn != null && rm != null && bo != null) {
        // Fim p/ REPOUSO = mesma convenção do dutyMinutes (sign-off real; senão block_on
        // + débrief nos voos, 235c) — o repouso só começa depois do pós-voo.
        const so = toMin(s.signOff);
        const clk = so != null ? so : bo;
        const end = dn * 1440 + clk + (clk < rm ? 1440 : 0) + (so == null && (s.kind || 'flight') === 'flight' ? (postFlightMin || 0) : 0);
        restEntries.push({ start: dn * 1440 + rm, end });
      }
      const dm = dutyMinutes(s, postFlightMin);
      if (dm != null) dutyMin += dm;
      if (kind === 'flight') {
        flights++;
        const fm = s.flight_minutes || 0; flightMin += fm;
        if (di >= 0 && di < dim) { days[di].flightMin += fm; days[di].count++; }
        const sc = s.sectors || 0; sectors += sc;
        const codes = String(s.route || '').split('-').map((c) => c.trim().toUpperCase()).filter(Boolean);
        for (let i = 1; i < codes.length; i++) { const a = codes[i]; if (a) dest[a] = (dest[a] || 0) + 1; }
        if (codes.length >= 2) withRoute++;
      }
    }
  }
  const topDest = Object.entries(dest).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([code, n]) => ({ code, n }));
  nightStops = awayNights(duties, ymStr, { throughGround: true }).length;   // noites fora (bloco 6, L13), com a formação

  const body = offAndRest(duties, ymStr, { events, unknown, postFlightMin, now, dutyDayNums, restEntries });
  const { short: reducedRests, uncertain: uncertainRests } = restCounts(duties, ymStr, { postFlightMin, baseAt, isPilot, unknown });

  // AE do mês — categoria/contrato EFFECTIVE-DATED desse mês (uma promoção não reescreve o
  // passado). `events` = extras do mês (eventos datados) valorizados pelo ae.monthExtras →
  // o total daqui é o MESMO do Início/Cálculos (aeMonthTotal + eventCounts). As parcelas
  // devolvidas SOMAM ao total (auditável): base+cash+perDiem+nightStops+extras+events.
  let aeMonth = null;
  const history = (Array.isArray(crewHistory) && crewHistory.length)
    ? crewHistory
    : (category ? [{ category, contract: contract || '12/12', from: '0000-01' }] : []);
  const resolved = history.length ? resolveCrew(history, ymStr) : { category: null, contract: '12/12' };
  if (ae && resolved.category && typeof ae.monthlyBase === 'function') {
    const index = ae.indexFactor ? ae.indexFactor(ymStr) : 1;   // por MÊS (A-041)
    const codesBy = unknownByDay(unknown, duties, { postFlightMin });   // as pernoitas com um código por conhecer (2026-12-24)
    const m = monthlyAe(duties, resolved.category, resolved.contract || '12/12', ae, { ym: ymStr, index, fleet: resolved.fleet || fleet, ...tenureAt(companyHistory, ymStr, serviceStart, startExact), largada, history, events, lifestyle, baseAt, codesBy });   // frota DESSE mês; null sem tabela
    const xt = ae.monthExtras ? ae.monthExtras(resolved.category, eventCounts(events, ymStr, duties, ae.SICK_FIRST3 !== false), { index, ym: ymStr, contract: resolved.contract || '12/12' }) : null;
    const eventsEur = xt ? +(+xt.total).toFixed(2) : 0;
    if (m) aeMonth = {
      base: m.base, cash: m.cashHandling || 0, perDiem: m.perDiem, nightStops: m.nightStops,
      // quantas noites se pagam; e, com um código por conhecer, até quantas podem ser, que código o decide e porquê
      nightStopDays: m.nightStopDays, ...(m.nightStopDaysMax ? { nightStopDaysMax: m.nightStopDaysMax, nightStopsMax: m.nightStopsMax, nightCodes: m.nightCodes || [], nightWhy: m.nightWhy || 'ground' } : {}),
      extras: m.extras || 0, events: eventsEur, extrasItems: mergeExtras(m.extrasItems || []), eventsItems: xt ? mergeExtras(eventExtras(xt.items)) : [], total: +((m.total || 0) + eventsEur).toFixed(2),
      positioning: m.positioning || 0, positioningMax: m.positioningMax || 0, annual: m.annual || 0, annualItems: m.annualItems || [],
      chefia: m.chefia || 0, perDiemMax: m.perDiemMax || null, extrasMax: m.extrasMax || null, seniority: m.seniority || null,
      prestCompl: m.prestCompl || null,   // pilotos TAP, Cl. 10.ª
      withRoute: m.withRoute, missing: m.missing,
      estimated: !!(ae.isIndexEstimated && ae.isIndexEstimated(ymStr)),
      baseRange: m.baseRange || null,   // 9/3 e sazonais sem as datas de atividade: a base do mês é incerta
    };
  }

  return {
    scope: 'month', ym: ymStr, year: y, month: m0,
    flightMin, flightHours: +(flightMin / 60).toFixed(1),
    dutyMin, dutyHours: +(dutyMin / 60).toFixed(1),
    sectors, count, flights, withRoute, nightStops,
    ...body, reducedRests, uncertainRests,
    byKind, days, topDest, aeMonth,
  };
};

// ── "Até hoje · resto do mês" do fecho (Nuno, 2026-11-04) ──────────────────────────────────────────────────
// A parte VARIÁVEL do mês dividida pela DATA: o que a escala já tem até hoje (serviços e eventos com data ≤ hoje;
// um evento só com o mês, sem dia, conta como já registado) e o resto. FIXOS à parte: a base e o abono para falhas
// (€/mês, Art. 54). É a MESMA conta do total (monthStats), corrida só com o passado; o resto é o total menos isso →
// fixos + até hoje + resto = total, AO CÊNTIMO (golden test:stats). Nunca "garantido": a app estima, o recibo manda.
export const monthSplit = (duties = {}, opts = {}) => {
  const { todayISO } = opts;
  const all = monthStats(duties, opts).aeMonth;
  if (!all || !todayISO) return null;
  const c2 = (x) => Math.round(x * 100) / 100;
  const pastDuties = Object.fromEntries(Object.entries(duties || {}).filter(([iso]) => iso <= todayISO));
  const pastEvents = (opts.events || []).filter((e) => e && e.date && (String(e.date).length === 7 || String(e.date) <= todayISO));
  const past = monthStats(pastDuties, { ...opts, events: pastEvents }).aeMonth;
  // Fixos: a base, o abono e os subsídios/prestações do mês (caem no mês, não dependem dos dias).
  const fixed = c2((all.base || 0) + (all.cash || 0) + (all.annual || 0));
  const variable = c2(all.total - fixed);
  const toDate = past ? c2(past.total - (past.base || 0) - (past.cash || 0) - (past.annual || 0)) : 0;
  return { fixed, toDate, rest: c2(variable - toDate), total: all.total };
};
