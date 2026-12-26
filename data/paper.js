// A FOLHA DOS PAPÉIS (2026-12-26, a 1 de design/pdf-3.html, "uma folha limpa", escolhida pelo Nuno) — o que o Registo 245 (data/ftlRecord.js), o
// Processo de carreira (data/careerRecord.js) e a prova de um caso (data/disruption.js) têm em comum. É para assinar e entregar: A4, só preto e
// fios, a letra da app (Hanken), nada abaixo de 8 pontos, e nada que se perca a preto e branco (o que é só cor diz-se também por palavras).
// Módulo PURO (sem expo): testa-se nos golden test:record, test:career e test:disruption. O PDF em si faz-se em data/pdf.js.

// Escape de HTML — toda a entrada dinâmica passa por aqui (nome, ID, companhia, rota…).
export const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Os nomes dos meses e dos dias são FIXOS (o Intl varia com o telemóvel). O dia e o mês não se separam no fim da linha.
const MONTHS = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const DAYS = {
  pt: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const lg = (lang) => (lang === 'en' ? 'en' : 'pt');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const partsOf = (iso) => { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(iso || '')); return m && +m[2] >= 1 && +m[2] <= 12 ? { y: m[1], m: +m[2] - 1, d: m[3] ? +m[3] : null } : null; };
const wdOf = (iso) => new Date(`${String(iso).slice(0, 10)}T12:00:00`).getDay();
export const monthWord = (iso, lang) => { const p = partsOf(iso); return p ? cap(MONTHS[lg(lang)][p.m]) : ''; };            // "Novembro"
export const monthTxt = (iso, lang) => { const p = partsOf(iso); return p ? `${monthWord(iso, lang)}${lg(lang) === 'en' ? ' ' : ' de '}${p.y}` : ''; };   // "Novembro de 2026"
export const mon3 = (i, lang) => MONTHS[lg(lang)][i].slice(0, 3);                                                         // "nov"
export const wd3 = (iso, lang) => DAYS[lg(lang)][wdOf(iso)].slice(0, 3);                                                  // "ter"
export const dayTxt = (iso, lang) => { const p = partsOf(iso); return p ? `${p.d}\u00a0${mon3(p.m, lang)}` : String(iso || ''); };          // "13 nov"
export const ymTxt = (iso, lang) => { const p = partsOf(iso); return p ? `${mon3(p.m, lang)} ${p.y}` : String(iso || ''); };               // "abr 2019"
export const dateTxt = (iso, lang) => { const p = partsOf(iso); return p && p.d ? `${dayTxt(iso, lang)} ${p.y}` : String(iso || ''); };     // "2 dez 2026"
export const longDay = (iso, lang) => {                                                                                    // "Quarta, 9 de dezembro de 2026"
  const p = partsOf(iso); if (!p || !p.d) return String(iso || '');
  const w = cap(DAYS[lg(lang)][wdOf(iso)]);
  return lg(lang) === 'en' ? `${w}, ${p.d} ${MONTHS.en[p.m]} ${p.y}` : `${w}, ${p.d} de ${MONTHS.pt[p.m]} de ${p.y}`;
};
// Quando a app viu uma mudança ("2026-11-13T08:05"): "13 nov, às 08:05"; sem a hora, só o dia.
export const seenTxt = (stamp, lang, year = false) => {
  const s = String(stamp || ''), t = /T(\d{2}:\d{2})/.exec(s);
  return `${year ? dateTxt(s, lang) : dayTxt(s, lang)}${t ? `, ${lg(lang) === 'en' ? 'at' : 'às'} ${t[1]}` : ''}`;
};
// O dia em que o papel foi feito: uma Date ou um texto "2026-12-02".
export const madeTxt = (v, lang) => dateTxt(v instanceof Date ? `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}` : v, lang);

// A folha é A4 (sem isto a expo-print faz a americana, 612 × 792). As margens contam-se UMA vez: no iPhone são uma opção da impressão, e o papel
// não leva @page, porque o WebKit desde o Safari 18.2 também o lê e somava as duas; no Android a opção não existe e vão no @page. Lá, um px do papel é 1/96 de
// polegada e não 1/72: o `zoom` põe a letra do mesmo tamanho nos dois (8 px = 8 pontos). Vai no
// corpo, e não no html: no html o Chrome aumenta também as margens da folha.
export const PAGE = { width: 595, height: 842, margins: { top: 34, right: 36, bottom: 30, left: 36 } };
export const printOptions = (html, os) => {
  const { width, height, margins: m } = PAGE;
  if (os === 'ios') return { html, width, height, margins: m };
  return { html: html.replace('</head>', `<style>@page{size:A4;margin:${m.top}pt ${m.right}pt ${m.bottom}pt ${m.left}pt}body{zoom:1.3333}</style></head>`), width, height };
};

const BASE = `* { box-sizing: border-box; margin: 0; padding: 0; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; -webkit-text-size-adjust: 100%; }
  body { font-family: 'Hanken Grotesk', -apple-system, Helvetica, sans-serif; font-weight: 500; font-size: 10px; line-height: 14px; color: #141414; background: #fff; font-variant-numeric: tabular-nums; }
  b { font-weight: 800; }
  .g { color: #5E5E57; }
  .top { display: flex; justify-content: space-between; align-items: baseline; font-size: 8.5px; line-height: 12px; color: #5E5E57; }
  .top b { font-size: 10px; color: #141414; }
  h1 { font-size: 28px; line-height: 32px; font-weight: 800; letter-spacing: -.7px; margin-top: 12px; overflow-wrap: anywhere; }
  h2 { font-size: 12px; line-height: 16px; font-weight: 600; margin-top: 2px; }
  h3 { font-size: 12px; line-height: 16px; font-weight: 800; margin: 18px 0 6px; break-after: avoid; }
  .lb { font-size: 8.5px; line-height: 12px; color: #5E5E57; }
  .fs { display: flex; flex-wrap: wrap; gap: 6px 20px; margin-top: 14px; }
  .fs .v { font-size: 11px; line-height: 15px; font-weight: 700; overflow-wrap: anywhere; }
  .tt { display: flex; flex-wrap: wrap; gap: 0 24px; align-items: baseline; margin: 12px 0; padding: 8px 0; border-top: 1.25px solid #141414; border-bottom: .75px solid #D6D4CD; font-size: 11px; color: #3A3A36; }
  .tt b { font-size: 20px; line-height: 24px; letter-spacing: -.4px; color: #141414; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 8.5px; line-height: 12px; font-weight: 600; color: #5E5E57; text-align: right; vertical-align: bottom; white-space: nowrap; padding: 0 0 5px; border-bottom: 1.25px solid #141414; }
  td { text-align: right; vertical-align: baseline; white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; }
  .sm { font-size: 8.5px; line-height: 12.5px; }
  .sig { display: flex; gap: 28px; margin-top: 34px; break-inside: avoid; }
  .sig div { flex: 1; border-top: .75px solid #141414; padding-top: 4px; font-size: 8.5px; line-height: 12px; color: #5E5E57; }
  .adv { font-size: 8px; line-height: 11.5px; color: #5E5E57; margin-top: 10px; }`;

// `fontsCss` = os @font-face em base64 (data/pdfFonts.js); vazio → a letra do sistema (o papel continua legível).
export const paperDoc = ({ lang = 'pt', css = '', body = '', fontsCss = '' }) => `<!DOCTYPE html><html lang="${lg(lang)}"><head><meta charset="utf-8"/>
<style>${fontsCss}
  ${BASE}
  ${css}
</style></head><body>${body}</body></html>`;
export const topLine = (what) => `<div class="top"><b>CrewPact</b><span>${esc(what)}</span></div>`;
// Rótulo pequeno em cima, valor em baixo; o que não se sabe não aparece.
export const fields = (pairs) => `<div class="fs">${pairs.filter(([, v]) => v).map(([k, v]) => `<div><div class="lb">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>`;
export const numbers = (pairs) => `<div class="tt">${pairs.map(([n, w]) => `<span><b>${esc(n)}</b> ${esc(w)}</span>`).join('')}</div>`;
export const signature = (lang) => `<div class="sig"><div>${lg(lang) === 'en' ? 'Signature' : 'Assinatura'}</div><div>${lg(lang) === 'en' ? 'Place and date' : 'Local e data'}</div></div>`;
