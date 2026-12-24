// CrewPact · As janelas do iPhone que a própria app abre (o Face ID, a autorização do calendário e a dos avisos). Enquanto uma está
// aberta, o iOS diz que a app ficou "inactive", tal como no multitarefas — e a capa tapava o ecrã no momento em que se lê a pergunta.
// `asking()` diz ao App.js que a janela é nossa (data/lockDoor.js · hides); se a pessoa sair mesmo da app, tapa-se na mesma.
let open = 0;
export const asking = () => open > 0;
export async function ownPrompt(ask) {
  open += 1;
  try { return await ask(); } finally { open -= 1; }
}
