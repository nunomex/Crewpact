// CrewPact · A TABELA `user_items` (supabase/user-items.sql): ler e enviar o que se perdia ao trocar de telemóvel. As regras de juntar são
// de data/itemsSync.js; aqui só se fala com a rede. Nunca lança. Sem a tabela, sem rede ou sem sessão → { ok: false }, e a app continua só
// com o telemóvel. Uma leitura falhada NUNCA é "não há nada": quem lê distingue as duas.
import { supabase } from './supabase';
import { soon } from './openSession';

const TABLE = 'user_items';
const PAGE = 1000;        // o máximo que a API devolve de cada vez
const WAIT_MS = 15000;    // uma rede presa não pode prender a sincronização
const NO = { ok: false };

// A sessão tem de ser desta conta: com outra (ou nenhuma), a segurança da tabela devolve uma lista vazia sem erro, e parecia "não há nada".
const mine = async (uid) => { const r = await soon(() => supabase.auth.getSession(), null, WAIT_MS); return !!(uid && r && r.data && r.data.session && r.data.session.user && r.data.session.user.id === uid); };

export async function readUserItems(uid) {
  try {
    if (!(await mine(uid))) return NO;
    const rows = [];
    for (let from = 0; ; from += PAGE) {
      const r = await soon(() => supabase.from(TABLE).select('kind, item_id, data, updated_at, deleted').eq('user_id', uid).order('kind').order('item_id').range(from, from + PAGE - 1), null, WAIT_MS);
      if (!r || r.error || !Array.isArray(r.data)) return NO;
      rows.push(...r.data);
      if (r.data.length < PAGE) return { ok: true, rows };
    }
  } catch { return NO; }
}

// Envia uma lista de `pendingOf`. Devolve o que a conta confirmou. Se uma linha for recusada, as outras seguem uma a uma.
export async function writeUserItems(uid, list) {
  const toRow = (p) => ({ user_id: uid, kind: p.kind, item_id: p.item_id, data: p.data, updated_at: p.updated_at, deleted: p.deleted });
  const put = async (some) => { const r = await soon(() => supabase.from(TABLE).upsert(some.map(toRow), { onConflict: 'user_id,kind,item_id' }), null, WAIT_MS); return !r ? 'net' : r.error ? (r.error.code ? 'refused' : 'net') : 'ok'; };
  try {
    if (!list.length) return { ok: true, sent: [] };
    if (!(await mine(uid))) return { ok: false, sent: [] };
    const all = await put(list);
    if (all === 'ok') return { ok: true, sent: list };
    if (all === 'net' || list.length === 1) return { ok: false, sent: [] };
    const sent = [];
    for (const p of list) { const one = await put([p]); if (one === 'net') break; if (one === 'ok') sent.push(p); }
    return { ok: sent.length === list.length, sent };
  } catch { return { ok: false, sent: [] }; }
}
