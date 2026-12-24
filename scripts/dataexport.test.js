/*
 * Testes do export de dados pessoais (data/dataExport.js) — RGPD. Sem framework;
 * ESM→CJS via @babel/core (igual aos golden). Executar: node scripts/dataexport.test.js
 */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));

let cjsPlugin;
try { cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs'); }
catch { cjsPlugin = null; }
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

const { buildDataExport, dataExportJson } = require(path.resolve('data/dataExport.js'));

let pass = 0, fail = 0; const fails = [];
const eq = (name, got, want) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; }
  else { fail++; fails.push(`  ✗ ${name}\n      esperado: ${JSON.stringify(want)}\n      obtido:   ${JSON.stringify(got)}`); }
};
const ok = (name, cond) => { if (cond) pass++; else { fail++; fails.push(`  ✗ ${name}`); } };

const INPUT = {
  account: { email: 'a@b.pt', name: 'Ana' },
  profile: { company: 'easyjet', crewType: 'pilot', crewCategory: 'CPT', crewContract: '12/12', base: 'LIS', serviceStart: '2016-03-01', lifestyle: false },
  duties: {
    '2026-06-10': { report_time: '06:00', block_off: '06:40', block_on: '12:00', sectors: 2, flight_minutes: 255, route: 'LIS-OPO-LIS', kind: 'flight', nightStop: true, source: 'calendar', snap: { x: 1 }, dirty: true, updated_at: 'Z' },
    '2026-06-11': { deleted: true, kind: 'flight' },   // apagada → fora
  },
  dayLog: { '2026-06-10': { src: 'duty', voo: 4.3 } },
  aeExtras: { '2026-06': { ddo: 1 } },
  generatedAt: '2026-06-22T00:00:00.000Z',
};
const r = buildDataExport(INPUT);

eq('app', r.app, 'CrewPact');
eq('schema', r.schema, 1);
eq('exportedAt (fixo)', r.exportedAt, '2026-06-22T00:00:00.000Z');
eq('conta email', r.account.email, 'a@b.pt');
eq('conta nome', r.account.name, 'Ana');
eq('perfil categoria', r.profile.category, 'CPT');
eq('perfil contrato', r.profile.contract, '12/12');
eq('perfil base', r.profile.base, 'LIS');
eq('perfil lifestyle', r.profile.lifestyle, false);
eq('duties: só 1 (apagada fora)', Object.keys(r.duties).length, 1);
eq('duties: rota', r.duties['2026-06-10'].route, 'LIS-OPO-LIS');
eq('duties: source preservado', r.duties['2026-06-10'].source, 'calendar');
ok('duties: sem flags internas (dirty/snap/updated_at)',
  !('dirty' in r.duties['2026-06-10']) && !('snap' in r.duties['2026-06-10']) && !('updated_at' in r.duties['2026-06-10']));
eq('FTL dayLog passthrough', r.ftlDayLog['2026-06-10'].voo, 4.3);
eq('AE extras passthrough', r.aeExtras['2026-06'].ddo, 1);
eq('counts.duties', r.counts.duties, 1);
eq('counts.ftlDays', r.counts.ftlDays, 1);
eq('counts.aeMonths', r.counts.aeMonths, 1);

// TUDO o que a app guarda sobre a pessoa (RGPD art. 15.º; 2026-12-24): faltavam as validades, os hotéis, o que se reclamou, as mudanças da
// escala, os códigos por conhecer, o nome e o número dos documentos, os links da chegada, o calendário e o 2.º serviço de um dia.
{ const F2 = { report_time: '18:00', block_on: '19:10', kind: 'positioning', route: 'OPO-LIS', dirty: true };
  const all = buildDataExport({ ...INPUT, duties: { '2026-06-10': { ...INPUT.duties['2026-06-10'], extra: [F2, null] } },
    profile: { ...INPUT.profile, serviceStartExact: true, largada: '2017-03-01' },
    validities: [{ id: 'v1', type: 'medical', expires: '2027-02-03', dirty: true, updated_at: 'x' }, { id: 'v2', type: 'crm', deleted: true }],
    hotels: { LGW: { name: 'Hotel Um', phone: '+44 1', note: 'porta 2' } }, claims: { a: 'claimed' }, rosterLog: [{ date: '2026-06-01', kind: 'changed' }],
    unknownCodes: { '2026-06-12': [{ code: 'SBYX', title: 'SBYX', start: '06:00', end: '14:00' }] }, document: { name: 'Ana', crewId: '123' },
    arrivalLinks: [{ flightNo: 'EZY1', url: 'https://x' }], calendar: 'Escala' });
  const x = all.duties['2026-06-10'].extra;
  eq('tudo: o 2.º serviço do dia, sem marcas internas', [x.length, x[0].route, x[0].kind, 'dirty' in x[0]], [1, 'OPO-LIS', 'positioning', false]);
  eq('tudo: as validades, sem as apagadas nem as marcas internas', all.validities, [{ id: 'v1', type: 'medical', expires: '2027-02-03' }]);
  eq('tudo: os hotéis, com o telefone e a nota', all.hotels, { LGW: { name: 'Hotel Um', phone: '+44 1', note: 'porta 2' } });
  eq('tudo: o resto', [all.claims, all.rosterChanges, all.unknownCodes['2026-06-12'][0].code, all.document, all.arrivalLinks.length, all.calendar], [{ a: 'claimed' }, [{ date: '2026-06-01', kind: 'changed' }], 'SBYX', { name: 'Ana', crewId: '123' }, 1, 'Escala']);
  eq('tudo: a data de entrada exata e a largada', [all.profile.serviceStartExact, all.profile.largada], [true, '2017-03-01']);
  eq('tudo: as contagens', [all.counts.validities, all.counts.hotels], [1, 1]);
}

// Robustez: input vazio não rebenta
const empty = buildDataExport({});
eq('vazio: duties {}', empty.counts.duties, 0);
eq('vazio: conta null', empty.account.email, null);
eq('vazio: o resto', [empty.validities, empty.hotels, empty.claims, empty.rosterChanges, empty.unknownCodes, empty.document, empty.arrivalLinks, empty.calendar], [[], {}, {}, [], {}, null, [], null]);
ok('vazio: exportedAt gerado', typeof empty.exportedAt === 'string' && empty.exportedAt.length > 0);

// JSON serializa e volta a parsear
const json = dataExportJson(INPUT);
ok('dataExportJson é string', typeof json === 'string');
const round = JSON.parse(json);
eq('JSON round-trip categoria', round.profile.category, 'CPT');
eq('JSON indentado (2 espaços)', json.includes('\n  "app"'), true);

// ── APAGAR A CONTA APAGA TAMBÉM O TELEMÓVEL (RGPD art. 17.º; o mapa da app, 2026-11-16): ao pedir "Apagar conta" fica a marca
// `cp_deletion_due_<uid>` com a data-limite (os 7 dias de graça — reativar dentro do prazo tira a marca e não se perde nada); no arranque,
// uma marca vencida apaga TODAS as chaves locais desse utilizador (as que acabam em `_<uid>`, a marca incluída) e só essas. ──
{ const { purgePlan, DELETION_MARK } = require(path.resolve('data/accountPurge.js'));
  const A = 'aaaa-1111', B = 'bbbb-2222';
  const ALL = [`cp_duties_${A}`, `cp_hotels_${A}`, `crewpact.simulacao.v3_${A}`, `${DELETION_MARK}${A}`, `cp_duties_${B}`, `cp_lock_${B}`, 'cp_enckey', 'cp_pending_reset'];
  const NOW = Date.parse('2026-11-30T12:00:00Z');
  eq('apagar · a marca vencida apaga as chaves desse utilizador (e a marca)', purgePlan([[`${DELETION_MARK}${A}`, '2026-11-23T12:00:00Z']], ALL, NOW).sort(),
    [`cp_duties_${A}`, `cp_hotels_${A}`, `crewpact.simulacao.v3_${A}`, `${DELETION_MARK}${A}`].sort());
  eq('apagar · dentro dos 7 dias não se apaga nada (pode reativar)', purgePlan([[`${DELETION_MARK}${A}`, '2026-12-05T12:00:00Z']], ALL, NOW), []);
  eq('apagar · os outros utilizadores e as chaves do telemóvel ficam', purgePlan([[`${DELETION_MARK}${A}`, '2026-11-23T12:00:00Z']], ALL, NOW).some((k) => k.endsWith(B) || !k.includes(A)), false);
  eq('apagar · uma marca sem data não apaga', purgePlan([[`${DELETION_MARK}${A}`, null]], ALL, NOW), []); }

console.log(`\nexport RGPD — ${pass} passou, ${fail} falhou (${pass + fail} asserções)`);
if (fail) { console.log('\n' + fails.join('\n')); process.exit(1); }
console.log('✓ Export de dados pessoais (perfil + escala + FTL + AE) consistente.');
process.exit(0);
