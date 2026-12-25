// O QUE A ESCALA NÃO DIZ, NO MOTOR — módulo PURO (sessão Fable 5.2, 2026-11-17/18). Dois casos, a mesma regra:
//   · OS CÓDIGOS QUE A APP NÃO CONHECE (camada 2, ponto 9; golden scripts/unknown-codes.test.js). A camada 1 guarda-os por dia:
//     `unknown` = { 'AAAA-MM-DD': [{ code, title, start: 'HH:MM', end: 'HH:MM', endISO? }] } — um evento com horas e com a forma
//     de um código da escala que a app não sabe ler (data/calendarParse.js `unknownOf`). Pode ser um serviço (um PSV, uma
//     assistência, uma formação, um posicionamento) ou não ser nada.
//   · OS SERVIÇOS A QUE FALTAM HORAS (ponto 3; golden scripts/incomplete.test.js): um serviço da escala sem hora de fim, sem
//     hora de início, ou sem horas nenhumas. Sabe-se o que é; não se sabe quanto tempo ocupou.
// A lei conta cada leitura de maneira diferente e a app não escolhe ("a lei é que manda"): em cada conta dão-se as duas pontas —
//   · ORO.FTL.210 (serviço em 7, 14 e 28 dias; voo em 28 dias, no ano civil e em 12 meses): no mínimo nada (o que se sabe); no
//     máximo o tempo que o evento pode ter ocupado, menos o que já conta como serviço (um código DENTRO de um voo não acrescenta
//     nada). Se puder ser um voo, esse tempo é também o máximo de tempo de voo (revisão independente, achado 10).
//   · ORO.FTL.235 (repouso): data/today.js — curto só se o for em todas as leituras, certo só se o for em todas.
//   · Recuperação e noites seguidas (só os códigos): as três leituras (nada · um serviço em terra · um PSV).
// CONVENÇÕES (a lei não dá um teto ao período de serviço — dizem-se no ecrã): um serviço sem fim conta, no máximo, até ao
// serviço seguinte da escala ou 24 h depois de começar; um serviço sem início, desde as 00:00 do seu dia (e, se o fim é até ao
// meio-dia, pode ser o da madrugada seguinte: conta até lá); sem horas, o dia todo.
// OS CÓDIGOS SEM AS DUAS HORAS (2026-12-24, `unknownLoose`) contam pelas mesmas convenções: antes não entravam em conta nenhuma.
import { isFdpDuty } from './rules/fdpRules';

const hm = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t == null ? '' : t)); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const at = (iso, min, addDays = 0) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d + addDays, 0, min, 0, 0); };
const isoOf = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const pad = (n) => String(n).padStart(2, '0');
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;

export const hasUnknown = (unknown) => !!unknown && Object.keys(unknown).some((k) => Array.isArray(unknown[k]) && unknown[k].length);

// Os códigos com início e fim em INSTANTES (o relógio do dispositivo, como o repouso), por ordem. Um fim anterior ao início é
// do dia seguinte; um evento de vários dias acaba no dia `endISO`. Sem as duas horas, ou com o início igual ao fim (não se sabe
// quanto durou — não se inventam 24 h; revisão independente, achado 11), não se situa no tempo: fica só o aviso do dia (camada 1).
export const unknownSpans = (unknown) => {
  const out = [];
  if (!unknown) return out;
  for (const iso of Object.keys(unknown)) {
    if (!ISO_RE.test(iso) || !Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      const s = hm(u && u.start), e = hm(u && u.end);
      if (s == null || e == null) continue;
      const start = at(iso, s);
      const far = u && ISO_RE.test(String(u.endISO || '')) && u.endISO > iso;
      let end = far ? at(u.endISO, e) : at(iso, e);
      if (!far && e < s) end = at(iso, e, 1);
      if (+end <= +start) continue;
      out.push({ iso, code: (u && u.code) || '?', start, end, fdp: true });
    }
  }
  return out.sort((a, b) => +a.start - +b.start);
};

// O que já conta como período de serviço à volta de um dia (da apresentação — sem ela, dos calços — ao fim; nos voos, o
// pós-voo). A assistência em casa fica de fora: só conta 25 % (CS FTL.1.225(b)(3)) e o código pode ser um serviço inteiro.
const knownIntervals = (duties, iso, postFlightMin, only = null) => {
  const out = [];
  for (const k of [-1, 0, 1]) {
    const day = isoOf(at(iso, 0, k)), x = duties && duties[day];
    if (!x || x.deleted) continue;
    for (const s of [x, ...(Array.isArray(x.extra) ? x.extra : [])]) {
      if (!s || s.kind === 'reserve' || s.kind === 'standby_home') continue;
      if (only && !only(s)) continue;
      const st = hm(s.report_time) != null ? hm(s.report_time) : hm(s.block_off != null ? s.block_off : (Array.isArray(s.legs) && s.legs.length ? s.legs[0].off : null));
      const so = hm(s.signOff), on = hm(s.block_on);
      const en = so != null ? so : (on != null ? on + ((s.kind || 'flight') === 'flight' ? (postFlightMin || 0) : 0) : null);
      if (st == null || en == null) continue;
      const add = Math.floor(en / 1440), a = at(day, st); let b = at(day, en % 1440, add); if (+b <= +a) b = at(day, en % 1440, add + 1);   // o dia seguinte, também na noite da mudança da hora
      out.push([+a, +b]);
    }
  }
  return out;
};
// Os troços de [a, b] que não estão em nenhum dos intervalos.
const minus = (a, b, cuts) => {
  let parts = [[a, b]];
  for (const [c, d] of cuts) {
    const next = [];
    for (const [x, y] of parts) {
      if (d <= x || c >= y) { next.push([x, y]); continue; }
      if (c > x) next.push([x, c]);
      if (d < y) next.push([d, y]);
    }
    parts = next;
  }
  return parts;
};

// OS CÓDIGOS SEM AS DUAS HORAS (sessão Fable 5.2, 2026-12-24; golden scripts/unknown-codes.test.js, parte 9). Um evento de dia
// inteiro com "RP 05:40" no texto, ou um evento com o início igual ao fim, tem a forma de um código e pode ser um serviço como os
// outros — só não se sabe quanto durou. Antes não entrava em conta nenhuma: os limites e o repouso davam por certo um período que
// podia ter mais um serviço. O tempo que cada um PODE ter ocupado, pelas convenções dos serviços conhecidos a que faltam horas
// (ver o topo; a lei não dá um teto ao período de serviço, ORO.FTL.105(11)):
//   · sem hora de início (`loose` 'noTimes') → o dia inteiro em que está (ORO.FTL.105(15): das 00:00 às 24:00). Só com a hora de
//     fim conta igual: o início não se sabe (a leitura do calendário nunca guarda um código assim);
//   · com hora de início e sem fim, ou com o fim igual ao início ('noEnd') → dessa hora até ao serviço seguinte da escala, ou
//     24 h depois.
// No mínimo não conta nada, como os outros códigos. Devolve [{ iso, code, start, end, fdp: true, loose }], por ordem.
// (Revisão independente, 2026-12-24.) "O dia inteiro" é a leitura que mais pesa nas SOMAS (o 210). Não é a que mais pesa em tudo:
// a passagem de um fim tardio para um início matinal depende da HORA a que o serviço começa (CS FTL.1.235(a)(1)), e um serviço que
// começa nesse dia pode acabar no seguinte. Para as contas que se fazem por leituras (a recuperação), `noTimes` dá as outras duas:
// 'early' = começa às 05:00 (matinal nos dois tipos de horário) · 'late' = começa no fim do dia e vai até ao serviço seguinte ou 24 h.
// (O oráculo com amostras apontadas, 2026-12-24 — golden scripts/recovery-readings.test.js, parte 11.) Faltavam duas pontas, e com
// elas perdia-se a noite local que o código pode pôr em falta:
//   · 'dawn' = a madrugada do próprio dia (00:00–05:00): o código pode ser o serviço NOTURNO antes do matinal conhecido desse dia;
//   · o 'early' começa no início matinal mais cedo que CABE: se às 05:00 ainda decorre um serviço conhecido (o voo da noite que acaba
//     às 05:10), começa quando ele acaba — desde que seja até às 06:59, o fim da faixa matinal mais larga (ORO.FTL.105(8)(a)); por cima
//     de uma assistência fica nas 05:00, que o código pode ser o serviço da chamada.
export const unknownLoose = (unknown, duties = {}, { postFlightMin = 0, noTimes = null } = {}) => {
  const out = [];
  if (!unknown) return out;
  for (const iso of Object.keys(unknown)) {
    if (!ISO_RE.test(iso) || !Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      if (!u || unknownSpans({ [iso]: [u] }).length) continue;   // com as duas horas é exato: não entra aqui
      const s = hm(u.start), code = u.code || '?';
      const until = (start) => new Date(Math.min(+start + DAY_MS, ...knownIntervals(duties, iso, postFlightMin).map((p) => p[0]).filter((t) => t > +start)));
      if (s == null) {
        let start = noTimes === 'early' ? at(iso, 300) : noTimes === 'late' ? at(iso, 1439) : at(iso, 0);
        if (noTimes === 'early') {
          const hard = knownIntervals(duties, iso, postFlightMin, (x) => x.kind !== 'standby_airport');
          let t = +start;
          for (let moved = true; moved;) { moved = false; for (const [a, b] of hard) if (a <= t && t < b) { t = b; moved = true; } }
          if (t <= +at(iso, 419)) start = new Date(t);
        }
        const end = noTimes === 'late' ? until(start) : noTimes === 'dawn' ? at(iso, 300) : at(iso, 0, 1);
        out.push({ iso, code, start, end, fdp: true, loose: 'noTimes' });
        continue;
      }
      const start = at(iso, s);
      out.push({ iso, code, start, end: until(start), fdp: true, loose: 'noEnd' });
    }
  }
  return out.sort((a, b) => +a.start - +b.start);
};
// O TEMPO QUE OS CÓDIGOS PODEM TER OCUPADO: os que têm as duas horas, exatos; os outros, pelas convenções (`loose`). É isto que
// as contas leem (o 210, o repouso, a recuperação, as noites seguidas, o Registo) — `unknownSpans` fica para o que é exato.
export const unknownMaybe = (unknown, duties = {}, opts = {}) => [...unknownSpans(unknown), ...unknownLoose(unknown, duties, opts)].sort((a, b) => +a.start - +b.start);

// Um evento de mais de 24 h é um serviço POR DIA, como nos códigos que a app conhece (auditoria A-229, data/calendarParse.js
// mapNonFlightDays); até 24 h fica no dia em que começa, mesmo que passe a meia-noite.
const perDay = ({ iso, start, end }) => {
  if (+end - +start <= DAY_MS) return [{ iso, start, end }];
  const out = [];
  for (let a = start; +a < +end;) {
    const mid = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1), b = +mid < +end ? mid : end;
    out.push({ iso: isoOf(a), start: a, end: b });
    a = b;
  }
  return out;
};
// OS CÓDIGOS QUE PODEM SER UM SERVIÇO EM FALTA, um por evento e por dia: { iso, code, start, end (null = não se sabe), iso0 (o dia em que o
// evento começa), u (como está guardado) }. Um que está inteiro
// dentro de um serviço conhecido não é um serviço que falta (a mesma regra do máximo do 210); um sem horas pode sê-lo.
export const unknownOutside = (unknown, duties = {}, { postFlightMin = 0 } = {}) => {
  const out = [];
  for (const iso of Object.keys(unknown || {}).sort()) {
    if (!ISO_RE.test(iso) || !Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      if (!u) continue;
      const [span] = unknownSpans({ [iso]: [u] }), code = u.code || '?', src = { iso0: iso, u };
      if (!span) { out.push({ iso, code, start: null, end: null, ...src }); continue; }
      for (const p of perDay(span)) if (minus(+p.start, +p.end, knownIntervals(duties, p.iso, postFlightMin)).length) out.push({ iso: p.iso, code, start: p.start, end: p.end, ...src });
    }
  }
  return out;
};

// UM CÓDIGO SEM LEITURA NENHUMA (revisão independente, 2026-12-25): com as duas horas e INTEIRO dentro de um serviço conhecido — a mesma
// regra do `unknownReadings` e do `unknownOutside` (esse tempo já é serviço, seja o código o que for; por cima de uma assistência, em casa
// ou no aeroporto, o código fica: pode ser o serviço da chamada). `span` = um evento de `unknownSpans` / `unknownMaybe`. Quem lê o código
// "como um voo" sem passar pelas leituras (o repouso, data/today.js) pergunta aqui primeiro.
export const unknownInside = (span, duties = {}, { postFlightMin = 0 } = {}) => !!span && !span.loose && !!span.start && !!span.end
  && perDay(span).every((p) => !minus(+p.start, +p.end, knownIntervals(duties, p.iso, postFlightMin, (s) => s.kind !== 'standby_airport')).length);

// A ESCALA DE UMA TROCA (a Simulação, 2026-12-24): um dia de folga fica livre — os códigos desse dia saem, como saem os serviços (de um evento de
// vários dias sai só essa parte); e um código que estava dentro de um serviço que a troca tira sai com ele. `free` = os dias livres; `near` = os dias
// da troca. Sem nada a tirar devolve o mesmo objeto.
export const unknownWithout = (unknown, duties = {}, { free = [], near = [] } = {}, opts = {}) => {
  if (!hasUnknown(unknown) || !near.length) return unknown;
  const F = new Set(free), N = new Set(near.flatMap((d) => [-1, 0, 1].map((k) => isoOf(at(d, 0, k))))), left = unknownOutside(unknown, duties, opts), out = {};
  const put = (iso, u) => (out[iso] || (out[iso] = [])).push(u);
  let same = true;
  for (const iso of Object.keys(unknown)) {
    if (!Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      const parts = left.filter((x) => x.u === u), keep = parts.filter((x) => !F.has(x.iso));
      if (parts.length ? keep.length === parts.length : !N.has(iso)) { put(iso, u); continue; }
      same = false;
      for (const x of keep) { const e = isoOf(x.end); put(x.iso, { code: x.code, title: u.title, start: clk(x.start), end: clk(x.end), ...(e > x.iso ? { endISO: e } : {}) }); }
    }
  }
  return same ? unknown : out;
};

// OS MESMOS, COMO OS ECRÃS OS MOSTRAM (2026-12-24): { 'AAAA-MM-DD': [{ code, title, start, end ('HH:MM' ou null), iso0 }] }, pela hora. Um dia que
// só tem um código não é uma folga — a app não sabe o que é. A Escala, os Números e o Início leem todos daqui.
const clk = (t) => `${pad(t.getHours())}:${pad(t.getMinutes())}`;
const asDay = ({ code, start, end, iso0, u }) => ({ code, title: u.title || code, start: start ? clk(start) : (hm(u.start) != null ? u.start : null), end: end ? clk(end) : null, iso0 });
const byHour = (a, b) => (a.start || '99').localeCompare(b.start || '99');
export const unknownByDay = (unknown, duties = {}, opts = {}) => {
  const out = {};
  for (const x of unknownOutside(unknown, duties, opts).sort((a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0))) (out[x.iso] || (out[x.iso] = [])).push(asDay(x));
  for (const k of Object.keys(out)) out[k].sort(byHour);
  return out;
};
// OS QUE AINDA NÃO ACABARAM, por ordem: { iso, code, title, start, end, iso0, live (já começou) }. Um sem horas conta até ao fim do seu dia.
export const unknownAhead = (unknown, duties = {}, now = new Date(), opts = {}) => unknownOutside(unknown, duties, opts)
  .filter((x) => +(x.end || at(x.iso, 0, 1)) > +now)
  .map((x) => ({ iso: x.iso, ...asDay(x), live: !!x.start && +x.start <= +now }))
  .sort((a, b) => (a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : byHour(a, b)));

// O QUE CADA LEITURA DO CALENDÁRIO GUARDA. `list` = o que a leitura trouxe ({ dateISO, code, title, start, end, endISO? }). De hoje em diante a
// escala manda: os da janela são substituídos. Nos dias que já passaram só se acrescenta: os calendários das companhias apagam os
// eventos antigos, e um código não deixa de ter existido por isso. Sem mudanças devolve o mesmo objeto.
const sig = (c) => [c.code, c.start || '', c.end || '', c.endISO || ''].join('|');
export const mergeUnknown = (prev, list, { start, end, today }) => {
  const o = {};
  for (const k of Object.keys(prev || {})) if (k < today || k < start || k > end) o[k] = prev[k];
  for (const u of list || []) {
    if (!u || !ISO_RE.test(String(u.dateISO || ''))) continue;
    const c = { code: u.code, title: u.title, start: u.start || null, end: u.end || null, ...(u.endISO ? { endISO: u.endISO } : {}) };
    const day = o[u.dateISO] || [];
    if (!day.some((x) => sig(x) === sig(c))) o[u.dateISO] = [...day, c];
  }
  const text = (m) => JSON.stringify(Object.keys(m).sort().map((k) => [k, m[k].map(sig).sort()]));
  if (prev && text(prev) === text(o)) return prev;
  return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
};
// Os códigos que uma leitura trouxe e que não estavam nesse dia, de `from` em diante (uma hora que mudou não é um código novo).
export const freshUnknown = (prev, next, from) => Object.keys(next || {}).filter((k) => k >= from).sort()
  .flatMap((iso) => next[iso].filter((c) => !((prev && prev[iso]) || []).some((x) => x.code === c.code)).map((c) => ({ iso, code: c.code })));

// OS SERVIÇOS A QUE FALTAM HORAS: o tempo que cada um pode ter ocupado (ver as convenções no topo).
//   `why`: 'noEnd' (tem início — a apresentação ou, sem ela, os calços — e não tem fim) · 'noStart' (tem fim e não tem início)
//          · 'noTimes' (não tem horas).
//   `c210`: conta para o serviço do ORO.FTL.210 por aqui (um voo sem apresentação já é contado pelo registo do voo — ftl/index.js
//           noReportEntry: o pós-voo e o tempo de voo, mais 24 h no máximo — e não se conta duas vezes).
//   `voo`:  pode ser tempo de voo que a escala não diz (um PSV sem `flight_minutes`).
//   `rest`: entra na linha do repouso como "tempo que pode ser serviço" (data/today.js `svcs.unk`). Um serviço com apresentação e
//           sem fim já está na linha (o repouso a seguir a ele fica incerto, 'noEnd'): não entra duas vezes.
//   `fdp`:  pode ser um PSV (ORO.FTL.235: o mínimo é "antes de um PSV").
export const incompleteSpans = (duties = {}, { postFlightMin = 0 } = {}) => {
  const out = [];
  for (const iso of Object.keys(duties || {}).sort()) {
    const x = duties[iso];
    if (!ISO_RE.test(iso) || !x || x.deleted) continue;
    for (const s of [x, ...(Array.isArray(x.extra) ? x.extra : [])]) {
      if (!s || s.kind === 'reserve') continue;
      const kind = s.kind || 'flight', isFl = kind === 'flight';
      const R = hm(s.report_time), off = hm(s.block_off != null ? s.block_off : (Array.isArray(s.legs) && s.legs.length ? s.legs[0].off : null));
      const on = hm(s.block_on), so = hm(s.signOff);
      const endC = so != null ? so : (on != null ? on + (isFl ? (postFlightMin || 0) : 0) : null);
      const vooMin = Math.round(s.flight_minutes || 0);
      const fdp = isFdpDuty(s);
      const base = { iso, code: null, kind, fdp, voo: fdp && !vooMin };
      const st = R != null ? R : off;
      if (st != null && endC == null) {
        const start = at(iso, st), cap = +start + DAY_MS;
        const nexts = knownIntervals(duties, iso, postFlightMin).map((p) => p[0]).filter((t) => t > +start);
        const end = new Date(Math.min(cap, ...nexts));
        out.push({ ...base, why: 'noEnd', start, end, c210: true, rest: R == null });
      } else if (st == null) {
        // O registo do voo (noReportEntry) já conta um voo sem apresentação quando há tempo de voo ou pós-voo.
        const counted = vooMin > 0 || (isFl && so == null && (postFlightMin || 0) > 0);
        if (endC != null) {
          // (2.ª revisão independente, achado 4.) Sem o início não se sabe se o fim é do próprio dia ou da madrugada seguinte (um
          // serviço que se apresenta à noite): um fim até ao meio-dia conta até ao dia seguinte (`amb`; `endLo` = o fim no próprio dia).
          const start = at(iso, 0), endLo = at(iso, endC % 1440, Math.floor(endC / 1440));
          const amb = endC <= 720;
          const end = amb ? at(iso, endC % 1440, Math.floor(endC / 1440) + 1) : endLo;
          if (+end > +start) out.push({ ...base, why: 'noStart', start, end, endLo, amb, c210: !counted, rest: true });
        } else out.push({ ...base, why: 'noTimes', start: at(iso, 0), end: at(iso, 0, 1), c210: !counted, rest: true });
      }
    }
  }
  return out.sort((a, b) => +a.start - +b.start);
};

// O MÁXIMO que os códigos novos e os serviços a que faltam horas podem acrescentar a cada DIA LOCAL (ORO.FTL.105(15): das 00:00
// às 24:00): { 'AAAA-MM-DD': { min (serviço), codes, voo? (tempo de voo), miss? (serviços a que faltam horas), spill?, loose? (há
// um código sem as duas horas) } } — só os dias com alguma coisa. Um evento que passa a meia-noite reparte-se pelos dois dias
// (`spill` no 1.º: o resto está no seguinte).
// (2026-12-24.) O TEMPO NÃO SE CONTA DUAS VEZES: dois eventos por cima um do outro ocupam, no máximo, a UNIÃO dos dois — antes
// somavam-se (um código de 8 h e outro sem horas no mesmo dia davam 32 h num dia de 24 h). E o que já conta como serviço tira-se
// em TODOS os dias de um evento de vários dias (antes só à volta do 1.º).
// (Revisão independente, 2026-12-24.) O TEMPO DE VOO NÃO É O SERVIÇO: ao serviço que um código pode acrescentar tira-se tudo o que já
// é serviço (uma assistência no aeroporto conta por inteiro, ORO.FTL.225(c)); ao tempo de VOO só o que já é um voo — por cima de uma
// assistência no aeroporto, de um escritório ou de uma formação (0 min de voo, ORO.FTL.105(13)) o código pode ser o voo da chamada.
// E num dia com um código E um serviço a que faltam horas dizem-se as duas razões (`missV`: o máximo de voo vem também desse serviço).
const knownAround = (duties, start, end, postFlightMin, only = null) => {
  const out = [];
  for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); +d <= +end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push(...knownIntervals(duties, isoOf(d), postFlightMin, only));
  return out;
};
const isFlightSvc = (s) => (s.kind || 'flight') === 'flight';
const unionMin = (list) => {
  let sum = 0, cs = null, ce = null;
  for (const [a, b] of [...list].sort((x, y) => x[0] - y[0])) {
    if (ce != null && a <= ce) { ce = Math.max(ce, b); continue; }
    if (ce != null) sum += Math.round((ce - cs) / 60000);
    cs = a; ce = b;
  }
  return ce != null ? sum + Math.round((ce - cs) / 60000) : sum;
};
export const unknownDayMax = (unknown, duties = {}, { postFlightMin = 0 } = {}) => {
  const acc = {};
  const add = (u, serv, voo, miss) => {
    const seen = new Set();
    const put = (cuts, key) => {
      for (const [a, b] of minus(+u.start, +u.end, cuts)) {
        let t = a;
        while (t < b) {
          const d = new Date(t), mid = +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
          const stop = Math.min(b, mid);
          if (Math.round((stop - t) / 60000) > 0) {
            const k = isoOf(d), o = acc[k] || (acc[k] = { S: [], V: [], codes: [], miss: 0, missV: false, spill: false, loose: false });
            o[key].push([t, stop]);
            if (u.code && !o.codes.includes(u.code)) o.codes.push(u.code);
            if (u.loose) o.loose = true;
            if (miss && key === 'S' && !seen.has(k)) { o.miss += 1; seen.add(k); }
            if (miss && key === 'V') o.missV = true;
            if (stop < b) o.spill = true;
          }
          t = stop;
        }
      }
    };
    const all = knownAround(duties, u.start, u.end, postFlightMin);
    if (serv) put(all, 'S');
    // Só os CÓDIGOS podem ser um voo por cima de um serviço em terra; dois serviços conhecidos da escala não se sobrepõem.
    if (voo) put(u.code ? knownAround(duties, u.start, u.end, postFlightMin, isFlightSvc) : all, 'V');
  };
  for (const u of unknownMaybe(unknown, duties, { postFlightMin })) add(u, true, true, false);
  for (const u of incompleteSpans(duties, { postFlightMin })) if (u.c210 || u.voo) add(u, u.c210, u.voo, true);
  const out = {};
  for (const k of Object.keys(acc).sort()) {
    const o = acc[k], min = unionMin(o.S), voo = unionMin(o.V);
    if (!min && !voo) continue;
    out[k] = { min, codes: o.codes, ...(voo ? { voo } : {}), ...(o.miss ? { miss: o.miss } : {}), ...(o.missV && o.codes.length ? { missV: true } : {}), ...(o.spill ? { spill: true } : {}), ...(o.loose ? { loose: true } : {}) };
  }
  return out;
};

// UM DIA LOCAL TEM 24 H (revisão independente, 2026-12-24; ORO.FTL.105(15)). O máximo que o registo de um dia já traz (`cur`: um voo sem
// apresentação conta desde as 00:00; as duas leituras de um dia) pode ser tempo que o código também ocupa — somados, um dia chegava a
// 38 h. O máximo do dia com mais `addMin` fica, por isso, no comprimento do dia local (23 h ou 25 h nas noites da mudança da hora) mais
// a parte do serviço que já cai depois da meia-noite (`nextMin`; com duas leituras, também o que elas acrescentam). Um máximo que já
// passava disso não cresce. Devolve os minutos.
export const capDayMax = (iso, curMaxMin, addMin, { nextMin = 0, sureMin = 0, readings = false } = {}) => {
  const len = Math.round((+at(iso, 0, 1) - +at(iso, 0)) / 60000);
  const cap = len + (nextMin || 0) + (readings ? Math.max(0, curMaxMin - sureMin) : 0);
  return Math.min(curMaxMin + addMin, Math.max(curMaxMin, cap));
};

// A escala com os códigos novos LIDOS COMO SERVIÇOS de um tipo (`kind`: 'office' — um serviço em terra; 'flight' — um PSV), para
// as contas que se fazem com as três leituras (recuperação, noites seguidas). Não se guarda: é só para comparar.
// (2026-12-24.) Também os códigos sem as duas horas, pelo tempo que podem ter ocupado. Essa é a leitura mais pesada só para as
// SOMAS (as horas de serviço): se nela a soma passa, passa em qualquer outra. Para o que depende da HORA (as noites seguidas, o
// início cedo ou tarde) uma leitura não chega: quem chama pede as duas pontas (`noTimes`: 'early' e 'late') e junta-as, como a
// recuperação faz (data/today.js). Um evento de mais de 24 h é um serviço POR DIA (`perDay`) — antes contava só com as horas do
// 1.º dia (o ponto (d) que as revisões de novembro deixaram por fechar). Um troço de 24 h acaba às 23:59: com o fim igual ao
// início, quem o lê não sabia se durava um dia ou nada.
export const withUnknownAs = (duties = {}, unknown, kind = 'office', opts = {}) => {
  const spans = unknownMaybe(unknown, duties, opts);
  if (!spans.length) return duties;
  const rows = [];
  for (const u of spans) for (const p of perDay(u)) rows.push({ iso: p.iso, s: rowOf(p, kind, u.code) });
  return withReading(duties, rows);
};
// A linha de um troço de um código lido como serviço. Um troço que acaba noutro dia a uma hora igual ou posterior à do início (24 h,
// ou 23 h reais na noite da mudança da hora de março, que o relógio mostra como 25): escreve-se até um minuto antes da hora de
// início — "08:00–09:00" lia-se como 1 h.
const rowOf = (p, kind, code) => {
  const wrap = isoOf(p.end) > isoOf(p.start) && clk(p.end) >= clk(p.start);
  const end = wrap ? clk(new Date(p.start.getFullYear(), p.start.getMonth(), p.start.getDate(), p.start.getHours(), p.start.getMinutes() - 1)) : clk(p.end);
  return { kind, report_time: clk(p.start), block_on: end, signOff: end, sectors: 0, flight_minutes: 0, unknownCode: code };
};
// A escala com as linhas de UMA leitura escritas ([{ iso, s }]): num dia livre a linha é o serviço do dia; senão junta-se aos do dia.
// Não mexe na escala que recebe; sem linhas devolve a mesma.
export const withReading = (duties = {}, rows = []) => {
  if (!rows || !rows.length) return duties;
  const out = { ...duties };
  for (const { iso, s } of rows) {
    const cur = out[iso];
    out[iso] = cur && !cur.deleted ? { ...cur, extra: [...(Array.isArray(cur.extra) ? cur.extra : []), s] } : { ...s };
  }
  return out;
};

// AS LEITURAS DE CADA CÓDIGO, UM A UM (sessão Fable 5.2, 2026-12-24; golden scripts/recovery-readings.test.js). Cada código pode ser,
// POR SI, nada, um serviço em terra ou um PSV — um não decide o outro. Ler a escala com os códigos todos da mesma maneira
// (`withUnknownAs`) perdia o aviso que só aparece quando um é serviço e o outro não. Aqui cada evento guardado dá as SUAS leituras,
// para quem faz a conta juntar as de todos (a recuperação, data/recoveryReadings.js):
//   [{ iso, code, loose (null · 'noTimes' · 'noEnd'), lo, hi (ms: o tempo todo que pode ter ocupado, em qualquer leitura),
//      variants: [{ kind: 'office' | 'flight', noTimes: null | 'early' | 'late' | 'dawn', rows: [{ iso, s }] }] }], por ordem.
// · Uma escolha por EVENTO: um evento de vários dias é um serviço por dia (`perDay`), e os dias andam juntos.
// · O teto de um código sem hora de fim vem da escala CONHECIDA, calculado uma vez: ler outro código como serviço não o encurta
//   (encadear o `withUnknownAs`, um código de cada vez, fazia o resultado depender da ordem).
// · Um troço com as duas horas INTEIRO dentro de um serviço conhecido não é uma leitura: esse tempo já é serviço, seja o código o
//   que for (a mesma regra do máximo do 210 e do `unknownOutside`). Contado como mais um serviço, encurtava o serviço conhecido —
//   o repouso passava a contar do fim do código — e inventava uma recuperação. Por cima de uma ASSISTÊNCIA fica, em casa ou no
//   aeroporto: pode ser o serviço da chamada, que a acaba (CS FTL.1.225(a)(2) e (b)(5)) — o repouso passa a contar do fim dele
//   (2.ª revisão, T-1: dentro da assistência no aeroporto o código ficava de fora, e o aviso que ele pode desfazer saía certo).
// · As leituras de um código SEM AS DUAS HORAS são as pontas das convenções (o dia inteiro · cedo · tarde · de madrugada · até ao
//   serviço seguinte ou 24 h), não todas as horas possíveis: quem as usa não pode dar por certo o que esse código pode mudar (`loose`).
export const unknownReadings = (unknown, duties = {}, opts = {}) => {
  const out = [];
  if (!unknown) return out;
  const post = (opts && opts.postFlightMin) || 0;
  for (const iso of Object.keys(unknown).sort()) {
    if (!ISO_RE.test(iso) || !Array.isArray(unknown[iso])) continue;
    for (const u of unknown[iso]) {
      if (!u) continue;
      const one = { [iso]: [u] }, code = u.code || '?', variants = [];
      let lo = Infinity, hi = -Infinity, loose = null;
      const add = (kind, noTimes, span, exact) => {
        if (!span) return;
        const rows = [];
        for (const p of perDay(span)) {
          if (exact && !minus(+p.start, +p.end, knownIntervals(duties, p.iso, post, (s) => s.kind !== 'standby_airport')).length) continue;
          rows.push({ iso: p.iso, s: rowOf(p, kind, code) });
          lo = Math.min(lo, +p.start); hi = Math.max(hi, +p.end);
        }
        if (rows.length) variants.push({ kind, noTimes, rows });
      };
      const [exact] = unknownSpans(one);
      if (exact) { add('office', null, exact, true); add('flight', null, exact, true); }
      else {
        const span = (noTimes) => unknownLoose(one, duties, { postFlightMin: post, noTimes })[0];
        const s0 = span(null);
        if (!s0) continue;
        loose = s0.loose;
        add('office', null, s0, false); add('flight', null, s0, false);
        if (loose === 'noTimes') { add('flight', 'early', span('early'), false); add('flight', 'late', span('late'), false); add('flight', 'dawn', span('dawn'), false); }
      }
      if (variants.length) out.push({ iso, code, loose, lo, hi, variants });
    }
  }
  return out;
};
