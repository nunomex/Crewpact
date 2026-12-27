// O QUE A FOLHA DO SERVIÇO DIZ DOS LIMITES — módulo PURO (2026-12-24; golden scripts/servicelimits.test.js). A folha fazia as contas só do
// serviço aberto, por isso dava por certo um limite ou um repouso que o Início diz incerto. Não há aqui contas novas: usa as do Início.
//   · O LIMITE: um código que a app não conhece nesse dia pode ser um serviço (uma assistência antes do voo encurta o PSV, ORO.FTL.225; um
//     serviço em terra antes dele conta para o PSV, ORO.FTL.105(12)) → incerto, com o que falta. Um limite já passado continua passado: o
//     código não o desfaz (a mesma regra de data/hojeItems.js). Os números ficam, a dizer que só valem se o código não for serviço.
//   · O REPOUSO A SEGUIR: o do restUntilAfter (data/today.js), que é o do Início: as horas a mais do prolongamento, os códigos e o que falta na
//     escala, com as duas pontas quando a lei não o fecha. Se depois deste há outro serviço no mesmo dia, fica o mínimo do próprio serviço.
import { dayFtlFromDuties, fatigueFromBlock, fatigueFromDuty } from '../ftl';
import { restUntilAfter, restAround, restBeforeSure } from './today';
import { unknownLegal, restWhyText } from './homeCards';
import { codeCount } from './codeText';
import { durHM } from './duration';

const min = (t) => { const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(t == null ? '' : t)); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const cap = (s) => (s ? `${s.charAt(0).toUpperCase()}${s.slice(1)}` : s);
// O instante em que o serviço acaba: o sign-off, ou os calços mais o pós-voo (só nos voos). Antes da apresentação = no dia seguinte.
const endMsOf = (iso, svc, postFlightMin) => {
  const st = min(svc.report_time), so = min(svc.signOff), on = min(svc.block_on);
  if (st == null || (so == null && on == null)) return null;
  const last = on != null ? on : so, over = last <= st ? 1440 : 0;
  let e = so != null ? so + (so < last ? 1440 : 0) : on + ((svc.kind || 'flight') === 'flight' ? (postFlightMin || 0) : 0);
  e += over;
  const [y, m, d] = iso.split('-').map(Number);
  return +new Date(y, m - 1, d, 0, e, 0, 0);
};

// O PSV É O DO PERÍODO INTEIRO (2026-12-24). Um serviço no aeroporto antes do voo conta para o PSV desde a apresentação (ORO.FTL.225(d)), e
// dois serviços sem um repouso no meio são um só PSV (ORO.FTL.105(12); CS FTL.1.220). As contas são as do registo do dia, que o Início e a
// Simulação usam (ftl · dayFtlFromDuties, `withBlocks`). Devolve null quando o serviço está sozinho no seu PSV: aí valem os números dele.
// `why`: 'airport' (há uma assistência no aeroporto no período) · 'cut' (o voo está sozinho no seu PSV, mas há uma assistência no intervalo entre as
// pernas: esse tempo não é intervalo, ORO.FTL.105(6)) · 'split' (os outros casos). `block`: o período, para a fadiga.
const ME = '__me';
export function servicePsv({ duties = {}, iso, idx = 0, ctx = {} }) {
  const day = duties[iso];
  if (!day || day.deleted) return null;
  const marked = [day, ...(Array.isArray(day.extra) ? day.extra : [])].map((x, i) => (x ? { ...x, [ME]: i === idx } : null));
  if (!marked[idx]) return null;
  const list = marked.filter(Boolean).map((x, i) => (i === 0 ? { ...x, extra: null } : x));
  if (list.length < 2) return null;
  const hypo = { ...duties, [iso]: { ...list[0], extra: list.slice(1) } };
  const all = dayFtlFromDuties(list, { postFlightMin: ctx.postFlightMin || 0, isPilot: ctx.isPilot, base: ctx.baseAt ? ctx.baseAt(iso) : null, date: iso,
    cabinGapMin: ctx.cabinGapMin, splitAdminMin: ctx.splitAdminMin, duties: hypo, withBlocks: true });
  const blocks = (all && all.blocks) || [], mine = marked[idx];
  // Duas assistências seguidas no aeroporto chegam fundidas numa só, com a marca da primeira: a segunda acha-se pelas horas.
  const inside = (m) => { const a = min(m.report_time), b = min(m.block_on), r = min(mine.report_time), e = min(mine.block_on);
    return m.kind === mine.kind && [a, b, r, e].every((x) => x != null) && (r - a + 1440) % 1440 + (e - r + 1440) % 1440 <= (b - a + 1440) % 1440; };
  const bl = blocks.find((b) => b.members.some((m) => m && m[ME])) || blocks.find((b) => b.members.some((m) => m && inside(m)));
  if (!bl || !bl.psv || bl.psv.result == null) return null;
  const only = bl.members.length === 1 ? bl.members[0] : null;
  if (only && !bl.cut && only.report_time === mine.report_time && only.block_on === mine.block_on) return null;   // sozinho no seu PSV
  return { psv: bl.psv, why: only && bl.cut ? 'cut' : bl.members.some((m) => m && m.kind === 'standby_airport') ? 'airport' : 'split', block: bl };
}

// A FADIGA ESTIMADA (não é lei): o período inteiro, como o PSV, e o repouso que houve antes dele, quando se sabe — as mesmas contas da Simulação.
// `ftl` = o resultado do serviço aberto; `joint` = o do servicePsv.
const daysFrom = (iso, n) => { const [y, m, d] = String(iso).split('-').map(Number), t = new Date(y, m - 1, d + n, 12); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
export function serviceFatigue({ duties = {}, iso, svc, ftl = null, joint = null, unknown = {}, ctx = {} }) {
  if (!ftl || !ftl.isFdp) return null;
  const restMin = restBeforeSure(restAround(duties, (s, day) => day === iso && s === svc, { postFlightMin: ctx.postFlightMin || 0, isPilot: ctx.isPilot, baseAt: ctx.baseAt,
    base: ctx.baseAt ? ctx.baseAt(iso) : null, unknown, from: daysFrom(iso, -15), to: daysFrom(iso, 15) }));
  return joint ? fatigueFromBlock(joint.block, { restMin }) : fatigueFromDuty(ftl, { restMin });
}

// A FRASE DO LIMITE diz só o que se conferiu: o PSV deste serviço. Os 7, 14 e 28 dias dizem-se no Início e nos Números.
export function limitLine({ hasEnd, isFdp, over = false, aeOver = false, sbOver = false, doubt = null, uncertain = false, needs = 0, lang = 'pt' }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  if (!hasEnd) return { tone: 'neutral', txt: l('sem dados de fim', 'no end data') };
  if (aeOver) return { tone: 'red', txt: l('Excede o limite do acordo', 'Exceeds the agreement limit') };
  if (over) return { tone: 'red', txt: l('Excede o limite FTL', 'Exceeds FTL limit') };
  if (sbOver) return { tone: 'red', txt: l('Standby acima de 16 h', 'Standby over 16 h') };   // CS FTL.1.225(b)(1)
  if (doubt) return { tone: 'unc', txt: doubt.txt };
  if (uncertain) return { tone: 'unc', txt: needs === 1 ? l('Incerto · falta 1 dado', 'Uncertain · 1 fact missing') : needs > 1 ? l(`Incerto · faltam ${needs} dados`, `Uncertain · ${needs} facts missing`) : l('Incerto', 'Uncertain') };
  if (!isFdp) return null;   // sem PSV não há máximo a conferir: a linha do PSV, na folha, diz porquê
  return { tone: 'ok', txt: l('PSV dentro do limite', 'FDP within the limit') };
}

export function serviceLimits({ duties = {}, iso, svc, ftl = null, codes = [], unknown = {}, over = false, ctx = {}, lang = 'pt' }) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const names = [...new Set((codes || []).map((c) => c && c.code).filter(Boolean))];
  const legal = over ? null : unknownLegal(codes, lang);
  const doubt = legal ? {
    txt: `${l('Incerto', 'Uncertain')} · ${codeCount(names.length, lang)}`,
    note: l(`Falta ${legal.missing}.`, `Missing: ${legal.missing}.`),
    unless: names.length === 1 ? l('O máximo e a hora dos calços só valem se o código não for serviço.', 'The maximum and the on-blocks time only hold if the code is not a duty.')
      : l('O máximo e a hora dos calços só valem se os códigos não forem serviço.', 'The maximum and the on-blocks time only hold if the codes are not duties.'),
  } : null;

  let rest = null;
  const own = ftl && ftl.rest && ftl.rest.restStr ? min(ftl.rest.restStr) : null, end = svc ? endMsOf(iso, svc, ctx.postFlightMin) : null;
  if (own != null && end != null) {
    const ru = restUntilAfter(duties, iso, { ...ctx, unknown });
    if (!ru || ru.endMs !== end) rest = { text: durHM(own), note: null };
    else if (!ru.uncertain) rest = { text: durHM(ru.requiredMin), note: null };
    else {
      const lo = ru.requiredLoMin, hi = ru.requiredHiMin;
      const said = ru.why === 'unknownCode' && ru.unkCode && doubt && names.includes(ru.unkCode);   // a nota do limite já o explica
      rest = { text: hi == null ? l(`${durHM(lo)} ou mais`, `${durHM(lo)} or more`) : hi !== lo ? l(`${durHM(lo)} a ${durHM(hi)}`, `${durHM(lo)} to ${durHM(hi)}`) : durHM(lo),
        note: said ? null : `${cap(restWhyText({ ...ru, estDay: ru.estIso ? `${ru.estIso.slice(8, 10)}/${ru.estIso.slice(5, 7)}` : null }, lang))}.` };
    }
  }
  return { doubt, rest };
}
