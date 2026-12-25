// REPOUSO DE RECUPERAÇÃO (ORO.FTL.235(d) · CS FTL.1.235(a) · CS FTL.1.200(b)) — todos os avisos da escala. Módulo PURO; o motor é o
// ftl/calculators/recoveryCalculator.js. Golden: scripts/ftl-golden.test.js, scripts/reststatus.test.js, scripts/unknown-codes.test.js
// e, para as leituras de cada código, scripts/recovery-readings.test.js (com o oráculo).
//
// O tipo de horário irregular (matinal ou tardio, ORO.FTL.105(8)) é a AUTORIDADE de cada Estado que o fixa para os seus operadores
// (ARO.OPS.230). Pesquisa de 2026-11-06 e de 2026-11-11: nenhuma fonte oficial encontrada para a ANAC (TAP, Hi Fly) nem para a Austro
// Control (easyJet Europe). A IAA (Irlanda) fixou o tipo MATINAL para os operadores com certificado irlandês (OAM 06, 2017 —
// fontes/autoridades/iaa-oam-06-2017.txt), mas falta saber sob que certificado voam os tripulantes da Ryanair em Portugal (Ryanair DAC
// ou Malta Air). Por isso `disruptiveType` só vem preenchido com uma fonte oficial que se aplique de certeza; sem ela avaliam-se os
// dois tipos e um aviso que só um dá fica INCERTO ("a lei é que manda").
// Noturno, matinal e tardio no fuso a que o tripulante está aclimatado (ORO.FTL.105(8)) — o nightClockOf do motor (o critério do PSV),
// uma vez por serviço e reutilizado nas corridas. Com a aclimatação X ou por saber há duas leituras (hora da base e hora local): 'lo'
// (o que as duas dão) e 'hi' (o que alguma dá). Um aviso é CERTO se todas as corridas o dão; senão é incerto, com o motivo `why`:
// 'type' (tipo de horário), 'acclim' (aclimatação) ou 'both'.
//
// OS CÓDIGOS QUE A APP NÃO CONHECE (sessão Fable 5.2; refeito a 2026-12-24). Cada código pode ser, POR SI, nada, um serviço em terra
// ou um PSV — um não decide o outro. Um aviso é POSSÍVEL se alguma combinação de leituras o dá, e CERTO só se TODAS o dão; o que
// não é certo sai incerto (`why` 'unknown'), com os códigos de que depende (`unkCodes`; `unkCode` = o mais perto da data).
// Antes lia-se a escala com os códigos todos da mesma maneira (todos nada, todos em terra, todos voo): com dois códigos em dias
// diferentes perdia-se o aviso que só aparece quando um é serviço e o outro não — e dava-se por certo o que uma leitura mista desfaz.
// COMO: o VARRIMENTO. O motor anda linha a linha (recoveryStep) e leva só o estado de que as linhas seguintes precisam. Onde começa a
// 1.ª linha possível de um código, cada estado abre-se nas leituras dele; duas leituras que chegam ao mesmo estado têm o mesmo
// futuro e juntam-se. É exato (o teste compara-o com todas as combinações, uma a uma) e não cresce com o número de códigos: um
// código em cada folga do ano lê-se em décimas de segundo, onde as combinações seriam 3 elevado a 52.
// · Os "2 dias locais 2 × por mês" (2026-12-25: as duas contas — recoveryDaysVerdict, no motor) levam-se por mês em cada estado:
//   um bit por cada trio possível (conta estreita, conta larga, marca) das leituras que nele se juntaram, mais as pontas dos números.
//   No fim, cada mês tem o conjunto dos veredictos que as leituras dão: só um → fica como é; mais de um → depende dos códigos.
// · Os NÚMEROS de um aviso (as horas da recuperação, os irregulares, as recuperações do mês) dizem-se com as duas pontas quando
//   mudam com a leitura (`hoursLo`/`hoursHi`, `disruptiveLo`/`disruptiveHi`, `countLo`/`countHi`).
// · Um código SEM AS DUAS HORAS (`loose`) pode ter ocupado qualquer parte do seu teto, e as leituras escritas são só as pontas
//   (o dia inteiro, cedo, tarde, até ao serviço seguinte): um serviço curto a meio do dia pode dar um aviso que nenhuma delas dá, ou
//   desfazer um que todas dão. A app não escolhe nem finge que leu tudo: (a) o que esse código pode mudar nunca sai CERTO; (b) o
//   troço da escala em que ele está — entre as recuperações que nenhum código toca — leva o aviso próprio `recoveryUnread`
//   ({ date, from, to }: "não se consegue conferir"). Ler todas as horas possíveis fica para depois (docs/decisoes.md).
// · O TETO: se os estados passarem de MAX_STATES (não acontece numa escala verdadeira), a app não inventa: fica tudo incerto e o
//   aviso próprio cobre a escala toda (`many`).
// · (2.ª revisão independente, 2026-12-24.) UMA LEITURA TAMBÉM CRIA RECUPERAÇÕES: um código por cima de uma assistência pode ser a
//   chamada, que a acaba — o repouso passa a contar do fim dele (`CUT_BY_CALL`, no motor). Por isso "em que recuperações um código
//   pode mexer" são as da escala como está MAIS as que podem nascer de um corte (`poss`): contava-se só com as primeiras, e um
//   código sem as duas horas por cima de uma assistência deixava certo um aviso que ele pode desfazer.
// · O aviso próprio só existe quando o código pode CRIAR um aviso (toca numa recuperação possível, está fora da escala conhecida, ou
//   pode ser o 4.º irregular antes de uma recuperação que pode ficar abaixo das 60 h); e o troço dele acaba na recuperação que
//   existe SEJA O QUE FOR cada código (o que sobra dela, tirado o tempo que os códigos podem ocupar, ainda tem 36 h e 2 noites).
import { computeRecovery, nightClockOf } from '../ftl';
import { recoveryRows, recoveryStart, recoveryStep, recoveryEnd, recoveryEndOver, recoveryMonths, recoveryMonthStr, recoveryDaysVerdict, daysByMonth, fullLocalDays, localNightsIn, RECOVERY_RULES, CUT_BY_CALL } from '../ftl/calculators/recoveryCalculator';
import { hasUnknown, unknownReadings, withReading, withUnknownAs } from '../ftl/unknownCodes';

const DAY = 86400000;
const HOUR = 3600000;
const MAX_STATES = 2000;
// Um intervalo [a, b] (ms) é uma recuperação? 36 h com 2 noites locais (ORO.FTL.235(d)).
const isRecovery = (a, b) => b - a >= 36 * HOUR && localNightsIn(new Date(a), new Date(b)) >= 2;
const keyOf = (x) => `${x.type}|${x.date || ''}|${x.month || ''}`;
const isoOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayN = (iso) => Math.round(+new Date(`${String(iso).slice(0, 10)}T12:00:00`) / DAY);
const monthStart = (m) => +new Date(Math.floor(m / 12), m % 12, 1);
const lastDayOf = (m) => isoOf(new Date(Math.floor(m / 12), (m % 12) + 1, 0));
// O relógio de um serviço não depende dos outros serviços quando não há fusos (sem pernas) ou quando ele está na faixa da base.
const freeClock = (c) => !c || c.acclim == null || c.acclim === 'in';
const uniq = (xs) => [...new Set(xs)];
// OS 2 DIAS LOCAIS POR MÊS, num estado do varrimento: [máscara, a conta estreita mais baixa, a conta larga mais alta]. A máscara tem um
// bit por cada trio (estreita, larga, marca) que alguma leitura junta no estado dá — as duas contas cortadas em 2, que é o que a lei
// pede, por isso são 18 trios. O bit de um trio: (marca ? 9 : 0) + estreita × 3 + larga. Um mês por tocar é o trio (0, 0, sem marca).
// (Revisão independente, 2026-12-25.) O 4.º valor é `from`: o início do troço mais antigo que deu ao mês uma marca das 168 h (null =
// nenhuma) — a marca pode vir de longe do mês, e o aviso tem de saber de que códigos ela depende.
const M0 = [1, 0, 0, null];
const minFrom = (a, b) => (a == null ? (b == null ? null : b) : b == null ? a : Math.min(a, b));
const bump = (e, d) => {
  let mask = 0;
  for (let i = 0; i < 18; i++) if (e[0] & (1 << i)) mask |= 1 << ((i >= 9 || d[2] ? 9 : 0) + Math.min(2, Math.floor((i % 9) / 3) + d[0]) * 3 + Math.min(2, (i % 3) + d[1]));
  return [mask, e[1] + d[0], e[2] + d[1], minFrom(e[3], d[3])];
};

// A escala COMO ESTÁ (os códigos não são nada): as corridas por tipo de horário e aclimatação, e os avisos com a sua certeza.
function recoveryCore(duties = {}, ctx = {}) {
  const { postFlightMin = 0, base = null, baseAt = null, disruptiveType = null } = ctx || {};
  const known = disruptiveType === 'early' || disruptiveType === 'late' ? disruptiveType : null;
  const baseOf = (iso) => (typeof baseAt === 'function' ? baseAt(iso) : base) || null;
  const clocks = new Map();
  const clockOf = (s, date, i) => {
    const k = `${date}|${i}`;
    if (!clocks.has(k)) clocks.set(k, nightClockOf(s, { base: baseOf(date), date, duties }));
    return clocks.get(k);
  };
  const key = (x) => `${x.type}|${x.date}`;
  const runs = (known ? [known] : ['early', 'late']).map((type) => {
    const lo = computeRecovery(duties, { postFlightMin, base, baseAt, type, clockOf, acclim: 'lo' });
    const hi = lo.twoReads ? computeRecovery(duties, { postFlightMin, base, baseAt, type, clockOf, acclim: 'hi' }) : lo;
    return { type, lo: lo.issues, hi: hi.issues, loK: new Set(lo.issues.map(key)), hiK: new Set(hi.issues.map(key)), rows: lo.duties, rowsHi: hi.duties, recoveries: lo.recoveries };
  });
  const seen = new Map();
  for (const r of runs) for (const x of [...r.lo, ...r.hi]) if (!seen.has(key(x))) seen.set(key(x), x);
  const issues = [];
  for (const [k, x0] of seen) {
    // (O buraco de sítio na passagem para o matinal — `place`, ver o motor: não se sabe se é "na base". E os 2 dias locais 2 × por
    // mês quando as duas contas não concordam — `byCount`: depende de como se conta, `why: 'count'`.)
    const { byCount, ...x } = x0;
    if (runs.every((r) => r.loK.has(k))) { issues.push(x.place ? { ...x, uncertain: true, why: 'place' } : byCount ? { ...x, uncertain: true, why: 'count' } : { ...x, uncertain: false }); continue; }
    const acclimDiff = runs.some((r) => r.hiK.has(k) && !r.loK.has(k));
    const typeDiff = runs.length > 1 && (runs[0].loK.has(k) !== runs[1].loK.has(k) || runs[0].hiK.has(k) !== runs[1].hiK.has(k));
    issues.push({ ...x, uncertain: true, why: acclimDiff && typeDiff ? 'both' : acclimDiff ? 'acclim' : 'type' });
  }
  return { issues, runs, clockOf, clocks };
}

// AS CORRIDAS da escala como está, uma a uma (para o teste conferir os números por corrida): [{ type, acclim, issues }].
export function recoveryRuns(duties = {}, ctx = {}) {
  return recoveryCore(duties, { ...(ctx || {}), unknown: null }).runs.flatMap((r) => [{ type: r.type, acclim: 'lo', issues: r.lo }, { type: r.type, acclim: 'hi', issues: r.hi }]);
}

// Todos os avisos de recuperação da escala (o recoveryStatus, a Simulação e a importação usam este). `ctx` = { postFlightMin, base,
// baseAt, disruptiveType, unknown }. Sem códigos novos é a escala como está.
export function recoveryIssues(duties = {}, ctx = {}) {
  const core = recoveryCore(duties, ctx);
  const unknown = ctx && ctx.unknown;
  if (!hasUnknown(unknown)) return core.issues;
  const events = unknownReadings(unknown, duties, ctx || {});
  if (!events.length) return core.issues;
  return withReadings(duties, ctx || {}, core, events);
}

// UMA CORRIDA do varrimento (um tipo de horário, uma leitura da aclimatação). Devolve, ou null se os estados passarem do teto:
//   P — os avisos que ALGUMA leitura dá: chave → { x, from, to (o troço de que depende), as pontas dos números };
//   missing — os avisos da escala como está que ALGUMA leitura não dá;
//   finals — os estados finais: os meses que cada um cobre e, por mês, os 2 dias locais ([máscara, estreita mínima, larga máxima]).
function sweepRun({ duties, events, ropts, clockKnown, codeClock, baseOf, baseOfRaw, baseKeys, depAny, maxStates, disr }) {
  const items = [];
  recoveryRows(duties, { ...ropts, clockOf: clockKnown }).rows.forEach((row, k) => items.push({ row: { ...row, id: `k${k}` }, ev: -1, alt: 0, ord: k }));
  events.forEach((e, ei) => e.variants.forEach((v, vi) => v.rows.forEach((r, pi) => {
    const row = recoveryRows({ [r.iso]: r.s }, { ...ropts, clockOf: () => codeClock.get(r.s) }).rows[0];
    if (!row) return;
    if (row.disruptive) disr[ei] = true;
    items.push({ row: { ...row, id: `c${ei}.${vi}.${pi}` }, ev: ei, alt: vi + 1, ord: ei * 1000 + vi * 50 + pi });
  })));
  // Por ordem de início; a horas iguais, primeiro os serviços conhecidos e depois os códigos pela ordem em que estão guardados (a ordem
  // em que ficam escritos na escala — o motor ordena-os assim).
  items.sort((a, b) => (+a.row.start - +b.row.start) || ((a.ev >= 0) - (b.ev >= 0)) || (a.ord - b.ord));
  // A escolha de cada código vive no estado da 1.ª à última linha em que conta.
  const firstPos = events.map(() => Infinity), lastPos = events.map(() => -1);
  items.forEach((it, i) => { if (it.ev >= 0) { firstPos[it.ev] = Math.min(firstPos[it.ev], i); lastPos[it.ev] = Math.max(lastPos[it.ev], i); } });
  // Fora da faixa da base, o fuso a que se está aclimatado depende dos serviços dos 6 dias anteriores (e, sem nenhum serviço conhecido
  // antes, de haver algum): a escolha desses códigos fica no estado até essa linha, e o relógio dela refaz-se com eles.
  if (depAny) {
    const knownBefore = (iso) => { for (const d in duties) if (d < iso && duties[d] && !duties[d].deleted) return true; return false; };
    items.forEach((it, i) => {
      const c = it.ev >= 0 ? codeClock.get(it.row.s) : clockKnown(it.row.s, it.row.date, it.row.i);
      if (freeClock(c)) return;
      const dn = dayN(it.row.date), noBefore = !knownBefore(it.row.date);
      it.dep = [];
      events.forEach((e, ei) => {
        if (ei === it.ev) return;
        if (e.variants.some((v) => v.rows.some((r) => { const k = dn - dayN(r.iso); return (k >= 0 && k <= 6) || (noBefore && k > 0); }))) it.dep.push(ei);
      });
      for (const ei of it.dep) { firstPos[ei] = Math.min(firstPos[ei], i); lastPos[ei] = Math.max(lastPos[ei], i); }
    });
  }
  const memo = new Map();
  const flagged = (it, esc) => {
    const mk = `${it.row.id}|${it.dep.map((ei) => esc[ei] || 0).join(',')}`;
    let out = memo.get(mk);
    if (out) return out;
    const rows = [];
    for (const ei of it.dep) { const a = esc[ei] || 0; if (a > 0) rows.push(...events[ei].variants[a - 1].rows); }
    if (it.ev >= 0) rows.push(...events[it.ev].variants[it.alt - 1].rows);   // os outros dias do mesmo evento andam com ele
    const clock = nightClockOf(it.row.s, { base: baseOfRaw(it.row.date), date: it.row.date, duties: withReading(duties, rows) });
    const single = Array.isArray(it.row.s.extra) ? { ...it.row.s, extra: undefined } : it.row.s;
    const r = recoveryRows({ [it.row.date]: single }, { ...ropts, clockOf: () => clock }).rows[0] || it.row;
    out = { ...it.row, night: r.night, earlyStart: r.earlyStart, lateFinish: r.lateFinish, disruptive: r.disruptive, nightOrLate: r.nightOrLate, id: `${it.row.id}#${+r.night}${+r.earlyStart}${+r.lateFinish}${+r.disruptive}${+r.nightOrLate}` };
    if (it.ev >= 0 && out.disruptive) disr[it.ev] = true;
    memo.set(mk, out);
    return out;
  };

  const P = new Map();
  const note = (x, w, row) => {
    const k = keyOf(x), from = w && w.from != null ? w.from : +row.start, to = w && w.to != null ? w.to : +row.end;
    let e = P.get(k);
    if (!e) P.set(k, e = { x, from, to, hLo: Infinity, hHi: -Infinity, dLo: Infinity, dHi: -Infinity, limLo: Infinity });
    if (from < e.from) e.from = from;
    if (to > e.to) e.to = to;
    if (x.hours != null) { e.hLo = Math.min(e.hLo, x.hours); e.hHi = Math.max(e.hHi, x.hours); }
    if (x.disruptive != null) { e.dLo = Math.min(e.dLo, x.disruptive); e.dHi = Math.max(e.dHi, x.disruptive); }
    if (x.limit) e.limLo = Math.min(e.limLo, +x.limit);
    return k;
  };
  // O estado de uma leitura: `c` o do motor (sem os meses), `esc` as escolhas que ainda contam, `mm` { mês: [máscara, mín, máx] } (ver M0) e
  // `miss` os avisos da escala como está que este caminho ainda não deu.
  const sigOf = (s) => {
    const c = s.c, p = c.p;
    let esc = ''; for (const k in s.esc) esc += `${k}:${s.esc[k]},`;
    let open = ''; for (const e of c.open) open += `${e[0]}${e[1] ? 'd' : ''},`;
    return `${p ? p.id : ''}|${c.uk ? c.uk.id : ''}|${c.anc == null ? '' : c.anc}|${c.late || ''}|${c.n}|${open}|${c.first == null ? '' : c.anc == null ? `${+c.first}/${c.late0 || ''}` : recoveryMonths(c)[0]}|${esc}`;
  };
  const merge = (a, b) => {
    let mm = a.mm;
    if (a.mm !== b.mm) {
      mm = { ...a.mm };
      for (const ym of uniq([...Object.keys(a.mm), ...Object.keys(b.mm)])) { const x = a.mm[ym] || M0, y = b.mm[ym] || M0; mm[ym] = [x[0] | y[0], Math.min(x[1], y[1]), Math.max(x[2], y[2]), minFrom(x[3], y[3])]; }
    }
    let miss = a.miss;
    if (b.miss !== a.miss) for (const k of b.miss) if (!miss.has(k)) { if (miss === a.miss) miss = new Set(miss); miss.add(k); }
    // O troço de que um aviso futuro depende: o mais largo dos dois (o início da recuperação que serve de âncora, o fim da linha que passa as 168 h).
    const c = (a.c.ancFrom !== b.c.ancFrom || a.c.lateEnd !== b.c.lateEnd)
      ? { ...a.c, ancFrom: a.c.ancFrom == null || b.c.ancFrom == null ? (a.c.ancFrom == null ? b.c.ancFrom : a.c.ancFrom) : Math.min(a.c.ancFrom, b.c.ancFrom), lateEnd: a.c.lateEnd == null || b.c.lateEnd == null ? (a.c.lateEnd == null ? b.c.lateEnd : a.c.lateEnd) : Math.max(a.c.lateEnd, b.c.lateEnd) }
      : a.c;
    return { c, esc: a.esc, mm, miss };
  };
  const NO_MONTHS = {};
  const step = (s, row) => {
    let miss = s.miss;
    const c = recoveryStep(s.c, row, (x, w) => {
      const k = note(x, w, row);
      if (miss.has(k)) { if (miss === s.miss) miss = new Set(miss); miss.delete(k); }
    }, { baseOf });
    let mm = s.mm;
    for (const ym in c.months) mm = { ...mm, [ym]: bump(mm[ym] || M0, c.months[ym]) };       // (o passo parte sem meses: o que traz é só o que esta linha juntou)
    // Um código que já acabou antes desta linha começar não volta a contar (o repouso conta do fim mais tardio — ver recoveryGap).
    return { c: { ...c, months: NO_MONTHS, uk: c.uk && +c.uk.end > +row.start ? c.uk : null }, esc: s.esc, mm, miss };
  };
  let states = new Map();
  { const s0 = { c: { ...recoveryStart(), months: NO_MONTHS }, esc: {}, mm: {}, miss: baseKeys }; states.set(sigOf(s0), s0); }
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    for (let ei = 0; ei < events.length; ei++) if (firstPos[ei] === i) {
      const open = new Map();
      for (const s of states.values()) for (let a = 0; a <= events[ei].variants.length; a++) { const n = { ...s, esc: { ...s.esc, [ei]: a } }; open.set(sigOf(n), n); }
      states = open;
    }
    const next = new Map();
    for (const s of states.values()) {
      let ns = s;
      if (it.ev < 0 || s.esc[it.ev] === it.alt) ns = step(s, it.dep ? flagged(it, s.esc) : it.row);
      let esc = ns.esc, cut = false;
      for (let ei = 0; ei < events.length; ei++) if (lastPos[ei] === i && ei in esc) { if (!cut) { esc = { ...esc }; cut = true; } delete esc[ei]; }
      if (cut) ns = { ...ns, esc };
      const k = sigOf(ns), o = next.get(k);
      next.set(k, o ? merge(o, ns) : ns);
    }
    states = next;
    if (states.size > maxStates) return null;
  }
  const finals = [], missing = new Set();
  for (const s of states.values()) {
    let miss = s.miss;
    recoveryEnd(s.c, (x, w) => {
      if (x.type === 'recoveryDays') return;     // os meses contam-se em `mm`
      const k = note(x, w, s.c.p);
      if (miss.has(k)) { if (miss === s.miss) miss = new Set(miss); miss.delete(k); }
    });
    for (const k of miss) missing.add(k);
    const [m0, m1] = recoveryMonths(s.c);
    // As 168 h que ficaram por fechar no fim também marcam os seus meses (como no recoveryEnd).
    let mm = s.mm;
    const over = recoveryEndOver(s.c);
    if (over) for (let m = Math.max(over[0], m0); m <= Math.min(over[1], m1); m++) { const ym = recoveryMonthStr(m); mm = { ...mm, [ym]: bump(mm[ym] || M0, [0, 0, true, over[2]]) }; }
    finals.push({ m0, m1, mm });
  }
  return { P, missing, finals };
}

// Os avisos com as leituras independentes de cada código (`events` = unknownReadings).
function withReadings(duties, ctx, core, events) {
  const { postFlightMin = 0, base = null, baseAt = null } = ctx;
  const baseOfRaw = (iso) => (typeof baseAt === 'function' ? baseAt(iso) : base) || null;
  const baseOf = typeof baseAt === 'function' ? (iso) => String(baseAt(iso) || '').trim().toUpperCase() : null;
  const maxStates = ctx.maxStates > 0 ? ctx.maxStates : MAX_STATES;
  const codeClock = new Map();
  for (const e of events) for (const v of e.variants) for (const r of v.rows) codeClock.set(r.s, nightClockOf(r.s, { base: baseOfRaw(r.iso), date: r.iso, duties }));
  const clocks = [...core.clocks.values(), ...codeClock.values()];
  const depAny = clocks.some((c) => !freeClock(c));
  // Há duas leituras da aclimatação ('lo' e 'hi')? Com relógios que dependem dos códigos pode passar a haver: correm-se as duas.
  const two = depAny || clocks.some((c) => c && Array.isArray(c.shifts) && c.shifts.length > 1 && c.either === false);
  const disr = events.map((e) => !!e.loose);       // o código pode ser um serviço irregular? (sem as duas horas, não se sabe: sim)
  const runs = [];
  for (const cr of core.runs) for (const acclim of (two ? ['lo', 'hi'] : ['lo'])) {
    const mine = acclim === 'lo' ? cr.lo : cr.hi;
    const baseKeys = new Set(mine.filter((x) => x.type !== 'recoveryDays').map(keyOf));
    const r = sweepRun({ duties, events, ropts: { postFlightMin, base, baseAt, type: cr.type, acclim }, clockKnown: core.clockOf, codeClock, baseOf, baseOfRaw, baseKeys, depAny, maxStates, disr });
    if (!r) return tooMany(duties, ctx, core, events);
    runs.push({ ...r, baseKeys });
  }

  // ── De que códigos depende um aviso ──
  const rows = core.runs[0].rows, recs = core.runs[0].recoveries;      // a escala como está: as linhas e as recuperações (não mudam com o tipo)
  const firstMs = rows.length ? +rows[0].start : Infinity, lastMs = rows.length ? Math.max(...rows.map((r) => +r.end)) : -Infinity;
  const pad = depAny ? 6 * DAY : 0;                                    // um código sem horas também mexe nos relógios dos 6 dias seguintes
  const touches = (e, a, b, loose) => e.lo <= b && (e.hi + (loose ? pad : 0)) >= a;
  // AS RECUPERAÇÕES QUE PODEM EXISTIR. As da escala como está — uma leitura encurta-as, parte-as ou tira-as — e as que NASCEM de um
  // corte: um código que começa por cima de uma assistência (ou reserva) `K` pode ser o serviço da chamada, e o repouso passa a contar
  // do fim dele. O mais que daí pode nascer é [início de K, início da linha conhecida seguinte] (sem linha seguinte: até ao último
  // código). Serve também para a recuperação que já existia e passa a começar mais cedo (as 168 h medem-se ao INÍCIO dela).
  const full = recoveryRows(duties, { postFlightMin, base, baseAt, type: core.runs[0].type, clockOf: core.clockOf, acclim: 'lo' }).rows;   // as mesmas linhas, com o tipo de serviço
  const born = [];
  full.forEach((K, k) => {
    if (!CUT_BY_CALL.has(K.kind) || !events.some((e) => Math.max(e.lo, +K.start) < Math.min(e.hi, +K.end))) return;
    const N = k + 1 < full.length ? +full[k + 1].start : Math.max(...events.map((e) => e.hi));
    if (isRecovery(+K.start, N)) born.push({ start: +K.start, end: N });
  });
  const asIs = recs.map((r) => ({ start: +r.start, end: +r.end }));
  const poss = [...asIs, ...born];
  const gap36 = events.map((e) => poss.some((r) => touches(e, r.start, r.end, e.loose)));
  const outside = events.map((e) => e.lo < firstMs || e.hi > lastMs);  // fora da escala conhecida pode criar intervalos que ela não tem
  const winOf = (k) => { let from = Infinity, to = -Infinity, limLo = Infinity; for (const r of runs) { const e = r.P.get(k); if (e) { from = Math.min(from, e.from); to = Math.max(to, e.to); limLo = Math.min(limLo, e.limLo); } } return { from, to, limLo }; };
  // O código pode ser o serviço da CHAMADA de uma assistência (ou reserva): começa por cima dela. É a única maneira de um código DAR
  // tempo livre — a assistência acaba quando ele começa, e o repouso passa a contar do fim dele.
  const calls = events.map((e) => full.some((K) => CUT_BY_CALL.has(K.kind) && Math.max(e.lo, +K.start) < Math.min(e.hi, +K.end)));
  // A JANELA DE UM MÊS: os dias à volta dele em que um código pode mexer nas duas contas — 3 dias antes (o repouso que acaba no mês
  // vale pelos seus dias todos: um código até 3 dias antes pode baixá-lo de 2 para 1) e 3 depois (o mesmo para o que começa no mês) —
  // alargada para trás até ao início do troço que lhe deu uma marca das 168 h (`from`: pode vir de longe).
  const monthWin = (m) => { const q = months.get(m); return { from: Math.min(monthStart(m) - 3 * DAY, q && q.from != null ? q.from : Infinity), to: monthStart(m + 1) + 3 * DAY }; };
  // `undo` = a pergunta é "este código pode DESFAZER o aviso?" (o `settle`): mais um irregular nunca tira o aviso das 60 h — só mexer numa
  // recuperação, ou nos relógios dos serviços seguintes (fora da faixa da base).
  // Nos 2 dias locais (`sureBad` = a falta é certa: nem a conta larga chega a 2): só mais dias livres a desfazem. Um código dentro de um
  // repouso só o pode encurtar ou partir, e isso nunca sobe a conta larga (⌊a/2⌋ + ⌊b/2⌋ ≤ ⌊(a+b)/2⌋): só conta o que pode ser a chamada
  // de uma assistência (`calls`), ou o que está fora da escala conhecida. (Revisão independente, 2026-12-25: contava qualquer código
  // por cima de uma recuperação com 2 dias locais, e uma falta certa a todas as horas saía "incerta".) Fora disso conta qualquer
  // recuperação: uma de 1 dia é a que "podia ter sido aumentada" (a marca do mês — recoveryDaysVerdict), e um código por cima dela pode
  // tirá-la, ou criar outra ao partir um repouso comprido.
  const matters = (ei, type, w, undo = false, sureBad = false) => {
    const e = events[ei];
    if (!touches(e, w.from, w.to, e.loose)) return false;
    if (type === 'recovery168') return gap36[ei] || outside[ei] || e.hi > w.limLo;          // tira (ou cria) uma recuperação, ou é a linha que passa as 168 h
    if (type === 'recovery60') return gap36[ei] || outside[ei] || (undo ? depAny : disr[ei]);   // mexe numa recuperação, ou é mais um irregular
    if (type === 'recoveryDays') return (sureBad ? calls[ei] : gap36[ei]) || outside[ei];
    return true;                                                                            // a noite local, a mudança de base: está entre os dois serviços
  };
  // Os códigos de que um aviso depende. `unkOpen` = um deles não tem as duas horas: os números do aviso não são exatos.
  // `also` = códigos que decidem sem estar na janela (os que fazem o mês ficar coberto pela escala); `alone` = só esses contam.
  const codesOf = (x, w, onlyLoose = false, also = null, alone = false) => {
    let es = events.map((e, ei) => ei).filter((ei) => (!onlyLoose || events[ei].loose) && matters(ei, x.type, w, onlyLoose, onlyLoose && !x.uncertain));
    if (also && also.length) es = uniq(alone ? also : [...es, ...also]).sort((a, b) => a - b);
    if (!es.length && !onlyLoose) es = events.map((e, ei) => ei).filter((ei) => touches(events[ei], w.from, w.to, false));
    if (!es.length && !onlyLoose) es = events.map((e, ei) => ei);
    if (!es.length) return null;
    const d = dayN(x.date || `${x.month}-15`);
    const near = es.reduce((b, ei) => (Math.abs(dayN(events[ei].iso) - d) < Math.abs(dayN(events[b].iso) - d) ? ei : b), es[0]);
    return { unkCode: events[near].code, unkCodes: uniq(es.map((ei) => events[ei].code)), ...(es.some((ei) => events[ei].loose) ? { unkOpen: true } : {}) };
  };
  const doubt = (x, w, why = null, also = null, alone = false) => ({ ...x, uncertain: true, why: why || (x.uncertain && x.why ? x.why : 'unknown'), ...codesOf(x, w, false, also, alone) });   // (a dúvida que já lá estava não se apaga)
  // As pontas dos números, quando mudam COM A LEITURA DOS CÓDIGOS. As horas de uma recuperação não dependem da corrida: se há duas pontas,
  // é da leitura. Os irregulares dependem também do tipo de horário (4 num, 5 no outro): só se dão as pontas se, dentro de alguma
  // corrida, a conta mudar com a leitura (2.ª revisão, V3: um código que não mexia em nada fazia aparecer "4 a 5").
  const numbers = (k) => {
    let hLo = Infinity, hHi = -Infinity, dLo = Infinity, dHi = -Infinity, dVar = false;
    for (const r of runs) { const e = r.P.get(k); if (e) { hLo = Math.min(hLo, e.hLo); hHi = Math.max(hHi, e.hHi); dLo = Math.min(dLo, e.dLo); dHi = Math.max(dHi, e.dHi); if (e.dLo < e.dHi) dVar = true; } }
    return { ...(hLo < hHi ? { hoursLo: hLo, hoursHi: hHi } : {}), ...(dVar ? { disruptiveLo: dLo, disruptiveHi: dHi } : {}) };
  };
  // Igual em todas as leituras escritas, mas um código sem as duas horas pode mudá-lo a horas que não se leram → não é certo. Se já era
  // incerto por outro motivo (o tipo de horário, a aclimatação), o motivo fica e junta-se o código.
  const settle = (x, w) => {
    const c = codesOf(x, w, true);
    if (!c) return x;
    return x.uncertain ? { ...x, ...c } : { ...x, uncertain: true, why: 'unknown', ...c };
  };

  // ── Os 2 dias locais 2 × por mês: por mês, o veredicto de cada leitura (recoveryDaysVerdict) em todos os estados finais ──
  // (As recuperações não mudam com o tipo de horário nem com a aclimatação: basta a 1.ª corrida.)
  const finals = runs[0].finals;
  let mLo = Infinity, mHi = -Infinity;
  for (const f of finals) if (f.m0 <= f.m1) { mLo = Math.min(mLo, f.m0); mHi = Math.max(mHi, f.m1); }
  // n.º do mês → { ok, open, bad (alguma leitura dá esse veredicto), possible, lo, hi, from (o início da marca das 168 h mais antiga),
  //   part (alguma leitura não cobre o mês), inKinds (quantos veredictos diferentes dão as leituras que o cobrem) }
  const months = new Map();
  for (let m = mLo; m <= mHi; m++) {
    const ym = recoveryMonthStr(m);
    let ok = false, okIn = false, open = false, bad = false, part = false, lo = Infinity, hi = -Infinity, from = null;
    for (const f of finals) {
      if (!(f.m0 <= m && m <= f.m1)) { ok = true; part = true; continue; }       // esta leitura não cobre o mês por inteiro: não dá aviso
      const e = f.mm[ym] || M0;
      for (let i = 0; i < 18; i++) if (e[0] & (1 << i)) { const v = recoveryDaysVerdict(Math.floor((i % 9) / 3), i % 3, i >= 9); if (v === 'ok') { ok = true; okIn = true; } else if (v === 'open') open = true; else bad = true; }
      lo = Math.min(lo, e[1]); hi = Math.max(hi, e[2]); from = minFrom(from, e[3]);
    }
    months.set(m, { ok, open, bad, possible: open || bad, lo, hi, from, part, inKinds: okIn + open + bad });
  }
  const monthNum = (ym) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;
  // OS CÓDIGOS QUE PODEM FAZER O MÊS FICAR COBERTO pela escala (só se avalia o mês com serviços antes e depois dele): os que podem ser
  // um serviço num mês anterior, quando a escala conhecida não começa antes do mês, ou num mês seguinte, quando não acaba depois.
  // (Revisão independente, 2026-12-25: a escala acaba a 30/11 e um código a 5/12 cobre novembro — quem decide é ele, e o aviso dizia
  // outro código, de dentro do mês, que não mudava nada.)
  const ymOfMs = (t) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
  const knownM0 = rows.length ? ymOfMs(firstMs) : Infinity, knownM1 = rows.length ? Math.max(...rows.map((r) => ymOfMs(+r.start))) : -Infinity;
  const covers = (m) => events.map((e, ei) => ei).filter((ei) => events[ei].variants.some((v) => v.rows.some((r) => { const k = monthNum(String(r.iso)); return (k < m && knownM0 >= m) || (k > m && knownM1 <= m); })));
  // Todas as leituras dão o mesmo veredicto (a falta certa, ou a conta em aberto) → fica como é, e só um código sem as duas horas o
  // pode pôr em dúvida; senão depende dos códigos:
  //   · sem NENHUMA leitura com a falta certa, o motivo é a CONTA, e o código junta-se a ela — com o código lido da pior maneira o mês
  //     continua só incerto (revisão independente, 2026-12-25: dizia-se "depende de um código", como se bastasse sabê-lo);
  //   · com alguma, o motivo é o código (e a conta que já lá estava não se apaga);
  //   · se o que muda é só o mês ficar ou não coberto pela escala, quem decide são os códigos que o cobrem (e os sem as duas horas que
  //     ainda possam mexer na conta).
  const daysIssue = (x, m) => {
    const q = months.get(m), w = monthWin(m);
    const y = { ...x, ...(q.lo < q.hi ? { countLo: q.lo, countHi: q.hi } : {}) };
    if (q.ok + q.open + q.bad === 1) return settle(y, w);
    const cov = q.part ? covers(m) : [];
    const onlyCover = cov.length > 0 && q.inKinds === 1;
    const more = onlyCover ? events.map((e, ei) => ei).filter((ei) => events[ei].loose && matters(ei, 'recoveryDays', w, true, q.bad)) : [];
    return doubt(y, w, q.bad ? null : 'count', [...cov, ...more], onlyCover);
  };

  const out = [], seen = new Set();
  for (const x of core.issues) {
    const k = keyOf(x); seen.add(k);
    if (x.type === 'recoveryDays') { const m = monthNum(x.month), q = months.get(m); if (q && q.possible) out.push(daysIssue(x, m)); continue; }
    // Igual em todas as leituras (em cada corrida: ou todas o dão, ou nenhuma) → fica como está; senão depende dos códigos.
    const same = runs.every((r) => (r.baseKeys.has(k) ? !r.missing.has(k) : !r.P.has(k)));
    const w = winOf(k), y = { ...x, ...numbers(k) };
    out.push(same ? settle(y, w) : doubt(y, w));
  }
  const fresh = new Map();
  for (const r of runs) for (const [k, e] of r.P) if (!seen.has(k) && !fresh.has(k)) fresh.set(k, e.x);
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : RECOVERY_RULES.indexOf(a.type) - RECOVERY_RULES.indexOf(b.type));
  for (const x of [...fresh.values()].sort(byDate)) { const k = keyOf(x); out.push(doubt({ ...x, uncertain: false, ...numbers(k) }, winOf(k))); }
  for (const [m, q] of months) {
    const ym = recoveryMonthStr(m), date = lastDayOf(m);
    if (!q.possible || seen.has(`recoveryDays|${date}|${ym}`)) continue;
    out.push(daysIssue({ type: 'recoveryDays', month: ym, count: q.lo, date, uncertain: false }, m));
  }

  // ── O aviso próprio: os troços com um código sem as duas horas não se conseguem conferir ──
  const loose = events.map((e, ei) => ei).filter((ei) => events[ei].loose);
  if (loose.length) {
    // AS RECUPERAÇÕES FIXAS: existem SEJA O QUE FOR cada código, e o que vem antes delas não chega ao que vem depois. É fixa a que,
    // tirado o tempo todo que os códigos que lhe tocam podem ocupar, ainda acaba com um bocado de 36 h e 2 noites (`t0` = onde ele
    // começa): a recuperação seguinte conta sempre do fim dela. (2.ª revisão, L2: bastava um código de 6.ª feira à tarde tocar no fim
    // de semana para ele deixar de separar, e o troço ia até ao fim da escala.)
    const fixed = [];
    for (const r of asIs) {
      let t0 = r.start;
      for (const e of events) if (touches(e, r.start, r.end, e.loose)) t0 = Math.max(t0, e.hi + (e.loose ? pad : 0));
      if (t0 < r.end && isRecovery(t0, r.end)) fixed.push({ ...r, t0 });
    }
    const seg = (e) => { let j = 0; while (j < fixed.length && fixed[j].end <= e.lo) j++; return j; };
    const groups = new Map();
    for (const ei of loose) { const j = seg(events[ei]); (groups.get(j) || groups.set(j, []).get(j)).push(ei); }
    const firstDate = rows.length ? rows[0].date : null, lastDate = rows.length ? rows[rows.length - 1].date : null;
    const rowsOf = (e) => Math.max(...e.variants.map((v) => v.rows.length));
    // Os serviços conhecidos que podem ser irregulares (nalguma corrida; fora da faixa da base os relógios mexem com os códigos: todos).
    const irregular = (k) => depAny || core.runs.some((r) => (r.rows[k] && r.rows[k].disruptive) || (r.rowsHi[k] && r.rowsHi[k].disruptive));
    // As recuperações com 2 dias locais DENTRO do mês `m` SEJA O QUE FOR cada código: o que sobra delas (como nas fixas), tirado o tempo
    // todo que os códigos que lhes tocam podem ocupar, ainda tem 2 dias locais inteiros, e o mais que o repouso pode ser — contando com
    // a assistência antes dele cortada por uma chamada (`reach`) — tem os dias inteiros TODOS em `m` (a conta estreita só conta o
    // repouso que está todo dentro do mês). Com 2 ou mais, a conta estreita do mês não desce de 2, e o mês não dá aviso.
    const reach = (r) => born.reduce((a, b) => (b.end > r.start && b.start < r.end ? Math.min(a, b.start) : a), r.start);
    const guaranteed = (m) => asIs.filter((r) => {
      const r0 = reach(r);
      let t0 = r.start;
      for (const e of events) if (touches(e, r0, r.end, e.loose)) t0 = Math.max(t0, e.hi + (e.loose ? pad : 0));
      if (t0 >= r.end) return false;
      if (fullLocalDays(new Date(t0), new Date(r.end)).n < 2) return false;
      const all = fullLocalDays(new Date(r0), new Date(r.end));
      return daysByMonth(all.first, all.n).every(([mm]) => mm === m);
    }).length;
    for (const [j, es] of [...groups].sort((a, b) => a[0] - b[0])) {
      const inSeg = events.filter((e) => seg(e) === j);
      const segFrom = j >= 1 ? fixed[j - 1].end : -Infinity, segTo = j < fixed.length ? fixed[j].start : Infinity;
      // O CÓDIGO PODE CRIAR UM AVISO? (2.ª revisão, L4.) Sim se toca numa recuperação possível ou está fora da escala conhecida. Senão, só
      // sendo mais um irregular (CS FTL.1.235(a)(2)): é preciso haver uma recuperação antes, 4 irregulares possíveis no troço com ele, e
      // à frente uma recuperação que possa ficar abaixo das 60 h. A mudança de base já sai das leituras escritas.
      // A NOITE LOCAL (CS FTL.1.235(a)(1)) também sai delas — o código noturno de madrugada ('dawn') ou tardio ('late') antes de um
      // matinal, o código matinal ('early') depois de um tardio (o oráculo com amostras apontadas, 2026-12-24) — menos em dois casos:
      //   · o código por cima de uma assistência (ou reserva) que tem lá dentro um PSV matinal conhecido (`canNight`): se o código
      //     começar JÁ dentro dela é ele o serviço da chamada, e o matinal passa a ser outro período de serviço, sem noite local;
      //     começado antes dela, não. Depende da hora a que começa, que não se leu;
      //   · fora da faixa da base (`depAny`): a hora do código mexe nos relógios dos serviços seguintes, e as horas não se enumeram.
      // Nos dois, o troço fica por conferir.
      const earlyAny = (k) => core.runs.some((r) => (r.rows[k] && r.rows[k].earlyStart) || (r.rowsHi[k] && r.rowsHi[k].earlyStart));
      const canNight = (ei) => {
        const e = events[ei];
        return full.some((K) => CUT_BY_CALL.has(K.kind) && +K.start < e.hi && +K.end > e.lo
          && full.some((b, k) => !CUT_BY_CALL.has(b.kind) && b.fdp && +b.start > +K.start && +b.start < +K.end && +b.start > e.lo && earlyAny(k)));
      };
      const can60 = (ei) => {
        const e = events[ei];
        if (!(j >= 1 || poss.some((r) => r.start < e.hi) || events.some((x) => x.lo < firstMs))) return false;
        const shortAhead = (j < fixed.length ? fixed[j].end - fixed[j].t0 < 60 * HOUR : events.some((x) => x.hi > lastMs))
          || poss.some((r) => r.end > e.lo && r.start < segTo && !fixed.some((f) => f.end === r.end));
        if (!shortAhead) return false;
        let n = rowsOf(e);
        full.forEach((row, k) => { if (+row.start >= segFrom && +row.start < segTo && irregular(k)) n++; });
        events.forEach((x, xi) => { if (xi !== ei && disr[xi] && seg(x) === j) n += rowsOf(x); });
        return n >= 4;
      };
      if (!depAny && !es.some((ei) => gap36[ei] || outside[ei] || can60(ei) || canNight(ei))) continue;
      let from = j >= 1 ? isoOf(fixed[j - 1].end) : [firstDate, ...inSeg.map((e) => isoOf(e.lo))].filter(Boolean).sort()[0];
      // … até à recuperação fixa seguinte. Os avisos do troço caem até ao serviço que acaba nela (as 168 h, a noite local); só o das 60 h
      // cai no serviço a SEGUIR a ela — e só se o que sobra dela tiver menos de 60 h (com 60 h ou mais, nenhum código a põe em falta).
      const fixedTo = (r) => isoOf(r.end - r.t0 >= 60 * HOUR ? r.t0 : r.end);
      let to = j < fixed.length ? fixedTo(fixed[j]) : [lastDate, ...inSeg.map((e) => isoOf(e.hi))].filter(Boolean).sort().pop();
      // Os 2 dias locais: um código sem horas pode tirar até 2 recuperações à conta estreita do mês (encurta a de antes e a de depois), ou
      // deixar uma recuperação curta onde havia um repouso comprido (a marca). Se com isso o mês pode passar a dar aviso e o aviso dele
      // não está já aqui, o troço vai até ao fim desse mês (é a data do aviso) — menos quando as recuperações em que nenhum código toca
      // já chegam (2.ª revisão, L3: o troço ia ao fim do mês sem a conta poder descer de 2).
      for (const [m, q] of months) {
        if (q.possible) continue;
        const w = monthWin(m), k = loose.filter((ei) => matters(ei, 'recoveryDays', w)).length;
        if (k && q.lo - 2 * k < 2 && es.some((ei) => matters(ei, 'recoveryDays', w)) && guaranteed(m) < 2 && lastDayOf(m) > to) to = lastDayOf(m);
      }
      const codes = uniq(es.map((ei) => events[ei].code));
      if (from > to) from = to;
      // `loose`: o que falta aos códigos do troço — só a hora de fim ('noEnd') ou as horas ('noTimes').
      out.push({ type: 'recoveryUnread', date: events[es[0]].iso, from, to, uncertain: true, why: 'unknown', unkCode: codes[0], unkCodes: codes, loose: es.every((ei) => events[ei].loose === 'noEnd') ? 'noEnd' : 'noTimes' });
    }
  }
  return out;
}

// O TETO: leituras a mais para as juntar. Não se inventa: o que as leituras de conjunto dão (todos nada, todos em terra, todos voo, cedo,
// tarde e de madrugada) fica INCERTO, e o aviso próprio cobre a escala toda.
function tooMany(duties, ctx, core, events) {
  const kinds = [['office', null], ['flight', null], ...(events.some((e) => e.loose === 'noTimes') ? [['flight', 'early'], ['flight', 'late'], ['flight', 'dawn']] : [])];
  const noUnk = { ...ctx, unknown: null };
  const codes = uniq(events.map((e) => e.code));
  const dayOf = (x) => dayN(x.date || `${x.month}-15`);
  const near = (x) => events.reduce((b, e) => (Math.abs(dayN(e.iso) - dayOf(x)) < Math.abs(dayN(b.iso) - dayOf(x)) ? e : b), events[0]).code;
  const doubt = (x) => ({ ...x, uncertain: true, why: x.uncertain && x.why ? x.why : 'unknown', unkCode: near(x), unkCodes: codes });
  const out = core.issues.map(doubt), seen = new Set(core.issues.map(keyOf));
  for (const [kind, noTimes] of kinds) for (const x of recoveryCore(withUnknownAs(duties, ctx.unknown, kind, { ...ctx, noTimes }), noUnk).issues) { const k = keyOf(x); if (seen.has(k)) continue; seen.add(k); out.push(doubt(x)); }
  const rows = core.runs[0].rows;
  const from = [rows.length ? rows[0].date : null, isoOf(Math.min(...events.map((e) => e.lo)))].filter(Boolean).sort()[0];
  const to = [rows.length ? rows[rows.length - 1].date : null, isoOf(Math.max(...events.map((e) => e.hi)))].filter(Boolean).sort().pop();
  out.push({ type: 'recoveryUnread', date: events[0].iso, from, to, uncertain: true, why: 'unknown', many: true, unkCode: codes[0], unkCodes: codes });
  return out;
}
