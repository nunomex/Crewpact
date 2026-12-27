// SIMULAÇÃO — "Posso aceitar este serviço?" (auditoria dos cálculos, bloco 2 / S7, 2026-11-06). Módulo PURO (golden:
// scripts/simulation.test.js). O serviço simulado entra na escala (`duties`) e verifica-se tudo o que a lei pede a uma escala
// com ele — com os MESMOS cálculos do Início, do Detalhe e do dayLog (nada é calculado aqui pela segunda vez):
//   • PSV do serviço (ORO.FTL.205): o do seu bloco do dia (dois serviços com menos de um repouso entre eles são um PSV
//     repartido, CS FTL.1.220); o herói mostra este mesmo resultado (A-248);
//   • o dia SOMADO (A-244): 'replace' (a App) — o simulado fica no lugar do serviço principal guardado e os outros serviços do
//     dia continuam a contar; 'append' — junta-se aos do dia; { replaceExtra: i } — fica no lugar do i-ésimo extra;
//     `sim.extra` (array) — o dia é este (candidatos do import);
//   • os OUTROS dias que o simulado muda (ex.: o 3.º prolongamento em 7 dias, ORO.FTL.205(d)(1));
//   • repouso antes e depois (ORO.FTL.235(a)/(b), CS 235(b)(3)) — a regra do "Tenho descanso?" (A-242);
//   • recuperação (ORO.FTL.235(d), CS FTL.1.235(a), CS FTL.1.200(b)) — os avisos que o simulado cria ou que caem no dia (A-243);
//   • 4 setores por serviço em noites seguidas (CS FTL.1.205(a)(1)) (A-245);
//   • todos os períodos do ORO.FTL.210 que contêm o dia, para trás e para a frente (A-165);
//   • os limites do acordo da TAP, o mais apertado (A-258).
// Sem um facto de que a lei precisa → "incerto" com o que falta, nunca um valor inventado ("a lei é que manda").
import { reconcileDayLog, dayFtlFromDuties, ftlForDuty, fatigueFromDuty, fatigueFromBlock, limitsAround, localNightsIn, isFdpDuty, parseHhmm, durationMin, nightClockOf } from '../ftl';
import { NIGHT_SECTOR_LIMIT } from '../ftl/rules/fdpRules';
import { restAround, restBeforeSure, recoveryIssues } from './today';
import { fdpForDuty, evaluateTapLimits } from '../ae/tapLimits';
import { isProblem, fmtClock, clauseShort, ruleTitle } from './tapLimitsText';
import { unknownsText } from './ftlUnknowns';
import { NONFLIGHT_KINDS } from './calendarParse';
import { durHM, durText } from './duration';
import { placeGaps } from './placeGap';
import { unknownMaybe, unknownLoose, incompleteSpans, unknownByDay } from '../ftl/unknownCodes';
import { codeHours } from './codeText';

// A regra de cada aviso (o artigo; onde é o acordo, a cláusula vai no próprio aviso).
export const SIM_RULES = {
  fdp: 'ORO.FTL.205(b)', fdpOther: 'ORO.FTL.205', standby: 'CS FTL.1.225',
  restBefore: 'ORO.FTL.235(a)/(b)', restAfter: 'ORO.FTL.235(a)/(b)', rotationNights: 'CS FTL.1.235(b)(3)',
  recovery168: 'ORO.FTL.235(d)', recovery60: 'CS FTL.1.235(a)(2)', transitionNight: 'CS FTL.1.235(a)(1)',
  recoveryDays: 'ORO.FTL.235(d)', baseChange: 'CS FTL.1.200(b)', recoveryUnread: 'ORO.FTL.235(d)',
  nightSectors: 'CS FTL.1.205(a)(1)', limit: 'ORO.FTL.210',
  placeGap: 'ORO.FTL.235(a)/(b)', dayCode: 'ORO.FTL.225 · ORO.FTL.105(12)',
};

const SIM = '_sim';   // marca o serviço simulado dentro da escala hipotética (não sai deste módulo)
const isoOf = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const addDays = (iso, n) => { const [y, m, d] = String(iso).split('-').map(Number); return isoOf(new Date(y, m - 1, d + n, 12)); };
const at = (iso, min) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d, 0, min, 0, 0); };

// O dia hipotético com o simulado. Ver os modos no topo.
export const hypoDay = (sim, existing, mode = 'replace') => {
  const { duty_date: _d, extra: simExtra, ...rest } = sim || {};
  const me = { ...rest, [SIM]: true };
  const ex = existing && !existing.deleted ? existing : null;
  if (Array.isArray(simExtra)) return { ...me, extra: simExtra.length ? simExtra : null };
  if (mode === 'append' && ex) return { ...ex, extra: [...(ex.extra || []), me] };
  if (mode && typeof mode === 'object' && mode.replaceExtra != null && ex) {
    const extra = (ex.extra || []).slice(); extra[mode.replaceExtra] = me;
    return { ...ex, extra };
  }
  // Trocar: os outros serviços do dia ficam; a escala publicada (snap) continua a ser o plano do dia (205(d)(3)), como
  // quando se corrige um serviço guardado — simular o serviço guardado sem mudar nada dá o mesmo que o Início.
  return { ...me, snap: me.snap !== undefined ? me.snap : (ex ? ex.snap || null : null), extra: ex && ex.extra && ex.extra.length ? ex.extra : null };
};

// Um serviço é noturno (ORO.FTL.105(9)): o período de serviço sobrepõe-se a parte de 02:00–04:59. Em instantes. Devolve o dia
// (00:00) da 1.ª janela 02:00–04:59 que toca, ou null se não for noturno.
const nightOf = (start, end) => {
  for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1); +d <= +end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const ws = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 2, 0), we = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 5, 0);
    if (Math.min(+end, +we) > Math.max(+start, +ws)) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return null;
};

// Os PSV (blocos do dia) de [from, to], com início/fim em instantes, setores e se são noturnos. `start`/`end` ficam nas horas
// da escala (os intervalos entre serviços medem-se nelas, como antes); a NOITE mede-se no fuso de aclimatação (nightClockOf do
// motor, ORO.FTL.105(9)) com o tempo decorrido real: `nightUnc` quando a aclimatação não se sabe e as duas leituras discordam.
// Exportado para o golden.
// (A ordem na escala, 3.ª revisão independente, 2026-12-27; golden "Noites: …".) O PSV acaba com o serviço que ACABA MAIS TARDE, e não com o último
// a começar (um posicionamento por baixo do voo encurtava a noite). Dois voos no ar ao mesmo tempo, ou o mesmo voo em duas versões, são
// leituras diferentes do mesmo dia (`reads`, do motor do dia): somavam-se os setores todos ("6 setores" onde há 3), ou o dia ficava com as horas
// de um deles e o aviso desaparecia. Fica a leitura mais apertada (noturna, com mais setores), e marca-se o que muda de uma para a outra:
// `nightOv` (ser ou não noturno) e `sectorsOv` (passar ou não dos 4 setores).
export const fdpsBetween = (duties, from, to, opts, baseOf) => {
  const out = [];
  for (let iso = from; iso <= to; iso = addDays(iso, 1)) {
    const d = duties[iso];
    if (!d || d.deleted) continue;
    const list = [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean);
    const day = dayFtlFromDuties(list, { ...opts, base: baseOf(iso), date: iso, duties, withBlocks: true });
    const fdpOf = (ms) => {
      if (!ms.some((m) => isFdpDuty(m))) return null;
      const first = ms[0], rep = parseHhmm(first.report_time);
      // O fim de cada serviço, em minutos desde a apresentação do 1.º (os do bloco começam todos no mesmo dia, por ordem).
      const clkOf = (m) => { const so = parseHhmm(m.signOff), on = parseHhmm(m.block_on); return so != null ? so : (on != null ? on + ((m.kind || 'flight') === 'flight' ? (opts.postFlightMin || 0) : 0) : null); };
      const tillOf = (m) => { const r = parseHhmm(m.report_time), e = clkOf(m); return r == null || e == null || rep == null ? null : r - rep + durationMin(r, e % 1440); };
      const tills = ms.map(tillOf);
      if (rep == null || tills[ms.length - 1] == null) return null;
      const li = tills.reduce((k, t, i) => (t != null && t >= tills[k] ? i : k), ms.length - 1), last = ms[li];
      const endClk = clkOf(last);
      const start = at(iso, rep);
      const clockMin = tills[li];
      const end = new Date(+start + clockMin * 60000);
      // O tempo decorrido real (fusos no longo curso): da apresentação do 1.º serviço do bloco ao fim do último, pelos instantes
      // de cada um (revisão de 2026-11-08: num bloco de vários ficava o do relógio). Sem instantes → o relógio.
      // O fuso vem do 1.º serviço do bloco COM pernas (uma assistência no aeroporto antes do voo não as tem — 2.ª revisão).
      const ncs = ms.map((m) => nightClockOf(m, { base: baseOf(iso), date: iso, duties }));
      const ri = ms.findIndex((m, i) => Array.isArray(m.legs) && m.legs.length && ncs[i].reportMs != null);
      const nc = ri >= 0 ? ncs[ri] : ncs[0];
      let realMin = clockMin + nc.elapsedAdjMin > 0 ? clockMin + nc.elapsedAdjMin : clockMin;
      if (ms.length > 1) {
        // Instante de cada apresentação: o seu, ou (antes do serviço com pernas) o dele menos a diferença no relógio.
        const repOf = (m) => parseHhmm(m.report_time);
        const msOf = (i) => (ncs[i].reportMs != null ? ncs[i].reportMs
          : ri >= 0 && i <= ri && repOf(ms[i]) != null ? ncs[ri].reportMs - durationMin(repOf(ms[i]), repOf(ms[ri])) * 60000 : null);
        const L = li, s0 = msOf(0), sL = msOf(L), lRep = repOf(last);
        const r = s0 != null && sL != null && lRep != null ? Math.round((sL - s0) / 60000) + durationMin(lRep, endClk % 1440) + ncs[L].elapsedAdjMin : null;
        realMin = r != null && r > 0 && r <= 2880 ? r : clockMin;
      }
      const reads = nc.shifts.map((s) => { const rs = at(iso, rep + s); return nightOf(rs, new Date(+rs + realMin * 60000)); });
      const nd = reads.find(Boolean) || null;
      // Em faixa (`either`) qualquer leitura noturna basta (conservador); em X ou por saber, leituras diferentes → incerto.
      return { iso, start, end, sectors: ms.reduce((s, m) => s + (Number(m.sectors) || 0), 0), night: !!nd, nightDay: nd, nightUnc: !!nd && !nc.either && reads.some((r) => !r) };
    };
    const over = (f) => f.sectors > NIGHT_SECTOR_LIMIT;
    for (const b of (day && day.blocks) || []) {
      const all = (b.reads || [b.members]).map((ms) => fdpOf(ms.filter(Boolean))).filter(Boolean);
      if (!all.length) continue;
      const f = all.reduce((m, x) => ((x.night !== m.night ? x.night : x.sectors !== m.sectors ? x.sectors > m.sectors : +x.end > +m.end) ? x : m));
      out.push({ ...f, sim: b.members.some((m) => m && m[SIM]), ...(all.some((x) => x.night !== f.night) ? { nightOv: true } : {}), ...(all.some((x) => over(x) !== over(f)) ? { sectorsOv: true } : {}) });
    }
  }
  return out.sort((a, b) => +a.start - +b.start);
};

const RECOVERY_MS = 36 * 3600000;

// O que está entre os PSV noturnos `a` e `b` quebra a sequência de noites (FAQ EASA 47617: "only separated by a rest period")?
//   'yes'   — um serviço claro (escritório, formação, posicionamento, assistência no aeroporto), de dia, separado dos dois PSV
//             por 10 h ou mais de cada lado (o repouso mínimo mais baixo, ORO.FTL.235(b));
//   'maybe' — não se sabe: um serviço sem horas (até um PSV sem apresentação, que o fdpsBetween não vê), uma reserva ou uma
//             assistência em casa (não são repouso, "free of all duties, standby and reserve", ORO.FTL.105(21), nem claramente
//             serviço), ou um serviço com 3 a 10 h de intervalo (não é claramente separado por um repouso);
//   'no'    — só repouso pelo meio. Um serviço a menos de 3 h de um dos PSV faz parte dele (o posicionamento antes de operar
//             conta como PSV, ORO.FTL.215(a)) → não separa.
// Revisão do 8b (E1–E3).
const BREAK_KINDS = new Set(['office', 'training', 'positioning', 'standby_airport']);
const DOUBT_KINDS = new Set(['standby_home', 'reserve']);
// (Camada 2 dos códigos novos, 2026-11-17.) Um código que a app não conhece entre os dois PSV pode ser um serviço: 'maybe'.
const dutyBetween = (duties, a, b, unk = []) => {
  let out = unk.some((u) => +u.end > +a.end && +u.start < +b.start) ? 'maybe' : 'no';
  for (let iso = a.iso; iso <= b.iso; iso = addDays(iso, 1)) {
    const d = duties[iso];
    if (!d || d.deleted) continue;
    for (const m of [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean)) {
      const kind = m.kind || 'flight';
      if (kind !== 'flight' && !BREAK_KINDS.has(kind) && !DOUBT_KINDS.has(kind) && !NONFLIGHT_KINDS.includes(kind)) continue;
      const rep = parseHhmm(m.report_time), endClk = parseHhmm(m.signOff) != null ? parseHhmm(m.signOff) : parseHhmm(m.block_on);
      if (rep == null || endClk == null) { out = 'maybe'; continue; }   // sem horas (mesmo no dia de a ou b): pode estar entre eles
      if (isFdpDuty(m)) continue;                                // os PSV com horas já estão no fdpsBetween (vizinhos não noturnos)
      const start = at(iso, rep), end = new Date(+start + durationMin(rep, endClk) * 60000);
      if (!(+start >= +a.end && +end <= +b.start)) continue;
      if (DOUBT_KINDS.has(kind)) { out = 'maybe'; continue; }    // reserva / assistência em casa, de dia ou de noite: dúvida
      if (nightOf(start, end)) continue;                         // um serviço noturno continua a sequência
      const gapA = (+start - +a.end) / 3600000, gapB = (+b.start - +end) / 3600000;
      if (gapA < 3 || gapB < 3) continue;                        // colado a um PSV: faz parte dele
      if (BREAK_KINDS.has(kind) && gapA >= 10 && gapB >= 10) return 'yes';
      out = 'maybe';
    }
  }
  return out;
};

// Noites seguidas com mais de 4 setores (CS FTL.1.205(a)(1)) à volta do PSV `isTarget` do dia `date`: [{ level: 'bad'|'unc', it }].
// A Simulação usa-a para o serviço simulado; o Início para o serviço de hoje (`isTarget = f.iso === date`) — a mesma regra nos
// dois (antes o "Dentro dos limites?" do Início não a via). Regras: ver o comentário no simulateDuty.
// `unknown` = os códigos que a app não conhece ({ dia: [{ code, start, end }] }): entre duas noites → dúvida; numa noite ao
// lado de um PSV noturno com mais de 4 setores → se for um serviço noturno são noites seguidas → incerto ('unknown').
export const nightSectorIssues = (hypo, date, fdpOpts, baseOf, isTarget, unknown = null) => {
  const unk = unknown ? unknownMaybe(unknown, hypo, fdpOpts || {}) : [];   // também os códigos sem as duas horas (2026-12-24)
  const unkLate = unknown ? unknownLoose(unknown, hypo, { ...(fdpOpts || {}), noTimes: 'late' }).filter((u) => u.loose === 'noTimes') : [];
  const own = fdpsBetween(hypo, date, date, fdpOpts, baseOf);
  const fdps = own.some((f) => isTarget(f) && f.night) ? fdpsBetween(hypo, addDays(date, -4), addDays(date, 4), fdpOpts, baseOf) : own;
  // Todos os PSV noturnos do alvo (um dia pode ter dois — revisão de 2026-11-08: só se via o 1.º).
  const targets = fdps.map((f, i) => (isTarget(f) && f.night ? i : -1)).filter((i) => i >= 0);
  const out = [];
  if (!targets.length) return out;
  const seen = new Map();
  for (const si of targets) for (const dir of [-1, 1]) {
    // a noite vizinha: passa os PSV de dia pelo meio (que se avaliam com as mesmas regras dos intervalos — 2.ª revisão, E1)
    const mids = [];
    let j = si + dir;
    while (fdps[j] && !fdps[j].night) { mids.push(fdps[j]); j += dir; }
    const o = fdps[j];
    if (!o) continue;
    const [a, b] = dir < 0 ? [o, fdps[si]] : [fdps[si], o];
    if (+b.start - +a.end >= RECOVERY_MS && localNightsIn(a.end, b.start) >= 2) continue;   // separados por uma recuperação
    let between = dutyBetween(hypo, a, b, unk);
    for (const m of mids) {
      if (between === 'yes') break;
      const gA = (+m.start - +a.end) / 3600000, gB = (+b.start - +m.end) / 3600000;
      if (gA < 3 || gB < 3) continue;                            // colado a uma das noites: faz parte dela
      between = gA >= 10 && gB >= 10 ? 'yes' : 'maybe';
    }
    if (between === 'yes') continue;                                                         // um serviço de dia pelo meio
    const gapNights = Math.max(0, Math.round((+b.nightDay - +a.nightDay) / 86400000) - 1);
    // Incerto: um serviço pelo meio que pode quebrar a sequência, ou uma das noites só o é numa das leituras da aclimatação.
    // … ou num dos dias há dois voos ao mesmo tempo, ou o mesmo voo com outras horas, e não se sabe qual vale ('overlap').
    const accU = !!(a.nightUnc || b.nightUnc);
    for (const f of [a, b]) {
      if (f.sectors <= NIGHT_SECTOR_LIMIT) continue;
      const level = between === 'maybe' || accU || a.nightOv || b.nightOv || f.sectorsOv ? 'unc' : 'bad';
      const why = between === 'maybe' && accU ? 'both' : between === 'maybe' ? 'between' : accU ? 'acclim' : 'overlap';
      // Um aviso por PSV (dois PSV noturnos no mesmo dia podem exceder os dois — 2.ª revisão).
      const fk = `${f.iso}|${+f.start}`;
      const prev = seen.get(fk);
      if (prev && (prev.level === 'bad' || level === 'unc')) continue;
      seen.set(fk, { level, it: { type: 'nightSectors', date: f.iso, sectors: f.sectors, limit: NIGHT_SECTOR_LIMIT, gapNights, ...(level === 'unc' ? { doubt: true, why } : {}), rule: SIM_RULES.nightSectors } });
    }
  }
  for (const si of (unk.length ? targets : [])) {
    const f = fdps[si], fk = `${f.iso}|${+f.start}`;
    if (f.sectors <= NIGHT_SECTOR_LIMIT || seen.has(fk)) continue;
    // (Revisão independente, 2026-12-24.) De um código SEM HORAS só se sabe o dia: por cima do PSV (no próprio dia, ou no seguinte se o
    // PSV acaba depois da meia-noite) era saltado. Conta o que sobra de cada lado do PSV, e a leitura "começa ao fim do dia" (`late`).
    const pieces = (u) => (u.loose !== 'noTimes' ? [[u.start, u.end]] : [[u.start, new Date(Math.min(+u.end, +f.start))], [new Date(Math.max(+u.start, +f.end)), u.end]].filter(([s, e]) => +e > +s));
    for (const u of [...unk, ...unkLate]) {
      const hit = pieces(u).find(([s, e]) => {
        if (!nightOf(s, e)) return false;
        const [x, y] = +s >= +f.end ? [f.end, s] : (+e <= +f.start ? [e, f.start] : [null, null]);
        if (!x || +y - +x > 4 * 86400000) return false;                                   // por cima do próprio PSV, ou longe
        return !(+y - +x >= RECOVERY_MS && localNightsIn(x, y) >= 2);                     // separados por uma recuperação
      });
      if (!hit) continue;
      seen.set(fk, { level: 'unc', it: { type: 'nightSectors', date: f.iso, sectors: f.sectors, limit: NIGHT_SECTOR_LIMIT, gapNights: 0, doubt: true, why: 'unknown', unkCode: u.code, rule: SIM_RULES.nightSectors } });
      break;
    }
  }
  for (const v of seen.values()) out.push(v);
  return out;
};

// ── O SÍTIO: a partida não bate com a última chegada ──
// A regra vive em data/placeGap.js (pura; o repouso de data/today.js usa a mesma). Aqui junta-se o artigo.
export const placeGapIssues = (duties, date, targets, opts = {}) => placeGaps(duties, date, targets, opts).map((x) => ({ ...x, rule: SIM_RULES.placeGap }));

export const simulateDuty = (sim, ctx = {}) => {
  const { duties = {}, dayLog = {}, postFlightMin = 0, isPilot = false, base = null, baseAt = null, cabinGapMin, splitAdminMin, disruptiveType = null, tap = null, mode = 'replace' } = ctx || {};
  // `scope: 'day'` (a importação, bloco 4): a escala `duties` JÁ tem todos os serviços da leitura e verifica-se o DIA nela — os
  // avisos que caem no dia (não os que "este serviço cria", que aparecem no dia de cada um). Pode trazer já calculados o dayLog
  // da escala (`hypoLog`) e os avisos de recuperação (`recovery`): calculam-se uma vez por leitura, não uma por candidato.
  const { scope = 'sim', hypoLog: hypoLogIn = null, recovery: recoveryIn = null, restLine = null } = ctx || {};
  // Os códigos que a app não conhece ({ dia: [{ code, start, end }] }): contam com as duas pontas em todas as contas (camada 2).
  const unknown = (ctx && ctx.unknown) || null;
  // `memo` (um Map de quem chama, o formulário): o que só depende da escala GUARDADA — os avisos de recuperação e os problemas
  // dos limites TAP sem o simulado — calcula-se uma vez e reaproveita-se a cada tecla (eram ~20 dos ~45 ms de cada conta com
  // um ano de escala TAP). Quem chama deita-o fora quando a escala ou o perfil mudam.
  const memo = ctx && ctx.memo instanceof Map ? ctx.memo : null;
  const memoGet = (k, f) => { if (!memo) return f(); if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  const empty = { verdict: 'none', ok: null, issues: [], psv: null, day: null, windows: [], tightest: {}, servico28: 0, voo28: 0, rest: { before: null, after: null, need: null }, fatigue: null, ae: null };
  const date = sim && sim.duty_date;
  if (!date) return empty;
  const baseOf = (iso) => (typeof baseAt === 'function' ? baseAt(iso) : base);
  const hd = hypoDay(sim, duties[date], mode);
  const hypo = { ...duties, [date]: hd };
  const list = [hd, ...((hd.extra && hd.extra.length) ? hd.extra : [])];
  const me = list.find((x) => x && x[SIM]) || hd;
  const opts = { postFlightMin, isPilot, base: baseOf(date), date, cabinGapMin, splitAdminMin, duties: hypo };
  // Um serviço do dia a que faltam horas (ponto 3, ftl/unknownCodes.js): na importação (`scope: 'day'`) o dia verifica-se na
  // mesma — entra incerto, com o que falta; no formulário da Simulação fica como estava (ainda se está a escrever).
  const missing = scope === 'day' ? incompleteSpans({ [date]: hd }, { postFlightMin }) : [];
  const day = dayFtlFromDuties(list, { ...opts, withBlocks: true }) || (missing.length ? { psv: null, blocks: [], incomplete: true } : null);
  if (!day) return empty;   // reserva (ORO.FTL.230: disponibilidade, não serviço) ou sem horas
  const R = SIM_RULES;
  const issues = [];
  const add = (level, it) => issues.push({ ...it, level });

  // ── PSV do serviço (o seu bloco do dia) e do dia ──
  const block = (day.blocks || []).find((b) => b.members.some((m) => m && m[SIM])) || null;
  // Sem bloco do simulado (sem fim, ou um standby que passou a ser o `preStandby` do voo a seguir): o herói só mostra o PSV do
  // dia quando o simulado é o único serviço — nunca o PSV de OUTRO serviço como se fosse o dele.
  const psvSim = block ? block.psv : (list.length === 1 && me.report_time ? day.psv : null);
  // Sem a hora de apresentação (o calendário nem sempre a traz) o PSV não se calcula: incerto, com o que falta. O resto (o tempo
  // de voo, o serviço estimado nos 210) verifica-se na mesma (bloco 4: a importação usa esta verificação).
  if (list.some((s) => s && !s.report_time && isFdpDuty(s))) add('unc', { type: 'noReport', date, rule: R.fdp });
  else if (missing.length) add('unc', { type: 'missingTimes', date, why: missing[0].why, rule: R.limit });
  if (psvSim && psvSim.over) add('bad', { type: 'fdp', excess: psvSim.excess || null, rule: R.fdp });
  else if (psvSim && psvSim.uncertain) add('unc', { type: 'fdpUncertain', unknowns: psvSim.unknowns || [], rule: R.fdp });
  if (day.psv && day.psv !== psvSim && day.psv.over) add('bad', { type: 'fdpOther', date, rule: R.fdp });   // outro serviço do dia
  // Outro serviço do dia cujas pernas não batem certo (2026-11-11): o dia entra na escala, mas diz-se (o PSV dele é incerto).
  if (!(psvSim && psvSim.uncertain && (psvSim.unknowns || []).includes('legTimes')) && (day.blocks || []).some((b) => b.psv && b.psv !== psvSim && (b.psv.unknowns || []).includes('legTimes'))) add('unc', { type: 'fdpUncertain', unknowns: ['legTimes'], rule: R.fdp });
  if (psvSim && psvSim.sbOver) add('bad', { type: 'standby', kind: 'maxStandby', rule: R.standby });     // standby fora do aeroporto > 16 h
  const d = day.incomplete ? null : ftlForDuty(me, opts);
  if (d && d.isFdp && d.fdp && d.fdp.stdbyOver) add('bad', { type: 'standby', kind: d.fdp.stdbyOverKind, rule: R.standby });   // CS FTL.1.225

  // ── Os outros dias que o simulado muda (dayLog com e sem ele, os mesmos cálculos do Início) ──
  const rc = { postFlightMin, isPilot, base, baseAt, cabinGapMin, splitAdminMin, unknown };
  let hypoLog = hypoLogIn;
  if (!hypoLog) {
    const logNoDay = { ...dayLog }; delete logNoDay[date];
    hypoLog = reconcileDayLog(hypo, logNoDay, rc);
  }
  if (scope !== 'day') {
    const baseLog = reconcileDayLog(duties, dayLog, rc);
    for (const k of Object.keys(hypoLog).sort()) {
      if (k === date) continue;
      const h = hypoLog[k], b = baseLog[k];
      if (h === b || !h || !h.psv || !h.psv.over || (b && b.psv && b.psv.over)) continue;
      add('bad', { type: 'fdpOther', date: k, rule: R.fdpOther });
    }
  }

  // ── Repouso antes e depois ──
  // Janela de 15 dias para cada lado: chega para o serviço anterior e o seguinte, o prolongamento antes do anterior e uma rotação
  // fora da base (CS 235(b)(3)) — e poupa o cálculo de um ano de escala a cada tecla do formulário.
  // Com a linha do repouso já calculada (a importação, `scope: 'day'`): o serviço é o principal do dia nessa escala.
  const ra = (scope === 'day' && restLine
    ? restAround(duties, (s, iso) => iso === date && s === duties[date], { postFlightMin, isPilot, base, baseAt, svcs: restLine.svcs, est: restLine.est })
    : restAround(hypo, (s) => !!(s && s[SIM]), { postFlightMin, isPilot, base, baseAt, unknown, from: addDays(date, -15), to: addDays(date, 15) })) || { before: null, after: null, need: null };
  // A fadiga conta com o período inteiro, como o PSV (um voo depois de assistência no aeroporto, dois serviços sem repouso no meio), e com o
  // repouso que houve antes dele, quando se sabe.
  const restMin = restBeforeSure(ra);
  const fatigue = !(d && d.isFdp) ? null : (block && block.members.length > 1) ? fatigueFromBlock(block, { restMin }) : fatigueFromDuty(d, { restMin });
  // O sítio (ver placeGapIssues, mais abaixo): calcula-se já, porque um repouso incerto pelo buraco de sítio ('placeGap',
  // data/today.js) é o MESMO aviso — diz-se uma vez. Na importação cada dia avisa só o que lhe chega de trás.
  const dayScope = scope === 'day';
  const gapIssues = placeGapIssues(hypo, date, dayScope ? list : [me], { after: !dayScope });
  for (const [type, r] of [['restBefore', ra.before], ['restAfter', ra.after]]) {
    if (!r || (r.status !== 'bad' && r.status !== 'unc')) continue;
    if (r.kind === 'placeGap' && (type === 'restAfter' ? (dayScope || gapIssues.some((g) => g.next)) : gapIssues.some((g) => !g.next))) continue;
    add(r.status, { type, ...r, rule: r.nightsRequired && r.actualMin >= r.requiredMin ? R.rotationNights : R[type] });
  }

  // O mínimo a seguir fica incerto por um código que a app não conhece (data/today.js needAhead) e nenhum aviso do repouso o
  // diz (não há serviço seguinte, ou o código vem antes de o mínimo se cumprir): diz-se aqui — não é "certo".
  if (!dayScope && ra.need && ra.need.uncertain && ra.need.why === 'unknownCode' && !issues.some((i) => (i.type === 'restAfter' || i.type === 'restBefore') && i.kind === 'unknownCode')) {
    add('unc', { type: 'needUnc', unkCode: ra.need.unkCode || null, unkIso: ra.need.unkIso, unkWhy: ra.need.unkWhy || null, unkGlued: !!ra.need.unkGlued, rule: R.restAfter });
  }

  // ── Um código que a app não conhece no próprio dia (2026-12-24) ── pode ser um serviço: uma assistência antes do voo encurta o PSV
  // (ORO.FTL.225), um serviço em terra antes dele conta para o PSV (ORO.FTL.105(12)), e um sem horas não se situa no repouso. É a regra do
  // Início (data/homeCards.js · dayLegal): um "dentro" passa a incerto; um PSV já acima continua acima. Diz-se uma vez: o repouso incerto pelo
  // mesmo código não o repete (o cartão do repouso continua a dizer "incerto").
  const dayCodes = dayScope || (psvSim && psvSim.over) ? [] : unknownByDay(unknown, duties, { postFlightMin })[date] || [];
  if (dayCodes.length) {
    const same = (i) => i.level === 'unc' && !i.unkWhy && i.unkIso === date && dayCodes.some((c) => c.code === i.unkCode)
      && (i.type === 'needUnc' || ((i.type === 'restBefore' || i.type === 'restAfter') && i.kind === 'unknownCode'));
    const others = issues.filter((i) => !same(i));
    issues.splice(0, issues.length, { type: 'dayCode', date, codes: dayCodes.map(({ code, start, end }) => ({ code, start, end })), rule: R.dayCode, level: 'unc' }, ...others);
  }

  // ── Recuperação: os avisos que o simulado cria, os que caem no próprio dia e os que ele torna CERTOS ──
  // (2.ª revisão independente, 2026-12-24.) Um aviso que já lá estava como incerto e que o serviço novo torna certo também se diz: antes
  // ficava calado por "já lá estar" (com o voo simulado deixa de haver recuperação seja o código o que for). O troço que não se consegue
  // conferir (`recoveryUnread`) diz-se quando COBRE o dia simulado, estivesse ou não lá antes — e é o do dia, não outro; se os códigos
  // dele são os do próprio dia, já está dito ("código no próprio dia"). Na importação quem o entrega é o verifyCandidates, uma vez.
  const rcx = { postFlightMin, base, baseAt, disruptiveType, unknown };
  const rkey = (x) => `${x.type}|${x.date || ''}|${x.month || ''}`;
  // Só os dias à volta (±62 dias: o 168 h, o 60 h e os dois meses civis à volta do dia para os "2 dias locais 2× por mês"). O
  // que a janela corta nas pontas aparece igual com e sem o simulado, e cai no filtro dos avisos novos.
  const near = (dd) => { const lo = addDays(date, -62), hi = addDays(date, 62), o = {}; for (const k in dd) if (k >= lo && k <= hi) o[k] = dd[k]; return o; };
  const baseKeys = dayScope ? null : memoGet(`rec|${date}`, () => new Map(recoveryIssues(near(duties), rcx).map((x) => [rkey(x), !!x.uncertain])));
  for (const x of (dayScope && recoveryIn ? recoveryIn : recoveryIssues(near(hypo), rcx))) {
    if (x.type === 'recoveryUnread') {
      if (dayScope || !(x.from <= date && date <= x.to)) continue;
      if (dayCodes.length && (x.unkCodes || []).every((c) => dayCodes.some((k) => k.code === c))) continue;
    } else if (dayScope) {
      if (x.date !== date) continue;
    } else {
      const was = baseKeys.get(rkey(x));                          // undefined = novo · true = era incerto · false = era certo
      if (x.date !== date && was !== undefined && !(was && !x.uncertain)) continue;
    }
    const { type: kind, ...y } = x;
    add(x.uncertain ? 'unc' : 'bad', { type: 'recovery', kind, ...y, rule: R[kind] || 'ORO.FTL.235' });
  }

  // ── O sítio: a partida não bate com a última chegada (ver placeGapIssues) ──
  for (const it of gapIssues) add('unc', it);

  // ── Noites seguidas: 4 setores por serviço (CS FTL.1.205(a)(1)) ──
  // "Consecutive night duties": a FAQ da EASA 47617 — "'Consecutive' is referring to two night duties only separated by a rest
  // period" (revisão do 8b). Dois PSV noturnos são seguidos se entre eles só houver repouso; a sequência quebra-se com:
  //   • um repouso de recuperação (36 h com 2 noites locais, ORO.FTL.235(d)), ou
  //   • um serviço de dia pelo meio — um PSV, escritório, formação, posicionamento ou assistência no aeroporto — com 10 h ou mais
  //     de repouso de cada lado (a menos de 3 h de uma das noites faz parte dela; de 3 a 10 h é dúvida).
  // Serviço noturno = sobrepõe 02:00–04:59 (ORO.FTL.105(9)) no fuso de aclimatação (fdpsBetween → nightClockOf). Ver dutyBetween: a
  // reserva e a assistência em casa pelo meio são dúvida (não são repouso, ORO.FTL.105(21), nem claramente serviço).
  // Só se o próprio serviço for noturno é que se olha para os vizinhos (poupa o cálculo de 9 dias a cada serviço de dia).
  // A mesma regra que o Início usa para o serviço de hoje (nightSectorIssues, mais abaixo).
  for (const { level, it } of nightSectorIssues(hypo, date, { postFlightMin, isPilot, cabinGapMin, splitAdminMin }, baseOf, (f) => f.sim, unknown)) add(level, it);

  // ── ORO.FTL.210: todos os períodos que contêm o dia ──
  const windows = limitsAround(hypoLog, date);
  for (const w of windows) {
    if (w.over) add('bad', { type: 'limit', key: w.key, id: w.id, days: w.days || null, doneMin: w.doneMin, limitMin: w.limitMin, overMin: w.overMin, from: w.from, to: w.to, rule: R.limit });
    // Com serviços sem apresentação no período, o serviço é um mínimo: excede se o mínimo passa; se só o máximo passa, incerto.
    else if (w.uncertain) add('unc', { type: 'limitUnc', key: w.key, id: w.id, doneMin: w.doneMin, doneMaxMin: w.doneMaxMin, limitMin: w.limitMin, estDays: w.estDays, readDays: w.readDays || 0, unkDays: w.unkDays || 0, unkCodes: w.unkCodes || [], looseDays: w.looseDays || 0, missDays: w.missDays || 0, bothDays: w.bothDays || 0, from: w.maxFrom, to: w.maxTo, rule: R.limit });
  }
  const tightest = {};
  for (const w of windows) if (!tightest[w.key] || w.ratio > tightest[w.key].ratio) tightest[w.key] = w;
  const w28 = (key) => windows.find((w) => w.key === key && w.id === '28d');

  // ── Acordo da TAP: o limite do serviço de voo (o mais apertado) e as outras regras que o simulado muda ──
  let ae = null;
  if (tap && typeof tap.isTapAt === 'function' && tap.isTapAt(date)) {
    const ct = tap.crewType === 'pilot' ? 'pilot' : 'cabin';
    const bAt = baseAt || base;
    if ((me.kind || 'flight') === 'flight') {
      const one = fdpForDuty({ duties: hypo, date, idx: list.indexOf(me), crewType: ct, baseAt: bAt, fleetAt: tap.fleetAt || null });
      const r = one && one.fdp;
      if (r) {
        const id = ct === 'pilot' ? (r.lc ? 'P32' : 'P27') : (r.lc ? 'C26' : 'C23');
        const rule = `AE TAP ${clauseShort(id)}`;
        ae = { id, limit: r.limit != null ? r.limit : null, value: r.value != null ? r.value : null, status: r.status, latestAbs: r.latestOnBlock != null ? r.latestOnBlock : null, dn: one.svc.dn };
        if (r.status === 'excede') add('bad', { type: 'aeFdp', status: 'bad', excessMin: r.value != null && r.limit != null ? r.value - r.limit : null, id, rule });
        else if (isProblem(r)) add('unc', { type: 'aeFdp', status: 'unc', reason: r.reason || null, id, rule });
      }
    }
    const FDP_IDS = new Set(['P27', 'P32', 'C23', 'C26']);
    const ev = (dd) => evaluateTapLimits({ crewType: ct, duties: dd, baseAt: bAt, isTapAt: tap.isTapAt, fleetAt: tap.fleetAt || null, today: null }).rules;
    const fk = (id, f) => JSON.stringify([id, f.status, f.date || null, f.from || null, f.to || null, f.window || null, f.period || null, f.after || null]);
    const touches = (f) => f.date === date || f.after === date || (!!f.from && !!f.to && f.from <= date && date <= f.to);
    const bk = memoGet(`tap|${ct}`, () => { const s = new Set(); for (const r of ev(duties)) for (const f of r.findings || []) if (isProblem(f)) s.add(fk(r.id, f)); return s; });
    const byId = new Map();
    for (const r of ev(hypo)) {
      if (FDP_IDS.has(r.id)) continue;
      for (const f of r.findings || []) {
        if (!isProblem(f) || (bk.has(fk(r.id, f)) && !touches(f))) continue;
        const level = f.status === 'excede' ? 'bad' : 'unc';
        const prev = byId.get(r.id);
        if (!prev || (prev.level === 'unc' && level === 'bad')) byId.set(r.id, { level, it: { type: 'ae', id: r.id, status: level, date: f.date || f.to || null, reason: f.reason || null, rule: `AE TAP ${clauseShort(r.id)}` } });
      }
    }
    for (const { level, it } of byId.values()) add(level, it);
  }

  // ── Herói: o PSV do bloco do simulado; a hora-limite de calços é a mais apertada (EASA ou acordo) ──
  let psv = null;
  if (psvSim) {
    let latest = psvSim.latest || null, latestNextDay = !!psvSim.latestNextDay, latestSource = latest ? 'EASA' : null;
    if (ae && ae.latestAbs != null && ae.status !== 'incerto') {
      const easaAbs = latest ? ae.dn * 1440 + parseHhmm(latest) + (latestNextDay ? 1440 : 0) : null;
      if (easaAbs == null || ae.latestAbs < easaAbs) { latest = fmtClock(ae.latestAbs); latestNextDay = ae.latestAbs >= (ae.dn + 1) * 1440; latestSource = 'AE'; }
    }
    psv = {
      fdp: psvSim.fdp !== false && psvSim.max != null, kind: psvSim.kind || null,
      result: psvSim.result || null, max: psvSim.max || null, maxHi: psvSim.maxHi || null,
      over: !!psvSim.over, excess: psvSim.excess || null, uncertain: !!psvSim.uncertain, unknowns: psvSim.unknowns || [],
      latest, latestNextDay, latestSource, extended: !!psvSim.extended, extRefused: psvSim.extRefused || null,
      disc: !!(psvSim.disc205f && psvSim.disc205f.used && !psvSim.disc205f.over),   // passa o máximo e cabe na discrição do comandante (ORO.FTL.205(f))
    };
  }

  const verdict = issues.some((i) => i.level === 'bad') ? 'bad' : issues.some((i) => i.level === 'unc') ? 'unc' : 'ok';
  const { blocks: _b, ...dayOut } = day;
  return {
    verdict, ok: verdict === 'ok', issues, psv, day: dayOut, windows, tightest,
    servico28: w28('servico') ? w28('servico').doneMin / 60 : 0, voo28: w28('voo') ? w28('voo').doneMin / 60 : 0,
    // Com um código por conhecer no dia, o período pode ser maior: não se estima (`fatigueDoubt`).
    rest: ra, fatigue: dayCodes.length ? null : fatigue, fatigueDoubt: !!(fatigue && dayCodes.length), ae,
  };
};

// ── Textos curtos de cada aviso (o herói da Simulação e a projeção do formulário usam os mesmos) ──
const hm = (min) => durHM(Math.max(0, Math.round(min || 0)));   // as durações dos textos (D1, data/duration.js: as durações com "h"; os dois pontos só nas horas do relógio)
const ddmm = (iso) => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${+m[2]}/${+m[1]}` : ''; };
const MONTHS = { pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const LIMIT_TXT = {
  servico: { '7d': ['em 7 dias', 'in 7 days', 60], '14d': ['em 14 dias', 'in 14 days', 110], '28d': ['em 28 dias', 'in 28 days', 190] },
  voo: { '28d': ['em 28 dias', 'in 28 days', 100], year: ['no ano civil', 'in the calendar year', 900], '12m': ['em 12 meses', 'in 12 months', 1000] },
};

// O que a escala não diz à volta de um repouso: um código que a app não conhece, ou um serviço a que faltam horas (`unkWhy`).
const unkWhat = (it, lang) => {
  const d = ddmm(it.unkIso), en = lang === 'en';
  if (it.unkWhy === 'noStart') return en ? `on ${d} the roster has a duty without a start time` : `a ${d} a escala tem um serviço sem hora de início`;
  if (it.unkWhy === 'noTimes') return en ? `on ${d} the roster has a duty without times` : `a ${d} a escala tem um serviço sem horas`;
  if (it.unkWhy === 'noEnd') return en ? `on ${d} the roster has a duty without an end time` : `a ${d} a escala tem um serviço sem hora de fim`;
  return en ? `on ${d} the roster has a code the app does not know (${it.unkCode})` : `a ${d} a escala tem um código que a app não conhece (${it.unkCode})`;
};

export const issueText = (it, lang = 'pt', simDate = null) => {
  const en = lang === 'en';
  const l = (pt, e) => (en ? e : pt);
  switch (it && it.type) {
    case 'fdp': return it.excess ? l(`PSV excede o máximo em ${durText(it.excess)}`, `FDP over the max by ${durText(it.excess)}`) : l('PSV excede o máximo', 'FDP over the max');
    case 'fdpOther': return it.date === simDate ? l('o outro serviço do dia excede o PSV', 'the other duty that day is over the FDP') : l(`o PSV de ${ddmm(it.date)} passa a exceder`, `the FDP on ${ddmm(it.date)} goes over`);
    case 'fdpUncertain': return l(`falta saber ${unknownsText(it.unknowns, 'pt')}`, `missing ${unknownsText(it.unknowns, 'en')}`);
    case 'noReport': return l('falta a hora de apresentação: o PSV não se calcula', 'missing the report time: the FDP cannot be computed');
    case 'missingTimes': return it.why === 'noEnd' ? l('falta a hora de fim: o dia entra incerto (conta, no máximo, até ao serviço seguinte ou 24 h)', 'missing the end time: the day goes in as uncertain (it counts, at most, until the next duty or 24 h)')
      : it.why === 'noStart' ? l('falta a hora de início: o dia entra incerto (conta, no máximo, desde as 00:00)', 'missing the start time: the day goes in as uncertain (it counts, at most, from 00:00)')
      : l('faltam as horas: o dia entra incerto (conta, no máximo, o dia inteiro)', 'missing the times: the day goes in as uncertain (it counts, at most, the whole day)');
    case 'dayCode': {
      const n = it.codes.length, what = n > 1 ? it.codes.map((c) => c.code).join(', ') : `${it.codes[0].code}, ${codeHours(it.codes[0], lang)}`;   // curto: cabe em duas linhas do cartão
      return n > 1 ? l(`códigos por conhecer nesse dia (${what}); se forem serviços, os limites mudam`, `unknown codes that day (${what}); if they are duties, the limits change`)
        : l(`código por conhecer nesse dia (${what}); se for um serviço, os limites mudam`, `unknown code that day (${what}); if it is a duty, the limits change`);
    }
    case 'needUnc': return l(`repouso a seguir: o mínimo fica incerto — ${unkWhat(it, 'pt')}`, `rest after: the minimum is uncertain — ${unkWhat(it, 'en')}`);
    case 'standby': return it.kind === 'maxStandby' ? l('standby acima de 16 h', 'standby over 16 h') : it.kind === 'awake' ? l('standby + PSV acima de 18 h acordado', 'standby + FDP over 18 h awake') : l('standby + PSV acima de 16 h', 'standby + FDP over 16 h');
    case 'restBefore':
    case 'restAfter': {
      const who = it.type === 'restBefore' ? l('repouso antes', 'rest before') : l(`repouso antes de ${ddmm(it.nextIso)}`, `rest before ${ddmm(it.nextIso)}`);
      if (it.status === 'unc' && it.kind === 'noReport') return l(`falta a hora de apresentação do serviço de ${ddmm(it.estIso)}`, `missing the report time of the duty on ${ddmm(it.estIso)}`);
      // O bloco parte de um aeroporto diferente da última chegada (o 1.º serviço com sítio não é o simulado): o mesmo aviso do sítio.
      if (it.status === 'unc' && it.kind === 'unknownCode') {
        // O número diz-se pelo que é (data/today.js unkTag): exato, "pelo menos" ou "no máximo".
        // (Revisão independente, 2026-12-25, R13.) Durante uma assistência em casa diz-se a assistência e a chamada, não "um serviço em terra".
        // (2026-12-26, R27.) Durante a assistência em casa, antes do voo chamado durante ela: "pelo menos" (com o código como serviço o
        // repouso conta do fim dele) ou "no máximo" (o que já era curto sem ele).
        // (2026-12-26, R30.) O motivo é um serviço sem hora de apresentação antes do código: sem número (o que se vê não é esse repouso).
        if (it.unkEst && !it.unkWhy) {
          const wh = it.unkSbLink ? l(', logo depois da tua assistência em casa', ', right after your home standby') : it.unkSb ? l(', durante a tua assistência em casa', ', during your home standby') : it.unkAfter ? l(', no dia de um serviço em terra e sem repouso entre os dois', ', on the day of a ground duty with no rest in between') : '';
          return l(`${who} — o mínimo é incerto: ${unkWhat(it, 'pt')}${wh}; se for um voo, o repouso mínimo antes desse período depende do serviço de ${ddmm(it.unkEstIso)}, que não tem hora de apresentação: não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235)`, `${who} — the minimum is uncertain: ${unkWhat(it, 'en')}${wh}; if it is a flight, the minimum rest before that period depends on the duty on ${ddmm(it.unkEstIso)}, which has no report time: its length is unknown, and so is the minimum rest after it (ORO.FTL.235)`);
        }
        // (3.ª revisão independente, 2026-12-26, achado 11.) "Pelo menos 0 min" não diz nada (um código só com a hora de início): sem número,
        // como no Início (data/hojeItems.js, `noNum`).
        const zero = !!it.unkAtLeast && !(it.actualMin > 0);
        if (it.unkSbCut) return l(`${who}${zero ? '' : `: ${it.unkAtLeast ? 'pelo menos' : 'no máximo'} ${hm(it.actualMin)}`} — ${unkWhat(it, 'pt')}, durante a tua assistência em casa, antes do voo; se for um serviço, o repouso antes do voo conta do fim dele; se não for, conta o de antes da assistência, porque a assistência não é repouso (ORO.FTL.235; ORO.FTL.105(21))`, `${who}${zero ? '' : `: ${it.unkAtLeast ? 'at least' : 'at most'} ${hm(it.actualMin)}`} — ${unkWhat(it, 'en')}, during your home standby, before the flight; if it is a duty, the rest before the flight counts from its end; if it is not, the rest before the standby is the one that counts, because standby is not rest (ORO.FTL.235; ORO.FTL.105(21))`);
        // (R28.) `unkAfter` sem serviço conhecido antes conta do fim de um código: "pelo menos", ou sem número.
        const aNum = it.unkNoNum || zero ? '' : ` ${it.unkAtLeast ? l('pelo menos ', 'at least ') : ''}${hm(it.actualMin)}`;
        if (it.unkSbLink) return l(`${who}${aNum} — o mínimo é incerto: ${unkWhat(it, 'pt')}, logo depois da tua assistência em casa, com o dia a continuar sem o repouso mínimo pelo meio; se houver um voo nesse período, o repouso antes dele pode não chegar, porque a assistência não é repouso (ORO.FTL.235; ORO.FTL.105(21))`, `${who}${aNum} — the minimum is uncertain: ${unkWhat(it, 'en')}, right after your home standby, with the day going on without the minimum rest in between; if there is a flight in that period, the rest before it may not be enough, because standby is not rest (ORO.FTL.235; ORO.FTL.105(21))`);
        if (it.unkSb && it.unkAfter) return l(`${who}${aNum} — o mínimo é incerto: ${unkWhat(it, 'pt')}, durante a tua assistência em casa; se for o voo da chamada, o repouso que conta é o de antes da assistência (ORO.FTL.235; CS FTL.1.225(b)(5))`, `${who}${aNum} — the minimum is uncertain: ${unkWhat(it, 'en')}, during your home standby; if it is the flight you were called out for, the rest that counts is the one before the standby (ORO.FTL.235; CS FTL.1.225(b)(5))`);
        const sbZero = !it.unkExact && !(it.actualMin > 0);
        // (2026-12-27.) Durante uma assistência NO AEROPORTO: só o voo atribuído a acaba (CS FTL.1.225(a)(2)).
        if (it.unkSbAir) return l(`${who}${sbZero ? '' : `: ${it.unkExact ? '' : 'pelo menos '}${hm(it.actualMin)}`} — ${unkWhat(it, 'pt')}, durante a tua assistência no aeroporto; se for o voo que te atribuíram, a assistência acabou quando ele começou e o repouso conta do fim dele (ORO.FTL.235; CS FTL.1.225(a)(2))`, `${who}${sbZero ? '' : `: ${it.unkExact ? '' : 'at least '}${hm(it.actualMin)}`} — ${unkWhat(it, 'en')}, during your airport standby; if it is the flight you were assigned, the standby ended when it started and the rest counts from its end (ORO.FTL.235; CS FTL.1.225(a)(2))`);
        if (it.unkSb) return l(`${who}${sbZero ? '' : `: ${it.unkExact ? '' : 'pelo menos '}${hm(it.actualMin)}`} — ${unkWhat(it, 'pt')}, durante a tua assistência em casa; se for o serviço da chamada, o período começou com ele e o repouso conta do fim dele (ORO.FTL.235; CS FTL.1.225(b)(5))`, `${who}${sbZero ? '' : `: ${it.unkExact ? '' : 'at least '}${hm(it.actualMin)}`} — ${unkWhat(it, 'en')}, during your home standby; if it is the duty you were called out for, the duty period started with it and the rest counts from its end (ORO.FTL.235; CS FTL.1.225(b)(5))`);
        if (it.unkPlace) return l(`${who} ${hm(it.actualMin)} — o mínimo é incerto: ${unkWhat(it, 'pt')}${it.unkNoArr ? '' : ', depois do último voo'}; ${it.unkWhy ? '' : 'se for um voo, '}não se sabe onde ficaste, e o mínimo é 12 h na base ou 10 h fora (ORO.FTL.235(a)(1) e (b))`, `${who} ${hm(it.actualMin)} — the minimum is uncertain: ${unkWhat(it, 'en')}${it.unkNoArr ? '' : ', after the last flight'}; ${it.unkWhy ? '' : 'if it is a flight, '}where you ended up is unknown, and the minimum is 12 h at home base or 10 h away (ORO.FTL.235(a)(1) and (b))`);
        if (it.unkAfter) return l(`${who}${aNum} — o mínimo é incerto: ${unkWhat(it, 'pt')}, no dia de um serviço em terra e sem repouso entre os dois; se for um voo, o repouso antes dele tem um mínimo (ORO.FTL.235)`, `${who}${aNum} — the minimum is uncertain: ${unkWhat(it, 'en')}, on the day of a ground duty with no rest in between; if it is a flight, the rest before it has a minimum (ORO.FTL.235)`);
        // (2026-12-26, R25.) O código é de antes do último voo e pelo meio houve um serviço em terra: a dúvida do 'groundBetween'.
        // (3.ª revisão independente, achado 10.) Também com um serviço certo a que falta uma hora: aí não se diz "se for um serviço".
        // (4.ª revisão independente, achados 14 e 15.) … diz-se o que falta: UMA hora ("sem essa hora"; "sem as horas dele" lia-se como
        // as do voo) ou as duas ("sem essas horas") — também antes do serviço anterior (`unkPrev`).
        const noHrs = it.unkWhy === 'noTimes' ? ['sem essas horas', 'without those times'] : ['sem essa hora', 'without that time'];
        if (it.unkGround) return l(`${who} ${hm(it.actualMin)} — o mínimo é incerto: ${unkWhat(it, 'pt')}, antes do último voo; ${it.unkWhy ? noHrs[0] : 'se for um serviço'}, esse voo pode pedir mais repouso, e pelo meio houve um serviço em terra: a lei não diz se essas horas a mais ainda se pedem (ORO.FTL.235; CS FTL.1.235(c)(3))`, `${who} ${hm(it.actualMin)} — the minimum is uncertain: ${unkWhat(it, 'en')}, before the last flight; ${it.unkWhy ? noHrs[1] : 'if it is a duty'}, that flight may call for more rest, and there was a ground duty in between: the law does not say whether those extra hours still apply (ORO.FTL.235; CS FTL.1.235(c)(3))`);
        if (it.unkGlued) return l(`${who} ${hm(it.actualMin)} — o mínimo é incerto: ${unkWhat(it, 'pt')}, logo antes do serviço anterior; se fizer parte dele, o repouso mínimo é maior (ORO.FTL.235)`, `${who} ${hm(it.actualMin)} — the minimum is uncertain: ${unkWhat(it, 'en')}, right before the previous duty; if it is part of it, the minimum rest is longer (ORO.FTL.235)`);
        if (it.unkPrev) return l(`${who} ${hm(it.actualMin)} — o mínimo é incerto: ${unkWhat(it, 'pt')}, antes do serviço anterior; ${it.unkWhy ? noHrs[0] : 'se for um serviço'}, o repouso antes do serviço anterior pode ter sido reduzido e este aumenta pela diferença (CS FTL.1.235(c)(3))`, `${who} ${hm(it.actualMin)} — the minimum is uncertain: ${unkWhat(it, 'en')}, before the previous duty; ${it.unkWhy ? noHrs[1] : 'if it is a duty'}, the rest before the previous duty may have been reduced and this one is extended by the difference (CS FTL.1.235(c)(3))`);
        // (Revisão independente, 2026-12-24.) Sem horas, o número não é um mínimo nem um máximo: diz-se sem ele.
        if (it.unkNoNum) return l(`${who} — ${unkWhat(it, 'pt')}, sem horas: não se sabe o repouso que houve (ORO.FTL.235)`, `${who} — ${unkWhat(it, 'en')}, without times: the rest you had is unknown (ORO.FTL.235)`);
        const q = it.unkExact ? ['', ''] : it.unkAtLeast ? ['pelo menos ', 'at least '] : ['no máximo ', 'at most '];
        return l(`${who}${zero ? '' : `: ${q[0]}${hm(it.actualMin)}`} — ${unkWhat(it, 'pt')}; ${it.unkWhy ? 'o mínimo depende dessas horas' : 'se for um serviço, muda o repouso e o mínimo'} (ORO.FTL.235)`, `${who}${zero ? '' : `: ${q[1]}${hm(it.actualMin)}`} — ${unkWhat(it, 'en')}; ${it.unkWhy ? 'the minimum depends on those times' : 'if it is a duty, the rest and its minimum change'} (ORO.FTL.235)`);
      }
      if (it.status === 'unc' && it.kind === 'placeGap') return l(`${who}: no máximo ${hm(it.actualMin)} — o serviço de ${ddmm(it.gapPrevIso)} acabou em ${it.gapFrom} e o seguinte parte de ${it.gapDep}; falta um posicionamento na escala?`, `${who}: at most ${hm(it.actualMin)} — the duty on ${ddmm(it.gapPrevIso)} ended in ${it.gapFrom} and the next one departs from ${it.gapDep}; is a positioning missing from the roster?`);
      if (it.status === 'unc' && it.kind === 'noEnd') return l(`falta a hora de fim do serviço de ${ddmm(it.estIso)}: sem ela não se sabe o repouso mínimo a seguir`, `missing the end time of the duty on ${ddmm(it.estIso)}: without it the minimum rest after it is unknown`);
      // As pernas do serviço anterior não batem certo (ftl legsBrokenKind): o mínimo depende das horas certas (2026-11-11).
      // Abaixo do mínimo normal mas com as 12 h (base) / 10 h (fora) do repouso reduzido: só é legal se a companhia o tiver.
      if (it.status === 'unc' && it.kind === 'reducedRest') return l(`${who} ${hm(it.actualMin)} de ${hm(it.requiredMin)} — só é legal como repouso reduzido (CS FTL.1.235(c): se a companhia o tiver; o PSV seguinte reduz ${hm(it.diffMin)} e o repouso seguinte aumenta ${hm(it.diffMin)})`, `${who} ${hm(it.actualMin)} of ${hm(it.requiredMin)} — only legal as reduced rest (CS FTL.1.235(c): if the operator has it; the next FDP is reduced by ${hm(it.diffMin)} and the next rest extended by ${hm(it.diffMin)})`);
      // O repouso anterior foi, talvez, um repouso reduzido: este aumenta pela diferença.
      if (it.status === 'unc' && it.kind === 'reducedRestAfter') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: se o repouso anterior foi um repouso reduzido, este aumenta pela diferença (CS FTL.1.235(c)(3))`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: if the previous rest was a reduced rest, this one is extended by the difference (CS FTL.1.235(c)(3))`);
      // Dois serviços do dia anterior com 10 h ou mais entre eles: um PSV repartido ou dois PSV — o mínimo depende da leitura.
      if (it.status === 'unc' && it.kind === 'breakOrRest') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: os serviços de ${ddmm(it.prevIso)} podem ser um PSV repartido ou dois`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: the duties on ${ddmm(it.prevIso)} may be one split FDP or two`);
      // Só assistência em casa entre o último serviço e este PSV, sem um repouso com o mínimo desse serviço pelo meio.
      if (it.status === 'unc' && it.kind === 'standbyHome') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: antes só houve assistência em casa, e a lei não diz se o repouso a seguir se mede pelo último serviço ou pelo mínimo geral — fixa-o o esquema da companhia (CS FTL.1.225(b)(4) · ORO.FTL.225(f)(3))`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: only home standby came before, and the law does not say whether the rest after it is measured by the last duty or by the general minimum — the operator's scheme sets it (CS FTL.1.225(b)(4) · ORO.FTL.225(f)(3))`);
      // O serviço anterior foi prolongado e o repouso antes dele veio depois de uma assistência em casa: +2 h ou +4 h.
      if (it.status === 'unc' && it.kind === 'standbyCall') return l(`${who} ${hm(it.actualMin)} de ${hm(it.requiredMin)} — incerto: se o voo foi atribuído durante a assistência de ${ddmm(it.prevIso)}, não é preciso repouso entre os dois (CS FTL.1.225(b)(5); no aeroporto, (a)(2)); se já estava na escala, é curto`, `${who} ${hm(it.actualMin)} of ${hm(it.requiredMin)} — uncertain: if the flight was assigned during the standby on ${ddmm(it.prevIso)}, no rest is needed between them (CS FTL.1.225(b)(5)); if it was already rostered, it is short`);
      if (it.status === 'unc' && it.kind === 'groundBetween') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: o último voo pede horas a mais de repouso (prolongamento, fuso ou repouso a bordo) e pelo meio houve um serviço em terra; a lei não diz se ainda se pedem (ORO.FTL.205(d)(1) · CS FTL.1.235(b)(3))`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: the last flight calls for extra rest (extension, time zones or in-flight rest) and there was a ground duty in between; the law does not say whether it still applies (ORO.FTL.205(d)(1) · CS FTL.1.235(b)(3))`);
      if (it.status === 'unc' && it.kind === 'rotationNights') return l(`${who}: ${it.nightsActual} de ${it.nightsRequired} noites locais na base — incerto: desde o regresso da rotação houve uma assistência ou um serviço em terra, e a lei não diz se as noites ainda se pedem (CS FTL.1.235(b)(3))`, `${who}: ${it.nightsActual} of ${it.nightsRequired} local nights at base — uncertain: there was standby or a ground duty since the rotation returned, and the law does not say whether the nights still apply (CS FTL.1.235(b)(3))`);
      if (it.status === 'unc' && it.kind === 'extPreRest') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: o serviço de ${ddmm(it.prevIso)} foi prolongado, e o repouso a seguir aumenta 2 h ou 4 h conforme o repouso antes dele, que tem o mínimo incerto (ORO.FTL.205(d)(1))`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: the duty on ${ddmm(it.prevIso)} was extended, and the rest after it is increased by 2 h or 4 h depending on the rest before it, whose minimum is uncertain (ORO.FTL.205(d)(1))`);
      if (it.status === 'unc' && it.kind === 'extAfterStandby') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: o serviço de ${ddmm(it.prevIso)} foi prolongado, e o repouso a seguir aumenta 2 h ou 4 h conforme o repouso antes dele, que veio depois de uma assistência em casa (ORO.FTL.205(d)(1) · ORO.FTL.225(f)(3))`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: the duty on ${ddmm(it.prevIso)} was extended, and the rest after it is increased by 2 h or 4 h depending on the rest before it, which followed home standby (ORO.FTL.205(d)(1) · ORO.FTL.225(f)(3))`);
      if (it.status === 'unc' && it.kind === 'legTimes') return l(`${who} ${hm(it.actualMin)} — o mínimo fica entre ${hm(it.requiredMin)} e ${hm(it.requiredHiMin)}: as horas das pernas do serviço de ${ddmm(it.prevIso)} não batem certo`, `${who} ${hm(it.actualMin)} — the minimum is between ${hm(it.requiredMin)} and ${hm(it.requiredHiMin)}: the leg times of the duty on ${ddmm(it.prevIso)} do not add up`);
      if (it.status === 'unc') return l(`falta o fim do serviço de ${ddmm(it.prevIso)}`, `missing the end of the duty on ${ddmm(it.prevIso)}`);
      // Mais de 16 h do início da assistência à apresentação: fora nas duas leituras, por regras diferentes (data/today.js over16).
      if (it.kind === 'standbyOver16') return l(`${who} ${hm(it.actualMin)} de ${hm(it.requiredMin)} — curto se o voo já estava na escala; se foi atribuído durante a assistência de ${ddmm(it.prevIso)}, ela teria durado ${hm(it.standbyMin)}, acima das 16 h (CS FTL.1.225(b)(1))`, `${who} ${hm(it.actualMin)} of ${hm(it.requiredMin)} — short if the flight was already rostered; if it was assigned during the standby on ${ddmm(it.prevIso)}, standby would have lasted ${hm(it.standbyMin)}, over 16 h (CS FTL.1.225(b)(1))`);
      if (it.actualMin < it.requiredMin) return `${who} ${hm(it.actualMin)} ${l('de', 'of')} ${hm(it.requiredMin)}`;
      return l(`${who}: ${it.nightsActual} de ${it.nightsRequired} noites locais`, `${who}: ${it.nightsActual} of ${it.nightsRequired} local nights`);
    }
    case 'recovery': {
      // Os códigos de que o aviso depende: um, ou vários (cada código lê-se por si — data/recoveryReadings.js).
      const codes = Array.isArray(it.unkCodes) && it.unkCodes.length ? it.unkCodes : (it.unkCode ? [it.unkCode] : []);
      const list = codes.length > 1 ? `${codes.slice(0, -1).join(', ')} ${l('e', 'and')} ${codes[codes.length - 1]}` : codes[0] || '';
      // O aviso próprio dos códigos sem as duas horas: a recuperação não se consegue conferir.
      if (it.kind === 'recoveryUnread') {
        if (it.many) return l('a recuperação não se consegue conferir: há demasiados códigos que a app não conhece', 'the recovery cannot be checked: there are too many codes the app does not know');
        // O que falta aos códigos: só a hora de fim (`loose` 'noEnd') ou as horas.
        if (it.loose === 'noEnd') return codes.length > 1
          ? l(`a recuperação não se consegue conferir: falta a hora de fim aos códigos ${list}`, `the recovery cannot be checked: codes ${list} are missing their end times`)
          : l(`a recuperação não se consegue conferir: falta a hora de fim ao código ${list}`, `the recovery cannot be checked: code ${list} is missing its end time`);
        return codes.length > 1
          ? l(`a recuperação não se consegue conferir: faltam horas aos códigos ${list}`, `the recovery cannot be checked: codes ${list} are missing times`)
          : l(`a recuperação não se consegue conferir: faltam horas ao código ${list}`, `the recovery cannot be checked: code ${list} is missing times`);
      }
      // O aviso que já era incerto por outro motivo (o tipo de horário, a aclimatação, o sítio) e que também depende de um código: dizem-se os dois.
      const cPt = codes.length > 1 ? `dos códigos ${list}` : `do código ${list}`, cEn = codes.length > 1 ? `codes ${list}` : `code ${list}`;
      const also = codes.length ? l(` e ${cPt} que a app não conhece`, ` and on ${cEn}, which the app does not know`) : '';
      const u = !it.uncertain ? ''
        : it.why === 'unknown' ? (codes.length > 1
          // Com dois ou mais códigos o aviso pode só existir quando UM é serviço e o outro não (cada um lê-se por si): não se diz "se forem serviços".
          ? l(` (depende do que forem os códigos ${list}, que a app não conhece)`, ` (depends on what codes ${list} are; the app does not know them)`)
          : l(` (depende do código ${list} que a app não conhece: se for um serviço, conta)`, ` (depends on code ${list}, which the app does not know: if it is a duty, it counts)`))
        : it.why === 'place' ? l(` (o matinal parte de outro aeroporto: não se sabe se a passagem é na base${codes.length ? `; depende também ${cPt} que a app não conhece` : ''})`, ` (the early start departs from another airport: whether the transition is at home base is unknown${codes.length ? `; it also depends on ${cEn}, which the app does not know` : ''})`)
        : it.why === 'acclim' ? l(` (depende do fuso a que estás aclimatado${also})`, ` (depends on the time zone you are acclimatised to${also})`)
        : it.why === 'both' ? (codes.length
          ? l(` (depende do tipo de horário, do fuso a que estás aclimatado${also})`, ` (depends on the schedule type, on the time zone you are acclimatised to${also})`)
          : l(' (depende do tipo de horário e do fuso a que estás aclimatado)', ' (depends on the schedule type and the time zone you are acclimatised to)'))
        // (2026-12-25) Os 2 dias locais 2 × por mês com as duas contas a não concordar: a lei não diz como se conta (ORO.FTL.235(d)).
        : it.why === 'count' ? l(` (depende de como se conta um repouso comprido, ou um que passa de um mês para o outro${codes.length ? `,${also}` : ''})`, ` (depends on how a long rest, or one that crosses into another month, is counted${codes.length ? `,${also}` : ''})`)
        : l(` (depende do tipo de horário${also})`, ` (depends on the schedule type${also})`);
      if (it.kind === 'recovery168') return l(`mais de 168 h sem repouso de recuperação${u}`, `over 168 h without recovery rest${u}`);
      if (it.kind === 'recovery60') return l(`a recuperação tem de ter 60 h${u}`, `the recovery rest must be 60 h${u}`);
      if (it.kind === 'transitionNight') return l(`falta 1 noite local antes do matinal${u}`, `1 local night missing before the early start${u}`);
      if (it.kind === 'recoveryDays') { const mi = Number(String(it.month || '').slice(5, 7)) - 1; return l(`menos de 2 folgas de 2 dias em ${MONTHS.pt[mi] || it.month}${u}`, `fewer than 2 two-day recoveries in ${MONTHS.en[mi] || it.month}${u}`); }
      if (it.kind === 'baseChange') return l(`mudança de base sem 72 h de repouso${u}`, `base change without 72 h of rest${u}`);
      return l(`repouso de recuperação${u}`, `recovery rest${u}`);
    }
    case 'placeGap': return it.next
      ? l(`acaba em ${it.arr}, mas o serviço de ${ddmm(it.nextIso)} parte de ${it.dep} — falta um posicionamento na escala?`, `ends in ${it.arr}, but the duty on ${ddmm(it.nextIso)} departs from ${it.dep} — is a positioning missing from the roster?`)
      : l(`parte de ${it.dep}, mas o serviço de ${ddmm(it.prevIso)} acabou em ${it.from} — falta um posicionamento na escala?`, `departs from ${it.dep}, but the duty on ${ddmm(it.prevIso)} ended in ${it.from} — is a positioning missing from the roster?`);
    case 'nightSectors': return it.doubt && it.why === 'unknown'
      ? l(`${it.sectors} setores à noite: a escala tem um código que a app não conhece (${it.unkCode}) numa noite ao lado — se for um serviço noturno, são noites seguidas (máx. ${it.limit})`,
        `${it.sectors} sectors at night: the roster has a code the app does not know (${it.unkCode}) on a neighbouring night — if it is a night duty, the nights are consecutive (max ${it.limit})`)
      : it.doubt && it.why === 'acclim'
      ? l(`${it.sectors} setores à noite: não se sabe a que fuso estás aclimatado (Quadro 1) e, conforme o fuso, um dos serviços é ou não noturno — podem não ser noites seguidas (máx. ${it.limit})`,
        `${it.sectors} sectors at night: your acclimatisation is unknown (Table 1) and, depending on the time zone, one of the duties is or is not a night duty — the nights may not be consecutive (max ${it.limit})`)
      : it.doubt && it.why === 'overlap'
      ? l(`${it.sectors} setores à noite: num dos dois dias a escala tem dois voos ao mesmo tempo, ou o mesmo voo com outras horas, e não se sabe qual vale (máx. ${it.limit})`,
        `${it.sectors} sectors at night: on one of the two days the roster has two flights at the same time, or the same flight with other times, and it is not known which one stands (max ${it.limit})`)
      : it.doubt
      ? l(`${it.sectors} setores à noite: entre as duas noites há uma reserva, uma assistência em casa, um serviço sem horas ou um serviço com menos de 10 h de repouso de um dos lados — pode quebrar a sequência${it.why === 'both' ? '; e não se sabe a que fuso estás aclimatado (Quadro 1)' : ''} (máx. ${it.limit})`,
        `${it.sectors} sectors at night: between the two nights there is a reserve, a home standby, a duty without times or a duty with less than 10 h of rest on one side — it may break the sequence${it.why === 'both' ? '; and your acclimatisation is unknown (Table 1)' : ''} (max ${it.limit})`)
      : !it.gapNights
        ? l(`${it.sectors} setores em noites seguidas (máx. ${it.limit})`, `${it.sectors} sectors on consecutive nights (max ${it.limit})`)
        : l(`${it.sectors} setores em noites seguidas: só repouso entre elas, mesmo com ${it.gapNights === 1 ? '1 noite livre' : `${it.gapNights} noites livres`} (FAQ EASA 47617) (máx. ${it.limit})`,
          `${it.sectors} sectors on consecutive nights: only rest between them, even with ${it.gapNights === 1 ? '1 free night' : `${it.gapNights} free nights`} (EASA FAQ 47617) (max ${it.limit})`);
    case 'limit': {
      const t = (LIMIT_TXT[it.key] || {})[it.id];
      const what = it.key === 'voo' ? l('voo', 'flight') : l('serviço', 'duty');
      return t ? l(`${what} ${hm(it.doneMin)} ${t[0]} (máx. ${t[2] === 1000 ? '1 000' : t[2]} h)`, `${what} ${hm(it.doneMin)} ${t[1]} (max ${t[2] === 1000 ? '1,000' : t[2]} h)`) : `${what} ${hm(it.doneMin)}`;
    }
    case 'limitUnc': {
      const t = (LIMIT_TXT[it.key] || {})[it.id];
      const what = it.key === 'voo' ? l('voo', 'flight') : l('serviço', 'duty');
      const n = it.estDays || 0;
      // CADA DIA DIZ-SE PELO QUE É (2026-12-23): com um código que a app não conhece (camada 2: no mínimo nada, no máximo a duração do
      // evento) · com um serviço a que faltam horas (ponto 3: no máximo o tempo que pode ter ocupado) · com o tempo em terra a ler-se de
      // duas maneiras (um PSV repartido ou dois, a assistência até à apresentação ou não). Só o que sobra é sem hora de apresentação.
      const u = it.unkDays || 0, m = it.missDays || 0, r = it.readDays || 0, rest = n - u - m - r + (it.bothDays || 0), cs = (it.unkCodes || []).join(', ');   // `bothDays`: os dias que contam por duas razões (um código e um serviço a que faltam horas)
      const dias = (k) => l(k === 1 ? '1 dia' : `${k} dias`, k === 1 ? '1 day' : `${k} days`);
      const why = [
        u ? l(`${dias(u)} com um código que a app não conhece${cs ? ` (${cs})` : ''}${it.looseDays ? ' (sem as duas horas, o máximo é uma convenção: o dia inteiro, ou até ao serviço seguinte ou 24 h)' : ''}`,
          `${dias(u)} with a code the app does not know${cs ? ` (${cs})` : ''}${it.looseDays ? ' (without both times, the maximum is a convention: the whole day, or until the next duty or 24 h)' : ''}`) : null,
        m ? l(`${dias(m)} com um serviço a que faltam horas (o máximo é uma convenção: até ao serviço seguinte ou 24 h, ou desde as 00:00)`, `${dias(m)} with a duty missing its times (the maximum is a convention: until the next duty or 24 h, or from 00:00)`) : null,
        r ? l(`${dias(r)} em que o tempo em terra se lê de duas maneiras (intervalo ou repouso)`, `${dias(r)} whose ground time can be read two ways (break or rest)`) : null,
        rest > 0 ? l('serviços sem hora de apresentação', 'duties without a report time') : null,
      ].filter(Boolean);
      if (t && (u || m || why.length > 1)) {
        const txt = why.length > 1 ? `${why.slice(0, -1).join(', ')} ${l('e', 'and')} ${why[why.length - 1]}` : why[0];
        return l(`${what} ${hm(it.doneMin)} a ${hm(it.doneMaxMin)} ${t[0]} (máx. ${t[2]} h): ${txt}`, `${what} ${hm(it.doneMin)} to ${hm(it.doneMaxMin)} ${t[1]} (max ${t[2]} h): ${txt}`);
      }
      // Uma razão só: as duas leituras, ou a hora de apresentação em falta.
      if (t && it.readDays && it.readDays >= n) return l(`${what} ${hm(it.doneMin)} a ${hm(it.doneMaxMin)} ${t[0]} (máx. ${t[2]} h): depende de como se lê o tempo em terra de ${n === 1 ? '1 dia' : `${n} dias`} (intervalo ou repouso)`, `${what} ${hm(it.doneMin)} to ${hm(it.doneMaxMin)} ${t[1]} (max ${t[2]} h): it depends on how the ground time of ${n === 1 ? '1 day' : `${n} days`} is read (break or rest)`);
      return t ? l(`${what} ${hm(it.doneMin)} a ${hm(it.doneMaxMin)} ${t[0]} (máx. ${t[2]} h): falta a hora de apresentação de ${n === 1 ? '1 serviço' : `${n} serviços`}`,
        `${what} ${hm(it.doneMin)} to ${hm(it.doneMaxMin)} ${t[1]} (max ${t[2]} h): missing the report time of ${n === 1 ? '1 duty' : `${n} duties`}`) : what;
    }
    case 'aeFdp': return it.status === 'bad'
      ? (it.excessMin ? l(`excede o limite do acordo em ${hm(it.excessMin)}`, `over the agreement limit by ${hm(it.excessMin)}`) : l('excede o limite do acordo', 'over the agreement limit'))
      : l('limite do acordo por confirmar', 'agreement limit to confirm');
    case 'ae': return it.status === 'bad' ? l(`acordo: ${ruleTitle(it.id, 'pt').toLowerCase()}`, `agreement: ${ruleTitle(it.id, 'en').toLowerCase()}`)
      : l(`acordo: ${ruleTitle(it.id, 'pt').toLowerCase()} por confirmar`, `agreement: ${ruleTitle(it.id, 'en').toLowerCase()} to confirm`);
    default: return '';
  }
};
