# CrewPact — Design System

> O canon visual **executável**. Quando o código e este documento divergem, um dos dois está errado — reconciliar é obrigatório (mesma regra da Constituição).
> Companions: [motion-design-system.md](motion-design-system.md) (movimento) · [living-interface.md](living-interface.md) (os estados do Início) · [auditoria-ux.md](auditoria-ux.md) (as 43 correções UX, todas aplicadas).
> Criado 2026-07-09 — extraiu para o repo o canon que vivia disperso (memória do parceiro AI + mockups).

---

## §1 · Fontes de verdade (por ordem — a de cima ganha)

1. **Mockups `design/*.html`** — mandam na **hierarquia e na disposição** (o que existe, a ordem, o que pesa mais) e no conteúdo (decisão 2026-07-05, depois de um § da lei inventado na Escala). **Os números NÃO vêm do mockup: vêm da escala (§9).** Mudado a 2026-11-02 (Design System 2.0, decisão do Nuno): portar os píxeis "à letra" deu 206 combinações de letra e 924 espaçamentos fora da escala. **Ler o mockup ANTES de codificar.** Explorações recusadas vivem em `design/arquivo/` e não se seguem (`design/README.md`).
2. **Este documento** — a gramática para o que o mockup não cobre (funções, estados de erro, casos que o HTML não desenha). "O resto adaptas" — mas adapta-se COM esta gramática.
3. **Os olhos no device** — afinações finais são números vistos, não teorizados. Todas as do Início vivem no bloco `TUNE` (topo de `screens/HomeScreen.js`); fora dele só 2: rótulo lateral (`components/PeleSide.js` top=344/width=320) e fantasma dos outros ecrãs (`components/PeleHeader.js` ghost right:14). Sessão ritual: **"testar os estados"** ([verificacao-device.md](verificacao-device.md)).

---

## §2 · A pele (2026) — identidade

**Branco · preto · amarelo. Plana, hairline, tipográfica.** A tipografia condensada faz o trabalho que noutras apps fazem cores, sombras e ilustração. A interface é **calma** — desaparece, e o dia do tripulante é o protagonista.

**Proibições de identidade** (não são gosto, são lei):
- **Sem fotos, sem mascotes, sem ilustração decorativa.**
- **Sem emoji em slots de ícone** — pictogramas SVG próprios (`design/icons.js` + `components/Icon.js`).
- **Sem vidro/blur** (recusado 2026-07-08: subtil no claro + 2 módulos nativos + rebuild).
- Vermelho **disciplinado**: perigo/alarme real, nunca decoração.

**Tokens** (`data/constants.js`):
- `PELE` — paper `#FFFFFF` · ink `#141414` · ghost `#E2E1DC` · grey `#77776F` · line `#ECEAE4` · soft/soft2 · **yellow `#FFB800`** · ok/warn/red + `*Soft` (superfícies pintadas) · onInk* (placas pretas).
- `PELE_NIGHT` — a MESMA gramática sobre azul-quase-preto (`#0D131C`); amarelo mantém-se; estados sobem de luminosidade para contraste.
- `PELE_FONT` — **Barlow Condensed** (display: fantasma, números grandes, palavra condensada) + **Hanken Grotesk** (corpo, rótulos) + **Caveat** (`hand` — manuscrita, USO ÚNICO: a voz do Início, o bilhete pessoal com marcador amarelo). **NUNCA `fontWeight`** — as fontes são estáticas, a FAMÍLIA carrega o peso. **(2026-11-11: a direção 3.0, §14, passa tudo a Hanken, ecrã a ecrã.)**
- Partilhados com o tema antigo: `RADIUS` (cartão de conteúdo = `lg` 16; folhas/diálogos xl/xxl) · `SPACE` · `SHADOW` (só folhas/diálogos/toasts elevam — **cartões são planos**, borda hairline) · `GUTTER` 16.
- **Design System 2.0 (2026-11-02):** `TXT` (estilos de texto com nome — §9) · `SPACE` alargado à grelha 2/4 · `TYPE` com os números condensados (24/28/34/44) · `ICON_BTN` (36 · ícone 16 · toque 44) · `SCALE` (as escalas permitidas, lidas pelo guardião §12).
- **Cor de marca por PAPÉIS — `BRAND` (2026-11-02, base das edições por sindicato):** `signal` (sinais sem texto: pontos,
  barras, réguas, sublinhados, bordas) · `marker` (fundo com tinta por cima: bilhete, Desfazer, vistos) · `onDark` (marca
  sobre placa preta/noite: texto, ícones, spinners) · `action` (fundo do botão principal; base = tinta). Na base todos são o
  amarelo de hoje → nada visível mudou. Uma edição troca SÓ o `BRAND`. **`PELE.yellow`/`#FFB800` fora do `constants.js` = regra dura do guardião.**

**Gramática da pele:**
- **Fantasma** — numeral/sigla gigante em `PELE.ghost` atrás do herói. Tamanhos **determinísticos por comprimento** (TUNE.ghost s3/s4/s5). ⚠️ **Nunca `adjustsFontSizeToFit` em `Text` absoluto** — bug iOS: fica invisível quando um irmão re-renderiza.
- **PeleSide (A SAIR — 2026-11-02):** já saiu do Início; nos outros ecrãs sai na migração de cada um (bloco C) — nenhuma das melhores apps roda texto e a informação passa para um sítio legível (data/estado no topo). Onde é **selo funcional** (Simulação "E-SE", modo exemplo) troca por um rótulo visível no cabeçalho. *Histórico:* rótulo lateral rodado 90°, início ancorado no TOPO em todos os ecrãs (wrap width 320 + textAlign left; a rotação ancora o FIM, o wrap fixo devolve o início).
- **PeleHeader** — **fonte única do cabeçalho** (o fantasma tinha divergido 74/92/130 entre ecrãs antes da consolidação). Régua 130/44/108; slots avatar/back · actions · sino · word/kick. Fora da régua por decisão deliberada: DutyDetail 104 · Perfil 150 · Início (sem fantasma de header) · **Escala (2026-11-03): só a linha de cima do PeleHeader; o mês é um título médio (`TXT.titleLg`) com ‹ › e "Hoje", e o resumo numa linha — a grelha e o dia precisam do ecrã** (esboço `design/escala-v2.html`).
- **Amarelo** = marca/realce: numeração bento, kicks, seleção, pontinhos de atenção suave — **como FUNDO, PONTO, BARRA ou texto SOBRE PLACA PRETA, nunca como texto sobre papel** (§6, medido).
- **Cores de estado — UM significado cada, sem exagerar (Nuno, 2026-11-04; refs Fiverr/Base/DoorDash no Mobbin):**
  **amarelo** = "agora / a hora que importa" + realce (a hora do painel ao vivo, o sublinhado da frase, o ponto "ao
  vivo") · **verde** = bom: dentro dos limites ("Nos limites", "Repouso ✓") e **dinheiro que ENTRA** — os **+€ de um
  dia** (ganhos de hoje/amanhã, esta noite, "+€ hoje"); o **total do mês fica a tinta** (é estimativa, não ganho) ·
  **laranja** = atenção (atraso, ≥ 85 % de um limite, documento a expirar) · **vermelho** = acima do limite/erro ·
  **tinta** = o resto (totais, horas, números neutros). Verde de texto = `okText` (sobre o `soft` 5,64:1); nunca um
  número enorme todo a verde fora destes casos.
- **Tema noturno** — conduzido pelo **ESTADO do dia** (véspera/pernoita), NÃO pelo dark-mode do sistema. Fábrica `makeSkin(P, night)` → `sDay`/`sNight`.
- **(Histórico; o menu de hoje está no §14)** **Navegação = TAB BAR com ＋ central** (`components/TabBar.js`, 2026-07-09 — referência aprovada pelo user): barra inteira em **papel + hairline no topo**, **em layout** (o conteúdo termina acima dela, nada fica tapado), simetria **`Início · Escala · ＋ · Números · Perfil`**, ativa = **ink + ponto amarelo** (espaço reservado, fade+scale 180ms + pop do ícone, reduce-motion salta); tema noturno herdado do Início via `homeNight`; ponto âmbar em "Escala" (alterações por rever); háptico; `useTabBarSpace` = só folga (20).
- **O ＋ central abre o speed-dial em pílulas rotuladas** (Modal + scrim + cascata; back do Android fecha; × = clone pixel-perfect que roda): **Serviço** (→ Escala, novo serviço hoje) · **Simulação** · **Evento** (gate AE). O ＋ é só CRIAR — a Pesquisa vive na Biblioteca. Criar também continua na grelha da Escala (tocar num dia insere NESSE dia) e nos acts contextuais do Início.
- **Topos LIMPOS (2026-07-09): sem avatar e sem sino em nenhuma página.** O **Perfil é ABA** (a 4.ª); o **sino-arquivo vive no header do Perfil**; a antiga aba INFO virou o cartão **"Biblioteca"** dentro do Perfil (empurrada com ‹, `size="detail"` — lei FTL + AE + fontes + procura, conteúdo intacto).
- **Notificações à Apple: o botão só existe quando tem algo para dizer.** No Início, ao lado da saudação, a **pílula "● N novidades"** (`NotificationsBell variant="pill"`) aparece SÓ com por-ler e desaparece ao ler — zero mobília em repouso. O crítico continua em-contexto (banda do Início · ponto âmbar da Escala · push).
- **Primeira entrada: desde 2026-12-23 é a B de `design/primeira-vez.html` (§11, "A entrada"); a folha de boas-vindas saiu.** Histórico (2026-07-10, mockup `design/boas-vindas.html`): folha de boas-vindas + 2 dicas contextuais — SEM tour de passos** (a Apple não faz; a maioria salta). Folha (`WelcomeSheet`): 1 ecrã, 4 linhas com numeração bento amarela, 1× na vida, só nasce do funil (flag `cp_welcome_<uid>` 'pending'→'seen'). Dicas (`Tip`, padrão iOS-Tips): ＋ central (1.ª visita ao Início PÓS-folha) e grelha da Escala (1.ª abertura) — balão ink que APONTA sem trancar, morre a qualquer toque, uma de cada vez, flags por utilizador. O estado 0 continua a ser a introdução real ao Início.

---

## §3 · Living Interface

O Início muda automaticamente conforme o dia de trabalho — **o coração da app**. 15 estados, motor puro `data/crewState.js` (golden `test:crewstate`), voz curada determinística `data/stateVoice.js` (golden `test:voice`). Doc próprio: [living-interface.md](living-interface.md).

**Início v6 (2026-11-03, esboço `design/inicio-v6.html`, construído no mesmo dia):** um sistema com duas intensidades.
**Ao vivo** (véspera · hoje · disrupção · pernoita) = a **placa** escura do painel de partidas (`PLATE`), a hora do próximo
marco a amarelo (`BRAND.panel`, 104 pt, fixo em todas as edições) e o estado numa pílula. **Calmo** (folga · pós-voo ·
férias · doença · fecho · configuração) = papel e o número enorme a tinta (até 150 pt). Sempre: linhas do painel
(hora · destino · dia), a frase em letra normal, **no máximo 2 secundários** pela fila de prioridades (o urgente sobe;
nunca vazio → o dinheiro do mês) e **3 teclas** no mesmo sítio, ao polegar (a 1.ª em `BRAND.action`). Saíram o halo/véu/
candeeiro, o bilhete manuscrito, o fantasma pálido e a barra de ações. Movimento: dígitos Solari (460 ms, cascata de 70)
e o ponto "ao vivo" (`BRAND.onDark`); reduzido = seco. A regra antiga da banda única continua: os avisos são
secundários, nunca se empilham mais de 2.

---

## §4 · Componentes canónicos

| Componente | Papel | Regra |
|---|---|---|
| `PeleHeader` | cabeçalho de todos os ecrãs-pele | única fonte; não recriar fantasma/sino à mão |
| `PeleSide` | rótulo lateral rodado | label muda com o estado/ecrã |
| `PeleSheet` | folha modal da pele | gesto de arrasto + teclado já resolvidos |
| `Icon` + `design/icons.js` | pictogramas SVG próprios | emoji proibido |
| `IconButton` | ‹ voltar · ações de cabeçalho | **único** botão de ícone: 36 redondo, ícone 16 (‹ 18), toque 44, `label` obrigatório, `night` para o tema noturno (§10). Desde 2026-11-13 já não fecha janelas (é o `PillButton` "Fechar") |
| `PillButton` | "Fechar" das janelas · os botões escritos do topo ("Sincronizar", "Notificações") | pílula de contorno 38, contorno 1,5, `TXT3.pill`, toque 44, contagem num círculo laranja no canto (C1 + S1, 2026-11-13). `WideButton` = a ação larga no fundo de uma janela |
| `MarkRow` | as linhas das janelas 3.0 (notificações, calendário) | o quadradinho de 36 pelo mapa B (laranja "!" · vermelho "✕" · neutro com ícone) + título + linha de baixo + hora ou seta; `pressAll` = a linha inteira é o botão e abre o que tem por baixo (os motivos de um dia, "Rever a escala") |
| `SheetHeader` | cabeçalho de folhas e páginas modais | rótulo (ponto amarelo) + título `TXT.titleLg` + "Fechar" escrito à direita; ‹ opcional à esquerda; `card` = o das janelas 3.0 (sem rótulo, título `TXT3.month`). Não recriar à mão |
| `MenuPieces` | as peças soltas do menu: a cápsula (`Piece`), a cara do círculo (`Face`), o nome da página (`PageFace`), o véu | o menu (`TabBar`) e a porta (`LockScreen`) usam as MESMAS, no mesmo sítio ao ponto: é por isso que a app se abre sem nada saltar. `usePress` = o toque; `useShake` = abanar, só quando algo falhou mesmo (2026-12-24) |
| `MonthYearWheel` | escolher mês e ano (antiguidade, promoção) | roda de 2 colunas; `monthsAhead` (0 = nunca no futuro); `start` = onde abre enquanto não há valor; o valor só nasce quando a pessoa mexe; ajustável no VoiceOver |
| `AnswerList` / `CalendarList` | escolher uma resposta sobre quem és (primeira vez, Companhia) ou o calendário da escala | a MESMA lista em todo o lado, dentro da folha: código · nome · apoio · ✓. O que está à vista mas não se escolhe fica num cartão à parte, com o título ("Em breve"): linhas de 40 em vez de 56, letra `line` em `tabSub`, sem argola (`components/ProfileAnswers.js`, `components/CalendarList.js`; 2026-12-23, no lugar do `OptCard`) |
| `AeLimitsSection` / `AeLimitSheet` | limites do acordo de empresa (Números) | lista agrupada pelo resultado (Excede · Incerto · Dentro) com uma frase por regra; a folha fecha SEMPRE com o resumo da app, a citação literal do BTE (cláusula e página), a fonte oficial e "como a app conta". Nunca "legal" (esboço `design/limites-ae.html`) |
| `Toast` | `notify(title, sub, kind, action?)` global | toasts locais proibidos; `action={label,onPress}` = pílula "Desfazer" (5 s, kind `del`) — ver motion §7. Título `TXT3.act` (14), apoio `cardSub` (13) até três linhas: ao tirar ou apagar, o apoio diz o que muda |
| `Alert` do iPhone | toda a pergunta de sim ou não | fica por cima de uma folha aberta. Sair da conta: `data/confirmSignOut.js`; descartar o que se escreveu: `data/confirmDiscard.js`. (As janelas da app para isto, `ConfirmDialog` e `CenterDialog`, saíram a 2026-12-26.) **Fronteira do desfazer (2026-07-15): local = apaga-já + toast "Desfazer" (5 s); servidor-irreversível (conta·link família·sessão) = confirmação honesta.** |
| `AccountSheets` / `ProofField` | mudar a palavra-passe, mudar o e-mail, apagar a conta | folhas com campos (§11), a ação larga no fundo sobe com o teclado; "confirma que és tu" uma vez por folha; o que exigem é `data/accountForms.js` |
| `Skeleton`, `CountUp`, `useEnter` | loading / números / entrada | todos respeitam reduce-motion |
| `PrimaryButton` / `GhostButton`, `Banner`, `Eyebrow` | botões/banner/rótulo partilhados | PELE-FICADOS por dentro (2026-07-09), API intacta — canónicos da pele |

---

## §5 · Tema antigo (legado em extinção)

**✅ EXTINTO A NÍVEL DE ECRÃS (2026-07-09):** todos os screens da app estão na pele — o corredor de entrada (Login+signup, Lock, BiometricOffer, Reactivate), o Onboarding (reestruturado: conta primeiro no Login → funil de 6 perguntas pós-login, tudo obrigatório), Hotéis e FtlDetail fecharam a lista; `DetailTopBar`/`PageHeader` (headers do tema antigo) apagados como órfãos. **Resíduo de componentes: ELIMINADO na raiz (2026-07-09)** — `PrimaryButton`/`GhostButton`/`Banner`/`Eyebrow` foram PELE-FICADOS por dentro (tokens PELE, Hanken, spinner amarelo no primário; Eyebrow = canon do PeleHeader 11/bodyHeavy/ls1.4; API intacta) → os consumidores rendem pele sem tocar em call-sites; passam a ser componentes CANÓNICOS da pele. (O Eyebrow chegou a ser apagado por engano — 7 componentes importavam-no; ressuscitado pele-ficado a 2026-07-09.) Regras:
- Ecrã novo **nasce na pele**.
- Ecrã legado não se "melhora" à peça — porta-se de uma vez, à letra do mockup correspondente, **re-skin não reescrita** (cálculos intactos).

---

## §6 · Acessibilidade (não-negociável — auditoria 2026-07-02, 43/43 aplicadas)

- Alvos de toque **≥44pt** (hitSlop quando o layout não dá).
- **Reduce-motion** respeitado em toda a animação ([motion §5](motion-design-system.md)).
- Dynamic type cap **1.4**, por omissão, em `components/Text.js`: `Text` e `TextInput` importam-se SEMPRE daí, nunca do `react-native`
  (o `defaultProps` deixou de valer no React 19). Um texto que não cabe passa para a linha de baixo; um número ou um botão encolhe
  (`adjustsFontSizeToFit`); nada se corta.
- **O texto para ler vai até 2×** (o Nuno, 2026-12-26; WCAG 1.4.4): `<Text read>`, só em explicações, na lei, em avisos e em notas que têm o ecrã para elas. Nunca num número,
  num título, num botão ou com `numberOfLines` (o guardião recusa-o). A frase por baixo do título de uma página é sempre a `components/Lead.js`, nos dois sítios (topo e folha): o topo não desliza.
- **Nada em que se toca vive dentro de um botão ou de um grupo `accessible`**: o VoiceOver só chega ao de fora. O fundo de uma janela que fecha ao
  tocar leva `accessible={false}`, e a janela `accessibilityViewIsModal` e `onAccessibilityEscape`. Exceção: o grupo com `accessibilityActions` (− e +).
- **Uma linha lê-se de uma vez, com o nome e o valor** ("PSV máximo: 11 h 45"). As rotas passam por `say()` (`data/spoken.js`): "LIS, OPO", sem "seta".
- Contraste: cores de estado vivas só em fills ≥3px e números ≥24px; texto informativo usa tokens `*Text` escurecidos (as vivas falham AA abaixo de 18px — calculado, não estimado).
- **Amarelo sobre papel = 1,73 : 1** (medido 2026-11-02, `#FFB800` sobre `#FFFFFF`). Chumba em QUALQUER tamanho:
  texto normal pede 4,5 e texto grande/ícones pedem 3. Por isso o amarelo **nunca é texto nem ícone informativo
  sobre papel** — nem nos números grandes (a regra "≥24px" acima NÃO vale para o amarelo). Onde passa:
  tinta sobre amarelo **10,6** (o marcador do bilhete) · amarelo sobre placa preta **10,6** (avatar, cartão do
  countdown, toasts). Dinheiro e números herói = **tinta**. Se um dia for preciso amarelo como texto, o tom
  legível é `#8A6300` (5,43) — decisão de marca, não se usa sem o Nuno.
- O guardião conta os estilos de texto em `BRAND.signal`/`BRAND.marker` (`amareloTexto`, roquete — é dívida sobre papel).
  Texto da marca sobre placa preta ou na noite usa `BRAND.onDark` e é legítimo.
- **Dupla codificação** para daltónicos (marca a 90% + % em texto, além da cor).
- Labels a11y completas nos interativos.

---

## §7 · Conteúdo

- **€ sempre com cêntimos, nunca arredonda** (per-diem, pernoitas, totais, salário, import).
- **Só links oficiais** (EUR-Lex / EASA / BTE / DRE) — golden `test:library` tranca os domínios.
- Onde é lei cita-se o artigo; onde é convenção diz-se que é (Constituição §5).

---

## §8 · Ótica do utilizador (o desempate)

Decidir pela **utilidade de relance** — sem ruído, sem duplo-badge, sem erros silenciosos — não pela estética. Menos carga mental (Constituição §2.3): cada mudança **remove/esconde pelo menos um elemento, ou justifica por escrito porque adiciona**.

## Overlays tocáveis (regra técnica, RN 0.86+ / Fabric — 2026-09-03; mantém-se no RN 0.88, por reconfirmar no device)

Um fundo que fecha ao toque (scrim de folha, overlay de diálogo, scrim da speed-dial) **nunca
usa `StyleSheet.absoluteFill`**: sob a arquitetura nova, dentro de um `Modal`, um filho com
`top:0 + bottom:0` resolve a largura mas fica com **altura 0** → vê-se (é a folha do Modal por
baixo) mas não recebe toques. Provado no device com `onLayout` (`width 402, height 0`).

- Folhas e speed-dial: root `flex:1` + scrim como **filho normal `flex:1`**; o painel fica
  absoluto ancorado **só ao fundo** (`bottom:0` sem `top` mede bem). — `PeleSheet`, `TabBar`.
- Uma folha com formulário: o corpo desliza (`ScrollView` com altura máxima) e encolhe com o teclado; o título e a ação ficam sempre à vista (`AccountSheets`).
- A pega de arrasto tem **44 pt** de área útil (paddings anulados por margens; visual intacto).
- **Fantasmas e texto decorativo absoluto: sempre `pointerEvents="none"`.** O fantasma do PeleHeader
  (`top:-29`) sobrepõe a fila das ações; sob Fabric o hit-test nativo entrega o toque ao Text e o
  botão irmão (↻ da Escala) morre. Nunca deixar um Text absoluto "apanhar" toques que não são dele.

---

# Design System 2.0 (2026-11-02)

Nasceu de uma medição, não de gosto: em 58 ficheiros havia **675 tamanhos de letra escritos à mão (só 29
pela escala)**, 38 tamanhos fora dela, **149 estilos abaixo do mínimo de 11**, **924 espaçamentos fora da
escala**, 105 cores soltas, o botão de fechar em 4 tamanhos e 2 formas, e o cabeçalho de folha copiado à
mão em 6 janelas. Causa: cada mockup tinha os seus números e foi portado "à letra" (§1 mudou por isso).

## §9 · A escala e a tabela de migração

**Texto = um estilo com nome (`TXT`), nunca um número solto.** `{ ...TXT.body, color: P.ink }`.
Densidade da casa mantida (corpo 13, não o 17 da Apple). **Mínimo 11 em todo o texto informativo.**

| Estilo | Família · tamanho | Para |
|---|---|---|
| `TXT.tag` | Hanken 800 · 11 · maiúsculas · ls 0.6 | selos, chips |
| `TXT.eyebrow` | Hanken 800 · 11 · maiúsculas · ls 1.4 | rótulo de secção (= `Eyebrow`) |
| `TXT.caption` | Hanken 500 · 11 / 15 | notas, fontes, meta |
| `TXT.footnote` | Hanken 500 · 12 / 17 | linha secundária |
| `TXT.label` | Hanken 700 · 12 | rótulo/valor pequeno forte |
| `TXT.body` | Hanken 500 · 13 / 19 | corpo |
| `TXT.bodyStrong` | Hanken 700 · 13 | título de linha |
| `TXT.callout` | Hanken 700 · 15 / 20 | destaque, botões |
| `TXT.headline` | Hanken 800 · 17 / 22 | título de diálogo |
| `TXT.title` | Barlow 700 · 22 | título de cartão |
| `TXT.titleLg` | Barlow 700 · 30 | título de folha/página |
| `TXT.num` / `TXT.numLg` | Barlow 700 · 24 / 34 | números |

Tamanhos permitidos (`SCALE.type`): 11 · 12 · 13 · 14 · 15 · 16 · 17 · 20 · 22 · 24 · 26 · 28 · 30 · 34 · 44.
**≥ 48 = fantasma/decorativo**, dimensionado no `TUNE` (fora da escala por desenho).

**Migração do texto** (valor antigo → destino):

| Antigo | Destino |
|---|---|
| 8 – 10,5 em maiúsculas pesadas | `TXT.tag` (11) |
| 9,5 – 11 corpo/nota | `TXT.caption` (11) |
| 11,5 – 12 | `TXT.footnote` (500) ou `TXT.label` (700) |
| 12,5 – 13,5 | `TXT.body` (500) ou `TXT.bodyStrong` (700) |
| 14 – 14,5 | 14 (`TYPE.sub`) |
| 15 – 15,5 | `TXT.callout` |
| 16 – 17 | 16 (`TYPE.value`) ou `TXT.headline` |
| 18 – 21 | 20 (`TYPE.title`) |
| 22 – 23 | `TXT.title` |
| 24 – 25 | `TXT.num` |
| 28 – 29 | 28 · 30 – 33 → `TXT.titleLg` (título) ou 34 (número) · 36 – 46 → 34 ou 44 |

**Sem exceção na grelha da Escala (decidido 2026-11-03, medido):** as etiquetas das células passaram de 8–9,5 para
`TXT.tag` (11). Medido com as fontes da app: "LGW" a 11 pt ocupa 25,9 px e, com a lua da pernoita, 38,9 px numa
célula de 47,7 a 390 pt (45,6 a 375 → 3 pt de cada lado). O que não cabia ("2× LGW", 42,9 px) passou a outra
forma: uma 2.ª camada por baixo da etiqueta. Esboço `design/escala-v2.html`.

**Espaço** (`SPACE`): 2 · 4 · 6 · 8 · 12 · 16 · 20 · 24 · 32 · 40 (+ 1 hairline). Migração: vai para o
**mais próximo**; empate → o que mantém o ritmo dos irmãos (ex.: 10 → 8 ou 12; 14 → 12 ou 16).
Cada ecrã migrado vê-se no iPhone antes de fechar — passar de 12,5 para 13 mexe em píxeis.

## §10 · Posição dos controlos (a regra, igual em toda a app)

- **"Fechar" escrito** (era o ✕ redondo até 2026-11-13; esboço `design/janelas-c.html`, C1: "gosto do botão Fechar assim
  escrito") — canto superior **direito** de folhas e páginas modais (`SheetHeader` → `PillButton`). Uma página que
  sobe de baixo **fecha**, não "volta": nunca ‹ para fechar uma janela.
- **‹ voltar** — canto superior **esquerdo** de ecrãs empilhados (`PeleHeader onBack`) e de passos
  dentro de uma janela. **Só aparece quando há para onde voltar.**
- **Nunca dois fechos no mesmo ecrã** (era o caso do formulário de serviço: ‹ e ✕ faziam o mesmo).
- **Um só botão de ícone:** `IconButton` (36 redondo, toque 44, rótulo obrigatório) — para o ‹ e as ações de cabeçalho. Remover
  um item dentro de um chip (✕ pequeno inline) não é navegação e fica fora desta regra.
- **Os botões do topo escrevem-se** (S1, 2026-11-13, `design/botoes-escritos.html`): "Notificações" no Início, "Sincronizar"
  (ou "Importar") na Escala — a palavra inteira, como as interfaces em pt-PT; a contagem num círculo laranja no canto.
  O mês (era a pílula M3): **desde 2026-12-24 é o TÍTULO da Escala e dos Números**, por extenso, com o ano só quando não é o deste ano — `monthTitle`; ver §14.
- **A ação principal de uma janela** vai num botão largo no fundo (`WideButton`), onde o polegar chega: "Fechar" em cima, a ação
  em baixo (C1).
- **As linhas das janelas (`MarkRow`):** o quadradinho diz **o dia quando a linha é um dia** ("14 sáb", `DayTile`), o ícone quando
  não é. O dia fica sempre na cor do tipo; um problema é **um selo no canto** ("!" laranja olhar · "✕" vermelho parar), nunca
  outra cor no quadradinho (H2 + V1, 2026-11-14, `design/janela-sincronizar-3.html`). Uma lista de dias que passa de um mês para
  o outro leva uma linha com o mês.
- **Abrir/expandir uma secção:** a linha inteira é tocável, com um chevron à direita que roda.
- **Guardar num formulário** (decidido 2026-11-02, opção 2 do Mobbin): **uma só ação principal, larga, no
  fundo** (`PrimaryButton`), que sobe com o teclado; **sair é o ✕ do cabeçalho** — sem "Cancelar" a competir
  com o Guardar. (Os "Cancelar" dos alertas nativos do iOS ficam: são do sistema.) Por migrar no bloco C:
  o formulário de evento usa um botão de Guardar feito à mão em vez do `PrimaryButton` (as Validades já têm o `WideButton`, 2026-12-23).
- **✕ à direita confirmado** (2026-11-02, opção A do Mobbin).
- **Exceção registada:** o resultado da Simulação tem ✕ e um botão "Fechar" no fundo (gramática de poster,
  2026-07-15). Fica até a revisão do ecrã decidir se o botão do fundo passa a outra ação.

## §11 · Folha ou página modal

- **Folha (`PeleSheet`)** — consultar ou uma ação curta (Prova, hotel, auditoria, um evento). Sobe até
  onde o conteúdo pede, fecha com arrasto, toque fora (o fundo tem rótulo "Fechar" para o VoiceOver) ou
  back do Android. ~~Sem ✕ (a pega e o fundo chegam).~~ **Desde 2026-11-14 também levam o "Fechar" escrito** (C1: "Fechar" em todas
  as janelas — a pega e tocar fora continuam a fechar). Na 3.0: `PeleSheet bg={CARD.day.sheet}` + `SheetHeader card` (a Prova, o
  calendário da Escala).
- **A REGRA DAS FOLHAS (o Nuno, 2026-11-14: "para as próximas folhas igual")** — nas folhas que sobem por cima de um ecrã (Prova,
  Hotel, Evento, Validades, Auditoria…) os dados são **campos**: rótulo pequeno (`TXT3.kind`), valor grande (20) e um fio por baixo
  (a tinta no campo onde se escreve, vermelho no que falta), como uma ficha dos Contactos — `Field` (ler) e `FieldInput`
  (escrever) e `DateWheel` (uma data: o campo abre a roda por baixo dele, 2026-12-23) e `FieldAction` (ler e agir: o campo inteiro é o botão, com o ícone num
  círculo à direita — o telefone liga, o mapa abre; `empty` = "Juntar o telefone", 2026-12-23), em `components/Field.js` (imagem 3417; esboços `design/hotel-form.html` F2 e `design/prova-campos.html` PA). **Os
  cartões ficam nos ecrãs** (Início, Escala, Detalhe, Números). A folha: `PeleSheet bg={CARD.day.sheet}` + `SheetHeader card`
  ("Fechar" escrito) + a ação larga no fundo (`WideButton`); a lista desliza e o botão fica. O título corta às duas linhas; o nome de um
  hotel pode ir a quatro (`titleLines`), porque é ele que se procura na porta. Com o teclado, o corpo encolhe (`hooks/useKeyboardHeight.js`).
- **Página modal (`Modal` a deslizar + `SheetHeader`)** — fluxo com vários passos, formulário longo,
  lista grande ou ecrã de partilha (formulário de serviço, importar, calendário, notificações, partilhas,
  Simulação). Ocupa o ecrã, **fecha com ✕ à direita**.
- Ecrã empilhado (navegação) — detalhe que pertence a uma aba (DutyDetail, Validades, Hotéis): ‹ à esquerda.
- **A porta (`screens/LockScreen.js`, 2026-12-24, a A de `design/bloqueio-3.html`, escolha do Nuno)** — a app fechada tem o desenho do Início: o
  título e uma frase no topo, a folha branca com três cartões iguais fechados num monte (não dizem nada da escala) e o menu, com a cápsula "Outra
  forma" e o círculo a dizer "Abrir". Ao abrir, as palavras saem primeiro, os cartões vão para os seus sítios e a capa esbate-se. Regras: (1) por
  baixo da porta não há nada da app montado; (2) cancelar o Face ID não é falhar: só abana e muda de título quando o iPhone não reconheceu; (3) a
  capa do multitarefas é a mesma, sem se tocar; tapa também as folhas abertas (no iPhone vai para a janela, `FullWindowOverlay`) e não aparece por
  cima de uma janela do iPhone que a própria app abriu; (4) "Sair da conta" está na página da outra forma, nunca na porta, e pergunta antes; (5)
  nada da app fica por cima da porta (a faixa "sem ligação", os avisos). A placa de tinta (`Porta`, 2026-11-02) e a faixa de `Pagina` acabaram.
- **Sem rede (`components/OfflineBanner.js`, 2026-12-24)** — uma pílula de tinta por baixo do relógio do iPhone, com letra 13. Envolve os ecrãs, que descem
  para lhe dar lugar: um aviso da app inteira nunca tapa o topo de um ecrã nem a zona do relógio.
- **A entrada (`components/Entrada.js`, 2026-12-23, a B de `design/primeira-vez.html` no aspeto do Início, escolha do Nuno)** — entrar e a
  primeira vez: o fundo do Início, a fila com "CrewPact", ‹ ou uma ação escrita à esquerda e uma pílula de contorno à direita ("Exemplo",
  "3 de 3"), o título 34, a folha branca de raio 32 com o passo e UMA ação larga no fundo. Regras: (1) os avisos e os erros ficam no
  rodapé, por cima do botão, porque num ecrã pequeno não se viam no fim da folha; (2) uma passagem pedida a meio de outra espera, nunca
  se perde (`useSlide`); (3) o VoiceOver diz o passo novo e cada aviso; (4) o que a escala respondeu leva o visto e a razão ("pelos
  números de voo"), e o que falta fica por baixo. A segunda ação é o `WideButton outline`; enquanto grava, `loading`.

## §12 · O guardião (`npm run test:design`, no `npm test` e no pre-push)

- **Regras duras (zero tolerância):** nenhum nome usado sem estar definido (variável apagada → ecrã vermelho só no device) ·
  nenhum `fontWeight` · nenhum amarelo escrito à mão (`PELE.yellow`/`#FFB800`) fora
  do `constants.js` — só `BRAND.<papel>` · toda a `LayoutAnimation` respeita os
  movimentos reduzidos · todo o ficheiro que anima com `Animated` lê o reduce-motion · todo o componente
  usado em JSX está importado (o pacote gera sem ele, mas a app rebenta ao abrir o ecrã — apanhou 2
  casos reais na migração) · o texto vem de `components/Text` e o `<Animated.Text>` tem limite · nenhum botão dentro de um botão (2026-12-26, §6).
- **Roquete (dívida antiga):** por ficheiro conta tipo fora da escala, letra < 11, espaço fora, raio fora,
  cores soltas, Ionicons e ✕/‹ soltos. **Só pode descer.** Ao migrar um ecrã:
  `node scripts/design.test.js --atualizar` grava o novo chão (recusa se algo subiu).
- Linha de base a 2026-11-02 em `scripts/design-baseline.json`.

## §13 · Referências (Mobbin)

O Mobbin serve para ver como as melhores apps resolvem o mesmo problema; a escolha é do Nuno e a escolhida
guarda-se em `referencias/` (imagens só no PC; índice com links em `referencias/README.md`) e na coleção
privada "CrewPact — Design System" do Mobbin. Primeira escolha (2026-11-02): ✕ à direita (Alan,
Polarsteps, Beside, pliability) e Guardar largo no fundo (AllTrails, Mindtrip, Hypelist).

## §14 · Direção 3.0 · cartões de cor (decidida 2026-11-11 · por aplicar, ecrã a ecrã)

Esboço que manda: `design/inicio-cartoes.html` (16 estados do Início, medidos). **O Início e a barra de abas estão no código
desde 2026-11-11 (por ver no iPhone).** Enquanto um ecrã não for refeito nesta linguagem, segue as secções de cima (2.0).
Ordem: o Início primeiro; depois os outros ecrãs, janelas e menus, um de cada vez, com Mobbin.

**No código (2026-11-11):** tokens `CARD` (cores de dia e de noite, tons sobre os cartões) e `TXT3` (os estilos de texto em
Hanken) em `data/constants.js`, ao lado dos da 2.0 · `RADIUS.sheet` = 32 · o que vai para onde: `data/homeCards.js` (puro,
golden `npm run test:homecards`, que tranca as regras de conteúdo de baixo) · o desenho: `components/HomeCards.js` · o tamanho
do número gigante calcula-se com as larguras da Hanken lidas do `.ttf` (`data/fontMetrics.js`) — **desde 2026-11-14 (L1 de
`design/topo-lado.html`) é UM tamanho para o Início, a Escala e os Números, lado a lado: o maior em que tudo cabe com os factos à
direita (a Escala é a mais apertada; os Números só com o total), 62 a 390 e 58 a 375, nas duas línguas; `topGiant`/`commonGiant`**
· **Desde 2026-12-24 (a 3 de `design/topo-uma-linha-3.html`) a Escala e os Números têm o mês em título**, na letra do título do Início (`TXT3.stateTitle`), que é o botão que o
muda: `top.title` e `top.line` no `HomeTop`, a largura por `titleFit` (34, até 26). A Escala já não tem número grande; nos Números o total fica numa linha, a 60 · 56
· a barra: `components/TabBar.js`. Dois pares do esboço corrigidos por contraste: o rótulo do cartão passa de 72 % para 80 %
de opacidade (no laranja dava 4,35) e as abas inativas de #77776F para #5E5E57 (3,93 → 5,68).

O que muda em relação à §2 ("branco · preto · amarelo, plana, hairline"):

- **Cor por tipo, sempre a mesma — substituída a 2026-11-13 pelo MAPA DAS CORES (abaixo):** era areia = voo · salva =
  repouso e pernoita · lilás = serviço em terra · neutro = dinheiro e o resto · laranja = pede atenção. Fundo da página
  `#E3E1DB`, folha branca por cima. À noite: fundo `#14161B`, folha `#1F222A`, as cores dos cartões um tom abaixo.
- **A letra: Hanken Grotesk em tudo**, títulos e números incluídos (decisão do Nuno, 2026-11-11). `TXT.title`, `TXT.titleLg`,
  `TXT.num` e `TXT.numLg` passam a Hanken 700/800 **quando o ecrã migrar**; a Barlow Condensed sai de cada ecrã nessa
  altura (não se troca a família nos tokens de uma vez: a Hanken é mais larga e partia os ecrãs antigos). O número gigante
  do topo (86) continua fora da escala, afinado no `TUNE`.
- **A anatomia do Início:** pílula do estado + número em duas linhas + os factos à direita de um fio (L1 de `design/topo-lado.html`,
  2026-11-14, no tamanho comum das três abas; nos Números só o total); a frase por cima do número a 12 (`SPACE.md`; E2 de
  `design/topo-frase.html` — com 4 ficava colada no iPhone); folha com o cartão do
  momento e o do que vem a seguir (nunca mais de dois grandes; com um aviso, o segundo passa a linha fina). Sem teclas.
- **Raios:** cartão `RADIUS.xxl` (24); a folha pede um degrau novo, 32 (acrescentar à escala na construção); pílulas e a
  cápsula da barra = `pill`.
- **O menu** (a B de `design/menu-dobra-4.html`, 2026-12-23, a partir do vídeo do Nuno; por ver no iPhone; substitui a N2 plana de 2026-11-15, que está no git em `551e3c2`): peças soltas **por cima** da página, brancas (`raised`) com `SHADOW.sm` e um fio, levantadas de um esbatimento da folha. Altura 62, a 22 do fundo e 12 dos lados, 8 entre elas.
  - **Nas quatro abas:** a cápsula com as abas (72 pt cada a 390, 68 a 375), a aberta numa pastilha, e o círculo de tinta do **Simular**, a única forma cheia.
  - **Numa página:** o círculo com o ícone da aba (volta a ela), a cápsula da página (ícone, nome em `TXT3.menu`, uma linha) e o círculo de tinta com **a ação do sítio**, sempre com o nome escrito. Uma página nova diz a sua linha e o seu toque com `useMenuPage`; o nome, o ícone e a ação vão a `data/menuDock.js` (o `test:menu` falha se uma rota não tiver nome).
  - **O círculo nunca faz nada de definitivo ao primeiro toque:** abre uma folha ou põe o cursor. O que grava logo fica escrito na página.
  - **Uma coisa por página** (a 1 de `design/botao-menu-3.html`, escolhida pelo Nuno a 2026-12-23; por ver no iPhone): o círculo faz logo o principal e a página **não o repete** num botão ou num cartão; o resto fica nas linhas dela. Sem nada para fazer (`press: null`), o círculo sai e a cápsula do nome vai até à margem. O Simular é só das quatro abas. Falta a Biblioteca (desenho antigo), que ainda tem o campo de procura.
  - **Uma lista só onde há coisas diferentes para fazer** (a 2 do mesmo esboço, escolhida pelo Nuno; no código a 2026-12-24, por ver no iPhone). Hoje são só os Relatórios: o círculo diz "Fazer", sobe dele uma lista com os três papéis pelo nome e uma linha cada, a página escurece e o círculo passa a "Fechar". O de todos os meses fica em baixo, ao pé do polegar. Tocar fora fecha. Uma página com uma ação principal clara não leva lista.
  - **O movimento:** 300 ms a abrir, 240 a voltar, com a curva das folhas do iPhone (`bezier(.32,.72,0,1)`); a pastilha da aba aberta passa por cima das outras e tapa-as, as letras nunca se cruzam. O círculo que sai esbate-se no primeiro terço, com a palavra que tinha; o que volta aparece já com a palavra certa. Movimentos reduzidos: as peças mudam logo de sítio e só a letra se esbate. Sem vidro nem desfoque.
  - **O fundo dos ecrãs** acaba acima do menu com `useTabBarSpace`.
- **Regras de conteúdo** (estão escritas no esboço): nada se repete entre o topo e os cartões · o selo entre duas horas é
  o intervalo entre elas · PSV e limites em h:mm, o que falta em "1 h 40" · o que um serviço rende vai a verde numa pílula
  branca, o total do mês a tinta com "estimado · bruto" · "Incerto" no lugar do número quando falta um facto, com o que
  falta e a barra "Completar".
- **O repouso incerto** (Nuno, 2026-11-12: "tem é que seguir a lei"): quando o mínimo do repouso depende de uma leitura que
  a lei não fecha, o cartão do repouso não escolhe uma hora. O selo diz as duas durações ("mín. 16 h–18 h", o traço do
  "PSV … de 11:45–13:00"); a hora da direita é a de cima com a etiqueta "no máximo" (sem teto conhecido: a de baixo, "no
  mínimo", e o selo "mín. 12 h ou mais"); a linha pequena diz "cumprido entre 12:00 e 14:00 · " e o motivo em menos de 50
  letras. No topo da pernoita, "Repouso até" leva "Incerto" no número e as duas pontas como factos ("no mínimo" · "no
  máximo"), como o dinheiro incerto. Nada de anatomia nova: tudo cabe nas peças do cartão.
- **O tempo no topo** (Nuno, 2026-11-14 — D3 de `design/meteo-amanha.html` + a) de `design/meteo-topo.html`; era a M1, uma linha
  no cartão do sítio): o ÚLTIMO facto do topo, com o ícone à frente ("☂ 12 °C · chuva às 05:40"; em voo "… em FNC à chegada"),
  em todos os estados com serviço (folga e pós-voo com o voo amanhã, véspera, antes do report, em serviço e em voo, pernoita).
  Os cartões não o repetem — menos a cidade da pernoita à chegada, no cartão da pernoita. Sem serviço, nada. O crédito
  "Meteorologia: MET Norway" por baixo dos cartões. O ícone e o espaço entram na largura medida (`GIANT.factIc`/`factIcGap`).
- **O próximo serviço noutro dia, num dia de serviço** (Nuno, 2026-11-14 — B3 afinada de `design/a-seguir-b3.html`): "A seguir" só
  no MESMO dia (a pernoita a seguir ao voo; um 2.º serviço hoje — "A seguir · hoje"); noutro dia, um **cabeçalho de secção**
  (`t:'hdr'`, TXT3.pill cinzento, mais ar por cima do que por baixo, alinhado com o texto dos cartões, título de secção no VoiceOver:
  "Amanhã · quinta 12"; "Sábado 14 · daqui a 3 dias") e **uma linha fina** com a rota e as cidades à esquerda e a hora do report à
  direita ("05:40" · "report"). Na folga e no dia fechado, o cartão diz "Próximo serviço · amanhã" (o dia da semana só daí em
  diante).
- **O estado como título do Início** (Nuno, 2026-11-14 — S2 de `design/estados-topo.html` + as palavras e a T2 de
  `design/estados-s2.html`): o estado deixa de ser a pílula preta e passa a título do ecrã (`TXT3.stateTitle`, 34/38; encolhe até
  70 % nas palavras compridas), **na fila de cima, ao lado das Notificações**, com o ponto amarelo nos estados ao vivo e o papel de
  cabeçalho no VoiceOver; a pílula do dia (ou do voo) passa para a **linha da frase**, à direita, mais pequena (30), e continua a
  abrir o dia na Escala. `HomeTop titled` — só no Início. **As palavras:** Folga · Voo amanhã (ou "Formação amanhã") · Dia de voo ·
  Em serviço · Em voo · Aterrado · Pernoita · Dia fechado · Standby · Formação/Escritório/Posicionamento · Atraso/Cancelado/
  Desviado · Férias · Baixa · Fecho do mês · Atenção · Bem-vindo. O número não repete o título (saiu "livre" da folga e "fechado"
  do dia fechado). O topo fica ~10 pt mais alto do que antes.
- **O cartão do voo E3** (Nuno, 2026-11-14 — E3 de `design/cartoes-c2.html` + V2 de `design/cartoes-e3.html` + L2 de
  `design/cartoes-limite.html`; no Início, na véspera, antes do report e no cartão grande do próximo serviço): o tipo (com o dia e
  os setores no próximo serviço); o título de onde sais a onde acabas (4 sítios ou mais) ou a cadeia; **as cidades em pequeno**
  por baixo (só com o nome em português — `data/countries.js` ou aeroporto português; senão, nenhuma linha); o nº do voo num selo
  (1 setor) e o per diem com o nome ("per diem +154,51 €"); **a linha do dia** pela ordem em que acontece (report → parte → chega
  → fim, em 0 · 30 · 70 · 100 % — a 25 % o report e a partida ficavam a ~2 pt a 375; a parte preta é o voo; com 3 sítios ou mais, um traço por voo e os aeroportos por cima); **o
  limite numa linha discreta** quando está dentro, em **duas filas fixas** (em cima "Dentro do limite", com a margem à direita; em baixo
  "PSV 1 h 35 de 12 h" — e, na véspera, "· repouso acima do mínimo" (R1 de `design/repouso-cumprido.html`, 2026-11-15: verdade a
  qualquer hora — "cumprido" dizia que já tinha acontecido; sem cor, dentro sem cor; a mesma frase na folha "Tenho descanso?" e na
  Escala entre dois serviços); "PSV dentro do limite" quando só o PSV está verificado). Incerto → um cartão à parte, por cima, neutro e tracejado (`dashed`), com as duas
  pontas e o que falta; acima → o aviso vermelho com ✕ e o tema por cima ("O limite de hoje · Acima do limite · 45 min a mais").
  Sem o selo do meio. O cartão em voo e o da disrupção ficam como estavam (por desenhar). Golden `test:homecards`.
- **A hora Zulu do report — junto do sítio** (a) de `design/meteo-topo.html`, 2026-11-14; era o 3.º facto, opção A de
  2026-11-11): na 2.ª linha do número, ao lado do sítio, na letra dos factos ("LIS 04:15Z"), só quando é diferente da hora local
  e só quando o número grande é o report. Medido no golden: com os três factos o número fica a 62 / 58.
- **Toque:** a pílula preta do estado não se toca; a de contorno abre esse dia na Escala (38 à vista, 44 de toque); o
  cartão inteiro abre o detalhe; partilhar é o ícone do canto (36 à vista, 44 de toque).
- **iPhone pequeno (375 × 667):** a folha desliza; o topo e a barra ficam. O primeiro cartão vê-se sempre inteiro (medido).
- **Contraste medido (WCAG 2.1):** os 12 pares do esboço passam; o mais baixo é a segunda linha a cinzento do número
  (3,24 para 3 pedidos em texto muito grande). Medidos na construção: o rótulo do cartão a 80 % ≥ 4,8 em todas as cores, de
  dia e de noite; as abas inativas 5,68 (à noite 5,70); o ganho à noite fora da pílula (#7BE3B0) 11,6.

### O atraso, agora e depois · a letra maior (A e 1, 2026-12-23 — `design/atraso-e-letra.html`, escolhidas pelo Nuno; no código)

Substitui, no cartão do voo E3, as cidades em pequeno, os aeroportos por cima da linha e a linha discreta do limite.
- **O limite dentro do cartão do voo**, em todos os dias de voo: a **margem em grande** (`TXT3.margin`, 26) com "de margem" à
  esquerda; "Dentro do limite" e "PSV 8 h 35 de 11 h 45" à direita, sem cor. Fora disso é uma **faixa dentro do cartão**: laranja com "!"
  (só com o comandante, 205(f)), vermelha com "✕" (acima do limite) ou a tracejado, neutra (incerto). No atraso a faixa diz "projeção"
  e tocar nela abre a lei; "ainda sem o atraso" nunca leva veredicto.
- **O atraso por tempo:** à espera do avião, o voo primeiro e **"Depois do voo"** (cabeçalho e um grupo neutro com a pernoita e o
  "Possível RDP", sem cor: ainda não há nada a tratar). **Ao aterrar**, "Aterraste às" e, com duas coisas ou mais, o cartão laranja
  **"Para tratares"** no topo, uma linha por coisa; com uma só, a linha laranja de sempre.
- **As legendas a 13** (`factLbl`, `cardSub`, `cardNumLbl`, `slimSub`, `dur`), na app toda. Abaixo disso só os rótulos em maiúsculas (`kind`,
  12) e a barra de abas, os selos e os sinais (11). **O título do dia** (`TXT3.dayTitle`, 20) diz a rota inteira; as cidades ficam só para o
  VoiceOver. O número do topo passou de 62/58 para **60 a 390 e 56 a 375**, igual no Início, na Escala e nos Números.
- **Medido:** contraste ≥ 4,5 em todos os textos do Início, de dia e de noite (`onCardKind` subiu para 82 %: a 80 % dava 4,49 no
  vermelho da noite); zonas de toque ≥ 44 com a folga.

### O mapa das cores (escolhido pelo Nuno a 2026-11-13: B, "frio e quente" — esboço `design/cores.html`)

**Porquê.** Contado no código: o verde dizia "ganhaste", "está dentro" e "toca aqui"; o laranja dizia "perto", "falta um dado",
"incerto" e "folga trabalhada"; o vermelho aparecia aos 90 %, antes de passar o limite. Uma cor com cinco sentidos não se
aprende. E a app vive no mundo do cockpit: na cabine de pilotagem o vermelho é aviso, o âmbar é cautela, e essas cores usadas
para outras coisas "devem ser limitadas" (CS-25.1322); quando está tudo normal não se acende nada (o "cockpit escuro").

**A regra para o tripulante, numa frase: frio é a tua escala, quente é para olhares.** Cinco famílias, uma tarefa cada:

| Família | Tarefa | Tokens |
| --- | --- | --- |
| Base | a secretária, a folha, a tinta, os cinzentos — quase tudo | `CARD.desk/sheet/ink/neutral` |
| Tipo (frio) | o que é: voo · serviço em terra · repouso e pernoita; só nos cartões e barras da escala, sempre com o nome escrito (A3) | `CARD.flight` céu vivo `#6DBEFA` · `CARD.ground` lilás-rosado `#C3A1BE` · `CARD.rest` salva `#B4C2A2` (noite `#58AFEC` · `#B592B0` · `#A3B490`) |
| Estado (quente) | perto do limite, falta um dado, pede uma ação = laranja com "!" e a palavra · passa o limite = vermelho com "✕" e a palavra · **dentro = sem cor** · **incerto = neutro tracejado** com as duas pontas (não é um aviso) | `CARD.alert` `#F0854A` · `CARD.stop` `#EC7A6C` (3.0) · `PELE.warn/warnText/red` (2.0) |
| Dinheiro | **verde só no que se ganha** (+€); totais e parcelas a tinta; nunca vermelho no dinheiro; o dinheiro esquecido é "pede atenção" | `CARD.gain` / `CARD.night.gainOut` (3.0) · `MONEY.gain/gainSoft` (2.0) |
| Ação | o que se toca é tinta; o amarelo da marca só no "ao vivo" (o painel, o ponto da pílula); apagar e erros: vermelho só no texto | `BRAND.action` · `BRAND.signal` (ao vivo) |

**Regras que vêm com o mapa:** "perto" é a mesma conta em toda a app — 85 % do limite (o Início, `data/today.js` e agora os
Números); "passa" é acima de 100 %. A fadiga é um risco, não um limite: alta = laranja, nunca vermelho. A radiação só fica
vermelha acima do limite de dose (20 mSv/ano, Diretiva 2013/59/Euratom art. 9.º); os 6 mSv são uma classificação (art.
40.º) → laranja. Um documento caducado é vermelho (passou a data). **O guardião tranca o verde:** `PELE.ok*`/`PLATE.ok`
fora de `data/constants.js` é regra dura (exceção: o medidor da palavra-passe, antes de entrar na app).

**Medido (WCAG 2.1 e ΔE em Lab com a simulação de Machado para deuteranopia e protanopia; abaixo de ~15 confunde-se de
relance):** voo × atenção 97 · 92 · 80 (com a areia era 33 · 12 · 16 — um aviso podia parecer só mais um voo) · voo × terra
37 · 31 · 23 (os dois sempre com o nome escrito) · pior par de todos repouso × passa 19 · tinta sobre voo 9,12 · terra 8,04 ·
repouso 9,81 · atenção 7,16 · passa 6,64 · a linha a 82 % ≥ 5,07 e o rótulo a 80 % ≥ 4,91 de dia; **de noite o vermelho
falhava** (a linha a 4,38:1 sobre `#DC6B5E` — apanhado pelo guardião das cores a 2026-11-14 e corrigido para `#DF7366`, 4,6:1).
**O tom, escolhido pelo Nuno ("vou pelo que recomendas", 2026-11-13):** o tom 2 de `design/cores.html` §4 — céu vivo +
lilás-rosado, procurado entre milhares de tons frios com a liberdade "podes usar todas as cores que existem, caso seja
necessário". Mantém "lilás = terra". (Os outros: tom 1, o do esboço, voo × terra 21 · 19 · 14; tom 3, céu vivo + azul-petróleo,
27 · 27 · 26 mas a terra na família do voo.)

**No código desde 2026-11-13:** os tokens com nome de tarefa (`CARD.flight/ground/rest/alert/stop`, `MONEY`), o Início, a
Escala e a régua do dia na B, e as páginas 2.0 com os sentidos arrumados (verde só no dinheiro; dentro sem cor; incerto neutro;
os 90 % dos Números, o "Amarelo", a fadiga e a radiação). **Fica para a migração de cada página:** o resto dos laranjas e
vermelhos da 2.0 revistos um a um, e o amarelo da marca (`BRAND.signal/marker`) como sinal de seleção nas páginas 2.0.

### O padrão da cor (2026-11-14 — análise das melhores apps e das regras da Apple e do cockpit; pedido do Nuno)

**As regras (valem para todos os ecrãs, de dia e de noite):**
1. **Uma cor, um significado** (Apple HIG: *"Avoid using the same color to mean different things"*). A tabela do mapa B, acima, é
   fechada: um token novo entra primeiro aqui, com a sua tarefa.
2. **A cor nunca vai sozinha** (*"Avoid relying solely on color"*): o âmbar leva "!" e a palavra; o vermelho leva "✕" e a
   palavra; o tipo leva o nome escrito; o "ao vivo" leva o título do estado ("Em voo").
3. **Vermelho e laranja só para alertas** (a lógica do 14 CFR 25.1322 / CS 25.1322: vermelho = aviso, âmbar = cuidado; o uso
   para outras coisas é limitado, para não gastar o alerta). O que é só informação vai a **neutro** (os avisos: `tone: 'info'` —
   as férias por gozar). Âmbar (era laranja até à S2) = cuidado, falta um dado ou pede uma ação (a escala que mudou, o aeroporto atrasado, o documento
   a caducar, o dinheiro por confirmar).
4. **O contraste é medido, não visto** — pelo guardião (`npm run test:design`): o texto 4,5:1 sobre o seu fundo, de dia e de noite
   (regra dura); os sinais sem texto 3:1 e o laranja e o vermelho distinguíveis para quem não vê o vermelho e o verde (ΔE ≥ 20 em
   deuteranopia) — dívida que só pode descer (`sinalFraco`, `laranjaVermelho`).
5. **Três versões de cada cor:** claro (`CARD.day`), escuro (`CARD.night`) e, a seguir, contraste aumentado (a Apple pede-o).
6. **A cor de fundo comunica, não decora** (Apple: *"Use background color when you have something to communicate"*): a cor do
   tipo nos cartões da escala; a ordem de importância vem do tamanho e do sítio, não da cor.
7. **Testar ao sol e no escuro**, no iPhone (*"In dark environments, colors appear bright and saturated"*).

**Decidido pelo Nuno a 2026-11-14** (esboços `design/cores-decisoes.html` e `design/modo-noite.html`):
- **G1 — o verde fica no dinheiro.** Só no que se ganha (`CARD.gain`, `gainOut`); nunca quer dizer "está bem" — dentro do limite
  não tem cor. (Recusados: G2, o dinheiro a tinta; G3, o verde = "normal" como no cockpit — acenderia cor quando está tudo bem.)
- **O2 — só o principal cheio.** No Início, o primeiro cartão de tipo (o serviço de agora) fica com a cor cheia; os outros de tipo
  passam a neutros com um **quadradinho da sua cor** (10 pt no rótulo do cartão grande, 12 pt à frente da linha fina). Os avisos
  ficam cheios — pedem olhar. Decide-o `data/homeCards.js` (`oneFull`, golden `test:homecards`); desenha-o `components/HomeCards.js`
  (`swatch`). O rótulo do cartão neutro fica na tinta neutra (no esboço saía na cor do tipo escurecida: seria mais uma cor por tipo).
  Os traços dos cartões (a linha do dia, a barra, os fios) seguem a tinta do cartão (`toneOf` → `line`/`track`), para um neutro à
  noite não ter traços pretos.
- **S2 — âmbar no lugar do laranja + o ponto com aro.** `CARD.day.alert` #F0854A → **#F2A33A** (ΔE 32,5 para o vermelho em
  deuteranopia; o texto 6,32:1); `CARD.night.alert` #EE7C40 → **#EDA03A** (ΔE 33,2; 6,13:1). O ponto "ao vivo" de dia ganha um
  **aro de tinta** (`CARD.day.liveRing`, 2 pt por fora; 14,1:1); de noite não precisa (10,4:1). O mesmo aro nos pontos "por
  confirmar" da Escala (o âmbar sozinho dá 2,08:1 sobre o branco). As duas dívidas do guardião (`sinalFraco`, `laranjaVermelho`)
  desceram a 0. A palavra nos ecrãs passou de "laranja" a "âmbar".
- **N3 — o modo noite com a cor em tom fundo.** Os cartões de tipo ficam na mesma cor em tom fundo (azul-noite #1F4B6E, ameixa
  #4B3550, musgo #36452F) com letra clara; os avisos (âmbar, vermelho) ficam vivos. **Segue o claro/escuro do iPhone** (o Nuno,
  2026-11-14). **No código a 2026-11-17** (ver "O modo noite no código", logo abaixo).

### O modo noite no código (N3, 2026-11-17 — segue o iPhone, na app toda)

**Cores vivas.** Cada paleta tem duas versões em bruto, o dia e a noite (`PELE_DAY`/`PELE_DARK`, `CARD.day`/`CARD.night`,
`BRAND_DAY`/`BRAND_DARK`, `MONEY_DAY`/`MONEY_DARK`, em `data/constants.js`), e uma **viva**, que é a que os ecrãs usam: `PELE`,
`CARD.auto`, `BRAND`, `MONEY`. No iOS cada cor viva é uma `DynamicColorIOS` — o próprio iOS troca o claro pelo escuro quando o iPhone
muda, também nas folhas de estilo fixas. Fora do iOS (o Android ainda não está montado; os testes) a viva é a do dia.
**A paleta em bruto só com motivo**, e o guardião tranca-o: o Início e a barra de abas (pelo gancho `useDark()`, `hooks/useDark.js`:
animam e comparam cores), o que é sempre igual nos dois modos (o balão das guias, o aviso, o poster do ano, que vai
como imagem), e a navegação (a carteira das Validades saiu a 2026-12-23). As barras de estado: `style="auto"`.

**As regras da noite (todas medidas pelo guardião, de dia e de noite):**
- **As superfícies da noite são as do 3.0:** o papel do 2.0 = a folha (#1F222A), o suave = o neutro (#2A2E38), a tinta = a clara
  (#F4F2ED). Tinta sobre o papel 14,21 · o cinzento 6,30 · o âmbar de texto sobre o seu suave 5,43 · o vermelho sobre o seu suave ≥ 4,5.
- **Os cartões de tipo pintam-se com o seu FUNDO** (`flightFill`/`groundFill`/`restFill`: de dia a própria cor; à noite o tom fundo)
  e a letra `onFill*` (à noite a clara: 5,91 · 6,91 · 6,55 a 80 %). **`flight`/`ground`/`rest` ficam a cor VIVA** de dia e de noite,
  para os sinais pequenos (o quadradinho, o anel do dia na Escala, as barras): um sinal no tom fundo não se via (1,5:1). Os avisos
  (`alert`/`stop`) ficam vivos, com a tinta escura (`onCard*`), nos dois modos.
- **A tinta inverte** (o que se toca: botões, escolhas, a linha da ação principal) — à noite é clara, com a letra escura por cima.
- **A placa (`PELE.slab`) não inverte:** o que é sempre escuro com letra branca (o aviso, o balão das dicas e das guias,
  os cartões da Informação, a faixa sem rede, o disco das iniciais, o visto da conta criada). De dia é a tinta; à
  noite sobe um degrau acima da folha (#383D48), para se destacar dela. A letra: `onSlab` · `onSlabSub`.
- **A marca à noite:** a marcação desce a um amarelo baço (`rgba(255,184,0,.24)`; a tinta clara por cima 8,23); o botão principal
  inverte e o ícone dele passa à letra do botão (`BRAND.onAction`). Os sinais e o painel ficam amarelos (já se veem no escuro).
- **Uma superfície por cima de um cartão neutro** (o botão do hotel, o selo "real"): `CARD.*.raised` — de dia o branco, à noite um
  degrau acima do neutro. A pílula do dinheiro (`CARD.chip`) fica branca nos dois.
- **O interruptor ligado:** `PELE.toggle` — de dia a tinta; à noite um cinzento médio (a bolinha branca 3,1:1; a tinta clara dava 1,1).
- **O dinheiro à noite:** `MONEY.gain` sobe de luz (#7BE3B0, 10,19 sobre o papel), como o `gainOut` do 3.0.
- **Os ícones** nascem outra vez quando o iPhone muda de modo (`key` = o modo, `components/Icon.js`).
- **Todos os estados do Início à noite**, desenhados a partir do código: `design/estados-todos-noite.html` (`node scripts/render-estados.js`).

### A verificação (W1, 2026-11-14 — `design/calma-uau.html`, escolhida pelo Nuno; no código antes do report)

Antes do report, uma linha neutra logo a seguir ao cartão do voo, com três sinais lado a lado: **Voo · Avião · Aeroporto**. Cada
sinal é um anel (24 pt) com o nome (`TXT3.checkK`, 14) e o que diz por baixo (`TXT3.slimSub`); o título em cima à esquerda
("Tudo a horas" / "Voo a horas" / "O voo ao vivo às 02:15") e "visto 03:33" à direita. **Certo** = o anel fecha e aparece o visto, a
tinta do cartão; **sem dados** ou **por ver** = o anel a tracejado, sem visto. **Sem verde** (dentro sem cor). O anel desenha-se
quando o sinal passa a certo (motion §7, `CheckRing`). Ocupa o lugar de um aviso: com qualquer aviso ou o limite incerto, sai; e,
como um aviso, faz a pernoita passar a linha fina (1 principal + 2). O que se escreve decide-o `data/homeCards.js` (`calmOf`, golden
`test:homecards`); "o aeroporto está normal?" é `airportCalm` (`data/flightDelay.js`, golden `test:flightstatus`: 8 partidas ou
mais e sem aviso). **Na folga** (F2, abaixo): os mesmos três sinais, sem caixa, por baixo da voz — Escala · Validades · O mês. **Tocar no
cartão** (2026-12-26, a W2 do esboço) abre a folga do avião por baixo dos sinais: a linha do cartão do voo (`DayLine`, `fill` = o avião
ocupado) com aterra · pronto · partes, a folga em palavras e a conta por escrito. O cartão inteiro é o botão, com a seta ao lado do "visto";
sem dados do avião não há seta nem toque.

### O porquê dos números do topo (Q3, 2026-11-14 — `design/topo-porque-2.html`, escolhida pelo Nuno; no código)

Os números do topo com conta e lei (o "PSV até", a margem no PSV, as horas de 7 dias, o PSV do dia fechado) levam um **sublinhado
pontilhado** — o sinal de "isto tem explicação"; o "§" sozinho dizia "lei", não "toca". **Os pontos são desenhados** (`DotRule` em
`components/HomeCards.js`), não o sublinhado do iOS, que cresce com a letra (no iPhone, 2026-11-14: no número grande, traços de 5 ×
3,7 pt a 16 pt do número; nos factos, 0,67 pt e 16 pt para lá do texto). As medidas são as do esboço, medidas no navegador: no número,
pontos de 3 pt com passo de 6,5, a 8 pt do pé dos algarismos, com a largura das letras; nos factos, pontos de 1,5 com passo de 4, a 1 pt
do pé, com a largura do texto; a tinta a 50 %, de dia e de noite. Tocar abre **a folha da Prova a começar pela conta desenhada**: a soma de cima a baixo (as parcelas, o fio, o total — "Report
05:15 · + Máximo · 3 setores 11 h 45 · = PSV até 17:00") ou a barra do limite (o valor, o máximo pequeno, a barra, "ficam 29 h"; a
imagem 3462; acima do limite, a barra vermelha e "✕ passa 3 h"); por baixo, os campos de sempre (a regra, o artigo, a fonte). Na 1.ª
vez, o balão das guias aponta o primeiro número sublinhado (`docs/guias.md`). O que se escreve decide-o `data/homeCards.js` (a saída
`why`: `title`, `calc`, a chave da Prova; golden `test:homecards`); a definição do PSV entrou na Prova (`psvDef`, ORO.FTL.105(12)).
(Antes, a P2: a conta numa linha por baixo do topo — o Nuno achou que não ficava bem.)

### A folga, 1 principal + 2 (F2, 2026-11-14 — `design/folga-1-2.html`, escolhida pelo Nuno; no código)

Numa folga o principal é **a calma**: a voz (V2 — uma frase na folha, sem caixa: `TXT3.voiceB` 20 a cheio e `TXT3.voiceT` 17 mais
leve, alinhada com o texto dos cartões; as frases do motor `data/stateVoice.js`, sem as do tempo nem a do aviso) e, por baixo, os três
sinais sem caixa (Escala "lida às hh:mm" · Validades "em dia" · O mês "nada por confirmar"; sem o dado, "sem dados" / "nenhuma
registada"). Depois **o próximo serviço numa linha com o dia** (como a B3: "Sexta 13 · daqui a 2 dias", o report à direita — o topo
já diz quanto falta). Depois **um secundário**, pela prioridade: o 2.º aviso que pede ação > as férias (de novembro em diante, com
dias por gozar — CT art. 240.º) > o mês. **Com um aviso que pede ação** (a escala mudou, os documentos, a auditoria do mês — que passou
a correr também na folga), o aviso é o principal e a voz e os sinais calam-se. Os avisos que pedem ação passam à frente das férias
(só cabem 2). A voz também nas férias e na baixa, por cima dos cartões, e só sem avisos. Decide-o `data/homeCards.js` (golden
`test:homecards`); o ecrã passa `voice` e `watch` (`screens/HomeScreen.js`).

### As alterações da escala (E2, 2026-11-14 — `design/escala-mudou.html`, escolhida pelo Nuno; no código)

O aviso "A escala mudou" deixa de ser só uma contagem: é um cartão âmbar com o "!" (o tipo, "N alterações" e "lido às hh:mm" em
cima), uma linha por alteração — **o dia grande à esquerda** (`TXT3.fact`, o dia da semana em `TXT3.kind`; a imagem 3409), o que
mudou a cheio com **o antes riscado** (`TXT3.lineVal`), o pormenor por baixo (`TXT3.slimSub`; o cancelado riscado) — numa caixa
branca translúcida (`CARD.go`), até três linhas e "e mais N", e a barra **"Rever e aceitar · nada entra sem ti"** (`CARD.act`). O
cartão inteiro abre a revisão. O que se escreve decide-o `data/homeCards.js` (`changesCard`, golden `test:homecards`: a mais
próxima primeiro; o campo que mais pesa — report > rota > tipo > off-block > on-block > setores). "Lido às" é a hora da deteção
(a app não sabe quando a empresa mudou). Sem os dados do diff, fica a linha de antes.

### O calendário perdido (A2, 2026-12-23 — `design/calendario-perdido.html`, escolhida pelo Nuno; no código)

A app deixou de conseguir ler a escala: âmbar com "!" (pede uma ação; não é um limite). **Na folga**, quando é o principal, um cartão com
o porquê, a data da última leitura e o botão certo: "Abrir as Definições" (permissão desligada) · "Escolher o calendário" (apagado ou
recriado) · "Ligar ao calendário" (telemóvel novo). A frase calma e os três sinais calam-se. **Nos outros estados** encolhe para a linha dos
avisos, antes do cartão do serviço: o cartão inteiro não cabia sem deslizar num dia de voo (medido). Tocar na linha explica e pergunta;
nunca salta sozinha para as Definições. Um limite ultrapassado (vermelho) passa à frente. Quem só importa PDF nunca é avisado. O que
diz decide-o `data/calendarLost.js`; onde entra, `data/homeCards.js` (`leadWarn`) — golden `test:homecards`. O texto do cartão vai até
quatro linhas (`subLines`), para se ler inteiro com a letra do sistema grande.

### A companhia, a tua linha do tempo (B, 2026-12-23 — `design/mudar-companhia-3.html`, escolhida pelo Nuno; no código)

Um cartão neutro por **companhia e função**, a de agora em cima com a pílula "AGORA": o nome (`cardTitle`), a categoria com a cidade
(`slimSub`) e as datas (`lineVal`). Com mais de um, um fio à esquerda liga-os, com um ponto cheio no de agora. Por baixo, o calendário da
escala. **Juntar é o círculo do menu**, e a página não o repete.
- **A folha** (`components/CompanySheet.js`) segue a regra dos campos (§11): cada campo abre a lista na MESMA folha (o ‹ volta) e a data abre a
  roda por baixo. Só se pergunta o que muda.
- **Antes de gravar, uma frase diz que meses mudam**; ao tirar um período, o aviso diz com que companhia ficam. Tudo tem "Desfazer".
- O que se pergunta e as frases: `data/companyBoard.js` (golden `test:company`). O ecrã: `screens/CompanhiaScreen.js`.

### A Biblioteca, por assunto (A, 2026-12-24 — `design/biblioteca-3.html`, escolhida pelo Nuno; no código)

Três grupos em cartões neutros (`slimTitle` + `slimSub`, linhas de 52): a lei, o teu acordo, os textos oficiais. **Cada linha já diz o que lá está**
("60 h em 7 dias, 190 h em 28"). A procura é o círculo do menu: o topo passa a campo com "Fechar" escrito, e a página não a repete.
- **A folha** (`components/RuleSheet.js`) tem dois andares: o assunto (o nome da regra, a sigla com a cláusula, e o valor à direita) e a regra (o
  valor em grande, "Como se conta", "Exemplo" e o botão largo "Abrir o texto oficial"), com ‹ para voltar.
- **O nome antes da sigla**, os valores em euros e da categoria de quem lê, e a cláusula sempre à vista. Um intervalo ("26,00 a 81,25 €") encurta a
  linha de baixo, para a cláusula não partir.
- O que cada regra diz: `data/libraryBoard.js` (golden `test:library`). O ecrã: `screens/BibliotecaScreen.js`.

### A mudança de estado (M2, 2026-11-14 — `design/mudanca-estado.html`, escolhida pelo Nuno; no código)

Quando o Início muda de estado sozinho (o report chega, o voo aterra, o dia fecha), **o painel de partidas**: o título sai para cima
e o novo entra de baixo (16 pt, 220 ms); no número, **só os algarismos que mudam rolam** (o antigo sobe e desvanece, o novo entra de
baixo, 0,45 em, 260 ms, 45 ms entre eles; os iguais ficam quietos — 05:15 → 06:15 rola um); a frase, os factos e a unidade aparecem
(220 ms, só se mudaram); os cartões novos sobem 8 pt e aparecem enquanto os anteriores desvanecem por cima; **com a cor da M3**: o
fundo e a folha passam de uma cor para a outra em 260 ms quando mudam (o dia passa a noite) e o cartão principal cruza da cor antiga
para a nova. Com a tinta mudada (dia ↔ noite) rolam todos os algarismos. Só quando o estado muda com o ecrã à vista — nunca ao abrir;
com os movimentos reduzidos a troca é imediata. A linha do número não muda de medidas: o algarismo que rola é uma cópia por cima,
posta pelas larguras da Hanken (`data/fontMetrics.js`, os dígitos são tabulares), e o da linha fica transparente até ao fim. Peças:
`hooks/useStateShift.js` (quando há passagem e a fotografia do estado anterior; `useColorPass`) e, em `components/HomeCards.js`,
`ShiftView`/`ShiftText`/`GiantLine` (tempos em `SHIFT`). O movimento está no inventário (`docs/motion-design-system.md` §7).

### A Simulação (S1, 2026-11-15 — `design/simulacao-3.html`, escolhida pelo Nuno; no código)

A pergunta é "se eu fizer este serviço, posso?" (muitas vezes ao telefone com a escala). **Uma folha só, sem "Simular"**
(`components/SimulationSheet.js`): o topo como o do Início (o título "Simulação", "Fechar", a frase "nada fica na escala"); na folha,
**em cima o cartão do dia do Início**, que se constrói enquanto se escreve — dentro, a linha do limite; fora, o vermelho com "✕" e o
motivo por cima dele; incerto, neutro e tracejado; sem um dado, um cartão que diz qual falta. **No meio, os campos** (a regra das
folhas: rótulo pequeno, valor grande, fio — `FieldInput`): o tipo em pílulas (uma fila que desliza), o dia com ‹ ›, o report e o
último calço lado a lado, a partida e os setores com − / +, a rota (que manda nos setores). **Em baixo, "O resultado"** (no fim, para
nada saltar por cima dos campos enquanto se escreve): os avisos que faltam (sem repetir o de cima), quanto recebes (com os cêntimos,
o verde só no dinheiro), o repouso antes e o mínimo a seguir com a hora, os limites à volta, as validades no dia, a fadiga (sem cor) e,
se nesse dia já há um serviço, que o simulado fica no lugar dele. **Os casos especiais da lei são campos da folha do dia** (2026-12-26, a 1 de
`design/calculadoras-3.html`; `components/SimCases.js`, com o que se mostra em `data/simCases.js`): "Pausa longa em terra" (com dois ou mais
setores; a 2 de `design/pormenores-3.html`, no lugar dos "Pormenores"), "Standby antes" e "Report adiado"
sempre, os outros só quando contam; tocar abre o campo ali mesmo, com as pílulas, as horas e a frase da conta ("O máximo desce de 11 h
para 9 h: …"), e o veredicto preso em cima responde logo. As "Calculadoras da lei" e os "Pormenores" saíram. "Horas de voo" e "Fim do serviço" são um par de campos por baixo da rota
(`components/SimHours.js`); um valor calculado fica no campo com uma nota pequena à direita, na linha do valor ("pela rota", "pela pausa"), e
um valor errado leva o fio vermelho com a frase por baixo do par, à largura toda. **O sinal do cartão do dia** (a A): uma 3.ª linha, na cor do
título, com o que o dia tem de especial. O que se mostra
decide-o `data/simSheet.js` (golden `test:simsheet`); o cartão do dia é o do Início (pedido ao `homeCards`), o motor é o
`simulateDuty`. **O tempo de voo sem as horas das pernas não se sabe** (ORO.FTL.105(13): por setor, sem o tempo no solo): a conta
corre com as duas pontas e, onde a resposta muda, o cartão diz "Incerto" com as duas e o motivo (`simFlightRange`). **Por fazer:**
juntar um serviço ao que o dia já tem (o extra colado).
**Acertos da revisão de 2026-11-16 (erros objetivos, sem esboço):** todos os toques chegam aos 44 pt (as pílulas do tipo com 34 e o
− + com 40 ganham área de toque, o desenho não muda); com a rota escrita, o − + sai e fica "pela rota" (era um botão que não fazia
nada); nos limites (1 e 8 setores) o − ou o + apaga-se; para o VoiceOver, o dia e os setores são um só controlo que se ajusta e
diz o valor novo, e **o veredicto anuncia-se quando muda** (assenta 0,8 s; o texto é o dos cartões — `voice` de `simCards`,
golden `test:simsheet`); as pílulas seguem a letra do sistema até 130 %; a frase do topo passa a duas linhas em vez de se cortar.
**V3 · um serviço ou uma troca (2026-11-16 — `design/simulacao-varias.html`, escolhida pelo Nuno; no código).** A Simulação passou a
ser **a linha do tempo**: em cima o veredicto (da troca; com um dia só, o desse dia — o mesmo do S1); por baixo, como a Escala, **a
data grande à esquerda e um cartão fino por dia** na cor do tipo (a **Folga** na cor do repouso, "No lugar de LIS → OPO → LIS"; o dia
que passa leva o "✕" e o motivo) e, **entre os cartões, o repouso** ("17 h 25 de repouso · mín. 12 h", num fio tracejado — só quando
vem do dia de cima); "＋ Juntar outro dia" (o dia a seguir ao último, tracejado); em baixo o resultado (os dias trocados, **o dinheiro
da troca** — o que ganhas menos o que perdes, com os cêntimos —, o repouso antes de cada dia e o mínimo depois do último, os limites
à volta, as validades, a fadiga do dia mais cansativo) e "Limpar a simulação" (com Desfazer). **Tocar num dia abre a folha dele**
(`components/SimDaySheet.js`, sobre a `PeleSheet`): o dia e **o veredicto desse dia pregados em cima** — a parte de baixo desliza e
encolhe com o teclado, para o veredicto nunca ficar tapado —; os campos do S1 (o tipo agora com a Folga, que só pede o dia). Na
primeira vez a folha do 1.º dia já vem aberta. **Cada dia conta com os outros** como se já estivessem na escala (a folga tira o
serviço desse dia e os outros serviços dele; um serviço simulado fica no lugar do guardado). A lista fica até "Limpar" ou ao fim do
dia (no telemóvel); nada vai para a escala. O que se mostra: `simSequence`/`seqCards`/`seqDayCards`/`seqMoney` em `data/simSheet.js`
(golden `test:simsheet`, secções 12–18).

### As durações (D1, 2026-11-14 — `design/duracoes.html`, escolhida pelo Nuno; no código do Início)

**Os dois pontos são só das horas do relógio; uma duração escreve-se sempre com "h"**: "8 h 35", "12 h", "45 min" (o `F.dur` de
`data/homeCards.js`). No cartão do voo estão as duas lado a lado (report 05:40, parte 06:40 · PSV 2 h 35 de 12 h 30): com dois pontos,
"de 12:30" lia-se como uma hora. É a regra das companhias no Mobbin (Skyscanner "7h 6m", Delta "6h 27m", Qantas "17h 38min").
No número grande, o "h" pequeno ao meio, como a unidade (34 pt, o mesmo espaço dos dois lados): **8 h 35** — o motor dá
`{ l1: '8', unit: 'h', l1b: '35' }` (`giantDur`); menos de 1 h, "45 min"; horas certas, "9 h". Os dados continuam a chegar ao motor
como "h:mm" (`durOf` escreve-os com "h"). Golden `test:homecards` (o selo do cartão nunca leva dois pontos).
**Na app toda (o Nuno, 2026-11-14: "para ficar tudo igual")**: uma só função, `data/duration.js` — `durHM` (minutos → "8 h 35"),
`durText` (o "h:mm" que os motores devolvem → "8 h 35"), e, nos campos onde se escreve uma duração, `maskDur` + `parseDur` (o mesmo
teclado de algarismos das horas; "135" → "1 h 35"; também lê "1:35"; placeholder "0 h 00"). Os motores (FTL, AE, Simulação) continuam a
guardar e a trocar "h:mm" como dados — muda só o que se escreve. Golden `test:duration`. **Duração nova escreve-se com `durHM`/
`durText`, nunca com um `${h}:${mm}` à mão.** A Escala já escrevia assim (`escalaDay.fmtDur`); o Início usa o `F.dur` (o mesmo, e
"N dias" acima de 48 h).

### Peças escolhidas a 2026-11-13 (das 57 referências de `referencias/Para a app/`)

**Um dia abre sempre na mesma folha (F1 de `design/abrir-dia.html`, escolhida pelo Nuno a 2026-11-16; no código):** a folha do serviço
(`components/ServiceSheet.js` — a janela nativa com o `DutyDetailBody`) abre por cima de onde se está: na Escala, no Início e nos
Números (pela Auditoria do mês). "Fechar" ou puxar para baixo volta exatamente lá — sem mudar de aba. O ecrã do Detalhe dentro da
aba Escala saiu. As Validades (uma página) empilham-se na aba onde se está (o Início e o Perfil têm-nas na pilha). Para abrir a
folha logo depois de outra, esperar `SHEET_AFTER_MS` (no iOS, um Modal a abrir com outro a fechar bloqueia o ecrã).

**No código (2026-11-13, ainda mais tarde):** o "Ver tudo" (o corpo do Detalhe, `DutyDetailBody`) está no 3.0 — escolha B de `design/detalhe-3.html`: o cartão de cor do serviço com a perna B2 (DH marcado) e os cartões neutros (Limites com a barra B9, Completar, Horário com a régua B3, Pernoita com "Mapas ↗", Pagamento com o total em A1, Outros serviços com a linha B7). Serve a Escala e o ecrã do Detalhe.

**As Validades, por data (A de `design/validades-3.html`, 2026-12-23):** o topo é o `HomeTop` com o voltar à esquerda (`left`) e "Juntar" à direita;
um cartão por data, com o dia e o mês em grande à esquerda (a imagem 3409); o que caduca no mesmo dia fica junto; a cor só no que caduca em 30 dias
("!") ou já caducou ("✕"), com "Já renovei"; sem data, cartão tracejado (incerto); o ano escreve-se quando muda. As linhas têm 44 pt. O que vai
para onde: `data/validityBoard.js`, golden em `npm run test:validities`. A folha: `components/ValiditySheet.js` (campos F2 e a roda da data).

**No código (2026-11-13, mais tarde ainda — substitui os parágrafos seguintes):** o dia do mês é o **círculo A** de `design/escala-circulos.html` (o número num círculo de 38 pt; o anel com uma fatia por serviço, pela hora, na cor do tipo, com um fio de 5° entre fatias; os dias feitos iguais aos outros (sem sinal de "feito"); férias e baixa = anel tracejado; **um código que a app não conhece = o cinzento** (o anel inteiro com o código por baixo, ou uma fatia ao lado de um serviço; a 1 de `design/escala-codigo-novo-3.html`, 2026-12-24); hoje = disco a tinta por dentro; o escolhido = anel de tinta por fora; o destino e a lua por baixo; desenhado com `react-native-svg`). **Tocar num dia** (a V1 de `design/escala-dia-por-baixo.html`): o mês fica inteiro, o topo recolhe (`HomeTop compact`) e os serviços do dia aparecem por baixo da grelha, no lugar da legenda; **tocar num serviço abre a folha dele** (janela nativa, `pageSheet`, com o `DutyDetailBody`). **A legenda** (P1 de `design/escala-legenda-5.html`): na 1.ª vez a guiada (balões sobre os dias verdadeiros — a peça `components/GuideBubble.js`, comum às guias da app, regras em `docs/guias.md`); depois **nada por baixo do mês** — o dia escolhido explica os seus sinais por extenso (pílulas neutras com a amostra), cada serviço leva à frente o anel do tipo num disco branco, e "O que quer dizer cada sinal? Ver no meu mês" repete os balões. **Tamanhos em sincronia com o Início:** o círculo 44 (os botões redondos do topo), o número 20 (`TXT3.fact`), o destino 12 (`TXT3.dur`), os dias da semana 11.

**Antes (2026-11-13, à noite):** a Escala é SÓ O MÊS, com o dia **Q1** de `design/escala-semana.html` (um quadrado de 56 pt, neutro quando há serviço, com o número e o destino; a cor do tipo só numa fita de 5 pt em baixo — dois serviços = a fita em duas, a rotação junta as fitas, férias e baixa a tracejado, feito = fita cinzenta; hoje = o quadrado a tinta; o escolhido, um contorno) e a legenda que filtra (L2). **Tocar num dia:** o topo recolhe para a fila das pílulas (`HomeTop compact`), o mês fica só na semana desse dia, em cima, e sobe uma FOLHA com pega logo por baixo (320 ms; reduzido = aparece): o cabeçalho com ‹ › ✕, uma linha por serviço e, no serviço aberto, o corpo inteiro do Detalhe (`DutyDetailBody`). Tocar noutro dia da semana troca o dia; deslizar na folha muda de dia, na semana muda de semana, na grelha muda de mês; a pega, puxar para baixo ou ✕ descem a folha (300 ms). A janela `pageSheet` e a agenda saíram da aba.

**Antes (2026-11-13, mais tarde):** a Escala era SÓ O MÊS (o dia A de `design/escala-mes.html`, a legenda que filtra L2) e tocar num dia abria-o numa JANELA (a folha nativa do iPhone, `pageSheet`): o cabeçalho com ‹ › ✕, uma linha por serviço, e no serviço aberto o corpo inteiro do Detalhe (`DutyDetailBody` `embedded`); deslizar para o lado muda de dia na janela e de mês na grelha. A agenda descrita a seguir saiu da aba.

**No código (2026-11-13, por ver no iPhone):** a Escala em AGENDA (esboços `design/escala-agenda.html` — A2 + o ano em
meses da A1 — e `design/escala-passado.html` — D; a página de `escala-cartoes.html` foi substituída no mesmo dia, depois de
vista no iPhone). Peças novas: **B14 · a barra do dia** (`components/DayBar.js`: a data à esquerda, o título, a lua, a 2.ª
linha com o outro serviço, a hora ou o que rendeu; hoje e o que vem na cor do tipo; **o que já passou a cinzento (neutro) com um ponto da cor do
tipo** — escolha D, o título a 16:1 e o € a 6,3:1) · **B15 · o ano em meses** (12 mosaicos: n.º de dias com serviço; o atual
com contorno; sem escala a tracejado) · **a linha das folgas** (tracejada; "Folga" só entre serviços, senão "Sem serviços na
escala"); **dois serviços no dia: uma 2.ª linha na barra diz o outro por escrito** (escolha 1B de `design/escala-acertos.html`;
os dois pontos ficam só na grelha) · **"Lista | Mês" no topo da folha** (escolha 2B; **B11** em `components/Segmented.js`, a
pílula de tinta desliza 220 ms, reduzido = salta). B1 (a célula, com os dois pontos — escolha C) vive no "Mês", com a legenda
das cores e dos símbolos por baixo (já não há botão do calendário); B2 nas pernas do cartão grande
de `components/HomeCards.js`; B3 (`components/DayRuler.js`) fica para o Detalhe do serviço; B4 no mês sem escala. O topo da
Escala é o `HomeTop` do Início. Tokens: `TXT3.month`. O que vai para onde: `data/escalaDay.js`, golden `npm run test:escala`.

O índice, imagem a imagem, está em `referencias/Para a app/README.md`. O Nuno escolheu A1–A4, B1–B4, B7–B12 e M1–M4, e a
B10 com as cores da origem. Ficam para depois: **B5** (a semana em acordeão, modo novo da Escala), **B6** (o resultado de
vários dias escolhidos na grelha — é número novo: golden primeiro) e **B13** (o ano em meses e o mês em pontos, nas
Estatísticas). Aqui fica a anatomia; as medidas fecham-se no esboço de cada página (Mobbin primeiro), e cada peça entra
no código quando migra a primeira página que a usa.

**Regras**
- **A1 · Dinheiro.** Em todo o € grande os cêntimos ficam visíveis, mais pequenos e mais claros (como o ",50 €" do Início
  em `TXT3.unit`). Nunca se abrevia ("56k") nem se arredonda.
- **A2 · ↗ só quer dizer "abre fora da app"** (fonte oficial, Maps, eCrew). Dentro da app abre o cartão inteiro; nas linhas
  de lista, ›.
- **A3 · A cor é do tipo.** Nunca a escolhe o utilizador, nunca há uma cor por mês, por dia ou por posição, e nunca vai
  sozinha: o tipo diz-se também em texto (etiqueta, legenda). As cores e as medições estão no mapa das cores (acima, B).
- **A4 · Ficam sempre de fora:** vidro e desfoque, degradés, néon, fundo escuro de dia, letra fina, avatares, dados de
  saúde.

**Peças**
- **B1 · A célula do mês.** Quadrado de cantos redondos com o fundo na cor do tipo e a etiqueta em `TXT.tag` (11,
  decidido a 2026-11-03); hoje = número num círculo a tinta, escolhido = contorno a tinta, dia vazio em branco (como em
  `design/escala-v2.html`). → Escala.
- **B2 · A perna.** As duas horas grandes (`TXT3.cardNum`), com o código e a cidade por baixo (`TXT3.cardNumLbl`);
  entre as duas, um fio com ✈ e a duração no selo do intervalo (`TXT3.dur`) — a peça das duas horas do cartão do Início.
  O número do voo numa faixa por cima; a hora Zulu só quando difere da local. (Corrigido a 2026-11-13 com o esboço da
  Escala: o Nuno aprovou as horas grandes.) → folha do dia, Detalhe do serviço, imagem de partilha.
- **B3 · A régua das 24 h.** 00:00–24:00 com o serviço (apresentação → fim) na cor do tipo e o repouso. Um código que a app não conhece desenha-se a
  cinzento, com o nome por baixo (2026-12-24). A faixa da WOCL só
  se desenha quando o motor a devolve para esse serviço (depende do fuso de aclimatação, ORO.FTL.105); a régua não calcula
  nada. Como se mostra o que passa a meia-noite decide-se no esboço. → folha do dia, Detalhe do serviço.
- **B4 · O estado vazio.** Mosaico de contorno tracejado com uma frase e uma ação ("Sem serviços em dezembro · Ler a
  escala"). → Escala, Números, Hotéis.
- **B7 · A linha de lista com o tipo.** Quadradinho com o ícone na cor do tipo · título · linha de data ou motivo · valor
  à direita. Nas listas datadas, a data grande na coluna da esquerda e o mês como eyebrow. → alterações da importação,
  eventos dos Extras, Disrupção, parcelas dos Números.
- **B8 · O fim da importação.** Folha com um selo redondo, uma frase com os números ("Escala lida · 23 serviços · 2
  alterações") e um só botão (`PrimaryButton`). → importação.
- **B9 · A barra do limite.** Eyebrow com a janela ("28 DIAS") · o valor ("62:15") com o máximo pequeno a cinzento
  ("/100 h") · barra a tinta · "faltam 37:45" (o que falta, nunca percentagem — `referencias/limites/`, 2026-11-03). Fica
  laranja só com o estado que o motor já devolve, nunca com um limiar escolhido no desenho. Num "Incerto", a palavra no
  lugar do valor e as duas pontas. → Números (limites FTL acumulados), Validades.
- **B10 · O € do mês em barra.** Barra empilhada das parcelas; cada parcela tem o valor em texto na legenda (ponto ·
  rótulo · € com cêntimos) e há uma fenda entre parcelas. O certo vai a cheio; o que é só máximo vai em contorno (o "certo
  e máximo" do acordo dos pilotos). Cores da origem (escolha do Nuno): per diem e setores = areia, dias em terra = lilás,
  base e extras = neutro. **Por resolver no esboço dos Números, com 2–3 soluções medidas:** o neutro sobre a folha branca
  dá 1,15, e a base — quase sempre a parcela maior — desaparece. → Números.
- **B11 · O seletor com pílula deslizante.** Cápsula com a escolhida numa pílula (a mesma da barra de abas); pode abrir um
  2.º nível dentro da escolhida. → Números (Mês | Ano; dentro de Ano: civil · 12 meses), Estatísticas. **No código desde
  2026-11-13:** `components/Segmented.js`, 1.º uso "Lista | Mês" na Escala (44 pt, cápsula neutra, pílula de tinta).
- **B12, como ficou no código (2026-12-23, `components/ProfileCards.js`; `design/perfil-8.html` · 1):** `ProfileGroup` = um cartão neutro
  (`CARD.neutral`, raio 22) com **duas ou três linhas**, 8 entre cartões; `ProfileRow` = ícone de 18 **sem círculo** numa coluna de 24, título, a
  resposta por baixo, o valor à direita e ›. Linhas de 54 (com resposta) ou 48. Um cartão com seis linhas de 60 dava 368 pontos e lia-se
  como um bloco cinzento. Um botão na linha ("Enviar") fica fora do toque dela. O que segue é a ideia antiga.
- **B12 · As linhas do Perfil.** Agrupadas em cartões brancos (`RADIUS.xxl`) com fios; ícone num círculo neutro
  (`CARD.neutral`) · rótulo · valor à direita · › ou interruptor ou "Mudar"; secções com eyebrow. Leva a pergunta do SNC
  reforçado (sim / não / não sei, por ano) e a qualificação LTC / TRI / TRE, e o cartão apagado com "EM BREVE" das
  companhias que ainda não estão (o mesmo texto no Perfil e na entrada). → Perfil, entrada.

**Movimento** (`Animated` de base, só `transform` e `opacity`, sempre com o ramo de movimentos reduzidos; durações das
linhas do `motion-design-system.md` §3)
- **M1** O Detalhe abre como ecrã empilhado com o cabeçalho na cor do cartão tocado: a continuidade faz-se pela cor (o
  zoom do cartão até ao ecrã ficou para o dev build a 2026-11-03).
- **M2** Os algarismos da contagem do Início rolam quando mudam (180–260 ms); com movimentos reduzidos, trocam.
- **M3** Um cartão que passa a laranja muda por cruzamento de duas camadas em opacidade (260 ms), não num salto; com
  movimentos reduzidos, troca.
- **M4** A pílula do seletor desliza em 220 ms, out(cubic); com movimentos reduzidos, salta.

O guardião (`test:design`) continua a valer: a migração de cada ecrã baixa o roquete, nunca o sobe.
