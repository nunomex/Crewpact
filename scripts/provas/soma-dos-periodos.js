// A SOMA DAS HORAS DE SERVIÇO, MINUTO A MINUTO (2026-12-27; golden ftl-golden "soma: …"). O ORO.FTL.210(a) soma períodos de serviço, e um período só
// acaba quando o tripulante fica "free of all duties" (ORO.FTL.105(11)). Aqui a conta faz-se de outra maneira, sem usar nada do motor: pinta-se uma
// linha do tempo ao minuto, tapam-se os intervalos de menos de 3 h (a CONVENÇÃO da app) e contam-se os minutos pintados em cada dia local; a
// assistência em casa conta 25 % só fora deles, até à apresentação de um voo chamado durante ela (CS FTL.1.225(b)(3) e (b)(5)). Compara-se com o que o
// registo guarda (`reconcileDayLog`): o total, cada dia local, e a mesma escala com os serviços de cada dia escritos por outra ordem.
// No fim, a mesma pergunta às duas contas da app: o repouso mede-se pelo serviço que veio antes (ORO.FTL.235(a)(1) e (b)), e com esse período acima de
// 12 h o mínimo do repouso É a duração dele — tem de ser a que os limites somam.
// E os CÓDIGOS POR CONHECER: um serviço de cada escala passa a código. O certo tem de ser a escala sem ele; o possível, o que o motor dá com ele lido
// como um voo, um posicionamento, um escritório ou uma formação — nunca menos (a app dizia "dentro" sem saber) nem mais do que a maior das leituras.
// Ficam de fora, de propósito: os intervalos de 3 h até ao repouso mínimo ao lado de um voo (no mesmo dia a app conta-os, de um dia para o outro
// não: docs/decisoes.md) — com um voo por perto, ou há menos de 3 h ou há 16 h ou mais; e a assistência que vai para lá do fim do voo chamado dela.
// Uso (raiz do projeto): node scripts/provas/soma-dos-periodos.js [sementes] [escalas por semente] [exemplos]
process.env.TZ = 'Europe/Lisbon';
const { ftl, today: T } = require('./h.js');
const SEEDS = String(process.argv[2] || '1,2,3').split(',').map(Number), N = +(process.argv[3] || 400), SHOW = +(process.argv[4] || 3);
const O = { postFlightMin: 30, isPilot: true, base: 'LIS' }, D0 = 3 * 1440, LEN = 24 * 1440, FREE = 180;
const p2 = (n) => String(n).padStart(2, '0'), hm = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${p2(Math.floor(x / 60))}:${p2(x % 60)}`; }, dur = (m) => `${m < 0 ? '-' : ''}${Math.floor(Math.abs(m) / 60)}:${p2(Math.abs(m) % 60)}`;
const isoOf = (t) => { const d = new Date(2026, 6, 1 + Math.floor(t / 1440), 12); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const svc = ({ k, t, len }) => (k === 'flight'
  ? { kind: k, report_time: hm(t), block_off: hm(t + 60), block_on: hm(t + len - 30), sectors: 2, flight_minutes: Math.max(30, len - 150), route: 'LIS-FNC-LIS' }
  : { kind: k === 'lodge' ? 'standby_airport' : k, ...(k === 'lodge' ? { accommodation: true } : {}), report_time: hm(t), block_on: hm(t + len), signOff: hm(t + len), sectors: 0, flight_minutes: 0, route: '' });
const build = (ev, flip) => { const by = {}; for (const e of ev) (by[isoOf(e.t)] = by[isoOf(e.t)] || []).push(svc(e)); return Object.fromEntries(Object.entries(by).map(([k, l]) => { const x = flip ? [...l].reverse() : l; return [k, x.length > 1 ? { ...x[0], extra: x.slice(1) } : x[0]]; })); };
// A conta ao minuto: { total, dias, casa } — `casa` = quantas assistências em casa (cada uma arredonda uma vez).
const paint = (ev) => {
  const full = new Uint8Array(LEN), day = {};
  const called = (e) => { const f = ev.filter((x) => x.k === 'flight' && x.t >= e.t && x.t < e.t + e.len); return f.length ? Math.min(...f.map((x) => x.t)) : e.t + e.len; };
  for (const e of ev) if (e.k !== 'standby_home') full.fill(1, e.t, e.k === 'lodge' ? called(e) : e.t + e.len);
  for (let i = 0, last = -1; i < LEN; i++) if (full[i]) { if (last >= 0 && i - last - 1 > 0 && i - last - 1 < FREE) full.fill(1, last, i); last = i; }
  for (let i = 0; i < LEN; i++) if (full[i]) day[isoOf(i)] = (day[isoOf(i)] || 0) + 1;
  const home = ev.filter((e) => e.k === 'standby_home');
  for (const e of home) for (let i = e.t; i < called(e); i++) if (!full[i]) day[isoOf(i)] = (day[isoOf(i)] || 0) + 0.25;
  return { total: Object.values(day).reduce((s, x) => s + x, 0), day, home: home.length };
};
const nextDay = (iso, n) => { const [y, m, d] = iso.split('-').map(Number), t = new Date(y, m - 1, d + n, 12); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };
let codes = 0, badLow = 0, badHigh = 0, badSure = 0;
let scales = 0, bad = 0, badDay = 0, badOrd = 0, shown = 0, close = 0;
for (const seed of SEEDS) {
  let s = seed * 7919 + 13; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const q = (lo, hi, st = 5) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st, pick = (xs) => xs[Math.floor(r() * xs.length)];
  for (let n = 0; n < N; n++) { scales++;
    const ev = []; let t = D0 + q(0, 1435);
    // Grupos de 1 a 4 serviços: com um voo, os de terra a menos de 3 h ou por cima dele; sem voo, com qualquer intervalo.
    for (let g = 0; g < 6; g++) {
      const air = r() < 0.65; let end = t;
      const put = (k, a, len) => { ev.push({ k, t: a, len }); end = Math.max(end, a + len); };
      put(air ? pick(['flight', 'flight', 'flight', 'standby_airport']) : pick(['office', 'training', 'positioning', 'lodge', 'standby_home']), t, q(180, 600));
      for (let j = pick([0, 1, 1, 2, 3]); j > 0; j--) {
        const k = pick(['office', 'training', 'positioning', 'lodge', 'standby_home', ...(air ? ['flight'] : [])]), last = ev[ev.length - 1];
        const over = r() < 0.3 && k !== 'flight' && k !== 'lodge' && last.k !== 'lodge' && last.k !== 'standby_home' && k !== 'standby_home';
        if (over) { const a = q(last.t + 5, last.t + last.len - 5); put(k, a, q(30, 400)); } else { const a = end + (air ? q(0, 175) : q(0, 420)); put(k, a, q(30, 360)); }
      }
      t = end + q(960, 1800);
    }
    if (ev.some((e, i) => ev.some((x, j) => j > i && ((e.k === 'standby_home' && x.k === 'standby_home') || (e.k === 'lodge' && x.k === 'lodge')) && Math.abs(x.t - e.t) < 1440))) { scales--; continue; }   // (duas assistências iguais juntam-se numa série)
    // (Uma assistência em casa pelo meio pode afastar dois serviços para lá das 3 h: com um voo por perto é o caso que fica de fora.)
    const core = ev.filter((e) => e.k !== 'standby_home').sort((a, b) => a.t - b.t); let far = false, till = null, air0 = false;
    for (const e of core) { const fl = e.k === 'flight' || e.k === 'standby_airport', g = till == null ? 0 : e.t - till; if (g >= 900) air0 = false; else if (g >= FREE && (fl || air0)) far = true; air0 = air0 || fl; till = Math.max(till || 0, e.t + e.len); }
    if (far) { scales--; continue; }
    const want = paint(ev), log = ftl.reconcileDayLog(build(ev), {}, O), rev = ftl.reconcileDayLog(build(ev, true), {}, O);
    const tot = (l) => Object.values(l).reduce((a, e) => a + (e.servicoMin || 0), 0), dayOf = (l, iso) => { const e = l[iso] || {}, p = l[nextDay(iso, -1)] || {}; return (e.servicoMin || 0) - (e.servicoNextMin || 0) + (p.servicoNextMin || 0); };
    const say = (w, a, b) => { if (shown++ < SHOW) console.log(`  #${seed}/${n} ${w}: a app ${dur(a)}, ao minuto ${dur(Math.round(b))} | ${ev.map((e) => `${e.k.slice(0, 11)} ${isoOf(e.t).slice(8)} ${hm(e.t)}–${hm(e.t + e.len)}`).join(' · ')}`); };
    if (ev.some((e, i) => i && e.t - ev[i - 1].t - ev[i - 1].len < FREE)) close++;
    if (Math.abs(tot(log) - want.total) > want.home) { bad++; say('total', tot(log), want.total); }
    else { const k = Object.keys(want.day).find((iso) => Math.abs(dayOf(log, iso) - want.day[iso]) > want.home); if (k) { badDay++; say(`dia ${k.slice(8)}`, dayOf(log, k), want.day[k]); } }
    // Um serviço (sem ser assistência) passa a código.
    const ix = ev.map((e, i) => i).filter((i) => ['office', 'training', 'positioning', 'flight'].includes(ev[i].k));
    if (ix.length && r() < 0.5) {
      const i = pick(ix), e = ev[i], rest = ev.filter((_, j) => j !== i), iso = isoOf(e.t), base = ftl.reconcileDayLog(build(rest), {}, O);
      const u = ftl.reconcileDayLog(build(rest), {}, { ...O, unknown: { [iso]: [{ code: 'XYZ', title: 'XYZ', start: hm(e.t), end: hm(e.t + e.len) }] } }), top = (l) => Object.values(l).reduce((a, x) => a + (typeof x.servicoMaxMin === 'number' ? x.servicoMaxMin : x.servicoMin || 0), 0);
      const as = (k) => { const d = build(rest), x = { kind: k, report_time: hm(e.t), block_on: hm(e.t + e.len), signOff: hm(e.t + e.len), sectors: 0, flight_minutes: 0, route: '' }, c = d[iso]; d[iso] = c ? { ...c, extra: [...(c.extra || []), x] } : x; return top(ftl.reconcileDayLog(d, {}, O)); };
      const hi = Math.max(...['flight', 'positioning', 'office', 'training'].map(as)), got = top(u), tol = 2 + want.home;
      codes++;
      if (tot(u) !== tot(base)) { badSure++; say('código: o certo', tot(u), tot(base)); }
      if (got < hi - tol) { badLow++; say(`código ${e.k} ${iso.slice(8)} ${hm(e.t)}: possível a menos`, got, hi); }
      if (got > hi + tol) { badHigh++; say(`código ${e.k} ${iso.slice(8)} ${hm(e.t)}: possível a mais`, got, hi); }
    }
    if (Object.keys({ ...log, ...rev }).some((k) => (log[k] || {}).servicoMin !== (rev[k] || {}).servicoMin || (log[k] || {}).servicoNextMin !== (rev[k] || {}).servicoNextMin || (log[k] || {}).servicoMaxMin !== (rev[k] || {}).servicoMaxMin)) { badOrd++; say('ordem', tot(log), tot(rev)); }
  }
}
// Um voo com 1 a 3 serviços em terra colados (ou por cima) e, 16 h ou mais depois, outro voo: o repouso e a soma contam o mesmo período?
let pairs = 0, badRest = 0;
for (const seed of SEEDS) {
  let s = seed * 6007 + 7; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const q = (lo, hi, st = 5) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st, pick = (xs) => xs[Math.floor(r() * xs.length)];
  for (let n = 0; n < N; n++) {
    const t0 = D0 + q(0, 1435), ev = []; let end = t0;
    const put = (k, a, len) => { ev.push({ k, t: a, len }); end = Math.max(end, a + len); };
    put('flight', t0, q(300, 660));
    for (let j = pick([1, 1, 2, 3]); j > 0; j--) { const k = pick(['office', 'training', 'positioning', 'lodge']), over = r() < 0.3 && k !== 'lodge' && ev[ev.length - 1].k !== 'lodge'; put(k, over ? q(t0 + 60, end - 5) : end + q(0, 175), q(30, 240)); }
    if (end - t0 > 1380 || ev.filter((e) => e.k === 'lodge').length > 1) continue;
    const nf = { k: 'flight', t: end + q(960, 1700), len: 240 }, d = build([...ev, nf]), log = ftl.reconcileDayLog(d, {}, O);
    const sum = Object.values(log).reduce((a, e) => a + e.servicoMin, 0) - nf.len, x = T.restAround(d, (sv, iso) => iso === isoOf(nf.t) && sv.kind === 'flight' && sv.report_time === hm(nf.t), O);
    pairs++;
    if (sum === end - t0 && x && x.before && x.before.requiredMin === Math.max(720, sum)) continue;
    badRest++; if (shown++ < SHOW) console.log(`  #${seed}/${n} período ${dur(end - t0)}: soma ${dur(sum)}, repouso mínimo ${x && x.before ? dur(x.before.requiredMin) : '—'} | ${ev.map((e) => `${e.k.slice(0, 11)} ${isoOf(e.t).slice(8)} ${hm(e.t)}–${hm(e.t + e.len)}`).join(' · ')}`);
  }
}
console.log(`soma-dos-periodos: ${scales} escalas (${close} com serviços colados ou por cima), total errado em ${bad}, um dia errado em ${badDay}, a ordem muda ${badOrd}; ${pairs} períodos medidos também pelo repouso, ${badRest} diferentes`);
console.log(`  ${codes} escalas com um código por conhecer: o certo muda em ${badSure}; o possível fica abaixo da maior leitura em ${badLow} e acima em ${badHigh}`);
process.exit(bad + badDay + badOrd + badRest + badSure + badLow ? 1 : 0);
