// GOLDEN — as folhas da conta (data/accountForms.js): o que falta, a palavra-passe nova, e as datas de apagar a conta.
import * as A from '../data/accountForms.js';
let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok++; else { bad++; console.log(`✗ ${name}\n   deu   ${JSON.stringify(got)}\n   devia ${JSON.stringify(want)}`); } };

// ── Confirmar que és tu ──
eq('vazio não chega', A.proofReady(A.PROOF0), false);
eq('a palavra-passe chega', A.proofReady({ mode: 'pw', pw: 'x' }), true);
eq('5 dígitos não chegam', A.proofReady({ mode: 'code', code: '12345' }), false);
eq('6 dígitos chegam', A.proofReady({ mode: 'code', code: '123456' }), true);
eq('a palavra-passe escrita não vale no modo do código', A.proofReady({ mode: 'code', pw: 'x', code: '' }), false);
eq('sem nada', A.proofReady(null), false);
eq('falta a palavra-passe', A.proofMiss(A.PROOF0), 'Escreve a palavra-passe atual.');
eq('faltam os dígitos', A.proofMiss({ mode: 'code', code: '12' }), 'Escreve os 6 dígitos do código.');
eq('em inglês', A.proofMiss(A.PROOF0, 'en'), 'Enter your current password.');
eq('nada falta', A.proofMiss({ mode: 'pw', pw: 'x' }), null);

// ── A palavra-passe nova ──
const check = (p) => (p.length < 8 ? 'Mínimo de 8 caracteres.' : null), pw = (x) => ({ mode: 'pw', pw: x });
eq('falta a nova', A.newPasswordMiss('', pw('a'), check), 'Escreve a palavra-passe nova.');
eq('a regra do servidor', A.newPasswordMiss('abc', pw('a'), check), 'Mínimo de 8 caracteres.');
eq('igual à atual', A.newPasswordMiss('Abcdefg1', pw('Abcdefg1'), check), 'É a que já tens. Escolhe outra.');
eq('com código não há atual para comparar', A.newPasswordMiss('Abcdefg1', { mode: 'code', pw: 'Abcdefg1', code: '123456' }, check), null);
eq('serve', A.newPasswordMiss('Abcdefg1', pw('outra'), check), null);

// ── Apagar a conta ──
eq('a palavra, sem maiúsculas e com espaços', A.wordOk(' apagar '), true);
eq('a palavra inglesa não vale em português', A.wordOk('DELETE'), false);
eq('em inglês', A.wordOk('delete', 'en'), true);
eq('só a palavra não chega', A.deleteReady({ word: 'APAGAR', proof: A.PROOF0 }), false);
eq('só a palavra-passe não chega', A.deleteReady({ word: '', proof: pw('x') }), false);
eq('as duas chegam', A.deleteReady({ word: 'APAGAR', proof: pw('x') }), true);
eq('já confirmado antes', A.deleteReady({ word: 'APAGAR', proof: A.PROOF0, proven: true }), true);
eq('já confirmado, mas sem a palavra', A.deleteReady({ word: 'APAG', proof: A.PROOF0, proven: true }), false);
const D = (...a) => new Date(...a);
eq('as três datas', A.deletePlan(D(2026, 11, 23, 9)).map((x) => x.k), ['Hoje', 'Até 30 de dezembro', 'A 30 de dezembro']);
eq('passa o ano', A.deletePlan(D(2026, 11, 26, 9)).map((x) => x.k), ['Hoje', 'Até 2 de janeiro', 'A 2 de janeiro']);
eq('às 23:59 conta o dia de hoje', A.deletePlan(D(2026, 11, 26, 23, 59))[2].k, 'A 2 de janeiro');
eq('a semana em que a hora muda (28 mar 2027)', A.deletePlan(D(2027, 2, 25, 0, 30))[2].k, 'A 1 de abril');
eq('em inglês', A.deletePlan(D(2026, 11, 26), 'en').map((x) => x.k), ['Today', 'Until 2 January', 'On 2 January']);
eq('o que acontece hoje', A.deletePlan(D(2026, 11, 26))[0].t, 'A conta fica desativada e sais da app.');

console.log(bad ? `✗ accountforms: ${bad} a falhar, ${ok} ok` : `✓ accountforms: ${ok} ok`);
process.exit(bad ? 1 : 0);
