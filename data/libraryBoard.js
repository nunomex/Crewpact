// CrewPact · A BIBLIOTECA POR ASSUNTO — PURO (golden scripts/libraryboard.test.js, em `npm run test:library`). A opção A de
// design/biblioteca-3.html, escolhida pelo Nuno a 2026-12-24.
//
// Decide o que a página, a folha de um assunto e a folha de uma regra dizem. Regras:
//   · os valores são em euros e da TUA categoria (e do teu contrato, onde o acordo o manda); saem dos motores dos acordos (ae/), com a
//     tabela do mês em curso, nunca escritos aqui à mão;
//   · o nome diz o que acontece e a sigla vem ao lado; "setor nominal" explica-se onde aparece;
//   · quando o acordo não fecha um número (as durações do posicionamento, o contrato a tempo parcial, o SNC reforçado), as duas pontas
//     e o porquê;
//   · cada regra diz onde está escrita e abre o texto oficial (data/library.js). As citações conferem-se em scripts/citacoes-*.test.js.
// A TAP continua com o catálogo dela (data/infoCatalog.js, só em português) até chegar a vez dela.
import { libraryFor, AE_DEEPLINKS, FTL_SOURCES, companyKey } from './library';
import { tapGroups } from './infoCatalog';
import { shortDate } from './validityBoard';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const NB = '\u00a0';
const p2 = (n) => String(n).padStart(2, '0');

// As contas da linguagem: "1 346,57 €" · "€1,346.57"; duas pontas iguais são um valor só.
const words = (lang) => {
  const en = lang === 'en';
  const bare = (n) => { const [i, d] = Number(n).toFixed(2).split('.'); return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : NB)}${en ? '.' : ','}${d}`; };
  const eur = (n) => (n == null || Number.isNaN(+n) ? null : en ? `€${bare(n)}` : `${bare(n)}${NB}€`);
  const span = (a, b) => (a == null ? null : b == null || b === a ? eur(a) : en ? `${eur(a)} to ${eur(b)}` : `${bare(a)} a ${eur(b)}`);
  const pct = (x) => { const s = String(+(x * 100).toFixed(2)); return en ? `${s}%` : `${s.replace('.', ',')}${NB}%`; };
  const l = L(lang);
  const cite = (s) => (en ? s.replace(/\.[ªº]/g, '').replace('Anexo', 'Annex') : s.replace(' ', NB));
  return { l, eur, span, pct, cite };
};
// "Cl. 56.ª" → "Cláusula 56.ª do acordo da cabine".
const whereOf = (art, isPilot, lang) => {
  const l = L(lang), of = isPilot ? l('do acordo dos pilotos', 'of the pilots’ agreement') : l('do acordo da cabine', 'of the cabin agreement');
  const s = lang === 'en' ? art.replace(/\.[ªº]/g, '').replace(/^Cl\. /, 'Clause ').replace(/^Art\. /, 'Article ').replace('Anexo', 'Annex')
    : art.replace(/^Cl\. /, 'Cláusula ').replace(/^Art\. /, 'Artigo ');
  return `${s} ${of}`;
};

// ── A LEI (Reg. (UE) 83/2014): igual para piloto e cabine ──
const lawSubjects = (w) => {
  const { l } = w, h = (n) => `${n}${NB}h`;
  const flight = (id, n, name, art, how, keys) => ({ id, name, value: h(n), art, how, keys });
  return [
    { id: 'voo', title: l('Horas de voo', 'Flight hours'), row: l('100 h em 28 dias, 900 h no ano', '100 h in 28 days, 900 h a year'), rules: [
      flight('fl28', 100, l('Em 28 dias', 'In 28 days'), 'ORO.FTL.210(b)(1)', l('O máximo de horas de voo em quaisquer 28 dias seguidos.', 'The most flight time in any 28 consecutive days.'), 'horas de voo flight time block'),
      flight('flYear', 900, l('No ano civil', 'In a calendar year'), 'ORO.FTL.210(b)(2)', l('O máximo de horas de voo de janeiro a dezembro.', 'The most flight time from January to December.'), 'horas de voo flight time ano'),
      flight('fl12', 1000, l('Em 12 meses', 'In 12 months'), 'ORO.FTL.210(b)(3)', l('O máximo de horas de voo em 12 meses seguidos. A app conta-o dia a dia, sem esperar pelo fim do mês.', 'The most flight time in 12 consecutive months. The app counts it day by day, without waiting for the month to end.'), 'horas de voo flight time'),
    ] },
    { id: 'servico', title: l('Horas de serviço', 'Duty hours'), row: l('60 h em 7 dias, 190 h em 28', '60 h in 7 days, 190 h in 28'), rules: [
      flight('du7', 60, l('Em 7 dias', 'In 7 days'), 'ORO.FTL.210(a)(1)', l('O máximo de horas de serviço em quaisquer 7 dias seguidos. Conta tudo: voar, formação, assistência no aeroporto.', 'The most duty time in any 7 consecutive days. Everything counts: flying, training, airport standby.'), 'horas de servico duty time'),
      flight('du14', 110, l('Em 14 dias', 'In 14 days'), 'ORO.FTL.210(a)(2)', l('O máximo de horas de serviço em quaisquer 14 dias seguidos.', 'The most duty time in any 14 consecutive days.'), 'horas de servico duty time'),
      flight('du28', 190, l('Em 28 dias', 'In 28 days'), 'ORO.FTL.210(a)(3)', l('O máximo de horas de serviço em quaisquer 28 dias seguidos, repartidas de forma equilibrada.', 'The most duty time in any 28 consecutive days, spread as evenly as practicable.'), 'horas de servico duty time'),
    ] },
    { id: 'psv', title: l('PSV e repouso', 'FDP and rest'), row: l('quanto podes voar e descansar', 'how long you can fly and must rest'), rules: [
      { id: 'fdp', name: l('Num dia de voo', 'On a flying day'), tag: l('PSV', 'FDP'), value: l(`até${NB}13${NB}h`, `up${NB}to${NB}13${NB}h`), art: 'ORO.FTL.205(b)',
        how: l('Da apresentação ao fim do último setor. O máximo depende da hora a que começas e desce com os setores: 13 h é o valor mais alto do quadro.', 'From report to the end of the last sector. The maximum depends on your start time and drops with each sector: 13 h is the highest value in the table.'), keys: 'psv fdp periodo de servico de voo flight duty period limite dia' },
      { id: 'restHome', name: l('Repouso na base', 'Rest at home base'), value: l(`desde${NB}12${NB}h`, `from${NB}12${NB}h`), art: 'ORO.FTL.235(a)(1)',
        how: l('Antes de um voo que sai da base: 12 h, ou tanto como o serviço anterior, se durou mais.', 'Before a flight leaving from base: 12 h, or as long as the previous duty if that was longer.'), example: l(`Depois de 13 h de serviço, 13 h de repouso`, 'After 13 h of duty, 13 h of rest'), keys: 'repouso descanso rest minimo' },
      { id: 'restAway', name: l('Repouso fora da base', 'Rest away from base'), value: l(`desde${NB}10${NB}h`, `from${NB}10${NB}h`), art: 'ORO.FTL.235(b)',
        how: l('Antes de um voo que sai de fora da base: 10 h, ou tanto como o serviço anterior, se durou mais, com tempo para 8 h de sono.', 'Before a flight leaving from away: 10 h, or as long as the previous duty if that was longer, with time for 8 h of sleep.'), keys: 'repouso descanso rest hotel' },
    ] },
  ];
};

// O per diem pelas quatro distâncias (Cl. 53.ª · Art. 37.º): o mesmo quadro na cabine e nos pilotos.
const BANDS = [400, 1000, 1500, 9999];
const perDiemRule = (w, at, art) => {
  const { l, eur, span } = w, v = BANDS.map((d) => at([d]));
  return { id: 'perdiem', name: 'Per diem', per: l('por setor, pela distância', 'per sector, by distance'), art, value: span(v[0], v[3]), keys: 'ajuda de custo sector voo flight',
    how: l(`Por cada setor que voas, pela distância entre os dois aeroportos: até 400 milhas náuticas, ${eur(v[0])}; até 1000, ${eur(v[1])}; até 1500, ${eur(v[2])}; mais longe, ${eur(v[3])}.`,
      `For each sector you fly, by the distance between the two airports: up to 400 nautical miles, ${eur(v[0])}; up to 1000, ${eur(v[1])}; up to 1500, ${eur(v[2])}; further, ${eur(v[3])}.`),
    example: l(`Lisboa a Madrid e volta: 2 × ${eur(v[0])} = ${eur(at([277, 277]))}`, `Lisbon to Madrid and back: 2 × ${eur(v[0])} = ${eur(at([277, 277]))}`) };
};

// ── O ACORDO DA CABINE (easyJet × SNPVAC, BTE 8/2024) ──
const cabinSubjects = (ae, w, { cat, contract, ym }) => {
  const { l, eur, span, pct } = w, T = ae.tableAt(ym) || {};
  const ns = (T.NOMINAL_SECTOR || {})[cat], nsE = eur(ns), med = ae.airportStandby(cat, { ym });
  const vary = ae.isVariableContract(contract), full = ae.contractFactor(contract) === 1;
  const base = ae.monthlyBase(cat, { contract, ym }), bR = ae.baseRange(cat, { contract, ym });
  const annual = cat === 'FA1' ? null : (T.BASE_ANNUAL || {})[cat], smn = cat === 'FA1' ? ae.nmwAt(ym) : null;
  const sick = vary ? [ae.sickDay(cat, ym, contract, 0), ae.sickDay(cat, ym, contract, 1)] : [ae.sickDay(cat, ym, contract)];
  const pos = ae.POSITIONING_BY_TABLE ? ['curto', 'medio', 'longo'].map((b) => ae.positioning(cat, b, ym)) : [];
  const roles = ae.additionalRolesFor(cat).map((r) => r.id), floor = (T.RDP_FLOOR || {})[cat];
  return [
    { id: 'voar', title: l('Voar e dormir fora', 'Flying and nights away'), row: l('per diem, pernoita, férias', 'per diem, night stop, leave'), rules: [
      perDiemRule(w, (d) => ae.perDiem(cat, d, 1, null, ym), 'Cl. 53.ª'),
      { id: 'pernoita', name: l('Pernoita', 'Night stop'), per: l('por noite fora da base', 'per night away from base'), art: 'Cl. 56.ª', value: eur(ae.nightStop(cat, 1, ym)), keys: 'paragem noturna hotel dormir night stop',
        how: l('Um valor fixo por cada noite fora da base, em voo, formação ou outras funções. A formação inicial não conta.', 'A fixed amount for each night away from base, on flights, training or other duties. Initial training does not count.'),
        example: l(`2 noites: ${eur(2 * ae.nightStop(cat, 1, ym))}`, `2 nights: ${eur(2 * ae.nightStop(cat, 1, ym))}`) },
      { id: 'ferias', name: l('Dia de férias', 'Day of leave'), per: l('por dia, além do salário', 'per day, on top of salary'), art: 'Cl. 60.ª', value: eur(ae.holidayDay(cat, ym)), keys: 'ferias leave holiday vacation',
        how: l(`Dois setores nominais (2 × ${nsE}) por cada dia de férias gozado, além do salário base.`, `Two nominal sectors (2 × ${nsE}) for each day of leave taken, on top of base salary.`),
        example: l(`5 dias: ${eur(5 * ae.holidayDay(cat, ym))}`, `5 days: ${eur(5 * ae.holidayDay(cat, ym))}`) },
      { id: 'pos', name: l('Posicionamento', 'Positioning'), per: l('viajar em serviço, pela duração', 'travelling on duty, by length'), art: 'Anexo I.18', value: span(pos[0], pos[2]), keys: 'posicionamento positioning deadhead dhc passageiro',
        how: l(`Viagem curta, ${eur(pos[0])}; média, ${eur(pos[1])}; longa, ${eur(pos[2])}. O acordo não diz quantas horas tem cada uma: a app conta a curta e mostra até onde pode ir. A formação inicial não conta.`,
          `Short trip, ${eur(pos[0])}; medium, ${eur(pos[1])}; long, ${eur(pos[2])}. The agreement does not say how many hours each one is: the app counts the short one and shows how far it can go. Initial training does not count.`) },
    ] },
    { id: 'mudancas', title: l('Mudanças e folgas', 'Changes and days off'), row: 'SNC, RDP, DDO, IDO, WFLY', rules: [
      { id: 'snc', name: l('Alteração da escala', 'Roster change'), tag: 'SNC', per: l('por mudança', 'per change'), art: 'Cl. 66.ª', value: eur(T.SNC_EUR), keys: 'short notice change alteracao curta antecedencia',
        how: l('Quando, nas 48 horas antes do serviço, te mudam a escala e começas pelo menos 2 horas mais cedo, ou acabas pelo menos 2 horas mais tarde. Não conta se te chamarem de assistência, nem se for consequência direta de uma perturbação fora do controlo da easyJet, nas 12 horas a seguir a ela.',
          'When, within 48 hours of the duty, your roster changes so that you start at least 2 hours earlier or finish at least 2 hours later. It does not count if you are called from standby, nor if it is a direct consequence of a disruption outside easyJet’s control, in the 12 hours after it.') },
      { id: 'rdp', name: l('Mudança no dia do voo', 'Change on the day'), tag: 'RDP', per: l('por caso', 'per case'), art: 'Cl. 67.ª', value: eur(ae.rdp(cat, ym)), keys: 'irregularidade atraso delay roster disruption payment setores',
        how: l(`Quando, no próprio dia, o fim do serviço muda 119 minutos ou mais, ou ganhas ou perdes setores. Vale um setor nominal (${nsE}), com o mínimo de ${eur(floor)}. És tu que o reclamas, e há exceções: assistência, alguns códigos da escala, e quando já recebes um DDO ou um IDO.`,
          `When, on the day itself, the end of the duty moves 119 minutes or more, or you gain or lose sectors. It is worth one nominal sector (${nsE}), with a minimum of ${eur(floor)}. You have to claim it, and there are exceptions: standby, some roster codes, and when you already get a DDO or an IDO.`) },
      { id: 'ddo', name: l('Entraste na folga', 'Ran into your day off'), tag: 'DDO', per: l('depois da meia-noite', 'after midnight'), art: 'Cl. 68.ª', value: eur(T.DDO_EUR), keys: 'folga day off descanso meia-noite atraso',
        how: l('Quando um problema operacional te deixa ao serviço depois da meia-noite, já num dia de folga planeado. A folga não é devolvida.', 'When an operational problem keeps you on duty past midnight, into a planned day off. The day off is not given back.') },
      { id: 'ido', name: l('Folga perdida', 'Lost day off'), tag: 'IDO', per: l('e a folga é devolvida', 'and the day off is given back'), art: 'Cl. 68.ª', value: eur(T.IDO_EUR), keys: 'folga day off descanso infringida',
        how: l('Quando uma pernoita não programada cai num dia de folga. Recebes o valor, e a folga passa para outro dia, quando a escala o permitir.', 'When an unplanned night stop falls on a day off. You get the amount, and the day off is rostered on another day, when the roster allows.') },
      { id: 'wfly', name: l('Voluntário em folga', 'Volunteered on a day off'), tag: 'WFLY', per: l(`${pct(T.WFLY_PCT_ANNUAL)} da base anual`, `${pct(T.WFLY_PCT_ANNUAL)} of annual base`), art: 'Cl. 69.ª', value: eur(ae.wfly(cat, ym)), keys: 'folga day off willing to fly voluntario',
        how: l(`Quando aceitas trabalhar num dia de folga da tua escala. É ${pct(T.WFLY_PCT_ANNUAL)} da base anual a tempo inteiro da tua categoria, seja qual for o contrato.`, `When you agree to work on a rostered day off. It is ${pct(T.WFLY_PCT_ANNUAL)} of the full-time annual base of your rank, whatever your contract.`) },
    ] },
    { id: 'terra', title: l('Aeroporto, terra e funções', 'Airport, ground and roles'), row: l('assistência, trabalho em terra, instrução', 'standby, ground work, instructing'), rules: [
      { id: 'adty', name: l('Assistência no aeroporto', 'Airport standby'), tag: 'ADTY', per: l('sem te chamarem', 'if not called'), art: 'Cl. 58.ª', value: span(med, ae.airportStandby(cat, { over4h: true, ym })), keys: 'asby adty standby reserva aeroporto',
        how: l(`Sem te chamarem para voar: um setor médio (${eur(med)}) até 3 h 59, dois setores médios (${eur(ae.airportStandby(cat, { over4h: true, ym }))}) a partir de 4 horas. Se te chamarem, recebes o per diem do voo e, a partir de 4 horas, mais ${eur(ae.airportStandby(cat, { called: true, over4h: true, ym }))}.`,
          `If you are not called to fly: one medium sector (${eur(med)}) up to 3 h 59, two medium sectors (${eur(ae.airportStandby(cat, { over4h: true, ym }))}) from 4 hours. If you are called, you get the per diem of the flight and, from 4 hours, another ${eur(ae.airportStandby(cat, { called: true, over4h: true, ym }))}.`) },
      { id: 'ground', name: l('Trabalho em terra', 'Ground work'), per: l('por dia', 'per day'), art: 'Cl. 70.ª', value: eur(ae.office(cat, ym)), keys: 'escritorio office terra formacao ground',
        how: l(`Três setores nominais (3 × ${nsE}) por cada dia em terra sem per diem nem posicionamento.`, `Three nominal sectors (3 × ${nsE}) for each ground day without per diem or positioning.`) },
      roles.includes('upranker') && { id: 'upranker', name: l('Voar como chefe', 'Flying as cabin manager'), tag: 'Upranker', per: l('por setor', 'per sector'), art: 'Cl. 34.ª', value: eur(ae.upranker(ym)), keys: 'chefe upranker manager funcao',
        how: l('Além do que já recebes, por cada setor em que voas como chefe de cabine, depois do curso.', 'On top of your normal pay, for each sector you fly as cabin manager, after the course.') },
      roles.includes('cclt') && { id: 'cclt', name: l('Verificador de linha', 'Line trainer'), tag: 'CCLT', per: l('por dia de treino', 'per training day'), art: 'Cl. 35.ª', value: eur(ae.cclt(ym)), keys: 'instrutor treino cclt trainer funcao',
        how: l('Por cada dia de treino em linha, além das funções de chefe de cabine.', 'For each line training day, on top of your cabin manager duties.') },
      roles.includes('cti') && { id: 'cti', name: l('Instrutor', 'Instructor'), tag: 'CTI-Flexi', per: l('por dia', 'per day'), art: 'Cl. 35.ª', value: eur(ae.ctiFlexi(cat, ym)), keys: 'instrutor formador cti flexi instructor funcao',
        how: l(`Quatro setores nominais de chefe de cabine (4 × ${eur((T.NOMINAL_SECTOR || {}).CM)}), seja qual for a tua categoria.`, `Four cabin manager nominal sectors (4 × ${eur((T.NOMINAL_SECTOR || {}).CM)}), whatever your rank.`) },
    ] },
    { id: 'base', title: l('Base e subsídios', 'Base and allowances'), row: l('salário, doença, línguas', 'salary, sickness, languages'), rules: [
      { id: 'base', name: l('Salário base', 'Base salary'), per: l('por mês, 14 vezes por ano', 'per month, 14 times a year'), art: 'Cl. 50.ª', value: bR ? span(bR.min, bR.max) : base == null ? l('por publicar', 'not published yet') : eur(base), keys: 'remuneracao base ordenado salario salary subsidio de ferias natal christmas',
        how: base == null ? l('É o salário mínimo nacional, e o deste ano ainda não está na app.', 'It is the national minimum wage, and this year’s is not in the app yet.')
          : [smn != null ? l(`O salário mínimo nacional (${eur(smn)}), pago 14 vezes: 12 meses, e os subsídios de férias, em junho, e de Natal, em novembro.`, `The national minimum wage (${eur(smn)}), paid 14 times: 12 months, plus the holiday allowance in June and the Christmas one in November.`)
            : l(`A base anual da tua categoria (${eur(annual)} a tempo inteiro) dividida por 14: 12 meses, e os subsídios de férias, em junho, e de Natal, em novembro.`, `The annual base of your rank (${eur(annual)} full-time) divided by 14: 12 months, plus the holiday allowance in June and the Christmas one in November.`),
          vary ? l('No teu contrato há meses a tempo inteiro e meses reduzidos.', 'Your contract has full-time months and reduced months.') : full ? null : l('O valor já é o do teu contrato.', 'The amount is already that of your contract.')].filter(Boolean).join(' ') },
      { id: 'ns', name: l('Setor nominal', 'Nominal sector'), per: l('a medida de muitos pagamentos', 'the unit behind many payments'), art: 'Anexo I.2', value: nsE, keys: 'setor nominal nominal sector unidade',
        how: l('O acordo mede muitos pagamentos em setores nominais: o per diem, as férias, o trabalho em terra. Este é o da tua categoria.', 'The agreement measures many payments in nominal sectors: per diem, leave, ground work. This is the one for your rank.') },
      { id: 'cash', name: l('Abono para falhas', 'Cash handling'), per: l('por mês', 'per month'), art: 'Cl. 54.ª', value: eur(ae.cashHandling(cat, ym, contract)), keys: 'dinheiro vendas cash handling falhas',
        how: l(`${pct(T.CASH_HANDLING_PCT)} da base anual, pago em 12 meses, por lidares com dinheiro a bordo.`, `${pct(T.CASH_HANDLING_PCT)} of annual base, paid over 12 months, for handling cash on board.`) },
      { id: 'lang', name: l('Línguas', 'Languages'), per: l('por ano, pela terceira', 'per year, for the third'), art: 'Cl. 65.ª', value: eur(ae.language(1, ym)), keys: 'lingua idioma language',
        how: l(`Além do inglês e do português: ${eur(ae.language(1, ym))} por ano pela terceira língua e mais ${eur(T.LANGUAGE_EXTRA)} por cada outra, repartidos por 14 pagamentos. É preciso passar um teste.`, `Besides English and Portuguese: ${eur(ae.language(1, ym))} a year for the third language and ${eur(T.LANGUAGE_EXTRA)} more for each other one, split over 14 payments. You have to pass a test.`),
        example: l(`Mais duas línguas: ${eur(ae.language(2, ym))} por ano`, `Two more languages: ${eur(ae.language(2, ym))} a year`) },
      { id: 'benefits', name: l('Abono para benefícios', 'Benefits allowance'), per: l('por ano', 'per year'), art: 'Cl. 62.ª', value: eur(T.BENEFITS_ANNUAL), keys: 'seguro saude health insurance beneficios',
        how: l('Vai, à partida, para o seguro de saúde escolhido pela easyJet. Podes trocá-lo por outros benefícios.', 'By default it goes to the health insurance chosen by easyJet. You can swap it for other benefits.') },
      { id: 'sick', name: l('Doença', 'Sickness'), per: l('por dia, depois dos 3 primeiros', 'per day, after the first 3'), art: 'Cl. 61.ª', value: span(sick[0], sick[1]), keys: 'baixa doenca sick complemento',
        how: l(`${pct(T.SICK_PCT)} da base diária, a somar ao subsídio da Segurança Social e só se o receberes. O acordo põe um máximo de 90 dias em 12 meses.`, `${pct(T.SICK_PCT)} of the daily base, on top of the Social Security benefit and only if you get it. The agreement sets a maximum of 90 days in 12 months.`) },
      { id: 'bonus', name: l('Bónus anual', 'Annual bonus'), per: l('estimativa, em dezembro', 'estimate, in December'), art: 'Cl. 63.ª', value: eur(ae.perfBonus(cat, { contract, ym })), keys: 'bonus performance resultados',
        how: l('O alvo são 2 semanas da base. Depende dos resultados da easyJet e da base: pode ser menos, ou nada.', 'The target is 2 weeks of base. It depends on easyJet’s and your base’s results: it can be less, or nothing.') },
    ] },
  ].map((s) => ({ ...s, rules: s.rules.filter(Boolean).filter((r) => r.value != null) }));
};

// ── O ACORDO DOS PILOTOS (easyJet × SPAC, BTE 29/2026) ──
const pilotSubjects = (ae, w, { cat, contract, ym, lifestyle, instructorRated }) => {
  const { l, eur, span, pct } = w, T = ae.tableAt(ym) || {}, idx = ae.indexFactor(ym);
  const ns = (T.NOMINAL_SECTOR || {})[cat] * idx, nsE = eur(ns), at = (d) => ae.perDiem(cat, d, idx, null, ym);
  const ann = (T.BASE_ANNUAL || {})[cat] * idx, full = ae.contractFactor(contract, ym) === 1;
  const wido = (k) => [ae[k](cat, idx, ym, contract), ae.widoMax(k, cat, idx, ym, contract)];
  const two = (k) => (wido(k)[1] == null ? '' : l(` No teu contrato o acordo tem duas leituras, a base do contrato e a de tempo inteiro: a app conta a do contrato, ${eur(wido(k)[0])}.`, ` On your contract the agreement has two readings, the contract base and the full-time base: the app counts the contract one, ${eur(wido(k)[0])}.`));
  const snc = ae.sncFor(ym), stby = (o) => ae.airportStandby(cat, { index: idx, ym, ...o });
  const loy = [1, 2, 5, 10, 99].map((y) => ae.loyalty(cat, { years: y, contract, index: idx, ym })).filter((n) => n > 0);
  const seasonal = ae.isSeasonalContract(contract) && !lifestyle, R = T.RETENTION_2026 && T.RETENTION_2026[contract];
  const roles = ae.additionalRolesFor(cat, { instructorRated }).map((r) => r.id), turn = [90, 120, 180].map((m) => ae.turnaround(cat, m, idx, ym));
  return [
    { id: 'voar', title: l('Voar e dormir fora', 'Flying and nights away'), row: l('per diem, pernoita, férias', 'per diem, night stop, leave'), rules: [
      perDiemRule(w, at, 'Art. 37.º'),
      { id: 'pernoita', name: l('Pernoita', 'Night stop'), per: l('por noite fora da base', 'per night away from base'), art: 'Art. 39.º', value: eur(ae.nightStop(cat, idx, ym)), keys: 'paragem noturna hotel dormir night stop',
        how: l(`Dois setores nominais (2 × ${nsE}) por cada noite fora da base, entre serviços de voo. A formação inicial não conta.`, `Two nominal sectors (2 × ${nsE}) for each night away from base, between flight duties. Initial training does not count.`),
        example: l(`2 noites: ${eur(2 * ae.nightStop(cat, idx, ym))}`, `2 nights: ${eur(2 * ae.nightStop(cat, idx, ym))}`) },
      { id: 'ferias', name: l('Dia de férias', 'Day of leave'), per: l('por dia, além do salário', 'per day, on top of salary'), art: 'Art. 38.º', value: eur(ae.vacDay(cat, idx, ym)), keys: 'ferias leave holiday vacation',
        how: l(`Dois setores nominais (2 × ${nsE}) por cada dia de férias, além do salário base.`, `Two nominal sectors (2 × ${nsE}) for each day of leave, on top of base salary.`),
        example: l(`5 dias: ${eur(5 * ae.vacDay(cat, idx, ym))}`, `5 days: ${eur(5 * ae.vacDay(cat, idx, ym))}`) },
      { id: 'pos', name: l('Posicionamento', 'Positioning'), per: l('viajar em serviço, pela distância', 'travelling on duty, by distance'), art: 'Art. 44.º', value: span(at([400]), at([9999])), keys: 'posicionamento positioning deadhead dhc passageiro',
        how: l('Os setores em que vais como passageiro contam pelas distâncias do per diem. A formação inicial não conta.', 'Sectors you travel as a passenger count by the per diem distances. Initial training does not count.'),
        example: l(`Lisboa a Paris: ${eur(at([794]))}`, `Lisbon to Paris: ${eur(at([794]))}`) },
      { id: 'dom', name: l('Voo doméstico', 'Domestic flight'), per: l('a mais, por aterragem', 'extra, per landing'), art: 'Anexo I.15', value: eur(ae.domesticSector(cat, idx, ym)), keys: 'domestico domestic madeira acores',
        how: l('Mais um setor nominal por cada aterragem planeada em voos domésticos, todo o ano. A app soma-o nos voos dentro de Portugal.', 'One more nominal sector for each planned landing on domestic flights, all year. The app adds it on flights within Portugal.'),
        example: l(`Lisboa ao Funchal e volta: 2 × ${nsE} = ${eur(2 * ns)}`, `Lisbon to Funchal and back: 2 × ${nsE} = ${eur(2 * ns)}`) },
      { id: 'turn', name: l('Espera longa entre voos', 'Long turnaround'), tag: l('turnaround', null), per: l('pela espera planeada', 'by planned length'), art: 'Art. 37.º-A', value: span(turn[0], turn[2]), keys: 'turnaround rotacao espera',
        how: l(`Quando a espera planeada entre dois voos é longa: de 90 a 119 minutos, ${eur(turn[0])}; de 120 a 179, ${eur(turn[1])}; 180 ou mais, ${eur(turn[2])}.`, `When the planned time between two flights is long: 90 to 119 minutes, ${eur(turn[0])}; 120 to 179, ${eur(turn[1])}; 180 or more, ${eur(turn[2])}.`) },
    ] },
    { id: 'mudancas', title: l('Mudanças e folgas', 'Changes and days off'), row: 'SNC, DDO, IDO, WFLY', rules: [
      { id: 'snc', name: l('Alteração da escala', 'Roster change'), tag: 'SNC', per: l('por mudança', 'per change'), art: 'Art. 65.º', value: span(snc.eur, snc.max), keys: 'short notice change alteracao curta antecedencia',
        how: l('Quando aceitas uma mudança, nas 48 horas antes do serviço, que te faz começar pelo menos 2 horas mais cedo, ou acabar pelo menos 2 horas mais tarde. Não conta se te chamarem de assistência.', 'When you accept a change, within 48 hours of the duty, that makes you start at least 2 hours earlier or finish at least 2 hours later. It does not count if you are called from standby.')
          + (T.SNC_ENHANCED_EUR ? l(` De abril a outubro pode valer ${eur(T.SNC_ENHANCED_EUR)}, para mudanças nas 120 horas antes, se a estabilidade da escala em Portugal não passar de 76,7${NB}%: só a easyJet o sabe, e a app conta ${eur(snc.eur)}.`,
            ` From April to October it can be worth ${eur(T.SNC_ENHANCED_EUR)}, for changes within 120 hours, if roster stability in Portugal is not above 76.7%: only easyJet knows, and the app counts ${eur(snc.eur)}.`) : '') },
      { id: 'ddo', name: l('Entraste na folga', 'Ran into your day off'), tag: 'DDO', per: l('menos de 90 minutos', 'under 90 minutes'), art: 'Art. 54.º', value: span(...wido('ddo')), keys: 'folga day off descanso meia-noite atraso',
        how: l(`Quando o serviço entra menos de 90 minutos no teu dia de folga. É ${pct(T.DDO_PCT_ANNUAL)} da base anual.`, `When the duty runs less than 90 minutes into your day off. It is ${pct(T.DDO_PCT_ANNUAL)} of annual base.`) + two('ddo') },
      { id: 'ido', name: l('Folga perdida', 'Lost day off'), tag: 'IDO', per: l('90 minutos ou mais', '90 minutes or more'), art: 'Art. 54.º', value: span(...wido('ido')), keys: 'folga day off descanso infringida',
        how: l(`Quando o serviço entra 90 minutos ou mais no teu dia de folga. É ${pct(T.IDO_PCT_ANNUAL)} da base anual.`, `When the duty runs 90 minutes or more into your day off. It is ${pct(T.IDO_PCT_ANNUAL)} of annual base.`) + two('ido') },
      { id: 'wfly', name: l('Voluntário em folga', 'Volunteered on a day off'), tag: 'WFLY', per: l(`${pct(T.WFLY_PCT_ANNUAL)} da base anual`, `${pct(T.WFLY_PCT_ANNUAL)} of annual base`), art: 'Art. 64.º', value: span(...wido('wfly')), keys: 'folga day off willing to fly voluntario',
        how: l('Quando aceitas um serviço num dia de folga.', 'When you accept a duty on a day off.') + two('wfly') },
      { id: 'soc', name: l('Código SOC ou EXPD', 'SOC or EXPD code'), per: l('por cada código na escala', 'per code on the roster'), art: 'Anexo I.16', value: eur(ae.socExpd(cat, idx, ym)), keys: 'soc expd codigo',
        how: l('Dois setores nominais por cada um destes códigos na escala, salvo se for atribuído à tua conduta.', 'Two nominal sectors for each of these codes on the roster, unless put down to your conduct.') },
    ] },
    { id: 'terra', title: l('Aeroporto, terra e funções', 'Airport, ground and roles'), row: l('ADTY, formação, escritório', 'ADTY, training, office'), rules: [
      { id: 'adty', name: l('Serviço no aeroporto', 'Airport duty'), tag: 'ADTY', per: l('sem te chamarem', 'if not called'), art: 'Anexo I.5', value: span(stby({}), stby({ over4h: true })), keys: 'asby adty standby reserva aeroporto assistencia',
        how: l(`Sem te chamarem para voar: um setor nominal (${eur(stby({}))}) até 3 h 59, dois (${eur(stby({ over4h: true }))}) a partir de 4 horas. Se te chamarem, recebes os setores voados e, a partir de 4 horas, mais ${eur(stby({ called: true, over4h: true }))}.`,
          `If you are not called to fly: one nominal sector (${eur(stby({}))}) up to 3 h 59, two (${eur(stby({ over4h: true }))}) from 4 hours. If you are called, you get the sectors flown and, from 4 hours, another ${eur(stby({ called: true, over4h: true }))}.`) },
      { id: 'adhoc', name: l('Trabalho em terra', 'Ground work'), per: l('por dia, também de formação', 'per day, training included'), art: 'Art. 43.º', value: eur(ae.adhoc(cat, idx, ym)), keys: 'terra formacao simulador simulator training ad-hoc ground',
        how: l(`Três setores nominais (3 × ${nsE}) por um dia em terra, de formação ou de simulador. O e-learning não conta.`, `Three nominal sectors (3 × ${nsE}) for a day on the ground, in training or in the simulator. E-learning does not count.`) },
      { id: 'ofc4', name: l('Meio dia de escritório', 'Half office day'), tag: 'OFC4', per: l('por dia', 'per day'), art: 'Anexo I.13', value: eur(ae.office4(cat, idx, ym)), keys: 'escritorio office', how: l('Um setor nominal e meio.', 'One and a half nominal sectors.') },
      { id: 'ofc8', name: l('Dia de escritório', 'Office day'), tag: 'OFC8', per: l('por dia', 'per day'), art: 'Anexo I.13', value: eur(ae.office8(cat, idx, ym)), keys: 'escritorio office', how: l('Três setores nominais.', 'Three nominal sectors.') },
      roles.includes('instr') && { id: 'instr', name: l('Instrutor ou examinador', 'Instructor or examiner'), per: l('por dia, em terra ou simulador', 'per day, ground or simulator'), art: 'Art. 42.º', value: eur(ae.instructor(ym)), keys: 'instrutor examinador verificador tri tre simulador',
        how: l('Por cada dia em que exerces a função em terra, simulador incluído, para quem tem a qualificação.', 'For each day you carry out the role on the ground, simulator included, if you hold the qualification.') },
      roles.includes('ltc') && { id: 'ltc', name: l('Treino em linha', 'Line training'), tag: 'LTC', per: l('por dia de formação dada', 'per day of training given'), art: 'Art. 42.º', value: eur(ae.ltcDay(cat, idx, ym)), keys: 'instrutor treino linha ltc',
        how: l('0,33 de um setor nominal por cada dia em que dás formação em voo.', '0.33 of a nominal sector for each day you train on the line.') },
    ] },
    { id: 'base', title: l('Base e subsídios', 'Base and allowances'), row: l('salário, doença, prémios', 'salary, sickness, bonuses'), rules: [
      { id: 'base', name: l('Salário base', 'Base salary'), per: l('por mês, 14 vezes por ano', 'per month, 14 times a year'), art: 'Art. 36.º', value: eur(ae.monthlyBase(cat, { contract, index: idx, ym })), keys: 'remuneracao base ordenado salario salary subsidio de ferias natal christmas',
        how: l(`A base anual da tua categoria (${eur(ann)} a tempo inteiro) dividida por 14: 12 meses, e os subsídios de férias, em junho, e de Natal, em novembro.`, `The annual base of your rank (${eur(ann)} full-time) divided by 14: 12 months, plus the holiday allowance in June and the Christmas one in November.`)
          + (full ? '' : l(' O valor já é o do teu contrato.', ' The amount is already that of your contract.')) },
      { id: 'ns', name: l('Setor nominal', 'Nominal sector'), per: l('a medida de muitos pagamentos', 'the unit behind many payments'), art: 'Anexo I.2', value: nsE, keys: 'setor nominal nominal sector unidade ipc',
        how: l('O acordo mede quase tudo em setores nominais: o per diem, as pernoitas, as férias. Este é o da tua categoria. Sobe em fevereiro de 2027 e de 2028, com o IPC.', 'The agreement measures almost everything in nominal sectors: per diem, night stops, leave. This is the one for your rank. It goes up in February 2027 and 2028, with the consumer price index.') },
      { id: 'benefits', name: l('Prestação anual', 'Annual allowance'), per: l('por ano, em abril', 'per year, in April'), art: 'Art. 45.º', value: eur(ae.benefits(cat, ym, idx)), keys: 'beneficios prestacao complementar benefits',
        how: l('Paga de uma só vez, em abril. Nos contratos a tempo parcial é proporcional.', 'Paid in one go, in April. On part-time contracts it is proportional.') },
      loy.length > 0 && { id: 'loyalty', name: l('Prémio de permanência', 'Loyalty bonus'), per: l('por ano, pela antiguidade', 'per year, by seniority'), art: 'Art. 47.º', value: span(loy[0], loy[loy.length - 1]), keys: 'permanencia antiguidade loyalty seniority',
        how: (cat === 'CPT' ? l(`5${NB}% da base anual do 2.º ao 4.º ano, 10${NB}% do 5.º ao 9.º e 15${NB}% a partir do 10.º.`, '5% of annual base in years 2 to 4, 10% in years 5 to 9 and 15% from year 10.') : l(`5${NB}% da base anual a partir do 3.º ano.`, '5% of annual base from year 3.'))
          + l(' Hoje vem no mês em que fazes anos de casa. O acordo passa-o a mensal, nunca antes de 26 de junho de 2027.', ' Today it comes in the month of your work anniversary. The agreement makes it monthly, not before 26 June 2027.') },
      seasonal && { id: 'retention', name: l('Retenção', 'Retention'), per: l('por ano, em maio', 'per year, in May'), art: 'Anexo I.14', value: eur(ae.retention(cat, ym, contract, idx)), keys: 'retencao sazonal seasonal ppy',
        how: R ? l(`Paga em maio, desde 2027, no teu contrato: ${pct(R.pct)} da base anual a tempo inteiro, com o mínimo de ${eur(R.floor)}.`, `Paid in May, from 2027, on your contract: ${pct(R.pct)} of the full-time annual base, with a minimum of ${eur(R.floor)}.`) : l('Paga em maio, nos contratos sazonais.', 'Paid in May, on seasonal contracts.') },
      { id: 'sick', name: l('Doença', 'Sickness'), per: l('por dia, nos 3 primeiros', 'per day, for the first 3'), art: 'Art. 48.º', value: eur(ae.sickDay(cat, idx, ym, contract)), keys: 'baixa doenca sick complemento',
        how: l(`${pct(T.SICK_PCT)} da base do dia, nos 3 primeiros dias, com comprovativo. Do 4.º em diante é só a Segurança Social.`, `${pct(T.SICK_PCT)} of the day’s base, for the first 3 days, with proof. From day 4 it is Social Security only.`) },
      { id: 'pregnancy', name: l('Gravidez', 'Pregnancy'), per: l('por mês', 'per month'), art: 'Art. 49.º', value: eur(ae.pregnancy(cat, { contract, index: idx, ym })), keys: 'gravidez pregnancy maternidade',
        how: l(`${pct(T.PREGNANCY_PCT)} da base mensal até ao nascimento, a somar ao subsídio de risco. É preciso dizer à empresa, nos 15 dias depois de a informares da gravidez, que queres uma escala sem restrições no regresso.`, `${pct(T.PREGNANCY_PCT)} of monthly base until the birth, on top of the risk benefit. You must tell the company, within 15 days of informing it of the pregnancy, that you want an unrestricted roster when you return.`) },
      { id: 'bonus', name: l('Bónus anual', 'Annual bonus'), per: l('estimativa, se cumprir o alvo', 'estimate, if on target'), art: 'Art. 46.º', value: eur(ae.perfBonus(cat, { contract, index: idx, ym })), keys: 'bonus performance resultados',
        how: l(`O alvo são ${pct((T.PERF_BONUS_TARGET || {})[cat])} da base anual. As regras são da easyJet e mudam todos os anos: pode ser menos, ou nada.`, `The target is ${pct((T.PERF_BONUS_TARGET || {})[cat])} of annual base. The rules are easyJet’s and change every year: it can be less, or nothing.`) },
    ] },
  ].map((s) => ({ ...s, rules: s.rules.filter(Boolean).filter((r) => r.value != null) }));
};

// ── A TAP: o catálogo dela tal como está (data/infoCatalog.js), só em português ──
const tapSubjects = (ae, { cat, ym }) => tapGroups({ ae, crewCategory: cat, ym }).map((g, i) => ({
  id: `tap${i}`, title: g.name, row: g.items.slice(0, 2).map((x) => (x.long || x.name).split(' · ')[0].toLowerCase()).join(', '),
  rules: g.items.map((x, j) => ({ id: `tap${i}-${j}`, name: x.name, per: null, art: x.art, value: x.u && x.u !== '·' ? `${x.v}${NB}${x.u}` : x.v, how: x.f, example: x.ex || null, keys: x.long || '', raw: true })),
}));

const FALLBACK = { 'easyjet-snpvac': 'FA', 'easyjet-spac': 'FO' };

// O QUADRO. `ae` = o módulo do acordo em vigor para o tripulante (null = a app não o tem, ou não está abrangido).
export function libraryBoard({ company = null, isPilot = true, ae = null, category = null, contract = '12/12', lifestyle = false, instructorRated = false, now = new Date(), lang = 'pt' } = {}) {
  const w = words(lang), { l, cite } = w;
  const ym = `${now.getFullYear()}-${p2(now.getMonth() + 1)}`;
  const slug = company && company.slug, name = (company && company.name) || '', key = companyKey(slug, name);
  const id = ae && ae.AE_ID, mine = !!(ae && (ae.CATEGORIES || []).includes(category)), cat = mine ? category : FALLBACK[id] || null;
  const o = { cat, contract: contract || '12/12', ym, lifestyle, instructorRated };
  const own = id === 'easyjet-snpvac' ? cabinSubjects(ae, w, o) : id === 'easyjet-spac' ? pilotSubjects(ae, w, o) : id === 'tap-spac' || id === 'tap-snpvac' ? tapSubjects(ae, o) : [];
  const over = !!(ae && ae.isAgreementExpired && ae.isAgreementExpired(now));
  const deep = key && AE_DEEPLINKS[key] ? AE_DEEPLINKS[key][isPilot ? 'pilot' : 'cabin'] : null;

  // Um intervalo ("26,00 a 81,25 €") ocupa meia linha: a de baixo fica com a sigla, ou com o "por quê", e a cláusula. A frase inteira está na regra.
  const wide = (v) => /\d.*[\s\u00a0](a|to)[\s\u00a0].*\d/.test(v || '');
  const line = (r, art) => [wide(r.value) ? r.tag || (r.per || '').split(',')[0] : [r.tag, r.per].filter(Boolean).join(', '), art].filter(Boolean).join(' · ');
  const build = (subjects, { url, where, sub, citeOf }) => subjects.map((s) => ({
    id: s.id, title: s.title, sub, row: s.row,
    rules: s.rules.map(({ keys, raw, art, tag = null, per = null, example = null, ...r }) => {
      const c = citeOf(art, raw);
      return { ...r, tag, per, example, cite: c, line: line({ tag, per, value: r.value }, c), where: where(art, raw), url, subject: s.id, title: s.title, keys: `${keys || ''} ${art}` };
    }),
  }));
  const law = build(lawSubjects(w), { url: FTL_SOURCES[0].url, sub: l('igual para piloto e cabine', 'the same for pilots and cabin'), citeOf: (a) => a, where: (a) => `${a}, ${l('a lei europeia', 'EU law')}` });
  const mineSub = !mine && cat ? l(`exemplo de ${cat}: falta a tua categoria no Perfil`, `example for ${cat}: your rank is missing in Profile`)
    : over ? l(`valores de referência, ${cat || category}: o acordo acabou`, `reference values, ${cat || category}: the agreement has ended`)
      : cat ? l(`valores da tua categoria, ${cat}`, `values for your rank, ${cat}`) : l('valores do acordo', 'values in the agreement');
  const agr = deep ? build(own, { url: deep.url, sub: mineSub, citeOf: (a, raw) => (raw ? a : cite(a)), where: (a, raw) => (raw ? a : whereOf(a, isPilot, lang)) }) : [];

  const texts = libraryFor({ companySlug: slug, companyName: name, isPilot, lang });
  const count = texts.reduce((n, s) => n + s.items.length, 0);
  const until = ae && ae.AE_VALID_UNTIL ? shortDate(ae.AE_VALID_UNTIL, lang) : null;
  const place = deep && (/diariodarepublica/.test(deep.url) ? 'Diário da República' : 'Boletim do Trabalho e Emprego');
  const rowOf = (s) => ({ key: s.id, title: s.title, sub: s.row, to: 'subject' });
  const crew = isPilot ? l('pilotos', 'pilots') : l('cabine', 'cabin');
  const groups = [
    { key: 'law', title: l('A lei, igual para todos', 'The law, the same for everyone'), rows: law.map(rowOf) },
    agr.length ? { key: 'ae', title: l(`O teu acordo, ${name} ${crew}`, `Your agreement, ${name} ${crew}`), rows: agr.map(rowOf) } : null,
    { key: 'texts', title: l('Os textos oficiais', 'The official texts'), rows: [
      deep && agr.length ? { key: 'agreement', title: l('O teu acordo de empresa', 'Your company agreement'), sub: [place, until ? (over ? l(`acabou a ${until}`, `ended on ${until}`) : l(`até ${until}`, `until ${until}`)) : null].filter(Boolean).join(', '), to: 'link', url: deep.url } : null,
      { key: 'texts', title: l('Todos os textos', 'All the texts'), sub: l(`${count} documentos`, `${count} documents`), to: 'texts' },
    ].filter(Boolean) },
  ].filter(Boolean);
  const subjects = [...law, ...agr];
  return {
    lead: agr.length ? l('A lei e o teu acordo. Cada número diz de onde vem.', 'The law and your agreement. Every number says where it comes from.') : l('A lei europeia. Cada número diz de onde vem.', 'EU law. Every number says where it comes from.'),
    groups, subjects, rules: subjects.flatMap((s) => s.rules), texts,
  };
}

// ── A PROCURA ── sem acentos nem maiúsculas; todas as palavras têm de lá estar. Primeiro quem as tem no nome, na sigla ou na citação;
// depois quem só fala delas na explicação.
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\u00a0/g, ' ').replace(/(\d)\.[ªº]/g, '$1');
export function searchLibrary(board, q) {
  const words0 = norm(q).trim().split(/\s+/).filter(Boolean);
  if (!words0.length) return { rules: [], texts: [], total: 0 };
  const has = (s) => { const n = norm(s); return words0.every((x) => n.includes(x)); };
  const near = [], far = [];
  for (const r of board.rules) {
    if (has([r.name, r.tag, r.cite, r.keys].join(' '))) near.push(r);
    else if (has([r.name, r.tag, r.cite, r.keys, r.per, r.how].join(' '))) far.push(r);
  }
  const first = (r) => (norm(r.name).includes(words0[0]) || norm(r.tag) === words0[0] ? 0 : 1);
  const rules = [...near.map((r, i) => [first(r), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]), ...far];
  const texts = board.texts.flatMap((s) => s.items).filter((t) => has(`${t.label} ${t.sub}`));
  return { rules, texts, total: rules.length + texts.length };
}
