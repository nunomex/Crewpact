// CrewPact · ABRIR COM O QUE ESTÁ NO TELEMÓVEL (2026-12-24, golden: test:lock · Parte 8). Um token vale uma hora; depois disso a biblioteca
// da sessão renova-o pela rede e, sem ela (o avião) ou com uma que não responde (a do aeroporto), tenta durante quase um minuto e no fim
// diz "sem sessão" — com a sessão ainda guardada. Aqui espera-se pouco e abre-se com a guardada. Só se deixa de estar dentro quando a
// biblioteca a APAGOU do telemóvel: saiu da conta, ou o servidor recusou-a (se a recusar mais tarde, o SIGNED_OUT leva a entrar).
export const NET_WAIT_MS = 1500;

// O que `ask` responder, se responder a tempo; senão `fallback`.
export function soon(ask, fallback = null, ms = NET_WAIT_MS) {
  return new Promise((resolve) => {
    const id = setTimeout(() => resolve(fallback), ms);
    const end = (v) => { clearTimeout(id); resolve(v); };
    Promise.resolve().then(ask).then(end, () => end(fallback));
  });
}

// `ask`: a biblioteca (getSession). `saved`: a sessão guardada, sem rede (data/supabase.js · savedSession).
export async function openSession({ ask, saved, ms = NET_WAIT_MS }) {
  const read = async () => { try { return await saved(); } catch { return null; } };
  const kept = await read();
  if (!kept) { const r = await ask(); return (r && r.data && r.data.session) || null; }   // nada guardado: a resposta não precisa da rede
  const r = await soon(ask, null, ms);
  if (r && r.data && r.data.session) return r.data.session;
  return (await read()) ? kept : null;
}

// SAIR É SAIR, com ou sem rede: marca (data/noRestore.js), tira a sessão do telemóvel e só depois avisa o servidor, sem ninguém à espera.
// O "sair" da biblioteca espera primeiro pela rede, até 30 s, e só então apaga o que lá estiver — já podia ser a conta de quem entrou a
// seguir. A marca só sai quando alguém entra (data/auth.js · entered): uma renovação que já ia a caminho pode voltar a escrever a sessão.
export async function closeSession({ mark, drop, tell }) {
  await mark();
  const left = await drop();
  if (left) Promise.resolve(left).then(tell).catch(() => {});
}

// Com a marca não há nada para restaurar: acaba-se de sair e entra-se outra vez. Sem ela, abre-se como sempre.
export async function startSession({ ask, saved, marked, close, ms = NET_WAIT_MS }) {
  if (await marked()) { await close(); return null; }
  return openSession({ ask, saved, ms });
}
