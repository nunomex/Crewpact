// CrewPact · A MARCA "esta sessão não se restaura" (auditoria 2026-09-03; também para sair sem rede desde 2026-12-24, golden: test:lock · Parte 8).
// A sessão fica guardada no telemóvel e a app abre com ela. Há duas em que isso seria um erro, e a marca vive FORA da sessão para as travar:
//   • a RECUPERAÇÃO da palavra-passe a meio: verifyResetCode cria uma sessão REAL (o Supabase autentica ao verificar o código); quem
//     abandonasse antes de resetPassword entrava no arranque seguinte sem palavra-passe, e a antiga ficava;
//   • SAIR DA CONTA: a sessão sai logo do telemóvel, mas a app pode fechar-se a meio, ou uma renovação que já ia a caminho voltar a
//     escrevê-la (data/openSession.js · closeSession).
// Põe-se ANTES de tudo o resto (se a app morrer no meio, já lá está) e só se tira quando alguém entra (data/auth.js · entered). Quem a lê é
// o arranque (data/openSession.js · startSession).
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cp_pending_reset';   // o nome antigo: a marca que já esteja num telemóvel continua a valer

export const setNoRestore = async () => { try { await AsyncStorage.setItem(KEY, '1'); } catch { /* sem storage */ } };
export const clearNoRestore = async () => { try { await AsyncStorage.removeItem(KEY); } catch { /* sem storage */ } };
export const hasNoRestore = async () => { try { return (await AsyncStorage.getItem(KEY)) === '1'; } catch { return false; } };
