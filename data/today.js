// "Hoje" — respostas DETERMINÍSTICAS às perguntas que um tripulante quer ao entrar.
// Compõe os motores (ftl/ae) e devolve dados ESTRUTURADOS (status + números + a
// DECOMPOSIÇÃO do cálculo), SEM texto de UI nem idioma — a HojeScreen/HojeDetail é que
// formata. Sem LLM: tudo sai dos motores golden-tested, por isso as sugestões e o
// "como cheguei aqui" são factuais (a regra que deteta a condição é a que faz a conta).
import { computeDutyTime, computeFlightTime, restAfterDuty, dutyClock, computeTimeZoneRest, localNightsIn, nthLocalNightEnd, isFdpDuty, endsAwayReliable, lastAirportOf, SHORTEST_REST_MIN, REDUCED_REST_BASE_MIN, REDUCED_REST_AWAY_MIN } from '../ftl';
import { SPLIT_MIN_BREAK_H } from '../ftl/rules/fdpRules';
import { standbySeries, standbyReading, seriesEntry, standbyTypeOf, SB_MAX_OTHER_MIN } from '../ftl/standbySeries';
import { monthlyAe, aeMonthTotal } from './perdiem';
import { eventCounts } from './aeEvents';
import { placeGaps, apsOfSvc } from './placeGap';
import { svcTieKey, cmpTie } from '../ftl/utils/tie';
import { clockSteps, shiftAt, shiftsOver } from '../ftl/utils/placeClock';
import { unknownMaybe, unknownInside, incompleteSpans, unknownByDay, unknownReadings, withReading } from '../ftl/unknownCodes';
import { recoveryIssues } from './recoveryReadings';

const hasFtlData = (dayLog) =>
  Object.values(dayLog || {}).some((d) => (d?.voo > 0) || (d?.servico > 0) || (d?.vooMin > 0) || (d?.servicoMin > 0));

const worstByRatio = (windows) =>
  windows.reduce((a, b) => (b.ratio > a.ratio ? b : a), { ratio: -1 });

// "Dentro dos limites?" — excede se o PSV de hoje passa o máximo OU se alguma janela cumulativa
// está acima do limite. Devolve também psv (com a hora-limite de calços) + as janelas (p/ o detalhe).
// A app estima, nunca declara legalidade (termos §3): o id 'legal' é interno, as palavras não.
export function legalStatus(ftlSnap = {}, dayLog = {}, ref = new Date()) {
  const windows = [...computeDutyTime(dayLog, ref), ...computeFlightTime(dayLog, ref)];
  const psv = ftlSnap?.psv || null;
  const psvData = psv ? { result: psv.result, max: psv.max, maxHi: psv.maxHi || null, extended: !!psv.extended && !psv.over, extRefused: psv.extRefused || null, over: !!psv.over, excess: psv.excess ?? null, latest: psv.latest || null, latestNextDay: !!psv.latestNextDay } : null;
  if (psv && psv.over) return { id: 'legal', status: 'bad', kind: 'psvOver', excess: psv.excess ?? null, psv: psvData, windows };
  // Standby fora do aeroporto acima de 16 h (CS FTL.1.225(b)(1)) — não é PSV, mas tem limite próprio.
  if (psv && psv.sbOver) return { id: 'legal', status: 'bad', kind: 'standbyOver', psv: psvData, windows };
  // O que excede DE CERTEZA vem antes do incerto (2026-11-11, 2.ª revisão independente): um PSV incerto escondia um limite do
  // ORO.FTL.210 já passado.
  const overWin = windows.find((w) => w.over);
  if (overWin) return { id: 'legal', status: 'bad', kind: 'limitOver', cat: overWin.key, windowId: overWin.id, days: overWin.days, psv: psvData, windows };
  // "A lei é que manda": falta um facto de que a lei precisa e o PSV fica entre o garantido e o possível → incerto.
  if (psv && psv.uncertain) return { id: 'legal', status: 'warn', kind: 'psvUncertain', unknowns: psv.unknowns || [], psv: psvData, windows };
  // Um período do ORO.FTL.210 que só passa o limite no MÁXIMO possível (serviços sem apresentação; códigos que a app não
  // conhece — camada 2, sessão Fable 5.2): nem "dentro" nem "excede" → incerto, com as duas pontas.
  const uncWin = windows.find((w) => w.uncertain);
  if (uncWin) return { id: 'legal', status: 'warn', kind: 'limitUncertain', cat: uncWin.key, windowId: uncWin.id, days: uncWin.days, doneMin: uncWin.doneMin, doneMaxMin: uncWin.doneMaxMin, limitMin: uncWin.limitMin, estDays: uncWin.estDays || 0, readDays: uncWin.readDays || 0, unkDays: uncWin.unkDays || 0, unkCodes: uncWin.unkCodes || [], missDays: uncWin.missDays || 0, looseDays: uncWin.looseDays || 0, bothDays: uncWin.bothDays || 0, psv: psvData, windows };
  if (!hasFtlData(dayLog) && !psv) return { id: 'legal', status: 'neutral', kind: 'noData', psv: psvData, windows };
  return { id: 'legal', status: 'ok', kind: 'legal', psv: psvData, windows };
}

// "Quanto me falta para o limite?" — pior janela por rácio + todas as janelas com a
// folga (limite − feito) calculada, para o detalhe mostrar a tabela completa.
export function headroomStatus(dayLog = {}, ref = new Date()) {
  // Em minutos inteiros (auditoria A-172): a folga nunca se arredonda para cima; "ultrapassado" = acima do limite.
  const windows = [...computeDutyTime(dayLog, ref), ...computeFlightTime(dayLog, ref)]
    .map((w) => ({ ...w, headroom: w.headroomMin / 60 }));
  if (!hasFtlData(dayLog)) return { id: 'headroom', status: 'neutral', kind: 'noData', windows };
  const w = worstByRatio(windows);
  // (Revisão independente, achado 9.) Um período que só passa o limite no máximo possível: a folga é incerta — diz-se.
  const u = w.uncertain ? w : windows.find((x) => x.uncertain) || null;
  const status = w.over ? 'bad' : (u || w.ratio >= 0.85) ? 'warn' : 'ok';
  return {
    id: 'headroom', status, ...(u && !w.over ? { uncertain: true, uncWindowId: u.id, uncDays: u.days, uncCat: u.key, doneMaxMin: u.doneMaxMin, uncLimitMin: u.limitMin, unkCodes: u.unkCodes || [], unkDays: u.unkDays || 0, missDays: u.missDays || 0, readDays: u.readDays || 0, estDays: u.estDays || 0, looseDays: u.looseDays || 0, bothDays: u.bothDays || 0 } : {}), cat: w.key, windowId: w.id, days: w.days,
    done: w.done, doneMin: w.doneMin, limit: w.limit, headroom: w.headroomMin / 60, headroomMin: w.headroomMin, overMin: w.overMin, ratio: w.ratio, windows,
  };
}

// "Quando trabalho?" — próximo serviço do store `duties` (>= hoje, não apagado).
export function nextDutyStatus(duties = {}, todayISO, _now = Date.now()) {
  let best = null;
  for (const iso in duties) {
    const d = duties[iso];
    if (!d || d.deleted || iso < todayISO) continue;
    if (!best || iso < best.iso) best = { iso, d };
  }
  if (!best) return { id: 'next', status: 'neutral', none: true };
  const { iso, d } = best;
  return {
    id: 'next', status: 'neutral', iso, report: d.report_time || null, blockOff: d.block_off || null, blockOn: d.block_on || null,
    route: d.route || null, kind: d.kind || 'flight', sectors: d.sectors || null, nightStop: !!d.nightStop,
  };
}

// "Tenho descanso?" — repouso entre o FIM do serviço anterior e o REPORT do próximo, vs o mínimo. Consultivo.
// A regra é a do motor (restAfterDuty, auditoria A-144/A-160): o fim é o sign-off (ou calços + pós-voo, só voo); o
// anterior é o ÚLTIMO serviço a acabar (primária + `extra`); o mínimo é o serviço ou 12 h (base) / 10 h (fora, pela
// localização real), 14 h depois de repouso a bordo ou de fuso ≥ 4 h, e +2 h / +4 h depois de um PSV prolongado.
// As durações contam-se em instantes (Date), não em relógios — a hora de verão não engana (A-171).
// `ctx` = { postFlightMin, isPilot, base, baseAt(iso) }. status: 'ok' | 'bad' | 'neutral' (sem dados para calcular).
// Os serviços da escala com início e fim em INSTANTES (Date), e o mínimo depois de cada um (restAfterDuty). A reserva
// não é serviço para o 235 (CS FTL.1.230(b)).
// (2026-11-12, verificação.) `call` = a leitura em que um voo logo a seguir a uma assistência em casa foi atribuído DURANTE ela
// (ver `restServices`, mais abaixo): os dois ficam no mesmo bloco, em qualquer dia.
// O menor intervalo em terra a que a lei dá efeito: "a minimum duration of 3 consecutive hours" (CS FTL.1.220(a)). Ver BLOCOS, "menos de 3 h depois".
const GROUND_BREAK_MIN = SPLIT_MIN_BREAK_H * 60;
const buildLine = (duties = {}, ctx = {}, call = false) => {
  const { postFlightMin = 0, isPilot = false, base = null, baseAt = null, from = null, to = null } = ctx || {};
  const baseOf = (iso) => (typeof baseAt === 'function' ? baseAt(iso) : base);
  const at = (iso, hm, addDays = 0) => { const [h, m] = String(hm).split(':').map(Number); const x = new Date(iso + 'T00:00:00'); x.setDate(x.getDate() + addDays); x.setHours(h || 0, m || 0, 0, 0); return x; };
  const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const svcs = [];
  // A RESERVA não é serviço para o 235, mas também não é repouso ("libertado de todas as tarefas, incluindo os serviços de
  // assistência e reserva", ORO.FTL.105(21)): guarda-se à parte, para um intervalo com reserva não passar por recuperação.
  const reserves = [];
  const days = [];
  for (const iso in duties) {
    const d = duties[iso]; if (!d || d.deleted) continue;
    if ((from && iso < from) || (to && iso > to)) continue;   // janela opcional (a Simulação só precisa dos dias à volta)
    days.push({ iso, list: [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean) });
  }
  // AS SÉRIES DE ASSISTÊNCIA (ftl/standbySeries.js, a regra única — 2026-11-12): as entradas do mesmo tipo contíguas ou
  // sobrepostas, de qualquer dia (uma assistência partida à meia-noite, duplicada, uma dentro da outra), entram na linha como
  // UMA entrada: no dia em que a série começa, do início ao maior fim — o mesmo que a entrada única. `members` = as entradas
  // da escala que a compõem (para quem procura um serviço ou um dia).
  const merged = new Map();   // entrada da escala → a série (só as séries com mais de uma entrada)
  for (const S of standbySeries(days)) if (S.endMs != null && S.members.length > 1) for (const m of S.members) merged.set(m.s, S);
  const push = (iso, s, extra = {}) => {
    const start = at(iso, s.report_time);
    const ra = restAfterDuty(s, { postFlightMin, isPilot, base: baseOf(iso), date: iso, inBase: ctx && ctx.inBase === false ? false : true });
    let end = null;
    if (ra) { end = at(iso, hm(ra.endMin)); if (+end <= +start) end = at(iso, hm(ra.endMin), 1); }
    svcs.push({ iso, s, start, end, ra, fdp: isFdpDuty(s), ...extra });
  };
  for (const { iso, list } of days) {
    for (const s of list) {
      if (s && s.kind === 'reserve') {
        const rs = s.report_time ? at(iso, s.report_time) : null, endHm = s.signOff || s.block_on || null;
        let re = (rs && endHm) ? at(iso, endHm) : null;
        if (re && +re <= +rs) re = at(iso, endHm, 1);
        reserves.push({ iso, start: rs, end: re });
      }
      if (!s || !s.report_time || s.kind === 'reserve') continue;
      const S = merged.get(s);
      if (!S) { push(iso, s); continue; }
      if (S.members[0].s !== s) continue;   // a série entra uma vez, com a 1.ª entrada
      push(S.startIso, seriesEntry(S), { members: S.members.map((m) => ({ iso: m.iso, s: m.s })) });
      svcs[svcs.length - 1].end = new Date(S.endMs);
    }
  }
  // Por ordem cronológica: o rotationNights anda para trás e para a frente pelo índice (antes ficava pela ordem das chaves
  // do mapa, que é a ordem em que os dias foram guardados).
  svcs.sort((a, b) => +a.start - +b.start);
  // DOIS SERVIÇOS A COMEÇAR À MESMA HORA (2026-12-26; golden "dentro: formação … e voo com a mesma apresentação"): primeiro o que acaba
  // mais tarde. Quem pergunta pelo serviço anterior (`before`) fica com o 1.º de dois inícios iguais, e o repouso a seguir conta do fim do
  // período de serviço — o do que acaba mais tarde (ver "O FIM DO PERÍODO DE SERVIÇO", mais abaixo). Antes mandava a ordem em que vinham
  // na escala. (As ASSISTÊNCIAS ficavam onde estavam; desde "A ORDEM NA ESCALA", abaixo, vão para a frente do empate.)
  // (2.ª revisão independente, A5; golden "empate: voo sem hora de fim…".) Um serviço SEM hora de fim conta como o que acaba mais tarde
  // — não se sabe quando acabou: fica primeiro, e quem pergunta pelo anterior recebe "falta a hora de fim" ('noPrevEnd'), pela ordem
  // que vier na escala. Contava como o que acaba mais cedo, e o repouso media-se pelo outro: "Sim" sem se saber quando o voo acabou.
  for (let i = 0; i < svcs.length;) {
    let j = i + 1; while (j < svcs.length && +svcs[j].start === +svcs[i].start) j++;
    if (j - i > 1) {
      // A ORDEM NA ESCALA (2026-12-26; golden "ordem: …"). Uma ASSISTÊNCIA e outro serviço a começar à mesma hora: a assistência fica
      // PRIMEIRO, e o outro serviço é o que "começa durante ela" — a chamada (CS FTL.1.225(b)(5): "standby ceases when the crew member
      // reports at the designated reporting point"; no aeroporto, (a)(2): o PSV atribuído "starts during airport standby"), como o que
      // se apresenta um minuto depois. Antes as assistências ficavam onde vinham escritas: com a de casa das 12:30 às 21:15 antes de
      // um escritório das 12:30 às 17:15 o par dizia "Não, 10 h" e a folha do escritório "Sim, 14 h"; pela outra ordem, ao contrário.
      // Entre assistências, e entre os outros, primeiro a que acaba mais tarde (o desempate de cima).
      const endOr = (x) => (x.end ? +x.end : 8.64e15), sbFirst = (x) => (isHomeSb(x) || isAirportSb(x) ? 0 : 1);
      // (… e, com as mesmas horas, pelo que os serviços são — ftl/utils/tie.js —, nunca pela posição em que vêm escritos: revisão
      // independente, 2026-12-26.)
      const grp = svcs.slice(i, j).sort((a, b) => sbFirst(a) - sbFirst(b) || endOr(b) - endOr(a) || cmpTie(svcTieKey(a.s), svcTieKey(b.s)));
      for (let k = i; k < j; k++) svcs[k] = grp[k - i];
    }
    i = j;
  }
  // UM SERVIÇO EM TERRA INTEIRO DENTRO DE OUTRO SERVIÇO (2026-12-26, revisão independente das correções "sem códigos"; golden ftl-golden
  // "dentro: …"). O período de serviço só acaba quando o tripulante fica "free of all duties, including post-flight duty"
  // (ORO.FTL.105(11)): um escritório, uma formação ou uma assistência sem rota que começa e acaba DENTRO de outro serviço não o encurta,
  // não o divide e não leva o tripulante a lado nenhum — a escala dá o mesmo que sem ele. Sai da linha e fica como membro do serviço
  // que o contém (quem procura esse serviço ou o dia dele encontra-o lá), como as entradas de uma série de assistências (acima).
  // Antes ficava na linha, e o repouso a seguir contava do fim do último serviço a COMEÇAR: um voo das 09:00 às 19:00 com um escritório
  // das 12:15 às 17:15 "acabava" às 17:15, e o voo seguinte podia ter "Sim" com o repouso curto.
  //   · Não dentro de uma ASSISTÊNCIA EM CASA: aí a apresentação acaba a assistência (CS FTL.1.225(b)(5)) e é o serviço que conta.
  //   · Nem um PSV (a assistência no aeroporto sem alojamento) dentro de um serviço que não o é: perdia-se o "antes de um PSV" do 235.
  //   · Dois serviços em terra com as mesmas horas: fica o primeiro.
  //   · (2.ª revisão independente, A1; golden "aeroporto: formação depois do voo chamado…".) Dentro de uma ASSISTÊNCIA NO AEROPORTO só
  //     até ao voo atribuído durante ela (`sbCut`): "if an assigned FDP starts during airport standby" (CS FTL.1.225(a)(2)) o repouso
  //     mede-se da apresentação na assistência ao fim do voo (EASA, FAQ 47630) — a assistência acaba quando o voo se apresenta, e o
  //     que vem depois já não está "dentro" dela. Uma formação depois do voo chamado ficava "dentro" da assistência, que não segura o
  //     fim (abaixo), e perdia-se: "Sim" com o repouso curto. Sem voo atribuído a assistência vai até ao fim do período notificado
  //     (ORO.FTL.225(b)) e conta toda (225(c)).
  for (const t of svcs) {
    if (!isAirportSb(t) || !t.end) continue;
    let c = +t.end;
    for (const x of svcs) if (x !== t && x.fdp && !isAirportSb(x) && +x.start >= +t.start && +x.start < c) c = +x.start;
    t.sbCut = c;
  }
  {
    const ground = (x) => isGroundSvc(x.s) && !lastAirportOf(x.s);
    const endIn = (t) => (t.sbCut != null ? t.sbCut : +t.end);   // até quando um serviço em terra pode estar "dentro" de `t`
    const gone = new Set();
    let top = null, topFdp = null;   // o serviço (que não é assistência em casa) que acaba mais tarde até aqui; e o PSV que acaba mais tarde
    for (let i = 0; i < svcs.length; i++) {
      const v = svcs[i];
      let c = null;
      if (v.end && ground(v)) {
        const t = v.fdp ? topFdp : top;
        if (t && +v.end <= endIn(t)) c = t;
        // … ou um serviço que começa à MESMA hora e vem depois na linha: acaba mais tarde, ou tem as mesmas horas e não é um serviço em terra
        for (let k = i + 1; !c && k < svcs.length && +svcs[k].start === +v.start; k++) {
          const x = svcs[k];
          if (x.end && !isHomeSb(x) && !(v.fdp && !x.fdp) && +v.end <= endIn(x) && (+v.end < endIn(x) || !ground(x))) c = x;
        }
        // … ou um serviço SEM HORA DE FIM que começa à mesma hora (vem antes na linha: conta como o que acaba mais tarde — ver os
        // empates, acima; golden "empate: … com um voo às 14:00 do mesmo dia"). Ficava na linha, e um voo do mesmo dia juntava-se a
        // ele pela regra do mesmo dia: a dúvida "falta a hora de fim" desaparecia sem veredicto nenhum.
        for (let k = i - 1; !c && k >= 0 && +svcs[k].start === +v.start; k--) {
          const x = svcs[k];
          if (!x.end && !gone.has(x) && !isHomeSb(x) && !(v.fdp && !x.fdp)) c = x;
        }
        // (Revisão independente da ordem na escala, 2026-12-26; golden "revisão 7".) … ou vem DEPOIS na linha: num empate as assistências
        // vão à frente, e a assistência no aeroporto com a apresentação de um voo sem hora de fim ficava de fora dele.
        for (let k = i + 1; !c && k < svcs.length && +svcs[k].start === +v.start; k++) {
          const x = svcs[k];
          if (!x.end && !isStandbySvc(x) && !(v.fdp && !x.fdp)) c = x;
        }
      }
      if (c) {
        gone.add(v);
        const mine = v.members || [{ iso: v.iso, s: v.s }];
        c.members = [...(c.members || [{ iso: c.iso, s: c.s }]), ...mine];
        c.inside = [...(c.inside || []), ...mine];
        continue;
      }
      if (v.end && !isHomeSb(v)) { if (!top || endIn(v) > endIn(top)) top = v; if (v.fdp && (!topFdp || endIn(v) > endIn(topFdp))) topFdp = v; }
    }
    if (gone.size) { const keep = svcs.filter((x) => !gone.has(x)); svcs.length = 0; svcs.push(...keep); }
  }
  svcs.byStart = true;   // ordenada pelo início: o `before` procura a meio
  svcs.reserves = reserves;
  svcs.est = estServices(duties, ctx);   // os serviços sem apresentação: fora da linha, mas não são repouso
  // O SÍTIO DE UM SERVIÇO EM TERRA SEM ROTA (assistência em casa ou no hotel, assistência no aeroporto, formação, escritório)
  // — 5.ª revisão independente, E1/E3. Não move o tripulante: está onde o último serviço o deixou (o último aeroporto de um
  // serviço com rota ou pernas, com ou sem apresentação). O mínimo a seguir (12 h na base, 10 h fora — ORO.FTL.235(a)(1)/(b))
  // sai desse sítio e vale em TODO o lado: no piso, ao juntar serviços do mesmo dia e nas noites locais "na base"
  // (CS FTL.1.235(b)(3)(i)), que num hotel não se pedem. Depois de um VOO sem rota (não se sabe onde acabou), ou sem nenhum
  // serviço com sítio antes, fica o valor por omissão (`placed` = false: quem lê sabe que não se sabe).
  {
    // Guarda-se o AEROPORTO (não "base/fora"): compara-se com a base do dia do serviço em terra, que pode já ser outra (6.ª passagem).
    // (2026-12-25, achado do conferidor por leituras; golden ftl-golden "E1: … o escritório começa aos calços".) O tripulante está no
    // destino desde que o avião CHEGA (os calços), não desde o fim do pós-voo: um serviço em terra que começa durante o pós-voo está
    // onde o voo o deixou. Antes contava o fim do serviço, e esse serviço em terra ficava no sítio de ANTES do voo — depois de chegar à
    // base, o mínimo a seguir saía 10 h ("fora da base") em vez das 12 h do ORO.FTL.235(a)(1).
    const arrOf = (iso, s, start, end) => {
      const on = s && /^\d{1,2}:\d{2}$/.test(String(s.block_on || '')) ? s.block_on : null;
      if (!on || !end) return +(end || start);
      let a = at(iso, on); if (+a < +start) a = at(iso, on, 1);
      return Math.min(+end, +a);
    };
    const places = [];
    // `arrAt` = a hora a que o serviço deixou o tripulante no seu último aeroporto (os calços) — ver unkPlaceDoubt.
    // `from` = quando esse serviço começou (sem hora de apresentação, os calços de saída: a apresentação foi antes deles).
    for (const v of svcs) { const ap = lastAirportOf(v.s); if (!ap && isGroundSvc(v.s)) continue; const t = arrOf(v.iso, v.s, v.start, v.end); if (ap) v.arrAt = t; places.push({ t, ap, from: +v.start, s: v.s }); }
    for (const e of svcs.est) { const ap = lastAirportOf(e.s); e.away = endsAwayReliable(e.s, baseOf(e.iso)); if (!ap && isGroundSvc(e.s)) continue; places.push({ t: arrOf(e.iso, e.s, e.off, e.end), ap, from: +e.off, s: e.s }); }
    places.sort((a, b) => a.t - b.t || cmpTie(svcTieKey(a.s), svcTieKey(b.s)));   // (à mesma hora: o desempate de sempre, igual ao do motor do dia)
    for (const v of svcs) {
      if (!v.ra || !isGroundSvc(v.s) || lastAirportOf(v.s)) continue;
      // (2026-12-26, o Nuno: "corrige os dois erros do repouso sem códigos"; golden ftl-golden "E1: o escritório começa a meio do voo…".)
      // A última chegada até ao início do serviço em terra — OU a de um voo que já ia a meio quando ele começa (começou antes dele, ou à
      // mesma hora, e ainda não chegou): o tripulante vai nesse voo, e quando o serviço em terra — ou o bloco — acaba está onde o voo o
      // deixa. Antes só contavam as chegadas até ao início, e um escritório das 22:00 com os calços às 23:30 ficava no sítio de ANTES do
      // voo: depois de regressar à base o mínimo a seguir saía 10 h ("fora da base") em vez das 12 h do ORO.FTL.235(a)(1), e a sair da
      // base saíam 12 h onde o PSV seguinte começa fora dela (10 h, ORO.FTL.235(b)). Numa escala sem serviços por cima uns dos outros
      // as duas regras dão o mesmo.
      let p = null;
      for (const x of places) { if (x.t <= +v.start || x.from <= +v.start) p = x; }
      const b = String(baseOf(v.iso) || '').trim().toUpperCase();
      v.placed = !!(p && p.ap && b);
      v.placedAt = v.placed ? p.t : null;   // a hora da chegada que lhe deu o sítio (ver unkPlaceDoubt)
      v.placedAp = v.placed ? p.ap : null;  // … e o aeroporto dela; `baseAp` = a base desse dia (o sítio por omissão)
      v.baseAp = b || null;
      const away = v.placed ? p.ap !== b : null;
      if (v.placed && away === v.ra.inBase) v.ra = restAfterDuty(v.s, { postFlightMin, isPilot, base: baseOf(v.iso), date: v.iso, inBase: !away });
    }
  }
  // O RELÓGIO DE CADA HORA (2026-12-27, o Nuno: "que corrija depois o repouso a seguir a um serviço que acaba noutro fuso"; golden
  // ftl-golden "fuso: …"). A escala escreve cada hora no relógio do seu sítio, e a linha lê-as todas no do telemóvel: entre o fim de um
  // serviço e o início do seguinte dá certo (é o mesmo sítio), mas um PERÍODO DE SERVIÇO que acaba noutro fuso não — é tempo que passou
  // (ORO.FTL.105(11)). `z0`/`z1` = os minutos a somar ao início e ao fim de cada serviço para ter as horas verdadeiras (ftl · dutyClock; quem
  // não diz o seu relógio fica com o do mais perto — ftl/utils/placeClock.js), `zEnd` = o do `bEnd`. `svcs.steps` serve às contas com códigos
  // (`dutyMins`). Os REPOUSOS medem-se como sempre, menos na noite em que a hora muda num sítio que não a muda com o telemóvel (`restMins`;
  // `own0`/`own1` = o início / o fim é uma hora verdadeira, das pernas). Com todas as horas no mesmo relógio nada muda.
  {
    const clkOf = (v) => (v.ra ? v.ra.clk : dutyClock(v.s, { base: baseOf(v.iso), date: v.iso }));
    const rows = svcs.map((v) => ({ v, from: +v.start, to: v.end ? +v.end : null, clk: clkOf(v) }));
    svcs.steps = clockSteps([...rows, ...svcs.est.map((e) => ({ from: +e.off, to: +e.end, clk: e.clk }))]);
    for (const { v, from, to, clk } of rows) {
      if (clk) { v.own0 = !!clk.sure0; v.own1 = clk.realMin != null && to != null; v.z0 = clk.z0; v.z1 = v.own1 ? clk.z0 + clk.realMin - Math.round((to - from) / 60000) : clk.z0; v.own1 = v.own1 && !!clk.sure1; } else [v.z0, v.z1] = shiftsOver(svcs.steps, from, to);
    }
  }
  // BLOCOS (revisão do bloco 2, 2026-11-06): dois serviços do MESMO dia com menos do que o mínimo de repouso entre eles não
  // têm um período de repouso no meio — são um só PSV repartido (CS FTL.1.220: "the break on the ground within the FDP"; o
  // mesmo critério do dayFtlFromDuties). O "período de serviço precedente" do ORO.FTL.235(a)(1) é então o bloco inteiro.
  // `blk` = o índice do 1.º serviço do bloco; `bStart` = o início do bloco.
  // `call` = true/false (todas as bifurcações com chamada, ou nenhuma), ou uma função da assistência (para ler uma só delas).
  const callOf = (sb) => (typeof call === 'function' ? !!call(sb) : !!call);
  for (let i = 0; i < svcs.length; i++) {
    const v = svcs[i], p = svcs[i - 1];
    const gapMin = p && p.end ? Math.round((+v.start - +p.end) / 60000) : null;
    let joined = !!(p && p.iso === v.iso && p.end && p.ra && gapMin < p.ra.requiredMin);
    // … salvo se o bloco de `p` já traz um serviço verdadeiro da VÉSPERA (ver "A COMEÇAR DURANTE UM SERVIÇO DA VÉSPERA", abaixo): o PSV
    // do dia não vê esse serviço e ninguém julgava o conjunto — não se junta, e o par diz o repouso que houve (a regra da 4.ª revisão).
    // (2026-12-26; golden "por cima: formação 5 h 30 depois…" e "véspera: …".) … e também não um serviço que NÃO é PSV, se começa
    // DEPOIS de esse período acabar: a regra do mesmo dia é a do dia em que o período se apresentou, e esse apresentou-se na véspera.
    // Só o que está por cima dele (começa antes de ele acabar) o continua, ou começa menos de 3 h depois (`GROUND_BREAK_MIN`, abaixo).
    // Juntava-se tudo, e uma formação ao meio-dia arrastava o dia inteiro para o período da véspera ("períodos" de 25 h e mais, e um
    // "Não" onde o repouso chegava). `sep` = ficou à parte por isto.
    const plainDuty = !v.fdp && !isHomeSb(v) && !isAirportSb(v);
    // … e a assistência no aeroporto COM ALOJAMENTO, que também não é PSV e conta toda como serviço (ORO.FTL.225(c)), continua um período do
    // mesmo modo (revisão independente, 2026-12-27, achado 7). (À parte do `plainDuty`: não é a "chamada" de uma assistência em casa.)
    const dutyOnly = !v.fdp && !isHomeSb(v);
    let sep = false;
    if (joined && p.bXday && (v.fdp || gapMin >= (dutyOnly ? GROUND_BREAK_MIN : 0))) { joined = false; sep = true; }
    // A ASSISTÊNCIA EM CASA LOGO ANTES DE UM PSV (2026-11-12, verificação; a lei não olha para a data):
    //   · o PSV apresenta-se DURANTE a assistência → é uma chamada ("standby ceases when the crew member reports at the
    //     designated reporting point", CS FTL.1.225(b)(5)): o mesmo bloco, no mesmo dia ou no seguinte; o repouso é o de antes
    //     da assistência;
    //   · apresenta-se no fim dela ou depois, com menos do que o repouso mínimo → uma BIFURCAÇÃO (`callFork`): ou foi atribuído
    //     durante a assistência (a apresentação pode ser depois do fim da assistência da escala — EASA, FAQ 47642; não há
    //     repouso entre os dois), ou já estava na escala (repouso curto). A app não sabe: a linha de base separa-os (sem
    //     chamada) e a linha `call` junta-os; quem lê compara as duas (`pairBoth`).
    // (Revisão independente, 2026-11-12.)
    //   · DUAS ASSISTÊNCIAS SEGUIDAS sem um repouso mínimo entre elas — ou uma só, partida em duas entradas, como o calendário
    //     faz à meia-noite — são uma série (ftl/standbySeries.js): juntam-se em qualquer dia, e o repouso de antes do PSV é o de
    //     antes da série.
    //   · A leitura da chamada só existe até às 16 h do início da série à apresentação (CS FTL.1.225(b)(1)): acima disso
    //     também ela falha — a regra A de 2026-11-12, "curto só quando a leitura da chamada também falha". (O PSV não corta:
    //     ali a pergunta é o máximo, e com chamada ele reduz-se — ftl sbDayPlan.)
    //   · A série COLADA a outro serviço (menos de 10 h depois dele, no mesmo bloco): no mesmo dia do PSV fica como sempre
    //     foi — um bloco só com esse serviço, que o PSV do dia julga; de um dia para o outro não houve repouso nenhum antes do
    //     PSV, com ou sem chamada → não se junta (curto).
    // (2.ª revisão independente.) Só as CONTÍGUAS (a 2.ª começa quando a 1.ª acaba, ou antes) são a mesma assistência, em
    // qualquer dia — e essas já chegam aqui como UMA entrada (a série, acima). Com tempo livre entre duas há duas leituras —
    // chamado na 1.ª, ou na 2.ª depois de um "repouso" que pode não chegar (CS FTL.1.225(b)(4)) — e quem as vê é `calledInOk`.
    // A ASSISTÊNCIA NO AEROPORTO com o voo a apresentar-se DURANTE ela (2026-11-12): não há repouso nenhum entre os dois, em
    // qualquer dia — "if an assigned FDP starts during airport standby" (CS FTL.1.225(a)(2)): o PSV conta do início do próprio PSV
    // ((a)(2)(i)) e a assistência no aeroporto conta toda como período de serviço para o repouso (ORO.FTL.225(c)). O mesmo bloco.
    // (4.ª revisão independente, 2026-12-26, achado 16: citava-se aqui o ORO.FTL.225(d), que é dos OUTROS serviços no aeroporto.)
    // Antes, de um dia para o outro: "curto", com um repouso negativo.
    // (4.ª revisão independente.) … salvo se ela vem COLADA a um serviço de outro dia (voo até às 19:30, assistência no aeroporto
    // às 20:00 e chamada às 02:00 do dia seguinte): aí o PSV do dia não vê o serviço da véspera e ninguém julgava o conjunto —
    // não se junta, e o repouso que houve antes do voo é o que houve antes da assistência (curto).
    if (p && p.end && p.ra && isAirportSb(p) && ((v.s && v.s.kind) || 'flight') === 'flight' && gapMin < 0 && (p.blk === i - 1 || svcs[i - 2].iso === v.iso)) joined = true;
    let fork = false;
    if (p && p.end && p.ra && isHomeSb(p) && v.fdp) {
      const glued = p.blk !== i - 1;   // (com 10 h ou mais antes dela também: ou é um repouso curto, ou um PSV só)
      // (4.ª revisão independente.) A regra do mesmo dia ("um bloco só, que o PSV do dia julga") só vale quando a assistência
      // está colada a um serviço VERDADEIRO. Colada a outra assistência em casa não há PSV nenhum que julgue o tempo livre
      // entre as duas: são leituras (chamado numa ou noutra), no mesmo dia como de um dia para o outro — quem as vê é o
      // `calledInOk` (pairBoth). Antes: "certo" no mesmo dia, mesmo com as duas leituras a falhar.
      const gluedToDuty = glued && svcs.some((x, k) => k < i - 1 && x.blk === p.blk && !isHomeSb(x));
      const sbFree = !glued || (gluedToDuty && svcs[i - 2].iso === v.iso);
      const sbMin = Math.round((+v.start - +p.start) / 60000);
      // A relação entre a assistência e o voo é a de ftl/standbySeries.js (standbyReading): durante → chamada certa; do fim
      // até ao repouso mínimo → as duas leituras; depois → nada.
      const reading = standbyReading({ during: gapMin < 0, gapMin }, p.ra.requiredMin);
      if (reading === 'certain') joined = sbFree;
      else if (reading !== 'none') { fork = sbFree && sbMin <= SB_MAX_OTHER_MIN; joined = fork && callOf(p); }
      // Acima das 16 h não há bifurcação, mas o motivo do "curto" é outro (ver `over16`): guarda-se quanto teria durado a assistência.
      if (sbFree && (reading === 'call' || reading === 'rest') && sbMin > SB_MAX_OTHER_MIN) v.sbOver16 = sbMin;
    }
    // A ASSISTÊNCIA NO AEROPORTO que acaba à hora da apresentação do voo do dia seguinte, ou antes dela com menos do que o
    // repouso mínimo (2026-11-12, o Nuno: "vamos corrigir isto"). A lei tem dois casos: "if not leading to the assignment of an
    // FDP, airport standby is followed by a rest period" (CS FTL.1.225(a)(1)) e "if an assigned FDP starts during airport
    // standby" ((a)(2): "the FDP counts from the start of the FDP", (i); a assistência conta toda como período de serviço para o
    // repouso, ORO.FTL.225(c) — o 225(d), que aqui se citava, é dos outros serviços no aeroporto: 4.ª revisão, achado 16).
    // A escala não diz se o voo foi atribuído durante ela: as duas leituras, como a de casa — a mesma bifurcação. No mesmo
    // dia fica como estava (um bloco, que o PSV do dia julga); colada a outro serviço, não (curto) — e também não se ficou à parte de um
    // período da véspera sem repouso antes dela (`dutyFrom`, abaixo): continua a não ter havido repouso antes da assistência.
    if (p && p.end && p.ra && isAirportSb(p) && ((v.s && v.s.kind) || 'flight') === 'flight' && gapMin >= 0 && p.iso !== v.iso && p.blk === i - 1 && p.dutyFrom == null && gapMin < p.ra.requiredMin) { fork = true; joined = callOf(p); }
    // UM SERVIÇO QUE NÃO É PSV (escritório, formação, posicionamento) A COMEÇAR DURANTE A ASSISTÊNCIA EM CASA, DE UM DIA PARA O OUTRO
    // (2026-12-26, o Nuno: "corrige os dois erros do repouso sem códigos"; golden ftl-golden "negativo: …"). É a chamada dela — "standby
    // ceases when the crew member reports at the designated reporting point" (CS FTL.1.225(b)(5)), e a assistência é estar disponível para "a flight, positioning or other duty" (ORO.FTL.105(25)) — e entre os dois não há repouso
    // nenhum: o repouso é um período "free of all duties, standby and reserve" (ORO.FTL.105(21)). O mesmo bloco, como já era no mesmo
    // dia (a lei não olha para a data) e como é com um PSV (acima): o repouso que conta é o de antes da assistência. Antes ficavam dois
    // blocos, e o repouso "entre" eles saía negativo ("Não: −6 h de 12 h"). Só com a assistência a começar o seu bloco: colada a outro
    // serviço não houve repouso antes dela, e o par continua a dizer o que houve antes (ver `restBetween`).
    // (Revisão independente, achado 3.) Não uma assistência no aeroporto com alojamento (também não é PSV): a seguir a ela há as duas
    // leituras de sempre (acima), que só se abrem com ela a começar o seu bloco.
    if (p && p.end && p.ra && isHomeSb(p) && plainDuty && gapMin < 0 && p.iso !== v.iso && p.blk === i - 1) joined = true;
    // … A COMEÇAR DURANTE UM SERVIÇO DA VÉSPERA E A ACABAR DEPOIS DELE (revisão independente, achado 2; golden "dentro: … por cima do fim
    // do voo da véspera"). Não houve um minuto livre entre os dois: é UM período de serviço, do início do primeiro ao fim do último
    // (ORO.FTL.105(11)), e é por ele que se mede o repouso a seguir (ORO.FTL.235(a)(1)/(b)). Antes ficavam dois blocos: antes de um
    // serviço que não é PSV a lei não fixa mínimo, e o repouso seguinte media-se só pelo escritório — um voo das 19:00 às 04:30 e um
    // escritório das 03:30 às 06:30 pediam 10 h onde são 11 h 30. (Inteiro dentro do outro serviço já saiu da linha, acima.) O bloco
    // fica marcado (`bXday`): um PSV do mesmo dia não se lhe junta, nem um serviço que comece 3 h ou mais depois de ele acabar (ver `sep`).
    // … OU A COMEÇAR MENOS DE 3 H DEPOIS DE ELE ACABAR (2026-12-27; golden "depois da meia-noite: …"). Um voo até às 23:25 e um posicionamento
    // às 00:10: 45 minutos à espera não são ficar "free of all duties" (ORO.FTL.105(11)). Quatro horas mais cedo (tudo no mesmo dia), ou com
    // a rota escrita (a importação lê o DH como perna do voo), já eram um só período; de um dia para o outro o repouso seguinte media-se só
    // pelo posicionamento, e saía "Sim, 13 h de 12 h" onde o serviço tinha tido 13 h 45. Nenhum texto diz quanto tempo livre separa dois
    // períodos quando o segundo não é um PSV (EASA, FAQ 47610: "does not contain requirements for off-duty periods prior to a duty without
    // FDP"); as 3 h são CONVENÇÃO da app, e não da lei. Vêm do único intervalo em terra a que ela dá um tamanho ("minimum duration of 3 consecutive
    // hours", CS FTL.1.220(a)) — mas esse é o que chega para prolongar um PSV repartido, não o ponto em que o tempo deixa de ser serviço (a
    // pausa dentro de um PSV conta toda: ORO.FTL.220(b)). Abaixo delas é o mesmo período; a partir delas é tempo livre, e vale a resposta da
    // EASA (o repouso antes do PSV mede-se pelo serviço que vem logo antes), como já era.
    // (Revisão independente, 2026-12-27, achado 6.) UMA ASSISTÊNCIA EM CASA PELO MEIO, colada a esse serviço, não é tempo livre (o repouso é
    // "free of all duties, standby and reserve", ORO.FTL.105(21)) nem segura o fim dele: as 3 h contam-se do fim do serviço verdadeiro
    // (`bEnd`). Escondia a ligação, e um escritório às 00:15 depois de um voo até às 22:00 media-se sozinho.
    let xday = false;
    if (p && p.end && p.ra && dutyOnly && p.iso !== v.iso && (isHomeSb(p) ? p.bEnd > 0 && minsBetween(p.bEnd, v.start) < GROUND_BREAK_MIN : gapMin < 0 || restMins(p, v) < GROUND_BREAK_MIN)) { joined = true; xday = true; }
    // (2.ª revisão independente, A2; golden "véspera: assistência em casa às 08:00 e voo chamado…".) … e o PSV também não entra num
    // período que vem da véspera pela via da ASSISTÊNCIA (a chamada, acima): com ou sem chamada não houve repouso antes dele. Entrava,
    // o bloco ficava um só e o repouso antes do voo deixava de ter veredicto.
    if (p && p.bXday && v.fdp && (joined || fork)) { joined = false; fork = false; sep = true; }
    v.callFork = fork;
    // 10 h ou mais, mas menos do que o repouso do caso: intervalo de um PSV só OU repouso entre dois (ftl restBetweenDuties
    // 'either'). Fica junto (a leitura do PSV único, a que pede mais repouso a seguir) e leva a marca da dúvida. (Não na
    // bifurcação da assistência: aí a dúvida é a própria bifurcação.)
    v.either = joined && gapMin >= SHORTEST_REST_MIN && !fork;
    v.joinGapMin = joined ? gapMin : null;
    v.bXday = joined ? !!(p.bXday || xday) : false;
    // O FIM DO PERÍODO DE SERVIÇO É O DO SERVIÇO QUE ACABA MAIS TARDE (2026-12-26; golden "dentro: voo … dentro de um escritório"). Um
    // serviço do bloco que acaba ANTES de outro que começou primeiro (um voo dentro de um escritório mais comprido — um voo não sai da
    // linha: tem sítio e é PSV) não acaba o período: o tripulante só fica "free of all duties" (ORO.FTL.105(11)) quando acaba o outro. O
    // repouso a seguir e o "serviço precedente" do ORO.FTL.235 contam desse fim. Antes contavam do fim do último a COMEÇAR. Só os
    // serviços verdadeiros seguram o fim: uma assistência acaba quando o serviço chamado se apresenta (CS FTL.1.225(a)(2) e (b)(5)), e
    // o fim que traz na escala deixa de contar. Numa escala sem serviços por cima uns dos outros nada muda.
    // (2.ª revisão independente, A7; golden "aeroporto: … posicionamento…".) A assistência NO AEROPORTO só deixa de segurar o fim com
    // um voo atribuído durante ela (`sbCut`, acima): sem isso vai "until the end of the notified airport standby period"
    // (ORO.FTL.225(b)) e conta toda (225(c)), com um posicionamento ou um escritório lá dentro ou não. Largava o fim com qualquer
    // serviço, e o "Repouso até" (que conta do fim dela) e o par (que contava do fim do posicionamento) davam contas diferentes.
    // UM PSV À PARTE, POR CIMA DE UM PERÍODO QUE VEM DA VÉSPERA (`sep`; 2.ª revisão, A3; golden "véspera: … lá dentro"): começa antes de
    // esse período acabar, logo não houve um minuto livre desde o início dele (ORO.FTL.105(11)) — o seu bloco não acaba antes dele
    // (o fim mais tardio, como acima) e o "serviço precedente" do repouso a seguir conta do início desse período (`dutyFrom`). Um
    // serviço à parte que começa DEPOIS de o período acabar conta do 1.º serviço do SEU dia nesse período — como contava antes de
    // esse serviço passar para o período da véspera: o bloco do dia não fica mais curto por ter um escritório por cima da véspera
    // (saía "Sim" com 12 h onde o dia pedia 14 h). Ver `dutyFor235`.
    // A ASSISTÊNCIA NO AEROPORTO COLADA A OUTRO SERVIÇO, COM O VOO CHAMADO JÁ NO DIA SEGUINTE (`sbOn`; 2026-12-27, as provas; golden
    // "colada: …"). O voo fica num bloco só dele — não houve repouso antes da assistência, e o par diz isso (acima) —, mas apresentou-se
    // durante ela: não houve um minuto livre desde que ela começou, e ela conta toda como período de serviço (ORO.FTL.105(11); 225(c)). O
    // "serviço precedente" do repouso a seguir ao voo conta do início do bloco dela, como quando ela está sozinha e os dois são um bloco
    // só. Media-se só pelo voo: 10 h onde são 17 h 15, e "Sim, 16 h" onde são precisas 21 h.
    const sbOn = !joined && !fork && !!p && !!p.end && isAirportSb(p) && ((v.s && v.s.kind) || 'flight') === 'flight' && gapMin < 0;
    const onTop = (sep && v.fdp && (p.bEnd || 0) > +v.start) || sbOn;
    const pEnd = joined || onTop ? (p.bEnd || 0) : 0;
    if ((joined || onTop) && v.end && pEnd > +v.end) { v.end = new Date(pEnd); v.z1 = p.zEnd; }   // (o relógio é o do serviço que acaba a essa hora)
    const holds = !isHomeSb(v) && !(isAirportSb(v) && v.sbCut != null && v.sbCut < +v.end), own = v.end && holds ? +v.end : 0;
    v.bEnd = Math.max(pEnd, own);
    v.zEnd = own >= pEnd ? v.z1 : p.zEnd;
    v.blk = joined ? p.blk : i;
    v.bStart = joined ? p.bStart : v.start;
    // (Revisão independente, 2026-12-27, achado 1; golden "depois da meia-noite: … posicionamento, voo às 14:45…".) … mas só com menos de 10 h
    // pelo meio. Com 10 h ou mais, o que houve antes dele foi um repouso — curto ou não, o par di-lo —, e o "serviço precedente" do
    // repouso a seguir (ORO.FTL.235(a)(1)) é só ele: contar essas horas outra vez como serviço dava "Não, 12 h 30 de 19 h 20" depois de um
    // voo de 4 h 45. No mesmo dia, sem a véspera, fica a dúvida (`either`); aqui não, porque o par já as julgou como repouso.
    v.dutyFrom = null;
    if ((sep && (onTop || gapMin < SHORTEST_REST_MIN)) || sbOn) {
      let from = Infinity, zf = 0;
      for (let k = i - 1; k >= 0 && svcs[k].blk === p.blk && (onTop || svcs[k].iso === v.iso); k--) {
        if (!isHomeSb(svcs[k]) && +svcs[k].start < from) { from = +svcs[k].start; zf = svcs[k].z0; }
        if (k === p.blk && svcs[k].dutyFrom != null && svcs[k].dutyFrom < from) { from = svcs[k].dutyFrom; zf = svcs[k].dutyFromZ; }
      }
      if (from < +v.start) { v.dutyFrom = from; v.dutyFromZ = zf; }
    }
  }
  return svcs;
};
// A LINHA DO REPOUSO. A de base lê "sem chamada" em cada bifurcação (ver buildLine); se houver alguma, vai com ela a outra
// leitura em `svcs.alt` (os mesmos serviços, pela mesma ordem: `svcs[i].alt` é o mesmo serviço na outra linha).
const restServices = (duties = {}, ctx = {}) => {
  const svcs = buildLine(duties, ctx, false);
  svcs.src = { duties, ctx };
  // O tempo que pode ser serviço e a escala não diz (ver unkVerdict): os códigos que a app não conhece e os serviços a que
  // faltam horas que não estão na linha (sem início, sem horas — ftl/unknownCodes.js incompleteSpans).
  // (2026-12-24: também os códigos SEM as duas horas — `unknownMaybe`. De um código assim só se sabe o DIA. A leitura "ocupou tudo"
  // dá o repouso mais pequeno que pode ter havido e a que mais pede a seguir: serve para dizer "certo" (certo nela, certo em
  // qualquer outra). Não serve para dizer "curto" nem para dar um número: aí o repouso fica incerto e sem número — `unkNoNum`.)
  // (Revisão independente, 2026-12-25, R10/R11.) `inside` = com as duas horas e INTEIRO dentro de um serviço conhecido: não tem leitura
  // nenhuma — esse tempo já é serviço, seja o código o que for (ftl/unknownCodes.js `unknownInside`, a regra do `unknownReadings`). As
  // regras que leem o código "como um voo" (o sítio, o PSV possível do bloco, a chamada da assistência) saltam-no.
  svcs.unk = [...(ctx && ctx.unknown ? unknownMaybe(ctx.unknown, duties, ctx || {}).map((u) => (unknownInside(u, duties, ctx || {}) ? { ...u, inside: true } : u)) : []), ...incompleteSpans(duties, ctx || {}).filter((u) => u.rest)].sort((a, b) => +a.start - +b.start);
  if (svcs.some((v) => v.callFork)) {
    const alt = buildLine(duties, ctx, true);
    // (2026-12-26, R23.) A linha da chamada leva os mesmos códigos: as contas que os leem (`unkTopBefore`, `unkSbTop`, `unkInBlock`)
    // também se fazem nela (ver `unkReducedBefore`).
    if (alt.length === svcs.length) { alt.unk = svcs.unk; alt.src = svcs.src; svcs.alt = alt; for (let i = 0; i < svcs.length; i++) svcs[i].alt = alt[i]; }
  }
  return svcs;
};
// O TEMPO DO FIM DE `a` AO INÍCIO DE `b`, em minutos. O tripulante está no mesmo sítio e as duas horas estão no mesmo relógio: a diferença entre
// elas é o tempo que passou. Menos na noite em que a hora muda, num sítio que não a muda com o telemóvel (Tunísia, Marrocos, Egito, Turquia, Cabo
// Verde): das 20:00 às 05:00 de Tunes são sempre 9 h, e lidas no relógio de Lisboa pareciam 10 a 25/10 e 8 a 29/03. Quando os dois serviços dizem
// as suas horas verdadeiras (as das pernas), é por elas (2026-12-27; golden ftl-golden "a hora muda: … TUN …").
const restMins = (a, b) => Math.round((+b.start - +a.end) / 60000) + (a.own1 && b.own0 ? b.z0 - a.z1 : 0);
// O REPOUSO QUE HOUVE ENTRE `a` E `b`, em minutos — NUNCA um número negativo (2026-12-26; golden ftl-golden "negativo: …"). `b` começa
// antes de `a` acabar e os dois não ficaram no mesmo bloco (ver buildLine):
//   · `a` é uma assistência (em casa ou no aeroporto) que vem COLADA a outro serviço: o repouso que houve antes de `b` é o que houve
//     antes da assistência;
//   · dois serviços por cima um do outro, de um dia para o outro (uma escala que não bate certo): não houve repouso nenhum → 0.
// O veredicto não muda (0 ou negativo, fica abaixo de qualquer mínimo); muda o número que os ecrãs mostram.
const restBetween = (a, b) => {
  const m = restMins(a, b);
  if (m >= 0) return m;
  return Math.max(0, (isHomeSb(a) || isAirportSb(a)) && a.joinGapMin != null ? a.joinGapMin : 0);
};
// O bloco tem um PSV? ORO.FTL.235(a)/(b): o repouso mínimo é "antes de um PSV" — antes de um escritório, de uma formação ou
// de um standby em casa a lei não fixa um mínimo.
const blockHasFdp = (svcs, v) => svcs.some((x) => x.blk === v.blk && x.fdp);
const isHomeSb = (x) => (x.s && x.s.kind) === 'standby_home';
const isAirportSb = (x) => (x.s && x.s.kind) === 'standby_airport';
const isStandbySvc = (x) => isHomeSb(x) || isAirportSb(x);
// QUEM ACABA UMA ASSISTÊNCIA: o PRIMEIRO serviço que se apresenta durante ela (e os da mesma hora), esteja no bloco dela ou noutro — em
// casa, qualquer serviço que não seja outra assistência em casa ("standby ceases when the crew member reports at the designated reporting
// point", CS FTL.1.225(b)(5)); no aeroporto, o voo atribuído ((a)(2); EASA, FAQ 47630). [] se ninguém.
const calledIn = (svcs, sb) => {
  if (!sb.end || !isStandbySvc(sb)) return [];
  const during = svcs.filter((x) => x !== sb && +x.start >= +sb.start && +x.start < +sb.end && (isHomeSb(sb) ? !isHomeSb(x) : x.fdp && !isStandbySvc(x)));
  const first = Math.min(...during.map((x) => +x.start));
  return during.filter((x) => +x.start === first);
};
// OS CÓDIGOS QUE PODEM SER ESSA CHAMADA (2026-12-27, as provas; golden test:unknown, secção 3i): os que, nalguma das suas leituras
// (ftl/unknownCodes.js · unknownReadings), começam durante uma assistência de `blk` antes de o primeiro serviço conhecido se apresentar.
// Devolve [{ iso, u (o evento da escala), loose, variants }].
const callCodes = (svcs, blk) => {
  const { duties, ctx } = svcs.src || {};
  if (!ctx || !ctx.unknown || !svcs.unk || !svcs.unk.length) return [];
  const sbs = blk.filter((v) => isStandbySvc(v) && v.end).map((v) => { const c = calledIn(svcs, v)[0]; return { from: +v.start, to: +v.end, first: c ? +c.start : Infinity }; });
  if (!sbs.length) return [];
  const startOf = (r) => { const x = new Date(r.iso + 'T00:00:00'), [h, m] = String(r.s.report_time).split(':').map(Number); x.setHours(h || 0, m || 0, 0, 0); return +x; };
  const during = (ms) => sbs.some((b) => ms >= b.from && ms < b.to && ms <= b.first);
  const out = [];
  for (const iso of Object.keys(ctx.unknown).sort()) {
    for (const u of Array.isArray(ctx.unknown[iso]) ? ctx.unknown[iso] : []) {
      if (!u || !svcs.unk.some((k) => k.iso === iso || k.code === (u.code || '?'))) continue;
      const rd = unknownReadings({ [iso]: [u] }, duties, ctx)[0];
      if (rd && rd.variants.some((v) => v.rows.some((r) => during(startOf(r))))) out.push({ iso, u, loose: rd.loose, variants: rd.variants });
    }
  }
  return out;
};
// Serviços em terra: não levam o tripulante a lado nenhum (ver "o sítio", em restServices).
const GROUND_SVC = new Set(['standby_home', 'standby_airport', 'training', 'office']);
const isGroundSvc = (s) => GROUND_SVC.has((s && s.kind) || 'flight');
const stdFloor = (inBase) => (inBase ? 720 : 600);   // ORO.FTL.235(a)(1) / (b)
// O 1.º serviço do bloco de `v` (`blk` é o índice na lista inteira; numa lista filtrada procura-se pelo bloco).
const headOf = (svcs, v) => svcs.find((x) => x.blk === v.blk) || v;

// O último serviço a COMEÇAR antes de `t` (só se usa o 1.º: `before(…)[0]`). Uma passagem só, sem ordenar a escala inteira a
// cada pergunta (7.ª passagem: era o grosso do tempo); com dois inícios iguais fica o que vem primeiro na linha, como antes.
// A linha do restServices vem ordenada pelo início (`byStart`): procura-se a meio; outra lista qualquer, de ponta a ponta.
// (Revisão independente da ordem na escala, 2026-12-26.)
//   · QUEM PERGUNTA (`me`, opcional; golden "revisão 3"): um serviço que não é assistência e tem na linha, com o MESMO início, uma
//     assistência que ficou NOUTRO bloco (estava colada a outra assistência em casa, e o voo não se juntou a ela). O anterior dele é
//     essa assistência — a que ele acabou ao apresentar-se (CS FTL.1.225(b)(5)) —, como quando ela começa um minuto antes; saltava-se
//     para a assistência de antes e saía "curto" onde há as duas leituras.
//   · Uma assistência NO AEROPORTO SEM HORA DE FIM não se salta por um serviço que não é um PSV (golden "revisão 8"): só o PSV
//     atribuído durante ela a acaba (CS FTL.1.225(a)(2)); com um posicionamento — ou outra assistência — à mesma hora não se sabe
//     até quando foi.
const openAirportSb = (sb, x) => isAirportSb(sb) && !sb.end && !(x && x.fdp && !isStandbySvc(x));
const tiedSbOf = (svcs, me) => {
  if (!me || isStandbySvc(me)) return null;
  // (2.ª revisão independente; golden "anterior: …".) Só a de CASA com hora de fim: é dela que a regra trata. Uma sem hora de fim acabou quando
  // `me` se apresentou, e o repouso que conta é o de antes das duas — sabe-se (perdia-se o "Não" ou o "Sim"); salvo a do aeroporto que `me` não
  // acaba. Uma do aeroporto com hora de fim só fica noutro bloco com um serviço sem fim pelo meio: media-se "0 h" entre ela e o voo dela.
  for (let k = svcs.indexOf(me) - 1; k >= 0 && +svcs[k].start === +me.start; k--) {
    const sb = svcs[k];
    if (isStandbySvc(sb) && sb.blk !== me.blk && (sb.end ? isHomeSb(sb) : openAirportSb(sb, me))) return sb;
  }
  return null;
};
const before = (svcs, t, me = null) => {
  const tm = +t;
  if (me && +me.start === tm) { const sb = tiedSbOf(svcs, me); if (sb) return [sb]; }
  if (svcs.byStart) {
    let lo = 0, hi = svcs.length;   // o 1.º índice com início >= t
    while (lo < hi) { const mid = (lo + hi) >> 1; if (+svcs[mid].start < tm) lo = mid + 1; else hi = mid; }
    let i = lo - 1;
    while (i > 0 && +svcs[i - 1].start === +svcs[i].start) i--;
    // (A ORDEM NA ESCALA, 2026-12-26.) Num empate a assistência vem primeiro na linha (buildLine), mas o "anterior" é o serviço que se
    // apresentou a essa hora — o 1.º que NÃO é assistência —, como quando ele começa um minuto depois dela.
    while (i >= 0 && i < lo - 1 && isStandbySvc(svcs[i]) && +svcs[i + 1].start === +svcs[i].start && !openAirportSb(svcs[i], svcs[i + 1])) i++;
    return i >= 0 ? [svcs[i]] : [];
  }
  let best = null;
  for (const v of svcs) { const s = +v.start; if (s < tm && (!best || s > +best.start || (s === +best.start && isStandbySvc(best) && !isStandbySvc(v) && !openAirportSb(best, v)))) best = v; }
  return best ? [best] : [];
};

// O mínimo DEPOIS de `prev` (ORO.FTL.235 + 205(d)): o serviço ou o piso; se `prev` foi prolongado, +2 h quando o repouso
// ANTES dele também teve as +2 h (opção i), senão +4 h (ii); +4 h também quando o seguinte é prolongado (205(d)(2)).
// De onde vem (2026-11-11, conferido nos textos): só a assistência NO AEROPORTO conta como período de serviço para o 235
// (ORO.FTL.225(c)); a seguir a uma assistência vem "a rest period in accordance with ORO.FTL.235" (CS FTL.1.225(b)(4)); e a
// de casa "does not count as duty for the purpose of rest" (EASA, FAQ 47630 — fontes/easa/; o mesmo na GM citada abaixo).
// O Regulamento e a CS são vinculativos; a GM e as FAQ não.
// O que os textos NÃO dizem é por que serviço se mede o repouso depois de uma assistência em casa sem chamada: pelo último
// serviço verdadeiro (leitura A) ou por nenhum — o piso (leitura B). Quem o fixa é o esquema da companhia
// (ORO.FTL.225(f)(3)). Ver `requirementAfter` (kind 'standbyHome'): a app dá as duas (4.ª revisão independente, noite 11).
// O "período de serviço precedente" do ORO.FTL.235(a)(1)/(b) do bloco de `prev`. A ASSISTÊNCIA EM CASA (ou no hotel) não entra
// (2026-11-12): "Standby other than airport standby counts (partly) as duty for the purpose of ORO.FTL.210 only. If a crew
// member receives an assignment during standby other than airport standby, the actual reporting time at the designated
// reporting point should be used for the purpose of ORO.FTL.235" (GM1 CS FTL.1.225 (c)). Conta do 1.º ao último serviço do
// bloco que não é assistência em casa; se o bloco é só assistência em casa, 0 (fica o piso de 12 h / 10 h). A do aeroporto
// conta toda (ORO.FTL.225(c)).
const dutyFor235 = (svcs, prev) => {
  const isSb = (x) => (x.s && x.s.kind) === 'standby_home';
  const blk = svcs.filter((x) => x.blk === prev.blk && !isSb(x) && x.end);
  if (!blk.length) return 0;
  // `dutyFrom` (buildLine): o bloco ficou à parte de um período que vem da véspera, e o seu período de serviço começou antes dele.
  // (2026-12-26; golden "véspera: … as mesmas 12 h".) Quando quem ficou à parte foi uma ASSISTÊNCIA EM CASA, esse início só vale para
  // os serviços do MESMO dia dela (a regra do mesmo dia, que o `dutyFrom` guarda). Um voo do dia SEGUINTE que se junta a ela na leitura
  // da chamada mede-se pela sua apresentação — "the actual reporting time at the designated reporting point should be used for the
  // purpose of ORO.FTL.235" (GM1 CS FTL.1.225 (c)) —, não pelo escritório da manhã anterior: saía "12 h a 26 h 30" depois de um voo de 4 h.
  const head = svcs.find((x) => x.blk === prev.blk);
  const mine = head && head.dutyFrom != null && (!isSb(head) || blk[0].iso === head.iso) && head.dutyFrom < +blk[0].start;
  // (2026-12-27; golden "fuso: …".) Tempo que passou: cada ponta com o acerto do seu relógio (ver "O RELÓGIO DE CADA HORA", no buildLine).
  const from = mine ? head.dutyFrom : +blk[0].start, z0 = mine ? head.dutyFromZ : blk[0].z0, last = blk[blk.length - 1];
  return Math.max(0, Math.round((+last.end - from) / 60000) + last.z1 - z0);
};
// O serviço do bloco que dá o piso, o prolongamento e o sítio do repouso: o ÚLTIMO que não é assistência em casa (revisão
// independente, noite 11: com uma assistência em casa no fim do dia, o `ra` dela escondia o prolongamento do voo).
// Num bloco SÓ de assistência em casa (ou no hotel) não há tal serviço: vale a própria assistência, que já traz o SÍTIO onde o
// último serviço deixou o tripulante (restServices) e o piso desse sítio — 12 h na base, 10 h fora (ORO.FTL.235(a)(1)/(b));
// sem prolongamento (4.ª e 5.ª revisões independentes).
// (Revisão independente da ordem na escala, 2026-12-26; golden "revisão 4".) Com dois serviços que se DESLOCAM e a mesma apresentação, o
// sítio é o do que CHEGA por último (os calços, `arrAt`): na linha o que acaba mais tarde vem primeiro (os empates do buildLine), e o
// último era o que chegou mais cedo — um posicionamento LIS-OPO e um voo OPO-LIS davam "10 h, fora da base" já de regresso a Lisboa.
const refOf = (svcs, prev) => {
  const blk = svcs.filter((x) => x.blk === prev.blk && !isHomeSb(x) && x.ra);
  if (!blk.length) return prev;
  let ref = blk[blk.length - 1];
  if (ref.arrAt != null) for (const x of blk) if (x !== ref && +x.start === +ref.start && x.arrAt != null && x.arrAt > ref.arrAt) ref = x;
  return ref;
};
// Anda para trás de `prev` pelos blocos SÓ de assistência em casa: `d` = o último serviço de um bloco com um serviço
// verdadeiro (null se não há); `head` = o início da cadeia de assistências (null se o bloco de `prev` não é só assistência).
const sbChain = (svcs, prev) => {
  let cur = prev, head = null;
  for (let g = 0; g < 40 && cur; g++) {
    if (svcs.some((x) => x.blk === cur.blk && !isHomeSb(x))) return { d: cur, head };
    head = headOf(svcs, cur);
    cur = before(svcs, head.start, head)[0] || null;
  }
  return { d: null, head };
};
// O mínimo do ORO.FTL.235(a)/(b) depois do bloco de `prev`, mais as horas do prolongamento (ORO.FTL.205(d)(1)) — sem as dúvidas.
const needOf = (svcs, prev, next = null, lvl = 0) => {
  const bs = (v) => v.bStart || v.start;   // o período de serviço conta desde o início do BLOCO (repartido)
  const ref = refOf(svcs, prev);
  const prevDutyMin = dutyFor235(svcs, prev);
  // (5.ª passagem; já era assim.) As horas a mais são do PERÍODO DE SERVIÇO que acaba: "the post-flight rest period shall be
  // increased" (ORO.FTL.205(d)(1)) e os pisos de 14 h (CS FTL.1.235(b)(3)(ii), CS FTL.1.205(c)(6)) valem com o voo em qualquer
  // sítio do bloco — um escritório ou um serviço no aeroporto colado DEPOIS do voo prolongado não as apaga (antes olhava-se
  // só para o último serviço do bloco, e o repouso ficava "certo" com 4 h a menos).
  const mates = svcs.filter((x) => x.blk === prev.blk && !isHomeSb(x) && x.ra);
  const floorMin = mates.reduce((m, x) => (x.ra.floorMin !== stdFloor(x.ra.inBase) ? Math.max(m, x.ra.floorMin) : m), ref.ra.floorMin);
  const blkExtended = !!ref.ra.extended || mates.some((x) => x.ra.extended);
  let requiredMin = Math.max(prevDutyMin, floorMin), extOption = null, extLoCut = 0, extWhy = null;
  if (blkExtended) {
    const pp = before(svcs, bs(prev), headOf(svcs, prev))[0] || null;
    const ppNeed = pp && pp.end ? Math.max(dutyFor235(svcs, pp), refOf(svcs, pp).ra.floorMin) : null;
    const preRest = pp && pp.end ? restMins(pp, headOf(svcs, prev)) : null;
    extOption = (ppNeed != null && preRest != null && preRest >= ppNeed + 120) ? 'i' : 'ii';
    // O mínimo do repouso ANTES do prolongado depende de uma leitura (ver requirementAfter: a assistência em casa, um repouso
    // anterior talvez reduzido, pernas que não batem certo…): a opção (i) (+2 h antes e depois) só é certa se o repouso antes
    // teve as +2 h em TODAS as leituras; se só as teve nalguma, o mínimo a seguir fica entre +2 h e +4 h (5.ª revisão
    // independente, M1; 6.ª passagem: qualquer dúvida, e também um nível mais fundo, para o repouso seguinte a esse a ver).
    if (lvl <= 1 && pp && pp.end && pp.blk !== prev.blk) {
      const pre = requirementAfter(svcs, pp, headOf(svcs, prev), true, lvl + 1);
      if (pre.loMin < pre.hiMin) {
        const add = pre.extOption === 'consecutive' ? 0 : 120;   // em "consecutivos" as +2 h de antes já estão no mínimo dele
        if (preRest >= pre.hiMin + add) extOption = 'i';
        else { extOption = 'ii'; if (preRest >= pre.loMin + add) { extLoCut = 120; extWhy = pre.doubtKind === 'standbyHome' ? 'extAfterStandby' : 'extPreRest'; } }
      }
    }
    // ORO.FTL.205(d)(2): "entre dois PSV com prolongamento" — o PSV do bloco seguinte, mesmo com uma assistência antes dele.
    if (next && svcs.some((x) => x.blk === next.blk && x.ra && x.ra.extended)) { extOption = 'consecutive'; extLoCut = 0; }
    requiredMin += extOption === 'i' ? 120 : 240;
  }
  return { prevDutyMin, floorMin, requiredMin, extOption, extLoCut, extWhy, ref };
};
// O mesmo pedido repete-se muitas vezes na mesma linha (as cadeias andam para trás e cada passo volta a perguntar pelo mínimo
// dos anteriores — 7.ª passagem: um ano de escala demorava o dobro). A conta só depende da linha e dos argumentos, por isso
// guarda-se por linha (a linha nunca muda depois de construída: cada restServices devolve uma nova).
const RQ_MEMO = new WeakMap();
const requirementAfter = (svcs, prev, next = null, deep = true, lvl = 0) => {
  if (!svcs || typeof svcs !== 'object' || !prev) return requirementAfterRaw(svcs, prev, next, deep, lvl);
  let byPrev = RQ_MEMO.get(svcs); if (!byPrev) { byPrev = new Map(); RQ_MEMO.set(svcs, byPrev); }
  let byNext = byPrev.get(prev); if (!byNext) { byNext = new Map(); byPrev.set(prev, byNext); }
  let slot = byNext.get(next || null); if (!slot) { slot = {}; byNext.set(next || null, slot); }
  const k = (deep ? 'd' : 's') + lvl;
  if (!(k in slot)) slot[k] = Object.freeze(requirementAfterRaw(svcs, prev, next, deep, lvl));
  return slot[k];
};
const requirementAfterRaw = (svcs, prev, next = null, deep = true, lvl = 0) => {
  const bs = (v) => v.bStart || v.start;
  const { prevDutyMin, floorMin, requiredMin, extOption, extLoCut, extWhy, ref } = needOf(svcs, prev, next, lvl);
  // As horas do prolongamento (ORO.FTL.205(d)(1)) na leitura que pede mais e na que pede menos (`extLoCut`, ver needOf).
  const extMin = Math.max(0, requiredMin - Math.max(prevDutyMin, floorMin)), extLoMin = extMin - extLoCut;
  // As pernas de um serviço do bloco não formam um PSV (ftl legsBrokenKind → `ra.legsDoubt`): o mínimo depende da leitura, e a
  // app não escolhe. `loMin` = o exigido em TODAS as leituras; `hiMin` = o que chega em todas.
  //   · 10 h ou mais em terra a meio ('rest') podem ser dois serviços: o "serviço precedente" seria só o último, mais curto —
  //     de certo fica o piso (12 h na base, 10 h fora);
  //   · se o serviço cabia no prolongamento planeado, o repouso a seguir podia levar as horas do ORO.FTL.205(d)(1).
  let loMin = requiredMin - extLoCut, hiMin = requiredMin;
  // O REPOUSO ANTES deste bloco foi, talvez, um repouso reduzido (ver reducedBand): então este aumenta pela diferença
  // (CS FTL.1.235(c)(3)) — o que chega em todas as leituras sobe. Também depois de um PSV prolongado (o mínimo dele com as
  // horas do prolongamento, um nível só: needOf não volta a olhar para trás).
  // (2.ª revisão independente, noite 11.) `reducedBefore` = a diferença POSSÍVEL (sobe o que chega em todas as leituras);
  // `reducedBeforeSure` = o repouso anterior ficou abaixo do mínimo de TODAS as leituras e só podia ser um repouso reduzido
  // (o PSV a seguir cabia já reduzido) — só então um 2.º repouso abaixo do mínimo é curto de certeza. E só conta o repouso
  // antes de um PSV: antes de um escritório ou de uma assistência em casa a lei não fixa mínimo (ORO.FTL.235(a)/(b)), logo
  // não há repouso reduzido nenhum.
  // (5.ª revisão independente, M3 e M5.) Quando o mínimo do repouso anterior depende da leitura da assistência em casa
  // ('standbyHome'): na leitura que pede mais (a do último serviço verdadeiro) ele pode ter sido um repouso reduzido → este
  // pode aumentar pela diferença; na leitura do piso cumpriu → NÃO foi um repouso reduzido de certeza.
  let reducedBefore = 0, reducedBeforeSure = false;
  if (deep) {
    const pp = before(svcs, bs(prev), headOf(svcs, prev))[0] || null;
    if (pp && pp.end && pp.ra && pp.blk !== prev.blk) {
      const head = headOf(svcs, prev);
      const rq = requirementAfter(svcs, pp, head, false, lvl + 1);
      const rqd = lvl === 0 ? requirementAfter(svcs, pp, head, true, lvl + 1) : rq;
      // (6.ª passagem.) Também quando a dúvida do repouso anterior é o "+2 h ou +4 h" do prolongamento: na leitura das +4 h
      // ele pode ter sido um repouso reduzido (12 h + 4 h), na das +2 h outro (12 h + 2 h) — a banda vê-se em CADA leitura,
      // com as horas do prolongamento dessa leitura (`incHiMin` / `incMin`), e fica a maior diferença possível.
      const sbRead = rqd.doubtKind === 'standbyHome' && !rqd.specialFloor;
      const src = sbRead ? rqd : rq;
      const topMin = sbRead ? Math.max(rq.requiredMin, rqd.hiMin) : rq.requiredMin;
      const lowMin = sbRead ? Math.min(rq.loMin, rqd.loMin) : rq.loMin;
      const incLo = incOf(src), incHi = src.incHiMin != null ? src.incHiMin : incLo;
      const preRest = restMins(pp, head);
      if (blockHasFdp(svcs, prev)) {
        const bHi = reducedBand(preRest, topMin, rq.ref, incHi);
        const bLo = lowMin < topMin ? reducedBand(preRest, lowMin, rq.ref, incLo) : null;
        const diff = Math.max(bHi ? bHi.diffMin : 0, bLo ? bLo.diffMin : 0);
        if (diff > 0) {
          reducedBefore = diff; hiMin += diff;
          const sure = preRest < lowMin ? bLo || reducedBand(preRest, lowMin, rq.ref, incLo) : null;
          reducedBeforeSure = !!(sure && nextFitsReduced(svcs, head, sure.diffMin, true));
        }
      }
    }
  }
  // A ASSISTÊNCIA EM CASA (sem chamada) ENTRE O ÚLTIMO SERVIÇO VERDADEIRO (D) E O PSV (4.ª revisão independente, noite 11).
  // O repouso antes do PSV conta do fim da assistência (ORO.FTL.105(21)) e é "in accordance with ORO.FTL.235" (CS
  // FTL.1.225(b)(4)), mas a assistência em casa não é período de serviço para o 235 (ORO.FTL.225(c) a contrario; EASA FAQ
  // 47630). Leitura A: o "serviço precedente" é D → o mínimo de D. Leitura B: não há serviço para medir → o piso. Os textos
  // não escolhem (fixa-o o esquema da companhia, ORO.FTL.225(f)(3)) e a app também não:
  //   · se depois de D já houve um repouso com o mínimo de D (antes da assistência, ou entre duas), chega o piso;
  //   · senão o mínimo fica entre o piso e o de D → incerto ('standbyHome');
  //   · (2026-11-12, o Nuno: "tem é que seguir a lei".) Na leitura B o repouso depois da assistência é SÓ o piso do sítio
  //     (12 h na base, 10 h fora). O que vinha de D — as horas do PROLONGAMENTO (ORO.FTL.205(d)(1)), os pisos de 14 h (CS
  //     FTL.1.235(b)(3)(ii), fuso; CS FTL.1.205(c)(6), repouso a bordo) — nessa leitura era do repouso logo a seguir a D, e a
  //     app não julga o repouso antes de uma assistência. Antes (4.ª e 5.ª revisões) esse piso levava essas horas e a app
  //     dizia "curto" abaixo dele: era uma leitura da app ("em algum lado falta um repouso"), não o texto → agora incerto
  //     entre o piso e o mínimo de D, curto só abaixo do piso.
  // Vale igual com a assistência no mesmo bloco de D (mesmo dia) ou num bloco só dela (dias seguintes).
  // UM SERVIÇO SEM HORA DE FIM logo antes da série de assistências ou de serviços em terra (2026-11-13): o mínimo pode
  // medir-se por ele (a leitura do último serviço verdadeiro; as horas a mais de um voo) e dele não se sabe quanto durou nem
  // quanto repouso houve a seguir → `openIso` = o dia desse serviço: quem lê dá "incerto" ('noEnd'), sem teto. Antes a cadeia
  // parava ali e ficava o piso, "certo".
  // O TETO desse mínimo (2026-11-12, R8; o Nuno: "a lei é que está certa"). Sem a hora de fim não se sabe quanto durou o
  // serviço, mas a lei limita-o: o período de serviço começa na apresentação e acaba quando o tripulante fica livre de todos
  // os serviços (ORO.FTL.105(11)) — não pode ser mais longo do que o tempo da apresentação dele ao fim do último serviço antes
  // do repouso que se julga (`untilMs`). O mínimo a seguir é esse período ou o piso (ORO.FTL.235(a)(1)/(b); no máximo as 14 h
  // da CS FTL.1.235(b)(3)(ii) e da CS FTL.1.205(c)(6)), mais as horas de um prolongamento (no máximo 4 h, ORO.FTL.205(d)(1)) e
  // o aumento depois de um repouso talvez reduzido antes dele (CS FTL.1.235(c)(3)). Um repouso acima deste teto chega em
  // QUALQUER leitura → já não é incerto. Sem o fim do serviço de antes dele (ou fundo de mais na cadeia) não há teto: null.
  const openCap = (pp, untilMs) => {
    if (lvl > 1) return null;
    const t0 = +(pp.bStart || pp.start);
    let diff = 0;
    const ppp = before(svcs, pp.bStart || pp.start, headOf(svcs, pp))[0] || null;
    if (ppp) {
      if (!ppp.end || !ppp.ra) return null;
      const rq = requirementAfter(svcs, ppp, headOf(svcs, pp), true, lvl + 1);
      if (rq.openIso) return null;
      diff = Math.max(0, rq.hiMin - Math.round((t0 - +ppp.end) / 60000));
    }
    return Math.max(dutyMins(svcs, t0, untilMs), 840) + 240 + diff;
  };
  const blkEndMs = svcs.filter((x) => x.blk === prev.blk && x.end).reduce((m, x) => Math.max(m, +x.end), 0);
  // `rests` = os repousos conhecidos pelo caminho ({ min, endMs: o fim do serviço de antes dele }); devolve o teto para o
  // repouso que se julga, ou `false` se um desses repousos já cobriu o mínimo do serviço sem fim (não fica dúvida nenhuma).
  const openFor = (pp, rests) => {
    if (rests.some((g) => { const c = openCap(pp, g.endMs); return c != null && g.min >= c; })) return false;
    return { iso: pp.iso, cap: blkEndMs ? openCap(pp, blkEndMs) : null };
  };
  let openIso = null, openCapMin = null;
  let standbyDoubt = false, incMin = extLoCut ? extLoMin : null, specialFloor = false, sbIncHi = null;
  if (deep) {
    const blkAll = svcs.filter((x) => x.blk === prev.blk);
    const tail = blkAll[blkAll.length - 1];
    if (tail && isHomeSb(tail)) {
      const std = stdFloor(ref.ra.inBase);
      if (blkAll.some((x) => !isHomeSb(x))) {
        // D e a assistência no mesmo bloco: não houve repouso nenhum entre os dois. `requiredMin` é o da leitura A; o da
        // leitura B é o piso do sítio (12 h / 10 h), sem as horas de D.
        if (std < loMin) { loMin = std; standbyDoubt = true; incMin = 0; sbIncHi = extMin; }
        specialFloor = floorMin !== std;
      } else {
        // Bloco só de assistência: anda para trás (pode haver várias seguidas) até D, guardando o maior repouso pelo caminho.
        let head = headOf(svcs, prev), best = -1, found = null;
        const rests = [];
        for (let g = 0; g < 40 && head; g++) {
          const pp = before(svcs, head.start, head)[0] || null;
          if (!pp) break;
          // Uma assistência SEM FIM conhecido: não se sabe quanto repouso houve depois dela → não conta, e a cadeia continua
          // para trás (7.ª passagem: a cadeia parava aqui e a dúvida desaparecia).
          if (!pp.end) { if (!isHomeSb(pp)) { const o = openFor(pp, rests); if (o) { openIso = o.iso; openCapMin = o.cap; } break; } head = pp; continue; }
          best = Math.max(best, restMins(pp, head));
          rests.push({ min: restMins(pp, head), endMs: +pp.end });
          if (svcs.some((x) => x.blk === pp.blk && !isHomeSb(x))) { found = { pp, head }; break; }
          head = headOf(svcs, pp);
        }
        if (found) {
          // Com o PSV que se segue à assistência (`next`): dois prolongados com um dia só de assistência pelo meio continuam
          // "consecutivos" (ORO.FTL.205(d)(2); 5.ª revisão independente, M2).
          // … e D com tudo o que o mínimo dele leva — também o aumento de um repouso talvez reduzido ANTES de D (CS 235(c)(3)),
          // como já acontecia com a assistência no mesmo dia de D (6.ª passagem: a resposta mudava com a meia-noite). Também a
          // um nível de fundo (7.ª passagem): é daqui que o prolongado SEGUINTE tira o "+2 h ou +4 h" (needOf), e sem o
          // aumento a opção (i) passava por certa com a assistência num dia próprio.
          const rq = requirementAfter(svcs, found.pp, next || found.head, lvl <= 1, lvl + 1);
          if (best < rq.hiMin) {
            hiMin = Math.max(hiMin, rq.hiMin); standbyDoubt = true;
            specialFloor = rq.floorMin !== std; sbIncHi = rq.incHiMin != null ? rq.incHiMin : incOf(rq);   // as horas de D, só na leitura A
          }
        }
      }
    }
  }
  // UM SERVIÇO EM TERRA QUE É PERÍODO DE SERVIÇO (escritório, formação, assistência no aeroporto) ENTRE D E O PSV (2026-11-12).
  // A EASA lê que o repouso antes de um PSV se mede pelo serviço que vem logo antes ("FDP1 – off duty – DP1 – off duty – DP2 –
  // rest – FDP2", FAQ 47610 — não vinculativa): é o mínimo de baixo. Mas nenhum texto diz se as horas a mais de D — o
  // prolongamento (ORO.FTL.205(d)(1)) ou as 14 h (CS FTL.1.235(b)(3)(ii), CS FTL.1.205(c)(6)) — ainda se pedem a esse repouso:
  // sem nenhum repouso com o mínimo de D desde D → incerto ('groundBetween'), até esse mínimo. Sem horas a mais em D vale a
  // resposta da EASA, como antes. (7.ª passagem.) O AUMENTO de um repouso talvez reduzido antes de D ("the rest period following
  // the reduced rest is extended by the difference", CS FTL.1.235(c)(3)) é também uma hora a mais de D: o mesmo incerto.
  let groundDoubt = false;
  if (deep) {
    const blkG = svcs.filter((x) => x.blk === prev.blk);
    if (blkG.every((x) => isGroundSvc(x.s)) && !blkG.every(isHomeSb)) {
      let head = headOf(svcs, prev), best = -1, d = null;
      const rests = [];
      for (let g = 0; g < 40 && head; g++) {
        const pp = before(svcs, head.start, head)[0] || null;
        if (!pp) break;
        // Um serviço em terra SEM FIM conhecido: não se sabe quanto repouso houve depois dele → não conta, e a cadeia continua.
        if (!pp.end) { if (!isGroundSvc(pp.s)) { const o = openFor(pp, rests); if (o) { openIso = o.iso; openCapMin = o.cap; } break; } head = pp; continue; }
        best = Math.max(best, restMins(pp, head));
        rests.push({ min: restMins(pp, head), endMs: +pp.end });
        if (!svcs.filter((x) => x.blk === pp.blk).every((x) => isGroundSvc(x.s))) { d = pp; break; }
        head = headOf(svcs, pp);
      }
      if (d) {
        const rq = requirementAfter(svcs, d, next || headOf(svcs, prev), lvl <= 1, lvl + 1);
        const extra = (rq.incHiMin != null ? rq.incHiMin : incOf(rq)) > 0 || rq.floorMin !== stdFloor(rq.ref.ra.inBase) || rq.reducedBefore > 0;
        if (extra && best < rq.hiMin && rq.hiMin > hiMin) { hiMin = rq.hiMin; groundDoubt = true; }
      }
    }
  }
  const sameBlk = svcs.filter((x) => x.blk === prev.blk);
  const doubts = sameBlk.map((x) => x.ra && x.ra.legsDoubt).filter(Boolean);
  // Dois serviços do bloco com 10 h ou mais entre eles ('either'): podem ser dois PSV — o precedente seria só o último.
  const eitherIn = sameBlk.some((x) => x.either);
  if (eitherIn) doubts.push({ kind: 'rest', either: true });
  if (doubts.length) {
    if (doubts.some((x) => x.kind === 'rest')) loMin = Math.min(loMin, floorMin);
    if (!ref.ra.extended && doubts.some((x) => x.extMaybe)) hiMin = Math.max(hiMin, requiredMin + 240);   // 205(d)(1)(ii), a mais exigente
  }
  // O REPOUSO ANTES deste bloco veio a seguir a um serviço SEM HORA DE FIM (5.ª passagem; já era assim): pode ter sido um
  // repouso reduzido, e então este aumenta pela diferença (CS FTL.1.235(c)(3)) — sem a hora de fim não se sabe. O teto vem da
  // lei: esse serviço e o repouso a seguir couberam entre a apresentação dele e a deste bloco (`T`); o repouso reduzido tem
  // pelo menos 10 h (CS FTL.1.235(c)(1)), logo o serviço durou no máximo T − 10 h, o mínimo normal dele era no máximo esse
  // tempo (ou 14 h) mais 4 h de prolongamento, e a diferença no máximo isso menos as 10 h. Antes: "certo" pelo mínimo simples.
  if (deep && !openIso) {
    const pp = before(svcs, bs(prev), headOf(svcs, prev))[0] || null;
    if (pp && !pp.end && pp.blk !== prev.blk && !isHomeSb(pp) && blockHasFdp(svcs, prev)) {
      const T = dutyMins(svcs, pp.bStart || pp.start, bs(prev)), rf = REDUCED_REST_AWAY_MIN;
      if (T > rf) { openIso = pp.iso; openCapMin = hiMin + Math.max(T - rf, 840) + 240 - rf; }
    }
  }
  const doubtKind = doubts.length ? (doubts.every((x) => x.either) ? 'breakOrRest' : 'legTimes')
    : (standbyDoubt ? 'standbyHome' : (groundDoubt ? 'groundBetween' : (extLoCut ? (extWhy || 'extPreRest') : (reducedBefore ? 'reducedRestAfter' : null))));
  return { openIso, openCapMin, prevDutyMin, floorMin, requiredMin, extOption, loMin, hiMin, ref, doubtKind, reducedBefore, reducedBeforeSure, incMin, incHiMin: standbyDoubt && sbIncHi != null ? sbIncHi : (extLoCut ? extMin : null), specialFloor };
};

// O REPOUSO REDUZIDO (ORO.FTL.235(c) · CS FTL.1.235(c) — 2026-11-11, noite 10). Um repouso abaixo do mínimo do 235(a)/(b) mas
// com pelo menos 12 h na base / 10 h fora ((c)(1)) é legal se a companhia tiver repouso reduzido, com gestão do risco de fadiga
// ((c)(2)); a app não o sabe → não é "curto" em todas as leituras. Devolve { floorMin, diffMin } (a diferença para o mínimo
// normal: o repouso seguinte aumenta-a, (c)(3), e o PSV seguinte reduz-se nela, (c)(4)) ou null se não se aplica:
//   · só reduz o mínimo do 235(a)/(b): com os pisos de 14 h (fuso, repouso a bordo) o mínimo é outro e fica como estava;
//   · no máximo 2 entre recuperações ((c)(5)): ver reducedSinceRecovery.
// `incMin` = as horas a mais do prolongamento (ORO.FTL.205(d)(1): "os períodos mínimos de repouso … devem ser aumentados"): o
// que aumenta é o mínimo, e nada proíbe que seja o do repouso reduzido — o mínimo reduzido leva as mesmas horas (2026-11-12).
const reducedBand = (actualMin, normalMin, prev, incMin = 0) => {
  if (!prev || !prev.ra) return null;
  const std = prev.ra.inBase ? 720 : 600;
  if (prev.ra.floorMin !== std) return null;
  const floor = (prev.ra.inBase ? REDUCED_REST_BASE_MIN : REDUCED_REST_AWAY_MIN) + Math.max(0, incMin || 0);
  if (!(actualMin < normalMin) || actualMin < floor) return null;
  return { floorMin: floor, diffMin: normalMin - actualMin };
};
// O PSV a seguir a um repouso reduzido reduz-se pela diferença (CS 235(c)(4)): se nem o máximo POSSÍVEL menos a diferença
// chega para o PSV do serviço seguinte, nem como repouso reduzido é legal. Só se sabe quando o bloco seguinte é um serviço só.
// O máximo possível conta com o prolongamento planeado (ORO.FTL.205(d)), que nenhum texto proíbe depois de um repouso reduzido.
// "Após um repouso reduzido não pode ser prestado serviço de voo repartido" (ORO.FTL.220(c)): se o bloco seguinte é um
// repartido CERTO (dois serviços com 3 h ou mais e menos de 10 h entre eles), nunca cabe. Com 10 h ou mais entre eles ('either')
// podem ser dois PSV: conta o 1.º serviço.
// (Verificação de 2026-11-12.) O repartido só é CERTO entre dois serviços de VOO: o intervalo é "within a flight duty period"
// (ORO.FTL.105(6)). Uma assistência em casa (que nem é período de serviço para o repouso), um escritório ou uma formação seguidos
// de um voo no mesmo dia não são um PSV repartido de certeza — antes contavam como tal e o repouso saía "curto" em vez de incerto.
const isFlightSvc = (x) => ((x && x.s && x.s.kind) || 'flight') === 'flight';
// `strict` (2.ª revisão independente): para dizer que o repouso de antes "só podia ser um repouso reduzido" o bloco tem de
// caber DE CERTEZA — um repartido só possível (escritório ou assistência e voo com 3 h ou mais pelo meio) já não serve.
const nextFitsReduced = (svcs, next, diffMin, strict = false) => {
  if (!next || !next.ra) return true;
  const blk = svcs.filter((x) => x.blk === next.blk);
  // (3.ª revisão independente, R7.) … mas só ANTES de um voo: o intervalo é "within a flight duty period" (ORO.FTL.105(6)) e o
  // PSV acaba no último setor (105(12)) — um escritório 3 h depois do último voo não faz um repartido.
  if (strict && blk.some((x, i) => i > 0 && x.joinGapMin != null && x.joinGapMin >= 180 && blk.slice(i).some(isFlightSvc))) return false;
  if (blk.some((x, i) => i > 0 && !x.either && x.joinGapMin != null && x.joinGapMin >= 180 && isFlightSvc(x) && isFlightSvc(blk[i - 1]))) return false;
  // (Revisão independente, 2026-12-27, achado 4; golden "depois da meia-noite: … com um escritório às 00:30…".) O PSV acaba no último setor
  // (ORO.FTL.105(12)): o que vem depois do último voo não conta para ele. Media-se até ao último serviço do bloco e, se era um escritório,
  // desistia da conta ("cabe"): um escritório depois do voo fazia caber um PSV que não cabia.
  const first = blk[0], last = blk.filter((x) => x.ra && x.ra.psvMin != null).pop() || blk[blk.length - 1];
  const whole = blk.every((x) => x === first || !x.either);   // um PSV só (serviços pegados) ou o 1.º de dois
  const end = whole ? last : first;
  if (!first.ra || !end.ra || end.ra.psvMin == null || first.ra.psvMaxHiMin == null) return true;
  const psvMin = dutyMins(svcs, first.start, end.start) + end.ra.psvMin;
  const maxMin = Math.max(first.ra.psvMaxHiMin, first.ra.psvExtMaxMin != null ? first.ra.psvExtMaxMin : 0);
  return psvMin <= maxMin - diffMin;
};
// O veredicto do repouso com as duas leituras: curto só abaixo do mínimo de todas, certo só acima de todas, no meio incerto.
// "There is a maximum of 2 reduced rest periods between 2 recurrent extended recovery rest periods" (CS FTL.1.235(c)(5)): quantos
// repousos (talvez) reduzidos há ANTES do bloco de `prev`, desde a última recuperação — "36 horas, incluindo 2 noites locais"
// (ORO.FTL.235(d)). Com 2, um 3.º não é legal em nenhuma leitura.
const RECOVERY_MIN = 36 * 60;
const incOf = (req) => (req.incMin != null ? req.incMin : Math.max(0, req.requiredMin - Math.max(req.prevDutyMin, req.floorMin)));
// HÁ UMA RECUPERAÇÃO entre `from` e `to`? "36 horas, incluindo 2 noites locais" (ORO.FTL.235(d)), num período LIVRE de
// serviço — a reserva não é repouso (ORO.FTL.105(21)), mas basta um troço contínuo antes, depois ou entre reservas (2.ª revisão
// independente, noite 11). Uma reserva SEM horas não se sabe quando foi: conta a leitura mais favorável (o troço antes vai
// até ao fim desse dia, o de depois começa no início dele) — "não há recuperação" só quando não há em nenhuma leitura.
const recoveryIn = (svcs, from, to, fromStart = null) => {
  const day0 = (iso, add = 0) => { const x = new Date(iso + 'T00:00:00'); x.setDate(x.getDate() + add); return x; };
  const cuts = [];
  for (const r of (svcs.reserves || [])) {
    const a = r.start || day0(r.iso, 1), b = r.start ? (r.end || r.start) : day0(r.iso);   // o troço antes acaba em a; o de depois começa em b
    // Com horas: conta se COMEÇA dentro do intervalo, mesmo que só acabe depois de `to` (o tripulante foi chamado a meio dela:
    // o troço livre acaba no início dela — 3.ª revisão independente). Uma que começou antes de `from` e ENVOLVE o serviço
    // anterior (começou antes dele: `fromStart`) lê-se como acabada com esse serviço. Mas uma que começou DURANTE esse serviço
    // (no pós-voo, por exemplo) e continua depois dele não é repouso: o troço livre só começa quando ela acaba (5.ª revisão
    // independente, M4). Sem horas: o dia inteiro fora do intervalo não conta.
    if (r.start && +a < +from && fromStart != null && +a > +fromStart && r.end && +r.end > +from) { cuts.push({ a: from, b: r.end, k: +from }); continue; }
    if (r.start ? (+a < +from || +a >= +to) : (+a <= +from || +b >= +to)) continue;
    cuts.push({ a, b, k: r.start ? +r.start : +day0(r.iso) + 12 * 3600000 });
  }
  // Um serviço SEM apresentação também não é repouso: do mais tardar a que pode ter começado (os calços) até ao fim dele.
  for (const e of (svcs.est || [])) {
    if (+e.end <= +from || +e.off >= +to) continue;
    cuts.push({ a: e.off, b: e.end, k: +e.off });
  }
  cuts.sort((x, y) => x.k - y.k);
  const ok = (s, e) => (+e - +s) >= RECOVERY_MIN * 60000 && localNightsIn(s, e) >= 2;
  let s = from;
  for (const c of cuts) {
    if (ok(s, +c.a < +to ? c.a : to)) return true;
    if (+c.b > +s) s = c.b;
  }
  return ok(s, to);
};
const reducedSinceRecovery = (svcs, prev) => {
  let n = 0, head = headOf(svcs, prev);
  for (let guard = 0; guard < 80 && head; guard++) {
    const pp = before(svcs, head.start, head)[0] || null;
    if (!pp || !pp.end || !pp.ra) break;
    const rest = restMins(pp, head);
    if (rest >= RECOVERY_MIN && recoveryIn(svcs, pp.end, head.start, pp.bStart || pp.start)) break;   // uma recuperação: a conta recomeça
    // Só conta o que podia mesmo ser um repouso reduzido: antes de um PSV (ORO.FTL.235(a)/(b)), na banda, e com o PSV seguinte
    // a caber (senão foi só uma infração).
    if (blockHasFdp(svcs, head)) {
      const rq = requirementAfter(svcs, pp, head);
      const band = (rest < rq.loMin && !rq.reducedBefore) ? reducedBand(rest, rq.loMin, rq.ref || pp, incOf(rq)) : null;
      // (3.ª revisão independente, R4.) Só conta o que foi um repouso reduzido DE CERTEZA (`strict`): se o bloco seguinte pode
      // ser um repartido, esse repouso foi só curto (ORO.FTL.220(c)) e não gasta um dos dois.
      if (band && nextFitsReduced(svcs, head, band.diffMin, true)) n++;
    }
    head = headOf(svcs, pp);
  }
  return n;
};
const restVerdict = (actualMin, req, nightsShort, svcs = null, prev = null, next = null, nightsSure = true, depth = 0) => {
  // As noites locais da rotação faltam, mas entre o regresso e este PSV houve um serviço em terra e a lei não diz se ainda se
  // pedem (ver rotationNightsInfo): pelas horas decide-se como sempre; só um "certo" pelas horas passa a incerto.
  if (nightsShort && !nightsSure) {
    const hv = restVerdict(actualMin, req, false, svcs, prev, next, true, depth);
    return hv.status === 'ok' ? { ...hv, status: 'unc', kind: 'rotationNights' } : hv;
  }
  // (O repouso a seguir a um repouso reduzido AUMENTA pela diferença, CS 235(c)(3): não pode ser outra vez reduzido — com
  // `reducedBeforeSure` (o anterior só podia ser um repouso reduzido) um repouso abaixo do mínimo é curto em todas as leituras.)
  if (!nightsShort && actualMin < req.loMin && prev && !req.reducedBeforeSure) {
    const band = reducedBand(actualMin, req.loMin, req.ref || prev, incOf(req));
    if (band && nextFitsReduced(svcs || [], next, band.diffMin) && reducedSinceRecovery(svcs || [], prev) < 2) return { status: 'unc', kind: 'reducedRest', requiredMin: req.loMin, reducedFloorMin: band.floorMin, diffMin: band.diffMin };
  }
  if (nightsShort || actualMin < req.loMin) return { status: 'bad', requiredMin: req.loMin };
  // Falta a hora de fim de um serviço de que o mínimo pode depender (ver `openIso`): acima do piso, incerto — até ao teto que
  // a lei dá a esse mínimo (`openCapMin`); a partir dele chega em qualquer leitura.
  if (req.openIso) {
    const top = req.openCapMin != null ? Math.max(req.hiMin, req.openCapMin) : null;
    if (top != null && actualMin >= top) return { status: 'ok', requiredMin: top };
    return { status: 'unc', kind: 'noEnd', requiredMin: req.loMin, estIso: req.openIso, ...(top != null ? { requiredHiMin: top } : {}) };
  }
  if (actualMin < req.hiMin) return { status: 'unc', kind: req.doubtKind || 'legTimes', requiredMin: req.loMin, requiredHiMin: req.hiMin };
  return { status: 'ok', requiredMin: req.hiMin };
};

// CS FTL.1.235(b)(3)(i) e (4): de volta à base depois de uma ROTAÇÃO (serviços com repouso fora da base) com 4 h de fuso ou
// mais, o repouso mínimo é em NOITES LOCAIS (tabela pela maior diferença e pelo tempo desde a apresentação para o 1.º PSV
// da rotação até ao regresso — GM1 CS FTL.1.235(b)(3)); e entre uma rotação para oeste e outra para leste (ou o inverso),
// pelo menos 3 noites locais na base. Devolve as noites exigidas (0 = a regra não se aplica).
// (5.ª revisão independente, E1 e E5.) Com uma ASSISTÊNCIA EM CASA pelo meio: o que conta é o serviço que fechou a rotação,
// não a assistência — "the minimum rest is as specified in the following table" (CS FTL.1.235(b)(3)(i)) e o repouso é um
// período "continuous, uninterrupted … free of all duties, standby and reserve" (ORO.FTL.105(21)): as noites têm de caber
// num só repouso, e a assistência interrompe-o. Se entre o regresso e a assistência (ou entre duas) já houve um repouso com
// essas noites, estão dadas; senão continuam a ser pedidas ao repouso depois dela. Num hotel (assistência fora da base) não
// há noites "na base" a pedir.
// (6.ª passagem.) Com um serviço EM TERRA que é período de serviço (formação, escritório, assistência no aeroporto) pelo meio,
// num dia próprio: a EASA lê que o repouso antes de um PSV se mede pelo serviço que vem logo antes ("FDP1 – off duty – DP1 –
// off duty – DP2 – rest – FDP2", FAQ 47610), e a CS FTL.1.235(b)(3)(i) não diz se as noites da rotação ainda se pedem a esse
// repouso → `sure` = false: quem lê dá "incerto", não "certo" nem "curto". O mesmo só com assistência em casa pelo meio
// (2026-11-12, a regra sem exceção: na leitura do piso o repouso depois dela é só o piso; antes a app dizia "curto"). No
// MESMO dia do regresso, um serviço em terra que é período de serviço faz parte do mesmo período: conta o último serviço que
// voa do bloco, e as noites pedem-se de certeza; se o bloco acaba numa assistência em casa, ficam incertas.
// Devolve { n: noites exigidas (0 = nenhuma), sure }.
const rotationNightsInfo = (svcs, prev, next = null) => {
  if (!prev || !prev.ra) return { n: 0, sure: true };
  const blk = svcs.filter((x) => x.blk === prev.blk);
  const fly = blk.filter((x) => !isGroundSvc(x.s) && x.ra);
  if (fly.length) return { n: rotationNightsOf(svcs, isGroundSvc(prev.s) ? fly[fly.length - 1] : prev, next), sure: !isHomeSb(prev) };
  if (!prev.ra.inBase) return { n: 0, sure: true };
  // Bloco só de serviços em terra: anda para trás até ao último bloco com um serviço que voa, guardando as noites pelo caminho.
  let head = headOf(svcs, prev), best = 0, d = null;
  for (let g = 0; g < 40 && head; g++) {
    const pp = before(svcs, head.start, head)[0] || null;
    if (!pp) break;
    // Um serviço SEM FIM conhecido: não se sabe quanto repouso houve depois dele → essas noites não contam, e a cadeia continua
    // para trás (7.ª passagem: parava aqui, as noites deixavam de se pedir e o "Repouso até" discordava das outras vistas).
    if (!pp.end) { head = pp; continue; }
    if ((svcs.est || []).some((e) => +e.end > +pp.end && +e.end <= +head.start)) break;   // um serviço sem apresentação pelo meio: não se sabe
    best = Math.max(best, localNightsIn(pp.end, head.start));
    const pb = svcs.filter((x) => x.blk === pp.blk);
    const tr = pb.filter((x) => !isGroundSvc(x.s) && x.ra);
    if (tr.length) { d = tr[tr.length - 1]; break; }
    head = headOf(svcs, pp);
  }
  if (!d) return { n: 0, sure: true };
  const need = rotationNightsOf(svcs, d, next);
  return best >= need ? { n: 0, sure: true } : { n: need, sure: false };
};
const rotationNights = (svcs, prev, next = null) => rotationNightsInfo(svcs, prev, next).n;
const rotationNightsOf = (svcs, prev, next = null) => {
  if (!prev || !prev.ra || !prev.ra.inBase) return 0;
  const idx = svcs.indexOf(prev);
  // Um serviço SEM apresentação que acabou na base entre dois serviços da linha fechou a rotação ali (5.ª revisão independente).
  const homeBetween = (a, b) => (svcs.est || []).some((e) => e.away === false && +e.end > +(a.end || a.start) && +e.end <= +b.start);
  let j = idx;
  while (j > 0 && svcs[j - 1].ra && svcs[j - 1].ra.inBase === false && !homeBetween(svcs[j - 1], svcs[j])) j--;
  const rot = svcs.slice(j, idx + 1);
  const dir = (arr) => { let best = 0; for (const v of arr) { const t = (v.ra && v.ra.tzSignedH) || 0; if (Math.abs(t) > Math.abs(best)) best = t; } return best; };
  let req = 0;
  const a = rot.length > 1 ? dir(rot) : 0;
  if (Math.abs(a) >= 4 && prev.end) {
    const elapsedH = (+prev.end - +rot[0].start) / 3600000;
    req = computeTimeZoneRest({ diffH: Math.abs(a), elapsedH }).nights || 0;
  }
  if (next) {
    const nrot = [next];
    for (let k = svcs.indexOf(next); k >= 0 && k + 1 < svcs.length && svcs[k].ra && svcs[k].ra.inBase === false && !homeBetween(svcs[k], svcs[k + 1]); k++) nrot.push(svcs[k + 1]);
    const b = nrot.length > 1 ? dir(nrot) : 0;
    if (Math.abs(a) >= 4 && Math.abs(b) >= 4 && Math.sign(a) !== Math.sign(b)) req = Math.max(req, 3);
  }
  return req;
};

// UM SERVIÇO SEM APRESENTAÇÃO entre `prev` e `first` (o calendário nem sempre a traz; ou a 2.ª metade de um serviço partido em
// dois sem a hora dela): está fora da linha do repouso, mas existe — o repouso antes de `first` conta do fim DELE. O repouso
// real sabe-se; o mínimo não (não se sabe quanto durou nem onde acabou): curto só abaixo do mínimo mais baixo possível, senão
// incerto ('noReport'). null se não há nenhum. (2.ª revisão independente, noite 11: o Início e as Estatísticas saltavam-no.)
// (5.ª revisão independente, E3.) … e também quando ANTES de `first` só há assistência em casa e o último serviço verdadeiro
// antes dela é um sem apresentação (`estBeforeStandby`): a regra da assistência mede-se por esse serviço, e dele não se sabe
// quanto durou.
const estBeforeStandby = (est, svcs, prev, first) => {
  if (!prev || !prev.end || !isHomeSb(prev)) return null;
  const { d, head } = sbChain(svcs, prev);
  if (!head) return null;
  // Depois de `d` só há assistências: um serviço sem apresentação que acabe depois dele e antes da ÚLTIMA assistência (antes
  // da cadeia ou entre duas) é o último serviço verdadeiro.
  const e0 = (est || []).filter((e) => +e.end <= +prev.start && (!d || +e.end > +(d.end || d.start))).sort((a, b) => +b.end - +a.end)[0];
  if (!e0) return null;
  const base = { prevIso: prev.iso, nextIso: first.iso, estIso: e0.iso };
  // O repouso conta do fim da assistência (ORO.FTL.105(21)); com o voo a apresentar-se DURANTE ela, o que houve antes dela — nunca um
  // número negativo (`restBetween`).
  const actualMin = restBetween(prev, first);
  if (!blockHasFdp(svcs, first)) return { ...base, status: 'na', kind: 'notFdp', actualMin, requiredMin: null };
  // Curto só abaixo do piso de todas as leituras: o do sítio (12 h na base, 10 h fora — também o mínimo do repouso reduzido,
  // CS FTL.1.235(c)(1)); sem sítio conhecido, 10 h. Acima disso, incerto: falta a apresentação desse serviço.
  const floor = prev.placed ? stdFloor(prev.ra.inBase) : REDUCED_REST_AWAY_MIN;
  return actualMin < floor ? { ...base, status: 'bad', actualMin, requiredMin: floor } : { ...base, status: 'unc', kind: 'noReport', actualMin };
};
// … E UM SERVIÇO SEM APRESENTAÇÃO POR BAIXO DO INÍCIO DO BLOCO DE `prev` (2.ª revisão independente, A6; golden "sem apresentação:
// escritório a começar durante o voo"). Um serviço em terra que começa DURANTE um voo de que só se sabem os calços está no sítio
// desse voo (buildLine, "o sítio") — e o período de serviço começou na apresentação DELE, que não se sabe (ORO.FTL.105(11)): o
// mínimo a seguir (ORO.FTL.235(a)(1)/(b): "o serviço precedente ou 12 h/10 h") não se sabe. De certo, só que o período durou pelo
// menos dos calços de saída ao fim do bloco. Media-se só pelo escritório: "Sim" com 10 h onde o período tinha 15 h ou mais.
const estUnder = (est, svcs, prev) => {
  if (!prev || !prev.end || !(est || []).length) return null;
  const head = headOf(svcs, prev), b0 = +(head.bStart || head.start);
  let e = null;
  // (À mesma hora dos calços de saída também: a apresentação foi antes deles. E com os calços DEPOIS de o bloco começar — o voo dentro
  // das horas de um escritório: a apresentação dele pode ter sido antes do escritório, e depois de um serviço sem apresentação nunca
  // há "cumprido" (`estBefore`): juntar o escritório não tira a dúvida. Golden "sem apresentação: voo dentro das horas…".)
  const bE = Math.max(+prev.end, prev.bEnd || 0);
  for (const x of est) if (+x.end > b0 && +x.off < bE && (!e || +x.off < +e.off)) e = x;
  if (e) return e;
  // … OU ANTES DELE, NO MESMO DIA, SEM UM REPOUSO PELO MEIO (`apart`; golden "sem apresentação: escritório 30 min depois do voo"). Dois
  // serviços conhecidos do mesmo dia com menos do que o repouso mínimo entre eles ficam no mesmo bloco (buildLine): não houve um
  // repouso, e o período conta da apresentação do primeiro. Um serviço sem apresentação está fora da linha, e o bloco contava só de si:
  // "Sim, de 10 h" depois de um dia de 15 h. Do mínimo depois dele só se sabe o piso — 12 h (o maior dos dois sítios) ou o que durou
  // dos calços ao fim: com menos do que isso entre os dois não se sabe se o período começou na apresentação dele. Não antes de uma
  // assistência em casa (tem a sua regra: `estBeforeStandby`).
  // (Revisão independente, 2026-12-27, achado 5; golden "depois da meia-noite: véspera sem apresentação…".) … E DA VÉSPERA, a menos de 3 h de um
  // serviço que não é PSV: continua o período dele, como com um serviço conhecido (`GROUND_BREAK_MIN`, buildLine).
  // (2.ª volta; golden "… e com um voo às 12:00 a seguir ao escritório".) … mas não se o bloco já tem um PSV que começa DEPOIS de esses serviços
  // acabarem: um PSV não se junta ao período da véspera e conta desde o 1.º serviço do seu dia (`dutyFrom`, buildLine) — a apresentação que
  // falta não entra na conta. Por cima deles, sim: não houve um minuto livre desde a véspera.
  if (isHomeSb(head)) return null;
  const mB = svcs.filter((x) => x.blk === head.blk), f1 = mB.findIndex((x) => x.fdp);
  const apartFdp = f1 > 0 && mB.slice(0, f1).every((x) => x.end && +x.end <= +mB[f1].start);
  const eveGap = head.fdp || apartFdp ? 0 : GROUND_BREAK_MIN;
  for (const x of est) if (+x.end <= b0 && minsBetween(x.end, b0) < (x.iso === head.iso ? Math.max(stdFloor(true), x.dutyLowMin) : eveGap) && (!e || +x.off < +e.off)) e = x;
  return e ? { ...e, apart: true } : null;
};
const estBefore = (est, svcs, prev, first) => {
  const eb = (est || []).filter((e) => +e.end <= +first.start && (!prev || +e.end > +(prev.end || prev.start))).sort((a, b) => +b.end - +a.end)[0];
  if (!eb) {
    const eu = estUnder(est, svcs, prev);
    if (!eu) return estBeforeStandby(est, svcs, prev, first);
    // (O sítio sabe-se: é o do voo — `placed`.)
    const base = { prevIso: prev.iso, nextIso: first.iso, estIso: eu.iso, ...(prev.placed && prev.ra ? { place: prev.ra.inBase ? 'base' : 'away' } : {}) };
    const actualMin = restBetween(prev, first);
    if (!blockHasFdp(svcs, first)) return { ...base, status: 'na', kind: 'notFdp', actualMin, requiredMin: null };
    // Curto já pela conta do bloco sozinho → curto de certeza (com o período a começar mais cedo o mínimo só sobe): fica essa conta.
    if (pairOne(svcs, prev, first).v.status === 'bad') return null;
    // Curto só abaixo do mínimo de todas as leituras (como abaixo): o período teve pelo menos dos calços de saída ao fim do bloco
    // (à parte — `apart` — pode não ser o mesmo período: fica só o piso).
    const lowMin = eu.apart ? eu.floorLowMin : Math.max(eu.floorLowMin, dutyMins(svcs, eu.off, prev.end));
    return actualMin < Math.min(lowMin, REDUCED_REST_AWAY_MIN) ? { ...base, status: 'bad', actualMin, requiredMin: lowMin } : { ...base, status: 'unc', kind: 'noReport', actualMin };
  }
  const base = { prevIso: eb.iso, nextIso: first.iso, estIso: eb.iso };
  const actualMin = Math.round((+first.start - +eb.end) / 60000);
  if (!blockHasFdp(svcs, first)) return { ...base, status: 'na', kind: 'notFdp', actualMin, requiredMin: null };
  // "Curto" só abaixo do mínimo de TODAS as leituras: sem a apresentação não se sabe onde nem quanto durou o serviço, e
  // com 10 h ou mais (o mínimo do repouso reduzido fora da base, CS FTL.1.235(c)(1)) o repouso pode ser legal → incerto.
  const lowMin = Math.max(eb.floorLowMin, eb.dutyLowMin);
  // No MESMO dia e a menos de um repouso (10 h) pode ser o mesmo PSV — um intervalo (ORO.FTL.105(6)) ou um posicionamento
  // antes do voo (ORO.FTL.215(a)), como o motor lê dois serviços do mesmo dia: ali não há um repouso para ser curto, e o
  // repouso antes do PSV (antes do serviço sem apresentação) não se sabe quando acabou → incerto (3.ª revisão independente).
  if (eb.iso === first.iso && actualMin < SHORTEST_REST_MIN) {
    // … mas esse repouso tem um TETO: do fim do serviço anterior (de outro dia) aos calços dele. Abaixo das 10 h é curto em
    // qualquer leitura — um serviço à parte (então curto é o que se segue) ou a 1.ª metade deste PSV (4.ª revisão).
    const capMin = (prev && prev.end && prev.iso !== eb.iso) ? Math.round((+eb.off - +prev.end) / 60000) : null;
    if (capMin != null && capMin >= 0 && capMin < REDUCED_REST_AWAY_MIN) return { ...base, prevIso: prev.iso, status: 'bad', actualMin: capMin, requiredMin: REDUCED_REST_AWAY_MIN };
    return { ...base, status: 'unc', kind: 'noReport', actualMin };
  }
  return actualMin < Math.min(lowMin, REDUCED_REST_AWAY_MIN) ? { ...base, status: 'bad', actualMin, requiredMin: lowMin } : { ...base, status: 'unc', kind: 'noReport', actualMin };
};

// O VEREDICTO DO REPOUSO ENTRE `a` (o último serviço a começar antes) E O BLOCO DE `b`, numa linha — a conta que as três vistas
// (Início, Simulação, Estatísticas) faziam cada uma por si. Devolve o veredicto (`v`), o mínimo (`req`), o repouso real e os
// campos que os ecrãs mostram (`x`).
const pairOne = (svcs, a, b) => {
  // O PSV apresenta-se durante uma assistência em casa que vem COLADA a outro serviço (não se juntam: ver buildLine): o repouso
  // que houve antes dele é o que houve antes da assistência — não um número negativo (`restBetween`).
  const actualMin = restBetween(a, b);
  const req = requirementAfter(svcs, a, b);
  const nInfo = rotationNightsInfo(svcs, a, b), nightsRequired = nInfo.n;
  const nightsActual = nightsRequired ? localNightsIn(a.end, b.start) : null;
  const v = restVerdict(actualMin, req, nightsRequired > 0 && nightsActual < nightsRequired, svcs, a, b, nInfo.sure);
  const rf = req.ref || a;   // o último serviço do bloco que não é assistência em casa: o sítio e o motivo são os dele
  return { v, req, actualMin, x: { floorMin: req.floorMin, prevDutyMin: req.prevDutyMin, place: rf.ra.inBase ? 'base' : 'away', reason: rf.ra.reason, extOption: req.extOption, nightsRequired: nightsRequired || null, nightsActual } };
};
// … E NAS DUAS LEITURAS DE UMA BIFURCAÇÃO (assistência em casa logo antes de um PSV, ver buildLine). "Curto" só se é curto nas
// duas; "certo" só se é certo nas duas; senão incerto.
//   · O par é a própria bifurcação (na linha da chamada `b` não começa um bloco: vem atrás da assistência): sem chamada o
//     repouso é curto; com chamada o repouso antes do PSV é o de antes da assistência. Se esse também é curto → curto; senão
//     incerto ('standbyCall'). Sem nada antes da assistência, ou sem o fim do que veio antes, não se sabe → incerto.
//   · Outro par qualquer: o mínimo pode mudar com a leitura de uma bifurcação ANTERIOR — na da chamada, o repouso antes do
//     voo foi o de antes da assistência, e dele dependem o aumento depois de um repouso talvez reduzido (CS FTL.1.235(c)(3)),
//     o "+2 h ou +4 h" do prolongamento (ORO.FTL.205(d)(1)) e a conta dos repousos reduzidos ((c)(5)).
const mergePair = (p, q) => {
  const a = p.v, c = q.v, hiOf = (x) => (x.requiredHiMin != null ? x.requiredHiMin : x.requiredMin);
  if (a.status === c.status && (a.kind || null) === (c.kind || null) && a.requiredMin === c.requiredMin && hiOf(a) === hiOf(c)) return p;
  if (a.status === 'bad' && c.status === 'bad') return a.requiredMin <= c.requiredMin ? p : q;   // o mínimo de todas as leituras
  if (a.status === 'ok' && c.status === 'ok') return a.requiredMin >= c.requiredMin ? p : q;     // o que chega em todas
  if (a.status === 'unc' && c.status === 'bad') return p;
  if (c.status === 'unc' && a.status === 'bad') return q;
  if (a.status === 'unc' && c.status === 'unc' && (a.kind || null) === (c.kind || null)) return hiOf(a) >= hiOf(c) ? p : q;
  const u = [a, c].find((x) => x.status === 'unc' && x.requiredHiMin != null);
  const kind = u ? u.kind : (p.req.extOption !== q.req.extOption ? 'extAfterStandby' : 'reducedRestAfter');
  return { ...p, v: { status: 'unc', kind, requiredMin: Math.min(p.req.loMin, q.req.loMin), requiredHiMin: Math.max(p.req.hiMin, q.req.hiMin) } };
};
// A LEITURA "O VOO FOI ATRIBUÍDO DURANTE A ASSISTÊNCIA X" — X é uma assistência em casa anterior à que vem logo antes do PSV, com
// tempo livre pelo meio (não são uma série: são leituras — chamado numa ou noutra). Vale quando, nessa leitura, nada falha:
//   · o tempo de assistência: do início de X à apresentação, no máximo 16 h (CS FTL.1.225(b)(1)) — salvo se entre o fim de X e
//     a apresentação houve um repouso mínimo: "this time period should not count as standby duty" (GM1 CS FTL.1.225 (b));
//     então a assistência foi só a que estava na escala (3.ª revisão independente, R3: o teto das 16 h não via esse repouso);
//   · o repouso de antes de X não é curto. Se X vem COLADA a um serviço verdadeiro (no mesmo bloco, sem um repouso), não houve
//     repouso nenhum antes dela (R6: via-se o repouso de antes desse serviço); se vem colada a outra assistência em casa, a
//     leitura que resta é a da chamada nessa.
// Anda para trás pelas assistências em casa: basta uma leitura que não falhe.
const calledInOk = (L, X, fdpStartMs, depth = 0) => {
  if (!X || !X.end || !X.ra || !isHomeSb(X) || depth > 6) return false;
  const i = L.indexOf(X), p = i > 0 ? L[i - 1] : null;
  const glued = X.blk !== i;
  const earlier = () => { const pp = glued ? p : (before(L, X.start)[0] || null); return !!pp && isHomeSb(pp) && calledInOk(L, pp, fdpStartMs, depth + 1); };
  if (glued) return earlier();
  // (4.ª revisão independente.) … e nesse tempo não pode caber outra assistência INTEIRA (começada e acabada antes da
  // apresentação): o repouso é "free of all duties, standby and reserve" (ORO.FTL.105(21)). A assistência DURANTE a qual o
  // voo se apresenta não conta contra esta leitura (nela o voo já estava atribuído antes).
  const sbBetween = L.some((y) => y !== X && isHomeSb(y) && y.end && +y.start >= +X.end && +y.end <= fdpStartMs);
  const restGiven = !sbBetween && Math.round((fdpStartMs - +X.end) / 60000) >= X.ra.requiredMin;
  if (!restGiven && Math.round((fdpStartMs - +X.start) / 60000) > SB_MAX_OTHER_MIN) return earlier();
  const pp = before(L, X.start)[0] || null;
  if (!pp || !pp.end) return true;
  if (pairOne(L, pp, X).v.status !== 'bad') return true;
  return earlier();
};
// O bloco de `b` é uma bifurcação (na linha da chamada vem atrás de uma assistência)?
const isFork = (svcs, b) => !!(svcs.alt && b.alt && headOf(svcs.alt, b.alt) !== b.alt);
// A leitura da chamada também dá "curto"? Mede-se o repouso de antes da série de assistências: na linha `alt` (todas as
// bifurcações são chamadas) e — se houver bifurcações antes desta — também na linha de base (só esta é chamada; as anteriores
// não): basta uma leitura em que não é curto para não ser curto de certeza (revisão independente: com duas bifurcações
// seguidas, a leitura mista ficava por ver).
const forkCallBad = (svcs, a, b) => {
  const alt = svcs.alt, hC = headOf(alt, b.alt);
  const pC = before(alt, hC.start, hC)[0] || null;
  if (!pC || !pC.end) return false;
  const eb = estBefore(alt.est, alt, pC, hC);
  if (eb) return eb.status === 'bad';
  if (pairOne(alt, pC, hC).v.status !== 'bad') return false;
  if (isHomeSb(pC) && calledInOk(alt, pC, +b.start)) return false;
  const hN = headOf(svcs, a);
  if (!svcs.some((x, i) => x.callFork && i < hN.blk)) return true;
  const pN = before(svcs, hN.start, hN)[0] || null;
  return !!(pN && pN.end) && pairOne(svcs, pN, hN).v.status === 'bad';
};
// MAIS DE 16 H DO INÍCIO DA ASSISTÊNCIA À APRESENTAÇÃO, com menos do que o repouso mínimo depois dela (2026-11-12, "o que diz a
// lei nesses casos?"). Está fora nas duas leituras, mas por regras diferentes: sem chamada a assistência é seguida de um repouso
// do 235 (CS FTL.1.225(b)(4)) e ele é curto; com chamada não é preciso repouso, mas esse tempo conta como assistência (GM1 CS
// FTL.1.225 (b): só não conta se for um repouso mínimo) e ela passa das 16 h ((b)(1)). O veredicto é "curto" e leva o motivo
// certo ('standbyOver16', com as horas de assistência que teriam sido), para o ecrã não afirmar só a 1.ª.
const over16 = (b, v) => ((v && v.status === 'bad' && b && b.sbOver16) ? { ...v, kind: 'standbyOver16', standbyMin: b.sbOver16 } : v);
// O BURACO DE SÍTIO ANTES DO BLOCO DE `b` (sessão Fable 5.2, ponto 8, 2026-11-17). O piso do repouso é do sítio onde COMEÇA o
// PSV seguinte: "before undertaking an FDP starting at home base" — 12 h; "starting away from home base" — 10 h (ORO.FTL.235
// (a)(1)/(b)). Numa escala sem buracos esse sítio é o mesmo onde o serviço anterior acabou (é dele que a app tira o piso). Quando
// o 1.º serviço com sítio do bloco parte de um aeroporto diferente da última chegada e não há nada pelo meio, falta um facto: a
// viagem. "All time spent on positioning shall count as duty period" (ORO.FTL.215(b)): à parte, é um serviço — muda o "serviço
// precedente" e encurta o repouso; depois da apresentação e antes de operar "shall be counted as FDP" (215(a)) — o PSV começou
// mais cedo e noutro sítio. O intervalo que se vê é então o MÁXIMO do repouso que houve, e o mínimo não se sabe: curto só
// abaixo das 10 h (o mínimo de todas as leituras: ORO.FTL.235(b); também o do repouso reduzido, CS FTL.1.235(c)(1)); acima
// disso, incerto ('placeGap'), sem teto — a app não inventa a viagem. A regra do sítio é a da importação e da Simulação
// (data/placeGap.js): até 7 dias; um posicionamento sem rota pelo meio não avisa.
const gapBefore = (svcs, b) => {
  const src = svcs && svcs.src;
  if (!src || !src.duties || !b) return null;
  for (const x of svcs.filter((y) => y.blk === b.blk)) {
    for (const m of (x.members || [{ iso: x.iso, s: x.s }])) {
      if (!apsOfSvc(m.s)) continue;
      return placeGaps(src.duties, m.iso, [m.s]).find((g) => !g.next) || null;   // só o 1.º serviço com sítio do bloco
    }
  }
  return null;
};
// O aeroporto de onde PARTE o bloco de `b`: a partida do seu 1.º serviço com sítio (o mesmo que o `gapBefore` olha), ou null.
const blockDepOf = (svcs, b) => {
  for (const x of svcs.filter((y) => y.blk === b.blk)) {
    for (const m of (x.members || [{ iso: x.iso, s: x.s }])) {
      const aps = apsOfSvc(m.s);
      if (aps) return aps.dep || null;
    }
  }
  return null;
};
const withGap = (svcs, b, out) => {
  const g = gapBefore(svcs, b);
  if (!g) return out;
  const low = REDUCED_REST_AWAY_MIN;
  const unc = { ...out, v: { status: 'unc', kind: 'placeGap', requiredMin: low, gapFrom: g.from, gapDep: g.dep, gapPrevIso: g.prevIso } };
  if (!(out.v.status === 'bad' && out.actualMin < low)) return unc;
  // (Revisão independente, achado 1.) Uma assistência logo antes do voo: na leitura da chamada (CS FTL.1.225(b)(5); no
  // aeroporto, (a)(2)) o repouso que conta é o de ANTES da assistência — e com o buraco pode ter sido noutro sítio (10 h).
  // "Curto" só se também esse ficar abaixo das 10 h; sem nada antes dela, não se sabe.
  if (svcs.alt && b.alt && isFork(svcs, b)) {
    const hC = headOf(svcs.alt, b.alt), pC = before(svcs.alt, hC.start, hC)[0] || null;
    if (!pC || !pC.end || minsBetween(pC.end, hC.start) >= low) return unc;
  }
  return { ...out, v: { ...out.v, requiredMin: Math.min(out.v.requiredMin != null ? out.v.requiredMin : low, low) } };
};
// UM CÓDIGO QUE A APP NÃO CONHECE À VOLTA DE UM REPOUSO (camada 2, sessão Fable 5.2, ponto 9, 2026-11-17). Pode ser um serviço
// (um PSV, um serviço em terra, uma assistência) ou não ser nada; a app não escolhe. O veredicto só fica como está quando é o
// mesmo em todas as leituras:
//   · o código ENTRE o serviço anterior e o bloco seguinte —
//       "curto" fica curto se, depois do código, há menos de 10 h (o mínimo de todas as leituras, ORO.FTL.235(b); com o código
//       como serviço à parte o repouso mede-se do fim dele; sem ele já era curto);
//       "certo" fica certo se o código está LONGE dos dois: antes dele houve o mínimo do serviço anterior (se for um PSV, o
//       repouso antes dele cumpre) e depois dele há o mais que um serviço com a sua duração pode pedir — a duração ou 14 h (os
//       pisos da CS FTL.1.235(b)(3)(ii) e da CS FTL.1.205(c)(6)), mais 4 h de um prolongamento (ORO.FTL.205(d)(1));
//       senão → incerto ('unknownCode'), com o código e o dia.
//   · o código COLADO antes do bloco do serviço anterior (menos de 12 h antes dele, sem outro serviço pelo meio): pode ser o
//     início do mesmo período de serviço ("começa quando o tripulante se apresenta", ORO.FTL.105(11)) — o "serviço precedente"
//     seria mais longo. Certo só com o mais que esse período pode pedir (a mesma conta); curto fica curto.
// Antes de um serviço que não é PSV a lei não fixa mínimo — mas o código pode ser um PSV: incerto se antes dele não houve o
// mínimo do serviço anterior (`st` = 'na').
const UNK_GLUE_MIN = 720;
const UNK_CHAIN_MAX_MIN = 1440;        // vários códigos como UM período de serviço: no máximo 24 h do início do 1.º ao fim do último (ver unkPeriods)
const UNK_BACK_MS = 7 * 86400000;      // um código que acabou há mais de 7 dias já não pode pedir nada ao repouso de depois do bloco
const unkCap = (spanMin) => Math.max(spanMin, 840) + 240;
const minsBetween = (a, b) => Math.round((+b - +a) / 60000);
// … e a duração de um PERÍODO DE SERVIÇO entre duas horas da linha: tempo que passou (ORO.FTL.105(11)), cada hora com o acerto do seu relógio
// (2026-12-27; ver "O RELÓGIO DE CADA HORA", no buildLine). Para um repouso, ou para um código sozinho, é o `minsBetween`.
const dutyMins = (svcs, a, b) => minsBetween(a, b) + (svcs.steps && svcs.steps.length > 1 ? shiftAt(svcs.steps, +b) - shiftAt(svcs.steps, +a) : 0);
// (Revisão independente, 2026-11-18 — achados 2, 8 e 13, e o ponto 3.)
//   · As NOITES LOCAIS: depois de uma rotação com fuso o repouso na base conta-se em noites (CS FTL.1.235(b)(3)(i)), e têm de
//     caber num só repouso: com um código pelo meio só estão dadas se couberem ANTES dele (`nReq`).
//   · Vários códigos no mesmo intervalo: entre dois seguidos tem de haver o mais que o anterior pode pedir, senão o repouso
//     entre eles pode ser curto (o 1.º um serviço, o 2.º um PSV) → incerto.
//   · O código colado antes do bloco vê-se SEMPRE, mesmo com outro código pelo meio (acrescentar dúvida não tira dúvida).
//   · Um serviço a que faltam horas que se sabe NÃO ser PSV (`fdp` false: um escritório sem hora de início) não pede repouso
//     antes dele (ORO.FTL.235(a)/(b): "antes de um PSV"); o que conta é o repouso depois.
// Devolve null (nada muda) ou { u (o evento que faz a dúvida), last (o último evento do intervalo), glued ou prev (a dúvida vem de um
// código de ANTES do bloco: colado, ou atrás) }.
// (2.ª revisão independente, 2026-11-18.)
//   · Achado 3: um evento ANTES do bloco e NÃO colado (12 h ou mais antes dele). Se for um serviço, o repouso entre ele e o
//     bloco pode ter sido um REPOUSO REDUZIDO (CS FTL.1.235(c)(1)), e então o repouso depois do bloco "is extended by the
//     difference" ((c)(3)): o teto sobe pelo que faltou para o mais que esse serviço podia pedir (`prev`). Só antes de um PSV.
//   · Achado 5: o repouso que HOUVE. Um código pelo meio: o que se vê é o máximo. Um serviço CERTO com o fim conhecido (sem hora
//     de início) pelo meio: o repouso conta do fim dele — é exato (`last`; salvo se o fim pode ser o da madrugada seguinte).
// Os eventos que estão antes do bloco de `v`, sem outro serviço pelo meio, por ordem de início (`B`; quem os lê é o `unkTopBefore`).
// (Revisão independente, 2026-12-24.) Um código SEM HORAS conta-se desde as 00:00 do seu dia: qualquer serviço que acabasse nesse
// dia (um noturno da véspera) tirava-o da conta, e o repouso saía certo. Dele só se sabe o dia — pode ter sido depois desse fim:
// entra a parte que sobra, a contar do fim mais tardio dos outros serviços até ao bloco.
// (2026-12-25, o conferidor por leituras.) "Outro serviço pelo meio" = um serviço que acaba DEPOIS de o código acabar (ou à mesma hora). Um
// código que começa antes de o serviço da véspera acabar e PASSA do fim dele está antes do bloco, e conta desde o seu início (antes
// bastava esse serviço acabar depois de o código começar para ele ficar de fora, e o repouso seguinte saía "certo").
const unkBeforeBlock = (svcs, v, unk = svcs.unk) => {
  const bs = +(v.bStart || v.start);
  const lastEnd = svcs.reduce((m, x) => (x.blk !== v.blk && x.end && +x.end <= bs && +x.end > m ? +x.end : m), 0);
  const B = [], far = bs - UNK_BACK_MS;
  for (const u of unk) {
    if (+u.start >= bs || +u.end <= far) continue;
    if (u.loose === 'noTimes') { if (+u.end > lastEnd) B.push(lastEnd > +u.start ? { ...u, start: new Date(lastEnd), day0: +u.start } : u); continue; }
    // (Revisão independente, 2026-12-25, R5; golden secção 3e.) Uma ASSISTÊNCIA EM CASA pelo meio não separa o código do bloco: se o
    // código for a chamada, ela acabou com ele ("standby ceases when the crew member reports", CS FTL.1.225(b)(5)), e não é serviço
    // para o repouso (EASA FAQ 47630) — o período do voo do mesmo dia pode ter começado no código. Antes escondia-o, e o teto saía certo.
    if (!svcs.some((x) => x.blk !== v.blk && !isHomeSb(x) && x.end && +x.end >= +u.end && +x.end <= bs)) B.push(u);
  }
  return { bs, B: B.sort((x, y) => +x.start - +y.start) };
};
// OS CÓDIGOS ANTES DO BLOCO, TODOS (sessão Fable 5.2, 2026-12-25 — REP-2 e REP-3 da revisão; golden test:unknown, secções 3b e 3c). Antes
// via-se um só: o colado ou, sem ele, o que acabava mais tarde — um código curto escondia outro mais longo atrás dele e o repouso saía
// "certo". Cada código lê-se POR SI, e os que podem ser o MESMO período de serviço também juntos (`unkPeriods`).
// OS PERÍODOS POSSÍVEIS: cada código sozinho, e os códigos com menos de 12 h entre eles — a regra do colado ("começa quando o tripulante se
// apresenta", ORO.FTL.105(11)) — do início do 1.º ao fim do último, ATÉ 24 H: a app nunca lê mais de 24 h como um só serviço (um evento
// de mais de 24 h é um serviço por dia: auditoria A-229). É CONVENÇÃO da app — a lei não diz o que é um código que ela não conhece.
// (Revisão independente, 2026-12-25: a cadeia não tinha limite — 9 dias seguidos com um código davam um "período" de 9 dias, um teto
// de 236 h, e um ano de códigos demorava dezenas de segundos a contar.)
// `B` vem por ordem de início. Devolve [{ cs, E (ms), i (o índice do 1.º código) }].
const unkPeriods = (B) => {
  const glueMs = UNK_GLUE_MIN * 60000, capMs = UNK_CHAIN_MAX_MIN * 60000, out = [];
  for (let i = 0; i < B.length; i++) {
    const cs = +B[i].start, e0 = +B[i].end;
    out.push({ cs, E: e0, i });
    const ends = new Set();
    for (let j = i + 1; j < B.length && +B[j].start - cs < capMs; j++) { const e = +B[j].end; if (e > e0 && e - cs <= capMs) ends.add(e); }
    for (const E of ends) {
      // O período [cs, E]: os códigos de `i` em diante que acabam até E, enquanto houver menos de 12 h entre eles.
      let ce = e0;
      for (let j = i + 1; j < B.length && +B[j].start < E; j++) { const u = B[j]; if (+u.end > E) continue; if (+u.start - ce >= glueMs) break; ce = Math.max(ce, +u.end); }
      if (ce === E) out.push({ cs, E, i });
    }
  }
  return out;
};
// O QUE CADA PERÍODO PODE PEDIR ao repouso de depois do bloco:
//   · COLADO ao bloco (acaba a menos de 12 h dele): o "serviço precedente" pode ter começado no início do período → o teto é o mais que
//     esse período inteiro pode pedir (`unkCap`), como com um código só. E, se o bloco tem um PSV, o repouso ANTES desse período também
//     conta (revisão independente, 2026-12-25): com o período a começar mais cedo, o repouso depois do que veio antes — outro período
//     de códigos, 12 h ou mais atrás, ou o serviço conhecido anterior — foi mais curto do que se vê, e pode ter sido um repouso
//     reduzido (CS FTL.1.235(c)(1)): o de depois do bloco aumenta pela diferença ((c)(3)). Soma-se a maior. (Media-se o código de trás
//     até ao bloco e o colado só pelo período, nunca os dois juntos — e o mesmo com um serviço conhecido atrás de um só código colado.)
//   · ANTES, não colado: o repouso entre ele e o bloco pode ter sido um repouso reduzido → o de depois do bloco aumenta pela diferença
//     (CS FTL.1.235(c)(3)): `hiA` mais o que faltou para o mais que o período pode pedir. Só antes de um PSV, e só com `hiA` conhecido.
// Devolve o que mais pede — { absMin (o teto, em minutos), u (o 1.º evento desse período), glued } — ou null se nenhum pede nada.
// `endMs` = o fim de onde o repouso se conta; `hiA` = o mínimo de depois do bloco sem estes códigos (null = já sem teto).
const unkTopOf = (svcs, v, endMs, hiA, unk) => {
  const { bs, B } = unkBeforeBlock(svcs, v, unk);
  if (!B.length) return null;
  const glueMs = UNK_GLUE_MIN * 60000, fdp0 = blockHasFdp(svcs, v), fdp = hiA != null && fdp0;
  const P = unkPeriods(B);
  const pp = fdp0 ? (before(svcs, bs)[0] || null) : null, ppOk = !!(pp && pp.end && pp.blk !== v.blk);
  let top = null, ppRq = null;
  const take = (absMin, u, glued) => { if (!top || absMin > top.absMin) top = { absMin, u, glued }; };
  // (2.ª revisão independente, 2026-12-25, R16; golden secção 3f.) O período COLADO DEPOIS DO SERVIÇO ANTERIOR, NO MESMO DIA. A regra dos
  // blocos (buildLine): dois serviços do mesmo dia sem o repouso mínimo entre eles são um só período de serviço. Se o código for um
  // serviço, o período pode ter começado no início do bloco desse serviço (ORO.FTL.105(11)) — media-se só do código, e desde a R9 (que
  // tirou, bem, as 10 h do repouso reduzido na base) um voo do mesmo dia 10 h antes do código já não contava: o teto saía baixo e o
  // repouso seguinte "certo". `red` = o aumento que esse serviço já levava de um repouso talvez reduzido antes dele (CS FTL.1.235(c)(3)).
  // Só no mesmo dia: de um dia para o outro o repouso foi curto (o par de antes já o diz) e o período não continua —
  // (2026-12-27; golden test:unknown, secção 3k) salvo a menos de 3 h (`GROUND_BREAK_MIN`; a regra dos serviços em terra do buildLine, "menos de
  // 3 h depois"): o código pode ser um serviço em terra que continua o período da véspera (`xg`), e o 1.º serviço do bloco, se também for em
  // terra e começar menos de 3 h depois do código, continua-o do mesmo modo (`linkHead`). Só um bloco sem PSV: um voo não se junta ao
  // período que vem da véspera — mas, se começa DURANTE o código, não houve um minuto livre desde o início desse período, e o repouso a
  // seguir conta dele (`onTop` do buildLine).
  const head = headOf(svcs, v);
  const linkHead = (E) => !fdp0 && !!head && !isHomeSb(head) && !isAirportSb(head) && minsBetween(E, head.start) < GROUND_BREAK_MIN;
  // (Sessão Fable 5.2, 2026-12-26, R26 — o achado 9 da 2.ª revisão; golden secção 3g.) … E DE UM DIA PARA O OUTRO DEPOIS DE UMA ASSISTÊNCIA
  // NO AEROPORTO. Se o código for um voo que se apresenta antes de passar o repouso mínimo dela, pode ter sido atribuído DURANTE a
  // assistência — a bifurcação do buildLine: "if an assigned FDP starts during airport standby" (CS FTL.1.225(a)(2)) não houve repouso
  // nenhum entre os dois, e a assistência no aeroporto conta por inteiro como período de serviço para o repouso (ORO.FTL.225(c)). O
  // período pode então ter começado na assistência da véspera. (3.ª revisão independente, 2026-12-26, achado 11: citava-se o ORO.FTL.225
  // (d), que é dos outros serviços no aeroporto; na assistência o PSV conta do início do próprio PSV — CS FTL.1.225(a)(2)(i) — e o que
  // conta desde a apresentação no aeroporto é o período de serviço.) Só a que abre o seu bloco (colada a outro serviço não se junta,
  // como no buildLine) e só com um código que pode ser um voo;
  // com o repouso mínimo dela pelo meio (12 h ou mais) não há bifurcação. `sameDay` = o código é do dia do bloco de `v` (um só período
  // até ao fim dele).
  const joinOf = (p) => {
    const k = before(svcs, p.cs)[0] || null;
    if (!k || !k.end || !k.ra || k.blk === v.blk) return null;
    const apFork = k.iso !== B[p.i].iso && isAirportSb(k) && k.blk === svcs.indexOf(k) && !!B[p.i].fdp && p.cs >= +k.end && minsBetween(k.end, p.cs) < k.ra.requiredMin;
    const xg = k.iso !== B[p.i].iso && !apFork && !isHomeSb(k) && minsBetween(k.end, p.cs) < GROUND_BREAK_MIN;
    if (k.iso !== B[p.i].iso && !apFork && !xg) return null;
    if (!svcs.some((x) => x.blk === k.blk && !isHomeSb(x))) return null;
    // Um código que começa DENTRO do bloco desse serviço (durante a assistência dele, por exemplo) não é daqui: quem o lê é o `unkInBlock`.
    if (p.cs < svcs.reduce((m, x) => (x.blk === k.blk && x.end && +x.end > m ? +x.end : m), +k.end)) return null;
    if (!apFork && !(minsBetween(k.end, p.cs) < Math.max(UNK_GLUE_MIN, k.ra.requiredMin))) return null;
    // (Sessão Fable 5.2, 2026-12-26; golden test:unknown, secção 3h.) Um código SEM HORAS do dia desse serviço pode ter começado ANTES dele e
    // acabado depois (dele só se sabe o dia): o período de serviço só acaba quando a pessoa fica "free of all duties" (ORO.FTL.105(11)) e
    // conta das 00:00 do dia do código (`day0`, a hora que o `unkBeforeBlock` lhe cortou), não do início do serviço conhecido.
    // (2.ª revisão independente, C; golden 3h "sem mais".) Atrás do bloco, o que esse código por cima do serviço pode pedir a mais conta-se
    // leitura a leitura (`from0`, `ext0`, `kEnd` — ver abaixo): somavam-se sempre as 4 h de um prolongamento às 24 h do dia, que nenhuma
    // leitura dá, e um "Sim" passava a incerto sem motivo.
    const day0 = B[p.i].day0 != null && k.iso === B[p.i].iso ? B[p.i].day0 : Infinity;
    // (Revisão independente, 2026-12-27; golden 3k.) … e desde o início do seu dia, se ele ficou à parte de um período da véspera (`dutyFrom`).
    const hk = headOf(svcs, k), b0 = Math.min(+(k.bStart || k.start), hk && hk.dutyFrom != null ? hk.dutyFrom : Infinity);
    const kEnd = svcs.reduce((m, x) => (x.blk === k.blk && x.end && +x.end > m ? +x.end : m), +k.end);
    return { fromMs: Math.min(b0, day0), b0, from0: day0 < b0 ? day0 : null, kEnd, ext0: svcs.some((x) => x.blk === k.blk && x.ra && x.ra.extended) ? 240 : 0,
      xg, red: requirementAfter(svcs, k, head, true, 1).reducedBefore || 0, sameDay: apFork ? B[p.i].iso === head.iso : (!xg && k.iso === head.iso) || (xg && p.E > bs) || linkHead(p.E) };
  };
  for (const p of P) {
    const j = joinOf(p);
    if (p.E > bs - glueMs) {
      let diff = 0;
      if (fdp0) {
        for (const q of P) if (q.E <= p.cs - glueMs) diff = Math.max(diff, unkCap(minsBetween(q.cs, q.E)) - minsBetween(q.E, p.cs));
        if (ppOk && +pp.end <= p.cs) {
          // (Revisão independente, 2026-12-25, R9.) Só se esse repouso PODE ter sido um repouso reduzido — 12 h na base, 10 h fora (CS
          // FTL.1.235(c)(1)): a banda do `reducedBand`. Abaixo disso foi curto, e o de depois do bloco não aumenta (usavam-se as 10 h também na base).
          if (ppRq == null) ppRq = requirementAfter(svcs, pp, headOf(svcs, v), true, 1);
          const band = reducedBand(minsBetween(pp.end, p.cs), ppRq.hiMin, ppRq.ref || pp, ppRq.incHiMin != null ? ppRq.incHiMin : incOf(ppRq));
          if (band) diff = Math.max(diff, band.diffMin);
        }
      }
      take(unkCap(dutyMins(svcs, p.cs, endMs)) + diff, B[p.i], true);
      // … colado dos dois lados, tudo no mesmo dia: um só período, do início do serviço anterior ao fim do bloco.
      // (Com o código em terra, de um dia para o outro — `xg` —, só há as horas de um prolongamento se o serviço da véspera as tiver.)
      if (j && j.sameDay) take((j.xg ? dutyMins(svcs, j.fromMs, endMs) + j.ext0 : unkCap(dutyMins(svcs, j.fromMs, endMs))) + j.red, B[p.i], true);
    } else if (fdp) {
      const ext = unkCap(minsBetween(p.cs, p.E)) - minsBetween(p.E, bs); if (ext > 0) take(hiA + ext, B[p.i], false);
      // … atrás do bloco: o período do serviço anterior com o código pode pedir mais, e o repouso até ao bloco pode ter sido reduzido.
      if (j) {
        // O código DEPOIS do serviço conhecido (como sempre): do início dele ao fim do código, com as 4 h de um voo prolongado.
        let e2 = (j.xg ? dutyMins(svcs, j.b0, p.E) + j.ext0 : unkCap(dutyMins(svcs, j.b0, p.E))) + j.red - minsBetween(p.E, bs);
        if (j.from0 != null) {
          // … e o código POR CIMA dele, a começar antes (um código sem horas: desde as 00:00 do seu dia). Duas leituras:
          //   · um serviço em terra o dia inteiro — o período vai das 00:00 ao fim do código (24 h no máximo: UNK_CHAIN_MAX_MIN); não é
          //     um PSV, logo só leva as horas de um prolongamento se o serviço conhecido as tiver (`ext0`);
          //   · um voo (até 14 h, talvez prolongado) que começa antes dele — o período acaba então com o serviço conhecido (`kEnd`),
          //     e o repouso conta desse fim.
          const e2a = Math.min(dutyMins(svcs, j.from0, p.E), UNK_CHAIN_MAX_MIN) + j.ext0 + j.red - minsBetween(p.E, bs);
          const e2b = dutyMins(svcs, j.from0, j.kEnd) + 240 + j.red - minsBetween(j.kEnd, bs);
          e2 = Math.max(e2, e2a, e2b);
        }
        if (e2 > 0) take(hiA + e2, B[p.i], false);
      }
    }
  }
  return top;
};
// (Revisão independente, 2026-12-27, achado 3; golden secção 3k.) UM BLOCO QUE FICOU À PARTE DE UM PERÍODO DA VÉSPERA conta desde o 1.º serviço
// do SEU dia nesse período (`dutyFrom`, buildLine). Um código desse dia, antes desse serviço e a menos de 3 h dele, pode ser um serviço em
// terra do mesmo período: então o 1.º é ele. Devolve { u, from } (o início, ms) ou null. O `unkBeforeBlock` não o vê — há um serviço
// conhecido entre o código e o bloco. De um código sem horas só se sabe o dia: conta desde as 00:00.
const unkDutyFrom = (svcs, v, unk) => {
  const head = headOf(svcs, v);
  if (!head || head.dutyFrom == null) return null;
  let from = head.dutyFrom, u = null;
  for (const k of [...unk].sort((a, b) => +b.start - +a.start)) {
    if (k.iso !== head.iso || +k.start >= from) continue;
    if (k.loose !== 'noTimes' && minsBetween(k.end, from) >= GROUND_BREAK_MIN) continue;
    from = +k.start; u = k;
  }
  return u ? { u, from } : null;
};
const unkTopBefore = (svcs, v, endMs, hiA, unk = svcs.unk) => {
  const top = unkTopOf(svcs, v, endMs, hiA, unk), df = unkDutyFrom(svcs, v, unk);
  if (!df) return top;
  const absMin = dutyMins(svcs, df.from, endMs) + (svcs.some((x) => x.blk === v.blk && x.ra && x.ra.extended) ? 240 : 0);
  return !top || absMin > top.absMin ? { absMin, u: df.u, glued: true } : top;
};
// O REPOUSO REDUZIDO UM SERVIÇO MAIS ATRÁS (2026-12-25, o REP-6 da revisão; golden test:unknown, secção 3d · C). O serviço ANTERIOR ao bloco
// de `v` (`pp`) tem códigos antes dele — colados (o período de `pp` pode ser mais longo) ou atrás. O mais que esse período pode pedir
// (`unkTopBefore`) pode ficar acima do repouso que houve entre `pp` e o bloco de `v`: esse repouso pode ter sido um REPOUSO REDUZIDO, e
// então o repouso depois de `v` "is extended by the difference" (CS FTL.1.235(c)(3)). Só antes de um PSV (ORO.FTL.235(a)/(b)); um nível
// só, como o `reducedBefore` do requirementAfter — e sem o contar duas vezes: devolve só o que vai ALÉM dele. { delta (min), u } ou null.
// (Revisão independente, 2026-12-25, R9; golden secção 3e.) O repouso reduzido tem um mínimo próprio — 12 h NA BASE e 10 h fora (CS
// FTL.1.235(c)(1)): a banda do `reducedBand`, com as horas do prolongamento e só com o piso normal do sítio. Abaixo dele o repouso
// anterior não foi um repouso reduzido: foi curto (o par já o diz), e o de depois de `v` não aumenta. Usavam-se as 10 h também na base.
// (Sessão Fable 5.2, 2026-12-26, R23 — o achado 6 da 2.ª revisão; golden secção 3g.) TAMBÉM NA LINHA DA CHAMADA. Quando `v` é um PSV
// atribuído durante uma assistência (a bifurcação do buildLine), na leitura da chamada o bloco de `v` começa na assistência e o repouso
// de antes é o de ANTES DELA (CS FTL.1.225(b)(5); no aeroporto, (a)(2)): é esse que pode ter sido um repouso reduzido. Lia-se só a linha
// sem chamada — aí o repouso de antes de `v` é o intervalo curto entre a assistência e o voo, que não entra na banda — e o aumento
// perdia-se: "12 h, certo" onde, com o código colado antes do voo de antes da assistência, o repouso pode ter de ir até 22 h 30.
// Fica o maior aumento das duas linhas (cada um já sem o `reducedBefore` da sua). `deep` = ver `unkSbTop` (um nível só).
const unkReducedBefore = (svcs, v, next = null, deep = true) => {
  if (!svcs.unk || !svcs.unk.length) return null;
  const one = (L, w, nx) => {
    if (!blockHasFdp(L, w)) return null;
    const bs = +(w.bStart || w.start), pp = before(L, bs)[0] || null;
    if (!pp || !pp.end || !pp.ra || pp.blk === w.blk) return null;
    const rq = requirementAfter(L, pp, headOf(L, w), true, 1);
    // … e, se `pp` é uma assistência em casa num bloco só dela, o mais que o último serviço verdadeiro pode pedir (`unkSbTop`, R3): conta o
    // que pede mais.
    const t1 = unkTopBefore(L, pp, +pp.end, rq.hiMin), t2 = rq.hiMin != null ? unkSbTop(L, pp, deep) : null;
    const top = t1 && t2 ? (t2.absMin > t1.absMin ? t2 : t1) : (t1 || t2);
    const ref = rq.ref || pp, inc = rq.incHiMin != null ? rq.incHiMin : incOf(rq);
    let best = null;
    if (top) { const band = reducedBand(minsBetween(pp.end, bs), top.absMin, ref, inc); if (band) best = { diffMin: band.diffMin, u: top.u }; }
    // … e os códigos DENTRO do bloco de `pp` (`unkInBlock`; R4 e R5, um serviço à frente): com o código como serviço, o período de `pp`
    // pode pedir até `unkCap`, a contar de onde o repouso conta nessa leitura. Um código sem as duas horas pode ter acabado mais cedo: se
    // só assim o repouso chega ao mínimo do repouso reduzido, a diferença é, no máximo, a que vai desse mínimo ao teto.
    for (const r of unkInBlock(L, pp)) {
      const cap = unkCap(dutyMins(L, r.sMs, r.dutyEndMs));
      let band = reducedBand(minsBetween(r.restHiMs, bs), cap, ref, inc);
      if (!band && r.restLoMs < r.restHiMs) { const b2 = reducedBand(minsBetween(r.restLoMs, bs), cap, ref, inc); if (b2) band = { floorMin: b2.floorMin, diffMin: cap - b2.floorMin }; }
      if (band && (!best || band.diffMin > best.diffMin)) best = { diffMin: band.diffMin, u: r.u };
    }
    if (!best) return null;
    const delta = best.diffMin - (requirementAfter(L, w, nx).reducedBefore || 0);
    return delta > 0 ? { delta, u: best.u } : null;
  };
  let out = one(svcs, v, next);
  const va = svcs.alt && v.alt ? v.alt : null, na = next && next.alt ? next.alt : null;
  if (va && +(va.bStart || va.start) < +(v.bStart || v.start) && !(na && na.blk === va.blk)) {
    const r2 = one(svcs.alt, va, na);
    if (r2 && (!out || r2.delta > out.delta)) out = r2;
  }
  return out;
};
// DEPOIS DE UMA ASSISTÊNCIA EM CASA NUM BLOCO SÓ DELA (2026-12-25; golden test:unknown, secção 3d · D). Numa das leituras o mínimo mede-se
// pelo último serviço verdadeiro (D — ver requirementAfterRaw, "a assistência em casa entre o último serviço verdadeiro e o PSV"). Os
// códigos de antes de D (colados: o período de D pode ser mais longo; ou atrás) sobem o mais que D pode pedir: se desde D nenhum repouso
// chegou a tanto, é esse o teto. Anda para trás como o requirementAfterRaw. Devolve o `top` de D ({ absMin, u, glued }) ou null.
// (Revisão independente, 2026-12-25, R3; golden secção 3e.) … e um código ENTRE o último serviço verdadeiro e a assistência pode ser ELE
// o último serviço verdadeiro: colado a D (menos de 12 h depois dele) é o mesmo período, do início do bloco de D ao fim do código; senão
// conta por si. Se desde o fim do código nenhum repouso chegou ao mais que esse período pode pedir (`unkCap`), é esse o teto — `plain`:
// o repouso que houve é exato, o que muda é o mínimo. Só se viam os códigos de ANTES de D.
const unkSbTop = (svcs, last, deep = true) => {
  if (!svcs.filter((x) => x.blk === last.blk).every(isHomeSb)) return null;
  let head = headOf(svcs, last), best = -1, mid = null;
  for (let g = 0; g < 40 && head; g++) {
    const pp = before(svcs, head.start, head)[0] || null;
    if (!pp) {
      // (2.ª revisão independente, 2026-12-25, R20 — um erro antigo; golden secção 3f.) SEM SERVIÇO CONHECIDO ANTES: o último serviço
      // verdadeiro pode ser um código dos últimos 7 dias (`UNK_BACK_MS`, a convenção do `unkAlone`). Saía-se daqui antes de olhar para eles.
      const B0 = svcs.unk.filter((u) => !u.inside && !u.why && +u.end > +head.start - UNK_BACK_MS && +u.start < +head.start).sort((x, y) => +x.start - +y.start);
      for (const p of unkPeriods(B0)) {
        const cap = unkCap(minsBetween(p.cs, p.E));
        if (Math.max(best, minsBetween(p.E, head.start)) < cap && (!mid || cap > mid.absMin)) mid = { absMin: cap, u: B0[p.i], plain: true };
      }
      return mid;
    }
    if (!pp.end) return mid;
    const real = svcs.some((x) => x.blk === pp.blk && !isHomeSb(x));
    // (O conferidor por leituras com o gerador largo, 2026-12-25, R14; golden secção 3e.) Os códigos SEGUIDOS — menos de 12 h entre eles —
    // também juntos, como um só período (`unkPeriods`, até 24 h): lia-se cada código por si e dois seguidos davam um teto baixo de mais.
    const B = svcs.unk.filter((u) => !u.inside && !u.why && +u.end > +pp.end && +u.start < +head.start).sort((x, y) => +x.start - +y.start);
    for (const p of unkPeriods(B)) {
      const from = real && minsBetween(pp.end, p.cs) < UNK_GLUE_MIN ? +(pp.bStart || pp.start) : p.cs;
      const cap = unkCap(dutyMins(svcs, from, p.E));
      if (Math.max(best, minsBetween(p.E, head.start)) < cap && (!mid || cap > mid.absMin)) mid = { absMin: cap, u: B[p.i], plain: true };
    }
    best = Math.max(best, minsBetween(pp.end, head.start));
    if (real) {
      // (Sessão Fable 5.2, 2026-12-26, R24 — o achado 7 da 2.ª revisão; golden secção 3g.) O TETO COMPLETO DE D. O mais que o último
      // serviço verdadeiro pode pedir não é só o dos códigos colados ou atrás DELE (`unkTopBefore`): é também o aumento de um repouso
      // talvez reduzido UM SERVIÇO MAIS ATRÁS (`unkReducedBefore`, CS FTL.1.235(c)(3)) e o da leitura da chamada — tudo o que o
      // `unkHiBefore` junta para o repouso logo a seguir a D. Depois da assistência em casa só se via a 1.ª parte: o "Repouso até" de D
      // ia até 30 h e o de depois da assistência do dia seguinte dava "10 h, certo", com o mesmo último serviço verdadeiro e sem nenhum
      // repouso desse tamanho pelo meio (a leitura A do `requirementAfter`: o serviço precedente é D; GM1 CS FTL.1.225(c), EASA FAQ 47630).
      // `deep` = um nível só: o teto de D lê-se sem voltar a entrar aqui (senão "voo, assistência, voo, assistência…" encadeava).
      const hiD = requirementAfter(svcs, pp, head, true, 1).hiMin;
      let t = null;
      if (deep) {
        const h = unkHiBefore(svcs, pp, head, hiD, head, false);
        if ((h.top || h.red) && h.hiB != null && best < h.hiB) {
          const viaTop = !!(h.top && h.top.absMin >= h.hiR);
          t = { absMin: h.hiB, u: viaTop ? h.top.u : (h.red || h.top).u, glued: viaTop && !!h.top.glued };
        }
      } else {
        const top = unkTopBefore(svcs, pp, +pp.end, hiD);
        t = top && best < top.absMin ? top : null;
      }
      return mid && (!t || mid.absMin > t.absMin) ? mid : t;
    }
    head = headOf(svcs, pp);
  }
  return mid;
};
// DEPOIS DE UM SERVIÇO EM TERRA QUE É PERÍODO DE SERVIÇO (escritório, formação, assistência no aeroporto), COM CÓDIGOS ANTES DO ÚLTIMO VOO
// (sessão Fable 5.2, 2026-12-26, R25 — o achado 8 da 2.ª revisão; golden test:unknown, secção 3g). É o espelho do 'groundBetween' do
// `requirementAfter`: o repouso antes de um PSV mede-se pelo serviço que vem logo antes (EASA FAQ 47610), mas nenhum texto diz se as horas
// a mais do último voo (D) — o prolongamento (ORO.FTL.205(d)(1)), as 14 h (CS FTL.1.235(b)(3)(ii)), o aumento depois de um repouso reduzido
// (CS FTL.1.235(c)(3)) — ainda se pedem a esse repouso: sem nenhum repouso com o mínimo de D desde D, fica incerto até esse mínimo. Com
// códigos antes de D, o mais que D pode pedir é o teto completo dele (`unkHiBefore`: colados, atrás, o repouso reduzido um serviço mais
// atrás, a leitura da chamada). Só se via depois do próprio D: o "Repouso até" de D ia até 20 h 30 e o de depois do escritório do dia
// seguinte dava "12 h, certo", sem nenhum repouso desse tamanho pelo meio. Anda para trás como o `requirementAfter`, guardando o maior
// repouso do caminho. Devolve { absMin, u, ground } ou null. Um nível só (o `unkHiBefore` de D vai com `deep` a false).
const unkGroundTop = (svcs, a, b = null) => {
  if (!svcs.unk || !svcs.unk.length) return null;
  const blkG = svcs.filter((x) => x.blk === a.blk);
  if (!blkG.every((x) => isGroundSvc(x.s)) || blkG.every(isHomeSb)) return null;
  let head = headOf(svcs, a), best = -1, d = null;
  for (let g = 0; g < 40 && head; g++) {
    const pp = before(svcs, head.start, head)[0] || null;
    if (!pp) return null;
    // Sem hora de fim: um serviço em terra salta-se (como no `requirementAfter`); outro já deixa o mínimo sem teto ('noEnd').
    if (!pp.end) { if (!isGroundSvc(pp.s)) return null; head = pp; continue; }
    best = Math.max(best, minsBetween(pp.end, head.start));
    if (!svcs.filter((x) => x.blk === pp.blk).every((x) => isGroundSvc(x.s))) { d = pp; break; }
    head = headOf(svcs, pp);
  }
  if (!d) return null;
  const nx = b || headOf(svcs, a);
  const h = unkHiBefore(svcs, d, nx, requirementAfter(svcs, d, nx, true, 1).hiMin, nx, false);
  if (!(h.top || h.red) || h.hiB == null || !(best < h.hiB)) return null;
  const viaTop = !!(h.top && h.top.absMin >= h.hiR);
  return { absMin: h.hiB, u: viaTop ? h.top.u : (h.red || h.top).u, ground: true };
};
// O SÍTIO EM DÚVIDA POR UM CÓDIGO (2026-12-25; golden test:unknown, secção 3d · B). O piso é do sítio onde COMEÇA o PSV seguinte — 12 h na
// base, 10 h fora (ORO.FTL.235(a)(1)/(b)) — e a app tira-o de onde o serviço anterior acabou. Um serviço em terra sem rota fica onde o
// último voo deixou o tripulante (restServices, "o sítio"); com um código que pode ser um voo entre essa chegada e ele, já não se sabe
// onde é. Salvo se o bloco seguinte (`next`) tem rota: aí é ele que diz onde começa o PSV (e se não bate certo é o buraco de sítio).
// Devolve { u, up (o que o mínimo sobe se afinal é na base), down (o que desce se afinal é fora), ex } ou null.
// (Revisão independente, 2026-12-25, R6 e R10; golden secção 3e.)
//   · Conta o código até ao FIM DO BLOCO, não só até ao início do serviço em terra: durante a assistência no aeroporto pode ser o voo
//     da chamada; e entre o voo e a assistência em casa do mesmo dia também (aí quem dá o sítio é o próprio voo, pelos calços: `arrAt`).
//   · Sem chegada conhecida antes (o sítio é o valor por omissão, na base) um código que pode ser um voo também o põe em dúvida — os dos
//     últimos 7 dias (`UNK_BACK_MS`, a convenção do `unkAlone`). Antes, com um voo conhecido atrás havia dúvida e sem ele não.
//   · Um código sem leitura (`inside`: inteiro dentro de um serviço conhecido — no pós-voo do próprio voo que dá o sítio) não conta.
//   · `ex` = as horas a mais que o mínimo já leva (o repouso reduzido anterior, o prolongamento): o teto só sobe até 12 h mais isso.
const unkPlaceDoubt = (svcs, a, next = null, pair = false) => {
  if (!svcs.unk || !svcs.unk.length) return null;
  const ref = refOf(svcs, a);
  if (!ref || !ref.ra) return null;
  const ground = isGroundSvc(ref.s) && !lastAirportOf(ref.s);
  const t0 = ref.arrAt != null ? ref.arrAt : !ground ? null : (ref.placed && ref.placedAt != null ? ref.placedAt : +(a.bStart || a.start) - UNK_BACK_MS);
  if (t0 == null) return null;
  const end = svcs.reduce((m, x) => (x.blk === a.blk && x.end && +x.end > m ? +x.end : m), +a.end);
  // (Sessão Fable 5.2, 2026-12-26, R22 — o achado 5 da 2.ª revisão; golden secção 3g.) A PARTIDA DO BLOCO SEGUINTE SÓ TIRA A DÚVIDA SE
  // CONFIRMAR O SÍTIO que a app deu a este serviço (o aeroporto da chegada que lho deu; sem chegada conhecida, a base). Bastava o bloco
  // seguinte ter rota para a dúvida sair — e com ela ficava o piso do sítio por omissão: um escritório sem chegada nenhuma antes e um
  // voo que parte de MADRID 11 h depois davam "curto" pelas 12 h da base, quando o código da véspera pode ser o voo que levou o
  // tripulante para lá (o PSV começa fora da base: 10 h, ORO.FTL.235(b)).
  //   · A partida é desse sítio e não há, entre este bloco e o seguinte, um código que possa ser um voo → confirma: sem dúvida.
  //   · … com um código assim pelo meio, não confirma nada: ele pode ser a viagem de volta, e o PSV seguinte é ele (começa onde este
  //     serviço estava).
  //   · A partida é de outro sítio: com uma chegada conhecida é o buraco de sítio, que já se diz (`gapBefore`); sem ela (o sítio por
  //     omissão), a dúvida fica — é o caso de cima.
  //   · O sítio por omissão "fora da base" (`ctx.inBase === false`) não tem aeroporto para comparar: fica como estava.
  // (3.ª revisão independente, 2026-12-26, achado 9 — uma regressão da R22; golden secção 3g.)
  //   · "A viagem de volta" pede DOIS códigos: um que pode ser a ida (um candidato, `isCand`) e outro, DIFERENTE e depois dele, pelo
  //     meio. Um só código não faz os dois papéis — bastava ele começar antes do fim do bloco e acabar depois para a dúvida ficar, e
  //     um repouso curto em todas as leituras (o voo seguinte parte da base: 12 h, ORO.FTL.235(a)(1)) passava de "Não" a "incerto".
  //   · Um código que só começa DEPOIS da apresentação do bloco seguinte (a assistência em casa vai, na escala, além dela) não diz nada
  //     sobre onde o tripulante estava antes desse bloco: não é candidato (`lim`).
  // (A mesma sessão, depois da correção do achado 9 — a sonda dos dois códigos; golden secção 3g.) A VIAGEM DE VOLTA, mais certa:
  //   · o código da volta tem de poder ser um PSV À PARTE, com um repouso antes: no mesmo dia do último serviço do bloco e a menos de
  //     10 h do fim dele é o MESMO período de serviço em todas as leituras (a regra dos blocos do buildLine) — o repouso só começa
  //     depois dele, e o PSV seguinte é o voo conhecido, que parte de onde a app dizia. Um código 1 h depois do escritório fazia o
  //     "Repouso até" descer às 10 h, que nenhuma leitura dá (o gravado dizia 12 h). NÃO depois de uma ASSISTÊNCIA EM CASA (`tailSb`):
  //     ela não é serviço para o repouso (CS FTL.1.225(b)(4); EASA FAQ 47630) e não se junta a um voo pela regra do mesmo dia — ou o
  //     voo foi chamado nela, ou já estava na escala e é um PSV à parte: aí a volta conta sempre (as provas do grupo "s");
  //     um código a que faltam horas (`loose`, `why`) não se julga assim: não se sabe quando começou;
  //   · e NO PAR (`pair`: quem pergunta é o repouso até ao bloco seguinte, que é conhecido) o mínimo só DESCE se a volta deixar, antes
  //     DELA, o repouso que fora da base chega (`backMin`: do fim do bloco ao início dela; quem decide é o `withUnknown`). O voo
  //     conhecido parte do sítio esperado em todas as leituras (na base: 12 h, ORO.FTL.235(a)(1)); o que pode começar fora da base é
  //     a volta — o 1.º voo do período seguinte, se vier colada à frente dele, ou um PSV à parte (10 h, ORO.FTL.235(b)) — e o repouso
  //     que conta é o que houve até ELA. Media-se até ao voo conhecido: escritório até às 17:00, a volta à 01:00 e o voo às 04:00
  //     davam "incerto" com 8 h até à volta, curto em todas as leituras (o gravado dizia "Não"). Para CIMA fica como estava: se a
  //     app dá o serviço por fora da base e a ida o trouxe para a base, antes do código da volta têm de ter sido 12 h.
  const nextMs = next ? +(next.bStart || next.start) : null, lim = nextMs != null ? Math.min(end, nextMs) : end;
  const isCand = (x) => x.fdp && !x.inside && +x.end > t0 && +x.start < lim;
  const tail = svcs.reduce((t, x) => (x.blk === a.blk ? x : t), a), tailFree = isHomeSb(tail);
  // (4.ª revisão independente, 2026-12-26 — os achados 1 a 5: onde a R22 dava uma dúvida que nenhuma leitura dá; golden secção 3g.)
  //   · `loEnd` = o fim MAIS CEDO que o código pode ter tido (sem hora de fim, o início; com as duas, o fim). `extOf` = o que ele ESTICA o
  //     período para lá do fim do bloco, se for a ida: começa antes de o bloco acabar e acaba depois dele — nessa leitura o período
  //     vai até ao fim DELE e o repouso conta daí. A descida media-se do fim do bloco: escritório até às 17:00, a ida até às 19:30 e o
  //     voo às 03:30 davam "incerto, 10 h 30 para 10 h", com 8 h de repouso em todas as leituras.
  //   · O fim do bloco, para isto, é o do voo CHAMADO (`liveEnd`), não o fim que a escala dá à assistência em casa que ele cortou
  //     (CS FTL.1.225(b)(5): a assistência acaba com a apresentação).
  //   · A volta com hora de INÍCIO (as duas horas, ou só essa: 'noEnd') sabe-se quando começou (`sKnown`): tem de começar depois do
  //     fim do bloco — também depois de uma assistência em casa: durante ela seria o voo da chamada, e o repouso só começa depois
  //     dele, já na base — e depois do fim da ida que a acompanha (`backOf`: cada ida com as SUAS voltas; uma ida sem volta depois
  //     dela não conta).
  const loEnd = (x) => +(x.loose || x.why === 'noEnd' || x.why === 'noTimes' ? x.start : x.why === 'noStart' ? x.endLo : x.end);
  const sKnown = (m) => !(m.loose === 'noTimes' || m.why === 'noStart' || m.why === 'noTimes');
  const liveEnd = svcs.reduce((m, x) => (x.blk === a.blk && x.end && +x.end > m && !(isHomeSb(x) && svcs.some((y) => y.blk === a.blk && !isHomeSb(y) && +y.start >= +x.start && +y.start < +x.end)) ? +x.end : m), 0) || end;
  const extOf = (k) => Math.max(0, minsBetween(liveEnd, loEnd(k)));
  const isBack = (m) => m.fdp && !m.inside && +m.end > end && +m.start < nextMs && (!sKnown(m) || (+m.start >= end && (tailFree || !(m.iso === tail.iso && minsBetween(end, m.start) < REDUCED_REST_AWAY_MIN))));
  // (As provas depois da 4.ª revisão, 2026-12-26 — a medida das dúvidas que nenhuma leitura dá; golden secção 3g, "acerto".) A IDA É O
  // VOO DA CHAMADA (`called`): começa durante a assistência em casa que fecha o bloco. Nessa leitura a assistência acaba com a
  // apresentação (CS FTL.1.225(b)(5)) — o resto das horas que a escala lhe dá já não existe —, o bloco vai até ao fim DA IDA e é daí que
  // conta o repouso (10 h ou o período dela, o que for maior: ORO.FTL.235(b)).
  //   · A volta julga-se em relação à IDA (`isBackOf`): depois do fim dela, e sem ser do mesmo período dela — o mesmo dia e menos de
  //     10 h (a regra dos blocos): aí a ida e a volta são um PSV só, que acaba na base. Julgava-se pelo fim que a escala dá à
  //     assistência: a volta 6 h depois da ida passava (a dúvida falsa), e a volta 10 h 30 depois dela, ainda dentro das horas da
  //     assistência, não (a dúvida certa perdia-se, como no gravado).
  //   · A descida mede-se do fim da ida (abaixo, no ramo da assistência): com a ida a acabar 2 h ou mais depois do fim da
  //     assistência já não desce nada.
  const called = (k) => tailFree && sKnown(k) && +k.start >= +tail.start && +k.start < end;
  const kEnd = (k) => (k.loose || k.why ? null : +k.end);
  const isBackOf = (k, m) => m.fdp && !m.inside && +m.start < nextMs && (sKnown(m) ? +m.start >= loEnd(k) && !(kEnd(k) != null && m.iso === k.iso && minsBetween(kEnd(k), m.start) < REDUCED_REST_AWAY_MIN) : +m.end > end);
  let backOf = null;   // a ida e a volta: por código que pode ser a ida, o mais que houve do fim do bloco até uma volta depois dela
  // (As provas depois da 4.ª revisão, 2026-12-26; golden secção 3g, "acerto".) `routed` = o bloco seguinte TEM ROTA: é só aí que a R22
  // deixa a dúvida (no motor gravado ela saía) e é só aí que a descida se mede do fim do código (`xt`). Sem bloco seguinte, ou com um
  // sem rota, a conta fica a do gravado: com `xt` em todo o lado, a ponta de baixo do "Repouso até" subia para o que dá a leitura
  // DESSE código e deixava de fora a de um código curto colado depois do fim do bloco, que não é candidato (um erro antigo, por
  // corrigir: aí a ponta de baixo do gravado só chega por acaso).
  let routed = false;
  if (next) {
    const dep = blockDepOf(svcs, next);
    if (dep) {
      routed = true;
      const known = ref.arrAt != null || !!(ref.placed && ref.placedAt != null);
      const here = ref.arrAt != null ? lastAirportOf(ref.s) : known ? ref.placedAp : (ref.ra.inBase ? ref.baseAp || null : null);
      if (!here) return null;
      if (dep !== here) { if (known && gapBefore(svcs, next)) return null; }
      else {
        backOf = new Map();
        for (const k of svcs.unk) {
          if (!isCand(k)) continue;
          const from = Math.max(end, loEnd(k)), ck = called(k);
          let r = null;
          for (const m of svcs.unk) {
            if (m === k || !(+k.start < +m.start)) continue;
            if (ck ? !isBackOf(k, m) : (!isBack(m) || (sKnown(m) && +m.start < from))) continue;
            const g = minsBetween(end, sKnown(m) ? m.start : nextMs);
            if (r == null || g > r) r = g;
          }
          if (r != null) backOf.set(k, r);
        }
        if (!backOf.size) return null;
      }
    }
  }
  const cands = svcs.unk.filter((x) => isCand(x) && (!backOf || backOf.has(x)));
  if (!cands.length) return null;
  const rq = requirementAfter(svcs, a, next), P = rq.prevDutyMin || 0, gain = Math.max(P, 720) - Math.max(P, 600);
  if (rq.floorMin !== 600 && rq.floorMin !== 720) return null;
  // (Acerto da R18, 2026-12-25; golden secção 3f.) O BLOCO ACABA NUMA ASSISTÊNCIA EM CASA: numa das leituras o mínimo depois dela é só o
  // piso do sítio (a leitura B do `requirementAfter`: a assistência em casa não é serviço para o repouso, GM1 CS FTL.1.225(c); EASA FAQ
  // 47630) — 12 h na base, 10 h fora (ORO.FTL.235(a)(1)/(b)), por mais longo que seja o período de antes. Com o sítio em dúvida a ponta de
  // baixo desce ao piso de fora, com qualquer "serviço precedente" (a R18 somava-lhe o código colado e ela ficava nas 12 h; e com um
  // serviço de 12 h ou mais antes da assistência a dúvida nem chegava a aparecer).
  const blkA = svcs.filter((x) => x.blk === a.blk), tailSb = !!blkA.length && isHomeSb(blkA[blkA.length - 1]);
  const sbDown = tailSb && rq.floorMin === 720 ? rq.loMin - REDUCED_REST_AWAY_MIN : 0;
  if (!(gain > 0) && !(sbDown > 0)) return null;
  const ex = (rq.reducedBefore || 0) + Math.max(0, (rq.incHiMin != null ? rq.incHiMin : incOf(rq)) || 0);
  // (R19.) `noArr` = não há chegada conhecida antes (o sítio é o valor por omissão): a frase não pode falar do "último voo".
  const noArr = ref.arrAt == null && !(ref.placed && ref.placedAt != null) ? { noArr: true } : {};
  if (rq.floorMin === 600) return { u: cands[0], up: gain, down: 0, ex, ...noArr };
  // no par, com a partida do bloco seguinte a confirmar o sítio (acima): o repouso que houve até à volta, por ida
  const bkOf = (u) => (pair && backOf ? { backMin: backOf.get(u) } : {});
  const bk = pair && backOf ? { backMin: Math.max(...cands.map((k) => backOf.get(k))) } : {};
  // (2.ª revisão independente, 2026-12-25, R18; golden secção 3f.) O mínimo só DESCE até "o serviço precedente ou 10 h, o que for maior"
  // (ORO.FTL.235(b)) — e, se o código é o voo que levou o tripulante para fora, colado antes do bloco no mesmo dia (menos de 10 h até
  // ele: a regra dos blocos), o serviço precedente começa NELE. Código das 05:00, escritório das 09:00 às 17:00: são 12 h, e fora da
  // base o mínimo também são 12 h — não há dúvida nenhuma (dava "incerto, 10 h a 12 h" onde todas as leituras dizem 12 h). Com vários
  // códigos fica o que mais desce.
  if (tailSb) {
    if (!(sbDown > 0)) return null;
    // (As provas depois da 4.ª revisão — "a ida é o voo da chamada", acima.) Só onde a regra é nova (`routed`): com uma ida chamada,
    // a descida é a de cada código — a dela mede-se do fim dela (`xt`) e conta o período dela; fica a que mais desce.
    if (routed && cands.some(called)) {
      // O período de serviço dessa leitura conta desde o 1.º SERVIÇO VERDADEIRO do bloco (ORO.FTL.235(b): "o período de serviço
      // precedente"; a assistência em casa não é serviço para o repouso), não só o código: com um escritório ou um voo antes da
      // assistência, no mesmo bloco, o repouso dessa leitura é o do período inteiro.
      const real0 = blkA.find((x) => !isHomeSb(x));
      const pFrom = (u) => (real0 && +real0.start < +u.start ? +real0.start : +u.start);
      let bestSb = null;
      for (const u of cands) {
        const d = called(u) ? rq.loMin - Math.max(0, minsBetween(end, loEnd(u))) - Math.max(dutyMins(svcs, pFrom(u), loEnd(u)), REDUCED_REST_AWAY_MIN) : sbDown;
        if (d > 0 && (!bestSb || d > bestSb.down)) bestSb = { u, up: 0, down: d, ex, ...noArr, ...bkOf(u) };
      }
      return bestSb;
    }
    return { u: cands[0], up: 0, down: sbDown, ex, ...noArr, ...bk };
  }
  // (Acerto da R18.) O período que o código faz conta até ao 1.º SERVIÇO VERDADEIRO do bloco (`dutyFor235` não conta a assistência em casa
  // que abre o dia): contava-se só até ao início do bloco, e com uma assistência à cabeça a ponta de baixo descia sem razão.
  // … mas só se o bloco continua a ser UM SÓ FORA DA BASE (`tight`): aí a assistência em casa que abre o dia pede 10 h (ORO.FTL.235(b)), não
  // 12 h, e com 10 h ou mais até ao serviço seguinte já são dois períodos (a regra dos blocos do buildLine) — o código fica no primeiro e
  // o "serviço precedente" é só o do segundo: a ponta de baixo desce como sem código colado.
  const hs = +(a.bStart || a.start), hIso = headOf(svcs, a).iso, iReal = blkA.findIndex((x) => !isHomeSb(x)), sReal = iReal >= 0 ? +blkA[iReal].start : hs;
  let tight = true;
  for (let i = 0; i < iReal; i++) if (!(blkA[i].end && minsBetween(blkA[i].end, blkA[i + 1].start) < REDUCED_REST_AWAY_MIN)) tight = false;
  let best = null;
  for (const u of cands) {
    const glued = tight && u.iso === hIso && +u.start < hs && minsBetween(u.end, hs) < REDUCED_REST_AWAY_MIN;
    // (4.ª revisão, achado 1.) Com a ida a acabar depois do fim do bloco (`xt`), o período dessa leitura é mais longo E o repouso
    // conta mais tarde: a descida, medida do fim do bloco, perde as duas coisas.
    const xt = routed ? extOf(u) : 0;
    const down = Math.max(P, 720) - xt - Math.max((glued ? P + dutyMins(svcs, u.start, sReal) : P) + xt, 600);
    if (down > 0 && (!best || down > best.down)) best = { u, up: 0, down, ex, ...noArr, ...bkOf(u) };
  }
  return best;
};
// O teto do mínimo depois de `a` com os códigos de ANTES dele, todos: o sítio em dúvida (`pl`), o repouso reduzido um serviço mais atrás
// (`red`), os códigos antes do bloco e, depois de uma assistência em casa, os de antes do último serviço verdadeiro (`top`: o que pede
// mais). `hiR` = com o sítio e o repouso reduzido; `hiB` = o que chega em todas as leituras. `nextPlace` = o bloco seguinte, para o sítio.
// (Revisão independente, 2026-12-25.) O sítio só troca o piso (10 h ↔ 12 h): o teto sobe, no máximo, até 12 h mais as horas a mais que já
// levava (`pl.ex`) — nunca 2 h por cima de um teto que já vem de 12 h ou mais. `upMin` = o que subiu de facto.
// `deep` (2026-12-26, R24/R25) = pode ainda ler o teto completo de um serviço mais atrás (`unkSbTop`, `unkGroundTop`); a `false` não volta a
// entrar neles — um nível só.
const unkHiBefore = (svcs, a, b, hiA0, nextPlace = b, deep = true) => {
  const pl = unkPlaceDoubt(svcs, a, nextPlace, b != null);   // com `b` é um par; sem ele, o "Repouso até"
  const upMin = hiA0 != null && pl && pl.up ? Math.max(0, Math.min(pl.up, 720 + pl.ex - hiA0)) : 0, hiA = hiA0 != null ? hiA0 + upMin : hiA0;
  const red = hiA != null ? unkReducedBefore(svcs, a, b, deep) : null, hiR = red ? hiA + red.delta : hiA;
  const t1 = unkTopBefore(svcs, a, +a.end, hiR), t2 = hiA != null ? unkSbTop(svcs, a, deep) : null;
  // (O conferidor por leituras com o gerador largo, 2026-12-25, R15; golden secção 3e.) NA LEITURA DA CHAMADA (`svcs.alt`) o bloco de `a`
  // começa na assistência em casa de antes dele (ou ainda antes: sem um repouso pelo meio é o mesmo período). Um código que na linha de
  // base fica "atrás" — 12 h ou mais antes do voo — pode estar COLADO a essa assistência: o período do voo pode ter começado nele
  // (CS FTL.1.225(b)(5): a assistência acabou com a apresentação e não foi repouso; ORO.FTL.105(11)). Lê-se também nessa linha, com os
  // mesmos códigos, e fica o que pede mais (só se lia a linha "sem chamada": um repouso talvez reduzido, um teto baixo de mais).
  const aa = svcs.alt && a.alt ? a.alt : null;
  const t3 = aa && svcs.unk && +(aa.bStart || aa.start) < +(a.bStart || a.start) ? unkTopBefore(svcs.alt, aa, +a.end, hiR, svcs.unk) : null;
  // (R25.) … e, depois de um serviço em terra, o teto completo do último voo (`unkGroundTop`).
  const t4 = deep && hiA != null ? unkGroundTop(svcs, a, b) : null;
  const top = [t1, t2, t3, t4].reduce((m, t) => (t && (!m || t.absMin > m.absMin) ? t : m), null);
  return { pl, upMin, red, hiR, top, hiB: top ? Math.max(hiR, top.absMin) : hiR };
};
// O que se diz de um `top`: colado antes do serviço, atrás dele, ou (`plain`) entre o último serviço verdadeiro e a assistência — aí o
// repouso que houve é exato, sem mais.
// (R25.) `ground`: o código é de antes do último voo e pelo meio houve um serviço em terra — a frase é a do 'groundBetween'.
const topTag = (top) => (top.plain ? {} : top.ground ? { ground: true } : top.glued ? { glued: true } : { prev: true });
const topF = (top) => (top.plain ? { exact: true } : topTag(top));
// UM SERVIÇO SEM HORA DE APRESENTAÇÃO LOGO ANTES DE UM CÓDIGO QUE PODE SER UM VOO (sessão Fable 5.2, 2026-12-26, R30 — o conferidor por
// leituras com as escalas da 2.ª revisão, depois da R29: a escala 2083; golden test:unknown, secção 3g). Um serviço de que a escala só traz
// os calços (`svcs.est`) está fora da linha do repouso, mas existe: antes de um voo CONHECIDO o repouso conta do fim dele e o mínimo não
// se sabe — não se sabe quanto durou — e o motor diz "incerto" (`estBefore`, 'noReport'; ORO.FTL.235(a)/(b): o mínimo é "o serviço
// precedente ou 12 h/10 h, o que for maior"). Antes de um CÓDIGO que pode ser esse voo ninguém olhava para ele: media-se do serviço
// anterior da linha, ou de nada, e antes de um bloco que não é PSV saía "sem mínimo". (Com dois códigos no mesmo dia a dúvida aparecia
// por outro motivo — a regra dos códigos seguidos, que a R29 corrigiu.)
// Devolve o último serviço sem apresentação que acaba depois de `fromMs` e até `toMs`, ou null.
const estJustBefore = (svcs, fromMs, toMs) => {
  let e = null;
  for (const x of (svcs.est || [])) if (+x.end > fromMs && +x.end <= toMs && (!e || +x.end > +e.end)) e = x;
  return e;
};
// Até quando pode COMEÇAR o código `u` antes do bloco que começa em `bMs`: com hora de início, a essa hora; sem horas (`noTimes`), a
// qualquer hora do dia dele.
const unkStartHi = (u, bMs) => (u.loose === 'noTimes' ? Math.min(+u.end, bMs) : +u.start);
// … E COM UMA ASSISTÊNCIA EM CASA PELO MEIO (as escalas 1287 e 2432 das mesmas provas). Quando `a` é uma assistência em casa, o mínimo
// antes de um voo que venha a seguir mede-se pelo último serviço verdadeiro antes da cadeia de assistências (requirementAfterRaw; a
// assistência em casa não é serviço para o repouso — CS FTL.1.225(b)(4), EASA FAQ 47630); se esse for um serviço sem apresentação, o
// mínimo não se sabe (com um voo conhecido: `estBeforeStandby`). Devolve esse serviço, ou null.
const estBehindSb = (svcs, a) => {
  if (!a || !a.end || !isHomeSb(a) || !(svcs.est || []).length) return null;
  const { d, head } = sbChain(svcs, a);
  if (!head) return null;
  let e = null;
  for (const x of svcs.est) if (+x.end <= +a.start && (!d || +x.end > +(d.end || d.start)) && (!e || +x.end > +e.end)) e = x;
  return e;
};
const unkVerdict = (svcs, a, b, st, hiA, nReq = 0, open = false) => {
  const unk = svcs && svcs.unk;
  if (!unk || !unk.length || !a || !a.end || !b) return null;
  const U = unk.filter((u) => +u.end > +a.end && +u.start < +b.start);
  const last = U.length ? U.reduce((m, u) => (+u.end > +m.end ? u : m), U[0]) : null;
  if (st === 'bad') {
    // (Revisão independente, 2026-12-24.) De um código sem as duas horas o fim é o MÁXIMO que pode ter tido: pode ter acabado logo —
    // mede-se do início dele (antes media-se do fim máximo e dizia-se "Não" de certeza).
    // (2026-12-25, REP-1.) Com vários códigos, CADA UM lê-se por si: "curto" só é certo se o for com cada código sozinho como serviço à
    // parte — conta o que deixa MAIS repouso (o que acaba mais cedo). Antes media-se do que acabava mais tarde, e um 2.º código
    // fazia de um incerto um "Não" de certeza. A dúvida leva o nome desse código.
    // (Revisão independente, 2026-12-25.) "O que deixa mais repouso" só vale entre CÓDIGOS. Um serviço CERTO a que faltam horas é um chão
    // comum a todas as leituras: o repouso nunca conta de antes do fim que se lhe conhece (sem hora de início) nem de antes do início
    // (sem hora de fim) — media-se só do código, e um "Não" certo passava a incerto. E um serviço certo SEM HORAS lê-se como um código
    // sem horas: pode ter sido antes do fim do serviço anterior — mede-se do início, não do fim máximo (dava "Não" de certeza).
    const sure = Math.max(+a.end, ...U.map((u) => (u.why === 'noStart' ? +u.endLo : u.why === 'noEnd' ? +u.start : 0)));
    let best = null, from = Infinity;
    for (const u of U) { const f = Math.max(sure, +(u.loose || u.why === 'noTimes' || u.why === 'noEnd' ? u.start : u.why === 'noStart' ? u.endLo : u.end)); if (f < from) { from = f; best = u; } }
    return best && minsBetween(from, b.start) >= REDUCED_REST_AWAY_MIN ? { u: best, last } : null;
  }
  // (2026-12-25, REP-2/REP-3/REP-4.) O que os códigos de ANTES do bloco podem pedir — todos (`unkTopBefore`) — conta também para o troço
  // até ao 1.º código que vem a seguir: se esse for um PSV, antes dele tem de ter havido o mais que o período anterior pode pedir.
  const { pl, upMin, red, hiR, top, hiB } = unkHiBefore(svcs, a, b, hiA);
  if (U.length) {
    const first = U[0];
    const nightsOk = !nReq || localNightsIn(a.end, first.start) >= nReq;
    // (Revisão independente, 2026-12-25.) O repouso até ao 1.º evento QUE PODE SER UM PSV, não até ao 1.º evento: um escritório sem
    // hora de início conta desde as 00:00 e não é um PSV — um código logo a seguir fundia-se com ele sem ser visto, e saía "certo".
    // (4.ª revisão independente, 2026-12-26, achado 11; golden secção 3g.) … e QUE TENHA LEITURA: um código inteiro dentro de um serviço
    // conhecido (`inside`) não pode ser um PSV à parte — esse tempo já é serviço, e a única leitura dele é "nada". Com o teto mais alto
    // da R31, um código dentro de um voo sem apresentação dava "incerto" onde a app sem o código (a única leitura) não diz nada.
    const psv = U.find((u) => u.fdp && !u.inside) || null;
    let ok = nightsOk, who = first;
    if (ok && psv && minsBetween(a.end, psv.start) < hiB) { ok = false; who = psv; }
    // (Sessão Fable 5.2, 2026-12-26, R30 — o conferidor por leituras depois da R29; golden secção 3g.) … E UM SERVIÇO SEM HORA DE APRESENTAÇÃO
    // LOGO ANTES DO CÓDIGO (`estJustBefore`), ou atrás da assistência em casa de onde o repouso conta (`estBehindSb`): se o código for um
    // voo, o mínimo do repouso antes dele depende desse serviço e não se sabe — "incerto", como antes de um voo conhecido. Só antes de um
    // bloco que não é PSV ('na': nos outros o par já vem incerto, do `estBefore`). O número que se vê pode não ser esse repouso: diz-se
    // sem número.
    let est = null;
    if (ok && st === 'na') { const eS = estBehindSb(svcs, a); for (const u of U) { const e = u.fdp && !u.why && !u.inside ? (estJustBefore(svcs, +a.end, unkStartHi(u, +b.start)) || eS) : null; if (e) { ok = false; who = u; est = e; break; } } }
    // (R31.) … e SEM TETO CONHECIDO para o mínimo depois de `a` (`open`: ver unkBeforeNotFdp) — antes de um evento que pode ser um PSV
    // nenhum repouso chega de certeza.
    if (ok && open && psv) { ok = false; who = psv; }
    // (Sessão Fable 5.2, 2026-12-26, R29 — o conferidor dos subconjuntos; golden secção 3g.) DOIS CÓDIGOS DO MESMO DIA com menos do que
    // isso entre eles não têm um repouso curto pelo meio: são um só período (a regra dos blocos do buildLine — dois serviços do mesmo dia
    // sem o repouso mínimo entre eles são um só período de serviço; é uma CONVENÇÃO DA APP, a lei não fala do dia civil). Dava-se
    // "incerto" pelo intervalo entre os dois, e um 3.º código sem horas nesse dia (que os cobre) fazia a dúvida desaparecer: mais um
    // código, menos dúvida. De um dia para o outro fica como estava (quais são "do mesmo dia": ver `ends`, abaixo).
    // (3.ª revisão independente, 2026-12-26, achado 1; golden secção 3g.) SÓ DOIS CÓDIGOS. Um serviço CERTO a que faltam horas (`why`) não
    // se junta assim: um escritório sem hora de início e um código 3 h depois, no mesmo dia, são um período que começou à hora — que a
    // escala não diz — a que o escritório começou, e o repouso ANTES dele pode ter sido curto. Juntavam-se como dois códigos e saía
    // "sem mínimo" onde o gravado dizia, bem, "incerto". `cw` = o período já leva um serviço assim.
    // (4.ª revisão independente, 2026-12-26, achados 7 e 8 — "mais um código, menos dúvida", outra vez; golden secção 3g.) O "MESMO DIA"
    // SÓ JUNTA QUANDO JUNTA EM TODAS AS LEITURAS:
    //   · todos os códigos do período são desse dia, ou já ficaram longe (`ends`: o fim mais tardio por dia). Guardava-se só o dia do
    //     código que acaba por último: um código da véspera até às 04:00, outro por cima do fim dele (já do dia seguinte) e um 3.º
    //     às 10:00 juntavam-se "pelo mesmo dia" — e com o da véspera como serviço e o das 10:00 como voo são 6 h de repouso;
    //   · e nenhum serviço CERTO a que faltam horas fica por cima do período (`whyOver`): esse não se junta assim (acima), venha
    //     antes ou depois na ordem dos inícios.
    // Sem isso a dúvida fica como no gravado: um intervalo curto entre dois códigos é incerto.
    let cs = +first.start, ce = +first.end, cw = !!first.why, ends = { [first.iso]: +first.end };
    const whyOver = (toMs) => U.some((w) => w.why && +w.start <= toMs && +w.end >= cs);
    for (const u of U.slice(1)) {
      if (!ok) break;
      if (+u.start <= ce) { if (+u.end > ce) ce = +u.end; ends[u.iso] = Math.max(ends[u.iso] || 0, +u.end); cw = cw || !!u.why; continue; }
      const cap = unkCap(minsBetween(cs, ce));
      if (minsBetween(ce, u.start) >= cap) { cs = +u.start; ce = +u.end; cw = !!u.why; ends = { [u.iso]: +u.end }; }
      else if (!cw && !u.why && !whyOver(+u.end) && Object.keys(ends).every((d) => d === u.iso || minsBetween(ends[d], u.start) >= cap)) { ce = +u.end; ends[u.iso] = Math.max(ends[u.iso] || 0, +u.end); }
      else ok = false;
    }
    if (ok && st !== 'na') ok = minsBetween(ce, b.start) >= unkCap(minsBetween(cs, ce));
    if (!ok) return { u: who, last, ...(est ? { noNum: true, est: est.iso } : {}) };
  }
  const up = upMin > 0;
  if (st === 'na' || (!top && !red && !up)) return null;
  const act = minsBetween(a.end, b.start);
  if (top && act < top.absMin && top.absMin >= hiR) return { u: top.u, ...topF(top) };
  // … o repouso reduzido um serviço mais atrás e o sítio em dúvida: só quando o repouso cumpre o mínimo sem eles (senão o motivo é o que
  // já lá estava).
  if ((red || up) && act >= hiA && act < hiR) return red ? { u: red.u, prev: true } : { u: pl.u, place: true, noArr: !!pl.noArr };
  return top && act < top.absMin ? { u: top.u, ...topF(top) } : null;
};
// OS CÓDIGOS DENTRO DO BLOCO DE `a` (2026-12-25: a regra F da secção 3d, "um código durante a assistência em casa"; refeita com a revisão
// independente do mesmo dia — R1, R4, R5 e R12, golden test:unknown, secção 3e). Um código que começa depois do início do bloco e acaba
// até ao fim dele, e que tem leitura (não está inteiro dentro de um serviço conhecido), pode mudar duas coisas:
//   · O FIM DO DIA. Se começa DURANTE uma assistência em casa, pode ser o serviço da chamada: a assistência acabou quando ele começou
//     ("standby ceases when the crew member reports", CS FTL.1.225(b)(5)) e o repouso conta do fim DELE (ORO.FTL.105(21)) — mais cedo
//     do que o fim que a escala lhe dá. Só se não houver mais serviço depois (R1: com um escritório ou outra assistência a seguir, o dia
//     acaba com eles em todas as leituras).
//   · O PERÍODO DE SERVIÇO, que "começa quando o tripulante se apresenta" (ORO.FTL.105(11); a hora de apresentação é a que conta para o
//     repouso, GM1 CS FTL.1.225 (c)): com o código, o período vai do início dele — ou do 1.º serviço verdadeiro do bloco, se vier antes
//     (R4) — até ao fim dele, ou do último serviço verdadeiro, se vier depois (R5). O mais que esse período pode pedir é a conta de
//     qualquer código (`unkCap`), do fim de onde o repouso conta nessa leitura.
// Um código entre dois serviços verdadeiros do bloco não muda o período nem o fim: não entra. Uma assistência com um serviço do bloco a
// apresentar-se durante ela acabou nessa apresentação: o fim da escala não conta (como no "Repouso até").
// Devolve, por código: { u, call (começa durante uma assistência em casa), front (antes do 1.º serviço verdadeiro, fora de uma
// assistência), sMs e dutyEndMs (o período com o código; dutyEndLoMs = com o fim mais cedo de um código sem as duas horas), restHiMs e
// restLoMs (de onde o repouso conta nessa leitura: o mais tarde e o mais cedo), endMs (o fim do bloco sem códigos) }.
const unkInBlock = (svcs, a) => {
  if (!svcs.unk || !svcs.unk.length || !a || !a.end) return [];
  const all = svcs.filter((x) => x.blk === a.blk && x.end);
  if (!all.length) return [];
  const real = all.filter((x) => !isHomeSb(x));
  const cutAt = (sb) => real.reduce((m, x) => (+x.start >= +sb.start && +x.start < +sb.end && +x.start < m ? +x.start : m), Infinity);
  const live = all.filter((x) => !isHomeSb(x) || cutAt(x) === Infinity);
  const endMs = live.reduce((m, x) => Math.max(m, +x.end), 0) || +a.end;
  const bs = all.reduce((m, x) => Math.min(m, +x.start), Infinity);
  const ds = real.reduce((m, x) => Math.min(m, +x.start), Infinity), de = real.reduce((m, x) => Math.max(m, +x.end), 0);
  const out = [];
  for (const u of svcs.unk) {
    if (u.inside || u.why || +u.start < bs || +u.end > endMs) continue;
    const calls = all.filter((sb) => isHomeSb(sb) && +u.start >= +sb.start && +u.start < Math.min(+sb.end, cutAt(sb)));
    const rest = live.reduce((m, x) => (calls.includes(x) ? m : Math.max(m, +x.end)), 0);
    const uLo = +(u.loose ? u.start : u.end);
    const restLoMs = Math.max(uLo, rest), restHiMs = Math.max(+u.end, rest);
    const ext = +u.start < ds || +u.end > de;   // estica o período (num bloco só de assistências: sempre)
    if (!ext && !(calls.length && restLoMs < endMs)) continue;
    out.push({ u, call: calls.length > 0, front: !calls.length && +u.start < ds, sMs: Math.min(+u.start, ds), dutyEndMs: Math.max(+u.end, de), dutyEndLoMs: Math.max(uLo, de), restHiMs, restLoMs, endMs });
  }
  return out;
};
// O que se diz de um código dentro do bloco: durante a assistência (`sb`: se a chamada, o repouso conta do fim dele — o que se vê é o
// MÍNIMO do repouso que houve; com mais serviço depois é exato); logo antes do 1.º serviço verdadeiro (`glued`); ou depois dele (exato).
const inBlockF = (r) => (r.call ? { sb: true, ...(r.restLoMs < r.endMs ? { atLeast: true } : { exact: true }) } : r.front ? { glued: true } : { exact: true });
// O CÓDIGO QUE PODE SER O VOO ATRIBUÍDO DURANTE UMA ASSISTÊNCIA NO AEROPORTO (2026-12-27, as provas; golden test:unknown, secção 3i). Se
// for, a assistência acabou quando ele começou (CS FTL.1.225(a)(2); EASA, FAQ 47630) e o repouso conta do fim DELE: mais cedo do que o fim
// que a escala lhe dá. Nas outras leituras (nada, ou um serviço que não é um voo) ela vai até ao fim (ORO.FTL.225(b)) e nada muda: isto só
// desce a ponta de baixo — não há "Não" certo, nem "nunca antes de" o fim da escala. O período conta sempre do início da assistência, ou do
// serviço a que vem colada (ORO.FTL.225(c)). Só até ao voo CONHECIDO que ela tenha (`sbCut`: aí o dia acaba com ele) e sem mais serviço
// depois. Devolve, por código: { u, sMs, dutyEndLoMs, restLoMs } (o período nessa leitura, e de onde o repouso conta).
const unkAirCalls = (svcs, a) => {
  if (!svcs.unk || !svcs.unk.length || !a || !a.end) return [];
  const all = svcs.filter((x) => x.blk === a.blk && x.end), real = all.filter((x) => !isHomeSb(x)), out = [];
  for (const sb of all) {
    if (!isAirportSb(sb) || calledIn(svcs, sb).length) continue;
    const others = real.filter((x) => x !== sb).reduce((m, x) => Math.max(m, +x.end), 0);
    const rest = all.filter((x) => x !== sb && !calledIn(svcs, x).length).reduce((m, x) => Math.max(m, +x.end), 0);
    const sMs = real.reduce((m, x) => Math.min(m, +x.start), Infinity);
    for (const u of svcs.unk) {
      if (u.inside || u.why || !u.fdp || +u.start < +sb.start || +u.start >= +sb.end) continue;
      const uLo = +(u.loose ? u.start : u.end), restLoMs = Math.max(uLo, rest);
      if (restLoMs < +sb.end) out.push({ u, sMs, dutyEndLoMs: Math.max(uLo, others), restLoMs });
    }
  }
  return out;
};
// O MÍNIMO DE TODAS AS LEITURAS de um repouso neste sítio (revisão independente, 2026-12-25, R12): o do repouso reduzido — 12 h na base,
// 10 h fora (CS FTL.1.235(c)(1)), com as horas do prolongamento; com um piso especial (14 h) não há repouso reduzido: é o mínimo de baixo.
const lowFloorOf = (rq) => {
  const r = rq && rq.ref;
  if (!r || !r.ra || r.ra.floorMin !== stdFloor(r.ra.inBase)) return rq.loMin;
  return Math.min(rq.loMin, (r.ra.inBase ? REDUCED_REST_BASE_MIN : REDUCED_REST_AWAY_MIN) + Math.max(0, incOf(rq) || 0));
};
// O veredicto incerto: o código (ou o serviço a que faltam horas: `unkWhy`), o dia, e o que o número do repouso é —
// `unkGlued` (colado antes do serviço) e `unkPrev` (antes dele): o repouso que houve é exato, o que muda é o mínimo;
// `unkExact`: conta do fim de um serviço certo; `unkAtLeast`: é o mínimo que houve (conta do fim do evento, se ele for um
// serviço); sem nenhum: é o máximo.
// `unkLoose` (2026-12-24): o código não tem as duas horas — o tempo dele é o que PODE ter ocupado, e o repouso até ele é "pelo menos".
// `unkNoNum` (revisão independente, 2026-12-24): o número não é nem um mínimo nem um máximo (um código sem horas pode passar a
// meia-noite) — diz-se o motivo, sem o número.
// `unkSb` (2026-12-25): o código começa durante uma assistência em casa — pode ser o serviço (ou o voo) da chamada; a frase fala da
// assistência, não de "um serviço em terra".
// `unkEst` + `unkEstIso` (2026-12-26, R30): o motivo é um serviço SEM HORA DE APRESENTAÇÃO antes do código (o dia dele) — se o código for
// um voo, o mínimo do repouso antes dele depende desse serviço (o repouso conta do fim dele, ou da assistência em casa que veio depois)
// e não se sabe; vem sem número (`unkNoNum`) — salvo até um código sem serviço seguinte (`toCode`, achado 8 da 3.ª revisão): aí o
// repouso conta mesmo do fim desse serviço e o número é o que é.
const unkTag = (u, f = {}) => ({ unkCode: u.code || null, unkIso: u.iso, ...(u.why ? { unkWhy: u.why } : {}), ...(u.loose ? { unkLoose: true } : {}), ...(f.glued ? { unkGlued: true } : {}), ...(f.prev ? { unkPrev: true } : {}), ...(f.ground ? { unkGround: true } : {}), ...(f.after ? { unkAfter: true } : {}), ...(f.sbCut ? { unkSbCut: true } : {}), ...(f.sb ? { unkSb: true } : {}), ...(f.sbAir ? { unkSbAir: true } : {}), ...(f.sbLink ? { unkSbLink: true } : {}), ...(f.place ? { unkPlace: true } : {}), ...(f.noArr ? { unkNoArr: true } : {}), ...(f.exact ? { unkExact: true } : {}), ...(f.atLeast ? { unkAtLeast: true } : {}), ...(f.noNum ? { unkNoNum: true } : {}), ...(f.est ? { unkEst: true, unkEstIso: f.est } : {}) });
const unkUnc = (h, lowMin = REDUCED_REST_AWAY_MIN) => ({ status: 'unc', kind: 'unknownCode', requiredMin: Math.min(lowMin, REDUCED_REST_AWAY_MIN), ...unkTag(h.u, h) });
const withUnknown = (svcs, a, b, out) => {
  if (!svcs.unk || !svcs.unk.length) return out;
  const st = out.v.status;
  // (2026-12-25.) "Curto" pelo piso da base (12 h), mas com o sítio em dúvida: se afinal é fora da base o mínimo desce — curto só se
  // também ficar abaixo desse (e das 10 h de todas as leituras).
  // (R22, a afinação.) `backMin`: o bloco seguinte parte do sítio esperado e o que pode começar fora da base é o código da volta — o
  // repouso que conta é o que houve até ele; se nem esse chega, o sítio não muda nada (nem aqui, nem nos limiares de baixo).
  const pl0 = st === 'bad' && !out.v.kind ? unkPlaceDoubt(svcs, a, b, true) : null;
  const pl = pl0 && pl0.down && pl0.backMin != null && pl0.backMin < Math.max(REDUCED_REST_AWAY_MIN, out.req.loMin - pl0.down) ? null : pl0;
  if (pl && pl.down && (pl.backMin != null || out.actualMin >= Math.max(REDUCED_REST_AWAY_MIN, out.req.loMin - pl.down))) return { ...out, v: unkUnc({ u: pl.u, place: true, noArr: !!pl.noArr }, out.req.loMin - pl.down) };
  // (2026-12-25; revisto na revisão independente — R1, R4, R5, R12.) Os códigos DENTRO do bloco de `a` (`unkInBlock`):
  //   · "curto" só se também o for na leitura em que o dia acabou mais cedo (o código é a chamada da assistência): a contar desse fim,
  //     menos do que o mínimo de todas as leituras DESSE sítio (`lowFloorOf`: 12 h na base, 10 h fora — bastavam as 10 h em todo o lado, e
  //     o par dizia "incerto" onde o "Repouso até" dizia "nunca antes");
  //   · "certo" só se, a contar de onde o repouso conta com o código, houve o mais que esse período pode pedir (`unkCap`).
  const inB = st === 'bad' || st === 'ok' ? unkInBlock(svcs, a) : [];
  if (inB.length && st === 'bad') {
    const thr = Math.max(REDUCED_REST_AWAY_MIN, lowFloorOf(out.req) - (pl && pl.down ? pl.down : 0));
    const r = inB.find((x) => x.call && x.restLoMs < x.endMs && minsBetween(x.restLoMs, b.start) >= thr);
    if (r) return { ...out, v: unkUnc({ u: r.u, ...inBlockF(r) }, out.req.loMin) };
  }
  // (2026-12-27.) … e o mesmo com o voo que pode ter sido atribuído numa assistência no aeroporto (`unkAirCalls`).
  if (st === 'bad') {
    const thr = Math.max(REDUCED_REST_AWAY_MIN, lowFloorOf(out.req) - (pl && pl.down ? pl.down : 0));
    const r = unkAirCalls(svcs, a).find((x) => minsBetween(x.restLoMs, b.start) >= thr);
    if (r) return { ...out, v: unkUnc({ u: r.u, sb: true, sbAir: true, atLeast: true }, out.req.loMin) };
  }
  if (inB.length && st === 'ok') {
    const r = inB.find((x) => minsBetween(x.restHiMs, b.start) < unkCap(dutyMins(svcs, x.sMs, x.dutyEndMs)));
    if (r) return { ...out, v: unkUnc({ u: r.u, ...inBlockF(r) }, out.req.loMin) };
  }
  const h = unkVerdict(svcs, a, b, st, st === 'ok' ? out.v.requiredMin : out.req.hiMin, (out.x && out.x.nightsRequired) || 0);
  if (!h) {
    // (2026-12-26, R27.) … e um código DURANTE a assistência em casa que abre o bloco de `b`, antes do voo chamado (`unkSbCut`):
    //   · "certo" só se, a contar do fim desse código, houve o mais que ele pode pedir (`unkCap`); senão incerto — "pelo menos" o que vai
    //     do fim dele ao voo (com o código é isso; sem ele é o de antes da assistência, que já chegava);
    //   · "curto" só se também o for com o código como serviço: do fim dele ao voo, menos do que o mínimo de todas as leituras desse
    //     sítio (`lowFloorOf`, como nos códigos dentro do bloco de `a`); senão incerto — "no máximo" esse tempo.
    const c = st === 'ok' || (st === 'bad' && !out.v.kind) ? unkSbCut(svcs, b) : null;
    if (c && st === 'ok' && c.lo.min < unkCap(minsBetween(c.lo.u.start, c.lo.u.end))) return { ...out, actualMin: c.lo.min, v: unkUnc({ u: c.lo.u, sb: true, sbCut: true, atLeast: true }, out.req.loMin) };
    if (c && st === 'bad' && c.hi.max >= Math.max(REDUCED_REST_AWAY_MIN, lowFloorOf(out.req) - (pl && pl.down ? pl.down : 0))) return { ...out, actualMin: c.hi.max, v: unkUnc({ u: c.hi.u, sb: true, sbCut: true }, out.req.loMin) };
    return out;
  }
  const L = h.last && h.last.why === 'noStart' ? h.last : null;   // um serviço certo, com o fim conhecido
  return { ...out, actualMin: L ? minsBetween(L.endLo, b.start) : out.actualMin, v: unkUnc({ ...h, exact: !!h.exact || !!(L && !L.amb) }, out.req.loMin) };
};
// UM CÓDIGO DEPOIS DO INÍCIO DE UM BLOCO QUE NÃO É PSV (2026-12-25, o conferidor por leituras; golden test:unknown, secção 3d · E). No
// mesmo dia de um serviço do bloco e sem o repouso mínimo desse serviço pelo meio, o código — se for um voo — é do MESMO período de
// serviço (a regra dos blocos do buildLine: não há período de repouso entre os dois): o bloco passa a ter um PSV, e o repouso antes dele é
// o de antes do bloco (ORO.FTL.235(a)/(b)). Os códigos seguintes, com menos de 10 h entre eles, vão atrás. Devolve o 1.º código que pode
// ser esse PSV, ou null.
// (Revisão independente, 2026-12-25; golden secção 3e.)
//   · R10/R11: um código sem leitura (`inside`: inteiro dentro de um serviço conhecido) não pode ser esse PSV — esse tempo já é serviço.
//   · R8: um código que começa DURANTE uma assistência do bloco é dela em qualquer dia do calendário, como o voo chamado (buildLine): a
//     regra só via os do mesmo dia, e um código depois da meia-noite numa assistência que a atravessa ficava de fora.
const SB_KINDS = new Set(['standby_home', 'standby_airport']);
const unkTailFdp = (svcs, b, out = null) => {
  const blk = svcs.filter((x) => x.blk === b.blk);
  let tail = null, tEnd = 0, tIso = null, tThr = REDUCED_REST_AWAY_MIN, link = null;
  for (const u of svcs.unk) {
    if (u.inside || +u.start < +b.start) continue;
    const uIso = u.iso;
    // o serviço que vem logo antes do código, pela ordem de início — tem de ser deste bloco
    const p = svcs.filter((x) => +x.start <= +u.start).sort((x, y) => +y.start - +x.start)[0];
    const inSb = blk.some((x) => SB_KINDS.has(x.s && x.s.kind) && x.end && +u.start >= +x.start && +u.start < +x.end);
    // (2.ª revisão independente, 2026-12-25, R17; golden secção 3f.) Depois de uma ASSISTÊNCIA EM CASA QUE JÁ ACABOU, não: ela não é
    // serviço para o repouso e é seguida de um repouso próprio (CS FTL.1.225(b)(4); EASA FAQ 47630) — um voo depois dela é a bifurcação
    // da chamada (buildLine), que se julga no par DELE, e antes da assistência a lei não fixa mínimo em nenhuma leitura. A regra contava-a
    // como "um serviço em terra do mesmo dia" e o par de antes saía incerto, com a frase do escritório. Fica só o código que começa
    // DURANTE a assistência (`inSb`: pode ser a chamada).
    const byBlk = !!p && p.blk === b.blk && (inSb || (!isHomeSb(p) && blk.some((x) => !isHomeSb(x) && x.iso === uIso && x.end && x.ra && minsBetween(x.end, u.start) < x.ra.requiredMin)));
    const byTail = !!tail && tIso === uIso && minsBetween(tEnd, u.start) < tThr && !svcs.some((x) => x.blk !== b.blk && +x.start > tEnd - 1 && +x.start <= +u.start);
    if (!byBlk && !byTail) {
      // (O conferidor por leituras, depois da R17 — R21; golden secção 3f.) … MAS ESSE CÓDIGO PODE SER A LIGAÇÃO. Lido como um serviço em
      // terra, fica no bloco da assistência que acabou (a regra dos blocos: mesmo dia, sem o repouso mínimo pelo meio), e um voo a seguir
      // a ele no mesmo dia fica no mesmo bloco sem bifurcação nenhuma — antes do voo está um serviço, não a assistência. O bloco passa a
      // ter um PSV e começa na assistência, que não é repouso (ORO.FTL.105(21)): o repouso antes desse PSV é o de antes dela. O voo pode
      // ser um serviço conhecido (noutro bloco da linha de base: a bifurcação, ou longe de mais da assistência) ou outro código. O limiar
      // é o do serviço em terra que o código seria: a duração dele ou o piso do sítio, o que for maior (como o motor faz com um escritório).
      const sbEnd = !!p && p.blk === b.blk && isHomeSb(p) && p.end && p.ra && p.iso === uIso && +u.start >= +p.end && minsBetween(p.end, u.start) < p.ra.requiredMin;
      if (!sbEnd) continue;
      const thr = Math.max(minsBetween(u.start, u.end), stdFloor(p.ra.inBase));
      const nx = svcs.filter((x) => +x.start > +u.start).sort((x, y) => +x.start - +y.start)[0];
      // (Acerto da R21, as mesmas escalas da 2.ª revisão conferidas outra vez; golden secção 3f.) … TAMBÉM QUANDO O SERVIÇO SEGUINTE JÁ É
      // DESTE BLOCO (outra assistência em casa, um escritório). Lido como serviço em terra, o código cola essa 2.ª assistência a um serviço
      // verdadeiro do mesmo dia e o voo chamado durante ela passa a juntar-se (buildLine, `sbFree`); lido como voo, é ele o PSV desse
      // período — chamado da assistência que acabou, o repouso que conta é o de antes dela; senão, o que houve desde o fim dela, que não
      // chega. Só se via o serviço seguinte noutro bloco, e antes da assistência saía "sem mínimo".
      if (nx && nx.iso === uIso && minsBetween(u.end, nx.start) < thr && (nx.blk === b.blk || svcs.some((x) => x.blk === nx.blk && x.fdp))) { if (out) out.link = true; return u; }
      tail = u; tEnd = Math.max(tEnd, +u.end); tIso = uIso; tThr = thr; link = link || u;
      continue;
    }
    if (u.fdp) { if (!byBlk && link) { if (out) out.link = true; return link; } return u; }
    tail = u; tEnd = Math.max(tEnd, +u.end); tIso = uIso;
  }
  return null;
};
// Antes de um bloco que não é PSV (ver unkVerdict, 'na'): o veredicto incerto, ou null.
const unkBeforeNotFdp = (svcs, a, b) => {
  if (!svcs.unk || !svcs.unk.length || !a || !a.end) return null;
  // (Sessão Fable 5.2, 2026-12-26, R31 — o conferidor por leituras com as escalas da 2.ª revisão, depois da R30: as escalas 2115 e 1358;
  // golden test:unknown, secção 3g.) O TETO É O DO "REPOUSO ATÉ" (`needAfter`), não só o `hiMin` do serviço anterior: se o código for um
  // voo, antes dele tem de ter havido o mais que esse serviço pode pedir EM TODAS AS LEITURAS — com um serviço sem hora de fim antes
  // dele (`openIso`: até ao teto que a lei dá a esse mínimo, ou sem teto), com o repouso de antes talvez reduzido (a linha da chamada:
  // o seguinte aumenta pela diferença, CS FTL.1.235(c)(3)) ou depois de um serviço sem hora de apresentação. É o que o par diz antes
  // de um voo CONHECIDO ('noEnd', 'reducedRestAfter'…); com o código media-se só pelas 12 h/10 h e saía "sem mínimo". `open` = sem teto
  // conhecido: nenhum repouso chega de certeza.
  const nA = needAfter(svcs, a), topA = nA.uncertain ? nA.requiredHiMin : nA.requiredMin, open = topA == null;
  const hiA = Math.max(requirementAfter(svcs, a, null).hiMin, topA || 0), nReq = rotationNightsInfo(svcs, a, null).n;
  const h = unkVerdict(svcs, a, b, 'na', hiA, nReq, open);
  if (h) return unkUnc(h);
  // … e o código que pode fazer do próprio bloco um PSV (`unkAfter`): incerto se antes do bloco não houve o mais que o serviço anterior
  // pode pedir (com os códigos de antes dele, `unkTopBefore`) nem as noites locais. O repouso que houve é exato.
  const tf = {};
  const t = unkTailFdp(svcs, b, tf);
  if (!t) return null;
  // `unkSb` (R13): o código começa durante uma assistência EM CASA do bloco — a frase fala da assistência e da chamada, não de "um serviço
  // em terra" (a assistência em casa não é serviço para o repouso: CS FTL.1.225(b)(4), EASA FAQ 47630).
  const sb = svcs.some((x) => x.blk === b.blk && isHomeSb(x) && x.end && +t.start >= +x.start && +t.start < +x.end);
  const { hiB } = unkHiBefore(svcs, a, b, hiA);
  // (R30.) Com um serviço sem hora de apresentação entre `a` e o bloco (ou atrás da assistência em casa `a`), o mínimo do repouso antes
  // desse PSV depende dele e não se sabe: incerto, sem número.
  const eT = estJustBefore(svcs, +a.end, +b.start) || estBehindSb(svcs, a);
  const short = !!eT || open || minsBetween(a.end, b.start) < hiB || (nReq && localNightsIn(a.end, b.start) < nReq);
  // `sbLink` (R21): o código vem logo DEPOIS de uma assistência em casa e pode ligá-la a um voo do mesmo dia, ou ser ele o voo — a frase
  // diz isso.
  if (short) return unkUnc({ u: t, after: true, ...(sb ? { sb: true } : {}), ...(tf.link ? { sbLink: true } : {}), ...(eT ? { noNum: true, est: eT.iso } : {}) });
  // (R7.) Com um código que pode fazer do bloco um PSV, os códigos ENTRE o serviço anterior e o bloco leem-se como antes de um PSV: se um
  // deles for um serviço, o repouso antes do bloco conta do fim dele, e pode não chegar (cada código lia-se por si, e saía "sem mínimo").
  const h2 = unkVerdict(svcs, a, b, 'ok', hiA, nReq);
  return h2 ? unkUnc(h2) : null;
};
// SEM SERVIÇO ANTERIOR NA LINHA, mas com um código que a app não conhece (ou um serviço a que faltam horas) antes do bloco de
// `b` (ponto 3: um escritório sem hora de início não está na linha — e não pode ficar invisível). Se for um serviço, o repouso
// antes do PSV conta do fim dele: certo só com o mais que um serviço com essa duração pode pedir (unkCap); senão incerto.
// Eventos com menos do que isso entre eles contam como um só período (o lado que pede mais). Até 7 dias para trás.
// (Sessão Fable 5.2, 2026-12-26, R28 — o achado 12b da 2.ª revisão; golden test:unknown, secção 3g.) … E UM BLOCO SEM PSV QUE UM CÓDIGO PODE
// TORNAR NUM PSV (`unkTailFdp`: o código durante a assistência em casa pode ser o voo da chamada, e então o repouso que conta é o de antes
// dela — CS FTL.1.225(b)(5)). Saía-se logo ("o bloco não tem PSV") e, sem serviço anterior, os códigos de antes não se liam: assistência
// às 06:30 com um código durante ela e outro que acaba 10 h antes davam "nada a dizer", quando com um a ser serviço e o outro o voo o
// repouso antes desse voo são 10 h. O motivo é o código que pode ser o voo (`unkAfter`, com a frase da assistência), como com um serviço
// conhecido antes (`unkBeforeNotFdp`); o número é "pelo menos" — conta do fim de um código.
// (R27 — o achado 12a.) … E UM CÓDIGO DURANTE A ASSISTÊNCIA EM CASA QUE ABRE O BLOCO, ANTES DO VOO CHAMADO (`unkSbCut`): ver abaixo.
const unkAlone = (svcs, b) => {
  const unk = svcs && svcs.unk;
  if (!unk || !unk.length || !b) return null;
  const hasFdp = blockHasFdp(svcs, b), tf = {}, t = hasFdp ? null : unkTailFdp(svcs, b, tf);
  if (!hasFdp) {
    // (R30.) Sem serviço anterior NA LINHA, mas com um serviço sem hora de apresentação antes (`estJustBefore`, até 7 dias): antes do
    // código que pode fazer do bloco um PSV (`t`), ou de um código de antes do bloco que pode ser um voo. O repouso antes desse PSV
    // conta do fim desse serviço e o mínimo não se sabe: incerto, sem número.
    const far = +b.start - UNK_BACK_MS;
    const eT = t ? estJustBefore(svcs, far, +b.start) : null;
    if (eT) {
      const sb = svcs.some((x) => x.blk === b.blk && isHomeSb(x) && x.end && +t.start >= +x.start && +t.start < +x.end);
      return { ...unkUnc({ u: t, after: true, ...(sb ? { sb: true } : {}), ...(tf.link ? { sbLink: true } : {}), noNum: true, est: eT.iso }), actualMin: minsBetween(eT.end, b.start), prevIso: eT.iso, nextIso: b.iso };
    }
    for (const u of unk) {
      if (!u.fdp || u.why || u.inside || !(+u.start < +b.start)) continue;
      const e = estJustBefore(svcs, far, unkStartHi(u, +b.start));
      if (e) return { ...unkUnc({ u, noNum: true, est: e.iso }), actualMin: minsBetween(e.end, b.start), prevIso: e.iso, nextIso: b.iso };
    }
    if (!t) return null;
  }
  const U = unk.filter((u) => +u.start < +b.start && +u.end > +b.start - UNK_BACK_MS);
  if (U.length) {
    let first = U[0], last = U[0], cs = +first.start, ce = +first.end;
    for (const u of U.slice(1)) {
      if (+u.start > ce && minsBetween(ce, u.start) >= unkCap(minsBetween(cs, ce))) { first = u; last = u; cs = +u.start; ce = +u.end; } else if (+u.end > ce) { ce = +u.end; last = u; }
    }
    if (!(Math.max(0, minsBetween(ce, b.start)) >= unkCap(minsBetween(cs, ce)))) {
      // O repouso conta do fim do evento SE ele for um serviço: é o mínimo que houve (2.ª revisão, achado 5) — salvo um serviço
      // certo com o fim conhecido (sem hora de início): aí é exato.
      const sure = last.why === 'noStart' && !last.amb;
      const actualMin = Math.max(0, minsBetween(last.why === 'noStart' ? last.endLo : ce, b.start));
      // (Revisão independente, 2026-12-24.) Um código SEM HORAS pode ser um serviço que começa nesse dia e acaba no seguinte: contar das
      // 24:00 do dia dele não dá um mínimo — diz-se sem número.
      const noNum = !sure && last.loose === 'noTimes';
      const num = { exact: sure, atLeast: !sure && !noNum && !(last.why === 'noStart'), noNum };
      if (t) {
        const sb = svcs.some((x) => x.blk === b.blk && isHomeSb(x) && x.end && +t.start >= +x.start && +t.start < +x.end);
        return { ...unkUnc({ u: t, after: true, ...(sb ? { sb: true } : {}), ...(tf.link ? { sbLink: true } : {}), ...num }), actualMin, prevIso: first.iso, nextIso: b.iso };
      }
      return { ...unkUnc({ u: first, ...num }), actualMin, prevIso: first.iso, nextIso: b.iso };
    }
  }
  if (!hasFdp) return null;
  const c = unkSbCut(svcs, b);
  if (!c || !(c.lo.min < unkCap(minsBetween(c.lo.u.start, c.lo.u.end)))) return null;
  return { ...unkUnc({ u: c.lo.u, sb: true, sbCut: true, atLeast: true }), actualMin: c.lo.min, prevIso: c.lo.u.iso, nextIso: c.f.iso };
};
// UM CÓDIGO DURANTE A ASSISTÊNCIA EM CASA QUE ABRE O BLOCO, ANTES DO VOO CHAMADO DURANTE ELA (sessão Fable 5.2, 2026-12-26, R27 — o achado
// 12a da 2.ª revisão; golden test:unknown, secção 3g). A escala mostra a assistência e o voo a apresentar-se durante ela: um bloco só, e o
// repouso que conta é o de antes da assistência (CS FTL.1.225(b)(5)). Mas se o código for um serviço, a assistência acabou quando ele
// começou ("standby ceases when the crew member reports") e o voo deixa de ser uma chamada: o repouso antes dele conta do FIM DESSE
// SERVIÇO (ORO.FTL.235(a)/(b)) — as horas de assistência que a escala mostra a seguir não são repouso (ORO.FTL.105(21)). Um escritório
// conhecido nessas horas dá "curto"; com o código, a app dizia "certo" (ou nada).
//   · Só de um dia para o outro: no mesmo dia do voo, o serviço e o voo são um só período (a regra dos blocos do buildLine) e o repouso
//     que conta continua a ser o de antes da assistência.
//   · Só com o bloco a abrir em assistência(s) em casa até ao voo, e com um código com leitura (não `inside`, nem um serviço a que
//     faltam horas) que acaba antes de o voo se apresentar.
// Devolve { f (o voo), lo: { u, min } (o código que deixa MENOS repouso até ao voo), hi: { u, max } (o que deixa MAIS: um código sem as
// duas horas pode ter acabado logo) } ou null.
const unkSbCut = (svcs, b) => {
  if (!svcs.unk || !svcs.unk.length || !b) return null;
  const blk = svcs.filter((x) => x.blk === b.blk);
  const fi = blk.findIndex((x) => x.fdp && !isHomeSb(x));
  if (fi <= 0) return null;
  const f = blk[fi], sbs = blk.slice(0, fi);
  if (!sbs.every((x) => isHomeSb(x) && x.end)) return null;
  let lo = null, hi = null;
  for (const u of svcs.unk) {
    if (u.inside || u.why || u.iso === f.iso || +u.end > +f.start) continue;
    if (!sbs.some((sb) => +u.start >= +sb.start && +u.start < Math.min(+sb.end, +f.start))) continue;
    const min = minsBetween(u.end, f.start), max = minsBetween(u.loose ? u.start : u.end, f.start);
    if (!lo || min < lo.min) lo = { u, min };
    if (!hi || max > hi.max) hi = { u, max };
  }
  return lo ? { f, lo, hi } : null;
};
// O código novo primeiro: se há um ENTRE os dois serviços, pode ser ele a viagem que falta (o buraco de sítio).
// (Revisão independente, 2026-12-25: o REP-8 tinha ficado só no `needAhead`.) Um código de ANTES do bloco — colado (`unkGlued`) ou atrás
// (`unkPrev`) — só mexe no teto, e com o buraco de sítio já não há teto: o motivo é o buraco, como no "Repouso até" (as vistas davam
// motivos diferentes, e o Início dizia "15 h" como exato onde, com a viagem em falta, são "no máximo 15 h").
const pairBoth = (svcs, a, b) => {
  const raw = pairBothRaw(svcs, a, b), w = withUnknown(svcs, a, b, raw);
  if (w.v.kind !== 'unknownCode') return withGap(svcs, b, w);
  return (w.v.unkGlued || w.v.unkPrev || w.v.unkGround) && gapBefore(svcs, b) ? withGap(svcs, b, raw) : w;
};
// O MÍNIMO A SEGUIR COM O QUE VEM À FRENTE — o "Repouso até" do Início e o `need` da Simulação, a MESMA regra (revisão
// independente, achado 4: só o "Repouso até" a tinha).
//   · Um código que a app não conhece (ou um serviço sem hora de início) que começa antes de o mínimo se cumprir pode ser um
//     serviço que o corta → só a ponta de baixo, sem teto. Colado antes do bloco, o "serviço precedente" pode ser mais longo →
//     o teto é o mais que esse período pode pedir.
//   · O serviço seguinte parte de outro aeroporto e a viagem não está na escala (o buraco de sítio): o mínimo é do sítio onde
//     COMEÇA o PSV seguinte, e não se sabe → a ponta de baixo é o que todas as leituras pedem (no máximo as 10 h do 235(b) —
//     achado 6: vindo da base ficavam 12 h), sem teto.
// `nightEndMs` = o fim das noites locais pedidas (0 se não há).
const needAhead = (svcs, last, nd, nightEndMs = 0) => {
  const lo0 = nd.uncertain ? nd.requiredLoMin : nd.requiredMin, hi0 = nd.uncertain ? nd.requiredHiMin : nd.requiredMin;
  const nextHead = svcs.find((v) => v.blk !== last.blk && +v.start > +last.start && +v.start >= +last.end) || null;
  // (2026-12-25, REP-2/3, REP-5 e REP-8 da revisão; golden test:unknown, secção 3b.) As dúvidas JUNTAM-SE, não se escolhe a primeira:
  //   1 · os códigos ANTES do bloco, todos (`unkTopBefore`: colados, ou atrás com um repouso que pode ter sido reduzido) → o teto sobe;
  //   2 · um código À FRENTE que começa antes de ESSE teto se cumprir (antes media-se com o teto sem os códigos de trás, e a hora
  //       "a partir daqui chega" caía a meio de um código) → sem teto;
  //   3 · o buraco de sítio → a ponta de baixo desce para as 10 h e não há teto, HAJA OU NÃO códigos (antes um código devolvia primeiro
  //       e escondia-o: a ponta de baixo ficava nas 12 h, um "curto" falso entre as 10 h e as 12 h). Com o buraco, um código de ANTES do
  //       bloco não acrescenta nada (já não há teto): o motivo é o buraco; um código à frente pode ser a viagem que falta: o motivo é ele.
  let hi = hi0, code = null, loP = lo0, endLo = null;
  if (svcs.unk && svcs.unk.length) {
    //   0 · (2026-12-25, o REP-6.) o repouso ANTES do bloco pode ter sido um repouso reduzido por causa de um código antes do serviço
    //       anterior (`unkReducedBefore`) → o teto sobe pela diferença;
    //       e o sítio em dúvida (`unkPlaceDoubt`) → 10 h a 12 h;
    const { pl, upMin, red, hiR, top } = unkHiBefore(svcs, last, null, hi0, nextHead);
    if (pl && (pl.down || upMin > 0)) { loP = lo0 - pl.down; hi = hiR; code = { u: pl.u, f: { place: true, noArr: !!pl.noArr } }; }
    if (red) { hi = hiR; code = { u: red.u, f: { prev: true } }; }
    if (top) {
      const h2 = hiR != null ? Math.max(hiR, top.absMin) : null;
      if (h2 == null || h2 > lo0) { hi = h2; if (!red || top.absMin >= hiR) code = { u: top.u, f: topTag(top) }; }
    }
    //   1b · (2026-12-25; revisto na revisão independente — R1, R4, R5, R12.) os códigos DENTRO do bloco (`unkInBlock`):
    //        a ponta de baixo — se o código é a chamada da assistência, o dia acabou com ele: conta desse fim, com o mínimo DESSA leitura
    //        (o período com o código, se for maior do que o mínimo de baixo). Só desce quando dá mais cedo (`endLoMs` = o instante de onde
    //        a ponta de baixo se conta);
    //        o teto — o mais que o período com o código pode pedir (`unkCap`), do fim de onde o repouso conta nessa leitura (antes: sem teto).
    {
      const endMs = +last.end;
      let loAbs = null;
      for (const r of unkInBlock(svcs, last)) {
        if (r.call && r.restLoMs < endMs) {
          const l = r.restLoMs + Math.max(loP, dutyMins(svcs, r.sMs, r.dutyEndLoMs)) * 60000;
          if (l < endMs + loP * 60000 && (loAbs == null || l < loAbs)) { loAbs = l; if (!code) code = { u: r.u, f: r.call ? { sb: true } : {} }; }
        }
        if (hi != null) {
          const h = Math.ceil((r.restHiMs + unkCap(dutyMins(svcs, r.sMs, r.dutyEndMs)) * 60000 - endMs) / 60000);
          if (h > hi) { hi = h; code = { u: r.u, f: r.call ? { sb: true } : r.front ? { glued: true } : {} }; }
        }
      }
      //      … e o voo que pode ter sido atribuído numa assistência no aeroporto (`unkAirCalls`, 2026-12-27): a ponta de baixo conta do fim dele.
      for (const r of unkAirCalls(svcs, last)) {
        const l = r.restLoMs + Math.max(loP, dutyMins(svcs, r.sMs, r.dutyEndLoMs)) * 60000;
        if (l < endMs + loP * 60000 && (loAbs == null || l < loAbs)) { loAbs = l; if (!code) code = { u: r.u, f: { sb: true, sbAir: true } }; }
      }
      if (loAbs != null) endLo = loAbs - loP * 60000;
    }
    const hiMs = hi != null ? Math.max(+last.end + hi * 60000, nightEndMs || 0) : null;
    const ahead = svcs.unk.find((u) => +u.end > +last.end && (hiMs == null || +u.start < hiMs) && (!nextHead || +u.start < +nextHead.start)) || null;
    if (ahead) { hi = null; code = { u: ahead, f: {} }; }
  }
  const g = nextHead ? gapBefore(svcs, nextHead) : null;
  if (!code && !g) return nd;
  const lo = g ? Math.min(lo0, REDUCED_REST_AWAY_MIN) : loP;
  if (g) hi = null;
  const byCode = !!code && !(g && (code.f.glued || code.f.prev || code.f.ground));
  return { ...nd, requiredMin: hi != null ? hi : lo, requiredLoMin: lo, requiredHiMin: hi, uncertain: true, why: byCode ? 'unknownCode' : 'placeGap',
    ...(byCode ? unkTag(code.u, code.f) : {}), ...(g ? { gapFrom: g.from, gapDep: g.dep, gapNextIso: nextHead.iso } : {}), ...(endLo != null ? { endLoMs: endLo } : {}) };
};
const pairBothRaw = (svcs, a, b) => {
  const one = pairOne(svcs, a, b);
  let out;
  if (!svcs.alt || !a.alt || !b.alt) out = one;
  else if (isFork(svcs, b)) out = (one.v.status !== 'bad' || forkCallBad(svcs, a, b)) ? one : { ...one, v: { status: 'unc', kind: 'standbyCall', requiredMin: one.v.requiredMin } };
  else out = mergePair(one, pairOne(svcs.alt, a.alt, b.alt));
  // O bloco de `b` começa numa assistência com o voo chamado durante ela, e antes dela há OUTRA assistência com tempo livre
  // pelo meio: "curto" só se também o for na leitura em que o voo foi atribuído nessa assistência anterior.
  if (out.v.status === 'bad' && !out.v.kind && isHomeSb(a) && isHomeSb(b)) {
    const fdp = svcs.find((x) => x.blk === b.blk && x.fdp);
    if (fdp && calledInOk(svcs, a, +fdp.start)) out = { ...out, v: { status: 'unc', kind: 'standbyCall', requiredMin: out.v.requiredMin } };
  }
  // … e o PSV que vem logo a seguir a uma assistência COLADA a outra assistência em casa (as duas no mesmo dia, o voo já no dia
  // seguinte — 3.ª revisão independente, R2: a anterior era tratada como um serviço verdadeiro e saía "curto"): também aqui há
  // a leitura da chamada na anterior.
  if (out.v.status === 'bad' && !out.v.kind && isHomeSb(a) && b.fdp && !isHomeSb(b)) {
    const ia = svcs.indexOf(a), pa = ia > 0 ? svcs[ia - 1] : null;
    const near = a.ra && Math.round((+b.start - +a.end) / 60000) < a.ra.requiredMin;
    if (near && a.blk !== ia && pa && isHomeSb(pa) && calledInOk(svcs, pa, +b.start)) out = { ...out, v: { status: 'unc', kind: 'standbyCall', requiredMin: out.v.requiredMin } };
  }
  const v = over16(b, out.v);
  return v === out.v ? out : { ...out, v };
};
// Um serviço SEM apresentação antes da assistência (estBefore) dá "curto" pela leitura sem chamada; se o par é uma bifurcação
// e com chamada não é curto, é incerto (revisão independente: a leitura da chamada ficava por ver).
// (5.ª passagem.) … nem quando a leitura "chamado na assistência anterior" (pairBoth → calledInOk) não falha: a escala com
// esse serviço conhecido é um dos casos possíveis da escala sem a apresentação — não pode sair mais severa.
const ebBoth = (svcs, eb, a, b) => {
  if (eb && eb.status === 'bad' && isFork(svcs, b) && !forkCallBad(svcs, a, b)) return { ...eb, status: 'unc', kind: 'standbyCall' };
  if (eb && eb.status === 'bad' && a && a.end && isHomeSb(a)) {
    const pb = pairBothRaw(svcs, a, b);
    if (pb.v.status === 'unc' && pb.v.kind === 'standbyCall') return { ...eb, status: 'unc', kind: 'standbyCall' };
  }
  return over16(b, eb);
};

// O MÍNIMO A MOSTRAR depois do bloco de `last` — o "Repouso até" do Início e o `need` da Simulação (5.ª revisão independente,
// E4; 2026-11-12, o Nuno: "tem é que seguir a lei"). Quando o mínimo depende de uma leitura que a lei não fecha, a app NÃO
// escolhe: devolve as duas pontas — `requiredLoMin` (o exigido em todas as leituras: antes dele o "Tenho descanso?" diz
// "Não") e `requiredHiMin` (o que chega em todas: a partir dele diz "Sim") —, `uncertain` e o motivo `why` (o `doubtKind`
// do requirementAfter, ou 'noReport'). `requiredMin` é então a ponta de cima (a que vale em qualquer leitura); sem teto
// conhecido (só assistência em casa desde um serviço SEM apresentação, E3) fica a de baixo e `requiredHiMin` = null.
const needAfter = (svcs, last) => {
  const one = needOne(svcs, last);
  if (!svcs.alt || !last.alt) return one;
  // Se na linha da chamada o bloco de `last` continua (é uma assistência com um voo logo a seguir), o mínimo dessa linha é o de
  // depois do VOO, outro repouso: fica o de depois da assistência (revisão independente: misturavam-se os dois).
  // (2026-11-12.) … mas as bifurcações ANTERIORES continuam a ter as duas leituras, e o mínimo depois de uma assistência no
  // aeroporto (que é período de serviço) pode depender delas: lê-se uma 3.ª linha, com chamada em todas menos nesta.
  let L2 = svcs.alt, last2 = last.alt;
  { const ab = svcs.alt.filter((x) => x.blk === last.alt.blk);
    if (ab[ab.length - 1] !== last.alt) {
      if (!isAirportSb(last) || !svcs.src) return one;
      L2 = buildLine(svcs.src.duties, svcs.src.ctx, (sb) => !(sb.iso === last.iso && +sb.start === +last.start));
      // (Revisão independente da ordem na escala, 2026-12-26; golden "revisão 1".) … e com o MESMO FIM: duas assistências no aeroporto com o
      // mesmo início, uma delas sem hora de fim, têm o mesmo dia, início e tipo — vinha a que não tem fim (sem `ra`) e a conta rebentava.
      const endMs = (x) => (x.end ? +x.end : null);
      last2 = L2.find((x) => x.iso === last.iso && +x.start === +last.start && endMs(x) === endMs(last) && (x.s && x.s.kind) === (last.s && last.s.kind)) || null;
      if (!last2) return one;
    } }
  // Nas duas leituras de uma bifurcação anterior (ver pairBoth): a ponta de baixo é a menor, a de cima a maior.
  const two = needOne(L2, last2);
  const lo = (n) => (n.uncertain ? n.requiredLoMin : n.requiredMin), hi = (n) => (n.uncertain ? n.requiredHiMin : n.requiredMin);
  if (lo(one) === lo(two) && hi(one) === hi(two)) return one;
  const l = Math.min(lo(one), lo(two)), h = (hi(one) == null || hi(two) == null) ? null : Math.max(hi(one), hi(two));
  if (h != null && l === h) return { requiredMin: h };
  const ext = requirementAfter(svcs, last, null).extOption !== requirementAfter(L2, last2, null).extOption;
  return { requiredMin: h != null ? h : l, requiredLoMin: l, requiredHiMin: h, uncertain: true,
    why: one.why || two.why || (ext ? 'extAfterStandby' : 'reducedRestAfter'), estIso: one.estIso || two.estIso || null };
};
const needOne = (svcs, last) => {
  const req = requirementAfter(svcs, last, null);
  const noReport = isHomeSb(last) ? estBeforeStandby(svcs.est, svcs, last, last) : null;
  // Um serviço sem apresentação por baixo do início do bloco (`estUnder`): o período começou antes, não se sabe quando — fica o que
  // é certo (o mínimo que se vê, e pelo menos dos calços de saída ao fim do bloco), sem teto.
  const eu = !isHomeSb(last) ? estUnder(svcs.est, svcs, last) : null;
  if (eu) { const lo = eu.apart ? req.loMin : Math.max(req.loMin, dutyMins(svcs, eu.off, last.end)); return { requiredMin: lo, requiredLoMin: lo, requiredHiMin: null, uncertain: true, why: 'noReport', estIso: eu.iso }; }
  // Falta a hora de fim de um serviço anterior (ver `openIso`): as duas pontas — o mínimo de todas as leituras e o teto que a
  // lei lhe dá (`openCapMin`; sem teto conhecido fica só a de baixo) —, com o motivo.
  if (req.openIso && !noReport) {
    const top = req.openCapMin != null ? Math.max(req.hiMin, req.openCapMin) : null;
    return { requiredMin: top != null ? top : req.loMin, requiredLoMin: req.loMin, requiredHiMin: top, uncertain: true, why: 'noEnd', estIso: req.openIso };
  }
  const uncertain = req.loMin < req.hiMin || !!noReport;
  if (!uncertain) return { requiredMin: Math.max(req.requiredMin, req.loMin) };
  return { requiredMin: noReport ? req.loMin : req.hiMin, requiredLoMin: req.loMin, requiredHiMin: noReport ? null : req.hiMin, uncertain: true,
    why: noReport ? 'noReport' : (req.doubtKind || 'legTimes'), estIso: noReport ? noReport.estIso : null };
};

export function restStatus(duties = {}, todayISO, ref = new Date(), ctx = {}) {
  const svcs = restServices(duties, ctx);
  // O PRÓXIMO é o 1.º serviço cujo REPORT ainda não passou (2026-11-04, golden test:reststatus) e que COMEÇA um bloco: a 2.ª
  // metade de um repartido é o mesmo serviço, não há um repouso antes dela.
  const refMs = +ref;
  let next = null;
  for (const v of svcs) { if (v.iso < todayISO || +v.start <= refMs || +v.bStart !== +v.start) continue; if (!next || +v.start < +next.start) next = v; }
  if (!next) {
    // Sem serviço seguinte, mas com um código que a app não conhece à frente: se for um PSV, o repouso antes dele conta — as
    // horas e, depois de uma rotação com fuso, as noites locais (como o "Repouso até").
    // (Revisão independente, 2026-12-24.) De um código SEM HORAS só se sabe o dia: conta enquanto esse dia não acabar e mede-se até
    // ao início dele ou, se o último serviço acaba já dentro desse dia, até esse fim (antes desaparecia: "Sem dados suficientes").
    // "Pelo menos" só quando o INÍCIO não se sabe (sem horas, ou um serviço sem hora de início); um serviço só com a hora dos calços
    // tem a apresentação antes dela: o que se vê é o máximo.
    const day = (x) => x.loose === 'noTimes';
    const u = (svcs.unk || []).find((x) => (day(x) ? +x.end > refMs : +x.start > refMs) && x.fdp !== false);
    const p = u ? before(svcs, day(u) && +u.start < refMs ? ref : u.start)[0] || null : null;
    const uStart = u && p && p.end && day(u) && +u.end > +p.end ? new Date(Math.max(+u.start, +p.end)) : (u ? u.start : null);
    if (u && p && p.end && +p.end <= +uStart) {
      const atLeast = u.loose ? day(u) : (u.why === 'noStart' || u.why === 'noTimes');
      // (3.ª revisão independente, 2026-12-26, achado 8; golden test:unknown, secção 3g.) COM UM SERVIÇO SEM HORA DE APRESENTAÇÃO PELO MEIO
      // (fora da linha: `svcs.est`), o repouso antes do código conta do fim DELE — os calços de chegada sabem-se — e não do último serviço
      // com as horas todas: dizia-se "11 h 30 antes do código" como número exato quando eram 7 h 30. E o mínimo depende desse serviço, de
      // que não se sabe quanto durou (o que o 'noReport' diz antes de um voo conhecido): avisa-se sempre, com o dia dele (`unkEst`).
      const eJ = estJustBefore(svcs, +p.end, +uStart);
      if (eJ) return { id: 'rest', ...unkUnc({ u, atLeast, est: eJ.iso }), status: 'warn', actualMin: minsBetween(eJ.end, uStart), toCode: true, prevIso: eJ.iso, nextIso: u.iso };
      const act = minsBetween(p.end, uStart), nR = rotationNightsInfo(svcs, p, null).n;
      if (act < requirementAfter(svcs, p, null).hiMin || (nR && localNightsIn(p.end, uStart) < nR)) return { id: 'rest', ...unkUnc({ u, atLeast }), status: 'warn', actualMin: act, toCode: true, prevIso: p.iso, nextIso: u.iso };
    }
    return { id: 'rest', status: 'neutral', kind: 'noNext' };
  }
  // O ANTERIOR: o último a começar antes do próximo (a adjacência importa p/ o repouso).
  const prev = before(svcs, next.start, next)[0] || null;
  if (!prev) { const h0 = unkAlone(svcs, next); return h0 ? { id: 'rest', ...h0, status: 'warn' } : { id: 'rest', status: 'neutral', kind: 'noPrev', nextIso: next.iso }; }
  if (!prev.end) return { id: 'rest', status: 'neutral', kind: 'noPrevEnd', prevIso: prev.iso, nextIso: next.iso };
  const actualMin = restBetween(prev, next);
  // Antes de um serviço que não é PSV a lei não fixa mínimo (ORO.FTL.235(a)/(b): "antes de um PSV").
  if (!blockHasFdp(svcs, next)) {
    const uv = unkBeforeNotFdp(svcs, prev, next);
    if (uv) return { id: 'rest', ...uv, status: 'warn', actualMin, prevIso: prev.iso, nextIso: next.iso };
    return { id: 'rest', status: 'ok', kind: 'notFdp', actualMin, requiredMin: null, prevIso: prev.iso, nextIso: next.iso };
  }
  const eb = ebBoth(svcs, estBefore(svcs.est, svcs, prev, next), prev, next);
  if (eb) return { id: 'rest', ...eb, status: eb.status === 'unc' ? 'warn' : eb.status };
  const pr = pairBoth(svcs, prev, next), v = pr.v;
  return {
    // 'warn' + kind 'legTimes' = incerto: o serviço anterior tem as horas das pernas que não batem certo.
    id: 'rest', ...v, status: v.status === 'unc' ? 'warn' : v.status, actualMin: pr.actualMin, floorMin: pr.x.floorMin, prevDutyMin: pr.x.prevDutyMin,
    prevIso: prev.iso, nextIso: next.iso, place: pr.x.place, reason: pr.x.reason, extOption: pr.x.extOption,
    nightsRequired: pr.x.nightsRequired, nightsActual: pr.x.nightsActual,
  };
}

// O repouso ANTES e DEPOIS de um serviço da escala (o que `pick(s, iso)` escolher) — a Simulação (auditoria A-242). A regra é a
// do restStatus: o mínimo é o período de serviço anterior (o BLOCO, se for repartido) ou 12 h (base) / 10 h (fora), com os pisos
// de 14 h e os prolongamentos, e as noites locais na base depois de uma rotação com fuso (CS 235(b)(3)). Mede-se à volta do
// BLOCO do serviço: antes do 1.º serviço do bloco e depois do último (os do mesmo bloco são um só PSV — julga-os o PSV do dia).
// Devolve null se o serviço não estiver na escala; senão { before, after, need } — `before`/`after` = null sem vizinho, ou
//   { status: 'ok'|'bad'|'unc'|'na', actualMin, requiredMin, floorMin, prevDutyMin, prevIso, nextIso, place, reason,
//     extOption, nightsRequired, nightsActual } ('unc' = o serviço anterior não tem fim conhecido; 'na' = o seguinte não é
//   PSV, a lei não fixa mínimo); `need` = o mínimo a seguir ao bloco (como o "Repouso até"): { requiredMin, nightsRequired }.
// Serviços SEM apresentação (o calendário nem sempre a traz): ficam fora da linha do repouso (não se sabe quando começaram),
// mas o fim — e os calços de saída — são conhecidos. { iso, off, end, fdp, floorLowMin, dutyLowMin }: o piso mais baixo possível
// (10 h: fora da base, ORO.FTL.235(b), e na base com alojamento adequado, 235(a)(2)) e o serviço mínimo (dos calços ao fim).
const estServices = (duties = {}, ctx = {}) => {
  const { postFlightMin = 0, from = null, to = null } = ctx || {};
  const at = (iso, min, add = 0) => { const x = new Date(iso + 'T00:00:00'); x.setDate(x.getDate() + add); x.setHours(0, min, 0, 0); return x; };
  const hm2 = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const out = [];
  for (const iso in duties) {
    const d = duties[iso]; if (!d || d.deleted) continue;
    if ((from && iso < from) || (to && iso > to)) continue;
    for (const s of [d, ...(Array.isArray(d.extra) ? d.extra : [])]) {
      if (!s || s.report_time || s.kind === 'reserve') continue;
      const offM = hm2(s.block_off != null ? s.block_off : (Array.isArray(s.legs) && s.legs.length ? s.legs[0].off : null));
      const onM = hm2(s.block_on), soM = hm2(s.signOff);
      if (offM == null || onM == null) continue;
      const fl = (s.kind || 'flight') === 'flight';
      let endM = soM != null ? soM : onM + (fl ? (postFlightMin || 0) : 0);
      while (endM < offM) endM += 1440;
      // (2026-12-27; golden "fuso: …".) Dos calços de saída ao fim, em tempo que passou (o fim pode estar noutro relógio), e os relógios das pontas.
      const clk = dutyClock({ ...s, report_time: `${String(Math.floor(offM / 60)).padStart(2, '0')}:${String(offM % 60).padStart(2, '0')}` }, { date: iso, endMin: endM % 1440 });
      out.push({ iso, s, off: at(iso, offM), end: at(iso, endM), fdp: isFdpDuty(s), floorLowMin: 600, dutyLowMin: clk && clk.realMin != null ? clk.realMin : endM - offM, clk });
    }
  }
  return out;
};

// A linha do repouso de uma escala (para quem pergunta por muitos dias da MESMA escala — a importação calcula-a uma vez e passa-a
// em `ctx.svcs`/`ctx.est` ao restAround).
export const restTimeline = (duties = {}, ctx = {}) => ({ svcs: restServices(duties, ctx), est: estServices(duties, ctx) });

// O veredicto de TODOS os repousos de uma escala (entre blocos, antes de um PSV) — a mesma regra do "Tenho descanso?", para
// as Estatísticas contarem o mesmo (revisão independente, noite 11): [{ prevIso, nextIso, actualMin, status, kind, … }].
export const restVerdicts = (duties = {}, ctx = {}) => {
  const svcs = restServices(duties, ctx), est = svcs.est;
  const out = [];
  { const h0 = svcs.length ? unkAlone(svcs, svcs[0]) : null; if (h0) out.push(h0); }   // antes do 1.º serviço da linha
  for (let i = 1; i < svcs.length; i++) {
    const b = svcs[i], a = before(svcs, b.start, b)[0] || svcs[i - 1];   // o mesmo "anterior" do restStatus e do restAround
    if (b.blk !== i || !a.end) continue;
    if (!blockHasFdp(svcs, b)) {   // só à entrada de um bloco com PSV — salvo se um código novo pelo meio pode ser um
      const uv = unkBeforeNotFdp(svcs, a, b);
      if (uv) out.push({ prevIso: a.iso, nextIso: b.iso, actualMin: restBetween(a, b), ...uv });
      continue;
    }
    const eb = ebBoth(svcs, estBefore(est, svcs, a, b), a, b);
    if (eb) { out.push(eb); continue; }
    const pr = pairBoth(svcs, a, b);
    out.push({ prevIso: a.iso, nextIso: b.iso, actualMin: pr.actualMin, ...pr.v });
  }
  return out;
};

export function restAround(duties = {}, pick, ctx = {}) {
  const svcs = (ctx && ctx.svcs) || restServices(duties, ctx);
  const me = svcs.find((v) => (v.members ? v.members.some((m) => pick(m.s, m.iso)) : pick(v.s, v.iso)));
  if (!me) return null;
  const blk = svcs.filter((v) => v.blk === me.blk);
  const first = blk[0], last = blk[blk.length - 1];
  const prev = before(svcs, first.start, first)[0] || null;
  // O seguinte: o que começa depois do último do bloco — ou, se o último é uma assistência, o serviço de OUTRO bloco que se apresentou à hora
  // dela e a acabou (`tiedSbOf`), como quando ela começa um minuto antes. (2.ª revisão independente; golden "anterior: duas assistências…".)
  const next = (isStandbySvc(last) ? svcs.find((v) => +v.start === +last.start && tiedSbOf(svcs, v) === last) : null)
    || svcs.find((v) => v.blk !== me.blk && +v.start > +last.start) || null;
  // … e o "depois" mede-se do MESMO anterior que o par: num empate pode ser outro serviço (um sem hora de fim: falta essa hora). A folha do
  // serviço dizia "Sim, 13 h" ao lado de um "falta a hora de fim".
  const nextPrev = next ? before(svcs, next.start, next)[0] : null;
  const from = nextPrev && +nextPrev.start === +last.start ? nextPrev : last;
  const pair = (a, b) => {
    const base = { prevIso: a.iso, nextIso: b.iso, place: a.ra ? (a.ra.inBase ? 'base' : 'away') : null };
    if (!a.end) return { ...base, status: 'unc', kind: 'noPrevEnd' };
    const actualMin = restBetween(a, b);
    if (!blockHasFdp(svcs, b)) { const uv = unkBeforeNotFdp(svcs, a, b); return uv ? { ...base, ...uv, actualMin } : { ...base, status: 'na', kind: 'notFdp', actualMin, requiredMin: null }; }
    // 'unc' + kind 'legTimes': as pernas do serviço anterior não batem certo e o mínimo depende das horas certas.
    const pr = pairBoth(svcs, a, b);
    return { ...base, place: pr.x.place, ...pr.v, actualMin: pr.actualMin, floorMin: pr.x.floorMin, prevDutyMin: pr.x.prevDutyMin, reason: pr.x.reason, extOption: pr.x.extOption, nightsRequired: pr.x.nightsRequired, nightsActual: pr.x.nightsActual };
  };
  let need = null;
  if (last.end) { const nI = rotationNightsInfo(svcs, last, null), nEnd = nI.n ? nthLocalNightEnd(last.end, nI.n) : null; need = { ...needAhead(svcs, last, needAfter(svcs, last), nEnd ? +nEnd : 0), nightsRequired: nI.n || null, ...(nI.n && !nI.sure ? { nightsUncertain: true } : {}) }; }
  // (2026-12-27, as provas; golden "colada: o mínimo a seguir, na Simulação".) Uma assistência deste bloco que um serviço de OUTRO bloco
  // acabou (o voo do dia seguinte, chamado durante ela): não há repouso a seguir a este bloco — é o de depois desse voo, que o dia dele
  // mostra. Dizia-se um mínimo a contar do fim que a assistência tinha na escala, e o "Repouso até" dizia outra hora.
  if (need && blk.some((v) => calledIn(svcs, v).some((x) => x.blk !== me.blk))) need = null;
  // … e com um código que pode ser essa chamada (`callCodes`), as pontas são as do "Repouso até" (as mesmas leituras).
  else if (need && callCodes(svcs, blk).length) {
    const w = restUntilAfter(svcs.src.duties, last.iso, svcs.src.ctx);
    if (w && w.uncertain && w.endMs === +last.end) need = { ...need, uncertain: true, requiredMin: w.requiredMin, requiredLoMin: w.requiredLoMin, requiredHiMin: w.requiredHiMin, why: w.why, ...(w.unkCode ? { unkCode: w.unkCode, unkIso: w.unkIso } : {}) };
  }
  let beforeR = prev ? pair(prev, first) : unkAlone(svcs, first), afterR = next ? pair(from, next) : null;
  // Um serviço SEM apresentação entre este e o vizinho (bloco 4): o repouso fica incerto — ou curto, se nem o mínimo mais
  // baixo possível cabe. Antes: o repouso real é conhecido (do fim dele à apresentação), o mínimo é o serviço dele (≥ o que se
  // vê) ou o piso. Depois: a apresentação dele vem antes dos calços, logo o repouso é no máximo até aos calços.
  const est = (ctx && ctx.est) || estServices(duties, ctx);
  const ebR = prev ? ebBoth(svcs, estBefore(est, svcs, prev, first), prev, first) : estBefore(est, svcs, prev, first);
  // (Revisão independente, achado 5.) Antes de um serviço que não é PSV, a dúvida de um código novo não se troca por "sem mínimo".
  if (ebR && !(ebR.status === 'na' && beforeR && beforeR.kind === 'unknownCode')) beforeR = ebR;
  // (2.ª volta da revisão independente, 2026-12-27; golden "sem apresentação: … e no mesmo dia…".) O "depois" lê o mesmo que o "antes" do serviço
  // seguinte: um serviço sem apresentação colado ANTES deste, ou por baixo dele, tira a certeza ao mínimo (`estUnder`). A Simulação lê
  // este "depois", e dizia "Sim" ao lado do "falta a apresentação" das outras vistas.
  if (next) { const ebA = ebBoth(svcs, estBefore(est, svcs, from, next), from, next); if (ebA && !(ebA.status === 'na' && afterR && afterR.kind === 'unknownCode')) afterR = ebA; }
  const lastEnd = last.end || last.start;
  const ea = est.filter((e) => +e.off >= +lastEnd && (!next || +e.off < +next.start)).sort((a, b) => +a.off - +b.off)[0];
  if (ea && last.end) {
    const base = { prevIso: last.iso, nextIso: ea.iso, estIso: ea.iso };
    const maxMin = Math.round((+ea.off - +last.end) / 60000);
    if (!ea.fdp) afterR = { ...base, status: 'na', kind: 'notFdp', actualMin: maxMin, requiredMin: null };
    else {
      // "Curto" só abaixo do mínimo de todas as leituras (`loMin`: as pernas do anterior podem não bater certo).
      const reqA = requirementAfter(svcs, last, null);
      const { loMin } = reqA;
      const bandA = !reqA.reducedBeforeSure && maxMin < loMin ? reducedBand(maxMin, loMin, reqA.ref || last, incOf(reqA)) : null;   // só como repouso reduzido → não é curto de certeza
      const sameFdp = ea.iso === last.iso && maxMin < SHORTEST_REST_MIN;   // no mesmo dia, a menos de 10 h: pode ser o mesmo PSV
      afterR = (maxMin < loMin && !bandA && !sameFdp) ? { ...base, status: 'bad', actualMin: maxMin, requiredMin: loMin } : { ...base, status: 'unc', kind: 'noReport', actualMin: maxMin };
    }
  }
  return { before: beforeR, after: afterR, need };
}

// O REPOUSO QUE HOUVE ANTES de um serviço, em minutos, quando se sabe mesmo (a estimativa da fadiga, 2026-12-24). null sem serviço anterior, ou com
// alguma coisa por saber pelo meio — um código por conhecer, uma viagem que falta, um serviço sem horas, uma chamada na assistência: aí o repouso
// verdadeiro pode ter sido menor do que o que se vê. `ra` = o resultado do restAround.
const REST_UNSURE = new Set(['unknownCode', 'placeGap', 'noReport', 'noPrevEnd', 'standbyCall']);
export const restBeforeSure = (ra) => { const b = ra && ra.before; return b && b.actualMin != null && !REST_UNSURE.has(b.kind) ? b.actualMin : null; };

// "Repouso até": o fim do último serviço de `iso` + o mínimo a seguir — a MESMA regra do restStatus (a pílula e esta
// frase nunca podem discordar). Sem o serviço seguinte conhecido, um prolongamento conta como opção (i) ou (ii) pelo
// repouso anterior. null sem dados.
export function restUntilAfter(duties = {}, iso, ctx = {}, depth = 0) {
  // A linha é a MESMA das outras vistas, com os serviços sem fim conhecido lá dentro (7.ª passagem: sem eles o "Repouso até"
  // contava como repouso o tempo de um serviço sem fim e discordava da Simulação). Só o serviço de onde se conta tem de ter fim.
  const svcs = restServices(duties, ctx);
  // (… e, num dia cujos serviços ficaram todos DENTRO de um serviço de outro dia — ver buildLine, "inteiro dentro de outro serviço" —, o
  // serviço que os contém.)
  const ofDay = svcs.filter((v) => v.iso === iso && v.end).sort((a, b) => +b.end - +a.end)[0]
    || svcs.filter((v) => v.end && v.inside && v.inside.some((m) => m.iso === iso)).sort((a, b) => +b.end - +a.end)[0];
  if (!ofDay) return null;
  // Conta-se do fim do BLOCO: uma assistência com o voo chamado durante ela (que pode ser já do dia seguinte) só acaba com o voo.
  // … e uma assistência com um serviço do bloco a apresentar-se DURANTE ela acabou nessa apresentação ("standby ceases when
  // the crew member reports", CS FTL.1.225(b)(5)): o fim que estava na escala não conta (2.ª revisão independente).
  // (Revisão independente da ordem na escala, 2026-12-26; golden "revisão 3".) … esteja esse serviço no bloco dela ou NOUTRO: a assistência
  // colada a outra assistência em casa fica no bloco dessa, e o voo que se apresentou durante ela num bloco só dele — conta-se do fim
  // do bloco do VOO (dizia-se "até às 08:30", 12 h depois do fim que a assistência tinha na escala, quando o voo acabou às 16:15).
  // (2.ª revisão independente; golden "anterior: …".) Acaba com o PRIMEIRO que se apresenta durante ela (e os da mesma hora): o do dia seguinte
  // já não é chamada dela, mesmo que comece antes do fim que ela tinha na escala — o "Repouso até" saltava para o fim desse. E a assistência
  // NO AEROPORTO acaba da mesma maneira com o voo atribuído durante ela (CS FTL.1.225(a)(2); EASA, FAQ 47630): o par já contava do fim do voo.
  // (A regra é a `calledIn`, acima: serve também a Simulação.)
  const cut = (sb) => calledIn(svcs, sb).length > 0;
  const blkOwn = svcs.filter((v) => v.blk === ofDay.blk);
  const blkIds = new Set([ofDay.blk, ...blkOwn.flatMap((v) => calledIn(svcs, v).map((x) => x.blk))]);
  const blkEvery = svcs.filter((v) => blkIds.has(v.blk));
  const blkAll = blkEvery.filter((v) => v.end);
  const mine = blkAll.filter((v) => !cut(v)).sort((a, b) => +b.end - +a.end)[0] || ofDay;
  // (… golden "revisão 7".) Um serviço SEM HORA DE FIM que começou quando este já tinha começado (o voo chamado numa assistência no
  // aeroporto, por exemplo): não se sabe quando o período acabou — não há "Repouso até" (dizia-se "até às 20:00", do fim da assistência).
  // … ou uma assistência no aeroporto sem hora de fim com a MESMA apresentação, que este serviço não acaba (ver `openAirportSb`; golden
  // "revisão 8"): o anterior do voo seguinte é ela ("falta a hora de fim"), e o "Repouso até" não pode dizer outra coisa.
  // … ou qualquer serviço que não é assistência, sem hora de fim e com a mesma apresentação, noutro bloco (golden "anterior: … dois voos").
  if (blkEvery.some((v) => !v.end && +v.start >= +mine.start) || svcs.some((v) => !v.end && +v.start === +mine.start && (!isStandbySvc(v) || openAirportSb(v, mine)))) return null;
  // Noites locais na base depois de uma rotação com fuso (CS 235(b)(3)(i)): o repouso só acaba quando as tiver.
  const nI = rotationNightsInfo(svcs, mine, null), nights = nI.n;
  const nightEnd = nights ? nthLocalNightEnd(mine.end, nights) : null;
  // … e o que vem à frente (um código que a app não conhece, o buraco de sítio): needAhead, a mesma regra da Simulação.
  const nd = needAhead(svcs, mine, needAfter(svcs, mine), nightEnd ? +nightEnd : 0);
  const { requiredMin } = nd;
  // As noites locais valem em todas as leituras quando são certas; incertas (um serviço em terra desde o regresso da rotação,
  // ver rotationNightsInfo) só entram na ponta de cima.
  const until = (min, withNights = true) => Math.max(+mine.end + min * 60000, nightEnd && withNights ? +nightEnd : 0);
  const out = { untilMs: until(requiredMin), ...nd, endMs: +mine.end, nightsRequired: nights || null };
  const nUnc = !!(nightEnd && !nI.sure);
  if (nd.uncertain || nUnc) {
    const lo = nd.uncertain ? nd.requiredLoMin : requiredMin, hi = nd.uncertain ? nd.requiredHiMin : requiredMin;
    out.untilLoMs = nd.endLoMs != null ? Math.max(nd.endLoMs + lo * 60000, nightEnd && nI.sure ? +nightEnd : 0) : until(lo, nI.sure); out.untilHiMs = hi != null ? until(hi) : null;
    // Se as duas pontas dão a mesma hora (mandam as noites certas), deixa de haver dúvida na hora.
    if (out.untilHiMs != null && out.untilHiMs === out.untilLoMs) { out.uncertain = false; out.untilLoMs = out.untilHiMs = undefined; }
    else { out.uncertain = true; if (!nd.uncertain) { out.why = 'rotationNights'; out.requiredLoMin = out.requiredHiMin = requiredMin; } }
  }
  return depth < 3 ? untilWithCalls(out, svcs, iso, callCodes(svcs, blkEvery), depth) : out;
}
// O "REPOUSO ATÉ" COM OS CÓDIGOS QUE PODEM SER A CHAMADA DE UMA ASSISTÊNCIA (2026-12-27, as provas; golden test:unknown, secção 3i). Se o
// código for a chamada, a assistência acabou com ele e o repouso conta do fim do bloco DELE — que pode ser o de um voo do dia seguinte, ou
// deixar de ser o do voo conhecido que vinha depois. Faz-se a conta com cada leitura do código escrita na escala (nada, um serviço em terra,
// um voo — os outros códigos continuam por conhecer), e a resposta passa a ir da mais cedo à mais tarde: "nunca antes de" e "até" valem em
// todas. Só alarga o que a conta já dizia; com todas as leituras a dar o mesmo não há dúvida nenhuma.
const untilWithCalls = (out, svcs, iso, codes, depth) => {
  if (!codes.length) return out;
  const { duties, ctx } = svcs.src;
  const loOf = (r) => (r.uncertain ? { ms: r.untilLoMs, end: r.endLoMs != null ? r.endLoMs : r.endMs } : { ms: r.untilMs, end: r.endMs });
  const hiOf = (r) => (r.uncertain ? (r.untilHiMs != null ? r.untilHiMs : null) : r.untilMs);
  let lo = loOf(out), hi = hiOf(out), by = null;
  for (const c of codes) {
    const left = { ...ctx.unknown, [c.iso]: ctx.unknown[c.iso].filter((x) => x !== c.u) };
    for (const v of c.variants) {
      const r = restUntilAfter(withReading(duties, v.rows), iso, { ...ctx, unknown: left }, depth + 1);
      if (!r) continue;
      const l = loOf(r), h = hiOf(r);
      if (l.ms < lo.ms) { lo = l; by = by || c; }
      if (hi != null && (h == null || h > hi)) { hi = h; by = by || c; }
    }
  }
  if (!by) return out;
  const min = (a, b) => Math.round((b - a) / 60000), hiMin = hi != null ? min(out.endMs, hi) : null, loMin = min(lo.end, lo.ms);
  return { ...out, uncertain: true, why: 'unknownCode', ...unkTag({ code: by.u.code || null, iso: by.iso, loose: by.loose }, { sb: true }),
    untilMs: hi != null ? hi : out.untilMs, untilLoMs: lo.ms, untilHiMs: hi, endLoMs: lo.end, requiredMin: hiMin != null ? hiMin : loMin, requiredLoMin: loMin, requiredHiMin: hiMin };
};

// Repouso de recuperação (ORO.FTL.235(d), CS FTL.1.235(a)) — os avisos de [hoje − 1, hoje + 14]. O tipo de horário irregular
// (matinal ou tardio, ORO.FTL.105(8)) é a AUTORIDADE de cada Estado que o fixa para os seus operadores (ARO.OPS.230).
// Pesquisa de 2026-11-06 e de 2026-11-11: nenhuma fonte oficial encontrada para a ANAC (TAP, Hi Fly) nem para a Austro Control
// (easyJet Europe). A IAA (Irlanda) fixou o tipo MATINAL para os operadores com certificado irlandês (OAM 06, 2017 —
// fontes/autoridades/iaa-oam-06-2017.txt), mas falta saber sob que certificado voam os tripulantes da Ryanair em Portugal
// (Ryanair DAC ou Malta Air). Por isso `disruptiveType` só vem preenchido com uma fonte oficial que se aplique de certeza;
// sem ela avaliam-se os dois tipos e um aviso que só um dá fica INCERTO ("a lei é que manda").
// Todos os avisos de recuperação da escala — a conta, as corridas por tipo de horário e aclimatação e as leituras de cada código que
// a app não conhece vivem em data/recoveryReadings.js (2026-12-24: cada código lê-se POR SI, e não todos da mesma maneira).
export { recoveryIssues } from './recoveryReadings';

export function recoveryStatus(duties = {}, todayISO, ctx = {}) {
  const known = ctx && (ctx.disruptiveType === 'early' || ctx.disruptiveType === 'late');
  // Com o tipo conhecido, os avisos certos perdem a marca `uncertain` (como antes); a dúvida da aclimatação fica.
  const issues = recoveryIssues(duties, ctx).map((x) => (known && !x.uncertain ? (({ uncertain: _u, ...y }) => y)(x) : x));
  const add = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(y, m - 1, d + n, 12); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  const lo = add(todayISO, -1), hi = add(todayISO, 14);
  // O aviso próprio dos códigos sem as duas horas (`recoveryUnread`) fala de um TROÇO da escala ([from, to]): conta enquanto o troço
  // tocar na janela, não só no dia do código.
  const inWin = (x) => (x.type === 'recoveryUnread' && x.from && x.to ? x.from <= hi && x.to >= lo : x.date >= lo && x.date <= hi);
  const near = issues.filter(inWin).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (!near.length) return { id: 'recovery', status: 'ok', issues: [] };
  return { id: 'recovery', status: near.some((x) => !x.uncertain) ? 'bad' : 'warn', issues: near };
}

// "Mudou a escala?" — alterações detetadas (Fase 4): contagens + as próprias listas.
export function rosterStatus(rosterChanges) {
  const counts = rosterChanges?.counts || {};
  const changed = rosterChanges?.changed || [];
  const conflict = rosterChanges?.conflict || [];
  const added = rosterChanges?.added || [];
  const removed = rosterChanges?.removed || [];
  const base = { id: 'roster', counts, changed, conflict, added, removed };
  if (!counts.total) return { ...base, status: 'ok', kind: 'none' };
  return { ...base, status: 'info' };
}

// "Quanto recebo?" — total estimado do mês + a decomposição (só companhias AE).
// `aeEvents` = extras como EVENTOS DATADOS → contados p/ o mês (doença por episódio).
export function payStatus({ duties = {}, ae, crewCategory, crewContract, crewFleet, aeEvents, now = new Date(), serviceStart = null, startExact = false, largada = null, crewHistory = null, lifestyle = false, baseAt = null, unknown = null, postFlightMin = 0 } = {}) {
  if (!ae || !crewCategory) return null;
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  // (2026-12-24) As pernoitas com um código por conhecer: o total leva só o que é certo em todas as leituras, como nos Números
  // (data/perdiem.js · awayNightsRange); o que pode acrescer vai à parte (`nightStopsMax`).
  const codesBy = unknown ? unknownByDay(unknown, duties, { postFlightMin }) : null;
  const index = ae.indexFactor ? ae.indexFactor(ym) : 1;   // por mês: o IPC dos pilotos easyJet conta desde 1-fev-2025 (A-041)
  const more = { serviceStart, startExact, largada, history: crewHistory, events: aeEvents || [], lifestyle, baseAt, codesBy };   // subsídios, antiguidade (bloco 6)
  const m = monthlyAe(duties, crewCategory, crewContract || '12/12', ae, { ym, index, fleet: crewFleet, ...more });
  if (!m && ae.hasTableFor && !ae.hasTableFor(crewCategory, ym)) return null;   // sem tabela nesse mês → sem "quanto recebo"
  const base = m ? m.base : ae.monthlyBase(crewCategory, { contract: crewContract || '12/12', index, ym, serviceStart, largada, history: crewHistory });
  const tot = aeMonthTotal(duties, crewCategory, crewContract || '12/12', ae, { ym, index, extras: eventCounts(aeEvents || [], ym, duties, ae ? ae.SICK_FIRST3 !== false : true), fleet: crewFleet, ...more });
  const total = tot != null ? tot : base;   // 0 € é um valor (o mês inteiro de baixa, CT art. 255.º) — revisão do bloco 5
  return {
    id: 'pay', status: 'neutral', base, total, variable: +(total - base).toFixed(2),
    baseRange: m ? m.baseRange || null : null,   // 9/3 e sazonais sem as datas de atividade: a base do mês é incerta
    perDiem: m ? m.perDiem : 0, nightStops: m ? m.nightStops : 0, nightStopsMax: m && m.nightStopsMax != null ? m.nightStopsMax : null, extras: m ? m.extras : 0,
    positioning: m ? m.positioning || 0 : 0, annual: m ? m.annual || 0 : 0, annualItems: m ? m.annualItems || [] : [],
    manualExtras: +(total - (m ? m.total : base)).toFixed(2),
    variableOnly: +(total - base - (m ? m.annual || 0 : 0)).toFixed(2),
    meta: m ? { withRoute: m.withRoute, missing: m.missing, count: m.count, officeDays: m.officeDays, adtyDays: m.adtyDays, nightStopDays: m.nightStopDays, nightStopDaysMax: m.nightStopDaysMax || null } : null,
    expired: !!(ae.isAgreementExpired && ae.isAgreementExpired(now)), contract: crewContract || '12/12', ym,
  };
}
