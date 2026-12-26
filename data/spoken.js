// O que o VoiceOver diz de um texto do ecrã. Uma rota escreve-se "LIS → OPO" e lia-se "LIS seta para a direita OPO": diz-se "LIS, OPO".
// Puro (golden em scripts/spoken.test.js), sem língua: a vírgula é uma pausa em português e em inglês.
export const say = (s) => (s == null ? s : String(s).replace(/\s*→\s*/g, ', ').replace(/^, |, $/g, ''));
