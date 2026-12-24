// O QUE A FOLHA DO SERVIÇO DIZ DOS LIMITES — módulo PURO (2026-12-24; golden scripts/servicelimits.test.js). A folha fazia as contas só do
// serviço aberto, por isso dava por certo um limite ou um repouso que o Início diz incerto. Não há aqui contas novas: usa as do Início.
//   · O LIMITE: um código que a app não conhece nesse dia pode ser um serviço (uma assistência antes do voo encurta o PSV, ORO.FTL.225; um
//     serviço em terra antes dele conta para o PSV, ORO.FTL.105(12)) → incerto, com o que falta. Um limite já passado continua passado: o
//     código não o desfaz (a mesma regra de data/hojeItems.js). Os números ficam, a dizer que só valem se o código não for serviço.
//   · O REPOUSO A SEGUIR: o do restUntilAfter (data/today.js), que é o do Início: as horas a mais do prolongamento, os códigos e o que falta na
//     escala, com as duas pontas quando a lei não o fecha. Se depois deste há outro serviço no mesmo dia, fica o mínimo do próprio serviço.
import { restUntilAfter } from './today';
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
