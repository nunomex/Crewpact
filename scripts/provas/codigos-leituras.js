/*
 * O CONFERIDOR POR LEITURAS do repouso mínimo com códigos que a app não conhece (2026-12-25).
 * Cada código é lido, POR SI, como nada, um serviço em terra ou um voo (ftl/unknownCodes.js · unknownReadings), e a escala assim conhecida
 * passa pelas MESMAS contas do repouso. O que a app dá por certo com os códigos por conhecer tem de sair igual em todas as leituras:
 *   · "Sim" (ou "sem mínimo") antes/depois de um serviço → em nenhuma leitura sai "Não" nem incerto              (certoFalso)
 *   · "Não" → em nenhuma leitura sai "Sim"                                                                         (curtoFalso)
 *   · "Repouso até": o intervalo da app contém a hora de cada leitura                                              (ateBaixo · ateCima)
 * Cada falha diz se já acontece com UM código sozinho ("um:") ou só com vários ("varios:").
 *
 * Compara-se SERVIÇO A SERVIÇO, não dia a dia (2026-12-25). Numa leitura, um código mais tarde no mesmo dia passa a ser o último serviço
 * desse dia: o "Repouso até" do dia mudava de pergunta (o repouso depois do código, não depois do voo) e saía uma falha que não era da app.
 *   · Se o último bloco do dia, na leitura, é só de códigos, o "Repouso até" compara-se pelo mínimo depois do último serviço CONHECIDO.
 *   · O repouso ENTRE dois códigos não é de nenhum serviço conhecido: a app avisa do código novo e conta os códigos seguidos como um só
 *     período (até 24 h, convenção A-229) — não entra na comparação.
 *   · O SÍTIO: o piso é do sítio onde começa o PSV seguinte (ORO.FTL.235(a)(1)/(b)). Um código lido como voo não tem rota, e um serviço em
 *     terra a seguir fica sem sítio (o motor põe-no na base, por omissão). Quando o serviço SEGUINTE da escala tem rota, é ele que diz
 *     onde começa o PSV e a resposta da app (que não perdeu o sítio) é a certa: o "Repouso até" desse dia não se compara nessa leitura.
 *
 * Executar, a partir da raiz do projeto:
 *   node scripts/provas/codigos-leituras.js 7,11 300            sementes · escalas por semente
 *   node scripts/provas/codigos-leituras.js 11 500 3 exact      3 exemplos por classe · só códigos com as duas horas
 *   node scripts/provas/codigos-leituras.js 11 500 3 exact 1    o mesmo, com as escalas dos exemplos escritas por extenso
 * Opções (4.º argumento, juntas por vírgulas): exact (só códigos com as duas horas) · flights (só voos) · max2 / max3 (códigos por escala)
 * · largo:sb / largo:ground / largo:mix (o GERADOR LARGO, abaixo).
 *
 * Não tem respostas certas escritas: compara a app com ela própria, leitura a leitura. A 2026-12-25, com códigos com as duas horas e o
 * gerador normal, DÁ ZERO (7 sementes, 1190 escalas). Com códigos sem horas e com o gerador largo ainda não — o que encontra está em
 * docs/decisoes.md ("O que o conferidor do repouso ainda encontrava: as 27 escalas" → "Ficou anotado"). O objetivo de cada correção é baixar
 * estes números sem que apareça uma classe nova, e sem falhas novas face ao motor de outro commit (ver README: ROOT).
 *
 * O GERADOR LARGO (revisão independente, 2026-12-25): escalas de 3 a 5 serviços com horas ao acaso (de meia em meia hora), dois serviços no
 * mesmo dia em 30 % dos dias (o 2.º pegado ao 1.º, ou até 11 h depois), assistências em casa a qualquer hora e a passar a meia-noite, e um
 * ou dois códigos com as duas horas postos durante, depois ou antes de um serviço. Faz também escalas que não podem existir (serviços com
 * as horas sobrepostas): essas falhas não são da regra dos códigos. Serve para comparar dois motores — as falhas de agora têm de existir
 * todas no motor anterior.
 */
process.env.TZ = 'Europe/Lisbon';
const path = require('path');
const { today: T, ROOT } = require('./h.js');
const UC = require(path.join(ROOT, 'ftl/unknownCodes.js'));

const SEEDS = String(process.argv[2] || '20261225').split(',').map(Number).filter((x) => Number.isFinite(x));
const N = Number(process.argv[3] || 200), SHOW = Number(process.argv[4] || 3), O = String(process.argv[5] || ''), DUMP = !!process.argv[6];
const C = { base: 'LIS', postFlightMin: 30, isPilot: true };

// ── O gerador: escalas ao acaso de 5 a 10 dias, com os códigos APONTADOS para junto dos serviços (logo depois, colados antes, um ou dois
//    dias antes) — ao acaso puro quase nunca calham perto, e é perto que os erros aparecem.
const FL = [['06:00', '13:30', 'LIS-FNC-LIS', 2], ['08:00', '20:00', 'LIS-FNC-LIS', 2], ['05:00', '13:30', 'LIS-FNC-LIS', 2], ['15:00', '20:30', 'LIS-FNC-LIS', 2],
  ['19:00', '23:00', 'LIS-OPO-LIS', 2], ['07:30', '10:00', 'LIS-OPO-LIS', 2], ['04:00', '09:00', 'LIS-MAD-LIS', 2], ['01:00', '06:00', 'LIS-FNC-LIS', 2],
  ['12:00', '21:30', 'LIS-LGW-LIS', 2], ['06:00', '10:00', 'LIS-OPO', 1], ['08:00', '10:00', 'OPO-LIS', 1], ['16:00', '22:00', 'LIS-MAD', 1],
  ['09:00', '12:00', 'MAD-LIS', 1], ['20:00', '02:00', 'LIS-FNC-LIS', 2]];
const GR = [['office', '09:00', '17:00'], ['training', '08:00', '16:00'], ['standby_home', '06:00', '14:00'], ['standby_airport', '05:00', '11:00'], ['office', '14:00', '20:00']];
const EX = [['21:00', '21:30'], ['23:00', '23:30'], ['14:00', '14:45'], ['16:00', '17:00'], ['01:00', '02:00'], ['04:30', '05:30'], ['20:00', '21:00'], ['09:00', '11:00'],
  ['10:00', '18:00'], ['00:30', '03:00'], ['12:00', '13:00'], ['06:00', '07:00'], ['18:00', '23:50'], ['08:00', null], ['15:00', null], [null, null], [null, null]];
const makeGen = (seed0, opts = {}) => {
  let seed = seed0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const fmtD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const iso = (i) => fmtD(new Date(2026, 6, 1 + i, 12));
  const mm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hh = (x) => { const y = ((x % 1440) + 1440) % 1440; return `${String(Math.floor(y / 60)).padStart(2, '0')}:${String(y % 60).padStart(2, '0')}`; };
  const dayAdd = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return fmtD(x); };
  const exact = !!opts.exact, flightsOnly = !!opts.flightsOnly, maxCodes = opts.maxCodes || 4, minCodes = opts.minCodes || 2;
  return () => {
    const n = 5 + Math.floor(rnd() * 6), duties = {}, free = [];
    for (let i = 0; i < n; i++) {
      const r = rnd();
      if (r < 0.28) { free.push(i); continue; }
      if (r < 0.4 && !flightsOnly) { const [k, a, b] = pick(GR); duties[iso(i)] = { kind: k, report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0, route: '' }; continue; }
      const [a, b, route, sec] = pick(FL);
      duties[iso(i)] = { kind: 'flight', report_time: a, block_on: b, route, sectors: sec, flight_minutes: 240 };
    }
    const unknown = {}, nc = minCodes + Math.floor(rnd() * (maxCodes - minCodes + 1)), codes = [];
    const svcDays = Object.keys(duties).sort();
    const put = (d, code, a, b) => { if (exact && (a == null || b == null)) { a = '10:00'; b = '12:00'; } (unknown[d] = unknown[d] || []).push({ code, title: code, start: a, end: b }); codes.push(`${d}/${code}`); };
    for (let k = 0; k < nc; k++) {
      const code = 'K' + k, r = rnd();
      if (r < 0.4 && svcDays.length) {                 // logo depois de um serviço
        const d = pick(svcDays), s = duties[d], end = mm(s.block_on) + (s.kind === 'flight' ? 30 : 0) + (mm(s.block_on) < mm(s.report_time) ? 1440 : 0);
        const st = end + pick([0, 30, 150, 240]), du = pick([30, 45, 60, 120]);
        put(dayAdd(d, Math.floor(st / 1440)), code, hh(st), rnd() < 0.15 ? null : hh(st + du));
      } else if (r < 0.6 && svcDays.length) {          // logo antes de um serviço (colado)
        const d = pick(svcDays), s = duties[d], st = mm(s.report_time) - pick([60, 90, 180, 300, 480, 660]), du = pick([30, 60, 120, 240]);
        put(dayAdd(d, Math.floor(st / 1440)), code, hh(st), hh(st + Math.min(du, mm(s.report_time) - st)));
      } else if (r < 0.8 && svcDays.length) {          // um ou dois dias antes de um serviço
        const d = dayAdd(pick(svcDays), -1 - Math.floor(rnd() * 2)), [a, b] = pick(EX);
        put(d, code, a, b);
      } else { const di = rnd() < 0.5 && free.length ? pick(free) : Math.floor(rnd() * (n + 2)) - 1, [a, b] = pick(EX); put(iso(di), code, a, b); }
    }
    return { duties, unknown, codes };
  };
};
// ── O gerador LARGO (ver o cabeçalho). `mode`: sb (mais assistências em casa) · ground (mais serviços em terra) · mix.
const makeGenLargo = (seed0, mode) => {
  let seed = seed0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const hh = (x) => { const y = ((x % 1440) + 1440) % 1440; return `${String(Math.floor(y / 60)).padStart(2, '0')}:${String(y % 60).padStart(2, '0')}`; };
  const mm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const q = (lo, hi, st = 30) => lo + st * Math.floor(rnd() * (Math.floor((hi - lo) / st) + 1));
  const D = (n) => `2026-07-${String(n).padStart(2, '0')}`;
  const F = (rep, on, route) => ({ kind: 'flight', report_time: rep, block_on: on, route, sectors: route.split('-').length - 1, flight_minutes: 240 });
  const G = (kind, a, b) => ({ kind, report_time: a, block_on: b, signOff: b, sectors: 0, flight_minutes: 0, route: '' });
  return () => {
    const duties = {}; let loc = 'LIS', day = 1;
    const n = 3 + Math.floor(rnd() * 3);
    const flight = (rep, dur) => { let route; if (rnd() < 0.55) route = loc === 'LIS' ? 'LIS-FNC-LIS' : `${loc}-LIS-${loc}`; else { const to = loc === 'LIS' ? pick(['MAD', 'OPO']) : 'LIS'; route = `${loc}-${to}`; loc = to; } return F(hh(rep), hh(rep + dur), route); };
    const one = () => {
      const r = rnd(), pS = mode === 'sb' ? 0.45 : 0.15, pG = mode === 'ground' ? 0.45 : 0.15, rep = q(0, 1380), dur = q(60, 720);
      if (r < pS) return G('standby_home', hh(rep), hh(rep + q(240, 720)));
      if (r < pS + pG) { const du = q(60, 480); return G(pick(['office', 'training', 'standby_airport']), hh(rep), hh(rep + du)); }
      return flight(rep, Math.max(60, dur));
    };
    for (let i = 0; i < n; i++) {
      const s = one(); duties[D(day)] = s;
      if (rnd() < 0.3) {
        const e = one(), st = mm(s.block_on) + pick([0, 0, 15, 30, 60, 180, 600, 660]);
        if (mm(s.block_on) > mm(s.report_time) && st < 1380) { const du = ((mm(e.block_on) - mm(e.report_time)) + 1440) % 1440; e.report_time = hh(st); e.block_on = hh(st + du); if (e.signOff) e.signOff = e.block_on; s.extra = [e]; }
      }
      day += pick([1, 1, 1, 2, 3]);
    }
    const unknown = {}, codes = [], nc = 1 + Math.floor(rnd() * 2), ds = Object.keys(duties).sort();
    for (let k = 0; k < nc; k++) {
      const d = pick(ds), s = duties[d], rp = mm(s.report_time); let en = mm(s.block_on); if (en <= rp) en += 1440; if (s.kind === 'flight') en += 30;
      const r = rnd(), du = q(30, 360); let st;
      if (r < 0.3) st = q(rp, en); else if (r < 0.55) st = en + q(0, 900); else if (r < 0.8) st = rp - q(30, 1500); else st = q(0, 1410);
      const dd = new Date(2026, 6, Number(d.slice(8)) + Math.floor(st / 1440), 12), iso = `2026-${String(dd.getMonth() + 1).padStart(2, '0')}-${String(dd.getDate()).padStart(2, '0')}`;
      (unknown[iso] = unknown[iso] || []).push({ code: 'K' + k, title: 'K' + k, start: hh(st), end: hh(st + du) });
      codes.push(`${iso}/K${k}`);
    }
    return { duties, unknown, codes };
  };
};
const sub = (u, keys) => { const o = {}; for (const k of keys) { const [d, c] = k.split('/'); const x = (u[d] || []).filter((e) => e.code === c); if (x.length) o[d] = [...(o[d] || []), ...x]; } return o; };

// ── As vistas: o repouso antes e depois de cada serviço, e o "Repouso até"
const pickOf = (d, s0) => (s, iso) => iso === d && !s.unknownCode && s.kind === s0.kind && s.report_time === s0.report_time;
const lohi = (u) => (u ? [u.uncertain ? u.untilLoMs : u.untilMs, u.uncertain ? (u.untilHiMs == null ? Infinity : u.untilHiMs) : u.untilMs] : null);
const stOf = (x) => (x ? x.status : 'none');
const clk = (ms) => new Date(ms).toISOString().slice(5, 16);
const full = (duties, unknown) => {
  const ctx = { ...C, unknown }, tl = T.restTimeline(duties, ctx), o = {};
  for (const d of Object.keys(duties)) { const a = T.restAround(duties, pickOf(d, duties[d]), { ...ctx, ...tl }); o[d] = { b: a && a.before, a: a && a.after, u: lohi(T.restUntilAfter(duties, d, ctx)) }; }
  return o;
};
// Todas as combinações de leituras (uma amostra regular, acima de 240)
const readingsOf = (duties, unknown) => {
  const rs = UC.unknownReadings(unknown, duties, C), out = [];
  const total = rs.reduce((m, r) => m * (1 + r.variants.length), 1);
  const step = total > 240 ? Math.ceil(total / 240) : 1;
  for (let k = 0; k < total; k += step) {
    let q = k; const rows = [], name = [];
    for (const r of rs) {
      const c = q % (1 + r.variants.length); q = Math.floor(q / (1 + r.variants.length));
      if (c) { const v = r.variants[c - 1]; rows.push(...v.rows); name.push(`${r.code}=${v.kind === 'office' ? 'terra' : 'voo'}${v.noTimes ? '/' + v.noTimes : ''}`); }
    }
    out.push({ name: name.join(' ') || '(nada)', duties: UC.withReading(duties, rows) });
  }
  return out;
};
// Uma entrada da linha que vem só de códigos lidos (as leituras levam `unknownCode`).
const isCode = (v) => !!v && (v.members ? v.members.every((m) => !!m.s.unknownCode) : !!v.s.unknownCode);
const hasSvc = (v, s) => (v.members ? v.members.some((m) => m.s === s) : v.s === s);
// O "Repouso até" do dia `d` numa leitura. Se o último bloco do dia é só de códigos, mede-se depois do último serviço conhecido do dia.
const untilOf = (rd, tl, d) => {
  const day = tl.svcs.filter((v) => v.iso === d && v.end).sort((x, y) => +y.end - +x.end);
  const o = day[0];
  if (!o || !isCode(o) || tl.svcs.some((v) => v.blk === o.blk && !isCode(v))) return lohi(T.restUntilAfter(rd, d, C));
  const k = day.find((v) => !isCode(v));
  if (!k) return null;
  const ra = T.restAround(rd, (s) => hasSvc(k, s), { ...C, ...tl }), nd = ra && ra.need;
  if (!nd || nd.nightsRequired) return null;
  const end = Math.max(...tl.svcs.filter((v) => v.blk === k.blk && v.end).map((v) => +v.end));
  const lo = nd.uncertain ? nd.requiredLoMin : nd.requiredMin, hi = nd.uncertain ? nd.requiredHiMin : nd.requiredMin;
  return [end + lo * 60000, hi == null ? Infinity : end + hi * 60000];
};
// O sítio perdido só na leitura (ver o cabeçalho): o último serviço conhecido do dia tem sítio na app, não o tem na leitura, e o bloco
// seguinte da escala tem rota.
const hasRoute = (v) => (v.members || [{ s: v.s }]).some((m) => /-/.test(String((m.s && m.s.route) || '')));
const lastKnown = (svcs, d) => svcs.filter((v) => v.iso === d && v.end && !isCode(v)).sort((x, y) => +y.end - +x.end)[0] || null;
const placeLost = (tlA, tl, d) => {
  const a = lastKnown(tlA.svcs, d), r = lastKnown(tl.svcs, d);
  if (!a || !r || !a.placed || r.placed) return false;
  const next = tlA.svcs.find((v) => v.blk !== a.blk && +v.start >= +a.end);
  return !!next && tlA.svcs.some((v) => v.blk === next.blk && hasRoute(v));
};
// O par antes/depois do serviço escolhido, numa leitura: os dois lados são só códigos?
const codePair = (tl, pick, side) => {
  const me = tl.svcs.find((v) => (v.members ? v.members.some((m) => pick(m.s, m.iso)) : pick(v.s, v.iso)));
  if (!me) return false;
  const blk = tl.svcs.filter((v) => v.blk === me.blk), first = blk[0], last = blk[blk.length - 1];
  if (side === 'antes') { const prev = tl.svcs.filter((v) => v.blk !== me.blk && +v.start < +first.start).sort((x, y) => +y.start - +x.start)[0]; return isCode(first) && isCode(prev); }   // o anterior do motor: o último a começar antes
  const next = tl.svcs.find((v) => v.blk !== me.blk && +v.start > +last.start);
  return isCode(last) && isCode(next);
};
const check = (duties, unknown) => {
  const F = full(duties, unknown), flags = [], tlA = T.restTimeline(duties, { ...C, unknown });
  for (const r of readingsOf(duties, unknown)) {
    const tl = T.restTimeline(r.duties, C);
    for (const d of Object.keys(duties)) {
      const pick = pickOf(d, duties[d]);
      const a = T.restAround(r.duties, pick, { ...C, ...tl }), f = F[d];
      for (const [side, fx, rx] of [['antes', f.b, a && a.before], ['depois', f.a, a && a.after]]) {
        const fs = stOf(fx), rs2 = stOf(rx);
        if ((rs2 === 'bad' || rs2 === 'unc') && codePair(tl, pick, side)) continue;   // o repouso entre dois códigos
        // o silêncio da app depois do último serviço ('none' no lado "depois") não é um "certo": só conta no lado "antes"
        if ((fs === 'ok' || fs === 'na' || (fs === 'none' && side === 'antes')) && (rs2 === 'bad' || rs2 === 'unc')) flags.push({ key: `${d}/${side}`, type: 'certoFalso', msg: `${side} de ${d.slice(5)}: a app diz ${fs}, na leitura [${r.name}] sai ${rs2}${rx.kind ? ':' + rx.kind : ''} (${rx.actualMin} min)` });
        if (fs === 'bad' && (rs2 === 'ok' || rs2 === 'na')) flags.push({ key: `${d}/${side}`, type: 'curtoFalso', msg: `${side} de ${d.slice(5)}: a app diz bad, na leitura [${r.name}] sai ${rs2}` });
      }
      const u = placeLost(tlA, tl, d) ? null : untilOf(r.duties, tl, d);
      if (f.u && u) {
        if (f.u[0] > u[0] + 1) flags.push({ key: `${d}/ate`, type: r.name === '(nada)' ? 'ateBaixoNada' : 'ateBaixo', msg: `repouso até de ${d.slice(5)}: ponta de baixo da app ${clk(f.u[0])}, na leitura [${r.name}] ${clk(u[0])}` });
        if (f.u[1] < u[1] - 1) flags.push({ key: `${d}/ate`, type: r.name === '(nada)' ? 'ateCimaNada' : 'ateCima', msg: `repouso até de ${d.slice(5)}: teto da app ${clk(f.u[1])}, na leitura [${r.name}] ${u[1] === Infinity ? 'sem teto' : clk(u[1])}` });
      }
    }
  }
  return flags;
};

let total = 0;
for (const seed of SEEDS) {
  const largo = /largo:(\w+)/.exec(O);
  const gen = largo ? makeGenLargo(seed, largo[1]) : makeGen(seed, { exact: /exact/.test(O), flightsOnly: /flights/.test(O), maxCodes: /max2/.test(O) ? 2 : /max3/.test(O) ? 3 : 4 });
  const tally = { semente: seed, escalas: 0, comFalha: 0 }, by = {}, shown = {};
  const t0 = Date.now();
  for (let t = 0; t < N; t++) {
    const g = gen();
    tally.escalas++;
    const fl = check(g.duties, g.unknown);
    if (!fl.length) continue;
    // A falha já existe com UM código sozinho? (essas são da regra de um código, não da soma de dois)
    const single = new Set();
    for (const k of g.codes) for (const x of check(g.duties, sub(g.unknown, [k]))) single.add(x.key + '|' + x.type);
    const seen = new Set();
    for (const x of fl) {
      const id = x.key + '|' + x.type; if (seen.has(id)) continue; seen.add(id);
      const cls = (single.has(id) ? 'um:' : 'varios:') + x.type;
      by[cls] = (by[cls] || 0) + 1;
      if ((shown[cls] = shown[cls] || []).length < SHOW) shown[cls].push({ t, msg: x.msg, duties: g.duties, unknown: g.unknown });
    }
    tally.comFalha++;
  }
  total += tally.comFalha;
  console.log(JSON.stringify(tally), JSON.stringify(by), `${Math.round((Date.now() - t0) / 1000)} s`);
  for (const k of Object.keys(shown).sort()) for (const s of shown[k]) { console.log(`[${k}] escala ${s.t}: ${s.msg}`); if (DUMP) console.log('    ', JSON.stringify({ duties: s.duties, unknown: s.unknown })); }
}
console.log(total ? `\n${total} escala(s) com falha` : '\n0 falhas');
