# Auditoria do percurso do tripulante (2026-12-23)

Análise do fluxo da app, da primeira abertura ao uso diário, feita a partir do código (Opus 5.6).
**Estado a 2026-12-23:** corrigidos os achados 1 (a A2 de `design/calendario-perdido.html`), 4, 5, 6, 7 e 10 e os
textos do 2 (tudo por ver no iPhone). Por fazer: 3, 8, 9 e a leitura em segundo plano do 2.
O mapa dos ecrãs e das ligações é o `docs/sitemap.md`; este ficheiro diz se o caminho serve quem o faz.

**Como foi feita:** leitura do código e, nos achados 1 e 6, o motor do Início a correr com dados de teste.
**Não foi vista no iPhone** nem com um tripulante verdadeiro. O tempo de cada passo não foi medido.

## Veredicto

**O uso diário está bem desenhado. Os pontos fracos estão nas pontas:** a primeira vez é comprida, e quando a ligação ao calendário
se perde a app não o diz. Como tudo na app vem do calendário, o achado 1 é o que mais importa.

| Momento | O que o tripulante faz | Toques | Como está |
| --- | --- | --- | --- |
| "A que horas me apresento?" | abre a app | 0 | muito bom |
| "Posso aceitar este serviço?" | Simular → escreve as horas | 1 e as horas | muito bom: a folha do dia já vem aberta |
| "Quanto ganho este mês?" | Números | 1 | bom |
| "A escala mudou" | cartão → confirmar | 2 (3 com SNC) | bom, mas muda de separador |
| Pedir uma SNC com prova | Perfil → Relatórios → Disrupção → PDF | 4 | escondido |
| Primeira vez | 15 ecrãs até ao Início | — | comprido |
| Perder o calendário | nada: a app não avisa | — | **falha** |
| Trocar de telemóvel | entra e volta a ver a escala | — | **perde dados sem avisar** |

## Achados

### Graves

**1. ✅ Corrigido. Se a app deixar de conseguir ler o calendário, não avisa.**
Acontece se a permissão for desligada, se o calendário for apagado ou recriado, ou num telemóvel novo. Com serviços já guardados, o
Início continua igual. Num dia de voo não há sinal nenhum; numa folga aparece só "Escala: sem dados", que não se toca. O tripulante
continua a confiar numa escala que já não se atualiza.
→ Um aviso âmbar no Início, "A app já não lê a tua escala · desde …", que abre a ligação ao calendário.
`screens/HomeScreen.js` (`calOk` só serve o ecrã de boas-vindas; `calErr` só apanha erros) · `App.js` `checkRosterChanges` devolve `null`.

**2. A app só vê mudanças quando está aberta, mas promete mais.**
Não há leitura em segundo plano, nem está na lista do dev build. A notificação "Escala alterada" só pode sair com a app já aberta. Os
textos dizem "Quando a escala muda, a app vê" e "assim que mudam". Também pesa na SNC: conta a hora a que a app viu a mudança, e uma
mudança vista tarde pode ficar fora das 48 h.
→ Acertar já os dois textos. Pôr a leitura em segundo plano no `docs/dev-build.md` (o iOS não garante a hora).
`screens/OnboardingScreen.js` · `screens/EscalaScreen.js` · `data/reminders.js` `notifyRosterChange`.

**3. Trocar de telemóvel perde a prova das mudanças, e nada o diz.** *(✅ No código a 2026-12-24: `docs/plano-troca-telemovel.md`. O Nuno correu `supabase/user-items.sql` no mesmo dia; falta ver com a app verdadeira. A cópia dos dados já inclui tudo.)*
Só a escala e o perfil estão na conta. Ficam no telemóvel o arquivo das alterações (a prova da SNC e do RDP), as SNC e as férias
registadas, as validades e os hotéis. A cópia do iCloud também não os leva: a biblioteca de armazenamento exclui-os por omissão. O
"Exportar os teus dados" não inclui o arquivo, as validades nem os hotéis, e não há como repor.
→ Decisão do Nuno: guardar na conta (rever com o RGPD), permitir a cópia do iCloud, ou só avisar.
`App.js` (`cp_rosterlog_`, `cp_ae_events_`, `cp_validities_`, `cp_hotels_`) · `data/dataExport.js`.

### Médios

**4. ✅ Corrigido. Quem recusa o calendário é logo atirado para as Definições.**
No iPhone, a primeira recusa já conta como "não perguntar outra vez". A app abre as Definições no mesmo instante; na Escala, sem uma
palavra.
→ Explicar primeiro, com um botão "Abrir as Definições" e "Agora não".
`screens/OnboardingScreen.js` `connect` · `screens/EscalaScreen.js` `connectCalendar`.

**5. ✅ Corrigido. Quem sai a meio do passo da escala nunca mais vê as boas-vindas nem as guias.**
Esse passo pede para ativar a sincronização no eCrew, ou seja, para sair da app. O perfil já está gravado: se o iPhone fechar a app
entretanto, ela abre no Início. As boas-vindas, a dica do Simular, a guia dos números e a da Escala dependem de uma marca que só se
escreve no fim. Quem volta com a app aberta também não vê o calendário novo: a lista não se atualiza.
→ Escrever a marca ao gravar o perfil; reler a lista ao voltar à app.
`screens/OnboardingScreen.js` `complete` · `screens/HomeScreen.js` e `screens/EscalaScreen.js` (`cp_welcome_ === 'seen'`).

**6. ✅ Corrigido. Há avisos que mandam agir e não se tocam.** (O destino do RDP não é a Disrupção: no dia do atraso ela está vazia,
porque só lista mudanças confirmadas. O aviso abre uma folha que explica, e o botão da prova só aparece quando há prova.)
"Calendário · vê a permissão nas Definições", "O registo · Sincroniza a escala" e "Possível RDP · reclama no RDF" não abrem nada. O do
RDP devia levar à Disrupção, que é onde está o PDF e só tem uma entrada: Perfil → Relatórios.
→ Dar destino aos três, e ligar a SNC registada à prova dela.
`screens/HomeScreen.js` (`pushW` de `cal`, `sync` e `rdp`, sem `open`).

**7. ✅ Corrigido. Seis textos mandam fazer coisas que já não existem** desde que a app deixou de aceitar dados à mão (14 de novembro).
- "regista-o como Evento", na "Rever a escala". Aparece já no guião do iPhone, porque há dias passados
- "Põe-a no detalhe desse serviço", em "Tenho descanso?" (duas vezes)
- "Indica-o no serviço", em "Dentro dos limites?"
- "corrige-se no serviço", nos extras do mês
- "podes mudar o intervalo", na Escala vazia
- "Completar ›", na Auditoria do mês: abre o dia, onde não há nada para completar

→ Trocar por "tem de vir do calendário" ou pelo caminho certo.
`components/RosterImportSheet.js` · `data/hojeItems.js` · `components/ExtrasSheet.js` · `screens/EscalaScreen.js` · `components/AuditSheet.js`.

**8. A primeira vez tem 15 ecrãs, e o que a app faz só se diz no último.**
E-mail, código, nome, conta criada, 6 perguntas, 3 da escala, Face ID e boas-vindas. O "Ver um exemplo" só aparece depois disto tudo, e
só a quem não ligou o calendário.
→ Mostrar o valor antes de pedir (o exemplo ou as 4 linhas das boas-vindas logo na entrada) e adiar o Face ID para a 2.ª abertura.
É desenho: 3 esboços (`design/primeira-vez.html`). **✅ O Nuno escolheu a B; construída a 2026-12-23** (`screens/FirstRunScreen.js`): 5 ecrãs,
o exemplo logo na entrada, a escala diz a companhia e a base, o Face ID na 2.ª abertura. Por ver no iPhone.

### Pequenos

**9. Rever uma mudança a partir do Início deixa-te na Escala.** Foi o que se corrigiu para os dias em novembro (F1: abre por cima de onde
se está). A revisão ficou de fora.
→ 3 esboços (`design/rever-mudanca.html`). **✅ O Nuno escolheu a 1; construída a 2026-12-23** (`components/RosterReview.js`): a mesma
janela por cima do Início. A notificação do telemóvel e o sino do Perfil continuam a abrir na Escala. Por ver no iPhone.

**10. ✅ Corrigido. "A seguir: 6 perguntas", mas a barra diz "1 de 7".** E noutras companhias são menos.

## O que está bem e não se deve perder

- O Início responde sem tocar, muda sozinho com o dia e diz "incerto" em vez de inventar.
- Simular está a um toque e nunca mexe na escala.
- Nada entra sem confirmação, e o que se apaga tem "Desfazer" ou uma pergunta.
- Um dia abre sempre na mesma folha, por cima de onde se está.
- A entrada por código serve para criar conta e para entrar, sem escolher antes.

## Ordem proposta

1. Achado 1, com 3 esboços do aviso, e os destinos do 6.
2. Correções pequenas, sem esboço: 2 (textos), 4, 5, 7 e 10.
3. Decisão do Nuno sobre o 3.
4. Esboços do 8 e do 9.
5. No dev build: a leitura em segundo plano do 2.
