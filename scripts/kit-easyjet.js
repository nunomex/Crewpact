/*
 * KIT DE TESTE — easyJet, piloto, base Lisboa (serviços INVENTADOS, nunca dados reais). Gera dois calendários em docs/kit-teste/:
 *   easyjet-1-escala.ics        a escala do guião
 *   easyjet-2-faltam-horas.ics  três dias a que faltam horas — à parte, porque tornam incertos os limites dos 14 dias à volta
 * Guião: docs/verificacao-iphone.md. As datas contam a partir do dia do teste ("hoje" = D), por isso o kit gera-se no próprio dia.
 * Executar:  node scripts/kit-easyjet.js              (hoje)
 *            node scripts/kit-easyjet.js 2026-12-28   (outro dia)
 *
 * As horas são as de Lisboa e escrevem-se em UTC (Z): só serve no inverno, quando Lisboa = UTC (como o kit do longo curso).
 * Os números de voo (EZY99xx) são inventados: o voo ao vivo não os encontra, de propósito.
 */
const fs = require('fs');
const path = require('path');

// d = dias a contar de hoje; from/to = horas; toD = o dia do fim, quando não é o mesmo; sem horas = dia inteiro · k = o ficheiro (1 se não disser)
const EVENTS = [
  // uma estadia em Madrid já feita, com um código SEM horas no meio (2026-12-24): as pernoitas do piloto ficam em duas pontas ("1 a 3";
  // Art. 39.º) e veem-se nos Números, que só andam até ao mês de hoje; o código, sem as duas horas, conta no máximo o dia inteiro
  { d: -6, title: 'EZY9921 LIS-MAD', from: '15:00', to: '16:20', notes: 'RP 14:00' },
  { d: -5, title: 'XGND', notes: 'RP 10:00' },
  { d: -3, title: 'EZY9922 MAD-LIS', from: '10:00', to: '11:20', notes: 'RP 09:00' },
  // dois dias já feitos (as horas de 7 dias, o repouso até amanhã)
  { d: -2, title: 'EZY9901 LIS-FNC', from: '06:40', to: '08:20', notes: 'RP 05:40' },
  { d: -2, title: 'EZY9902 FNC-LIS', from: '09:00', to: '10:35' },
  { d: -1, title: 'EZY9903 LIS-MAD', from: '10:00', to: '11:20', notes: 'RP 09:00' },
  { d: -1, title: 'EZY9904 MAD-LIS', from: '12:05', to: '13:25' },
  // amanhã: quatro setores (a véspera, o dia de voo; mudar o último voo dá a alteração e o SNC)
  { d: 1, title: 'EZY9905 LIS-OPO', from: '06:45', to: '07:45', notes: 'RP 05:45' },
  { d: 1, title: 'EZY9906 OPO-LIS', from: '08:25', to: '09:25' },
  { d: 1, title: 'EZY9907 LIS-FNC', from: '10:05', to: '11:50' },
  { d: 1, title: 'EZY9908 FNC-LIS', from: '12:30', to: '14:10' },
  // o código que a app não conhece, e um evento pessoal que tem de ficar de fora
  { d: 2, title: 'SBYX', from: '06:00', to: '14:00' },
  { d: 2, title: 'Dentista', from: '10:00', to: '11:00' },
  // o buraco de sítio: acaba no Porto e o seguinte parte de Lisboa, sem viagem pelo meio
  { d: 3, title: 'EZY9909 LIS-OPO', from: '08:00', to: '09:00', notes: 'RP 07:00' },
  { d: 4, title: 'EZY9911 LIS-FNC', from: '11:40', to: '13:20', notes: 'RP 10:40' },
  { d: 4, title: 'EZY9912 FNC-LIS', from: '14:00', to: '15:35' },
  // escritório com horas (para a releitura que as perde)
  { d: 5, title: 'OFC8 LIS', from: '09:00', to: '17:00', notes: 'RP 09:00' },
  // assistência em casa e voo no mesmo dia
  { d: 7, title: 'HSBY', from: '05:00', to: '09:00' },
  { d: 7, title: 'EZY9913 LIS-FNC', from: '14:00', to: '15:40', notes: 'RP 13:00' },
  { d: 7, title: 'EZY9914 FNC-LIS', from: '16:20', to: '17:55' },
  // escritório sem hora de fim
  { k: 2, d: 9, title: 'OFC4 LIS', notes: 'RP 09:00' },
  // formação de três dias num só evento: o 1.º sem fim, o 2.º sem horas, o 3.º sem início
  { k: 2, d: 11, title: 'SEP TRAINING LIS', from: '09:00', to: '17:00', toD: 13 },
  // repouso curto na base: acaba às 20:40, começa às 07:00 (10 h 20; com menos de 10 h a app lê os dois como um só serviço)
  { d: 15, title: 'EZY9915 LIS-LGW', from: '14:00', to: '16:40', notes: 'RP 13:00' },
  { d: 15, title: 'EZY9916 LGW-LIS', from: '17:25', to: '20:10' },
  { d: 16, title: 'EZY9917 LIS-FNC', from: '08:00', to: '09:40', notes: 'RP 07:00' },
  { d: 16, title: 'EZY9918 FNC-LIS', from: '10:20', to: '11:55' },
  // férias e doença (dias inteiros)
  { d: 18, title: 'LVE', toD: 20 },
  { d: 22, title: 'SICK', toD: 23 },
  // assistência no aeroporto e um voo a seguir: é um só PSV desde as 05:00 (ORO.FTL.225(d)), e passa o máximo
  { d: 26, title: 'ADTY LIS', from: '05:00', to: '09:00', notes: 'RP 05:00' },
  { d: 26, title: 'EZY9919 LIS-LGW', from: '10:00', to: '12:40', notes: 'RP 09:00' },
  { d: 26, title: 'EZY9920 LGW-LIS', from: '16:50', to: '19:30' },
];

const pad = (n) => String(n).padStart(2, '0');
const dayISO = (base, d) => { const x = new Date(`${base}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
// Lisboa = UTC só no inverno: recusa datas de horário de verão (fim de março a fim de outubro).
const winter = (iso) => { const m = +iso.slice(5, 7), d = +iso.slice(8, 10); return m <= 2 || m >= 11 || (m === 3 && d < 25) || (m === 10 && d > 25); };
const todayISO = () => { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; };

// Os eventos com as datas verdadeiras (o .ics e a conferência usam os mesmos).
function kitEvents(base, k = null) {
  return EVENTS.map((e, i) => ({ ...e, k: e.k || 1, id: i, date: dayISO(base, e.d), endDate: dayISO(base, e.toD != null ? e.toD : e.d) })).filter((e) => k == null || e.k === k);
}

function kitIcs(base, k) {
  const z = (iso, hm) => `${iso.replace(/-/g, '')}T${hm.replace(':', '')}00Z`;
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CrewPact//kit de teste easyJet//PT', 'CALSCALE:GREGORIAN'];
  for (const e of kitEvents(base, k)) {
    if (!winter(e.date) || !winter(e.endDate)) throw new Error(`${e.date}: o kit só escreve datas de inverno (Lisboa = UTC)`);
    out.push('BEGIN:VEVENT', `UID:kit-easyjet-${base}-${e.id}@crewpact-teste`, `DTSTAMP:${base.replace(/-/g, '')}T000000Z`,
      ...(e.from
        ? [`DTSTART:${z(e.date, e.from)}`, `DTEND:${z(e.endDate, e.to)}`]
        : [`DTSTART;VALUE=DATE:${e.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${dayISO(e.endDate, 1).replace(/-/g, '')}`]),
      `SUMMARY:${e.title}`, `DESCRIPTION:${e.notes ? `${e.notes} · ` : ''}Teste CrewPact (inventado)`, 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n') + '\r\n';
}

module.exports = { EVENTS, kitEvents, kitIcs };

if (require.main === module) {
  const base = process.argv[2] || todayISO();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(base)) throw new Error('data: AAAA-MM-DD');
  const dir = path.resolve('docs', 'kit-teste');
  fs.mkdirSync(dir, { recursive: true });
  for (const [k, name] of [[1, 'easyjet-1-escala.ics'], [2, 'easyjet-2-faltam-horas.ics']]) {
    fs.writeFileSync(path.join(dir, name), kitIcs(base, k), 'utf8');
    console.log(`✓ ${kitEvents(base, k).length} eventos, hoje = ${base} → docs/kit-teste/${name}`);
  }
}
