/*
 * UM SERVIÇO EM TERRA INTEIRO DENTRO DE OUTRO SERVIÇO NÃO MUDA NADA (2026-12-26).
 * O período de serviço só acaba quando o tripulante fica "free of all duties, including post-flight duty" (ORO.FTL.105(11)): um escritório,
 * uma formação ou uma assistência sem rota que começa e acaba DENTRO de outro serviço não o encurta, não o divide e não leva o tripulante a
 * lado nenhum. A escala tem de dar o mesmo que SEM esse serviço (data/today.js, buildLine, "inteiro dentro de outro serviço"; no motor do
 * dia, ftl/index.js, `withoutInside`, só o escritório e a formação).
 *
 * Aqui a regra está escrita outra vez, por fora do motor (`contained`), e compara-se a app com ela própria:
 *   1. o repouso — os veredictos do mês, o repouso antes e depois de cada serviço que fica, e o "Repouso até" de cada dia;
 *   2. o motor do dia — o registo de cada dia com e sem os escritórios e as formações que cabem dentro de outro serviço desse dia.
 * Tem de dar 0 diferenças nas duas. As exceções do motor estão cá: não dentro de uma assistência em casa (a apresentação acaba-a, CS
 * FTL.1.225(b)(5)), nem um PSV (a assistência no aeroporto sem alojamento) dentro de um serviço que não o é. No gerador não há duas
 * assistências do mesmo tipo a tocar-se (seriam uma série, ftl/standbySeries.js) nem dois serviços em terra com as mesmas horas.
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/dentro-de-outro.js 1,2,3 600            sementes · escalas por semente (um 3.º argumento = quantos exemplos)
 * Contra o motor de outro commit: ROOT=<cópia do motor> PROJ="$PWD" NODE_PATH="$PWD/node_modules" node scripts/provas/dentro-de-outro.js …
 * A 2026-12-26 (sementes 1 a 3, 600 cada): 0 diferenças nas duas; no motor de antes, centenas.
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ftl } = require(path.join(process.env.PROJ || process.cwd(), 'scripts/provas/h.js'));
const C = { postFlightMin: 30, isPilot: true, base: 'LIS' };
const SEEDS = (process.argv[2] || '1,2,3').split(',').map(Number), N = Number(process.argv[3] || 600), SHOW = Number(process.argv[4] || 3);
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const pad = (n) => String(n).padStart(2, '0'), hm = (m) => `${pad(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${pad((((m % 1440) + 1440) % 1440) % 60)}`;
const iso = (i) => { const d = new Date(2026, 6, 1 + i, 12); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const q = (r, lo, hi, st = 15) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st;
const G = (kind, s, e, x = {}) => ({ kind, report_time: hm(s), block_on: hm(e), signOff: hm(e), sectors: 0, flight_minutes: 0, route: '', ...x });
const isFdp = (s) => (s.kind || 'flight') === 'flight' || (s.kind === 'standby_airport' && !s.accommodation);
const ground = (s) => ['office', 'training', 'standby_home', 'standby_airport'].includes(s.kind) && !s.route;
// A regra, por fora do motor: `v` cabe inteiro em `x` (em minutos absolutos; o fim de um voo leva o pós-voo).
// (2.ª revisão independente.) Dentro de uma assistência NO AEROPORTO só até ao voo atribuído durante ela: a assistência acaba quando
// esse voo se apresenta (CS FTL.1.225(a)(2); EASA, FAQ 47630), e o que vem depois já não está "dentro" dela.
const cutOf = (x, all) => (x.svc.kind !== 'standby_airport' ? x.e : all.reduce((c, f) => ((f.svc.kind || 'flight') === 'flight' && f.s >= x.s && f.s < c ? f.s : c), x.e));
const contained = (v, x, all) => v !== x && ground(v.svc) && x.svc.kind !== 'standby_home' && !(isFdp(v.svc) && !isFdp(x.svc)) && x.s <= v.s && v.e <= cutOf(x, all);
const mini = (d) => Object.keys(d).sort().map((k) => k.slice(8) + '{' + [d[k], ...(d[k].extra || [])].map((s) => `${s.kind}${s.accommodation ? '*' : ''} ${s.report_time}-${s.signOff || s.block_on}${s.route ? ' ' + s.route : ''}`).join('; ') + '}').join(' ');
const roster = (evs) => { const d = {}; for (const e of evs) { const k = iso(Math.floor(e.s / 1440)); d[k] = d[k] ? { ...d[k], extra: [...(d[k].extra || []), e.svc] } : e.svc; } return d; };
const noTs = (r) => JSON.stringify(r, (k, x) => (k === 'ts' ? undefined : x));
let n = 0, withIn = 0, restDif = 0, dayN = 0, dayDif = 0, skipped = 0; const ex = [], dex = [];
for (const seed of SEEDS) { const r = rng(seed * 7919 + 3);
  for (let k = 0; k < N; k++) {
    const evs = []; let where = 'LIS'; const days = 4 + Math.floor(r() * 3);
    let lastSb = { standby_home: -1e9, standby_airport: -1e9 };
    for (let i = 0; i < days; i++) {
      if (r() < 0.8) {   // o serviço com sítio do dia: um voo (às vezes passa a meia-noite) ou um posicionamento
        const s = i * 1440 + q(r, 240, 1380), e = s + q(r, 120, 780), to = where === 'LIS' ? ['OPO', 'MAD', 'FNC'][Math.floor(r() * 3)] : 'LIS';
        const rt = r() < 0.15 ? `${where}-${to}-${where}` : `${where}-${to}`; if (rt.split('-').length === 2) where = to;
        if (r() < 0.85) evs.push({ s, e: e + 30, svc: { kind: 'flight', report_time: hm(s), block_off: hm(s + 60), block_on: hm(e), sectors: rt.split('-').length - 1, flight_minutes: 60, route: rt } });
        else evs.push({ s, e, svc: G('positioning', s, e, { route: rt, sectors: 1 }) });
      } else if (r() < 0.5) { const s = i * 1440 + q(r, 300, 900), e = s + q(r, 240, 660); evs.push({ s, e, svc: G(r() < 0.5 ? 'office' : 'training', s, e) }); }   // … ou um serviço em terra comprido
      const ng = Math.floor(r() * 2.4);
      for (let g = 0; g < ng; g++) {   // serviços em terra postos ao acaso: muitos caem dentro do serviço do dia (ou do da véspera)
        const L = evs.length && r() < 0.7 ? evs[Math.floor(r() * evs.length)] : null;
        const kind = ['office', 'training', 'office', 'standby_home', 'standby_airport'][Math.floor(r() * 5)];
        const s = L ? q(r, L.s - 60, L.e) : i * 1440 + q(r, 0, 1425), e = s + q(r, 30, L ? Math.max(30, Math.min(480, L.e - s + 90)) : 420);
        if (kind.startsWith('standby')) { if (s < lastSb[kind] + 60) continue; lastSb[kind] = Math.max(lastSb[kind], e); }
        evs.push({ s, e, svc: G(kind, s, e, kind === 'standby_airport' && r() < 0.5 ? { accommodation: true } : {}) });
      }
    }
    if (evs.some((a) => a.s < 0)) { skipped++; continue; }
    // (fora do gerador: duas assistências do mesmo tipo a tocar-se, e dois serviços em terra com as mesmas horas)
    const sbs = evs.filter((a) => a.svc.kind.startsWith('standby'));
    if (sbs.some((a) => sbs.some((b) => a !== b && a.svc.kind === b.svc.kind && a.s <= b.e + 60 && b.s <= a.e + 60))
      || evs.some((a) => evs.some((b) => a !== b && ground(a.svc) && ground(b.svc) && a.s === b.s && a.e === b.e))) { skipped++; continue; }
    const inside = evs.filter((v) => evs.some((x) => contained(v, x, evs)));
    n++;
    const A = roster(evs), keep = evs.filter((v) => !inside.includes(v)), B = roster(keep);
    if (inside.length) {
      withIn++;
      const f = (v) => (v ? [v.status, v.kind || '', v.actualMin, v.requiredMin, v.requiredHiMin ?? '', v.place || ''].join('|') : '-');
      const view = (D) => {
        const out = ['V ' + T.restVerdicts(D, C).map((v) => [v.prevIso, v.nextIso, v.status, v.kind || '', v.actualMin, v.requiredMin].join('|')).join(' ; ')];
        // (procura-se pelo dia, o tipo e as horas: o 1.º serviço de um dia é copiado quando ganha um `extra`)
        for (const e of keep) { const day = iso(Math.floor(e.s / 1440)); const ra = T.restAround(D, (z, i) => i === day && z.kind === e.svc.kind && z.report_time === e.svc.report_time && z.block_on === e.svc.block_on, C); out.push(`${e.svc.kind} ${e.svc.report_time} ` + (ra ? `${f(ra.before)} / ${f(ra.after)} / ${ra.need ? [ra.need.requiredMin, ra.need.requiredLoMin ?? '', ra.need.requiredHiMin ?? '', ra.need.why || ''].join('|') : '-'}` : 'null')); }
        for (const iso0 of Object.keys(B).sort()) { const u = T.restUntilAfter(D, iso0, C); out.push(`até ${iso0.slice(5)} ` + (u ? [u.untilMs, u.requiredMin, u.untilLoMs ?? '', u.untilHiMs ?? ''].join('|') : '-')); }
        return out; };
      const va = view(A), vb = view(B);
      if (va.join('\n') !== vb.join('\n')) { restDif++; if (ex.length < SHOW) ex.push({ a: va.filter((l, i) => l !== vb[i]).slice(0, 3), b: vb.filter((l, i) => l !== va[i]).slice(0, 3), d: mini(A), fora: inside.map((v) => `${v.svc.kind} ${v.svc.report_time}`).join(', ') }); }
    }
    // O MOTOR DO DIA: o registo de cada dia, com e sem os escritórios e as formações que cabem noutro serviço da lista desse dia.
    for (const day of Object.keys(A)) {
      const list = [A[day], ...(A[day].extra || [])].map((s, i) => (i === 0 ? { ...s, extra: undefined } : s));
      const byDay = evs.filter((e) => iso(Math.floor(e.s / 1440)) === day);
      const out = byDay.filter((v) => (v.svc.kind === 'office' || v.svc.kind === 'training') && byDay.some((x) => contained(v, x, byDay)));
      if (!out.length) continue;
      dayN++;
      const lean = list.filter((s) => !out.some((v) => v.svc.kind === s.kind && v.svc.report_time === s.report_time && v.svc.block_on === s.block_on));
      if (!lean.length) continue;
      const run = (L) => ftl.dayFtlFromDuties(L, { base: 'LIS', postFlightMin: 30, isPilot: true, date: day, duties: { ...A, [day]: { ...L[0], extra: L.slice(1) } } });
      const a = noTs(run(list)), b = noTs(run(lean));
      if (a !== b) { dayDif++; if (dex.length < SHOW) dex.push({ day, d: mini({ [day]: A[day] }), a: a.slice(0, 260), b: b.slice(0, 260) }); }
    }
  } }
console.log(`o repouso: ${n} escalas, ${withIn} com um serviço em terra dentro de outro — ${restDif} diferentes da escala sem ele (${skipped} postas de parte)`);
for (const x of ex) { console.log('   escala   ', x.d, '\n   sai      ', x.fora); for (let i = 0; i < x.a.length; i++) console.log('   com      ', String(x.a[i]).slice(0, 230), '\n   sem      ', String(x.b[i]).slice(0, 230)); }
console.log(`o motor do dia: ${dayN} dias com um escritório ou uma formação dentro de outro serviço — ${dayDif} diferentes do dia sem ele`);
for (const x of dex) console.log('   ', x.day, x.d, '\n   com ', x.a, '\n   sem ', x.b);
