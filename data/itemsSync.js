// CrewPact · TROCAR DE TELEMÓVEL SEM PERDER NADA (plano aprovado pelo Nuno a 2026-12-24: docs/plano-troca-telemovel.md). Módulo PURO,
// golden em scripts/itemsync.test.js (npm run test:itemsync). Quem fala com o Supabase é data/userItems.js; quem liga à app é hooks/useItemSync.js.
//
// Vão para a conta: as mudanças da escala, os casos, as validades, os hotéis e os eventos do mês. A DOENÇA NUNCA SAI DO TELEMÓVEL (dado de
// saúde, RGPD art. 9.º; decisão do Nuno): filtra-se aqui, num só sítio, à ida e à volta, e a tabela também a recusa (supabase/user-items.sql).
//
// Como funciona: cada coisa é um ITEM com uma chave. O telemóvel lembra-se, por item, da ASSINATURA do que a conta confirmou por último
// (`meta`). O que hoje tem outra assinatura está por enviar; o que na conta tem outra hora mudou noutro telemóvel. Nenhum ecrã muda a forma
// de gravar. Regras:
//   • mudou só num lado → esse lado vale; mudou nos dois → a mudança mais recente;
//   • só se apaga na conta o que alguém apagou com a app aberta. O que desapareceu do telemóvel sozinho (ficheiro estragado) volta da conta;
//   • apagar só vale para o que esse telemóvel já tinha em comum com a conta: apagar aqui o que nunca se enviou não apaga o igual de outro telemóvel;
//   • o que nunca saiu deste telemóvel não se perde na primeira junção: hotéis diferentes no mesmo aeroporto ficam os dois;
//   • o arquivo das mudanças só cresce (é a prova de um SNC ou de um RDP): nunca se apaga daqui.
import { MANY } from './validityBoard';

export const KINDS = ['rosterlog', 'claim', 'validity', 'hotel', 'ae_event'];
const APPEND = new Set(['rosterlog']);
const HEALTH = new Set(['sickDays']);
export const LOG_MAX = 400;       // o mesmo limite do arquivo no telemóvel (App.js · addRosterLog)
const MAX_CHARS = 16000;          // a tabela recusa acima de 64 KB

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const ms = (t) => { const n = Date.parse(t || ''); return Number.isNaN(n) ? 0 : n; };

// ── A assinatura: não depende da ordem dos campos, que o jsonb do Postgres muda ──
const stable = (v) => {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (isObj(v)) return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  return JSON.stringify(v === undefined ? null : v);
};
export function sigOf(data) {   // cyrb53: 53 bits chegam para dizer "igual ou diferente", e a memória não leva os dados dentro
  const s = stable(data);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

// ── O que é um item ──
const base = (id) => String(id).replace(/#\d+$/, '');
const FITS = {
  rosterlog: (id, d) => /^[\w-]{1,60}$/.test(id) && d.id === id && !!d.dutyDate && !!d.detectedAt,
  claim: (id) => /^(snc|rdp)\|\d{4}-\d{2}-\d{2}$/.test(id),
  validity: (id, d) => /^\w{2,24}$/.test(d.type || '') && (base(id) === d.type || (MANY.has(d.type) && String(id).startsWith(`${d.type}|`))),
  hotel: (id, d) => /^[A-Z0-9]{3,4}$/.test(id) && typeof d.name === 'string' && !!d.name,
  ae_event: (id, d) => /^\d{4}-\d{2}(-\d{2})?$/.test(d.date || '') && /^\w{2,24}$/.test(d.type || '') && !HEALTH.has(d.type) && base(id) === `${d.date}|${d.type}`,
};
const fits = (kind, id, data) => isObj(data) && String(id).length <= 80 && FITS[kind](id, data) && JSON.stringify(data).length <= MAX_CHARS;

// A chave de cada elemento de uma lista (null = não é um item). O id local não serve de chave: o mesmo documento, ou o mesmo dia de férias,
// escrito em dois telemóveis tem de ser um só. Os que podem ser vários (passaporte…) levam o id; repetidos contam-se (#2, #3).
const keysOf = (kind, list) => {
  const n = {}, nth = (k) => { n[k] = (n[k] || 0) + 1; return n[k] > 1 ? `${k}#${n[k]}` : k; };
  return (Array.isArray(list) ? list : []).map((e) => {
    if (!isObj(e)) return null;
    if (kind === 'rosterlog') return e.id ? String(e.id) : null;
    if (!e.type) return null;
    if (kind === 'validity') return MANY.has(e.type) ? `${e.type}|${e.id}` : nth(e.type);
    return e.date && !HEALTH.has(e.type) ? nth(`${e.date}|${e.type}`) : null;
  });
};
const bare = ({ id, ...d }) => d;   // eslint-disable-line no-unused-vars
const isMap = (kind) => kind === 'claim' || kind === 'hotel';

export function toItems(kind, state) {
  const out = {};
  if (isMap(kind)) { if (isObj(state)) for (const id of Object.keys(state)) if (fits(kind, id, state[id])) out[id] = state[id]; return out; }
  const keys = keysOf(kind, state);
  keys.forEach((id, i) => { if (id == null) return; const d = kind === 'rosterlog' ? state[i] : bare(state[i]); if (fits(kind, id, d)) out[id] = d; });
  return out;
}

// Pôr no telemóvel o que veio da conta. Devolve a mesma referência quando nada muda, para o ecrã não se voltar a desenhar.
export function applyDelta(kind, state, { set = {}, del = [] } = {}) {
  const gone = new Set(del);
  if (isMap(kind)) {
    const cur = isObj(state) ? state : {};
    if (!del.some((id) => id in cur) && !Object.keys(set).some((id) => sigOf(cur[id]) !== sigOf(set[id]))) return state;
    const next = { ...cur, ...set };
    for (const id of del) delete next[id];
    return next;
  }
  const list = Array.isArray(state) ? state : [], keys = keysOf(kind, list), left = { ...set }, next = [];
  let changed = false;
  list.forEach((e, i) => {
    const k = keys[i];
    if (k != null && gone.has(k)) { changed = true; return; }
    if (k != null && k in left) { const d = kind === 'rosterlog' ? left[k] : { id: e.id, ...left[k] }; delete left[k]; if (sigOf(d) !== sigOf(e)) { changed = true; next.push(d); return; } }
    next.push(e);
  });
  for (const k of Object.keys(left)) { changed = true; next.push(kind === 'rosterlog' ? left[k] : { id: kind === 'validity' && MANY.has(left[k].type) ? k.slice(left[k].type.length + 1) : `s_${k}`, ...left[k] }); }
  if (!changed) return state;
  if (kind !== 'rosterlog') return next;
  const kept = next.map((e, i) => [e, i]).sort((x, y) => (x[0].detectedAt === y[0].detectedAt ? x[1] - y[1] : x[0].detectedAt < y[0].detectedAt ? -1 : 1)).map((x) => x[0]).slice(-LOG_MAX);
  return kept.length === list.length && kept.every((e, i) => e === list[i]) ? state : kept;
}

// ── A memória: por item { s: assinatura confirmada, t: hora da conta, m: hora da minha mudança por enviar, x: apagado por mim,
// o: a hora com que pode ter seguido antes de o apagar, gone: apagado dos dois lados } ──
export function readMeta(raw) {
  try { const o = JSON.parse(raw); if (!isObj(o) || o.v !== 1 || !isObj(o.k)) return {}; return Object.fromEntries(KINDS.filter((k) => isObj(o.k[k])).map((k) => [k, o.k[k]])); } catch { return {}; }
}
export const writeMeta = (meta) => JSON.stringify({ v: 1, k: meta || {} });

// O que a pessoa fez entre dois momentos com a app aberta. `prev` = null ao abrir: aí nada conta como apagado.
export function track(kind, prev, items, meta, now) {
  if (!prev) return meta;
  const m = { ...meta }; let changed = false;
  const put = (id, e) => { m[id] = e; changed = true; };
  for (const id of Object.keys(items)) {
    const s = sigOf(items[id]), e = m[id];
    if (id in prev && sigOf(prev[id]) === s) continue;
    if (e && e.s === s && !e.m && !e.x) continue;   // veio da conta. (Desfazer é uma mudança: segue com a hora nova, senão a de outro telemóvel, mais antiga, ganhava.)
    put(id, { ...(e && e.s && e.s !== s ? { s: e.s } : {}), ...(e && e.t ? { t: e.t } : {}), m: now });
  }
  if (!APPEND.has(kind)) for (const id of Object.keys(prev)) {
    if (id in items || (m[id] && m[id].gone)) continue;
    const { gone, ...e } = m[id] || {};   // eslint-disable-line no-unused-vars
    put(id, { ...e, x: true, m: now, ...(!e.s && !e.t && e.m ? { o: e.m } : {}) });
  }
  return changed ? m : meta;
}

// ── Juntar com o que a conta tem ──
const hotelsOf = (h) => [{ name: h.name, phone: h.phone || null, note: h.note || null }, ...(Array.isArray(h.others) ? h.others : [])];
const unionHotels = (a, b) => {   // `a` fica como o atual; de `b` juntam-se os que `a` não tem
  const n = (h) => String((h && h.name) || '').trim().toLowerCase(), have = new Set(hotelsOf(a).map(n)), more = hotelsOf(b).filter((h) => n(h) && !have.has(n(h)));
  return more.length ? { ...a, others: [...(a.others || []), ...more] } : a;
};
export function mergeKind(kind, items, meta, rows, now) {
  const m = { ...meta }, set = {}, del = [], seen = new Set();
  for (const r of rows || []) {
    const id = r && r.item_id;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const gone = !!r.deleted, t = r.updated_at;
    if (!gone && !fits(kind, id, r.data)) continue;
    const e = m[id], has = id in items, mine = has ? sigOf(items[id]) : null, theirs = gone ? null : sigOf(r.data);
    const same = !!(e && e.t && ms(e.t) === ms(t));
    const accept = () => { if (gone) { m[id] = { gone: true, t }; if (has) del.push(id); } else { m[id] = { s: theirs, t }; if (mine !== theirs) set[id] = r.data; } };
    if (has ? !!(e && e.s === mine) : !(e && e.x)) { if (!(same && (has || e.gone))) accept(); continue; }   // nada meu por enviar
    if (!has && !e.s && !e.t && ms(e.o) !== ms(t)) { accept(); continue; }   // apaguei o meu, que nunca se enviou: o que a conta tem é de outro telemóvel
    const newer = !!e && ms(e.m) > ms(t);
    if (has ? mine === theirs : gone) { m[id] = newer ? { t, m: e.m, ...(gone ? { x: true } : {}) } : gone ? { gone: true, t } : { s: theirs, t }; continue; }   // os dois fizeram o mesmo
    if (same) continue;                                                                                      // só mudou aqui: segue já a seguir
    if (has && !(e && (e.s || e.t))) {                                                                            // nunca tinha estado de acordo com a conta
      if (!gone && kind === 'hotel') {
        const u = newer ? unionHotels(items[id], r.data) : unionHotels(r.data, items[id]), s = sigOf(u);
        if (s !== mine) set[id] = u;
        m[id] = s === theirs ? { s: theirs, t } : { s: theirs, t, m: now };
        continue;
      }
      if (!(e && e.m)) { if (gone || (kind === 'validity' && (items[id].expiry || '') > (r.data.expiry || ''))) m[id] = { ...e, t }; else accept(); continue; }
    }
    if (newer) m[id] = { ...e, t }; else accept();                                                           // mudou nos dois: a mais recente
  }
  for (const id of Object.keys(m)) {   // o que a conta já não tem
    if (seen.has(id)) continue;
    if (id in items) { if (m[id].t || m[id].s) m[id] = { m: m[id].m || now }; } else delete m[id];
  }
  return { set, del, meta: m };
}

// ── O que falta enviar, e a confirmação ──
export function pendingOf(kind, items, meta, now) {
  const out = [];
  for (const id of Object.keys(items)) { const e = meta[id], s = sigOf(items[id]); if (!(e && e.s === s)) out.push({ kind, item_id: id, data: items[id], updated_at: (e && e.m) || now, deleted: false, sig: s, m: (e && e.m) || null }); }
  for (const id of Object.keys(meta)) if (meta[id].x && !(id in items)) out.push({ kind, item_id: id, data: {}, updated_at: meta[id].m || now, deleted: true, sig: null, m: meta[id].m || null });
  return out;
}
export const pendingAll = (items, meta, now) => KINDS.flatMap((k) => pendingOf(k, items[k] || {}, (meta || {})[k] || {}, now));
export function ackKind(meta, sent) {
  const m = { ...meta };
  for (const p of sent) {
    const e = m[p.item_id] || {}, later = e.m && e.m !== p.m;   // mudou outra vez enquanto se enviava
    if (p.deleted) m[p.item_id] = e.x ? { gone: true, t: p.updated_at } : { t: p.updated_at, ...(e.m ? { m: e.m } : {}) };
    else m[p.item_id] = { s: p.sig, t: p.updated_at, ...(later ? { m: e.m } : {}), ...(e.x ? { x: true, m: e.m } : {}) };
  }
  return m;
}

// ── Uma sincronização: ler, juntar, enviar. `local()` dá sempre o estado mais novo; `commit` grava a memória e só depois as mudanças ──
const CHUNK = 100;
export async function syncOnce({ read, write, local, commit, alive = () => true, now = () => new Date().toISOString() }) {
  const r = await read();
  if (!alive()) return 'stop';
  if (!r || !r.ok) return 'offline';
  const rows = Object.fromEntries(KINDS.map((k) => [k, []]));
  for (const x of r.rows || []) if (x && rows[x.kind]) rows[x.kind].push(x);
  const { items, meta } = local(), next = {}, deltas = {}, after = {}, at = now();
  for (const k of KINDS) {
    const g = mergeKind(k, items[k] || {}, (meta || {})[k] || {}, rows[k], at);
    next[k] = g.meta;
    if (g.del.length || Object.keys(g.set).length) deltas[k] = { set: g.set, del: g.del };
    after[k] = { ...items[k], ...g.set };
    for (const id of g.del) delete after[k][id];
  }
  commit({ meta: () => next, deltas });
  const out = pendingAll(after, next, at);
  let all = true;
  for (let i = 0; i < out.length; i += CHUNK) {
    const w = await write(out.slice(i, i + CHUNK));
    if (!alive()) return 'stop';
    const sent = (w && w.sent) || [];
    if (sent.length) commit({ meta: (cur) => { const m = { ...cur }; for (const k of KINDS) { const mine = sent.filter((p) => p.kind === k); if (mine.length) m[k] = ackKind(m[k] || {}, mine); } return m; } });
    if (!w || !w.ok) { all = false; if (!sent.length) break; }
  }
  return all ? 'ok' : 'partial';
}
