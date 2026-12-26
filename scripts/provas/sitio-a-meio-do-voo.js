/*
 * O SÍTIO DE UM SERVIÇO EM TERRA QUE COMEÇA A MEIO DE UM VOO (2026-12-26).
 * Um serviço em terra sem rota (escritório, formação, assistência) está onde a última chegada deixou o tripulante. Se começa com um voo
 * ainda a meio, conta a chegada DESSE voo (data/today.js, "o sítio"; ftl/index.js, groundPlaceBefore). Três comparações, da app com ela própria:
 *   1. a começar A MEIO do voo = a começar AOS CALÇOS (a regra dos calços já estava no golden): o repouso antes do voo seguinte (veredicto,
 *      sítio, mínimo, repouso real), o "Repouso até" do dia, o intervalo do motor do dia e os veredictos do mês. Tem de dar quase tudo
 *      igual: as poucas diferenças são de uma assistência em casa, cuja DURAÇÃO muda quando se lhe mexe no início (não é o sítio);
 *   2. a começar à MESMA hora do voo (um escritório ou uma formação): também tem de dar igual — o período de serviço acaba com o que
 *      acaba mais tarde, venha por que ordem vier na escala (data/today.js, "DOIS SERVIÇOS A COMEÇAR À MESMA HORA"). Uma ASSISTÊNCIA à
 *      mesma hora do voo não se compara: tem regras próprias (o voo é a chamada dela, e a assistência acaba aí);
 *   3. INTEIRO dentro do voo = sem ele: o sítio depois do dia é o do voo. Tem de dar 0 diferenças.
 * Com um voo sem hora de apresentação compara-se só o veredicto e o sítio (o bloco começa no serviço em terra, e mexer-lhe no início muda
 * o repouso de ANTES do dia). Voos que passam a meia-noite ficam de fora (os calços caem no dia seguinte: outra escala).
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/sitio-a-meio-do-voo.js 1,2,3,4 500        sementes · escalas por semente
 * Contra o motor de outro commit: ROOT=<cópia do motor> PROJ="$PWD" NODE_PATH="$PWD/node_modules" node scripts/provas/sitio-a-meio-do-voo.js …
 * A 2026-12-26 (sementes 1 a 4, 500 cada): 1875 de 1878 iguais na 1.ª (638 no motor de antes), 59 de 59 na 2.ª (0 no de antes) e 1812
 * de 1812 na 3.ª (825 no de antes).
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ftl } = require(path.join(process.env.PROJ || process.cwd(), 'scripts/provas/h.js'));
const C = { postFlightMin: 30, isPilot: true, base: 'LIS' };
const SEEDS = (process.argv[2] || '1,2,3').split(',').map(Number), N = Number(process.argv[3] || 500);
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const pad = (n) => String(n).padStart(2, '0'), hm = (m) => `${pad(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${pad((((m % 1440) + 1440) % 1440) % 60)}`;
const iso = (i) => `2026-07-${pad(10 + i)}`;
const q = (r, lo, hi, st = 15) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st;
const AP = ['OPO', 'FNC', 'MAD'];
let n = 0, same = 0, contained = 0, cSame = 0, tie = 0, tieSame = 0; const dif = [], cDif = [], tDif = [];
for (const seed of SEEDS) { const r = rng(seed * 31337 + 5);
  for (let k = 0; k < N; k++) {
    const other = AP[Math.floor(r() * 3)], home = r() < 0.5;                 // o voo do dia: de regresso à base, ou a sair dela
    const from = home ? other : 'LIS', to = home ? 'LIS' : other;
    const d = {};
    if (r() < 0.7) d[iso(0)] = { kind: 'flight', report_time: '08:00', block_off: '09:00', block_on: '11:00', sectors: 1, flight_minutes: 60, route: home ? `LIS-${other}` : (r() < 0.5 ? `${other}-LIS` : 'LIS-OPO-LIS') };   // onde estava antes (ou nada)
    const s = q(r, 300, 1080), arr = s + q(r, 120, 420), noRep = r() < 0.15;
    const fl = { kind: 'flight', report_time: noRep ? null : hm(s), block_off: hm(s + 60), block_on: hm(arr), sectors: 1, flight_minutes: 60, route: `${from}-${to}` };
    const gKind = ['office', 'training', 'standby_airport', 'standby_home'][Math.floor(r() * 4)];
    const mid = q(r, noRep ? s + 60 : s, arr - 15), end = arr + 30 + q(r, 0, 240);                      // começa a meio do voo; acaba depois do fim do voo
    const g = (a, b = end) => ({ kind: gKind, report_time: hm(a), block_on: hm(b), signOff: hm(b), sectors: 0, flight_minutes: 0, route: '' });
    const later = r() < 0.4 && end + 600 < 1425 ? { kind: 'flight', report_time: hm(end + q(r, 540, Math.min(780, 1425 - end))), block_off: '23:40', block_on: '23:55', sectors: 1, flight_minutes: 15, route: `${to}-${to === 'LIS' ? 'OPO' : 'LIS'}` } : null;
    const nextRep = q(r, 240, 1200), next = { kind: 'flight', report_time: hm(nextRep), block_off: hm(nextRep + 60), block_on: hm(nextRep + 180), sectors: 1, flight_minutes: 60, route: later ? `${to === 'LIS' ? 'OPO' : 'LIS'}-FNC` : `${to}-${to === 'LIS' ? 'FNC' : 'LIS'}` };
    const mk = (gs) => ({ ...d, [iso(2)]: { ...fl, extra: [gs, ...(later ? [later] : [])].filter(Boolean) }, [iso(3 + Math.floor(r() * 0))]: undefined, [iso(4)]: next });
    const clean = (x) => { const o = {}; for (const key of Object.keys(x)) if (x[key]) o[key] = x[key]; return o; };
    const view = (D) => {
      const b = T.restAround(D, (z, i) => i === iso(4), C).before, u = T.restUntilAfter(D, iso(2), C);
      const list = [D[iso(2)], ...D[iso(2)].extra], df = ftl.dayFtlFromDuties(list, { base: 'LIS', postFlightMin: 30, isPilot: true, date: iso(2), duties: D });
      const bt = df && df.between && later ? df.between[df.between.length - 1] : null;
      const rv = T.restVerdicts(D, C).filter((v) => v.prevIso === iso(2)).map((v) => [v.prevIso, v.nextIso, v.status, v.kind || '', v.requiredMin, v.actualMin].join('|'));
      return JSON.stringify([b && [b.status, b.kind || '', b.place, b.requiredMin, b.actualMin], u && [u.untilMs, u.requiredMin, u.untilLoMs || null, u.untilHiMs || null], bt && [bt.kind, bt.gapMin, bt.requiredMin, bt.place], rv]);
    };
    const A = clean(mk(g(mid))), B = clean(mk(g(arr)));
    if (arr >= 1440) continue;
    const pOnly = (D) => { const b = T.restAround(D, (z, i) => i === iso(4), C).before; return JSON.stringify(b && [b.status, b.place]); };
    const va = noRep ? pOnly(A) : view(A), vb = noRep ? pOnly(B) : view(B);
    if (!noRep && mid === s && gKind.startsWith('standby')) continue;
    if (!noRep && mid === s) { tie++; if (va === vb) tieSame++; else if (tDif.length < 2) tDif.push({ a: va, b: vb, d: JSON.stringify(A).slice(0, 700) }); }
    else { n++; if (va === vb) same++; else if (dif.length < 4) dif.push({ a: va, b: vb, d: JSON.stringify(A).slice(0, 700) }); }
    // O serviço em terra INTEIRO dentro do voo: o sítio depois do dia é o do voo, com ou sem ele.
    const inEnd = q(r, mid + 15, Math.max(mid + 15, arr)); const Cn = clean(mk(g(mid, Math.min(inEnd, arr)))), Dn = clean(mk(null));
    const pl = (D) => { const b = T.restAround(D, (z, i) => i === iso(4), C).before; return b ? b.place : null; };
    if (!later) { contained++; if (pl(Cn) === pl(Dn)) cSame++; else if (cDif.length < 3) cDif.push({ com: pl(Cn), sem: pl(Dn), d: JSON.stringify(Cn).slice(0, 600) }); }
  } }
console.log(`B · a meio do voo = aos calços: ${n} escalas, ${same} iguais, ${n - same} diferentes`);
for (const x of dif) console.log('   a meio  ', x.a.slice(0, 260), '\n   calços  ', x.b.slice(0, 260), '\n   ', x.d);
console.log(`B · a começar à MESMA hora do voo = aos calços: ${tie} escalas, ${tieSame} iguais, ${tie - tieSame} diferentes`);
for (const x of tDif) console.log('   mesma h ', x.a.slice(0, 260), '\n   calços  ', x.b.slice(0, 260), '\n   ', x.d);
console.log(`B · inteiro dentro do voo = sem ele (o sítio): ${contained} escalas, ${cSame} iguais, ${contained - cSame} diferentes`);
for (const x of cDif) console.log('   ', JSON.stringify(x).slice(0, 700));
