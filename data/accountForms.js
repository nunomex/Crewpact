// CrewPact · O QUE AS FOLHAS DA CONTA EXIGEM E DIZEM (a 1 de design/conta-3.html, 2026-12-26). PURO; golden scripts/accountforms.test.js.
// As folhas: components/AccountSheets.js (mudar a palavra-passe, mudar o e-mail, apagar a conta). Quem fala com o servidor: data/auth.js.

// ── "Confirma que és tu": a palavra-passe atual OU um código por e-mail (quem entrou com um código não tem palavra-passe). ──
export const PROOF0 = { mode: 'pw', pw: '', code: '' };
const isCode = (v) => !!v && v.mode === 'code';
export const proofReady = (v) => (isCode(v) ? String(v.code || '').length === 6 : String((v && v.pw) || '').length > 0);
export const proofMiss = (v, lang = 'pt') => {
  if (proofReady(v)) return null;
  if (isCode(v)) return lang === 'en' ? 'Enter the 6 digits of the code.' : 'Escreve os 6 dígitos do código.';
  return lang === 'en' ? 'Enter your current password.' : 'Escreve a palavra-passe atual.';
};

// ── A palavra-passe nova, escrita uma só vez (o olho mostra-a). `check` = a regra do servidor (data/auth.js · validatePassword). ──
export const newPasswordMiss = (next, proof, check, lang = 'pt') => {
  if (!next) return lang === 'en' ? 'Enter the new password.' : 'Escreve a palavra-passe nova.';
  const e = check ? check(next) : null;
  if (e) return e;
  if (!isCode(proof) && proof && proof.pw === next) return lang === 'en' ? 'That is your current one. Choose another.' : 'É a que já tens. Escolhe outra.';
  return null;
};

// ── Apagar a conta (RGPD art. 17.º): a palavra escrita trava os toques sem querer; o prazo é o do servidor, 7 dias. ──
export const GRACE_DAYS = 7;
export const deleteWord = (lang = 'pt') => (lang === 'en' ? 'DELETE' : 'APAGAR');
export const wordOk = (text, lang = 'pt') => String(text || '').trim().toUpperCase() === deleteWord(lang);
export const deleteReady = ({ word, proof, proven = false, lang = 'pt' }) => wordOk(word, lang) && (proven || proofReady(proof));

// As três datas: hoje, até quando se volta atrás e quando se apaga de vez.
export function deletePlan(now = new Date(), lang = 'pt') {
  const en = lang === 'en';
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + GRACE_DAYS, 12);
  const day = end.toLocaleDateString(en ? 'en-GB' : 'pt-PT', { day: 'numeric', month: 'long' });
  return [
    { k: en ? 'Today' : 'Hoje', t: en ? 'Your account is switched off and you are signed out.' : 'A conta fica desativada e sais da app.' },
    { k: en ? `Until ${day}` : `Até ${day}`, t: en ? 'Sign in again and everything is as you left it.' : 'Entras outra vez e está tudo como deixaste.' },
    { k: en ? `On ${day}` : `A ${day}`, t: en ? 'Your profile, roster and records are deleted for good.' : 'O perfil, a escala e os registos apagam-se de vez.' },
  ];
}
