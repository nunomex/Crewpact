// Repouso de recuperação e horários irregulares (ORO.FTL.235(d) · CS FTL.1.235(a) · ORO.FTL.105(8)(9)(16)).
// Auditoria A-151 (2026-11-06): substitui o computeRestSequence, que nenhum ecrã usava e tinha três erros (qualquer
// intervalo de 36 h contava como recuperação sem as 2 noites; a noite local pedia 10 h; o tardio via-se nos calços).
//
//  • Recuperação: um repouso de pelo menos 36 h com 2 noites locais (235(d)).
//  • Noite local: 8 h entre as 22:00 e as 08:00, hora local (105(16)).
//  • Entre o FIM de uma recuperação e o INÍCIO da seguinte: no máximo 168 h (235(d)).
//  • 4 ou mais noturnos, matinais ou tardios entre duas recuperações → a segunda tem pelo menos 60 h (CS 235(a)(2)).
//  • Na base, a passagem de tardio/noturno para matinal: o repouso entre os dois inclui 1 noite local (CS 235(a)(1)).
//
// Noturno, matinal e tardio medem-se "no fuso a que o tripulante está aclimatado" (ORO.FTL.105(8)/(9)): quem chama passa
// `clockOf(serviço, data, i)` → { shifts, elapsedAdjMin } (o nightClockOf do motor — o critério do PSV, com o tempo decorrido
// real no longo curso); sem ele ficam as horas da escala (como antes). Com duas leituras (aclimatação X ou por saber) `acclim`
// escolhe: 'lo' — só o que as duas dão; 'hi' — o que alguma dá (o recoveryIssues corre as duas e marca o incerto). Os
// intervalos e as noites locais continuam nas horas da escala: o fim de cada serviço está no fuso de onde se repousa. O fim de
// cada serviço é o sign-off, ou os calços + pós-voo nos voos. Os dias sem serviço dentro do período da escala contam
// como livres; fora dele não se sabe (não se avisa).
import { classifyDisruptive } from './disruptiveCalculator';
import { parseHhmm, durationMin } from '../utils/time';
import { isFdpDuty } from '../rules/fdpRules';

const H = 3600000;
export const RECOVERY_MIN_MS = 36 * H;
export const RECOVERY_MAX_APART_MS = 168 * H;
export const RECOVERY_60_MS = 60 * H;
export const LOCAL_NIGHT_MIN = 8 * 60;
export const DISRUPTIVE_FOR_60 = 4;

const at = (iso, min, addDays = 0) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d + addDays, Math.floor(min / 60), min % 60, 0, 0);
};
const isoOf = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

// Quantas noites locais (8 h dentro de 22:00–08:00, a mesma noite) cabem em [start, end].
export const localNightsIn = (start, end) => {
  if (!start || !end || +end <= +start) return 0;
  let n = 0;
  const d0 = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
  for (let d = d0; +d <= +end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const ws = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 22, 0);
    const we = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 8, 0);
    const ov = Math.min(+we, +end) - Math.max(+ws, +start);
    if (ov >= LOCAL_NIGHT_MIN * 60000) n++;
  }
  return n;
};

// O instante em que se completa a n-ésima noite local depois de `start` (8 h dentro de 22:00–08:00). null se n ≤ 0.
export const nthLocalNightEnd = (start, n) => {
  if (!start || !(n > 0)) return null;
  let count = 0;
  for (let k = -1; k < 60; k++) {
    const ws = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k, 22, 0);
    const we = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k + 1, 8, 0);
    const s = Math.max(+ws, +start);
    if (+we - s >= LOCAL_NIGHT_MIN * 60000) { count++; if (count === n) return new Date(s + LOCAL_NIGHT_MIN * 60000); }
  }
  return null;
};

// input: duties { 'YYYY-MM-DD': duty (+ extra) }; ctx { postFlightMin, base, baseAt(iso), type: 'early'|'late', clockOf, acclim }.
// Devolve { duties: [{date, start, end, night, earlyStart, lateFinish, disruptive}], recoveries: [{start, end, h}],
//           issues: [{ type: 'recovery168'|'recovery60'|'transitionNight', date, ... }], twoReads (houve duas leituras) }.
export const computeRecovery = (duties = {}, { postFlightMin = 0, base = null, baseAt = null, type = 'early', clockOf = null, acclim = 'hi' } = {}) => {
  const baseOf = (iso) => String((typeof baseAt === 'function' ? baseAt(iso) : base) || '').trim().toUpperCase();
  const rows = [];
  let twoReads = false;
  for (const date of Object.keys(duties).sort()) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    const list = [d, ...(Array.isArray(d.extra) ? d.extra : [])];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s || !s.report_time) continue;
      const rep = parseHhmm(s.report_time);
      const so = parseHhmm(s.signOff), on = parseHhmm(s.block_on);
      const isFl = (s.kind || 'flight') === 'flight';
      const endClk = so != null ? so : (on != null ? on + (isFl ? (postFlightMin || 0) : 0) : null);
      if (rep == null || endClk == null) continue;
      const start = at(date, rep);
      let end = at(date, endClk % 1440, Math.floor(endClk / 1440));
      if (+end <= +start) end = new Date(+end + 24 * H);
      const endMin = endClk % 1440;
      // No fuso de aclimatação: cada leitura desloca as horas da escala e usa o tempo decorrido real.
      const nc = clockOf ? clockOf(s, date, i) : null;
      const shifts = nc && Array.isArray(nc.shifts) && nc.shifts.length ? nc.shifts : [0];
      const clk = durationMin(rep, endMin), adj = (nc && nc.elapsedAdjMin) || 0;
      const real = clk + adj > 0 ? clk + adj : clk;
      const reads = shifts.map((sh) => { const r = (((rep + sh) % 1440) + 1440) % 1440; return classifyDisruptive({ reportMin: r, endMin: (r + real) % 1440, type }); });
      // Em faixa (`either`) qualquer leitura basta (a faixa de 2 h é convenção → o conservador); só a aclimatação X ou por saber
      // dá duas leituras em dúvida.
      const either = !nc || nc.either !== false;
      if (reads.length > 1 && !either) twoReads = true;
      const pick = (f) => (acclim === 'lo' && !either ? reads.every(f) : reads.some(f));
      const dis = {
        night: pick((x) => x.night), earlyStart: pick((x) => x.earlyStart), lateFinish: pick((x) => x.lateFinish),
        disruptive: pick((x) => x.disruptive), nightOrLate: pick((x) => x.night || x.lateFinish),
      };
      const dep = Array.isArray(s.legs) && s.legs.length ? s.legs[0].dep : String(s.route || '').split(/[^A-Za-z]+/).filter(Boolean)[0];
      // … e a última chegada (as pernas; sem elas, a rota com dois aeroportos ou mais): para ver se o serviço seguinte parte de lá.
      const rt = String(s.route || '').split(/[^A-Za-z]+/).filter(Boolean);
      const arr = Array.isArray(s.legs) && s.legs.length ? s.legs[s.legs.length - 1].arr : (rt.length > 1 ? rt[rt.length - 1] : null);
      const up = (x) => (x ? String(x).trim().toUpperCase() : null);
      rows.push({ date, start, end, ...dis, kind: s.kind || 'flight', fdp: isFdpDuty(s), unk: !!s.unknownCode, depAp: up(dep), arrAp: up(arr), arrAtBase: !arr || !baseOf(date) ? null : up(arr) === baseOf(date),
        depAtBase: !dep || !baseOf(date) ? null : String(dep).toUpperCase() === baseOf(date) });
    }
  }
  rows.sort((a, b) => +a.start - +b.start);
  // Os intervalos entre serviços (dois serviços que se tocam não deixam repouso entre eles).
  // (Revisão independente, 2026-12-24.) Um CÓDIGO POR CONHECER lido como serviço (`unk`) pode CONTER outro serviço do dia — lido "o dia
  // inteiro", começa antes do voo desse dia e acaba depois: o repouso conta do fim MAIS TARDIO até aí, não do serviço que começou por
  // último (contava do fim do voo, como se o código não existisse). Só para as linhas dos códigos: a assistência em casa cortada pela
  // chamada acaba quando o tripulante se apresenta (CS FTL.1.225(b)(5)) e continua a contar-se como estava.
  // … e um código que TOCA o serviço seguinte (só com a hora de início conta até ele) não deixa repouso nenhum entre os dois: fica
  // um intervalo de 0 noites, para a passagem para o matinal se poder ver (`touch`; nunca é uma recuperação).
  const gaps = [];
  let unkLast = null;   // a linha de um código com o fim mais tardio até aqui
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1], b = rows[i];
    if (p.unk && (!unkLast || +p.end > +unkLast.end)) unkLast = p;
    const a = unkLast && +unkLast.end > +p.end ? unkLast : p;
    if (+b.start > +a.end) gaps.push({ i, prev: a, start: a.end, end: b.start, ms: +b.start - +a.end, nights: localNightsIn(a.end, b.start) });
    else if (+b.start === +a.end && (a.unk || b.unk)) gaps.push({ i, prev: a, start: a.end, end: b.start, ms: 0, nights: 0, touch: true });
  }
  const recoveries = gaps.filter((g) => g.ms >= RECOVERY_MIN_MS && g.nights >= 2);
  const issues = [];
  // 168 h entre o fim de uma recuperação e o início da seguinte.
  for (let k = 0; k < recoveries.length; k++) {
    const r = recoveries[k], nx = recoveries[k + 1];
    const limit = +r.end + RECOVERY_MAX_APART_MS;
    if (nx && +nx.start <= limit) continue;
    const late = rows.find((x) => +x.start >= +r.end && +x.end > limit && (!nx || +x.start < +nx.start));
    if (late) issues.push({ type: 'recovery168', date: late.date, since: isoOf(r.end), limit: new Date(limit) });
  }
  // 60 h depois de 4 ou mais disruptivos entre duas recuperações.
  for (let k = 0; k + 1 < recoveries.length; k++) {
    const a = recoveries[k], b = recoveries[k + 1];
    const between = rows.filter((x) => +x.start >= +a.end && +x.end <= +b.start);
    const n = between.filter((x) => x.disruptive).length;
    if (n >= DISRUPTIVE_FOR_60 && b.ms < RECOVERY_60_MS) {
      issues.push({ type: 'recovery60', date: rows[b.i].date, disruptive: n, hours: Math.floor(b.ms / H) });
    }
  }
  // Tardio/noturno → matinal na base: 1 noite local no repouso entre os dois.
  for (const g of gaps) {
    const prev = g.prev, next = rows[g.i];
    if (!prev.nightOrLate || !next.earlyStart) continue;
    if (!prev.fdp || !next.fdp) continue;     // "the rest period between the 2 FDPs" — só entre dois PSV
    // O BURACO DE SÍTIO (sessão Fable 5.2, ponto 8): "is planned at home base" (CS FTL.1.235(a)(1)). Se o matinal parte de um
    // aeroporto diferente daquele onde o tardio acabou, falta a viagem na escala e não se sabe onde é a passagem: se um dos dois
    // lados é a base, a noite local que falta fica incerta (`place`); entre dois sítios fora da base a regra não se aplica.
    // (2.ª revisão independente, achado 16: sem a base conhecida não se sabe se algum dos lados é a base — fica como antes.)
    const hole = !!(prev.arrAp && next.depAp && prev.arrAp !== next.depAp) && (next.depAtBase != null || prev.arrAtBase != null);
    // (Revisão independente, achado 7.) Com o buraco, o repouso que se vê é só o MÁXIMO que houve: uma noite local à vista pode
    // não ter existido (a viagem que falta encurta-o) → incerto também com 1 noite; com 2 ou mais já não.
    if (hole) { if (g.nights <= 1 && (next.depAtBase === true || prev.arrAtBase === true)) issues.push({ type: 'transitionNight', date: next.date, place: true }); continue; }
    if (next.depAtBase === false) continue;   // fora da base, a regra não se aplica
    if (g.nights < 1) issues.push({ type: 'transitionNight', date: next.date });
  }
  // 235(d): "deve aumentar para dois dias locais duas vezes por mês" (dia local = 24 h a partir das 00:00, 105(15)). Conta-se
  // por mês civil as recuperações com 2 dias locais inteiros (pelo mês do 1.º dia); só nos meses que a escala cobre por
  // inteiro (há serviços antes e depois do mês). Menos de 2 → aviso no último dia do mês.
  const fullDays = (s, e) => {
    let d = (s.getHours() === 0 && s.getMinutes() === 0) ? new Date(s.getFullYear(), s.getMonth(), s.getDate()) : new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1);
    let n = 0, first = null;
    while (+new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) <= +e) { if (!first) first = d; n++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
    return { n, first };
  };
  const byMonth = {};
  for (const g of recoveries) { const f = fullDays(g.start, g.end); if (f.n >= 2) { const ym = isoOf(f.first).slice(0, 7); byMonth[ym] = (byMonth[ym] || 0) + 1; } }
  if (rows.length) {
    const a = rows[0].start, z = rows[rows.length - 1].start;
    for (let t = new Date(a.getFullYear(), a.getMonth() + 1, 1); +new Date(t.getFullYear(), t.getMonth() + 1, 1) <= +new Date(z.getFullYear(), z.getMonth(), 1); t = new Date(t.getFullYear(), t.getMonth() + 1, 1)) {
      const ym = isoOf(t).slice(0, 7), count = byMonth[ym] || 0;
      if (count < 2) issues.push({ type: 'recoveryDays', month: ym, count, date: isoOf(new Date(t.getFullYear(), t.getMonth() + 1, 0)) });
    }
  }
  // CS FTL.1.200(b): na mudança de base, a recuperação antes do 1.º serviço na base nova tem 72 h com 3 noites locais.
  if (typeof baseAt === 'function') {
    for (let i = 1; i < rows.length; i++) {
      const bPrev = baseOf(rows[i - 1].date), bCur = baseOf(rows[i].date);
      if (!bPrev || !bCur || bPrev === bCur) continue;
      const g = gaps.find((x) => x.i === i);
      if (!(g && g.ms >= 72 * H && g.nights >= 3)) issues.push({ type: 'baseChange', date: rows[i].date, from: bPrev, to: bCur });
    }
  }
  return {
    duties: rows.map((r) => ({ date: r.date, start: r.start, end: r.end, night: r.night, earlyStart: r.earlyStart, lateFinish: r.lateFinish, disruptive: r.disruptive })),
    recoveries: recoveries.map((g) => ({ start: g.start, end: g.end, h: Math.floor(g.ms / H) })),
    issues, twoReads,
  };
};
