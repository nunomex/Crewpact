// Importação de escala: atividade do calendário (getDutiesInRange) → linha de `duty`
// (tabela `duties`), e validação prospetiva (legalidade do PSV + impacto nos
// acumulados 210). Módulo PURO (sem expo-calendar) — testável por golden.
import { dayFtlFromDuties, limitsAround, ftlForDuty, fatigueFromDuty, reconcileDayLog, legsBroken } from '../ftl';
import { classify, missingOf, lostData } from './rosterDiff';
import { airportCoord } from './airports';
import { simulateDuty, SIM_RULES, placeGapIssues } from './simulation';
import { recoveryIssues, restTimeline } from './today';
import { wdLong } from './escalaDay';

// `missingOf` (o que falta a um serviço lido) e `lostData` (a releitura que perdeu horas) vivem em ./rosterDiff — a deteção das
// alterações segue a mesma regra que a importação.
export { missingOf, lostData } from './rosterDiff';

// Estado de um candidato do import (à prova de falha), SEM dinheiro — partilhado pela folha "Confirmar
// import" e pelo 7.º passo da configuração (2026-11-03), para as duas nunca divergirem:
//   removed = cancelado (ausência no feed)   ·   info  = não-voo (entra, sem per-diem)
//   unc     = ENTRA INCERTO (sessão Fable 5.2, ponto 3, 2026-11-18 — antes 'fix': ficava de fora até ser corrigido à mão, e o dia
//             perdia-se; pela regra "só o calendário" nada se corrige à mão): o motor conta-o com as duas pontas
//             (ftl/unknownCodes.js) e o que falta tem de vir do calendário. Voo sem rota ou com aeroporto desconhecido (reason 'route'), ou um serviço do dia
//             sem horas que a lei precisa — não-voo sem início/fim ('start'/'end'), voo sem as horas das pernas ('times')
//   ready   = voo com rota reconhecida → entra (e conta para o per-diem)
export const routeAirports = (route) => String(route || '').split(/[^A-Za-z]+/).map((x) => x.toUpperCase()).filter(Boolean);
// O ARQUIVO DAS MUDANÇAS (a prova do SNC/RDP e das correções das horas — data/disruption.js, data/ftlRecord.js): a entrada de uma
// mudança confirmada, ou null. Só o que se lê dos dois lados: um serviço guardado com apresentação e um candidato com
// apresentação e fim. Um candidato a que faltam horas (ou que fica de fora) não é prova de nada (2.ª revisão, achado 1: um
// escritório sem fim que passava à frente do voo do dia criava um RDP "certo").
export const archiveEntry = (c, prev, detectedAt, src) => {
  if (!c || c.action === 'delete' || (c.status !== 'changed' && c.status !== 'conflict')) return null;
  if (!prev || prev.deleted || !prev.report_time) return null;
  const d = c.duty || {};
  if (c.keep || !d.report_time || !d.block_on) return null;
  return {
    id: `rl${Date.now().toString(36)}`, dutyDate: d.duty_date, detectedAt, source: src,
    route: d.route || prev.route || null,
    before: { report: prev.report_time || null, end: prev.block_on || null, sectors: prev.sectors ?? null, kind: prev.kind || 'flight' },
    after: { report: d.report_time || null, end: d.block_on || null, sectors: d.sectors ?? null, kind: c.kind || 'flight' },
  };
};
export const candidateKind = (c) => {
  if (c.action === 'delete') return { kind: 'removed', badAp: null, reason: null };
  if (c.keep) { const d0 = c.duty || {}; const m0 = [{ ...d0, kind: c.kind || d0.kind }, ...(Array.isArray(d0.extra) ? d0.extra : [])].map(missingOf).find(Boolean); return { kind: 'keep', badAp: null, reason: m0 || null }; }
  const d = c.duty || {};
  const svcs = [{ ...d, kind: c.kind || d.kind }, ...(Array.isArray(d.extra) ? d.extra : [])];
  for (const s of svcs) { const m = missingOf(s); if (m) return { kind: 'unc', badAp: null, reason: m }; }
  if ((c.kind || d.kind) !== 'flight') return { kind: 'info', badAp: null, reason: null };
  const aps = routeAirports(d.route);
  if (aps.length < 2) return { kind: 'unc', badAp: null, reason: 'route' };
  const bad = aps.find((a) => airportCoord(a) == null);
  return bad ? { kind: 'unc', badAp: bad, reason: 'route' } : { kind: 'ready', badAp: null, reason: null };
};
// O dia ENTRA INCERTO: falta-lhe um dado (o 'unc' de cima) ou as horas dos voos não batem certo (parte antes de o anterior chegar, ou 10 h e
// mais em terra). Estas não se corrigem à mão (a C de design/rever-escala-3.html, 2026-12-26): o dia espera pelo calendário, como os outros.
export const goesUncertain = (c) => !!c && c.action !== 'delete' && !c.keep && (candidateKind(c).kind === 'unc'
  || !!(c.prospect && (c.prospect.issues || []).some((i) => i.type === 'fdpUncertain' && (i.unknowns || []).includes('legTimes'))));

// Pernoita = NOITE FORA DA BASE (Art. 39 pilotos / Art. 56 cabine): uma duty de VOO acaba
// num aeroporto ≠ base do tripulante → dormes fora → pernoita. Sem base OU sem rota conhecida
// → RECURSO pela PARIDADE dos setores (ímpar = acabas fora). `route`="LIS-OPO-LIS"; `base`=IATA.
// (Substitui a antiga regra-do-utilizador por paridade, que contava a dobrar os dias de regresso.)
export const isNightStop = (route, base, sectors) => {
  const aps = String(route || '').split(/[^A-Za-z]+/).map((s) => s.toUpperCase()).filter(Boolean);
  const b = String(base || '').trim().toUpperCase();
  if (b && aps.length >= 2) return aps[aps.length - 1] !== b;   // último aeroporto ≠ base → pernoita
  return Number(sectors) % 2 === 1;                              // recurso: paridade
};

// Serviço-irmão (forma de `extra`): normaliza uma duty-row para os campos de um serviço do dia.
// Partilhado por buildImportCandidates (merge do sheet) e buildIncoming (merge da auto-deteção).
const isoOfDate = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
// Leva também o que o tripulante escreveu na correção da folha (papel, folga trabalhada, alojamento e a marca `edited`): um
// serviço corrigido que passa a extra (promoteMissing) não perde o que lá ficou escrito.
const svcFields = (d) => ({ report_time: d.report_time || null, block_off: d.block_off || null, block_on: d.block_on || null, sectors: d.sectors || 0, flight_minutes: d.flight_minutes || 0, route: d.route || null, kind: d.kind || 'flight', nightStop: !!d.nightStop, signOff: d.signOff || null, legs: d.legs || null, special: d.special || null, ...(d.eLearning ? { eLearning: true } : {}), ...(d.officeType ? { officeType: d.officeType } : {}), ...(d.role ? { role: d.role } : {}), ...(d.dayOffWorked ? { dayOffWorked: d.dayOffWorked } : {}), ...(d.accommodation ? { accommodation: d.accommodation } : {}), ...(d.edited ? { edited: true } : {}) });

// Atividade { dateISO, sectors, legs:[{ flightNo, report, depTime, arrTime, startDate, endDate, depAirport, arrAirport, dh? }] }
// → { duty_date, kind, report_time, block_off, block_on, sectors, flight_minutes, route, signOff, legs }.
// POSICIONAMENTO (pernas `dh`, auditoria A-224/A-225/A-263): ORO.FTL.215 — antes de operar conta como PSV mas NÃO como setor;
// o tempo todo conta como serviço. 105(12): o PSV acaba no fim do último setor em que o tripulante desempenha funções; 105(13):
// tempo de voo é o das pernas operadas. Por isso: setores e tempo de voo só das pernas operadas; `block_on` = calços do último
// setor operado; um DH DEPOIS dele estende o SERVIÇO até à sua chegada (`signOff`, o fim do período de serviço). Só DH →
// serviço 'positioning'. `route` = cadeia de aeroportos perna a perna, com o DH (a localização: onde se dorme, a pernoita); se
// as pernas não encadeiam, null (a corrigir — o per-diem não se calcula sobre um setor que não existe, A-226).
export const dutyFromActivity = (act, base = null) => {
  if (!act || !Array.isArray(act.legs) || !act.legs.length) return null;
  const legs = act.legs;
  const first = legs[0];
  const op = legs.filter((l) => !l.dh);
  const lastOp = op.length ? op[op.length - 1] : null;
  const legMin = (l) => ((l.endDate && l.startDate) ? Math.max(0, Math.round((new Date(l.endDate) - new Date(l.startDate)) / 60000)) : 0);
  const flightMin = op.reduce((s, l) => s + legMin(l), 0);
  let chain = [first.depAirport];
  for (const l of legs) {
    if (l.depAirport !== chain[chain.length - 1]) { chain = null; break; }
    chain.push(l.arrAirport);
  }
  const route = chain && chain.length >= 2 && chain.every((c) => c && c !== '—') ? chain.join('-') : null;
  const kind = op.length ? 'flight' : 'positioning';
  const sectors = op.length;
  // `needsFix: 'legs'` (PDF: as pernas do bloco do dia não batem certo): as horas lidas FICAM e o serviço entra — o motor dá-o
  // como incerto (ftl legsBroken) e a folha deixa corrigi-lo.
  const timesOk = (!act.needsFix || act.needsFix === 'legs') && legs.every((l) => l.depTime && l.arrTime);
  const lastLeg = legs[legs.length - 1];
  const dhAfter = lastOp && lastLeg !== lastOp && lastLeg.dh;
  return {
    duty_date: act.dateISO,
    kind,
    report_time: first.report || null,   // apresentação REAL do evento (null → o user preenche; nunca dep − 1 h)
    block_off: timesOk ? (first.depTime || null) : null,                  // 1.º off-block (o DH antes também: o serviço já começou)
    block_on: timesOk ? ((lastOp || lastLeg).arrTime || null) : null,     // calços do último setor OPERADO
    ...(timesOk && dhAfter && lastLeg.arrTime ? { signOff: lastLeg.arrTime } : {}),   // DH depois: o serviço acaba à chegada (215(b))
    sectors,
    flight_minutes: timesOk ? flightMin : 0,
    route,
    // Pernoita = NOITE FORA DA BASE (Art. 39/56): o serviço acaba num aeroporto ≠ base. Sem base/rota → recurso pela paridade
    // dos setores. O posicionamento que acaba fora também (cabine Cl. 56.ª: "em voo, formação e outras funções"; pilotos Art.
    // 44.º: "posicionamentos com paragens noturnas"; auditoria A-033/A-274, bloco 6) — mas só com a base e a rota (sem setores
    // operados, a paridade não diz nada).
    nightStop: kind === 'flight' ? isNightStop(route, base, sectors) : (!!(base && route) && isNightStop(route, base, sectors)),
    // Legs com nº de voo (p/ o reconcile "ao vivo"). Forma leve e serializável (JSON):
    // só o essencial por leg — flightNo + aeroportos + horas planeadas (+ `dh` no posicionamento).
    legs: legs.map((l) => ({ flightNo: l.flightNo || null, dep: l.depAirport, arr: l.arrAirport, off: timesOk ? (l.depTime || null) : null, on: timesOk ? (l.arrTime || null) : null, offZ: timesOk ? (l.depTimeZ || null) : null, onZ: timesOk ? (l.arrTimeZ || null) : null, ...(l.dh ? { dh: true } : {}) })),
  };
};

// Validação prospetiva LEVE (legalidade do PSV + os períodos do ORO.FTL.210 que contêm o dia). A importação usa agora a
// verificação completa da Simulação (simulateDuty, em buildImportCandidates); esta fica para quem só precisa do leve.
export const prospectiveDuty = (duty, dayLog = {}, ref = null, postFlightMin = 0, isPilot = false, base = null, { cabinGapMin, splitAdminMin, duties = null } = {}) => {
  // Um dia pode ter N períodos de serviço (210 conta por serviço): inclui os `extra` do candidato.
  // `base` → repouso 12h/10h por localização real (ORO.FTL.235) e a fronteira rest/split.
  const ftl = dayFtlFromDuties([duty, ...((duty.extra && duty.extra.length) ? duty.extra : [])], { postFlightMin, isPilot, base, date: duty.duty_date || null, cabinGapMin, splitAdminMin, duties }); // { psv, servico, voo, rest, parts } ou null
  if (!ftl) return { ok: null, fdpOver: false, servico28: 0, voo28: 0, issues: [] };
  const refDate = ref || (duty.duty_date ? new Date(duty.duty_date + 'T12:00:00') : new Date());
  const hypo = { ...dayLog, [duty.duty_date]: ftl }; // dayLog hipotético com a duty incluída
  const wins = limitsAround(hypo, duty.duty_date || isoOfDate(refDate));
  const duty28 = wins.find((w) => w.key === 'servico' && w.id === '28d');
  const flight28 = wins.find((w) => w.key === 'voo' && w.id === '28d');
  const issues = [];
  if (ftl.psv.over) issues.push({ type: 'fdp' });
  // "A lei é que manda": sem um facto de que a lei precisa, nem "dentro" nem "excede" — incerto, com o que falta.
  else if (ftl.psv.uncertain) issues.push({ type: 'fdpUncertain', unknowns: ftl.psv.unknowns || [] });
  for (const w of wins) if (w.over) issues.push({ type: 'limit', key: w.key, id: w.id, doneMin: w.doneMin, limitMin: w.limitMin, overMin: w.overMin, from: w.from, to: w.to });
  const d = ftlForDuty(duty, { postFlightMin, isPilot, base, date: duty.duty_date || null, cabinGapMin, splitAdminMin, duties });
  if (d && d.isFdp && d.fdp && d.fdp.stdbyOver) issues.push({ type: 'standby', kind: d.fdp.stdbyOverKind });
  if (ftl.psv && ftl.psv.sbOver) issues.push({ type: 'standby', kind: 'maxStandby' });   // standby em casa > 16 h (225(b)(1))
  const fatigue = d && d.isFdp ? fatigueFromDuty(d) : null;
  return {
    ok: issues.length === 0,
    fdpOver: ftl.psv.over,
    servico28: duty28 ? duty28.done : 0,
    voo28: flight28 ? flight28.done : 0,
    fatigue,
    issues,
  };
};

// ── Importação de escala (Fase 2) ─────────────────────────────────────────────
// Duty SEM-VOO do calendário/PDF { dateISO, start, end, kind } → linha de duty. O kind
// já vem do item (rosterCodes, por companhia). Sem setores/voo. `end` null (o PDF não o trouxe) → `block_on` null → o
// candidato fica a corrigir (missingOf), nunca pronto e fora dos 210 (A-220).
export const dutyFromNonFlight = (it, base = null) => {
  if (!it || !it.dateISO) return null;
  return {
    duty_date: it.dateISO,
    kind: it.kind || null,
    report_time: it.start || null,
    block_off: null,
    block_on: it.end || null,
    sectors: 0,
    flight_minutes: 0,
    route: it.route || null,
    // Posicionamento que acaba fora da base = noite fora (Cl. 56.ª; Art. 44.º — bloco 6, L13). Só com a base e a rota.
    ...(it.kind === 'positioning' && base && it.route && isNightStop(it.route, base, 0) ? { nightStop: true } : {}),
    // Sinais de €€ do AE lidos do calendário/PDF (e-learning paga 0 · OFC8 paga 3 NS).
    ...(it.eLearning ? { eLearning: true } : {}),
    ...(it.officeType ? { officeType: it.officeType } : {}),
  };
};

// (rangeFromOption REMOVIDO 2026-07-10: o seletor 14/28/mês morreu — a janela do import é
//  única e vive no RosterImportSheet (−12 meses → fim do mês seguinte); a deteção automática
//  tem a sua própria janela explícita no App.js. Um helper partilhado com semânticas
//  divergentes já causou uma regressão hoje — não voltar a criá-lo.)

// O serviço do dia a que falta uma hora passa para a frente (primário): é esse que a folha abre para corrigir. A ordem dos
// serviços do dia não muda as contas (o motor ordena-os pela apresentação).
export const promoteMissing = (duty, kind) => {
  if (!duty || !Array.isArray(duty.extra) || !duty.extra.length) return { duty, kind };
  // Depois, o serviço cujas pernas não batem certo (ftl legsBroken): entra na mesma, mas é esse que a folha abre para corrigir.
  // Primeiro o que tem uma hora em falta (esse bloqueia a importação), em qualquer serviço do dia; só depois o das pernas.
  const brk = (s) => !!s && legsBroken(s.legs, { date: duty.duty_date || null, report: s.report_time || null });
  if (missingOf({ ...duty, kind })) return { duty, kind };
  let i = duty.extra.findIndex((e) => missingOf(e));
  if (i < 0) { if (brk({ ...duty, kind })) return { duty, kind }; i = duty.extra.findIndex((e) => brk(e)); }
  if (i < 0) return { duty, kind };
  const ex = duty.extra[i];
  const prim = svcFields({ ...duty, kind });
  const extra = duty.extra.slice(); extra[i] = prim;
  const next = { duty_date: duty.duty_date, ...svcFields(ex), extra };
  return { duty: next, kind: ex.kind || 'flight' };
};

// A versão da LEITURA da escala que gravou o snap (revisão do bloco 4, E7): 2 = o agrupamento pelo repouso mínimo, o DH como
// perna. Um snap sem versão foi gravado por uma leitura anterior — a mesma escala pode ter ficado agrupada de outra maneira.
export const READER_VERSION = 2;
// O snap (a escala publicada, base do 3-vias e o plano do ORO.FTL.205(d)) — o mesmo no gravar e na verificação (E4: sem ele,
// um prolongamento planeado na escala era julgado "excede"). Leva o fim do DH lido (`signOff`, E6) e a versão da leitura.
// Leva também as PERNAS e o tempo de voo publicados (2026-11-11): sem eles, a mudança de uma perna do meio não se detetava na
// sincronização (data/rosterDiff.js legDiffs). A versão da leitura não muda — o agrupamento é o mesmo; um snap sem `legs` é
// anterior e trata-se em rosterDiff.js (withLateKeys).
const snapOfCandidate = (c) => {
  const d = c.duty || {};
  const snap = { report_time: d.report_time, block_off: d.block_off, block_on: d.block_on, route: d.route, sectors: d.sectors, kind: c.kind || d.kind || 'flight', officeType: d.officeType || null, eLearning: !!d.eLearning, signOff: d.signOff || null, flight_minutes: d.flight_minutes || 0, legs: d.legs || null, v: READER_VERSION };
  // O snap é a escala como foi PUBLICADA: sem o que o tripulante escreveu (papel, folga trabalhada, alojamento, a marca).
  if ((d.extra || []).length) snap.extra = (d.extra || []).map(({ source: _s, edited: _e, role: _r, dayOffWorked: _w, accommodation: _a, ...f }) => f);
  return snap;
};

// CASAR os serviços lidos com os guardados: o que o tripulante registou num serviço — papel, folga trabalhada, casos especiais,
// alojamento — segue ESSE serviço, seja ele o principal ou um extra do dia (riscos R10/R11 do bloco 4).
//   1.º o mesmo serviço (`sameSvc`: a mesma apresentação, ou a mesma saída e rota);
//   2.º por TIPO: se sobra UM lido e UM guardado desse tipo, é o mesmo serviço com a hora mudada; com mais de um de cada
//       lado não se adivinha (ficam sem par);
//   3.º o principal lido sem par e o principal guardado sem par: o principal substitui o principal, como sempre foi.
// Devolve, para cada serviço lido (0 = o principal), o guardado que lhe corresponde ou null.
const svcKindOf = (x) => (x && x.kind) || 'flight';
const splitExisting = (existing) => {
  const stored = existing && !Array.isArray(existing) && !existing.deleted ? existing : null;
  const existingExtra = Array.isArray(existing) ? existing : (stored && Array.isArray(stored.extra) ? stored.extra : []);
  return { stored, existingExtra };
};
const matchStored = (readAll, stored, existingExtra) => {
  const pool = [...(stored ? [stored] : []), ...existingExtra.filter((x) => x && x.source !== 'manual')];
  const wasOf = new Array(readAll.length).fill(null);
  const used = new Set();
  readAll.forEach((r, i) => { const w = pool.find((x) => !used.has(x) && sameSvc(x, r)); if (w) { wasOf[i] = w; used.add(w); } });
  for (const k of new Set(readAll.map(svcKindOf))) {
    const fr = readAll.map((_, i) => i).filter((i) => !wasOf[i] && svcKindOf(readAll[i]) === k), fs = pool.filter((x) => !used.has(x) && svcKindOf(x) === k);
    if (fr.length === 1 && fs.length === 1) { wasOf[fr[0]] = fs[0]; used.add(fs[0]); }
  }
  if (!wasOf[0] && stored && !used.has(stored)) { wasOf[0] = stored; used.add(stored); }
  return wasOf;
};
// O que está GUARDADO em cada serviço lido (0 = o principal): { role, dayOffWorked, special, accommodation } ou null. A folha
// usa-o para abrir a correção já com o que lá está (assim, esvaziar um campo é apagá-lo) e a verificação para contar com os
// casos especiais e o alojamento que o tripulante já registou.
export const storedFacts = (c, existing = null) => {
  const d = (c && c.duty) || {};
  const { stored, existingExtra } = splitExisting(existing);
  const readAll = [{ ...d, kind: c.kind || d.kind }, ...(d.extra || [])];
  return matchStored(readAll, stored, existingExtra).map((w) => (w ? { role: w.role || null, dayOffWorked: w.dayOffWorked || null, special: w.special || null, accommodation: w.accommodation || false } : null));
};

// O DIA tal como ficará gravado se o candidato for aplicado (para a verificação cumulativa). Com o dia guardado (`existing`),
// cada serviço leva os casos especiais e o alojamento guardados no seu par — menos os que passaram pela correção da folha
// (`edited`): nesses manda o que lá ficou escrito.
const dayOfCandidate = (c, existing = null) => {
  const d = c.duty || {};
  const facts = existing ? storedFacts(c, existing) : [];
  const withFacts = (svc, f) => ((!f || svc.edited) ? svc : { ...svc, special: svc.special || f.special || null, ...((svc.accommodation || f.accommodation) ? { accommodation: svc.accommodation || f.accommodation } : {}) });
  const out = { kind: c.kind || d.kind || 'flight' };
  for (const k of ['report_time', 'block_off', 'block_on', 'sectors', 'flight_minutes', 'route', 'nightStop', 'signOff', 'legs', 'special', 'accommodation', 'eLearning', 'officeType']) if (d[k] !== undefined) out[k] = d[k];
  out.snap = snapOfCandidate(c);
  out.extra = Array.isArray(d.extra) && d.extra.length ? d.extra.map((e, i) => withFacts(e, facts[i + 1])) : null;
  return (!d.edited && facts[0]) ? withFacts(out, facts[0]) : out;
};

// Candidatos de importação: atividades (voos) + duties SEM-VOO do calendário.
// Cada candidato: { duty (com kind), kind, status: 'ok'|'warn'|'exists', exists,
// prospect, selected }. Default SEGURO: um dia que já tenha duty → status 'exists'
// e selected=false (MANTÉM o manual). O utilizador marca para o calendário substituir
// (com confirmação na UI). Ordenado por data. Módulo PURO.
// `baseAt(date)` (linha do tempo do contrato, 2026-11-03): a leitura vai 12 meses para trás — cada
// serviço usa a base EM VIGOR no seu dia (pernoita e repouso 12 h/10 h). Sem ela, vale `base`.
// VERIFICAÇÃO (auditoria A-254, bloco 4): cada candidato passa pela MESMA verificação da Simulação (simulateDuty — PSV,
// repouso antes e depois, recuperação, noites seguidas, todos os períodos do 210), numa escala que já tem os OUTROS
// candidatos desta leitura (na 1.ª leitura não há nada guardado, e 24 dias seguidos davam 0 avisos) e com o pós-voo do perfil.
export const buildImportCandidates = ({ activities = [], nonflights = [], duties = {}, dayLog = {}, window = null, base = null, baseAt = null, isPilot = false, cabinGapMin, splitAdminMin, postFlightMin = 0, unknown = null } = {}) => {
  const bAt = (date) => (typeof baseAt === 'function' ? baseAt(date) : base);
  const out = [];
  const inDates = new Set();
  const byDate = new Map();   // dia → candidato primário (p/ empilhar 2.º+ FDP do mesmo dia)
  const make = (duty, kind) => {
    if (!duty) return null;
    duty.kind = kind;
    const date = duty.duty_date;
    inDates.add(date);
    // 2.º+ atividade do MESMO dia nesta leitura → a EASA conta por serviço (210): EMPILHA como
    // `extra` no candidato primário (não sobrepõe).
    const prev = byDate.get(date);
    if (prev) {
      prev.duty.extra = [...(prev.duty.extra || []), svcFields(duty)];
      prev.multi = (prev.duty.extra.length + 1);
      return null;   // já está em `out`; não cria novo candidato
    }
    const cand = { duty, kind, status: 'ok', exists: false, diff: [], prospect: null, selected: true, action: 'save' };
    byDate.set(date, cand);
    return cand;
  };
  for (const act of activities) { const d = dutyFromActivity(act, bAt(act && act.dateISO)); const c = make(d, d ? d.kind : 'flight'); if (c) out.push(c); }
  for (const nf of nonflights) { const c = make(dutyFromNonFlight(nf, base), nf.kind); if (c) out.push(c); }
  // O serviço a que falta uma hora vai para a frente; EXISTE → classify a 3 vias (changed/conflict/same).
  for (const c of out) {
    const p = promoteMissing(c.duty, c.kind);
    c.duty = p.duty; c.kind = p.kind; c.duty.kind = p.kind;
    const ex = duties[c.duty.duty_date];
    c.exists = !!(ex && !ex.deleted);
    if (c.exists) { const cls = classify(ex, c.duty); c.status = cls.status; c.diff = cls.fields; c.selected = false; }
    c.keep = c.exists && lostData(c, ex);   // a leitura perdeu horas que a escala guardada tem → fica o guardado
  }
  verifyCandidates(out, { duties, dayLog, base, baseAt, isPilot, cabinGapMin, splitAdminMin, postFlightMin, unknown });
  // CANCELADOS (Fase 4): duties source=calendar, dentro da janela, que sumiram do calendário.
  // AUSÊNCIA é sinal FRACO (pode ser atraso/glitch do feed) e apagar é IRREVERSÍVEL (sem tombstone)
  // → vêm POR MARCAR (selected: false). O utilizador opta-in serviço-a-serviço (toca para apagar).
  // Manuais/PDF nunca entram aqui (só o feed vivo se cancela por ausência).
  if (window && window.start && window.end) {
    for (const date in duties) {
      const d = duties[date];
      if (!d || d.deleted || d.source !== 'calendar') continue;
      if (date < window.start || date > window.end) continue;
      if (inDates.has(date)) continue;
      const kind = d.kind || 'flight';
      out.push({ duty: { ...d, duty_date: date, kind }, kind, status: 'removed', exists: true, diff: [], selected: false, action: 'delete' });
    }
  }
  return sortCandidates(out);
};

// A ORDEM da folha: cancelado → conflito → alterado → com aviso → novo → relido → igual; dentro de cada, por data. Corre na
// leitura e depois de cada correção (um aviso novo que a correção cria sobe para junto dos outros avisos).
const CAND_PRIO = { removed: 0, conflict: 1, changed: 2, warn: 3, ok: 4, refresh: 5, same: 6 };
export const sortCandidates = (list = []) => list.sort((a, b) => ((CAND_PRIO[a.status] ?? 9) - (CAND_PRIO[b.status] ?? 9)) || (a.duty.duty_date < b.duty.duty_date ? -1 : a.duty.duty_date > b.duty.duty_date ? 1 : 0));

// As SECÇÕES da janela "Rever a escala" (R1, design/janela-sincronizar.html, 2026-11-14 — golden em scripts/import.test.js):
// pelo que é preciso fazer. "A corrigir" primeiro (só entra depois de corrigido; ganha a qualquer estado) · o que mudou (alterado
// e o que editaste) · o novo (com ou sem aviso) · o que deixou de aparecer · o relido com a regra nova. Os iguais não aparecem;
// secções vazias também não. Dentro de cada uma, pela data. `multiMonth` (H2 + V1, design/janela-sincronizar-3.html): a secção
// passa de um mês para o outro → a janela põe uma linha com o mês antes de cada mês (o dia vai dentro do quadradinho).
const SECTION_OF = { changed: 'changed', conflict: 'changed', ok: 'new', warn: 'new', removed: 'removed', refresh: 'refresh' };
const SECTION_ORDER = ['fix', 'changed', 'new', 'removed', 'refresh'];
export const importSections = (cands = []) => {
  const by = {};
  for (const c of cands) {
    if (!c || c.status === 'same') continue;
    const key = (goesUncertain(c) || candidateKind(c).kind === 'keep') ? 'fix' : (c.action === 'delete' ? 'removed' : SECTION_OF[c.status]);   // (a secção de cima: os incertos, a que falta um dado ou com horas que não batem certo)
    if (!key) continue;
    (by[key] = by[key] || []).push(c);
  }
  return SECTION_ORDER.filter((k) => by[k]).map((k) => {
    const items = by[k].slice().sort((a, b) => (a.duty.duty_date < b.duty.duty_date ? -1 : a.duty.duty_date > b.duty.duty_date ? 1 : 0));
    return { key: k, items, multiMonth: new Set(items.map((c) => String(c.duty.duty_date).slice(0, 7))).size > 1 };
  });
};

// "O QUE A APP LEU DO CALENDÁRIO" (L1 com os números em cima, design/lista-calendario.html, 2026-11-14 — golden em
// scripts/import.test.js): três números — voos · em terra (standby, escritório, formação, posicionamento: a cor lilás da Escala) ·
// de fora (o que a app não reconhece, kind 'other') — mais a folga à parte; e os eventos por dia, pela data. Cada dia diz o tipo
// principal (voo se houver um voo; senão em terra; senão folga; senão nada) e se tem alguma coisa de fora (o selo "!").
// `items` = o que `diagnoseEvents` devolve ({ title, dateISO, kind, route }).
export const diagSummary = (items = []) => {
  const out = { total: items.length, flights: 0, ground: 0, unknown: 0, off: 0, days: [] };
  const byDay = new Map();
  for (const it of items) {
    const k = it.kind;
    if (k === 'flight') out.flights++; else if (k === 'other') out.unknown++; else if (k === 'off') out.off++; else out.ground++;
    const iso = it.dateISO || '';
    if (!byDay.has(iso)) byDay.set(iso, []);
    byDay.get(iso).push(it);
  }
  out.days = [...byDay.keys()].sort().map((iso) => {
    const ev = byDay.get(iso);
    const has = (f) => ev.some(f);
    const main = has((e) => e.kind === 'flight') ? 'flight' : has((e) => e.kind && !['other', 'off', 'flight'].includes(e.kind)) ? 'ground' : has((e) => e.kind === 'off') ? 'off' : null;
    return { iso, events: ev, main, unknown: has((e) => e.kind === 'other') };
  });
  return out;
};

// A VERIFICAÇÃO cumulativa dos candidatos: a escala com tudo o que esta leitura aplica (o que não está igual, nem a corrigir,
// nem é um cancelado). Escreve em cada candidato o `prospect` e, nos novos, o estado 'warn'/'ok'. Corre na leitura e OUTRA VEZ
// quando um candidato é corrigido na folha (risco R8 do bloco 4: o corrigido entrava sem ser verificado com os outros, e os
// outros não viam o repouso ou os limites que ele muda). Devolve a mesma lista.
// `unknown` = os códigos que a app não conhece nesta leitura e fora da janela dela (camada 2): contam com as duas pontas.
export const verifyCandidates = (out = [], { duties = {}, dayLog = {}, base = null, baseAt = null, isPilot = false, cabinGapMin, splitAdminMin, postFlightMin = 0, unknown = null } = {}) => {
  const rc = { postFlightMin, isPilot, base, baseAt, cabinGapMin, splitAdminMin, unknown };
  for (const c of out) {
    if (c.action === 'delete') continue;
    c.prospect = null;
    if (!c.exists && c.status === 'warn') c.status = 'ok';
  }
  const applies = out.filter((c) => c.action !== 'delete' && c.status !== 'same' && !c.keep);   // (os incertos também: entram, e os outros dias veem-nos — ponto 3)
  if (applies.length) {
    const cum = { ...duties };
    for (const c of applies) cum[c.duty.duty_date] = dayOfCandidate(c, duties[c.duty.duty_date]);
    // Todos entram juntos: verifica-se cada DIA na escala completa (scope 'day'), com o dayLog e os avisos de recuperação dela
    // calculados uma só vez (uma leitura de 12 meses tem centenas de candidatos).
    const cumLog = reconcileDayLog(cum, dayLog, rc);
    const recovery = recoveryIssues(cum, { postFlightMin, base, baseAt, disruptiveType: null, unknown });
    const restLine = restTimeline(cum, { postFlightMin, isPilot, base, baseAt, unknown });
    for (const c of applies) {
      const date = c.duty.duty_date;
      const sim = { duty_date: date, ...dayOfCandidate(c, duties[date]) };
      sim.extra = sim.extra || [];
      c.prospect = simulateDuty(sim, { duties: cum, dayLog: cumLog, ...rc, mode: 'replace', scope: 'day', hypoLog: cumLog, recovery, restLine });
    }
    // Os avisos que esta leitura CRIA num dia que ela não aplica (um dia guardado, ou lido igual): passam para o candidato mais
    // perto (revisão do bloco 4, E5 — ex.: o serviço novo tira a recuperação e o "mais de 168 h" cai num dia já guardado; ou o
    // 3.º prolongamento em 7 dias passa a ser o de um dia guardado). Compara-se com a escala guardada.
    // (2.ª revisão independente, 2026-12-24.) Conta também o aviso que já lá estava como INCERTO e que a leitura torna CERTO. E o troço
    // que não se consegue conferir (`recoveryUnread`, um código sem as duas horas) vai UMA vez, no candidato mais perto do código entre os
    // que caem dentro do troço — estivesse ou não lá antes: quem aplica um serviço nesse troço tem de o saber (ninguém o dizia).
    const applied = applies.map((c) => c.duty.duty_date).sort();
    const appliedSet = new Set(applied);
    const rkey = (x) => `${x.type}|${x.date || ''}|${x.month || ''}`;
    const baseRec = new Map(recoveryIssues(duties, { postFlightMin, base, baseAt, disruptiveType: null, unknown }).map((x) => [rkey(x), !!x.uncertain]));
    const baseLog = reconcileDayLog(duties, dayLog, rc);
    const created = (x) => { const was = baseRec.get(rkey(x)); return was === undefined || (was && !x.uncertain); };
    const asIssue = (x) => { const { type: kind, ...y } = x; return { ...y, level: x.uncertain ? 'unc' : 'bad', type: 'recovery', kind, rule: SIM_RULES[kind] || 'ORO.FTL.235' }; };
    const orphans = recovery.filter((x) => x.type !== 'recoveryUnread' && x.date && !appliedSet.has(x.date) && created(x)).map(asIssue);
    for (const x of recovery) if (x.type === 'recoveryUnread' && applied.some((d) => d >= x.from && d <= x.to)) orphans.push({ ...asIssue(x), within: [x.from, x.to] });
    for (const k of Object.keys(cumLog)) {
      if (appliedSet.has(k) || !cumLog[k] || !cumLog[k].psv || !cumLog[k].psv.over) continue;
      if (baseLog[k] && baseLog[k].psv && baseLog[k].psv.over) continue;
      orphans.push({ level: 'bad', type: 'fdpOther', date: k, rule: SIM_RULES.fdpOther });
    }
    // O sítio para a FRENTE (revisão independente, E4): cada dia avisa o que lhe chega de trás, mas se o serviço seguinte está
    // num dia que esta leitura NÃO aplica (guardado, ou lido igual) ninguém avisava — o aviso fica no candidato.
    for (const c of applies) {
      const date = c.duty.duty_date, dd = cum[date];
      if (!c.prospect || !dd) continue;
      for (const it of placeGapIssues(cum, date, [dd, ...(dd.extra || [])], { after: true })) {
        if (!it.next || appliedSet.has(it.nextIso)) continue;
        c.prospect.issues.push({ ...it, level: 'unc' });
        if (c.prospect.verdict === 'ok') { c.prospect.verdict = 'unc'; c.prospect.ok = false; }
      }
    }
    const dayNum = (iso) => Math.round(+new Date(`${iso}T12:00:00`) / 86400000);
    for (const { within, ...o } of orphans) {
      let best = null;
      for (const d of applied) if ((!within || (d >= within[0] && d <= within[1])) && (!best || Math.abs(dayNum(d) - dayNum(o.date)) < Math.abs(dayNum(best) - dayNum(o.date)))) best = d;
      const c = best && applies.find((x) => x.duty.duty_date === best);
      if (!c || !c.prospect) continue;
      c.prospect.issues.push(o);
      c.prospect.verdict = c.prospect.issues.some((i) => i.level === 'bad') ? 'bad' : c.prospect.issues.some((i) => i.level === 'unc') ? 'unc' : 'ok';
      c.prospect.ok = c.prospect.verdict === 'ok';
    }
    for (const c of applies) if (!c.exists && c.prospect && c.prospect.verdict === 'bad') c.status = 'warn';
  }
  return out;
};

// O mesmo serviço? (para casar um serviço lido com o guardado ao reimportar): a mesma apresentação; sem ela, a mesma saída e
// a mesma rota.
const sameSvc = (a, b) => {
  if (!a || !b) return false;
  if (a.report_time && b.report_time) return a.report_time === b.report_time;
  return !!a.block_off && a.block_off === b.block_off && (a.route || null) === (b.route || null);
};
const timesSame = (a, b) => !!a && !!b && (a.report_time || null) === (b.report_time || null) && (a.block_off || null) === (b.block_off || null) && (a.block_on || null) === (b.block_on || null);

// Campos para o saveDuty a partir de um candidato de import (commit do RosterImportSheet).
// `existing` = o DIA guardado (duties[date]) — ou, nas chamadas antigas, só o seu `extra` (array).
// MERGE por-SERVIÇO de `extra` (proveniência por-serviço):
//   • os serviços-irmãos DESTA leitura são do calendário/PDF (tag `source`); cada um guarda o que o tripulante registou no
//     serviço guardado igual — papel, folga trabalhada, casos especiais e, se as horas não mudaram, o sign-off (A-233);
//   • os teus extras MANUAIS (source:'manual') do dia SOBREVIVEM — menos o que a leitura passou a trazer (A-232);
//   • um extra do CALENDÁRIO guardado que a leitura já não traz é DESCARTADO (o dia foi relido em
//     positivo → a leitura é autoritativa para os serviços-do-calendário desse dia).
// O serviço principal: o sign-off guardado só fica se as horas não mudaram (A-231: um sign-off antes dos novos calços contava
// como do dia seguinte); o fim de um DH lido da escala vai como sign-off. E-learning e OFC vão SEMPRE (A-230: sem a chave, o
// valor antigo ficava).
// Os serviços lidos casam-se com os guardados (matchStored, acima): antes só se casavam extras com extras — se entrava um voo
// mais cedo (novo principal), o papel do principal antigo ficava no voo novo; e sem o 3.º passo (revisão independente, E2) um
// voo com a hora mudada ao lado de um serviço novo, ou uma assistência convertida em voo, perdiam o papel e a folga trabalhada.
// A FOLGA TRABALHADA é do dia (paga-se por dia): se o serviço em que estava saiu da escala, fica no principal.
// Um serviço que passou pela CORREÇÃO da folha (`edited`): manda o que lá ficou escrito — vazio apaga o guardado.
export const importSaveFields = (c, source = 'calendar', existing = null) => {
  const d = c.duty;
  const { stored, existingExtra } = splitExisting(existing);
  const kindOf = svcKindOf;
  const readAll = [{ ...d, kind: c.kind || d.kind }, ...(d.extra || [])];
  const wasOf = matchStored(readAll, stored, existingExtra);
  // A pernoita ligada à mão num serviço em terra (formação fora, por exemplo): o calendário não a traz — fica com o serviço.
  const handNs = (was, r) => !!(was && was.nightStop && kindOf(r) !== 'flight' && !r.route && kindOf(was) === kindOf(r));
  const readExtra = (d.extra || []).map((e0, j) => {
    const { edited, ...e } = e0;
    const was = edited ? null : wasOf[j + 1];
    const keep = was ? {
      ...(was.role ? { role: was.role } : {}), ...(was.dayOffWorked ? { dayOffWorked: was.dayOffWorked } : {}),
      ...(was.special && !e.special ? { special: was.special } : {}), ...(was.signOff && !e.signOff && timesSame(was, e) ? { signOff: was.signOff } : {}),
      ...(was.accommodation ? { accommodation: was.accommodation } : {}), ...(handNs(was, e) ? { nightStop: true } : {}),
    } : {};
    return { ...e, ...keep, source };
  });
  // O serviço principal lido: se o seu par é o principal guardado (ou não há nada guardado), o saveDuty mantém o que lá está
  // (não se escreve). Se o principal MUDOU (o par é um extra guardado, ou não tem par), escreve-se o que é do par — ou nada.
  const primWas = wasOf[0];
  const moved = !!stored && primWas !== stored;
  const movedFields = moved ? {
    role: (primWas && primWas.role) || null, dayOffWorked: (primWas && primWas.dayOffWorked) || null,
    special: d.special || (primWas && primWas.special) || null, accommodation: (primWas && primWas.accommodation) || false,
  } : {};
  const readSvcs = [d, ...(d.extra || [])];
  const keptManual = existingExtra.filter((e) => e && e.source === 'manual' && !readSvcs.some((r) => sameSvc(r, e)));   // os teus à mão sobrevivem
  const extra = [...readExtra, ...keptManual];
  // snap = base do 3-vias. Capta o DIA como veio do calendário (primária + serviços-irmãos DESTA
  // leitura, sem `source`) → o classify multi-serviço distingue "calendário mudou" de "tu editaste"
  // também nos extras. Single-serviço → sem snap.extra (idêntico ao legado).
  const snap = snapOfCandidate(c);
  // O que o tripulante escreveu na CORREÇÃO da importação (o formulário devolve-o no candidato) grava-se — antes ficava pelo
  // caminho, porque o principal só levava os campos da escala. Só o que foi escrito: vazio não apaga o que está guardado.
  const own = d.edited ? { role: d.role || null, dayOffWorked: d.dayOffWorked || null, special: d.special || null, accommodation: d.accommodation || false } : {
    ...(d.role ? { role: d.role } : {}), ...(d.dayOffWorked ? { dayOffWorked: d.dayOffWorked } : {}),
    ...(d.special ? { special: d.special } : {}), ...(d.accommodation ? { accommodation: d.accommodation } : {}),
  };
  const dayOff = ([stored, ...existingExtra].find((x) => x && x.dayOffWorked) || {}).dayOffWorked || null;
  const primDayOff = moved ? movedFields.dayOffWorked : ((stored && stored.dayOffWorked) || null);
  const dayOffFix = (dayOff && !primDayOff && !extra.some((e) => e && e.dayOffWorked)) ? { dayOffWorked: dayOff } : {};
  // Sign-off do serviço principal: o lido (fim do DH) > o guardado, se foi o tripulante que o escreveu e as horas não mudaram
  // (sem a chave, o saveDuty mantém-no) > nenhum. Um sign-off guardado igual ao `snap.signOff` veio da escala (o fim de um DH):
  // se o DH saiu da escala, sai com ele (revisão do bloco 4, E6).
  let signOff = {};
  if (d.signOff) signOff = { signOff: d.signOff };
  else if (moved) signOff = { signOff: (primWas && primWas.signOff && timesSame(primWas, d)) ? primWas.signOff : null };
  else if (stored) {
    const so = stored.signOff || null;
    const fromReader = !!so && !!stored.snap && ('signOff' in stored.snap) && so === stored.snap.signOff;
    signOff = (so && !fromReader && timesSame(stored, d)) ? {} : { signOff: null };
  }
  return {
    report_time: d.report_time, block_off: d.block_off, block_on: d.block_on,
    sectors: d.sectors, flight_minutes: d.flight_minutes, route: d.route,
    kind: c.kind, nightStop: !!d.nightStop || handNs(primWas, readAll[0]), source, snap, legs: d.legs || null,
    extra: extra.length ? extra : null,
    ...signOff,
    ...movedFields,
    ...dayOffFix,
    ...own,
    // Sinais de €€ do AE (auditoria 2026-07-11 e A-230): sempre, para nunca ficar o do serviço antigo.
    eLearning: !!d.eLearning,
    officeType: d.officeType || null,
  };
};

// O QUE SE DIZ DEPOIS DE CONFIRMAR ("Rever a escala", no Início e na Escala — components/RosterReview.js): o que entrou, o que se
// apagou e o que ficou como estava. `kept` = os dias que deixaram de aparecer e não foram marcados para apagar. Nada feito → null.
export const doneMessage = ({ saved = 0, deleted = 0, kept = [] } = {}, lang = 'pt') => {
  if (!saved && !deleted) return null;
  const en = lang === 'en';
  const one = (n, a, b) => (n === 1 ? a : b);
  const del = en ? `${deleted} deleted` : `${deleted} ${one(deleted, 'apagado', 'apagados')}`;
  const title = saved
    ? `${saved} ${en ? `${one(saved, 'duty', 'duties')} confirmed` : one(saved, 'serviço confirmado', 'serviços confirmados')}${deleted ? ` · ${del}` : ''}`
    : en ? `${deleted} ${one(deleted, 'duty', 'duties')} deleted` : `${deleted} ${one(deleted, 'serviço apagado', 'serviços apagados')}`;
  const k = (kept || []).filter(Boolean);
  const sub = !k.length ? null
    : k.length === 1 ? `${wdLong(k[0], lang)} ${+k[0].slice(8, 10)} ${en ? 'stays as it was' : 'ficou como estava'}`
    : en ? `${k.length} days that stopped appearing stay as they were` : `${k.length} dias que deixaram de aparecer ficaram como estavam`;
  return { title, sub };
};

// Duty-rows da nova leitura (calendário/PDF) — sem o cálculo prospetivo, para a
// deteção automática de alterações (diffRoster). Reaproveita os mesmos mapeadores.
export const buildIncoming = ({ activities = [], nonflights = [] } = {}) => {
  const out = [];
  const byDate = new Map();   // dia → duty primária (2.º+ serviço do dia empilha em `extra`)
  const add = (d, kind) => {
    if (!d) return;
    d.kind = kind;
    const prev = byDate.get(d.duty_date);
    // A lei conta por SERVIÇO (210), não por dia: o 2.º+ FDP do mesmo dia funde como `extra`
    // na primária (em vez de virar uma 2.ª entrada com a mesma data, que o diff comparava mal).
    if (prev) { prev.extra = [...(prev.extra || []), svcFields(d)]; return; }
    byDate.set(d.duty_date, d);
    out.push(d);
  };
  for (const act of activities) { const d = dutyFromActivity(act); add(d, d ? d.kind : 'flight'); }
  for (const nf of nonflights) add(dutyFromNonFlight(nf), nf.kind);
  return out;
};
