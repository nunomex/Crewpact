/*
 * A PORTA DA APP (data/lockDoor.js) e A CONTA POR APAGAR (data/deletionBoard.js) — PURO. As três A de design/bloqueio-3.html,
 * escolhidas pelo Nuno a 2026-12-23.
 *   Parte 1 — o que a resposta do iPhone quer dizer: cancelar não é falhar.
 *   Parte 2 — que capa se vê: bloqueada, a abrir, no multitarefas ou nenhuma.
 *   Parte 3 — as palavras de cada caso, nas duas línguas.
 *   Parte 4 — o monte de cartões: as medidas do esboço, em qualquer altura de ecrã.
 *   Parte 5 — a pergunta "Abrir com o Face ID?", com o nome certo do sensor.
 *   Parte 6 — a conta por apagar: os dias do calendário, a hora no último dia, o prazo terminado.
 *   Parte 7 — o que se tranca no código: nada da app montado com a porta fechada; o Face ID pede-se num só sítio.
 *   Parte 8 — abrir com o que está no telemóvel: sem rede, ou com uma rede que não responde, a app abre na mesma (data/openSession.js); e sair
 *             é sair, com ou sem rede (data/supabase.js, com o telemóvel em memória).
 * Executar:  node scripts/lock.test.js   (ou: npm run test:lock)
 */
process.env.TZ = 'Europe/Lisbon';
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
const { verdict, doorOf, hides, mustLock, LOCK_AFTER_MS, lockWords, sensorOf, offerWords, pile, PILE, OPEN } = require(path.resolve('data/lockDoor.js'));
const { deletionBoard } = require(path.resolve('data/deletionBoard.js'));

let ok = 0, fail = 0;
const eq = (label, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { fail++; console.log(`✗ ${label}: ${g} ≠ ${e}`); } };
const no = (error) => verdict({ success: false, error });

// ── Parte 1 — a resposta do iPhone (os nomes são os de expo-local-authentication 58, LocalAuthenticationModule.swift) ──
eq('certo', verdict({ success: true }), 'ok');
for (const e of ['user_cancel', 'app_cancel', 'user_fallback', 'invalid_context']) eq(`${e}: ninguém falhou`, no(e), 'cancel');
eq('a app ainda não estava à frente (−1004): pede-se outra vez quando estiver', no('unknown: -1004, User interaction required.'), 'away');
eq('saiu da app com o pedido aberto: o iPhone cancelou-o, e pede-se outra vez quando voltar', no('system_cancel'), 'away');
eq('não reconheceu', no('authentication_failed'), 'fail');
eq('tentativas a mais', no('lockout'), 'fail');
for (const e of ['passcode_not_set', 'not_enrolled', 'not_available', 'missing_usage_description']) eq(`${e}: não há com que abrir`, no(e), 'none');
eq('outra falha do iPhone não é "não te reconheci"', no('unknown: -10, algo'), 'odd');
eq('sem motivo', verdict({ success: false }), 'odd');
eq('sem resposta', verdict(null), 'odd');

// ── Parte 2 — a capa ──
const D = (x) => doorOf({ user: true, lockOn: true, locked: false, opening: false, hidden: false, ...x });
eq('aberta', D({}), null);
eq('bloqueada', D({ locked: true }), 'locked');
eq('bloqueada e fora da frente: continua a ser o bloqueio (o pedido do Face ID não põe outra capa por cima)', D({ locked: true, hidden: true }), 'locked');
eq('a abrir', D({ opening: true }), 'opening');
eq('a abrir, mas a app sai da frente: tapa', D({ opening: true, hidden: true }), 'cover');
eq('no multitarefas', D({ hidden: true }), 'cover');
eq('no multitarefas, sem o bloqueio ligado', D({ hidden: true, lockOn: false }), 'cover');
eq('sem o bloqueio ligado nunca tranca', D({ locked: true, lockOn: false }), null);
eq('sem conta não há nada para tapar', D({ user: false, locked: true, hidden: true, opening: true }), null);

eq('à frente', hides('active', false), false);
eq('a sair (multitarefas)', hides('inactive', false), true);
eq('uma janela do iPhone que a própria app abriu', hides('inactive', true), false);
eq('fora da app tapa sempre', hides('background', true), true);

eq('cinco minutos', LOCK_AFTER_MS, 300000);
eq('voltou em 5 min certos', mustLock({ lockOn: true, awayAt: 0, now: 300000 }), false);
eq('voltou depois', mustLock({ lockOn: true, awayAt: 0, now: 300001 }), true);
eq('sem o bloqueio ligado', mustLock({ lockOn: false, awayAt: 0, now: 9e9 }), false);
eq('nunca saiu', mustLock({ lockOn: true, awayAt: null, now: 9e9 }), false);
eq('o relógio andou para trás: não se sabe quanto tempo passou, tranca', mustLock({ lockOn: true, awayAt: 1000, now: 0 }), true);

// ── Parte 3 — as palavras ──
const FACE = sensorOf([2], 'ios', 'pt'), TOUCH = sensorOf([1], 'ios', 'pt'), CODE = sensorOf([], 'ios', 'pt');
const W = (x) => lockWords({ lockOn: true, said: null, sensor: FACE, lang: 'pt', ...x });
eq('fechada', W({}), { title: 'Bloqueada', sub: 'Só tu vês a tua escala e o teu salário.', act: 'Abrir', say: 'Abrir com o Face ID', other: { title: 'Outra forma', sub: 'palavra-passe ou código' } });
eq('não reconheceu', [W({ said: 'fail' }).title, W({ said: 'fail' }).sub, W({ said: 'fail' }).act, W({ said: 'fail' }).say], ['Não te reconheci', 'Tenta outra vez ou usa outra forma.', 'Tentar', 'Tentar outra vez com o Face ID']);
eq('outra falha', [W({ said: 'odd' }).title, W({ said: 'odd' }).act], ['Não consegui abrir', 'Tentar']);
eq('o telemóvel já não tem código: o botão leva à outra forma', [W({ said: 'none' }).title, W({ said: 'none' }).sub, W({ said: 'none' }).act, W({ said: 'none' }).say], ['Abre de outra forma', 'O telemóvel já não tem código.', 'Abrir', 'Abrir de outra forma']);
eq('cancelar não muda nada', W({ said: 'cancel' }), W({}));
eq('já desbloqueada, à espera da app: não continua a dizer "Bloqueada"', [W({ slow: true }).title, W({ slow: true }).sub], ['A abrir', 'Só mais um momento.']);
eq('à espera, em inglês', [W({ slow: true, lang: 'en' }).title, W({ slow: true, lang: 'en' }).sub], ['Opening', 'Just a moment.']);
eq('quem não ligou o bloqueio: a capa não diz que está bloqueada, nem que só ele vê', [W({ lockOn: false }).title, W({ lockOn: false }).sub], ['CrewPact', 'A tua escala fica tapada aqui.']);
eq('… em inglês', W({ lockOn: false, lang: 'en' }).sub, 'Your roster stays hidden here.');
eq('sem código no telemóvel, em inglês', [W({ said: 'none', lang: 'en' }).title, W({ said: 'none', lang: 'en' }).sub, W({ said: 'none', lang: 'en' }).say], ['Open another way', 'This phone no longer has a passcode.', 'Open another way']);
eq('Touch ID', W({ sensor: TOUCH }).say, 'Abrir com o Touch ID');
eq('só o código do telemóvel', W({ sensor: CODE }).say, 'Abrir com o código do telemóvel');
eq('em inglês', lockWords({ lockOn: true, said: 'fail', sensor: sensorOf([2], 'ios', 'en'), lang: 'en' }), { title: 'Not recognised', sub: 'Try again or use another way.', act: 'Retry', say: 'Try again with Face ID', other: { title: 'Another way', sub: 'password or code' } });

// ── Parte 4 — o monte ──
eq('as medidas a 844 (as do esboço)', pile(530), [{ top: 193, h: 210, move: -181 }, { top: 229, h: 190, move: 1 }, { top: 265, h: 260, move: 123 }]);
eq('a 667, de baixo para cima na mesma', pile(380).map((c) => c.top), [43, 79, 115]);
eq('num ecrã muito baixo não sobe por cima da folha', pile(281).map((c) => c.top), [12, 48, 84]);
for (const h of [281, 380, 530, 606]) {
  const p = pile(h);
  eq(`a ${h}: abertos, ficam nos sítios dos cartões do Início`, p.map((c) => c.top + c.move), PILE.open);
  eq(`a ${h}: fechados, cada um tapa o de trás`, p[0].top < p[1].top && p[1].top < p[2].top && p[1].top < p[0].top + p[0].h && p[2].top < p[1].top + p[1].h, true);
}
eq('abrir demora menos de um terço de segundo', OPEN.move <= 300 && OPEN.wait + OPEN.fade <= 330, true);
eq('a capa só se esbate quando os cartões já vão a meio', OPEN.wait >= OPEN.move / 2, true);

// ── Parte 5 — o sensor e a pergunta ──
eq('o sensor', [FACE, TOUCH, CODE].map((s) => [s.name, s.icon, s.facial]), [['Face ID', 'faceid', true], ['Touch ID', 'lock', false], [null, 'lock', false]]);
const O = offerWords(FACE, 'pt');
eq('a pergunta', [O.title, O.why, O.rows, O.on, O.later, O.foot], [
  'Abrir com o Face ID?', 'Se alguém pegar no teu telemóvel, não vê a tua escala nem o teu salário.',
  [{ icon: 'faceid', title: 'Pede a tua cara ao abrir', sub: 'e depois de 5 minutos fora da app' }, { icon: 'lock', title: 'Se falhar, há outra forma', sub: 'o código do telemóvel ou um código por e-mail' }],
  'Ligar o Face ID', 'Agora não', 'Mudas isto no Perfil quando quiseres.']);
eq('os minutos são os do bloqueio', O.rows[0].sub.includes(String(LOCK_AFTER_MS / 60000)), true);
eq('Touch ID', [offerWords(TOUCH, 'pt').title, offerWords(TOUCH, 'pt').rows[0].title, offerWords(TOUCH, 'pt').on], ['Abrir com o Touch ID?', 'Pede o teu dedo ao abrir', 'Ligar o Touch ID']);
eq('em inglês', [offerWords(sensorOf([2], 'ios', 'en'), 'en').title, offerWords(sensorOf([2], 'ios', 'en'), 'en').on], ['Open with Face ID?', 'Turn on Face ID']);
eq('falhou ao ligar', [offerWords(FACE, 'pt').failed, offerWords(FACE, 'en').failed], ['Não te reconheci. Tenta outra vez.', 'Not recognised. Try again.']);

// ── Parte 6 — a conta por apagar ──
// Pedida a 23 dez às 15:42 (hora de Lisboa); o servidor marca 7 dias.
const AT = '2026-12-30T15:42:00.000Z';
const A = (now, x = {}) => deletionBoard({ deletionAt: AT, now: new Date(now), lang: 'pt', ...x });
const five = A('2026-12-25T18:00:00');
eq('cinco dias', [five.phase, five.keep, five.top], ['days', true, { what: 'A tua conta apaga-se daqui a', giant: { l1: '5', unit: 'dias' }, facts: [{ v: '30 dez', l: 'quarta' }] }]);
eq('os dois casos', five.cards, [
  { tone: 'alert', glyph: '!', title: 'Se não fizeres nada', sub: 'A 30 de dezembro apaga-se tudo, sem volta atrás.' },
  { tone: 'calm', glyph: '✓', title: 'Se a mantiveres', sub: 'A escala, os registos e as validades ficam como estavam.' },
]);
eq('o que se pode fazer', [five.note, five.act, five.exit], ['Não foste tu a pedir? Mantém a conta e muda a palavra-passe.', 'Manter a minha conta', 'Sair e deixar apagar']);
// Contava-se por blocos de 24 h, para cima: a 25 de manhã dizia 6 dias com a data a 5.
eq('são dias do calendário, a qualquer hora', ['2026-12-25T00:05:00', '2026-12-25T09:00:00', '2026-12-25T23:55:00'].map((n) => A(n).top.giant.l1), ['5', '5', '5']);
eq('no dia em que se pede', A('2026-12-23T15:43:00').top.giant, { l1: '7', unit: 'dias' });
eq('falta um dia', A('2026-12-29T23:00:00').top.giant, { l1: '1', unit: 'dia' });
const today = A('2026-12-30T09:00:00');
eq('no último dia diz-se a hora', [today.phase, today.keep, today.top, today.cards[0].sub], ['today', true, { what: 'Podes manter a conta hoje até às', giant: { l1: '15:42' }, facts: [{ v: '30 dez', l: 'quarta' }] }, 'Depois dessa hora apaga-se tudo, sem volta atrás.']);
const over = A('2026-12-30T15:42:00');
eq('o prazo terminou: só se sai', [over.phase, over.keep, over.act, over.exit, over.note], ['over', false, null, 'Sair', null]);
eq('o prazo terminou, em grande', over.top, { what: 'O prazo para manter a conta acabou a', giant: { l1: '30', unit: 'dez' }, facts: [{ v: '15:42', l: 'quarta' }] });
eq('o prazo terminou: um só cartão', over.cards, [{ tone: 'stop', glyph: '✕', title: 'A conta vai ser apagada', sub: 'Já não é possível voltar atrás.' }]);
eq('o servidor disse que o prazo acabou, mesmo com o relógio do telemóvel atrasado', A('2026-12-28T09:00:00', { expired: true }).phase, 'over');
const odd = deletionBoard({ deletionAt: 'x', now: new Date('2026-12-25T10:00:00'), lang: 'pt' });
eq('uma data que não se lê não fecha a porta: pode-se manter', [odd.phase, odd.keep, odd.top.giant, odd.cards[0].sub], ['unknown', true, { l1: 'em breve' }, 'Apaga-se tudo, sem volta atrás.']);
const en = deletionBoard({ deletionAt: AT, now: new Date('2026-12-25T18:00:00'), lang: 'en' });
eq('em inglês', [en.top, en.cards.map((c) => c.sub), en.act, en.exit], [
  { what: 'Your account will be deleted in', giant: { l1: '5', unit: 'days' }, facts: [{ v: '30 Dec', l: 'Wednesday' }] },
  ['On 30 December everything is deleted, with no way back.', 'Your roster, records and documents stay as they were.'], 'Keep my account', 'Sign out and let it be deleted']);
eq('o prazo terminou, sem data', deletionBoard({ deletionAt: null, now: new Date('2026-12-25T10:00:00'), lang: 'pt', expired: true }).top, { what: 'O prazo para manter a conta', giant: { l1: 'acabou' }, facts: [] });
eq('em inglês, no último dia e depois', ['2026-12-30T09:00:00', '2026-12-31T09:00:00'].map((n) => deletionBoard({ deletionAt: AT, now: new Date(n), lang: 'en' }).top.what), ['You can keep your account today until', 'The deadline to keep your account was']);
eq('a mudança da hora não muda os dias', deletionBoard({ deletionAt: '2027-03-31T10:00:00Z', now: new Date('2027-03-27T23:30:00'), lang: 'pt' }).top.giant.l1, '4');

// ── Parte 7 — o que se tranca no código ──
const src = (f) => fs.readFileSync(f, 'utf8');
const code = (f) => src(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const all = ['App.js', ...['screens', 'components', 'hooks', 'data'].flatMap((d) => fs.readdirSync(d).filter((x) => x.endsWith('.js')).map((x) => `${d}/${x}`))];
eq('o Face ID pede-se num só sítio (é ele que avisa que a janela é nossa)', all.filter((f) => /authenticateAsync/.test(code(f))), ['data/biometrics.js']);
const app = code('App.js');
eq('com a porta fechada nada da app se monta', /if \(lockEnabled && locked\) return <View/.test(app), true);
eq('a Simulação não fica por cima da porta', /<SimulationFlow visible=\{simulateOpen && !shut\}/.test(app), true);
eq('a pergunta do Face ID não aparece com a porta fechada', /const askLock = [^;]*!shut/.test(app), true);
eq('a porta desenha-se por último, por cima de tudo', app.lastIndexOf('<LockScreen') > Math.max(app.lastIndexOf('<Toast'), app.lastIndexOf('<OfflineBanner'), app.lastIndexOf('<SimulationFlow'), app.lastIndexOf('</NavigationContainer>')), true);
// A ordem no código não chega: quem tem zIndex passa à frente de quem não tem (a faixa "sem ligação" e o aviso apareciam por cima da porta).
const z = (f) => Math.max(...[...code(f).matchAll(/zIndex: (\d+)/g)].map((m) => +m[1]), 0);
eq('… mesmo da faixa "sem ligação" e do aviso', z('screens/LockScreen.js') > Math.max(z('components/OfflineBanner.js'), z('components/Toast.js')), true);
eq('no multitarefas tapa também as folhas abertas (um Modal fica por cima de tudo o que não esteja na janela do iPhone)', /mode === 'cover' && Platform\.OS === 'ios'/.test(code('screens/LockScreen.js')) && /<FullWindowOverlay/.test(code('screens/LockScreen.js')), true);
const logout = app.slice(app.indexOf('const logout = () => {'), app.indexOf('endSession();', app.indexOf('const logout = () => {')));
eq('quem sai leva o bloqueio com ele: a conta seguinte não o herda', /setUser\(null\)[\s\S]*setLockEnabled\(false\)/.test(logout), true);
eq('quem liga o bloqueio no Perfil já respondeu à pergunta', /if \(lockEnabled && lockOffered === false\) markOffered\(\);/.test(app), true);
eq('as mudanças por rever de uma conta não passam para a seguinte', /if \(!user\?\.id\) \{[^\n]*setRosterChanges\(NO_CHANGES\)[^\n]*return; \}/.test(app), true);
eq('uma só capa: a do multitarefas é a do bloqueio', (app.match(/lock-closed/g) || []).length, 0);
eq('as autorizações que a app pede também avisam', ['data/calendar.js', 'data/reminders.js'].filter((f) => /ownPrompt\(/.test(code(f))), ['data/calendar.js', 'data/reminders.js']);
eq('a placa de tinta acabou', all.filter((f) => /\/Porta'/.test(src(f))), []);

// ── Parte 8 — abrir com o que está no telemóvel ──
// A biblioteca da sessão, sem rede e com um token de há mais de uma hora, tenta durante quase um minuto e responde "sem sessão" (medido a
// 2026-12-24 com o auth-js 2.108.1): a app ia ter ao ecrã de entrar com tudo guardado no telemóvel.
(async () => {
  const { openSession, startSession, closeSession, soon, NET_WAIT_MS } = require(path.resolve('data/openSession.js'));
  const KEPT = { refresh_token: 'r', user: { id: 'u1' } }, NEW = { refresh_token: 'r2', user: { id: 'u1' } }, never = () => new Promise(() => {});
  const S = (ask, saved) => { let i = 0; const l = Array.isArray(saved) ? saved : [saved]; return openSession({ ask, saved: async () => { const x = l[Math.min(i++, l.length - 1)]; if (x instanceof Error) throw x; return x; }, ms: 25 }); };
  const T0 = Date.now(), id = (x) => (x ? x.refresh_token : null);
  eq('com rede: a sessão que a biblioteca dá (renovada)', id(await S(async () => ({ data: { session: NEW } }), KEPT)), 'r2');
  eq('a rede não responde: a guardada', id(await S(never, KEPT)), 'r');
  eq('sem rede, a biblioteca diz "sem sessão" mas ela continua no telemóvel: a guardada', id(await S(async () => ({ data: { session: null }, error: { name: 'AuthRetryableFetchError' } }), KEPT)), 'r');
  eq('a biblioteca rebenta: a guardada', id(await S(async () => { throw new Error('x'); }, KEPT)), 'r');
  eq('o servidor recusou-a e a biblioteca apagou-a: entra-se outra vez', id(await S(async () => ({ data: { session: null } }), [KEPT, null])), null);
  eq('nunca entrou: entra-se', id(await S(async () => ({ data: { session: null } }), null)), null);
  eq('não se consegue ler o telemóvel: manda a biblioteca', id(await S(async () => ({ data: { session: NEW } }), new Error('cofre'))), 'r2');
  eq('não fica à espera', Date.now() - T0 < 1500, true);
  eq('o limite de espera pela rede', NET_WAIT_MS, 1500);
  eq('chegou a tempo', await soon(async () => 'servidor', 'telemóvel', 25), 'servidor');
  eq('não chegou a tempo', await soon(never, 'telemóvel', 25), 'telemóvel');
  eq('falhou', await soon(async () => { throw new Error('x'); }, 'telemóvel', 25), 'telemóvel');
  eq('a app abre por aqui', /startSession\(\{/.test(app) && !/await supabase\.auth\.getSession\(\)/.test(app), true);
  eq('o perfil guardado não espera por uma rede má', /soon\(\(\) => fetchProfile\(/.test(app), true);
  eq('sem rede não se sai da conta de quem a tem por apagar', /isNetworkError\(/.test(app), true);

  // SAIR É SAIR (2026-12-24), com ou sem rede, e nunca leva a conta de quem entrar a seguir. O "sair" da biblioteca (auth-js 2.108.1, signOut)
  // espera primeiro pela rede: sem ela devolvia um erro e deixava a sessão no telemóvel (a app reabria com a conta de quem tinha saído), e com
  // uma que não responde ficava até 30 s à espera e só então apagava o que lá estivesse, já com outra conta aberta. Aqui apaga-se logo, e
  // avisa-se o servidor à parte. É o data/supabase.js verdadeiro, com o cofre, o disco e a biblioteca em memória.
  const vault = {}, disk = {}, told = [], KEY = 'sb-x-auth-token';
  let net = async () => ({ error: null });
  const load = Module._load, put = (o) => ({ get: async (k) => (k in o ? o[k] : null), set: async (k, v) => { o[k] = v; }, del: async (k) => { delete o[k]; } });
  const V = put(vault), K = put(disk);
  Module._load = function (name, ...rest) {
    if (name === 'expo-secure-store') return { AFTER_FIRST_UNLOCK: 1, getItemAsync: V.get, setItemAsync: V.set, deleteItemAsync: V.del };
    if (name === '@react-native-async-storage/async-storage') return { __esModule: true, default: { getItem: K.get, setItem: K.set, removeItem: K.del } };
    if (name === '@supabase/supabase-js') return { createClient: (u, k, o) => ({ store: o.auth.storage, auth: { storageKey: KEY, admin: { signOut: async (jwt) => { told.push(jwt); return net(); } } } }) };
    return load.call(this, name, ...rest);
  };
  const { supabase, savedSession, dropSession, endOnServer } = require(path.resolve('data/supabase.js'));
  const { setNoRestore, clearNoRestore, hasNoRestore } = require(path.resolve('data/noRestore.js'));
  const sess = (n, min = 50) => ({ access_token: `t${n}`, refresh_token: `r${n}`, expires_at: Math.floor(Date.now() / 1000) + min * 60, user: { id: `u${n}`, user_metadata: { name: 'x'.repeat(2600) } } });
  const enter = async (n, min) => { await supabase.store.setItem(KEY, JSON.stringify(sess(n, min))); await supabase.store.setItem(`${KEY}-code-verifier`, '"v"'); };
  const out = () => closeSession({ mark: setNoRestore, drop: dropSession, tell: endOnServer });
  const start = async () => id(await startSession({ ask: async () => ({ data: { session: await savedSession() } }), saved: savedSession, marked: hasNoRestore, close: out, ms: 25 }));
  const left = () => [...Object.keys(vault), ...Object.keys(disk)].filter((k) => k.startsWith('sb-'));
  const fresh = () => { for (const o of [vault, disk]) for (const k of Object.keys(o)) delete o[k]; told.length = 0; net = async () => ({ error: null }); };
  const tick = () => new Promise((r) => setTimeout(r, 5));

  await enter(1);
  eq('sem marca abre como sempre, e não se avisa ninguém', [await start(), told], ['r1', []]);
  await out(); await tick();
  eq('sair: não fica nada da sessão no telemóvel, o servidor sabe, e a marca fica até alguém entrar', [left(), told, await hasNoRestore()], [[], ['t1'], true]);
  eq('reabrir depois de sair: entra-se outra vez', [await start(), told], [null, ['t1']]);
  fresh(); await enter(1); net = async () => { throw new Error('Network request failed'); }; await out(); await tick();
  eq('sair sem rede: sai na mesma', [left(), await start()], [[], null]);
  fresh(); await enter(1); net = never; const T1 = Date.now(); await out();
  eq('sair com uma rede que não responde: não fica à espera', [left(), Date.now() - T1 < 200], [[], true]);
  await enter(2); await clearNoRestore(); await tick();
  eq('quem entra enquanto o servidor ainda não respondeu à saída anterior fica dentro', [await start(), told], ['r2', ['t1']]);
  fresh(); await enter(1, 1); await out(); await tick();
  eq('com o token no fim o servidor já não o aceitava: não se pergunta', [left(), told], [[], []]);
  fresh(); await enter(1); await setNoRestore();
  eq('a app fechou-se a meio de sair: ao reabrir não entra e acaba de sair', [await start(), left(), await hasNoRestore()], [null, [], true]);
  fresh(); await enter(1); await out(); await enter(1);
  eq('uma renovação que chegou tarde voltou a escrever a sessão de quem saiu: não abre', [await start(), left()], [null, []]);
  fresh(); disk[KEY] = JSON.stringify(sess(1)); await out();
  eq('a cópia antiga, fora do cofre, também sai', left(), []);
  fresh(); await out(); await tick();
  eq('sair sem nada guardado não rebenta', [left(), told], [[], []]);

  const auth = fs.readFileSync('data/auth.js', 'utf8');
  eq('as quatro maneiras de entrar tiram a marca', (auth.match(/return entered\(/g) || []).length, 4);
  eq('nenhuma entra sem a tirar', /return \{ ok: true, user: mapUser\((data\.user|u|sess\.user)\) \}/.test(auth.replace(/export const updateProfile[\s\S]*?\n\};/, '')), false);
  eq('sair é sempre isto, com estas três peças', /endSession = \(\) => closeSession\(\{ mark: setNoRestore, drop: dropSession, tell: endOnServer \}\)/.test(auth) && /close: endSession/.test(app), true);
  eq('ninguém usa o "sair" da biblioteca', all.filter((f) => /auth\.signOut\(/.test(code(f))), []);

  console.log(`\nA porta e a conta por apagar: ${ok} certos, ${fail} errados`);
  if (fail) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
