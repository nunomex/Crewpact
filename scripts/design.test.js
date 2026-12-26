/*
 * Guardião do Design System 2.0 (2026-11-02) — `npm run test:design`, corre no `npm test` e no pre-push.
 *
 * Duas espécies de regra:
 *  • DURAS (zero tolerância, já cumpridas): nenhum `fontWeight` · toda a LayoutAnimation respeita os
 *    movimentos reduzidos · todo o ficheiro com Animated.timing/spring/loop lê o reduce-motion.
 *  • ROQUETE (dívida antiga a pagar ecrã a ecrã): por ficheiro, conta os desvios à escala. A contagem
 *    só pode DESCER. Subir num ficheiro, ou um ficheiro novo com desvios, falha o teste.
 *    Ao migrar um ecrã, baixa-se a linha de base com:  node scripts/design.test.js --atualizar
 *    (recusa gravar se algum número tiver subido).
 *
 * As escalas vêm de data/constants.js (SCALE, TYPE_DECORATIVE_MIN) — fonte única, sem números aqui.
 */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const babel = require(path.resolve('node_modules/@babel/core'));

const cjsPlugin = require.resolve('@babel/plugin-transform-modules-commonjs');
const origJs = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename.includes('node_modules')) return origJs(m, filename);
  const code = babel.transformSync(fs.readFileSync(filename, 'utf8'), { filename, babelrc: false, configFile: false, plugins: [cjsPlugin] }).code;
  m._compile(code, filename);
};
const { SCALE, TYPE_DECORATIVE_MIN } = require(path.resolve('data/constants.js'));

const BASE_FILE = path.resolve('scripts/design-baseline.json');
const FILES = ['App.js', ...['screens', 'components'].flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`))];
const SPACE_PROPS = 'padding|paddingHorizontal|paddingVertical|paddingTop|paddingBottom|paddingLeft|paddingRight|margin|marginHorizontal|marginVertical|marginTop|marginBottom|marginLeft|marginRight|gap|rowGap|columnGap';
// O ✕/‹ de navegação só existe dentro do IconButton. Fora dele, um ícone close solto é um "remover"
// inline (chip, limpar pesquisa) — contado na roquete para não voltar a nascer como botão de fecho.
const NAV_ICON = /<Icon\s+name="(close|back)"/g;

function measure(src) {
  const m = { tipoFora: 0, tipoMenor11: 0, espacoFora: 0, raioFora: 0, corSolta: 0, ionicons: 0, iconeNavSolto: 0, amareloTexto: 0 };
  // Amarelo sobre papel = 1,73:1 (design-system §6) → estilo de TEXTO amarelo é dívida, exceto se marcado
  // `// sobre-tinta` (placa preta, onde dá 10,6).
  // Desde 2026-11-02 o amarelo tem PAPÉIS (BRAND.*): texto em `signal`/`marker` é dívida (sobre papel);
  // texto em `onDark` é legítimo (placa preta/noite).
  for (const x of src.matchAll(/\b\w+:\s*\{([^{}]*)\}/g)) {
    const b = x[1];
    if (/fontSize/.test(b) && /\bcolor:\s*(BRAND\.(signal|marker)|(P|PELE|C)\.yellow)\b/.test(b) && !/sobre-tinta/.test(b)) m.amareloTexto++;
  }
  for (const x of src.matchAll(/fontSize:\s*([\d.]+)\b/g)) {
    const n = +x[1];
    if (n >= TYPE_DECORATIVE_MIN) continue;
    if (!SCALE.type.includes(n)) m.tipoFora++;
    if (n < 11) m.tipoMenor11++;
  }
  for (const x of src.matchAll(new RegExp(`\\b(?:${SPACE_PROPS}):\\s*(-?[\\d.]+)\\b`, 'g'))) if (!SCALE.space.includes(Math.abs(+x[1]))) m.espacoFora++;
  for (const x of src.matchAll(/borderRadius:\s*([\d.]+)\b/g)) if (!SCALE.radius.includes(+x[1])) m.raioFora++;
  m.corSolta = (src.match(/['"]#[0-9a-fA-F]{3,8}['"]/g) || []).length;
  m.ionicons = (src.match(/@expo\/vector-icons/g) || []).length;
  m.iconeNavSolto = (src.match(NAV_ICON) || []).length;
  return m;
}

const atual = {};
const duras = [];
for (const f of FILES) {
  const src = fs.readFileSync(f, 'utf8');
  if (f !== 'components/IconButton.js') atual[f] = measure(src);
  else atual[f] = { ...measure(src), iconeNavSolto: 0 };
  // ── regras DURAS ──
  // o texto vem de components/Text.js (o limite da letra grande vive lá; o defaultProps deixou de valer no React 19)
  if (f !== 'components/Text.js' && /import\s*\{[^}]*\bText(Input)?\b[^}]*\}\s*from\s*'react-native'/.test(src)) duras.push(`${f}: importa Text/TextInput do react-native — usar components/Text (a letra grande pára em 1,4×)`);
  // `read` = texto para ler, até 2×: com linhas contadas cortava-se justamente a quem precisa da letra grande
  for (const m of src.matchAll(/<Text read\b(?:[^>{]|\{[^{}]*\}|\{\{[^{}]*\}\})*>/g)) if (/numberOfLines/.test(m[0])) duras.push(`${f}: <Text read> com numberOfLines — um texto para ler nunca se corta`);
  for (const m of src.matchAll(/<Animated\.Text\b[^>]*>/g)) if (!/maxFontSizeMultiplier|allowFontScaling/.test(m[0])) duras.push(`${f}: <Animated.Text> sem limite da letra grande (maxFontSizeMultiplier={FONT_MAX})`);
  if (/fontWeight\s*:/.test(src)) duras.push(`${f}: usa fontWeight (proibido — a FAMÍLIA carrega o peso)`);
  src.split(/\r?\n/).forEach((line, i) => {
    if (/LayoutAnimation\.configureNext/.test(line) && !/reduce/i.test(line)) duras.push(`${f}:${i + 1}: LayoutAnimation sem ramo de movimentos reduzidos`);
    // Um "// comentário" logo a seguir a um elemento de JSX NÃO é comentário: vira texto solto e o iPhone rebenta com
    // "Text strings must be rendered within a <Text> component" (2026-11-04, gráfico dos 7 dias). Usar {/* … */}.
    if (/(\/>\}?|<\/[A-Za-z][\w.]*>)\s+\/\/\s/.test(line)) duras.push(`${f}:${i + 1}: "//" a seguir a JSX vira texto solto — usar {/* … */}`);
  });
  if (/Animated\.(timing|spring|loop|decay)\(/.test(src) && !/reduce/i.test(src)) duras.push(`${f}: anima com Animated mas não lê o reduce-motion (motion §5)`);
  // Um estilo com o NOME REPETIDO no mesmo StyleSheet.create: o segundo apaga o primeiro sem aviso (o JavaScript aceita a chave
  // repetida). Visto no iPhone a 2026-11-14: o selo do voo do cartão novo (`fno`) perdeu a fila porque as pernas da Escala tinham
  // outro `fno` mais abaixo — o avião ficou por cima do número.
  for (let i = src.indexOf('StyleSheet.create({'); i >= 0; i = src.indexOf('StyleSheet.create({', i + 1)) {
    let depth = 0, j = src.indexOf('{', i); const st = j;
    for (; j < src.length; j++) { if (src[j] === '{') depth++; else if (src[j] === '}') { depth--; if (!depth) break; } }
    const seen = new Set();
    for (const m of src.slice(st + 1, j).matchAll(/^\s{2}([A-Za-z0-9_]+):\s*\{/gm)) {
      if (seen.has(m[1])) duras.push(`${f}: o estilo "${m[1]}" aparece duas vezes no mesmo StyleSheet — o segundo apaga o primeiro`);
      seen.add(m[1]);
    }
  }
  // Componente usado em JSX sem import nem definição: o pacote gera, mas a app rebenta ao abrir o ecrã.
  // (Apanhou 2 casos reais na migração de 2026-11-02 — SheetHeader nos cartões de partilha.)
  const importBlocks = [...src.matchAll(/import\s+([\s\S]*?)\s+from\s+['"]/g)].map((x) => x[1]).join(' ');
  for (const tag of new Set([...src.matchAll(/<([A-Z]\w*)[\s/>.]/g)].map((x) => x[1]))) {
    const ok = new RegExp('\\b' + tag + '\\b').test(importBlocks) || new RegExp('(function|const|let|class)\\s+' + tag + '\\b').test(src);
    if (!ok) duras.push(`${f}: usa <${tag}> sem import nem definição`);
  }
}
for (const k of Object.keys(atual)) if (Object.values(atual[k]).every((v) => v === 0)) delete atual[k];

// Regra DURA (2026-11-02, apanhou o ecrã vermelho "setDelPw doesn't exist"): nenhum nome usado sem
// estar definido (variável apagada, import esquecido). O pacote gera sem erro e a app só rebenta
// quando a pessoa toca no botão — por isso tem de ser apanhado aqui.
{
  const traverse = require(path.resolve('node_modules/@babel/traverse')).default;
  const GLOBAIS = new Set(('console setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame Promise Date Math JSON Object Array String Number Boolean Error TypeError RangeError require module exports __DEV__ global globalThis fetch Intl isNaN isFinite parseInt parseFloat Symbol Map Set WeakMap WeakSet RegExp encodeURIComponent decodeURIComponent encodeURI decodeURI URL URLSearchParams Infinity NaN undefined process Buffer atob btoa TextEncoder TextDecoder AbortController queueMicrotask performance navigator alert structuredClone Reflect Proxy BigInt crypto Uint8Array Uint16Array Uint32Array Int32Array Float32Array Float64Array ArrayBuffer DataView FormData Blob Headers Response Request window document arguments escape unescape setImmediate clearImmediate HermesInternal').split(' '));
  const alvo = ['App.js', ...['screens', 'components', 'data', 'hooks'].flatMap((d) => fs.readdirSync(d).filter((x) => x.endsWith('.js')).map((x) => `${d}/${x}`))];
  for (const f of alvo) {
    let ast;
    try { ast = babel.parseSync(fs.readFileSync(f, 'utf8'), { filename: f, babelrc: false, configFile: false, parserOpts: { sourceType: 'module', plugins: ['jsx'] } }); }
    catch (e) { duras.push(`${f}: não se consegue ler (${e.message.slice(0, 60)})`); continue; }
    const vistos = new Set();
    traverse(ast, {
      ReferencedIdentifier(p) {
        const n = p.node.name;
        if (p.parentPath.isJSXMemberExpression() || (p.isJSXIdentifier() && /^[a-z]/.test(n))) return;
        if (vistos.has(n) || p.scope.hasBinding(n, true) || GLOBAIS.has(n)) return;
        vistos.add(n);
        duras.push(`${f}:${p.node.loc ? p.node.loc.start.line : '?'}: "${n}" é usado mas não está definido — a app rebenta quando este código correr`);
      },
    });
  }
}

// Regra DURA (2026-12-26, revisão de acessibilidade): nada em que se toca pode viver DENTRO de um botão ou de um grupo lido como um só
// elemento. O VoiceOver só alcança o de fora: as janelas de confirmar tinham o fundo como botão, e com ele ligado não se conseguia
// terminar sessão, apagar a conta nem mudar o e-mail. Fica fora: o grupo que dá as mesmas ações pelo VoiceOver (`accessibilityActions`,
// os − e +) e o que só agrupa quando não há nada para tocar (`accessible={condição}`).
{
  const traverse = require(path.resolve('node_modules/@babel/traverse')).default;
  const TOCA = /^(TouchableOpacity|Pressable|TouchableWithoutFeedback|TouchableHighlight)$/;
  const DENTRO = /^(TouchableOpacity|Pressable|TouchableHighlight|TextInput|Switch|IconButton|PillButton|WideButton|PrimaryButton|FieldInput|FieldAction|FieldPick)$/;
  const nome = (n) => (n.type === 'JSXIdentifier' ? n.name : n.type === 'JSXMemberExpression' ? `${nome(n.object)}.${n.property.name}` : '');
  const attr = (o, k) => o.attributes.find((x) => x.type === 'JSXAttribute' && x.name.name === k);
  const grupo = (o) => {   // true = um só elemento · false = não agrupa · null = depende do que há para tocar
    const x = attr(o, 'accessible');
    if (!x) return TOCA.test(nome(o.name));
    if (!x.value) return true;
    const e = x.value.expression;
    return e && e.type === 'BooleanLiteral' ? e.value : null;
  };
  for (const f of FILES) {
    const ast = babel.parseSync(fs.readFileSync(f, 'utf8'), { filename: f, babelrc: false, configFile: false, parserOpts: { sourceType: 'module', plugins: ['jsx'] } });
    traverse(ast, {
      JSXElement(p) {
        const o = p.node.openingElement;
        if (grupo(o) !== true || attr(o, 'accessibilityActions') || attr(o, 'accessibilityElementsHidden')) return;
        p.traverse({
          JSXOpeningElement(q) {
            if (q.node === o || !(DENTRO.test(nome(q.node.name)) || (nome(q.node.name) === 'Text' && attr(q.node, 'onPress')))) return;
            duras.push(`${f}:${q.node.loc.start.line}: <${nome(q.node.name)}> dentro de um botão ou grupo (linha ${o.loc.start.line}) — o VoiceOver não lhe chega`);
          },
        });
      },
    });
  }
}

// Regra DURA (2026-11-02, edições por sindicato): a cor de marca só existe como PAPEL (BRAND.signal/marker/
// onDark/action). `PELE.yellow` ou '#FFB800' escritos fora de data/constants.js partiriam uma edição.
const MARCA_DIRS = ['screens', 'components', 'data', 'hooks'];
for (const f of ['App.js', ...MARCA_DIRS.flatMap((d) => fs.readdirSync(d).filter((x) => x.endsWith('.js')).map((x) => `${d}/${x}`))]) {
  if (f === 'data/constants.js') continue;
  fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/\b(PELE_NIGHT|PELE|P|C)\.yellow\b|#FFB800/i.test(line) && !/^\s*\/\//.test(line)) duras.push(`${f}:${i + 1}: amarelo escrito à mão — usar BRAND.<papel> (signal · marker · onDark · action)`);
  });
}

// Regra DURA (2026-11-13, o mapa das cores — design-system §14, escolha B): o VERDE é só do dinheiro que se ganha. Os
// verdes de estado da pele (PELE.ok/okSoft/okText…, PLATE.ok) não pintam páginas: "dentro do limite" não tem cor (cockpit
// escuro), o que se toca é tinta, e o dinheiro usa MONEY.gain (2.0) ou CARD.gain (3.0). Exceção única: o medidor da força da
// palavra-passe (convenção universal, antes de entrar na app).
const VERDE_OK = new Set(['data/constants.js', 'components/StrengthBar.js']);
for (const f of ['App.js', ...MARCA_DIRS.flatMap((d) => fs.readdirSync(d).filter((x) => x.endsWith('.js')).map((x) => `${d}/${x}`))]) {
  if (VERDE_OK.has(f)) continue;
  fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/\b(PELE_NIGHT|PELE|P|PLATE)\.(ok|okSoft|okText|okSoftLine|okBg)\b/.test(line) && !/^\s*\/\//.test(line)) duras.push(`${f}:${i + 1}: verde de estado — o verde é só do dinheiro (MONEY.gain / CARD.gain); dentro do limite não tem cor (§14)`);
  });
}

// Regra DURA (2026-11-17, o modo noite N3 segue o iPhone): nenhum ecrã fica preso ao dia. Os ecrãs usam as cores VIVAS (`PELE`,
// `CARD.auto`, `BRAND`, `MONEY`), que o iOS troca sozinho; a paleta em BRUTO só onde a cor tem de ser escrita, e por um motivo:
//   • `night ? CARD.night : CARD.day` — o Início e a barra de abas (pelo gancho useDark: animam as cores);
//   • o que é sempre igual nos dois modos: o balão das guias, o aviso (Toast), a placa da Porta, o poster do ano e a imagem da chegada
//     (vão como imagem),
//     a navegação (o tema do React Navigation faz contas com as cores), a carteira das Validades (anima as cores dos cartões).
// E nenhuma barra de estado presa ao escuro ou ao claro sem motivo: `style="auto"` (a Porta é clara sobre a placa: "light").
{
  const BRUTO_OK = new Set(['components/GuideBubble.js', 'components/Toast.js', 'components/Porta.js', 'components/YearShareCard.js', 'components/ArrivalImage.js', 'App.js']);
  for (const f of FILES) {
    const src = fs.readFileSync(f, 'utf8');
    src.split(/\r?\n/).forEach((line, i) => {
      if (/^\s*\/\//.test(line)) return;
      const l2 = line.replace(/\?\s*CARD\.night\s*:\s*CARD\.day\b/g, '');
      if (!BRUTO_OK.has(f) && /\bCARD\.day\b|\b(PELE|BRAND|MONEY)_DAY\b|\bPELE_DARK\b/.test(l2)) duras.push(`${f}:${i + 1}: paleta presa ao dia — usar a viva (PELE · CARD.auto · BRAND · MONEY), que segue o iPhone (N3)`);
      if (/<StatusBar\s+style="dark"/.test(line)) duras.push(`${f}:${i + 1}: barra de estado presa ao escuro — style="auto" (segue o iPhone, N3)`);
    });
  }
}

// ── AS CORES, MEDIDAS (o capítulo "Cor" de docs/design-system.md, 2026-11-14) ──
// Regra dura: todo o TEXTO tem 4,5:1 sobre o seu fundo (WCAG AA), de dia e de noite. Dívida (só pode descer): os sinais sem texto
// abaixo de 3:1 (o ponto "ao vivo") e o laranja e o vermelho que se confundem para quem não distingue o vermelho do verde
// (deuteranopia, ~8 % dos homens; matriz de Machado 2009; ΔE CIE76 < 20). A cor nunca vai sozinha — mas tem de se ver.
{
  const { CARD, BRAND } = require(path.resolve('data/constants.js'));
  const rgba = (c) => { const s = String(c).trim(); const m = /^rgba?\(([^)]+)\)$/.exec(s);
    if (m) { const p = m[1].split(',').map((x) => parseFloat(x)); return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] == null ? 1 : p[3]]; }
    const h = s.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).concat(1); };
  const over = (fg, bg) => { const f = rgba(fg), b = rgba(bg); return f.slice(0, 3).map((v, i) => v * f[3] + b[i] * (1 - f[3])); };
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (c) => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (fg, bg) => { const B = rgba(bg).slice(0, 3), F = over(fg, bg); const a = lum(F), b = lum(B); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const DEUT = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]];
  const deut = (c) => { const v = rgba(c).slice(0, 3).map(lin); return DEUT.map((r) => Math.min(1, Math.max(0, r[0] * v[0] + r[1] * v[1] + r[2] * v[2]))); };
  const lab = (L) => { const [r, g, b] = L; const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, y = r * 0.2126 + g * 0.7152 + b * 0.0722, z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
  const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.sqrt(p.reduce((s, v, i) => s + (v - q[i]) ** 2, 0)); };
  const cores = { sinalFraco: 0, laranjaVermelho: 0 };
  const texto = (nome, fg, bg) => { const r = ratio(fg, bg); if (r < 4.5) duras.push(`cores: ${nome} tem ${r.toFixed(2)}:1 — o texto pede 4,5:1`); };
  for (const [modo, P] of [['dia', CARD.day], ['noite', CARD.night]]) {
    // os de TIPO no seu fundo (à noite o tom fundo da N3, com a letra clara) · os avisos vivos com a tinta escura, de dia e de noite
    for (const k of ['flight', 'ground', 'rest']) { texto(`(${modo}) a letra sobre o fundo "${k}"`, P.onFillSub, P[`${k}Fill`]); texto(`(${modo}) o rótulo sobre o fundo "${k}"`, P.onFillKind, P[`${k}Fill`]); }
    for (const k of ['alert', 'stop']) texto(`(${modo}) a tinta dos cartões sobre "${k}"`, CARD.onCardSub, P[k]);
    for (const k of ['desk', 'sheet', 'neutral']) texto(`(${modo}) a tinta sobre "${k}"`, P.ink, P[k]);
    texto(`(${modo}) o texto secundário sobre o neutro`, P.neutralSub, P.neutral);
    // o menu em peças soltas (2026-12-23): as abas fechadas e a linha da página sobre a peça
    texto(`(${modo}) o menu: a letra fechada sobre a peça`, P.tabSub, P.raised);
    texto(`(${modo}) o menu: a tinta sobre a peça`, P.ink, P.raised);
    texto(`(${modo}) o ganho fora da pílula sobre a folha`, P.gainOut, P.sheet);
    // o ponto "ao vivo": vê-se pelo amarelo ou pelo aro de tinta à volta (S2, 2026-11-14) — um dos dois a 3:1 com a secretária
    if (ratio(BRAND.signal, P.desk) < 3 && !(P.liveRing && ratio(P.liveRing, P.desk) >= 3)) cores.sinalFraco++;
    if (dE(deut(P.alert), deut(P.stop)) < 20) cores.laranjaVermelho++;
  }
  texto('o ganho na pílula branca', CARD.gain, CARD.chip);
  // AS PÁGINAS 2.0 NOS DOIS MODOS (o modo noite N3 segue o iPhone, 2026-11-17): a pele do dia e a da noite, par a par, e o que
  // é sempre escuro (a placa) com a letra branca. Os fundos com transparência medem-se sobre o papel do seu modo.
  const { PELE_DAY, PELE_DARK, MONEY_DAY, MONEY_DARK, BRAND_DAY, BRAND_DARK } = require(path.resolve('data/constants.js'));
  const sobre = (c, papel) => { const f = rgba(c); if (f[3] === 1) return c; const b = rgba(papel); const v = f.slice(0, 3).map((x, i) => Math.round((x * f[3] + b[i] * (1 - f[3])) * 255)); return `rgb(${v.join(',')})`; };
  for (const [modo, P, M, B] of [['dia', PELE_DAY, MONEY_DAY, BRAND_DAY], ['noite', { ...PELE_DAY, ...PELE_DARK }, { ...MONEY_DAY, ...MONEY_DARK }, { ...BRAND_DAY, ...BRAND_DARK }]]) {
    const f = (c) => sobre(c, P.paper);
    for (const k of ['paper', 'soft', 'soft2']) texto(`(${modo}, 2.0) a tinta sobre "${k}"`, P.ink, f(P[k]));
    if (modo === 'noite') {   // o cinzento do dia (#77776F, 4,48 sobre o branco) é dívida antiga do 2.0, fora deste capítulo
      texto(`(${modo}, 2.0) o cinzento sobre o papel`, P.grey, f(P.paper));
      texto(`(${modo}, 2.0) o cinzento sobre o suave`, P.grey, f(P.soft));
      texto(`(${modo}, 2.0) o vermelho sobre o papel`, P.red, f(P.paper));
      texto(`(${modo}, 2.0) o vermelho sobre o seu suave`, P.red, f(P.redSoft));
      texto(`(${modo}, 2.0) o branco a 60 % sobre a placa`, 'rgba(255,255,255,0.6)', P.slab);
    }
    texto(`(${modo}, 2.0) o cinzento do suave`, P.greyOnSoft, f(P.soft));
    texto(`(${modo}, 2.0) a letra do botão de tinta`, P.onInk, f(P.ink));
    texto(`(${modo}, 2.0) o âmbar de texto sobre o seu suave`, P.warnText, f(P.warnSoft));
    texto(`(${modo}, 2.0) a tinta sobre a marcação`, P.ink, f(B.marker));
    texto(`(${modo}, 2.0) o branco sobre a placa`, '#FFFFFF', P.slab);
    texto(`(${modo}, 2.0) o ganho sobre o papel`, M.gain, f(P.paper));
  }
  atual['data/constants.js (cores)'] = cores;
}

const base = fs.existsSync(BASE_FILE) ? JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')) : null;
const subidas = [], descidas = [];
if (base) {
  for (const [f, m] of Object.entries(atual)) for (const [k, v] of Object.entries(m)) {
    if (!(k in (base.total || {}))) continue;   // métrica nova: ainda sem chão — entra no próximo --atualizar
    const b = (base.ficheiros[f] || {})[k] || 0;
    if (v > b) subidas.push(`${f}: ${k} ${b} → ${v}`);
    else if (v < b) descidas.push(`${f}: ${k} ${b} → ${v}`);
  }
  for (const [f, m] of Object.entries(base.ficheiros)) for (const [k, b] of Object.entries(m)) {
    if (!atual[f] && b > 0) descidas.push(`${f}: ${k} ${b} → 0`);
  }
}

const total = (o) => Object.values(o).reduce((a, m) => { for (const [k, v] of Object.entries(m)) a[k] = (a[k] || 0) + v; return a; }, {});
const T = total(atual);

if (process.argv.includes('--atualizar')) {
  if (duras.length || subidas.length) { console.log('✗ Recusado: há regras duras partidas ou números que subiram.'); [...duras, ...subidas].forEach((x) => console.log('  ' + x)); process.exit(1); }
  fs.writeFileSync(BASE_FILE, JSON.stringify({ gerado: new Date().toISOString().slice(0, 10), total: T, ficheiros: atual }, null, 1) + '\n');
  console.log(`✓ Linha de base gravada (${Object.keys(atual).length} ficheiros com dívida).`);
  process.exit(0);
}

console.log('Design System — dívida atual (só pode descer):');
for (const [k, v] of Object.entries(T)) console.log(`  ${k.padEnd(14)} ${String(v).padStart(4)}${base ? `  (base ${base.total[k] || 0})` : ''}`);
if (descidas.length) console.log(`  ↓ ${descidas.length} descida(s) — corre 'node scripts/design.test.js --atualizar' para fixar o novo chão.`);
if (!base) { console.log('✗ Sem linha de base. Corre: node scripts/design.test.js --atualizar'); process.exit(1); }
if (duras.length || subidas.length) {
  console.log(`✗ design: ${duras.length} regra(s) dura(s) partida(s), ${subidas.length} subida(s) na roquete`);
  [...duras, ...subidas].forEach((x) => console.log('  ' + x));
  process.exit(1);
}
console.log('✓ design: regras duras cumpridas · nenhuma dívida nova (escala em data/constants.js · SCALE)');
