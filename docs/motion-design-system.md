# CrewPact — Motion Design System

> Movimento numa interface **calma**: subtil, raro, com propósito. Companion do [design-system.md](design-system.md).
> Criado 2026-07-09 — formaliza o que a app **já pratica** (os tokens saíram do inventário real do código, não de um template).

---

## §1 · Filosofia

Cada animação tem de servir pelo menos um destes: **feedback · continuidade · orientação · hierarquia · foco**. Se não serve nenhum, não existe — a pele é tipográfica e serena, e movimento decorativo compete com ela.

- Nada aparece/desaparece instantaneamente em **superfícies** (folhas, toasts, modais).
- Conteúdo estático não "dança": **máx. 1 momento orquestrado por ecrã** (a entrada). Loops ambiente só onde comunicam estado (skeleton = a carregar).
- Celebração é rara e merecida (conta criada) — não se banaliza.

---

## §2 · Stack técnico (regra da casa)

- **`Animated` core do React Native** com `useNativeDriver: true` sempre que a propriedade permita (transform/opacity). É o idioma de TODO o motion existente.
- **Reanimated — alinhado com a skill `animacoes` do método (revisto 2026-11-02).** A proibição antiga tinha uma razão técnica (no SDK 54 mexer no `react-native-worklets` crashava a Expo Go) que **acabou no SDK 58**: o Reanimated 4.7 vem na Expo Go e as versões são as do `npx expo install`, nunca à mão. Regra nova:
  - **O `Animated` core continua a base** — é o idioma de todo o motion existente, funciona e é disciplinado. Não se reescreve o que funciona.
  - **O Reanimated entra só onde o `Animated` não chega**, e o motivo fica escrito: (1) animações de **layout** (entradas, saídas, mudanças de altura) — substitui a `LayoutAnimation`, que anima alturas no thread JS e não tem ramo de movimentos reduzidos próprio; (2) gestos que precisam do thread de UI. Usa sempre `ReduceMotion.System` / `useReducedMotion`.
  - Peso: zero (já é dependência e já vem na Expo Go). A troca faz-se ecrã a ecrã, na revisão do bloco C, nunca de rajada.
- Gestos: `PanResponder` (PeleSheet).
- `useNativeDriver: false` aceita-se só quando a propriedade obriga (largura de barras, teclado) — transform/opacity primeiro.

---

## §3 · Tokens de duração

Formalizados do que a app já pratica (exemplos vivos citados). Animação nova escolhe a linha, não inventa números.

| Papel | Duração | Curva | Exemplo vivo |
|---|---|---|---|
| Micro-feedback (shake, kick de swipe) | 40–110 ms | linear / out | Login shake 55/55/45/40 · Escala swipe-mês 110 |
| Fade / transição de superfície | 180–260 ms | `Easing.out(cubic)` | PeleSheet in 180 · Login/Onboarding painel 130 out/200 in · Toast out 260 |
| Entrada de conteúdo de ecrã | 820 ms | out(cubic) | `useEnter` |
| Dados a crescer (barras, count-up) | 700–800 ms (+delay escalonado) | out(cubic) / linear | GrowBar 800 · MonthBar 700 |
| Loops ambiente | 650–750 ms por perna | inOut(quad) | Skeleton 750 · pulse 650 |
| **Morph pílula→cartão** (geometria contínua: o cartão nasce da pílula) | **360 ms** pequeno · **420 ms** grande (a duração escala com a DISTÂNCIA) | out(cubic), conteúdo assenta **+40 ms** | legenda da Escala 360 · família cheia 360 · poster Post⇄Story 420 |
| **Mudança de estado** (o painel de partidas, M2) | título **220 ms** (16 pt) · algarismos **260 ms**, **45 ms** entre eles (até 6) · o que entra **+40 ms** · cor **260 ms** | out(cubic) | Início: título, algarismos, frase/factos, cartões, fundo e folha (`SHIFT` em `components/HomeCards.js`) |

**Easing por defeito: `Easing.out(cubic)`** — chegada suave, arranque decidido. `in(cubic)` só em saídas.

---

## §4 · Springs

Só para **chegada física** de superfícies (folha, toast): sem overshoot exagerado.

- `bounciness ≤ 5` / `friction ≥ 9` — referências vivas: PeleSheet (speed 16, bounciness 3) · Toast (friction 9, tension 80) · Escala spring-back (speed 22, bounciness 4).
- **Exceção celebratória única:** `AccountCreated` (tick com `back(2)`) — o momento de conta criada pode ter alegria.

---

## §5 · Reduce-motion = contrato

`hooks/useReduceMotion.js` (lê `AccessibilityInfo`). **Toda** a animação de entrada, loop ou contagem salta para o valor final quando ativo; superfícies (folhas) degradam para **fade sem deslocação**. **Auditoria 2026-07-10: a app inteira cumpre** — useEnter · useCountUp · Toast · barras do Stats · TabBar · PeleSheet · Skeleton · DutyFormSheet · carteira das Validades · Login · Onboarding · AccountCreated · Lock. Exceção deliberada: **gesto direto persiste** (arrasto da folha/carteira, swipe-kick da Escala, shake de erro) — é manipulação/feedback, não animação decorativa. **Animação nova sem este ramo = bug**, não detalhe.
- **`LayoutAnimation` também (2026-11-02):** cada `configureNext` vive atrás de `if (!reduce…)`. Estavam 6 fora: 5 no `DutyFormSheet` (agora `layoutAnim()`) e o atalho `anim()` do `FtlCalcs` (35 chamadas, agora lê `reduceMotionNow()`). Código fora de componentes usa `reduceMotionNow()` de `hooks/useReduceMotion.js` (um ouvinte para a app toda).
- **Imposto por teste:** `npm run test:design` falha numa `LayoutAnimation` sem ramo de movimentos reduzidos ou num ficheiro que anima com `Animated` sem ler o reduce-motion (design-system §12).

---

## §6 · Háptica

Wrapper único `data/haptics.js` (expo-haptics; falha em silêncio em web/sem suporte). Nunca chamar `expo-haptics` diretamente.

| Função | Quando |
|---|---|
| `tap` | impacto leve — steppers, incrementos |
| `select` | escolha: toggle, chip, segmento, opção de dial, navegação de mês |
| `success` | ação concluída — guardar, importar, partilhar, biometria ok |
| `warning` | destrutivo, erro, limite tocado |

Regra: o háptico acompanha a **AÇÃO do utilizador ou o desfecho** — nunca o scroll, nunca a animação em si, nunca o render.

---

## §7 · Inventário vivo (2026-07-09)

Onde o movimento existe hoje — atualizar quando se adiciona/remove:

- `components/TabBar.js` — o menu em peças soltas (2026-12-23, com o Reanimated; medidas e tempos em `data/menuDock.js`): ao entrar numa página, a cápsula das abas encolhe até ser um círculo enquanto se abre a da página, 300 a abrir e 240 a voltar, `bezier(.32,.72,0,1)`; tocar a meio inverte a partir de onde está · a palavra do círculo de tinta troca por esbatimento · numa página sem nada para fazer, o círculo sai no primeiro terço (`FADE.gone`) e a cápsula do nome vai até à margem; volta entre 45 % e 85 % do tempo (`FADE.back`), já com a palavra certa · a lista (2026-12-24, só nos Relatórios) nasce do centro do círculo, 90 % → 100 % em 220 e a sair em 144, com a página a escurecer; tocar a meio inverte · háptico tap/select · reduce = as peças mudam logo de sítio e só a letra se esbate (150)
- `hooks/useEnter.js` — entrada de ecrã (opacity+translate, 820, reduce-aware)
- `hooks/useCountUp.js` + `components/CountUp.js` — números a contar (reduce-aware)
- `components/PeleSheet.js` — folha: fade 180 + spring; saída 200/240; teclado 220/200; arrasto PanResponder (reduce = fade sem deslocação)
- `components/Toast.js` — spring in / timing out 260 (reduce-aware) · **com AÇÃO (desfazer, 2026-07-15)**: hold fixo 5 s + barra de tempo amarela (width, linear, nativeDriver:false — reduce = texto "5 s") + pílula amarela tocável (container box-none); Desfazer fecha o toast (200ms) e repõe — o item a voltar É o feedback, sem 2.º toast
- `components/Skeleton.js` — shimmer loop 750/750 (reduce = estático a meia-opacidade)
- `components/AccountCreated.js` — celebração pele (anel ink spring + tick amarelo back(2) + texto 320 + pulse 650; reduce = estado final)
- `components/DutyFormSheet.js` — cascata de secções 820 (constantes do useEnter; reduce-aware)
- `screens/LoginScreen.js` — shake de erro + troca de painel 130 in(cubic) / 200 out(cubic) (reduce = corte)
- `screens/CompanhiaScreen.js` — sem movimento próprio (2026-12-23); a folha é a `PeleSheet`
- `screens/LockScreen.js` — ao abrir (2026-12-24, com o Reanimated; tempos em `data/lockDoor.js` · `OPEN`): as palavras saem em 104, os cartões vão para os sítios em 260 com `bezier(.32,.72,0,1)`, e a capa esbate-se em 195 depois de 130 · a frase troca com um piscar de 120 · abana só quando o iPhone não reconheceu (`useShake`) · a capa sai por um relógio, não pelo fim da animação · reduce = as palavras saem em 60 e a capa esbate-se em 150, nada se desloca
- `components/LockProof.js` — entra da direita (28 px + fade) 260 a entrar, 180 a sair, `bezier(.23,1,.32,1)` (reduce = só o fade)
- `screens/EscalaScreen.js` — swipe de mês: kick 110 + spring-back (gesto — persiste em reduce)
- `screens/ValidadesScreen.js` — sem movimento próprio desde 2026-12-23 (a carteira saiu); a folha é a `PeleSheet`
- `screens/StatsScreen.js` — GrowBar 800 / MonthBar 700 (reduce-aware)
- `components/HomeCards.js` · `CheckRing` (2026-11-14, a verificação W1 antes do report) — o anel desenha-se (o traço do SVG, `useNativeDriver: false`: a propriedade obriga) 700 out(cubic), escalonado 180 depois de 250, e o visto assenta 220; só quando um sinal PASSA a certo (nunca a cada abertura); interrompido = fica no fim; reduce = já fechado
- `hooks/useStateShift.js` + `components/HomeCards.js` · **a mudança de estado M2** (2026-11-14, `design/mudanca-estado.html`) — quando o Início muda de estado com o ecrã à vista: o título sai para cima e o novo entra de baixo (220) · só os algarismos que mudam rolam (a cópia por cima da linha, posta pelas larguras da Hanken; 260, escalonados 45) · a frase, os factos e a unidade aparecem só se mudaram (220) · os cartões novos sobem 8 e aparecem com os anteriores a desvanecer por cima (220) · o fundo e a folha passam de cor (260, `useNativeDriver: false`: a cor de fundo obriga) — o resto no thread nativo. Nunca ao abrir; o valor nasce no início (sem um desenho do fim antes); interrompida = fica no fim; reduce = troca imediata (o gancho não começa a passagem). Os anéis da verificação, se entram com a folga, desenham-se a seguir (250 ms de atraso) — fazem parte do mesmo momento
- (2026-07-09: `SearchModal` apagado — saiu do inventário)

---

## §8 · Review de movimento (fecho de qualquer mudança com animação)

1. Que propósito do §1 serve? (nenhum → remover)
2. Usa um token do §3/§4 ou justifica por escrito o desvio?
3. Tem o ramo reduce-motion?
4. `useNativeDriver: true` (ou justificado porquê não)?
5. Compete com outra animação no mesmo ecrã? (máx. 1 momento orquestrado)
