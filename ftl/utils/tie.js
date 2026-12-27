// O DESEMPATE DE DOIS SERVIÇOS COM AS MESMAS HORAS (2026-12-27, a ordem na escala; golden ftl-golden "ordem: …", prova
// scripts/provas/ordem-na-escala.js). O calendário não promete ordem nenhuma dentro de um dia e a lei não a tem: quando as horas não chegam
// para ordenar dois serviços, ordena-se pelo que eles SÃO — nunca pela posição em que vêm escritos. Uma chave só, para o motor do dia
// (ftl/index.js), a linha do repouso (data/today.js) e o sítio (data/placeGap.js) desempatarem da mesma maneira. Dois serviços com a mesma
// chave são iguais em tudo o que as contas leem.
export const svcTieKey = (s) => { const x = s || {}; return JSON.stringify([x.kind || 'flight', x.accommodation || false, x.route || '', x.sectors || 0, x.block_off || '', x.block_on || '', x.signOff || '', x.flight_minutes || 0, x.special || null, x.legs || null, x.snap || null, x.splitBreakH || 0, x.splitBreakStart || '']); };
export const cmpTie = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// O MESMO VOO ESCRITO DUAS VEZES: a mesma rota, a mesma apresentação e os mesmos calços de saída; o que pode mudar é a hora do fim (um voo que
// mudou de hora e ficou nas duas versões), as horas do meio ou o horário publicado. Conta uma vez — qual das versões vale, não se sabe (as
// leituras de ftl/index.js, blockEntryRead). Sem rota não se sabe: não são o mesmo.
export const sameFlight = (a, b) => !!(a && b && a.route) && (a.kind || 'flight') === (b.kind || 'flight') && a.route === b.route && a.report_time === b.report_time && (a.block_off || null) === (b.block_off || null);
