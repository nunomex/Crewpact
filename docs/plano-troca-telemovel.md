# Plano: trocar de telemóvel sem perder nada

**Estado: aprovado pelo Nuno e no código (2026-12-24). O Nuno correu `supabase/user-items.sql` no Supabase no mesmo dia.** Falta ver
com a app verdadeira (parte 12 de `docs/verificacao-iphone.md`).
Origem: achado 3 de `docs/auditoria-percurso.md`.

## O problema

Num telemóvel novo, a escala e o perfil voltam, porque estão na conta. O resto fica no telemóvel antigo e perde-se:

- os casos por reclamar e o registo das mudanças da escala, que são a prova de um SNC ou de um RDP e não se conseguem refazer;
- as validades dos documentos;
- os hotéis, com o telefone e a nota;
- as férias, os SNC, os RDP e as folgas trabalhadas que entram nas contas do mês.

A app não avisa que isto acontece.

## O que passa para a conta e o que fica no telemóvel

| Dados | Para onde | Porquê |
| --- | --- | --- |
| Mudanças da escala e casos por reclamar | **Conta** | São a prova, com a hora a que a app viu a mudança. Perdidos, não voltam. |
| Validades dos documentos | **Conta** | Custam a escrever. Já hoje são só datas e números, sem fotos nem ficheiros. |
| Hotéis | **Conta** | São úteis logo na primeira pernoita com o telemóvel novo. |
| Férias, SNC, RDP e folgas trabalhadas | **Conta** | Sem eles, os meses passados mudam de valor. |
| **Dias de doença** | **Telemóvel** | São um dado de saúde. A regra do projeto é não guardar saúde. Ver a decisão 1. |
| Nome e número que vão nos PDF | Telemóvel | Escrevem-se outra vez em segundos. Não se guarda o que não faz falta. |
| Calendário escolhido, lembretes, Face ID, guias já vistas | Telemóvel | São deste telemóvel. A primeira vez volta a perguntar pelo calendário. |
| Links da chegada para a família e voo ao vivo | Telemóvel | Duram horas. Deixam de interessar no dia seguinte. |
| Resumos das horas e códigos por conhecer | Telemóvel | A app volta a calculá-los a partir da escala e do calendário. |

## O que muda para o tripulante

- **Nada para fazer.** Entra na conta no telemóvel novo e está tudo lá.
- **Sem rede funciona como hoje.** Grava-se primeiro no telemóvel e envia-se quando houver ligação, como já acontece com a escala.
- **Dois telemóveis ao mesmo tempo:** cada documento, hotel ou caso é guardado à parte. Se o mesmo for mudado nos dois, fica a mudança mais recente.
- **Apagar a conta apaga tudo**, no fim dos 7 dias, como a escala.
- **A cópia "Exportar os teus dados"** já inclui tudo isto. Não muda.

Não proponho um botão para ligar e desligar. A escala, que diz mais sobre a pessoa, já está na conta, e um botão deixaria uns dados a salvo e outros não.

## Porque não a cópia do iCloud

A biblioteca que guarda os dados no telemóvel deixa-os fora da cópia do iCloud. Podia mudar-se na versão instalada, mas só ajudava quem
fizesse a cópia e ficasse no iPhone, e trazia os dados do dia da cópia, não os de hoje.

*(Corrigido a 2026-12-24: a primeira versão deste plano dizia que os dados no telemóvel estão cifrados pela app. Não estão: essa cifra
está desligada desde julho, porque bloqueava a app no iPhone. Protege-os a cifra do próprio iPhone, com o código do telemóvel. Uma cifra
nativa só é possível na versão instalada.)*

## O que a app e a política de privacidade têm de passar a dizer

Hoje a app promete o contrário em três sítios. Mudam na mesma versão em que os dados passam para a conta:

| Onde | Hoje | Passa a |
| --- | --- | --- |
| Validades | "Fica só no teu telemóvel. Nenhuma foto, nenhum ficheiro." | "Fica guardado na tua conta. Nenhuma foto, nenhum ficheiro." |
| Hotéis, na folha | "Guardado só no teu telemóvel" | "Guardado na tua conta" |
| Hotéis, no fundo da página | "O nome, o telefone e a nota ficam só neste telemóvel." | "O nome, o telefone e a nota ficam guardados na tua conta." |

A política de privacidade tem de dizer que estes dados ficam na conta, para quê, durante quanto tempo e como se apagam.
**Não li a política atual** (a proteção de privacidade deste PC recusou a leitura), por isso não sei o que já lá está.
Fica para as "leis" e tem de estar pronta antes do lançamento.

**Perguntas para o advogado:**

1. A data de validade do certificado médico conta como dado de saúde? A app guarda a data, nunca o resultado do exame.
2. As validades e os hotéis têm uma nota livre. Chega pedir ao tripulante que não escreva lá nada de saúde?

## O que fazes tu

1. Colar um ficheiro SQL no painel do Supabase e carregar em "Run", uma vez. Escrevo-o e explico cada parte antes.
2. No fim, com o iPhone: entrar com a conta de teste, sair, apagar a app, instalar de novo e ver se volta tudo.

Não há planos pagos novos nem nada para publicar no servidor além desse SQL.

## Por que ordem

1. O teste primeiro: juntar o que está no telemóvel com o que vem da conta, sem perder nem duplicar.
2. O SQL, que corres tu.
3. As mudanças da escala e os casos, que são o que não se consegue refazer.
4. As validades, os hotéis e os eventos do mês.
5. Os textos da app, o guião do iPhone e a lista para as leis.

Se a tabela ainda não existir, ou se o envio falhar, a app continua a funcionar só com o telemóvel, como hoje.

## O que o Nuno decidiu (2026-12-24)

1. ~~Os dias de doença ficam só no telemóvel?~~ **Sim, do Nuno.** Num telemóvel novo, os dos últimos 12 meses voltam a ser lidos do
   calendário, se ainda lá estiverem, quando se revê a escala. Os mais antigos não voltam, porque a doença não se escreve à mão na app, e
   o valor desses meses sai diferente. *(Corrigido: a primeira versão dizia que se registavam outra vez.)*
2. ~~Aprovas o resto do plano?~~ **Aprovado pelo Nuno.**

---

## Para quem constrói

- **Uma tabela nova**, `user_items`: `user_id`, `kind` (`rosterlog`, `claim`, `validity`, `hotel`, `ae_event`), `item_id`, `data` (jsonb),
  `updated_at`, `deleted`. Chave: (`user_id`, `kind`, `item_id`). Uma linha por item, e não um bloco por tipo, para dois telemóveis não se
  apagarem um ao outro.
- **Quem vê o quê:** RLS ligada, uma política `for all` com `auth.uid() = user_id` no `using` e no `with check`, como em `duties`.
  `user_id` → `auth.users(id) on delete cascade`, para sair com a conta (e não `profiles`, para não depender de o perfil já ter sido criado). A app
  só tem licença para ler, juntar e mudar; apagar linhas a sério, só com a conta. Limite de tamanho no `data` e lista fechada no `kind`, por `check`.
- **Doença fora por construção:** o envio filtra `sickDays` num só sítio, com teste, e um `check` na tabela recusa esse tipo.
- **Módulo puro** `data/itemsSync.js` com golden (`test:itemsync`): o telemóvel lembra-se da assinatura do que a conta confirmou; mudou num lado,
  vale esse; mudou nos dois, a mais recente. O apagado fica marcado (`deleted`, sem dados) para não voltar noutro telemóvel. Só se apaga na conta
  o que alguém apagou com a app aberta: um ficheiro local estragado volta da conta.
- **Rede** `data/userItems.js` · **ligação à app** `hooks/useItemSync.js` (só depois de `itemsUid` dizer de quem são as listas).
- **Uma leitura falhada não é "não há nada":** a leitura devolve erro ou lista, nunca `[]` nos dois casos.
- **Identificadores:** o `id` local não serve de chave, senão o mesmo dia de férias lido em dois telemóveis contava duas vezes. O documento usa o
  tipo (os que podem ser vários, o tipo e o `id`), o evento o dia e o tipo, o hotel o aeroporto, o caso a chave de `cp_claims_`, a mudança o `id`.
  O limite de 400 mudanças mantém-se no telemóvel; na conta ficam todas.
- **Primeira abertura desta versão:** o que já está no telemóvel conta como pendente e segue para a conta.
- **O que não se toca:** a cifra local (`data/secureStorage.js`), a limpeza por utilizador (`data/accountPurge.js`) e a escala.
- **Revisão:** segue o desenho da tabela `duties`, por isso não peço uma sessão de arquitetura à parte. A segurança revê-se com o Opus,
  incluindo tentar ler e escrever dados de outra conta de teste.
