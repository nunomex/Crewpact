// Golden do que o VoiceOver diz (data/spoken.js): a seta de uma rota é uma pausa, nunca "seta para a direita".
import { say } from '../data/spoken.js';

let ok = 0, bad = 0;
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) ok += 1; else { bad += 1; console.log(`✗ ${name}\n    tem:    ${JSON.stringify(got)}\n    devia:  ${JSON.stringify(want)}`); } };

eq('uma rota', say('LIS → OPO'), 'LIS, OPO');
eq('uma rota de vários setores', say('LIS → OPO → LIS → FNC'), 'LIS, OPO, LIS, FNC');
eq('sem espaços à volta da seta', say('LIS→OPO'), 'LIS, OPO');
eq('dentro de uma frase', say('Voo LIS → OPO, às 07:35'), 'Voo LIS, OPO, às 07:35');
eq('uma seta na ponta não deixa uma vírgula solta', [say('→ LIS'), say('LIS → ')], ['LIS', 'LIS']);
eq('sem seta fica como veio', say('05:45, report'), '05:45, report');
eq('um número passa a texto', say(12), '12');
eq('sem nada, nada', [say(null), say(undefined), say('')], [null, undefined, '']);

console.log(`spoken: ${ok} ok, ${bad} falhou`);
if (bad) process.exit(1);
