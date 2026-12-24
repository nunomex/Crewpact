// CrewPact · A PORTA DA APP — PURO (golden: test:lock). A A "a app tapada" de design/bloqueio-3.html, escolhida pelo Nuno a 2026-12-23:
// o desenho do Início com os cartões fechados num monte; o círculo do menu passa a "Abrir" e os cartões abrem-se para o sítio.
// O desenho é screens/LockScreen.js (a mesma capa no bloqueio e no multitarefas); quem pede o Face ID é data/biometrics.js.

export const LOCK_AFTER_MS = 5 * 60 * 1000;   // reabrir depressa (ver a escala) não pede nada

// O que a resposta do iPhone quer dizer (os nomes são os de expo-local-authentication):
//   ok · cancel (ninguém falhou) · away (a app não estava à frente, ou saiu com o pedido aberto: pede-se outra vez quando estiver) ·
//   fail (não reconheceu) · none (o telemóvel já não tem com que abrir) · odd (outra falha)
const CANCEL = ['user_cancel', 'app_cancel', 'user_fallback', 'invalid_context'];
const NONE = ['passcode_not_set', 'not_enrolled', 'not_available', 'missing_usage_description'];
const FAIL = ['authentication_failed', 'lockout'];
export function verdict(res) {
  if (res && res.success) return 'ok';
  const e = String((res && res.error) || '');
  if (CANCEL.includes(e)) return 'cancel';
  if (e === 'system_cancel' || /^unknown: -1004\b/.test(e)) return 'away';
  if (NONE.includes(e)) return 'none';
  return FAIL.includes(e) ? 'fail' : 'odd';
}

// Que capa se vê. Fechada, manda sempre o bloqueio; fora da frente, tapa-se (mesmo a meio de abrir); sem conta não há nada para tapar.
export function doorOf({ user, lockOn, locked, opening, hidden }) {
  if (!user) return null;
  if (lockOn && locked) return 'locked';
  if (hidden) return 'cover';
  return opening ? 'opening' : null;
}
// O iPhone diz "inactive" no multitarefas e também quando a própria app abre uma janela dele (o Face ID, uma autorização): essa não se
// tapa, para se ver o que se está a responder. Fora da app ("background") tapa-se sempre.
export const hides = (state, asking) => state === 'background' || (state !== 'active' && !asking);
export const mustLock = ({ lockOn, awayAt, now }) => !!lockOn && awayAt != null && (now - awayAt > LOCK_AFTER_MS || now < awayAt);

const L = (lang) => (pt, en) => (lang === 'en' ? en : pt);

// O sensor do telemóvel: 1 = dedo, 2 = cara (os números de expo-local-authentication). Sem nenhum, abre-se com o código.
export function sensorOf(types, os, lang) {
  const l = L(lang), facial = (types || []).includes(2), touch = !facial && (types || []).length > 0;
  const name = os === 'ios' ? (facial ? 'Face ID' : touch ? 'Touch ID' : null)
    : facial ? l('reconhecimento facial', 'face unlock') : touch ? l('leitor de impressões digitais', 'fingerprint reader') : null;
  return { name, icon: facial ? 'faceid' : 'lock', facial };
}
const withOf = (sensor, l) => l(`o ${(sensor && sensor.name) || 'código do telemóvel'}`, (sensor && sensor.name) || 'your phone passcode');

// As palavras da capa. `said`: o que se disse da última tentativa (cancelar não é dizer nada). `say`: o que o VoiceOver lê no círculo.
export function lockWords({ lockOn, said, sensor, lang, slow = false }) {
  const l = L(lang), again = l('Tenta outra vez ou usa outra forma.', 'Try again or use another way.');
  const other = { title: l('Outra forma', 'Another way'), sub: l('palavra-passe ou código', 'password or code') };
  const w = withOf(sensor, l);
  const open = { act: l('Abrir', 'Open'), say: l(`Abrir com ${w}`, `Open with ${w}`), other };
  const retry = { act: l('Tentar', 'Retry'), say: l(`Tentar outra vez com ${w}`, `Try again with ${w}`), other };
  if (slow) return { title: l('A abrir', 'Opening'), sub: l('Só mais um momento.', 'Just a moment.'), ...open };   // já entrou; a app ainda se monta
  if (said === 'fail') return { title: l('Não te reconheci', 'Not recognised'), sub: again, ...retry };
  if (said === 'odd') return { title: l('Não consegui abrir', 'Could not open'), sub: again, ...retry };
  if (said === 'none') return { title: l('Abre de outra forma', 'Open another way'), sub: l('O telemóvel já não tem código.', 'This phone no longer has a passcode.'), ...open, say: l('Abrir de outra forma', 'Open another way') };
  if (!lockOn) return { title: 'CrewPact', sub: l('A tua escala fica tapada aqui.', 'Your roster stays hidden here.'), ...open };   // só no multitarefas: sem o bloqueio, quem abrir a app vê-a
  return { title: l('Bloqueada', 'Locked'), sub: l('Só tu vês a tua escala e o teu salário.', 'Only you can see your roster and your pay.'), ...open };
}

// A pergunta por cima do Início (a A do Face ID): feita uma vez; muda-se no Perfil.
export function offerWords(sensor, lang) {
  const l = L(lang), n = sensor.name || l('código', 'passcode'), min = LOCK_AFTER_MS / 60000;
  return {
    title: l(`Abrir com o ${n}?`, `Open with ${n}?`),
    why: l('Se alguém pegar no teu telemóvel, não vê a tua escala nem o teu salário.', 'If someone picks up your phone, they cannot see your roster or your pay.'),
    rows: [
      { icon: sensor.icon, title: sensor.facial ? l('Pede a tua cara ao abrir', 'Asks for your face to open') : l('Pede o teu dedo ao abrir', 'Asks for your finger to open'), sub: l(`e depois de ${min} minutos fora da app`, `and after ${min} minutes away from the app`) },
      { icon: 'lock', title: l('Se falhar, há outra forma', 'If it fails, there is another way'), sub: l('o código do telemóvel ou um código por e-mail', 'your phone passcode or a code by email') },
    ],
    on: l(`Ligar o ${n}`, `Turn on ${n}`), later: l('Agora não', 'Not now'), foot: l('Mudas isto no Perfil quando quiseres.', 'You can change this in Profile at any time.'),
    failed: l('Não te reconheci. Tenta outra vez.', 'Not recognised. Try again.'),
  };
}

// O MONTE: três cartões iguais todos os dias (não dizem nada da escala), encostados ao fundo da folha. Ao abrir vão para os sítios dos
// cartões do Início, e a capa só se esbate quando já vão a meio.
export const PILE = { up: 337, step: 36, h: [210, 190, 260], open: [12, 230, 388] };
export const OPEN = { move: 260, wait: 130, fade: 195, words: 104, calm: 150 };
export function pile(sheetH) {
  const first = Math.max(sheetH - PILE.up, PILE.open[0]);
  return PILE.h.map((h, i) => { const top = first + i * PILE.step; return { top, h, move: PILE.open[i] - top }; });
}
