// OS CASOS ESPECIAIS NA FOLHA DO DIA DA SIMULAÇÃO — a 1 de design/calculadoras-3.html, "dentro do dia" (escolhida pelo Nuno a
// 2026-12-26). As "Calculadoras da lei" eram uma página à parte, que não sabia do voo simulado: diziam que o máximo descia para 9 h e
// a Simulação continuava a dizer "Dentro do limite" a um voo de 9 h 10. Agora são campos do próprio dia, com o veredicto preso em cima.
//
// Módulo PURO (golden test:simsheet): que casos aparecem neste voo, o que se lê em cada um, o que se escolhe quando se abre (`fields`)
// e o que muda no serviço (`apply` → { special } ou { accommodation }). As condições e o `apply` são os de data/dutyComplete.js
// (completeRows, golden test:dutycomplete); aqui ficam os textos curtos da folha e o que só a Simulação sabe:
//   · o standby e o report adiado aparecem sempre (são a pergunta de quem é chamado); os outros só quando contam;
//   · as horas de standby e a hora a que começou são o MESMO facto: o standby acaba quando te apresentas (CS FTL.1.225(b)(5));
//   · a frase de cada caso compara o máximo com e sem ele, com o motor — e só o faz quando é o número do veredicto.
import { completeRows, isClock, withSpecial } from './dutyComplete';
import { durHM } from './duration';
import { dayFtlFromDuties, computeStandby } from '../ftl';

const clk = (s) => { const m = /^(\d{1,2}):([0-5]\d)$/.exec(s || ''); return m && +m[1] < 24 ? +m[1] * 60 + +m[2] : null; };
const durMin = (s) => { const [a, b] = String(s).split(':').map(Number); return a * 60 + b; };   // "11:00" do motor → minutos
const hhmm = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const SB_FREE = { airport: 4, other: 6 };   // CS FTL.1.225(a)(2)(i) e (b)(7): só contam as horas acima destas
const SB_MAX_H = 16;                        // (b)(1), e o conjunto do aeroporto em (a)(2)(ii)
const AUG_MIN = 480;                        // um voo de 8 h ou mais (o critério de completeRows)
const AUG_SECTORS = 3;                      // CS FTL.1.205(c)(5): o repouso a bordo vale até 3 setores

// ── o que se escreveu → o que o motor lê ──
// O standby: com o report conhecido, as horas são as que vão do início até ele; sem a hora do início, sai das horas. O report dos
// pilotos "igual ao meu" acompanha o report se ele mudar.
export function caseSpecial(special, report) {
  if (!special) return special === undefined ? null : special;
  const rep = clk(report);
  const out = { ...special };
  const sb = out.preStandby;
  if (sb && rep != null) {
    out.preStandby = sb.startMin != null
      ? { ...sb, standbyH: (((rep - sb.startMin) % 1440 + 1440) % 1440) / 60 }
      : { ...sb, startMin: ((rep - Math.round((sb.standbyH || 0) * 60)) % 1440 + 1440) % 1440 };
  }
  if (out.fcReport === 'same') out.fcReport = rep != null ? hhmm(rep) : null;
  return out;
}

// ── a frase de um caso: o máximo com e sem ele ──
const without = (duty, id) => {
  if (id === 'accommodation') return { ...duty, accommodation: 'none' };
  const sp = { ...(duty.special || {}) };
  if (id === 'delayed') { delete sp.delayedFrom; delete sp.delayed1; delete sp.notice2; } else delete sp[id];
  return { ...duty, special: sp };
};
// (a conta do dia, a mesma do veredicto — dayFtlFromDuties: é lá que se decide o prolongamento planeado, não na do voo sozinho)
const maxOf = (duty, ctx) => {
  const day = dayFtlFromDuties([duty], { ...ctx, withBlocks: true }), p = day && day.psv;
  if (!p || !p.max) return null;
  const hi = p.maxHi && p.maxHi !== p.max ? p.maxHi : null;
  return { lo: durMin(p.max), hi: durMin(hi || p.max), loStr: p.max, hiStr: hi };
};
export function caseMax(id, duty, sim, ctx) {
  if (!duty || !sim || !sim.psv || sim.psv.max == null) return null;
  const a = maxOf(duty, ctx);
  // o veredicto pode vir de um dia com mais serviços ou com um código por conhecer: só se compara o que é o número dele
  if (!a || a.loStr !== sim.psv.max || (a.hiStr || null) !== (sim.psv.maxHi || null)) return null;
  const b = maxOf(without(duty, id), ctx);
  return b ? { now: a, was: b } : null;
}

export function simCases(x, { isPilot = false, lang = 'pt', ctx = {} } = {}) {
  const f = (x && x.form) || {};
  if ((f.kind || 'flight') !== 'flight') return [];
  const en = lang === 'en';
  const l = (pt, e) => (en ? e : pt);
  const tx = (v) => (v && typeof v === 'object' ? v[en ? 'en' : 'pt'] : v);
  const raw = f.extra || {}, sp = raw.special || {}, psv = (x.sim && x.sim.psv) || null;
  const over = !!(psv && psv.over), unc = !!(psv && psv.uncertain);
  const duty = x.duty || null;
  const cur = caseSpecial(sp, f.report) || {};   // o que se lê (as horas já certas); o que se grava parte sempre do que se escreveu (`sp`)
  // Tripulação reforçada: só quando o voo é longo E o máximo de dois pilotos não chega (sem as pernas, o tempo de voo é o maior
  // possível: num dia de 4 setores curtos passava das 8 h e a pergunta não fazia sentido).
  const fm = duty && (over || unc) && (duty.sectors || 0) <= AUG_SECTORS && (duty.flight_minutes || 0) >= AUG_MIN ? duty.flight_minutes : 0;
  const svc = { ...(duty || { kind: 'flight', report_time: isClock(f.report) ? f.report : null, legs: raw.legs || null }), special: sp, accommodation: raw.accommodation || false, flight_minutes: fm };
  const rows = completeRows(svc, { isPilot, unknowns: (psv && psv.unknowns) || [], uncertain: unc, extRefused: (psv && psv.extRefused) || null, date: f.date || null });
  const row = (id) => rows.find((r) => r.id === id) || null;
  const M = (id) => caseMax(id, duty, x.sim, ctx);
  const h = (m) => durHM(m);
  // "O máximo desce de 11 h para 9 h" · "sobe" · "fica nas 11 h" · "fica entre 7 h e 9 h"
  const say = (m) => {
    if (!m) return null;
    const { now, was } = m;
    if (now.lo !== now.hi) return l(`O máximo fica entre ${h(now.lo)} e ${h(now.hi)}`, `The maximum is between ${h(now.lo)} and ${h(now.hi)}`);
    if (was.lo !== was.hi) return l(`O máximo é ${h(now.lo)}`, `The maximum is ${h(now.lo)}`);
    if (now.lo === was.lo) return l(`O máximo fica nas ${h(now.lo)}`, `The maximum stays at ${h(now.lo)}`);
    return now.lo < was.lo ? l(`O máximo desce de ${h(was.lo)} para ${h(now.lo)}`, `The maximum drops from ${h(was.lo)} to ${h(now.lo)}`) : l(`O máximo sobe de ${h(was.lo)} para ${h(now.lo)}`, `The maximum rises from ${h(was.lo)} to ${h(now.lo)}`);
  };
  // (o que ainda está por dizer não muda o máximo: só se diz quando conta)
  const note = (id, why, law, on = true) => { const a = on ? say(M(id)) : null; const s = [a, why].filter(Boolean).join(a && why ? ': ' : ''); return s ? `${s.charAt(0).toUpperCase()}${s.slice(1)} (${law}).` : null; };
  const YN = [{ id: false, label: l('Não', 'No') }, { id: true, label: l('Sim', 'Yes') }];
  const out = [];

  // ── Standby antes ──
  const sb = cur.preStandby || null, rep = clk(f.report);
  const had = x.had && /^standby_/.test(x.had.kind || '') && clk(x.had.report_time) != null ? x.had : null;   // o standby que a escala tem nesse dia
  const hadType = had ? (had.kind === 'standby_airport' ? 'airport' : 'other') : null;
  const sbMin = sb ? Math.round((sb.standbyH || 0) * 60) : 0;
  const sbWhy = () => {
    if (!sb || !sbMin) return null;
    const free = SB_FREE[sb.type === 'airport' ? 'airport' : 'other'] * 60, m = M('preStandby');
    if (sb.type !== 'airport' && sbMin > SB_MAX_H * 60) return l(`o standby fora do aeroporto não passa ${SB_MAX_H} h`, `standby away from the airport cannot exceed ${SB_MAX_H} h`);
    if (m && m.now.lo !== m.now.hi) return psv.unknowns.includes('standbyContact') ? l('entre as 23:00 e as 07:00, só conta depois de te chamarem', 'between 23:00 and 07:00, it only counts once you are called') : null;
    if (sbMin <= free) return l(`até ${free / 60} h de standby, a lei não desconta`, `up to ${free / 60} h of standby, the law takes nothing off`);
    // o motivo só se diz quando é ele que dá a conta toda (com o repartido são 8 h; no aeroporto o conjunto de 16 h pode cortar mais)
    const r = computeStandby({ type: sb.type, standbyH: sb.standbyH, maxFdpMin: m ? m.was.lo : null });
    if (m && m.was.lo - m.now.lo === sbMin - free) return sb.type === 'airport' ? l('no aeroporto contam as horas acima de 4', 'at the airport the hours above 4 count') : l('em casa contam as horas acima de 6', 'at home the hours above 6 count');
    if (m && sb.type === 'airport' && r.reducedMaxFdpMin === m.now.lo) return l(`standby e voo juntos não passam ${SB_MAX_H} h`, `standby and flight together cannot exceed ${SB_MAX_H} h`);
    return null;
  };
  out.push({
    id: 'preStandby', half: true, live: true, label: l('Standby antes', 'Standby before'),
    value: sb ? `${sb.type === 'airport' ? l('Aeroporto', 'Airport') : l('Casa', 'Home')} · ${h(sbMin).replace(/ /g, '\u00A0')}` : l('Não', 'No'), on: !!sb,
    fields: [
      { key: 'type', type: 'choice', value: sb ? (sb.type === 'airport' ? 'airport' : 'other') : 'none', options: [{ id: 'none', label: l('Não', 'No') }, { id: 'airport', label: l('Aeroporto', 'Airport') }, { id: 'other', label: l('Casa ou hotel', 'Home or hotel') }] },
      { key: 'h', type: 'step', label: l('Horas', 'Hours'), value: h(sbMin), half: true, min: 60, max: SB_MAX_H * 60, at: sbMin, showIf: (v) => v.type !== 'none' },
      { key: 'start', type: 'time', label: l('Começou às', 'Started at'), value: sb && sb.startMin != null ? hhmm(sb.startMin) : '', half: true, showIf: (v) => v.type !== 'none' },
    ],
    note: sb ? note('preStandby', sbWhy(), 'CS FTL.1.225') : null,
    apply: (v, key) => {
      if (v.type === 'none') return { special: withSpecial(sp, { preStandby: null }) };
      // a 1.ª vez: a hora do standby que a escala tem nesse dia, se for desse tipo e antes do report; senão, 6 h
      if (!sb) {
        const st = had && hadType === v.type && rep != null ? clk(had.report_time) : null;
        const ok = st != null && (((rep - st) % 1440 + 1440) % 1440) > 0 && (((rep - st) % 1440 + 1440) % 1440) <= SB_MAX_H * 60;
        return { special: withSpecial(sp, { preStandby: ok ? { type: v.type, standbyH: (((rep - st) % 1440 + 1440) % 1440) / 60, startMin: st } : { type: v.type, standbyH: 6 } }) };
      }
      const was = sp.preStandby || {};
      if (key === 'type') return { special: withSpecial(sp, { preStandby: { ...was, type: v.type } }) };
      if (key === 'h') return { special: withSpecial(sp, { preStandby: { type: v.type, standbyH: v.h / 60, ...(rep != null ? { startMin: ((rep - v.h) % 1440 + 1440) % 1440 } : {}) } }) };
      return { special: withSpecial(sp, { preStandby: { ...was, type: v.type, startMin: clk(v.start) } }) };
    },
    valid: (v, key) => key !== 'start' || isClock(v.start),
  });

  // ── Report adiado ──
  const dl = row('delayed');
  const d0 = clk(sp.delayedFrom);
  const dWhy = () => {
    if (d0 == null || rep == null) return null;
    const late = ((rep - d0) % 1440 + 1440) % 1440;
    return late < 240 ? l('com menos de 4 h de atraso, conta a hora original', 'under 4 h of delay, the original time counts') : late < 600 ? l('com 4 h ou mais de atraso, conta a hora mais limitativa', 'with 4 h or more of delay, the more limiting time counts')
      : l('com 10 h ou mais de atraso, se não te incomodaram, conta como repouso e aqui fica "Não"', 'with 10 h or more of delay, if you were not disturbed, it counts as rest and here it stays "No"');
  };
  out.push({
    id: 'delayed', half: true, label: l('Report adiado', 'Delayed report'), value: sp.delayedFrom ? l(`Era às ${sp.delayedFrom}`, `Was ${sp.delayedFrom}`) : l('Não', 'No'), on: !!sp.delayedFrom,
    fields: dl.sheet.fields.map((q) => (q.key === 'on' ? { ...q, options: YN } : { ...q, label: ({ from: l('O report original', 'The original report'), d1: l('1.ª hora adiada', '1st delayed time'), n2: l('Hora do 2.º aviso', 'Time of 2nd notice') })[q.key],
      ...(q.key === 'd1' ? { group: l('Só se te avisaram duas vezes', 'Only if you were notified twice') } : {}), half: q.key !== 'from' })),
    note: sp.delayedFrom ? note('delayed', dWhy(), 'CS FTL.1.205(d)') : l('O report em cima é o novo, já adiado.', 'The report above is the new, delayed one.'),
    apply: (v) => dl.apply(v), valid: (v) => dl.valid(v),
  });

  // ── Os que só aparecem quando contam ──
  const fc = row('fcReport');
  if (fc) {
    const same = sp.fcReport === 'same';
    out.push({
      id: 'fcReport', label: l('Report dos pilotos', 'Pilots’ report'), value: same ? l('Igual ao meu', 'Same as mine') : sp.fcReport || l('Por indicar', 'To fill in'), on: !!sp.fcReport,
      fields: [
        { key: 'same', type: 'choice', value: same ? 'same' : sp.fcReport ? 'other' : 'unk', options: [{ id: 'unk', label: l('Não sei', 'Not known') }, { id: 'same', label: l('Igual ao meu', 'Same as mine') }, { id: 'other', label: l('Outra hora', 'Another time') }] },
        { key: 'fc', type: 'time', label: l('À hora', 'At'), value: same ? '' : sp.fcReport || '', showIf: (v) => v.same === 'other' },
      ],
      note: note('fcReport', sp.fcReport ? null : l('sem essa hora, conta o máximo garantido', 'without that time, the guaranteed maximum counts'), 'ORO.FTL.205(c)', !!sp.fcReport),
      apply: (v) => ({ special: withSpecial(sp, { fcReport: v.same === 'same' ? 'same' : v.same === 'other' ? v.fc : null }) }), valid: (v) => v.same !== 'other' || isClock(v.fc),
    });
  }
  const acc = row('accommodation');
  if (acc) out.push({
    id: 'accommodation', label: l('Alojamento na pausa', 'Accommodation in the break'), value: tx(acc.value), on: !!raw.accommodation,
    fields: acc.sheet.fields.map((q) => ({ ...q, options: [{ id: 'none', label: l('Sem alojamento', 'None') }, { id: 'basic', label: l('Uma sala', 'A lounge') }, { id: true, label: l('Um quarto', 'A room') }] })),
    note: note('accommodation', raw.accommodation ? null : l('o prolongamento depende do alojamento que a companhia deu', 'the extension depends on the accommodation provided'), 'CS FTL.1.220', !!raw.accommodation),
    apply: (v) => acc.apply(v), valid: () => true,
  });
  const aug = row('augmented');
  if (aug) out.push({
    id: 'augmented', label: l('Tripulação reforçada', 'Augmented crew'), value: tx(aug.value), on: !!sp.augmented,
    fields: aug.sheet.fields.map((q) => ({ ...q, label: tx(q.label) || null, ...(q.key === 'rest' ? { type: 'dur', value: sp.augmented && sp.augmented.cabinRestMin != null ? durHM(sp.augmented.cabinRestMin) : '' } : {}), options: q.options ? q.options.map((o) => ({ id: o.id, label: /^c[123]$/.test(o.id) ? l(`Classe ${o.id.slice(1)}`, `Class ${o.id.slice(1)}`) : tx(o.label) })) : undefined })),
    note: note('augmented', sp.augmented ? null : l('com pilotos extra e repouso a bordo, o máximo sobe', 'with extra pilots and in-flight rest, the maximum rises'), 'CS FTL.1.205(c)', !!sp.augmented),
    apply: (v) => aug.apply(v), valid: () => true,
  });
  const ext = row('plannedExt');
  if (ext) out.push({
    id: 'plannedExt', label: l('Prolongamento planeado', 'Planned extension'), value: sp.plannedExt ? l('Sim', 'Yes') : l('Não', 'No'), on: !!sp.plannedExt,
    fields: ext.sheet.fields.map((q) => ({ ...q, options: [{ id: false, label: l('Não', 'No') }, { id: true, label: l('Sim, vinha na escala', 'Yes, on the roster') }] })),
    note: note('plannedExt', sp.plannedExt ? null : l('só vale se já vinha na escala publicada', 'only valid if it was on the published roster'), 'ORO.FTL.205(d)', !!sp.plannedExt),
    apply: (v) => ext.apply(v), valid: () => true,
  });
  const dis = row('discretion');
  if (dis && (over || sp.discretion)) out.push({
    id: 'discretion', label: l('Discrição do comandante', 'Commander’s discretion'), value: sp.discretion ? l('Usada', 'Used') : l('Não', 'No'), on: !!sp.discretion,
    fields: dis.sheet.fields.map((q) => ({ ...q, options: [{ id: false, label: l('Não', 'No') }, { id: true, label: l('Usada', 'Used') }] })),
    note: l('Até 2 h a mais (3 h com repouso a bordo), só por imprevistos depois do report, e o comandante reporta-o (ORO.FTL.205(f)).', 'Up to 2 h more (3 h with in-flight rest), only for unforeseen events after report, and the commander reports it (ORO.FTL.205(f)).'),
    apply: (v) => dis.apply(v), valid: () => true,
  });
  return out;
}
