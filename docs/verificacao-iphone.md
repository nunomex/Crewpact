# Guião do iPhone: tudo o que se fez de 13 a 18 de novembro

Feito a 2026-12-23. Junta num só sítio as listas "Ver no iPhone" de `docs/decisoes.md`, por ordem de ecrã.
Cada linha tem um número: basta responder "2.4 ✅" ou "2.4 ❌" com uma frase ou uma foto.

As respostas entre aspas vieram do motor da app, com o calendário deste guião. Se o iPhone mostrar outra coisa, é um achado.

**Se só tiveres tempo para uma parte, faz a 1, a 2 e a 3.** É aí que está o que nunca foi visto e mexe nas contas.

---

## Preparar

1. **Não atualizes a Expo Go.** A 23 de dezembro a da App Store ainda é a 58, a que esta app usa. O SDK 59 já saiu, e quando a
   Expo Go passar a 59 deixa de abrir a app.
2. No PC, na pasta do projeto: `npm start`. No iPhone, abre a Expo Go e lê o código QR. O aviso de pacotes desatualizados é normal.
3. Se não for hoje (23/12), gera o calendário outra vez: `node scripts/kit-easyjet.js`. As datas contam a partir do dia do teste.
   Nos primeiros 6 dias de um mês, a estadia de Madrid cai no mês anterior e os pontos 2.8 e 6.8 dão outros números.
4. No iPhone, app Calendário: cria um calendário novo, **"CrewPact Guião"**.
5. Envia para ti `docs/kit-teste/easyjet-1-escala.ics`, abre-o no iPhone e adiciona tudo a esse calendário.
   **Guarda o ficheiro 2 para a parte 3.**
6. Conta de teste: easyJet, piloto, base Lisboa. Nunca a tua escala verdadeira.

| Dia | Se hoje for 23/12 | O que lá está |
| --- | --- | --- |
| há 6 a 3 dias | 17 a 20 dez | LIS → MAD a 17, `XGND` a 18 (um código que a app não conhece, só com "RP 10:00") e MAD → LIS a 20: três noites em Madrid |
| há 2 dias, ontem | 21 e 22 dez | dois dias de voo já feitos |
| amanhã | 24 dez | 4 setores, report 05:45, fim 14:10 |
| +2 | 25 dez | `SBYX`, um código que a app não conhece, e "Dentista" |
| +3 | 26 dez | LIS → OPO, acaba no Porto |
| +4 | 27 dez | parte de Lisboa, sem a viagem do Porto |
| +5 | 28 dez | escritório, 09:00–17:00 |
| +7 | 30 dez | assistência em casa e voo no mesmo dia |
| +15, +16 | 7 e 8 jan | repouso curto entre os dois |
| +18 a +20 | 10 a 12 jan | férias |
| +22, +23 | 14 e 15 jan | doença |
| +26 | 18 jan | `ADTY` (assistência no aeroporto) 05:00–09:00 e, a seguir, LIS → LGW → LIS até às 19:30 |

---

## 1 · Ler a escala

Escala → "Sincronizar" → "Mudar calendário" → "CrewPact Guião" → "Usar este calendário".

- [ ] **1.1** A janela "Rever a escala" abre. Os dias vêm no quadradinho, com o número ao centro, e há uma linha com o mês quando se
      passa de dezembro para janeiro. Se a conta já tinha serviços de outro calendário de teste, vêm em "Deixaram de aparecer":
      toca neles para os apagar.
- [ ] **1.2** Em "Novos" estão 12 dias. Levam o "!" os dias 17, 20, 24, 26, 27 e 30 de dezembro e 7, 8 e 18 de janeiro.
- [ ] **1.3** 26/12: "Repouso antes por conferir · código SBYX". **Toca na linha:** abre por baixo, com o motivo por extenso ("no máximo
      40 h 20…") e o artigo da lei. Outro toque fecha, e só há um dia aberto de cada vez.
- [ ] **1.3a** 20/12: "Repouso antes por conferir · código XGND".
- [ ] **1.4** 27/12 tem **dois motivos, um por linha**: "Falta o posicionamento OPO → LIS?" e, por baixo, "Recuperação por conferir · XGND e
      SBYX". Aberto, cada um tem a sua explicação. (Mudou a 26/12: a janela só mostrava um.)
- [ ] **1.5** 7/1: "Repouso a seguir: 10 h 20 de 12 h". 8/1: "Repouso antes: 10 h 20 de 12 h".
- [ ] **1.5a** 24/12, o voo de quatro setores: as horas dos quatro voos veem-se todas, nenhuma cortada com "…" nem partida ao meio.
- [ ] **1.5b** Com o VoiceOver, um toque num dia com "!" lê o dia, a rota e os motivos, e diz que se pode abrir.
- [ ] **1.6** "Também no calendário" sugere 3 dias de férias e 2 de doença.
- [ ] **1.7** "O que a app leu do calendário" abre e fecha: 15 voos, 3 em terra, 4 de fora. O "Dentista" está de fora.
      **Decide:** as férias e a doença também contam como "de fora", apesar de a app as ter lido. Fica assim?
- [ ] **1.8** Confirma. Os serviços entram e o "Fechar" escrito cabe ao lado do título.

## 2 · Escala

- [ ] **2.1** Na 1.ª vez aparecem os balões da guia, no dia certo. "Saltar" e "Já percebi" funcionam.
- [ ] **2.2** O mês em círculos: azul nos voos, lilás em terra, o anel em 2 fatias a 30/12, a lua a 17/12 e a 26/12, tracejado nas férias e
      números ao centro.
- [ ] **2.3** Toca num dia: os serviços aparecem por baixo do mês, sem saltos, com os sinais explicados.
- [ ] **2.4** 25/12: o cartão tracejado "Código novo · SBYX · 06:00–14:00", com "os limites e o repouso ficam incertos". Por baixo da data diz
      "1 código por conhecer", e em lado nenhum diz "Folga" nem "sem serviços".
- [ ] **2.4a** No mês, o 25/12 tem um anel cinzento com `SBYX` por baixo. Percebes logo que não é uma folga? Ao tocar, a explicação diz "anel cinzento: código novo".
- [ ] **2.4i** O 18/12 também tem o anel cinzento, com `XGND` por baixo. Toca nele: o cartão "Código novo · XGND" diz "às 10:00", porque a escala só traz a hora de início.
- [ ] **2.4b** "O que quer dizer cada sinal? Ver no meu mês": um dos balões explica o anel cinzento e aponta para esse dia.
- [ ] **2.4c** Toca num serviço que tenha um código novo no mesmo dia: a folha diz "Incerto · 1 código por conhecer" e o que falta, o repouso diz "ou mais", e a régua mostra o
      código a cinzento. Num voo da véspera de um código novo, o limite continua certo e só o repouso diz "ou mais", com o motivo por baixo. Diz o mesmo que o Início?
- [ ] **2.4d** Toca num voo da cabine sem códigos novos: com "PSV dentro do limite" já não há cartão laranja "Para a lei decidir". Se o máximo tiver dois valores, uma linha
      sem cor diz "Falta a hora de apresentação dos pilotos". O cartão laranja só volta quando o limite diz "Incerto".
- [ ] **2.4e** Perfil → "Notificações": há "Código novo · SBYX" (ou "2 códigos novos") com o dia. Ao tocar, a janela fecha e a Escala abre nesse dia.
- [ ] **2.4f** 18/1, toca no voo: a folha diz "Excede o limite FTL" e, na linha "Um só PSV", que o período conta desde as 05:00, a hora da assistência no aeroporto:
      14 h 30 para um máximo de 12 h. Toca também na assistência: diz o mesmo. Antes, a folha contava só o voo e dizia que estava dentro.
- [ ] **2.4h** No mesmo voo de 18/1, a linha "Fadiga" diz "Moderado", porque conta desde a assistência. No dia de um código novo a linha não aparece. O repouso que conta é o que houve antes do voo.
- [ ] **2.4g** 28/12, o escritório: a linha "Sem PSV" lê-se inteira e não há um cartão de pagamento vazio.
- [ ] **2.5** Toca nesse cartão → "Avisar a CrewPact" → "Enviar". Agradece, e o cartão passa a "avisaste a CrewPact".
      Isto escreve uma linha verdadeira na tabela `code_reports`; apaga-a no painel do Supabase no fim.
- [ ] **2.6** Toca num serviço: a folha sobe com o Detalhe inteiro. "Fechar" e puxar para baixo voltam ao mês.
- [ ] **2.7** Na folha: a Prova abre a partir do "§", o hotel da pernoita abre a 26/12, e nenhum dia tem "Completar".
- [ ] **2.8** O mês é o título: "Dezembro ▾", com uma linha por baixo (serviços, pernoitas e per diem). Percebe-se que se toca no mês? Muda para janeiro: diz "Janeiro 2027", com o ano mais
      pequeno, e nada se corta. Se o "Hoje" não aparecer, toca outra vez na aba Escala: volta a dezembro.
- [ ] **2.8a** A linha de dezembro diz "9 serviços · 2 a 4 pernoitas" e o per diem: as noites de Madrid dependem do `XGND`. Percebe-se o "2 a 4"? Com um dia aberto, a linha sai.

## 3 · Mudanças e horas em falta

**A mudança de última hora.** No Calendário do iPhone, muda o último voo de amanhã (`EZY9908`) para **14:40–16:20**. Faz isto hoje:
a regra só conta mudanças nas 48 h antes. Volta à app.

- [ ] **3.1** Início: o cartão âmbar "A escala mudou", com o dia, o antes riscado e "Rever e aceitar".
- [ ] **3.2** "Rever e aceitar" abre a revisão **por cima do Início**, com 24/12 em "Mudou" (14:10 → 16:20). Confirma: ficas no Início.
- [ ] **3.3** Aparece "Alterações de última hora", que cita o Art. 65.º. Toca em "Registar +1 SNC".
- [ ] **3.4** Escala, 24/12: o cartão da SNC, 60,00 €, "Vem das mudanças da escala" e "Remover deste dia". **Não removas já.**
- [ ] **3.5** Reabre a app: o cartão âmbar do Início desapareceu.

**A releitura que perde horas.** No Calendário, muda o `OFC8 LIS` de 28/12 para **dia inteiro**. Na app: Escala → "Sincronizar" →
"Sincronizar agora".

- [ ] **3.6** A mensagem diz "Escala em dia", e por baixo "1 dia veio sem horas: fica o que estava guardado". O dia continua
      09:00–17:00 e o cartão âmbar **não** volta ao Início. (Corrigido a 23/12: antes ficava preso.)

**Os serviços a que faltam horas.** Adiciona agora `easyjet-2-faltam-horas.ics` ao mesmo calendário e sincroniza.

- [ ] **3.7** Uma secção "Incertos", em cima, com 1, 3, 4 e 5 de janeiro. Não há "Corrigir ›". O dia 28/12 também lá está, com
      "a leitura veio sem horas — fica o que estava guardado".
- [ ] **3.8** Confirma. Os quatro dias ficam na Escala, e o Início e os Números abrem sem erro. É a primeira vez que a app
      guarda um serviço sem fim vindo da importação.
- [ ] **3.9** Detalhe de 5/1: a hora aparece como "— – 17:00", nunca "null".
- [ ] **3.10** **Decide:** estes quatro dias tornam incertos os limites dos 14 dias à volta ("serviço … em 7 dias, máx. 60 h").
      Está certo pela lei, mas é claro ou é ruído a mais? O aviso diz agora cada razão pelo que é: o código, as horas em falta e o
      tempo em terra que se lê de duas maneiras. (Corrigido a 23/12: dizia "sem hora de apresentação".)
- [ ] **3.11** Apaga do Calendário os dois eventos do ficheiro 2 e sincroniza. Vêm em "Deixaram de aparecer"; toca para os marcar e
      confirma. **Faz isto antes da parte 8.**

**As horas de dois voos que não batem certo.** No Calendário, muda o `EZY9912` de 27/12 para **13:00–14:35** (parte antes de o outro
chegar, às 13:20) e sincroniza.

- [ ] **3.12** 27/12 vem em "Incertos": "FNC → LIS parte às 13:00, mas o voo anterior só chega às 13:20. Entra incerto. Quando o
      calendário mudar, a app relê." Em cinzento vê-se o que mudou. **Já não abre nenhum formulário para corrigir as horas** (escolha tua, a C).
- [ ] **3.13** Confirma: o dia fica na Escala, com o limite incerto. Volta a pôr o voo às **14:00–15:35**, sincroniza e confirma: o
      limite volta a estar certo.

## 4 · Início, hoje

- [ ] **4.1** Folga: os três sinais (Escala, Validades, O mês) e o próximo serviço numa linha, com o report à direita. A frase calma
      ("Descansa…") não aparece neste dia, porque a recuperação está por conferir (4.1a); vê-se numa folga de janeiro (8.9).
- [ ] **4.1a** Antes do próximo serviço há uma linha tracejada, sem cor: "Recuperação de 36 h incerta · os códigos XGND e SBYX podem ser
      serviços". Percebe-se o que é, sem assustar? Toca nela: abre "Tenho descanso?", com o porquê e o artigo da lei.
- [ ] **4.2** Toca num número sublinhado a pontos: abre a folha com a conta e a lei.
- [ ] **4.3** Toca no serviço de amanhã: a folha sobe por cima do Início, e fechar deixa-te no Início.
- [ ] **4.4** As Validades abertas a partir do Início voltam ao Início com o ‹.
- [ ] **4.5** Depois das 18:00: o título muda para "Voo amanhã", e a linha do 4.1a fica por cima do voo. O cartão do voo já não diz
      "repouso acima do mínimo", porque a recuperação está por conferir.
      Se tiveres a app aberta às 18:00, a troca é animada.
- [ ] **4.6** A linha do dia (report, parte, chega, fim) não tem textos por cima uns dos outros, com os 4 setores.
- [ ] **4.7** A meteorologia aparece no topo, com "Meteorologia: MET Norway" por baixo dos cartões.
- [ ] **4.7a** O tempo nos três momentos que faltam ver desde novembro (precisa de rede): **na véspera, depois das 18:00** (com o 4.5),
      o terceiro número do topo é o tempo na base à hora do report de amanhã ("… às 05:45"); **em voo** (com o 8.1a), passa a ser o do
      destino ("… em OPO à chegada"); **na pernoita** (com o 8.4), aparece o tempo da cidade onde dormes.
- [ ] **4.8** Troca entre o Início, a Escala, os Números e o Perfil: o título (ou o nome) fica sempre na mesma linha, em cima, e o ecrã não salta.
- [ ] **4.9** Muda uma hora de um voo no calendário de teste e puxa o Início para baixo: aparece "A escala mudou" sem fechar a app.
- [ ] **4.10** O cartão do voo: a rota inteira no título, a margem em grande à esquerda e "Dentro do limite" à direita. Não há cidades
      por extenso nem códigos por cima da linha. As legendas leem-se bem à distância do braço, e nada corta.
- [ ] **4.11** Letra do sistema no máximo: a margem e o "Dentro do limite" não ficam um por cima do outro.
- [ ] **4.12** Na véspera do `SBYX`, num dia sem serviço: "Folga · Código novo daqui a 1 dia", com a linha tracejada por cima do próximo voo e sem a frase calma.
- [ ] **4.13** No próprio dia do `SBYX`: o título é "Código novo", com a hora e o código em grande, e não "Folga". Percebe-se o que fazer? Toca no cartão tracejado:
      abre esse dia na Escala.
- [ ] **4.14** Acrescenta um `QQAB 1000-1200` ao calendário de teste e puxa o Início para baixo: diz "1 código novo na escala", e não "Escala em dia".
- [ ] **4.15** Liga o modo de avião: por baixo do relógio aparece a pílula "Sem ligação · sincroniza ao reconectar" e o ecrã desce para lhe dar lugar. Vê-o no Início,
      na Escala, no Perfil e nas Validades: o título e os botões de cima ficam livres, e as horas do iPhone leem-se. Desliga o modo de avião: volta tudo ao sítio.
- [ ] **4.16** Com um **voo verdadeiro** no calendário (o mesmo que serve para o voo ao vivo, em "O que este guião não cobre"), nas 4 h antes da
      partida: toca no cartão "Tudo a horas". Abre por baixo dos três sinais, com a hora a que o avião aterra, a que fica pronto e a tua
      partida, e a folga em palavras. As horas batem certo com o quadro do aeroporto? Outro toque fecha.
- [ ] **4.17** Num iPhone pequeno, ao abrir, a folha sobe sozinha até a folga se ver por cima do menu. Se o avião não tem dados, o cartão não tem seta e não abre.
- [ ] **4.18** A guia, um balão de cada vez. Na tua conta, que já viu as dicas antigas, só aparece o da linha tracejada; para veres os três, usa uma conta nova.
      Na 1.ª visita, o do número sublinhado; no dia seguinte, o da linha tracejada; na 1.ª folga, o do Simular. Nunca dois no mesmo dia.
- [ ] **4.19** O balão fecha-se com "Já percebi" e também ao tocar fora dele ou ao deslizar. Tocar na linha tracejada fecha-o e abre a resposta.
- [ ] **4.20** Com o VoiceOver, o balão lê-se sozinho quando aparece, e chega-se ao "Já percebi". Com a letra no máximo, o texto não sai do balão.

## 5 · Simular

- [ ] **5.1** O botão redondo do meio abre a Simulação, com a folha do 1.º dia já aberta.
- [ ] **5.2** Escreve report 06:00 e último calço 14:00. O veredicto muda enquanto escreves e nunca fica tapado pelo teclado.
- [ ] **5.3** Com uma rota escrita, o − e o + dos setores saem e fica "pela rota".
- [ ] **5.4** Fecha o dia e toca em "＋ Juntar outro dia": aparece o repouso entre os dois.
- [ ] **5.5** Escolhe "Folga" num dia com serviço: diz "No lugar de…" e o dinheiro da troca desce.
- [ ] **5.6** Põe um report 9 h depois do fim do dia anterior: o "✕" e o motivo ficam em cima.
- [ ] **5.7** "Tirar este dia da simulação" e "Limpar a simulação" têm "Desfazer".
- [ ] **5.8** Fecha a Simulação e volta: a lista continua lá. Amanhã começa limpa.
- [ ] **5.9** A linha "Pormenores" saiu: tudo se escreve na folha do dia. Muda o tipo para "Folga" e volta a "Voo": o que escolheste em
      "Standby antes" continua lá.
- [ ] **5.9a** Num voo com report 15:00, partida 16:00, último calço 00:10 e rota LIS OPO LIS FNC LIS, toca em "Standby antes", "Casa ou
      hotel" e põe 8 horas. O aviso em cima passa a "Acima do limite" sem sair da folha, e por baixo lê-se "O máximo desce de 11 h para
      9 h". Percebe-se sem ler duas vezes?
- [ ] **5.9b** Escreve em "Começou às" 09:30: as horas passam a 5 h 30 e volta a "Dentro do limite". O teclado não tapa o campo, também no
      iPhone pequeno. Muda o report: as horas de standby mudam com ele.
- [ ] **5.9c** Toca em "Report adiado", "Sim", e escreve 12:30: o campo diz "Era às 12:30" e a frase explica que hora conta.
- [ ] **5.9d** (cabine) Em "Report dos pilotos" escolhe "Igual ao meu": o veredicto passa a ter um só máximo.
- [ ] **5.9e** Num voo com report 15:00, partida 16:00, último calço 02:30 e rota LIS PDL: diz "Acima do limite" (o PSV passa 30 min) e, por
      baixo da rota, "O último calço é a hora de PDL: 1 h a menos do que em LIS." Com a rota LIS PDL LIS a frase desaparece.
- [ ] **5.9f** Num voo com report 06:00, partida 07:00, último calço 19:30 e rota LIS LGW LIS (diz "Acima do limite"), toca em "Pausa longa em
      terra", "Sim, 3 h ou mais", e escreve 09:45 e 16:45. Escolhe "Quarto": passa a "Incerto", com o motivo por extenso, e lê-se "O máximo
      fica entre 13 h e 16 h 15". O teclado não tapa o campo, também no iPhone pequeno. Percebe-se sem ler duas vezes?
- [ ] **5.9g** No mesmo voo, "Horas de voo" diz 5 h 30 "pela pausa". Tira a pausa: volta a "Por indicar" e podes escrever. Com 14 h fica um fio
      vermelho e "Da partida ao último calço são 12 h 30."
- [ ] **5.9h** Muda "Fim do serviço" para 21:00: o repouso a seguir, no resultado, conta desde aí. Apaga-o: volta a 20:00.
- [ ] **5.9i** Escolhe "Standby Aeroporto", 06:00 às 20:00: aparecem "Há quarto ou sala para descansar" e "Dormes fora a seguir".
- [ ] **5.9j** Fecha a folha de um dia com standby antes ou com a pausa: o cartão do dia diz-o numa frase ("Pausa de 7 h em LGW, com quarto").
      Com a letra do sistema grande, a frase não se corta.
- [ ] **5.10** Simula um voo no dia do `SBYX`: diz "Incerto" e o código, e não "Dentro do limite". Percebe-se porquê, sem ler duas vezes?
- [ ] **5.11** No mesmo dia escolhe "Folga": diz "No lugar do código SBYX" e que a app não o conhece.
- [ ] **5.12** Simula um voo a 29/12 (report 09:00, último calço 14:00, LIS FNC LIS): diz "Incerto" e "a recuperação não se
      consegue conferir: falta a hora de fim ao código XGND". Percebe-se o que é "a recuperação", sem ler duas vezes?
      (Visto no computador a 24/12, em português e inglês.)

## 6 · Números

- [ ] **6.1** Dezembro em título e o total sozinho numa linha, sem cêntimos cortados; por cima, "Ganhos brutos, estimados". "De onde vem" soma o total. Em "Ano", o título passa a 2026, e não a 2027, embora a escala de janeiro já esteja lida.
- [ ] **6.2** "Extras ›" abre a folha com a SNC a 60,00 €. Não há botão de apagar.
- [ ] **6.2a** Por baixo de "Extras", a linha conta o que há nesse mês ("1 SNC · 1 dia de escritório"), e a folha tem uma linha para cada coisa que vem da escala, com o € dela. As linhas somam o total.
- [ ] **6.3** Janeiro: a doença diz "no total do mês", e no fundo da folha está quanto ela dá e a regra (art. 255.º).
- [ ] **6.4** Vista do ano: os valores cabem e os extras abrem.
- [ ] **6.5** "Limites · agora": diz "faltam", sem percentagens. As durações são todas "18 h 30", nunca "18:30".
- [ ] **6.6** Volta à Escala, 24/12 → "Remover deste dia" → confirma. A SNC sai do dia e dos Números.

- [ ] **6.7** Dezembro: por cima de "De onde vem", uma frase diz os dias dos dois códigos ("A 18 e 25 de dezembro… (XGND, SBYX)") e que faltam nestas contas se forem serviços.
      As folgas mostram dois números, com e sem esses dias.
- [ ] **6.8** Dezembro, "Pernoitas": "2 paragens noturnas · até mais … € (2 noites) se o código XGND não for um serviço em terra (Art. 39.º)". O valor à direita é só o das
      2 noites certas (num FO, +182,40 €, e até mais 182,40 €). Percebe-se o que é certo e o que fica em dúvida? Em "Ano" diz o mesmo.

O ano para partilhar (Números → Ano → "Partilhar o meu ano de voo"; a linha só aparece depois de teres pelo menos 1 h voada nesse ano):

- [ ] **6.10** Abre a folha "O teu ano": o mapa mostra a tua base a amarelo e os sítios onde foste, com o nome dos principais. A base não conta como destino, e o teu nome não aparece.
- [ ] **6.11** As horas são só as dos voos que já acabaram, e a imagem diz até que dia. São as mesmas que a linha "Voo" dos Números diz já voadas, sem as casas decimais.
- [ ] **6.12** Troca entre "Publicação" e "História": a folha não salta, e o "Partilhar" está sempre à vista.
- [ ] **6.13** Partilha uma de cada para as Fotografias: a publicação fica 1080 × 1350 e a história 1080 × 1920, nítidas, com os cantos retos e nada cortado. Abre também uma no Instagram ou no WhatsApp.
- [ ] **6.14** Com o iPhone em modo noite, a folha é escura mas a imagem continua azul-clara.

As horas já voadas (enquanto houver voos por fazer no calendário):

- [ ] **6.15** Números → Ano: a linha "Voo" diz as horas já voadas e, por baixo, quantas ficam com a escala. Percebe-se a diferença sem pensar?
- [ ] **6.16** Abre-a: o número grande é o já voado, "até" hoje. A barra tem um troço cheio e outro mais claro, e por baixo estão o total com a escala e o que falta para as 900 h.
- [ ] **6.17** No gráfico, os meses por voar são mais claros. Os destinos não têm a tua base.
- [ ] **6.18** O mesmo no mês em curso (sem as 900 h). Num mês que já acabou há um só número.
- [ ] **6.19** Depois de um voo acabar e passar o tempo de pós-voo, abre a folha outra vez: esse voo passou para o já voado.
- [ ] **6.20** Números → Ano → Repouso: por baixo da radiação lê-se "Já com a escala por voar"; no fim, os dias de folga são "até hoje" e as paragens noturnas "já com a escala". Num ano ou mês acabado, nada
  disto aparece.
- [ ] **6.21** Números → os limites → "§": a folha acaba a dizer que a app conta como serviço as esperas de menos de 3 horas entre dois serviços, e que esse número não está na lei. Lê-se bem, sem cortar? O mesmo na folha do repouso mínimo.

## 7 · Perfil e modo noite

- [ ] **7.1** O Perfil novo, em lista: em cima o teu nome, a categoria com a companhia e a cidade da base; por baixo, cartões pequenos. Percebe-se
      cada linha sem a abrir? Os cartões já não parecem grandes?
- [ ] **7.1·a** Abre cada linha e volta: Validades, Hotéis, Família, Relatórios, Mudanças da escala, Biblioteca e "O teu trabalho". O que a linha diz é o
      que a página mostra (os dias do documento, a data da pernoita, o mês dos relatórios)?
- [ ] **7.1·b** Com um documento a 30 dias ou menos, há um cartão laranja em cima e a linha das Validades diz só quantos documentos tens. Sem nada para
      tratar, não há laranja nenhum.
- [ ] **7.1·c** Face ID, Lembretes e Idioma mudam na própria linha. Com o VoiceOver, cada interruptor diz o que faz e o "Enviar" da Família ouve-se à parte.
- [ ] **7.1·e** "Guias da app", a última linha: a folha mostra os três sinais. "Os sinais da Escala" abre a Escala no mês de hoje, com o primeiro balão.
- [ ] **7.1·d** Com a letra do iPhone no máximo, as linhas crescem e nada fica cortado.
- [ ] **7.1a** Perfil → Validades. "Juntar" → Médico: a roda abre com o dia em "—", e "Guardar" sem dia diz o que falta. Escolhe um dia daqui a
      duas semanas e guarda: aparece em grande, num cartão laranja com "!".
- [ ] **7.1b** "Já renovei" nesse cartão: a roda abre na data antiga. Roda o ano para a frente e guarda: o laranja desaparece.
- [ ] **7.1c** Junta o SEP e o CRM com a mesma data em "Feito em": ficam no mesmo cartão, com a mesma data à esquerda.
- [ ] **7.1d** Toca no médico, muda a data e arrasta a folha para baixo: pergunta se queres descartar. "Continuar a editar" deixa a folha no sítio.
- [ ] **7.1e** Toca na Nota: o teclado abre, o campo fica à vista e o título da folha não sai do ecrã. Depois "Apagar" → "Desfazer" repõe-o.
- [ ] **7.1f** Num perfil de cabine, "Juntar" → "Fiz os quatro no mesmo dia" (ao fundo da lista): uma data só, e os quatro aparecem no mesmo cartão.
- [ ] **7.1g** Perfil → Hotéis, sem nenhum guardado: o título "Hotéis", uma frase, e um cartão tracejado "Falta o hotel" do Porto a 26/12.
- [ ] **7.1h** "Guardar o hotel": escreve um nome comprido, um telefone teu e uma nota. O teclado abre, o campo tocado fica à vista e o título não sai do
      ecrã. Guarda: o cartão fica da cor do repouso, com o nome inteiro, "Ligar" e "Mapas". Em cima aparece "3 dias" em grande.
- [ ] **7.1i** "Ligar" pergunta se queres ligar para o número. "Mapas" abre os Mapas. Toca no cartão → "Caminho para o aeroporto" abre as direções.
- [ ] **7.1j** Na folha, "Juntar outro": o novo passa a ser o atual e o antigo fica em "Outro hotel". "Apagar" → "Desfazer" repõe-o.
- [ ] **7.1k** "Juntar" (em cima, à direita) e escreve "Londres": aparecem os cinco aeroportos. Arrasta a folha para baixo a meio: pergunta se descartas.
- [ ] **7.1l** No Início, toca na pernoita a 26/12 (ou na véspera): a folha abre a mostrar o hotel, e não o formulário.
- [ ] **7.1m** Num dia com voo na escala, Perfil → "Enviar", na linha da Família: a folha abre com a imagem. "Enviar" abre a partilha do
      iPhone. Fecha-a sem enviar: a folha continua aberta, e na página da Família não aparece nenhum link.
- [ ] **7.1n** Envia para ti próprio: a imagem diz a cidade em português, o link abre a página ao vivo, e a Família mostra "Links a funcionar" com a hora.
- [ ] **7.1o** Envia o mesmo voo outra vez: a folha diz "o mesmo link", e continua a haver uma só linha.
- [ ] **7.1p** Num dia sem voo: "Hoje não tens voo" e o próximo voo num cartão tracejado. Em modo de avião, "Enviar" diz que não há ligação.
      No dia do `SBYX`: diz o código, e não "Hoje não tens voo".
- [ ] **7.1q** A imagem nova: cartão azul com a hora em grande e a perna por baixo. Vê-a no WhatsApp, em pequeno na conversa: lê-se a hora sem abrir?
- [ ] **7.1r** A página nova já está publicada: num dia com voo, abre o link antes de partir ("Ainda não partiu"), no ar e depois de aterrar. **Num voo que sai atrasado, vê se diz "No ar" ainda no chão**; se disser, aponta a hora.
- [ ] **7.1s** O menu novo, nas quatro abas: a cápsula com os quatro nomes e o círculo "Simular". Lê-se como menu, ou parece mais um cartão? As abas têm espaço para o dedo?
- [ ] **7.1t** Perfil → Validades: a cápsula encolhe para um círculo, abre-se "Validades · N documentos" e o círculo preto passa a "Juntar". O movimento é fluido? Toca no
  círculo da esquerda: volta ao Perfil e as abas reaparecem.
- [ ] **7.1u** O círculo preto em cada página: Hotéis "Juntar", Família "Enviar", Biblioteca "Procurar" (o teclado abre), Relatórios "Fazer" (sobe uma lista), Mudanças da escala "Prova" (com um caso à espera). Nenhum faz nada definitivo ao primeiro toque.
- [ ] **7.1v** Desliza até ao fundo em cada aba e em cada página: a última linha fica toda acima do menu. Repete de noite.
- [ ] **7.1w** Definições do iPhone → Acessibilidade → Movimento → Reduzir movimento: o menu muda sem deslizar. Com o VoiceOver, o círculo da esquerda diz "Voltar: Perfil" e as abas escondidas não se ouvem.
- [ ] **7.1x** Põe a letra do iPhone no máximo: os nomes no menu não ficam cortados.
- [ ] **7.1y** Perfil → Relatórios: abre no último mês completo, com os serviços, as horas de voo e os setores, e por baixo os serviços um a um. Toca na pílula do mês: a folha
      "Que período?" abre, escolhe outro mês e os números mudam. Toca em 2025, no fim da lista: aparecem os meses desse ano.
- [ ] **7.1z** Toca no círculo "Fazer" e escolhe "Registo de tempos": a folha pede o nome e o número (usa um nome inventado). "Fazer o PDF" abre a partilha do iPhone. Abre o
      ficheiro: os serviços, as horas e as somas são os do ecrã. Fecha a partilha: nenhum cartão abre sozinho por baixo.
- [ ] **7.1au** O papel do registo: o mês em título, só a preto, uma linha por serviço com o início e o fim, os dias sem serviço por baixo e a assinatura no fim. A folha é A4, as
      margens são iguais dos dois lados, a letra é a da app e lê-se sem ampliar? Num serviço cujas horas mudaram no calendário depois do voo, a linha diz "Hora corrigida".
- [ ] **7.1av** Faz o registo de um ano inteiro (toca no ano): a segunda folha começa com o cabeçalho da tabela e com margem em cima, nenhuma linha fica partida ao meio, e a
      declaração está na mesma folha das somas. Se tiveres impressora, imprime uma folha: a letra mais pequena lê-se?
- [ ] **7.1aa** Escolhe o mês a decorrer: diz "até hoje", e uma frase diz quantos serviços ainda não fizeste. No PDF não aparece nenhum deles.
      Por cima da lista, uma frase diz o dia e o código que a app não conhece: logo de início o `XGND` de 18/12 e, depois de passar o dia 25, também o `SBYX`. No PDF, a
      frase está por cima da declaração e só diz os dias. Lê-se antes de fazeres o papel? Se avisares a CrewPact na Escala, a frase passa a "Já avisaste a CrewPact."
- [ ] **7.1ab** "Fazer" → "Escala em tabela": o ficheiro abre no Numbers ou no Excel com uma coluna por campo (data, serviço do dia, tipo, rota, horas)?
      Se vier tudo numa coluna só, aponta-o, e diz que região tem o telemóvel e em que programa abriste.
      Depois de passar o dia do `SBYX`, há uma linha "código por conhecer (SBYX, …)" com os setores e os minutos vazios.
- [ ] **7.1at** Perfil → "A tua conta" → "Exportar (RGPD)": a partilha do iPhone abre. Guarda em Ficheiros e procura no texto um hotel e uma validade teus: estão lá.
- [ ] **7.1ac** Com uma SNC por reclamar, o cartão laranja está em cima e abre "Mudanças da escala" nesse caso. Sem nenhuma, os Relatórios não falam delas: abrem-se do Perfil.
- [ ] **7.1ad** "Mudanças da escala": o topo diz quanto há por reclamar e o caso mais recente está aberto a laranja, com o que estava riscado e o que passou a ser. Percebe-se sem explicação?
- [ ] **7.1ae** "Confirmar" → responde "Não" às duas: a folha não salta e "Fazer a prova" acende. Faz o PDF (nome inventado): leva só aquele caso, com
      o dia em título e o antes e o depois lado a lado, e num SNC não fala do RDF. Fecha a partilha: o cartão diz "prova feita hoje" e onde se entrega.
- [ ] **7.1af** "Pôr X € no mês" e depois "Desfazer" no aviso: o caso vai e volta. Nos Números, os Extras desse mês sobem e voltam a descer.
- [ ] **7.1ag** Noutro caso, responde "Sim" a uma pergunta e tira-o da lista: o valor do topo desce e ele fica em "Não se aplicam". Fecha a app e reabre: continua lá.
- [ ] **7.1ah** Perfil → "O teu trabalho" → "Mudar ou corrigir": abre a página "Companhia" com um cartão (a companhia, a categoria, a cidade e "desde…") e o
      calendário da escala por baixo. O círculo preto diz "Juntar". Percebe-se o que fazer sem explicação?
- [ ] **7.1ai** "Juntar" → easyJet → a outra função (cabine, se a conta de teste é de piloto) → as respostas todas, com um mês antes da tua entrada: antes de
      gravar, uma frase diz que meses mudam. Grava: ficam dois cartões, com "AGORA" no de cima. Nos Números, um mês desses conta com a outra função.
- [ ] **7.1aj** Toca no cartão de baixo, muda o mês e guarda: o de cima não mexe. Volta a tocar nele → "Tirar da lista": o aviso diz como ficam os meses.
      Lê-se até ao fim antes de desaparecer? "Desfazer" repõe o cartão.
- [ ] **7.1ak** Abre "Juntar", responde a uma pergunta e arrasta a folha para baixo: pergunta se queres descartar. Em modo de avião, "Juntar" diz que não
      gravou e as respostas continuam lá.
- [ ] **7.1al** Perfil → "O teu trabalho": não há botão preto e o nome da página vai até à margem. Volta ao Perfil: o "Simular" reaparece. O movimento é limpo
      nos dois sentidos, ou o botão parece piscar?
- [ ] **7.1am** Relatórios: os três papéis fazem-se no "Fazer" do menu. Encontra-los sem pensar? A lista sobe do botão, tocar fora fecha-a, e tocar num serviço da
      página abre a folha dele. Nas Mudanças da escala, o cartão laranja
      diz "falta confirmares" e abre-se ao tocar nele ou na "Prova".
- [ ] **7.1an** Em Mudanças da escala, com um só caso: responde "Sim" a uma pergunta e tira-o da lista. O botão "Prova" sai; toca em "Desfazer" e ele volta.
- [ ] **7.1ao** "O teu trabalho" → "Mudar ou corrigir" → "Juntar" → "Companhia": a easyJet escolhe-se; a Hi Fly, a Ryanair, a Jet2, a Volotea e a Wizz estão em "Em
      breve" e tocar nelas não faz nada. (Na Expo Go, a TAP escolhe-se, com a etiqueta TESTE: é só para os ensaios.)
- [ ] **7.1ap** Perfil → Biblioteca: a lei, o teu acordo e os textos cabem quase num ecrã. Toca em "Mudanças e folgas": a folha mostra os valores da tua categoria.
- [ ] **7.1aq** Nessa folha, toca numa regra: o valor em grande, como se conta e, nalgumas, um exemplo. "‹" volta ao assunto e "Fechar" fecha tudo. "Abrir o texto
      oficial" abre o navegador no texto certo.
- [ ] **7.1ar** "Procurar" no menu: o teclado sobe já com o cursor no campo. Escreve "folga", depois "SNC" e depois "xyz". Os resultados leem-se por cima do teclado?
- [ ] **7.1as** Muda o idioma para inglês e volta à Biblioteca: está tudo em inglês. Muda a categoria em "O teu trabalho": os valores mudam.
- [ ] **7.2** "A tua conta": cada folha abre depois de a primeira fechar, sem prender o ecrã.
- [ ] **7.2a** "Palavra-passe": com o teclado aberto vês o título, o campo onde escreves e o "Guardar". Uma palavra-passe atual errada diz "Essa palavra-passe não está certa."; com a certa, a folha
      fecha e aparece "Palavra-passe mudada". "Seguinte" no teclado passa ao campo a seguir.
- [ ] **7.2b** Na mesma folha, "Não tens? Recebe um código por e-mail": o código chega, e o iPhone sugere-o por cima do teclado. Ao 6.º dígito o cursor passa à palavra-passe nova.
- [ ] **7.2c** "E-mail" (conta de teste): palavra-passe, e-mail novo, "Enviar código". O 6.º dígito entra sozinho, e "A tua conta" passa a mostrar o e-mail novo.
- [ ] **7.2d** "Apagar conta", sem ir até ao fim: vês três datas, "Exportar os teus dados" abre a partilha por cima da folha, e o botão vermelho só se acende com a palavra-passe e "APAGAR" escritos.
- [ ] **7.3** "O teu trabalho" → Contrato, Base e "Na easyJet desde": as páginas novas abrem, e a roda do mês funciona.
- [ ] **7.4** **Com a app aberta**, passa o iPhone a escuro (Definições → Ecrã e brilho). A troca é imediata.
- [ ] **7.5** Em escuro, percorre os quatro separadores, a Simulação, as Validades e a folha de um serviço.
      Procura letras que não se leem e peças que ficaram claras.
- [ ] **7.6** Troca de claro para escuro com uma folha aberta: muda tudo, sem fechar.
- [ ] **7.7** Letra do sistema no máximo: os títulos das folhas partem em duas linhas e o "Fechar" fica no sítio.
- [ ] **7.8** Movimentos reduzidos ligados: nada desliza, e nenhum conteúdo desaparece.
- [ ] **7.9** VoiceOver na Simulação: ao mudar as horas, ouve-se o veredicto novo uma vez.

### A app fechada (2026-12-24)

Na Expo Go não há Face ID: onde aqui se lê "Face ID", o iPhone pede o código do telemóvel.

- [ ] **7.10** Perfil → liga o Face ID. Fecha a app de todo e abre-a: "Bloqueada", três cartões fechados num monte, "Outra forma" e o círculo "Abrir". O iPhone
      pede logo o código. Percebe-se que está fechada e como se abre? (Se o "Abrir" não se perceber logo, há a B, com o botão por extenso.)
- [ ] **7.11** Escreve o código: as palavras saem, os cartões vão para os sítios e aparece a app. É fluido, sem saltos? (Um instante escuro antes de tudo já se
      conhece: acerta-se na versão instalada.)
- [ ] **7.12** Fecha e abre outra vez, e cancela o pedido: nada abana e continua "Bloqueada". "Abrir" volta a pedir.
- [ ] **7.13** "Outra forma": uma palavra-passe errada diz "Essa palavra-passe não está certa."; a certa abre a app. Repete com "Recebe um código por e-mail": ao
      6.º dígito entra sozinho. Pede o código, volta à porta e entra outra vez em "Outra forma": diz "Escreve o código que te enviámos", sem mandar outro.
      "Sair da conta" está aqui, no fundo, e pergunta antes de sair.
- [ ] **7.14** Com a app aberta, desliza para o multitarefas: vê-se o ecrã fechado e não a tua escala. Volta logo: não pede nada. Repete com uma folha
      aberta (toca num serviço): a folha também fica tapada. **Este é o que só o iPhone confirma.**
- [ ] **7.15** Abre a Simulação e deixa a app mais de 5 minutos. Ao voltar está bloqueada; depois de abrir, estás no ecrã onde estavas, com a Simulação fechada.
- [ ] **7.16** Mais de uma hora depois de usares a app, liga o modo de avião e abre-a: abre logo, com a tua escala. (Antes ficava quase um minuto à espera e podia
      pedir-te para entrares.) Com o bloqueio ligado, a faixa "sem ligação" não aparece por cima do ecrã fechado.
- [ ] **7.17** Ainda em modo de avião: Perfil → "A tua conta" → "Sair da conta" → "Sair". Fecha a app e abre-a: fica no ecrã de entrar. Liga a rede e entra: a escala está lá.
- [ ] **7.18** Só com uma conta descartável: Perfil → "A tua conta" → "Apagar conta", e entra outra vez. Vês os dias que faltam em grande, o que acontece se não
      fizeres nada (laranja) e se a mantiveres. "Manter a minha conta" abre a app com tudo no sítio.
- [ ] **7.19** No ecrã fechado, com o VoiceOver, ouve-se "Bloqueada", "Outra forma" e "Abrir com…", e nada do que está por baixo. Com a letra no máximo nada fica
      cortado, e de noite os cartões do monte distinguem-se do fundo.
- [ ] **7.20** Só com duas contas de teste: com o bloqueio ligado na primeira, sai da conta e entra com a segunda. Não aparece o ecrã fechado, nem mudanças da
      escala da primeira por rever.

---

## 8 · Abrir a app uma vez por dia

O Início segue o relógio, por isso estes estados só aparecem no próprio dia. Basta abrir e comparar.
Só valem se tiveres feito o 3.11.

(Tabela refeita a 24/12 com o que o Início mostrou no computador, com o calendário de teste e o passo 3 feito. A de 23/12 tinha
respostas de "Tenho descanso?" que o Início então não mostrava. Desde 26/12, uma resposta "incerta" tem uma linha própria: 8.3a e 8.5a.)

| | Quando | O que o Início mostra |
| --- | --- | --- |
| **8.1** | 24/12, antes das 05:45 | "Dia de voo · Report às 05:45", "1 h 10 de margem · Dentro do limite · PSV 10 h 35 de 11 h 45", e a linha "Código novo · SBYX · amanhã · 06:00–14:00 · pode ser um serviço" |
| **8.1a** | 24/12, durante o voo | "1 h 10 de margem no PSV", com o limite às 17:30 |
| **8.2** | 24/12, à noite: "Dia fechado" | "PSV de hoje 10 h 35" e o cartão "Repouso · na base": "o dia fechou dentro dos limites · 16:50 fim de serviço · mínimo 12 h · 04:50 cumpre-se". Continua a linha do código novo |
| **8.3** | 25/12: o dia do SBYX | "Código novo · A app não o conhece · 06:00 SBYX 14:00", "Pode ser um serviço · os limites e o repouso ficam incertos · avisa a CrewPact na Escala" |
| **8.3a** | 25/12, depois das 18:00 | "Voo amanhã", com a linha tracejada "Repouso incerto · o código SBYX, de hoje, pode ser um serviço" por cima do voo. Ao tocar: "Tenho descanso?", com o porquê |
| **8.4** | 26/12, depois das 09:30: a pernoita no Porto | "Pernoita" e o cartão "Repouso · fora da base": "falta na escala a viagem de OPO para LIS", "09:30 fim de serviço · mín. 10 h ou mais · 19:30 no mínimo" |
| **8.5a** | 29/12, depois das 18:00 | "Standby amanhã", com a linha "Recuperação de 36 h incerta · falta a hora de fim ao código XGND, de sexta 18" |
| **8.5** | 30/12, às 10:00 (depois da assistência das 05:00–09:00, antes do report das 13:00) | "O limite de hoje · Incerto · margem 6 h 05 a 8 h 05 · PSV 4 h 55 de 11 h a 13 h" |
| **8.6** | 7/1, à noite | O aviso vermelho "✕ Tenho descanso? · Não · 10 h 20 (mín 12 h)". Ao tocar: "Repouso antes do report · 10 h 20 / mín 12 h · −1 h 40" |

- [ ] **8.7** 26/12 (corrigido a 25/12, REP-8): o cartão do repouso já não dá "20:30 no máximo" por causa do `SBYX`. Diz que falta na
      escala a viagem de OPO para LIS e deixa o máximo em aberto ("19:30 no mínimo"). Percebe-se o que tens de fazer?
- [ ] **8.7a** (Decidido a 26/12: tem um lugar no Início, a linha do 4.1a, do 8.3a e do 8.5a.) Vês sempre só uma linha por motivo, e o motivo certo?
- [ ] **8.8** 29 e 31/12, durante o dia: o Início passa ao fecho do mês. A linha "Pernoitas · 2 a 4 noites" tem os dois valores (num FO, 182,40 € a 364,80 €), e por baixo
      das parcelas está a frase do `XGND`.
- [ ] **8.9** De 1 a 6/1, numa folga: sem nada por conferir, a frase calma ("Descansa…") volta e não há linha tracejada.

---

## 9 · À parte, com uma conta de cabine

- [ ] **9.1** Importa o ficheiro 1. Depois, no Calendário, muda o último voo de **ontem** (`EZY9904`) para **14:20–15:40**,
      sincroniza e confirma.
- [ ] **9.2** Perfil → "Mudanças da escala": o selo "RDP · incerto" e o valor com "até", fora do total.
- [ ] **9.3** Auditoria do mês: "até X €", com a frase de a correção ter sido vista depois do dia do serviço.
- [ ] **9.4** Escala: num dia com uma SNC registada, o cartão dela tem "A prova da mudança · Fazer o PDF". Tocar abre "Mudanças da escala" nesse caso,
      e o ‹ volta ao dia. (Também existe para pilotos.)
- [ ] **9.5** Só com um voo verdadeiro que se atrase 2 h ou mais: o aviso "Possível RDP" abre a folha dele, com o valor "até", a regra e o
      formulário RDF. Sem a mudança guardada, não há botão.
- [ ] **9.6** Escala e Números de dezembro: "4 pernoitas", sem intervalo. Na cabine, um código num só dia do meio não tira noites à estadia (Cl. 56.ª), e "Pernoitas" cita
      essa cláusula.

## 10 · À parte, a primeira vez (conta nova)

Precisa de um e-mail de teste que nunca entrou. Na Expo Go, a permissão é a da própria Expo Go: desliga-a antes, em Definições → Expo Go.

Refeita a 23/12 (a opção B): 5 ecrãs, no aspeto do Início.

- [ ] **10.1** O primeiro ecrã mostra um dia de exemplo e pede só o e-mail. Com o teclado aberto, o exemplo recolhe-se e o botão vê-se.
      Depois do código, segue logo para "Liga a tua escala": já não pede o nome nem mostra "Conta criada".
- [ ] **10.2** "Ligar ao calendário" e recusa. A explicação aparece por cima do botão, que passa a "Abrir as Definições". A app **não**
      salta sozinha para as Definições.
- [ ] **10.3** Liga a permissão e volta. Se o iPhone não tiver fechado a app, ela segue sozinha para a escolha do calendário.
- [ ] **10.4** Se o iPhone fechou a app, abre-a: volta a "Liga a tua escala". Nada se gravou ainda.
- [ ] **10.5** Na escolha do calendário, sai da app, cria um calendário novo no iPhone e volta: ele já está na lista.
- [ ] **10.6** Com o calendário do guião: "Confirma quem és" já traz easyJet e Lisboa, com o visto. Falta dizer piloto ou cabine, a
      categoria, o contrato e a data. O "Guardar e entrar" só acende com tudo respondido.
- [ ] **10.7** Ao entrar, os serviços, as férias e a doença já estão na Escala, sem mais nenhuma confirmação.
- [ ] **10.8** Não há boas-vindas nem Face ID nesta abertura. Fecha a app e volta a abri-la: por cima do
      Início sobe uma folha, "Abrir com o Face ID?". Toca em "Ligar" e cancela o pedido do iPhone: a folha fica, sem dizer que falhou.
      Liga-o ou toca em "Agora não"; não volta a perguntar. (Na Expo Go, o iPhone pede o código do telemóvel em vez da cara.)
- [ ] **10.9** Noutra conta, "Agora não": respondes a tudo à mão e entras. O Início mostra "Liga a escala".
- [ ] **10.10** Perfil: em cima diz "O teu perfil". Escreve o nome em "A tua conta" e confirma que a categoria e o contrato continuam certos (era um erro).
- [ ] **10.11** Com o VoiceOver ligado, cada passo novo diz o título, e um erro é lido.

## 11 · A app deixou de ler a escala

Com a escala do guião já importada. Na Expo Go, a permissão é a da própria Expo Go.

- [ ] **11.1** No Calendário do iPhone, apaga o calendário "CrewPact Guião" e volta à app. Numa folga: o cartão âmbar "O calendário da
      escala desapareceu", com a data da última leitura, e a frase calma já não aparece.
- [ ] **11.2** "Escolher o calendário" abre a escolha. Escolhe outro: o cartão desaparece do Início.
- [ ] **11.3** Num dia de voo: em vez do cartão, a linha "A escala parou de atualizar", por cima do cartão do voo. Tocar explica e
      pergunta primeiro.
- [ ] **11.4** Definições → Expo Go → desliga os Calendários. A app diz "A app já não lê a tua escala", e o botão abre as Definições.
- [ ] **11.5** Com a letra do sistema no máximo, o texto do cartão lê-se inteiro.
- [ ] **11.6** Entra na mesma conta noutro telemóvel, se tiveres um: "Liga a escala neste telemóvel".

**Faz esta parte no fim de tudo**, porque apaga o calendário de teste.

## 12 · Trocar de telemóvel (faz esta antes da 11)

O `supabase/user-items.sql` já foi corrido no Supabase (2026-12-24). Precisa de rede. Com a conta de teste do guião.

- [ ] **12.1** Com um documento nas Validades, um hotel e um caso respondido nas Mudanças da escala, espera uns segundos. No Supabase, em
      Table Editor → `user_items`, estão lá as linhas, e nenhuma fala de doença ("sick").
- [ ] **12.2** Apaga a Expo Go do iPhone, instala-a outra vez, abre a app e entra na mesma conta. O documento, o hotel, o caso e as férias
      voltaram. A app pede o calendário outra vez.
- [ ] **12.3** Em modo de voo, muda a nota de um hotel. Desliga o modo de voo e espera uns segundos: a linha no Supabase tem a nota nova.
- [ ] **12.4** Apaga o hotel. No Supabase a linha fica com `deleted` ligado e sem dados. Fecha e abre a app: não volta.
- [ ] **12.5** Sai da conta e entra com outra conta de teste: não aparece nada da primeira. Volta à primeira: está tudo lá.

## 13 · Com o VoiceOver e com a letra no máximo

VoiceOver: Definições do iPhone → Acessibilidade → VoiceOver. Um toque lê, dois toques abrem, deslizar para o lado passa ao elemento seguinte.

- [ ] **13.1** Perfil → A tua conta → Sair da conta: ouves a pergunta e chegas a "Cancelar" e a "Sair".
- [ ] **13.2** Na mesma folha, abre "Palavra-passe": chegas aos dois campos, cada um diz o nome, e ao "Fechar". O gesto de sair (dois dedos, a desenhar um Z) fecha a folha.
- [ ] **13.3** Entrar com um código (conta de teste): chegas ao campo, que diz "Código de 6 dígitos", e consegues escrever.
- [ ] **13.4** No Início, o cartão do voo lê a rota como "LIS, OPO", sem dizer "seta".
- [ ] **13.5** Na folha de um serviço, cada linha diz o nome e o valor de uma vez ("PSV máximo: 11 h 45"). O gesto de sair fecha a folha.
- [ ] **13.6** Na Escala, cada dia diz o dia da semana, o número e o que tem. Em Números → Voo, o gráfico lê-se numa só frase, que diz o que ainda está por voar.

- [ ] **13.12** Em "O teu ano", a imagem lê-se numa só frase: o ano, os dias, as horas, os destinos e os setores.

Letra: Definições → Acessibilidade → Ecrã e tamanho do texto → Texto maior, no máximo.

- [ ] **13.7** Percorre o Início, a Escala, a folha de um serviço, os Números e o Perfil: a letra cresce e nada fica cortado com "…".
- [ ] **13.8** Em "Rever a escala", o botão "Confirmar … serviços · +… €" lê-se inteiro.

- [ ] **13.10** Abre a Biblioteca, a folha de um limite ("PSV até às …") e "Guias da app": as explicações crescem mais do que os números e os botões, e leem-se até ao fim a deslizar.
- [ ] **13.11** Perfil → O teu trabalho → Antiguidade: a explicação está dentro da parte branca, a página desliza até à roda da data, e o "Guardar" vê-se.

Sem nada ligado:

- [ ] **13.9** Em Números → Voo, os dias por baixo do gráfico são 1, 5, 10, 15, 20, 25 e 30. No Perfil não há seta ao lado do nome.

## O que este guião não cobre

- **Só na versão de teste instalada (dev build):** tocar numa notificação, ler um PDF e o Face ID.
- **O voo ao vivo** (atrasos, os três anéis a fechar): os números de voo são inventados. Para o ver, põe no calendário um voo
  público de amanhã, tirado do quadro de partidas do aeroporto. Com um voo atrasado, fecha a app e
  volta a abri-la depois da hora planeada de chegada: tem de continuar em "Atraso", não em "Dia fechado".
- **A SNC de 60 € a 240 €:** só existe de abril a outubro.
- **As 900 h de voo do ano em dúvida** (a folha "Voo" a dizer "incerto · até") e **os outros motivos das pernoitas** (o regresso no mesmo dia, a ida à base e a
  volta, um voo ou posicionamento): a escala de teste não chega lá. Estão nos testes e foram vistos no ensaio do computador, menos o último.
- **Os "2 dias locais duas vezes por mês"** (ORO.FTL.235(d)): a app só os confere nos meses que a escala cobre por inteiro, com serviços
  antes e depois, e a escala de teste não chega a tanto. Desde 2026-12-25 um mês de férias ou parado não dá aviso; um repouso comprido com
  folgas simples à volta, ou uma folga de 2 dias que passa de um mês para o outro, dá "Incerto · … 1 a 3 recuperações com 2 dias locais
  livres, conforme se conte", e a dica acaba em "A app conta por mês do calendário. Confirma com a companhia." Está nos testes e nas sondas
  do computador. Se o vires na tua conta de teste, diz-me se a frase se percebe à primeira.
- **iPhone pequeno (375 pt)** e Android.

## No fim

Apaga o calendário "CrewPact Guião" (se não o fizeste na parte 11), a linha do SBYX em `code_reports` e volta a ligar o teu calendário de teste.
