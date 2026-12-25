// Repouso de recuperação e horários irregulares (ORO.FTL.235(d) · CS FTL.1.235(a) · ORO.FTL.105(8)(9)(16)).
// Auditoria A-151 (2026-11-06): substitui o computeRestSequence, que nenhum ecrã usava e tinha três erros (qualquer
// intervalo de 36 h contava como recuperação sem as 2 noites; a noite local pedia 10 h; o tardio via-se nos calços).
//
//  • Recuperação: um repouso de pelo menos 36 h com 2 noites locais (235(d)).
//  • Noite local: 8 h entre as 22:00 e as 08:00, hora local (105(16)).
//  • Entre o FIM de uma recuperação e o INÍCIO da seguinte: no máximo 168 h (235(d)).
//  • 4 ou mais noturnos, matinais ou tardios entre duas recuperações → a segunda tem pelo menos 60 h (CS 235(a)(2)).
//  • Na base, a passagem de tardio/noturno para matinal: o repouso entre os dois inclui 1 noite local (CS 235(a)(1)).
//
// Noturno, matinal e tardio medem-se "no fuso a que o tripulante está aclimatado" (ORO.FTL.105(8)/(9)): quem chama passa
// `clockOf(serviço, data, i)` → { shifts, elapsedAdjMin } (o nightClockOf do motor — o critério do PSV, com o tempo decorrido
// real no longo curso); sem ele ficam as horas da escala (como antes). Com duas leituras (aclimatação X ou por saber) `acclim`
// escolhe: 'lo' — só o que as duas dão; 'hi' — o que alguma dá (o recoveryIssues corre as duas e marca o incerto). Os
// intervalos e as noites locais continuam nas horas da escala: o fim de cada serviço está no fuso de onde se repousa. O fim de
// cada serviço é o sign-off, ou os calços + pós-voo nos voos. Os dias sem serviço dentro do período da escala contam
// como livres; fora dele não se sabe (não se avisa).
import { classifyDisruptive } from './disruptiveCalculator';
import { parseHhmm, durationMin } from '../utils/time';
import { isFdpDuty } from '../rules/fdpRules';

const H = 3600000;
export const RECOVERY_MIN_MS = 36 * H;
export const RECOVERY_MAX_APART_MS = 168 * H;
export const RECOVERY_60_MS = 60 * H;
export const LOCAL_NIGHT_MIN = 8 * 60;
export const DISRUPTIVE_FOR_60 = 4;

const at = (iso, min, addDays = 0) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d + addDays, Math.floor(min / 60), min % 60, 0, 0);
};
const isoOf = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

// Quantas noites locais (8 h dentro de 22:00–08:00, a mesma noite) cabem em [start, end].
export const localNightsIn = (start, end) => {
  if (!start || !end || +end <= +start) return 0;
  let n = 0;
  const d0 = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
  for (let d = d0; +d <= +end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const ws = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 22, 0);
    const we = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 8, 0);
    const ov = Math.min(+we, +end) - Math.max(+ws, +start);
    if (ov >= LOCAL_NIGHT_MIN * 60000) n++;
  }
  return n;
};

// O instante em que se completa a n-ésima noite local depois de `start` (8 h dentro de 22:00–08:00). null se n ≤ 0.
export const nthLocalNightEnd = (start, n) => {
  if (!start || !(n > 0)) return null;
  let count = 0;
  for (let k = -1; k < 60; k++) {
    const ws = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k, 22, 0);
    const we = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k + 1, 8, 0);
    const s = Math.max(+ws, +start);
    if (+we - s >= LOCAL_NIGHT_MIN * 60000) { count++; if (count === n) return new Date(s + LOCAL_NIGHT_MIN * 60000); }
  }
  return null;
};

// AS LINHAS DA ESCALA: um serviço com início e fim cada, por ordem de início. input: duties { 'YYYY-MM-DD': duty (+ extra) };
// ctx { postFlightMin, base, baseAt(iso), type: 'early'|'late', clockOf, acclim }. Devolve { rows, twoReads (houve duas leituras) }.
// Cada linha: { date, start, end, night, earlyStart, lateFinish, disruptive, nightOrLate, kind, fdp, unk (um código lido como
// serviço), depAp, arrAp, arrAtBase, depAtBase, i (a posição no dia) e s (o serviço) }.
export const recoveryRows = (duties = {}, { postFlightMin = 0, base = null, baseAt = null, type = 'early', clockOf = null, acclim = 'hi' } = {}) => {
  const baseOf = (iso) => String((typeof baseAt === 'function' ? baseAt(iso) : base) || '').trim().toUpperCase();
  const rows = [];
  let twoReads = false;
  for (const date of Object.keys(duties).sort()) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    const list = [d, ...(Array.isArray(d.extra) ? d.extra : [])];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s || !s.report_time) continue;
      const rep = parseHhmm(s.report_time);
      const so = parseHhmm(s.signOff), on = parseHhmm(s.block_on);
      const isFl = (s.kind || 'flight') === 'flight';
      const endClk = so != null ? so : (on != null ? on + (isFl ? (postFlightMin || 0) : 0) : null);
      if (rep == null || endClk == null) continue;
      const start = at(date, rep);
      let end = at(date, endClk % 1440, Math.floor(endClk / 1440));
      // O fim que passa a meia-noite é a hora do RELÓGIO do dia seguinte, não "24 h depois" (revisão independente, 2026-12-25): na noite
      // da mudança da hora o dia tem 23 ou 25 h, e o fim saía uma hora ao lado — a folga a seguir ganhava ou perdia um dia local inteiro.
      if (+end <= +start) end = at(date, endClk % 1440, Math.floor(endClk / 1440) + 1);
      const endMin = endClk % 1440;
      // No fuso de aclimatação: cada leitura desloca as horas da escala e usa o tempo decorrido real.
      const nc = clockOf ? clockOf(s, date, i) : null;
      const shifts = nc && Array.isArray(nc.shifts) && nc.shifts.length ? nc.shifts : [0];
      const clk = durationMin(rep, endMin), adj = (nc && nc.elapsedAdjMin) || 0;
      const real = clk + adj > 0 ? clk + adj : clk;
      const reads = shifts.map((sh) => { const r = (((rep + sh) % 1440) + 1440) % 1440; return classifyDisruptive({ reportMin: r, endMin: (r + real) % 1440, type }); });
      // Em faixa (`either`) qualquer leitura basta (a faixa de 2 h é convenção → o conservador); só a aclimatação X ou por saber
      // dá duas leituras em dúvida.
      const either = !nc || nc.either !== false;
      if (reads.length > 1 && !either) twoReads = true;
      const pick = (f) => (acclim === 'lo' && !either ? reads.every(f) : reads.some(f));
      const dis = {
        night: pick((x) => x.night), earlyStart: pick((x) => x.earlyStart), lateFinish: pick((x) => x.lateFinish),
        disruptive: pick((x) => x.disruptive), nightOrLate: pick((x) => x.night || x.lateFinish),
      };
      const dep = Array.isArray(s.legs) && s.legs.length ? s.legs[0].dep : String(s.route || '').split(/[^A-Za-z]+/).filter(Boolean)[0];
      // … e a última chegada (as pernas; sem elas, a rota com dois aeroportos ou mais): para ver se o serviço seguinte parte de lá.
      const rt = String(s.route || '').split(/[^A-Za-z]+/).filter(Boolean);
      const arr = Array.isArray(s.legs) && s.legs.length ? s.legs[s.legs.length - 1].arr : (rt.length > 1 ? rt[rt.length - 1] : null);
      const up = (x) => (x ? String(x).trim().toUpperCase() : null);
      rows.push({ date, start, end, ...dis, kind: s.kind || 'flight', fdp: isFdpDuty(s), unk: !!s.unknownCode, depAp: up(dep), arrAp: up(arr), arrAtBase: !arr || !baseOf(date) ? null : up(arr) === baseOf(date),
        depAtBase: !dep || !baseOf(date) ? null : String(dep).toUpperCase() === baseOf(date), i, s });
    }
  }
  rows.sort((a, b) => +a.start - +b.start);
  return { rows, twoReads };
};

// 235(d): os dias locais INTEIROS (24 h a partir das 00:00, 105(15)) que cabem em [s, e], e o primeiro deles.
export const fullLocalDays = (s, e) => {
  let d = (s.getHours() === 0 && s.getMinutes() === 0) ? new Date(s.getFullYear(), s.getMonth(), s.getDate()) : new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1);
  let n = 0, first = null;
  while (+new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) <= +e) { if (!first) first = d; n++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
  return { n, first };
};
const ymNum = (t) => t.getFullYear() * 12 + t.getMonth();
const ymStr = (n) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
const ymOfIso = (iso) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
// Os dias locais inteiros de um repouso (`n` seguidos, a partir de `first`), mês a mês: [[n.º do mês, quantos], …].
export const daysByMonth = (first, n) => {
  const out = [];
  let d = first, left = n;
  while (left > 0) {
    const k = Math.min(left, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1);   // do dia `d` ao fim do mês
    out.push([ymNum(d), k]);
    left -= k; d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  }
  return out;
};

// ── 235(d), a última frase: "shall be increased to 2 local days twice every month" — AS DUAS CONTAS (2026-12-25) ──
// A lei não diz se um repouso comprido conta uma vez ou uma por cada 2 dias, nem a que mês pertence um repouso que passa de um mês
// para o outro: manda os esquemas das companhias especificar ("Flight time specification schemes shall specify…"), e as FAQ da EASA
// não tratam desta frase (fontes/easa/faq-235d.txt). Por mês CIVIL (leitura da app: a lei diz só "month") contam-se as duas pontas:
//   lo — a conta ESTREITA: os repousos de recuperação com 2 dias locais inteiros, TODOS dentro do mês, um por repouso. Um repouso a
//        cavalo de dois meses não conta para nenhum: se cada repouso conta uma vez e pertence ao mês em que começa (ou àquele em que
//        acaba), é do outro;
//   hi — a conta LARGA: um repouso com N dias inteiros vale ⌊N/2⌋ no mês em que começa e no mês em que acaba (pode pertencer por
//        inteiro a qualquer um dos dois, e valer um por cada 2 dias); num mês do meio, com k dias, o menor de ⌊N/2⌋ e ⌈k/2⌉;
//   flag — há uma recuperação CURTA (com menos de 2 dias locais inteiros: podia ter sido aumentada) no mês ou COLADA a ele (o seu dia
//        inteiro é o último do mês anterior ou o 1.º do seguinte: aumentada para o lado do mês, contava para ele pela conta larga), ou
//        um troço que passou as 168 h tem serviços no mês (faltou ali uma recuperação, que podia ter sido de 2 dias). As 168 h contam
//        também desde a 1.ª linha da escala quando não se conhece recuperação antes (`late0`): a última acabou, o mais tardar, aí.
//   from — o início do troço mais antigo que deu uma marca de 168 h (para se saber de que códigos a marca depende).
// (Revisão independente, 2026-12-25: a estreita contava o repouso a cavalo nos dois meses — "um por repouso e por mês" —, a larga não
// chegava ao mês em que o repouso começa por inteiro, e as marcas não viam a recuperação colada ao mês nem as 168 h do início da escala.)
// O VEREDICTO de um mês: nem a larga chega a 2 → 'bad' (a falta é certa, conte-se como se contar) · a estreita chega a 2 → 'ok' · no
// meio → 'open' (incerto: depende de como se conta) — menos quando não há `flag`: todas as recuperações do mês e coladas a ele já
// têm 2 dias locais e nenhum troço que se veja passou as 168 h, por isso não há nada que se pudesse aumentar (um mês de férias, um
// mês parado, uma semana de trabalho entre dois repousos compridos) → 'ok'. Esta última parte é LEITURA DA APP, dita como tal: a lei não a escreve, mas pedir
// uma segunda recuperação a um mês assim era pedir mais serviço — e a norma existe "to compensate for cumulative fatigue".
// (Até 2026-12-25 contava-se cada repouso uma vez, pelo mês do seu 1.º dia inteiro, e a falta era sempre certa: um mês de férias
// dava "0 de 2", a vermelho.)
export const recoveryDaysVerdict = (lo, hi, flag) => (hi < 2 ? 'bad' : (lo >= 2 || !flag) ? 'ok' : 'open');
const NO_COUNT = [0, 0, false];

// ── O MOTOR LINHA A LINHA (sessão Fable 5.2, 2026-12-24; golden scripts/recovery-readings.test.js) ──
// A lei é a mesma e o resultado também: em vez de olhar para a escala inteira de uma vez, cada linha entra por ordem e leva-se só
// o que as linhas seguintes precisam de saber — o ESTADO. Serve para ler os códigos que a app não conhece um a um
// (data/recoveryReadings.js): duas leituras que chegam ao mesmo estado têm o mesmo futuro, e juntam-se.
//   p — a última linha (por ordem de início) · uk — a linha com o fim mais tardio até aqui, entre as que uma chamada não corta
//   anc — o fim da última recuperação (ms), `since` a sua data e `ancFrom` o início dela (null sem recuperação nenhuma antes: fora da
//         escala não se sabe, e não se avisa)
//   late — a data da 1.ª linha que passa as 168 h desde `anc` (e `lateEnd`, o fim dela)
//   late0 — sem recuperação conhecida antes (`anc` null): a data da 1.ª linha que passa as 168 h desde a 1.ª linha da escala
//   n — os serviços irregulares desde `anc` que já acabaram · open — [fim, irregular?] dos que ainda podem acabar depois do início
//       da recuperação seguinte (só conta para as 60 h o que acaba antes dela)
//   first, last — o início da 1.ª e da última linha (os meses que a escala cobre por inteiro)
//   months — os 2 dias locais 2 × por mês: { mês: [conta estreita, conta larga, marca, from] } (ver recoveryDaysVerdict).
// Um passo NÃO mexe no estado que recebe: devolve outro.
export const recoveryStart = () => ({ p: null, uk: null, anc: null, since: null, ancFrom: null, late: null, lateEnd: null, late0: null, n: 0, open: [], first: null, last: null, months: {} });

// O QUE UMA CHAMADA CORTA: a assistência (em casa ou no aeroporto) e a reserva acabam quando o tripulante se apresenta para o serviço
// que lhe dão (CS FTL.1.225(a)(2) e (b)(5)) — o fim que a escala lhes dava deixa de contar, e o repouso conta do fim desse serviço.
export const CUT_BY_CALL = new Set(['standby_home', 'standby_airport', 'reserve']);

// O intervalo entre a linha `b` e o que vem antes (dois serviços que se tocam não deixam repouso entre eles).
// O repouso conta do fim MAIS TARDIO até aí (`uk`), não do serviço que começou por último: um serviço pode CONTER outro do mesmo dia —
// um código por conhecer lido "o dia inteiro" com um voo lá dentro (revisão independente, 2026-12-24), ou uma formação das 10:00 às
// 20:30 com uma parte dela escrita à parte (2.ª revisão, T-2: contava-se do fim da parte, e nascia uma recuperação que não houve).
// A exceção é o que uma chamada corta (`CUT_BY_CALL`): a assistência com o voo da chamada pelo meio acaba quando o tripulante se
// apresenta, e continua a contar-se como estava.
// … e um código que TOCA o serviço seguinte (só com a hora de início conta até ele) não deixa repouso nenhum entre os dois: fica
// um intervalo de 0 noites, para a passagem para o matinal se poder ver (`touch`; nunca é uma recuperação).
export const recoveryGap = (st, b) => {
  const p = st.p;
  if (!p) return null;
  const a = st.uk && +st.uk.end > +p.end ? st.uk : p;
  if (+b.start > +a.end) return { prev: a, start: a.end, end: b.start, ms: +b.start - +a.end, nights: localNightsIn(a.end, b.start) };
  if (+b.start === +a.end && (a.unk || b.unk)) return { prev: a, start: a.end, end: b.start, ms: 0, nights: 0, touch: true };
  return null;
};

// UM PASSO: a linha `b` entra. Os avisos saem por `emit(aviso, { from, to })` — `from`/`to` (ms) = o troço da escala de que o aviso
// depende (da recuperação que serve de âncora à linha que o mostra) — e as recuperações por `onRecovery(intervalo)`.
export const recoveryStep = (st, b, emit, { baseOf = null, onRecovery = null } = {}) => {
  const g = recoveryGap(st, b);
  const nx = { ...st };
  if (g && g.ms >= RECOVERY_MIN_MS && g.nights >= 2) {
    // Uma recuperação: um repouso de 36 h com 2 noites locais (235(d)).
    let over = false;
    if (st.anc != null) {
      // 168 h entre o fim de uma recuperação e o início da seguinte.
      const limit = st.anc + RECOVERY_MAX_APART_MS;
      if (+g.start > limit && st.late) { emit({ type: 'recovery168', date: st.late, since: st.since, limit: new Date(limit) }, { from: st.ancFrom, to: st.lateEnd }); over = true; }
      // 60 h depois de 4 ou mais disruptivos entre duas recuperações.
      const n = st.n + st.open.filter(([end, dis]) => dis && end <= +g.start).length;
      if (n >= DISRUPTIVE_FOR_60 && g.ms < RECOVERY_60_MS) emit({ type: 'recovery60', date: b.date, disruptive: n, hours: Math.floor(g.ms / H) }, { from: st.ancFrom, to: +b.start });
    }
    // 235(d): "deve aumentar para dois dias locais duas vezes por mês" — as duas contas de cada mês que o repouso toca, e as marcas
    // (ver recoveryDaysVerdict): o troço que passou as 168 h marca os meses dos seus SERVIÇOS, da linha que as passou à última antes
    // desta recuperação (pela data dela: um serviço de 31/10 que acaba à 01:30 não leva a marca a novembro).
    let months = st.months;
    const add = (m, lo, hi, flag, from = null) => {
      const ym = ymStr(m), e = months[ym] || NO_COUNT;
      months = { ...months, [ym]: [e[0] + lo, e[1] + hi, e[2] || flag, from == null ? (e[3] == null ? null : e[3]) : (e[3] == null ? from : Math.min(e[3], from))] };
    };
    const lastM = Math.max(ymOfIso(st.p.date), ymOfIso(g.prev.date));
    if (over) for (let m = ymOfIso(st.late); m <= lastM; m++) add(m, 0, 0, true, st.ancFrom);
    // … e sem recuperação conhecida antes, a própria escala prova as 168 h: a última acabou, o mais tardar, quando a 1.ª linha começou.
    if (st.anc == null && st.late0) for (let m = ymOfIso(st.late0); m <= lastM; m++) add(m, 0, 0, true, +st.first);
    const f = fullLocalDays(g.start, g.end);
    const dm = daysByMonth(f.first, f.n), half = Math.floor(f.n / 2);
    dm.forEach(([m, k], i) => add(m, dm.length === 1 && f.n >= 2 ? 1 : 0, i === 0 || i === dm.length - 1 ? half : Math.min(half, Math.ceil(k / 2)), false));
    // A recuperação CURTA (menos de 2 dias locais inteiros) marca os meses para onde podia ter sido aumentada: com 1 dia inteiro `F`,
    // os de F−1 a F+1 (aumentada para trás ou para a frente, os 2 dias seriam F−1 e F, ou F e F+1); sem nenhum (toca os dias D e D+1,
    // sem encher nenhum), os de D−1 a D+2. Assim a que está COLADA a um mês — o dia inteiro é o último do mês anterior ou o 1.º do
    // seguinte — também o marca.
    if (f.n < 2) {
      const a0 = f.n ? f.first : new Date(g.start), day = (k) => ymNum(new Date(a0.getFullYear(), a0.getMonth(), a0.getDate() + k));
      for (let m = day(-1); m <= day(f.n ? 1 : 2); m++) add(m, 0, 0, true);
    }
    nx.months = months;
    if (onRecovery) onRecovery(g);
    nx.anc = +g.end; nx.since = isoOf(g.end); nx.ancFrom = +g.start; nx.late = null; nx.lateEnd = null; nx.late0 = null; nx.n = 0; nx.open = [];
  } else if (st.anc != null && st.open.length) {
    // O que já acabou antes desta linha acabou antes de qualquer recuperação que venha.
    let n = st.n; const open = [];
    for (const e of st.open) { if (e[0] <= +b.start) { if (e[1]) n++; } else open.push(e); }
    nx.n = n; nx.open = open;
  }
  if (g) {
    // Tardio/noturno → matinal na base: 1 noite local no repouso entre os dois.
    const prev = g.prev;
    if (prev.nightOrLate && b.earlyStart && prev.fdp && b.fdp) {     // "the rest period between the 2 FDPs" — só entre dois PSV
      const win = { from: Math.min(+prev.start, +st.p.start), to: +b.start };
      // O BURACO DE SÍTIO (sessão Fable 5.2, ponto 8): "is planned at home base" (CS FTL.1.235(a)(1)). Se o matinal parte de um
      // aeroporto diferente daquele onde o tardio acabou, falta a viagem na escala e não se sabe onde é a passagem: se um dos dois
      // lados é a base, a noite local que falta fica incerta (`place`); entre dois sítios fora da base a regra não se aplica.
      // (2.ª revisão independente, achado 16: sem a base conhecida não se sabe se algum dos lados é a base — fica como antes.)
      const hole = !!(prev.arrAp && b.depAp && prev.arrAp !== b.depAp) && (b.depAtBase != null || prev.arrAtBase != null);
      // (Revisão independente, achado 7.) Com o buraco, o repouso que se vê é só o MÁXIMO que houve: uma noite local à vista pode
      // não ter existido (a viagem que falta encurta-o) → incerto também com 1 noite; com 2 ou mais já não.
      if (hole) { if (g.nights <= 1 && (b.depAtBase === true || prev.arrAtBase === true)) emit({ type: 'transitionNight', date: b.date, place: true }, win); }
      else if (b.depAtBase !== false && g.nights < 1) emit({ type: 'transitionNight', date: b.date }, win);   // fora da base, a regra não se aplica
    }
  }
  // CS FTL.1.200(b): na mudança de base, a recuperação antes do 1.º serviço na base nova tem 72 h com 3 noites locais.
  if (baseOf && st.p) {
    const bPrev = baseOf(st.p.date), bCur = baseOf(b.date);
    if (bPrev && bCur && bPrev !== bCur && !(g && g.ms >= 72 * H && g.nights >= 3)) emit({ type: 'baseChange', date: b.date, from: bPrev, to: bCur }, { from: Math.min(+st.p.start, g ? +g.prev.start : +st.p.start), to: +b.start });
  }
  if (nx.anc != null) {
    if (!nx.late && +b.end > nx.anc + RECOVERY_MAX_APART_MS) { nx.late = b.date; nx.lateEnd = +b.end; }
    nx.open = [...nx.open, [+b.end, !!b.disruptive]];
  } else if (!nx.late0 && +b.end > +(st.first != null ? st.first : b.start) + RECOVERY_MAX_APART_MS) nx.late0 = b.date;
  nx.p = b;
  if (!CUT_BY_CALL.has(b.kind) && (!st.uk || +b.end > +st.uk.end)) nx.uk = b;
  if (nx.first == null) nx.first = b.start;
  nx.last = b.start;
  return nx;
};

// OS MESES QUE A ESCALA COBRE POR INTEIRO (há serviços antes e depois do mês), como números de mês: [do 1.º, ao último] — vazio se o 1.º > o último.
export const recoveryMonths = (st) => (st.first == null ? [1, 0] : [ymNum(st.first) + 1, ymNum(st.last) - 1]);
export const recoveryMonthStr = ymStr;

// Os meses que as 168 h por fechar no fim da escala marcam (ver recoveryDaysVerdict): [do mês da linha que as passou, ao da última
// linha, o início do troço] — ou null. Sem recuperação nenhuma na escala contam desde a 1.ª linha (`late0`).
export const recoveryEndOver = (st) => (st.anc != null && st.late ? [ymOfIso(st.late), ymNum(st.last), st.ancFrom]
  : st.anc == null && st.late0 ? [ymOfIso(st.late0), ymNum(st.last), +st.first] : null);

// O FIM: as 168 h que ficaram por fechar e os meses em que a recuperação não aumentou para 2 dias locais duas vezes.
export const recoveryEnd = (st, emit) => {
  if (st.anc != null && st.late) emit({ type: 'recovery168', date: st.late, since: st.since, limit: new Date(st.anc + RECOVERY_MAX_APART_MS) }, { from: st.ancFrom, to: st.lateEnd });
  // 235(d): por mês civil, as duas contas (recoveryDaysVerdict); só nos meses que a escala cobre por inteiro. O aviso sai no último dia
  // do mês: `count` é a conta estreita, `countLo`/`countHi` as duas pontas quando diferem, e `byCount` diz que a falta NÃO é certa —
  // depende de como se conta (quem junta as corridas marca-o incerto, `why: 'count'`).
  const over = recoveryEndOver(st);
  const [m0, m1] = recoveryMonths(st);
  for (let m = m0; m <= m1; m++) {
    const ym = ymStr(m), e = st.months[ym] || NO_COUNT;
    const v = recoveryDaysVerdict(e[0], e[1], e[2] || (!!over && over[0] <= m && m <= over[1]));
    if (v === 'ok') continue;
    emit({ type: 'recoveryDays', month: ym, count: e[0], ...(e[0] < e[1] ? { countLo: e[0], countHi: e[1] } : {}), ...(v === 'open' ? { byCount: true } : {}), date: isoOf(new Date(Math.floor(m / 12), (m % 12) + 1, 0)) }, null);
  }
};

// Os avisos saem agrupados por regra, por esta ordem (dentro de cada regra, pela ordem da escala).
export const RECOVERY_RULES = ['recovery168', 'recovery60', 'transitionNight', 'recoveryDays', 'baseChange'];

// input: duties { 'YYYY-MM-DD': duty (+ extra) }; ctx { postFlightMin, base, baseAt(iso), type: 'early'|'late', clockOf, acclim }.
// Devolve { duties: [{date, start, end, night, earlyStart, lateFinish, disruptive}], recoveries: [{start, end, h}],
//           issues: [{ type: 'recovery168'|'recovery60'|'transitionNight'|'recoveryDays'|'baseChange', date, ... }], twoReads (houve duas leituras) }.
export const computeRecovery = (duties = {}, ctx = {}) => {
  const { baseAt = null } = ctx || {};
  const { rows, twoReads } = recoveryRows(duties, ctx || {});
  const baseOf = typeof baseAt === 'function' ? (iso) => String(baseAt(iso) || '').trim().toUpperCase() : null;
  const by = {}, recoveries = [];
  const emit = (x) => { (by[x.type] || (by[x.type] = [])).push(x); };
  let st = recoveryStart();
  for (const b of rows) st = recoveryStep(st, b, emit, { baseOf, onRecovery: (g) => recoveries.push(g) });
  recoveryEnd(st, emit);
  return {
    duties: rows.map((r) => ({ date: r.date, start: r.start, end: r.end, night: r.night, earlyStart: r.earlyStart, lateFinish: r.lateFinish, disruptive: r.disruptive })),
    recoveries: recoveries.map((g) => ({ start: g.start, end: g.end, h: Math.floor(g.ms / H) })),
    issues: RECOVERY_RULES.flatMap((t) => by[t] || []), twoReads,
  };
};
