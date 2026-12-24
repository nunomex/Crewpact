// Per diem do AE a partir das rotas das duties. Liga as distâncias de aeroporto
// (data/airports.js) às bandas/setores nominais do módulo AE (ae/*). Módulo PURO.
import { sectorDistanceNM, airportInfo } from './airports';
import { eventCounts } from './aeEvents';
import { isMediumHaul } from '../ae/tapLimits';
import { ymShift, entryMonthBase, tenureEvents } from '../ae/tables';
import { resolveCrew } from './crewHistory';
import { legsChainMs, chainReportMs, airportOffsetMin, airportUtcMs } from './zulu';

// Índice do MÊS de uma data (pilotos easyJet: IPC desde 1-fev-2025; TAP pilotos: o degrau do VB, que o per diem ignora). Os
// valores de cada serviço usam o MESMO índice do total do mês (auditoria L10: A-043/A-071/A-193/A-209/A-239).
export const aeIndex = (ae, date) => (ae && typeof ae.indexFactor === 'function' && date ? ae.indexFactor(String(date).slice(0, 7)) : 1);
const r2 = (n) => +(+n).toFixed(2);

// Distâncias (NM) por setor a partir de uma rota "LIS-OPO-LIS".
// [] se a rota for inválida; um elemento pode ser null (aeroporto desconhecido).
export const routeDistancesNM = (route) => {
  if (!route || typeof route !== 'string') return [];
  const codes = route.split('-').map((c) => c.trim()).filter(Boolean);
  const out = [];
  for (let i = 0; i + 1 < codes.length; i++) out.push(sectorDistanceNM(codes[i], codes[i + 1]));
  return out;
};

// Distâncias (NM) dos setores VOADOS de um serviço. O per-diem é "em serviço de voo (setor)" (SNPVAC Cl. 52.ª, n.º 1; SPAC
// Art. 37.º, n.º 3: "baseado no número e tipo de setores voados") — um posicionamento (perna `dh`) não é setor (ORO.FTL.215(a)).
// A `route` leva o DH (é a localização: onde se dorme); com pernas `dh`, as distâncias saem das pernas operadas, cada uma da sua
// partida à sua chegada (revisão do bloco 4, E2). Sem pernas `dh`: a rota, como sempre. O pagamento do posicionamento (Art. 44.º
// pilotos, Anexo I.18 cabine) é outra rubrica (bloco 6 da auditoria, L2).
export const sectorDistancesNM = (svc) => {
  const legs = svc && Array.isArray(svc.legs) ? svc.legs : [];
  if (legs.some((l) => l && l.dh)) {
    const op = legs.filter((l) => l && !l.dh);
    if (!op.length) return [];
    return op.map((l) => (l.dep && l.arr ? sectorDistanceNM(l.dep, l.arr) : null));
  }
  return routeDistancesNM(svc && svc.route);
};

// ── VOO DOMÉSTICO e TURNAROUND LONGO (pilotos easyJet, BTE 29/2026 — em vigor desde 26 de junho de 2026) ──
// Art. 37.º, n.º 8: "Todos os voos domésticos operados conferirão direito ao pagamento de um setor nominal adicional por aterragem
// planeada, aplicável durante todo o ano e a todas as categorias profissionais". O acordo não define "doméstico". Partida e chegada
// em PORTUGAL é doméstico em qualquer leitura (o acordo "aplica-se em território português", Art. 1.º, n.º 3) → certo (`pt`).
// Partida e chegada no MESMO país estrangeiro pode sê-lo ou não → só no máximo (`other`). "Operados": um posicionamento (perna
// `dh`) não conta. Um aeroporto que a app não conhece não conta (nunca a mais).
const legPairs = (svc) => {
  const legs = svc && Array.isArray(svc.legs) ? svc.legs.filter(Boolean) : [];
  if (legs.length && legs.every((l) => l.dep && l.arr)) return legs.filter((l) => !l.dh).map((l) => [l.dep, l.arr]);
  if (legs.some((l) => l && l.dh)) return [];   // há posicionamento e as pernas não dizem qual: não se presume
  const c = String((svc && svc.route) || '').split('-').map((x) => x.trim().toUpperCase()).filter(Boolean);
  return c.length >= 2 ? c.slice(1).map((x, i) => [c[i], x]) : [];
};
export const domesticLandings = (svc) => {
  const out = { pt: 0, other: 0 };
  if (!svc || (svc.kind || 'flight') !== 'flight') return out;
  for (const [a, b] of legPairs(svc)) {
    const ca = (airportInfo(a) || {}).cc, cb = (airportInfo(b) || {}).cc;
    if (!ca || !cb || ca !== cb) continue;
    if (ca === 'PT') out.pt++; else out.other++;
  }
  return out;
};
// € dos setores domésticos de um serviço: { eur (os de Portugal), max (com os do mesmo país estrangeiro) }.
const domesticOf = (ae, category, svc, { date, index = 1 } = {}) => {
  const zero = { eur: 0, max: 0 };
  if (!ae || typeof ae.domesticSector !== 'function') return zero;
  const each = ae.domesticSector(category, index, date);
  if (each == null) return zero;
  const n = domesticLandings(svc);
  return { eur: +(n.pt * each).toFixed(2), max: +((n.pt + n.other) * each).toFixed(2) };
};
// Art. 37.º-A: "Os turnarounds planeados com duração igual ou superior a 90 minutos" pagam 0,5 / 1,0 / 1,5 setores nominais. O
// turnaround é o tempo no chão entre a chegada de um setor e a partida do seguinte, no mesmo aeroporto, pelas horas da escala
// (as planeadas: `off`/`on` das pernas, ou as Zulu). Só entre dois setores OPERADOS; sem as horas não se sabe (nunca a mais).
// Devolve os minutos de cada turnaround do serviço.
const hmOf = (x) => { const mm = /^(\d{1,2}):([0-5]\d)$/.exec(String(x || '')); return mm ? (+mm[1]) * 60 + (+mm[2]) : null; };
export const turnaroundsOf = (svc) => {
  const out = [];
  if (!svc || (svc.kind || 'flight') !== 'flight' || !Array.isArray(svc.legs)) return out;
  const legs = svc.legs.filter(Boolean);
  for (let i = 0; i + 1 < legs.length; i++) {
    const a = legs[i], b = legs[i + 1];
    if (a.dh || b.dh || !a.arr || !b.dep || String(a.arr).toUpperCase() !== String(b.dep).toUpperCase()) continue;
    const z = hmOf(a.onZ) != null && hmOf(b.offZ) != null;
    const on = hmOf(z ? a.onZ : a.on), off = hmOf(z ? b.offZ : b.off);
    if (on == null || off == null) continue;
    out.push((((off - on) % 1440) + 1440) % 1440);
  }
  return out;
};
const turnaroundOf = (ae, category, svc, { date, index = 1 } = {}) => {
  if (!ae || typeof ae.turnaround !== 'function') return 0;
  let eur = 0;
  for (const min of turnaroundsOf(svc)) eur += ae.turnaround(category, min, index, date) || 0;
  return +eur.toFixed(2);
};

// Per diem estimado de um conjunto de duties para uma categoria, opcionalmente
// filtrado por mês (ym = "YYYY-MM"). duties = mapa { date: { route, deleted? } }.
// `ae` = módulo do Acordo de Empresa (expõe perDiem). Uma duty sem rota completa
// (algum aeroporto desconhecido) conta para `missing` e não soma.
//
// NB (Art. 37 piloto / Cl. 52 cabine): o per-diem é POR setor voado — TODOS os setores
// da rota contam (incl. out-and-back no mesmo dia, ex.: LIS-OPO-LIS). O "fora da base"
// do AE é a NATUREZA do serviço de voo, NÃO um filtro pela base do tripulante; por isso
// o campo `base` do perfil NÃO entra aqui. A parte "noite fora" é a PERNOITA (toggle
// nightStop → computeAeMonth), não o per-diem. Exclusões do AE (standby/escritório/
// formação) são tratadas por tipo de duty em monthlyAe, não aqui.
// Devolve { total, withRoute, missing, count } ou null se faltar ae/categoria.
export const monthlyPerDiem = (duties = {}, category, ae, { ym = null, index = 1, fleet } = {}) => {
  if (!ae || !category) return null;
  let total = 0, withRoute = 0, missing = 0, count = 0;
  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    if (ym && !String(date).startsWith(ym)) continue;
    count++;
    // Per-diem é POR setor voado → soma a primária + cada `extra` do dia (multi-serviço; ORO.FTL.210/Cl.52 contam por serviço).
    for (const s of [d, ...(Array.isArray(d.extra) ? d.extra : [])]) {
      if (!s) continue;
      // SÓ VOO: um POSICIONAMENTO também pode ter rota (repouso 235 por local real),
      // mas não tem abono (Art. 37/Cl. 52 = setor VOADO; posicionamento paga só a pernoita).
      if ((s.kind || 'flight') !== 'flight') continue;
      const dists = sectorDistancesNM(s);
      if (!dists.length || dists.some((x) => x == null)) { missing++; continue; }
      // `fleet` (TAP: WB/NB → coluna A); `date` = tabela do AE em vigor NESSE dia (linha do tempo).
      total += ae.perDiem(category, dists, index, fleet, date) || 0;   // sem tabela nesse mês → 0
      total += domesticOf(ae, category, s, { date, index }).eur;       // + 1 setor nominal por aterragem doméstica (Art. 37.º, n.º 8)
      withRoute++;
    }
  }
  return { total: +total.toFixed(2), withRoute, missing, count };
};

// Per diem repartido por banda de distância (curto/médio/longo/extra), para as
// barras "por setor" dos Cálculos AE. Usa as bandas do próprio módulo `ae`
// (SECTOR_BANDS + NOMINAL_SECTOR) — aditivo, não mexe no núcleo. Devolve
// { total, byBand: {<id>: €}, withRoute, missing, count } ou null.
export const monthlyPerDiemByBand = (duties = {}, category, ae, { ym = null, index = 1 } = {}) => {
  if (!ae || !category || !ae.SECTOR_BANDS) return null;
  const bands = ae.SECTOR_BANDS;
  // Setor nominal do MÊS pedido (linha do tempo das tabelas); sem tableAt = tabela plana.
  const tbl = ae.tableAt ? ae.tableAt(ym) : null;
  if (ae.tableAt && !tbl) return null;   // sem tabela nesse mês
  const noms = (tbl ? tbl.NOMINAL_SECTOR : ae.NOMINAL_SECTOR) || ae.NOMINAL_SECTOR;
  const nominal = ((noms && noms[category]) || 0) * index;
  const byBand = {};
  bands.forEach((b) => { byBand[b.id] = 0; });
  let total = 0, withRoute = 0, missing = 0, count = 0;
  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    if (ym && !String(date).startsWith(ym)) continue;
    count++;
    for (const s of [d, ...(Array.isArray(d.extra) ? d.extra : [])]) {   // primária + extra (multi-serviço)
      if (!s) continue;
      if ((s.kind || 'flight') !== 'flight') continue;   // só setor VOADO tem per-diem (ver monthlyPerDiem)
      const dists = sectorDistancesNM(s);
      if (!dists.length || dists.some((x) => x == null)) { missing++; continue; }
      for (const dist of dists) {
        const band = bands.find((b) => Number(dist) <= b.maxNM) || bands[bands.length - 1];
        const val = band.mult * nominal;
        byBand[band.id] += val;
        total += val;
      }
      withRoute++;
    }
  }
  Object.keys(byBand).forEach((k) => { byBand[k] = +byBand[k].toFixed(2); });
  return { total: +total.toFixed(2), byBand, withRoute, missing, count };
};

// € de um PAPEL desempenhado num serviço — cada um pago como a lei o define:
//   'instr'    → €/dia (AE piloto Art. 42)          'cclt' → €/dia de treino (Cl. 35)
//   'upranker' → €/SETOR do serviço (Cl. 34)         'cti'  → €/dia, 4 NS (Cl. 35)
// Devolve 0 quando o AE não tem o item (TAP) — não se inventa prestação.
// `ym` (opcional) data o cálculo — tabela do AE em vigor nesse mês (linha do tempo).
export const roleEurFor = (ae, category, role, sectors = 0, ym) => {
  if (!ae || !role) return 0;
  if (role === 'instr' && ae.instructor) return ae.instructor(ym);
  if (role === 'ltc' && ae.ltcDay) return ae.ltcDay(category, aeIndex(ae, ym), ym) || 0;   // pilotos easyJet, Art. 42.º, n.º 3 (BTE 29/2026)
  if (role === 'upranker' && ae.upranker) return +(ae.upranker(ym) * Math.max(0, Number(sectors) || 0)).toFixed(2);
  if (role === 'cclt' && ae.cclt) return ae.cclt(ym);
  if (role === 'cti' && ae.ctiFlexi) return ae.ctiFlexi(category, ym);
  return 0;
};

// ── TAP: as ajudas de custo contam-se por DIA DE CALENDÁRIO (auditoria A-088/A-089/A-109/A-110/A-186/A-187/A-204, bloco 5) ──
// Cabine, RRRGS Cl. 7.ª: AC1 "Por cada dia de calendário (das 0h00 às 23h59, horas locais da base), em que seja realizado um
// ou mais serviços de voo ou em que esteja em curso a realização de um serviço de voo em funções ou DHC/extracrew"; o serviço
// acaba "após trinta minutos decorridos da imobilização definitiva da aeronave" (n.º 1, a)); AC2 por dia de "Estadia" (n.º 2,
// b)); no mesmo dia "prevalecerá o pagamento de valor superior" (n.º 3). Pilotos, Cl. 9.ª: per diem A por dia de calendário
// com "Apresentação ou deslocação para um ou mais serviços de voo (...) ou em que esteja em curso a realização de um serviço
// de voo"; per diem B por "Permanência em estadia"; no mesmo dia prevalece o A (n.º 2).
// Logo: um dia com voo (ou DHC) começado ou em curso → 1 A/AC1, por muitos serviços que tenha; os dias SEM voo entre um
// serviço que acaba fora da base (pernoita) e o serviço seguinte, que parte desse mesmo aeroporto → B/AC2. Sem o serviço
// seguinte (ou sem rotas que encadeiem) não se contam dias de estadia: nunca a mais. As horas são as da escala (a app
// não tem a hora da base em cada perna); o fim é o sign-off, ou os calços + 30 min.
const isoAdd = (iso, n) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
};
const clockMin = (x) => { const mm = /^(\d{1,2}):([0-5]\d)$/.exec(String(x || '')); return mm ? (+mm[1]) * 60 + (+mm[2]) : null; };
const codesOf = (route) => String(route || '').split('-').map((c) => c.trim().toUpperCase()).filter(Boolean);
// Os dias de calendário de um serviço na hora da BASE (cabine Cl. 7.ª: "das 0h00 às 23h59, horas locais da base"; pilotos RUPT
// Cl. 6.ª, n.º 9: "começa às zero horas locais da base"), pelos instantes das pernas: da apresentação ao fim (os calços + 30 min,
// alínea a), ou o sign-off). As horas da escala podem vir na hora do destino; sem os instantes ou sem a base → null (o relógio).
const baseDaysOf = (s, date, base) => {
  if (!base || !Array.isArray(s.legs) || !s.legs.length) return null;
  const legs = s.legs.filter(Boolean);
  const rep = chainReportMs(date, legs, s.report_time);
  const ch = legsChainMs(date, legs, s.report_time);
  const last = ch[ch.length - 1];
  if (rep == null || !last || last.onMs == null) return null;
  // O fim: 30 min depois dos calços, ou o sign-off se for MAIS TARDE (Cl. 7.ª, n.º 1, a): "o seu término após trinta minutos
  // decorridos da imobilização definitiva da aeronave, ou em caso de irregularidade justificada, todo o tempo ..."). Um sign-off
  // antes da chegada (dado incoerente) ignora-se (revisão de 2026-11-11).
  const so = clockMin(s.signOff), lastOn = clockMin(legs[legs.length - 1].on);
  const after = so != null && lastOn != null ? (((so - lastOn) % 1440) + 1440) % 1440 : 0;
  const endMs = last.onMs + Math.max(30, after <= 720 ? after : 0) * 60000;
  const dayAt = (ms) => { const off = airportOffsetMin(base, ms); return off == null ? null : new Date(ms + off * 60000).toISOString().slice(0, 10); };
  const a = dayAt(rep), b = dayAt(endMs);
  return a && b && b >= a ? { start: a, end: b } : null;
};
// `baseAt` (código ou função do dia): os dias na hora da base (baseDaysOf); sem ela, as horas da escala.
export const tapCalendarDays = (duties = {}, ym, { baseAt = null } = {}) => {
  const baseOf = (d) => String((typeof baseAt === 'function' ? baseAt(d) : baseAt) || '').trim().toUpperCase() || null;
  const flightDay = new Map();   // date → distâncias (NM) dos serviços que tocam esse dia
  const owners = new Map();      // date → o 1.º serviço (de voo ou DHC) que toca esse dia: é dele o € do dia (serviceMoney)
  const haulDay = new Map();     // date → 'long' | 'medium' | 'unknown' (pilotos, RUPT Cl. 32.ª/37.ª; o pior caso do dia é o longo)
  const groundDay = new Map();   // date → serviços sem voo (assistência, formação, escritório) — a Cl. 8.ª (cabine) e a 9.ª (pilotos)
  const svcs = [];
  let missing = 0, withRoute = 0;
  // Um serviço EM TERRA não tem pernas: o sítio é o da última chegada (até 14 dias antes), e as horas da escala são as de lá. O
  // seu dia de calendário é o da BASE nesse instante (Cl. 7.ª cabine / RUPT Cl. 6.ª, n.º 9), como nos voos: uma formação em São
  // Paulo às 22:00 de lá é do dia seguinte em Lisboa. Na base, sem base ou sem sítio conhecido: o dia da escala.
  let lastArr = null;   // { ap, date }
  const arrApOf = (x) => { const lg = Array.isArray(x.legs) && x.legs.length ? x.legs[x.legs.length - 1].arr : null; const r = codesOf(x.route); return lg ? String(lg).trim().toUpperCase() : (r.length > 1 ? r[r.length - 1] : null); };
  const groundDateOf = (s, date) => {
    const b = baseOf(date);
    if (!b || !lastArr || lastArr.ap === b || !s.report_time || isoAdd(lastArr.date, 14) < date) return date;
    const ms = airportUtcMs(date, s.report_time, lastArr.ap), off = ms != null ? airportOffsetMin(b, ms) : null;
    return off == null ? date : new Date(ms + off * 60000).toISOString().slice(0, 10);
  };
  const dates = Object.keys(duties || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && duties[d] && !duties[d].deleted).sort();
  for (const date of dates) {
    const d = duties[date];
    const list = [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean)
      .sort((a, b) => (clockMin(a.report_time) ?? 0) - (clockMin(b.report_time) ?? 0));
    const dayNight = list.some((s) => s.nightStop);
    // A estadia conta do último VOO (ou posicionamento) do dia: uma assistência ou um escritório lá fora depois do voo não a
    // apagam (antes só o último serviço do dia podia ser "fora").
    const lastFly = list.reduce((k, x, j) => (((x.kind || 'flight') === 'flight' || x.kind === 'positioning') ? j : k), -1);
    list.forEach((s, i) => {
      const kind = s.kind || 'flight';
      if (kind === 'standby_airport' || kind === 'standby_home' || kind === 'training' || kind === 'office') {
        const gd = groundDateOf(s, date);
        if (!groundDay.has(gd)) groundDay.set(gd, []);
        groundDay.get(gd).push(s);
        return;
      }
      if (kind !== 'flight' && kind !== 'positioning') return;
      { const ap = arrApOf(s); if (ap) lastArr = { ap, date }; }
      let dists = kind === 'flight' ? sectorDistancesNM(s) : routeDistancesNM(s.route);
      if (kind === 'flight') {
        // Sem a distância de um setor o dia conta na mesma: a AC1 é fixa e o per diem A não depende dela (só a coluna, que fica
        // no médio curso, o certo) — revisão independente do bloco 6. Conta como "rota a corrigir".
        if (!dists.length || dists.some((x) => x == null)) { if (String(date).startsWith(ym)) missing++; dists = [0]; }
        else if (String(date).startsWith(ym)) withRoute++;
      } else {
        dists = dists.filter((x) => x != null);
        if (!dists.length) dists = [0];   // DHC sem distância: conta o dia (o valor sai da coluna de médio curso)
      }
      // Dias em que o serviço está "em curso": do dia da apresentação ao do fim (sign-off, ou calços + 30 min) — na hora da base
      // quando há os instantes das pernas; senão pelas horas da escala.
      const bd = baseDaysOf(s, date, baseOf(date));
      let startDate = date, endDate = date;
      if (bd) { startDate = bd.start; endDate = bd.end; } else {
        const r = clockMin(s.report_time);
        const so = clockMin(s.signOff), bo = clockMin(s.block_on);
        if (r != null && (so != null || bo != null)) {
          // calços + 30 min, ou o sign-off se for mais tarde (a mesma regra do baseDaysOf)
          const boA = bo != null ? bo + (bo < r ? 1440 : 0) : null, soA = so != null ? so + (so < r ? 1440 : 0) : null;
          const end = boA != null ? Math.max(boA + 30, soA != null && soA >= boA ? soA : 0) : soA;
          endDate = isoAdd(date, Math.floor(end / 1440));
        }
      }
      // A operação (pilotos NB): médio curso se todos os pontos estão na área e o repouso fica a ≤ 30° de longitude da partida;
      // um DH não é voo efetivo → a coluna da frota (nota da Tabela A-3.2), isto é, médio no NB.
      const mh = kind === 'flight' ? isMediumHaul(codesOf(s.route), 'pilot') : true;
      const haul = mh === false ? 'long' : mh === true ? 'medium' : 'unknown';
      for (let day = startDate; day <= endDate; day = isoAdd(day, 1)) {
        if (!owners.has(day)) owners.set(day, s);
        if (!flightDay.has(day)) flightDay.set(day, []);
        flightDay.get(day).push(...dists);
        const prev = haulDay.get(day);
        haulDay.set(day, prev === 'long' || haul === 'long' ? 'long' : (prev === 'unknown' || haul === 'unknown') ? 'unknown' : 'medium');
      }
      const codes = codesOf(s.route);
      svcs.push({ date: startDate, endDate, from: codes[0] || null, to: codes[codes.length - 1] || null, away: dayNight && i === lastFly });
    });
  }
  const stayDays = [];
  svcs.forEach((sv, i) => {
    if (!sv.away || !sv.to) return;
    const next = svcs.slice(i + 1).find((n) => n.date > sv.date);
    if (!next || next.from !== sv.to) return;   // sem o serviço seguinte que parte dali → não se presume estadia
    for (let day = isoAdd(sv.endDate, 1); day < next.date; day = isoAdd(day, 1)) {
      if (!flightDay.has(day)) stayDays.push(day);
    }
  });
  const inYm = (d) => String(d).startsWith(ym);
  const lh = (d) => { const h = haulDay.get(d); return h === 'long' ? true : h === 'medium' ? false : null; };
  return {
    flightDays: [...flightDay.entries()].filter(([d]) => inYm(d)).sort(([a], [b]) => a.localeCompare(b)).map(([date, dists]) => ({ date, dists, longHaul: lh(date) })),
    stayDays: stayDays.filter(inYm),
    groundDays: [...groundDay.entries()].filter(([d]) => inYm(d) && !flightDay.has(d)).sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => ({ date, list })),
    withRoute, missing, owners,
  };
};

// ── POSICIONAMENTO (auditoria L2: A-004/A-022/A-039/A-063/A-091/A-188/A-208/A-225/A-259, bloco 6) ──
// Pilotos easyJet (Art. 44.º): os setores do posicionamento pelas bandas do per diem (POSITIONING_BY_SECTOR). Cabine easyJet
// (Cl. 57.ª + Anexo I.18): um valor por posicionamento, da tabela, entre o curto (certo) e o longo (POSITIONING_BY_TABLE). TAP: o
// dia de DHC é dia de AC1 / per diem A (tapCalendarDays). Um posicionamento é um serviço só de DH, ou cada sequência de pernas DH
// dentro de um serviço de voo. Devolve { min, max, missing } (missing = sem a distância de um setor, nos pilotos).
const dhRuns = (svc) => {
  const kind = (svc && svc.kind) || 'flight';
  const legs = svc && Array.isArray(svc.legs) ? svc.legs.filter(Boolean) : [];
  if (kind === 'positioning') {
    if (legs.length && legs.every((l) => l.dep && l.arr)) return [legs.map((l) => [l.dep, l.arr])];
    const c = codesOf(svc.route);
    return [c.length >= 2 ? c.slice(1).map((x, i) => [c[i], x]) : []];
  }
  if (kind !== 'flight') return [];
  const runs = []; let cur = null;
  for (const l of legs) {
    if (l.dh) { if (!cur) { cur = []; runs.push(cur); } cur.push([l.dep, l.arr]); } else cur = null;
  }
  return runs;
};
export const positioningOf = (ae, category, svc, { date, index = 1, fleet } = {}) => {
  const out = { min: 0, max: 0, missing: 0, count: 0 };
  if (!ae || !category || !svc) return out;
  for (const run of dhRuns(svc)) {
    if (ae.POSITIONING_BY_SECTOR) {
      const dists = run.map(([a, b]) => (a && b ? sectorDistanceNM(a, b) : null));
      if (!dists.length || dists.some((x) => x == null)) { out.missing++; continue; }
      const v = ae.perDiem(category, dists, index, fleet, date) || 0;
      out.min += v; out.max += v; out.count++;
    } else if (ae.POSITIONING_BY_TABLE && ae.positioningRange) {
      const r = ae.positioningRange(category, date);
      if (!r) continue;
      out.min += r.min; out.max += r.max; out.count++;
    }
  }
  out.min = r2(out.min); out.max = r2(out.max);
  return out;
};

// ── NOITES FORA DA BASE (auditoria L13: A-033/A-196/A-274, bloco 6) ──
// Cabine Cl. 56.ª, n.º 1: "por cada noite fora da base, em voo, formação e outras funções"; pilotos Art. 39.º: "paragens noturnas
// fora da base, entre serviços de voo", e o Art. 44.º fala de "posicionamentos com paragens noturnas". Um dia cujo último serviço
// acaba fora (a marca `nightStop`) dá a noite desse dia; se o serviço SEGUINTE parte desse mesmo aeroporto, as datas entre os dois
// também são noites fora (a estadia). Sem o serviço seguinte, ou se parte de outro sítio, não se presume a estadia (nunca a mais).
// Devolve as datas (a noite de cada data) no mês `ym` (ou todas).
const dayList = (d) => [d, ...(Array.isArray(d.extra) ? d.extra : [])].filter(Boolean)
  .sort((a, b) => (clockMin(a.report_time) ?? 0) - (clockMin(b.report_time) ?? 0));
// `throughGround`: os dias de terra pelo meio (formação, escritório, assistência — sem rota) não quebram a estadia — cabine
// easyJet, Cl. 56.ª: "por cada noite fora da base, em voo, formação e outras funções". Nos pilotos (Art. 39.º: "entre serviços de
// voo"; dúvida D15 do pacote) fica como estava: a estadia só até ao dia seguinte com serviço.
// `breaks` (sessão Fable 5.2, 2026-12-24) = os dias com um código que a app não conhece. Lido como um serviço em terra, um deles no meio
// da estadia é, para os pilotos, "o dia seguinte com serviço" — e a estadia não se presume. Na cabine um serviço em terra não a quebra.
// O DIA ACABA FORA quando o ÚLTIMO serviço com rota acaba fora (revisão independente, 2026-12-24: bastava UM serviço do dia com a
// marca — com a ida de manhã e o regresso conhecido à noite pagava-se essa noite e ainda os dias seguintes passados em casa). Um
// 2.º serviço SEM rota (uma assistência lá fora) não tira a noite; um dia sem rota nenhuma conta pela marca posta à mão.
const routed = (s) => codesOf(s.route).length >= 2;
const nightAnchors = (duties, throughGround) => {
  const dates = Object.keys(duties || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && duties[d] && !duties[d].deleted).sort();
  const out = [];
  dates.forEach((date, i) => {
    const list = dayList(duties[date]);
    const withRoute = list.filter(routed), lastS = withRoute[withRoute.length - 1] || null;
    if (!(lastS ? lastS.nightStop : list.some((s) => s.nightStop))) return;
    const to = lastS ? codesOf(lastS.route).slice(-1)[0] : null;
    let j = i + 1;                                   // o dia que decide a estadia: pilotos, o seguinte com serviço; cabine, o seguinte com rota
    if (throughGround) while (j < dates.length && !dayList(duties[dates[j]]).some(routed)) j++;
    const nextDate = dates[j] || null, firstNext = nextDate ? dayList(duties[nextDate]).find(routed) : null;
    let r = i + 1;                                   // o serviço seguinte COM ROTA, haja o que houver pelo meio: diz onde se está
    while (r < dates.length && !dayList(duties[dates[r]]).some(routed)) r++;
    const rDate = dates[r] || null, B = rDate ? dayList(duties[rDate]).find(routed) : null;
    out.push({ date, to, lastS, nextDate, rDate, B, from: B ? codesOf(B.route)[0] : null, presumed: !!(to && firstNext && codesOf(firstNext.route)[0] === to) });
  });
  return out;
};
export const awayNights = (duties = {}, ym = null, { throughGround = false, breaks = null } = {}) => {
  const out = [];
  for (const a of nightAnchors(duties, throughGround)) {
    out.push(a.date);
    if (!a.presumed) continue;
    if (!throughGround && breaks && breaks.some((b) => b > a.date && b < a.nextDate)) continue;
    for (let day = isoAdd(a.date, 1); day < a.nextDate; day = isoAdd(day, 1)) out.push(day);
  }
  const uniq = [...new Set(out)].sort();
  return ym ? uniq.filter((d) => d.startsWith(ym)) : uniq;
};
// AS NOITES PAGAS COM CÓDIGOS POR CONHECER — as duas pontas e o motivo (golden scripts/dinheiro-menos.test.js). "Certo" só o que o é em
// TODAS as leituras de um código (nada · serviço em terra · voo ou posicionamento); paga-se o certo ("nunca a mais") e diz-se até onde
// pode ir. `sure` = as noites certas; `all` = as que contam na leitura mais favorável; `why` = o motivo da diferença; `codes` = os
// códigos que a fazem; `breaks` = os dias deles. Os motivos (pilotos Art. 39.º/44.º e D15 do pacote; cabine Cl. 56.ª):
//   'ground'   — pilotos: um código num dia do MEIO da estadia, lido como serviço em terra, é "o dia seguinte com serviço": a estadia
//                não se presume (a regra que já valia para um serviço em terra conhecido). Na cabine um serviço em terra não a quebra.
//   'return'   — um código no dia da ida, DEPOIS do voo, pode ser o regresso à base: a noite marcada só é certa se o serviço seguinte
//                com rota parte do sítio onde se dormiu.
//   'homeBack' — códigos em DOIS ou mais dias de uma estadia podem ser a ida à base e a volta: as noites entre o primeiro e o último
//                podem ter sido em casa. Um só dia de código não quebra a cadeia (sai-se e volta-se ao mesmo sítio no mesmo dia).
//   'flight'   — a estadia não se presume porque o serviço seguinte com rota parte de outro sítio (ou não existe), e há um código
//                depois da noite marcada: pode ser a saída de lá. No máximo contam as noites até à véspera do último desses códigos
//                — ou até à véspera do serviço seguinte, se esse parte de outro aeroporto que não é a base (o código liga os dois).
//                Sem a base (`baseAt`) fica o maior dos dois. Pilotos: só sem dias de serviço conhecido pelo meio (D15).
// O que o código pagaria POR SI se fosse um voo (os setores, o per diem, a noite do próprio dia) não entra aqui: é o aviso geral de
// que pode faltar um serviço. Um código de vários dias conta por dias. `codesBy` = o mapa de ftl/unknownCodes.js · unknownByDay
// (dia → [{ code, start, end }], horas 'HH:MM' ou null); `codeDays` = só os dias (sem horas: na dúvida, pode ser depois do voo).
const svcStartMin = (s) => clockMin(s.block_off) ?? clockMin(s.report_time);
const svcEndMin = (s) => { const e = clockMin(s.block_on); if (e == null) return null; const a = clockMin(s.report_time) ?? clockMin(s.block_off); return a != null && e < a ? e + 1440 : e; };
// Pode começar depois de o serviço `s` (do mesmo dia) acabar? Sem hora de início, pode. Um voo que acaba no dia seguinte não deixa.
const mayAfter = (c, s) => { const cs = clockMin(c.start); if (cs == null) return true; const e = svcEndMin(s); if (e != null) return cs >= e; const a = svcStartMin(s); return a == null || cs >= a; };
// Pode vir antes da partida do serviço `s` (do mesmo dia)? Sem hora de início, pode.
const mayBefore = (c, s) => { const cs = clockMin(c.start), a = svcStartMin(s); return cs == null || a == null || cs < a; };
export const awayNightsRange = (duties = {}, ym = null, { throughGround = false, codeDays = null, codesBy = null, baseAt = null } = {}) => {
  const C = codesBy || Object.fromEntries([...new Set(codeDays || [])].map((d) => [d, [{ code: null, start: null, end: null }]]));
  const cDays = Object.keys(C).filter((d) => Array.isArray(C[d]) && C[d].length).sort();
  const pick = (xs) => (ym ? xs.filter((d) => d.startsWith(ym)) : xs);
  const anchors = nightAnchors(duties, throughGround);
  if (!cDays.length || !anchors.length) { const a = awayNights(duties, ym, { throughGround }); return { sure: a, all: a, breaks: [], why: null, codes: [] }; }
  const baseOn = (d) => (typeof baseAt === 'function' ? baseAt(d) : baseAt) || null;
  const N = new Map();   // a noite de cada data → { sure, why: os motivos, refs: [dia, código] }
  const at = (d) => N.get(d) || N.set(d, { sure: false, why: new Set(), refs: [] }).get(d);
  for (const { date: dA, to, lastS, nextDate, rDate, B, from, presumed } of anchors) {
    const afterA = lastS ? (C[dA] || []).filter((c) => mayAfter(c, lastS)) : [];
    const beforeB = B ? (C[rDate] || []).filter((c) => mayBefore(c, B)) : [];
    const mid = cDays.filter((d) => d > dA && (!rDate || d < rDate));
    const K = [...(afterA.length ? [dA] : []), ...mid, ...(beforeB.length ? [rDate] : [])];   // os dias de código que podem mexer nesta estadia
    const of = (d) => (d === dA ? afterA : d === rDate ? beforeB : (C[d] || [])).map((c) => [d, c]);
    const stay = [dA];
    if (presumed) for (let d = isoAdd(dA, 1); d < nextDate; d = isoAdd(d, 1)) stay.push(d);
    const unc = new Map();
    const mark = (d, why, days) => { const o = unc.get(d) || unc.set(d, { why: new Set(), refs: [] }).get(d); o.why.add(why); o.refs.push(...days.flatMap(of)); };
    const sameFrom = !!(rDate && to && from === to), ends = K.length ? [...new Set([K[0], K[K.length - 1]])] : [];
    if (afterA.length && !(sameFrom && K.length === 1)) mark(dA, sameFrom ? 'homeBack' : 'return', sameFrom ? ends : [dA]);
    if (presumed) {
      const g = throughGround ? [] : mid.filter((d) => d < nextDate);
      if (g.length) for (const d of stay) if (d > dA) mark(d, 'ground', g);
      if (K.length >= 2) for (const d of stay) if (d >= K[0] && d < K[K.length - 1]) mark(d, 'homeBack', ends);
    }
    for (const d of stay) { const o = at(d), u = unc.get(d); if (!u) o.sure = true; else { for (const w of u.why) o.why.add(w); o.refs.push(...u.refs); } }
    if (!presumed && to) {
      const lim = throughGround ? rDate : nextDate;   // pilotos: até ao dia seguinte com serviço (D15); cabine: até ao seguinte com rota
      const cand = cDays.filter((d) => d > dA && (!lim || d < lim || (d === lim && (lim !== rDate || beforeB.length > 0))));
      if (cand.length) {
        const b = rDate ? baseOn(rDate) : null;
        const elsewhere = !!rDate && from !== to && (!b || from !== b) && (throughGround || nextDate === rDate);
        const upTo = elsewhere ? rDate : cand[cand.length - 1];
        for (let d = isoAdd(dA, 1); d < upTo; d = isoAdd(d, 1)) { const o = at(d); o.why.add('flight'); o.refs.push(...cand.flatMap(of)); }
      }
    }
  }
  const all = pick([...N.keys()].sort()), sure = all.filter((d) => N.get(d).sure), unc = all.filter((d) => !N.get(d).sure);
  if (!unc.length) return { sure, all: sure, breaks: [], why: null, codes: [] };
  const why = ['ground', 'flight', 'return', 'homeBack'].find((w) => unc.every((d) => N.get(d).why.has(w))) || 'mixed';
  const refs = unc.flatMap((d) => N.get(d).refs).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : (x[1].start || '99').localeCompare(y[1].start || '99')));
  return { sure, all, breaks: [...new Set(refs.map((x) => x[0]))], why, codes: [...new Set(refs.map((x) => x[1].code).filter(Boolean))] };
};
// A FRASE DA PARCELA "PERNOITAS" (Números): quantas noites se pagam e, com um código por conhecer, quanto pode acrescer e porquê.
// `eur`/`eurMax` = o valor certo e o das noites todas; `fmt` escreve o dinheiro (com cêntimos); `cite` = o artigo do acordo
// ({ pt, en }); `why` = o motivo (awayNightsRange; por omissão 'ground'). O "até" dá um teto: a condição diz quando as noites podem
// contar, não promete o valor (com um código a meio lido como voo, a estadia só fica inteira se ele voltar ao mesmo aeroporto).
// `part: 'more'` devolve só o que pode acrescer ('' sem dúvida) — para a nota do fecho do mês. Golden: scripts/dinheiro-menos.test.js.
export const nightsLine = ({ days = 0, daysMax = null, eur = 0, eurMax = null, codes = [], cite = null, lang = 'pt', fmt = (n) => String(n), part = 'all', why = 'ground' } = {}) => {
  const en = lang === 'en';
  const n = `${days} ${days === 1 ? (en ? 'night stop' : 'paragem noturna') : (en ? 'night stops' : 'paragens noturnas')}`;
  if (daysMax == null || !(daysMax > days)) return part === 'more' ? '' : n;
  const d = daysMax - days, up = +((eurMax || 0) - (eur || 0)).toFixed(2), cs = [...new Set(codes || [])].filter(Boolean);
  const list = cs.length > 1 ? `${cs.slice(0, -1).join(', ')} ${en ? 'and' : 'e'} ${cs[cs.length - 1]}` : cs[0];
  const ref = cite ? ` (${en ? cite.en : cite.pt})` : '', many = cs.length > 1;
  const one = en ? (cs.length ? `code ${list}` : 'the code the app does not know') : `o código ${cs.length ? list : 'que a app não conhece'}`;
  const all = en ? `codes ${cs.length ? list : 'the app does not know'}` : `os códigos ${cs.length ? list : 'que a app não conhece'}`;
  const cond = {
    ground: en ? (many ? `if ${all} are not ground duties` : `if ${one} is not a ground duty`) : (many ? `se ${all} não forem serviços em terra` : `se ${one} não for um serviço em terra`),
    flight: en ? (many ? `if one of ${all} is a flight or a positioning` : `if ${one} is a flight or a positioning`) : (many ? `se um d${all} for um voo ou um posicionamento` : `se ${one} for um voo ou um posicionamento`),
    return: en ? (many ? `if ${all} are not your return to base that day` : `if ${one} is not your return to base that day`) : (many ? `se ${all} não forem o teu regresso à base nesse dia` : `se ${one} não for o teu regresso à base nesse dia`),
    homeBack: en ? `if ${all} are not a trip to base and back` : `se ${all} não forem uma ida à base e a volta`,
    mixed: en ? (many ? `depending on what ${all} are` : `depending on what ${one} is`) : (many ? `conforme o que ${all} forem` : `conforme o que for ${one}`),
  };
  const w = cond[why] ? why : 'ground', sep = w === 'mixed' ? ', ' : ' ';
  const more = en ? `up to ${fmt(up)} more (${d} ${d === 1 ? 'night' : 'nights'})${sep}${cond[w]}${ref}` : `até mais ${fmt(up)} (${d} ${d === 1 ? 'noite' : 'noites'})${sep}${cond[w]}${ref}`;
  return part === 'more' ? more : `${n} · ${more}`;
};

// Estimativa mensal AE (€) a partir das duties (kind + rota). É a PONTE entre o
// modelo da app (1 duty/dia: route + kind) e o `computeAeMonth` do motor. Mapeamento
// dos kind (em setores nominais, que o motor multiplica pelo NS da categoria):
//   • flight          → per-diem da rota (distâncias → ae.perDiem)
//   • office          → OFC4 1,5 NS · OFC8 3 NS (officeType)    (Anexo I.14 · cabine Art. 70 = 3 NS)
//   • training        → FORMANDO em terra/simulador = 3 NS (Art. 43 piloto; só e-learning=0);
//                       INSTRUTOR (role) = €120 (Art. 42). Cabine (Cl.70 não cobre formação) = 0.
//   • standby_airport → ADTY ≥4h não-chamado = 2 NS            (Anexo I.5)
//   • positioning     → pilotos pelos setores (Art. 44.º); cabine pela tabela do Anexo I.18; TAP = dia de AC1/A (bloco 6, L2)
//   • standby_home    → 0 na easyJet (o Anexo I não o paga); TAP cabine = complemento (Cl. 8.ª); TAP pilotos = 0 (Cl. 10.ª)
// Noites fora: awayNights (a noite de cada dia que acaba fora + a estadia até ao serviço seguinte que parte dali; bloco 6, L13).
// Módulo PURO. duties = mapa { date: { route, kind, nightStop?, deleted? } }. Devolve o objeto do motor (base, perDiem,
// nightStops €, extras, total) + positioning, annual (subsídios e prestações do mês), chefia (TAP) + meta — ou null.
// `serviceStart` (data de entrada), `history` (linha do tempo da categoria), `events` (as férias, para o mês do subsídio da TAP)
// e `lifestyle` (PPY como estilo de vida) servem as prestações que dependem deles (bloco 6, L1/L3/L4/L11).
// `startExact`: o tripulante deu o DIA da entrada (a data guarda-se ao mês) — sem ele, o mês da entrada e os subsídios desse ano
// ficam incertos (ae/tables.js: entryFrac, admissionRange, entryMonthBase).
// `baseAt`: a base (código ou função do dia) — na TAP os dias de calendário contam-se na hora da base (tapCalendarDays).
// `serviceEnd`: o 1.º mês já fora da companhia (o ano da saída: subsídios proporcionais — ae/tables.js, leavingAt).
// `today` ('AAAA-MM-DD', por omissão hoje): a prestação complementar dos pilotos TAP só é certa num mês já passado.
export const monthlyAe = (duties = {}, category, contract = '12/12', ae, { ym = null, index = 1, fleet, fullShare, serviceStart = null, startExact = false, serviceEnd = null, largada = null, history = null, events = [], lifestyle = false, baseAt = null, today = null, codeDays = null, codesBy = null } = {}) => {
  if (!ae || !category || !ae.computeAeMonth) return null;
  if (ym && ae.hasTableFor && !ae.hasTableFor(category, ym)) return null;   // sem tabela nesse mês → o mês não dá € (bloco 5)
  const byDay = !!ae.PER_DIEM_BY_DAY;   // TAP: ajudas de custo por dia de calendário (tapCalendarDays)
  const dailyRoles = new Set(ae.DAILY_ROLES || []);       // papéis pagos por DIA: uma vez por dia (Art. 42.º; Anexo I.16)
  const groundOnly = new Set(ae.GROUND_ONLY_ROLES || []); // instrutor dos pilotos easyJet: só em terra/simulador (Art. 42.º)
  const flightOnly = new Set(ae.FLIGHT_ONLY_ROLES || []); // LTC dos pilotos easyJet: treino em linha, só num voo (Art. 42.º, n.º 3)
  let domEur = 0, domMaxDelta = 0, turnEur = 0, turnN = 0;            // voo doméstico (Art. 37.º, n.º 8) e turnaround longo (Art. 37.º-A)
  // Dia de escritório: piloto OFC4 = 1,5 NS (Anexo I.14); cabine = 3 NS (Art. 70) — só tem
  // OFFICE_SECTORS, não OFC4/8 → sem o fallback pagava €0 ao dia de terra da cabine.
  const office4 = ae.OFFICE4_SECTORS || ae.OFFICE_SECTORS || 0;
  const flights = [];                 // arrays de distâncias (NM) por voo → computeAeMonth
  let nightAll = 0, nightBreaks = [], nightWhy = null, nightCodes = [];   // as pernoitas que dependem de um código por conhecer (ver awayNightsRange)
  let extraSectors = 0, adtyEur = 0, instrEur = 0, withRoute = 0, missing = 0, count = 0, officeDays = 0, adtyDays = 0, instructorDaysAuto = 0, nightStops = 0, ddoDaysAuto = 0, wflyDaysAuto = 0, idoDaysAuto = 0, trainDaysAuto = 0;
  let posMin = 0, posMax = 0, posCount = 0;
  // Duração report→fim de um serviço (volta à meia-noite); null sem horas completas.
  const svcDurMin = (s) => {
    const m = (x) => { const mm = /^(\d{1,2}):([0-5]\d)$/.exec(x || ''); return mm ? (+mm[1]) * 60 + (+mm[2]) : null; };
    const r = m(s.report_time), e = m(s.block_on);
    if (r == null || e == null) return null;
    return e >= r ? e - r : e + 1440 - r;
  };
  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    if (ym && !String(date).startsWith(ym)) continue;
    count++;
    // Primária + extra (ORO.FTL.210/Cl.52 contam por serviço). Pernoita day-level (Art. 39 = 2×NS, 1 noite/dia).
    const svcs = [d, ...(Array.isArray(d.extra) ? d.extra : [])];
    const rolesPaidToday = new Set();
    const dayHasFlight = svcs.some((s) => s && (s.kind || 'flight') === 'flight');
    const dayHasSb = svcs.some((s) => s && s.kind === 'standby_airport');
    // Dia de FOLGA PUBLICADA trabalhado (condição no serviço): DDO (escalado), WFLY
    // (voluntário) ou IDO (infringida, sem o aviso devido) — conta UMA vez por DIA (a
    // folga é do dia, não do período de serviço). Cl.68 junta DDO+IDO ("trabalhar/
    // infringir dia de descanso"; IDO paga o dobro do DDO); WFLY = Cl.69.
    // Um WFLY que entra na folga seguinte paga também o DDO ou o IDO (cabine Cl. 67.ª/5) → 'wfly+ddo' / 'wfly+ido'.
    const dows = new Set(svcs.flatMap((s) => (s && s.dayOffWorked ? String(s.dayOffWorked).split('+') : [])));
    if (dows.has('wfly')) wflyDaysAuto++;
    if (dows.has('ido')) idoDaysAuto++; else if (dows.has('ddo')) ddoDaysAuto++;   // os dois no mesmo dia: o IDO (o maior)
    for (const s of svcs) {
      if (!s) continue;
      const kind = s.kind || 'flight';
      if (!byDay && (kind === 'positioning' || kind === 'flight')) {
        const po = positioningOf(ae, category, s, { date, index, fleet });
        posMin += po.min; posMax += po.max; posCount += po.count; missing += po.missing;
      }
      if (byDay && kind !== 'flight') continue;   // TAP: os dias sem voo contam-se por dia de calendário (abaixo)
      if (kind === 'office') {
        // Dia de escritório: OFC4 (1,5 NS) por defeito; OFC8 (3 NS = dia inteiro, que a lei
        // equipara ao dever ad-hoc Art. 43) quando marcado. Cabine = rate único (office4 já
        // resolve p/ OFFICE_SECTORS). Anexo I.14.
        extraSectors += (s.officeType === 'ofc8' && ae.OFFICE8_SECTORS) ? ae.OFFICE8_SECTORS : office4;
        officeDays++; continue;
      }
      if (kind === 'standby_airport') {
        // ADTY FINO (Anexo I.5 piloto / Art. 58 cabine) em € via o módulo do AE — as matrizes
        // diferem (piloto em setores NOMINAIS, cabine em setores MÉDIOS): chamado = há VOO no
        // mesmo dia; ≥4h pela duração real (sem horas → o garantido, < 4 h: auditoria A-220 — nunca presumir as 4 h). AEs sem o
        // item (ex. TAP) → 0: não se inventa prestação que o acordo não tem.
        if (ae.airportStandby) {
          const dm = svcDurMin(s);
          adtyEur += ae.airportStandby(category, { called: dayHasFlight, over4h: dm != null && dm >= 240, index, ym: date });   // sem horas → o garantido (< 4 h), A-220
          adtyDays++;
        }
        continue;
      }
      // PAPEL desempenhado no serviço (VOO ou FORMAÇÃO — como no form) — pago como a LEI
      // o define: instrutor €/dia (Art. 42) · uprank €/SETOR (Cl. 34) · CCLT €/dia ·
      // CTI-Flexi €/dia (Cl. 35). `s.instructor` legado = papel 'instr'. Só AEs com o item.
      if (kind === 'flight' || kind === 'training') {
        const role = s.role || (s.instructor ? 'instr' : null);
        if (role) {
          // Instrutor (pilotos easyJet, Art. 42.º): "por cada dia que os pilotos com a qualificação executem tais funções em
          // terra, incluindo em simulador" → 0 num voo, e uma vez por dia (auditoria A-045/A-064/A-079).
          const paid = !(groundOnly.has(role) && kind !== 'training') && !(flightOnly.has(role) && kind !== 'flight') && !(dailyRoles.has(role) && rolesPaidToday.has(role));
          const eur = paid ? roleEurFor(ae, category, role, s.sectors, date) : 0;
          if (eur > 0) { instrEur += eur; instructorDaysAuto++; if (dailyRoles.has(role)) rolesPaidToday.add(role); }
        } else if (kind === 'training' && !s.eLearning && ae.ADHOC_SECTORS) {
          // FORMANDO em formação de terra/simulador = 3 NS (Art. 43 piloto; só e-learning=0).
          // Gated em ae.ADHOC_SECTORS: só o piloto tem o item — a cabine (Cl.70 NÃO cobre
          // formação) fica base-only; não se inventa prestação. Não conta como "papel".
          extraSectors += ae.ADHOC_SECTORS; trainDaysAuto++;
        }
      }
      // standby_home / training sem papel → 0 na easyJet; positioning → acima (positioningOf).
      if (kind !== 'flight') continue;
      // Voo com standby de AEROPORTO prévio declarado (special 225) = FOI CHAMADO do standby →
      // ADTY pelo tempo de standby (só quando não há duty de standby à parte no mesmo dia).
      const ps = s.special && s.special.preStandby;
      if (ae.airportStandby && !dayHasSb && ps && ps.type === 'airport' && Number(ps.standbyH) > 0) {
        adtyEur += ae.airportStandby(category, { called: true, over4h: Number(ps.standbyH) >= 4, index, ym: date });
        adtyDays++;
      }
      if (byDay) continue;   // TAP: os dias de calendário contam-se à parte (tapCalendarDays)
      turnEur += turnaroundOf(ae, category, s, { date, index });
      if (typeof ae.turnaround === 'function') turnN += turnaroundsOf(s).filter((min) => ae.turnaround(category, min, index, date) > 0).length;
      const dists = sectorDistancesNM(s);
      if (!dists.length || dists.some((x) => x == null)) { missing++; continue; }  // rota incompleta
      flights.push(dists);
      { const dm = domesticOf(ae, category, s, { date, index }); domEur += dm.eur; domMaxDelta += dm.max - dm.eur; }
      withRoute++;
    }
  }
  // ── TAP: tudo por dia de calendário (Cl. 7.ª/8.ª cabine · Cl. 9.ª pilotos; bloco 6, L5) ──
  let groundEur = 0, groundMaxDelta = 0, complEur = 0, chefia = 0, extrasMaxDelta = 0, prestCompl = null;
  const abDays = [];   // dias de terra com per diem A ou B (pilotos TAP) — para a prestação complementar
  const maybeADays = [];   // dias de formação sem tipo (A, B ou nenhum): { date, delta } — o que somaram ao máximo do per diem
  const lateCancel = new Set((events || []).filter((e) => e && e.type === 'lateCancelDays' && e.date).map((e) => String(e.date)));
  if (byDay) {
    const td = tapCalendarDays(duties, ym || '', { baseAt });
    td.flightDays.forEach((f) => flights.push(ae.GROUND_PER_DIEM ? { dists: f.dists, longHaul: f.longHaul } : f.dists));
    const stays = new Set(td.stayDays);
    withRoute = td.withRoute; missing = td.missing;
    for (const g of td.groundDays) {
      const ks = g.list;
      if (ae.GROUND_PER_DIEM) {
        // Pilotos (Cl. 9.ª): assistência no aeroporto e simulador como aluno → A (coluna da frota: não há voo efetivo); e-learning
        // ou refrescamento → B; formação sem o tipo → B certo, A possível. "Prevalecerá (...) a alínea a)" (n.º 2): o dia de A ou
        // de B deixa de ser dia de estadia (um per diem por dia).
        // Formação sem o tipo: há formação que não paga A nem B (Cl. 10.ª, n.º 2, d)) → certo 0 (ou o B da estadia, se o dia
        // já o era), possível o A (revisão independente do bloco 6).
        const isA = ks.some((x) => x.kind === 'standby_airport' || (x.kind === 'training' && x.trainingType === 'sim'));
        // B também: inspeções médicas e atos médicos a mando da empresa (Cl. 9.ª, n.º 1, b), iii)) — escritório marcado 'medical'.
        const isB = ks.some((x) => (x.kind === 'training' && (x.eLearning || x.trainingType === 'ground')) || (x.kind === 'office' && x.officeType === 'medical'));
        const maybeA = ks.some((x) => x.kind === 'training' && !x.eLearning && !x.trainingType);
        if (isA) { flights.push({ dists: [0], longHaul: false }); stays.delete(g.date); abDays.push(g.date); continue; }
        const b = ae.perDiemB ? ae.perDiemB(category, g.date) : null;
        if (isB) { if (b != null) groundEur += b; stays.delete(g.date); abDays.push(g.date); continue; }
        if (maybeA) {
          const a = ae.perDiem(category, [0], 1, fleet, g.date, { longHaul: false });
          if (a != null) { const delta = a - (stays.has(g.date) && b != null ? b : 0); groundMaxDelta += delta; if (!stays.has(g.date)) maybeADays.push({ date: g.date, delta }); }
        }
      } else if (ae.EXTRAORD_FROM_ROSTER && ae.extraord) {
        // Cabine (Cl. 8.ª): assistência no aeroporto não acionada = 2 × o complemento (n.º 2); em casa, formação presencial,
        // deslocação às instalações (escritório) = 1 ×; e-learning não é deslocação (fica de fora). Prevalece o valor superior
        // (n.º 3): num dia de estadia (AC2) soma-se só o que passar da AC2.
        // (g) medicina do trabalho e f) testes = escritório marcado 'medical': também 1 ×.)
        const mult = Math.max(0, ...ks.map((x) => (x.kind === 'standby_airport' ? 2 : (x.kind === 'standby_home' || x.kind === 'office' || (x.kind === 'training' && !x.eLearning)) ? 1 : 0)));
        const each = ae.extraord(g.date, category);
        if (!mult || each == null) continue;
        const comp = mult * each;
        // Também num dia de cancelamento tardio registado (AC2, Cl. 7.ª, n.º 2, a)): "prevalecerá o pagamento de valor superior".
        const ac2 = (stays.has(g.date) || lateCancel.has(g.date)) ? (ae.nightStop(category, 1, g.date) || 0) : 0;
        complEur += Math.max(0, comp - ac2);
      }
    }
    nightStops = stays.size;
    // Prestação retributiva complementar dos pilotos TAP (regulamento de retribuições, Cl. 10.ª): o piloto "com disponibilidade"
    // que não seja escalado para serviços de per diem A ou B (ou simulador como verificador) em pelo menos 5 dias de calendário no
    // mês recebe o per diem A (a coluna da frota — não há voo efetivo; Anexo, alínea b)) por cada dia em falta, até 5. Só com a
    // escala do mês (algum serviço nesse mês). Férias, doença ou a entrada a meio do mês deixam a "disponibilidade" em dúvida →
    // certo 0, possível os dias. (O n.º 5 — a operação da TAP 50 % abaixo do mês homólogo — a app não sabe.)
    if (ae.PREST_COMPL_DAYS && ym) {
      const ab = new Set([...td.flightDays.map((f) => f.date), ...stays, ...abDays]);
      for (const date of Object.keys(duties || {})) {
        const d = duties[date];
        if (!d || d.deleted || !date.startsWith(ym)) continue;
        if ([d, ...(Array.isArray(d.extra) ? d.extra : [])].some((s) => s && s.kind === 'training' && (s.role === 'instr' || s.instructor))) ab.add(date);   // verificador
      }
      const hasRoster = Object.keys(duties || {}).some((date) => date.startsWith(ym) && duties[date] && !duties[date].deleted);
      // Uma formação SEM TIPO pode ser A, B ou nenhum (Cl. 10.ª, n.º 2, d)): contam-se os três casos juntos — todos "nenhum" (o
      // dia fica em falta), todos B, todos A — e fica o menor como certo e o maior como máximo (revisão de 2026-11-11: o certo
      // contava a prestação e o máximo somava-lhe ainda o A do dia).
      const mA = maybeADays.filter((x) => !ab.has(x.date));
      const N = ae.PREST_COMPL_DAYS, c = ab.size, M = mA.length;
      const d0 = Math.max(0, N - c), dM = Math.max(0, N - c - M);
      const a = d0 ? ae.perDiem(category, [0], 1, fleet, ym, { longHaul: false }) : null;
      const b = M && ae.perDiemB ? (ae.perDiemB(category, `${ym}-15`) || 0) : 0;
      if (hasRoster && d0 && a != null) {
        const t0 = d0 * a, tB = M * b + dM * a, tA = M * a + dM * a;
        const sure = r2(Math.min(t0, tB)), top = r2(Math.max(t0, tA));
        // Só é certa num mês PASSADO e com escala antes dele (o mês em curso, os futuros e o 1.º mês com dados podem não ter a escala
        // toda); férias, baixa, a entrada ou a saída no mês deixam a "disponibilidade" (n.º 1) em dúvida → só como máximo.
        const todayYm = String(today || new Date().toISOString().slice(0, 10)).slice(0, 7);
        const earlier = Object.keys(duties || {}).some((date) => date.slice(0, 7) < ym && duties[date] && !duties[date].deleted);
        // A baixa (n.º 2, b)): "desde o 11.º dia inclusive, no ano civil, até ao limite máximo de 50 dias no ano civil" conta como
        // disponível → só põem em dúvida os dias de baixa do mês que sejam dos 10 primeiros ou passem dos 50 do ano, e o mês a
        // seguir a passar os 50 (n.º 3: "será descontado ... um número equivalente de dias de disponibilidade ... no mês seguinte").
        const sickYear = [...new Set(tenureEvents(events, serviceStart, serviceEnd).filter((e) => e && e.type === 'sickDays' && /^\d{4}-\d{2}-\d{2}$/.test(String(e.date)) && String(e.date).startsWith(ym.slice(0, 4))).map((e) => String(e.date)))].sort();
        const sickDoubt = sickYear.some((d, i) => d.startsWith(ym) && (i < 10 || i >= 50))
          || (sickYear.length > 50 && ymShift(sickYear[50].slice(0, 7), 1) === ym)
          || (events || []).some((e) => e && e.type === 'sickDays' && String(e.date).length === 7 && e.date === ym);   // baixa registada só ao mês
        const doubt = !(ym < todayYm) || !earlier || sickDoubt
          || (events || []).some((e) => e && e.type === 'vacDays' && String(e.date).startsWith(ym))
          || (serviceStart && String(serviceStart).slice(0, 7) === ym) || (serviceEnd && ymShift(serviceEnd, -1) === ym);
        groundMaxDelta -= mA.reduce((acc, x) => acc + x.delta, 0);   // esses dias contam-se aqui, não no máximo do per diem
        prestCompl = { days: d0, eur: doubt ? 0 : sure, max: top };
        if (!doubt) complEur += sure;
        extrasMaxDelta += top - (doubt ? 0 : sure);
      }
    }
    // Cabine: e-learning (Cl. 13.ª) e DHC fora de C/CL (Cl. 12.ª, n.º 4) do mês ANTERIOR, pagos neste.
    if (ae.ELEARN_EUR_H && ym) {
      const prevYm = ymShift(ym, -1);
      const yr = prevYm.slice(0, 4);
      let h0 = 0, h1 = 0;
      for (const date of Object.keys(duties || {})) {
        const d = duties[date];
        if (!d || d.deleted || !date.startsWith(yr) || date.slice(0, 7) > prevYm) continue;
        for (const s of [d, ...(Array.isArray(d.extra) ? d.extra : [])]) {
          if (!s || s.kind !== 'training' || !s.eLearning) continue;
          const r = clockMin(s.report_time), e = clockMin(s.block_on);
          if (r == null || e == null) continue;   // sem horas não se sabe quantas (fica de fora)
          const h = ((e >= r ? e - r : e + 1440 - r)) / 60;
          if (date.slice(0, 7) === prevYm) h1 += h; else h0 += h;
        }
      }
      const paidH = Math.min(ae.ELEARN_MAX_H, h0 + h1) - Math.min(ae.ELEARN_MAX_H, h0);
      if (paidH > 0) complEur += r2(paidH * ae.ELEARN_EUR_H);
      const upH = ae.ELEARN_MAX_H_UP ? Math.min(ae.ELEARN_MAX_H_UP, h0 + h1) - Math.min(ae.ELEARN_MAX_H_UP, h0) : paidH;
      if (upH > paidH) extrasMaxDelta += r2((upH - paidH) * ae.ELEARN_EUR_H);
      const ac1Prev = ae.perDiem(category, [1], 1, undefined, prevYm);
      let econ = 0;
      for (const date of Object.keys(duties || {})) {
        const d = duties[date];
        if (!d || d.deleted || date.slice(0, 7) !== prevYm) continue;
        for (const s of [d, ...(Array.isArray(d.extra) ? d.extra : [])]) {
          if (!s || !s.dhcEconomy) continue;
          econ += s.kind === 'positioning' ? 1 : dhRuns(s).length;
        }
      }
      if (econ && ac1Prev != null) complEur += r2(econ * ac1Prev * ae.DHC_ECON_PCT);
    }
    // Adicional de chefia (Cl. 11.ª): 8 % das AC1 + AC2 do mês ANTERIOR, ao supervisor de cabine.
    const prev = ym ? ymShift(ym, -1) : null;
    const catPrev = prev && Array.isArray(history) && history.length ? (resolveCrew(history, prev).category || category) : category;   // o direito nasce no mês das ajudas
    if (ae.isChefia && ae.isChefia(catPrev) && ae.CHEFIA_PCT && ym) {
      const tp = tapCalendarDays(duties, prev, { baseAt });
      const ac1 = ae.perDiem(catPrev, [1], 1, undefined, prev), ac2 = ae.nightStop(catPrev, 1, prev);
      if (ac1 != null && ac2 != null) chefia = r2((tp.flightDays.length * ac1 + tp.stayDays.length * ac2) * ae.CHEFIA_PCT);
    }
  } else {
    // (2026-12-24) Com um código que a app não conhece paga-se o que é certo em todas as leituras; o resto diz-se à parte, com o motivo.
    const nr = awayNightsRange(duties, ym, { throughGround: !!ae.NIGHTS_ANY_DUTY, codeDays, codesBy, baseAt });
    nightStops = nr.sure.length; nightAll = nr.all.length; nightBreaks = nr.breaks; nightWhy = nr.why; nightCodes = nr.codes;
  }
  const aeArgs = { category, contract, duties: flights, nightStops, extraSectors, index, fleet, ym, fullShare, serviceStart, largada, history };
  const month = ae.computeAeMonth(aeArgs);
  if (!month) return null;
  const nightMaxM = nightAll > nightStops ? ae.computeAeMonth({ ...aeArgs, nightStops: nightAll }) : null;   // o mesmo cálculo, com as noites todas
  const sectorEur = month.extras || 0;   // o que os setores nominais pagam (escritório e formação), antes dos acertos
  // O mês da ENTRADA: o vencimento pelos dias desde a entrada (base ÷ 30 × dias, nunca mais do que o mês); sem o dia → incerto,
  // de 1 dia ao mês todo (antes pagava-se sempre o mês todo). Um intervalo que o acordo já desse (KPI da TAP…) escala com ele.
  const fullBase = month.base;   // a base do mês inteiro: o dia de baixa vale esta ÷ 30, mesmo no mês da entrada
  const eb = entryMonthBase(month.base, serviceStart, ym, startExact);
  if (eb && eb.min < month.base) {
    const k = eb.min / month.base, kMax = eb.max / month.base, br = month.baseRange;
    const nb = r2(eb.min);
    month.total = r2(month.total - month.base + nb);
    month.baseRange = (eb.max > eb.min || br)
      ? { min: r2((br ? br.min : month.base) * k), max: r2((br ? br.max : month.base) * kMax), reason: eb.max > eb.min ? 'admission' : br.reason }
      : null;
    month.base = nb;
  }
  // TAP (RRRGS Cl. 20.ª / AE Cl. 37.ª): nos dias de baixa a TAP paga o líquido (dias 1–3) ou completa o subsídio da Segurança Social
  // até ao líquido — a app não calcula líquidos → a base desses dias fica incerta: de base − dias × base ÷ 30 (a convenção dos
  // acordos) ao máximo. Os dias com serviço não contam (como em aeEvents.eventCounts).
  if (ae.SICK_NET_TOPUP && ym && month.base > 0) {
    // só as baixas do período nesta companhia (com o dia da entrada dado, só desde esse dia)
    const sick = new Set(tenureEvents(events, serviceStart, serviceEnd).filter((e) => e && e.type === 'sickDays' && /^\d{4}-\d{2}-\d{2}$/.test(String(e.date)) && String(e.date).startsWith(ym)
      && !(duties[e.date] && !duties[e.date].deleted)).map((e) => String(e.date)));
    if (sick.size) {
      const [yy, mm] = ym.split('-').map(Number), dim = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
      const loss = sick.size >= dim ? month.base : Math.min(month.base, r2((fullBase * sick.size) / 30));
      const br = month.baseRange;
      // os motivos somam-se (a baixa não apaga a dúvida do dia de entrada nem a da atualização do vencimento)
      const reasons = [...new Set([...(br ? (br.reasons || [br.reason]) : []), 'tapSick'].filter(Boolean))];
      month.baseRange = { min: r2((br ? br.min : month.base) - loss), max: br ? br.max : month.base, reason: 'tapSick', ...(reasons.length > 1 ? { reasons } : {}) };
      month.base = r2(month.base - loss);
      month.total = r2(month.total - loss);
    }
  }
  // Acertos depois do motor do acordo (as parcelas continuam a somar ao total):
  const bump = (field, v) => { if (!v) return; month[field] = r2((month[field] || 0) + v); month.total = r2(month.total + v); };
  if (groundEur) { bump('perDiem', groundEur); month.variable = r2((month.variable || 0) + groundEur); }
  // Voo doméstico: é per diem (Art. 37.º, n.º 8) → soma à parcela do per diem; o do mesmo país estrangeiro só ao máximo.
  domEur = r2(domEur);
  if (domEur) { bump('perDiem', domEur); month.variable = r2((month.variable || 0) + domEur); }
  month.domestic = domEur;
  groundMaxDelta += domMaxDelta;
  if (complEur || chefia) { bump('extras', r2(complEur + chefia)); month.variable = r2((month.variable || 0) + complEur + chefia); }
  month.chefia = chefia;
  if (prestCompl) month.prestCompl = prestCompl;
  month.extrasMax = extrasMaxDelta > 0 ? r2((month.extras || 0) + extrasMaxDelta) : null;   // e-learning da TAP: o máximo
  month.perDiemMax = groundMaxDelta > 0 ? r2(month.perDiem + groundMaxDelta) : null;
  posMin = r2(posMin); posMax = r2(posMax);
  month.positioning = posMin; month.positioningMax = posMax; month.positioningCount = posCount;
  if (posMin) { month.total = r2(month.total + posMin); month.variable = r2((month.variable || 0) + posMin); }
  // Subsídios e prestações que caem neste mês (annualItems de cada acordo). Fora do `variable`: são fixos do ano.
  const annualItems = (ym && typeof ae.annualItems === 'function')
    ? ae.annualItems(category, { ym, contract, index, fullShare, serviceStart, startExact, serviceEnd, largada, history, events: events || [], lifestyle })
    : [];
  month.annualItems = annualItems;
  month.annual = r2(annualItems.reduce((a, x) => a + (x.eur || 0), 0));
  if (month.annual) month.total = r2(month.total + month.annual);
  // DDO/WFLY/IDO derivados das condições — valorizados pelo monthExtras do próprio AE (a
  // lei). AE sem o item (ex. TAP) → monthExtras ignora a chave → 0 (não se inventa prestação).
  const cond = (ddoDaysAuto || wflyDaysAuto || idoDaysAuto) && ae.monthExtras
    ? ae.monthExtras(category, { ddo: ddoDaysAuto, wfly: wflyDaysAuto, ido: idoDaysAuto }, { index, ym, contract, fullShare })
    : null;
  const condEur = cond ? +(cond.total).toFixed(2) : 0;
  turnEur = r2(turnEur);
  month.turnaround = turnEur;   // turnaround planeado de 90 min ou mais (Art. 37.º-A) — entra nos extras da escala
  const plusEur = +(adtyEur + instrEur + condEur + turnEur).toFixed(2);
  if (plusEur) {
    month.extras = +(((month.extras || 0) + plusEur)).toFixed(2);
    month.variable = +(((month.variable || 0) + plusEur)).toFixed(2);
    month.total = +(((month.total || 0) + plusEur)).toFixed(2);
  }
  // DE QUE SÃO FEITOS OS EXTRAS da escala: { id, n, eur }, a somar sempre `month.extras` (o cêntimo do arredondamento vai para a
  // parte maior). Só para mostrar — nenhum total nasce aqui (os nomes: data/extrasLine.js).
  const courseEur = extraSectors > 0 ? r2((sectorEur * trainDaysAuto * (ae.ADHOC_SECTORS || 0)) / extraSectors) : 0;
  const prestEur = prestCompl ? prestCompl.eur : 0;
  const extrasItems = [
    { id: 'office', n: officeDays, eur: r2(sectorEur - courseEur) }, { id: 'course', n: trainDaysAuto, eur: courseEur },
    { id: 'adty', n: adtyDays, eur: r2(adtyEur) }, { id: 'role', n: instructorDaysAuto, eur: r2(instrEur) },
    ...((cond && cond.items) || []).map((it) => ({ id: it.id, n: it.n, eur: r2(it.total || 0) })),
    { id: 'turnaround', n: turnN, eur: turnEur },
    { id: 'compl', n: null, eur: r2(complEur - prestEur) }, { id: 'prestCompl', n: null, eur: r2(prestEur) }, { id: 'chefia', n: null, eur: r2(chefia) },
  ].filter((it) => it.eur > 0);
  const cent = r2((month.extras || 0) - extrasItems.reduce((a, it) => a + it.eur, 0));
  if (cent && extrasItems.length) { const big = extrasItems.reduce((a, it) => (it.eur > a.eur ? it : a)); big.eur = r2(big.eur + cent); }
  return { ...month, extrasItems, withRoute, missing, count, officeDays, adtyDays, instructorDaysAuto, trainDaysAuto, ddoDaysAuto, wflyDaysAuto, idoDaysAuto, nightStopDays: nightStops,
    ...(nightMaxM ? { nightStopDaysMax: nightAll, nightStopsMax: nightMaxM.nightStops, nightBreaks, nightWhy, nightCodes } : {}) };
};

// CAMINHO ÚNICO do total mensal AE (€) — usado por Home, Perfil e Cálculos para
// mostrarem o MESMO número. `monthlyAe.total` já inclui base + abono (cabine, UMA vez)
// + per-diem + pernoita + escritório/ADTY; somamos só os EXTRAS manuais do mês.
// extras = mapa de contadores { <id>: n }. Devolve número (€), ou null sem ae/categoria.
export const aeMonthTotal = (duties = {}, category, contract = '12/12', ae, { ym = null, index = 1, extras = {}, fleet, fullShare, serviceStart = null, startExact = false, serviceEnd = null, largada = null, history = null, events = [], lifestyle = false, baseAt = null, codeDays = null, codesBy = null } = {}) => {
  if (!ae || !category) return null;
  if (ym && ae.hasTableFor && !ae.hasTableFor(category, ym)) return null;   // sem tabela nesse mês → sem €
  const m = monthlyAe(duties, category, contract, ae, { ym, index, fleet, fullShare, serviceStart, startExact, serviceEnd, largada, history, events, lifestyle, baseAt, codeDays, codesBy });
  const baseTotal = m ? m.total : (ae.monthlyBase ? (ae.monthlyBase(category, { contract, index, ym, fullShare, serviceStart, largada, history }) || 0) : 0);
  const xt = ae.monthExtras ? ae.monthExtras(category, extras, { index, ym, contract, fullShare }) : null;
  return +(baseTotal + (xt ? xt.total : 0)).toFixed(2);
};

// € dos EXTRAS (eventos) que entram num mês — o MESMO caminho do total do mês (eventCounts + ae.monthExtras): só os eventos
// desse mês, a doença pela regra do acordo, a base que sai nos dias de baixa, as ausências em dias com serviço fora
// (auditoria A-194, bloco 5: o "Soma ao mês" somava os eventos de todos os meses a valor cheio). null sem acordo/categoria.
export const extrasMonthEur = (ae, category, events = [], ym, { duties = null, index = 1, contract = '12/12', fullShare } = {}) => {
  if (!ae || !ae.monthExtras || !category || !ym) return null;
  if (ae.hasTableFor && !ae.hasTableFor(category, ym)) return null;
  const counts = eventCounts(events || [], ym, duties, ae.SICK_FIRST3 !== false);
  return ae.monthExtras(category, counts, { index, ym, contract, fullShare }).total;
};

// ── O VALOR DE UM SERVIÇO (auditoria L10, bloco 6) ──
// Uma só função para o € de um serviço nos ecrãs (Detalhe, Escala, formulário, importação, Simulação, Início): as MESMAS regras e o
// MESMO índice do total do mês — a soma dos serviços bate com o mês. Devolve { perDiem, positioning, positioningMax, nightStop,
// other: { lbl: {pt, en}, eur, max? } } (null onde não há). `daySvcs` = os serviços do dia (assistência chamada = há voo no dia).
// TAP: o € é do DIA (AC1 / per diem A, B, complemento) — num dia com voo, um serviço sem voo não paga à parte.
// `duties` (a escala): na TAP, o € de cada dia de calendário fica no 1.º serviço que o toca — com a escala à volta, dois serviços
// de datas seguidas que caem no mesmo dia da base não o contam duas vezes (a soma dos serviços = o mês).
export const serviceMoney = (ae, category, svc, { date, fleet, daySvcs = null, baseAt = null, duties = null } = {}) => {
  const out = { perDiem: null, positioning: null, positioningMax: null, nightStop: null, other: null };
  if (!ae || !category || !svc) return out;
  const kind = svc.kind || 'flight';
  const idx = aeIndex(ae, date);
  const day = Array.isArray(daySvcs) && daySvcs.length ? daySvcs : [svc];
  const dayHasFlight = day.some((x) => x && ((x.kind || 'flight') === 'flight' || x.kind === 'positioning'));
  if (ae.PER_DIEM_BY_DAY) {
    if (kind === 'flight' || kind === 'positioning') {
      // "Por cada dia de calendário" (Cl. 7.ª/9.ª): o € é do DIA — fica no 1.º serviço de voo/DHC do dia (os outros: `dayCounted`)
      // e um serviço que cruza a meia-noite leva um por cada dia em curso (revisão independente do bloco 6). A mesma conta do mês.
      const inRoster = duties && duties[date] && [duties[date], ...(Array.isArray(duties[date].extra) ? duties[date].extra : [])].includes(svc);
      if (inRoster) {
        const near = {};
        for (let k = -3; k <= 3; k++) { const dk = isoAdd(date, k); if (duties[dk]) near[dk] = duties[dk]; }
        const tdN = tapCalendarDays(near, '', { baseAt });
        const mine = tdN.flightDays.filter((f) => tdN.owners.get(f.date) === svc);
        if (!mine.length) { out.dayCounted = true; return out; }
        let sumN = 0, okN = false;
        for (const f of mine) {
          const v = ae.perDiem(category, f.dists, idx, fleet, f.date, { longHaul: f.longHaul == null ? undefined : f.longHaul });
          if (v != null) { sumN += v; okN = true; }
        }
        if (okN) out.perDiem = r2(sumN);
        return out;
      }
      const flown = day.filter(Boolean).slice().sort((a, b) => (clockMin(a.report_time) ?? 0) - (clockMin(b.report_time) ?? 0))
        .filter((x) => (x.kind || 'flight') === 'flight' || x.kind === 'positioning');
      if (flown.indexOf(svc) > 0) { out.dayCounted = true; return out; }
      const td = tapCalendarDays({ [date]: { ...(flown[0] || svc), extra: flown.slice(1) } }, '', { baseAt });
      let sum = 0, ok = false;
      for (const f of td.flightDays) {
        const v = ae.perDiem(category, f.dists, idx, fleet, f.date, { longHaul: f.longHaul == null ? undefined : f.longHaul });
        if (v != null) { sum += v; ok = true; }
      }
      if (ok) out.perDiem = r2(sum);
      return out;
    }
    if (dayHasFlight) return out;
    if (ae.GROUND_PER_DIEM) {
      if (kind === 'office' && svc.officeType === 'medical') {
        out.other = { lbl: { pt: 'Per diem B — ato médico (RRRGS Cl. 9.ª)', en: 'Per diem B — medical (RRRGS Cl. 9)' }, eur: ae.perDiemB(category, date) };
      } else if (kind === 'standby_airport' || (kind === 'training' && svc.trainingType === 'sim')) {
        out.other = { lbl: { pt: 'Per diem A (RRRGS Cl. 9.ª)', en: 'Per diem A (RRRGS Cl. 9)' }, eur: ae.perDiem(category, [0], 1, fleet, date, { longHaul: false }) };
      } else if (kind === 'training') {
        const maybeA = !svc.eLearning && !svc.trainingType;   // sem o tipo: 0 certo, até ao A (Cl. 10.ª, n.º 2, d))
        out.other = maybeA
          ? { lbl: { pt: 'Formação sem tipo marcado (RRRGS Cl. 9.ª/10.ª)', en: 'Training, type not set (RRRGS Cl. 9/10)' }, eur: 0, max: ae.perDiem(category, [0], 1, fleet, date, { longHaul: false }) }
          : { lbl: { pt: 'Per diem B (RRRGS Cl. 9.ª)', en: 'Per diem B (RRRGS Cl. 9)' }, eur: ae.perDiemB(category, date) };
      }
      return out;
    }
    if (ae.EXTRAORD_FROM_ROSTER && ae.extraord) {
      const mult = kind === 'standby_airport' ? 2 : (kind === 'standby_home' || kind === 'office' || (kind === 'training' && !svc.eLearning)) ? 1 : 0;
      const each = ae.extraord(date, category);
      if (mult && each != null) out.other = { lbl: { pt: mult === 2 ? 'Complemento × 2 (RRRGS Cl. 8.ª)' : 'Complemento (RRRGS Cl. 8.ª)', en: mult === 2 ? 'Supplement × 2 (RRRGS Cl. 8)' : 'Supplement (RRRGS Cl. 8)' }, eur: r2(mult * each) };
    }
    return out;
  }
  if (kind === 'flight') {
    const dists = sectorDistancesNM(svc);
    if (dists.length && !dists.some((x) => x == null)) {
      out.perDiem = ae.perDiem(category, dists, idx, fleet, date);
      // + o setor nominal de cada aterragem doméstica (Art. 37.º, n.º 8) — a mesma conta do mês
      const dm = domesticOf(ae, category, svc, { date, index: idx });
      if (out.perDiem != null && dm.eur) out.perDiem = r2(out.perDiem + dm.eur);
      if (out.perDiem != null && dm.max > dm.eur) out.perDiemMax = r2(out.perDiem + dm.max - dm.eur);
    }
    const tr = turnaroundOf(ae, category, svc, { date, index: idx });
    if (tr > 0) out.other = { lbl: { pt: 'Turnaround longo (Art. 37.º-A)', en: 'Long turnaround (Art. 37-A)' }, eur: tr };
  }
  if (kind === 'flight' || kind === 'positioning') {
    const po = positioningOf(ae, category, svc, { date, index: idx, fleet });
    if (po.count) { out.positioning = po.min; out.positioningMax = po.max; }
  }
  if (svc.nightStop && ae.nightStop) out.nightStop = ae.nightStop(category, idx, date);
  if (kind === 'training') {
    const role = svc.role || (svc.instructor ? 'instr' : null);
    if (!role && !svc.eLearning && ae.adhoc) out.other = { lbl: { pt: 'Formação (Art. 43.º)', en: 'Training (Art. 43)' }, eur: ae.adhoc(category, idx, date) };
  } else if (kind === 'office') {
    if (svc.officeType === 'ofc8' && ae.office8) out.other = { lbl: { pt: 'Dia de escritório (OFC8)', en: 'Office day (OFC8)' }, eur: ae.office8(category, idx, date) };
    else if (ae.office4) out.other = { lbl: { pt: 'Dia de escritório (OFC4)', en: 'Office day (OFC4)' }, eur: ae.office4(category, idx, date) };
    else if (ae.office) out.other = { lbl: { pt: 'Trabalho em terra (Cl. 70.ª)', en: 'Ground duty (Cl. 70)' }, eur: ae.office(category, date) };
  } else if (kind === 'standby_airport' && ae.airportStandby) {
    const r = clockMin(svc.report_time), e = clockMin(svc.block_on);
    const dm = (r != null && e != null) ? (e >= r ? e - r : e + 1440 - r) : null;
    const called = day.some((x) => x && (x.kind || 'flight') === 'flight');
    const eur = ae.airportStandby(category, { called, over4h: dm != null && dm >= 240, index: idx, ym: date });   // sem horas → o garantido (< 4 h), A-220
    if (eur > 0) out.other = { lbl: { pt: 'Assistência no aeroporto (ADTY)', en: 'Airport standby (ADTY)' }, eur };
  }
  return out;
};

// Nomes das prestações que caem num mês (annualItems dos acordos) — partilhados pelo Início e pelos Números.
export const ANNUAL_LABEL = {
  natal: { pt: 'Subsídio de Natal', en: 'Christmas allowance' },
  ferias: { pt: 'Subsídio de férias', en: 'Holiday allowance' },
  benefits: { pt: 'Prestação complementar anual', en: 'Annual supplementary payment' },
  loyalty: { pt: 'Prémio de permanência', en: 'Long-service award' },
  retention: { pt: 'Pagamento de retenção', en: 'Retention payment' },
};
// "Subsídio de Natal" ou, quando falta uma parte que a app não sabe (a média das variáveis, o subsídio de idioma), "… · parte certa".
export const annualLabel = (it, lang = 'pt') => {
  const n = (ANNUAL_LABEL[it && it.id] || { pt: it && it.id, en: it && it.id })[lang === 'en' ? 'en' : 'pt'];
  return it && it.incomplete ? `${n} · ${lang === 'en' ? 'known part' : 'parte certa'}` : n;
};
