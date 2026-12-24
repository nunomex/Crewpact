/*
 * Golden do DINHEIRO A MENOS — auditoria dos cálculos, bloco 6 (L1–L11, L13), 2026-11-06.
 * Cada valor esperado sai do texto oficial guardado em fontes/ (o teste confirma também que a frase está lá):
 *  · fontes/ae-easyjet/  AE easyJet × SNPVAC (cabine, BTE 8/2024) e × SPAC (pilotos, BTE 40/2023)
 *  · fontes/ae-tap/      AE TAP × SNPVAC (cabine, BTE 7/2024) e × SPAC (pilotos, BTE 29/2023)
 * Os números NÃO vêm do código nem dos outros goldens: são contas à mão sobre o texto (regra "golden-first").
 * Regra do Nuno (2026-11-06): "a lei é que manda". Onde falta um facto (a média das variáveis no subsídio, a duração da
 * viagem no posicionamento da cabine, o tipo de formação na TAP), o motor diz o que é certo, marca o resto como incerto e
 * nunca inventa o que falta.
 * Executar:  node scripts/dinheiro-menos.test.js   (ou: npm run test:dinheiro-menos)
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

const R = (p) => require(path.resolve(p));
const cab = R('ae/easyjetSnpvac.js');
const pil = R('ae/easyjetSpac.js');
const tapC = R('ae/tapSnpvac.js');
const tapP = R('ae/tapSpac.js');
const { eventCounts } = R('data/aeEvents.js');
const { monthlyAe, serviceMoney, awayNights, awayNightsRange, aeMonthTotal, nightsLine } = R('data/perdiem.js');
const { yearStats, monthStats } = R('data/stats.js');
const { evaluateDisruption } = R('data/disruption.js');
const { dutyFromActivity } = R('data/rosterImport.js');

const flat = (s) => s.normalize('NFC').replace(/\r/g, '').replace(/\s+/g, ' ');   // NFC: há linhas do BTE com acentos decompostos
const src = (f) => flat(fs.readFileSync(path.resolve('fontes', f), 'utf8'));
const CAB = src('ae-easyjet/easyjet-snpvac-2024.txt');
const PIL = src('ae-easyjet/easyjet-spac-2023.txt');
const TAPC = src('ae-tap/tap-snpvac-2024.txt');
const TAPP = src('ae-tap/tap-spac-2023.txt');

let pass = 0, fail = 0; const fails = [];
const eq = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++; else { fail++; fails.push(`  ✗ ${name}\n      lei:   ${w}\n      motor: ${g}`); }
};
const eqj = eq;   // aqui o eq já compara por JSON
const has = (name, txt, phrase) => { if (txt.includes(flat(phrase))) pass++; else { fail++; fails.push(`  ✗ ${name}: frase não encontrada na fonte → "${phrase}"`); } };
const item = (list, id) => (list || []).find((i) => i.id === id) || null;
const eur = (list, id) => { const i = item(list, id); return i ? i.eur : null; };
const days = (from, n, type) => {
  const out = []; const [y, m, d] = from.split('-').map(Number);
  for (let i = 0; i < n; i++) { const dt = new Date(Date.UTC(y, m - 1, d + i)); out.push({ id: `${type}${i}`, date: dt.toISOString().slice(0, 10), type }); }
  return out;
};

// ═══ L1 · Subsídios de férias e de Natal ═══════════════════════════════════════════════════════════════════════════════
// Cabine easyJet — Cl. 50.ª/1 e Cl. 51.ª
has('Cl. 51.ª/1 (junho e novembro)', CAB, 'Os subsídios de férias e Natal serão pagos em junho e novembro, respetivamente, e serão pagos propor- cionalmente nos anos de contratação e cessação');
has('Cl. 51.ª/2 (férias = 1/14 + média do variável)', CAB, 'O subsídio de férias corresponderá a um mês de salário base (1/14 da remuneração base anual) acrescido de uma média do pagamento variável do tripulante');
has('Cl. 51.ª/3 (Natal = 1/14)', CAB, 'O subsídio de natal corresponderá exclusivamente a um mês de retribuição base (1/14 da remuneração base anual) acrescido de 1/14 do subsídio de idioma quando aplicável');
has('Cl. 51.ª/4 (ano da contratação)', CAB, 'No ano da contratação em Portugal, o pagamento do subsídio de férias será proporcional e pago em junho. Os restantes meses serão pagos no mês de janeiro seguinte');
has('Cl. 48.ª/9 (9/3: média dos 12 meses)', CAB, 'Os subsídios de férias e de natal são calculados com base na média dos valores de retribuição base rece- bidos nos últimos 12 (doze) meses de contrato');
{
  // FA 12/12, 2026: base anual 18 852 € (Anexo I.1) → 1/14 = 1 346,57 €. Abono para falhas 5 % ÷ 12 = 78,55 €.
  const nov = cab.annualItems('FA', { ym: '2026-11' });
  eq('cabine FA nov-2026: subsídio de Natal 1/14', eur(nov, 'natal'), 1346.57);
  eq('cabine FA nov-2026: Natal incompleto (o 1/14 do subsídio de idioma a app não sabe)', !!item(nov, 'natal').incomplete, true);
  const m = monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-11' });
  eq('cabine FA nov-2026: total do mês = base + abono + Natal', m.total, 2771.69);
  eq('cabine FA nov-2026: parcela dos subsídios', m.annual, 1346.57);
  const jun = cab.annualItems('FA', { ym: '2026-06' });
  eq('cabine FA jun-2026: subsídio de férias (parte certa)', eur(jun, 'ferias'), 1346.57);
  eq('cabine FA jun-2026: falta a média do variável (incerto)', !!item(jun, 'ferias').incomplete, true);
  eq('cabine FA out-2026: sem subsídios', cab.annualItems('FA', { ym: '2026-10' }).length, 0);
  // 9/3: média do ano (9 × 100 % + 3 × 25 %) / 12 = 81,25 % → 18 852 × 0,8125 / 14 = 1 094,09 € (nunca o mês de atividade).
  eq('cabine FA 9/3 nov-2026: Natal pela média', eur(cab.annualItems('FA', { ym: '2026-11', contract: '9/3', fullShare: 1 }), 'natal'), 1094.09);
  // FA1 2026 = salário mínimo 920 € × 14 / 14.
  eq('cabine FA1 nov-2026: Natal', eur(cab.annualItems('FA1', { ym: '2026-11' }), 'natal'), 920);
  // Ano da contratação (março de 2026): "proporcionalmente nos anos de contratação" (Cl. 51.ª/1) — os meses desde o da entrada, o
  // da entrada pela parte trabalhada. A data guarda-se ao mês: SEM o dia, o mês da entrada vai de 1 dia (entrou a 31) ao mês todo
  // (entrou a 1) → incerto: o certo e o máximo (o máximo é o que a app dava). Com o dia (16 de março: 16 dos 31 dias), um valor.
  const sub = 18852 / 14, rr = (x) => Math.round(x * 100) / 100;
  const ss = '2026-03-01';
  const nat = item(cab.annualItems('FA', { ym: '2026-11', serviceStart: ss }), 'natal');
  eqj('cabine admissão mar-2026, dia por saber: Natal de 9 meses e 1/31 a 10 meses', [nat.eur, nat.max, !!nat.admission], [rr(sub * (9 + 1 / 31) / 12), 1122.14, true]);
  const nat16 = item(cab.annualItems('FA', { ym: '2026-11', serviceStart: '2026-03-16', startExact: true }), 'natal');
  eqj('cabine admissão 16-mar-2026: Natal de 9 meses e 16/31', [nat16.eur, nat16.max || null], [rr(sub * (9 + 16 / 31) / 12), null]);
  eq('cabine admissão 1-mar-2026 (dia dado): Natal 10/12', eur(cab.annualItems('FA', { ym: '2026-11', serviceStart: ss, startExact: true }), 'natal'), 1122.14);
  const fj = item(cab.annualItems('FA', { ym: '2026-06', serviceStart: ss }), 'ferias');
  eqj('cabine admissão mar-2026: férias em junho de 3 meses e 1/31 a 4/12', [fj.eur, fj.max], [rr(sub * (3 + 1 / 31) / 12), 448.86]);
  eq('cabine admissão mar-2026: o resto em janeiro 6/12 (julho a dezembro, sem o mês da entrada)', eur(cab.annualItems('FA', { ym: '2027-01', serviceStart: ss }), 'ferias'), 673.29);
  // Admissão em setembro de 2026: junho nada; janeiro de 2027 = setembro (parte) a dezembro.
  eq('cabine admissão set-2026: junho sem férias', item(cab.annualItems('FA', { ym: '2026-06', serviceStart: '2026-09-01' }), 'ferias'), null);
  const fs9 = item(cab.annualItems('FA', { ym: '2027-01', serviceStart: '2026-09-01' }), 'ferias');
  eqj('cabine admissão set-2026: janeiro de 3 meses e 1/30 a 4/12', [fs9.eur, fs9.max], [rr(sub * (3 + 1 / 30) / 12), 448.86]);
  // O VENCIMENTO do mês da entrada: a "remuneração base diária" (base ÷ 30, a convenção dos acordos — a mesma do complemento de
  // doença, Cl. 61.ª) × os dias desde a entrada, nunca mais do que o mês; o mês todo se entrou no dia 1. Antes: o mês inteiro.
  const b = cab.monthlyBase('FA', { ym: '2026-03' });
  const m0 = monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-03' });
  const m16 = monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-03', serviceStart: '2026-03-16', startExact: true });
  eqj('cabine entrada a 16-mar: base de 16 dias (÷ 30), sem incerto', [m16.base, m16.baseRange || null, m16.total], [rr(b * 16 / 30), null, rr(m0.total - b + rr(b * 16 / 30))]);
  const mU = monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-03', serviceStart: ss });
  eqj('cabine entrada em março, dia por saber: base de 1 dia ao mês todo', [mU.base, mU.baseRange], [rr(b / 30), { min: rr(b / 30), max: b, reason: 'admission' }]);
  eq('cabine entrada a 1-fev (dia dado): o mês todo', monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-02', serviceStart: '2026-02-01', startExact: true }).base, cab.monthlyBase('FA', { ym: '2026-02' }));
  eq('cabine entrada a 2-fev: 27 dias ÷ 30', monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-02', serviceStart: '2026-02-02', startExact: true }).base, rr(cab.monthlyBase('FA', { ym: '2026-02' }) * 27 / 30));
  eq('cabine depois do mês da entrada: o mês todo', monthlyAe({}, 'FA', '12/12', cab, { ym: '2026-04', serviceStart: ss }).base, cab.monthlyBase('FA', { ym: '2026-04' }));
  eq('cabine antes da admissão: nada', cab.annualItems('FA', { ym: '2026-06', serviceStart: '2026-07-01' }).length, 0);
  // O ANO DA SAÍDA — "pagos proporcionalmente nos anos de contratação e cessação" (Cl. 51.ª/1). `serviceEnd` = o 1.º mês já fora
  // (a linha do tempo guarda a mudança ao mês: contam-se os meses inteiros até à saída). O Natal paga-se no mês da saída, pelos
  // meses do ano; as férias têm duas leituras: a do acordo (só o proporcional) e a do Código do Trabalho, art. 245.º, n.º 1 (as
  // vencidas a 1 de janeiro, por inteiro, mais as proporcionais do ano da cessação) → certo e máximo.
  const old = '2020-01-01';
  const ex4 = cab.annualItems('FA', { ym: '2026-04', serviceStart: old, serviceEnd: '2026-05' });
  eqj('cabine sai no fim de abril: Natal 4/12 no mês da saída', [eur(ex4, 'natal'), !!item(ex4, 'natal').leaving], [448.86, true]);
  eqj('cabine sai no fim de abril: férias de 4/12 (acordo) a 16/12 (CT art. 245.º)', [eur(ex4, 'ferias'), item(ex4, 'ferias').max], [448.86, 1795.43]);
  eq('cabine sai no fim de abril: março sem nada', cab.annualItems('FA', { ym: '2026-03', serviceStart: old, serviceEnd: '2026-05' }).length, 0);
  // Sai no fim de agosto: junho pagou as férias por inteiro; na saída, o Natal 8/12 e as proporcionais do ano (CT) em dúvida.
  eq('cabine sai no fim de agosto: junho por inteiro', eur(cab.annualItems('FA', { ym: '2026-06', serviceStart: old, serviceEnd: '2026-09' }), 'ferias'), 1346.57);
  const ex8 = cab.annualItems('FA', { ym: '2026-08', serviceStart: old, serviceEnd: '2026-09' });
  eqj('cabine sai no fim de agosto: Natal 8/12; férias de 0 a 8/12', [eur(ex8, 'natal'), eur(ex8, 'ferias'), item(ex8, 'ferias').max], [897.71, 0, 897.71]);
  // Sai no fim de novembro: o Natal de novembro é o da saída (11/12), uma vez só.
  const ex11 = cab.annualItems('FA', { ym: '2026-11', serviceStart: old, serviceEnd: '2026-12' });
  eqj('cabine sai no fim de novembro: um só Natal, 11/12', [ex11.filter((x) => x.id === 'natal').length, eur(ex11, 'natal')], [1, 1234.36]);
  // ── Revisão independente (2026-11-11) ──
  {
    const CT = flat(fs.readFileSync(path.resolve('fontes/pt/codigo-trabalho-2009.txt'), 'utf8'));
    has('CT art. 245.º/1 (férias na cessação)', CT, 'a) Correspondentes a férias vencidas e não gozadas; b) Proporcionais ao tempo de serviço prestado no ano da cessação.');
    has('CT art. 263.º/2 (Natal proporcional ao tempo de serviço prestado)', CT, 'O valor do subsídio de Natal é proporcional ao tempo de serviço prestado no ano civil');
    // R1: saída e suspensão no mesmo ano SOMAM-SE (o tempo de serviço prestado), não se multiplicam: baixa de 5-jan a 20-fev de
    // 2026 (47 dias; mais de 30 → suspende, Cl. 86.ª/2) e saída no fim de março → 3/12 − 47/365 (certo: a suspensão desde o 1.º
    // dia) a 3/12 − 17/365 (só depois dos 30 dias).
    const sickR = days('2026-01-05', 47, 'sickDays');
    const n1 = item(cab.annualItems('FA', { ym: '2026-03', serviceStart: old, serviceEnd: '2026-04', events: sickR }), 'natal');
    eqj('R1 cabine: Natal na saída com baixa = meses − dias suspensos', [n1.eur, n1.max], [rr(sub * (3 / 12 - 47 / 365)), rr(sub * (3 / 12 - 17 / 365))]);
    // R2: uma baixa DEPOIS da saída (já na companhia nova) não mexe no Natal da antiga.
    const n2 = item(cab.annualItems('FA', { ym: '2026-03', serviceStart: old, serviceEnd: '2026-04', events: days('2026-07-01', 60, 'sickDays') }), 'natal');
    eqj('R2 cabine: baixa na companhia nova não reduz o Natal da antiga', [n2.eur, !!n2.suspension], [rr(sub * 3 / 12), false]);
    // R5: entra e sai no mesmo ano (1-mar a fim de set, dia dado): o ano todo vale 7/12. Cabine: junho os meses até junho (4/12),
    // a saída os restantes (3/12). Pilotos: junho 7/12 (não até dezembro), a saída nada.
    const io = { serviceStart: '2026-03-01', startExact: true, serviceEnd: '2026-10' };
    eqj('R5 cabine: entra em março, sai em setembro: junho 4/12 + saída 3/12', [eur(cab.annualItems('FA', { ym: '2026-06', ...io }), 'ferias'), eur(cab.annualItems('FA', { ym: '2026-09', ...io }), 'ferias'), item(cab.annualItems('FA', { ym: '2026-09', ...io }), 'ferias').max || null], [448.86, 336.64, null]);
    const subC = 160999.74 / 14;   // CPT em 2026: o Anexo I de 1 de fevereiro de 2026 (BTE 29/2026)
    eqj('R5 piloto: entra em março, sai em setembro: junho 7/12 e nada na saída', [eur(pil.annualItems('CPT', { ym: '2026-06', ...io }), 'ferias'), item(pil.annualItems('CPT', { ym: '2026-09', ...io }), 'ferias')], [rr(subC * 7 / 12), null]);
    // R6: entra a 1-ago e sai no fim de outubro: junho não pagou nada → a saída paga o proporcional (3/12), certo.
    const io8 = { serviceStart: '2026-08-01', startExact: true, serviceEnd: '2026-11' };
    eqj('R6: entra depois de junho e sai no mesmo ano → férias 3/12 certas', [eur(cab.annualItems('FA', { ym: '2026-10', ...io8 }), 'ferias'), eur(pil.annualItems('CPT', { ym: '2026-10', ...io8 }), 'ferias')], [336.64, rr(subC * 3 / 12)]);
    // Saída em junho: um só item de férias no mês (junho + saída juntos).
    eq('Saída em junho: um só item de férias', cab.annualItems('FA', { ym: '2026-06', serviceStart: old, serviceEnd: '2026-07' }).filter((x) => x.id === 'ferias').length, 1);
  }
  // Pilotos (Art. 36.º/1, a mesma frase).
  const pex = pil.annualItems('FO', { ym: '2024-04', serviceStart: '2020-01-01', serviceEnd: '2024-05' });
  eqj('piloto sai no fim de abril de 2024: Natal 4/12 e férias de 4/12 a 16/12', [eur(pex, 'natal'), eur(pex, 'ferias'), item(pex, 'ferias').max], [1136.9, 1136.9, 4547.62]);
  eq('cabine admitido antes: janeiro sem resto', cab.annualItems('FA', { ym: '2027-01', serviceStart: '2020-01-01' }).length, 0);
}
// Pilotos easyJet — Art. 36.º/1 e 2
has('Art. 36.º/1 (junho e novembro)', PIL, 'duas das quais correspondem aos subsídios de férias e Natal e serão pagas em junho e novem-');
has('Art. 36.º/1 (proporcionais na contratação)', PIL, 'bro respetivamente. Os dois subsídios serão pagos proporcionalmente nos anos de contratação e cessação');
has('Art. 36.º/2 (1/14 + média das variáveis)', PIL, 'Os dois subsídios (férias e Natal) correspondem a um mês de remuneração base (i.e. 1/14 da remuneração base anual), acrescido da média das prestações variáveis');
has('Art. 36.º/2 (diferença em dezembro)', PIL, 'a diferença será calculada e paga com a retribuição do mês de dezembro');
{
  // CPT 12/12, 2026: 122 000 × 1,023 / 14 = 8 914,71 €.
  const idx = pil.indexFactor('2026-11');
  const nov = pil.annualItems('CPT', { ym: '2026-11', index: idx });
  eq('piloto CPT nov-2026: Natal (160 999,74 ÷ 14)', eur(nov, 'natal'), 11499.98);
  eq('piloto CPT nov-2026: falta a média das variáveis (incerto)', !!item(nov, 'natal').incomplete, true);
  eq('piloto CPT nov-2026: total do mês', monthlyAe({}, 'CPT', '12/12', pil, { ym: '2026-11', index: idx }).total, 22999.96);
  eq('piloto CPT jun-2026: férias', eur(pil.annualItems('CPT', { ym: '2026-06', index: pil.indexFactor('2026-06') }), 'ferias'), 11499.98);
  // FO 2024 (índice 1): 47 750 / 14 = 3 410,71 €. PPY 8/12: × 8/12 = 2 273,81 €.
  eq('piloto FO nov-2024: Natal', eur(pil.annualItems('FO', { ym: '2024-11' }), 'natal'), 3410.71);
  eq('piloto FO PPY 8/12 nov-2024: Natal', eur(pil.annualItems('FO', { ym: '2024-11', contract: 'PPY 8/12' }), 'natal'), 2273.81);
  // Ano da contratação (maio de 2024): 8/12 nos dois. Contratado em setembro: Natal 4/12 = 1 136,90 €; férias 4/12 em dezembro.
  // Sem o dia da entrada: o mês da entrada vai de 1 dia ao mês todo (o máximo é o que a app dava); com o dia, um valor.
  const subFO = 47750 / 14, r2t = (x) => Math.round(x * 100) / 100;
  const pf = item(pil.annualItems('FO', { ym: '2024-06', serviceStart: '2024-05-01' }), 'ferias');
  eqj('piloto admissão mai-2024: férias de 7 meses e 1/31 a 8/12', [pf.eur, pf.max], [r2t(subFO * (7 + 1 / 31) / 12), 2273.81]);
  const pn = item(pil.annualItems('FO', { ym: '2024-11', serviceStart: '2024-05-01' }), 'natal');
  eqj('piloto admissão mai-2024: Natal de 7 meses e 1/31 a 8/12', [pn.eur, pn.max, !!pn.admission], [r2t(subFO * (7 + 1 / 31) / 12), 2273.81, true]);
  eq('piloto admissão 20-mai-2024: Natal de 7 meses e 12/31', eur(pil.annualItems('FO', { ym: '2024-11', serviceStart: '2024-05-20', startExact: true }), 'natal'), r2t(subFO * (7 + 12 / 31) / 12));
  eq('piloto admissão set-2024: junho nada', item(pil.annualItems('FO', { ym: '2024-06', serviceStart: '2024-09-01' }), 'ferias'), null);
  eqj('piloto admissão set-2024: Natal de 3 meses e 1/30 a 4/12', [eur(pil.annualItems('FO', { ym: '2024-11', serviceStart: '2024-09-01' }), 'natal'), item(pil.annualItems('FO', { ym: '2024-11', serviceStart: '2024-09-01' }), 'natal').max], [r2t(subFO * (3 + 1 / 30) / 12), 1136.9]);
  eq('piloto admissão 1-set-2024 (dia dado): férias 4/12 em dezembro', eur(pil.annualItems('FO', { ym: '2024-12', serviceStart: '2024-09-01', startExact: true }), 'ferias'), 1136.9);
  // O ano soma 14/14: FO 12/12 em 2024 (janeiro ainda é a tabela de setembro de 2023; fevereiro em diante, a de 2024).
  // jan: 46 000/14 = 3 285,71 · fev a dez: 11 × 3 410,71 = 37 517,81 · subsídios: 2 × 3 410,71 = 6 821,42 · e a prestação
  // complementar de abril (Art. 45.º; Anexo I.8 "A partir de 1 de abril de 2024": FO 1 000,00 €) → 48 624,94 €.
  const ys = yearStats({}, { year: 2024, ae: pil, category: 'FO', contract: '12/12', now: new Date('2025-02-01T12:00:00') });
  eq('piloto FO ano 2024: base + subsídios + prestação de abril', ys.aeYtd.total, 48624.94);
  eq('piloto FO ano 2024: parcela dos subsídios e prestações', ys.aeYtd.annual, 7821.42);
}
// TAP cabine — RRRGS Cl. 3.ª, 5.ª, 17.ª, 18.ª, 39.ª e RTTP Cl. 7.ª
has('TAP cabine Cl. 3.ª/1 (VB + VS)', TAPC, 'O vencimento fixo mensal é constituído pelo vencimento base (VB) e pelo vencimento de senioridade (VS)');
has('TAP cabine Cl. 5.ª/1 a) (anuidade no 1.º dia do mês)', TAPC, 'Cada anuidade vence no primeiro dia do mês em que é completado cada ano de antiguidade ao serviço');
has('TAP cabine Cl. 5.ª/1 b) (categoria no vencimento)', TAPC, 'O valor de cada anuidade é o correspondente à categoria e escalão possuídos na data do vencimento');
has('TAP cabine Cl. 5.ª/2 (1 %)', TAPC, 'Cada anuidade corresponderá a 1 % do vencimento base em vigor a cada momento');
has('TAP cabine Cl. 17.ª (Natal)', TAPC, 'subsídio de montante igual à soma do vencimento base e ven- cimento de senioridade, a pagar até 15 de dezembro');
has('TAP cabine Cl. 17.ª/2 (admissão)', TAPC, 'No ano de admissão e no de cessação do contrato de trabalho, este subsídio será pago na proporção do tempo de trabalho prestado');
has('TAP cabine Cl. 18.ª/3 (675 €)', TAPC, 'O subsídio de férias mencionado no número anterior será acrescido de 675,00 €');
has('TAP cabine Cl. 18.ª/4 (mês anterior ao gozo)', TAPC, 'O subsídio de férias será pago com o vencimento do mês anterior ao do respetivo gozo');
has('TAP cabine Cl. 39.ª/3 (675 € proporcional em 2024)', TAPC, 'cujo pagamento será feito de forma proporcional aos meses remanescentes do ano de 2024');
has('RTTP Cl. 7.ª (83,3 %)', TAPC, 'a) 10 meses por ano - 83,3 %');
{
  // CAB 3 desde março de 2016 → anuidades em março de 2017 … março de 2026 = 10 → VS = 10 × 1 % × 2 020,73 = 202,07 €.
  const H = [{ category: 'CAB3', contract: '12/12', from: '2016-03' }];
  const ctx = { serviceStart: '2016-03-01', history: H };
  eq('TAP CAB3 dez-2026: VS 10 anuidades', tapC.seniority('CAB3', { ym: '2026-12', ...ctx }).vs, 202.07);
  eq('TAP CAB3 fev-2026: VS 9 anuidades (a 10.ª vence em março)', tapC.seniority('CAB3', { ym: '2026-02', ...ctx }).vs, 181.87);
  eq('TAP CAB3 dez-2026: vencimento fixo VB + VS', tapC.monthlyBase('CAB3', { ym: '2026-12', ...ctx }), 2222.8);
  eq('TAP CAB3 dez-2026: Natal = VB + VS', eur(tapC.annualItems('CAB3', { ym: '2026-12', ...ctx }), 'natal'), 2222.8);
  eq('TAP CAB3 dez-2026: total do mês', monthlyAe({}, 'CAB3', '12/12', tapC, { ym: '2026-12', ...ctx }).total, 4445.6);
  // Anuidades à categoria de cada aniversário: CAB 2 (2017-2020: 4 × 16,2702) + CAB 3 (2021-2026: 6 × 20,2073) = 186,32 €.
  const H2 = [{ category: 'CAB2', contract: '12/12', from: '2016-03' }, { category: 'CAB3', contract: '12/12', from: '2021-03' }];
  eq('TAP VS pela categoria de cada aniversário', tapC.seniority('CAB3', { ym: '2026-12', serviceStart: '2016-03-01', history: H2 }).vs, 186.32);
  // Férias registadas a 10-ago-2026 → subsídio em julho: 2 222,80 + 675,00 = 2 897,80 €.
  const vac = days('2026-08-10', 3, 'vacDays');
  eq('TAP CAB3 férias: pago em julho', eur(tapC.annualItems('CAB3', { ym: '2026-07', ...ctx, events: vac }), 'ferias'), 2897.8);
  eq('TAP CAB3 férias: não em agosto', item(tapC.annualItems('CAB3', { ym: '2026-08', ...ctx, events: vac }), 'ferias'), null);
  eq('TAP CAB3 férias sem férias registadas: mês por saber', item(tapC.annualItems('CAB3', { ym: '2026-07', ...ctx, events: [] }), 'ferias'), null);
  // 2024 (Cl. 39.ª/2-3): um mês de vencimento fixo (VB 1 871,05 + VS 8 × 18,7105 = 149,68) + 675 × 10/12 = 562,50 → 2 583,23 €.
  eq('TAP CAB3 férias 2024 (transitória)', eur(tapC.annualItems('CAB3', { ym: '2024-07', ...ctx, events: days('2024-08-05', 2, 'vacDays') }), 'ferias'), 2583.23);
  // Ano da admissão (março de 2026): "na proporção do tempo de serviço" (RRRGS Cl. 17.ª) — Natal × 10/12 de 2 020,73 (sem
  // anuidades) = 1 683,94 € se entrou no dia 1; sem o dia, o certo é de 9 meses e 1/31.
  eq('TAP CAB3 admissão 1-mar-2026 (dia dado): Natal 10/12', eur(tapC.annualItems('CAB3', { ym: '2026-12', serviceStart: '2026-03-01', startExact: true, history: H }), 'natal'), 1683.94);
  const tn = item(tapC.annualItems('CAB3', { ym: '2026-12', serviceStart: '2026-03-01', history: H }), 'natal');
  eqj('TAP CAB3 admissão mar-2026, dia por saber: o certo de 9 meses e 1/31, com a marca', [tn.eur, !!tn.admission, tn.max >= 1683.94], [Math.round(2020.73 * (9 + 1 / 31) / 12 * 100) / 100, true, true]);
  // TAP, ano da saída: o Natal "no da cessação ... na proporção" (cabine RRRGS Cl. 17.ª; pilotos Cl. 8.ª, n.º 2).
  eq('TAP CAB3 sai no fim de abril: Natal 4/12 no mês da saída', eur(tapC.annualItems('CAB3', { ym: '2026-04', serviceStart: '2016-03-01', serviceEnd: '2026-05', history: H }), 'natal'),
    Math.round(tapC.monthlyBase('CAB3', { ym: '2026-04', serviceStart: '2016-03-01', history: H }) * 4 / 12 * 100) / 100);
  // R3: TAP, saída sem as férias do ano gozadas — "Se o contrato cessar antes de gozado o período de férias vencido no início do
  // ano da cessação, o tripulante terá ainda direito a receber a retribuição correspondente a esse período, bem como o respetivo
  // subsídio" (AE Cl. 22.ª, n.º 6 cabine · n.º 3 pilotos) → o subsídio de férias inteiro no mês da saída; o proporcional do ano
  // (CT art. 245.º/1 b)) como máximo.
  {
    const exT = { serviceStart: '2016-03-01', serviceEnd: '2026-04', history: H };
    const fT = item(tapC.annualItems('CAB3', { ym: '2026-03', ...exT }), 'ferias');
    const full = tapC.pendingAnnual('CAB3', { year: 2026, serviceStart: '2016-03-01', history: H })[0].eur;
    eqj('R3 TAP cabine: sai em março sem férias → o subsídio das vencidas, certo', [fT && fT.eur, !!(fT && fT.leaving), !!(fT && fT.max > fT.eur)], [full, true, true]);
    // Com as férias já pagas antes (férias em fevereiro → subsídio em janeiro): na saída só o proporcional, como máximo.
    const vacF = days('2026-02-10', 5, 'vacDays');
    const fT2 = item(tapC.annualItems('CAB3', { ym: '2026-03', ...exT, events: vacF }), 'ferias');
    eqj('R3 TAP cabine: férias já pagas → na saída 0 certo', [fT2 ? fT2.eur : 0], [0]);
    // R4: as férias de OUTRA companhia não decidem o mês do subsídio da TAP: entra a 1-abr-2026, férias em fevereiro (na antiga) e
    // em agosto (na TAP) → o subsídio da TAP em julho.
    const ev4 = [...days('2026-02-10', 5, 'vacDays'), ...days('2026-08-10', 5, 'vacDays')];
    eq('R4 TAP pilotos: férias da companhia anterior não tiram o subsídio de julho', !!item(tapP.annualItems('OP3', { ym: '2026-07', serviceStart: '2026-04-01', startExact: true, events: ev4 }), 'ferias'), true);
    eq('R4 TAP pilotos: só com férias na antiga → o subsídio fica pendente (sem mês)', tapP.pendingAnnual('OP3', { year: 2026, serviceStart: '2026-04-01', events: days('2026-02-10', 5, 'vacDays') }).length, 1);
  }
  const tm = monthlyAe({}, 'CAB3', '12/12', tapC, { ym: '2026-03', serviceStart: '2026-03-01', history: H });
  eq('TAP CAB3 mês da entrada, dia por saber: base incerta pelo dia', tm.baseRange && tm.baseRange.reason, 'admission');
  // Tempo parcial (RTTP Cl. 7.ª): 10 meses = 83,3 % → 2 020,73 × 0,833 = 1 683,27 €.
  eq('TAP RTTP 10 meses: vencimento', tapC.monthlyBase('CAB3', { ym: '2026-02', contract: 'TP 10', serviceStart: '2026-01-01', history: H }), 1683.27);
  eq('TAP RTTP contratos', tapC.CONTRACTS, ['12/12', 'TP 10', 'TP 9', 'TP 8', 'TP 7', 'TP 6']);
  eq('TAP RTTP 6 meses: 21 dias de férias', tapC.vacationDays({ contract: 'TP 6' }), 21);
  // Com a data da LARGADA (Cl. 14.ª, n.º 3: a antiguidade de serviço "contada a partir da data do primeiro voo de largada"):
  // entrou em março de 2016, largada em julho de 2016 → em maio de 2026 a 10.ª anuidade ainda não venceu (vence em julho).
  has('TAP cabine Cl. 14.ª/3 (largada)', TAPC, 'A antiguidade de serviço é contada a partir da data do primeiro voo de largada para a profissão');
  const lg = { serviceStart: '2016-03-01', largada: '2016-07-01', history: H };
  eq('TAP CAB3 mai-2026 com largada: 9 anuidades', [tapC.seniority('CAB3', { ym: '2026-05', ...lg }).anuidades, tapC.seniority('CAB3', { ym: '2026-05', ...lg }).fromEntry], [9, false]);
  eq('TAP CAB3 mai-2026 com largada: chega aos Números', monthStats({}, { ym: '2026-05', ae: tapC, crewHistory: H, ...lg }).aeMonth.base, 2202.6);
  const { payStatus } = R('data/today.js');
  eq('TAP CAB3 mai-2026 com largada: chega ao "Quanto recebo?"', payStatus({ duties: {}, ae: tapC, crewCategory: 'CAB3', crewHistory: H, serviceStart: '2016-03-01', largada: '2016-07-01', now: new Date('2026-05-15T12:00:00') }).base, 2202.6);
  // Sem a data de entrada: VS desconhecido → o motor diz que falta (não inventa 0 em silêncio).
  eq('TAP sem data de entrada: VS desconhecido', tapC.seniority('CAB3', { ym: '2026-12' }).unknown, true);
}
// TAP pilotos — RRRGS Cl. 2.ª, 4.ª, 5.ª, 7.ª, 8.ª
has('TAP pilotos Cl. 2.ª/1 (RB = VB + VE + VS)', TAPP, 'A remuneração base mensal (RB) é constituída pelo vencimento de categoria (VB), pelo vencimento de exercício (VE) e pelo vencimento de senioridade (VS)');
has('TAP pilotos Cl. 4.ª/3 (máximo 32)', TAPP, 'não pode exceder 32');
has('TAP pilotos Cl. 4.ª/5 (1.ª anuidade)', TAPP, 'A primeira anuidade técnica vence-se após ser completado 1 ano de antiguidade de serviço, no dia 1 de janeiro imediatamente seguinte');
has('TAP pilotos Cl. 4.ª/7 (1 de janeiro)', TAPP, 'As anuidades técnicas vencem-se em 1 de janeiro de cada ano');
has('TAP pilotos Cl. 5.ª/1 (anos de companhia)', TAPP, 'O vencimento de senioridade é o resultante do produto do valor inscrito na tabela em vigor em cada mo- mento pelo número de anos de antiguidade de companhia');
has('TAP pilotos Cl. 5.ª/2 (dia 1 do mês)', TAPP, 'Cada senioridade vence-se no dia 1 do mês em que se completa cada ano de antiguidade de serviço');
has('TAP pilotos Cl. 7.ª/3 (férias no mês anterior)', TAPP, 'com o vencimento do mês anterior ao do respetivo gozo');
has('TAP pilotos Cl. 8.ª/1 (Natal = RB)', TAPP, 'O piloto tem direito, anualmente, a um subsídio de montante igual ao da remuneração base mensal');
{
  // OP3 desde junho de 2018, 2024 (VB 6 050, sem degraus): VS 6 anos × 1,5 % = 544,50 · VE 5 anuidades (jan-2020 … jan-2024)
  // × 2 % = 605,00 → RB 7 199,50 €. Em maio (antes do 6.º aniversário): VS 5 × 90,75 = 453,75 → RB 7 108,75 €.
  const ctx = { serviceStart: '2018-06-01' };
  const s = tapP.seniority('OP3', { ym: '2024-07', ...ctx });
  eq('TAP OP3 jul-2024: anuidades e anos', [s.anuidades, s.anos], [5, 6]);
  eq('TAP OP3 jul-2024: VE e VS', [s.ve, s.vs], [605, 544.5]);
  eq('TAP OP3 jul-2024: RB', tapP.monthlyBase('OP3', { ym: '2024-07', ...ctx }), 7199.5);
  eq('TAP OP3 mai-2024: RB (5.º ano)', tapP.monthlyBase('OP3', { ym: '2024-05', ...ctx }), 7108.75);
  eq('TAP OP3 dez-2024: Natal = RB', eur(tapP.annualItems('OP3', { ym: '2024-12', ...ctx }), 'natal'), 7199.5);
  eq('TAP OP3 dez-2024: total do mês', monthlyAe({}, 'OP3', '12/12', tapP, { ym: '2024-12', ...ctx }).total, 14399);
  eq('TAP OP3 férias a 2-set-2024 → agosto', eur(tapP.annualItems('OP3', { ym: '2024-08', ...ctx, events: days('2024-09-02', 3, 'vacDays') }), 'ferias'), 7199.5);
  // OP1 admitido em março de 2024: sem anuidades nem senioridade no ano; Natal "na proporção do tempo de trabalho prestado"
  // (Cl. 8.ª, n.º 2): 10/12 de 4 420 = 3 683,33 € se entrou no dia 1; sem o dia, o certo é de 9 meses e 1/31 (até 3 683,33 €).
  eq('TAP OP1 1.º ano: RB = VB', tapP.monthlyBase('OP1', { ym: '2024-12', serviceStart: '2024-03-01' }), 4420);
  eq('TAP OP1 1.º ano, entrada a 1 de março (dia dado): Natal 10/12', eur(tapP.annualItems('OP1', { ym: '2024-12', serviceStart: '2024-03-01', startExact: true }), 'natal'), 3683.33);
  const op1 = item(tapP.annualItems('OP1', { ym: '2024-12', serviceStart: '2024-03-01' }), 'natal');
  eqj('TAP OP1 1.º ano, dia por saber: o certo de 9 meses e 1/31, o máximo pelo menos 10/12', [op1.eur, op1.max >= 3683.33, !!op1.admission], [Math.round(4420 * (9 + 1 / 31) / 12 * 100) / 100, true, true]);
  // CTE desde janeiro de 1985: 38 anuidades → máximo 32 (VE 5 200,00); 39 anos de VS (4 753,13) → RB 18 078,13 €.
  eq('TAP CTE: VE no máximo de 32 anuidades', tapP.seniority('CTE', { ym: '2024-07', serviceStart: '1985-01-01' }).anuidades, 32);
  eq('TAP CTE jul-2024: RB', tapP.monthlyBase('CTE', { ym: '2024-07', serviceStart: '1985-01-01' }), 18078.13);
  // Anuidades "na função" (Cl. 4.ª, n.º 1, 2 e 10): entrada em março de 2010 como OP3, comandante desde maio de 2025 → em
  // novembro de 2026 (VB de 2023): 14 anuidades de OP (jan-2012 … jan-2025) × 121,00 + a 1.ª de CTE (1-jan-2026) × 162,50 = 1 856,50 €.
  has('TAP pilotos Cl. 4.ª/10 (nova função)', TAPP, 'Os pilotos que ascendam a comando, ao longo de cada ano, vencem a 1.ª anuidade técnica da nova fun- ção em 1 de janeiro do ano seguinte');
  const HP = [{ category: 'OP3', contract: '12/12', from: '2010-03' }, { category: 'CTE', contract: '12/12', from: '2025-05' }];
  const sp2 = tapP.seniority('CTE', { ym: '2026-11', serviceStart: '2010-03-01', history: HP });
  eq('TAP CTE promovido em 2025: VE por função', [sp2.anuidades, sp2.ve], [15, 1856.5]);
  // A antiguidade de serviço conta-se da largada (pilotos Cl. 6.ª, n.º 8 "Largada conjunta"; cabine Cl. 14.ª, n.º 3); a app só
  // sabe a data de entrada → o motor diz de onde contou.
  eq('TAP: anuidades contadas da data de entrada (não da largada)', sp2.fromEntry, true);
  eq('TAP: com a largada, conta da largada', tapP.seniority('OP3', { ym: '2024-07', serviceStart: '2018-01-01', largada: '2018-06-01' }).anos, 6);
}

// ═══ L1 · Natal numa baixa longa (Código do Trabalho, pedido do Nuno 2026-11-06) ═══════════════════════════════════════
// Art. 296.º, n.º 1: a doença suspende o contrato quando "se prolongue por mais de um mês" (n.º 3: ou antes, quando for
// previsível — a app não sabe quando); art. 263.º, n.º 2, c): o Natal "é proporcional ao tempo de serviço prestado no ano civil
// (...) Em caso de suspensão de contrato de trabalho por facto respeitante ao trabalhador". A TAP pilotos di-lo também (Cl. 8.ª,
// n.º 2). O certo conta a suspensão desde o 1.º dia; o máximo, só depois do 1.º mês.
const CT = src('pt/codigo-trabalho-2009.txt');
has('CT art. 263.º/2 c)', CT, 'c) Em caso de suspensão de contrato de trabalho por facto respeitante ao trabalhador');
has('CT art. 296.º/1', CT, 'que não lhe seja imputável e se prolongue por mais de um mês, nomeadamente doença');
has('TAP pilotos Cl. 8.ª/2 (suspensão)', TAPP, 'bem como no da suspensão do mesmo, este subsídio será pago na proporção do tempo de trabalho prestado');
{
  // FO 12/12, baixa de 1-mar a 30-abr-2026 (61 dias, mais de um mês): Natal 3 489,16 × 304/365 = 2 906,04 € certo; × 335/365 =
  // 3 202,38 € no máximo (suspenso só de 1 a 30 de abril).
  const sick = days('2026-03-01', 61, 'sickDays');
  const n = item(pil.annualItems('FO', { ym: '2026-11', index: pil.indexFactor('2026-11'), events: sick }), 'natal');
  eq('FO: Natal com suspensão (certo e máximo)', [n.eur, n.max], [4213.74, 4643.43]);   // 5 059,2571 × 304/365 e × 335/365 (antes 3 489,16 ×: BTE 40/2023)
  eq('FO: baixa de 30 dias não suspende', eur(pil.annualItems('FO', { ym: '2026-11', index: pil.indexFactor('2026-11'), events: days('2026-03-01', 30, 'sickDays') }), 'natal'), 5059.26);
  const nc = item(cab.annualItems('FA', { ym: '2026-11', events: sick }), 'natal');
  // Cabine: "superior a 30 (trinta) dias" (Cl. 86.ª, n.º 2) → o máximo conta a suspensão desde o 31.º dia (31 dias), não o 32.º.
  // (arredonda-se uma vez, no fim: 18 852 ÷ 14 × 334 ÷ 365 = 1 232,205 → 1 232,21)
  eq('FA: Natal com suspensão (certo e máximo)', [nc.eur, nc.max], [1121.53, 1232.21]);
}

// ═══ TAP: rubricas que faltavam (pedido do Nuno 2026-11-06) ════════════════════════════════════════════════════════════
has('TAP cabine Cl. 13.ª/2 e) v) (e-learning 145 € por 8 h)', TAPC, 'o montante 145,00 € (cento e quarenta e cinco euros), referente a 8 horas de formação e-learning');
has('TAP cabine Cl. 13.ª/2 e) v) a) (18,125 €/h até 24 h/ano)', TAPC, 'até ao limite de 24 horas/ano, serão abonadas pelo valor de 18,125 €/hora');
has('TAP cabine Cl. 12.ª/4 (DHC fora de C/CL)', TAPC, 'e não viaje em C/CL, terá direito a um abono adicional correspondente a 20 % do valor da ajuda de custo complementar 1');
has('TAP pilotos Cl. 9.ª/1 b) iii) (inspeções médicas = B)', TAPP, 'Deslocações para realização de inspeções médicas obrigatórias ou outros atos médicos a mando da em- presa');
has('TAP cabine Cl. 8.ª/1 g) (medicina do trabalho)', TAPC, 'g) Realização da medicina do trabalho');
{
  // E-learning: 8 h em março → 145,00 € em abril; mais 20 h em abril → só 16 até às 24 h do ano → 16 × 18,125 = 290,00 € em maio.
  const el = { '2026-03-10': { kind: 'training', eLearning: true, report_time: '09:00', block_on: '17:00' },
    '2026-04-14': { kind: 'training', eLearning: true, report_time: '08:00', block_on: '18:00', extra: [{ kind: 'training', eLearning: true, report_time: '19:00', block_on: '23:00' }] },
    '2026-04-20': { kind: 'training', eLearning: true, report_time: '09:00', block_on: '15:00' } };
  const T = (ym, d = el) => monthlyAe(d, 'CAB3', '12/12', tapC, { ym });
  eq('TAP cabine: e-learning de março pago em abril', T('2026-04').extras, 145);
  // "As demais horas de formação e-learning, até ao limite de 24 horas por ano" (Cl. 13.ª e RUPT Cl. 38.ª, n.º 5, a)): o limite
  // pode ser das "demais" (até 8 + 24 = 32 h) ou do total (24 h) — o texto não decide → certo 24 h no total, máximo 32 h.
  has('TAP cabine RUPT Cl. 38.ª/5 a)', TAPC, 'As demais horas de formação e-learning, até ao limite de 24 horas por ano');
  has('TAP cabine RUPT Cl. 38.ª/5 b) (cursos de qualificação)', TAPC, 'será sempre paga com exceção das integrantes de cursos de qualificação ou conversão');
  eq('TAP cabine: e-learning de abril até às 24 h, em maio', T('2026-05').extras, 290);
  eq('TAP cabine: e-learning de abril, máximo com 8 + 24 h', T('2026-05').extrasMax, 362.5);
  eq('TAP cabine: e-learning não paga no próprio mês', T('2026-03').extras, 0);
  // DHC fora de C/CL: 20 % da AC1 (150 € em 2026) no mês seguinte.
  const dhc = { '2026-03-12': { kind: 'positioning', route: 'LIS-FNC', dhcEconomy: true } };
  eq('TAP cabine: DHC em económica = 20 % da AC1 no mês seguinte', T('2026-04', dhc).extras, 30);
  eq('TAP cabine: DHC em C/CL = nada', T('2026-04', { '2026-03-12': { kind: 'positioning', route: 'LIS-FNC' } }).extras, 0);
  // Ato médico: pilotos = per diem B; cabine = o complemento (como a deslocação às instalações).
  eq('TAP piloto: inspeção médica = B', monthlyAe({ '2026-06-08': { kind: 'office', officeType: 'medical', report_time: '09:00', block_on: '11:00' } }, 'OP3', '12/12', tapP, { ym: '2026-06', fleet: 'NB' }).perDiem, 135);
  eq('TAP cabine: medicina do trabalho = complemento', T('2026-03', { '2026-03-09': { kind: 'office', officeType: 'medical', report_time: '09:00', block_on: '11:00' } }).extras, 40);
}

// ═══ L2 · Posicionamento ═══════════════════════════════════════════════════════════════════════════════════════════════
has('Cl. 57.ª/1 (duração da viagem)', CAB, 'Os pagamentos realizados por posicionamento variam em função da duração da viagem');
has('Cl. 57.ª/2 (qualquer meio de transporte)', CAB, 'O tripulante de cabine receberá o pagamento do posicionamento em exercício de funções, independente- mente do meio de transporte');
has('Anexo I.18 (Tripulante de cabine)', CAB, 'Tripulante de cabine 16,00 € 24,00 € 30,00 €');
has('Anexo I.18 (Chefe de cabine)', CAB, 'Chefe de cabine 26,00 € 39,00 € 48,75 €');
has('Anexo I.18 (1.º ano)', CAB, 'Tripulante de cabine 1.º ano 10,50 15,74 € 19,68 €');
has('Art. 44.º (setores por distância)', PIL, 'receberão um paga- mento de acordo com os flight duty periods, conforme os setores desse servico (sector com base na distância de grande círculo do setor)');
has('TAP cabine Cl. 7.ª/1 (DHC)', TAPC, 'em curso a realização de um serviço de voo em funções ou DHC/extracrew');
has('TAP pilotos Cl. 9.ª/1 a) i) (dead-head)', TAPP, 'quer seja em funções, quer seja na situação de dead-head, extra-crew ou manning');
{
  // Cabine: o acordo não diz onde acaba o curto e começa o médio → o certo é o mínimo (curto) e diz-se o intervalo.
  eq('Anexo I.18 tabela', cab.POSITIONING, { CM: { curto: 26, medio: 39, longo: 48.75 }, FA: { curto: 16, medio: 24, longo: 30 }, FA1: { curto: 10.5, medio: 15.74, longo: 19.68 } });
  const posD = { '2026-03-10': { kind: 'positioning', route: 'LIS-OPO', report_time: '08:00', block_on: '09:10' } };
  const m = monthlyAe(posD, 'FA', '12/12', cab, { ym: '2026-03' });
  eq('cabine FA: posicionamento no mês (mínimo)', m.positioning, 16);
  eq('cabine FA: total = base + abono + posicionamento', m.total, 1441.12);
  eq('cabine FA: intervalo do posicionamento', m.positioningMax, 30);
  eq('cabine CMP: linha de chefe de cabine', monthlyAe(posD, 'CMP', '12/12', cab, { ym: '2026-03' }).positioning, 26);
  eq('cabine FA1', monthlyAe(posD, 'FA1', '12/12', cab, { ym: '2026-03' }).positioning, 10.5);
  // Pilotos: FO, maio de 2024, LIS-CDG (setor médio, 1,2 NS) = 1,2 × 38,76 = 46,51 €. Em 2026: × 1,023 = 47,58 €.
  const pos = { '2024-05-20': { kind: 'positioning', route: 'LIS-CDG' } };
  const mp = monthlyAe(pos, 'FO', '12/12', pil, { ym: '2024-05' });
  eq('piloto FO: posicionamento LIS-CDG', mp.positioning, 46.51);
  eq('piloto FO: total = base + posicionamento', mp.total, 3457.22);
  eq('piloto FO 2026: posicionamento LIS-FNC', monthlyAe({ '2026-06-02': { kind: 'positioning', route: 'LIS-FNC' } }, 'FO', '12/12', pil, { ym: '2026-06', index: pil.indexFactor('2026-06') }).positioning, 54.72);   // médio: 1,2 × 45,60
  // Voo com DH depois: LIS-FNC operado (per diem 46,51) + DH FNC-LIS (posicionamento 46,51).
  const dh = { '2024-05-21': { kind: 'flight', route: 'LIS-FNC-LIS', legs: [{ dep: 'LIS', arr: 'FNC' }, { dep: 'FNC', arr: 'LIS', dh: true }] } };
  const md = monthlyAe(dh, 'FO', '12/12', pil, { ym: '2024-05' });
  eq('piloto FO: voo + DH → per diem e posicionamento', [md.perDiem, md.positioning], [46.51, 46.51]);
  eq('cabine FA: voo + DH → per diem 25,20 + posicionamento mínimo 16,00', (() => { const x = monthlyAe({ '2026-03-21': dh['2024-05-21'] }, 'FA', '12/12', cab, { ym: '2026-03' }); return [x.perDiem, x.positioning]; })(), [25.2, 16]);
  // TAP: um dia de DHC é dia de AC1 / per diem A.
  eq('TAP cabine: dia de DHC = AC1', monthlyAe({ '2026-03-12': { kind: 'positioning', route: 'LIS-FNC' } }, 'CAB3', '12/12', tapC, { ym: '2026-03' }).perDiem, 150);
  eq('TAP piloto NB: dead-head = per diem A', monthlyAe({ '2026-06-11': { kind: 'positioning', route: 'LIS-FNC' } }, 'OP3', '12/12', tapP, { ym: '2026-06', fleet: 'NB' }).perDiem, 202.5);
}

// ═══ L5 · TAP: dias que pagam, área geográfica, chefia ═════════════════════════════════════════════════════════════════
has('TAP pilotos Cl. 9.ª/1 a) ii) (assistência no aeroporto)', TAPP, 'Deslocação para serviço de assistência no aeroporto');
has('TAP pilotos Cl. 9.ª/1 b) ii) (refrescamento = B)', TAPP, 'Apresentação para ação de refrescamento (formação presencial ou e-learning)');
has('TAP pilotos Cl. 9.ª/2 (A prevalece)', TAPP, 'prevalecerá e será aplicado o disposto na alínea a)');
has('TAP pilotos RUPT Cl. 32.ª/1 (médio curso)', TAPP, 'São de médio curso as operações que decorram entre pontos situados entre 23°N e 75°N e 35°W e 25°E');
has('TAP cabine Cl. 8.ª/1 b) (assistência em casa)', TAPC, 'Assistência realizada na sua residência');
has('TAP cabine Cl. 8.ª/1 h) (formação presencial)', TAPC, 'Sempre que se desloque às instalações da empresa para realização de formação presencial');
has('TAP cabine Cl. 8.ª/2 (2 × no aeroporto)', TAPC, 'As condições referidas nas alíneas a) e c) correspondem ao valor de duas vezes o complemento por dis- ponibilidade');
has('TAP cabine Cl. 11.ª (chefia 8 %)', TAPC, 'terá direito a um valor adicional correspondendo a 8 % do valor total das ajudas de custo complemen- tares 1 e 2');
has('TAP cabine Cl. 11.ª/2 (mês seguinte)', TAPC, 'O montante devido nos termos do número anterior será atribuído no mês seguinte');
{
  const P = (duties, cat = 'OP3', fleet = 'NB') => monthlyAe(duties, cat, '12/12', tapP, { ym: '2026-06', fleet });
  eq('TAP piloto: assistência no aeroporto = A', P({ '2026-06-10': { kind: 'standby_airport', report_time: '06:00', block_on: '12:00' } }).perDiem, 202.5);
  eq('TAP piloto: simulador como aluno = A', P({ '2026-06-12': { kind: 'training', trainingType: 'sim' } }).perDiem, 202.5);
  eq('TAP piloto: e-learning = B', P({ '2026-06-13': { kind: 'training', eLearning: true } }).perDiem, 135);
  // Há formação que não paga A nem B (Cl. 10.ª, n.º 2, d): "Formação profissional não abrangida pelo per diem B") → sem o tipo,
  // o certo é 0 e o possível é o A (revisão independente do bloco 6).
  has('TAP pilotos Cl. 10.ª/2 d) (formação sem per diem B)', TAPP, 'Formação profissional não abrangida pelo per diem B');
  // Com 5 ou mais dias de per diem no mês, o possível fica no per diem (o A desse dia). Com menos de 5, a formação sem tipo
  // conta-se com a prestação complementar (Cl. 10.ª: o dia sem A nem B fica "em falta" e paga o A) — o máximo passa para lá.
  const five = {}; ['02', '04', '08', '10', '12'].forEach((d) => { five[`2026-06-${d}`] = { kind: 'flight', route: 'LIS-OPO-LIS', report_time: '06:00', block_on: '09:00' }; });
  const unk5 = P({ ...five, '2026-06-14': { kind: 'training' } });
  eq('TAP piloto: formação sem tipo (mês com 5 dias de voo) = 0 certo, A possível', [unk5.perDiem, unk5.perDiemMax], [1012.5, 1215]);
  const unk = P({ '2026-06-14': { kind: 'training' } });
  eq('TAP piloto: só a formação sem tipo no mês → certo 0, o possível na prestação complementar (5 × A)', [unk.perDiem, unk.perDiemMax, unk.prestCompl && unk.prestCompl.max], [0, null, 1012.5]);
  eq('TAP piloto: refrescamento marcado = B', P({ '2026-06-14': { kind: 'training', trainingType: 'ground' } }).perDiem, 135);
  eq('TAP piloto: assistência e voo no mesmo dia = um A', P({ '2026-06-15': { kind: 'standby_airport', report_time: '05:00', block_on: '07:00', extra: [{ kind: 'flight', route: 'LIS-MAD-LIS', report_time: '08:00', block_on: '13:00' }] } }).perDiem, 202.5);
  // Área geográfica (RUPT Cl. 32.ª e 37.ª): Dakar (14,7°N) e Istambul (28,8°E) ficam fora → longo curso (225,00 / CTE 300,00).
  eq('TAP piloto NB: LIS-DSS-LIS longo curso', P({ '2026-06-16': { route: 'LIS-DSS-LIS' } }).perDiem, 225);
  eq('TAP piloto NB: LIS-IST-LIS longo curso', P({ '2026-06-17': { route: 'LIS-IST-LIS' } }).perDiem, 225);
  eq('TAP CTE NB: LIS-DSS-LIS longo curso', P({ '2026-06-16': { route: 'LIS-DSS-LIS' } }, 'CTE').perDiem, 300);
  eq('TAP piloto NB: LIS-MAD-LIS médio curso', P({ '2026-06-18': { route: 'LIS-MAD-LIS' } }).perDiem, 202.5);
  // Repouso em Atenas: 23,9°E − (−9,1°) = 33° > 30° → longo curso (pilotos); ida e volta no dia → médio.
  eq('TAP piloto NB: LIS-ATH com repouso lá = longo', P({ '2026-06-19': { route: 'LIS-ATH', nightStop: true } }).perDiem, 225);
  eq('TAP piloto NB: LIS-ATH-LIS no dia = médio', P({ '2026-06-20': { route: 'LIS-ATH-LIS' } }).perDiem, 202.5);
  // Um dia de voo com um aeroporto que a app não conhece paga na mesma: a AC1 é fixa (Cl. 7.ª/1); nos pilotos, o médio curso.
  eq('TAP cabine: aeroporto desconhecido não tira a AC1', monthlyAe({ '2026-03-10': { route: 'LIS-ZZZ-LIS' } }, 'CAB3', '12/12', tapC, { ym: '2026-03' }).perDiem, 150);
  eq('TAP piloto: aeroporto desconhecido = A médio curso', P({ '2026-06-21': { route: 'LIS-ZZZ-LIS' } }).perDiem, 202.5);
  // O € de cada serviço é o do DIA (Cl. 7.ª/9.ª: "por cada dia de calendário"): dois voos no mesmo dia = uma AC1, no 1.º serviço.
  const two = [{ kind: 'flight', route: 'LIS-OPO-LIS', report_time: '06:00', block_on: '09:00' }, { kind: 'flight', route: 'LIS-FAO-LIS', report_time: '14:00', block_on: '18:00' }];
  eq('TAP cabine: 2 voos no dia = AC1 só no 1.º serviço', [serviceMoney(tapC, 'CAB3', two[0], { date: '2026-06-10', daySvcs: two }).perDiem, serviceMoney(tapC, 'CAB3', two[1], { date: '2026-06-10', daySvcs: two }).perDiem], [150, null]);
  // Um serviço das 22:00 à 01:30 está "em curso" em dois dias → dois per diem A.
  const night = { kind: 'flight', route: 'LIS-MAD-LIS', report_time: '22:00', block_on: '01:00' };
  eq('TAP piloto: serviço a cruzar a meia-noite = 2 dias de A', serviceMoney(tapP, 'OP3', night, { date: '2026-06-10', fleet: 'NB' }).perDiem, 405);
  // Cabine TAP, março de 2026, complemento 40,00 € (Cl. 8.ª/4, CAB 0 a S/C 7).
  const C = (duties, cat = 'CAB3', ym = '2026-03') => monthlyAe(duties, cat, '12/12', tapC, { ym });
  eq('TAP cabine: assistência no aeroporto sem voo = 2 × 40', C({ '2026-03-15': { kind: 'standby_airport', report_time: '06:00', block_on: '12:00' } }).extras, 80);
  eq('TAP cabine: assistência em casa = 40', C({ '2026-03-16': { kind: 'standby_home', report_time: '06:00', block_on: '12:00' } }).extras, 40);
  eq('TAP cabine: formação presencial = 40', C({ '2026-03-17': { kind: 'training', report_time: '09:00', block_on: '17:00' } }).extras, 40);
  eq('TAP cabine: deslocação às instalações (escritório) = 40', C({ '2026-03-18': { kind: 'office', report_time: '09:00', block_on: '17:00' } }).extras, 40);
  const sbFl = C({ '2026-03-19': { kind: 'standby_airport', report_time: '05:00', block_on: '07:00', extra: [{ kind: 'flight', route: 'LIS-OPO-LIS', report_time: '08:00', block_on: '12:00' }] } });
  eq('TAP cabine: assistência + voo no mesmo dia = só a AC1', [sbFl.perDiem, sbFl.extras], [150, 0]);
  // O complemento registado à mão num dia que já paga pela escala não conta outra vez.
  const sbDay = { '2026-03-16': { kind: 'standby_home', report_time: '06:00', block_on: '12:00' } };
  eq('TAP cabine: evento manual no dia da assistência não duplica', eventCounts([{ id: 'e', date: '2026-03-16', type: 'extraordDays' }], '2026-03', sbDay, true).extraordDays, undefined);
  // Chefia: S/C 1 com 10 dias de voo em abril de 2026 → 8 % × 1 500 = 120,00 € em maio.
  const apr = {};
  for (let d = 1; d <= 10; d++) apr[`2026-04-${String(d).padStart(2, '0')}`] = { route: 'LIS-OPO-LIS', report_time: '08:00', block_on: '12:00' };
  eq('TAP S/C 1: chefia de abril paga em maio', C(apr, 'SC1', '2026-05').chefia, 120);
  eq('TAP S/C 1: abril não leva a chefia de abril', C(apr, 'SC1', '2026-04').chefia || 0, 0);
  eq('TAP CAB 3: sem chefia', C(apr, 'CAB3', '2026-05').chefia || 0, 0);
  // O direito nasce no mês das ajudas (Cl. 11.ª/1): promovido a S/C em maio, não leva 8 % do abril em que era CAB 5.
  eq('TAP chefia: categoria do mês das ajudas', monthlyAe(apr, 'SC1', '12/12', tapC, { ym: '2026-05', history: [{ category: 'CAB5', from: '2020-01' }, { category: 'SC1', from: '2026-05' }] }).chefia || 0, 0);
  // O complemento registado à mão só não conta num dia que já o paga pela escala: num dia de e-learning (0 €) conta.
  eq('TAP cabine: complemento à mão num dia de e-learning conta', eventCounts([{ id: 'm', date: '2026-03-20', type: 'extraordDays' }], '2026-03', { '2026-03-20': { kind: 'training', eLearning: true } }, true).extraordDays, 1);
}

// ═══ L6 · CTI-Flexi = 4 setores nominais da categoria de CHEFE de cabine ═══════════════════════════════════════════════
has('Anexo I.16 (CTI-flexi)', CAB, 'Pagamento correspondente a 4 (quatro) setores nominais devidos para a categoria de chefe de cabine');
eq('CTI-Flexi FA nov-2025 = 4 × 32,50', cab.ctiFlexi('FA', '2026-03'), 130);
eq('CTI-Flexi FA1 = 4 × 32,50', cab.ctiFlexi('FA1', '2026-03'), 130);
eq('CTI-Flexi CMP = 4 × 32,50', cab.ctiFlexi('CMP', '2026-03'), 130);
eq('CTI-Flexi FA mar-2025 = 4 × 27,41', cab.ctiFlexi('FA', '2025-03'), 109.64);

// ═══ L7 · DDO/IDO dos pilotos: 90 minutos dentro da folga ══════════════════════════════════════════════════════════════
has('Anexo I.13 (IDO ≥ 90 min)', PIL, 'IDO = O tempo de folga do piloto é ≥ 90 minutos no dia de folga');
has('Anexo I.13 (DDO < 90 min)', PIL, 'DDO = O tempo de folga do piloto é ≥ 0 mins, mas < 90 mins no dia de folga');
eq('pilotos: 89 min na folga = DDO', pil.dayOffKind(89), 'ddo');
eq('pilotos: 90 min na folga = IDO', pil.dayOffKind(90), 'ido');
eq('pilotos: 1 min na folga = DDO', pil.dayOffKind(1), 'ddo');
eq('pilotos: sem minutos = nada', pil.dayOffKind(0), null);
// Minutos dentro do dia seguinte: apresentação 16:00, calços 01:00 + 30 min de pós-voo → 01:30 = 90 min.
eq('pilotos: minutos na folga pelo fim do serviço', pil.minutesIntoNextDay({ report_time: '16:00', block_on: '01:00' }, 30), 90);
eq('pilotos: com sign-off', pil.minutesIntoNextDay({ report_time: '16:00', block_on: '00:10', signOff: '00:40' }, 30), 40);
eq('pilotos: serviço que acaba no próprio dia', pil.minutesIntoNextDay({ report_time: '06:00', block_on: '14:00' }, 30), 0);

// ═══ L8 · Férias 14-14, 21-7 e 7-7 pelo quadro do Art. 66.º ════════════════════════════════════════════════════════════
// O quadro do Art. 66.º sai do PDF com as colunas desalinhadas no texto corrido; com `pdftotext -layout` (PDF p. 21) a coluna
// Férias lê-se direita: 14-14 → 14 · 21-7 → 21 · 7-7 → 18. No texto guardado a sequência é esta:
has('Art. 66.º quadro (cabeçalho)', PIL, 'Modelo Dias de folga Férias GDO % remuneração');
has('Art. 66.º quadro (Férias 14 · 21 · 18)', PIL, '14-14 14 21-7 trabalho» 21 12 51 % Acordo padrão até ao limite de dias livres 7-7 18');
eq('férias 14-14', pil.vacationDays({ contract: '14-14' }), 14);
eq('férias 21-7', pil.vacationDays({ contract: '21-7' }), 21);
const refOld = new Date('2026-01-15T12:00:00');   // BTE 40/2023; as do BTE 29/2026 estão em scripts/ae-easyjet-2026.test.js
eq('férias 7-7', pil.vacationDays({ contract: '7-7', ref: refOld }), 18);
eq('férias 12/12, PPY 9/12, PPY 8/12', ['12/12', 'PPY 9/12', 'PPY 8/12'].map((c) => pil.vacationDays({ contract: c, ref: refOld })), [25, 19, 17]);

// ═══ L9 · SNC que não era detetado ═════════════════════════════════════════════════════════════════════════════════════
has('Art. 63.º/10 a) (assistência antecipada)', PIL, 'Quando uma assistência consta na escala e, nas 48 horas seguintes à sua hora de início, esta for antecipada por qualquer periodo de tempo, será considerada como uma alteração de escala com curta antecedência');
has('Art. 63.º/10 b) (90 minutos)', PIL, 'A marcação uma hora de apresentação mais cedo será considerada como uma alteração de escala com curta antecedência');
has('Art. 63.º/1 (fim atrasado 2 h)', PIL, 'ou a hora de término do serviço seja atrasada em 2 ou mais horas');
{
  const E = (before, after, detectedAt = '2026-03-09T00:00', dutyDate = '2026-03-10') => ({ id: 'x', dutyDate, detectedAt, before, after });
  const sbH = { report: '06:00', end: '14:00', kind: 'standby_home' };
  const v1 = evaluateDisruption(E(sbH, { report: '05:00', end: '13:00', kind: 'standby_home' }), { isPilot: true });
  eq('piloto: assistência antecipada 1 h = SNC', v1 && [v1.type, v1.clause], ['snc', 'Art. 63.º, n.º 10']);
  const v2 = evaluateDisruption(E(sbH, { report: '07:00', end: '15:00', kind: 'flight' }), { isPilot: true });
  eq('piloto: assistência em casa → voo antes de início + 90 min = SNC', v2 && v2.type, 'snc');
  eq('piloto: assistência em casa → voo depois de início + 90 min = nada', evaluateDisruption(E(sbH, { report: '08:00', end: '16:00', kind: 'flight' }), { isPilot: true }), null);
  const v3 = evaluateDisruption(E({ report: '06:00', end: '12:00', kind: 'standby_airport' }, { report: '05:30', end: '11:30', kind: 'standby_airport' }), { isPilot: true });
  eq('piloto: assistência no aeroporto antecipada 30 min = SNC', v3 && v3.type, 'snc');
  eq('cabine: assistência antecipada = nada (Cl. 66.ª não tem a regra)', evaluateDisruption(E(sbH, { report: '05:00', end: '13:00', kind: 'standby_home' }), { isPilot: false }), null);
  eq('piloto: chamado durante a assistência = nada', evaluateDisruption(E(sbH, { report: '05:00', end: '13:00', kind: 'flight' }, '2026-03-10T06:30'), { isPilot: true }), null);
  // Fim atrasado que passa a meia-noite: calços 22:00 → 00:30 (+2 h 30) = SNC (pilotos e cabine).
  const late = E({ report: '16:00', end: '22:00', kind: 'flight' }, { report: '16:00', end: '00:30', kind: 'flight' });
  eq('piloto: fim atrasado depois da meia-noite = SNC', (evaluateDisruption(late, { isPilot: true }) || {}).type, 'snc');
  eq('cabine: fim atrasado depois da meia-noite = SNC', (evaluateDisruption(late, { isPilot: false }) || {}).dEndMin, 150);
}

// ═══ L10 · O valor de cada serviço é a parcela que entra no mês (IPC dos pilotos) ══════════════════════════════════════
{
  // CPT, novembro de 2026, LIS-LGW-LIS: 2 × 1,2 × 78,75 × 1,023 = 193,35 € · pernoita 2 × 78,75 × 1,023 = 161,12 €.
  const d = { kind: 'flight', route: 'LIS-LGW-LIS' };
  const sm = serviceMoney(pil, 'CPT', d, { date: '2026-11-05' });
  eq('CPT nov-2026: per diem do serviço (2,4 × 85,84)', sm.perDiem, 206.02);
  eq('CPT nov-2026: o serviço = a parcela do mês', sm.perDiem, monthlyAe({ '2026-11-05': d }, 'CPT', '12/12', pil, { ym: '2026-11', index: pil.indexFactor('2026-11') }).perDiem);
  eq('CPT nov-2026: pernoita (2 × 85,84)', serviceMoney(pil, 'CPT', { ...d, route: 'LIS-LGW', nightStop: true }, { date: '2026-11-05' }).nightStop, 171.68);
  eq('CPT jan-2025: ainda sem IPC', serviceMoney(pil, 'CPT', d, { date: '2025-01-10' }).perDiem, 189);
  eq('FA: posicionamento no serviço (mínimo e máximo)', (() => { const x = serviceMoney(cab, 'FA', { kind: 'positioning', route: 'LIS-OPO' }, { date: '2026-03-10' }); return [x.positioning, x.positioningMax]; })(), [16, 30]);
}

// ═══ L11 · Pilotos easyJet: prestações anuais ═════════════════════════════════════════════════════════════════════════
has('Art. 45.º (abril)', PIL, 'A prestação complementar anual será paga em dinheiro e em uma só prestação no mês de abril de cada ano');
has('Art. 47.º/2 (mês do aniversário)', PIL, 'O pagamento do prémio de permanência será efetuado no mês em que o piloto elegível complete o seu aniversário de serviço');
has('Art. 47.º/4 (tempo parcial)', PIL, 'Os pilotos que se encontrem a trabalhar a tempo parcial receberão o prémio de forma proporcional');
has('Art. 24.º/20 b) (maio)', PIL, 'O pagamento será efetuado no processamento salarial de maio, iniciando-se em maio de 2024');
has('Art. 24.º/20 c) (31 de agosto)', PIL, 'os pilotos devem ter um contrato de trabalho vigente para o exercicio de funções em Portugal a 31 de agosto do ano anterior ao do pagamento');
has('Art. 66.º/1 (prestação proporcional)', PIL, 'base anual, férias, dias de folga, GDO e prestação complementar anual, serão determinados de forma propor');
{
  const A = (cat, ym, o = {}) => pil.annualItems(cat, { ym, index: pil.indexFactor(ym), serviceStart: '2016-03-01', ...o });
  eq('CPT abril de 2025: prestação complementar 3 500,00 (BTE 40/2023)', eur(A('CPT', '2025-04'), 'benefits'), 3500);
  eq('CPT abril de 2026: prestação complementar 3 729,25 (BTE 29/2026)', eur(A('CPT', '2026-04'), 'benefits'), 3729.25);
  eq('FO PPY 8/12 abril de 2025: 1 000 × 8/12', eur(A('FO', '2025-04', { contract: 'PPY 8/12' }), 'benefits'), 666.67);
  eq('FO PPY 8/12 abril de 2026: 1 065,50 × 8/12', eur(A('FO', '2026-04', { contract: 'PPY 8/12' }), 'benefits'), 710.33);
  eq('FO 14-14 abril de 2025: 1 000 × 51 %', eur(A('FO', '2025-04', { contract: '14-14' }), 'benefits'), 510);
  eq('FO 14-14 abril de 2026: 1 065,50 × 51 % (o 53 % só desde julho de 2026)', eur(A('FO', '2026-04', { contract: '14-14' }), 'benefits'), 543.4);
  eq('FO 5/4 abril de 2025: inteira (o Art. 59.º reduz só a base)', eur(A('FO', '2025-04', { contract: '5/4' }), 'benefits'), 1000);
  eq('FO 5/4 abril de 2026: inteira', eur(A('FO', '2026-04', { contract: '5/4' }), 'benefits'), 1065.5);
  eq('abril de 2023: sem tabela', item(A('CPT', '2023-04'), 'benefits'), null);
  // Permanência: CPT desde março de 2016 → 10.º aniversário em março de 2026: 15 % × 160 999,74 = 24 149,96 € (BTE 29/2026, base de
  // 1 de fevereiro de 2026); o 9.º, em março de 2025: 10 % × 122 000 × 1,023 = 12 480,60 € (BTE 40/2023).
  eq('CPT 10.º aniversário: 15 %', eur(A('CPT', '2026-03'), 'loyalty'), 24149.96);
  eq('CPT 9.º aniversário: 10 %', eur(A('CPT', '2025-03'), 'loyalty'), 12480.6);
  eq('CPT: fora do mês do aniversário nada', item(A('CPT', '2026-04'), 'loyalty'), null);
  eq('CPT PPY 8/12 10.º aniversário: proporcional (× 8/12)', eur(A('CPT', '2026-03', { contract: 'PPY 8/12' }), 'loyalty'), 16099.97);
  eq('SFO 3.º aniversário: 5 %', eur(A('SFO', '2026-05', { serviceStart: '2023-05-01' }), 'loyalty'), 4570.28);   // 5 % × 91 405,53
  eq('FO: sem prémio de permanência', item(A('FO', '2026-03'), 'loyalty'), null);
  // Retenção (só PPY, não estilo de vida): co-piloto 6 000,00 €, comandante 12 000,00 €, "pagos proporcionalmente para os que se
  // encontrem em regime de tempo parcial" — e o próprio acordo chama ao PPY "contrato de trabalho a tempo parcial" (Art. 25.º,
  // título; Art. 66.º "Outras modalidades de trabalho a tempo parcial"). As duas leituras cabem no texto → certo = proporcional
  // ao PPY, máximo = inteiro (pedido do Nuno 2026-11-06: "descobrir na lei"; o texto não decide).
  has('Art. 25.º (PPY 9/12 = tempo parcial)', PIL, 'Modalidade de contrato de trabalho a tempo parcial PPY 9/12');
  has('Art. 66.º ("Outras modalidades")', PIL, 'Outras modalidades de trabalho a tempo parcial');
  const rt8 = item(A('FO', '2026-05', { contract: 'PPY 8/12', serviceStart: '2020-01-01' }), 'retention');
  eq('FO PPY 8/12 maio: retenção 4 000 certos, até 6 000', [rt8.eur, rt8.max], [4000, 6000]);
  const rt9 = item(A('CPT', '2026-05', { contract: 'PPY 9/12', serviceStart: '2020-01-01' }), 'retention');
  eq('CPT PPY 9/12 maio: retenção 9 000 certos, até 12 000', [rt9.eur, rt9.max], [9000, 12000]);
  eq('FO PPY estilo de vida: sem retenção', item(A('FO', '2026-05', { contract: 'PPY 8/12', lifestyle: true, serviceStart: '2020-01-01' }), 'retention'), null);
  eq('FO 12/12: sem retenção', item(A('FO', '2026-05', { serviceStart: '2020-01-01' }), 'retention'), null);
  eq('FO PPY maio de 2023: ainda não havia', item(A('FO', '2023-05', { contract: 'PPY 8/12', serviceStart: '2020-01-01' }), 'retention'), null);
  eq('FO PPY entrou em out-2025: sem retenção em 2026', item(A('FO', '2026-05', { contract: 'PPY 8/12', serviceStart: '2025-10-01' }), 'retention'), null);
  // O total do mês leva-as: CPT 12/12 em abril de 2026 = base 8 914,71 + 3 500,00.
  eq('CPT abril de 2026: total do mês', monthlyAe({}, 'CPT', '12/12', pil, { ym: '2026-04', index: pil.indexFactor('2026-04'), serviceStart: '2016-03-01' }).total, 15229.23);   // 11 499,98 + 3 729,25
}

// ═══ L13 · Pernoitas: cada noite fora da base ═════════════════════════════════════════════════════════════════════════
has('Cl. 56.ª/1 (cada noite fora da base)', CAB, 'por cada noite fora da base, em voo, formação e outras funções');
has('Art. 39.º (paragens noturnas)', PIL, 'Os pilotos recebem um pagamento por paragens noturnas fora da base, entre serviços de voo');
has('Art. 44.º (posicionamento com paragens noturnas)', PIL, 'O pagamento de posicionamentos com paragens noturnas enquadra-se no regime de pagamento dos per diem');
{
  // LIS-BER a 10, livre em Berlim a 11, BER-LIS a 12 → 2 noites. Cabine 2 × 46,00; CPT 2024: 2 × 157,50.
  const st = { '2026-03-10': { route: 'LIS-BER', nightStop: true }, '2026-03-12': { route: 'BER-LIS' } };
  eq('noites fora: 2', awayNights(st, '2026-03'), ['2026-03-10', '2026-03-11']);
  eq('cabine FA: 2 pernoitas', monthlyAe(st, 'FA', '12/12', cab, { ym: '2026-03' }).nightStops, 92);
  const stP = { '2024-05-10': { route: 'LIS-BER', nightStop: true }, '2024-05-12': { route: 'BER-LIS' } };
  eq('piloto CPT: 2 pernoitas', monthlyAe(stP, 'CPT', '12/12', pil, { ym: '2024-05' }).nightStops, 315);
  // A cruzar o mês: 31-mar fora, 1-abr livre, 2-abr regresso → uma noite em cada mês.
  const x = { '2026-03-31': { route: 'LIS-BER', nightStop: true }, '2026-04-02': { route: 'BER-LIS' } };
  eq('noites a cruzar o mês', [awayNights(x, '2026-03').length, awayNights(x, '2026-04').length], [1, 1]);
  // O serviço seguinte parte de outro sítio: não se presume a estadia (1 noite).
  eq('sem regresso do mesmo sítio: 1 noite', awayNights({ '2026-03-10': { route: 'LIS-BER', nightStop: true }, '2026-03-13': { route: 'MAD-LIS' } }, '2026-03').length, 1);
  // Posicionamento à tarde LIS→FNC, voo FNC-LIS no dia seguinte: 1 noite (cabine e pilotos).
  const dh = { '2026-03-20': { kind: 'positioning', route: 'LIS-FNC', nightStop: true }, '2026-03-21': { route: 'FNC-LIS' } };
  eq('posicionamento com noite fora conta', monthlyAe(dh, 'FA', '12/12', cab, { ym: '2026-03' }).nightStops, 46);
  // A importação marca a noite no posicionamento que acaba fora da base.
  const act = { dateISO: '2026-03-20', sectors: 0, legs: [{ flightNo: 'EZY7001', report: '15:00', depTime: '16:00', arrTime: '17:40', depAirport: 'LIS', arrAirport: 'FNC', dh: true }] };
  eq('importação: DH que acaba fora = pernoita', dutyFromActivity(act, 'LIS').nightStop, true);
  eq('importação: DH que volta à base = sem pernoita', dutyFromActivity({ ...act, legs: [{ ...act.legs[0], depAirport: 'FNC', arrAirport: 'LIS' }] }, 'LIS').nightStop, false);
  // As estatísticas contam as mesmas noites.
  eq('estatísticas: 2 pernoitas', monthStats(st, { ym: '2026-03' }).nightStops, 2);
}

// Suspensão do contrato na cabine easyJet: o acordo diz "superior a 30 (trinta) dias" (Cl. 86.ª, n.º 2), mais específico do que
// o "mais de um mês" do Código do Trabalho (art. 296.º, que continua para os outros acordos). Baixa de 1 a 31 de janeiro de 2025
// (31 dias) → suspende; de 1 de fevereiro a 2 de março (30 dias) → não suspende.
{
  const cabT = R('ae/easyjetSnpvac.js');
  const sick = (from, n) => Array.from({ length: n }, (_, i) => { const t = new Date(Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10) + i)); return { type: 'sickDays', date: t.toISOString().slice(0, 10) }; });
  const nat = (events) => (cabT.annualItems('FA', { ym: '2025-11', events }) || []).find((x) => x.id === 'natal') || {};
  eq('cabine easyJet: baixa de 31 dias (1–31 jan) suspende → Natal proporcional', !!nat(sick('2025-01-01', 31)).suspension, true);
  eq('cabine easyJet: baixa de 30 dias (1 fev–2 mar) não suspende ("superior a 30")', !!nat(sick('2025-02-01', 30)).suspension, false);
  // Os Números citam a regra do acordo (revisão de 2026-11-08: diziam "mais de um mês, CT" com a Cl. 86.ª a decidir).
  eq('cabine easyJet: a nota curta dos Números cita a Cl. 86.ª', (nat(sick('2025-01-01', 31)).suspShort || {}).pt, 'baixa de mais de 30 dias (Cl. 86.ª, n.º 2)');
  eq('fonte: Cl. 86.ª, n.º 2 literal', fs.readFileSync(path.resolve('fontes/ae-easyjet/easyjet-snpvac-2024.txt'), 'utf8').replace(/\s+/g, ' ').includes('não imputá- vel ao funcionário for superior a 30 (trinta) dias, o contrato de trabalho é suspenso') || fs.readFileSync(path.resolve('fontes/ae-easyjet/easyjet-snpvac-2024.txt'), 'utf8').replace(/\s+/g, ' ').includes('for superior a 30 (trinta) dias, o contrato de trabalho é suspenso'), true);
}
// ═══ As pernoitas pagas com um código por conhecer no meio da estadia (sessão Fable 5.2, 2026-12-24) ═══════════════════════════
// Pilotos (Art. 39.º: "por cada paragem noturna fora da base, entre serviços de voo"; dúvida D15 do pacote): a app só presume a
// estadia até ao dia seguinte com serviço. Um código que a app não conhece num dia do meio pode ser um serviço em terra — e aí a
// estadia não se presume. Antes contavam-se as noites todas como certas. Paga-se o que é certo ("nunca a mais") e diz-se até
// onde pode ir. Cabine (Cl. 56.ª: "em voo, formação e outras funções"): um serviço em terra não quebra a estadia — nada muda.
has('Art. 39.º de 2026 (cada paragem noturna, entre serviços de voo)', src('ae-easyjet/easyjet-spac-2026.txt'), 'pagamento por cada paragem noturna fora da base, entre serviços de voo');
{
  const stay = { '2024-05-10': { route: 'LIS-BER', nightStop: true }, '2024-05-13': { route: 'BER-LIS' } };   // as noites de 10, 11 e 12
  eq('pilotos, sem códigos: 3 noites', awayNights(stay, '2024-05').length, 3);
  eq('pilotos, um código a 11: só a noite marcada é certa', awayNights(stay, '2024-05', { breaks: ['2024-05-11'] }), ['2024-05-10']);
  eq('pilotos, um código a 12: idem', awayNights(stay, '2024-05', { breaks: ['2024-05-12'] }), ['2024-05-10']);
  eq('pilotos: o código no dia da ida, no do regresso ou fora da estadia não muda nada',
    [['2024-05-10'], ['2024-05-13'], ['2024-05-09', '2024-05-14']].map((b) => awayNights(stay, '2024-05', { breaks: b }).length), [3, 3, 3]);
  eq('cabine: o código no meio não quebra a estadia', awayNights(stay, '2024-05', { throughGround: true, breaks: ['2024-05-11'] }).length, 3);
  const Rg = awayNightsRange(stay, '2024-05', { codeDays: ['2024-05-11', '2024-05-20'] });
  eq('as duas pontas, e o dia do código que as faz', [Rg.sure.length, Rg.all.length, Rg.breaks], [1, 3, ['2024-05-11']]);
  eq('sem códigos, ou na cabine, as duas pontas são iguais', [awayNightsRange(stay, '2024-05', {}).breaks, awayNightsRange(stay, '2024-05', { throughGround: true, codeDays: ['2024-05-11'] }).sure.length], [[], 3]);
  const m0 = monthlyAe(stay, 'CPT', '12/12', pil, { ym: '2024-05' });
  const m1 = monthlyAe(stay, 'CPT', '12/12', pil, { ym: '2024-05', codeDays: ['2024-05-11'] });
  eq('CPT, maio de 2024, sem códigos: 3 × 157,50', [m0.nightStops, m0.nightStopDays, m0.nightStopDaysMax || null], [472.5, 3, null]);
  eq('CPT, com o código a 11: paga-se 1 noite; podem ser 3', [m1.nightStops, m1.nightStopDays, m1.nightStopDaysMax, m1.nightStopsMax, m1.nightBreaks], [157.5, 1, 3, 472.5, ['2024-05-11']]);
  eq('… e o total do mês leva só o que é certo', +(m0.total - m1.total).toFixed(2), 315);
  const c1 = monthlyAe({ '2026-03-10': { route: 'LIS-BER', nightStop: true }, '2026-03-13': { route: 'BER-LIS' } }, 'FA', '12/12', cab, { ym: '2026-03', codeDays: ['2026-03-11'] });
  eq('cabine FA, com o código a 11: 3 × 46,00, sem dúvida', [c1.nightStops, c1.nightStopDays, c1.nightStopDaysMax || null], [138, 3, null]);
  // A cruzar o mês: fora a 30 de abril, o código a 1 de maio, o regresso a 3 → abril tem a noite marcada (certa); as 2 de maio dependem do código.
  const x = { '2024-04-30': { route: 'LIS-BER', nightStop: true }, '2024-05-03': { route: 'BER-LIS' } }, cd = { codeDays: ['2024-05-01'] };
  eq('a cruzar o mês', [((m) => [m.nightStopDays, m.nightStopDaysMax || null])(monthlyAe(x, 'CPT', '12/12', pil, { ym: '2024-04', ...cd })),
    ((m) => [m.nightStopDays, m.nightStopDaysMax, m.nightStops, m.nightStopsMax])(monthlyAe(x, 'CPT', '12/12', pil, { ym: '2024-05', ...cd }))], [[1, null], [0, 2, 0, 315]]);
  eq('o total do mês pelo caminho único é o mesmo', [aeMonthTotal(stay, 'CPT', '12/12', pil, { ym: '2024-05' }), aeMonthTotal(stay, 'CPT', '12/12', pil, { ym: '2024-05', codeDays: ['2024-05-11'] })], [m0.total, m1.total]);
  // "Quanto recebo?" (data/today.js · payStatus) dá o mesmo total que os Números: só as noites certas, com o máximo à parte.
  const { payStatus } = R('data/today.js');
  const ps = (unknown) => payStatus({ duties: stay, ae: pil, crewCategory: 'CPT', crewContract: '12/12', aeEvents: [], now: new Date('2024-05-20T12:00:00'), unknown });
  const p0 = ps(null), p1 = ps({ '2024-05-11': [{ code: 'SBYX', title: 'SBYX', start: '09:00', end: '17:00' }] });
  eq('"Quanto recebo?": o total leva só as noites certas, e diz o máximo', [p0.nightStops, p0.nightStopsMax, p1.nightStops, p1.nightStopsMax, p1.meta.nightStopDays, p1.meta.nightStopDaysMax, +(p0.total - p1.total).toFixed(2)], [472.5, null, 157.5, 472.5, 1, 3, 315]);
  // A frase da parcela "Pernoitas" (Números): quantas se pagam e, com a dúvida, quanto pode acrescer e porquê. O artigo vem do acordo.
  has('Art. 39.º de 2023 é o das paragens noturnas', PIL, 'Artigo 39.º Paragens noturnas');
  has('Art. 39.º de 2026 é o das paragens noturnas', src('ae-easyjet/easyjet-spac-2026.txt'), 'Artigo 39.º Paragens noturnas');
  eq('o acordo dos pilotos diz o artigo das paragens noturnas', pil.NIGHT_STOP_CITE, { pt: 'Art. 39.º', en: 'Art. 39' });   // o da cabine também (Cl. 56.ª): ver o bloco seguinte
  const fe = (n) => `${n.toFixed(2).replace('.', ',')} €`, cite = pil.NIGHT_STOP_CITE;
  eq('frase: sem dúvida, só as noites', [nightsLine({ days: 3 }), nightsLine({ days: 1 }), nightsLine({ days: 0, lang: 'en' }), nightsLine({ days: 1, lang: 'en' })], ['3 paragens noturnas', '1 paragem noturna', '0 night stops', '1 night stop']);
  eq('frase: com um código no meio da estadia', nightsLine({ days: 1, daysMax: 3, eur: 157.5, eurMax: 472.5, codes: ['SBYX'], cite, fmt: fe }),
    '1 paragem noturna · até mais 315,00 € (2 noites) se o código SBYX não for um serviço em terra (Art. 39.º)');
  eq('frase: dois códigos; uma noite a mais', nightsLine({ days: 0, daysMax: 1, eur: 0, eurMax: 157.5, codes: ['SBYX', 'ZZ', 'SBYX'], cite, fmt: fe }),
    '0 paragens noturnas · até mais 157,50 € (1 noite) se os códigos SBYX e ZZ não forem serviços em terra (Art. 39.º)');
  eq('frase: em inglês', nightsLine({ days: 1, daysMax: 3, eur: 157.5, eurMax: 472.5, codes: ['SBYX'], cite, lang: 'en', fmt: (n) => `€${n.toFixed(2)}` }),
    '1 night stop · up to €315.00 more (2 nights) if code SBYX is not a ground duty (Art. 39)');
  eq('frase: em inglês, dois códigos e uma noite', nightsLine({ days: 2, daysMax: 3, eur: 20, eurMax: 30, codes: ['A1', 'B2'], lang: 'en', fmt: (n) => `€${n.toFixed(2)}` }),
    '2 night stops · up to €10.00 more (1 night) if codes A1 and B2 are not ground duties');
  eq('frase: sem o nome do código nem o artigo', nightsLine({ days: 1, daysMax: 2, eur: 10, eurMax: 20, fmt: fe }), '1 paragem noturna · até mais 10,00 € (1 noite) se o código que a app não conhece não for um serviço em terra');
  eq('frase: o máximo igual ao certo não diz nada a mais', nightsLine({ days: 2, daysMax: 2, eur: 20, eurMax: 20, codes: ['X'], fmt: fe }), '2 paragens noturnas');
  eq('frase: só o que pode acrescer (a nota do fecho do mês)', [nightsLine({ days: 1, daysMax: 3, eur: 157.5, eurMax: 472.5, codes: ['SBYX'], cite, fmt: fe, part: 'more' }), nightsLine({ days: 2, part: 'more' })],
    ['até mais 315,00 € (2 noites) se o código SBYX não for um serviço em terra (Art. 39.º)', '']);
}
// ═══ As pernoitas: o código pode ser um VOO (revisão independente, 2026-12-24) ═══════════════════════════════════════════════════
// A conta de cima só lia o código como serviço em terra. Lido como voo ou posicionamento, um código pode: (P1) ser a saída do sítio
// onde se dormiu — e as noites até lá contam; (P2) ser o regresso à base no próprio dia da ida — e a noite marcada não existe;
// (P5) com outro, noutro dia, ser uma ida à base e a volta — e as noites entre os dois dormem-se em casa. "Certo" só o que o é em
// todas as leituras (nada · serviço em terra · voo); o resto diz-se à parte, com o motivo. Vale para pilotos e cabine.
// E um erro antigo: com o regresso CONHECIDO num 2.º serviço do mesmo dia pagava-se a noite, e ainda os dias seguintes em casa.
has('Cl. 56.ª da cabine: por cada noite fora da base', CAB, 'por cada noite fora da base, em voo, formação e outras funções');
has('Art. 44.º dos pilotos (2026): posicionamentos com paragens noturnas', src('ae-easyjet/easyjet-spac-2026.txt'), 'posicionamentos com paragens noturnas');
{
  const Z = (code, start = null, end = null) => ({ code, title: code, start, end });
  const cb = (o) => ({ codesBy: Object.fromEntries(Object.entries(o).map(([d, v]) => [`2026-06-${d}`, v])) });
  const D = (o) => Object.fromEntries(Object.entries(o).map(([d, v]) => [`2026-06-${d}`, v]));
  const rg = (duties, opt = {}, ym = '2026-06') => { const r = awayNightsRange(duties, ym, opt); return [r.sure.length, r.all.length, r.why || null, r.codes || null]; };
  const CABINE = { throughGround: true };
  const out10 = { route: 'LIS-BER', report_time: '06:00', block_off: '07:00', block_on: '10:00', nightStop: true };

  // ── O regresso CONHECIDO no mesmo dia (já vinha de trás: pagava 4 noites) ──
  const back = D({ 10: { ...out10, extra: [{ route: 'BER-LIS', report_time: '20:00', block_off: '20:30', block_on: '23:50', nightStop: false }] }, 14: { route: 'LIS-FNC-LIS' } });
  eq('o regresso conhecido no mesmo dia: nenhuma noite (pilotos e cabine)', [awayNights(back, '2026-06'), awayNights(back, '2026-06', CABINE)], [[], []]);
  eq('… chega de manhã e volta a sair: a noite conta', awayNights(D({ 10: { route: 'BER-LIS', report_time: '06:00', block_on: '09:00', extra: [{ route: 'LIS-MAD', report_time: '15:00', block_on: '17:00', nightStop: true }] } }), '2026-06'), ['2026-06-10']);
  eq('… um 2.º serviço sem rota (uma assistência lá fora) não tira a noite', awayNights(D({ 10: { ...out10, extra: [{ kind: 'standby_airport', report_time: '12:00' }] }, 11: { route: 'BER-LIS' } }), '2026-06'), ['2026-06-10']);
  eq('… um dia sem rota marcado à mão continua a contar', awayNights(D({ 10: { kind: 'training', nightStop: true } }), '2026-06'), ['2026-06-10']);

  // ── P2: o código no dia da ida, depois do voo, pode ser o regresso à base ──
  const p2 = D({ 10: out10, 11: { route: 'LIS-FNC-LIS', report_time: '06:00', block_off: '07:00', block_on: '12:00' } });
  const aft = cb({ 10: [Z('ZZ', '15:00', '19:00')] });
  eq('P2 pilotos: um código depois do voo, no mesmo dia → 0 a 1', rg(p2, aft), [0, 1, 'return', ['ZZ']]);
  eq('P2 cabine: o mesmo', rg(p2, { ...CABINE, ...aft }), [0, 1, 'return', ['ZZ']]);
  eq('P2: sem horas, ou só com o início depois do voo, também', [rg(p2, cb({ 10: [Z('ZZ')] })), rg(p2, cb({ 10: [Z('ZZ', '15:00')] }))], [[0, 1, 'return', ['ZZ']], [0, 1, 'return', ['ZZ']]]);
  eq('P2: antes do voo, ou a começar antes de o voo acabar, não pode ser o regresso → certo', [rg(p2, cb({ 10: [Z('ZZ', '04:00', '05:00')] })), rg(p2, cb({ 10: [Z('ZZ', '09:00')] }))], [[1, 1, null, []], [1, 1, null, []]]);
  eq('P2: só os dias, sem os nomes (como chegam de fora): na dúvida, pode ser depois', rg(p2, { codeDays: ['2026-06-10'] }), [0, 1, 'return', []]);
  eq('P2: se o serviço seguinte parte de onde se dormiu, a noite é certa', rg(D({ 10: out10, 11: { route: 'BER-LIS', report_time: '06:00', block_off: '07:00', block_on: '10:00' } }), aft), [1, 1, null, []]);
  eq('P2: sem serviço seguinte não se sabe → 0 a 1', rg(D({ 10: out10 }), aft), [0, 1, 'return', ['ZZ']]);
  const p2c = D({ 10: out10, 11: { kind: 'office', report_time: '09:00' }, 12: { route: 'BER-LIS' } });
  eq('P2: um dia em terra pelo meio e o regresso dali — a noite marcada é certa (pilotos 1; cabine as 2)', [rg(p2c, aft), rg(p2c, { ...CABINE, ...aft })], [[1, 1, null, []], [2, 2, null, []]]);
  const p2d = D({ 10: out10, 12: { route: 'BER-LIS', report_time: '10:00', block_off: '11:00', block_on: '14:00' } }), two10 = cb({ 10: [Z('ZZ', '15:00', '19:00')], 11: [Z('YY', '09:00', '12:00')] });
  eq('P2 + outro código no dia seguinte: podem ser a ida a casa e a volta', [rg(p2d, two10), rg(p2d, { ...CABINE, ...two10 })], [[0, 2, 'mixed', ['ZZ', 'YY']], [1, 2, 'homeBack', ['ZZ', 'YY']]]);
  eq('um voo que acaba depois da meia-noite: o código desse dia não vem depois dele', rg(D({ 10: { route: 'LIS-BER', report_time: '21:00', block_off: '22:00', block_on: '01:30', nightStop: true }, 12: { route: 'LIS-FNC-LIS' } }), cb({ 10: [Z('ZZ', '23:00', '23:30')] })), [1, 1, null, []]);

  // ── P1: o código pode ser a saída do sítio onde se dormiu ──
  const p1 = D({ 10: { route: 'LIS-BER', nightStop: true }, 15: { route: 'LIS-FNC-LIS', report_time: '14:00', block_off: '15:00', block_on: '20:00' } });
  const c13 = cb({ 13: [Z('ZZ', '09:00', '12:00')] }), LIS = { baseAt: 'LIS' };
  eq('P1 pilotos: o código a 13 pode ser o regresso → 1 a 3', rg(p1, { ...c13, ...LIS }), [1, 3, 'flight', ['ZZ']]);
  eq('P1 cabine: o mesmo', rg(p1, { ...CABINE, ...c13, ...LIS }), [1, 3, 'flight', ['ZZ']]);
  eq('P1: a base dada como função do dia', rg(p1, { ...c13, baseAt: (d) => (d >= '2026-06-01' ? 'LIS' : 'OPO') }), [1, 3, 'flight', ['ZZ']]);
  eq('P1: dois códigos — até à véspera do último', rg(p1, { ...cb({ 11: [Z('YY')], 13: [Z('ZZ', '09:00', '12:00')] }), ...LIS }), [1, 3, 'flight', ['YY', 'ZZ']]);
  eq('P1: o código no dia do serviço seguinte, antes dele, conta; depois dele não', [rg(p1, { ...cb({ 15: [Z('ZZ', '06:00', '09:00')] }), ...LIS }), rg(p1, { ...cb({ 15: [Z('ZZ', '21:00', '23:00')] }), ...LIS })], [[1, 5, 'flight', ['ZZ']], [1, 1, null, []]]);
  eq('P1: o serviço seguinte parte de OUTRO aeroporto fora da base → até à véspera dele', rg(D({ 10: { route: 'LIS-BER', nightStop: true }, 13: { route: 'MAD-LIS' } }), { ...cb({ 11: [Z('ZZ')] }), ...LIS }), [1, 3, 'flight', ['ZZ']]);
  eq('P1: sem serviço seguinte → até à véspera do código', rg(D({ 10: { route: 'LIS-BER', nightStop: true } }), { ...c13, ...LIS }), [1, 3, 'flight', ['ZZ']]);
  eq('P1: sem a base, o máximo é o maior dos dois (até à véspera do serviço seguinte)', rg(p1, c13), [1, 5, 'flight', ['ZZ']]);
  const p1g = D({ 10: { route: 'LIS-BER', nightStop: true }, 12: { kind: 'office', report_time: '09:00' }, 15: { route: 'LIS-FNC-LIS' } });
  eq('P1: com um dia de serviço em terra antes do código — pilotos não presumem (Art. 39.º, D15); a cabine sim (Cl. 56.ª)', [rg(p1g, { ...c13, ...LIS }), rg(p1g, { ...CABINE, ...c13, ...LIS })], [[1, 1, null, []], [1, 3, 'flight', ['ZZ']]]);
  eq('P1: um código antes da ida, ou depois do serviço seguinte, não muda nada', rg(p1, { ...cb({ '09': [Z('AA')], 16: [Z('BB')] }), ...LIS }), [1, 1, null, []]);

  // ── P5: dois códigos em dias diferentes, no meio de uma estadia, podem ser a ida a casa e a volta ──
  const stay6 = D({ 10: { route: 'LIS-BER', nightStop: true }, 13: { route: 'BER-LIS', report_time: '10:00', block_off: '11:00', block_on: '14:00' } });
  const two = cb({ 11: [Z('AA', '09:00', '12:00')], 12: [Z('BB', '18:00', '21:00')] });
  eq('P5 cabine: dois códigos em dias diferentes → 2 a 3', rg(stay6, { ...CABINE, ...two }), [2, 3, 'homeBack', ['AA', 'BB']]);
  eq('P5 cabine: os dois no mesmo dia, ou um só, não mudam nada', [rg(stay6, { ...CABINE, ...cb({ 11: [Z('AA', '09:00', '12:00'), Z('BB', '18:00', '21:00')] }) }), rg(stay6, { ...CABINE, ...cb({ 11: [Z('AA')] }) })], [[3, 3, null, []], [3, 3, null, []]]);
  eq('P5 cabine: o 2.º código no dia do regresso, antes dele', rg(stay6, { ...CABINE, ...cb({ 11: [Z('AA')], 13: [Z('CC', '05:00', '06:00')] }) }), [1, 3, 'homeBack', ['AA', 'CC']]);
  eq('P5 cabine: o 2.º código no dia do regresso, mas DEPOIS dele, não conta', rg(stay6, { ...CABINE, ...cb({ 11: [Z('AA')], 13: [Z('CC', '16:00', '18:00')] }) }), [3, 3, null, []]);
  eq('pilotos, os mesmos dois códigos: só a noite marcada é certa (o motivo de sempre)', rg(stay6, two), [1, 3, 'ground', ['AA', 'BB']]);
  eq('um código de vários dias conta por dias', rg(stay6, { ...CABINE, ...cb({ 11: [Z('TRIP', '15:00', '00:00')], 12: [Z('TRIP', '00:00', '10:00')] }) }), [2, 3, 'homeBack', ['TRIP']]);

  // ── As três contas nunca se contradizem: certo ⊆ escala conhecida ⊆ máximo; sem códigos são iguais ──
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const AP = ['LIS', 'BER', 'MAD'], hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  let bad = 0, same = 0, doubt = 0;
  for (let k = 0; k < 4000; k++) {
    const duties = {}, codes = {};
    for (let d = 1; d <= 12; d++) {
      const iso = `2026-06-${String(d).padStart(2, '0')}`;
      if (rnd(3) === 0) { const a = AP[rnd(3)], b = AP[rnd(3)], rep = 300 + rnd(600); duties[iso] = rnd(5) === 0 ? { kind: 'office', report_time: hh(rep) } : { route: `${a}-${b}`, report_time: hh(rep), block_off: hh(rep + 60), block_on: hh(Math.min(rep + 200, 1439)), nightStop: b !== 'LIS' }; }
      if (rnd(4) === 0) { const s = rnd(1300); codes[iso] = [rnd(3) === 0 ? Z('Q' + d) : Z('Q' + d, hh(s), hh(Math.min(s + 120, 1439)))]; }
    }
    for (const tg of [false, true]) {
      const known = awayNights(duties, '2026-06', { throughGround: tg }), r = awayNightsRange(duties, '2026-06', { throughGround: tg, codesBy: codes, baseAt: 'LIS' }), r0 = awayNightsRange(duties, '2026-06', { throughGround: tg, codesBy: {}, baseAt: 'LIS' });
      if (!r.sure.every((x) => known.includes(x)) || !known.every((x) => r.all.includes(x)) || !!r.why !== (r.all.length > r.sure.length)) bad++;
      if (JSON.stringify([r0.sure, r0.all]) === JSON.stringify([known, known])) same++;
      if (r.why) doubt++;
    }
  }
  eq('4000 escalas ao acaso: certo ⊆ escala conhecida ⊆ máximo, e o motivo aparece só com dúvida', bad, 0);
  eq('… sem códigos as três contas são iguais', same, 8000);
  eq('… e há casos com dúvida no ensaio (não é um teste vazio)', doubt > 300, true);
  // ── O ORÁCULO DAS LEITURAS (2026-12-24): o "certo" tem de ser pago em TODAS as leituras coerentes de cada código — nada · serviço em
  // terra · voo para qualquer sítio · ida e volta — calculadas com a própria awayNights sobre a escala "lida" (o código trocado por um
  // serviço concreto). Coerente = não põe a partir de outro sítio um serviço conhecido que partia de onde se estava. É a regra "nunca
  // a mais", posta à prova sem olhar para os motivos. A contraprova: a escala conhecida dada como certa (a conta de antes) falha.
  {
    let s2 = 7; const r01 = () => { s2 = (s2 * 1664525 + 1013904223) % 4294967296; return s2 / 4294967296; }, one = (xs) => xs[Math.floor(r01() * xs.length)];
    const BASE = 'LIS', APS = ['LIS', 'MAD', 'OPO'], dOf = (i) => `2026-06-${String(1 + i).padStart(2, '0')}`;
    const fl = (route, rep = '09:00', off = '10:00', on = '13:00') => { const c = route.split('-'); return { kind: 'flight', route, report_time: rep, block_off: off, block_on: on, sectors: c.length - 1, nightStop: c[c.length - 1] !== BASE }; };
    const gr = () => ({ kind: 'office', report_time: '09:00', block_on: '17:00', sectors: 0 });
    const svcs = (D) => (D ? [D, ...(Array.isArray(D.extra) ? D.extra : [])].slice().sort((a, b) => a.report_time.localeCompare(b.report_time)) : []);
    const gen = () => {   // uma escala de 9 a 14 dias (voos, dois voos num dia, terra, buracos de sítio) e 1 a 3 dias com um código
      const days = 9 + Math.floor(r01() * 6), duties = {}; let pos = BASE;
      for (let i = 0; i < days; i++) {
        const r = r01(), d = dOf(i);
        if (r < 0.42) continue;
        if (r < 0.52) { duties[d] = { duty_date: d, ...gr() }; continue; }
        const from = r01() < 0.85 ? pos : one(APS), to = one(APS.filter((a) => a !== from));
        if (r01() < 0.18) { const to2 = one(APS.filter((a) => a !== to)); duties[d] = { duty_date: d, ...fl(`${from}-${to}`, '06:00', '07:00', '09:00'), extra: [fl(`${to}-${to2}`, '14:00', '15:00', '17:00')] }; pos = to2; }
        else { duties[d] = { duty_date: d, ...fl(`${from}-${to}`) }; pos = to; }
      }
      const C = {}, n = 1 + Math.floor(r01() * 3);
      for (let k = 0; k < n; k++) { const d = dOf(Math.floor(r01() * days)); if (C[d]) continue; C[d] = [{ code: 'X' + k, start: one([null, null, '05:00', '23:00']), end: null }]; }
      return { duties, C };
    };
    // a escala lida: cada código → [o quê, para onde, antes ou depois dos serviços do dia]; devolve também os "buracos" (serviços conhecidos que não partem de onde se está)
    const walk = (duties, C, choice) => {
      const dates = [...new Set([...Object.keys(duties), ...Object.keys(C)])].sort(), out = {}, holes = new Set(); let pos = BASE;
      for (const d of dates) {
        const cs = C[d] || [], list = [];
        const mk = (c) => { const [what, y] = choice[`${d}|${c.code}`]; if (what === 'none') return null; if (what === 'ground') return gr(); if (what === 'rt') return fl(`${pos}-${pos === BASE ? 'MAD' : BASE}-${pos}`); return y === pos ? undefined : fl(`${pos}-${y}`); };
        const put = (c, rep, off, on) => { const s = mk(c); if (s === undefined) return false; if (s) { Object.assign(s, { report_time: rep, block_off: off, block_on: on }); list.push(s); if (s.route) pos = s.route.split('-').pop(); } return true; };
        for (const c of cs.filter((x) => choice[`${d}|${x.code}`][2] === 'before')) if (!put(c, '00:01', '00:02', '00:30')) return null;
        svcs(duties[d]).forEach((s, i) => { if (s.route) { if (s.route.split('-')[0] !== pos) holes.add(`${d}|${i}`); pos = s.route.split('-').pop(); } list.push({ ...s, extra: undefined }); });
        for (const c of cs.filter((x) => choice[`${d}|${x.code}`][2] !== 'before')) if (!put(c, '23:30', '23:31', '23:50')) return null;
        if (list.length) out[d] = { duty_date: d, ...list[0], extra: list.slice(1) };
      }
      return { duties: out, holes };
    };
    const run = (n, old) => {
      let bad = 0, reads = 0, unc = 0, unreach = 0;
      for (let t = 0; t < n; t++) {
        const { duties, C } = gen(), codes = Object.entries(C).flatMap(([d, cs]) => cs.map((c) => [d, c]));
        const opts = codes.map(([d, c]) => { const orders = !svcs(duties[d]).length ? ['after'] : c.start === '05:00' ? ['before'] : c.start === '23:00' ? ['after'] : ['before', 'after'];
          return orders.flatMap((o) => [['none', null, o], ['ground', null, o], ['rt', null, o], ...[...APS, 'ZZZ'].map((y) => ['fly', y, o])]); });
        const base0 = walk(duties, C, Object.fromEntries(codes.map(([d, c]) => [`${d}|${c.code}`, ['none', null, 'after']])));
        for (const tg of [false, true]) {
          const r = awayNightsRange(duties, null, { throughGround: tg, codesBy: C, baseAt: BASE });
          const sure = old ? awayNights(duties, null, { throughGround: tg }) : r.sure, seen = new Set(), idx = opts.map(() => 0);
          for (let failed = false; !failed;) {
            const L = walk(duties, C, Object.fromEntries(codes.map(([d, c], i) => [`${d}|${c.code}`, opts[i][idx[i]]])));
            if (L && [...L.holes].every((h) => base0.holes.has(h))) {
              reads++; const nl = new Set(awayNights(L.duties, null, { throughGround: tg })); for (const x of nl) seen.add(x);
              if (sure.some((x) => !nl.has(x))) { bad++; failed = true; }
            }
            let i = 0; while (i < idx.length && ++idx[i] >= opts[i].length) idx[i++] = 0;
            if (i >= idx.length) break;
          }
          if (!old) for (const x of r.all) if (!r.sure.includes(x)) { unc++; if (!seen.has(x)) unreach++; }
        }
      }
      return { bad, reads, unc, unreach };
    };
    const o = run(300, false), o0 = run(120, true);
    eq('oráculo: em 300 escalas, o "certo" paga-se em TODAS as leituras de cada código (pilotos e cabine)', o.bad, 0);
    eq('… e não é um teste vazio: mais de 20 000 leituras e mais de 300 noites em dúvida', o.reads > 20000 && o.unc > 300, true);
    eq('… cada noite em dúvida paga-se nalguma leitura (o "até" é um teto que se atinge)', o.unreach, 0);
    eq('… a contraprova: a escala conhecida dada como certa (a conta de antes) falha', o0.bad > 30, true);
  }

  // ── Em dinheiro (o total do mês leva só o que é certo) ──
  const mm = (duties, cat, ae, opt = {}) => { const m = monthlyAe(duties, cat, '12/12', ae, { ym: '2026-06', ...opt }); return [m.nightStopDays, m.nightStopDaysMax || null, m.nightStops, m.nightStopsMax != null ? m.nightStopsMax : null, m.nightWhy || null, m.nightCodes || null]; };
  eq('regresso conhecido no mesmo dia: 0,00 € (FO e FA)', [mm(back, 'FO', pil)[2], mm(back, 'FA', cab)[2]], [0, 0]);
  eq('P1, FO: 91,20 € certos, até 273,60 €', mm(p1, 'FO', pil, { ...c13, ...LIS }), [1, 3, 91.2, 273.6, 'flight', ['ZZ']]);
  eq('P1, FA: 46,00 € certos, até 138,00 €', mm(p1, 'FA', cab, { ...c13, ...LIS }), [1, 3, 46, 138, 'flight', ['ZZ']]);
  eq('P2, FO: 0,00 € certos, até 91,20 €', mm(p2, 'FO', pil, aft), [0, 1, 0, 91.2, 'return', ['ZZ']]);
  eq('P2, FA: 0,00 € certos, até 46,00 €', mm(p2, 'FA', cab, aft), [0, 1, 0, 46, 'return', ['ZZ']]);
  eq('P5, FA: 92,00 € certos, até 138,00 €', mm(stay6, 'FA', cab, two), [2, 3, 92, 138, 'homeBack', ['AA', 'BB']]);
  eq('os dias sozinhos (codeDays) continuam a servir', mm(stay6, 'FO', pil, { codeDays: ['2026-06-11'] }), [1, 3, 91.2, 273.6, 'ground', []]);
  const t0 = monthlyAe(p2, 'FO', '12/12', pil, { ym: '2026-06' }), t1 = monthlyAe(p2, 'FO', '12/12', pil, { ym: '2026-06', ...aft });
  eq('P2: o total do mês desce a noite que deixou de ser certa', +(t0.total - t1.total).toFixed(2), 91.2);
  eq('o caminho único do total recebe o mesmo mapa', aeMonthTotal(p2, 'FO', '12/12', pil, { ym: '2026-06', ...aft }), t1.total);

  // ── A frase diz o motivo de cada caso; a cabine passa a citar a sua cláusula ──
  eq('os dois acordos dizem o artigo das pernoitas', [pil.NIGHT_STOP_CITE, cab.NIGHT_STOP_CITE], [{ pt: 'Art. 39.º', en: 'Art. 39' }, { pt: 'Cl. 56.ª', en: 'Cl. 56' }]);
  const fe = (n) => `${n.toFixed(2).replace('.', ',')} €`, fen = (n) => `€${n.toFixed(2)}`, cite = pil.NIGHT_STOP_CITE, cc = cab.NIGHT_STOP_CITE;
  eq('frase: o código pode ser um voo', nightsLine({ days: 1, daysMax: 3, eur: 91.2, eurMax: 273.6, codes: ['ZZ'], cite, fmt: fe, why: 'flight' }), '1 paragem noturna · até mais 182,40 € (2 noites) se o código ZZ for um voo ou um posicionamento (Art. 39.º)');
  eq('frase: … com dois códigos', nightsLine({ days: 1, daysMax: 3, eur: 46, eurMax: 138, codes: ['YY', 'ZZ'], cite: cc, fmt: fe, why: 'flight' }), '1 paragem noturna · até mais 92,00 € (2 noites) se um dos códigos YY e ZZ for um voo ou um posicionamento (Cl. 56.ª)');
  eq('frase: o código pode ser o regresso no mesmo dia', nightsLine({ days: 0, daysMax: 1, eur: 0, eurMax: 91.2, codes: ['ZZ'], cite, fmt: fe, why: 'return' }), '0 paragens noturnas · até mais 91,20 € (1 noite) se o código ZZ não for o teu regresso à base nesse dia (Art. 39.º)');
  eq('frase: dois códigos podem ser a ida a casa e a volta', nightsLine({ days: 2, daysMax: 3, eur: 92, eurMax: 138, codes: ['AA', 'BB'], cite: cc, fmt: fe, why: 'homeBack' }), '2 paragens noturnas · até mais 46,00 € (1 noite) se os códigos AA e BB não forem uma ida à base e a volta (Cl. 56.ª)');
  eq('frase: vários motivos no mesmo mês', nightsLine({ days: 0, daysMax: 2, eur: 0, eurMax: 182.4, codes: ['ZZ', 'YY'], cite, fmt: fe, why: 'mixed' }), '0 paragens noturnas · até mais 182,40 € (2 noites), conforme o que os códigos ZZ e YY forem (Art. 39.º)');
  eq('frase: sem os nomes dos códigos', [nightsLine({ days: 0, daysMax: 1, eur: 0, eurMax: 10, fmt: fe, why: 'return' }), nightsLine({ days: 1, daysMax: 2, eur: 10, eurMax: 20, fmt: fe, why: 'flight' }), nightsLine({ days: 1, daysMax: 2, eur: 10, eurMax: 20, fmt: fe, why: 'homeBack' }), nightsLine({ days: 1, daysMax: 2, eur: 10, eurMax: 20, fmt: fe, why: 'mixed' })],
    ['0 paragens noturnas · até mais 10,00 € (1 noite) se o código que a app não conhece não for o teu regresso à base nesse dia', '1 paragem noturna · até mais 10,00 € (1 noite) se o código que a app não conhece for um voo ou um posicionamento',
      '1 paragem noturna · até mais 10,00 € (1 noite) se os códigos que a app não conhece não forem uma ida à base e a volta', '1 paragem noturna · até mais 10,00 € (1 noite), conforme o que for o código que a app não conhece']);
  eq('frase: em inglês, os quatro motivos', [nightsLine({ days: 1, daysMax: 3, eur: 91.2, eurMax: 273.6, codes: ['ZZ'], cite, lang: 'en', fmt: fen, why: 'flight' }), nightsLine({ days: 0, daysMax: 1, eur: 0, eurMax: 91.2, codes: ['ZZ'], cite, lang: 'en', fmt: fen, why: 'return' }),
    nightsLine({ days: 2, daysMax: 3, eur: 92, eurMax: 138, codes: ['AA', 'BB'], cite: cc, lang: 'en', fmt: fen, why: 'homeBack' }), nightsLine({ days: 0, daysMax: 2, eur: 0, eurMax: 182.4, codes: ['ZZ', 'YY'], cite, lang: 'en', fmt: fen, why: 'mixed' })],
    ['1 night stop · up to €182.40 more (2 nights) if code ZZ is a flight or a positioning (Art. 39)', '0 night stops · up to €91.20 more (1 night) if code ZZ is not your return to base that day (Art. 39)',
      '2 night stops · up to €46.00 more (1 night) if codes AA and BB are not a trip to base and back (Cl. 56)', '0 night stops · up to €182.40 more (2 nights), depending on what codes ZZ and YY are (Art. 39)']);
  // ── O total entre dois valores (base incerta) soma ao máximo o que as parcelas podem acrescer (data/moneyRange.js) ──
  const { monthUps, totalRange } = R('data/moneyRange.js');
  eq('o que as parcelas podem acrescer: pernoitas + posicionamento + subsídios', monthUps({ nightStops: 91.2, nightStopsMax: 273.6, positioning: 16, positioningMax: 30, annualItems: [{ eur: 100, max: 150 }, { eur: 50 }, { eur: 10, max: 10 }] }), 246.4);
  eq('… sem máximos, nada', [monthUps({ nightStops: 91.2, positioning: 16, positioningMax: 0, annualItems: [] }), monthUps(null)], [0, 0]);
  eq('as duas pontas do total', [totalRange(1000, 400, { min: 100, max: 400 }, 0), totalRange(1000, 400, { min: 100, max: 400 }, 182.4), totalRange(1000, 400, { min: 400, max: 100 }, 10)], [{ min: 700, max: 1000 }, { min: 700, max: 1182.4 }, { min: 700, max: 1010 }]);
  // O mês da entrada sem o dia (base incerta), estadia de 10 a 13 com um código a 11: o máximo é o do mesmo mês sem o código.
  const stayJ = D({ 10: { route: 'LIS-BER', nightStop: true }, 13: { route: 'BER-LIS' } }), ent = { ym: '2026-06', serviceStart: '2026-06', startExact: false };
  const e0 = monthlyAe(stayJ, 'FO', '12/12', pil, ent), e1 = monthlyAe(stayJ, 'FO', '12/12', pil, { ...ent, ...cb({ 11: [Z('SBYX', '09:00', '17:00')] }) });
  eq('base incerta + código no meio da estadia: há as duas dúvidas (e os subsídios do mês da entrada também têm duas pontas)', [!!e0.baseRange, !!e1.baseRange, e1.nightStopDays, e1.nightStopDaysMax, monthUps(e0) > 0, +(monthUps(e1) - monthUps(e0)).toFixed(2)], [true, true, 1, 3, true, 182.4]);
  eq('… e o máximo do total é o do mês sem o código (antes faltavam 182,40 €)', totalRange(e1.total, e1.base, e1.baseRange, monthUps(e1)).max, totalRange(e0.total, e0.base, e0.baseRange, monthUps(e0)).max);
  eq('… o mínimo desce as noites que deixaram de ser certas', +(totalRange(e0.total, e0.base, e0.baseRange, monthUps(e0)).min - totalRange(e1.total, e1.base, e1.baseRange, monthUps(e1)).min).toFixed(2), 182.4);
  eq('frase: só o que pode acrescer, com o motivo novo', nightsLine({ days: 1, daysMax: 3, eur: 91.2, eurMax: 273.6, codes: ['ZZ'], cite, fmt: fe, why: 'flight', part: 'more' }), 'até mais 182,40 € (2 noites) se o código ZZ for um voo ou um posicionamento (Art. 39.º)');
}
console.log(`\nDinheiro a menos (bloco 6): ${pass} ✓ · ${fail} ✗`);
if (fail) { console.log(fails.join('\n')); process.exit(1); }
