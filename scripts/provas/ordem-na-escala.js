/*
 * A ORDEM EM QUE OS SERVIÇOS DE UM DIA VÊM ESCRITOS NÃO MUDA NADA (2026-12-26).
 * O calendário não promete ordem nenhuma dentro de um dia, e a lei não a tem: a mesma escala, com os serviços de cada dia escritos por
 * outra ordem, tem de dar as mesmas respostas. O defeito que esta prova apanhou: uma ASSISTÊNCIA e outro serviço a começar à mesma hora
 * davam "Não, 10 h" ou "Sim, 14 h" conforme a ordem, e as vistas da mesma escala desmentiam-se (data/today.js, buildLine e `before`,
 * "A ORDEM NA ESCALA"; no motor do dia, ftl/index.js, a ordenação de `paired`).
 *
 * Cada escala corre três vezes — como veio, com os serviços de cada dia ao contrário, e baralhados — e compara-se a app com ela própria:
 *   1. o repouso — os pares do mês, o repouso antes e depois de cada serviço (e o que falta), o "Repouso até" de cada dia;
 *   2. o motor do dia — as horas de serviço, de voo e o PSV de cada dia.
 * O gerador faz muitos EMPATES de propósito (metade dos serviços em terra e das assistências começam à hora de outro serviço do dia).
 * As diferenças saem por classe: com uma assistência no empate (tem de dar 0), só com outros serviços no empate, e sem empate nenhum.
 * No gerador não há duas assistências do mesmo tipo a tocar-se (seriam uma série, ftl/standbySeries.js).
 *
 * O modo "largo" (revisão independente desta correção, 2026-12-26) junta o que o gerador de base não faz: um 2.º serviço que se desloca
 * com a apresentação do 1.º (dois sítios no mesmo empate), O MESMO VOO outra vez (com outra hora de fim, com o fim do serviço escrito à
 * parte dos calços, com as pernas do meio a outra hora ou com outro horário publicado — 3.ª revisão), serviços SEM HORA DE FIM e
 * assistências do mesmo tipo com as mesmas horas.
 * São escalas que o calendário não devia trazer, mas a ordem de escrita continua a não poder mudar a resposta.
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/ordem-na-escala.js 1,2,3 600            sementes · escalas por semente (um 3.º argumento = quantos exemplos)
 *   node scripts/provas/ordem-na-escala.js 1,2,3 600 3 largo    o modo largo
 * Contra o motor de outro commit: ROOT=<cópia do motor> PROJ="$PWD" NODE_PATH="$PWD/node_modules" node scripts/provas/ordem-na-escala.js …
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ftl } = require(path.join(process.env.PROJ || process.cwd(), 'scripts/provas/h.js'));
const C = { postFlightMin: 30, isPilot: true, base: 'LIS' };
const SEEDS = (process.argv[2] || '1,2,3').split(',').map(Number), N = Number(process.argv[3] || 600), SHOW = Number(process.argv[4] || 3);
const WIDE = process.argv[5] === 'largo';
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const pad = (n) => String(n).padStart(2, '0'), hm = (m) => `${pad(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${pad((((m % 1440) + 1440) % 1440) % 60)}`;
const iso = (i) => { const d = new Date(2026, 6, 1 + i, 12); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const q = (r, lo, hi, st = 15) => lo + Math.floor(r() * ((hi - lo) / st + 1)) * st;
const G = (kind, s, e, x = {}) => ({ kind, report_time: hm(s), block_on: hm(e), signOff: hm(e), sectors: 0, flight_minutes: 0, route: '', ...x });
const isSb = (s) => s.kind === 'standby_home' || s.kind === 'standby_airport';
const key = (s) => [s.kind || 'flight', s.report_time, s.signOff || s.block_on || 'sem fim', s.route || '', s.accommodation ? '*' : '', s.signOff && s.signOff !== s.block_on ? `(calços ${s.block_on})` : '', s.legs ? `(volta às ${s.legs[1].off})` : '', s.snap ? `(publicado até às ${s.snap.block_on})` : ''].join(' ');
const noEnd = (svc) => { const { block_on: _b, signOff: _s, ...rest } = svc; return { ...rest, block_on: null, signOff: null }; };
const mini = (d) => Object.keys(d).sort().map((k) => k.slice(8) + '{' + [d[k], ...(d[k].extra || [])].map(key).join('; ') + '}').join(' ');
// A escala a partir das listas de cada dia (o 1.º serviço leva os outros em `extra`, como na tabela `duties`).
const roster = (days) => { const d = {}; for (const k of Object.keys(days)) { const [a, ...rest] = days[k]; d[k] = rest.length ? { ...a, extra: rest } : { ...a }; } return d; };
const f = (v) => (v ? [v.status, v.kind || '', v.actualMin ?? '', v.requiredMin ?? '', v.requiredHiMin ?? '', v.place || '', v.nightsRequired || ''].join('|') : '-');
const nd = (u) => (u ? [u.requiredMin ?? '', u.requiredLoMin ?? '', u.requiredHiMin ?? '', u.untilMs ?? '', u.untilLoMs ?? '', u.untilHiMs ?? '', u.uncertain ? u.why || 'unc' : '', u.nightsRequired || ''].join('|') : '-');
const restView = (D, days) => {
  const out = T.restVerdicts(D, C).map((v) => `par ${v.prevIso.slice(8)}→${v.nextIso.slice(8)} ${f(v)}`);
  for (const k of Object.keys(days).sort()) {
    out.push(`até ${k.slice(8)} ${nd(T.restUntilAfter(D, k, C))}`);
    for (const s of days[k]) { const ra = T.restAround(D, (z, i) => i === k && key(z) === key(s), C); out.push(`à volta ${k.slice(8)} ${key(s)}: ${ra ? `${f(ra.before)} / ${f(ra.after)} / ${nd(ra.need)}` : '-'}`); }
  }
  return out.sort();
};
const dayView = (D, days) => Object.keys(days).sort().map((k) => {
  const r = ftl.dayFtlFromDuties(days[k], { base: 'LIS', postFlightMin: 30, isPilot: true, date: k, duties: D });
  const p = (r && r.psv) || {};
  return `dia ${k.slice(8)} ` + (r ? [r.servicoMin, r.servicoMaxMin ?? '', r.vooMin ?? '', p.result ?? '', p.max ?? '', p.over ? `over ${p.excess || ''}` : '', p.uncertain ? 'unc' : '', (p.unknowns || []).slice().sort().join('+'), p.sbOver ? 'sb16' : ''].join('|') : '-');
});
const shuffle = (r, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const CLS = ['com uma assistência no empate', 'empate só entre outros serviços', 'sem empate'];
let n = 0, skipped = 0; const tot = [0, 0, 0], restDif = [0, 0, 0], dayDif = [0, 0, 0], ex = [[], [], []], dex = [[], [], []];
for (const seed of SEEDS) { const r = rng(seed * 7919 + 11);
  for (let k = 0; k < N; k++) {
    const evs = []; let where = 'LIS'; const nd0 = 3 + Math.floor(r() * 3);
    const lastSb = { standby_home: -1e9, standby_airport: -1e9 };
    for (let i = 0; i < nd0; i++) {
      const mine = () => evs.filter((e) => Math.floor(e.s / 1440) === i);
      if (r() < 0.75) {   // o serviço com sítio do dia: um voo ou um posicionamento
        const s = i * 1440 + q(r, 240, 1200), e = s + q(r, 120, 660), to = where === 'LIS' ? ['OPO', 'MAD', 'FNC'][Math.floor(r() * 3)] : 'LIS';
        const rt = r() < 0.4 ? `${where}-${to}-${where}` : `${where}-${to}`; if (rt.split('-').length === 2) where = to;
        if (r() < 0.85) evs.push({ s, e: e + 30, svc: { kind: 'flight', report_time: hm(s), block_off: hm(s + 60), block_on: hm(e), sectors: rt.split('-').length - 1, flight_minutes: 60, route: rt } });
        else evs.push({ s, e, svc: G('positioning', s, e, { route: rt, sectors: 1 }) });
        if (WIDE && r() < 0.3) {   // um 2.º serviço que se desloca, com a MESMA apresentação
          const e2 = s + q(r, 90, 600), back = r() < 0.6 ? `${where}-${where === 'LIS' ? 'OPO' : 'LIS'}` : rt;
          if (e2 !== e && e2 + 30 !== e + 30) {
            if (r() < 0.5) evs.push({ s, e: e2 + 30, svc: { kind: 'flight', report_time: hm(s), block_off: hm(s + 60), block_on: hm(e2), sectors: 1, flight_minutes: 60, route: back } });
            else evs.push({ s, e: e2, svc: G('positioning', s, e2, { route: back, sectors: 1 }) });
          }
        }
        const v1 = WIDE && evs.find((x) => x.s === s && (x.svc.kind || 'flight') === 'flight');
        if (v1 && r() < 0.25) {   // o mesmo voo outra vez (2.ª revisão independente): a mesma rota ou a de volta, o mesmo fim ou outro, com ou sem fim do serviço à parte
          const e3 = r() < 0.5 ? v1.e - 30 : s + q(r, 120, 660), so = r() < 0.6 ? e3 + q(r, 0, 60) : null, rt3 = r() < 0.7 ? v1.svc.route : v1.svc.route.split('-').reverse().join('-');
          const svc = { ...v1.svc, block_on: hm(e3), route: rt3, sectors: rt3.split('-').length - 1, ...(so != null ? { signOff: hm(so) } : {}) };
          if (r() < 0.4) {   // (3.ª revisão) as duas versões iguais no fim, e diferentes só no publicado ou nas pernas do meio
            const on = v1.e - 30, [A, B] = v1.svc.route.split('-'), two = v1.svc.route.split('-').length === 3 && on - s >= 330 && r() < 0.6;
            const mid = (off2) => ({ accommodation: 'suitable', legs: [{ flightNo: 'U2', dep: A, arr: B, off: hm(s + 60), on: hm(s + 90) }, { flightNo: 'U2', dep: B, arr: A, off: hm(off2), on: hm(on) }] });
            const pub = (d) => ({ snap: { report_time: hm(s), block_off: hm(s + 60), block_on: hm(on - d), signOff: null, sectors: v1.svc.sectors, route: v1.svc.route, kind: 'flight' } });
            const x1 = two ? mid(s + q(r, 105, 180)) : pub(0), x2 = two ? mid(on - q(r, 30, 90)) : pub(q(r, 15, 90));
            const v0 = v1.svc; v1.svc = { ...v0, ...x1 }; evs.push({ s, e: v1.e, svc: { ...v0, ...x2 } });
          } else if (key(svc) !== key(v1.svc)) evs.push({ s, e: so != null ? so : e3 + 30, svc });
        }
      }
      const ng = 1 + Math.floor(r() * 2.2);
      for (let g = 0; g < ng; g++) {   // serviços em terra e assistências: metade começa à hora de outro serviço do dia
        const here = mine(), L = here.length && r() < 0.5 ? here[Math.floor(r() * here.length)] : null;
        const kind = ['office', 'training', 'standby_home', 'standby_home', 'standby_airport'][Math.floor(r() * 5)];
        const s = L ? L.s : i * 1440 + q(r, 180, 1260), e = s + q(r, 60, 600);
        const twin = WIDE && isSb({ kind }) && L && isSb(L.svc) && L.svc.kind === kind && r() < 0.5;   // (largo) a mesma assistência outra vez, com as mesmas horas
        if (isSb({ kind }) && !twin) { if (s < lastSb[kind] + 60 || evs.some((x) => x.svc.kind === kind && x.s <= e + 60 && s <= x.e + 60)) continue; lastSb[kind] = Math.max(lastSb[kind], e); }
        if (twin) { evs.push({ s, e: L.e, svc: G(kind, s, L.e, kind === 'standby_airport' && !L.svc.accommodation ? { accommodation: true } : {}) }); continue; }
        if (evs.some((x) => x.s === s && x.e === e && x.svc.kind === kind)) continue;
        evs.push({ s, e, svc: G(kind, s, e, kind === 'standby_airport' && r() < 0.5 ? { accommodation: true } : {}) });
      }
    }
    if (!evs.length) { skipped++; continue; }
    if (WIDE) for (const e of evs) if (r() < 0.08) e.svc = noEnd(e.svc);   // (largo) serviços sem hora de fim
    n++;
    const days = {}; for (const e of evs) { const d = iso(Math.floor(e.s / 1440)); (days[d] = days[d] || []).push(e.svc); }
    const rev = {}, shf = {}; for (const d of Object.keys(days)) { rev[d] = days[d].slice().reverse(); shf[d] = shuffle(r, days[d]); }
    const ties = evs.filter((a) => evs.some((b) => a !== b && a.s === b.s));
    const cls = ties.some((a) => isSb(a.svc)) ? 0 : ties.length ? 1 : 2;
    tot[cls]++;
    const A = roster(days), B = roster(rev), S = roster(shf);
    const ra = restView(A, days), rb = restView(B, days), rs = restView(S, days);
    const bad = ra.join('\n') !== rb.join('\n') ? rb : ra.join('\n') !== rs.join('\n') ? rs : null;
    if (bad) { restDif[cls]++; if (ex[cls].length < SHOW) ex[cls].push({ d: mini(A), o: mini(bad === rb ? B : S), a: ra.filter((l) => !bad.includes(l)).slice(0, 3), b: bad.filter((l) => !ra.includes(l)).slice(0, 3) }); }
    const da = dayView(A, days), db = dayView(B, rev), ds = dayView(S, shf);
    const dbad = da.join('\n') !== db.join('\n') ? db : da.join('\n') !== ds.join('\n') ? ds : null;
    if (dbad) { dayDif[cls]++; if (dex[cls].length < SHOW) dex[cls].push({ d: mini(A), o: mini(dbad === db ? B : S), a: da.filter((l) => !dbad.includes(l)).slice(0, 2), b: dbad.filter((l) => !da.includes(l)).slice(0, 2) }); }
  } }
console.log(`${n} escalas, cada uma por três ordens de escrita (${skipped} postas de parte)`);
CLS.forEach((c, i) => {
  console.log(`${c}: ${tot[i]} escalas — o repouso muda com a ordem em ${restDif[i]}, o motor do dia em ${dayDif[i]}`);
  for (const x of ex[i]) { console.log('   repouso  ', x.d, '\n   outra    ', x.o); for (let j = 0; j < Math.max(x.a.length, x.b.length); j++) console.log('     como veio ', String(x.a[j] || '').slice(0, 200), '\n     outra     ', String(x.b[j] || '').slice(0, 200)); }
  for (const x of dex[i]) { console.log('   dia      ', x.d, '\n   outra    ', x.o); for (let j = 0; j < Math.max(x.a.length, x.b.length); j++) console.log('     como veio ', String(x.a[j] || '').slice(0, 200), '\n     outra     ', String(x.b[j] || '').slice(0, 200)); }
});
