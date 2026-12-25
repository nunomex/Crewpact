/*
 * O CONFERIDOR DOS MESES: os "2 dias locais duas vezes por mês" (ORO.FTL.235(d)) com códigos que a app não conhece (2026-12-25).
 * Gera escalas ao acaso de 66 a 81 dias (semanas de 3 a 10 dias de serviço, folgas de 1 a 36 dias, assistências em casa) com 1 a 3
 * códigos — em dias de folga, em dias de serviço, antes e depois da escala. Lê cada código, POR SI, como nada, um serviço em terra ou
 * um voo (ftl/unknownCodes.js · unknownReadings), passa cada escala assim conhecida pelas MESMAS contas, e compara, mês a mês, com o
 * que a app disse sem saber o que os códigos eram:
 *   · A MAIS               a app avisa de um mês de que nenhuma leitura avisa
 *   · PERDIDO              uma leitura avisa e a app não
 *   · CERTEZA/NÚMEROS      a certeza ("Não" ou "Incerto"), o motivo ('count' ou 'unknown') ou os números (count, countLo, countHi) não são
 *                          os que as leituras dão
 *   · DECIDE SEM NOME      um código muda o veredicto do mês e a dúvida não o nomeia
 *   · NOMEADO SEM DECIDIR  a dúvida nomeia um código que não muda o veredicto (menor: a 2026-12-25 ainda acontece)
 *
 * Executar, a partir da raiz do projeto:   node scripts/provas/meses-leituras.js 7 400      semente · escalas
 * A 2026-12-25, com as sementes 7, 11 e 23 e 400 escalas cada: só "NOMEADO SEM DECIDIR" (32, 20 e 20); as outras quatro classes a zero.
 * Não tem respostas certas escritas: compara a app com ela própria, leitura a leitura. O irmão pequeno, com respostas escritas, corre no
 * `npm test` (scripts/recovery-readings.test.js, parte 12, "o oráculo dos meses").
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ROOT } = require('./h.js');
const RC = require(path.join(ROOT, 'ftl/calculators/recoveryCalculator.js')), UC = require(path.join(ROOT, 'ftl/unknownCodes.js'));
const S = (a = '08:00', b = '14:00') => ({ kind: 'flight', report_time: a, block_on: b, signOff: b, route: 'LIS-FNC-LIS', sectors: 2, flight_minutes: 200 });
const U = (code, start, end) => ({ code, title: code, start, end });
const C = { base: 'LIS', postFlightMin: 30, baseAt: () => 'LIS', disruptiveType: null };
const SB = (a, b) => ({ kind: 'standby_home', report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0, route: '' });
const { recoveryIssues } = T; const uniq = (x) => [...new Set(x)];
let sd = Number(process.argv[2] || 7); const N = Number(process.argv[3] || 150);
const r = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; }; const one = (xs) => xs[Math.floor(r() * xs.length)];
const SH = [['08:00', '14:00'], ['08:00', '14:00'], ['05:30', '11:30'], ['15:00', '23:20'], ['18:00', '01:30'], ['12:00', '20:00'], ['16:00', '00:00']];
const EX = [['10:00', '14:00'], ['06:00', '14:00'], ['14:00', '22:00'], ['20:00', '02:00'], ['00:00', '06:00'], ['09:00', '12:00'], ['23:00', '05:00']];
const opts0 = { postFlightMin: 30, base: 'LIS', type: 'early', acclim: 'lo' };
const tally = {}, shown = {}; const wrong = (k, msg) => { tally[k] = (tally[k] || 0) + 1; (shown[k] = shown[k] || []).length < 3 && shown[k].push(msg); };
let months = 0;
for (let t = 0; t < N; t++) {
  const d0 = 20 + Math.floor(r() * 10), nDays = 66 + Math.floor(r() * 16), y0 = one([[2027, 0], [2027, 8], [2027, 1], [2026, 8]]);
  const day = (i) => { const d = new Date(y0[0], y0[1], d0 + i, 12); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const duties = {}, free = []; const desc = [];
  for (let i = 0; i < nDays;) {
    const w = r() < 0.15 ? 8 + Math.floor(r() * 3) : 3 + Math.floor(r() * 5);
    for (let k = 0; k < w && i < nDays; k++, i++) { const [a, b] = one(SH); duties[day(i)] = r() < 0.12 ? SB(a, b) : S(a, b); }
    const q = r(), f = q < 0.5 ? 1 : q < 0.7 ? 2 : q < 0.82 ? 3 + Math.floor(r() * 2) : q < 0.93 ? 5 + Math.floor(r() * 6) : 12 + Math.floor(r() * 25);
    for (let k = 0; k < f && i < nDays - 2; k++, i++) free.push(i);
  }
  const unknown = {}, nc = 1 + Math.floor(r() * 3);
  for (let k = 0; k < nc; k++) { const q = r(); const d = day(q < 0.2 ? nDays + Math.floor(r() * 12) : q < 0.35 ? -1 - Math.floor(r() * 25) : q < 0.85 && free.length ? one(free) : Math.floor(r() * nDays)); if (!unknown[d]) { const [a, b] = one(EX); unknown[d] = [U('X' + k, a, b)]; } }
  const events = UC.unknownReadings(unknown, duties, C); if (!events.length) continue;
  const A = new Map(recoveryIssues(duties, { ...C, unknown }).filter((x) => x.type === 'recoveryDays').map((x) => [x.month, x]));
  const choices = events.map((e) => [null, ...e.variants]), idx = choices.map(() => 0), per = new Map(), counts = new Map(), table = []; let n = 0, asIs;
  for (;;) {
    let full = duties; idx.forEach((j, i) => { if (j > 0) full = UC.withReading(full, choices[i][j].rows); }); n++;
    const got = recoveryIssues(full, C).filter((x) => x.type === 'recoveryDays'), res = new Map();
    if (idx.every((j) => j === 0)) asIs = new Map(got.map((x) => [x.month, x]));
    for (const x of got) { const o = per.get(x.month) || { n: 0, sure: 0, cnt: 0 }; o.n++; if (!x.uncertain) o.sure++; else o.cnt++; per.set(x.month, o); res.set(x.month, x.uncertain ? 'c' : 's'); }
    table.push({ idx: idx.slice(), res });
    let st = RC.recoveryStart(); for (const b of RC.recoveryRows(full, opts0).rows) st = RC.recoveryStep(st, b, () => {}, {});
    const [m0, m1] = RC.recoveryMonths(st);
    for (let m = m0; m <= m1; m++) { const ym = RC.recoveryMonthStr(m), e = st.months[ym] || [0, 0], c = counts.get(ym) || { lo: Infinity, hi: -Infinity }; c.lo = Math.min(c.lo, e[0]); c.hi = Math.max(c.hi, e[1]); counts.set(ym, c); }
    let i = 0; while (i < idx.length && ++idx[i] >= choices[i].length) idx[i++] = 0; if (i >= idx.length) break;
  }
  const info = `semente ${process.argv[2] || 7} escala ${t} · ${JSON.stringify(unknown)}`;
  for (const ym of uniq([...per.keys(), ...A.keys()])) {
    months++; const o = per.get(ym), x = A.get(ym);
    if (!o) { wrong('A MAIS', info + ym); continue; } if (!x) { wrong('PERDIDO', info + ym); continue; }
    const bad = o.sure > 0, open = o.cnt > 0, ok = o.n < n, single = bad + open + ok === 1, c = counts.get(ym), was = asIs.get(ym);
    const exp = JSON.stringify([!(single && bad), single ? (bad ? null : 'count') : (!bad || (was && was.uncertain) ? 'count' : 'unknown'), was ? was.count : c.lo, c.lo < c.hi ? c.lo : null, c.lo < c.hi ? c.hi : null]);
    const got = JSON.stringify([!!x.uncertain, x.why || null, x.count, x.countLo ?? null, x.countHi ?? null]);
    if (got !== exp) wrong('CERTEZA/NÚMEROS', `${info} ${ym} ${got} ≠ ${exp}`);
    if (x.why === 'unknown' && !bad && open) wrong('(só a conta: why unknown sem nenhuma leitura com a falta certa)', `${info} ${ym}`);
    events.forEach((e, i) => { const g = new Map(); for (const row of table) { const k = row.idx.map((v, j) => (j === i ? '*' : v)).join(','); (g.get(k) || g.set(k, new Set()).get(k)).add(row.res.get(ym) || '-'); }
      const dec = [...g.values()].some((s) => s.size > 1), named = (x.unkCodes || []).includes(e.code);
      if (dec && !named) wrong('DECIDE SEM NOME', `${info} ${ym} ${JSON.stringify(x.unkCodes)} falta ${e.code}@${e.iso}`);
      if (!dec && named) wrong('NOMEADO SEM DECIDIR', `${info} ${ym} ${e.code}@${e.iso}`); });
  }
}
console.log('meses com aviso:', months, JSON.stringify(tally, null, 1)); for (const k in shown) for (const s of shown[k]) console.log(k, '·', s);
