// CrewPact · O PERFIL — o que vai para onde na página da aba Perfil: a A "tudo em lista" de design/perfil-7.html com os cartões
// pequenos da 1 de design/perfil-8.html (escolhas do Nuno, 2026-12-23). Módulo PURO (sem React Native), golden em
// scripts/profilecards.test.js (npm run test:profilecards).
//   · o topo diz quem és numa linha (components/HomeCards.js · HomeTop): o nome, a categoria e a companhia, o galão com a cidade, o contrato;
//   · os sítios em grupos de três, cada linha já com a resposta — o quadro de cada página é que a sabe (validades, hotéis, chegada…);
//   · o laranja só com alguma coisa para tratar (um documento a 30 dias, validityStatus; o que está por reclamar), o vermelho só no caducado;
//   · as companhias "em breve" = as que a app ainda não sabe ler (isRosterPending), como na entrada.
import { validityStatus, validityLabel, isNoExpiryType, ruleForType } from './validities';
import { textWidth } from './fontMetrics';
import { shortDate } from './validityBoard';
import { dayNo, dm, wd } from './hotelBoard';
import { isRosterPending } from './rosterCodes';

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);
const isoOf = (d) => { const x = d instanceof Date ? d : new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const dayNum = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 : null; };

// "Tripulante de Cabine" → "Tripulante de cabine"; as siglas e o que está entre parêntesis ficam como estão.
export const tidyLabel = (label) => String(label).split(' ').map((w, i) => (i && /^[A-ZÀ-Ý][a-zà-ÿ-]+$/.test(w) ? w.toLowerCase() : w)).join(' ');

// ── o topo ── `width` = o espaço da frase (uma linha, TXT3.what): se não couber inteira, sai o "desde".
const WHAT_SIZE = 15;
// O nome fica ao lado das Notificações (`nameWidth`, TXT3.cardTitle): inteiro, ou o primeiro e o último, ou só o primeiro — nunca cortado.
const NAME_SIZE = 22, NAME_LS = -0.4;
const fitName = (name, max) => {
  const full = String(name || '').trim().replace(/\s+/g, ' '), p = full.split(' ');
  const ways = p.length > 1 ? [full, `${p[0]} ${p[p.length - 1]}`, p[0]] : [full];
  return !max ? full : ways.find((x) => textWidth(x, NAME_SIZE, 'b', NAME_LS) <= max) || ways[ways.length - 1];
};
export function profileTop({ lang = 'pt', crewType, name, category, categoryLabel, base, baseCity, companyName, startISO, contract, width = null, nameWidth = null } = {}) {
  const l = L(lang);
  const year = /^\d{4}/.test(String(startISO || '')) ? String(startISO).slice(0, 4) : null;
  const role = categoryLabel ? (lang === 'en' ? categoryLabel : tidyLabel(categoryLabel)) : crewType === 'cabin' ? l('Tripulante de cabine', 'Cabin crew') : l('Piloto', 'Pilot');
  const who = [role, companyName ? l(`na ${companyName}`, `at ${companyName}`) : null].filter(Boolean).join(' ');
  const since = companyName && year ? l(`desde ${year}`, `since ${year}`) : null;
  return {
    title: fitName(name, nameWidth) || l('O teu perfil', 'Your profile'),
    pill: null, pill2: null,
    what: since && (!width || textWidth(`${who} ${since}`, WHAT_SIZE, 'm') <= width) ? `${who} ${since}` : who,
    giant: { l1: category || '—', unit: baseCity || base || null },
    // o CÓDIGO do contrato: o nome por extenso ("14 dias de trabalho, 14 de folga") não cabia ao lado do número
    facts: contract ? [{ v: String(contract), l: l('contrato', 'contract'), tone: null }] : [],
  };
}

// ── a validade mais perto de caducar ──
// items = as validades COMO DIZ A LEI (lawfulValidities). Devolve null sem documentos que expiram; senão
// { item: { id, type, label, expiry, days, band } | null, bar: 0..1 | null, dots: [band…], counts }.
export function nearestValidity(items, { isPilot = false, today = new Date(), lang = 'pt' } = {}) {
  const saved = (Array.isArray(items) ? items : []).filter((v) => v && v.type).length;   // todos, com os que não expiram: o número do ecrã das Validades
  const list = (Array.isArray(items) ? items : []).filter((v) => v && v.type && !isNoExpiryType(v.type) && !(v.type === 'lang' && v.level === 6));   // o inglês de nível 6 não expira (FCL.055 c))
  if (!list.length) return null;
  const rows = list.map((v) => ({ v, st: validityStatus(v.expiry, today) }));
  const dated = rows.filter((r) => r.st.days != null).sort((a, b) => a.st.days - b.st.days);
  const undated = rows.filter((r) => r.st.days == null);
  const dots = [...dated.map((r) => r.st.band), ...undated.map(() => 'none')];
  const counts = { total: rows.length, valid: 0, expiring: 0, expired: 0, none: 0 };
  for (const b of dots) counts[b] += 1;
  if (!dated.length) return { item: null, bar: null, dots, counts, saved };
  const n = dated[0];
  // A barra do tempo gasto: só quando a lei dá o prazo (calc 'done') e se sabe de onde conta — a data feita, ou a validade
  // anterior quando a renovação foi nos últimos 3 meses (computeExpiry: from 'prev').
  let bar = null;
  const rule = ruleForType(n.v.type, isPilot, n.v.program || null);
  const start = n.v.expiryFrom === 'prev' ? n.v.prevExpiry : n.v.doneDate;
  if (rule && rule.calc === 'done' && start && n.v.expiry) {
    const a = dayNum(start), b = dayNum(n.v.expiry), t = dayNum(isoOf(today));
    if (a != null && b != null && t != null && b > a) bar = Math.max(0, Math.min(1, (t - a) / (b - a)));
  }
  return {
    item: { id: n.v.id, type: n.v.type, label: validityLabel(n.v.type, isPilot, lang, n.v.program || null), expiry: n.v.expiry, days: n.st.days, band: n.st.band },
    bar, dots, counts, saved,
  };
}

// ── as linhas ──
const YEAR_DAYS = 366;   // como nas Validades: "98 dias" ajuda até um ano; daí para a frente diz mais a data
const headName = (label) => label.split(' · ')[0].replace(/ \(.*\)$/, '');   // "SEP · formação periódica anual" → "SEP"

// O aviso do documento mais perto: laranja a 30 dias, vermelho depois de caducar.
function docHot(nv, l, lang) {
  const it = nv && nv.item;
  if (!it || !['expiring', 'expired'].includes(it.band)) return null;
  const n = Math.abs(it.days), more = nv.counts.expiring + nv.counts.expired - 1, gone = it.band === 'expired', date = shortDate(it.expiry, lang);
  const when = gone ? (n === 1 ? l('caducou ontem', 'expired yesterday') : l(`caducou há ${n} dias`, `expired ${n} days ago`))
    : n === 0 ? l('caduca hoje', 'expires today') : n === 1 ? l('caduca amanhã', 'expires tomorrow') : l(`caduca em ${n} dias`, `expires in ${n} days`);
  return { k: 'validades', tone: gone ? 'stop' : 'alert', title: `${headName(it.label)} · ${when}`,
    sub: [gone ? l(`era válido até ${date}`, `was valid until ${date}`) : l(`até ${date}`, `until ${date}`), more > 0 ? l(`e mais ${more}`, `and ${more} more`) : null].filter(Boolean).join(' · ') };
}

function docRow(nv, hot, l, lang) {
  if (!nv) return { sub: l('guarda as datas, a app avisa antes', 'save the dates, the app warns you'), val: null };
  const docs = nv.saved === 1 ? l('1 documento', '1 document') : l(`${nv.saved} documentos`, `${nv.saved} documents`);
  if (hot) return { sub: docs, val: null };
  if (!nv.item) return { sub: l(`${docs}, falta a data`, `${docs}, date missing`), val: null };
  const d = nv.item.days;
  return { sub: `${headName(nv.item.label)}, ${l('até', 'until')} ${shortDate(nv.item.expiry, lang)}`, val: d <= YEAR_DAYS ? l(`${d} dias`, `${d} days`) : null };
}

function hotelRow(hb, now, l, lang) {
  const n = hb && hb.up && hb.up[0];
  if (!n) {
    const t = (hb && hb.total) || 0;
    return { sub: !t ? l('guarda-o uma vez, a app lembra-se', 'save it once, the app remembers') : t === 1 ? l('1 hotel guardado', '1 hotel saved') : l(`${t} hotéis guardados`, `${t} hotels saved`), val: null };
  }
  const d = dayNo(n.iso) - dayNo(now);
  return { sub: `${n.city || n.st}, ${n.hotel ? `${wd(n.iso, lang)} ${dm(n.iso, lang)}` : l('falta o hotel', 'hotel missing')}`,
    val: n.state === 'now' ? l('agora', 'now') : n.state === 'today' ? l('hoje', 'today') : d === 1 ? l('1 dia', '1 day') : l(`${d} dias`, `${d} days`) };
}

// nv = nearestValidity · hotels = data/hotelBoard.js · arrival = arrivalCard (data/arrivalBoard.js) · report = a linha curta do último mês
// (data/reportBoard.js) · claims = claimCards · changes = a linha das Mudanças da escala (null: o acordo não as paga) · toConfirm = quantas
// definições do trabalho estão assumidas pela app · now = 'AAAA-MM-DD'.
// → { hots: [{ k, tone, title, sub, ym? }], groups: [[{ k, icon, title, sub, val, send?, sign? }]] }
export function profileBoard({ nv = null, hotels = null, arrival = null, report = null, claims = [], changes = null, toConfirm = 0, now, lang = 'pt' } = {}) {
  const l = L(lang), doc = docHot(nv, l, lang);
  const line = (k, icon, title, x = {}) => ({ k, icon, title, sub: null, val: null, ...x });
  return {
    hots: [...(doc ? [doc] : []), ...(claims || []).filter((c) => !c.done).map((c) => ({ k: 'mudancas', tone: 'alert', title: c.title, sub: c.sub, ym: c.ym }))],
    groups: [
      [line('validades', 'passport', l('Validades', 'Currency'), docRow(nv, !!doc, l, lang)),
        line('hoteis', 'bed', l('Hotéis', 'Hotels'), hotelRow(hotels, now, l, lang)),
        line('familia', 'fam', l('Família', 'Family'), arrival ? { sub: arrival.send ? arrival.title : arrival.title.replace(/^(Envia|You) ?/, (w) => w.toLowerCase()), send: !!arrival.send } : { send: false })],
      [line('relatorios', 'doc', l('Relatórios', 'Reports'), { sub: report || l('ainda sem serviços feitos', 'no duties done yet') }),
        ...(changes ? [line('mudancas', 'sync', l('Mudanças da escala', 'Roster changes'), { sub: changes })] : []),
        line('biblioteca', 'book', l('Biblioteca', 'Library'), { sub: l('a lei e os acordos', 'the law and the agreements') })],
      [line('trabalho', 'rank', l('O teu trabalho', 'Your job'), toConfirm ? { sub: l(`${toConfirm} por confirmar`, `${toConfirm} to confirm`), sign: true } : {}),
        line('conta', 'user', l('A tua conta', 'Your account'))],
    ],
  };
}

// ── as companhias "em breve" ──
export function soonAirlinesText(airlines, currentId, lang = 'pt') {
  const names = (Array.isArray(airlines) ? airlines : []).filter((a) => a && a.id !== currentId && isRosterPending(a)).map((a) => a.name).filter(Boolean);
  if (!names.length) return null;
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} ${lang === 'en' ? 'and' : 'e'} ${names[names.length - 1]}`;
  return lang === 'en' ? `Coming soon: ${list}` : `Em breve: ${list}`;   // o "em breve" à frente: no fim de seis nomes caía sozinho na 2.ª linha
}
