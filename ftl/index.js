// API pública do motor FTL. Os ecrãs/componentes consomem SÓ daqui.
//
// Cobertura regulamentar (PDFs anexados):
//  ✓ ORO.FTL.205 b — PSV máx (Quadro 2/3/4)        ✓ ORO.FTL.220 — split duty
//  ✓ ORO.FTL.210   — limites cumulativos            ✓ ORO.FTL.235 a/b — repouso mínimo
//  ✓ CS FTL.1.205(a)(1) — 4 setores em noite        ✓ WOCL / serviço noturno (105)
//  ✓ 205 b/d — PSV + prolongamento (+ teto setores WOCL 205d3, frequência 205d1)
//  ✓ 205 c/e — repouso a bordo   ✓ 205 f — discrição   ✓ 205 g — delayed reporting
//  ✓ Quadro 1 — aclimatação   ✓ 210 — limites   ✓ 220 — split (+ exclusão >6h/WOCL)
//  ✓ 225 — standby   ✓ 235 a/b — repouso   ✓ 235 b(3) — fusos   ✓ 235 c — reduzido   ✓ WOCL/noturno
//  ℹ Reserva (230): referência (sem cálculo diário, durações do operador).
import { computeFdp, computeFdpByBand } from './calculators/fdpCalculator';
import { computeAcclimatisation } from './calculators/acclimatisationCalculator';
import { computeDiscretion } from './calculators/discretionCalculator';
import { computeInflightRest, computeFlightCrewFdp, computeCabinAugmentedFdp } from './calculators/inflightRestCalculator';
import { INFLIGHT_LONG_SECTOR_MIN, INFLIGHT_MIN_REST_MIN } from './rules/inflightRestRules';
import { computeStandby } from './calculators/standbyCalculator';
import { computeReducedRest } from './calculators/reducedRestCalculator';
import { computeTimeZoneRest } from './calculators/timeZoneRestCalculator';
import { computeDelayedReporting } from './calculators/delayedReportingCalculator';
import { computeExtensionUsage } from './calculators/extensionUsageCalculator';
import { computeRest } from './calculators/restCalculator';
import { classifyDisruptive } from './calculators/disruptiveCalculator';
import { computeRestSequence } from './calculators/sequenceCalculator';
import { computeRecovery, localNightsIn, nthLocalNightEnd } from './calculators/recoveryCalculator';
import { computeFatigue } from './calculators/fatigueCalculator';
import { computeFlightTime, flightYearWindow } from './calculators/flightTimeCalculator';
import { isNightDuty, overlapsWOCL } from './calculators/woclCalculator';
import { validateDuty } from './validators/validateDuty';
import { validateRest } from './validators/validateRest';
import { validateLimits, computeDutyTime, limitsAround } from './validators/validateLimits';
import { entryMin, nextMin, sumCalendarYearMin } from './calculators/cumulativeCalculator';
import { svcTieKey, cmpTie, sameFlight } from './utils/tie';
import { clockSteps, shiftsOver } from './utils/placeClock';
import { withinBand, fmtBandRange, bandRangeMins, splitCountedBreakMin, splitAccLevel, SPLIT_ADMIN_MIN, SPLIT_MIN_BREAK_H, GROUND_BREAK_MIN, isFdpDuty } from './rules/fdpRules';
import { DUTY_WINDOWS, FLIGHT_WINDOWS } from './rules/flightTimeRules';
import { QUADRO1_DIFF, QUADRO1_ELAPSED, TZ_REST_DIFF, TZ_REST_ELAPSED } from './constants/tables';
import { parseHhmm, minToHhmm, durationMin } from './utils/time';
import { acclimLetter } from './rules/acclimatisationRules';
import { airportOffsetMin, airportUtcCands, airportUtcMs, legZulu, legsChainMs, chainReportMs, reportLead, serviceRealMin } from '../data/zulu';
import { standbySeries, standbyBefore, standbyReading, standbyCountMin, seriesEntry, standbyTypeOf, sbAtMs, sbHhmm, SB_MAX_OTHER_MIN } from './standbySeries';

// Versão do MOTOR de cálculo FTL. Carimba cada registo diário derivado (dutyToFtlDay/
// dayFtlFromDuties → dayLog), para que uma futura ERRATA (docs/ERRATA.md §E6) saiba com que
// versão um registo foi computado e possa re-avaliar SÓ os afetados. REGRA: incrementar
// SEMPRE que uma regra/tabela FTL ou um cálculo muda (mesmo correção de bug). Pré-requisito
// da errata fina — hoje só CARIMBA (a deteção de afetados e o recompute vêm depois).
// v2 (2026-11-06): auditoria dos cálculos, bloco 1 — as entradas v1 recalculam-se sozinhas (reconcileDayLog).
// v3 (2026-11-06, "a lei é que manda"): sem um facto de que a lei precisa → intervalo (garantido/possível) e incerto.
// v4 (2026-11-06, bloco 4): o serviço sem apresentação leva o máximo possível (servicoMaxMin); posicionamento (`dh`) nas pernas.
// v5 (2026-11-07, bloco 8b): parte depois da meia-noite (servicoNextMin/vooNextMin); teto da cabine com a diferença; sala no repartido.
// v6 (2026-11-07, revisão do 8b): voo depois da meia-noite pelas horas Zulu; standby (8) e (9); tempo decorrido no longo curso.
// v7 (2026-11-07): aviso das 18 h acordado sem dupla redução; standby com adiamento sem as 8 h do repartido.
// v8 (2026-11-07): os instantes das pernas pela cadeia do serviço (legsChainMs) — o tempo decorrido sem o limite das 24 h.
// v9 (2026-11-07): aeroporto da 1.ª partida sem fuso conhecido → a apresentação pela Zulu do calendário (chainReportMs).
// v10 (2026-11-08): aclimatação — um serviço dos 6 dias antes sem pernas com horas situa-se pela rota (ou pela última chegada,
// se for em terra); sem forma de o situar e se a letra do Quadro 1 mudasse com ele → por saber (antes saltava-se e dava D);
// fusos dos aeroportos conferidos contra a IANA (data/tzOverride.js); a hora repetida da noite em que a hora atrasa pela
// duração de voo possível (data/zulu.js).
// v11 (2026-11-11): a cauda de um posicionamento noutro fuso conta pelo tempo decorrido.
// v12 (2026-11-11, noites 8 a 10): pernas que não formam um PSV → sem repartido, PSV incerto; dois serviços no dia com 10 h ou
// mais entre eles → as duas leituras ('either'); assistência + voo com 10 h ou mais → as duas leituras; o tempo entre serviços
// pelo real na noite da mudança de hora; o pior bloco do dia: excede > incerto > dentro.
// v13 (2026-11-12, 6.ª passagem): um serviço em terra sem rota está onde a última chegada o deixou (base ou fora) também no
// intervalo entre serviços do dia.
// v14 (2026-11-12, 7.ª passagem): esse sítio procura-se com a mesma regra do repouso (groundPlaceBefore).
// v15 (2026-11-12, verificação do repouso): um serviço que se apresenta ANTES de o anterior do mesmo dia acabar (a chamada
// durante a assistência) já não tem "23 h de repouso" antes dele: a assistência junta-se ao voo e reduz o máximo do PSV.
// v16 (2026-11-12): a assistência da VÉSPERA reduz o máximo do PSV do 1.º voo do dia como a do mesmo dia (carriedStandbyOf); o
// registo de cada dia guarda sempre a assinatura dos dias antes.
// v17 (2026-11-12): uma assistência que acaba à hora da apresentação do voo, ou antes, já não se lê sempre como chamada — o
// PSV fica entre o máximo reduzido e o inteiro (incerto: 'standbyCall'); só a apresentação DURANTE a assistência é certa.
// v18 (2026-11-12, revisão independente): a regra dos serviços sobrepostos só vale para assistência + voo; a assistência no
// aeroporto conta até ao fim do período notificado; acima das 16 h de assistência a dúvida da chamada mantém-se.
// v19 (2026-11-13, 2.ª revisão independente): várias assistências seguidas (ou uma partida à meia-noite) contam como uma;
// a assistência da escala não se soma à declarada à mão; o registo vê a assistência no 2.º serviço da véspera.
// v20 (2026-11-12, 3.ª revisão independente): a assistência antes de um voo lê-se num só sítio (ftl/standbySeries.js) — as
// entradas contíguas ou sobrepostas, de qualquer dia, são uma série (do início ao maior fim); cada entrada conta para o 210 o
// seu pedaço, até à apresentação quando a chamada é certa; a declarada à mão que não bate com a da escala → as duas leituras.
// v21 (2026-11-13, visto no iPhone): a lista de intervalos do dia (`between`) já não chama "repartido" ao tempo entre uma
// assistência e outro serviço — os registos guardados recalculam-se.
// v22 (2026-12-25, revisão independente): o sítio de um serviço em terra sem rota conta desde os CALÇOS da última chegada, não desde
// o fim do pós-voo — a mesma regra do repouso (data/today.js `arrOf`): um escritório que começa durante o pós-voo está onde o voo o deixou.
// v23 (2026-12-26): um serviço em terra sem rota que começa DURANTE um voo (antes dos calços) vai nesse voo — está onde ele o deixa, e
// não onde estava antes dele. A mesma regra no repouso (data/today.js, "o sítio"). E um serviço em terra sem rota INTEIRO dentro de
// outro serviço do dia não entra nas contas do dia (`withoutInside`): não o encurta, não o divide e não soma serviço duas vezes.
// v24 (2026-12-26): a ordem na escala — uma assistência e outro serviço com a MESMA apresentação dão o mesmo pela ordem que vierem
// escritos (a assistência primeiro; o outro serviço é o que se apresenta durante ela). Os registos guardados recalculam-se.
// v25 (2026-12-27): o "serviço precedente" do repouso (ORO.FTL.235) é o tempo que passou, também quando o serviço acaba noutro fuso — as
// horas da escala estão cada uma no relógio do seu sítio (`dutyClock`; ftl/utils/placeClock.js). Num dia com dois serviços e 10 h ou mais
// entre eles muda o que é um repouso e o que fica incerto. A mesma regra, no que o registo do dia guarda: o prolongamento planeado (205(d))
// lê a noite no relógio de referência também no fim do PSV (`refEnds`); um PSV de vários voos fica com a aclimatação e a hora de referência
// do 1.º (`refBy`); o intervalo depois de um posicionamento conta da chegada dele; as horas de um voo sem apresentação são tempo que passou.
import { unknownDayMax, capDayMax } from './unknownCodes';
export const ENGINE_VERSION = 26;

// Uma atividade (manual ou da escala) → PSV + repouso + legalidade num só objeto.
// input: { state, report, end?, sectors, splitBreakH?, inBase?, postFlightMin? }
//   `postFlightMin` = serviço pós-voo (min) após o fim do PSV (calços). O repouso
//   (ORO.FTL.235 a/b) e o acumulado (210) contam o PERÍODO DE SERVIÇO — PSV +
//   serviço pós-voo — não só o PSV (ORO.FTL.105(11), 210(c)). Default 0 mantém o
//   comportamento anterior quando o pós-voo não é fornecido.
// Casos especiais que mexem no TETO do PSV (205) de UM serviço — todos via os calculadores
// já golden (sem inventar valores): repouso a bordo / tripulação aumentada (205c), delayed
// reporting (205g) e redução por standby anterior (225). `augmented`/`delayedFrom`/`preStandby`/
// `isPilot` são opcionais → sem eles o comportamento é idêntico ao anterior (testes intactos).
//   augmented   = { restClass:'c1'|'c2'|'c3', additionalCrew?:1|2, fcRestClass?, cabinRestMin? }
//                 piloto: restClass = a dos pilotos. Cabine: restClass = a da cabine; fcRestClass = a dos pilotos;
//                 cabinRestMin = o repouso a bordo da cabine (sem eles → o mais restritivo, ver computeCabinAugmentedFdp).
//   longestSectorMin = o maior setor (min) → CS FTL.1.205(c)(4)
//   delayedFrom = hora original de apresentação 'HH:MM' (a `report` é a adiada)
//   preStandby  = { type:'airport'|'other', standbyH, startMin? }
export const computeDuty = ({
  state = 'acc', report, end = null, sectors = 1, splitBreakH = 0, splitBreakStart = null,
  accommodation = false, inBase = true, extended = false, discretion = false, inFlightRest = false,
  postFlightMin = 0, augmented = null, delayedFrom = null, preStandby = null, isPilot = false,
  longestSectorMin, tzDiffH = 0, restExtended = false, cabinReportGapMin, splitAdminMin,
  bandShiftMin = 0, elapsedAdjMin = 0, startEarlierMin = 0, delayedAtMin,
}) => {
  // startEarlierMin = o PSV começa X min ANTES da apresentação registada (CS FTL.1.205(d)(1)(ii): 2.ª notificação de um
  // adiamento). delayedAtMin = a hora adiada a usar no máximo (CS 205(d)(1)(iii)/(iv)) quando não é a apresentação.
  // bandShiftMin = minutos a somar à apresentação para ler a faixa do Quadro 2 na HORA DE REFERÊNCIA (ORO.FTL.105(2)),
  // quando a apresentação vem noutro relógio (ex.: o da base). elapsedAdjMin = correção do PSV para tempo DECORRIDO
  // (105(12)) quando os relógios não batem (hora de verão, fusos). Ambos vêm do ftlForDuty (Zulu das legs).
  const reportMin = parseHhmm(report);
  const endMin = parseHhmm(end);
  const splitStartMin = parseHhmm(splitBreakStart);
  // ── "A lei é que manda" (2026-11-06): quando falta um FACTO de que a lei precisa, o motor não inventa um valor.
  // Calcula o máximo GARANTIDO (o que a lei dá em qualquer caso) e o máximo POSSÍVEL; o veredicto só sai quando
  // não depende do facto em falta (senão: incerto). Os factos que podem faltar:
  //   • accommodation 'unknown' — o alojamento na pausa do repartido (CS FTL.1.220(d)(e));
  //   • augmented da cabine sem pilotos extra / classe dos pilotos / repouso a bordo (ORO.FTL.205(e), CS 205(c));
  //   • longestSectorMin null — o maior setor, para a hora a mais do CS 205(c)(4);
  //   • cabinReportGapMin null — a apresentação dos pilotos, para a cabine (ORO.FTL.205(c)).
  // `undefined` nos dois últimos = não se aplica (calculadoras e chamadas antigas: comportamento de sempre).
  const accUnknown = accommodation === 'unknown';
  // Alojamento só "não adequado" (Sala): o garantido é a leitura da EASA, o possível a da AESA (CS 220(d)/(e); bloco 8b).
  const accBasic = !accUnknown && splitAccLevel(accommodation) === 'basic';
  const accLo = accUnknown ? 'none' : accBasic ? 'basic-easa' : accommodation, accHi = accUnknown ? 'suitable' : accommodation;
  const aug = augmented && augmented.restClass ? augmented : null;
  const cabAugUnknown = !!aug && !isPilot && (aug.additionalCrew == null || aug.fcRestClass == null || aug.cabinRestMin == null);
  const sectorUnknown = !!aug && longestSectorMin === null && (sectors | 0) <= 2;
  const unknowns = [];
  if (accUnknown && splitBreakH > 0) unknowns.push('accommodation');
  // Só é um facto em falta quando as duas leituras dão pausas contáveis diferentes (pausa ≥ 6 h ou no WOCL).
  if (preStandby && preStandby.type !== 'airport' && preStandby.standbyH > 0 && preStandby.startMin != null
    && (preStandby.startMin >= 23 * 60 || preStandby.startMin < 7 * 60)) unknowns.push('standbyContact');
  // A ASSISTÊNCIA DE ANTES PODE NÃO CONTAR (`preStandby.either`, 2026-11-12; ver sbDayPlan): 'call' = o voo
  // apresenta-se depois do fim da assistência da escala, e a app não sabe se foi atribuído durante ela (CS FTL.1.225(b)(5):
  // só então a assistência vai até à apresentação e reduz o máximo, (b)(7)); true = entre os dois pode ter havido um repouso
  // mínimo (GM1 CS FTL.1.225 (b)). O garantido leva a redução; o possível não.
  const sbMaybe = !!(preStandby && preStandby.either && preStandby.standbyH > 0);
  if (sbMaybe) unknowns.push(preStandby.either === 'call' ? 'standbyCall' : 'standbyRest');
  if (accBasic && splitBreakH > 0) {
    const brk = Math.round(splitBreakH * 60);
    if (splitCountedBreakMin(brk, splitStartMin, 'basic') !== splitCountedBreakMin(brk, splitStartMin, 'basic-easa')) unknowns.push('splitAccRule');
  }
  // CS FTL.1.220(b): o desconto da pausa é o do Manual de Operações. Sem ele (null): garantido sem extensão (um desconto
  // que pode ser tão grande quanto o OM disser), possível com o mínimo de 30 min. undefined = 30 (calculadoras).
  const admUnknown = splitAdminMin === null;
  if (admUnknown && splitBreakH > 0) unknowns.push('splitAdmin');
  if (cabAugUnknown) unknowns.push('augmented');
  if (sectorUnknown) unknowns.push('longSector');
  if (!isPilot && cabinReportGapMin === null) unknowns.push('pilotReport');

  // O FIM DO PSV NO RELÓGIO DA HORA DE REFERÊNCIA (v25, 2026-12-27; golden "fuso, prolongamento: …"): serve só ao teto de setores do
  // prolongamento, pela janela da noite (205(d)(3)), que é a do fuso a que o tripulante está aclimatado (105(28)), não a do sítio da chegada.
  const refs = refEnds(report, end, { bandShiftMin, elapsedAdjMin }), refEndMin = refs ? refs.end : endMin;
  // Máximo (min) para uma hora de faixa `bandRep` e um lado ('lo' garantido | 'hi' possível) dos factos em falta.
  const maxOf = (bandRep0, side) => {
    const hi = side === 'hi';
    const bandRep = bandRep0 == null ? null : (((bandRep0 + (bandShiftMin || 0)) % 1440) + 1440) % 1440;
    const adm = admUnknown ? (hi ? SPLIT_ADMIN_MIN : Infinity) : splitAdminMin;
    const b = computeFdp({ state, reportMin: bandRep, endMin: refEndMin, sectors, splitBreakH, splitBreakStartMin: splitStartMin, accommodation: hi ? accHi : accLo, extended, splitAdminMin: adm });
    let m = b.maxFdpMin, na = b.notAllowed, nar = b.notAllowedReason, modifier = null, augInfo = null, sbRedMin = 0;
    // Adiamento (CS 205(d)): o máximo pela hora mais limitativa (original vs adiada).
    if (delayedFrom != null && bandRep != null) {
      const o0 = parseHhmm(delayedFrom);
      const dAt = delayedAtMin != null ? (((delayedAtMin + (bandShiftMin || 0)) % 1440) + 1440) % 1440 : bandRep;
      const dr = computeDelayedReporting({ state, origMin: o0 == null ? null : (((o0 + (bandShiftMin || 0)) % 1440) + 1440) % 1440, delayedMin: dAt, sectors });
      if (dr.maxFdpMin != null) { m = dr.maxFdpMin; modifier = 'delayed'; }
    }
    // Repouso a bordo: piloto CS 205(c)(2)+(4); cabine = o PSV dos pilotos limitado pela classe e pelo repouso a bordo da
    // própria cabine (tabela (c)(3)). SUBSTITUI o teto básico. Acima de 3 setores → não permitido.
    if (aug) {
      const ls = sectorUnknown ? (hi ? INFLIGHT_LONG_SECTOR_MIN + 1 : null) : (longestSectorMin == null ? null : longestSectorMin);
      const cabAug = cabAugUnknown
        ? { ...aug, additionalCrew: aug.additionalCrew != null ? aug.additionalCrew : (hi ? 2 : 1), fcRestClass: aug.fcRestClass != null ? aug.fcRestClass : (hi ? 'c1' : 'c3'), cabinRestMin: aug.cabinRestMin != null ? aug.cabinRestMin : (hi ? 24 * 60 : INFLIGHT_MIN_REST_MIN) }
        : aug;
      const a = isPilot
        ? computeFlightCrewFdp({ restClass: aug.restClass, additionalCrew: aug.additionalCrew, sectors, longestSectorMin: ls })
        : computeCabinAugmentedFdp({ ...cabAug, sectors, longestSectorMin: ls });
      augInfo = a;
      if (a.overSectors) { na = true; nar = 'inflightSectors'; }
      else if (!isPilot && a.restTooShort) { na = true; nar = 'inflightRest'; }
      else if (a.maxFdpMin != null) { m = a.maxFdpMin; modifier = 'augmented'; }
    }
    // Standby anterior (CS 225): reduz o teto (aeroporto > 4 h e o teto de 16 h; casa > 6 h).
    if (preStandby && preStandby.standbyH > 0 && m != null && !(hi && sbMaybe)) {
      // CS FTL.1.225(b)(8): com o PSV prolongado por repouso a bordo ou por repartido, as 6 h de (6)/(7) passam a 8 h
      // (revisão do 8b, reparo 10: a app usava sempre 6 h).
      // Com um adiamento (CS 205(d)) o máximo já não leva a extensão do repartido → só as 6 h.
      const sbExt = (modifier === 'augmented') || (modifier !== 'delayed' && (b.extMin || 0) > 0 && splitBreakH > 0);
      // CS FTL.1.225(b)(9): a noite (23:00–07:00) não conta para a redução "until the crew member is contacted by the
      // operator". A app não sabe a hora do contacto → o garantido conta a noite toda (contacto logo no início), o possível
      // nada dela (contacto na apresentação) — revisão do 8b, E4.
      const sb = computeStandby({ type: preStandby.type, standbyH: preStandby.standbyH, maxFdpMin: m, startMin: (hi && preStandby.startMin != null) ? preStandby.startMin : null, extended: sbExt });
      sbRedMin = sb.reductionMin;
      m = sb.reducedMaxFdpMin;
    }
    return { m: na ? null : m, na, nar, modifier, augInfo, sbRedMin, base: b };
  };

  // ORO.FTL.205(c), cabine: o máximo baseia-se na apresentação DOS PILOTOS e pode subir pela diferença (até 1 h); o PSV
  // conta desde a apresentação da cabine. Diferença conhecida → uma conta; desconhecida (null) → os pilotos podem ter-se
  // apresentado de 0 a 60 min depois: o garantido é o menor de todos, o possível o maior.
  const gaps = (isPilot || cabinReportGapMin === undefined || reportMin == null) ? [0]
    : cabinReportGapMin === null ? Array.from({ length: 61 }, (_, i) => i)
    : [Math.max(0, cabinReportGapMin)];
  // Cabine com repouso a bordo: a diferença prolonga o PSV DA CABINE, e a tabela CS FTL.1.205(c)(3) ("Maximum extended
  // FDP" → repouso mínimo da cabine) lê-se por esse PSV. A classe e o repouso a bordo da cabine limitam o total JÁ com a
  // diferença; só o PSV da técnica ((c)(2)/(4)) recebe a diferença por cima (bloco 8b).
  const cabCap = (r) => {
    if (isPilot || r.modifier !== 'augmented' || !r.augInfo) return Infinity;
    const caps = [r.augInfo.classMaxMin, r.augInfo.restCapMin].filter((v) => v != null);
    return caps.length ? Math.min(...caps) : Infinity;
  };
  let lo = null, hi = null, loR = null, hiR = null, anyAllowed = false, naR = null;
  for (const g of gaps) {
    const band = reportMin == null ? null : (reportMin + g) % 1440;
    const ext = Math.min(g, 60);
    const rl = maxOf(band, 'lo'), rh = maxOf(band, 'hi');
    if (rh.m != null) anyAllowed = true;
    if (!naR && rl.na) naR = rl;
    const l = rl.m == null ? null : Math.min(rl.m + ext, cabCap(rl)), h = rh.m == null ? null : Math.min(rh.m + ext, cabCap(rh));
    if (l != null && (lo == null || l < lo)) { lo = l; loR = rl; }
    if (rl.m == null && rh.m != null) { lo = 0; loR = loR || rh; }   // garantido nenhum, possível algum
    if (h != null && (hi == null || h > hi)) { hi = h; hiR = rh; }
  }
  const base = computeFdp({ state, reportMin, endMin, sectors, splitBreakH, splitBreakStartMin: splitStartMin, accommodation: accLo, extended, splitAdminMin: admUnknown ? Infinity : splitAdminMin });
  const ref = loR || hiR || naR || { na: base.notAllowed, nar: base.notAllowedReason, modifier: null, augInfo: null, sbRedMin: 0 };
  const notAllowed = !anyAllowed && (reportMin != null) && (ref.na || hi == null);
  const notAllowedReason = notAllowed ? (ref.nar || base.notAllowedReason) : null;
  const maxMin = notAllowed ? null : lo;
  const maxHiMin = notAllowed ? null : hi;
  const exact = maxMin == null || maxHiMin == null || maxMin === maxHiMin;
  const actual = base.actualFdpMin != null ? base.actualFdpMin + (elapsedAdjMin || 0) + (startEarlierMin || 0) : null;   // tempo decorrido (105(12))
  const over = !notAllowed && actual != null && maxHiMin != null && actual > maxHiMin;
  const uncertain = !notAllowed && !over && actual != null && maxMin != null && actual > maxMin;
  const excessMin = over ? actual - maxHiMin : 0;
  // Avisos do standby (CS 225) com o PSV REAL do serviço e o teto possível.
  let stdbyOver = false, stdbyOverKind = null;
  if (preStandby && preStandby.standbyH > 0 && !sbMaybe) {   // (com a assistência em dúvida, estes avisos não são certos)
    const sb = computeStandby({ type: preStandby.type, standbyH: preStandby.standbyH, maxFdpMin: maxHiMin, actualFdpMin: actual, startMin: preStandby.startMin != null ? preStandby.startMin : null, reduced: true });
    if (sb.combinedOver) { stdbyOver = true; stdbyOverKind = 'combined'; }
    // "18 hours awake time" (CS FTL.1.225(b)(2)) é dos procedimentos da companhia e mede o tempo ACORDADO: com a assistência
    // tirada da escala (`folded`) a app não sabe a que horas o tripulante acordou → não é um erro certo (revisão independente).
    else if (sb.awakeOver && !preStandby.folded) { stdbyOver = true; stdbyOverKind = 'awake'; }
    else if (sb.overMaxStandby) { stdbyOver = true; stdbyOverKind = 'maxStandby'; }
  }
  const fdp = {
    ...base, extSectorCap: ref.base ? ref.base.extSectorCap : base.extSectorCap,
    actualFdpMin: actual, actualFdpStr: actual != null ? minToHhmm(actual) : null,
    maxFdpMin: maxMin, maxFdpStr: maxMin != null ? minToHhmm(maxMin) : null,
    maxHiMin, maxHiStr: maxHiMin != null ? minToHhmm(maxHiMin) : null,
    exact, uncertain, unknowns: exact ? [] : unknowns.filter((u) => u !== 'pilotReport' || gaps.length > 1),
    over, excessMin, excessStr: over ? minToHhmm(excessMin) : null,
    notAllowed, notAllowedReason,
    modifier: ref.modifier, stdbyReductionMin: ref.sbRedMin || 0, stdbyOver, stdbyOverKind, aug: ref.augInfo,
  };

  // Hora-limite de calços = apresentação + PSV máximo GARANTIDO (ORO.FTL.105(19)): até aí está dentro em qualquer caso.
  // A discrição do comandante NÃO entra: é para imprevistos, nunca para planear (205 f).
  // No relógio da apresentação: se ele mudar pelo caminho (hora de verão), a hora de relógio desloca-se o mesmo.
  const latestMin = (reportMin != null && fdp.maxFdpMin != null && !fdp.notAllowed) ? reportMin - (startEarlierMin || 0) + fdp.maxFdpMin - (elapsedAdjMin || 0) : null;

  // Período de serviço = PSV + serviço pós-voo (a base do repouso e do acumulado).
  const dutyPeriodMin = fdp.actualFdpMin != null ? fdp.actualFdpMin + (postFlightMin || 0) : null;
  // Repouso mínimo a seguir (ORO.FTL.235 a/b): o serviço ou 12 h (base) / 10 h (fora); 14 h fora com fuso ≥ 4 h
  // (CS 235(b)(3)(ii)) e depois de repouso a bordo (CS 205(c)(6)); +2 h (ou +4 h só depois) com prolongamento (205(d)(1)).
  // `restExtended` = o PSV planeado cabe no prolongamento (tirado da escala) → o repouso também sobe.
  const hadInflight = !!aug || !!inFlightRest;
  const rest = computeRest({ prevDutyMin: dutyPeriodMin || 0, inBase, tzDiffH, inflightRest: hadInflight, extended: !!extended || !!restExtended });
  const duty = validateDuty({ fdp, reportMin, endMin, sectors });
  // Discrição do comandante (ORO.FTL.205(f)(1)(i)): sobre o máximo de 205(b)/(e) ou 220 — NUNCA sobre o prolongamento
  // de 205(d) (auditoria A-157/A-292), e o prolongamento não combina com repouso a bordo (205(d)(4)) → +2 h.
  // Com um facto em falta: "acima da margem" só quando passa a margem do máximo POSSÍVEL.
  const discBase = (m) => (extended ? computeFdp({ state, reportMin, endMin, sectors, extended: false }).maxFdpMin : m);
  let disc = null;
  if (discretion) {
    const inF = !extended && hadInflight;
    disc = computeDiscretion({ maxFdpMin: discBase(fdp.maxFdpMin), actualFdpMin: actual, restMin: rest.restMin, inFlightRest: inF });
    if (!exact && !extended) {
      const dh = computeDiscretion({ maxFdpMin: fdp.maxHiMin, actualFdpMin: actual, restMin: rest.restMin, inFlightRest: inF });
      disc = { ...disc, over: dh.over, excessMin: dh.excessMin, excessStr: dh.excessStr, maxHiStr: dh.maxStr, uncertain: disc.over && !dh.over };
    }
  }
  return {
    reportMin, endMin, sectors, state, inBase,
    startEarlierMin: startEarlierMin || 0,   // o PSV começa este tanto antes da apresentação (CS 205(d)(1)(ii))
    postFlightMin: postFlightMin || 0,
    dutyPeriodMin, dutyPeriodStr: dutyPeriodMin != null ? minToHhmm(dutyPeriodMin) : null,
    latestOnBlockMin: latestMin,
    latestOnBlockStr: latestMin != null ? minToHhmm(latestMin % 1440) : null,
    latestOnBlockNextDay: latestMin != null && latestMin >= 1440,
    fdp, rest, discretion: disc, ...duty,
  };
};

// ── Voo ao vivo: veredicto legal do PSV com o ATRASO REAL (ORO.FTL.105 / 205 b/f) ────────────
// A lei mede o PSV da apresentação até ao ÚLTIMO on-block REAL (105) → o atraso à CHEGADA
// estica o fim do PSV. O TETO fica FIXO pela hora de apresentação e nº de setores (205 b) — o
// atraso NÃO o move. Acima do teto entra na DISCRIÇÃO do comandante (205 f: +2h normal, +3h com
// repouso a bordo); acima da discrição é ILEGAL. `d` = resultado do computeDuty do serviço
// PLANEADO (já crew-aware — o teto vem de lá, que distingue piloto/cabine no 205 c). `arrDelayMin`
// = atraso à chegada, em minutos (multi-setor: assume-se propagação ao último setor — lado
// conservador). `projected:true` quando a chegada ainda é ESTIMADA (não ATA). Devolve null sem
// PSV/teto (sem veredicto). Determinístico: reusa o computeDiscretion golden, não inventa nada.
export const liveFdpVerdict = (d, arrDelayMin, { projected = false } = {}) => {
  if (!d || !d.fdp || d.fdp.actualFdpMin == null || d.fdp.maxFdpMin == null) return null;
  const add = Math.max(0, Math.round(arrDelayMin || 0));
  const realMin = d.fdp.actualFdpMin + add;   // PSV realizado = planeado + atraso à chegada
  const maxMin = d.fdp.maxFdpMin;             // teto FIXO pela apresentação (205 b), crew-aware
  const disc = computeDiscretion({
    maxFdpMin: maxMin, actualFdpMin: realMin,
    restMin: d.rest ? d.rest.restMin : 0,
    inFlightRest: d.fdp.modifier === 'augmented',   // 205 f: repouso a bordo → +3h em vez de +2h
  });
  // "A lei é que manda": com um facto em falta, o teto é um intervalo — entre o garantido e o possível, incerto.
  const hiMin = d.fdp.exact === false && d.fdp.maxHiMin != null ? d.fdp.maxHiMin : maxMin;
  const discHi = hiMin !== maxMin ? computeDiscretion({ maxFdpMin: hiMin, actualFdpMin: realMin, restMin: d.rest ? d.rest.restMin : 0, inFlightRest: d.fdp.modifier === 'augmented' }) : disc;
  const verdict = realMin <= maxMin ? 'legal' : realMin <= hiMin ? 'uncertain' : discHi.used ? 'discretion' : 'over';
  return {
    verdict, projected, delayMin: add,
    realStr: minToHhmm(realMin), maxStr: minToHhmm(maxMin), discMaxStr: disc.maxStr,
    overMaxStr: realMin > maxMin ? minToHhmm(realMin - maxMin) : null,  // acima do teto planeado (205 b)
    overDiscStr: discHi.over ? discHi.excessStr : null,                 // acima da discrição (205 f) = ilegal
  };
};

// Split duty a partir das LEGS (CS FTL.1.220): a MAIOR pausa em terra ≥3h entre setores
// (on-block da perna anterior → off-block da seguinte, com volta à meia-noite). "A single break"
// → só a maior conta. DERIVADO das legs (não persistido à parte) → sempre coerente com as horas
// reais e sobrevive a gravar/reler (as legs vão no roster_meta). {0,null} se não houver pausa ≥3h.
// As pernas do PSV: até ao último setor OPERADO. Um posicionamento (`dh`) depois dele já não é PSV (ORO.FTL.105(12): o PSV
// acaba no fim do último setor em que o tripulante desempenha funções) — conta só como serviço (ORO.FTL.215(b)).
export const fdpLegsOf = (legs) => {
  if (!Array.isArray(legs)) return [];
  let last = -1;
  legs.forEach((l, i) => { if (l && !l.dh) last = i; });
  return last < 0 ? legs : legs.slice(0, last + 1);
};
// AS PERNAS DE UM SERVIÇO TÊM DE FORMAR UM PSV (achado no iPhone a 2026-11-11; a regra sai toda da lei — o Nuno: "tem de ser
// como está na lei"). Com a volta a sair antes de a ida chegar (17:30–20:35 e 19:50–21:30) somavam-se 24 h à pausa negativa
// (−45 min → 23 h 15) e dava "repartido". As pernas só têm HH:MM; o que a lei diz do tempo em terra entre duas pernas:
//   · ORO.FTL.105(13) e (24): o setor vai do primeiro movimento da aeronave à sua imobilização. O mesmo tripulante não está
//     em dois setores ao mesmo tempo (é uma impossibilidade de facto): uma partida antes da chegada anterior são horas erradas.
//   · ORO.FTL.105(6): "Intervalo" é um período "durante um período de serviço de voo INFERIOR A UM PERÍODO DE REPOUSO". O
//     repouso mais curto que a lei admite é de 10 horas: longe da base (ORO.FTL.235(b)), na base com alojamento adequado
//     (235(a)(2)) e no repouso reduzido fora da base (CS FTL.1.235(c)(1)). Logo, 10 h ou mais em terra entre duas pernas já
//     podem ser um repouso: NÃO são, de certeza, um intervalo deste PSV — ou é um repouso (são dois serviços), ou as horas
//     estão erradas. É a regra com que a leitura do calendário já separa os serviços (data/calendarParse.js REST_FLOOR_MS,
//     bloco 4 da auditoria). Entre as 10 h e o repouso que se aplicaria ao caso (o serviço precedente, ou 12 h na base —
//     235(a)(1)) o texto admite duas leituras; a app não escolhe: o PSV fica incerto. Uma "pausa" de 23 h 15 não é um
//     intervalo em leitura nenhuma.
// `legsBrokenKind` = porque é que as pernas, como estão, NÃO formam um PSV: 'before' (uma partida antes da chegada anterior:
// é um PSV só, com horas erradas) · 'rest' (10 h ou mais em terra: podem ser dois serviços) · null (formam). `legsBroken` = o
// mesmo, sim ou não. O motor então não tira daqui um repartido e o PSV fica "incerto" (ftlForDuty: faltam as horas certas das
// pernas) — mas o serviço CONTA (ORO.FTL.210).
//   · Com o dia do serviço e os fusos: pelos INSTANTES da cadeia do serviço (data/zulu.js legsChainMs — a mesma que dá o PSV
//     real): a Zulu do calendário, ou a hora local no fuso do aeroporto. A cadeia deixa no mesmo dia uma partida até 3 h antes
//     da chegada anterior (vê-se a partida antes da chegada) e passa para o dia seguinte a que vem mais atrás (vê-se um
//     tempo em terra de 21 h ou mais).
//   · Sem o dia, ou com uma hora que a cadeia não resolve (aeroporto sem fuso e sem Zulu): pelo relógio, para a frente — a
//     partida antes da chegada aparece como um tempo em terra de quase 24 h.
//   · O que falta (uma perna sem horas) não conta: nunca se afirma o que não se vê.
// O que NÃO se apanha: pernas guardadas fora de ordem com a 2.ª toda antes da 1.ª e menos de 10 h para a frente (12:00–13:00
// e 20:00–21:00 trocadas) — no relógio é um intervalo possível. Só à mão: o calendário ordena pelo instante.
const HOUR_MS = 3600000;
// O repouso mais curto que a lei admite (ORO.FTL.235(b)): o número vem do computeRest, a fonte única do repouso.
export const SHORTEST_REST_MIN = computeRest({ prevDutyMin: 0, inBase: false }).restMin;
export { REDUCED_REST_BASE_MIN, REDUCED_REST_AWAY_MIN } from './rules/reducedRestRules';
// A HORA REPETIDA (a noite em que a hora atrasa: a mesma hora local acontece duas vezes, com 1 h de intervalo). Uma hora local
// SEM Zulu que caia nela tem duas leituras, e a cadeia escolhe uma. Para afirmar "a partida vem antes da chegada" usa-se a
// leitura que mais o evita: a chegada na 1.ª vez (a mais cedo) e a partida na 2.ª (a mais tarde) — chegar às 02:48 e sair às
// 02:26 pode ser um intervalo de 38 min. Só se afirma o que existe em todas as leituras.
const apOff = (ap, ms) => (ap ? airportOffsetMin(String(ap).toUpperCase(), ms) : null);
const earliestOn = (leg, ms) => { const o = apOff(leg.arr, ms), a = apOff(leg.arr, ms - HOUR_MS); return !leg.onZ && o != null && a != null && a > o ? ms - HOUR_MS : ms; };
const latestOff = (leg, ms) => { const o = apOff(leg.dep, ms), b = apOff(leg.dep, ms + HOUR_MS); return !leg.offZ && o != null && b != null && o > b ? ms + HOUR_MS : ms; };
// O tempo em terra (min) entre cada perna e a seguinte: { groundMin, before } — `before` = a partida vem antes da chegada
// anterior (só com os instantes). null onde falta uma das duas horas.
const legGaps = (legs, { date = null, report = null } = {}) => {
  const out = new Array(Math.max(0, legs.length - 1)).fill(null);
  const ch = date ? legsChainMs(date, legs, report) : null;
  const solved = !!ch && legs.every((l, i) => (!(l.off || l.offZ) || (ch[i] && ch[i].offMs != null)) && (!(l.on || l.onZ) || (ch[i] && ch[i].onMs != null)));
  for (let i = 0; i < legs.length - 1; i++) {
    const a = legs[i], b = legs[i + 1];
    if (solved) {
      const on = ch[i].onMs, off = ch[i + 1].offMs;
      if (on == null || off == null) continue;
      out[i] = { groundMin: Math.max(0, Math.round((off - on) / 60000)), before: latestOff(b, off) < earliestOn(a, on) };
    } else {
      const on = parseHhmm(a.on), off = parseHhmm(b.off);
      if (on == null || off == null) continue;
      out[i] = { groundMin: durationMin(on, off), before: false };
    }
  }
  return out;
};
// `opts` = { date, report } — o dia e a apresentação do serviço (situam as pernas no tempo; sem eles decide o relógio).
export const legsBrokenKind = (legs0, opts = {}) => {
  const legs = Array.isArray(legs0) ? legs0.filter(Boolean) : [];
  if (legs.length < 2) return null;
  let kind = null;
  for (const g of legGaps(legs, opts || {})) {
    if (!g) continue;
    if (g.before) return 'before';
    if (g.groundMin >= SHORTEST_REST_MIN) kind = 'rest';
  }
  return kind;
};
export const legsBroken = (legs0, opts = {}) => !!legsBrokenKind(legs0, opts);
// Depois de que perna (índice) há as 10 h ou mais em terra que podem ser um repouso — onde um serviço lido como um se parte em
// dois (data/dutyComplete.js). −1 se não há, ou se há uma partida antes da chegada anterior (aí as horas estão erradas).
export const legsRestCut = (legs0, opts = {}) => {
  const legs = Array.isArray(legs0) ? legs0.filter(Boolean) : [];
  const gaps = legs.length < 2 ? [] : legGaps(legs, opts || {});
  if (gaps.some((g) => g && g.before)) return -1;
  return gaps.findIndex((g) => !!g && g.groundMin >= SHORTEST_REST_MIN);
};
// QUAL das pernas não bate certo, para o dizer (data/reviewReasons.js): a perna `i` chega depois de a seguinte partir ('before'), ou
// entre as duas há 10 h ou mais em terra ('rest'). A mesma regra e a mesma ordem do legsBrokenKind; null se está tudo certo.
export const legsClash = (legs0, opts = {}) => {
  const legs = Array.isArray(legs0) ? legs0.filter(Boolean) : [];
  const gaps = legs.length < 2 ? [] : legGaps(legs, opts || {});
  const before = gaps.findIndex((g) => !!g && g.before), i = before >= 0 ? before : gaps.findIndex((g) => !!g && g.groundMin >= SHORTEST_REST_MIN);
  return i < 0 ? null : { kind: before >= 0 ? 'before' : 'rest', i, groundMin: gaps[i].groundMin };
};
// Split duty a partir das LEGS (CS FTL.1.220): o MAIOR intervalo em terra ≥3h entre setores (on-block da perna anterior →
// off-block da seguinte, com volta à meia-noite). "A single break" → só o maior conta. DERIVADO das legs (não persistido à
// parte) → sempre coerente com as horas reais e sobrevive a gravar/reler (as legs vão no roster_meta). {0,null} se não houver.
// Se as pernas não formam um PSV (`legsBrokenKind`), não há intervalo que se conheça: `{ 0, null, broken: 'before'|'rest' }`.
export const splitFromLegs = (legs0, opts = {}) => {
  const broken = legsBrokenKind(legs0, opts);   // todas as pernas, com o posicionamento do fim
  if (broken) return { splitBreakH: 0, splitBreakStart: null, broken };
  const legs = fdpLegsOf(legs0);
  if (!Array.isArray(legs) || legs.length < 2) return { splitBreakH: 0, splitBreakStart: null };
  let bestMin = 0, start = null;
  for (let i = 0; i < legs.length - 1; i++) {
    const on = parseHhmm(legs[i].on), off = parseHhmm(legs[i + 1].off);   // arrival(i) → departure(i+1) = terra
    if (on == null || off == null) continue;
    let gap = off - on; while (gap < 0) gap += 1440;
    if (gap >= 180 && gap > bestMin) { bestMin = gap; start = legs[i].on; }
  }
  return { splitBreakH: bestMin / 60, splitBreakStart: start };
};


// O MAIOR setor (min de voo, calços a calços) — para a hora a mais do CS FTL.1.205(c)(4). Prefere a Zulu das legs
// (instantes, sem misturar fusos); sem Zulu, o relógio (com volta à meia-noite); sem legs e com 1 setor, o tempo de
// voo do serviço. null = desconhecido (a hora a mais não se aplica: o lado seguro).
export const longestSectorOf = (duty = {}) => {
  const legs = Array.isArray(duty.legs) ? duty.legs.filter((l) => l && !l.dh) : [];   // o posicionamento não é setor (215(a))
  let best = null;
  for (const lg of legs) {
    const off = parseHhmm(lg.offZ || lg.off), on = parseHhmm(lg.onZ || lg.on);
    if (off == null || on == null) continue;
    const m = durationMin(off, on);
    if (best == null || m > best) best = m;
  }
  if (best == null && !legs.length && (duty.sectors || 0) <= 1 && duty.flight_minutes > 0) best = duty.flight_minutes;
  return best;
};

// Diferença de fuso (h) do serviço face à base (CS FTL.1.235(b)(3)(ii): "an FDP involves a 4-hour time difference
// or more"): a maior entre o fuso da base e o de cada aeroporto das legs, na data do serviço (hora de verão). 0 sem
// base, sem legs ou sem fusos conhecidos (o lado comum: 10/12 h).
// O mesmo, com SINAL: positivo = para leste da base, negativo = para oeste (CS FTL.1.235(b)(4): rotações alternadas).
const tzSignedOf = (duty = {}, base = null, date = null) => {
  const legs = Array.isArray(duty.legs) ? duty.legs : [];
  const b = String(base || '').trim().toUpperCase();
  if (!b || !legs.length) return 0;
  const t = date ? Date.parse(`${date}T12:00:00Z`) : Date.now();
  const ob = airportOffsetMin(b, t);
  if (ob == null) return 0;
  let best = 0;
  for (const lg of legs) for (const ap of [lg.dep, lg.arr]) {
    const o = ap ? airportOffsetMin(String(ap).toUpperCase(), t) : null;
    if (o != null && Math.abs(o - ob) > Math.abs(best)) best = o - ob;
  }
  return best / 60;
};
const tzDiffOf = (duty = {}, base = null, date = null) => {
  const legs = Array.isArray(duty.legs) ? duty.legs : [];
  const b = String(base || '').trim().toUpperCase();
  if (!b || !legs.length) return 0;
  const t = date ? Date.parse(`${date}T12:00:00Z`) : Date.now();
  const ob = airportOffsetMin(b, t);
  if (ob == null) return 0;
  let max = 0;
  for (const lg of legs) for (const ap of [lg.dep, lg.arr]) {
    const o = ap ? airportOffsetMin(String(ap).toUpperCase(), t) : null;
    if (o != null) max = Math.max(max, Math.abs(o - ob));
  }
  return max / 60;
};

// Relógios do serviço a partir da Zulu das legs (a autoritativa do calendário, ou a do fuso de cada aeroporto):
//  • a apresentação e a 1.ª saída de calços estão no MESMO relógio (o da escala) → a diferença é o pré-voo, e a
//    apresentação em Zulu é a saída em Zulu menos esse pré-voo;
//  • HORA DE REFERÊNCIA (ORO.FTL.105(2)): a hora local no ponto de apresentação, se o seu fuso está a ≤ 2 h do da
//    aclimatação (a base); mais longe, a hora da base (estado B do Quadro 1 — a aclimatação no longo curso fica por fazer);
//  • TEMPO DECORRIDO (105(12)): da apresentação aos últimos calços em Zulu — a hora de verão e os fusos não enganam.
// Sem legs com horas, ou sem fusos conhecidos → { 0, 0 } (o relógio, como antes).
const nrm = (x) => ((((x + 720) % 1440) + 1440) % 1440) - 720;
const zuluTimingOf = (duty = {}, base = null, date = null, refMode = 'auto') => {
  const legs = Array.isArray(duty.legs) ? duty.legs : [];
  const rep = parseHhmm(duty.report_time);
  if (!legs.length || rep == null) return { bandShiftMin: 0, elapsedAdjMin: 0, reportMs: null };
  const fl = fdpLegsOf(legs);
  const l0 = legs[0], lN = fl[fl.length - 1];   // o fim do PSV: o último setor operado (105(12))
  const day = date || null;
  // Uma hora "antes" da apresentação no relógio é do dia seguinte (o serviço passa a meia-noite): converte-se com o fuso
  // DESSE dia — na noite da mudança de hora o desvio muda às 01:00/02:00 (revisão do 8b, E5: o PSV saía com 1 h a menos
  // em outubro e 1 h a mais em março).
  // Os instantes vêm da CADEIA do serviço (data/zulu.js, legsChainMs): apresentação → partida → chegada → partida seguinte, cada
  // hora no fuso do seu dia; não depende de voo + fuso caber em 24 h. Sem fuso conhecido, o legZulu (relógio).
  const chain = day ? legsChainMs(day, legs, duty.report_time) : [];
  const fmtMs = (ms) => { const d = new Date(ms); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const off0 = parseHhmm(l0.off);
  const offZ0 = chain[0] && chain[0].offMs != null ? fmtMs(chain[0].offMs) : parseHhmm(day ? legZulu(day, l0, 'off', duty.report_time) : l0.offZ);
  if (off0 == null || offZ0 == null) return { bandShiftMin: 0, elapsedAdjMin: 0, reportMs: null };
  // O relógio das horas da escala (desvio UTC): o da 1.ª partida, no instante da APRESENTAÇÃO. Só difere na noite em que a hora muda entre as duas
  // (data/zulu.js · reportLead; golden "a hora muda: …"): aí o tempo da apresentação à partida também não é o que o relógio diz.
  // (Uma hora fora do formato "HH:MM" não chega lá: fica o que o relógio diz — golden "hora mal escrita: …".)
  const { min: leadMin, shift: leadShift } = reportLead(day, l0, duty.report_time, chain[0] ? chain[0].offMs : null) || { min: durationMin(rep, off0), shift: 0 };
  const digitsOff = nrm(off0 - offZ0 + leadShift);
  const reportZ = ((offZ0 - leadMin) % 1440 + 1440) % 1440;
  // Tempo decorrido: só quando o fim registado é a chegada do último setor (senão não se sabe o relógio do fim). `elapsedKnown` diz que se
  // sabe: um acerto de 0 tanto é "não há diferença" como "não se sabe" (LIS → MAD na noite da mudança de hora: mais 60 e menos 60).
  let elapsedAdjMin = 0, elapsedKnown = false;
  const iN = fl.length - 1, cN = chain[iN];
  const onN = parseHhmm(lN.on), onZN = cN && cN.onMs != null ? fmtMs(cN.onMs) : parseHhmm(day ? legZulu(day, lN, 'on', duty.report_time) : lN.onZ), end = parseHhmm(duty.block_on);
  if (onN != null && onZN != null && end != null && end === onN) {
    // Com os dois instantes, o tempo decorrido é a diferença real (apresentação = 1.ª partida − o tempo que passou antes dela).
    const inst0 = !!(chain[0] && chain[0].offMs != null && cN && cN.onMs != null);
    const realInst = inst0 ? Math.round((cN.onMs - chain[0].offMs) / 60000) + leadMin : null;
    // Instantes sem sentido (fora de 0–24 h) → volta ao relógio, em vez de deitar o tempo decorrido fora (4.ª revisão do 8b).
    const inst = realInst != null && realInst > 0 && realInst <= 1440;
    const realMin = inst ? realInst : durationMin(reportZ, onZN);
    const adj = realMin - durationMin(rep, end);
    // Com os instantes da cadeia, o PSV real (0 a 24 h) manda. Só com o relógio, até 12 h de ajuste: um longo curso tem fusos de
    // 3 h ou mais (LIS→GRU 4 h); o limite antigo de 3 h deitava-o fora (21:15 LIS → 05:30 GRU dava 8:15 em vez de 12:15 —
    // revisão do 8b, E3).
    if (inst ? (realMin > 0 && realMin <= 1440) : Math.abs(adj) <= 720) { elapsedAdjMin = adj; elapsedKnown = true; }
  }
  // Hora de referência.
  let bandShiftMin = 0;
  const b = String(base || '').trim().toUpperCase();
  const t = day ? Date.parse(`${day}T12:00:00Z`) : Date.now();
  const depOff = l0.dep ? airportOffsetMin(String(l0.dep).toUpperCase(), t) : null;
  const baseOff = b ? airportOffsetMin(b, t) : null;
  if (depOff != null) {
    // 'auto': ≤ 2 h da base → hora local; mais longe → a da base (estado B). 'dep'/'base' vêm do Quadro 1 (D/B).
    const refOff = refMode === 'dep' ? depOff : refMode === 'base' && baseOff != null ? baseOff
      : (baseOff == null || Math.abs(depOff - baseOff) <= 120) ? depOff : baseOff;
    bandShiftMin = nrm(refOff - digitsOff);
  }
  // O instante da apresentação (ms UTC): as horas da escala, no dia `day`, menos o desvio do seu relógio.
  let reportMs = null;
  if (day) { const [y, m, d] = day.split('-').map(Number); reportMs = Date.UTC(y, m - 1, d, Math.floor(rep / 60), rep % 60) - digitsOff * 60000; }
  // … e o da chegada da ÚLTIMA perna (também a de um posicionamento), quando a cadeia o dá.
  const cL = chain[legs.length - 1];
  return { bandShiftMin, elapsedAdjMin, elapsedKnown, reportMs, depOff, baseOff, digitsOff, lastOnMs: cL && cL.onMs != null ? cL.onMs : null };
};

// ORO.FTL.105(1) + Quadro 1: o estado de aclimatação de um serviço que começa a MAIS de 2 h da base. A referência é a
// última apresentação dentro da faixa de 2 h da base (nos 6 dias antes: o Quadro 1 acaba nas 120 h); o tempo decorrido
// conta-se daí. Sem nenhuma na escala mas com serviços anteriores → mais de 120 h → a coluna "≥ 120". Sem nenhum registo
// anterior → não se sabe (unknown). Devolve { letter: 'in'|'B'|'D'|'X'|null, diffH, elapsedH, unknown }; null sem dados.
// Limite assumido: a aclimatação de partida é a da base (rotações que saem da base e voltam a ela).
// Onde e quando começou um serviço dos dias antes (para a referência do Quadro 1): pelas pernas com horas; sem elas, pela rota
// (o 1.º aeroporto) ou, num serviço em terra sem rota (o calendário não lha dá), no aeroporto da ÚLTIMA CHEGADA antes dele — não
// na base: uma assistência em Newark não é uma apresentação em Lisboa (2.ª revisão de 2026-11-08). Sem forma de o situar →
// { unplaced } com a hora aproximada (na base): só serve para saber se pode estar entre a referência e o serviço (1.ª revisão:
// saltá-lo dava D por engano).
const GROUND_KINDS = new Set(['office', 'training', 'standby_home', 'reserve', 'standby_airport']);
const isoBack = (iso, k) => { const [y, m, d] = String(iso).split('-').map(Number); const t = new Date(y, m - 1, d - k, 12); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const arrOf = (x) => {
  const lg = Array.isArray(x.legs) && x.legs.length ? x.legs[x.legs.length - 1].arr : null;
  if (lg) return lg;
  const r = String(x.route || '').split(/[^A-Za-z]+/).filter(Boolean);
  return r.length > 1 ? r[r.length - 1] : null;
};
// O aeroporto da última chegada antes de `s`: no próprio dia, os serviços que se apresentam antes; depois os dias anteriores (até 14).
const lastArrivalBefore = (duties, iso, s) => {
  const rep = parseHhmm(s.report_time);
  for (let k = 0; k <= 14; k++) {
    const x = duties && duties[isoBack(iso, k)];
    if (!x || x.deleted) continue;
    const list = [x, ...(Array.isArray(x.extra) ? x.extra : [])]
      .filter((v) => v && v !== s && (k > 0 || (rep != null && parseHhmm(v.report_time) != null && parseHhmm(v.report_time) < rep)))
      .sort((a, b) => ((parseHhmm(b.report_time) ?? -1) - (parseHhmm(a.report_time) ?? -1)) || cmpTie(svcTieKey(b), svcTieKey(a)));   // o mais tarde primeiro (com a mesma hora, nunca a ordem de escrita)
    for (const v of list) { const a = arrOf(v); if (a) return a; }
  }
  return null;
};
// Um serviço sem pernas com horas, situado: pela 1.ª perna ou pela rota, ou (em terra) pelo aeroporto da última chegada; as
// horas da escala são as de lá (o calendário dá os serviços em terra na hora do telemóvel, que é a do sítio). Devolve a mesma
// forma do zuluTimingOf, ou null se não se situa.
const placeLegless = (s, base, iso, duties) => {
  const b = String(base || '').trim().toUpperCase();
  const ap0 = (Array.isArray(s.legs) && s.legs[0] && s.legs[0].dep) || String(s.route || '').split(/[^A-Za-z]+/).filter(Boolean)[0]
    || (GROUND_KINDS.has(s.kind || 'flight') ? lastArrivalBefore(duties, iso, s) : null);
  const ap = ap0 ? String(ap0).trim().toUpperCase() : null;
  const ms = ap && iso ? airportUtcMs(iso, s.report_time, ap) : null;
  const dOff = ms != null ? airportOffsetMin(ap, ms) : null;
  if (ms == null || dOff == null) return null;
  const bOff = b ? airportOffsetMin(b, ms) : null;
  return { bandShiftMin: 0, elapsedAdjMin: 0, reportMs: ms, depOff: dOff, baseOff: bOff, digitsOff: dOff, placed: ap };
};
const placeOf = (s, base, iso, duties) => {
  const z = zuluTimingOf(s, base, iso);
  if (z.reportMs != null && z.depOff != null && z.baseOff != null) return { ms: z.reportMs, inBand: Math.abs(z.depOff - z.baseOff) <= 120 };
  const b = String(base || '').trim().toUpperCase();
  const pl = placeLegless(s, base, iso, duties);
  if (pl && pl.baseOff != null) return { ms: pl.reportMs, inBand: Math.abs(pl.depOff - pl.baseOff) <= 120 };
  const rep = parseHhmm(s.report_time);
  const [y, m, d] = String(iso).split('-').map(Number);
  const approx = airportUtcMs(iso, s.report_time, b);
  return { ms: approx != null ? approx : (rep != null ? Date.UTC(y, m - 1, d, Math.floor(rep / 60), rep % 60) : null), unplaced: true };
};
const acclimOf = (duty, { base, date, duties }, me0 = null) => {
  if (!duties || !date || !base) return null;
  const me = me0 || zuluTimingOf(duty, base, date);
  if (me.reportMs == null || me.depOff == null || me.baseOff == null) return null;
  const diffH = Math.abs(me.depOff - me.baseOff) / 60;
  if (diffH <= 2) return { letter: 'in', diffH };
  let refMs = null, unplacedMs = null;
  const [y, m, d] = String(date).split('-').map(Number);
  for (let k = 0; k <= 6; k++) {
    const t = new Date(y, m - 1, d - k, 12);
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const x = duties[iso];
    if (!x || x.deleted) continue;
    for (const s of [x, ...(Array.isArray(x.extra) ? x.extra : [])]) {
      if (!s || !s.report_time) continue;
      const p = placeOf(s, base, iso, duties);
      if (p.ms == null || p.ms >= me.reportMs) continue;
      if (p.unplaced) { if (unplacedMs == null || p.ms > unplacedMs) unplacedMs = p.ms; continue; }
      if (p.inBand && (refMs == null || p.ms > refMs)) refMs = p.ms;
    }
  }
  const anyEarlier = Object.keys(duties).some((iso) => iso < date && duties[iso] && !duties[iso].deleted);
  const letter = refMs != null ? acclimLetter(diffH, (me.reportMs - refMs) / 3600000) : anyEarlier ? acclimLetter(diffH, 1e6) : null;
  // Um serviço por situar depois da referência: se tivesse começado na faixa da base, a referência seria ele. Se a letra mudasse
  // → não se sabe (o motor dá o intervalo entre os três estados).
  if (unplacedMs != null && (refMs == null || unplacedMs > refMs) && acclimLetter(diffH, (me.reportMs - unplacedMs) / 3600000) !== letter) {
    return { letter: null, diffH, unknown: true };
  }
  if (refMs != null) return { letter, diffH, elapsedH: (me.reportMs - refMs) / 3600000 };
  if (anyEarlier) return { letter, diffH, elapsedH: null };
  return { letter: null, diffH, unknown: true };
};

// ORO.FTL.105(9) (e 105(8)): a noite (02:00–04:59) mede-se "no fuso horário a que o tripulante está aclimatado" — não nas
// horas da escala, que estão no fuso de cada aeroporto. Pelo Quadro 1, como no PSV: B → a hora da base; D → a hora local;
// X ou por saber → as duas, e quem chama dá "incerto" quando discordam (`either: false`). Em faixa (≤ 2 h da base) o tripulante
// está aclimatado a uma FAIXA de 2 h (ORO.FTL.105(1)) — qual hora dentro dela é convenção → o conservador: noturno se a hora da
// partida, a da base ou a da chegada (se ainda na faixa) o derem (`either: true`, revisão de 2026-11-08).
// Devolve os desvios (min) a somar às horas da escala para as ter em cada leitura, o ajuste do tempo decorrido (no longo curso
// o fim em horas da escala está no fuso da chegada; o real vem da Zulu, até aos calços da ÚLTIMA perna — o período de serviço
// inclui o posicionamento) e o instante da apresentação. Sem legs nem fusos → { shifts: [0] } (o relógio, como antes).
// Um só zuluTimingOf por serviço: a recuperação chama-o para a escala toda.
export const nightClockOf = (duty, { base = null, date = null, duties = null } = {}) => {
  if (!duty || !duty.report_time) return { shifts: [0], either: true, elapsedAdjMin: 0, reportMs: null, acclim: null };
  let z = zuluTimingOf(duty, base, date);
  // Sem pernas com horas (um serviço em terra, um voo só com rota): situa-se e lê-se pelo Quadro 1 como os voos — uma assistência
  // em GRU no estado B é na hora de Lisboa, não na de lá.
  if (z.reportMs == null && date) { const pl = placeLegless(duty, base, date, duties); if (pl) z = pl; }
  const ac = acclimOf(duty, { base, date, duties }, z);
  const letter = ac ? (ac.unknown ? 'unknown' : ac.letter) : null;
  const legs = Array.isArray(duty.legs) ? duty.legs : [];
  let shifts = [z.bandShiftMin || 0], either = true;
  if (z.depOff != null && z.digitsOff != null) {
    // Os desvios no INSTANTE da apresentação (o zuluTimingOf lê-os ao meio-dia, que no dia da mudança de hora não é o da
    // madrugada — 2.ª revisão de 2026-11-08); o do relógio da escala (digitsOff) é o da 1.ª partida.
    const bU = String(base || '').trim().toUpperCase(), dep0 = legs.length ? String(legs[0].dep || '').trim().toUpperCase() : '';
    const atRep = (code, fb) => (code && z.reportMs != null ? (airportOffsetMin(code, z.reportMs) ?? fb) : fb);
    const depOff = atRep(dep0, z.depOff), baseOff = z.baseOff != null ? atRep(bU, z.baseOff) : null;
    const sh = (off) => nrm(off - z.digitsOff);
    if (letter === 'B' && baseOff != null) shifts = [sh(baseOff)];
    else if (letter === 'D') shifts = [sh(depOff)];
    else if ((letter === 'X' || letter === 'unknown') && baseOff != null) { shifts = [...new Set([sh(baseOff), sh(depOff)])]; either = false; }
    else if (baseOff != null && Math.abs(depOff - baseOff) <= 120) {
      // Em faixa: partida, base e chegada (esta só se ainda na faixa da base). Sem base conhecida fica só a hora local.
      const out = [sh(depOff), sh(baseOff)];
      const arr = legs.length ? legs[legs.length - 1].arr : null;
      const arrOff = arr && z.reportMs != null ? airportOffsetMin(String(arr).toUpperCase(), z.reportMs) : null;
      if (arrOff != null && Math.abs(arrOff - baseOff) <= 120) out.push(sh(arrOff));
      shifts = [...new Set(out)];
    } else if (baseOff == null) shifts = [sh(depOff)];
  }
  // Tempo decorrido até aos calços da última perna (posicionamento incluído), quando o fim registado é essa chegada.
  let adj = z.elapsedAdjMin || 0;
  const rep = parseHhmm(duty.report_time), end = parseHhmm(duty.block_on);
  const lL = legs[legs.length - 1], off0 = legs.length ? parseHhmm(legs[0].off) : null;
  if (date && lL && end != null && rep != null && off0 != null && parseHhmm(lL.on) === end) {
    const ch = legsChainMs(date, legs, duty.report_time);
    const c0 = ch[0], cL = ch[legs.length - 1];
    if (c0 && c0.offMs != null && cL && cL.onMs != null) {
      const real = Math.round((cL.onMs - c0.offMs) / 60000) + durationMin(rep, off0);
      if (real > 0 && real <= 1440) adj = real - durationMin(rep, end);
    }
  }
  return { shifts, either, elapsedAdjMin: adj, reportMs: z.reportMs, acclim: letter };
};

// O serviço é um PSV? ORO.FTL.105(12): o PSV "inclui um setor ou série de setores". Standby em casa, formação,
// escritório e posicionamento isolado NÃO são PSV (auditoria A-166/A-247): contam para o 210 e para o repouso, mas
// a tabela do Quadro 2 não os julga. O standby de aeroporto SEM alojamento é "serviço no aeroporto" e o PSV conta
// desde a apresentação (ORO.FTL.225(d)) — continua julgado (o lado seguro).
// (a definição vive em ftl/rules/fdpRules.js — o motor de recuperação também a usa)

// Base vs FORA da base (ORO.FTL.235): decide o repouso mínimo (12h base / 10h fora) e a fronteira
// rest/split. Deriva do ÚLTIMO aeroporto REAL (legs > rota) vs a base do tripulante — NUNCA por
// paridade (que é palpite → arriscaria subestimar o repouso). Devolve true (fora, fiável) /
// false (base, fiável) / null (sem dados → o caller usa o default conservador = na base).
// O último aeroporto REAL de um serviço (legs > rota), em maiúsculas; null se não tem nenhum.
export const lastAirportOf = (duty) => {
  if (!duty) return null;
  let lastAp = (Array.isArray(duty.legs) && duty.legs.length) ? duty.legs[duty.legs.length - 1].arr : null;
  if (!lastAp && duty.route) { const aps = String(duty.route).split(/[^A-Za-z]+/).filter(Boolean); lastAp = aps[aps.length - 1]; }
  return lastAp ? String(lastAp).trim().toUpperCase() : null;
};
export const endsAwayReliable = (duty, base) => {
  const b = String(base || '').trim().toUpperCase();
  if (!b || !duty) return null;
  const lastAp = lastAirportOf(duty);
  if (!lastAp) return null;
  return lastAp !== b;
};
// Base ou fora, para o intervalo DEPOIS de `prev` no motor do PSV do dia. Um serviço em terra sem rota (assistência em casa ou
// no hotel, no aeroporto, formação, escritório) não move o tripulante: está onde a última chegada o deixou — a mesma regra do
// repouso (data/today.js restServices; 6.ª passagem, 2026-11-12: a assistência no hotel era lida "na base", 12 h, e um voo
// 10 h 30 depois ficava "repouso ou chamada?" quando fora da base 10 h já são um repouso). Sem a escala (`opts.duties`) ou sem
// chegada conhecida fica o valor por omissão, como antes.
// (7.ª passagem, 2026-11-12.) O sítio procura-se com a MESMA regra do repouso, não com o `lastArrivalBefore` (que serve a
// aclimatação e tem outras regras): o último serviço a ACABAR antes de `prev` começar, com ou sem apresentação, em qualquer dia
// para trás; um serviço em terra sem rota não conta (também não se moveu); um voo sem rota nem pernas conta e NÃO se sabe onde
// acabou → o valor por omissão. Antes o motor saltava esse voo, não via um serviço sem apresentação do próprio dia nem uma
// rota de um só aeroporto, e dizia "fora da base" com certeza onde o repouso dizia "na base" ou "não se sabe".
// Devolve o aeroporto (maiúsculas), null se o último serviço não tem sítio, undefined se não há nenhum.
const groundPlaceBefore = (prev, opts) => {
  const duties = opts.duties, iso = String(opts.date);
  const at = (d, min) => { const x = new Date(`${d}T00:00:00`); x.setHours(0, min, 0, 0); return +x; };
  const rep = parseHhmm(prev.report_time);
  if (rep == null || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const t0 = at(iso, rep);
  const keys = Object.keys(duties).filter((k) => k <= iso).sort();
  let best = null, daysAfterHit = 0;
  for (let i = keys.length - 1; i >= 0 && daysAfterHit < 2; i--) {
    const k = keys[i], x = duties[k];
    if (best) daysAfterHit++;   // mais um dia para trás depois do 1.º achado (um serviço da véspera pode acabar mais tarde)
    if (!x || x.deleted) continue;
    for (const v of [x, ...(Array.isArray(x.extra) ? x.extra : [])]) {
      if (!v || v.kind === 'reserve') continue;
      const ap = lastAirportOf(v);
      const kind = v.kind || 'flight';
      if (!ap && GROUND_KINDS.has(kind)) continue;
      const on = parseHhmm(v.block_on), so = parseHhmm(v.signOff);
      const endM = so != null ? so : (on != null ? on + (kind === 'flight' ? (opts.postFlightMin || 0) : 0) : null);
      const vRep = parseHhmm(v.report_time);
      let t, from;   // `from` = quando o serviço começou (sem apresentação, os calços de saída)
      if (vRep != null) {
        const s = at(k, vRep);
        from = s;
        t = endM != null ? at(k, endM % 1440) : s;   // sem fim conhecido: o início (como data/today.js)
        if (endM != null && t <= s) t = at(k, (endM % 1440) + 1440);
        // (v22, 2026-12-25; golden "E1: o motor do dia…".) O tripulante está no destino desde os CALÇOS, não desde o fim do pós-voo — a
        // regra do repouso (data/today.js `arrOf`): antes o motor do dia e o repouso situavam o mesmo escritório em sítios diferentes.
        if (on != null && endM != null) { let a = at(k, on % 1440); if (a < s) a = at(k, (on % 1440) + 1440); t = Math.min(t, a); }
      } else {
        // Sem apresentação: dos calços ao fim (data/today.js estServices); sem uns ou outro não se situa no tempo.
        const off = parseHhmm(v.block_off != null ? v.block_off : (Array.isArray(v.legs) && v.legs.length ? v.legs[0].off : null));
        if (off == null || on == null) continue;
        let e = endM; while (e < off) e += 1440;
        let o2 = on; while (o2 < off) o2 += 1440;
        t = Math.min(at(k, e), at(k, o2));   // os calços (v22), nunca depois do fim
        from = at(k, off);
      }
      // (v23, 2026-12-26; golden "E1: o motor do dia — o escritório a meio do voo…".) A última chegada até ao início de `prev` — ou a de
      // um voo que já ia a meio quando ele começa (começou antes dele, ou à mesma hora): o tripulante vai nesse voo. A regra do repouso
      // (data/today.js, "o sítio").
      // Duas chegadas à mesma hora a sítios diferentes (uma escala que se contradiz): o mesmo desempate da linha do repouso, e não a ordem de escrita.
      if ((t <= t0 || from <= t0) && (!best || t > best.t || (t === best.t && svcTieKey(v) > svcTieKey(best.v)))) best = { t, ap, v };
    }
  }
  return best ? best.ap : undefined;
};
const gapInBaseOf = (prev, opts) => {
  const away = endsAwayReliable(prev, opts.base);
  if (away != null) return !away;
  const b = String(opts.base || '').trim().toUpperCase();
  if (b && prev && GROUND_KINDS.has(prev.kind) && opts.duties && opts.date) {
    const ap = groundPlaceBefore(prev, opts);
    if (ap) return ap === b;
  }
  return opts.inBase !== false;
};

// Adapter: registo bruto de duty (tabela `duties`) → entrada do `dayLog` (store FTL),
// via o motor. A duty não guarda aclimatação/base → defaults 'acc' e na base (inBase).
// `src:'duty'` marca a entrada como DERIVADA (distingue de um registo manual do simulador).
// Devolve null sem dados suficientes (sem apresentação ou sem on-block).
// Um serviço da escala (forma da tabela `duties`) → o resultado do motor (computeDuty), DA MESMA FORMA em todo o lado:
// dayLog, Início, Detalhe, importação, Simulação e registo 245 (auditoria A-175: o Início, o Detalhe e o dayLog davam
// números diferentes para o mesmo serviço). Devolve null sem apresentação. Junta ao resultado:
//   isFdp (é PSV? ver isFdpDuty) · kind · pf (o pós-voo usado) · inBase (base/fora pela localização real).
// `ctx` = { postFlightMin, isPilot, base, inBase, state }.
export const ftlForDuty = (duty = {}, ctx = {}) => {
  if (!duty || !duty.report_time) return null;
  // A assistência de antes do voo que está na ESCALA (no mesmo dia ou na véspera): quem calcula o voo sozinho — Detalhe,
  // pós-voo do Início, registo 245 — vê-a como o registo do dia (sbDayPlan, a mesma leitura).
  let d0 = duty;
  if (!ctx || ctx.autoStandby !== false) {
    const add = sbPlanForDuty(duty, ctx || {});
    if (add) d0 = { ...duty, special: { ...(duty.special || {}), ...add } };
  }
  const r = ftlForDutyCore(d0, ctx);
  // A declarada à mão que NÃO bate com a da escala (`sbAlt`, ver sbDayPlan): a app não sabe qual das duas está certa → o
  // máximo fica entre as duas leituras ("a lei é que manda": sem o facto, não se escolhe), com o que falta ('standbyDeclared').
  const alt = d0.special && d0.special.sbAlt;
  let out = r;
  if (r && alt && alt.pre) {
    const r2 = ftlForDutyCore({ ...d0, special: { ...d0.special, preStandby: alt.pre, sbAlt: null } }, ctx);
    if (r2) out = widenDuty([r, r2], 'standbyDeclared');
  }
  // … e um serviço com apresentação e SEM hora de fim antes dele, no mesmo dia: o PSV pode ter começado nesse serviço — o voo
  // que está "dentro" fica incerto, como no registo do dia (dayFtlCore, 'noEndBefore').
  if (out && out.fdp && out.fdp.actualFdpMin != null && !out.fdp.over && (!ctx || ctx.autoStandby !== false) && openBeforeFlight(duty, ctx || {})) {
    const fdp = { ...out.fdp, uncertain: true, unknowns: Array.from(new Set([...(out.fdp.unknowns || []), 'noEndBefore'])) };
    out = { ...out, fdp, ...validateDuty({ fdp, reportMin: out.reportMin, endMin: out.endMin, sectors: out.sectors }) };
  }
  // O que o ecrã precisa para DIZER de onde vem a redução do máximo (Detalhe, Completar): a assistência da escala que precede
  // o voo, a declarada à mão, se as duas batem, e quanto se tirou ao máximo garantido.
  if (out && out.fdp) {
    const own = (duty.special && duty.special.preStandby && !duty.special.preStandby.folded) ? duty.special.preStandby : null;
    const roster = (d0.special && d0.special.sbRoster) || null;
    if (own || roster) out = { ...out, standbyBefore: { roster, declared: own, mismatch: !!(alt && alt.pre), reductionMin: out.fdp.stdbyReductionMin || 0 } };
  }
  return out;
};
const openBeforeFlight = (duty, ctx) => {
  const duties = ctx && ctx.duties, date = String((ctx && ctx.date) || '');
  if (!duties || !/^\d{4}-\d{2}-\d{2}$/.test(date) || (duty.kind || 'flight') !== 'flight') return false;
  const day = duties[date], rep = parseHhmm(duty.report_time);
  if (!day || day.deleted || rep == null) return false;
  return [day, ...(Array.isArray(day.extra) ? day.extra : [])].some((o) => o && o.kind !== 'reserve' && parseHhmm(o.report_time) != null
    && parseHhmm(o.signOff != null ? o.signOff : o.block_on) == null && parseHhmm(o.report_time) < rep);
};
const ftlForDutyCore = (duty = {}, ctx = {}) => {
  const { state = 'acc', inBase = true, base = null, postFlightMin = null, isPilot = false, date = null } = ctx || {};
  if (!duty || !duty.report_time) return null;
  // Base vs fora pela localização REAL (ORO.FTL.235: 12h base / 10h fora). Local fiável manda;
  // desconhecido → o default `inBase` (conservador = na base).
  const away = endsAwayReliable(duty, base);
  const ib = away == null ? inBase : !away;
  // Serviço pós-voo (debrief, ORO.FTL.235c — o operador fixa-o no OM). O sign-off REAL da duty
  // (`signOff` − último on-block, com volta-a-meia-noite) tem PRIORIDADE; senão usa o default
  // passado (min do perfil/OM). Entra no PERÍODO DE SERVIÇO (210 + repouso), como a norma manda.
  // SÓ VOO: o débrief é o serviço entre o último on-block e o sign-off (235c) — num não-voo
  // (escritório/formação/posicionamento) o FIM registado É o fim; somar débrief inflava o 210/repouso.
  const kind = duty.kind || 'flight';
  const isFl = kind === 'flight';
  const onMin = parseHhmm(duty.block_on), soMin = parseHhmm(duty.signOff);
  // A CAUDA de um posicionamento (o sign-off é a chegada do DH depois do último setor operado, ORO.FTL.215(b)): pelo tempo
  // decorrido — o DH pode acabar noutro fuso (LIS-OPO e depois DH para PDL: o relógio dava 1 h a menos de serviço).
  const lgsAll = Array.isArray(duty.legs) ? duty.legs : [];
  const lastLg = lgsAll.length ? lgsAll[lgsAll.length - 1] : null;
  const tailReal = (isFl && date && soMin != null && lastLg && lastLg.dh && parseHhmm(lastLg.on) === soMin) ? serviceRealMin(date, lgsAll, duty.report_time).tailMin : null;
  const pf = !isFl ? 0 : tailReal != null ? tailReal : ((soMin != null && onMin != null) ? durationMin(onMin, soMin) : (postFlightMin || 0));
  // Casos especiais — repouso a bordo (205e), adiamento (205g), redução por standby (225): mexem no TETO do PSV
  // deste serviço. Vêm em `duty.special` (persistido em roster_meta).
  const sp = duty.special || {};
  // Split duty (CS FTL.1.220): `splitBreakH` EXPLÍCITO (bloco combinado do dayFtlFromDuties, ou form)
  // ganha; senão DERIVA a maior pausa em terra ≥3h das próprias legs.
  // `splitCut` (o motor do dia, blockEntry) = o que sobra desse intervalo, quando outro serviço ou uma assistência caem dentro dele.
  const der0 = splitFromLegs(duty.legs, { date, report: duty.report_time || null });
  const der = duty.splitCut && !der0.broken ? { ...der0, ...duty.splitCut } : der0;
  const isFdp = isFdpDuty(duty);
  const tzDiffH = tzDiffOf(duty, base, date);   // CS FTL.1.235(b)(3)(ii): fuso do PSV face à base
  // Aclimatação (Quadro 1) — só com a escala à volta (ctx.duties): B → hora da base, D → hora local, X → Quadro 3.
  // Num período de VÁRIOS serviços (blockEntry), que não leva as pernas deles, a hora de referência e a aclimatação são as do 1.º (`refBy`): é
  // lá que o PSV começa. Perdiam-se, e a tabela lia-se pelas horas em bruto (v25, 2026-12-27; golden "fuso, vários voos: …").
  const refDuty = duty.refBy || duty;
  const ac = acclimOf(refDuty, { base, date, duties: ctx.duties });
  const refMode = ac && ac.letter === 'D' ? 'dep' : ac && ac.letter === 'B' ? 'base' : 'auto';
  const stateEff = ac && ac.letter === 'X' ? 'unk' : state;
  const zt0 = zuluTimingOf(duty, base, date, refMode);   // ORO.FTL.105(2) hora de referência · 105(12) tempo decorrido
  const bandBy = (mode) => (refDuty === duty && mode === refMode ? zt0 : zuluTimingOf(refDuty, base, date, mode)).bandShiftMin;
  // (`duty.elapsedAdjMin` = o de um período de vários serviços — blockEntry.)
  const zt = { ...zt0, bandShiftMin: bandBy(refMode), elapsedAdjMin: zt0.elapsedAdjMin + (duty.elapsedAdjMin || 0) };
  // Alojamento na pausa (CS FTL.1.220): 'none' | 'basic' | true (adequado) dito pelo tripulante; vazio ou o `false` dos
  // registos antigos = POR RESPONDER → o motor dá o intervalo (a lei manda: sem o facto, não há veredicto inventado).
  const acc = (duty.accommodation === true || duty.accommodation === 'suitable' || duty.accommodation === 'basic' || duty.accommodation === 'none')
    ? duty.accommodation : 'unknown';
  // ORO.FTL.205(c), só cabine: a apresentação dos pilotos. `special.fcReport` (HH:MM) no serviço; senão o que o contexto
  // disser em `cabinGapMin`: um número (a diferença do Manual de Operações) ou null (DESCONHECIDA → intervalo). A App
  // passa-o para a cabine; sem ele (undefined: calculadoras, chamadas antigas) não se aplica. Pilotos: nunca.
  const fcRep = parseHhmm(sp.fcReport), repMin0 = parseHhmm(duty.report_time);
  const cabinGap = isPilot ? undefined
    : (fcRep != null && repMin0 != null) ? (((fcRep - repMin0) % 1440) + 1440) % 1440
    : ctx.cabinGapMin;
  const args = {
    state: stateEff, report: duty.report_time, end: duty.block_on || null, sectors: duty.sectors || 0, inBase: ib, postFlightMin: pf,
    splitBreakH: duty.splitBreakH || der.splitBreakH, splitBreakStart: duty.splitBreakStart || der.splitBreakStart, accommodation: acc,
    augmented: sp.augmented || null, delayedFrom: sp.delayedFrom || null, preStandby: sp.preStandby || null, isPilot,
    discretion: !!sp.discretion, longestSectorMin: longestSectorOf(duty), tzDiffH, cabinReportGapMin: cabinGap,
    splitAdminMin: ctx.splitAdminMin,   // CS 220(b): o tempo do OM — null = desconhecido (App), undefined = 30
    bandShiftMin: zt.bandShiftMin, elapsedAdjMin: zt.elapsedAdjMin,
  };
  // CS FTL.1.205(d)(1)(ii): adiamento com 2.ª notificação → o PSV conta 1 h depois do 2.º aviso ou à 1.ª hora adiada, a mais
  // cedo. O texto não diz que hora adiada entra no máximo ((iii)/(iv)): as duas leituras → intervalo se diferirem.
  const d1 = parseHhmm(sp.delayed1), n2 = parseHhmm(sp.notice2), rep2 = parseHhmm(duty.report_time);
  if (sp.delayedFrom != null && d1 != null && n2 != null && rep2 != null) {
    const before = (x) => { const b = durationMin(x, rep2); return b > 720 ? 0 : b; };   // quanto antes da apresentação final
    args.startEarlierMin = Math.max(before((n2 + 60) % 1440), before(d1));
  }
  let d = computeDuty(args);
  if (args.startEarlierMin != null && d1 != null) {
    const dB = computeDuty({ ...args, delayedAtMin: d1 });
    if (dB.fdp.maxFdpMin !== d.fdp.maxFdpMin) d = widenDuty([d, dB], 'delayRule');
  }
  // Aclimatação por saber (o 1.º registo da escala, fora da faixa de 2 h): a lei depende do estado → intervalo entre os três.
  if (ac && ac.unknown) {
    d = widenDuty([
      computeDuty({ ...args, state: 'acc', bandShiftMin: bandBy('base') }),
      computeDuty({ ...args, state: 'acc', bandShiftMin: bandBy('dep') }),
      computeDuty({ ...args, state: 'unk' }),
    ], 'acclimatisation');
  }
  // Prolongamento sem repouso a bordo (ORO.FTL.205(d), auditoria A-256): o PSV excede o Quadro 2 mas cabe na tabela da
  // CS FTL.1.205(b) (hora, setores e o teto de setores pelo WOCL de 205(d)(3)), sem repouso a bordo nem repartido
  // (205(d)(4)) e sem discrição declarada. É LEGAL quando foi PLANEADO com antecedência (205(d)(3) — a escala publicada,
  // o `snap`, ou a marca `special.plannedExt`) e não passa de 2 em 7 dias (205(d)(1)). Para o decidir é preciso a
  // escala à volta (`ctx.duties` + `ctx.date`); sem ela (chamadas antigas) fica como antes: acima do máximo.
  const zOf = (x, iso) => zuluTimingOf(x, base, iso, iso === date ? refMode : 'auto');   // os relógios de outro serviço (a escala publicada, um dia antes)
  const ef = extFitOf(duty, d, { state: stateEff, isFdp, sp, der, z: zt });
  let extUsed = false, extRefused = null;
  if (ef.fits) {
    let maybe3rd = false;
    if (ctx.duties && ctx.date) {
      const cnt = extCountBefore(ctx.duties, ctx.date, state, zOf);
      if (!extPlannedOf(duty, state, zt, date, zOf)) extRefused = 'notPlanned';
      else if (1 + cnt.n > EXT_MAX_PER_7D) { extUsed = true; extRefused = '2in7'; }
      // Com um dia anterior de pernas erradas (não se sabe se foi um prolongamento) este pode ser o 2.º ou o 3.º: incerto, abaixo.
      else if (1 + cnt.n + cnt.maybe > EXT_MAX_PER_7D) { extUsed = true; maybe3rd = true; }
      else { extUsed = true; d = computeDuty({ ...args, extended: true }); }   // legal: o máximo é o do prolongamento
    } else extUsed = true;   // sem a escala: marca-se (conta para os 2 em 7 dias) e o repouso sobe; o veredicto não muda
    // Planeado mas recusado, ou sem a escala para decidir: o máximo fica o do Quadro 2 e o repouso a seguir sobe na mesma.
    if (extUsed && (extRefused !== null || !(ctx.duties && ctx.date))) d = computeDuty({ ...args, restExtended: true });
    // "A lei é que manda": entre o Quadro 2 (se este for o 3.º) e o prolongamento (se for o 2.º) → incerto, com o que falta.
    if (maybe3rd) d = widenDuty([computeDuty({ ...args, restExtended: true }), computeDuty({ ...args, extended: true })], 'extCount');
  }
  // As pernas não formam um PSV (legsBrokenKind): o serviço CONTA (ORO.FTL.210) — a apresentação e os últimos calços dão o PSV
  // e o período de serviço —, mas falta um facto de que a lei precisa: as horas certas das pernas. "A lei é que manda": o PSV
  // fica INCERTO, com o que falta (`legTimes`), entre o máximo GARANTIDO (o do Quadro 2) e o POSSÍVEL em todas as leituras:
  //   · um repartido que as horas erradas não deixam ver — o intervalo cabe no PSV e é inferior a 10 h (105(6)); o máximo sobe
  //     até 50 % dele, tirado o pré e pós-voo (CS FTL.1.220(b) e (c)), com o alojamento que o tripulante indicou (por
  //     indicar: até ao caso mais favorável, o alojamento adequado);
  //   · ou o prolongamento planeado (ORO.FTL.205(d)), se o serviço cabia nele.
  // Nunca "dentro" (uma das horas está errada, e pode ser a do fim). "Excede" só acima do máximo possível, e só quando é de
  // certeza um PSV único ('before'); com 10 h ou mais em terra ('rest') podem ser dois serviços: fica incerto.
  let extMaybe = false;
  if (der.broken && isFdp && d.fdp) {
    const act = d.fdp.actualFdpMin;
    // O prolongamento só é uma leitura possível se o serviço cabia nele, era planeado e ainda cabe nos "2 em 7 dias" (com dois
    // prolongamentos CERTOS antes já não cabe — 3.ª passagem independente).
    extMaybe = extFitOf(duty, d, { state: stateEff, isFdp, sp, der: { ...der, broken: null }, z: zt }).fits && extPlannedOf(duty, state, zt, date, zOf)
      && !(ctx.duties && ctx.date && 1 + extCountBefore(ctx.duties, ctx.date, state, zOf).n > EXT_MAX_PER_7D);
    // Cada variante em todas as leituras da aclimatação, quando ela está por saber (como acima): senão o máximo possível
    // ficava só pela hora "auto" e um serviço fora da base dava "excede" sem o ser em todas as leituras.
    const reads = (a) => {
      if (!(ac && ac.unknown)) return [computeDuty(a)];
      return [computeDuty({ ...a, state: 'acc', bandShiftMin: bandBy('base') }), computeDuty({ ...a, state: 'acc', bandShiftMin: bandBy('dep') }), computeDuty({ ...a, state: 'unk' })];
    };
    const variants = [d];
    // (o alojamento é o que o tripulante disse do serviço; por indicar, o motor já dá o intervalo até ao mais favorável)
    if (act != null) variants.push(...reads({ ...args, splitBreakH: Math.min(SHORTEST_REST_MIN - 1, act) / 60, splitBreakStart: null }));
    if (extMaybe) variants.push(...reads({ ...args, extended: true }));
    const w = widenDuty(variants, 'legTimes');
    let fdp = { ...w.fdp, unknowns: Array.from(new Set([...(w.fdp.unknowns || []), 'legTimes'])) };
    if (der.broken === 'rest' || !fdp.over) fdp = { ...fdp, over: false, excessMin: 0, excessStr: null, uncertain: true };
    const disc = (d.discretion && !fdp.over) ? { ...d.discretion, over: false, uncertain: true } : d.discretion;
    d = { ...w, fdp, discretion: disc, ...validateDuty({ fdp, reportMin: d.reportMin, endMin: d.endMin, sectors: d.sectors }) };
  }
  return { ...d, isFdp, kind, pf, inBase: ib, refEnds: refEnds(duty.report_time, duty.block_on, zt), extUsed, extRefused, tzDiffH, tzSignedH: tzSignedOf(duty, base, date), acclim: ac, legsBroken: der.broken || undefined, extMaybe: extMaybe || undefined };
};

// Junta vários resultados do computeDuty (um por leitura possível de um facto que falta) num só: o máximo GARANTIDO é o
// menor, o POSSÍVEL é o maior; "excede" só acima do possível, "incerto" entre os dois.
const widenDuty = (variants, unknown) => {
  const ok = variants.filter((v) => v && v.fdp && v.fdp.maxFdpMin != null);
  if (!ok.length) return variants[0];
  const lo = Math.min(...ok.map((v) => v.fdp.maxFdpMin));
  const hi = Math.max(...ok.map((v) => (v.fdp.maxHiMin != null ? v.fdp.maxHiMin : v.fdp.maxFdpMin)));
  const b = ok.find((v) => v.fdp.maxFdpMin === lo);
  const actual = b.fdp.actualFdpMin;
  const over = actual != null && actual > hi, uncertain = !over && actual != null && actual > lo;
  const fdp = {
    ...b.fdp, maxFdpMin: lo, maxFdpStr: minToHhmm(lo), maxHiMin: hi, maxHiStr: minToHhmm(hi), exact: lo === hi,
    over, uncertain, excessMin: over ? actual - hi : 0, excessStr: over ? minToHhmm(actual - hi) : null,
    unknowns: lo === hi ? [] : Array.from(new Set([...(b.fdp.unknowns || []), unknown])),
  };
  return { ...b, fdp, ...validateDuty({ fdp, reportMin: b.reportMin, endMin: b.endMin, sectors: b.sectors }) };
};

// AS DUAS PONTAS DE UM PSV NO MESMO RELÓGIO, o da hora de referência (v25, 2026-12-27; golden "fuso, prolongamento: …"): { rep, end } em minutos do
// dia, ou null. O prolongamento lê-se todo por aqui: a tabela da CS FTL.1.205(b) à hora de referência (ORO.FTL.105(2)), o PSV em tempo que passou
// (105(12)) e a janela da noite no fuso a que o tripulante está aclimatado (105(28)). As horas da escala estão cada uma no relógio do seu
// aeroporto: um PSV de 12 h 55 que acaba em Genebra parecia de 13 h 55, e o prolongamento planeado saía "excede". `z` = o zuluTimingOf dele.
const refEnds = (repHm, endHm, z = {}) => {
  const r0 = parseHhmm(repHm), e0 = parseHhmm(endHm), mod = (x) => ((x % 1440) + 1440) % 1440;
  if (r0 == null || e0 == null) return null;
  const rep = mod(r0 + (z.bandShiftMin || 0));
  return { rep, end: mod(rep + durationMin(r0, e0) + (z.elapsedAdjMin || 0)) };
};
// O PSV cabe no prolongamento (ORO.FTL.205(d) + CS FTL.1.205(b))? Só com o máximo exato, acima do Quadro 2.
const extFitOf = (duty, d, { state, isFdp, sp, der, z }) => {
  // 205(d) é "para tripulantes aclimatados": no estado X (Quadro 3) não há prolongamento.
  if (state !== 'acc' || !isFdp || sp.discretion || sp.augmented || !d.fdp.exact || !d.fdp.over) return { fits: false };
  if ((duty.splitBreakH || der.splitBreakH || 0) >= SPLIT_MIN_BREAK_H) return { fits: false };   // 205(d)(4)
  // As pernas não formam um PSV (legsBroken): não se sabe se houve intervalo. ESCOLHA da app, não é a letra do 205(d)(4) (que
  // só proíbe juntar o prolongamento ao do repartido): a um serviço com as horas das pernas erradas não se dá o prolongamento —
  // fica o máximo do Quadro 2, como antes desta correção. (O repouso a seguir também não leva as 2 h do 205(d)(1)(i).)
  if (der.broken) return { fits: false };   // 'before' ou 'rest'
  const r = refEnds(duty.report_time, duty.block_on, z);
  if (!r) return { fits: false };
  const e = computeFdp({ state, reportMin: r.rep, endMin: r.end, sectors: duty.sectors || 0, extended: true });
  return { fits: !e.notAllowed && e.maxFdpMin != null && d.fdp.actualFdpMin <= e.maxFdpMin, maxMin: e.maxFdpMin };
};
// Planeado com antecedência (205(d)(3)): a escala PUBLICADA (snap) já trazia um PSV acima do Quadro 2 dentro do
// prolongamento, ou o tripulante marcou-o (serviços postos à mão).
// `z` = os relógios do próprio serviço; `zOf(x, dia)` = os de outro. A escala publicada traz as pernas; uma guardada só com as horas das pontas (as
// versões antigas) está nos relógios do serviço, que é o mesmo voo.
const extPlannedOf = (duty, state = 'acc', z = {}, date = null, zOf = null) => {
  if (duty.special && duty.special.plannedExt) return true;
  const s = duty.snap;
  if (!s || !s.report_time || !s.block_on) return false;
  const zs = zOf && Array.isArray(s.legs) && s.legs.length ? zOf(s, date) : null;
  const r = refEnds(s.report_time, s.block_on, zs && zs.reportMs != null ? zs : z);
  if (!r) return false;
  const b = computeFdp({ state, reportMin: r.rep, endMin: r.end, sectors: s.sectors || duty.sectors || 0 });
  const e = computeFdp({ state, reportMin: r.rep, endMin: r.end, sectors: s.sectors || duty.sectors || 0, extended: true });
  return !!b.over && !e.notAllowed && e.maxFdpMin != null && b.actualFdpMin <= e.maxFdpMin;
};
// Quantos prolongamentos planeados nos 6 dias ANTES de `date` (o próprio serviço conta-se à parte: pode ser o simulado).
// O 3.º numa janela de 7 dias é o que passa o limite ("não mais do que duas vezes em cada período de 7 dias
// consecutivos"): qualquer janela com 3 contém o mais recente e os outros dois nos 6 dias antes dele.
const EXT_MAX_PER_7D = 2;
// Devolve { n, maybe }: `n` = os prolongamentos certos; `maybe` = os dias cujas pernas não formam um PSV (legsBroken) e que, pela
// apresentação e pelo fim, cabiam no prolongamento planeado — não se sabe se o foram (podiam ser um repartido).
const extCountBefore = (duties, date, state = 'acc', zOf = () => ({})) => {
  const [y, m, dd] = String(date).split('-').map(Number);
  let n = 0, maybe = 0;
  for (let k = 1; k <= 6; k++) {
    const t = new Date(y, m - 1, dd - k, 12);
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const day = duties[iso];
    if (!day || day.deleted) continue;
    // (Revisão independente da ordem na escala, 2026-12-26; golden "revisão 6".) TODOS os serviços do dia, não só o 1.º escrito: com um
    // escritório escrito antes do voo, o prolongamento desse voo não contava para as "duas vezes em 7 dias" (ORO.FTL.205(d)(1)).
    // (2.ª revisão independente; golden "linha: o prolongamento da antevéspera escrito duas vezes…".) Cada dia conta UM, no máximo: dois PSV
    // acima do Quadro 2 não cabem no mesmo dia, e o mesmo voo escrito duas vezes contava por dois. O certo ganha ao duvidoso.
    let sure = false, doubt = false;
    for (const x of [day, ...(Array.isArray(day.extra) ? day.extra : [])]) {
      if (!x || x.deleted || !x.report_time || !x.block_on) continue;
      const z = zOf(x, iso);
      const dx = computeDuty({ state, report: x.report_time, end: x.block_on, sectors: x.sectors || 0, bandShiftMin: z.bandShiftMin, elapsedAdjMin: z.elapsedAdjMin });
      const derx = splitFromLegs(x.legs, { date: iso, report: x.report_time || null });
      if (extFitOf(x, dx, { state, isFdp: isFdpDuty(x), sp: x.special || {}, der: { ...derx, broken: null }, z }).fits && extPlannedOf(x, state, z, iso, zOf)) { if (derx.broken) doubt = true; else sure = true; }
    }
    if (sure) n++; else if (doubt) maybe++;
  }
  return { n, maybe };
};

// Dia local (ORO.FTL.105(15)): as horas depois da meia-noite são do dia seguinte (bloco 8b, A-173). Minutos de um período que
// começa em `startMin` (relógio) e dura `durMin` que caem depois da meia-noite.
const afterMidnightMin = (startMin, durMin) => (startMin == null || !(durMin > 0)) ? 0 : Math.max(0, Math.min(durMin, startMin + durMin - 1440));
// Tempo de voo depois da meia-noite, pelas pernas (sem posicionamentos) ou, sem pernas, pelos calços do serviço. Sem horas de
// todas as pernas → 0 (fica no dia da apresentação, como antes). Reparte o `flight_minutes` na proporção das pernas.
// Duas pernas seguidas sem a chegada de uma nem a partida da outra (a Simulação só sabe as pontas e a pausa — data/simSheet.js) contam
// como um troço só, da partida conhecida à chegada conhecida. Sem isto uma hora do meio por saber deitava fora toda a repartição.
const joinUnknown = (legs) => legs.reduce((out, l) => {
  const p = out[out.length - 1];
  if (p && !p.dh === !l.dh && !p.on && !p.onZ && !l.off && !l.offZ) out[out.length - 1] = { ...p, arr: l.arr, on: l.on, onZ: l.onZ };
  else out.push(l);
  return out;
}, []);
const vooAfterMidnightMin = (duty = {}, startMin, date = null) => {
  const fm = Math.round(duty.flight_minutes || 0);
  if (!fm || startMin == null) return 0;
  const all = joinUnknown((Array.isArray(duty.legs) && duty.legs.length) ? duty.legs.filter(Boolean) : []);
  const legs = all.length ? all.filter((l) => !l.dh)
    : (duty.block_off ? [{ off: duty.block_off, on: duty.block_on }] : []);
  if (!legs.length) return 0;
  const midRel = 1440 - startMin;   // a meia-noite, em minutos desde o início
  // Com a data e os fusos: os instantes da cadeia do serviço (data/zulu.js) — a meia-noite é a do relógio da escala (o da 1.ª
  // partida), contada desde o instante da apresentação; cada perna conta o que dela cai depois. Sem fusos, o relógio (abaixo).
  if (date && all.length) {
    const rep = `${String(Math.floor(startMin / 60)).padStart(2, '0')}:${String(startMin % 60).padStart(2, '0')}`;
    const repMs = chainReportMs(date, all, rep), ch = legsChainMs(date, all, rep);
    const op = all.map((l, i) => [l, ch[i]]).filter(([l]) => !l.dh);
    if (repMs != null && op.length && op.every(([, c]) => c && c.offMs != null && c.onMs != null)) {
      const midMs = repMs + midRel * 60000;
      let totC = 0, afterC = 0;
      for (const [, c] of op) { totC += c.onMs - c.offMs; afterC += Math.max(0, c.onMs - Math.max(c.offMs, midMs)); }
      return totC ? Math.min(fm, Math.round(fm * afterC / totC)) : 0;
    }
  }
  // Com as horas Zulu de todas as pernas, cada uma passa para o relógio da escala (o desvio da 1.ª partida): as horas locais de
  // cada aeroporto misturam fusos e, no longo curso, repartiam mal à volta da meia-noite (revisão do 8b, reparo 2).
  // O relógio da escala é o da 1.ª perna do SERVIÇO (com os posicionamentos), o mesmo do zuluTimingOf (revisão do 8b, E2).
  const l0 = all.length ? all[0] : legs[0];
  const allZ = legs.every((l) => l.offZ && l.onZ) && parseHhmm(l0.off) != null && parseHhmm(l0.offZ) != null;
  const shift = allZ ? parseHhmm(l0.off) - parseHhmm(l0.offZ) : 0;
  const clk = (z) => (((parseHhmm(z) + shift) % 1440) + 1440) % 1440;
  let tot = 0, after = 0;
  for (const l of legs) {
    const off = allZ ? clk(l.offZ) : parseHhmm(l.off), on = allZ ? clk(l.onZ) : parseHhmm(l.on);
    if (off == null || on == null) return 0;
    let a = off - startMin; while (a < 0) a += 1440;
    const dur = durationMin(off, on);
    tot += dur; after += Math.max(0, Math.min(dur, a + dur - midRel));
  }
  return tot ? Math.min(fm, Math.round(fm * after / tot)) : 0;
};

// Entrada do dayLog de um serviço SEM hora de report (ver dutyToFtlDay). null se não houver nada para contar.
const noReportEntry = (duty = {}, { postFlightMin = 0, date = null } = {}) => {
  const isFl = (duty.kind || 'flight') === 'flight';
  const vooMin = Math.round(duty.flight_minutes || 0);
  const off = parseHhmm(duty.block_off != null ? duty.block_off : (Array.isArray(duty.legs) && duty.legs.length ? duty.legs[0].off : null));
  const on = parseHhmm(duty.block_on);
  const so = parseHhmm(duty.signOff);
  const end = so != null ? so : on;
  const pf = (isFl && so == null) ? (postFlightMin || 0) : 0;
  // De calços a calços em tempo que passou (ORO.FTL.105(11)): cada hora está no relógio do seu aeroporto (v25, 2026-12-27; golden "fuso, sem
  // apresentação: …"). Sem as pernas, sem fusos ou com um fim que não é o delas fica o relógio, como antes.
  const legs = Array.isArray(duty.legs) ? duty.legs.filter(Boolean) : [], op = fdpLegsOf(legs), lN = legs[legs.length - 1];
  const real = isFl && date && off != null && on != null && op.length && parseHhmm(op[op.length - 1].on) === on ? serviceRealMin(date, legs, minToHhmm(off)) : null;
  const tail = so == null ? 0 : lN && lN.dh && parseHhmm(lN.on) === so ? (real && real.tailMin) : (on != null ? durationMin(on, so) : null);
  const span = real && real.fdpMin != null && tail != null ? real.fdpMin + tail : (off != null && end != null) ? durationMin(off, end) : (vooMin || 0);
  const servicoMin = Math.max(span, vooMin) + pf;
  if (!vooMin && !servicoMin) return null;
  // O serviço estimado é o MÍNIMO (a apresentação vem antes dos calços). O MÁXIMO possível: a apresentação no próprio dia, desde a
  // meia-noite (o serviço é do dia da apresentação; sem a hora dos calços, o dia todo) — os períodos do 210 dizem "incerto"
  // quando só o máximo passa o limite (bloco 4, "a lei é que manda").
  const servicoMaxMin = servicoMin + (off != null ? off : 1440);
  return {
    src: 'duty', engineVer: ENGINE_VERSION, servicoEst: true, servicoMaxMin,
    psv: { result: null, max: null, over: false, excess: null, latest: null, latestNextDay: false, extended: false, noReport: true, fdp: isFl, kind: duty.kind || null, ts: Date.now() },
    servicoMin, servico: servicoMin / 60, vooMin, voo: vooMin / 60, rest: {},
    servicoNextMin: afterMidnightMin(off, servicoMin) || undefined, vooNextMin: vooAfterMidnightMin(duty, off) || undefined,
  };
};

export const dutyToFtlDay = (duty = {}, { state = 'acc', inBase = true, base = null, postFlightMin = null, isPilot = false, date = null, cabinGapMin, splitAdminMin, duties = null, autoStandby } = {}) => {
  // Reserva (ORO.FTL.230): é DISPONIBILIDADE, não serviço — 0 h FTL até ser convertida num
  // serviço (que é então registado à parte). Nunca contribui para os acumulados de 28 d.
  if (duty.kind === 'reserve') return null;
  // Sem hora de report (o calendário nem sempre traz "RP"): o TEMPO DE VOO conta sempre (ORO.FTL.105(13) não depende
  // da apresentação) e o serviço conta, pelo menos, de calços a calços + pós-voo, marcado como ESTIMADO. Só o PSV
  // fica por calcular (auditoria A-161: o dia inteiro, voo incluído, saía dos 210).
  if (!duty.report_time) return noReportEntry(duty, { postFlightMin, date });
  if (!duty.block_on) return null;
  const d = ftlForDuty(duty, { state, inBase, base, postFlightMin, isPilot, date, cabinGapMin, splitAdminMin, duties, autoStandby });
  inBase = d.inBase;
  const sp = duty.special || {};
  if (d.fdp.actualFdpMin == null) return null;
  const toH = (m) => +(m / 60).toFixed(1);
  const fullServicoH = d.dutyPeriodMin != null ? toH(d.dutyPeriodMin) : 0;
  // Serviço para os acumulados de 28 d (ORO.FTL.210), em MINUTOS (soma-se uma vez → sem dupla-arredondamento):
  //  • DIA de standby próprio (kind standby_home): só 25% conta — CS FTL.1.225(b)(3) + GM1(c)
  //    (conta p/ 210, NÃO p/ repouso 235). Os outros tipos/voo contam 100%.
  //  • Standby ANTERIOR a este voo (`special.preStandby`, Fase 2 — "Buraco B"): a sua contribuição
  //    soma-se ao serviço — aeroporto 100%, casa 25% (CS FTL.1.225). A REDUÇÃO do PSV por esse mesmo
  //    standby já é aplicada no motor (Fase 1, `computeDuty`); aqui é só o lado dos cumulativos (210).
  const baseServicoMin = duty.kind === 'standby_home'
    ? computeStandby({ type: 'other', standbyH: (d.dutyPeriodMin || 0) / 60 }).dutyCountMin
    : (d.dutyPeriodMin || 0);
  const sp225 = duty.special && duty.special.preStandby;
  // (As entradas de assistência da ESCALA contam por si, cada uma no seu dia — `countedH` = as horas que já contaram até à
  // apresentação. Aqui fica só o que falta: do fim da assistência à apresentação, quando foi chamada. A conta é cumulativa
  // (ftl/standbySeries.js): o total arredonda-se uma vez, esteja a assistência numa entrada ou em várias.)
  const dcSb = (h) => computeStandby({ type: sp225.type, standbyH: Math.max(0, h || 0) }).dutyCountMin;
  let sbExtraMin = (sp225 && sp225.standbyH > 0) ? Math.max(0, dcSb(sp225.standbyH) - dcSb(sp225.countedH || 0)) : 0;
  // A declarada à mão que não bate com a da escala (`sbAlt`): se a certa é a declarada, ela substitui a da escala de hoje
  // (que o dia já somou: `asideMin`); se é a da escala, conta o que falta dela. O certo é o menor; o possível, o maior.
  let sbReadMaxMin = 0;
  const sbAlt = duty.special && duty.special.sbAlt;
  if (sbAlt && sbAlt.pre && sp225 && sp225.standbyH > 0) {
    const dcAlt = (h) => computeStandby({ type: sbAlt.pre.type, standbyH: Math.max(0, h || 0) }).dutyCountMin;
    const xD = Math.max(-(sbAlt.asideMin || 0), dcSb(sp225.standbyH) - dcAlt(sbAlt.pre.countedH || 0));
    const xR = Math.max(0, dcAlt(sbAlt.pre.standbyH) - dcAlt(sbAlt.pre.countedH || 0));
    sbExtraMin = Math.min(xD, xR); sbReadMaxMin = Math.max(xD, xR) - sbExtraMin;
  }
  // Em MINUTOS inteiros (auditoria A-148): a soma das janelas faz-se ao minuto; as horas ficam só para a vista.
  const servicoMin = Math.round(baseServicoMin + sbExtraMin);
  const vooMin = Math.round(duty.flight_minutes || 0);
  const place = inBase ? 'base' : 'away';
  const repMin = parseHhmm(duty.report_time), endMin = parseHhmm(duty.block_on);
  // Prolongamento PLANEADO (CS FTL.1.205(d)(1)): o PSV planeado excede o BÁSICO mas cabe
  // no ESTENDIDO, numa banda que permite extensão → conta p/ "máx 2 em 7 dias". Heurística:
  // da escala não se distingue planeado de discrição; marca-se quando CABE na extensão
  // (direção segura — antes avisar a mais). Acima do estendido = ilegal/discrição, não conta.
  // Discrição do comandante (ORO.FTL.205(f)) USADA neste serviço — declarada em `special`.
  // O excesso DENTRO da margem (+2h; +3h com repouso a bordo) é LEGAL (e reportável ao
  // operador); só ALÉM da margem é ilegal. Sem a marca, o teto planeado manda (como antes).
  // Com as pernas que não batem certo (`legTimes`, ftlForDuty) a margem conta-se sobre o máximo POSSÍVEL: declarar a discrição
  // não transforma um incerto em "excede" (3.ª passagem independente). `ltOver` = excede em todas as leituras.
  const lt = (d.fdp.unknowns || []).includes('legTimes');
  const disc205 = sp.discretion
    ? computeDiscretion({ maxFdpMin: (lt && d.fdp.maxHiMin != null) ? d.fdp.maxHiMin : d.fdp.maxFdpMin, actualFdpMin: d.fdp.actualFdpMin, restMin: d.rest.restMin, inFlightRest: !!sp.augmented })
    : null;
  const ltOver = lt ? (!!d.fdp.over && (!disc205 || !!disc205.over)) : null;
  // Standby de AEROPORTO com alojamento (ORO.FTL.225(e) cumprido): é STANDBY — conta 100%
  // como serviço p/ 210/235 (225(c)) mas NÃO é PSV, logo a tabela 205 não o julga. SEM
  // alojamento a lei trata-o como "duty at the airport" (225(d)): o PSV conta desde o
  // report → a tabela aplica-se (comportamento anterior, conservador e fiel).
  const sbAcc = duty.kind === 'standby_airport' && !!duty.accommodation;
  const fdpDuty = isFdpDuty(duty);
  const usedExtension = !!d.extUsed;   // prolongamento planeado (205(d)) — decidido no ftlForDuty
  // Não é PSV → sem teto, sem "PSV realizado", sem hora-limite de calços. O standby fora do aeroporto tem no máximo
  // 16 h (CS FTL.1.225(b)(1)) → `sbOver`.
  const notFdpPsv = {
    state: d.state, sectors: d.sectors, result: null, max: null, band: null, start: duty.report_time, end: duty.block_on,
    endNextDay: repMin != null && endMin != null && endMin < repMin, latest: null, latestNextDay: false,
    over: false, excess: null, extended: false, ts: Date.now(), fdp: false, kind: duty.kind || null,
    standby: sbAcc || undefined,
    sbOver: (duty.kind === 'standby_home' && (d.dutyPeriodMin || 0) > 960) || undefined,
  };
  return {
    src: 'duty', engineVer: ENGINE_VERSION,
    psv: !fdpDuty ? notFdpPsv : {
      state: d.state, sectors: d.sectors, result: d.fdp.actualFdpStr, max: sbAcc ? null : d.fdp.maxFdpStr,
      // "A lei é que manda": com um facto em falta, `max` é o GARANTIDO e `maxHi` o POSSÍVEL; entre os dois → incerto.
      maxHi: (sbAcc || d.fdp.exact) ? undefined : d.fdp.maxHiStr, exact: d.fdp.exact,
      // (com o máximo exato só há "incerto" quando as horas das pernas não batem certo — `legTimes`, ftlForDuty)
      uncertain: sbAcc ? undefined : lt ? (!ltOver || undefined) : d.fdp.exact ? undefined : ((disc205 ? !!disc205.uncertain : !!d.fdp.uncertain) || undefined),
      unknowns: (d.fdp.unknowns && d.fdp.unknowns.length) ? d.fdp.unknowns : undefined,
      band: d.fdp.band, start: duty.report_time, end: duty.block_on,
      endNextDay: repMin != null && endMin != null && endMin < repMin,
      // Hora-limite de calços (2026-11-03) — o Início mostra-a no dia do voo. Standby com alojamento não é PSV.
      latest: sbAcc ? null : d.latestOnBlockStr, latestNextDay: sbAcc ? false : d.latestOnBlockNextDay,
      over: sbAcc ? false : lt ? ltOver : (disc205 ? disc205.over : d.fdp.over),
      excess: sbAcc ? null : ((disc205 && disc205.used && !disc205.over) ? null : d.fdp.excessStr),
      extended: usedExtension, extRefused: d.extRefused || undefined, ts: Date.now(),
      // A assistência em casa que foi até à apresentação passou das 16 h (CS FTL.1.225(b)(1)) — só quando a chamada é certa
      // (com a dúvida, `stdbyOver` não se marca): o "Dentro dos limites?" diz "assistência acima de 16 h".
      sbOver: (d.fdp.stdbyOver && d.fdp.stdbyOverKind === 'maxStandby') || undefined,
      acclim: (d.acclim && d.acclim.letter !== 'in') ? (d.acclim.letter || 'unknown') : undefined,   // Quadro 1
      disc205f: disc205 ? { used: disc205.used, over: disc205.over, maxStr: disc205.maxStr, extStr: disc205.extStr } : undefined,
      standby: sbAcc || undefined,
    },
    servicoMin, servico: servicoMin / 60, sbReadMaxMin: sbReadMaxMin || undefined,
    vooMin, voo: vooMin / 60,
    // A parte depois da meia-noite (dia local seguinte, bloco 8b): o período de serviço desde a apresentação; no standby em
    // casa, a mesma proporção dos 25 %. O standby anterior fica no dia da apresentação.
    servicoNextMin: (d.dutyPeriodMin && repMin != null ? Math.round(afterMidnightMin(((repMin - (d.startEarlierMin || 0)) % 1440 + 1440) % 1440, d.dutyPeriodMin) * baseServicoMin / d.dutyPeriodMin) : 0) || undefined,
    vooNextMin: vooAfterMidnightMin(duty, repMin, date) || undefined,
    rest: { [place]: d.rest.restMin != null ? toH(d.rest.restMin) : 0, [`${place}Prev`]: fullServicoH, ts: Date.now() },
  };
};

// Repouso ENTRE dois períodos de serviço do mesmo dia (ORO.FTL.235 + CS FTL.1.220).
// Classifica o intervalo entre o FIM de `prev` (sign-off, ou block_on + débrief) e o REPORT
// de `next` — com volta à meia-noite. O mínimo de repouso é max(12h base / 10h fora, serviço
// anterior) — ORO.FTL.235(a)/(b). O intervalo é então:
//   • 'rest'       (≥ mínimo)      → 2 FDP SEPARADOS, com repouso a sério (são 2 serviços).
//   • 'split'      (≥3h e < mínimo)→ SPLIT DUTY: é 1 só FDP, o intervalo conta (CS FTL.1.220).
//   • 'continuous' (< 3h)          → demasiado perto: NÃO são 2 serviços (é o mesmo).
// Devolve { gapMin, requiredMin, kind, legal, place, prevDutyMin } — alimenta o diálogo de
// colisão (2 serviços vs split) e o aviso da folha do dia. Determinístico; null sem horas.
// Repouso mínimo DEPOIS de um serviço (ORO.FTL.235 + CS 235(b)(3)(ii) + CS 205(c)(6) + ORO.FTL.205(d)(1)) — a regra
// ÚNICA do "Tenho descanso?", do "Repouso até" do Início e do intervalo entre serviços do mesmo dia (auditoria
// A-144/A-160: mediam desde os calços, sem o pós-voo, e com 12 h fixas). O fim do serviço é o sign-off; sem ele,
// calços + pós-voo (só voo — um não-voo acaba no fim registado). Devolve null sem fim.
//   { endMin (relógio), dutyMin, inBase, floorMin, requiredMin (com prolongamento: +2 h, opção (i)),
//     requiredPostOnlyMin (+4 h, opção (ii)), extended, reason }
//
// AS HORAS VERDADEIRAS DE UM SERVIÇO COM PERNAS (v25, 2026-12-27; golden "fuso: …"; ver ftl/utils/placeClock.js). { z0, c1, realMin }, ou null
// sem o dia, sem as horas das pernas ou sem fusos (fica o relógio, como antes):
//   · `z0` e `c1` = os minutos a somar a uma hora da escala, lida no relógio do telemóvel, para ter a verdadeira: na apresentação (o relógio da
//     1.ª partida) e depois da última chegada (o de lá — também a de um posicionamento);
//   · `realMin` = o tempo que passou da apresentação ao fim do serviço (`endMin`, a hora do fim), o mesmo que o registo do dia conta. null se não
//     se sabe em que relógio está o fim (a hora dos calços não é a da última perna operada): aí `c1` = `z0`;
//   · um voo SEM HORA DE FIM: não se sabe quando chegou, mas sabe-se onde — `c1` = o relógio de lá (golden "fuso, sem hora de fim: …"), salvo se a
//     hora universal das outras pernas mostra que as horas estão todas no relógio do telemóvel. Quando ela não chega para o dizer (LIS-HEL em janeiro:
//     as 14:20 de Lisboa são as do telemóvel e as universais), `guess`: quem o diz é a partida seguinte (clockSteps); sem nada depois, `c1` = o dos dois
//     que dá o fim mais tarde — o teto maior (golden "sem hora de chegada: …");
//   · `sure0`/`sure1` = sabe-se o instante da apresentação / da chegada: não, na hora repetida da noite em que ela atrasa sem a universal ao lado.
export const dutyClock = (duty, { base = null, date = null, endMin = null } = {}) => {
  const legs = duty && Array.isArray(duty.legs) ? duty.legs.filter(Boolean) : [];
  if (!legs.length || !ISO_DAY_RE.test(String(date || ''))) return null;
  const z = zuluTimingOf(legs.length === duty.legs.length ? duty : { ...duty, legs }, base, date);
  if (z.reportMs == null) return null;
  const phone = (ms) => -new Date(ms).getTimezoneOffset();   // o desvio do relógio do telemóvel nesse instante
  // (A hora lida é a do telemóvel NESSE dia: perto da mudança o desvio dele no instante verdadeiro pode ser outro — Telavive muda 2 h antes de Lisboa.)
  const [Y, M, D] = date.split('-').map(Number), repMin = parseHhmm(duty.report_time);
  const z0 = Math.round((z.reportMs - +new Date(Y, M - 1, D, Math.floor(repMin / 60), repMin % 60)) / 60000), l0 = legs[0], lL = legs[legs.length - 1];
  const twice = (iso, h, ap) => airportUtcCands(iso, h, ap ? String(ap).trim().toUpperCase() : null).length > 1;
  const sure0 = !twice(date, duty.report_time, l0.dep) || !!l0.offZ || !twice(date, l0.off, l0.dep);
  const on = parseHhmm(lL.on), t = z.lastOnMs != null ? new Date(z.lastOnMs) : null;
  const gap = z.elapsedKnown ? clockGapOf(duty, base, date, z) : 0;
  // Sem o instante da chegada (faltam horas a meio — a Simulação deixa-as em branco — ou um aeroporto sem fuso conhecido), o relógio de lá sai do tempo
  // que passou: é o da partida menos o que o relógio não mostra (golden "horas do meio por saber: …"; dava-se 0, o do telemóvel).
  const tEnd = t ? +t : on != null && z.elapsedKnown ? z.reportMs + (durationMin(repMin, on) + gap) * 60000 : null;
  const c1 = t && on != null ? phone(+t) - nrm(on - (t.getUTCHours() * 60 + t.getUTCMinutes())) : tEnd != null ? phone(tEnd) - nrm(z.digitsOff - gap) : 0;
  if (!z.elapsedKnown) {
    if (duty.block_on != null || duty.signOff != null) return { z0, c1: z0, realMin: null, sure0 };
    if (t && on != null) return { z0, c1, realMin: null, sure0 };
    const offAt = (ap) => (ap ? airportOffsetMin(String(ap).trim().toUpperCase(), z.reportMs) : null), there = offAt(lL.arr);
    const other = (h, hz, ap) => { const a = parseHhmm(h), b = parseHhmm(hz), o = offAt(ap); return a != null && b != null && o != null && nrm(a - b) !== nrm(o); };
    const inPhone = legs.some((l) => other(l.off, l.offZ, l.dep) || other(l.on, l.onZ, l.arr));
    if (there == null || inPhone) return { z0, c1: z0, realMin: null, sure0 };
    // Os relógios em que as horas com a universal ao lado estão escritas: com um só, tanto é o do sítio como o do telemóvel quando leu a escala.
    const clocks = new Set(legs.flatMap((l) => [[l.off, l.offZ], [l.on, l.onZ]]).map(([h, hz]) => [parseHhmm(h), parseHhmm(hz)]).filter(([a, b]) => a != null && b != null).map(([a, b]) => nrm(a - b)));
    const local = phone(z.reportMs) - there;
    return clocks.size === 1 ? { z0, c1: Math.max(z0, local), realMin: null, sure0, guess: true } : { z0, c1: local, realMin: null, sure0 };
  }
  const realMin = endMin == null ? null : (((durationMin(repMin, endMin) + gap) % 1440) + 1440) % 1440 || 1440;
  const endIso = tEnd != null ? new Date(tEnd + (phone(tEnd) - c1) * 60000).toISOString().slice(0, 10) : null;   // o dia da chegada, no relógio dela
  return { z0, c1, realMin, sure0, sure1: !!lL.onZ || endIso == null || !twice(endIso, lL.on, lL.arr) };
};
export const restAfterDuty = (prev, { inBase = true, base = null, postFlightMin = 0, isPilot = false, date = null } = {}) => {
  if (!prev) return null;
  const repPrev = parseHhmm(prev.report_time);
  const onPrev = parseHhmm(prev.block_on), soPrev = parseHhmm(prev.signOff);
  const pfPrev = ((prev.kind || 'flight') === 'flight') ? (postFlightMin || 0) : 0;
  const endMin = soPrev != null ? soPrev : (onPrev != null ? (onPrev + pfPrev) % 1440 : null);
  if (endMin == null) return null;
  let dutyMin = repPrev != null ? endMin - repPrev : 0; while (dutyMin < 0) dutyMin += 1440;
  // A ASSISTÊNCIA EM CASA (ou no hotel) não é "serviço precedente" do repouso (2026-11-12): "Standby other than airport standby
  // counts (partly) as duty for the purpose of ORO.FTL.210 only" (GM1 CS FTL.1.225 (c)) — a seguir a ela o mínimo é o piso do
  // ORO.FTL.235 (12 h na base, 10 h fora; CS FTL.1.225(b)(4)). A do aeroporto conta toda (ORO.FTL.225(c)).
  const homeSb = (prev.kind || 'flight') === 'standby_home';
  if (homeSb) dutyMin = 0;
  // Com o dia, o período de serviço é tempo DECORRIDO (os instantes do relógio do dispositivo, como em data/today.js): só muda
  // nas duas noites da mudança de hora (a 25/10, 00:00 → 11:30 são 12:30 reais).
  if (!homeSb && repPrev != null && date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    const at = (min, add = 0) => { const x = new Date(`${date}T00:00:00`); x.setDate(x.getDate() + add); x.setHours(Math.floor(min / 60), min % 60, 0, 0); return +x; };
    const s0 = at(repPrev); let e0 = at(endMin); if (e0 <= s0) e0 = at(endMin, 1);
    const real = Math.round((e0 - s0) / 60000);
    if (Number.isFinite(real) && real > 0) dutyMin = real;
  }
  // … e, com as horas das pernas, o tempo que passou de verdade: o fim pode estar noutro relógio (ORO.FTL.105(11); `dutyClock`). GVA 08:00 →
  // LIS 19:45 são 12 h 45, e no relógio 11 h 45: "Sim, 12 h 15 de 12 h" onde a lei pede 12 h 45. Para leste pedia-se 1 h a mais.
  const clk = homeSb ? null : dutyClock(prev, { base, date, endMin });
  if (clk && clk.realMin != null) dutyMin = clk.realMin;
  const pr = repPrev != null ? ftlForDuty(prev, { inBase, base, postFlightMin, isPilot, date }) : null;
  const ib = pr ? pr.inBase : inBase;
  const aug = prev.special && prev.special.augmented;
  const r = computeRest({ prevDutyMin: dutyMin, inBase: ib, tzDiffH: pr ? pr.tzDiffH : 0, inflightRest: !!(aug && aug.restClass), extended: !!(pr && pr.extUsed) });
  // `legsDoubt`: as pernas deste serviço não formam um PSV (ftlForDuty) — o repouso a seguir depende da leitura (data/today.js).
  const legsDoubt = pr && pr.legsBroken ? { kind: pr.legsBroken, extMaybe: !!pr.extMaybe } : null;
  // O PSV deste serviço (realizado e máximo possível): para saber se cabia REDUZIDO depois de um repouso reduzido (CS 235(c)(4)).
  const psvMin = pr && pr.isFdp && pr.fdp ? pr.fdp.actualFdpMin : null;
  const psvMaxHiMin = pr && pr.isFdp && pr.fdp ? (pr.fdp.maxHiMin != null ? pr.fdp.maxHiMin : pr.fdp.maxFdpMin) : null;
  // … e o máximo com o prolongamento da CS FTL.1.205(b), se a hora e os setores o admitem (planeado ou não: não se sabe).
  let psvExtMaxMin = null;
  if (pr && pr.isFdp && repPrev != null && onPrev != null) {
    const x = pr.refEnds || { rep: repPrev, end: onPrev };
    const e = computeFdp({ state: 'acc', reportMin: x.rep, endMin: x.end, sectors: prev.sectors || 0, extended: true });
    if (e && !e.notAllowed && e.maxFdpMin != null) psvExtMaxMin = e.maxFdpMin;
  }
  return { endMin, dutyMin, inBase: ib, floorMin: r.floorMin, requiredMin: r.restMin, requiredPostOnlyMin: r.restPostOnlyMin, extended: r.extended, reason: r.reason, tzSignedH: pr ? pr.tzSignedH : 0, legsDoubt, psvMin, psvMaxHiMin, psvExtMaxMin, clk };
};

// `date` (o dia dos dois serviços): o tempo entre eles é tempo DECORRIDO — mede-se pelos instantes do relógio do dispositivo,
// como o repouso em data/today.js (restServices). Só muda nas duas noites da mudança de hora (2026-11-11, noite 10: no relógio,
// 00:50 → 13:00 são 12:10; a 29/03 são 11:10 reais). Sem o dia, o relógio, como antes.
// `prevExtraMin` (a linha do dia, dayFtlBlocks): o período de serviço de `prev` começou esses minutos antes dele, com um serviço por baixo —
// o "serviço precedente" do ORO.FTL.235 é o período inteiro.
export const restBetweenDuties = (prev, next, { inBase = true, postFlightMin = 0, date = null, prevExtraMin = 0 } = {}) => {
  if (!prev || !next) return null;
  const repNext = parseHhmm(next.report_time);
  const ra = restAfterDuty(prev, { inBase, postFlightMin, date });
  if (!ra || repNext == null) return null;
  const endPrev = ra.endMin, prevDutyMin = ra.dutyMin + prevExtraMin;
  const minRest = ra.requiredMin + Math.max(0, prevDutyMin - Math.max(ra.dutyMin, ra.floorMin));   // a regra única (restAfterDuty)
  // `next` APRESENTA-SE ANTES DE `prev` ACABAR (verificação de 2026-11-12): a chamada durante uma assistência que na escala ainda
  // não tinha acabado ("standby ceases when the crew member reports", CS FTL.1.225(b)(5)), ou dois serviços com as horas
  // sobrepostas. Não há tempo nenhum entre os dois — antes a conta dava a volta à meia-noite e saía um "repouso" de 23 h: a
  // assistência não se juntava ao voo, o máximo do PSV não se reduzia ((b)(7)) e o dia ficava "dentro".
  // Só com o dia (`date`: os dois serviços são desse dia, por ordem de apresentação). Sem ele vale a convenção de sempre: uma
  // apresentação com a hora antes do fim de `prev` é a do dia seguinte.
  // SÓ para uma ASSISTÊNCIA seguida de um VOO (revisão independente, 2026-11-12): com outro par qualquer os dois iam para um
  // "PSV" só — um dia de assistência e formação sobrepostas passava a exceder sem ter voo, e um voo encaixado noutro ficava
  // "dentro". (2026-12-26: dentro de um dia, dois serviços com as horas sobrepostas são da linha do dia — `lineOf`, em dayFtlBlocks.)
  const sbThenFlight = (prev.kind === 'standby_home' || prev.kind === 'standby_airport') && (next.kind || 'flight') === 'flight';
  if (sbThenFlight && date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    const repPrev0 = parseHhmm(prev.report_time);
    if (repPrev0 != null && repNext >= repPrev0) {
      const span = (((endPrev - repPrev0) % 1440) + 1440) % 1440;   // quanto dura `prev` (pode passar a meia-noite)
      if (span > 0 && repNext - repPrev0 < span) return { gapMin: 0, requiredMin: minRest, kind: 'continuous', legal: false, place: ra.inBase ? 'base' : 'away', prevDutyMin, overlap: true };
    }
  }
  let gapMin = repNext - endPrev; while (gapMin < 0) gapMin += 1440;          // next reporta depois do fim de prev
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    const at = (min, add = 0) => { const x = new Date(`${date}T00:00:00`); x.setDate(x.getDate() + add); x.setHours(Math.floor(min / 60), min % 60, 0, 0); return +x; };
    const repPrev = parseHhmm(prev.report_time);
    let endMs = at(endPrev); if (repPrev != null && endMs <= at(repPrev)) endMs = at(endPrev, 1);   // o fim passou a meia-noite
    let nextMs = at(repNext); if (nextMs < endMs) nextMs = at(repNext, 1);
    const real = Math.round((nextMs - endMs) / 60000);
    if (Number.isFinite(real) && real >= 0) gapMin = real;
  }
  const place = ra.inBase ? 'base' : 'away';
  // 'either' (2026-11-11, noite 8): 10 h ou mais, mas menos do que o repouso que se aplica ao caso (12 h na base, ou o serviço
  // anterior). "Intervalo" é INFERIOR a um período de repouso (ORO.FTL.105(6)) e 10 h já são um repouso possível (235(b); na
  // base com alojamento adequado, 235(a)(2); CS FTL.1.235(c)(1)): o texto admite as duas leituras — um intervalo de um PSV só
  // (repartido), ou um repouso entre dois PSV (curto, sem alojamento adequado). A app não escolhe. Antes: 'split'.
  let kind, legal;
  if (gapMin >= minRest) { kind = 'rest'; legal = true; }
  else if (gapMin >= SHORTEST_REST_MIN) { kind = 'either'; legal = null; }
  else if (gapMin >= 180) { kind = 'split'; legal = true; }                   // ≥3h → split duty (1 FDP)
  else { kind = 'continuous'; legal = false; }                               // <3h → não são 2 serviços
  return { gapMin, requiredMin: minRest, kind, legal, place, prevDutyMin };
};

// Um DIA pode ter N PERÍODOS DE SERVIÇO — a EASA conta por SERVIÇO, não por dia civil
// (ORO.FTL.210/245; dois FDP no mesmo dia são legais, com repouso entre eles). Funde os
// registos FTL de TODOS os serviços do dia:
//   • SERVIÇO e VOO  → SOMAM (ORO.FTL.210, acumulados de 28 d).
//   • PSV do dia      → o PIOR (ORO.FTL.205): se ALGUM serviço excede, o dia é ilegal.
//   • REPOUSO         → o do ÚLTIMO serviço (o que vale para a frente).
//   • `parts`         → o PSV de cada serviço, para o detalhe e o registo 245.
// `list` = [serviço1, serviço2, …] (cada um na forma da tabela `duties`). 1 serviço (ou 0/1
// não-nulo) → idêntico ao `dutyToFtlDay` (o caso normal não muda nada).
// Standby colado a um voo (auditoria A-167/A-234): o standby acaba na apresentação (CS FTL.1.225(b)(5)) e o PSV conta
// desde a apresentação do voo (225(a)(2)(i) e (b)(6)). O standby não entra no PSV: passa a `special.preStandby` do
// voo — reduz o máximo (casa > 6 h, com a janela 23:00–07:00 de fora; aeroporto > 4 h e o teto de 16 h) e soma ao 210
// (casa 25 %, aeroporto 100 %). Vale para o standby em casa e para o de aeroporto COM alojamento; o de aeroporto sem
// alojamento é "serviço no aeroporto" e o PSV conta desde a sua apresentação (ORO.FTL.225(d)) — fica no mesmo PSV.
// `foldEither` (2026-11-11, noite 10): quando entre o fim da assistência e a apresentação há 10 h ou mais, mas menos do que o
// repouso do caso ('either'), há duas leituras — a assistência só acaba na apresentação (CS FTL.1.225(b)(5): dobra-se no voo),
// ou houve um repouso mínimo no meio e esse tempo não conta como assistência (GM1 CS FTL.1.225(b)). `true` = a 1.ª leitura
// (a de sempre; o voo leva `preStandby.either`); `false` = a 2.ª (a assistência fica à parte, com `restAfter`).
// (2026-11-12.) A ASSISTÊNCIA ANTES DE UM VOO lê-se num só sítio — ftl/standbySeries.js: as entradas contíguas ou sobrepostas
// são uma série; a série que precede o voo; a relação (chamada certa · duas leituras · nada). Aqui só se aplica ao dia:
//   · o voo leva `special.preStandby` (`folded`): o tempo de assistência do início da série à apresentação — reduz o máximo
//     ((b)(7); no aeroporto (a)(2)) —, com `either` nas duas leituras ('call', ou true com 10 h ou mais entre os dois) e
//     `countedH` (as horas que as entradas da escala já contam para o 210);
//   · as entradas de assistência ligadas a um voo — e os pedaços de uma série que começou num dia anterior — ficam À PARTE
//     (`sbAside`): contam para o ORO.FTL.210 no seu dia (o seu pedaço, até à apresentação se a chamada é certa) e não entram
//     nos blocos de PSV. As do mesmo dia juntam-se numa entrada só;
//   · a declarada à mão no voo (Completar → "Assistência antes do voo") MANDA quando bate com a da escala (menos de 1 h de
//     diferença: o formulário é em horas inteiras). De outro tipo é OUTRA assistência: a da escala conta por si. Do mesmo tipo
//     e com outras horas, a app não sabe qual está certa → as duas leituras (`sbAlt`, 'standbyDeclared').
// `foldEither` (as duas leituras, ver dayFtlFromDuties): true = a chamada (a de sempre); false = sem chamada.
const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const SB_PSEUDO_DAY = '2001-01-01';   // sem o dia: um dia qualquer sem mudança de hora (decide o relógio, como antes)
const sbContextOf = (list, opts) => {
  const dated = ISO_DAY_RE.test(String((opts && opts.date) || ''));
  const iso = dated ? String(opts.date) : SB_PSEUDO_DAY;
  const today = (Array.isArray(list) ? list : [list]).filter(Boolean);
  const days = [];
  if (dated && opts.duties) {
    for (let k = 3; k >= -2; k--) {
      if (k === 0) { days.push({ iso, list: today }); continue; }
      const d = isoBack(iso, k), x = opts.duties[d];
      if (x && !x.deleted) days.push({ iso: d, list: [x, ...(Array.isArray(x.extra) ? x.extra : [])].filter(Boolean) });
    }
  } else days.push({ iso, list: today });
  const services = [];
  for (const d of days) for (const s of d.list) {
    if (s.kind === 'reserve') continue;
    const r = parseHhmm(s.report_time);
    if (r == null) continue;
    const x = daySpanOf(s, (opts && opts.postFlightMin) || 0);
    services.push({ s, iso: d.iso, startMs: sbAtMs(d.iso, r), endMs: x ? sbAtMs(d.iso, x.e % 1440, x.e >= 1440 ? 1 : 0) : null });
  }
  return { iso, dated, today, series: standbySeries(days), services, opts: opts || {}, memo: new Map() };
};
// A leitura da assistência antes de um voo `v` (um de `cx.services`): { rel, kind, pre } ou null.
const sbLinkOf = (cx, v) => {
  if (!v || (v.s.kind || 'flight') !== 'flight') return null;
  if (cx.memo.has(v.s)) return cx.memo.get(v.s);
  let out = null;
  const rel = standbyBefore(cx.series, cx.services, v.startMs, v.s, v.iso);
  if (rel) {
    const S = rel.series, entry = seriesEntry(S);
    // O repouso que se seguiria à assistência (ORO.FTL.235; CS FTL.1.225(a)(1) e (b)(4)), no sítio onde o tripulante está.
    const ra = restAfterDuty(entry, { inBase: gapInBaseOf(entry, { ...cx.opts, date: S.startIso }), postFlightMin: cx.opts.postFlightMin || 0, date: cx.dated ? S.startIso : null });
    const kind = ra ? standbyReading(rel, ra.requiredMin) : 'none';
    if (kind !== 'none') {
      out = { rel, kind, pre: {
        type: S.type, standbyH: rel.standbyMin / 60, startMin: rel.startMin, folded: true, countedH: rel.countedMin / 60,
        ...(S.startIso !== v.iso ? { carried: true } : {}), ...(kind === 'certain' ? {} : { either: kind === 'rest' ? true : 'call' }),
      } };
    }
  }
  cx.memo.set(v.s, out);
  return out;
};
// O plano do dia: { list (os serviços do dia, com as assistências juntas e os voos com a sua assistência), info (o 210 e o
// aviso das 16 h de cada entrada de assistência), special (o que cada voo ganhou), over16 }.
const sbDayPlan = (list, opts, foldEither = true) => {
  const cx = sbContextOf(list, opts);
  const swap = new Map(), info = new Map(), special = new Map(), asideOf = new Map();
  const tails = [];   // de uma assistência em casa que se conta até à apresentação, o troço depois do fim que a escala lhe dá (25 %)
  const spans = [];   // [início, fim] de cada assistência (em casa ou no aeroporto), até à apresentação se a chamada é certa
  let over16 = false;
  const dayMs = sbAtMs(cx.iso, 0), midMs = sbAtMs(cx.iso, 0, 1);
  for (const S of cx.series) {
    if (S.endMs == null) continue;
    const mine = S.members.filter((m) => m.iso === cx.iso);
    if (S.type === 'duty') {
      // Serviço no aeroporto (sem alojamento): é PSV desde a apresentação (ORO.FTL.225(d)). A série fica INTEIRA no dia em que
      // começa, como a entrada única (do início ao maior fim); os pedaços que o calendário pôs noutro dia saem desse dia.
      if (!mine.length || S.members.length === 1) continue;
      const { extra: _d, ...d0 } = mine[0].s;
      if (S.startIso === cx.iso) swap.set(mine[0].s, { ...d0, signOff: null, report_time: sbHhmm(S.startMs), block_on: sbHhmm(S.endMs) });
      for (const m of (S.startIso === cx.iso ? mine.slice(1) : mine)) swap.set(m.s, null);
      continue;
    }
    const links = cx.services.map((v) => ({ v, l: sbLinkOf(cx, v) })).filter((x) => x.l && x.l.rel.series === S);
    const certain = links.filter((x) => x.l.kind === 'certain');
    const cease = certain.length ? Math.min(...certain.map((x) => x.l.rel.reportMs)) : null;   // a assistência acabou na (primeira) apresentação
    const endMs = cease != null ? Math.min(cease, S.endMs) : S.endMs;
    spans.push([S.startMs, endMs]);
    const over = S.type === 'other' && Math.round((endMs - S.startMs) / 60000) > SB_MAX_OTHER_MIN;   // CS FTL.1.225(b)(1)
    // … marca o dia se a assistência o apanha, tenha ou não uma entrada nele (a mesma resposta com a série numa entrada ou em várias).
    if (over && S.startMs < midMs && endMs > dayMs) over16 = true;
    if (!mine.length) continue;
    const { extra: _x, ...b0 } = mine[0].s;
    const cont = S.startIso !== cx.iso;
    const aside = cont || links.length > 0;
    const fromMs = mine[0].segStartMs, toMs = mine[mine.length - 1].segEndMs;
    const count = standbyCountMin(S, fromMs, toMs, cease);
    // As horas que a entrada mostra: o seu pedaço (à parte), ou a série inteira (a entrada única).
    const span = (aside && toMs > fromMs) ? [fromMs, toMs] : aside ? [mine[0].startMs, mine[0].endMs] : [S.startMs, S.endMs];
    const same = mine.length === 1 && S.members.length === 1;
    const duty = (same && !aside) ? mine[0].s : { ...b0, ...(same ? {} : { signOff: null, report_time: sbHhmm(span[0]), block_on: sbHhmm(span[1]) }), ...(aside ? { sbAside: true } : {}) };
    info.set(duty, { count, next: standbyCountMin(S, Math.max(fromMs, midMs), toMs, cease), over, S, fromMs, toMs, cease, midMs });
    asideOf.set(S, aside ? count : 0);
    swap.set(mine[0].s, duty);
    for (const m of mine.slice(1)) swap.set(m.s, null);
  }
  for (const f of cx.today) {
    if ((f.kind || 'flight') !== 'flight') continue;
    const l = sbLinkOf(cx, cx.services.find((v) => v.s === f) || null);
    if (!l) continue;
    // A assistência em casa ligada a este voo passou das 16 h (até à apresentação, se a chamada é certa; senão a da escala).
    if (l.rel.type === 'other' && (l.kind === 'certain' ? l.rel.standbyMin : l.rel.rosteredMin) > SB_MAX_OTHER_MIN) over16 = true;
    const own = (f.special && f.special.preStandby && !f.special.preStandby.folded) ? f.special.preStandby : null;
    // (`sbRoster` = a assistência da ESCALA que precede o voo, para o ecrã dizer de onde vem a redução — não entra nas contas.)
    if (!own) {
      if (l.kind === 'certain' || foldEither) {
        special.set(f, { preStandby: l.pre, sbRoster: l.pre });
        const { series: S, type, countedMin, standbyMin, reportMs } = l.rel;
        if (type === 'other' && standbyMin > countedMin) tails.push({ S: { type, startMs: S.startMs, endMs: reportMs }, fromMs: S.startMs + countedMin * 60000, toMs: reportMs, cease: null, maybe: true });
      }
      continue;
    }
    if (own.type !== l.pre.type || !(own.standbyH > 0)) continue;   // é OUTRA assistência: a da escala conta por si
    const { either: _e, ...sure } = l.pre;   // quem declara diz que foi chamada
    if (Math.abs(Math.round(own.standbyH * 60) - l.rel.standbyMin) < 60) special.set(f, { preStandby: { ...own, countedH: Math.min(own.standbyH, sure.countedH) }, sbRoster: sure });
    else special.set(f, { sbAlt: { pre: sure, asideMin: asideOf.get(l.rel.series) || 0 }, sbRoster: sure });
  }
  const out = [];
  for (const d of cx.today) {
    const x = swap.has(d) ? swap.get(d) : d;
    if (!x) continue;
    out.push(special.has(d) ? { ...x, special: { ...(x.special || {}), ...special.get(d) } } : x);
  }
  return { list: out, info, special, over16, spans, tails };
};
// … e para quem calcula um voo SOZINHO (ftlForDuty com a escala em `ctx.duties`): o que o plano do dia dá a esse voo. O voo tem
// de estar na escala desse dia tal como veio (a mesma apresentação e o mesmo fim); senão não se sabe que assistência é a dele.
const sbPlanForDuty = (duty, ctx) => {
  const duties = ctx && ctx.duties, date = String((ctx && ctx.date) || '');
  if (!duties || !ISO_DAY_RE.test(date) || !duty || (duty.kind || 'flight') !== 'flight') return null;
  const day = duties[date];
  if (!day || day.deleted) return null;
  // (Os mesmos serviços que o registo do dia conta: um escritório ou uma formação inteiros dentro de outro serviço não são a chamada da
  // assistência. Última revisão, 2026-12-27; golden `servicelimits`: a folha do voo dizia "dentro" com o dia acima do limite.)
  const list = withoutInside([day, ...(Array.isArray(day.extra) ? day.extra : [])].filter(Boolean), ctx);
  const me = list.find((x) => (x.kind || 'flight') === 'flight' && x.report_time === duty.report_time && (x.block_on || null) === (duty.block_on || null));
  if (!me) return null;
  return sbDayPlan(list, ctx, true).special.get(me) || null;
};

// AS DUAS LEITURAS de uma assistência seguida de um voo com 10 h ou mais entre os dois (ver sbDayPlan). As contas do
// dia (serviço, voo, repouso) são as da leitura de sempre — a assistência até à apresentação, o máximo, nunca a menos. O
// VEREDICTO do PSV: "excede" só se excede nas duas leituras; "dentro" só se está dentro nas duas; senão incerto, com o que
// falta (`standbyRest`: se houve um repouso mínimo antes da apresentação).
export const dayFtlFromDuties = (list = [], opts = {}) => {
  const a = settleDay(dayFtlCore(list, opts, true), opts);
  if (!a || !a.sbEither) return a;
  const { sbEither: _s, ...resA } = a;
  const b0 = settleDay(dayFtlCore(list, opts, false), opts);
  if (!b0) return resA;
  const st = (r) => (r.psv.over ? 2 : r.psv.uncertain ? 1 : 0);
  // O SERVIÇO do dia (ORO.FTL.210) nas duas leituras: a assistência conta até à apresentação, ou só o que durou (CS
  // FTL.1.225(b)(3): 25 % em casa; no aeroporto, tudo). O certo é o menor; o possível, o maior.
  const maxOf = (r) => (typeof r.servicoMaxMin === 'number' ? r.servicoMaxMin : entryMin(r, 'servico'));
  const sLo = Math.min(entryMin(resA, 'servico'), entryMin(b0, 'servico')), sHi = Math.max(maxOf(resA), maxOf(b0));
  const lower = entryMin(b0, 'servico') <= entryMin(resA, 'servico') ? b0 : resA;
  const range = sHi > sLo ? { servicoMin: sLo, servico: sLo / 60, servicoNextMin: lower.servicoNextMin, servicoMaxMin: sHi, servicoMaxReadings: true } : {};
  if (st(resA) === st(b0) && st(resA) !== 1) return { ...resA, ...range };
  const named = (resA.psv.unknowns || []).some((u) => u === 'standbyCall' || u === 'standbyRest');   // o motor já disse qual das duas dúvidas é
  const psv = { ...resA.psv, over: false, excess: null, uncertain: true, unknowns: Array.from(new Set([...(resA.psv.unknowns || []), ...(named ? [] : [a.sbEither === 'call' ? 'standbyCall' : 'standbyRest'])])) };
  const folded = (m) => !!(m && m.special && m.special.preStandby && m.special.preStandby.either);
  return { ...resA, ...range, psv, ...(resA.blocks ? { blocks: resA.blocks.map((bl) => (bl.members.some(folded) ? { ...bl, psv } : bl)) } : {}) };
};
// AS HORAS DE UM SERVIÇO NA LINHA DO DIA, em minutos desde a meia-noite do dia dele (passam das 1440 depois da meia-noite): `s` = a
// apresentação, `e` = o fim com o pós-voo (o do restAfterDuty), `on` = os calços finais. null sem apresentação ou sem fim.
const daySpanOf = (d, pf = 0) => {
  const s = parseHhmm(d.report_time), on = parseHhmm(d.block_on), so = parseHhmm(d.signOff);
  const end = so != null ? so : (on != null ? on + ((d.kind || 'flight') === 'flight' ? pf : 0) : null);
  if (s == null || end == null) return null;
  const from = (m) => s + (((m - s) % 1440) + 1440) % 1440;
  return { s, e: from(end), on: from(on != null ? on : end) };
};
// O QUE O RELÓGIO NÃO MOSTRA DE UM SERVIÇO COM PERNAS (min): o tempo que passou da apresentação à última chegada, menos o que dizem as horas
// escritas, cada uma no fuso do seu aeroporto (ORO.FTL.105(11), (12)). MAD 06:00 → OPO 17:45 são 12 h 45: 60. Até ao fim da ÚLTIMA perna (o
// posicionamento depois do último setor também muda o relógio do serviço seguinte). 0 sem pernas ou sem fusos.
const clockGapOf = (d, base, date, timing = null) => {   // `timing`: o zuluTimingOf já feito por quem pergunta
  const z = (timing || zuluTimingOf(d, base, date)).elapsedAdjMin || 0;
  const legs = (Array.isArray(d.legs) ? d.legs : []).filter(Boolean), op = fdpLegsOf(legs);
  if (!date || !legs.length || op.length === legs.length) return z;
  const { tailMin } = serviceRealMin(date, legs, d.report_time), a = parseHhmm(op[op.length - 1].on), b = parseHhmm(legs[legs.length - 1].on);
  return tailMin == null || a == null || b == null ? z : z + tailMin - durationMin(a, b);
};
// OS INTERVALOS EM TERRA DE 3 H OU MAIS ENTRE DUAS PERNAS DE UM VOO (CS FTL.1.220), em minutos desde a meia-noite do dia dele: [{ a, b, on }].
// Nenhum se as pernas não formam um PSV (legsBrokenKind) — os mesmos do splitFromLegs.
const legBreaksOf = (d, date = null) => {
  const s = parseHhmm(d && d.report_time);
  if (s == null || (d.kind || 'flight') !== 'flight' || !Array.isArray(d.legs) || legsBrokenKind(d.legs, { date, report: d.report_time })) return [];
  const lg = fdpLegsOf(d.legs), out = [], mod = (x) => ((x % 1440) + 1440) % 1440;
  for (let i = 0; i < lg.length - 1; i++) {
    const on = parseHhmm(lg[i].on), off = parseHhmm(lg[i + 1].off);
    if (on == null || off == null || mod(off - on) < 180) continue;
    const a = s + mod(on - s);
    out.push({ a, b: a + mod(off - on), on: lg[i].on });
  }
  return out;
};
// Até quando vai cada serviço: o seu fim — salvo a assistência NO AEROPORTO com um voo atribuído durante ela, que acaba quando ele se
// apresenta (CS FTL.1.225(a)(2); EASA, FAQ 47630). As entradas de assistência no aeroporto contíguas ou sobrepostas são UMA série
// (ftl/standbySeries.js): o voo chamado numa entrada acaba-as todas (golden "aeroporto: … partida em três entradas"; a prova
// `uma-entrada.js`). `s0` = o início da série.
const dayTills = (arr, sp) => arr.map((d, k) => {
  if (!sp[k]) return null;
  let c = sp[k].e;
  if (d.kind !== 'standby_airport') return c;
  let s0 = sp[k].s;
  for (let moved = true; moved;) { moved = false; arr.forEach((x, j) => { if (x.kind === 'standby_airport' && sp[j] && sp[j].s < s0 && sp[j].e >= s0) { s0 = sp[j].s; moved = true; } }); }
  arr.forEach((f, m) => { if (m !== k && sp[m] && (f.kind || 'flight') === 'flight' && sp[m].s >= s0 && sp[m].s < c) c = sp[m].s; });
  return c;
});
// UM SERVIÇO EM TERRA INTEIRO DENTRO DE OUTRO SERVIÇO DO DIA (v23, 2026-12-26, revisão independente; golden "dentro: o motor do dia…").
// O período de serviço só acaba quando o tripulante fica "free of all duties, including post-flight duty" (ORO.FTL.105(11)): um
// escritório, uma formação ou uma assistência sem rota que começa e acaba DENTRO de outro serviço não o encurta nem o divide, e as horas
// dele já estão nas do serviço que o contém (ORO.FTL.210) — o dia dá o mesmo que sem ele. Antes o intervalo até ao serviço seguinte
// contava do fim do escritório: um voo das 05:45 às 14:15 com um escritório das 09:45 às 13:30 e um voo às 23:45 davam "10 h 15, um
// repouso" onde houve 9 h 30. A regra do repouso (data/today.js, buildLine), só para o ESCRITÓRIO e a FORMAÇÃO: as assistências do dia
// são do plano de ftl/standbySeries.js (`sbDayPlan`) — uma entrada delas pode ser um pedaço de uma série que começou na véspera, e o
// voo que parece contê-la começou DURANTE a série (golden "grelha: … a assistência em várias entradas"). Não dentro de uma assistência
// em casa (a apresentação acaba-a, CS FTL.1.225(b)(5)); com as mesmas horas fica o 1.º.
// (2.ª revisão independente, A1; golden "aeroporto: o motor do dia…".) Dentro de uma assistência NO AEROPORTO só até ao voo atribuído
// durante ela (`dayTills`): a assistência acaba quando esse voo se apresenta (CS FTL.1.225(a)(2); EASA, FAQ 47630), e o que vem depois já
// não está "dentro" dela. Uma formação depois do voo chamado saía das contas, e o dia ficava com horas de serviço a menos (ORO.FTL.210).
// (3.ª revisão independente, 2026-12-27; golden "dia: escritório das 08:00 às 08:00…" e "repartido: …".) Um serviço que começa e acaba à mesma
// hora não dura nada (era lido como de 24 h, e "continha" os outros todos). E o que cai no intervalo em terra (3 h ou mais) entre duas pernas
// de um voo FICA nas contas: o intervalo do repartido é tempo "free of all tasks" (ORO.FTL.105(6)), e com uma formação a meio já não o é —
// é o `blockEntry` que o desconta.
const withoutInside = (list, opts) => {
  const arr = (Array.isArray(list) ? list : [list]).filter(Boolean);
  if (arr.length < 2) return list;
  const pf = opts.postFlightMin || 0;
  const span = (d) => {
    const x = d.kind === 'reserve' ? null : daySpanOf(d, pf);
    return x && x.e === x.s && standbyTypeOf(d) != null ? { ...x, e: x.s + 1440 } : x;   // a assistência das 08:00 às 08:00 é de 24 h (standbySeries)
  };
  const ground = (d) => (d.kind === 'office' || d.kind === 'training') && !lastAirportOf(d);
  const sp = arr.map(span), till = dayTills(arr, sp);
  const inBreak = (x, v) => legBreaksOf(x, opts.date || null).some(({ a, b }) => v.s < b && v.e > a);
  const gone = new Set();
  arr.forEach((v, i) => {
    if (!sp[i] || !ground(v)) return;
    const held = arr.some((x, k) => { if (k === i || !sp[k] || (x.kind || 'flight') === 'standby_home' || inBreak(x, sp[i])) return false; const e = till[k];
      return sp[k].s <= sp[i].s && sp[i].e <= e && (sp[k].s < sp[i].s || sp[i].e < e || !ground(x) || k < i); });
    if (held) gone.add(i);
  });
  return gone.size ? arr.filter((_, i) => !gone.has(i)) : list;
};
const dayFtlCore = (list0 = [], opts = {}, foldEither = true) => {
  const list = withoutInside(list0, opts);
  // A assistência de antes de cada voo e as entradas de assistência do dia: o plano de ftl/standbySeries.js (sbDayPlan).
  const plan = sbDayPlan(Array.isArray(list) ? list : [list], opts, foldEither);
  opts = { ...opts, autoStandby: false };   // … já está tratada aqui (não outra vez no ftlForDuty)
  const res = dayFtlBlocks(plan, opts, foldEither);
  // UM SERVIÇO COM APRESENTAÇÃO E SEM HORA DE FIM ANTES DE UM VOO DO MESMO DIA (5.ª passagem; já era assim): sem o fim ele não
  // tem registo e saía das contas — mas o PSV pode ter começado nele (ORO.FTL.105(12); no aeroporto, ORO.FTL.225(d)) ou, se é
  // uma assistência, reduzir o máximo (CS FTL.1.225). Falta um facto: o PSV que está "dentro" fica incerto, com o que falta.
  let out = res;
  if (out && out.psv && out.psv.result != null && !out.psv.over) {
    const rep = (d) => parseHhmm(d.report_time);
    const open = plan.list.filter((d) => d && d.kind !== 'reserve' && rep(d) != null && parseHhmm(d.signOff != null ? d.signOff : d.block_on) == null);
    const flown = plan.list.filter((d) => d && (d.kind || 'flight') === 'flight' && rep(d) != null && d.block_on);
    if (open.some((o) => flown.some((f) => rep(f) > rep(o)))) out = { ...out, psv: { ...out.psv, uncertain: true, unknowns: Array.from(new Set([...(out.psv.unknowns || []), 'noEndBefore'])) } };
  }
  // Uma assistência em casa de mais de 16 h (CS FTL.1.225(b)(1)) marca o dia, tenha ou não um voo a seguir.
  return (out && plan.over16 && out.psv && !out.psv.sbOver) ? { ...out, psv: { ...out.psv, sbOver: true } } : out;
};
const dayFtlBlocks = (plan, opts, foldEither) => {
  const sbTag = (entry, arr0) => { const t = (foldEither && entry) ? arr0.map((d) => d && d.special && d.special.preStandby && d.special.preStandby.either).find(Boolean) : null; return t ? { ...entry, sbEither: t } : entry; };
  const arr = plan.list;
  // O registo de cada serviço; o de uma entrada de assistência leva o 210 do SEU pedaço da série (cumulativo) e o aviso das 16 h.
  const entryOf = (d) => {
    const e = dutyToFtlDay(d, opts), i = plan.info.get(d);
    if (!e || !i) return e;
    return { ...e, servicoMin: i.count, servico: i.count / 60, servicoNextMin: i.next || undefined, psv: (!!e.psv.sbOver === i.over) ? e.psv : { ...e.psv, sbOver: i.over || undefined } };
  };
  // Mantém a duty CRUA ao lado do registo FTL (precisa-se das horas p/ o repouso entre serviços).
  const all = arr.map((d) => ({ duty: d, entry: entryOf(d) })).filter((p) => p.entry);
  if (!all.length) return null;
  // `opts.withBlocks` (Simulação, auditoria A-248): junta os blocos de PSV do dia, cada um com os seus serviços, para o herói
  // mostrar o PSV do bloco do serviço simulado — o mesmo cálculo do veredicto. Não vai para o dayLog (fica fora por omissão).
  // (`_sum` = as horas que o dia conta, para a soma dos períodos — `settleDay`, que o tira. `ivs`: as dos blocos; sem elas, as de cada serviço.)
  // `ivMax`: as do serviço POSSÍVEL (`servicoMaxMin`) — as da leitura que dá mais, quando há duas (ver `blockEntryBoth`), e um voo sem apresentação
  // desde as 00:00, como o conta o noReportEntry.
  const withB = (entry, blks, ivs = null, ivMax = null) => {
    const own = [...(ivs || paired.flatMap(ivOf)), ...declared.iv], most = noRep.flatMap((p) => (p.duty.report_time ? ivOf(p) : [{ a: msAt(0), b: msAt(0) + p.entry.servicoMaxMin * 60000, f: isFdpDuty(p.duty) }]));
    return sbTag({ ...entry, ...(opts.withBlocks ? { blocks: blks } : {}), _sum: { dayMs: msAt(0), midMs: msAt(1440), home: [...homes, ...declared.home, ...(plan.tails || [])], iv: [...own, ...noRep.flatMap(ivOf)], ivMax: [...(ivMax ? [...ivMax, ...declared.iv] : own), ...most] } }, arr);
  };
  const blk1 = (p) => [{ psv: p.entry.psv, members: [p.duty] }];
  // Serviços SEM report (A-161): somam ao 210 (voo sempre; serviço estimado), mas não entram nos blocos de PSV nem no
  // repouso — não se sabe quando começaram.
  // … e, na leitura "sem chamada" / "houve um repouso" de uma assistência (`restAfter`), também ela: conta para o 210 mas não
  // entra nos blocos — os serviços à volta continuam a medir-se um contra o outro (revisão independente: a assistência entre
  // dois voos com 8 h 30 partia o dia em dois e o PSV de 18 h deixava de exceder).
  const aside = (p) => !p.duty.report_time || !!p.duty.sbAside;
  const noRep = all.filter(aside);
  const paired = all.filter((p) => !aside(p));
  const pfMin = opts.postFlightMin || 0, dIso = ISO_DAY_RE.test(String(opts.date || '')) ? String(opts.date) : SB_PSEUDO_DAY;
  const msAt = (m) => sbAtMs(dIso, m % 1440, m >= 1440 ? 1 : 0);
  // As horas de um serviço em instantes, [{ a, b, est, f }] (`f`: é um PSV): a assistência no aeroporto com alojamento, o pedaço da série que é deste dia, até à
  // apresentação de uma chamada certa; um voo sem apresentação, dos calços (`est`); a assistência em casa não entra (vai em `homes`: conta 25 %).
  const homes = all.filter((p) => standbyTypeOf(p.duty) === 'other').map((p) => plan.info.get(p.duty)).filter(Boolean);
  // `wall`: o que falta às horas escritas (de `s` a `e`, em minutos do dia) de um serviço que passa a mudança da hora, para serem o tempo que passou — { min, next
  // (depois da meia-noite) }. Só para quem o motor conta pelo relógio, por não ter pernas. (Um pós-voo que cai na hora que não existe, em março, já está certo.)
  const byLegs = (p) => Array.isArray(p.duty.legs) && p.duty.legs.length > 0 && (!p.duty.report_time || (dutyClock(p.duty, { base: opts.base, date: opts.date, endMin: 0 }) || {}).realMin != null);
  const turns = (s, e) => tzMin(msAt(s)) !== tzMin(msAt(e));
  const wallOf = (s, e) => ({ min: minsOf(msAt(s), msAt(e)) - (e - s), next: e > 1440 ? minsOf(Math.max(msAt(s), msAt(1440)), msAt(e)) - (e - Math.max(s, 1440)) : 0 });
  const ivOf = (p) => {
    const d = p.duty, t = standbyTypeOf(d), i = plan.info.get(d);
    if (t === 'other') return [];
    if (t === 'airport' && i) { const b = i.cease != null ? Math.min(i.cease, i.toMs) : i.toMs; return b > i.fromMs ? [{ a: i.fromMs, b, sb: true }] : []; }
    const off = d.report_time ? d.report_time : (d.block_off != null ? d.block_off : (Array.isArray(d.legs) && d.legs.length && d.legs[0] ? d.legs[0].off : null));
    const x = off ? daySpanOf({ ...d, report_time: off }, pfMin) : null;
    if (!x || x.e <= x.s) return [];   // (um evento sem duração não ocupa tempo)
    const a = msAt(x.s), b = msAt(x.e);
    return [{ a, b, est: !d.report_time, f: isFdpDuty(d), wall: turns(x.s, x.e) && !byLegs(p) ? wallOf(x.s, x.e) : null }];
  };
  // A assistência que o tripulante DECLARA antes de um voo (Simulação) e que não está na escala: no aeroporto é serviço (ORO.FTL.225(c)); em casa conta
  // 25 %. O motor soma-a ao voo (dutyToFtlDay); aqui ficam as horas dela, até à apresentação. (`countedH`: o que a escala já contou.)
  const declared = { iv: [], home: [] };
  { const own = all.filter((p) => { const x = p.duty.special && p.duty.special.preStandby; return x && !x.folded && x.standbyH > 0 && p.duty.report_time && (p.duty.kind || 'flight') === 'flight'; });
    if (own.length === 1) {
      const { type, standbyH, countedH = 0 } = own[0].duty.special.preStandby, toMs = msAt(parseHhmm(own[0].duty.report_time)), startMs = toMs - Math.round(standbyH * 60) * 60000, fromMs = startMs + Math.round(countedH * 60) * 60000;
      if (type === 'airport' && toMs > fromMs) declared.iv.push({ a: fromMs, b: toMs, f: false });
      else if (type === 'other') declared.home.push({ S: { type, startMs, endMs: toMs }, fromMs, toMs, cease: null });
    } }
  const estN = noRep.filter((p) => !p.duty.report_time).length;   // os ESTIMADOS (sem apresentação); a assistência à parte é exata
  const extraMin = (key) => noRep.reduce((s, p) => s + entryMin(p.entry, key), 0);
  // O que os serviços sem report podem acrescentar no máximo (ver noReportEntry): soma-se ao mínimo do dia.
  const estMax = noRep.reduce((s, p) => s + ((typeof p.entry.servicoMaxMin === 'number' ? p.entry.servicoMaxMin : entryMin(p.entry, 'servico')) - entryMin(p.entry, 'servico')), 0);
  // `readMax` (definido mais abaixo, quando há blocos): o que as DUAS LEITURAS de um 'either' podem acrescentar ao serviço do dia.
  // … e as duas leituras de uma assistência declarada à mão que não bate com a da escala (`sbReadMaxMin`, dutyToFtlDay).
  const declMax = (es) => es.reduce((s, e) => s + ((e && e.sbReadMaxMin) || 0), 0);
  let readMax = declMax(paired.map((p) => p.entry));
  const withMax = (entry) => ((estN || readMax) ? { ...entry, servicoMaxMin: entryMin(entry, 'servico') + estMax + readMax, ...(readMax ? { servicoMaxReadings: true } : {}) } : entry);
  // A parte depois da meia-noite de vários serviços somados (bloco 8b).
  const nextOf = (list) => { const sv = list.reduce((s, e) => s + nextMin(e, 'servico'), 0), vo = list.reduce((s, e) => s + nextMin(e, 'voo'), 0); return { servicoNextMin: sv || undefined, vooNextMin: vo || undefined }; };
  if (!paired.length) {
    if (noRep.length === 1) return withB(noRep[0].entry, []);
    const sMin = extraMin('servico'), vMin = extraMin('voo');
    return withB(withMax({ ...noRep[0].entry, servicoMin: sMin, servico: sMin / 60, vooMin: vMin, voo: vMin / 60, ...nextOf(noRep.map((p) => p.entry)), parts: noRep.map((p) => p.entry.psv) }), []);
  }
  // Ordena cronologicamente pelo report → os serviços do dia ficam por ordem (1.º, 2.º, …).
  // A ORDEM NA ESCALA (v24, 2026-12-26; golden "ordem: o motor do dia…"): com a mesma apresentação, a ASSISTÊNCIA fica primeiro — o
  // outro serviço é o que se apresenta "durante" ela (CS FTL.1.225(a)(2) e (b)(5)), como na regra do repouso (data/today.js, buildLine).
  // Antes ficava a ordem em que vinham escritos: assistência no aeroporto das 06:00 às 14:00 e voo com a mesma apresentação até às
  // 10:30 davam 4 h 30 de serviço com a assistência escrita primeiro e 12 h 30 com o voo primeiro.
  // … e, entre os outros (e entre assistências), primeiro o que acaba MAIS CEDO: o bloco de PSV vai da 1.ª apresentação ao fim do
  // ÚLTIMO serviço da lista, e o último tem de ser o que acaba mais tarde (um escritório que começa com o voo e acaba depois dele
  // continua o período; escrito antes do voo, o dia ficava sem PSV). Com o mesmo fim: o voo, o posicionamento, o serviço em terra.
  const tieSb = (d) => (d.kind === 'standby_home' || d.kind === 'standby_airport' ? 0 : 1);
  const tieRank = (d) => ((d.kind || 'flight') === 'flight' ? 0 : d.kind === 'positioning' ? 1 : 2);
  // … e, com tudo isso igual, pela rota, pelos calços e pelo resto — nunca pela posição em que vêm escritos (2.ª revisão independente).
  const tieEnd = (d) => { const x = daySpanOf(d, pfMin); return x ? x.e : Infinity; };
  paired.sort((a, b) => ((parseHhmm(a.duty.report_time) ?? 0) - (parseHhmm(b.duty.report_time) ?? 0)) || (tieSb(a.duty) - tieSb(b.duty))
    || cmpTie(tieEnd(a.duty), tieEnd(b.duty)) || (tieRank(a.duty) - tieRank(b.duty)) || cmpTie(svcTieKey(a.duty), svcTieKey(b.duty)));
  const entries = paired.map((p) => p.entry);
  if (entries.length === 1 && !noRep.length) return withB(withMax(entries[0]), blk1(paired[0]));
  if (entries.length === 1) {
    const sMin = entryMin(entries[0], 'servico') + extraMin('servico'), vMin = entryMin(entries[0], 'voo') + extraMin('voo');
    return withB(withMax({ ...entries[0], servicoMin: sMin, servico: sMin / 60, vooMin: vMin, voo: vMin / 60, servicoEst: estN ? true : entries[0].servicoEst, ...nextOf([entries[0], ...noRep.map((p) => p.entry)]), parts: [...entries, ...noRep.map((p) => p.entry)].map((e) => e.psv) }), blk1(paired[0]));
  }
  const r1 = (n) => +(Number(n) || 0).toFixed(1);
  // Base vs fora do INTERVALO = onde o serviço ANTERIOR acabou (é aí que repousas). Local fiável
  // (ORO.FTL.235: 12h base / 10h fora); desconhecido → default conservador (na base).
  const gapInBase = (prev) => gapInBaseOf(prev, opts);
  // Intervalo ENTRE serviços consecutivos (235 + 220): classifica cada par. `gaps` é indexado
  // (gaps[i] = intervalo entre paired[i] e paired[i+1]) para o agrupamento em blocos; `between`
  // (sem nulos) é o que a UI consome.
  const gapOpts = (prev) => ({ inBase: gapInBase(prev), postFlightMin: opts.postFlightMin || 0, date: opts.date || null });
  // A LINHA DO DIA (v24, 2026-12-26, 2.ª revisão independente da ordem na escala; golden "linha: …"). O período de serviço só acaba quando o
  // tripulante fica "free of all duties, including post-flight duty" (ORO.FTL.105(11)): cada serviço mede-se contra o que ACABA MAIS TARDE
  // até aí, e não contra o vizinho. Se se apresenta com esse ainda a decorrer não houve um minuto livre: é o mesmo período. Antes comparava-se
  // com o vizinho, e lia-se uma apresentação antes do fim dele como a do dia seguinte ("23 h de repouso"): um posicionamento a meio de um
  // escritório partia o dia em dois, e saía "10 h 45, dentro" onde são 14 h 45. Em minutos desde a meia-noite do dia, sem dar a volta às 24 h.
  // Numa escala sem serviços por cima uns dos outros o que acaba mais tarde é sempre o vizinho, e nada muda.
  //   sp = as horas de cada serviço · till = até onde vai · gaps[i] = o intervalo antes do serviço i + 1 · prev[i] = contra qual se mediu ·
  //   cov = o que acaba mais tarde de todos.
  // (3.ª revisão independente, 2026-12-27; golden "dia: …".) O SÍTIO do intervalo é onde o tripulante ficou: se o que acaba mais tarde é um serviço
  // em terra sem rota (uma formação) e outro chegou a um aeroporto depois de ele começar (um posicionamento a meio dela), é esse aeroporto —
  // contava-se do sítio de antes da formação, e fora da base bastam 10 h. E o "serviço precedente" (ORO.FTL.235(a)(1) e (b)) é o período
  // inteiro, da 1.ª apresentação desde o último repouso: um intervalo menor do que um repouso não o acaba (`from`). Contava-se do último
  // minuto livre: escritório 00:30–05:30, voo 05:30–11:00 e voo às 22:00 davam "10 h 30, dentro" depois de 11 h de serviço. Só antes de um PSV:
  // o mínimo é "before undertaking an FDP", e antes de um serviço em terra sem voo a seguir não há mínimo para medir (como em data/today.js).
  // (v25, 2026-12-27; golden "fuso: …".) O "serviço precedente" é tempo que passou, e um serviço do meio pode ter mudado de relógio: `z0`/`zE` são
  // os acertos do início e do fim de cada um (ftl/utils/placeClock.js) e `run(i, j)` os minutos verdadeiros do início de `i` ao fim de `j`.
  const lineOf = (items) => {
    const ds = items.map((p) => p.duty), sp = ds.map((d) => daySpanOf(d, pfMin)), till = dayTills(ds, sp);
    const at = sp.map((x) => ({ s: msAt(x.s), e: msAt(x.e) }));
    const clk = ds.map((d, i) => dutyClock(d, { base: opts.base, date: opts.date, endMin: sp[i].e % 1440 }));
    const steps = clockSteps(ds.map((_, i) => ({ from: at[i].s, to: at[i].e, clk: clk[i] })));
    const zs = ds.map((_, i) => (clk[i] ? [clk[i].z0, clk[i].realMin != null ? clk[i].z0 + clk[i].realMin - Math.round((at[i].e - at[i].s) / 60000) : clk[i].z0] : shiftsOver(steps, at[i].s, at[i].e)));
    const run = (i, j) => Math.round((at[j].e - at[i].s) / 60000) + zs[j][1] - zs[i][0];
    const gaps = [], prev = [];
    let cov = 0, from = 0;   // `from` = o serviço em que começou o período de serviço em curso
    const placedBy = (i) => {
      if (lastAirportOf(ds[cov])) return ds[cov];
      let at = cov;
      for (let j = 0; j < i; j++) {
        if (j === cov || sp[j].s < sp[cov].s || !lastAirportOf(ds[j])) continue;
        if (at === cov || sp[j].on > sp[at].on || (sp[j].on === sp[at].on && cmpTie(svcTieKey(ds[j]), svcTieKey(ds[at])) > 0)) at = j;
      }
      return ds[at];
    };
    for (let i = 1; i < ds.length; i++) {
      const over = sp[i].s < sp[cov].e;
      const g = restBetweenDuties(ds[cov], ds[i], { ...gapOpts(placedBy(i)), prevExtraMin: ds.slice(i).some(isFdpDuty) ? Math.max(0, run(from, cov) - run(cov, cov)) : 0 });
      gaps.push(over ? { ...(g || {}), gapMin: 0, kind: 'continuous', legal: false, overlap: true } : g); prev.push(cov);
      if (!over && (!g || g.kind === 'rest' || g.kind === 'either')) from = i;
      if (till[i] >= till[cov]) cov = i;
    }
    return { sp, till, gaps, prev, cov, run };
  };
  const isSbP0 = (p) => { const t = standbyTypeOf(p.duty); return t === 'other' || t === 'airport'; };
  // O que a folha do dia mostra: o intervalo entre cada serviço e o seguinte. Entre uma ASSISTÊNCIA e outro serviço só se
  // mostra um repouso: "repartido" ou "perto de mais" são coisas de um PSV, e a assistência não faz parte de nenhum (visto no
  // iPhone a 2026-11-13: "Split duty · 3:00 < mín 10:00 → conta como 1 serviço" entre uma assistência em casa e um voo).
  const between = [];
  // UMA ASSISTÊNCIA NÃO FAZ PARTE DE UM PSV (2026-11-12): a de casa "counts (partly) as duty for the purpose of ORO.FTL.210
  // only" (GM1 CS FTL.1.225 (c)); a do aeroporto com alojamento é assistência, não PSV (ORO.FTL.225(b), (c)). As que não estão
  // ligadas a um voo (as ligadas já ficaram à parte, sbDayPlan) contam sozinhas: os blocos de PSV fazem-se só com os OUTROS
  // serviços (`core`), medidos uns contra os outros. Antes juntavam-se ao serviço do lado num "PSV" que podia exceder.
  const isSbP = (p) => { const t = standbyTypeOf(p.duty); return t === 'other' || t === 'airport'; };
  const core = paired.filter((p) => !isSbP(p)), sbLone = paired.filter(isSbP);
  const cgaps = core.length ? lineOf(core).gaps : [];
  for (let i = 0; i < paired.length - 1; i++) {
    const sb = isSbP0(paired[i]) || isSbP0(paired[i + 1]);
    const g = sb ? restBetweenDuties(paired[i].duty, paired[i + 1].duty, gapOpts(paired[i].duty)) : cgaps[core.indexOf(paired[i])];
    if (g && !(sb && g.kind !== 'rest')) between.push(g);
  }
  const cbetween = cgaps.filter(Boolean);
  // `split` = algum par ficou junto num PSV só para as contas do dia (repartido certo, ou a leitura A de um 'either');
  // `either` = algum par pode ser intervalo OU repouso (as duas leituras) — o veredicto olha para as duas, abaixo.
  const split = cbetween.some((b) => b.kind === 'split' || b.kind === 'either');
  const either = cbetween.some((b) => b.kind === 'either');
  const restShort = cbetween.some((b) => b.kind === 'continuous'); // algum par perto demais (não são 2)
  // BLOCOS de FDP (CS FTL.1.220): um intervalo 'rest' (≥ mínimo de repouso 235) SEPARA em 2 FDP;
  // 'split'/'continuous' MANTÊM no mesmo FDP — a pausa conta como FDP ("the break itself is fully
  // considered as FDP"), é 1 só serviço com o teto ESTENDIDO por 50% da pausa contável (220c).
  const blocks = core.length ? [[core[0]]] : [];
  for (let i = 0; i < cgaps.length; i++) {
    if (cgaps[i] && cgaps[i].kind === 'rest') blocks.push([core[i + 1]]);
    else blocks[blocks.length - 1].push(core[i + 1]);
  }
  for (const p of sbLone) blocks.push([p]);   // cada assistência sozinha, depois dos blocos de PSV
  // Entrada FTL de cada bloco: 1 serviço → a sua entrada; N serviços → 1 FDP COMBINADO
  // (report do 1.º → on-block do último; setores/voo somados; a pausa que estende é a MAIOR
  // 'split' do bloco — "a single break", 220). Sem alojamento conhecido → conservador (accommodation
  // false: a parte >6h e a do WOCL não contam para a extensão, CS FTL.1.220 d/e).
  // (3.ª revisão independente, 2026-12-27; golden "pernas: …", "publicado: …", "repartido: …".) O período não leva as pernas dos serviços — juntas,
  // inventavam intervalos —, mas não pode perder o que elas dizem:
  //   · com os serviços em terra só DEPOIS do voo o PSV é o do voo sozinho (ORO.FTL.105(12)): o tempo decorrido, o intervalo do repartido e o
  //     horário publicado (o prolongamento planeado, 205(d)). Perdiam-se: MAD 06:00 → OPO 17:45 com um escritório a seguir dava 11 h 45;
  //   · com serviços ANTES do último voo, soma-se o que o relógio não mostra de cada um deles (`clockGapOf`);
  //   · o intervalo dentro de um voo é o que sobra LIVRE dos outros serviços e das assistências ("free of all tasks", 105(6)).
  const freeOf = (g0, g1, cuts) => {
    let free = [[g0, g1]];
    for (const [a, b] of cuts) free = free.flatMap(([x, y]) => ((b <= x || a >= y) ? [[x, y]] : [[x, Math.max(x, a)], [Math.min(y, b), y]].filter(([p, q]) => q > p)));
    return free.reduce((m, f) => (f[1] - f[0] > m[1] - m[0] ? f : m), [g0, g0]);
  };
  // O maior intervalo livre entre duas pernas do serviço `i` do bloco: { min, start } — e `cut` se algum serviço ou assistência lho tira. (Um
  // serviço no aeroporto só até ao voo chamado durante ele, `till`: CS FTL.1.225(a)(2).)
  const ownBreak = (blk, L, i) => {
    const d = blk[i].duty, brks = legBreaksOf(d, opts.date || null);
    if (!brks.length) return { min: 0, start: null, cut: false };
    const cuts = [...(plan.spans || []), ...blk.map((_, k) => k).filter((k) => k !== i).map((k) => [msAt(L.sp[k].s), msAt(L.till[k])])];
    let min = 0, start = null;
    for (const { a, b, on } of brks) {
      const g0 = msAt(a), [x, y] = freeOf(g0, g0 + (b - a) * 60000, cuts), m = Math.round((y - x) / 60000);
      if (m > min) { min = m; start = m === b - a ? on : sbHhmm(x); }
    }
    return { min, start, cut: min < Math.max(...brks.map(({ a, b }) => b - a)) };
  };
  // O registo do voo `i` sozinho, com o intervalo cortado se for o caso.
  const flightEntry = (blk, L, i) => {
    const p = blk[i];
    if ((p.duty.kind || 'flight') !== 'flight' || p.duty.splitBreakH) return p.entry;
    const w = ownBreak(blk, L, i);
    if (!w.cut) return p.entry;
    const e = entryOf({ ...p.duty, splitCut: { splitBreakH: w.min >= 180 ? w.min / 60 : 0, splitBreakStart: w.min >= 180 ? w.start : null } });
    return e ? { ...e, cut: true } : p.entry;   // `cut`: a folha do serviço (data/serviceLimits.js) tem de saber que o PSV não é o do voo sozinho
  };
  const blockEntry = (blk) => {
    const L = lineOf(blk);
    if (blk.length === 1) return flightEntry(blk, L, 0);
    // Um bloco SEM nenhum serviço de voo (escritório e formação seguidos, …) não é um PSV — "inclui um setor ou série de
    // setores" (ORO.FTL.105(12)): os serviços somam para o ORO.FTL.210 e nada se julga pelo Quadro 2 (2026-11-12; antes
    // juntavam-se num "PSV" que podia exceder).
    if (!blk.some((p) => isFdpDuty(p.duty))) {
      // (As horas que dois deles têm em comum, e o intervalo entre eles: `settleDay`.)
      const sMin = blk.reduce((s, p) => s + entryMin(p.entry, 'servico'), 0), sNext = blk.reduce((s, p) => s + nextMin(p.entry, 'servico'), 0);
      const lastE = blk[L.cov].entry;
      return { ...lastE, servicoMin: sMin, servico: sMin / 60, servicoNextMin: sNext || undefined, vooMin: 0, voo: 0, vooNextMin: undefined };
    }
    // `last` = o que acaba MAIS TARDE (não o último a começar): é ele que acaba o período de serviço.
    const first = blk[0].duty, last = blk[L.cov].duty;
    // O PSV acaba no último setor (ORO.FTL.105(12)): um serviço em terra DEPOIS do último voo do bloco (escritório, serviço no
    // aeroporto) é período de serviço — conta para o 210 e para o repouso —, mas já não é PSV nem faz um repartido
    // (revisão independente, 2026-11-12: juntava-se ao PSV e o dia "excedia"). O último voo é o dos calços mais tardios.
    let iF = -1;
    blk.forEach((p, i) => { if ((p.duty.kind || 'flight') === 'flight' && (iF < 0 || L.sp[i].on >= L.sp[iF].on)) iF = i; });
    // (Sem voo nenhum: o serviço no aeroporto que acaba mais tarde — é ele que a app conta como PSV, ORO.FTL.225(d). O escritório, a formação ou
    // o posicionamento a seguir são período de serviço e não PSV, como depois do último voo; golden "linha: assistência no aeroporto e formação".)
    if (iF < 0) blk.forEach((p, i) => { if (isFdpDuty(p.duty) && (iF < 0 || L.till[i] >= L.till[iF])) iF = i; });
    const lastF = blk[iF].duty, tail = L.cov !== iF;
    const isFl = (p) => (p.duty.kind || 'flight') === 'flight';
    const solo = iF === 0 && isFl(blk[0]) && blk.filter(isFl).length === 1;   // só o voo, com serviços em terra a seguir (ou por baixo)
    // O que o relógio não mostra, serviço a serviço, pelo caminho dos que se seguem uns aos outros (`prev`): até aos calços do último voo
    // (o PSV) e até ao fim do que acaba mais tarde (o período de serviço).
    const pathTo = (i) => { const out = [i]; for (let k = i; k > 0;) { k = L.prev[k - 1]; out.push(k); } return out; };
    const gapTo = (i, whole) => pathTo(i).reduce((s, k) => s + (k === i && !whole ? (zuluTimingOf(blk[k].duty, opts.base, opts.date).elapsedAdjMin || 0) : clockGapOf(blk[k].duty, opts.base, opts.date)), 0);
    const fdpGap = gapTo(iF, false), dutyGap = gapTo(L.cov, true);
    let splitBreakH = 0, splitBreakStart = null, splitAcc = first.accommodation || false;
    for (let i = 1; i <= iF; i++) {
      const rb = L.gaps[i - 1], pv = blk[L.prev[i - 1]].duty;
      if (!rb || (rb.kind !== 'split' && rb.kind !== 'either')) continue;   // só uma pausa ≥3h estende; 'continuous' (<3h) não
      // Começa quando acaba a última tarefa: um voo que termina num posicionamento só está livre à chegada dele ("free of all tasks", 105(6)).
      // Contava-se dos calços do último setor operado, no relógio de outro sítio (v25, 2026-12-27; golden "intervalo: … posicionamento").
      const lN = Array.isArray(pv.legs) ? pv.legs[pv.legs.length - 1] : null, endHm = lN && lN.dh && lN.on && lN.on === pv.signOff ? lN.on : pv.block_on;
      const on = parseHhmm(endHm), rep = parseHhmm(blk[i].duty.report_time);
      if (on == null || rep == null) continue;
      let gross = rep - on; while (gross < 0) gross += 1440;   // on-block(prev) → report(next) = terra bruta (220b tira 30m dentro do motor)
      // O INTERVALO é tempo "free of all tasks" (ORO.FTL.105(6)); em assistência o tripulante tem de estar disponível para
      // receber um serviço (105(25)) — esse tempo não é intervalo. Conta o maior troço LIVRE de assistência (2026-11-12, 5.ª
      // passagem: voo, assistência e voo chamado dela davam o prolongamento do repartido pelo tempo todo).
      let brkMin = gross, brkStart = endHm;
      const r0 = parseHhmm(first.report_time);
      if ((plan.spans || []).length && r0 != null) {
        const g0 = sbAtMs(dIso, on, on < r0 ? 1 : 0), g1 = g0 + gross * 60000, best = freeOf(g0, g1, plan.spans);
        if (best[1] - best[0] < g1 - g0) { brkMin = Math.round((best[1] - best[0]) / 60000); brkStart = sbHhmm(best[0]); }
      }
      if (brkMin > splitBreakH * 60) { splitBreakH = brkMin / 60; splitBreakStart = brkStart; }   // "a single break": a MAIOR
    }
    // … ou o de dentro de um dos voos (perdia-se quando havia outro serviço antes ou depois dele), com o alojamento que se disse desse voo.
    for (let i = 0; i <= iF; i++) {
      if (!isFl(blk[i])) continue;
      const w = blk[i].duty.splitBreakH ? { min: blk[i].duty.splitBreakH * 60, start: blk[i].duty.splitBreakStart || null } : ownBreak(blk, L, i);
      if (w.min >= 180 && w.min > splitBreakH * 60) { splitBreakH = w.min / 60; splitBreakStart = w.start; splitAcc = blk[i].duty.accommodation || false; }
    }
    // A assistência de antes de um voo do bloco reduz o máximo do PSV do bloco inteiro (CS FTL.1.225(b)(7)), seja esse voo o
    // 1.º serviço ou não (2026-11-12: com um escritório antes do voo, a assistência perdia-se e o dia ficava "dentro").
    const sbOwner = blk.map((p) => p.duty.special).find((sp) => sp && sp !== first.special && (sp.preStandby || sp.sbAlt));
    const sbSpecial = (!(first.special && (first.special.preStandby || first.special.sbAlt)) && sbOwner) ? { preStandby: sbOwner.preStandby, sbAlt: sbOwner.sbAlt } : null;
    const combined = {
      report_time: first.report_time, block_on: lastF.block_on, signOff: tail || (last.kind || 'flight') !== 'flight' ? minToHhmm(L.till[L.cov] % 1440) : (last.signOff || null),   // (sem voo não há pós-voo)
      sectors: blk.reduce((s, p) => s + (Number(p.duty.sectors) || 0), 0),
      flight_minutes: blk.reduce((s, p) => s + (Number(p.duty.flight_minutes) || 0), 0),
      kind: 'flight', special: sbSpecial ? { ...(first.special || {}), ...sbSpecial } : (first.special || null), splitBreakH, splitBreakStart,
      route: last.route || null,                    // fim do FDP combinado = onde o ÚLTIMO serviço aterra (base/fora)
      accommodation: splitAcc,                       // alojamento na pausa (opt-in): 'basic' | true (adequado) — 220 d/e
      elapsedAdjMin: fdpGap, refBy: first,           // a hora de referência e a aclimatação: as do 1.º serviço, onde o PSV começa
    };
    const ce0 = dutyToFtlDay(combined, opts);
    if (!ce0) return blk[0].entry;
    // O FDP combinado não leva as pernas: se as de algum dos serviços não formam um PSV (`legTimes`), a dúvida passa para ele.
    const lt = blk.some((p) => p.entry && p.entry.psv && (p.entry.psv.unknowns || []).includes('legTimes'));
    const ce1 = !lt ? ce0 : { ...ce0, psv: { ...ce0.psv, uncertain: ce0.psv.over ? ce0.psv.uncertain : true, unknowns: Array.from(new Set([...(ce0.psv.unknowns || []), 'legTimes'])) } };
    const s0 = L.sp[0].s, psvMin = L.sp[iF].on - s0 + fdpGap, dutyMin = L.till[L.cov] - s0 + dutyGap;
    // O período de serviço acaba noutro fuso (um posicionamento depois do último voo): o que falta ao relógio também é serviço.
    const ce2 = dutyGap === fdpGap ? ce1 : { ...ce1, servicoMin: ce1.servicoMin + dutyGap - fdpGap, servico: (ce1.servicoMin + dutyGap - fdpGap) / 60, servicoNextMin: Math.max(0, s0 + dutyMin - 1440) || undefined };
    const ce = solo ? { ...ce2, psv: flightEntry(blk, L, 0).psv } : ce2;
    // O FDP combinado não leva as pernas: o voo depois da meia-noite é a soma do de cada serviço (todos do mesmo dia).
    const vn = blk.reduce((s, p) => s + nextMin(p.entry, 'voo'), 0);
    // 24 HORAS OU MAIS sem um repouso (2.ª revisão independente; golden "linha: formação 00:30–07:30…"). A conta de um serviço só mede pelo
    // relógio, e um período das 00:30 às 00:40 do dia seguinte saía "PSV de 0 h 10, dentro". Todos os serviços começam no mesmo dia e nenhum
    // passa das 24 h: falta sempre uma volta, e só uma. (Última revisão independente, 2026-12-27; golden "fusos: … de Madrid".) A volta vê-se no
    // RELÓGIO: 24 h 15 que acabam num fuso a leste são 23 h 15 reais, e só com estas saía "−1 h 45, dentro". Compara-se com o máximo o tempo real.
    let long = {};
    if (dutyMin >= 1440 || L.till[L.cov] - s0 >= 1440) {
      const sm = ce.servicoMin + 1440 * Math.max(0, Math.round((dutyMin - ce.servicoMin) / 1440));
      long = { servicoMin: sm, servico: sm / 60, servicoNextMin: s0 + dutyMin - 1440 };
    }
    if (psvMin >= 1440 || L.sp[iF].on - s0 >= 1440) {
      const lo = parseHhmm(ce.psv.max), hi = parseHhmm(ce.psv.maxHi || ce.psv.max), over = hi == null || psvMin > hi;
      long.psv = { ...ce.psv, result: minToHhmm(psvMin), over, excess: over && hi != null ? minToHhmm(psvMin - hi) : null, uncertain: !over && (ce.psv.uncertain || psvMin > lo) ? true : undefined, extended: false, endNextDay: true };
    }
    // (A hora que muda já está em `dutyGap` se quem a passa, no caminho até ao fim, for um voo com pernas; golden "soma: voo com pernas 09:30–17:30…".)
    const wall = turns(s0, L.till[L.cov]) && !pathTo(L.cov).some((k) => turns(L.sp[k].s, L.till[k]) && byLegs(blk[k])) ? wallOf(s0, L.till[L.cov]) : null;
    return { ...ce, vooNextMin: vn || undefined, ...long, _iv: [{ a: msAt(s0), b: msAt(L.till[L.cov]), f: true, wall }] };
  };
  const ivsOf = (e, blk) => e._iv || blk.flatMap(ivOf);
  // AS DUAS LEITURAS de um 'either' (ver restBetweenDuties). Os blocos de cima são a leitura A (um PSV repartido): é ela que dá o
  // serviço e o voo do dia (o intervalo conta todo como PSV, ORO.FTL.220(b) — o máximo, nunca a menos). O VEREDICTO do PSV de um
  // bloco com um 'either' lá dentro olha também para a leitura B (dois PSV com um repouso no meio):
  //   · a leitura B é LEGAL se os PSV separados estão dentro e o repouso chega: na base, com alojamento adequado (235(a)(2):
  //     10 h) e não inferior ao serviço anterior; é ILEGAL de certeza se um PSV excede ou o repouso é curto de certeza — fora
  //     da base, ou inferior ao serviço anterior, ou sem alojamento adequado (dito pelo tripulante: nenhum, ou só uma sala);
  //   · o dia é ilegal ("excede") só se o é nas duas leituras; "dentro" só se o é nas duas; senão incerto, com o que falta
  //     (`breakOrRest`). (Ilegal nas duas: mostra-se o PSV da leitura A — na B o que falha é o repouso entre os dois.)
  const suitable = (x) => x === true || x === 'suitable';
  const notSuitable = (x) => x === 'none' || x === 'basic';
  const blockEntryBoth = (blk) => {
    const a = blockEntry(blk);
    if (!blk.some((p) => isFdpDuty(p.duty))) return a;   // sem PSV não há "intervalo ou repouso" para julgar
    const L = lineOf(blk);
    const cuts = L.gaps.map((g, i) => (g && g.kind === 'either' ? i + 1 : 0)).filter(Boolean);   // os serviços com um 'either' ANTES deles
    if (!cuts.length) return a;
    const G = (j) => L.gaps[j - 1], accBefore = (j) => blk[L.prev[j - 1]].duty.accommodation;
    const subs = [[blk[0]]];
    for (let j = 1; j < blk.length; j++) { if (cuts.includes(j)) subs.push([blk[j]]); else subs[subs.length - 1].push(blk[j]); }
    const bs = subs.map(blockEntry);
    const overB = bs.some((e) => e.psv.over), uncB = bs.some((e) => e.psv.uncertain);
    // O "serviço precedente" do repouso da leitura B (ORO.FTL.235(a)(1)/(b)) é o PSV inteiro que vem antes — que pode já ser
    // um repartido de vários serviços: da apresentação do 1.º desse sub-bloco até ao intervalo (revisão independente).
    const prevDutyB = (j) => {
      let k = j - 1; while (k > 0 && !cuts.includes(k)) k--;
      return Math.max(G(j).prevDutyMin, L.run(k, L.prev[j - 1]));
    };
    // Acréscimos ao mínimo que o restAfterDuty já calcula (as horas do prolongamento, 205(d)(1); o piso de 14 h depois de
    // repouso a bordo): com eles o repouso de 10 h não é legal DE CERTEZA — fica incerto.
    const extras = (j) => G(j).requiredMin > Math.max(G(j).prevDutyMin, 720);
    const restOkB = cuts.every((j) => G(j).place === 'base' && suitable(accBefore(j)) && G(j).gapMin >= prevDutyB(j) && !extras(j));
    // O repouso da leitura B só é curto DE CERTEZA abaixo do mínimo do repouso reduzido (CS FTL.1.235(c)(1): 12 h na base, 10 h
    // fora — e um 'either' tem sempre 10 h ou mais): na base, com menos de 12 h e sem alojamento adequado (dito), ou inferior
    // ao serviço anterior. Entre o mínimo reduzido e o normal depende de a companhia ter repouso reduzido → não é "de certeza".
    const restBadB = cuts.some((j) => G(j).place === 'base' && G(j).gapMin < 720 && (notSuitable(accBefore(j)) || G(j).gapMin < prevDutyB(j)));
    // O SERVIÇO do bloco para os limites do ORO.FTL.210 também depende da leitura: como um PSV repartido o intervalo conta todo
    // (ORO.FTL.220(b)); como dois PSV, não. Fica o CERTO (o menor) e o POSSÍVEL (`servicoMaxMin`, o maior) — um limite só
    // "excede" com o certo; com o possível fica incerto (ftl/validators/validateLimits.js). O voo é o mesmo.
    const sA = entryMin(a, 'servico'), sB = bs.reduce((s, e) => s + entryMin(e, 'servico'), 0);
    const range = sB < sA ? { servicoMin: sB, servico: sB / 60, servicoNextMin: (bs.reduce((s, e) => s + nextMin(e, 'servico'), 0)) || undefined, servicoMaxMin: sA, servicoMaxReadings: true, _iv: bs.flatMap((e, i) => ivsOf(e, subs[i])), _ivMax: a._iv } : {};
    if (a.psv.over && (overB || restBadB)) return { ...a, ...range };
    if (!a.psv.over && !a.psv.uncertain && !overB && !uncB && restOkB) return { ...a, ...range };
    return { ...a, ...range, psv: { ...a.psv, over: false, excess: null, uncertain: true, unknowns: Array.from(new Set([...(a.psv.unknowns || []), 'breakOrRest'])) } };
  };
  // DOIS VOOS NO AR AO MESMO TEMPO (2.ª revisão independente, 2026-12-26; golden "linha: dois voos no ar…"). Ninguém vai em dois voos: a
  // escala contradiz-se, e não se sabe qual vale nem se são as horas que estão erradas. As leituras: cada conjunto de voos que cabem uns com os
  // outros, e todos juntos. "Excede" só se excede em todas; "dentro" só se está dentro em todas; senão incerto — faltam as horas certas
  // (`legTimes`). Só com os calços de saída dos dois (a importação traz sempre os do voo e os do posicionamento). As horas de serviço do dia
  // são as de todos juntos.
  // O MESMO VOO ESCRITO DUAS VEZES (a mesma rota, a mesma apresentação e os mesmos calços de saída; mudou a hora do fim): conta um — somavam-se
  // os setores dos dois, e o máximo baixava ("excede" com 6 setores onde há 3). O dia de serviço é o do que acaba mais tarde.
  // (3.ª revisão independente, 2026-12-27; golden "versões: …".) Qual das duas versões vale também não se sabe: são duas leituras, com a mesma
  // regra. Escolhia-se a que acaba mais tarde ("excede 15 min" onde a outra versão cabe), ou a que vinha escrita por último.
  const psvState = (e) => (e.psv.over ? 2 : e.psv.uncertain ? 1 : 0);
  const psvMinOf = longHhmm;
  const slackOf = (e) => { const r = psvMinOf(e.psv.result), m = psvMinOf(e.psv.max); return r == null || m == null ? Infinity : m - r; };
  const blockEntryRead = (blk) => {
    const air = blk.map((p) => {
      const d = p.duty, k = d.kind || 'flight', off = parseHhmm(d.block_off), x = daySpanOf(d, 0);
      if ((k !== 'flight' && k !== 'positioning') || off == null || !x) return null;
      const o = x.s + (((off - x.s) % 1440) + 1440) % 1440;
      return o < x.on ? [o, x.on] : null;
    });
    const twin = (i, j) => i !== j && sameFlight(blk[i].duty, blk[j].duty);
    const clash = (i, j) => i !== j && (twin(i, j) || (!!air[i] && !!air[j] && Math.max(air[i][0], air[j][0]) < Math.min(air[i][1], air[j][1])));
    const all = blk.map((_, i) => i);
    const endOf = (i) => daySpanOf(blk[i].duty, pfMin).e;
    const real = all.filter((i) => !all.some((j) => twin(i, j) && (endOf(j) > endOf(i) || (endOf(j) === endOf(i) && j > i))));
    const pick = (ids) => ids.map((i) => blk[i]);
    const joint0 = real.length === blk.length ? blockEntryBoth(blk) : ((b) => { const e = blockEntryBoth(b); return { ...e, _iv: ivsOf(e, b) }; })(pick(real));   // (as horas são as dos que contam)
    const hit = all.filter((i) => all.some((j) => clash(i, j)));
    if (!hit.length) return joint0;
    const sets = [];
    const grow = (n, cur) => {
      if (n === hit.length) { if (hit.every((i) => cur.includes(i) || cur.some((c) => clash(c, i)))) sets.push(cur); return; }
      if (!cur.some((c) => clash(c, hit[n]))) grow(n + 1, [...cur, hit[n]]);
      grow(n + 1, cur);
    };
    if (hit.length <= 8) grow(0, []);
    // (`reads`: os serviços de cada leitura — as noites seguidas da Simulação e do Início, data/simulation.js.)
    const lists = sets.map((set) => pick(all.filter((i) => !hit.includes(i) || set.includes(i))).map((p) => p.duty));
    const joint = { ...joint0, reads: lists.length ? lists : [pick(real).map((p) => p.duty)] };
    const reads = lists.map((x) => dayFtlBlocks({ ...plan, list: x }, { ...opts, withBlocks: false }, foldEither)).filter((e) => e && e.psv);
    const every = [...reads, joint], states = every.map(psvState);
    // A mais apertada das leituras possíveis: a que excede mais, senão a de menor folga (com o mesmo, uma ordem fixa).
    const tight = (reads.length ? reads : [joint]).reduce((m, e) => { const d = slackOf(e) - slackOf(m); return psvState(e) > psvState(m) || (psvState(e) === psvState(m) && (d < 0 || (d === 0 && String(e.psv.result) > String(m.psv.result)))) ? e : m; });
    if (reads.length && states.every((x) => x === 2)) return { ...joint, psv: every.reduce((m, e) => ((psvMinOf(e.psv.excess) || 0) < (psvMinOf(m.psv.excess) || 0) ? e : m)).psv };
    if (reads.length && states.every((x) => x === 0)) return { ...joint, psv: tight.psv };
    const same = states.every((x) => x === states[0]);
    return { ...joint, psv: { ...tight.psv, over: false, excess: null, uncertain: true, unknowns: Array.from(new Set([...every.flatMap((e) => e.psv.unknowns || []), ...(same && reads.length ? [] : ['legTimes'])])) } };
  };
  const blockEntries = blocks.map(blockEntryRead);
  readMax = declMax(blockEntries) + blockEntries.reduce((s, e) => s + (e.servicoMaxReadings ? e.servicoMaxMin - entryMin(e, 'servico') : 0), 0);
  const nextSum = (key) => [...blockEntries, ...noRep.map((p) => p.entry)].reduce((s, e) => s + nextMin(e, key), 0);
  // A ASSISTÊNCIA QUE CAI DENTRO DA JANELA DE UM PSV DE VÁRIOS SERVIÇOS (voo, assistência, voo sem repouso pelo meio) já está
  // contada nele — o intervalo conta todo como período de serviço (ORO.FTL.220(b)): a parte sobreposta tira-a a soma (`settleDay`).
  // (5.ª passagem, 2026-11-12.) Num bloco com as duas leituras ('either') o serviço CERTO é o dos dois PSV separados, sem o intervalo: a
  // assistência que cai NELE só se tira do POSSÍVEL (a leitura do PSV único, `ivMax`) — tirá-la do certo deixava o 210 abaixo do que a lei conta.
  // Minutos inteiros (A-148): somam-se os blocos e os serviços sem report.
  const servicoMin = blockEntries.reduce((s, e) => s + entryMin(e, 'servico'), 0) + extraMin('servico');
  const vooMin = blockEntries.reduce((s, e) => s + entryMin(e, 'voo'), 0) + extraMin('voo');
  // PSV do dia = o PIOR bloco (legalidade sobre os FDP combinados): prioriza o que EXCEDE.
  const excMin = (p) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String((p && p.excess) || '')); return m ? (+m[1]) * 60 + (+m[2]) : 0; };
  // Um bloco INCERTO vem antes de um que está dentro (revisão independente, noite 9): senão o dia ficava "dentro" com um PSV
  // incerto lá dentro.
  const rank = (e) => (e.psv.over ? 2 : e.psv.uncertain ? 1 : 0);
  // (Revisão independente da ordem na escala, 2026-12-26; golden "revisão 2".) Com a mesma gravidade e o mesmo excesso, o bloco que TEM
  // PSV: ficava o 1.º da lista mesmo sem PSV nenhum (um escritório de manhã e um voo à noite — o dia de voo ficava "sem PSV"; ou
  // um posicionamento com a apresentação do voo, que vem antes dele na ordem).
  // … e, entre dois blocos com a MESMA apresentação e tudo o resto igual (o mesmo voo escrito duas vezes, com setores diferentes), o
  // mais apertado — o de menor folga até ao máximo —, nunca o que vem escrito primeiro (golden "revisão 11").
  const hasPsv = (e) => (e.psv && e.psv.result != null ? 1 : 0);
  const slack = (p) => { const r = parseHhmm(p && p.result), m = parseHhmm(p && p.max); return r == null || m == null ? Infinity : m - r; };
  const repOfBlk = (i) => (blocks[i] && blocks[i][0] ? parseHhmm(blocks[i][0].duty.report_time) : null);
  let wi = 0;
  for (let i = 1; i < blockEntries.length; i++) {
    const a = blockEntries[wi], b = blockEntries[i];
    let take = false;
    if (rank(b) !== rank(a)) take = rank(b) > rank(a);
    else if (excMin(b.psv) !== excMin(a.psv)) take = excMin(b.psv) > excMin(a.psv);
    else if (hasPsv(b) !== hasPsv(a)) take = hasPsv(b) > hasPsv(a);
    else if (repOfBlk(i) != null && repOfBlk(i) === repOfBlk(wi)) take = slack(b.psv) < slack(a.psv);
    if (take) wi = i;
  }
  const worst = blockEntries[wi];
  // O repouso que vale para a frente é o do ÚLTIMO serviço do dia (pela apresentação), esteja em que bloco estiver.
  const lastP = paired[paired.length - 1];
  const last = blockEntries[blocks.findIndex((blk) => blk.includes(lastP))] || blockEntries[blockEntries.length - 1];
  // `parts` = PSV por SERVIÇO (para o registo 245, uma linha por serviço); a legalidade do dia
  // vem do FDP combinado (worst). São coisas diferentes de propósito num split-duty.
  return withB(withMax({
    src: 'duty', engineVer: ENGINE_VERSION, psv: worst.psv,
    servicoMin, servico: servicoMin / 60, vooMin, voo: vooMin / 60, servicoEst: estN ? true : undefined,
    servicoNextMin: nextSum('servico') || undefined, vooNextMin: nextSum('voo') || undefined,
    rest: last.rest, parts: [...entries, ...noRep.map((p) => p.entry)].map((e) => e.psv), between, split, restShort, either: either || undefined,
  }), blocks.map((blk, i) => ({ psv: blockEntries[i].psv, members: blk.map((p) => p.duty), ...(blockEntries[i].reads ? { reads: blockEntries[i].reads } : {}), ...(blockEntries[i].cut ? { cut: true } : {}) })), blockEntries.flatMap((e, i) => ivsOf(e, blocks[i])), blockEntries.some((e) => e._ivMax) ? blockEntries.flatMap((e, i) => e._ivMax || ivsOf(e, blocks[i])) : null);
};

// A SOMA DOS PERÍODOS DE SERVIÇO (v26, 2026-12-27; golden "soma: …"). O ORO.FTL.210(a) soma "duty periods", e um período só acaba quando o
// tripulante fica "free of all duties, including post-flight duty" (ORO.FTL.105(11)); o motor do dia soma as horas de cada serviço. Aqui acerta-se o
// que muda por eles se seguirem uns aos outros, com a mesma regra no mesmo dia e através da meia-noite:
//   · cada minuto conta UMA vez (um escritório por cima do fim do voo da véspera contava duas);
//   · menos de 3 h entre dois serviços contam: é o mesmo período (`GROUND_BREAK_MIN`, CONVENÇÃO da app — a do repouso, data/today.js). Voo até às
//     23:25 e posicionamento às 00:10: 13 h 45, e não 13 h;
//   · a assistência em casa não é um serviço que segure o período (os 25 % da CS FTL.1.225(b)(3) são só para o 210), mas o que dela cai dentro dele
//     já está contado.
// O que se passa entre um dia e o seguinte fica na entrada do PRIMEIRO, com as horas depois da meia-noite no `servicoNextMin`: cada dia local fica
// com as suas (ORO.FTL.105(15)). O fim de um serviço e o início do seguinte leem-se no relógio do mesmo sítio (ftl/utils/placeClock.js).
const minsOf = (a, b) => Math.round((b - a) / 60000);
const tzMin = (ms) => new Date(ms).getTimezoneOffset();   // muda só nas duas noites em que a hora muda
// Quanto de uma assistência `h` cai dentro dos períodos (que não se sobrepõem), nos minutos que ela conta; `from` = só a partir desse instante.
function homeIn(h, periods, from = -Infinity) {
  return periods.reduce((s, p) => { const a = Math.max(h.fromMs, p.a, from), b = Math.min(h.toMs, p.b); return b > a ? s + standbyCountMin(h.S, a, b, h.cease) : s; }, 0);
}
// Os períodos de um dia, das horas `iv` dele: { periods: [{ a, b, f (tem um PSV), est (começa num voo sem apresentação), sb (é só uma assistência no
// aeroporto com alojamento) }], min, next }. `min` = o acerto ao
// que o motor somou, em minutos, e `next` a parte dele depois da meia-noite.
const dayPeriods = ({ iv, home, midMs }) => {
  const out = { periods: [], min: 0, next: 0 };
  for (const c of [...iv].sort((x, y) => x.a - y.a || x.b - y.b)) {
    const p = out.periods[out.periods.length - 1];
    if (p && c.a < p.b) bookSpan(out, c.a, Math.min(p.b, c.b), midMs, -1);
    else if (p && minsOf(p.b, c.a) < GROUND_BREAK_MIN) bookSpan(out, p.b, c.a, midMs, 1);
    else { out.periods.push({ a: c.a, b: c.b, f: !!c.f, est: !!c.est, sb: !!c.sb }); continue; }
    p.b = Math.max(p.b, c.b); p.f = p.f || !!c.f; p.sb = p.sb && !!c.sb;
  }
  for (const c of iv) if (c.wall) { out.min += c.wall.min; out.next += c.wall.next; }
  for (const h of home) { out.min -= homeIn(h, out.periods); out.next -= homeIn(h, out.periods, midMs); }
  return out;
};
function bookSpan(o, a, b, midMs, sign) {
  o.min += sign * minsOf(a, b);
  if (b > midMs) o.next += sign * minsOf(Math.max(a, midMs), b);
}
// Os serviços de outro dia da escala (`opts.made`, o registo que se imprime: só os já feitos — data/ftlRecord.js, doneLog).
const otherDay = (opts, k) => {
  const date = String(opts.date || '');
  if (!opts.duties || !ISO_DAY_RE.test(date)) return null;
  const iso = isoBack(date, k), d = (opts.made || opts.duties)[iso];
  return d && !d.deleted ? { iso, list: [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean) } : null;
};
const sumOf = (x, opts) => { const r = dayFtlCore(x.list, { ...opts, date: x.iso, withBlocks: false }, true); return (r && r._sum) || null; };
// As horas do dia seguinte, se algum serviço dele começa antes de passarem 3 h do fim deste (ou durante uma assistência deste).
const nextSumOf = (sum, opts) => {
  const reach = Math.max(-Infinity, ...sum.ivMax.map((c) => c.b + GROUND_BREAK_MIN * 60000), ...sum.home.map((h) => h.toMs)), x = reach > sum.midMs ? otherDay(opts, -1) : null;
  const early = (s) => { const m = s.kind === 'reserve' ? null : parseHhmm(s.report_time || s.block_off || (Array.isArray(s.legs) && s.legs[0] ? s.legs[0].off : null)), pre = (s.special && s.special.preStandby && s.special.preStandby.standbyH) || 0; return m != null && sbAtMs(x.iso, m) - pre * 3600000 < reach; };
  return x && x.list.some(early) ? sumOf(x, opts) : null;
};
// Os períodos deste dia com o que se passa até ao seguinte (`nx`), das horas `key` ('iv', o certo; 'ivMax', o possível): { min, next }.
const settleTo = (sum, nx, key) => {
  const own = dayPeriods({ ...sum, iv: sum[key] }), { periods } = own, last = periods[periods.length - 1];
  if (!nx) return own;
  // (`maybe`: o troço de uma assistência até à apresentação só está no possível do dia seguinte, não no certo.)
  const them = dayPeriods({ ...nx, iv: nx[key] }).periods, all = [...periods], theirs = key === 'iv' ? nx.home.filter((h) => !h.maybe) : nx.home;
  let end = last ? last.b : -Infinity;
  for (const p of them) {
    if (p.a < end) bookSpan(own, p.a, Math.min(end, p.b), sum.midMs, -1);
    else if (minsOf(end, p.a) < GROUND_BREAK_MIN) {
      // (Antes de um voo sem apresentação, a espera depois da meia-noite é do dia dele — settleDay: o possível dele já conta desde as 00:00.)
      const b = p.est ? Math.min(p.a, sum.midMs) : p.a;
      if (b > end) bookSpan(own, end, b, sum.midMs, 1);
      all.push({ a: end, b: p.a });
    }
    if (p.b >= end) break;   // daqui para a frente é o dia seguinte que conta
  }
  // As assistências de um dia que caem nos períodos do outro (as dos próprios já saíram, acima e na conta do dia seguinte).
  for (const p of them) { const a = Math.max(p.a, end); if (p.b > a) all.push({ a, b: p.b }); }
  for (const [hs, mine] of [[sum.home, periods], [theirs, them]]) for (const h of hs) {
    own.min -= homeIn(h, all) - homeIn(h, mine); own.next -= homeIn(h, all, sum.midMs) - homeIn(h, mine, sum.midMs);
  }
  return own;
};
function settleDay(res, opts) {
  if (!res || !res._sum) return res;
  const { _sum: sum, ...r } = res, nx = nextSumOf(sum, opts), lo = settleTo(sum, nx, 'iv');
  const hi = typeof r.servicoMaxMin === 'number' ? settleTo(sum, nx, 'ivMax') : { min: 0 };
  // O que depende da VÉSPERA, quando ela acaba a menos de 3 h do primeiro serviço: a espera antes de um voo sem apresentação é deste dia desde as 00:00; e
  // o troço da assistência até à apresentação (`maybe`) cai na espera que a véspera já contou.
  const first = lo.periods[0], tails = sum.home.filter((h) => h.maybe);
  const before = first && (first.est || tails.length) && minsOf(sum.dayMs, first.a) < GROUND_BREAK_MIN ? otherDay(opts, 1) : null, bs = before && sumOf(before, opts);
  const end = bs ? Math.max(-Infinity, ...bs.iv.map((c) => c.b)) : null;
  if (bs && end <= first.a && minsOf(end, first.a) < GROUND_BREAK_MIN) {
    if (first.est) lo.min += minsOf(Math.max(end, sum.dayMs), first.a);
    for (const h of tails) { const n = homeIn(h, [{ a: end, b: first.a }]); lo.min -= n; hi.min -= n; }
  }
  if (!lo.min && !lo.next && !hi.min) return r;
  const m = entryMin(r, 'servico') + lo.min;
  return { ...r, servicoMin: m, servico: m / 60, servicoNextMin: Math.max(0, nextMin(r, 'servico') + lo.next) || undefined,
    ...(typeof r.servicoMaxMin === 'number' ? { servicoMaxMin: Math.max(m, r.servicoMaxMin + hi.min) } : {}) };
}
// Os períodos POSSÍVEIS de um dia da escala, para o que um código ainda lhes pode juntar (ftl/unknownCodes.js, unknownDayMax).
const knownPeriods = (duties, opts) => (iso) => { const x = otherDay({ ...opts, duties, date: iso }, 0), sum = x && sumOf(x, { ...opts, duties, base: opts.baseAt ? opts.baseAt(iso) : opts.base }); return sum ? dayPeriods({ ...sum, iv: sum.ivMax, home: [] }).periods : []; };

// O que os códigos por conhecer podem acrescentar a cada dia (unknownDayMax), medido contra os períodos do motor. `opts.made` = só os serviços já feitos: o
// registo que se imprime a meio de um dia (data/ftlRecord.js, doneLog) — um código pode cair numa espera que só conta quando o voo seguinte acabar.
export const unknownDays = (unknown, duties = {}, opts = {}) => unknownDayMax(unknown, opts.made || duties, { postFlightMin: opts.postFlightMin || 0, periodsOf: knownPeriods(duties, opts) });

// Assinatura (hash curto) de tudo o que decide a entrada derivada de um dia: a versão do motor, o contexto (pós-voo,
// tripulação, base desse dia) e os campos dos serviços. Muda qualquer um → a entrada recalcula-se (auditoria A-174).
const djb2 = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h.toString(36); };
const DUTY_SIG_FIELDS = ['report_time', 'block_off', 'block_on', 'sectors', 'flight_minutes', 'kind', 'signOff', 'special', 'legs', 'route', 'accommodation', 'splitBreakH', 'splitBreakStart', 'snap'];
const pickSig = (s) => (s ? DUTY_SIG_FIELDS.map((k) => (s[k] === undefined ? null : s[k])) : null);
export const dayLogSig = (d, { postFlightMin = 0, isPilot = false, base = null, cabinGapMin, splitAdminMin } = {}) =>
  djb2(JSON.stringify([ENGINE_VERSION, postFlightMin || 0, !!isPilot, base || null, cabinGapMin === undefined ? 'na' : cabinGapMin, splitAdminMin === undefined ? 'na' : splitAdminMin, pickSig(d), (d && Array.isArray(d.extra)) ? d.extra.map(pickSig) : null]));

// Assinatura dos 6 dias antes de `date` (para os prolongamentos: "não mais do que duas vezes em 7 dias").
const nbrSig = (duties, date) => {
  const [y, m, dd] = String(date).split('-').map(Number);
  const parts = [];
  // … e os 2 dias DEPOIS (2026-11-12): uma assistência que continua no dia seguinte, ou que acaba na apresentação de um voo
  // desse dia ("standby ceases when the crew member reports"), muda o registo deste.
  for (const k of [1, 2, 3, 4, 5, 6, -1, -2]) {
    const t = new Date(y, m - 1, dd - k, 12);
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const x = duties[iso];
    parts.push(x && !x.deleted ? [pickSig(x), x.snap || null, Array.isArray(x.extra) ? x.extra.map(pickSig) : null] : null);   // … e os outros serviços do dia (a assistência da véspera pode ser o 2.º)
  }
  return djb2(JSON.stringify(parts));
};

// Mantém as entradas FTL DERIVADAS (src:'duty') do `dayLog` em dia com as duties (escala):
//  • preenche os dias em FALTA (dispositivo novo / após reinstalar: as duties vêm do servidor, o dayLog é local);
//  • RECALCULA as derivadas cuja assinatura mudou — o motor foi corrigido, mudou o pós-voo, a base ou o tipo de
//    tripulante, ou a duty chegou do servidor diferente (auditoria A-174: só se preenchia, e os dias guardados
//    ficavam com o cálculo antigo para sempre);
//  • NUNCA toca nas entradas manuais (sem src 'duty').
// Idempotente: devolve a MESMA referência se nada mudar (não dispara re-render).
// `baseAt(date)` (linha do tempo do contrato, 2026-11-03) = a base EM VIGOR nesse dia — uma
// transferência não muda o "na base / fora" (12 h / 10 h, ORO.FTL.235) dos dias antigos.
export const reconcileDayLog = (duties = {}, dayLog = {}, { postFlightMin = 0, isPilot = false, base = null, baseAt = null, cabinGapMin, splitAdminMin, unknown = null } = {}) => {
  let next = dayLog, changed = false;
  const put = (date, entry) => { if (!changed) { next = { ...dayLog }; changed = true; } if (entry) next[date] = entry; else delete next[date]; };
  // OS CÓDIGOS QUE A APP NÃO CONHECE (camada 2, sessão Fable 5.2, 2026-11-17 — ftl/unknownCodes.js). Um evento com horas que a
  // app não sabe ler pode ser um serviço: para o ORO.FTL.210 conta, no mínimo, nada e, no máximo, a sua duração fora do que já
  // é serviço (sem as duas horas, o tempo que pode ter ocupado — `unknownLoose`, 2026-12-24). Vai no `servicoMaxMin` do dia local (a maquinaria dos serviços sem apresentação: só o máximo passa → "incerto"),
  // com `unkMin`/`unkCodes` para se dizer de onde vem. Um dia SÓ com códigos novos fica com uma entrada própria (src 'unknown':
  // 0 de serviço e de voo), que sai quando o código deixa de vir. `unknown` = { 'AAAA-MM-DD': [{ code, start, end }] }.
  // … e OS SERVIÇOS A QUE FALTAM HORAS (ponto 3 — sem fim, sem início, sem horas): o dia já não se perde. Contam do mesmo modo
  // (`missN` = quantos nesse dia), e o tempo de voo que a escala não diz vai em `vooMaxMin` (um código pode ser um voo).
  const unk = unknownDays(unknown, duties, { postFlightMin, isPilot, base, baseAt: typeof baseAt === 'function' ? baseAt : null, cabinGapMin, splitAdminMin });
  const uSig = (date) => (unk[date] ? `|u${djb2(JSON.stringify([unk[date].min, unk[date].codes, !!unk[date].spill, unk[date].miss || 0, unk[date].voo || 0].concat(unk[date].loose ? ['L'] : [], unk[date].missV ? ['V'] : [], ['c24'])))}` : '');
  const withUnk = (entry, u, date) => {
    if (!u) return entry;
    const o = { ...entry };
    // (Revisão independente, 2026-12-24: o dia local tem 24 h — `capDayMax`. O máximo que a entrada já traz pode ser tempo que o código também ocupa.)
    if (u.min > 0) { const sure = entryMin(entry, 'servico'), cur = typeof entry.servicoMaxMin === 'number' ? entry.servicoMaxMin : sure; o.servicoMaxMin = capDayMax(date, cur, u.min, { nextMin: entry.servicoNextMin || 0, sureMin: sure, readings: !!entry.servicoMaxReadings }); o.unkMin = u.min; }
    if (u.codes.length) o.unkCodes = u.codes;
    if (u.miss) o.missN = u.miss;
    if (u.voo) o.vooMaxMin = entryMin(entry, 'voo') + u.voo;
    if (u.missV) o.vooMiss = true;   // o máximo de voo vem também de um serviço a que faltam horas (dizem-se as duas razões)
    if (u.spill) o.unkSpill = true;
    if (u.loose) o.unkLoose = true;   // um código sem as duas horas: o máximo é uma convenção (diz-se no ecrã)
    return o;
  };
  const done = new Set();
  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    const cur = dayLog[date];
    if (cur && cur.src !== 'duty' && cur.src !== 'unknown') continue;          // manual → nunca se toca
    const baseD = typeof baseAt === 'function' ? baseAt(date) : base;
    const sig = dayLogSig(d, { postFlightMin, isPilot, base: baseD, cabinGapMin, splitAdminMin }) + uSig(date);
    // Um prolongamento (205(d)) depende também dos 6 dias antes (os "2 em 7 dias"): recalcula se eles mudarem.
    const nsig = nbrSig(duties, date);
    done.add(date);
    if (cur && cur.src === 'duty' && cur.sig === sig && cur.nsig === nsig) continue;   // já em dia
    // Um dia pode ter N períodos de serviço (210 conta por serviço): primária + `extra`.
    const primary = {
      report_time: d.report_time, block_off: d.block_off, block_on: d.block_on,
      sectors: d.sectors, flight_minutes: d.flight_minutes, kind: d.kind, signOff: d.signOff, special: d.special,
      legs: d.legs, route: d.route, accommodation: d.accommodation,   // legs/rota p/ split+base/fora; alojamento p/ 220 d/e
      snap: d.snap || null,                                           // a escala publicada: o plano do 205(d)
    };
    const entry = dayFtlFromDuties([primary, ...((d.extra && d.extra.length) ? d.extra : [])], { postFlightMin, isPilot, base: baseD, date, cabinGapMin, splitAdminMin, duties });
    if (!entry) { done.delete(date); if (cur && cur.src === 'duty') put(date, null); continue; }   // já não há nada para contar → sai a derivada antiga
    // Depende dos dias antes (prolongamento: os 2 em 7; aclimatação: o Quadro 1; a assistência da véspera, que pode entrar na
    // escala depois deste dia já estar calculado) → guarda-se sempre a assinatura deles.
    put(date, withUnk({ ...entry, sig, nsig }, unk[date], date));
  }
  // Os dias só com códigos novos (sem serviço que se conte), e os que deixaram de os ter.
  for (const date in unk) {
    if (done.has(date)) continue;
    const cur = dayLog[date], u = unk[date];
    if (cur && cur.src !== 'duty' && cur.src !== 'unknown') continue;          // manual
    const sig = `unk${ENGINE_VERSION}${uSig(date)}`;
    if (cur && cur.src === 'unknown' && cur.sig === sig) continue;
    put(date, withUnk({ src: 'unknown', engineVer: ENGINE_VERSION, servicoMin: 0, servico: 0, vooMin: 0, voo: 0, sig }, u, date));
  }
  for (const date in dayLog) { const cur = dayLog[date]; if (cur && cur.src === 'unknown' && !unk[date] && !done.has(date)) put(date, null); }
  return next;
};

// Índice de risco de fadiga (consultivo) a partir de um resultado de computeDuty.
// `restMin` = o repouso que houve ANTES deste serviço, quando se sabe (data/today.js · restBeforeSure); null = não conta. Até 2026-12-24 entrava
// por omissão o mínimo da lei a seguir ao serviço, e uma noite fora da base somava sempre 10 pontos. `consecutiveDisruptive`
// = dias disruptivos seguidos (ex.: de computeRestSequence) — 0 se não fornecido.
export const fatigueFromDuty = (d, { restMin = null, consecutiveDisruptive = 0 } = {}) => {
  if (!d || !d.fdp) return null;
  return computeFatigue({
    reportMin: d.reportMin, endMin: d.endMin, sectors: d.sectors,
    maxFdpMin: d.fdp.maxFdpMin, actualFdpMin: d.fdp.actualFdpMin,
    restMin,
    consecutiveDisruptive,
  });
};

// A fadiga de um PSV do dia que pode juntar vários serviços (2026-12-24): o mesmo modelo, com o PERÍODO INTEIRO — da apresentação do primeiro aos
// calços do último voo, os setores todos e o máximo desse período. `block` = { psv, members } (dayFtlFromDuties, `withBlocks`); `restMin` como em
// `fatigueFromDuty`. Sem PSV → null. Um serviço sozinho dá o mesmo que `fatigueFromDuty` (golden).
// (3.ª revisão independente, 2026-12-27.) Um PSV de 24 h ou mais ("24:10") não é uma hora do relógio: lia-se vazio, e a fadiga saía "baixa". Dá a
// volta inteira ao relógio: apanha toda a janela de baixo ritmo (WOCL), que das 00:30 às 00:40 pelo relógio não apanhava.
const longHhmm = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
export const fatigueFromBlock = (block, { restMin = null } = {}) => {
  const psv = block && block.psv, members = (block && block.members) || [];
  if (!psv || psv.fdp === false || psv.max == null || psv.result == null || !members.some((m) => isFdpDuty(m))) return null;
  // … e um período que passa das 24 h no relógio e não no tempo real (acaba num fuso a leste): conta até onde o tempo real chega.
  const rep = parseHhmm(psv.start), actual = longHhmm(psv.result), end = parseHhmm(psv.end);
  const turned = rep != null && end != null && actual != null && actual - ((((end - rep) % 1440) + 1440) % 1440) > 720;
  return computeFatigue({
    reportMin: rep, endMin: actual >= 1440 && rep != null ? (rep + 1439) % 1440 : turned ? (rep + actual) % 1440 : end, sectors: psv.sectors,
    maxFdpMin: parseHhmm(psv.max), actualFdpMin: actual, restMin,
  });
};

export {
  computeFdp, computeFdpByBand, computeRest, computeFlightTime, flightYearWindow, computeDutyTime, validateLimits, limitsAround, sumCalendarYearMin,
  validateDuty, validateRest, isNightDuty, overlapsWOCL,
  computeAcclimatisation, computeDiscretion,
  computeInflightRest, computeFlightCrewFdp, computeStandby, computeReducedRest, computeTimeZoneRest,
  computeDelayedReporting, computeExtensionUsage, classifyDisruptive, computeRestSequence, computeRecovery, localNightsIn, nthLocalNightEnd,
  computeFatigue,
  withinBand, fmtBandRange, bandRangeMins, splitCountedBreakMin, splitAccLevel, isFdpDuty,
  DUTY_WINDOWS, FLIGHT_WINDOWS, QUADRO1_DIFF, QUADRO1_ELAPSED, TZ_REST_DIFF, TZ_REST_ELAPSED,
};
export * from './utils/time';
