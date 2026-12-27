// Construtor PARTILHADO dos itens do "Hoje" (pergunta → resposta + sugestão + raw).
// Usado pela lista (HojeScreen) e pelo detalhe (HojeDetailScreen) para a resposta ser
// EXATAMENTE a mesma nos dois sítios. Formata; o cálculo vive em data/today.js.
import { catLabel } from './extras';
import { t } from './i18n';
import { legalStatus, headroomStatus, nextDutyStatus, restStatus, recoveryStatus, rosterStatus, payStatus } from './today';
import { unknownsText } from './ftlUnknowns';
import { validityLabel, sortValidities, validitySummary } from './validities';
import { durHM, durText } from './duration';

// O que um código que a app não conhece pode fazer ao limite de um dia, e a quem se diz (2026-12-26: também na folha "O voo de amanhã").
export const codeLimitNote = (lang = 'pt', today = false) => (lang === 'en'
  ? `If it is a duty, it counts towards the limits (ORO.FTL.210) and may lengthen ${today ? 'today’s' : 'that day’s'} flight duty period: positioning after reporting and before operating counts as FDP (ORO.FTL.215(a)).`
  : `Se for um serviço, conta para os limites (ORO.FTL.210) e pode alongar o período de serviço de voo ${today ? 'de hoje' : 'desse dia'}: um posicionamento depois da apresentação e antes de operar conta como PSV (ORO.FTL.215(a)).`);
export const tellCode = (lang = 'pt') => (lang === 'en' ? 'CrewPact adds the code: report it in the Roster.' : 'Quem acrescenta o código é a CrewPact: avisa na Escala.');

// Rótulo de uma janela cumulativa a partir do seu id/days.
export const winLbl = (id, days, lang) =>
  id === 'year' ? (lang === 'en' ? 'calendar year' : 'ano civil') :
  id === '12m' ? (lang === 'en' ? '12 months' : '12 meses') :
  `${days} ${lang === 'en' ? 'days' : 'dias'}`;

// Rótulo de data relativa (Hoje / Amanhã / "Qua 25").
export const dateLbl = (iso, todayISO, lang) => {
  const locale = lang === 'en' ? 'en-GB' : 'pt-PT';
  if (iso === todayISO) return lang === 'en' ? 'Today' : 'Hoje';
  const tmr = new Date(todayISO + 'T00:00:00'); tmr.setDate(tmr.getDate() + 1);
  const tmrISO = `${tmr.getFullYear()}-${String(tmr.getMonth() + 1).padStart(2, '0')}-${String(tmr.getDate()).padStart(2, '0')}`;
  if (iso === tmrISO) return lang === 'en' ? 'Tomorrow' : 'Amanhã';
  const d = new Date(iso + 'T00:00:00');
  const wd = d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '');
  return `${wd.charAt(0).toUpperCase() + wd.slice(1)} ${d.getDate()}`;
};

export const fmtEur0 = (n, lang) => {
  if (n == null) return '—';
  const [i, d] = Number(n).toFixed(2).split('.');
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : ' ');
  return lang === 'en' ? `€${g}.${d}` : `${g},${d} €`;
};

// Minutos → "10 h 30" (clampa a 0; aguenta > 24 h, ex.: repouso longo) — D1, data/duration.js: as durações com "h"; os dois pontos só nas horas do relógio.
export const hhmm = (min) => durHM(Math.max(0, Math.round(min || 0)));

// Há dados de escala/FTL? Decide o empty-state de 1º uso do Briefing. `duties` é a fonte;
// `dayLog` é reconciliado dela — basta um ter conteúdo.
export const hasAnyData = (ctx) => !!(ctx && ((ctx.duties && ctx.duties.length) || (ctx.dayLog && Object.keys(ctx.dayLog).length)));

// ctx = { ftlSnap, dayLog, duties, rosterChanges, ae, crewCategory, crewContract, aeEvents, todayISO }
// "Tenho descanso?" — a resposta, a dica e a linha do porquê, a partir do repouso (restStatus) e da recuperação
// (recoveryStatus). Pura: golden em scripts/reststatus.test.js. A 1.ª palavra é a do VEREDICTO final (visto no iPhone a
// 2026-11-14: o mínimo cumprido com a noite local falhada dizia "Sim" ao lado do ✕ vermelho): ✕ → "Não", incerto → "Incerto".
export function restItem(rest, rec, lang) {
  const l = (pt, en) => (lang === 'en' ? en : pt);
  let answer, suggestion = null;
  if (rest.status === 'neutral') {
    answer = l('Sem dados suficientes', 'Not enough data');
  } else if (rest.status === 'bad' && rest.nightsRequired && rest.nightsActual < rest.nightsRequired && rest.actualMin >= rest.requiredMin) {
    // CS FTL.1.235(b)(3)(i)/(4): depois de uma rotação com fuso, contam as NOITES LOCAIS na base, não só as horas.
    answer = `${l('Não', 'No')} · ${rest.nightsActual} ${l('de', 'of')} ${rest.nightsRequired} ${l('noites locais na base', 'local nights at home base')}`;
    suggestion = l('Depois de uma rotação com 4 h de fuso ou mais, o repouso na base conta-se em noites locais (8 h entre 22:00 e 08:00) — CS FTL.1.235(b)(3). Confirma com a companhia.', 'After a rotation with a 4 h time difference or more, rest at home base is counted in local nights (8 h between 22:00 and 08:00) — CS FTL.1.235(b)(3). Confirm with the company.');
  } else if (rest.kind === 'reducedRest') {
    // Abaixo do mínimo normal, mas com as 12 h (base) / 10 h (fora) do repouso reduzido (ORO.FTL.235(c), CS FTL.1.235(c)).
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín', 'min')} ${hhmm(rest.requiredMin)})`;
    suggestion = l(`Abaixo do mínimo: só é legal como repouso reduzido, se a tua companhia o tiver (CS FTL.1.235(c), com gestão do risco de fadiga). Nesse caso o PSV seguinte reduz ${hhmm(rest.diffMin)}, o repouso seguinte aumenta ${hhmm(rest.diffMin)}, e só pode haver 2 entre recuperações. Confirma com a companhia.`, `Below the minimum: only legal as reduced rest, if your operator has it (CS FTL.1.235(c), under fatigue risk management). Then the next FDP is reduced by ${hhmm(rest.diffMin)}, the next rest extended by ${hhmm(rest.diffMin)}, and at most 2 are allowed between recovery rests. Confirm with the company.`);
  } else if (rest.kind === 'reducedRestAfter') {
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('O repouso anterior ficou abaixo do mínimo: se foi um repouso reduzido, este aumenta pela diferença (CS FTL.1.235(c)(3)). Confirma com a companhia.', 'The previous rest was below the minimum: if it was a reduced rest, this one is extended by the difference (CS FTL.1.235(c)(3)). Confirm with the company.');
  } else if (rest.kind === 'noReport') {
    // Um serviço SEM hora de apresentação antes deste: o repouso conta do fim dele, mas o mínimo depende de quanto durou.
    const dd = rest.estIso ? `${rest.estIso.slice(8, 10)}/${rest.estIso.slice(5, 7)}` : '';
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} ${l('antes do report', 'before report')}`;
    suggestion = l(`Falta a hora de apresentação do serviço de ${dd}: sem ela não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.`, `The duty on ${dd} has no report time: without it its length is unknown, and so is the minimum rest after it (ORO.FTL.235). The time has to come from the calendar.`);
  } else if (rest.kind === 'unknownCode') {
    // O que a escala não diz à volta deste repouso: um código que a app não conhece (pode ser um serviço) ou um serviço a que
    // faltam horas. O número diz-se pelo que é (data/today.js unkTag): exato (colado ou antes do serviço anterior, ou a contar do
    // fim de um serviço certo) · "pelo menos" (conta do fim do evento, se ele for um serviço) · "no máximo" (um evento pelo meio).
    const dd = rest.unkIso ? `${rest.unkIso.slice(8, 10)}/${rest.unkIso.slice(5, 7)}` : '';
    const cp = l('Quem acrescenta o código é a CrewPact: avisa na Escala.', 'CrewPact adds the code: report it in the Roster.');
    // (Revisão independente, 2026-12-24.) Até um código: exato quando se sabe a hora a que começa (com as duas horas, ou só com a de
    // início); "pelo menos" quando só se sabe o dia; até um serviço só com a hora dos calços é "no máximo" (a apresentação vem antes).
    // Quando o número não é nem um mínimo nem um máximo (`unkNoNum`), ou o mínimo é zero, diz-se o motivo sem o número.
    // (2026-12-26, R28.) `unkAfter` sem serviço conhecido antes conta do fim de um código: aí é "pelo menos" (ou sem número), não exato.
    const exact = rest.unkGlued || rest.unkPrev || rest.unkGround || (rest.unkAfter && !rest.unkAtLeast && !rest.unkNoNum) || rest.unkPlace || rest.unkExact || (rest.toCode && !rest.unkAtLeast && rest.unkWhy !== 'noEnd');
    const qual = exact ? '' : rest.unkAtLeast ? l('pelo menos ', 'at least ') : l('no máximo ', 'at most ');
    const tail = !rest.toCode ? l('antes do report', 'before report') : rest.unkCode ? l(`antes do código ${rest.unkCode}`, `before code ${rest.unkCode}`) : l(`antes do serviço de ${dd}`, `before the duty on ${dd}`);
    const noNum = !exact && (rest.unkNoNum || (rest.unkAtLeast && !(rest.actualMin > 0)));
    const who = rest.unkCode ? l(`código ${rest.unkCode} de ${dd}`, `code ${rest.unkCode} on ${dd}`) : l(`serviço de ${dd}`, `duty on ${dd}`);
    answer = noNum ? `${l('Incerto', 'Uncertain')} · ${who}${rest.toCode ? '' : ` ${l('antes do report', 'before report')}`}` : `${l('Incerto', 'Uncertain')} · ${qual}${hhmm(rest.actualMin)} ${tail}`;
    // A convenção diz-se: sem as duas horas, o tempo do código é o que PODE ter ocupado.
    const conv = rest.unkLoose ? l(' Sem as duas horas, conta-se o tempo que pode ter ocupado (o dia inteiro, ou até ao serviço seguinte ou 24 h): é uma convenção da app.', ' Without both times, the app counts the time it may have taken (the whole day, or until the next duty or 24 h): this is an app convention.') : '';
    const miss = rest.unkWhy === 'noStart' || rest.unkWhy === 'noTimes' || rest.unkWhy === 'noEnd';
    if (miss && rest.toCode) {
      suggestion = l(`A ${dd} a escala tem um serviço ${rest.unkWhy === 'noTimes' ? 'sem horas' : 'sem hora de início'}: não se sabe quando começa, nem se o repouso antes dele chega (ORO.FTL.235). ${rest.unkWhy === 'noTimes' ? 'As horas têm' : 'A hora tem'} de vir do calendário.`, `On ${dd} the roster has a duty ${rest.unkWhy === 'noTimes' ? 'without times' : 'without a start time'}: when it starts is unknown, and so is whether the rest before it is enough (ORO.FTL.235). It has to come from the calendar.`);
    } else if (miss) {
      suggestion = rest.unkWhy === 'noTimes'
        ? l(`A ${dd} a escala tem um serviço sem horas: não se sabe quando foi, nem o repouso antes e depois dele (ORO.FTL.235). As horas têm de vir do calendário.`, `On ${dd} the roster has a duty without times: when it took place is unknown, and so is the rest before and after it (ORO.FTL.235). The times have to come from the calendar.`)
        : l(`A ${dd} a escala tem um serviço sem hora de ${rest.unkWhy === 'noEnd' ? 'fim' : 'início'}: não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.`, `On ${dd} the roster has a duty without ${rest.unkWhy === 'noEnd' ? 'an end' : 'a start'} time: its length is unknown, and so is the minimum rest after it (ORO.FTL.235). The time has to come from the calendar.`);
    } else if (rest.unkEst) {
      // (2026-12-26, R30.) O motivo é um serviço SEM HORA DE APRESENTAÇÃO antes do código: se o código for um voo, o mínimo do repouso
      // antes dele depende desse serviço e não se sabe (o mesmo que o 'noReport' diz antes de um voo conhecido). Não se diz de onde o
      // repouso conta: pode ser do fim desse serviço ou do fim de uma assistência em casa que veio depois dele.
      const ee = rest.unkEstIso ? `${rest.unkEstIso.slice(8, 10)}/${rest.unkEstIso.slice(5, 7)}` : '';
      const where = rest.unkSbLink ? l(' logo depois da tua assistência em casa', ' right after your home standby') : rest.unkSb ? l(' durante a tua assistência em casa', ' during your home standby') : rest.unkAfter ? l(' no dia de um serviço em terra, sem repouso entre os dois', ' on the day of a ground duty, with no rest between the two') : '';
      const how = rest.unkSb || rest.unkSbLink
        ? l(`Se houver um voo nesse período, o repouso que conta é o de antes da assistência, e o mínimo dele depende do serviço de ${ee}`, `If there is a flight in that period, the rest that counts is the one before the standby, and its minimum depends on the duty on ${ee}`)
        : rest.unkAfter
          ? l(`Se for um voo, é do mesmo período de serviço, e o repouso mínimo antes desse período depende do serviço de ${ee}`, `If it is a flight, it belongs to the same duty period, and the minimum rest before that period depends on the duty on ${ee}`)
          : l(`Se for um voo, o repouso mínimo antes dele depende do serviço de ${ee}`, `If it is a flight, the minimum rest before it depends on the duty on ${ee}`);
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode})${where}. ${how}. Esse serviço não tem hora de apresentação: sem ela não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode})${where}. ${how}. That duty has no report time: without it its length is unknown, and so is the minimum rest after it (ORO.FTL.235). The time has to come from the calendar.${conv} ${cp}`);
    } else if (rest.unkSbCut) {
      // (2026-12-26, R27.) O código começa durante a assistência em casa, antes do voo chamado durante ela: se for um serviço, a assistência
      // acabou com ele e o repouso antes do voo conta do fim dele; se não for, conta o de antes da assistência (CS FTL.1.225(b)(5)).
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) durante a tua assistência em casa, antes do voo. Se for um serviço, o repouso antes do voo conta do fim dele; se não for, conta o de antes da assistência, porque a assistência não é repouso (ORO.FTL.235; ORO.FTL.105(21)).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) during your home standby, before the flight. If it is a duty, the rest before the flight counts from its end; if it is not, the rest before the standby is the one that counts, because standby is not rest (ORO.FTL.235; ORO.FTL.105(21)).${conv} ${cp}`);
    } else if (rest.unkSbLink) {
      // (R21.) O código vem logo DEPOIS da assistência em casa e o dia continua sem o repouso mínimo pelo meio: pode ligá-la a um voo, ou ser ele o voo.
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) logo depois da tua assistência em casa, e o dia continua sem o repouso mínimo pelo meio. Se houver um voo nesse período, o repouso antes dele pode não chegar: a assistência não é repouso (ORO.FTL.235; ORO.FTL.105(21)).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) right after your home standby, and the day goes on without the minimum rest in between. If there is a flight in that period, the rest before it may not be enough: standby is not rest (ORO.FTL.235; ORO.FTL.105(21)).${conv} ${cp}`);
    } else if (rest.unkSbAir) {
      // (2026-12-27.) O código começa durante uma assistência NO AEROPORTO: só um voo a acaba (CS FTL.1.225(a)(2)).
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) durante a tua assistência no aeroporto. Se for o voo que te atribuíram, a assistência acabou quando ele começou e o repouso conta do fim desse voo; se não for, conta do fim da assistência (ORO.FTL.235; CS FTL.1.225(a)(2)).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) during your airport standby. If it is the flight you were assigned, the standby ended when it started and the rest counts from the end of that flight; if it is not, it counts from the end of the standby (ORO.FTL.235; CS FTL.1.225(a)(2)).${conv} ${cp}`);
    } else if (rest.unkSb) {
      // (Revisão independente, 2026-12-25, R13.) O código começa durante uma assistência EM CASA: fala-se da assistência e da chamada (CS
      // FTL.1.225(b)(5)), não de "um serviço em terra" — a assistência em casa não é serviço para o repouso (EASA FAQ 47630).
      suggestion = rest.unkAfter
        ? l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) durante a tua assistência em casa. Se for o voo da chamada, o repouso que conta é o de antes da assistência, e pode não chegar (ORO.FTL.235; CS FTL.1.225(b)(5)).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) during your home standby. If it is the flight you were called out for, the rest that counts is the one before the standby, and it may not be enough (ORO.FTL.235; CS FTL.1.225(b)(5)).${conv} ${cp}`)
        : l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) durante a tua assistência em casa. Se for o serviço da chamada, o período de serviço começou com ele e o repouso conta do fim desse serviço: o mínimo a seguir pode ser outro (ORO.FTL.235; CS FTL.1.225(b)(5)).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) during your home standby. If it is the duty you were called out for, the duty period started with it and the rest counts from the end of that duty: the minimum rest after it may be different (ORO.FTL.235; CS FTL.1.225(b)(5)).${conv} ${cp}`);
    } else if (rest.unkPlace) {
      // (2026-12-25.) O código pode ser um voo entre a última chegada e o serviço em terra: não se sabe onde ele foi, e o piso é do sítio.
      // (2.ª revisão independente, R19.) Sem chegada conhecida antes (`unkNoArr`) não há "último voo" de que falar.
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode})${rest.unkNoArr ? '' : ' depois do teu último voo'}. Se for um voo, não se sabe onde ficaste, e o repouso mínimo depende disso: 12 h na base, 10 h fora (ORO.FTL.235(a)(1) e (b)).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode})${rest.unkNoArr ? '' : ' after your last flight'}. If it is a flight, where you ended up is unknown, and the minimum rest depends on it: 12 h at home base, 10 h away (ORO.FTL.235(a)(1) and (b)).${conv} ${cp}`);
    } else if (rest.unkAfter) {
      // (2026-12-25.) O código vem no dia de um serviço em terra, sem repouso pelo meio: se for um voo, é do mesmo período de serviço.
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) no dia de um serviço em terra, sem repouso entre os dois. Se for um voo, é do mesmo período de serviço, e o repouso antes dele pode não chegar (ORO.FTL.235).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) on the day of a ground duty, with no rest between the two. If it is a flight, it belongs to the same duty period, and the rest before it may not be enough (ORO.FTL.235).${conv} ${cp}`);
    } else if (rest.unkGround) {
      // (2026-12-26, R25.) O código é de antes do último voo e pelo meio houve um serviço em terra: a dúvida do 'groundBetween'.
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) antes do teu último voo. Se for um serviço, esse voo pode pedir mais repouso (ORO.FTL.235; CS FTL.1.235(c)(3)) e desde então não tiveste um repouso assim; pelo meio houve um serviço em terra, e a lei não diz se essas horas a mais ainda se pedem.${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) before your last flight. If it is a duty, that flight may call for more rest (ORO.FTL.235; CS FTL.1.235(c)(3)) and you have not had such a rest since; there was a ground duty in between, and the law does not say whether those extra hours still apply.${conv} ${cp}`);
    } else if (rest.unkGlued) {
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) ${rest.unkLoose ? 'que pode ter sido ' : ''}logo antes do teu último serviço. Se fizer parte dele, o serviço foi mais longo e o repouso mínimo a seguir é maior (ORO.FTL.235).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) ${rest.unkLoose ? 'that may have been ' : ''}right before your last duty. If it is part of it, the duty was longer and the minimum rest after it is longer (ORO.FTL.235).${conv} ${cp}`);
    } else if (rest.unkPrev) {
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}) antes do teu último serviço. Se for um serviço, o repouso antes do teu último serviço pode ter sido um repouso reduzido, e então este aumenta pela diferença (CS FTL.1.235(c)(3)). ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}) before your last duty. If it is a duty, the rest before your last duty may have been a reduced rest, and this one is then extended by the difference (CS FTL.1.235(c)(3)). ${cp}`);
    } else if (rest.toCode) {
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}). Se for um voo, o repouso antes dele pode não chegar (ORO.FTL.235).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}). If it is a flight, the rest before it may not be enough (ORO.FTL.235).${conv} ${cp}`);
    } else {
      suggestion = l(`A ${dd} a escala tem um código que a app não conhece (${rest.unkCode}). Se for um serviço, muda o repouso que tiveste e o mínimo (ORO.FTL.235).${conv} ${cp}`, `On ${dd} the roster has a code the app does not know (${rest.unkCode}). If it is a duty, it changes the rest you had and the minimum (ORO.FTL.235).${conv} ${cp}`);
    }
  } else if (rest.kind === 'placeGap') {
    // O serviço anterior acabou num aeroporto e este parte de outro, sem a viagem na escala: o que se vê é o MÁXIMO do repouso.
    const dd = rest.gapPrevIso ? `${rest.gapPrevIso.slice(8, 10)}/${rest.gapPrevIso.slice(5, 7)}` : '';
    answer = `${l('Incerto', 'Uncertain')} · ${l('no máximo', 'at most')} ${hhmm(rest.actualMin)} ${l('antes do report', 'before report')}`;
    suggestion = l(`O serviço de ${dd} acabou em ${rest.gapFrom} e este parte de ${rest.gapDep}: falta na escala como foste de um sítio ao outro. Um posicionamento é serviço (ORO.FTL.215) e muda o repouso que tiveste e o mínimo: 12 h antes de um PSV que começa na base, 10 h fora (ORO.FTL.235(a)/(b)). Tem de vir do calendário.`, `The duty on ${dd} ended in ${rest.gapFrom} and this one departs from ${rest.gapDep}: the roster does not show how you got from one to the other. Positioning is duty (ORO.FTL.215) and changes the rest you had and the minimum: 12 h before an FDP starting at home base, 10 h away (ORO.FTL.235(a)/(b)). It has to come from the calendar.`);
  } else if (rest.kind === 'noEnd') {
    // Um serviço SEM hora de fim antes da assistência ou do serviço em terra que veio a seguir: o mínimo pode depender dele.
    const dd = rest.estIso ? `${rest.estIso.slice(8, 10)}/${rest.estIso.slice(5, 7)}` : '';
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} ${l('antes do report', 'before report')}`;
    suggestion = l(`Falta a hora de fim do serviço de ${dd}: sem ela não se sabe quanto durou, nem o repouso mínimo a seguir (ORO.FTL.235). A hora tem de vir do calendário.`, `The duty on ${dd} has no end time: without it its length is unknown, and so is the minimum rest after it (ORO.FTL.235). The time has to come from the calendar.`);
  } else if (rest.kind === 'standbyHome') {
    // Só assistência em casa entre o último serviço e este PSV, sem um repouso com o mínimo desse serviço pelo meio.
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('Entre o teu último serviço e este só houve assistência em casa, e desde esse serviço não tiveste um repouso com o mínimo dele. A lei manda dar um repouso depois da assistência (CS FTL.1.225(b)(4)), mas não diz se se mede por esse serviço ou só pelo mínimo geral: quem o fixa é o esquema da tua companhia (ORO.FTL.225(f)(3)). Confirma com a companhia.', 'Between your last duty and this one there was only home standby, and since that duty you have not had a rest of its minimum length. The law requires a rest after standby (CS FTL.1.225(b)(4)) but does not say whether it is measured by that duty or only by the general minimum: your operator\'s scheme sets it (ORO.FTL.225(f)(3)). Confirm with the company.');
  } else if (rest.kind === 'standbyCall') {
    // Assistência em casa e este voo logo a seguir (no mesmo dia ou no seguinte), com menos do que o mínimo entre os dois: chamada ou repouso curto.
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín', 'min')} ${hhmm(rest.requiredMin)})`;
    suggestion = l('Entre o fim da assistência e este voo há menos do que o repouso mínimo. Se o voo te foi atribuído durante a assistência, não é preciso repouso entre os dois: a assistência acaba quando te apresentas (CS FTL.1.225(b)(5); no aeroporto, (a)(2)). Se já estava na escala, o repouso é curto. A app não sabe qual foi: confirma com a companhia.', 'Between the end of standby and this flight there is less than the minimum rest. If the flight was assigned during standby, no rest is needed between them: standby ceases when you report (CS FTL.1.225(b)(5)). If it was already rostered, the rest is short. The app cannot tell which: confirm with the company.');
  } else if (rest.kind === 'groundBetween') {
    // O último voo pede horas a mais (prolongamento, 14 h) e pelo meio houve um serviço em terra: a lei não diz se ainda se pedem.
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('O teu último voo pede horas a mais de repouso (prolongamento, fuso ou repouso a bordo) e desde então não tiveste um repouso com elas; pelo meio houve um serviço em terra. A EASA mede o repouso antes de um voo pelo serviço que vem logo antes, mas a lei não diz se essas horas a mais ainda se pedem. Confirma com a companhia.', 'Your last flight calls for extra rest (extension, time zones or in-flight rest) and you have not had a rest with it since; there was a ground duty in between. EASA measures rest before a flight by the duty right before it, but the law does not say whether those extra hours still apply. Confirm with the company.');
  } else if (rest.kind === 'rotationNights') {
    // As noites locais da rotação faltam, mas entre o regresso e este voo houve um serviço em terra: a lei não diz se ainda se pedem.
    answer = `${l('Incerto', 'Uncertain')} · ${rest.nightsActual} ${l('de', 'of')} ${rest.nightsRequired} ${l('noites locais na base', 'local nights at home base')}`;
    suggestion = l('Depois de uma rotação com 4 h de fuso ou mais, o repouso na base conta-se em noites locais (CS FTL.1.235(b)(3)). Desde o regresso ainda não as tiveste num só repouso, mas pelo meio houve uma assistência ou um serviço em terra, e a lei não diz se continuam a ser pedidas antes deste voo. Confirma com a companhia.', 'After a rotation with a 4 h time difference or more, rest at home base is counted in local nights (CS FTL.1.235(b)(3)). Since you returned you have not had them in a single rest, but there was standby or a ground duty in between, and the law does not say whether they are still required before this flight. Confirm with the company.');
  } else if (rest.kind === 'extPreRest') {
    // O serviço anterior foi prolongado e o mínimo do repouso ANTES dele é incerto: +2 h ou +4 h, conforme a leitura.
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('O teu último serviço foi prolongado: o repouso a seguir aumenta 2 h se o repouso antes dele também teve mais 2 h, senão aumenta 4 h (ORO.FTL.205(d)(1)). O mínimo desse repouso de antes é incerto, por isso não se sabe qual das duas. Confirma com a companhia.', 'Your last duty was extended: the rest after it is increased by 2 h if the rest before it also had 2 h more, otherwise by 4 h (ORO.FTL.205(d)(1)). The minimum of that earlier rest is uncertain, so it is not known which applies. Confirm with the company.');
  } else if (rest.kind === 'extAfterStandby') {
    // O serviço anterior foi prolongado e o repouso ANTES dele veio depois de uma assistência em casa: +2 h ou +4 h, conforme a leitura.
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('O teu último serviço foi prolongado: o repouso a seguir aumenta 2 h se o repouso antes dele também teve mais 2 h, senão aumenta 4 h (ORO.FTL.205(d)(1)). Esse repouso de antes veio depois de uma assistência em casa, e a lei não diz por que serviço se mede o mínimo dele: quem o fixa é o esquema da tua companhia (ORO.FTL.225(f)(3)). Confirma com a companhia.', 'Your last duty was extended: the rest after it is increased by 2 h if the rest before it also had 2 h more, otherwise by 4 h (ORO.FTL.205(d)(1)). That earlier rest followed home standby, and the law does not say which duty its minimum is measured by: your operator\'s scheme sets it (ORO.FTL.225(f)(3)). Confirm with the company.');
  } else if (rest.kind === 'breakOrRest') {
    // Os dois serviços anteriores têm 10 h ou mais entre eles: um PSV repartido ou dois PSV (ORO.FTL.105(6)) — o mínimo depende.
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('Os dois serviços anteriores têm 10 h ou mais entre eles: a lei admite lê-los como um serviço repartido ou como dois serviços com um repouso no meio, e o repouso mínimo a seguir é diferente em cada leitura. Confirma com a companhia.', 'The two previous duties are 10 h or more apart: the law allows reading them as one split duty or as two duties with a rest in between, and the minimum rest that follows differs. Confirm with the company.');
  } else if (rest.kind === 'legTimes') {
    // O serviço anterior tem as horas das pernas que não batem certo: o mínimo depende das horas certas (ORO.FTL.235, 205(d)(1)).
    answer = `${l('Incerto', 'Uncertain')} · ${hhmm(rest.actualMin)} (${l('mín. entre', 'min between')} ${hhmm(rest.requiredMin)} ${l('e', 'and')} ${hhmm(rest.requiredHiMin)})`;
    suggestion = l('As horas das pernas do serviço anterior não batem certo: o repouso mínimo depende das horas certas. Corrige-as na importação da escala.', 'The leg times of the previous duty do not add up: the minimum rest depends on the correct times. Fix them in the roster import.');
  } else if (rest.status === 'bad' && rest.kind === 'standbyOver16') {
    // Fora nas duas leituras, por regras diferentes: sem chamada o repouso é curto; com chamada a assistência passou das 16 h.
    answer = `${l('Não', 'No')} · ${hhmm(rest.actualMin)} (${l('mín', 'min')} ${hhmm(rest.requiredMin)})`;
    suggestion = l(`Entre o fim da assistência e este voo há menos do que o repouso mínimo. Se o voo já estava na escala, o repouso é curto. Se te foi atribuído durante a assistência, não era preciso repouso, mas a assistência teria ido até à apresentação: ${hhmm(rest.standbyMin)}, acima do máximo de 16 h (CS FTL.1.225(b)(1)). Em qualquer dos casos está fora dos limites. Confirma com a companhia.`, `Between the end of standby and this flight there is less than the minimum rest. If the flight was already rostered, the rest is short. If it was assigned during standby, no rest was needed, but standby would have lasted until you reported: ${hhmm(rest.standbyMin)}, over the 16 h maximum (CS FTL.1.225(b)(1)). Either way it is outside the limits. Confirm with the company.`);
  } else if (rest.status === 'bad') {
    answer = `${l('Não', 'No')} · ${hhmm(rest.actualMin)} (${l('mín', 'min')} ${hhmm(rest.requiredMin)})`;
    suggestion = l('Repouso abaixo do mínimo — deve estender e o PSV seguinte reduz. Confirma com a companhia.', 'Rest below the minimum — it must extend and the next FDP reduces. Confirm with the company.');
  } else if (rest.kind === 'notFdp') {
    // ORO.FTL.235(a)/(b): o mínimo é "antes de um PSV" — antes de um escritório, formação ou standby em casa não há.
    answer = `${hhmm(rest.actualMin)} ${l('antes do report · sem mínimo (não é voo)', 'before report · no minimum (not a flight duty)')}`;
  } else {
    answer = `${l('Sim', 'Yes')} · ${hhmm(rest.actualMin)} ${l('antes do report', 'before report')}`;
  }
  let status = rest.status;
  let rows = null;
  // Repouso de recuperação (ORO.FTL.235(d), CS FTL.1.235(a)): o aviso mais próximo entra nesta mesma pergunta.
  const issues = (rec && rec.issues) || [];
  if (issues.length) {
    // O ✕ é de uma regra CERTA: é ela que se diz (uma incerta mais cedo não fala por ela). O "não se consegue conferir" dos códigos sem
    // as duas horas (`recoveryUnread`) só fala quando está sozinho: havendo um aviso de uma regra, é esse que se diz.
    const x = (rec.status === 'bad' && issues.find((i) => !i.uncertain)) || issues.find((i) => i.type !== 'recoveryUnread') || issues[0];
    const dm = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
    const dd = dm(x.date);
    // Os códigos de que o aviso depende (um ou vários) e os números com as duas pontas, quando mudam com a leitura dos códigos.
    const codes = Array.isArray(x.unkCodes) && x.unkCodes.length ? x.unkCodes : (x.unkCode ? [x.unkCode] : []);
    const many = codes.length > 1;
    const andList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${l('e', 'and')} ${xs[xs.length - 1]}` : xs[0] || '…');
    const span = (lo, hi, one) => (lo != null && hi != null && lo < hi ? `${lo} ${l('a', 'to')} ${hi}` : `${one}`);
    const hrs = span(x.hoursLo, x.hoursHi, x.hours), dis = span(x.disruptiveLo, x.disruptiveHi, x.disruptive);
    const cntRange = x.countLo != null && x.countHi != null && x.countLo < x.countHi;
    const byCount = !!x.uncertain && x.why === 'count';
    // O TROÇO que não se consegue conferir (`recoveryUnread`): é um bocado da escala — "entre 04/07 e 13/07" —, não "a recuperação de 4 a
    // 13/7" (2.ª revisão independente, 2026-12-24). Num só dia diz-se o dia; de um ano para o outro, com o ano. E diz-se o que falta aos
    // códigos: as horas, ou só a hora de fim (`loose` 'noEnd').
    const unreadWhere = (u) => {
      const D = (iso) => (String(u.from).slice(0, 4) !== String(u.to).slice(0, 4) ? `${dm(iso)}/${iso.slice(0, 4)}` : dm(iso));
      return u.from === u.to ? { pt: `a ${D(u.from)}`, en: `on ${D(u.from)}` } : { pt: `entre ${D(u.from)} e ${D(u.to)}`, en: `between ${D(u.from)} and ${D(u.to)}` };
    };
    const unreadWhat = (u) => {
      const cs = Array.isArray(u.unkCodes) && u.unkCodes.length ? u.unkCodes : (u.unkCode ? [u.unkCode] : []);
      const w = unreadWhere(u), n = cs.length > 1, one = cs[0] || '…';
      if (u.many) return l(`${w.pt} não se consegue conferir a recuperação: há demasiados códigos que a app não conhece`, `${w.en} the recovery rest cannot be checked: there are too many codes the app does not know`);
      if (u.loose === 'noEnd') return l(`${w.pt} não se consegue conferir a recuperação: falta a hora de fim ${n ? `aos códigos ${andList(cs)}` : `ao código ${one}`}`, `${w.en} the recovery rest cannot be checked: ${n ? `codes ${andList(cs)} are missing their end times` : `code ${one} is missing its end time`}`);
      return l(`${w.pt} não se consegue conferir a recuperação: faltam horas ${n ? `aos códigos ${andList(cs)}` : `ao código ${one}`}`, `${w.en} the recovery rest cannot be checked: ${n ? `codes ${andList(cs)} are` : `code ${one} is`} missing times`);
    };
    const unreadRow = (u) => { const w = unreadWhere(u); return { k: l(`Recuperação ${w.pt}`, `Recovery rest ${w.en}`), v: l('incerto', 'uncertain'), tone: 'warn' }; };
    // Quando um código sem as duas horas conta para o aviso (`unkOpen`), os números não se dão por exatos: o que as leituras escritas dão
    // (1 recuperação, 55 h) pode não ser o que houve.
    const what = x.type === 'recoveryUnread'
      ? unreadWhat(x)
      : x.type === 'recovery168'
      ? l(`sem recuperação de 36 h (com 2 noites) até ${dd}`, `no 36 h recovery (with 2 nights) by ${dd}`)
      : x.type === 'recoveryDays'
        ? (x.unkOpen
          ? l(`em ${x.month.slice(5, 7)}/${x.month.slice(0, 4)} pode haver menos de 2 recuperações com 2 dias locais livres — a lei pede 2 por mês`, `in ${x.month.slice(5, 7)}/${x.month.slice(0, 4)} there may be fewer than 2 recovery periods with 2 free local days — the law asks for 2 a month`)
          // (2026-12-25) A conta em aberto (`why` 'count'): as duas pontas são as duas maneiras de contar — diz-se que é disso que depende.
          : cntRange
          ? l(`em ${x.month.slice(5, 7)}/${x.month.slice(0, 4)}, ${x.countLo} a ${x.countHi} recuperações com 2 dias locais livres${byCount ? `, conforme se conte${codes.length ? (many ? ' e o que forem os códigos' : ' e o que for o código') : ''}` : ''} — a lei pede 2 por mês`, `in ${x.month.slice(5, 7)}/${x.month.slice(0, 4)}, ${x.countLo} to ${x.countHi} recovery periods with 2 free local days${byCount ? `, depending on how they are counted${codes.length ? (many ? ' and on what the codes are' : ' and on what the code is') : ''}` : ''} — the law asks for 2 a month`)
          : l(`em ${x.month.slice(5, 7)}/${x.month.slice(0, 4)}, ${x.count} recuperação(ões) com 2 dias locais livres — a lei pede 2 por mês`, `in ${x.month.slice(5, 7)}/${x.month.slice(0, 4)}, ${x.count} recovery period(s) with 2 free local days — the law asks for 2 a month`))
      : x.type === 'baseChange'
        ? l(`antes do 1.º serviço na base nova (${dd}) a recuperação tem de ter 72 h com 3 noites locais`, `before the first duty at the new base (${dd}) the recovery must be 72 h with 3 local nights`)
      : x.type === 'recovery60'
        ? (x.unkOpen
          ? l(`a recuperação antes de ${dd} pode ter menos de 60 h depois de 4 ou mais serviços irregulares`, `the recovery before ${dd} may be under 60 h after 4 or more disruptive duties`)
          : l(`a recuperação antes de ${dd} tem ${hrs} h; depois de ${dis} serviços irregulares tinha de ter 60 h`, `the recovery before ${dd} is ${hrs} h; after ${dis} disruptive duties it needed 60 h`))
        : l(`falta uma noite local antes do matinal de ${dd}`, `1 local night missing before the early start on ${dd}`);
    if (rec.status === 'bad' || status === 'ok' || status === 'neutral') status = status === 'bad' ? 'bad' : rec.status;
    const YES = l('Sim', 'Yes'), NO = l('Não', 'No'), UNC = l('Incerto', 'Uncertain');
    const lead = [YES, NO, UNC].find((w) => answer.startsWith(`${w} · `)) || null;
    const body = lead ? answer.slice(lead.length + 3) : answer;
    if (lead === NO) answer = `${answer} · ${x.uncertain ? l('incerto: ', 'uncertain: ') : ''}${what}`;   // o repouso já é curto
    else if (status === 'bad') answer = `${NO} · ${what}${lead === UNC ? ` · ${l('repouso incerto', 'rest uncertain')}: ${body}` : ''}`;
    else answer = lead === UNC ? `${answer} · ${what}` : `${UNC} · ${what}`;
    // O artigo da regra de que se fala: a mudança de base é a CS FTL.1.200(b); as outras, o 235.
    const art = x.type === 'baseChange' ? 'CS FTL.1.200(b)' : 'ORO.FTL.235(d), CS FTL.1.235(a)';
    // O aviso que já era incerto por outro motivo (o tipo de horário, a aclimatação, o sítio) e que também depende de um código: diz-se o código.
    const alsoCode = !codes.length ? '' : many
      ? l(` Depende também de códigos que a app não conhece (${codes.join(', ')}): se forem serviços, mudam os repousos de recuperação. Quem acrescenta os códigos é a CrewPact: avisa na Escala.`, ` It also depends on codes the app does not know (${codes.join(', ')}): if they are duties, the recovery rests change. CrewPact adds the codes: report them in the Roster.`)
      : l(` Depende também de um código que a app não conhece (${codes[0]}): se for um serviço, muda os repousos de recuperação. Quem acrescenta o código é a CrewPact: avisa na Escala.`, ` It also depends on a code the app does not know (${codes[0]}): if it is a duty, the recovery rests change. CrewPact adds the code: report it in the Roster.`);
    let recTip = x.type === 'recoveryUnread'
      ? (x.many
        ? l('A escala tem tantos códigos que a app não conhece que não os consegue ler um a um: os repousos de recuperação ficam por conferir (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta os códigos é a CrewPact: avisa na Escala.', 'The roster has so many codes the app does not know that it cannot read them one by one: the recovery rests cannot be checked (ORO.FTL.235(d), CS FTL.1.235(a)). CrewPact adds the codes: report them in the Roster.')
        : x.loose === 'noEnd'
        ? (many
          ? l(`A escala tem códigos que a app não conhece e a que falta a hora de fim (${codes.join(', ')}). Se forem serviços, a recuperação depende das horas a que acabaram, e a app não as sabe (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta os códigos é a CrewPact: avisa na Escala.`, `The roster has codes the app does not know that are missing their end times (${codes.join(', ')}). If they are duties, the recovery depends on when they ended, and the app does not know that (ORO.FTL.235(d), CS FTL.1.235(a)). CrewPact adds the codes: report them in the Roster.`)
          : l(`A escala tem um código que a app não conhece e a que falta a hora de fim (${codes[0] || '…'}). Se for um serviço, a recuperação depende da hora a que acabou, e a app não a sabe (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta o código é a CrewPact: avisa na Escala.`, `The roster has a code the app does not know that is missing its end time (${codes[0] || '…'}). If it is a duty, the recovery depends on when it ended, and the app does not know that (ORO.FTL.235(d), CS FTL.1.235(a)). CrewPact adds the code: report it in the Roster.`))
        : many
        ? l(`A escala tem códigos que a app não conhece e a que faltam horas (${codes.join(', ')}). Se forem serviços, a recuperação depende das horas a que começaram e acabaram, e a app não as sabe (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta os códigos é a CrewPact: avisa na Escala.`, `The roster has codes the app does not know that are missing times (${codes.join(', ')}). If they are duties, the recovery depends on when they started and ended, and the app does not know that (ORO.FTL.235(d), CS FTL.1.235(a)). CrewPact adds the codes: report them in the Roster.`)
        : l(`A escala tem um código que a app não conhece e a que faltam horas (${codes[0] || '…'}). Se for um serviço, a recuperação depende das horas a que começou e acabou, e a app não as sabe (ORO.FTL.235(d), CS FTL.1.235(a)). Quem acrescenta o código é a CrewPact: avisa na Escala.`, `The roster has a code the app does not know that is missing times (${codes[0] || '…'}). If it is a duty, the recovery depends on when it started and ended, and the app does not know that (ORO.FTL.235(d), CS FTL.1.235(a)). CrewPact adds the code: report it in the Roster.`))
      : x.uncertain && x.why === 'unknown'
      ? (many
        ? l(`Depende de códigos que a app não conhece (${codes.join(', ')}): se forem serviços, mudam os repousos de recuperação (${art}). Quem acrescenta os códigos é a CrewPact: avisa na Escala.`, `It depends on codes the app does not know (${codes.join(', ')}): if they are duties, the recovery rests change (${art}). CrewPact adds the codes: report them in the Roster.`)
        : l(`Depende de um código que a app não conhece (${codes[0] || '…'}): se for um serviço, muda os repousos de recuperação (${art}). Quem acrescenta o código é a CrewPact: avisa na Escala.`, `It depends on a code the app does not know (${codes[0] || '…'}): if it is a duty, the recovery rests change (${art}). CrewPact adds the code: report it in the Roster.`))
      : x.uncertain && x.why === 'place'
      ? l('A noite local só se pede quando a passagem do tardio ou noturno para o matinal é na base (CS FTL.1.235(a)(1)). O matinal parte de um aeroporto diferente daquele onde o serviço anterior acabou e a viagem não está na escala: não se sabe onde é a passagem. Tem de vir do calendário.', 'The local night is only required when the transition from the late finish or night duty to the early start is at home base (CS FTL.1.235(a)(1)). The early start departs from a different airport than where the previous duty ended and the trip is not on the roster: where the transition happens is unknown. It has to come from the calendar.')
      : x.uncertain && x.why === 'acclim'
      ? l('Depende do fuso a que estás aclimatado (Quadro 1): pela hora da base e pela hora local, um dos serviços é ou não irregular (ORO.FTL.105(8)). Confirma com a companhia.', 'It depends on the time zone you are acclimatised to (Table 1): by base time and by local time, one of the duties is or is not disruptive (ORO.FTL.105(8)). Confirm with the company.')
      : x.uncertain && x.why === 'both'
      ? l('Depende do tipo de horário irregular (matinal ou tardio) da tua companhia e do fuso a que estás aclimatado (ORO.FTL.105(8), Quadro 1). Confirma com a companhia.', 'It depends on your company\'s disruptive-schedule type (early or late) and on the time zone you are acclimatised to (ORO.FTL.105(8), Table 1). Confirm with the company.')
      // Os 2 dias locais 2 × por mês com as duas contas a não concordar (recoveryDaysVerdict, no motor): a lei não diz como se conta.
      : byCount
      ? l('A recuperação aumenta para 2 dias locais (de 24 h, a partir das 00:00) duas vezes por mês (ORO.FTL.235(d)). A lei não diz se um repouso comprido conta uma vez ou mais, nem a que mês pertence um que passa de um mês para o outro: fica para as regras da companhia (o manual de operações). A app conta por mês do calendário. Confirma com a companhia.', 'The recovery rest is increased to 2 local days (24 h from 00:00) twice every month (ORO.FTL.235(d)). The law does not say whether one long rest counts once or more, nor which month a rest that crosses into another month belongs to: that is left to the company\'s rules (the operations manual). The app counts by calendar month. Confirm with the company.')
      : x.uncertain
      ? l('Depende do tipo de horário irregular (matinal ou tardio) que a autoridade deu à tua companhia (ORO.FTL.105(8)). Confirma com a companhia.', 'It depends on the disruptive-schedule type (early or late) your company was given by the authority (ORO.FTL.105(8)). Confirm with the company.')
      // A dica é a da regra que se diz (antes era a lista de todas), com o artigo dela.
      : x.type === 'transitionNight'
      ? l('De um serviço tardio ou noturno para um matinal, na base, o repouso entre os dois tem de incluir uma noite local: um período de 8 horas entre as 22:00 e as 08:00 (CS FTL.1.235(a)(1); noite local, ORO.FTL.105(16)). Confirma com a companhia.', 'From a late finish or night duty to an early start at home base, the rest between the two must include a local night: a period of 8 hours between 22:00 and 08:00 (CS FTL.1.235(a)(1); local night, ORO.FTL.105(16)). Confirm with the company.')
      : x.type === 'recovery60'
      ? l('Com 4 ou mais serviços noturnos, matinais ou tardios entre duas recuperações, a segunda passa a 60 h (CS FTL.1.235(a)(2)). Confirma com a companhia.', 'With 4 or more night duties, early starts or late finishes between two recovery rest periods, the second is extended to 60 hours (CS FTL.1.235(a)(2)). Confirm with the company.')
      : x.type === 'baseChange'
      ? l('Ao mudar de base, a primeira recuperação antes de começar na base nova passa a 72 h, com 3 noites locais (CS FTL.1.200(b)). Confirma com a companhia.', 'On a change of home base, the first recovery rest before starting duty at the new base is increased to 72 hours, including 3 local nights (CS FTL.1.200(b)). Confirm with the company.')
      // (Revisão independente, 2026-12-25.) "Mês" lê-se como mês do calendário — a lei diz só "month": é a leitura da app, e diz-se. Com as
      // duas pontas ("0 a 1"), diz-se de onde vêm: há mais de uma maneira de contar, e aqui nenhuma chega a 2.
      : x.type === 'recoveryDays'
      ? l(`A recuperação aumenta para 2 dias locais (de 24 h, a partir das 00:00) duas vezes por mês (ORO.FTL.235(d); dia local, ORO.FTL.105(15)).${cntRange ? ' Há mais de uma maneira de contar um repouso comprido, ou um que passa de um mês para o outro: aqui nenhuma chega a 2.' : ''} A app conta por mês do calendário; a lei diz só "mês". Confirma com a companhia.`, `The recovery rest is increased to 2 local days (24 h from 00:00) twice every month (ORO.FTL.235(d); local day, ORO.FTL.105(15)).${cntRange ? ' There is more than one way to count a long rest, or one that crosses into another month: here none reaches 2.' : ''} The app counts by calendar month; the law only says "month". Confirm with the company.`)
      : l('A recuperação é de 36 h com 2 noites locais, e entre o fim de uma e o início da seguinte não podem passar mais de 168 h (ORO.FTL.235(d)). Confirma com a companhia.', 'The recovery rest is 36 hours including 2 local nights, and no more than 168 hours may pass between the end of one and the start of the next (ORO.FTL.235(d)). Confirm with the company.');
    if (x.uncertain && x.why && x.why !== 'unknown' && x.type !== 'recoveryUnread') recTip += alsoCode;
    // Havendo outro aviso, é ele que se diz — mas o troço que não se consegue conferir não se cala: vai no fim da dica e numa 2.ª linha.
    const alsoUnread = x.type !== 'recoveryUnread' ? issues.find((i) => i.type === 'recoveryUnread') : null;
    if (alsoUnread) recTip += ` ${l('Além disso,', 'Also,')} ${unreadWhat(alsoUnread)}.`;
    // A dica do repouso (quando a havia) não se perde: fica depois da da regra.
    suggestion = [recTip, suggestion].filter(Boolean).join(' ');
    // O porquê: a linha da regra que falhou, com o sinal do mapa B (✕ certa · ! incerta).
    const vNo = x.uncertain ? l('incerto', 'uncertain') : null;
    const row = x.type === 'recoveryUnread' ? unreadRow(x)
      : x.type === 'recovery168' ? { k: l('Recuperação de 36 h (com 2 noites)', '36 h recovery (with 2 nights)'), v: vNo || l(`falta até ${dd}`, `missing by ${dd}`) }
      : x.type === 'recoveryDays' ? { k: l(`Recuperações com 2 dias locais · ${x.month.slice(5, 7)}/${x.month.slice(0, 4)}`, `Recoveries with 2 local days · ${x.month.slice(5, 7)}/${x.month.slice(0, 4)}`), v: vNo || l(`${cntRange ? `${x.countLo} a ${x.countHi}` : x.count} de 2`, `${cntRange ? `${x.countLo} to ${x.countHi}` : x.count} of 2`) }
      : x.type === 'baseChange' ? { k: l('Recuperação antes da base nova (72 h)', 'Recovery before the new base (72 h)'), v: vNo || l('falta', 'missing') }
      : x.type === 'recovery60' ? { k: l(`Recuperação antes de ${dd}`, `Recovery before ${dd}`), v: vNo || l(`${hrs} h de 60`, `${hrs} h of 60`) }
      : { k: l('Noite local antes do matinal', 'Local night before the early start'), v: vNo || l('falta', 'missing') };
    rows = [{ ...row, tone: x.uncertain ? 'warn' : 'bad' }, ...(alsoUnread ? [unreadRow(alsoUnread)] : [])];
  }
  return { status, answer, suggestion, rows };
}

export function buildTodayItems(ctx, lang) {
  const { ftlSnap, dayLog, duties, rosterChanges, ae, crewCategory, crewContract, crewFleet, aeEvents, validities, isPilot, todayISO } = ctx;
  const l = (pt, en) => (lang === 'en' ? en : pt);
  const items = [];

  // 1 · Dentro dos limites? (id interno 'legal')
  // LIMITES DO ACORDO (2026-11-03, D1): num dia na TAP, vale o mais apertado entre o PSV europeu e o do
  // AE (`ctx.aeToday`, calculado no Início pelo motor ae/tapLimits.js). O do AE conta até 30 min depois
  // dos calços: compara-se o equivalente até aos calços.
  let legal = legalStatus(ftlSnap, dayLog, ctx.now || new Date());
  // Noites seguidas com mais de 4 setores (CS FTL.1.205(a)(1)) — calculado no Início pela regra da Simulação (`ctx.nightToday`).
  const nt = ctx.nightToday || null;
  if (nt && legal.status !== 'bad') {
    legal = nt.level === 'bad' ? { ...legal, status: 'bad', kind: 'nightOver', night: nt.it }
      : (legal.status !== 'warn' ? { ...legal, status: 'warn', kind: 'nightUncertain', night: nt.it } : legal);
  }
  const aeT = ctx.aeToday || null;
  if (aeT) {
    const hm = (v) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? +m[1] * 60 + +m[2] : null; };
    const easaMax = legal.psv ? hm(legal.psv.max) : null;
    if (aeT.over && legal.status !== 'bad') legal = { ...legal, status: 'bad', kind: 'aeOver', aeExcess: aeT.excess };
    else if (legal.kind === 'legal' && (easaMax == null || aeT.onBlockMax < easaMax)) {
      legal = { ...legal, psv: { ...(legal.psv || {}), latest: aeT.latest, latestNextDay: aeT.latestNextDay, source: 'AE' } };
    }
  }
  // Um código que a app não conhece no próprio dia (revisão independente, achado 15): o "Sim" não se afirma.
  const unkToday = [...new Set((((ctx.unknown || {})[todayISO]) || []).map((u) => u && u.code).filter(Boolean))];
  if (unkToday.length && legal.status !== 'bad' && legal.status !== 'warn') legal = { ...legal, status: 'warn', kind: 'unknownToday', unkCodes: unkToday };
  {
    let answer, suggestion = null;
    if (legal.kind === 'aeOver') {
      const x = Math.max(0, Math.round(legal.aeExcess || 0));
      answer = l('Não — excede o limite do acordo', 'No — over the agreement limit') + (x ? ` (+${hhmm(x)})` : '');
      suggestion = l('O acordo da TAP conta o serviço de voo até 30 min depois dos calços. Vê o detalhe do serviço e confirma com a companhia.',
        'The TAP agreement counts flight duty to 30 min after on-blocks. See the duty detail and confirm with the company.');
    } else if (legal.kind === 'psvOver') {
      answer = l('Não — PSV excede o máximo', 'No — FDP over the max') + (legal.excess ? ` (+${durText(legal.excess)})` : '');
      suggestion = (legal.psv && legal.psv.extRefused === '2in7')
        ? l('Seria o 3.º prolongamento em 7 dias: o ORO.FTL.205(d)(1) só permite 2. Confirma com a companhia.',
          'It would be the 3rd extension in 7 days: ORO.FTL.205(d)(1) allows only 2. Confirm with the company.')
        : l('Reduzir o serviço ou, se aplicável, recorrer a prolongamento (máx 2 em 7 dias). Confirma sempre com a companhia.',
          'Shorten the duty or, if applicable, use an extension (max 2 in 7 days). Always confirm with the company.');
    } else if (legal.kind === 'psvUncertain') {
      answer = l('Incerto — depende de um dado que falta', 'Uncertain — it depends on a missing fact')
        + (legal.psv && legal.psv.max && legal.psv.maxHi ? ` · PSV ${durText(legal.psv.result)} (${durText(legal.psv.max)}–${durText(legal.psv.maxHi)})` : '');
      suggestion = l(`Para a lei decidir, falta: ${unknownsText(legal.unknowns, 'pt')}. Tem de vir do calendário.`,
        `For the law to decide, missing: ${unknownsText(legal.unknowns, 'en')}. It has to come from the calendar.`);
    } else if (legal.kind === 'nightOver') {
      answer = l(`Não — ${legal.night.sectors} setores em noites seguidas (máx. ${legal.night.limit})`, `No — ${legal.night.sectors} sectors on consecutive nights (max ${legal.night.limit})`);
      suggestion = l('Em serviços noturnos seguidos, no máximo 4 setores por serviço (CS FTL.1.205(a)(1)); seguidos = só repouso entre eles (FAQ EASA 47617). Confirma com a companhia.',
        'On consecutive night duties, at most 4 sectors per duty (CS FTL.1.205(a)(1)); consecutive = only rest between them (EASA FAQ 47617). Confirm with the company.');
    } else if (legal.kind === 'nightUncertain') {
      answer = l(`Incerto — ${legal.night.sectors} setores à noite`, `Uncertain — ${legal.night.sectors} sectors at night`);
      suggestion = legal.night.why === 'unknown'
        ? l(`A escala tem um código que a app não conhece (${legal.night.unkCode}) numa noite ao lado desta: se for um serviço noturno, são noites seguidas e o máximo é 4 setores por serviço (CS FTL.1.205(a)(1)). Quem acrescenta o código é a CrewPact: avisa na Escala.`,
          `The roster has a code the app does not know (${legal.night.unkCode}) on a neighbouring night: if it is a night duty, the nights are consecutive and the maximum is 4 sectors per duty (CS FTL.1.205(a)(1)). CrewPact adds the code: report it in the Roster.`)
        : legal.night.why === 'acclim'
        ? l('Não se sabe a que fuso estás aclimatado (Quadro 1): conforme o fuso, um dos serviços é ou não noturno. Em noites seguidas, no máximo 4 setores (CS FTL.1.205(a)(1)).',
          'Your acclimatisation is unknown (Table 1): depending on the time zone, one of the duties is or is not a night duty. On consecutive nights, at most 4 sectors (CS FTL.1.205(a)(1)).')
        : legal.night.why === 'overlap'
        ? l('Num destes dias a escala tem dois voos ao mesmo tempo, ou o mesmo voo com outras horas, e não se sabe qual vale. Em noites seguidas, no máximo 4 setores (CS FTL.1.205(a)(1)).',
          'On one of these days the roster has two flights at the same time, or the same flight with other times, and it is not known which one stands. On consecutive nights, at most 4 sectors (CS FTL.1.205(a)(1)).')
        : l(`Entre a noite anterior e esta há uma reserva, uma assistência em casa, um serviço sem horas ou um serviço com pouco repouso: pode quebrar a sequência de noites seguidas (máx. 4 setores, CS FTL.1.205(a)(1)).${legal.night.why === 'both' ? ' E não se sabe a que fuso estás aclimatado (Quadro 1).' : ''}`,
        `Between the previous night and this one there is a reserve, a home standby, a duty without times or a duty with little rest: it may break the run of consecutive nights (max 4 sectors, CS FTL.1.205(a)(1)).${legal.night.why === 'both' ? ' And your acclimatisation is unknown (Table 1).' : ''}`);
    } else if (legal.kind === 'standbyOver') {
      answer = l('Não — standby acima de 16 h', 'No — standby over 16 h');
      suggestion = l('O standby fora do aeroporto tem no máximo 16 h (CS FTL.1.225(b)(1)). Confirma com a companhia.',
        'Standby other than airport standby is at most 16 h (CS FTL.1.225(b)(1)). Confirm with the company.');
    } else if (legal.kind === 'limitOver') {
      answer = l('Não — ', 'No — ') + catLabel(legal.cat, lang) + ' ' + l('acima do limite', 'over the limit');
      suggestion = l('Limite cumulativo ultrapassado — não aceites mais serviço nesta janela. Confirma com a companhia.',
        'Cumulative limit exceeded — don\'t accept more in this window. Confirm with the company.');
    } else if (legal.kind === 'unknownToday') {
      // Um código que a app não conhece no próprio dia (revisão independente, achado 15): pode alongar o PSV de hoje e conta para
      // os limites — o mesmo que o cartão do Início e a Escala dizem.
      const cs = legal.unkCodes || [];
      const joinE = (xs, e) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${e} ${xs[xs.length - 1]}`);
      answer = cs.length === 1
        ? l(`Incerto — falta saber o que é o código ${cs[0]} (a app não o conhece)`, `Uncertain — missing what code ${cs[0]} is (the app doesn’t know it)`)
        : l(`Incerto — falta saber o que são os códigos ${joinE(cs, 'e')} (a app não os conhece)`, `Uncertain — missing what codes ${joinE(cs, 'and')} are (the app doesn’t know them)`);
      suggestion = `${codeLimitNote(lang, true)} ${tellCode(lang)}`;
    } else if (legal.kind === 'limitUncertain') {
      // Um período do ORO.FTL.210 que só passa o limite no máximo possível: as duas pontas e de onde vem a dúvida.
      const lim = Math.round((legal.limitMin || 0) / 60), u = legal.unkDays || 0, m = legal.missDays || 0, n = legal.estDays || 0, r = legal.readDays || 0, p = Math.max(0, n - u - m - r + (legal.bothDays || 0)), cs = (legal.unkCodes || []).join(', ');   // `bothDays`: os dias que contam por duas razões
      const what = legal.cat === 'voo' ? l('voo', 'flight') : l('serviço', 'duty');
      const prep = legal.windowId === 'year' ? l('no', 'in the') : l('em', 'in');
      answer = `${l('Incerto', 'Uncertain')} — ${what} ${prep} ${winLbl(legal.windowId, legal.days, lang)} ${l('entre', 'between')} ${hhmm(legal.doneMin)} ${l('e', 'and')} ${hhmm(legal.doneMaxMin)} (${l('máx.', 'max')} ${lim === 1000 ? l('1 000', '1,000') : lim} h)`;
      // Cada dia diz-se pelo que é (2026-12-23): `r` = o tempo em terra lê-se de duas maneiras (não falta nada); só o que sobra (`p`) é que é
      // sem hora de apresentação.
      const moreRead = r && (u || m || p) ? l(` ${r === 1 ? 'Num dia' : `Em ${r} dias`} desse período, o serviço também depende de como se lê o tempo em terra (um intervalo ou um repouso).`,
        ` On ${r === 1 ? '1 day' : `${r} days`} of that period, the duty also depends on how the ground time is read (a break or a rest).`) : '';
      const more = p && (u || m) ? l(' Há também serviços sem hora de apresentação nesse período.', ' That period also has duties without a report time.') : '';
      // Com um código E serviços a que faltam horas, dizem-se os dois: o máximo vem de ambos (2026-12-23).
      const also = u && m
        ? l(` Há também ${m === 1 ? '1 dia' : `${m} dias`} com um serviço a que faltam horas nesse período: ${m === 1 ? 'conta' : 'contam'}, no máximo, até ao serviço seguinte ou 24 h, ou desde as 00:00 (convenção da app). As horas têm de vir do calendário.`,
          ` That period also has ${m === 1 ? '1 day' : `${m} days`} with a duty missing its times: ${m === 1 ? 'it counts' : 'they count'}, at most, until the next duty or 24 h, or from 00:00 (an app convention). The times have to come from the calendar.`) : '';
      suggestion = u
        ? l(`Nesse período há ${u === 1 ? '1 dia' : `${u} dias`} com um código que a app não conhece${cs ? ` (${cs})` : ''}: se for ${legal.cat === 'voo' ? 'um voo' : 'serviço'}, conta para o limite (ORO.FTL.210) — no mínimo nada, no máximo a duração do evento${legal.cat === 'voo' ? '' : ' e as esperas que ele ligar'}. ${legal.looseDays ? 'Sem as duas horas conta, no máximo, o dia inteiro, ou até ao serviço seguinte ou 24 h depois da hora que tem: é uma convenção da app — a lei não dá um teto ao período de serviço. ' : ''}Quem acrescenta o código é a CrewPact: avisa na Escala.`,
          `That period has ${u === 1 ? '1 day' : `${u} days`} with a code the app does not know${cs ? ` (${cs})` : ''}: if it is ${legal.cat === 'voo' ? 'a flight' : 'duty'}, it counts towards the limit (ORO.FTL.210) — at least nothing, at most the length of the event${legal.cat === 'voo' ? '' : ' and the waits it joins'}. ${legal.looseDays ? 'Without both times it counts, at most, the whole day, or until the next duty or 24 h after the time it has: this is an app convention — the law sets no ceiling on a duty period. ' : ''}CrewPact adds the code: report it in the Roster.`) + also + more + moreRead
        : m
          ? l(`Nesse período há ${m === 1 ? '1 dia' : `${m} dias`} com um serviço a que faltam horas. O que a escala não diz conta, no máximo, até ao serviço seguinte ou 24 h depois de começar (sem fim), ou desde as 00:00 do dia (sem início): é uma convenção da app — a lei não dá um teto ao período de serviço (ORO.FTL.210). As horas têm de vir do calendário.`,
            `That period has ${m === 1 ? '1 day' : `${m} days`} with a duty missing its times. What the roster does not say counts, at most, until the next duty or 24 h after it starts (no end), or from 00:00 that day (no start): this is an app convention — the law sets no ceiling on a duty period (ORO.FTL.210). The times have to come from the calendar.`) + more + moreRead
          : (legal.readDays && legal.readDays >= n)
            ? l('Depende de como se lê o tempo em terra entre dois serviços do mesmo dia (um intervalo ou um repouso): o serviço que conta para o limite muda (ORO.FTL.210). Confirma com a companhia.', 'It depends on how the ground time between two duties on the same day is read (a break or a rest): the duty that counts towards the limit changes (ORO.FTL.210). Confirm with the company.')
            : l(`Nesse período há ${p === 1 ? '1 serviço' : `${p} serviços`} sem hora de apresentação: o serviço deles conta, pelo menos, desde os calços — pode ser mais (ORO.FTL.210). A hora tem de vir do calendário.`, `That period has ${p === 1 ? '1 duty' : `${p} duties`} without a report time: their duty counts at least from off-blocks — it may be more (ORO.FTL.210). The time has to come from the calendar.`) + moreRead;
    } else if (legal.kind === 'noData') {
      answer = l('Sem dados suficientes hoje', 'Not enough data today');
    } else {
      // A hora-limite de calços primeiro (é como o tripulante pensa: "tenho até às 19:00").
      const lat = legal.psv && legal.psv.latest
        ? ` · ${l('calços até às', 'on-blocks by')} ${legal.psv.latest}${legal.psv.latestNextDay ? ` (+1)` : ''}${legal.psv.source === 'AE' ? l(' (acordo)', ' (agreement)') : ''}` : '';
      answer = l('Sim, dentro dos limites', 'Yes, within limits') + (lat || (legal.psv && legal.psv.result ? ` · PSV ${durText(legal.psv.result)} ${l('de', 'of')} ${durText(legal.psv.max)}` : ''))
        + (legal.psv && legal.psv.extended ? l(' · com prolongamento (ORO.FTL.205(d))', ' · with extension (ORO.FTL.205(d))') : '');
      if (legal.psv && legal.psv.extended) suggestion = l('Prolongamento planeado: o repouso a seguir sobe 2 h (ou 4 h, se o de antes não teve as 2 h a mais).', 'Planned extension: the next rest goes up by 2 h (or 4 h, if the one before did not have the extra 2 h).');
    }
    // Nunca "legal/ilegal": a app estima, nunca declara legalidade (termos §3; o esquema da companhia prevalece).
    items.push({ id: 'legal', q: l('Dentro dos limites?', 'Within limits?'), status: legal.status, answer, suggestion, raw: legal });
  }

  // 2 · Quanto me falta para o limite?
  const head = headroomStatus(dayLog, ctx.now || new Date());
  {
    const q = l('Quanto me falta para o limite?', 'How much until my limit?');
    let answer, suggestion = null;
    if (head.kind === 'noData') {
      answer = l('Sem dados de limites ainda', 'No limit data yet');
    } else if (head.status === 'bad') {
      answer = `${catLabel(head.cat, lang)} · ${winLbl(head.windowId, head.days, lang)} ${l('ultrapassado', 'exceeded')}`;
      suggestion = l('Limite cumulativo ultrapassado — não aceites mais serviço nesta janela. Confirma com a companhia.',
        'Cumulative limit exceeded — don\'t accept more in this window. Confirm with the company.');
    } else {
      // Minutos inteiros, nunca arredondados para cima (A-172): "faltam 0:30", não "faltam 1 h".
      answer = `${catLabel(head.cat, lang)} · ${winLbl(head.windowId, head.days, lang)}: ${l('faltam', 'left')} ${hhmm(head.headroomMin)} ${l('de', 'of')} ${Math.round(head.limit)} h`;
      if (head.uncertain) {
        // (Revisão independente, achado 9.) O máximo possível passa o limite: a folga é o que falta pelo MÍNIMO — diz-se.
        const uw = `${head.uncCat === 'voo' ? l('voo', 'flight') : l('serviço', 'duty')} ${head.uncWindowId === 'year' ? l('no', 'in the') : l('em', 'in')} ${winLbl(head.uncWindowId, head.uncDays, lang)}`;
        answer += ` · ${l('incerto', 'uncertain')}`;
        // Tudo o que faz o máximo, não só o código (2026-12-23) — pelas mesmas razões do "Dentro dos limites?".
        const hu = (head.unkCodes || []).length, hMiss = head.missDays || 0, hr = head.readDays || 0, hp = (head.estDays || 0) - (head.unkDays || 0) - hMiss - hr + (head.bothDays || 0);
        const others = [hMiss ? l('um serviço a que faltam horas', 'a duty missing its times') : null,
          hr ? l('um tempo em terra que se lê de duas maneiras', 'ground time that can be read two ways') : null,
          hp > 0 || (!hu && !hMiss && !hr) ? l('um serviço sem hora de apresentação', 'a duty without a report time') : null].filter(Boolean);
        const joinO = others.length > 1 ? `${others.slice(0, -1).join(', ')} ${l('e', 'and')} ${others[others.length - 1]}` : others[0] || '';
        const code = hu ? l(`o código ${head.unkCodes.join(', ')}, que a app não conhece`, `code ${head.unkCodes.join(', ')}, which the app does not know`) : '';
        const unsaid = code ? (others.length ? `${code}, ${others.length === 1 ? `${l('e', 'and')} ` : ''}${joinO}` : code) : joinO;
        // (Revisão independente, 2026-12-24.) A convenção diz-se também aqui, como no "Dentro dos limites?".
        const conv = head.looseDays ? l(' Sem as duas horas, o código conta, no máximo, o dia inteiro, ou até ao serviço seguinte ou 24 h depois da hora que tem: é uma convenção da app.', ' Without both times, the code counts, at most, the whole day, or until the next duty or 24 h after the time it has: this is an app convention.') : '';
        suggestion = l(`A folga conta só o que é certo. Há tempo que a escala não diz (${unsaid}): com ele, o ${uw} pode chegar a ${hhmm(head.doneMaxMin)}, acima do limite (ORO.FTL.210).${conv}`,
          `The margin counts only what is certain. The roster leaves some time unsaid (${unsaid}): with it, ${uw} may reach ${hhmm(head.doneMaxMin)}, over the limit (ORO.FTL.210).${conv}`);
      } else if (head.status === 'warn') {
        suggestion = l(`Estás a ${Math.round(head.ratio * 100)}% — um serviço longo nesta janela pode ultrapassar o limite.`,
          `You're at ${Math.round(head.ratio * 100)}% — a long duty in this window may exceed the limit.`);
      }
    }
    items.push({ id: 'headroom', q, status: head.status, answer, suggestion, raw: head });
  }

  // 3 · Quando trabalho?
  const next = nextDutyStatus(duties, todayISO);
  {
    const q = l('Quando trabalho?', 'When do I work?');
    let answer;
    if (next.none) {
      answer = l('Sem serviço próximo na escala', 'No upcoming duty in roster');
    } else {
      const label = next.route ? next.route : (next.kind && next.kind !== 'flight' ? t('duties.kind.' + next.kind, lang) : l('Voo', 'Flight'));
      answer = `${dateLbl(next.iso, todayISO, lang)}${next.report ? ` · ${next.report}` : ''} · ${label}`;
    }
    items.push({ id: 'next', q, status: 'neutral', answer, suggestion: null, raw: next });
  }

  // 3b · Tenho descanso? (a resposta: restItem, em cima)
  const rest = restStatus(duties, todayISO, ctx.now || new Date(), { postFlightMin: ctx.postFlightMin || 0, isPilot, baseAt: ctx.baseAt || null, unknown: ctx.unknown || null });
  {
    const rec = recoveryStatus(duties, todayISO, { postFlightMin: ctx.postFlightMin || 0, baseAt: ctx.baseAt || null, disruptiveType: ctx.disruptiveType || null, unknown: ctx.unknown || null });
    const r = restItem(rest, rec, lang);
    items.push({ id: 'rest', q: l('Tenho descanso?', 'Do I have rest?'), status: r.status, answer: r.answer, suggestion: r.suggestion, ...(r.rows ? { rows: r.rows } : {}), raw: { ...rest, recovery: rec } });
  }

  // 4 · Mudou a escala?
  const roster = rosterStatus(rosterChanges);
  {
    const q = l('Mudou a escala?', 'Did my roster change?');
    let answer, suggestion = null;
    if (roster.kind === 'none') {
      answer = l('Sem alterações na escala', 'No roster changes');
    } else {
      const c = roster.counts;
      const ch = (c.changed || 0) + (c.conflict || 0);
      answer = [
        ch ? `${ch} ${l('alterada(s)', 'changed')}` : null,
        c.added ? `${c.added} ${l('nova(s)', 'new')}` : null,
        c.removed ? `${c.removed} ${l('cancelada(s)', 'cancelled')}` : null,
      ].filter(Boolean).join(' · ');
      suggestion = l('Há alterações por rever na tua escala.', 'There are changes to review in your roster.');
    }
    items.push({ id: 'roster', q, status: roster.status, answer, suggestion, raw: roster });
  }

  // 5 · Quanto recebo? (só AE)
  const pay = payStatus({ duties, ae, crewCategory, crewContract, crewFleet, aeEvents, serviceStart: ctx.serviceStart, startExact: !!ctx.serviceStartExact, largada: ctx.largada, crewHistory: ctx.crewHistory, lifestyle: ctx.lifestyle, baseAt: ctx.baseAt || null, unknown: ctx.unknown || null, postFlightMin: ctx.postFlightMin || 0 });
  if (pay) {
    items.push({
      id: 'pay',
      q: l('Quanto recebo?', 'How much do I earn?'),
      status: 'neutral',
      answer: `${fmtEur0(pay.total, lang)} · ${l('este mês (estimativa)', 'this month (estimate)')}`,
      suggestion: pay.baseRange
        ? (pay.baseRange.reason === 'tapKpi'
          ? l(`Incerto: a base deste mês vai de ${fmtEur0(pay.baseRange.min, lang)} a ${fmtEur0(pay.baseRange.max, lang)} — os 2 % adicionais de 2026 dependem do resultado da TAP em 2025 e do novo regulamento de tripulações (RRRGS Cl. 3.ª)`, `Uncertain: this month's base is ${fmtEur0(pay.baseRange.min, lang)} to ${fmtEur0(pay.baseRange.max, lang)} — the extra 2% for 2026 depends on TAP's 2025 result and the new crew composition rules (RRRGS Cl. 3)`)
          : pay.baseRange.reason === 'tapSick'
          ? l(`Incerto: a base deste mês vai de ${fmtEur0(pay.baseRange.min, lang)} a ${fmtEur0(pay.baseRange.max, lang)} — nos dias de baixa a TAP paga o líquido (dias 1 a 3) ou completa o subsídio da Segurança Social até ao líquido, e a app não calcula líquidos${(pay.baseRange.reasons || []).length > 1 ? '; e há outra dúvida na base (a atualização do vencimento ou o dia em que entraste)' : ''}`, `Uncertain: this month's base is ${fmtEur0(pay.baseRange.min, lang)} to ${fmtEur0(pay.baseRange.max, lang)} — on sick days TAP pays the net amount (days 1 to 3) or tops up the social-security benefit to it, and the app does not compute net pay${(pay.baseRange.reasons || []).length > 1 ? '; and the base has another doubt (the pay update or the day you joined)' : ''}`)
          : pay.baseRange.reason === 'admission'
          ? l(`Incerto: a base deste mês vai de ${fmtEur0(pay.baseRange.min, lang)} a ${fmtEur0(pay.baseRange.max, lang)} — é o mês em que entraste e falta o dia (paga-se a base ÷ 30 por dia desde a entrada)`, `Uncertain: this month's base is ${fmtEur0(pay.baseRange.min, lang)} to ${fmtEur0(pay.baseRange.max, lang)} — it is the month you joined and the day is missing (base ÷ 30 per day since joining)`)
          : pay.baseRange.reason === 'tapRaise'
          ? l(`Incerto: a base deste mês vai de ${fmtEur0(pay.baseRange.min, lang)} a ${fmtEur0(pay.baseRange.max, lang)} — a atualização do vencimento base não está publicada no BTE`, `Uncertain: this month's base is ${fmtEur0(pay.baseRange.min, lang)} to ${fmtEur0(pay.baseRange.max, lang)} — the base pay update is not published in the BTE`)
          : l(`Incerto: a base deste mês vai de ${fmtEur0(pay.baseRange.min, lang)} a ${fmtEur0(pay.baseRange.max, lang)} — faltam as datas de atividade do teu contrato`, `Uncertain: this month's base is ${fmtEur0(pay.baseRange.min, lang)} to ${fmtEur0(pay.baseRange.max, lang)} — your contract's activity dates are missing`))
        : pay.expired ? l('Valores de referência · AE até jan-2026', 'Reference values · agreement to Jan-2026') : null,
      raw: pay,
    });
  }

  // 6 · Validades & Documentos (premium) — só o que EXPIRA alarma; referências (licença/CCA) ficam de fora.
  const vsum = validitySummary(validities);   // hoje (dias de calendário); sem referências nem o inglês de nível 6
  if (vsum) {
    const { worst, withSt, missing } = vsum;
    const status = worst.st.band === 'expired' ? 'bad' : worst.st.band === 'expiring' || missing ? 'warn' : 'ok';
    let answer, suggestion = null;
    if (worst.st.band === 'expired') {
      answer = `${validityLabel(worst.type, isPilot, lang, worst.program || null)} ${l('expirado', 'expired')}`;
      suggestion = l('Renova com urgência — podes ficar em terra.', 'Renew urgently — you may be grounded.');
    } else if (worst.st.band === 'expiring') {
      answer = `${validityLabel(worst.type, isPilot, lang, worst.program || null)} ${l('expira em', 'expires in')} ${worst.st.days} d`;
      suggestion = l('Renova antes de expirar.', 'Renew before it expires.');
    } else {
      // A-285: a app só sabe o que foi registado — nunca "Tudo válido"; e nunca "válido" se faltar a data a algum.
      answer = missing ? (missing === 1 ? l('Falta 1 data de validade', '1 expiry date missing') : l(`Faltam ${missing} datas de validade`, `${missing} expiry dates missing`)) : l('O que registaste está válido', 'What you registered is current');
      if (missing) suggestion = l('Escreve a data do documento ou do eCrew.', 'Enter the date from the document or eCrew.');
    }
    items.push({ id: 'validades', q: l('Validades em dia?', 'Documents current?'), status, answer, suggestion, raw: { items: sortValidities(withSt), isPilot, worst: worst.st } });
  }

  // topic (rótulo curto) + short (valor curto) p/ os CHIPS do Início — reusa o `it.raw` já
  // calculado; a resposta/sugestão longas mantêm-se em `answer`/`suggestion` (alerta/detalhe).
  const chipOf = (it) => {
    const r = it.raw || {};
    switch (it.id) {
      case 'legal':     return r.psv && r.psv.latest && r.kind === 'legal'
        ? { topic: l('Calços até', 'On-blocks by'), short: `${r.psv.latest}${r.psv.latestNextDay ? '+1' : ''}` }
        : { topic: l('Limites', 'Limits'), short: r.kind === 'psvOver' ? (r.excess ? `+${durText(r.excess)}` : l('Excede', 'Over')) : (r.kind === 'limitOver' || r.kind === 'standbyOver' || r.kind === 'nightOver') ? l('Excede', 'Over') : (r.kind === 'psvUncertain' || r.kind === 'nightUncertain' || r.kind === 'limitUncertain' || r.kind === 'unknownToday') ? l('Incerto', 'Uncertain') : r.kind === 'noData' ? '—' : l('Dentro', 'Within') };
      case 'headroom':  return { topic: l('Margem', 'Margin'), short: r.kind === 'noData' ? '—' : it.status === 'bad' ? l('Excede', 'Over') : r.uncertain ? l('Incerto', 'Uncertain') : (r.headroomMin >= 60 ? durHM(Math.floor(r.headroomMin / 60) * 60) : hhmm(r.headroomMin)) };
      case 'next':      return { topic: l('Próximo', 'Next'), short: r.none ? '—' : dateLbl(r.iso, todayISO, lang) };
      case 'rest':      return { topic: l('Descanso', 'Rest'), short: it.status === 'neutral' ? '—' : hhmm(r.actualMin) };
      case 'roster':    return { topic: l('Escala', 'Roster'), short: r.kind === 'none' ? l('Em dia', 'Up to date') : `${r.counts ? r.counts.total : 0} ${l('mud.', 'chg')}` };
      case 'pay':       return { topic: l('Salário', 'Pay'), short: fmtEur0(r.total, lang) };
      case 'validades': return { topic: l('Validades', 'Docs'), short: it.status === 'bad' ? l('Expirado', 'Expired') : it.status === 'warn' ? `${r.worst ? r.worst.days : ''} d` : l('Em dia', 'Up to date') };   // palavra de estado concreta (à "On Time" do Flighty), não "OK"
      default:          return { topic: it.q, short: '' };
    }
  };
  // Ordenar por severidade (o que exige ação ao topo): bad → warn → info → ok → neutral.
  // Estável: dentro do mesmo nível mantém a ordem-tópico de construção.
  const RANK = { bad: 0, warn: 1, info: 2, ok: 3, neutral: 4 };
  return items
    .map((it, i) => [it, i])
    .sort((a, b) => ((RANK[a[0].status] ?? 9) - (RANK[b[0].status] ?? 9)) || (a[1] - b[1]))
    .map((x) => ({ ...x[0], ...chipOf(x[0]) }));
}
