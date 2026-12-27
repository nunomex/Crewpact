// PROCESSO DE CARREIRA — o primeiro logbook de tripulante de cabine (mockup
// design/processo-carreira.html, 2026-07-16). Modelo de dados + HTML para PDF assinável,
// no padrão do ftlRecord: módulo PURO (sem expo), testável por golden; a geração do PDF
// vive em data/pdf.js. Regra de ouro: HONESTIDADE DE COBERTURA — o documento diz
// "registos na app desde X" em 3 camadas (a frase por baixo dos totais, o momento no
// Percurso, a marca nos anos parciais) e nunca finge a carreira completa. O € NÃO entra:
// carreira é experiência, não salário. Os números por ano saem do MESMO yearStats das
// Estatísticas (ae:null) — o logbook bate com a app por construção.
import { yearStats, availableYears } from './stats';
import { dayFtlFromDuties } from '../ftl';
import { doneDuties } from './ftlRecord';
import { durHM } from './duration';
import { esc, paperDoc, topLine, fields, numbers, signature, dateTxt, ymTxt, madeTxt, mon3 } from './paper';
// ── Modelo ──────────────────────────────────────────────────────────────────
// `baseAt(cat, ym)` (opcional) = base mensal da categoria à data, vinda do AE. É o que
// PROVA uma promoção: a ordem dos arrays CATEGORIES não é fiável (a TAP cabine ordena
// júnior→sénior, as outras ao contrário), mas a tabela salarial do próprio AE é monótona
// com a senioridade — "promoção" = base superior à data da mudança, com fonte. Sem
// baseAt (perfis FTL-only), a mudança fica com o rótulo neutro.
// LINHA DO TEMPO DO CONTRATO (2026-11-03): `companyHistory` e `baseHistory` (as linhas do perfil) dão ao
// Percurso a ENTRADA numa companhia nova, as TRANSFERÊNCIAS de base e as mudanças de VÍNCULO como
// momentos próprios. `companyName(id)` e `baseName(código)` dão os nomes. A mudança de categoria no
// mês da entrada fica dentro desse momento (não é promoção: são acordos diferentes).
const byFromC = (a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
const lineOf = (h, keep) => (Array.isArray(h) ? h : []).filter(keep).map((p) => ({ ...p, from: String(p.from).slice(0, 7) })).sort(byFromC);
export const buildCareerModel = ({
  duties = {}, crewHistory = [], serviceStart = null,
  name = '', crewId = '', operator = '', base = '', categoryNow = '',
  postFlightMin = 0, generatedAt = null, now = new Date(), baseAt = null,
  companyHistory = [], baseHistory = [], companyName = null, baseName = null,
} = {}) => {
  // Só o que JÁ aconteceu (auditoria A-260): o documento é assinado e "reflete" a carreira — um voo planeado para
  // daqui a um mês não é carreira, nem um ano futuro que só tem a escala.
  // O de hoje entra quando acaba (2026-12-23; o corte era pelo dia): a mesma conta do Registo 245.
  duties = doneDuties(duties, { asOf: now, postFlightMin });
  // Serviço como no motor FTL (A-264): standby em casa a 25 % (CS FTL.1.225(b)(3)), reserva a 0 (230(b)), standby
  // colado a um voo dentro do voo, e um voo sem report com o serviço estimado — a mesma conta dos 210.
  const ftlDutyMin = (date) => {
    const d = duties[date];
    const e = d ? dayFtlFromDuties([d, ...(Array.isArray(d.extra) ? d.extra : [])], { postFlightMin, date, duties }) : null;   // (`duties`: o que passa de um dia para o outro conta como nos 210 — ftl, settleDay)
    return e ? (e.servicoMin || 0) : 0;
  };
  const dates = Object.keys(duties)
    .filter((d) => duties[d] && !duties[d].deleted)
    .sort();
  const coverage = dates.length ? { first: dates[0], last: dates[dates.length - 1] } : null;

  // Por ano, pelo yearStats (a MESMA fonte das Estatísticas). Ordem ascendente — um
  // documento de carreira lê-se do princípio para o fim.
  const nowY = String(now.getFullYear());
  const years = availableYears(duties).slice().reverse().map((y) => {
    const st = yearStats(duties, { year: y, ae: null, postFlightMin, now });
    const dutyMin = dates.filter((d) => d.startsWith(y + '-')).reduce((s, d) => s + ftlDutyMin(d), 0);
    return {
      year: y,
      days: st.count, sectors: st.sectors, flightMin: st.flightMin, dutyMin,
      nightStops: st.nightStops,
      // Marcas de ano PARCIAL (honestidade em-linha): o ano onde a cobertura começa a
      // meio ("desde MAR") e o ano corrente ainda a decorrer ("até JUL").
      fromMon: coverage && y === coverage.first.slice(0, 4) && +coverage.first.slice(5, 7) > 1
        ? +coverage.first.slice(5, 7) : null,
      toMon: y === nowY ? now.getMonth() + 1 : null,
    };
  });
  const totals = years.reduce((a, r) => ({
    days: a.days + r.days, sectors: a.sectors + r.sectors, flightMin: a.flightMin + r.flightMin,
    dutyMin: a.dutyMin + r.dutyMin, nightStops: a.nightStops + r.nightStops,
  }), { days: 0, sectors: 0, flightMin: 0, dutyMin: 0, nightStops: 0 });

  // Destinos de TODA a carreira registada — chegadas por código (a mesma leitura da rota
  // do stats: o 1.º código é a origem). Todos os serviços do dia contam (primária + extra).
  const dest = {};
  for (const date of dates) {
    const d = duties[date];
    for (const s of [d, ...(Array.isArray(d.extra) ? d.extra : [])]) {
      if (!s || (s.kind || 'flight') !== 'flight') continue;
      const codes = String(s.route || '').split('-').map((c) => c.trim().toUpperCase()).filter(Boolean);
      for (let i = 1; i < codes.length; i++) dest[codes[i]] = (dest[codes[i]] || 0) + 1;
    }
  }
  const destinations = {
    count: Object.keys(dest).length,
    top: Object.entries(dest).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([code, n]) => ({ code, n })),
  };

  // Percurso: início de serviço + início da COBERTURA da app (o ponto amarelo — a linha
  // do tempo nunca mente) + mudanças do crewHistory (categoria; só-contrato marca-se à parte)
  // + entradas em companhias, transferências de base e mudanças de vínculo (linha do tempo do contrato).
  const hist = (Array.isArray(crewHistory) ? crewHistory : []).filter((p) => p && p.category && p.from);
  const comp = lineOf(companyHistory, (p) => p && p.company && p.from);
  const bLine = lineOf(baseHistory, (p) => p && p.from);
  const nameOf = (id) => (typeof companyName === 'function' ? (companyName(id) || id) : id);
  const placeOf = (c) => (typeof baseName === 'function' ? (baseName(c) || c) : c);
  // O início da CARREIRA é o da 1.ª companhia (o serviceStart, depois de uma mudança, é o da atual).
  const careerStart = comp.length && comp[0].from !== '2000-01' ? comp[0].from : (serviceStart ? String(serviceStart).slice(0, 7) : null);
  const timeline = [];
  if (careerStart) timeline.push({ kind: 'start', ym: careerStart, category: hist.length ? hist[0].category : null, operator: comp.length ? nameOf(comp[0].company) : null });
  if (coverage) timeline.push({ kind: 'coverage', ym: coverage.first.slice(0, 7) });
  const coYms = new Set();
  for (let i = 1; i < comp.length; i++) {
    const ym = comp[i].from;
    if (comp[i].company !== comp[i - 1].company || comp[i].crewType !== comp[i - 1].crewType) {
      coYms.add(ym);
      const crewHere = hist.find((p) => String(p.from).slice(0, 7) === ym);
      const bIdx = bLine.findIndex((p) => p.from === ym);
      const bHere = bIdx > 0 && bLine[bIdx].base && bLine[bIdx].base !== bLine[bIdx - 1].base ? placeOf(bLine[bIdx].base) : null;
      timeline.push({ kind: 'company', ym, operator: nameOf(comp[i].company), category: crewHere ? crewHere.category : null, base: bHere });
    } else if ((comp[i].employment || 'employee') !== (comp[i - 1].employment || 'employee')) {
      timeline.push({ kind: 'employment', ym, employment: comp[i].employment || 'employee' });
    }
  }
  for (let i = 1; i < bLine.length; i++) {
    const ym = bLine[i].from;
    if (!bLine[i].base || bLine[i].base === bLine[i - 1].base || coYms.has(ym)) continue;
    timeline.push({ kind: 'base', ym, base: placeOf(bLine[i].base) });
  }
  for (let i = 1; i < hist.length; i++) {
    const kind = hist[i].category !== hist[i - 1].category ? 'change' : 'contract';
    const ym = String(hist[i].from).slice(0, 7);
    if (coYms.has(ym)) continue;   // a mudança de categoria da ENTRADA vive no momento da companhia
    // Promoção PROVADA pela tabela do AE (base superior à data da mudança); qualquer
    // dúvida (sem AE, base igual, erro) → null → rótulo neutro. Descida também fica
    // neutra: num documento assinável nunca se escreve "despromoção".
    let up = null;
    if (kind === 'change' && typeof baseAt === 'function') {
      let a = null, b = null;
      try { a = baseAt(hist[i - 1].category, ym); b = baseAt(hist[i].category, ym); } catch { /* sem prova → neutro */ }
      if (a != null && b != null && a > 0 && b > 0 && b !== a) up = b > a;
    }
    timeline.push({ kind, ym, category: hist[i].category, contract: hist[i].contract || '12/12', up });
  }
  timeline.sort((a, b) => (a.ym < b.ym ? -1 : a.ym > b.ym ? 1 : 0));

  // Antiguidade (anos completos).
  const serviceYears = serviceStart
    ? Math.max(0, Math.floor((now - new Date(`${String(serviceStart).slice(0, 10)}T00:00:00`)) / (365.25 * 86400000)))
    : null;
  // Depois de uma mudança de companhia, a data do cabeçalho é a da ATUAL ("Na companhia desde").
  const multiCompany = coYms.size > 0;

  return {
    header: { name, crewId, operator, base, categoryNow, serviceStart, serviceYears, generatedAt, multiCompany },
    years, totals, destinations, timeline, coverage,
  };
};

// ── O PAPEL (2026-12-26): a 1 de design/pdf-3.html. O nome é o título; a folha é a de data/paper.js. ──
const LBL = {
  pt: {
    title: 'Processo de carreira', kind: 'Registo pessoal de tripulante', crewId: 'Número', operator: 'Companhia', category: 'Categoria', base: 'Base',
    since: 'Desde', sinceCo: 'Na companhia desde', made: 'Feito em',
    unit: { h: 'horas de voo', sectors: ['setor', 'setores'], days: ['dia de serviço', 'dias de serviço'], airports: ['aeroporto', 'aeroportos'] },
    only: (d) => `Somas dos registos na app, desde ${d}.`, path: 'Percurso', start: (co) => (co ? `Início na ${co}` : 'Início de serviço'), joined: (co) => `Entrada na ${co}`,
    promo: 'Promoção', change: 'Mudança de categoria', cov: 'Primeiro registo na app', contract: 'Contrato', transfer: 'Transferência de base', employment: 'Vínculo',
    emp: { employee: 'contrato com a companhia', agency: 'agência', independent: 'independente' },
    perYear: 'Por ano, nos registos da app', cols: ['Ano', 'Dias', 'Setores', 'Voo', 'Serviço', 'Pernoitas'], total: 'Total', from: 'desde', to: 'até', noData: 'Sem registos na aplicação.',
    dest: 'Destinos', destAll: 'Chegadas a cada aeroporto.', destTop: (n) => `Chegadas aos ${n} aeroportos mais frequentes.`,
    declaration: 'Declaro que os registos acima refletem os meus períodos de serviço tal como registados na aplicação, no período de cobertura indicado.',
    advisory: (d) => `Documento gerado pela CrewPact a partir dos registos individuais do tripulante. Não substitui os registos oficiais do operador nem, para pilotos, a caderneta de voo FCL.050.${d ? ` Cobertura: registos na aplicação desde ${d}.` : ''}`,
  },
  en: {
    title: 'Career record', kind: 'Personal crew record', crewId: 'Number', operator: 'Airline', category: 'Category', base: 'Base',
    since: 'Since', sinceCo: 'With the airline since', made: 'Made on',
    unit: { h: 'flight hours', sectors: ['sector', 'sectors'], days: ['duty day', 'duty days'], airports: ['airport', 'airports'] },
    only: (d) => `Totals of the records in the app, since ${d}.`, path: 'Path', start: (co) => (co ? `Joined ${co}` : 'Service start'), joined: (co) => `Joined ${co}`,
    promo: 'Promotion', change: 'Category change', cov: 'First record in the app', contract: 'Contract', transfer: 'Base transfer', employment: 'Employment',
    emp: { employee: 'direct contract', agency: 'agency', independent: 'self-employed' },
    perYear: 'Per year, in the app records', cols: ['Year', 'Days', 'Sectors', 'Flight', 'Duty', 'Night stops'], total: 'Total', from: 'from', to: 'to', noData: 'No records in the app.',
    dest: 'Destinations', destAll: 'Arrivals at each airport.', destTop: (n) => `Arrivals at the ${n} most frequent airports.`,
    declaration: 'I declare that the records above reflect my duty periods as recorded in the app, within the stated coverage period.',
    advisory: (d) => `Document generated by CrewPact from the crew member’s individual records. It does not replace the operator’s official records nor, for pilots, the FCL.050 pilot logbook.${d ? ` Coverage: records in the app since ${d}.` : ''}`,
  },
};
// Inteiros com separador de milhar (PT espaço, EN vírgula); as horas grandes "2 140 h 05", escritas como toda a app (D1, data/duration.js).
const fmtInt = (n, lang) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : ' ');
const fmtH = (min, lang) => (Number(min) > 0 ? durHM(Number(min), { group: (h) => fmtInt(h, lang) }) : '0 h');
const CSS = `.ev { display: flex; border-top: .75px solid #D6D4CD; padding: 6px 0; font-size: 11px; break-inside: avoid; }
  .ev:first-child { border-top: 1.25px solid #141414; }
  .ev span { width: 80px; flex-shrink: 0; color: #5E5E57; }
  .ev b { font-weight: 700; }
  .tt { margin: 16px 0 0; padding: 10px 0; }
  .only { margin-top: 6px; }
  td { padding: 6px 0; border-top: .75px solid #D6D4CD; font-size: 10.5px; }
  tbody tr:first-child td { border-top: 0; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  .yy { font-weight: 800; }
  .yy i { font-style: normal; font-weight: 500; font-size: 9px; color: #5E5E57; margin-left: 3px; }
  tbody .tr td { font-weight: 800; border-top: 1.25px solid #141414; }
  td.em { text-align: center; padding: 16px 0; color: #5E5E57; }
  .de { display: flex; flex-wrap: wrap; gap: 4px 22px; font-size: 10.5px; margin-top: 5px; }
  .de b { font-size: 12px; }
  .decl { margin-top: 16px; }`;

// `categoryLabel(id, ym)`: o nome da categoria pelo acordo da companhia DESSE mês (sem ym = o atual).
export const careerHtml = (model, lang = 'pt', fontsCss = '', categoryLabel = null) => {
  const L = LBL[lang] || LBL.pt;
  const { header: hd, years, totals, destinations, timeline, coverage } = model;
  const cat = (id, ym) => (id ? (categoryLabel && categoryLabel(id, ym)) || id : null);
  const join = (...xs) => xs.filter(Boolean).join(' · ');
  const say = (e) => (e.kind === 'start' ? join(L.start(e.operator || hd.operator), cat(e.category, e.ym))
    : e.kind === 'coverage' ? L.cov
    : e.kind === 'contract' ? join(L.contract, e.contract)
    : e.kind === 'company' ? join(L.joined(e.operator), cat(e.category, e.ym), e.base ? `${L.base} ${e.base}` : null)
    : e.kind === 'base' ? join(L.transfer, e.base)
    : e.kind === 'employment' ? join(L.employment, L.emp[e.employment] || e.employment)
    : join(e.up === true ? L.promo : L.change, cat(e.category, e.ym)));
  const one = (n, [a, b]) => [fmtInt(n, lang), n === 1 ? a : b];
  const row = (first, r, cls = '') => `<tr${cls}><td class="yy">${first}</td><td>${fmtInt(r.days, lang)}</td><td>${fmtInt(r.sectors, lang)}</td><td>${fmtH(r.flightMin, lang)}</td><td>${fmtH(r.dutyMin, lang)}</td><td>${fmtInt(r.nightStops, lang)}</td></tr>`;
  const part = (r) => r.fromMon && r.fromMon === r.toMon ? (lang === 'en' ? `${mon3(r.fromMon - 1, lang)} only` : `só ${mon3(r.fromMon - 1, lang)}`) : [r.fromMon ? `${L.from} ${mon3(r.fromMon - 1, lang)}` : null, r.toMon ? `${L.to} ${mon3(r.toMon - 1, lang)}` : null].filter(Boolean).join(' · ');
  const since = coverage ? dateTxt(coverage.first, lang) : null;

  return paperDoc({ lang, css: CSS, fontsCss, body: `${topLine(L.kind)}
  <h1>${esc(hd.name || L.title)}</h1>${hd.name ? `<h2>${esc(L.title)}</h2>` : ''}
  ${fields([[L.crewId, hd.crewId], [L.operator, hd.operator], [L.category, cat(hd.categoryNow)], [L.base, hd.base], [hd.multiCompany ? L.sinceCo : L.since, hd.serviceStart ? dateTxt(hd.serviceStart, lang) : ''], [L.made, hd.generatedAt ? madeTxt(hd.generatedAt, lang) : '']])}
  ${numbers([[fmtInt(Math.floor(totals.flightMin / 60), lang), L.unit.h], one(totals.sectors, L.unit.sectors), one(totals.days, L.unit.days), one(destinations.count, L.unit.airports)])}
  ${since ? `<p class="sm only">${esc(L.only(since))}</p>` : ''}
  ${timeline.length ? `<h3>${esc(L.path)}</h3><div>${timeline.map((e) => `<div class="ev"><span>${esc(ymTxt(e.ym, lang))}</span> <b>${esc(say(e))}</b></div>`).join('')}</div>` : ''}
  <h3>${esc(L.perYear)}</h3>
  <table><thead><tr>${L.cols.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${years.length
    ? years.map((r) => row(`${esc(r.year)}${part(r) ? ` <i>${esc(part(r))}</i>` : ''}`, r)).join('') + row(esc(L.total), totals, ' class="tr"')
    : `<tr><td class="em" colspan="6">${esc(L.noData)}</td></tr>`}</tbody></table>
  ${destinations.top.length ? `<h3>${esc(L.dest)}</h3><div class="sm g">${esc(destinations.count > destinations.top.length ? L.destTop(destinations.top.length) : L.destAll)}</div><div class="de">${destinations.top.map((d) => `<span><b>${esc(d.code)}</b> ${fmtInt(d.n, lang)}</span>`).join('')}</div>` : ''}
  <p class="sm decl">${esc(L.declaration)}</p>
  ${signature(lang)}
  <p class="adv">${esc(L.advisory(since))}</p>` });
};
