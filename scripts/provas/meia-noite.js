// A MEIA-NOITE NÃO MUDA O REPOUSO (2026-12-27; golden ftl-golden "depois da meia-noite: …"). A lei não fala do dia civil: a mesma escala, deslocada
// de 3 em 3 horas, tem de dar o mesmo repouso e o mesmo mínimo antes de cada voo. Voos Lisboa–Funchal–Lisboa (sem fuso) e, depois de cada um,
// nenhum, um ou dois serviços em terra sem rota, cada um a menos de 3 h do anterior: são o mesmo período de serviço (ORO.FTL.105(11); as 3 h
// da CS FTL.1.220(a) são a convenção da app). Entre um período e o voo seguinte há 12 h ou mais.
// Ficam de fora, de propósito:
//   · os intervalos de 3 h até ao repouso mínimo antes de um serviço em terra: no mesmo dia a app junta-os (a regra dos blocos), de um dia para o
//     outro é tempo livre (EASA, FAQ 47610) — é uma convenção, dita em docs/decisoes.md;
//   · o veredicto do repouso reduzido (só com `veredicto`): o máximo do PSV a seguir depende da hora a que ele começa.
// Uso (raiz do projeto): node scripts/provas/meia-noite.js [sementes] [escalas por semente] [exemplos] [veredicto]
process.env.TZ = 'Europe/Lisbon';
const { today: T } = require('./h.js');
const SEEDS = String(process.argv[2] || '1,2,3').split(',').map(Number), N = +(process.argv[3] || 200), SHOW = +(process.argv[4] || 3), EST = process.argv[5] === 'veredicto';
const C = { postFlightMin: 30, isPilot: true, base: 'LIS' };
const p2 = (n) => String(n).padStart(2, '0'), hm = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${p2(Math.floor(x / 60))}:${p2(x % 60)}`; };
const isoOf = (t) => { const d = new Date(2026, 6, 5 + Math.floor(t / 1440), 12); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const V = (rep, end) => { const off = rep + 60, on = end - 30, mid = Math.round((off + on) / 2 / 5) * 5; return { kind: 'flight', report_time: hm(rep), block_off: hm(off), block_on: hm(on), sectors: 2, flight_minutes: 120, route: 'LIS-FNC-LIS', legs: [{ dep: 'LIS', arr: 'FNC', off: hm(off), on: hm(mid - 20) }, { dep: 'FNC', arr: 'LIS', off: hm(mid + 20), on: hm(on) }] }; };
const G = (kind, rep, end) => ({ kind, report_time: hm(rep), block_on: hm(end), signOff: hm(end), sectors: 0, flight_minutes: 0, route: '' });
const build = (items) => { const o = {}; for (const [t, d] of items) { const k = isoOf(t); o[k] = o[k] ? { ...o[k], extra: [...(o[k].extra || []), d] } : { ...d }; } return o; };
let cmp = 0, dif = 0, shown = 0, scales = 0;
for (const seed of SEEDS) {
  let s = seed * 7919 + 13; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const q = (lo, hi, st = 5) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st, pick = (xs) => xs[Math.floor(r() * xs.length)];
  for (let k = 0; k < N; k++) { scales++;
    const ev = []; let t = 2880 + q(0, 1435);
    for (let i = 0; i < 4; i++) {
      const len = q(240, 560); ev.push({ t, len, k: 'flight' }); t += len;
      for (let j = pick([0, 1, 1, 2]); j > 0; j--) { const g = q(0, 175), l = q(30, 300); ev.push({ t: t + g, len: l, k: pick(['office', 'training', 'positioning']) }); t += g + l; }
      t += q(720, 1500);
    }
    const ans = (sh) => { const items = ev.map((e) => [e.t + sh, e.k === 'flight' ? V(e.t + sh, e.t + sh + e.len) : G(e.k, e.t + sh, e.t + sh + e.len)]), D = build(items);
      return items.map(([a, d], i) => { if (d.kind !== 'flight' || !i) return null; const x = T.restAround(D, (sv, day) => day === isoOf(a) && sv.kind === 'flight' && sv.report_time === d.report_time, C).before; return x ? [EST ? x.status : '', x.actualMin, x.requiredMin, x.requiredHiMin || ''].join('/') : 'sem par'; }); };
    const base = ans(0);
    for (const H of [3, 6, 9, 12, 15, 18, 21]) { const o = ans(H * 60);
      ev.forEach((e, i) => { if (base[i] == null) return; cmp++; if (o[i] === base[i]) return; dif++;
        if (shown++ < SHOW) console.log(`  #${seed}/${k} +${H} h: ${base[i]} → ${o[i]} | ${ev.slice(Math.max(0, i - 3), i + 1).map((x) => `${x.k.slice(0, 3)} ${isoOf(x.t + H * 60).slice(8)} ${hm(x.t + H * 60)}–${hm(x.t + x.len + H * 60)}`).join(' · ')}`); }); }
  }
}
console.log(`meia-noite: ${scales} escalas, ${cmp} comparações, ${dif} diferentes`);
process.exit(dif ? 1 : 0);
