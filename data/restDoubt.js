// O REPOUSO OU A RECUPERAÇÃO POR CONFERIR, NUMA LINHA DO INÍCIO — módulo PURO (2026-12-26, a 1 de design/repouso-incerto-3.html, escolhida
// pelo Nuno; golden scripts/homecards.test.js). O motor já sabia que o repouso era incerto e o Início calava-se: só o dizia a folha "Tenho
// descanso?". Aqui escolhe-se o que se diz; o lugar é de data/homeCards.js. As contas são as de restStatus e recoveryStatus: nada se recalcula.
import { fmt, ofDay, restWhyText } from './homeCards';
import { codesMay } from './codeText';
import { codeLimitNote, tellCode } from './hojeItems';

const TITLE = {
  recoveryUnread: ['Recuperação de 36 h incerta', 'Uncertain 36 h recovery'],
  recovery168: ['Recuperação de 36 h incerta', 'Uncertain 36 h recovery'],
  recovery60: ['Recuperação de 60 h incerta', 'Uncertain 60 h recovery'],
  baseChange: ['Recuperação de 72 h incerta', 'Uncertain 72 h recovery'],
  recoveryDays: ['Recuperação do mês incerta', 'Uncertain monthly recovery'],
  transitionNight: ['Noite local incerta', 'Uncertain local night'],
};

// `raw` = o da pergunta "Tenho descanso?" (data/hojeItems.js): o restStatus, com o recoveryStatus em `recovery`. `unknown` = os códigos que a
// app não conhece, por dia ({ code, start, end }), para dizer que hora lhes falta e de que dia são.
// Devolve null sem dúvida, ou com um "Não" certo (esse é o aviso vermelho); senão { id: 'rest'|'recovery', title, sub, marks, loose } —
// `marks` = os códigos de que depende ({ code, iso|null }), para o Início não os dizer duas vezes. O repouso ganha à recuperação.
export function restDoubt(raw, { todayISO = '', lang = 'pt', unknown = null } = {}) {
  if (!raw) return null;
  const rec = raw.recovery || null, { l } = fmt(lang);
  if (raw.status === 'bad' || (rec && rec.status === 'bad')) return null;
  const day = (iso) => ofDay(iso, todayISO, lang);
  const entry = (code, iso) => ((unknown && unknown[iso]) || []).find((c) => c && c.code === code) || null;
  // o que falta a um código sem as duas horas: só a do fim, ou as horas
  const missOf = (e) => (e && e.start && !e.end ? 'noEnd' : 'times');
  const out = (id, title, sub, marks = [], loose = null) => ({ id, title, sub, marks, loose });

  if (raw.status === 'warn') {
    const T = l('Repouso incerto', 'Uncertain rest');
    const svc = (iso, what) => l(`o serviço ${day(iso)} não tem ${what[0]}`, `the duty ${day(iso)} has no ${what[1]}`);
    const START = ['hora de início', 'start time'], END = ['hora de fim', 'end time'], ALL = ['horas', 'times'], REPORT = ['hora de apresentação', 'report time'];
    if (raw.kind === 'unknownCode') {
      const w = { noStart: START, noEnd: END, noTimes: ALL }[raw.unkWhy];
      if (w) return out('rest', T, svc(raw.unkIso, w));
      if (raw.unkCode) {
        const marks = [{ code: raw.unkCode, iso: raw.unkIso || null }], loose = raw.unkLoose ? missOf(entry(raw.unkCode, raw.unkIso)) : null;
        return out('rest', T, codesMay(marks, { lang, day, miss: loose }), marks, loose);
      }
    }
    if (raw.estIso && raw.kind === 'noReport') return out('rest', T, svc(raw.estIso, REPORT));
    if (raw.estIso && raw.kind === 'noEnd') return out('rest', T, svc(raw.estIso, END));
    return out('rest', T, restWhyText({ ...raw, why: raw.kind }, lang));
  }

  const issues = (rec && rec.status === 'warn' && rec.issues) || [];
  if (!issues.length) return null;
  // a mesma escolha da folha (restItem): uma regra ganha ao troço que não se consegue conferir
  const x = issues.find((i) => i.type !== 'recoveryUnread') || issues[0];
  const T = l(...(TITLE[x.type] || TITLE.recovery168));
  const codes = Array.isArray(x.unkCodes) && x.unkCodes.length ? x.unkCodes : x.unkCode ? [x.unkCode] : [];
  // o dia de um código só se diz quando se sabe: o do próprio aviso, ou o único dia em que ele está na escala
  const dayOfCode = (code) => { const ds = Object.keys(unknown || {}).filter((iso) => entry(code, iso)); return ds.length === 1 ? ds[0] : x.type === 'recoveryUnread' && codes.length === 1 ? x.date || null : null; };
  const marks = codes.map((code) => ({ code, iso: dayOfCode(code) }));
  if (x.many) return out('recovery', T, l('há demasiados códigos que a app não conhece', 'there are too many codes the app doesn’t know'), marks, 'times');
  if (x.type === 'recoveryUnread') { const loose = x.loose === 'noEnd' ? 'noEnd' : 'times'; return out('recovery', T, codesMay(marks, { lang, day, miss: loose }), marks, loose); }
  if (x.why === 'unknown' && marks.length) return out('recovery', T, codesMay(marks, { lang, day }), marks);
  const why = x.why === 'count' ? l('a lei não diz como se contam os repousos de 2 dias', 'the law does not say how 2-day rests are counted')
    : x.why === 'place' ? l(`falta na escala a viagem antes do serviço ${day(x.date)}`, `the trip before the duty ${day(x.date)} is not on the roster`)
    : x.why === 'acclim' ? l('depende do fuso a que estás aclimatado', 'depends on the time zone you are acclimatised to')
    : l('depende do horário irregular da companhia: matinal ou tardio', 'depends on your company’s disruptive schedule: early or late');
  return out('recovery', T, why, marks);
}

// A folha que se abre quando o limite de amanhã e o repouso são os dois incertos (uma só linha no Início): as duas respostas, uma por cima da
// outra. `limit` vem da própria linha ({ ends, missing, code }): é o do VOO DE AMANHÃ — "Dentro dos limites?" responde sobre hoje.
export function limitRestItem(limit, rest, lang = 'pt') {
  if (!limit || !rest) return rest || null;
  const { l } = fmt(lang), UNC = l('Incerto', 'Uncertain'), unc = l('incerto', 'uncertain'), tell = tellCode(lang), LIM = l('Limite', 'Limit');
  const onlyRec = !!(rest.raw && rest.raw.status && rest.raw.status !== 'warn');   // o repouso cumpre: a dúvida é só da recuperação
  const ans = String(rest.answer || UNC), short = (ans.startsWith(UNC) ? unc + ans.slice(UNC.length) : ans).replace(/ (antes do report|before report)$/, '');
  const own = rest.suggestion || null;
  const why = [limit.missing ? `${l('falta', 'missing')} ${limit.missing}.` : null, limit.code ? codeLimitNote(lang) : null, limit.code && !(own || '').includes(tell) ? tell : null].filter(Boolean).join(' ');
  return { id: 'limitRest', q: l('O voo de amanhã', 'Tomorrow’s flight'), status: 'warn',
    answer: onlyRec ? l('Limite e recuperação incertos', 'Uncertain limit and recovery') : l('Limite e repouso incertos', 'Uncertain limit and rest'),
    suggestion: [why ? `${LIM}: ${why}` : null, own ? `${onlyRec ? l('Recuperação', 'Recovery') : l('Repouso', 'Rest')}: ${own}` : null].filter(Boolean).join('\n\n') || null,
    rows: [{ k: LIM, v: [unc, limit.ends].filter(Boolean).join(' · '), tone: 'warn' },
      ...(onlyRec ? [] : [{ k: l('Repouso antes do report', 'Rest before report'), v: short, tone: 'warn' }]),
      ...(rest.rows || (onlyRec ? [{ k: l('Recuperação', 'Recovery'), v: unc, tone: 'warn' }] : []))], raw: {} };
}
