/*
 * TROCAR DE TELEMÓVEL SEM PERDER NADA (data/itemsSync.js) — PURO. Plano em docs/plano-troca-telemovel.md (aprovado pelo Nuno, 2026-12-24).
 *   Parte 1 — o que é um item em cada tipo de dados, e o que NUNCA sai do telemóvel (a doença).
 *   Parte 2 — juntar o telemóvel com a conta: telemóvel novo, primeira vez, mudanças dos dois lados, apagar, desfazer, dados perdidos.
 *   Parte 3 — uma sincronização inteira: sem rede, sem a tabela, com o utilizador a mexer a meio.
 *   Parte 4 — dois telemóveis e uma conta, milhares de passos à sorte: acabam iguais, ganha a mudança mais recente e nada se perde.
 * Executar:  node scripts/itemsync.test.js   (ou: npm run test:itemsync)
 */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));
const cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs');
const origJs = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename.includes('node_modules')) return origJs(m, filename);
  m._compile(babel.transformSync(fs.readFileSync(filename, 'utf8'), { filename, babelrc: false, configFile: false, plugins: [cjsPlugin] }).code, filename);
};
const S = require(path.resolve('data/itemsSync.js'));
let ok = 0, bad = 0;
const str = (v) => JSON.stringify(v);
const eq = (n, a, b) => { if (str(a) === str(b)) ok++; else { bad++; console.log(`✗ ${n}\n    esperado ${str(b)}\n    obtido   ${str(a)}`); } };
const T = (n) => new Date(Date.UTC(2026, 11, 24, 10, 0, 0) + n * 1000).toISOString();
const row = (kind, item_id, data, t, deleted = false) => ({ kind, item_id, data, updated_at: T(t), deleted });

// ── Parte 1 — os itens ──
const LOG = [{ id: 'rl1', dutyDate: '2026-12-20', detectedAt: '2026-12-19T10:00', before: { report: '06:00' }, after: { report: '09:00' } }, { id: 'rl2', dutyDate: '2026-12-21', detectedAt: '2026-12-20T10:00', before: {}, after: {} }];
eq('mudanças: um item por entrada', Object.keys(S.toItems('rosterlog', LOG)), ['rl1', 'rl2']);
eq('casos: a chave de sempre; o que não tem a forma fica de fora', Object.keys(S.toItems('claim', { 'snc|2026-12-20': { sig: 'x', a: 'n' }, lixo: { a: 1 }, 'rdp|2026-12-21': null })), ['snc|2026-12-20']);
eq('hotéis: um por aeroporto', S.toItems('hotel', { OPO: { name: 'Hotel A', phone: null, note: null } }), { OPO: { name: 'Hotel A', phone: null, note: null } });
eq('documentos: um por tipo, sem o id deste telemóvel', S.toItems('validity', [{ id: 'v1', type: 'medical', expiry: '2027-02-03' }]), { medical: { type: 'medical', expiry: '2027-02-03' } });
eq('documentos que podem ser vários: cada um é um item', Object.keys(S.toItems('validity', [{ id: 'v1', type: 'passport' }, { id: 'v2', type: 'passport' }])), ['passport|v1', 'passport|v2']);
eq('eventos: o dia e o tipo; dois iguais no mesmo dia contam-se', Object.keys(S.toItems('ae_event', [{ id: 'a', date: '2026-12-01', type: 'vacDays' }, { id: 'b', date: '2026-12-01', type: 'snc' }, { id: 'c', date: '2026-11', type: 'ddo' }, { id: 'd', date: '2026-11', type: 'ddo' }])),
  ['2026-12-01|vacDays', '2026-12-01|snc', '2026-11|ddo', '2026-11|ddo#2']);
const SICK = [{ id: 's1', date: '2026-12-05', type: 'sickDays' }, { id: 'a', date: '2026-12-01', type: 'vacDays' }];
eq('a doença nunca é um item', Object.keys(S.toItems('ae_event', SICK)), ['2026-12-01|vacDays']);
eq('a doença que viesse da conta não entra', S.mergeKind('ae_event', {}, {}, [row('ae_event', '2026-12-05|sickDays', { date: '2026-12-05', type: 'sickDays' }, 1)], T(9)).set, {});
eq('juntar o que vem da conta não mexe na doença deste telemóvel', S.applyDelta('ae_event', SICK, { set: { '2026-12-02|vacDays': { date: '2026-12-02', type: 'vacDays' } }, del: ['2026-12-01|vacDays'] }),
  [{ id: 's1', date: '2026-12-05', type: 'sickDays' }, { id: 's_2026-12-02|vacDays', date: '2026-12-02', type: 'vacDays' }]);
eq('um item grande de mais não se envia', S.toItems('hotel', { OPO: { name: 'x'.repeat(20000) } }), {});
eq('a assinatura não depende da ordem dos campos (o jsonb muda-a)', S.sigOf({ a: 1, b: { c: 2, d: null } }) === S.sigOf({ b: { d: null, c: 2 }, a: 1, z: undefined }), true);
eq('listas estragadas não rebentam', ['rosterlog', 'claim', 'validity', 'hotel', 'ae_event'].map((k) => Object.keys(S.toItems(k, null)).length + Object.keys(S.toItems(k, [null, 3, 'x'])).length), [0, 0, 0, 0, 0]);
eq('o arquivo guarda as 400 mais recentes', (() => { const big = Array.from({ length: 400 }, (_, i) => ({ id: `m${i}`, dutyDate: '2026-01-01', detectedAt: `2026-02-01T${String(i).padStart(5, '0')}` }));
  const r = S.applyDelta('rosterlog', big, { set: { velho: { id: 'velho', dutyDate: '2026-01-01', detectedAt: '2026-01-01T00:00' }, novo: { id: 'novo', dutyDate: '2026-01-01', detectedAt: '2026-12-01T00:00' } }, del: [] }); return [r.length, r[0].id, r[399].id]; })(), [400, 'm1', 'novo']);
eq('nada novo → a mesma lista (o ecrã não se volta a desenhar)', S.applyDelta('rosterlog', LOG, { set: { rl1: LOG[0] }, del: [] }) === LOG, true);

// ── Parte 2 — juntar ──
const MED = { type: 'medical', expiry: '2027-02-03' }, MED2 = { type: 'medical', expiry: '2028-02-03' };
const g = (items, meta, rows, kind = 'validity') => S.mergeKind(kind, items, meta, rows, T(99));
const sy = (d, t) => ({ s: S.sigOf(d), t: T(t) });
{ const r = g({}, {}, [row('validity', 'medical', MED, 1)]); eq('telemóvel novo: vem tudo da conta', [r.set, r.del, r.meta.medical], [{ medical: MED }, [], sy(MED, 1)]); }
{ const r = g({ medical: MED }, {}, []); eq('primeira vez: o que está no telemóvel segue para a conta', [r.set, r.del, S.pendingOf('validity', { medical: MED }, r.meta, T(99)).map((p) => [p.item_id, p.deleted, p.data])], [{}, [], [['medical', false, MED]]]); }
{ const r = g({ medical: MED }, { medical: sy(MED, 1) }, [row('validity', 'medical', MED2, 5)]); eq('mudou no outro telemóvel: aceita-se', r.set, { medical: MED2 }); }
{ const r = g({ medical: MED2 }, { medical: { ...sy(MED, 1), m: T(8) } }, [row('validity', 'medical', { ...MED, expiry: '2027-09-09' }, 5)]); eq('mudou nos dois: ganha a mais recente (esta)', [r.set, S.pendingOf('validity', { medical: MED2 }, r.meta, T(99)).length], [{}, 1]); }
{ const D = { ...MED, expiry: '2027-09-09' }, r = g({ medical: MED2 }, { medical: { ...sy(MED, 1), m: T(3) } }, [row('validity', 'medical', D, 5)]); eq('mudou nos dois: ganha a mais recente (a outra)', [r.set, S.pendingOf('validity', { medical: D }, r.meta, T(99)).length], [{ medical: D }, 0]); }
{ const r = g({ medical: MED }, { medical: sy(MED, 1) }, [row('validity', 'medical', {}, 5, true)]); eq('apagado no outro telemóvel: sai daqui', [r.set, r.del, r.meta.medical], [{}, ['medical'], { gone: true, t: T(5) }]); }
{ const r = g({}, { medical: { ...sy(MED, 1), x: true, m: T(4) } }, [row('validity', 'medical', MED, 1)]); eq('apagado aqui: não volta, e o apagado segue', [r.set, S.pendingOf('validity', {}, r.meta, T(99)).map((p) => [p.item_id, p.deleted, p.data, p.updated_at])], [{}, [['medical', true, {}, T(4)]]]); }
{ const r = g({}, { medical: sy(MED, 1) }, [row('validity', 'medical', MED, 1)]); eq('desapareceu do telemóvel sem ninguém o apagar: volta', [r.set, S.pendingOf('validity', {}, r.meta, T(99))], [{ medical: MED }, []]); }
{ const r = g({ medical: MED }, { medical: sy(MED, 1) }, []); eq('a conta perdeu a linha: volta a seguir', S.pendingOf('validity', { medical: MED }, r.meta, T(99)).length, 1); }
{ const r = g({ medical: MED }, {}, [row('validity', 'medical', {}, 5, true)]); eq('nunca saiu daqui: apagar noutro lado não o apaga', [r.del, S.pendingOf('validity', { medical: MED }, r.meta, T(99)).length], [[], 1]); }
{ const r = g({ medical: MED2 }, {}, [row('validity', 'medical', MED, 5)]); eq('primeira vez com o documento nos dois: fica o que caduca mais tarde', [r.set, S.pendingOf('validity', { medical: MED2 }, r.meta, T(99)).length], [{}, 1]); }
{ const A = { name: 'Hotel A', phone: '1', note: null }, B = { name: 'Hotel B', phone: null, note: null }, r = g({ OPO: B }, {}, [row('hotel', 'OPO', A, 5)], 'hotel');
  eq('primeira vez com hotéis diferentes no mesmo aeroporto: ficam os dois', [r.set, S.pendingOf('hotel', { OPO: r.set.OPO }, r.meta, T(99)).length], [{ OPO: { ...A, others: [B] } }, 1]);
  const q = g({ OPO: { ...A, name: ' hotel a ' } }, {}, [row('hotel', 'OPO', A, 5)], 'hotel'); eq('o mesmo hotel escrito de outra maneira não se repete', q.set, { OPO: A }); }
eq('uma linha estranha da conta não entra nem se apaga', (() => { const r = g({ OPO: { name: 'A' } }, { OPO: sy({ name: 'A' }, 1) }, [row('hotel', 'OPO', 'lixo', 6), row('hotel', '../x', { name: 'B' }, 6)], 'hotel'); return [r.set, r.del, S.pendingOf('hotel', { OPO: { name: 'A' } }, r.meta, T(99)).length]; })(), [{}, [], 0]);

// acompanhar o que se faz com a app aberta
{ const A = { medical: MED }, B = { medical: MED2 }, m0 = { medical: sy(MED, 1) };
  eq('mudar marca a hora', S.track('validity', A, B, m0, T(7)).medical, { ...sy(MED, 1), m: T(7) });
  const x = S.track('validity', A, {}, m0, T(7)); eq('apagar marca o apagado', x.medical, { ...sy(MED, 1), x: true, m: T(7) });
  eq('desfazer antes de enviar: fica como estava, com a hora de agora', S.pendingOf('validity', A, S.track('validity', {}, A, x, T(8)), T(9)).map((p) => [p.deleted, p.data, p.updated_at]), [[false, MED, T(8)]]);
  const y = S.ackKind(x, S.pendingOf('validity', {}, x, T(9))); eq('apagado confirmado', y.medical, { gone: true, t: T(7) });
  eq('desfazer depois de enviar: volta a seguir', S.pendingOf('validity', A, S.track('validity', {}, A, y, T(10)), T(11)).map((p) => [p.deleted, p.updated_at]), [[false, T(10)]]);
  eq('ao abrir a app nada se marca como apagado', S.track('validity', null, {}, m0, T(7)), m0);
  eq('o que veio da conta não conta como mudança minha', S.track('validity', A, B, { medical: sy(MED2, 5) }, T(7)).medical, sy(MED2, 5));
  eq('o arquivo das mudanças nunca se apaga', S.track('rosterlog', { rl1: LOG[0] }, {}, { rl1: sy(LOG[0], 1) }, T(7)).rl1, sy(LOG[0], 1));
  const m1 = S.track('validity', A, B, m0, T(7)), sent = S.pendingOf('validity', B, m1, T(8)), C = { medical: { ...MED, expiry: '2029-01-01' } }, m2 = S.ackKind(S.track('validity', B, C, m1, T(9)), sent);
  eq('mudou enquanto se enviava: a segunda também segue', S.pendingOf('validity', C, m2, T(10)).map((p) => [p.data.expiry, p.updated_at]), [['2029-01-01', T(9)]]); }
eq('uma memória estragada é como não haver nenhuma', [S.readMeta('{lixo'), S.readMeta(null), S.readMeta('[]'), S.readMeta('{"v":9}')].map((m) => Object.keys(m).length), [0, 0, 0, 0]);
{ const m = { validity: { medical: sy(MED, 1) } }; eq('a memória guarda-se e lê-se igual, sem os dados dentro', [S.readMeta(S.writeMeta(m)), /2027/.test(S.writeMeta(m).replace(T(1), ''))], [m, false]); }

// ── Parte 3 e 4 — uma conta a fingir e telemóveis ──
const Server = () => { const rows = new Map(); return { rows, down: false, lost: false,
  read: async function () { return this.down ? { ok: false } : { ok: true, rows: [...rows.values()].map((r) => JSON.parse(str(r))) }; },
  write: async function (list) { if (this.down) return { ok: false, sent: [] }; for (const r of list) { if (/sick/i.test(str(r))) throw new Error('DOENÇA NA CONTA'); rows.set(`${r.kind}/${r.item_id}`, JSON.parse(str({ kind: r.kind, item_id: r.item_id, data: r.data, updated_at: r.updated_at, deleted: r.deleted }))); } return this.lost ? { ok: false, sent: [] } : { ok: true, sent: list }; } }; };   // `lost`: gravou, mas a resposta perdeu-se
const empty = () => ({ rosterlog: [], claim: {}, validity: [], hotel: {}, ae_event: [] });
const Phone = (srv, clock) => { const p = { st: empty(), meta: {}, prev: null, during: null,
  items: () => Object.fromEntries(S.KINDS.map((k) => [k, S.toItems(k, p.st[k])])),
  settle: () => { const it = p.items(); for (const k of S.KINDS) p.meta = { ...p.meta, [k]: S.track(k, p.prev && p.prev[k], it[k], p.meta[k] || {}, clock()) }; p.prev = it; return it; },
  set: (k, v) => { p.st = { ...p.st, [k]: v }; p.settle(); },
  sync: () => S.syncOnce({ read: async () => { const r = await srv.read(); if (p.during) { const f = p.during; p.during = null; f(); } return r; }, write: (l) => srv.write(l), now: clock, alive: () => true,
    local: () => ({ items: p.settle(), meta: p.meta }), commit: ({ meta, deltas }) => { p.meta = meta(p.meta); for (const k in deltas || {}) p.st = { ...p.st, [k]: S.applyDelta(k, p.st[k], deltas[k]) }; p.settle(); } }),
  restart: () => { p.meta = S.readMeta(S.writeMeta(p.meta)); p.prev = null; p.settle(); } }; return p; };

(async () => {
  let n = 0; const clock = () => T(++n);
  { const srv = Server(), a = Phone(srv, clock), b = Phone(srv, clock); a.settle(); b.settle();
    a.set('rosterlog', LOG); a.set('claim', { 'snc|2026-12-20': { sig: 'x', a: 'n', b: 'n' } }); a.set('validity', [{ id: 'v1', ...MED }]); a.set('hotel', { OPO: { name: 'Hotel A', phone: null, note: 'quarto alto' } }); a.set('ae_event', SICK);
    srv.down = true; eq('sem rede (ou sem a tabela): nada muda e nada se perde', [await a.sync(), a.st.rosterlog.length, S.pendingAll(a.items(), a.meta, clock()).length], ['offline', 2, 6]);
    srv.down = false; eq('com rede: segue tudo menos a doença', [await a.sync(), srv.rows.size, S.pendingAll(a.items(), a.meta, clock()).length], ['ok', 6, 0]);
    await b.sync(); eq('o telemóvel novo fica igual, sem os dias de doença', [str(b.items()) === str(a.items()), b.st.ae_event.map((e) => e.type), b.st.hotel.OPO.note], [true, ['vacDays'], 'quarto alto']);
    eq('os dias de doença continuam no telemóvel antigo', a.st.ae_event.filter((e) => e.type === 'sickDays').length, 1);
    b.set('ae_event', [...b.st.ae_event, { id: 'cal', date: '2026-12-01', type: 'snc' }]); a.set('ae_event', [...a.st.ae_event, { id: 'outro', date: '2026-12-01', type: 'snc' }]); await a.sync(); await b.sync(); await a.sync();
    eq('o mesmo dia registado nos dois telemóveis conta uma vez', [a, b].map((p) => p.st.ae_event.filter((e) => e.type === 'snc').length), [1, 1]);
    const c = Phone(srv, clock); c.set('ae_event', []); c.settle(); c.set('ae_event', [{ id: 'novo', date: '2026-12-01', type: 'vacDays' }]); await c.sync(); eq('as férias lidas do calendário antes de a conta responder não se repetem', c.st.ae_event.filter((e) => e.type === 'vacDays').length, 1);
    b.st = { ...b.st, validity: [] }; b.restart(); await b.sync(); await a.sync(); eq('um ficheiro local que se perdeu volta da conta, e não apaga os outros', [a, b].map((p) => p.st.validity.length), [1, 1]);
    a.during = () => a.set('hotel', { ...a.st.hotel, FNC: { name: 'Hotel F' } }); b.set('validity', [{ id: b.st.validity[0].id, ...MED2 }]); await b.sync(); await a.sync(); eq('mexer a meio da sincronização não perde nada', [Object.keys(a.st.hotel), a.st.validity[0].expiry], [['OPO', 'FNC'], MED2.expiry]);
    let live = true; const r = await S.syncOnce({ read: async () => { live = false; return srv.read(); }, write: async () => { throw new Error('não devia escrever'); }, now: clock, alive: () => live, local: () => { throw new Error('não devia ler'); }, commit: () => { throw new Error('não devia gravar'); } });
    eq('se a pessoa saiu da conta a meio, pára sem tocar em nada', r, 'stop'); }

  // Parte 4 — à sorte. O modelo: por item, fica a última mudança feita (pela hora), venha de que telemóvel vier. Uma exceção: apagar o que esse
  // telemóvel nunca partilhou com a conta só desfaz o que ele próprio tinha feito.
  let seed = 7; const R = (k) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % k; };
  let runs = 0, steps = 0; const fail = { iguais: 0, recente: 0, arquivo: 0, doenca: 0, hoteis: 0 }; const t0 = Date.now();
  while (runs < 250 && Date.now() - t0 < 25000) { runs++;
    const srv = Server(), P = [Phone(srv, clock), Phone(srv, clock), Phone(srv, clock)], ops = new Map(), logs = new Set(), sick = [0, 0, 0]; P.forEach((p) => p.settle());
    const did = (w, k, d, known = true) => { let l = ops.get(k) || []; if (d || known) l.push([w, d]); else l = l.filter((o) => o[0] !== w); ops.set(k, l); if (known === 'talvez') maybe.set(k, l.filter((o) => o[0] !== w)); else if (d || known) maybe.delete(k); else if (maybe.has(k)) maybe.set(k, maybe.get(k).filter((o) => o[0] !== w)); }, maybe = new Map();
    const knows = (p, kind, id) => { const e = (p.meta[kind] || {})[id]; return e && (e.s || e.t) ? true : sentNow.has(`${p.w}${kind}${id}`) ? 'talvez' : false; }, sentNow = new Set(); P.forEach((p, i) => { p.w = i; });
    const TY = ['medical', 'sep', 'crm'], DT = ['2026-12-01', '2026-12-02'];
    for (let i = 0; i < 40; i++) { steps++; const w = R(3), p = P[w], op = R(11);
      if (op <= 1) { const type = TY[R(3)], cur = p.st.validity.find((v) => v.type === type), d = { type, expiry: `20${27 + R(9)}-0${1 + R(9)}-01`, note: String(i) }; p.set('validity', cur ? p.st.validity.map((v) => (v === cur ? { id: v.id, ...d } : v)) : [...p.st.validity, { id: `v${w}${i}`, ...d }]); did(w, `validity/${type}`, d); }
      else if (op === 2) { const cur = p.st.validity[R(3)]; if (cur) { const kn = knows(p, 'validity', cur.type); p.set('validity', p.st.validity.filter((v) => v !== cur)); did(w, `validity/${cur.type}`, null, kn); } }
      else if (op === 3) { const k = `snc|${DT[R(2)]}`, d = { sig: 'x', a: R(2) ? 'n' : 'y', i }; p.set('claim', { ...p.st.claim, [k]: d }); did(w, `claim/${k}`, d); }
      else if (op === 4) { const date = DT[R(2)]; if (!p.st.ae_event.some((e) => e.date === date && e.type === 'vacDays')) { p.set('ae_event', [...p.st.ae_event, { id: `e${w}${i}`, date, type: 'vacDays' }]); did(w, `ae_event/${date}|vacDays`, { date, type: 'vacDays' }); } }
      else if (op === 5) { const e = p.st.ae_event.find((x) => x.type === 'vacDays'); if (e) { const id = `${e.date}|vacDays`, kn = knows(p, 'ae_event', id); p.set('ae_event', p.st.ae_event.filter((x) => x !== e)); did(w, `ae_event/${id}`, null, kn); } else { p.set('ae_event', [...p.st.ae_event, { id: `s${w}${i}`, date: DT[0], type: 'sickDays' }]); sick[w]++; } }
      else if (op === 6) { const id = `rl${w}${i}`; p.set('rosterlog', [...p.st.rosterlog, { id, dutyDate: DT[0], detectedAt: `2026-12-01T10:${String(i).padStart(2, '0')}` }]); logs.add(id); }
      else if (op === 7) { const cur = p.st.hotel.OPO; p.set('hotel', { ...p.st.hotel, OPO: cur ? { ...cur, note: String(i) } : { name: `Hotel ${w}`, note: null } }); }
      else if (op === 8) p.restart();
      else if (op === 9) { srv.down = !R(3); srv.lost = !R(3); if (srv.lost && !srv.down) for (const x of S.pendingAll(p.items(), p.meta, T(n))) sentNow.add(`${w}${x.kind}${x.item_id}`); await p.sync(); srv.down = srv.lost = false; }
      else await p.sync(); }
    for (let k = 0; k < 3; k++) for (const p of P) await p.sync();
    const I = P.map((p) => p.items()), norm = (it) => S.sigOf(it);
    if (norm(I[0]) !== norm(I[1]) || norm(I[1]) !== norm(I[2])) fail.iguais++;
    for (const [k, l] of ops) { const d = l.length ? l[l.length - 1][1] : null, j = k.indexOf('/'), got = I[0][k.slice(0, j)][k.slice(j + 1)]; const alt = maybe.get(k) || [], same = (o) => got !== undefined && S.sigOf(got) === S.sigOf(o[1]);
      // a resposta perdeu-se e apagou-se antes de saber: se outro telemóvel tinha o mesmo, o dele fica (guardar em vez de apagar)
      if (d ? S.sigOf(got || 0) !== S.sigOf(d) : got !== undefined && !(alt.length && same(alt[alt.length - 1]))) { fail.recente++; break; } }
    if (P.some((p) => p.st.rosterlog.length !== logs.size)) fail.arquivo++;
    if (P.some((p, w) => p.st.ae_event.filter((e) => e.type === 'sickDays').length !== sick[w])) fail.doenca++;
    if (S.pendingAll(I[0], P[0].meta, clock()).length) fail.hoteis++; }
  eq('à sorte: três telemóveis acabam iguais · ganha a mudança mais recente · o arquivo fica inteiro · a doença não sai · nada fica por enviar', fail, { iguais: 0, recente: 0, arquivo: 0, doenca: 0, hoteis: 0 });
  eq('à sorte: correu', runs >= 100, true);
  console.log(`\nTrocar de telemóvel: ${ok} certos, ${bad} errados (${runs} histórias, ${steps} passos)`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('✗', e); process.exit(1); });
