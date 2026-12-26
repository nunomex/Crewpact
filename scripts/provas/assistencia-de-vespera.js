/*
 * A ASSISTÊNCIA EM CASA QUE PASSA A MEIA-NOITE E O SERVIÇO QUE COMEÇA DURANTE ELA (2026-12-26). A lei não olha para a data.
 * Uma assistência em casa que passa a meia-noite, com um serviço em terra a começar durante ela já no dia seguinte (e, às vezes, um voo
 * a seguir), tem de dar o mesmo que a MESMA escala empurrada umas horas para a frente, de modo a caber tudo no mesmo dia — o caso do
 * mesmo dia já estava certo (o serviço é a chamada da assistência: o mesmo bloco; CS FTL.1.225(b)(5), ORO.FTL.105(21)).
 * Compara-se, serviço a serviço, o repouso antes e depois, o mínimo, o "Repouso até" do dia do serviço em terra e os veredictos do mês.
 * Ficam de fora as escalas em que outro par de serviços mudava de "dias diferentes" para "mesmo dia" ao empurrar.
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/assistencia-de-vespera.js 1,2,3,4 500     sementes · escalas por semente
 * Contra o motor de outro commit: ROOT=<cópia do motor> PROJ="$PWD" NODE_PATH="$PWD/node_modules" node scripts/provas/assistencia-de-vespera.js …
 * A 2026-12-26 (sementes 1 a 4, 500 cada): 1703 de 1703 iguais (0 no motor de antes, que dava um repouso negativo).
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T } = require(path.join(process.env.PROJ || process.cwd(), 'scripts/provas/h.js'));
const C = { postFlightMin: 30, isPilot: true, base: 'LIS' };
const SEEDS = (process.argv[2] || '1,2,3').split(',').map(Number), N = Number(process.argv[3] || 500);
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const pad = (n) => String(n).padStart(2, '0'), hm = (m) => `${pad(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${pad((((m % 1440) + 1440) % 1440) % 60)}`;
const isoAt = (m) => { const d = new Date(2026, 6, 10 + Math.floor(m / 1440), 12); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const q = (r, lo, hi, st = 15) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st;
// os serviços em minutos absolutos (dia 0 = 10 de julho) → a escala
const build = (evs, shift) => { const d = {};
  for (const e of evs) { const s = e.s + shift, en = e.e + shift, iso = isoAt(s);
    const svc = e.kind === 'flight' ? { kind: 'flight', report_time: hm(s), block_off: hm(s + 60), block_on: hm(en), sectors: 2, flight_minutes: 60, route: 'LIS-OPO-LIS' }
      : { kind: e.kind, report_time: hm(s), block_on: hm(en), signOff: hm(en), sectors: 0, flight_minutes: 0, route: '' };
    e['svc' + shift] = svc; e['iso' + shift] = iso;
    if (!d[iso]) d[iso] = svc; else d[iso] = { ...d[iso], extra: [...(d[iso].extra || []), svc] }; }
  return d; };
let n = 0, same = 0, skipped = 0; const dif = {}, ex = {};
for (const seed of SEEDS) { const r = rng(seed * 2654435 + 11);
  for (let k = 0; k < N; k++) {
    const D0 = 3 * 1440;                                                    // a assistência começa no dia 3
    const sS = D0 + q(r, 1080, 1410), sE = D0 + 1440 + q(r, 60, 600);        // … entre as 18:00 e as 23:30, e acaba entre a 01:00 e as 10:00 do dia seguinte
    const vS = q(r, D0 + 1440 + 15, sE - 15), vE = vS + q(r, 60, 300);       // o serviço em terra começa durante ela, já depois da meia-noite
    const evs = [{ kind: 'standby_home', s: sS, e: sE }, { kind: r() < 0.6 ? 'office' : 'training', s: vS, e: vE }];
    const gaps = [-45, 0, 30, 120, 300, 585, 600, 615, 705, 720, 735, 840];
    const withF = r() < 0.7; let fS = null;
    if (withF) { fS = vE + gaps[Math.floor(r() * gaps.length)]; evs.push({ kind: 'flight', s: fS, e: fS + q(r, 120, 360) }); }
    if (r() < 0.75) { const pE = sS - q(r, 12 * 60 + 15, 60 * 60); evs.unshift({ kind: r() < 0.8 ? 'flight' : 'office', s: pE - q(r, 180, 420), e: pE }); }   // o que veio antes: a pelo menos 12 h 15 da assistência
    if (r() < 0.6) { const last = Math.max(...evs.map((e) => e.e)); const aS = last + q(r, 8 * 60, 40 * 60); evs.push({ kind: 'flight', s: aS, e: aS + 240, after: true }); }   // e um voo depois de tudo
    const shift = D0 + 1440 + 15 - sS;                                        // a assistência passa a começar às 00:15 do dia seguinte
    // tudo o que estava no dia a seguir à assistência tem de continuar nesse dia; e os outros pares de serviços não podem mudar de "mesmo dia" para "dias diferentes"
    const sameDayPairs = (sh) => evs.map((a, i) => evs.map((b, j) => (i < j && isoAt(a.s + sh) === isoAt(b.s + sh) ? 1 : 0)).join('')).join('|');
    const A = build(evs, 0), B = build(evs, shift);
    const pa = sameDayPairs(0).split(''), pb = sameDayPairs(shift).split('');
    // só pode mudar o par (assistência, serviços do dia seguinte): de dias diferentes para o mesmo dia
    const iSb = evs.findIndex((e) => e.kind === 'standby_home');
    let ok = true; { let c = 0; for (let i = 0; i < evs.length; i++) for (let j = 0; j < evs.length; j++) { const x = isoAt(evs[i].s) === isoAt(evs[j].s), y = isoAt(evs[i].s + shift) === isoAt(evs[j].s + shift); if (i < j && x !== y && !(i === iSb && !x && y)) ok = false; c++; } }
    if (!ok) { skipped++; continue; }
    const view = (D, sh) => { const out = [];
      for (const e of evs) { const svc = e['svc' + sh]; const ra = T.restAround(D, (z, i) => i === e['iso' + sh] && z.kind === svc.kind && z.report_time === svc.report_time, C); if (!ra) { out.push('null'); continue; }
        const f = (v) => (v ? [v.status, v.kind || '', v.actualMin, v.requiredMin, v.requiredHiMin ?? '', v.place || ''].join('|') : '-');
        const nd = ra.need ? [ra.need.requiredMin, ra.need.requiredLoMin ?? '', ra.need.requiredHiMin ?? '', ra.need.uncertain ? 'u' : '', ra.need.why || ''].join('|') : '-';
        out.push(`${e.kind} ${f(ra.before)} / ${f(ra.after)} / ${nd}`); }
      { const gv = evs.find((e) => e.kind === 'office' || e.kind === 'training'), u = T.restUntilAfter(D, gv['iso' + sh], C); out.push('até ' + (u ? [u.untilMs - sh * 60000, u.requiredMin, u.untilLoMs != null ? u.untilLoMs - sh * 60000 : '', u.untilHiMs != null ? u.untilHiMs - sh * 60000 : ''].join('|') : '-')); }
      out.push('V ' + T.restVerdicts(D, C).map((v) => [v.status, v.kind || '', v.actualMin, v.requiredMin].join('|')).join(' ; '));
      return out; };
    const va = view(A, 0), vb = view(B, shift);
    n++;
    if (va.join('\n') === vb.join('\n')) { same++; continue; }
    const where = va.map((l, i) => (l !== vb[i] ? l.split(' ')[0] : null)).filter(Boolean).join(',');
    dif[where] = (dif[where] || 0) + 1; if (!ex[where]) ex[where] = { a: va.filter((l, i) => l !== vb[i]).slice(0, 3), b: vb.filter((l, i) => l !== va[i]).slice(0, 3), d: JSON.stringify(A).slice(0, 800) };
  } }
console.log(`C · de um dia para o outro = no mesmo dia: ${n} escalas, ${same} iguais, ${n - same} diferentes (${skipped} postas de parte: outro par mudava de dia)`);
for (const [w, c] of Object.entries(dif).sort((x, y) => y[1] - x[1])) { console.log(String(c).padStart(5), w); const e = ex[w]; for (let i = 0; i < e.a.length; i++) console.log('      dois dias ', e.a[i].slice(0, 200), '\n      mesmo dia ', e.b[i].slice(0, 200)); console.log('      ', e.d); }
