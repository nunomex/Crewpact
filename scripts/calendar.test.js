/*
 * Testes golden do PARSING de calendário (data/calendarParse.js) — PURO, sem expo-calendar.
 * Foco: o filtro ALL-DAY que evita falsos positivos (aniversários/feriados/eventos pessoais
 * cujo título casa por acaso um código de escala — ex. "Reserva" de mesa → standby).
 * Executar:  node scripts/calendar.test.js   (ou: npm run test:calendar)
 */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));
let cjsPlugin;
try { cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs'); } catch { cjsPlugin = null; }
const transform = (src, filename) => babel.transformSync(src, {
  filename, babelrc: false, configFile: false,
  presets: cjsPlugin ? [] : [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]],
  plugins: cjsPlugin ? [cjsPlugin] : [],
}).code;
const origJs = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename.includes('node_modules')) return origJs(m, filename);
  m._compile(transform(fs.readFileSync(filename, 'utf8'), filename), filename);
};

const { classify, mapFlight, mapNonFlight, isAllDayNoTime, vacationDatesFromEvent, sickDatesFromEvent, unknownOf, unknownDaysOf } = require(path.resolve('data/calendarParse.js'));
const { codesFor, withRemoteCodes, setRemoteCodes } = require(path.resolve('data/rosterCodes.js'));
const codes = codesFor('easyjet');

let ok = 0, fail = 0;
const eq = (label, got, exp) => {
  const g = JSON.stringify(got), e = JSON.stringify(exp);
  if (g === e) { ok++; } else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); }
};
// Constrói um evento de calendário mínimo (título + horas do próprio evento + all-day).
const ev = (title, { allDay = false, start = '2026-07-01T06:00:00', end = '2026-07-01T14:00:00', notes = '', location = '' } = {}) =>
  ({ title, notes, location, startDate: start, endDate: end, allDay });

// ── classify: o RISCO existe (títulos pessoais casam códigos) ──
eq('voo reconhecido', classify('EJU7625 LIS-FNC 06:40-08:15', codes), 'flight');
eq('standby reconhecido', classify('SBY LIS', codes), 'standby_airport');
eq('ADTY (código easyJet do airport duty, AE Anexo I.5) → standby aeroporto', classify('ADTY 0600-1400 LIS', codes), 'standby_airport');
eq('aniversário → other (ignorado)', classify('Aniversário da Ana', codes), 'other');
eq('FALSO-POSITIVO: "Reserva de mesa" casa standby', classify('Reserva de mesa', codes), 'standby_airport');
eq('FALSO-POSITIVO: "Office party" casa office', classify('Office party', codes), 'office');

// ── Siglas easyJet 2026-07-11 (confirmadas com o founder): treino + folgas ──
eq('CEET (evacuação) → training', classify('CEET LGW 0800-1600', codes), 'training');
eq('SEP (recorrente) → training', classify('SEP TRAINING LGW', codes), 'training');
eq('RTW (regresso ao serviço) → training', classify('RTW BRIEFING', codes), 'training');
eq('DOWE (folga de fim de semana) → off', classify('DOWE', codes), 'off');
eq('SICK → off (ausência, não é duty)', classify('SICK', codes), 'off');
// GDO/PT (calendário REAL do founder, 2026-07-11): folga protegida + dia de part-time.
eq('GDO (golden day off) → off', classify('GDO', codes), 'off');
eq('P/T (dia de part-time) → off', classify('P/T', codes), 'off');
eq('CBTB (e-learning, variante do CBT) → training', classify('CBTB', codes), 'training');
eq('WD/O (variante de folga) → off', classify('WD/O LGW', codes), 'off');
eq('LVE (férias) → off', classify('LVE', codes), 'off');

// ── Sinais de €€ do AE lidos do texto (auditoria 2026-07-11) ──
// CBT/CBTB = e-learning → Art. 43 paga 0 (sem a flag o piloto levava 3 NS a mais).
eq('CBTB → eLearning true', mapNonFlight(ev('CBTB'), codes).eLearning, true);
eq('SEP presencial → SEM eLearning', mapNonFlight(ev('SEP TRAINING LGW'), codes).eLearning, undefined);
// OFC8 = dia inteiro de escritório → 3 NS (sem a flag pagava OFC4 = 1,5).
eq('OFC8 → officeType ofc8', mapNonFlight(ev('OFC8 LGW'), codes).officeType, 'ofc8');
eq('OFC simples → sem officeType', mapNonFlight(ev('OFC LGW'), codes).officeType, undefined);

// ── LVE → dias de férias sugeridos (all-day multi-dia expande [início, fim)) ──
eq('LVE all-day 3 dias → expande certo',
  vacationDatesFromEvent(ev('LVE', { allDay: true, start: '2026-08-04T00:00:00', end: '2026-08-07T00:00:00' }), codes),
  ['2026-08-04', '2026-08-05', '2026-08-06']);
eq('LVE com horas (1 dia) → só o dia', vacationDatesFromEvent(ev('LVE'), codes), ['2026-07-01']);
eq('voo NÃO gera férias', vacationDatesFromEvent(ev('EJU7625 LIS-FNC 06:40-08:15'), codes), []);

// ── SICK → dias de doença sugeridos (episódio Art. 48), a par das férias ──
eq('SICK all-day 3 dias → expande certo',
  sickDatesFromEvent(ev('SICK', { allDay: true, start: '2026-03-10T00:00:00', end: '2026-03-13T00:00:00' }), codes),
  ['2026-03-10', '2026-03-11', '2026-03-12']);
eq('SICK com horas (1 dia) → só o dia', sickDatesFromEvent(ev('SICK'), codes), ['2026-07-01']);
eq('voo NÃO gera doença', sickDatesFromEvent(ev('EJU7625 LIS-FNC 06:40-08:15'), codes), []);
eq('LVE não gera doença (nem SICK gera férias)',
  [sickDatesFromEvent(ev('LVE'), codes), vacationDatesFromEvent(ev('SICK'), codes)], [[], []]);
// A guarda do MÊS: "SEP" colado a dígitos é data, não treino (o training testa antes do voo).
eq('"01 SEP" (data) NÃO é treino', classify('CHECK-IN 01 SEP', codes) !== 'training', true);
eq('"SEP 26" (data) NÃO é treino', classify('ROSTER SEP 26', codes) !== 'training', true);
eq('voo com mês no título continua voo', classify('EJU7625 LIS-FNC 01 SEP', codes), 'flight');

// ── isAllDayNoTime: o discriminador ──
eq('all-day sem horas → true', isAllDayNoTime(ev('Reserva de mesa', { allDay: true, start: '2026-07-01T00:00:00', end: '2026-07-02T00:00:00' })), true);
eq('all-day COM horas no texto → false', isAllDayNoTime(ev('SBY 0600-1400', { allDay: true })), false);
eq('all-day com blockZ → false', isAllDayNoTime(ev('SBY (0600Z-1400Z)', { allDay: true })), false);
eq('all-day com report → false', isAllDayNoTime(ev('SBY RP 0540', { allDay: true })), false);
eq('evento com horas próprias (não all-day) → false', isAllDayNoTime(ev('SBY', { allDay: false })), false);

// ── mapNonFlight: o FIX — falsos-positivos all-day são LARGADOS ──
eq('"Reserva" all-day (falso standby) → LARGADO', mapNonFlight(ev('Reserva de mesa', { allDay: true, start: '2026-07-01T00:00:00', end: '2026-07-02T00:00:00' }), codes), null);
eq('"Office party" all-day → LARGADO', mapNonFlight(ev('Office party', { allDay: true, start: '2026-07-01T00:00:00', end: '2026-07-02T00:00:00' }), codes), null);
// Standby REAL com horas no próprio evento (não all-day) → MANTIDO.
eq('standby com horas do evento → mantido', mapNonFlight(ev('SBY', { allDay: false }), codes) !== null, true);
eq('standby mantido: kind', mapNonFlight(ev('SBY', { allDay: false }), codes).kind, 'standby_airport');
// Standby REAL entrado como all-day MAS com horas no texto → MANTIDO (não é junk).
eq('standby all-day COM horas no texto → mantido', mapNonFlight(ev('SBY 0600-1400', { allDay: true }), codes) !== null, true);
// Aniversário all-day → other → largado de qualquer forma.
eq('aniversário all-day → largado', mapNonFlight(ev('Aniversário da Ana', { allDay: true }), codes), null);

// ── mapFlight: voo all-day sem horas = junk → LARGADO; voo com horas → mantido ──
eq('voo all-day SEM horas (junk) → largado', mapFlight(ev('EJU7625 LIS-FNC', { allDay: true, start: '2026-07-01T00:00:00', end: '2026-07-02T00:00:00' }), codes), null);
eq('voo com horas (não all-day) → mantido', mapFlight(ev('EJU7625 LIS-FNC 06:40-08:15', { allDay: false }), codes) !== null, true);
eq('voo mantido: flightNo extraído', mapFlight(ev('EJU7625 LIS-FNC 06:40-08:15', { allDay: false }), codes).flightNo, 'EJU7625');

// A apresentação vem SEMPRE antes da saída (pilotos Cl. 6.ª, n.º 40; cabine Cl. 4.ª, n.º 25: o serviço começa na
// apresentação). Saída depois da meia-noite com "RP 23:00" nas notas → a apresentação é da VÉSPERA e o serviço é
// desse dia. (Erro encontrado a 2026-11-03 com o kit de longo curso: ficava 24 h depois da saída.)
{
  const m = mapFlight(ev('TP EWR-LIS', { start: '2026-12-23T00:00:00', end: '2026-12-23T09:20:00', notes: 'RP 23:00' }), codes);
  eq('saída às 00:00 com RP 23:00 → apresentação na véspera às 23:00', m && [m.report, m.dateISO, m.depTime], ['23:00', '2026-12-22', '00:00']);
  eq('… e a apresentação fica antes da saída', m && new Date(m.reportDate) < new Date(m.startDate), true);
  const same = mapFlight(ev('TP LIS-GRU', { start: '2026-11-16T23:15:00', end: '2026-11-17T09:45:00', notes: 'RP 22:00' }), codes);
  eq('saída às 23:15 com RP 22:00 → mesmo dia (sem mudança)', same && [same.report, same.dateISO], ['22:00', '2026-11-16']);
  const far = mapFlight(ev('TP LIS-OPO', { start: '2026-11-16T08:00:00', end: '2026-11-16T09:00:00', notes: 'RP 23:00' }), codes);
  eq('RP 23:00 para uma saída às 08:00 (9 h antes, na véspera) não bate com o evento → apresentação por preencher', far && [far.report, far.dateISO], [null, '2026-11-16']);
}

// ── O QUE NÃO SE CONHECE NUNCA DESAPARECE (o mapa da app, 2026-11-16): um evento com horas e com a forma de um código da escala que
// a app não conhece fica no dia como "código novo" (e o dia incerto); um título pessoal ou um evento de dia inteiro sem horas ficam
// de fora, como até aqui (o filtro do pessoal). ──
eq('código novo com horas no título → fica, com o código e as horas', unknownOf(ev('SBYX 0600-1400 LIS'), codes), { dateISO: '2026-07-01', code: 'SBYX', title: 'SBYX 0600-1400 LIS', start: '06:00', end: '14:00' });
eq('código novo sem horas no título → as horas do evento', unknownOf(ev('XQT LGW', { start: '2026-07-01T22:00:00', end: '2026-07-02T06:30:00' }), codes), { dateISO: '2026-07-01', code: 'XQT', title: 'XQT LGW', start: '22:00', end: '06:30', endISO: '2026-07-02' });
eq('código novo de vários dias → o dia em que acaba', unknownOf(ev('TRN4 LIS', { start: '2026-07-01T08:00:00', end: '2026-07-03T17:00:00' }), codes), { dateISO: '2026-07-01', code: 'TRN4', title: 'TRN4 LIS', start: '08:00', end: '17:00', endISO: '2026-07-03' });
eq('código com barra ("AB/C")', (unknownOf(ev('AB/C'), codes) || {}).code, 'AB/C');
eq('título pessoal → fora', unknownOf(ev('Dentista'), codes), null);
eq('dia inteiro sem horas → fora (o filtro do pessoal)', unknownOf(ev('ZZZ', { allDay: true, start: '2026-07-01T00:00:00', end: '2026-07-02T00:00:00' }), codes), null);
eq('um voo conhecido não é "código novo"', unknownOf(ev('EJU7625 LIS-FNC 06:40-08:15'), codes), null);
eq('um standby conhecido não é "código novo"', unknownOf(ev('ADTY 0600-1400 LIS'), codes), null);
eq('uma folga conhecida não é "código novo"', unknownOf(ev('GDO'), codes), null);

// ── AS HORAS DE UM CÓDIGO POR CONHECER (revisão independente das contas, 2026-12-24). As do PRÓPRIO evento mandam, como nos serviços
// em terra que a app conhece (mapNonFlight); as notas falam de tudo. Num dia inteiro valem as do texto, sem a da apresentação. ──
{
  const U = (title, o) => unknownOf(ev(title, o), codes);
  const hrs = (x) => x && [x.dateISO, x.start, x.end, x.endISO || null];
  const real = { start: '2026-07-01T06:40:00', end: '2026-07-01T18:15:00' };
  eq('evento com horas: mandam as do evento, e começa na apresentação escrita ("RP 05:40 06:40-18:15" dava 05:40–06:40, 1 h exata)', hrs(U('XQTZ', { ...real, notes: 'RP 05:40 06:40-18:15' })), ['2026-07-01', '05:40', '18:15', null]);
  eq('evento com horas: dois números soltos nas notas não são horas ("TEL 2100 1234")', hrs(U('XQTZ', { ...real, notes: 'TEL 2100 1234' })), ['2026-07-01', '06:40', '18:15', null]);
  eq('evento com horas: uma apresentação que não bate com o evento (mais de 6 h antes) não se usa', hrs(U('XQTZ', { ...real, notes: 'RP 23:00' })), ['2026-07-01', '06:40', '18:15', null]);
  eq('evento de vários dias com as horas escritas no título: o dia em que acaba vem do evento', hrs(U('XQTZ 09:00-17:00', { start: '2026-07-05T09:00:00', end: '2026-07-07T17:00:00' })), ['2026-07-05', '09:00', '17:00', '2026-07-07']);
  const day = (n) => `2026-07-0${n}T00:00:00`;
  const AD = (title, notes, a = 1, b = 2) => unknownDaysOf(ev(title, { allDay: true, start: day(a), end: day(b), notes }), codes).map(hrs);
  eq('dia inteiro com as horas e a apresentação nas notas: 05:40–18:15', AD('XQTZ', 'RP 05:40 06:40-18:15'), [['2026-07-01', '05:40', '18:15', null]]);
  eq('dia inteiro só com as horas', AD('XQTZ 0640-1815', ''), [['2026-07-01', '06:40', '18:15', null]]);
  eq('dia inteiro só com a apresentação: começa nela e o fim fica por saber (antes perdia a hora)', AD('XQTZ', 'RP 22:00'), [['2026-07-01', '22:00', null, null]]);
  eq('dia inteiro com horas que passam a meia-noite: o fim é do dia seguinte', AD('XQTZ 2200-0630', ''), [['2026-07-01', '22:00', '06:30', '2026-07-02']]);
  // As horas Zulu passam ao relógio do dispositivo pelo instante, como nos serviços conhecidos (allDayTimes).
  const z = (h, m, d = 1) => { const t = new Date(Date.UTC(2026, 6, d, h, m)); return [`2026-07-0${t.getDate()}`, `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`]; };
  const zs = z(22, 0), ze = z(6, 0, 2);
  eq('dia inteiro com horas Zulu "(2200Z-0600Z)": não perde as duas horas', AD('XQTZ', '(2200Z-0600Z)'), [[zs[0], zs[1], ze[1], ze[0] > zs[0] ? ze[0] : null]]);
  // UM DIA INTEIRO DE VÁRIOS DIAS: um código em CADA dia (antes só no 1.º — os outros dias ficavam sem dúvida nenhuma).
  eq('dia inteiro de 3 dias com as horas no título: as mesmas horas em cada dia (convenção)', AD('ZZX9 09:00-17:00', '', 1, 4), [['2026-07-01', '09:00', '17:00', null], ['2026-07-02', '09:00', '17:00', null], ['2026-07-03', '09:00', '17:00', null]]);
  eq('dia inteiro de 3 dias só com a apresentação: o 1.º dia começa nela; os outros não têm horas', AD('ZZX9', 'RP 08:00', 1, 4), [['2026-07-01', '08:00', null, null], ['2026-07-02', null, null, null], ['2026-07-03', null, null, null]]);
  eq('um evento com horas continua a ser um só código (o dia do fim vai em endISO)', unknownDaysOf(ev('TRN4 LIS', { start: '2026-07-01T08:00:00', end: '2026-07-03T17:00:00' }), codes).length, 1);
  eq('unknownOf = o 1.º dia de unknownDaysOf', U('ZZX9 09:00-17:00', { allDay: true, start: day(1), end: day(4) }), unknownDaysOf(ev('ZZX9 09:00-17:00', { allDay: true, start: day(1), end: day(4) }), codes)[0]);
  eq('o que não é código continua de fora (lista vazia)', [unknownDaysOf(ev('Dentista'), codes), unknownDaysOf(ev('GDO'), codes), unknownDaysOf(null, codes)], [[], [], []]);
}

// ── OS CÓDIGOS DO SUPABASE (2026-11-16): a tabela `roster_codes` (só leitura para a app) junta códigos aos que a app traz — nunca os
// tira. Cada linha é um código como vem na escala (não uma fórmula: o ponto é um ponto) e um tipo; só os da companhia; um tipo que
// a app não conhece não entra. Sem rede, a última cópia; sem cópia, os da app. ──
const ROWS = [{ airline: 'easyjet', code: 'SBYX', kind: 'standby_airport' }, { airline: 'easyjet', code: 'WD/X', kind: 'off' },
  { airline: 'easyjet', code: 'A.B', kind: 'office' }, { airline: 'easyjet', code: 'ZZZ', kind: 'naoexiste' }, { airline: 'tap', code: 'QQQ', kind: 'office' }];
const RC = withRemoteCodes(codes, ROWS, 'easyjet');
eq('remoto · um código novo passa a conhecer-se', classify('SBYX 0600-1400 LIS', RC), 'standby_airport');
eq('remoto · com barra', classify('WD/X', RC), 'off');
eq('remoto · só o código inteiro (SBYXZ não)', classify('SBYXZ 0600-1400', RC), 'other');
eq('remoto · o ponto é um ponto, não uma fórmula (AXB não)', classify('AXB', RC), 'other');
eq('remoto · A.B tal e qual', classify('A.B 0900-1700', RC), 'office');
eq('remoto · um tipo que a app não conhece não entra', classify('ZZZ', RC), 'other');
eq('remoto · só os da companhia', classify('QQQ', RC), 'other');
eq('remoto · os de origem continuam', classify('ADTY 0600-1400 LIS', RC), 'standby_airport');
eq('remoto · sem linhas, os de origem tal e qual', withRemoteCodes(codes, [], 'easyjet') === codes, true);
eq('remoto · o código novo deixa de ser "código novo"', unknownOf(ev('SBYX 0600-1400 LIS'), RC), null);
setRemoteCodes([{ airline: 'easyjet', code: 'SBYX', kind: 'standby_airport' }]);
eq('codesFor · usa a cópia do Supabase', classify('SBYX', codesFor('easyjet')), 'standby_airport');
setRemoteCodes([]);
eq('codesFor · sem cópia, os da app', classify('SBYX', codesFor('easyjet')), 'other');

console.log(`\ncalendar (parsing) — ${ok} passou, ${fail} falhou (${ok + fail} asserções)`);
if (fail) process.exit(1);
