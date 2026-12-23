// Categoria (rank) e contrato do tripulante são EFFECTIVE-DATED: variam no tempo
// (promoções FO→SFO→CPT, mudanças de contrato). Como a categoria escala o AE INTEIRO
// (base, per-diem, pernoita — todos via NOMINAL_SECTOR[cat]/BASE_ANNUAL[cat]), guardar
// só o valor ATUAL faria o passado recalcular ao mudar. Guardamos uma LINHA DO TEMPO de
// períodos { category, contract, from:'YYYY-MM' } e resolvemos qual vale em cada mês.
// Módulo PURO (testável). A história vive nos metadados do Auth (como categoria/contrato
// antes), com o valor atual (último período) espelhado em crewCategory/crewContract.
// FROTA (2026-11-03): faz parte do posto, como a categoria — `fleet` (WB/NB, pilotos TAP) vive no
// mesmo período; passar de NB a WB não muda as ajudas de custo dos meses antes. Opcional: quem não
// tem frota não tem a chave (os períodos antigos ficam iguais).
const withFleet = (f) => (f ? { fleet: f } : {});

// Normaliza: descarta períodos inválidos, recorta `from` ao mês, ordena ascendente.
const norm = (history) =>
  (Array.isArray(history) ? history : [])
    .filter((p) => p && p.category && p.from)
    .map((p) => ({ category: p.category, contract: p.contract || '12/12', ...withFleet(p.fleet), from: String(p.from).slice(0, 7) }))
    .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));

// Categoria/contrato EM VIGOR no mês `ym` ('YYYY-MM' ou 'YYYY-MM-DD' — usa o prefixo mês).
// Regra: o último período com from <= ym. Antes do 1.º período → usa o 1.º (cobre o
// passado anterior à história conhecida). { category:null } se a história estiver vazia.
export const resolveCrew = (history, ym) => {
  const h = norm(history);
  if (!h.length) return { category: null, contract: '12/12' };
  const m = String(ym || '').slice(0, 7);
  let picked = h[0];
  for (const p of h) { if (p.from <= m) picked = p; else break; }
  return { category: picked.category, contract: picked.contract, ...withFleet(picked.fleet) };
};

// Período ATUAL (o mais recente) — espelha-se em crewCategory/crewContract.
export const currentCrew = (history) => {
  const h = norm(history);
  return h.length
    ? { category: h[h.length - 1].category, contract: h[h.length - 1].contract, ...withFleet(h[h.length - 1].fleet) }
    : { category: null, contract: '12/12' };
};

// Adiciona/atualiza um período (substitui se já houver um com o mesmo mês `from`).
// Colapsa períodos consecutivos iguais (uma "mudança" que não muda nada não cria período).
// `fleet` omitido = a frota EM VIGOR nesse mês (uma promoção não perde a frota).
const sameCrew = (a, b) => a.category === b.category && a.contract === b.contract && (a.fleet || null) === (b.fleet || null);
export const addCrewChange = (history, { category, contract = '12/12', fleet, from }) => {
  if (!category || !from) return norm(history);
  const m = String(from).slice(0, 7);
  const f = fleet === undefined ? resolveCrew(history, m).fleet : fleet;
  const merged = norm(history).filter((p) => p.from !== m);
  merged.push({ category, contract: contract || '12/12', ...withFleet(f), from: m });
  merged.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  const out = [];
  for (const p of merged) {
    const prev = out[out.length - 1];
    if (prev && sameCrew(prev, p)) continue;
    out.push(p);
  }
  return out;
};

// Constrói a história a partir do modelo ANTIGO (escalar) quando ainda não existe — um
// único período a começar no mês de início de serviço (ou floor) → TODOS os meses resolvem
// para o valor atual = comportamento de hoje. Migração não-disruptiva, idempotente.
export const migrateCrew = ({ crewHistory, crewCategory, crewContract, crewFleet, serviceStart } = {}) => {
  const existing = norm(crewHistory);
  if (existing.length) return existing;
  if (!crewCategory) return [];
  const from = serviceStart ? String(serviceStart).slice(0, 7) : '2000-01';
  return [{ category: crewCategory, contract: crewContract || '12/12', ...withFleet(crewFleet), from }];
};

// ── LINHA DO TEMPO DO CONTRATO (2026-11-03, aprovada pelo Nuno) ────────────────────────────────
// A COMPANHIA e a BASE também mudam no tempo. Sem datas, mudar de companhia fazia os meses antigos
// serem calculados com o AE novo, e uma transferência de base mexia no "fora da base" (repouso
// 12 h/10 h, ORO.FTL.235; pernoitas, Auditoria) dos meses antigos. Três linhas SEPARADAS (decisão
// do Nuno): categoria/contrato (acima) · companhia+tipo · base — cada mudança mexe só na sua linha,
// por isso uma transferência de base não estraga uma promoção posterior. Mesma regra de resolução
// da categoria: vale o último período com from <= mês; antes do 1.º, vale o 1.º. Os valores
// escalares do perfil (company, crewType, base) continuam a ser o espelho do ATUAL.
const ymOf = (v) => String(v || '').slice(0, 7);
const byFrom = (a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
const pickAt = (line, ym) => {
  if (!line.length) return null;
  const m = ymOf(ym);
  let picked = line[0];
  for (const p of line) { if (p.from <= m) picked = p; else break; }
  return picked;
};
// Põe `entry` no mês `entry.from` (substitui o que lá estava), ordena e colapsa repetições seguidas.
const putAt = (line, entry, same) => {
  const merged = line.filter((p) => p.from !== entry.from);
  merged.push(entry);
  merged.sort(byFrom);
  const out = [];
  for (const p of merged) { const prev = out[out.length - 1]; if (prev && same(prev, p)) continue; out.push(p); }
  return out;
};

// Companhia + tipo (o AE é da companhia E do tipo: SPAC pilotos · SNPVAC cabine). `company` = o id
// (ou slug antigo) que o perfil guarda. VÍNCULO (2026-11-03): `employment` ('employee' | 'agency' |
// 'independent') faz parte da relação de trabalho → vive no mesmo período; decide se o AE conta no
// salário desse mês (art. 496.º CT). Opcional (sem a chave → o vínculo atual do perfil).
// "Abrangido pelo AE" fica SEM datas de propósito: datar a filiação sindical é dado sensível (RGPD
// art. 9.º) — questão para o advogado.
const typeOf = (t) => (t === 'pilot' ? 'pilot' : 'cabin');
const withEmp = (e) => (e ? { employment: e } : {});
const sameCo = (a, b) => a.company === b.company && a.crewType === b.crewType && (a.employment || null) === (b.employment || null);
const normCompany = (history) =>
  (Array.isArray(history) ? history : [])
    .filter((p) => p && p.company && p.from)
    .map((p) => ({ company: p.company, crewType: typeOf(p.crewType), ...withEmp(p.employment), from: ymOf(p.from) }))
    .sort(byFrom);
export const resolveCompany = (history, ym) => {
  const p = pickAt(normCompany(history), ym);
  return p ? { company: p.company, crewType: p.crewType, ...withEmp(p.employment) } : { company: null, crewType: null };
};
// O período contínuo na MESMA companhia em vigor em `ym` (períodos seguidos da mesma companhia — uma mudança de vínculo — juntam-se):
// { company, from, until } — `until` = o 1.º mês já noutra companhia (null se é a atual). null sem linha. Serve para a data de
// entrada e o ano da saída de CADA companhia (antes usava-se sempre a data de entrada da atual).
export const companySpanAt = (history, ym) => {
  const h = normCompany(history);
  if (!h.length) return null;
  const m = ymOf(ym);
  let i = 0;
  for (let k = 0; k < h.length; k++) { if (h[k].from <= m) i = k; else break; }
  let a = i, b = i;
  while (a > 0 && h[a - 1].company === h[i].company) a--;
  while (b + 1 < h.length && h[b + 1].company === h[i].company) b++;
  return { company: h[i].company, from: h[a].from, until: b + 1 < h.length ? h[b + 1].from : null };
};
// A data de entrada e a saída da companhia DO MÊS `ym`: nos meses de uma companhia anterior, a entrada é a dela e `serviceEnd` o
// 1.º mês já fora — os subsídios desses anos e os proporcionais do ano da saída. Na atual (ou sem a linha), a data de entrada do
// perfil. (Antes usava-se sempre a da atual: os anos passados na antiga ficavam sem subsídios.) A entrada numa companhia anterior
// conta desde o dia 1 do mês da linha (`startExact: true`): o dia não se pode dar no Perfil, e "incerto" ficava para sempre.
// DE CABINE A PILOTO NA MESMA COMPANHIA (2026-12-23): a data de entrada do perfil vale para os meses todos; só quando ela é a da função
// nova (assinou-se outro contrato — nos pilotos da easyJet conta "a data do contrato de trabalho em Portugal", Art. 21.º, BTE 29/2026)
// é que os meses de antes contam com a entrada de então e acabam nesse mês. Antes, perdiam a antiguidade e os subsídios.
export const tenureAt = (companyHistory, ym, serviceStart, startExact) => {
  const sp = companyHistory ? companySpanAt(companyHistory, ym) : null;
  const own = (until) => ({ serviceStart: sp.from > '2000-01' ? `${sp.from}-01` : null, startExact: true, serviceEnd: until });
  if (sp && sp.until) return own(sp.until);
  const start = ymOf(serviceStart);
  if (sp && start > sp.from && ymOf(ym) < start && jobsOf({ companyHistory }).some((j) => j.from === start)) return own(start);
  return { serviceStart, startExact, serviceEnd: null };
};
// Cobertura do PAGAMENTO pelo AE (art. 496.º CT): por conta de outrem → abrangido, salvo o "não" do
// perfil; agência/independente → nunca. (A mesma regra que o App usava, agora num só sítio.)
export const coveredBy = (employment, aeCovered) => ((employment || 'employee') === 'employee' ? aeCovered !== false : false);
// Mudança de vínculo na companhia atual a partir de `from`. `correct: true` = "sempre foi assim" —
// corrige todos os períodos DESDE `from` (o início na companhia atual), sem tocar nas anteriores.
export const addEmploymentChange = (history, { employment, from, correct = false } = {}) => {
  const line = normCompany(history);
  const m = ymOf(from);
  if (!line.length || !employment || !/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return line;
  const at = pickAt(line, m);
  if (!correct) return putAt(line, { company: at.company, crewType: at.crewType, employment, from: m }, sameCo);
  const seeded = line.some((p) => p.from === m) ? line : putAt(line, { ...at, from: m }, () => false);
  const fixed = seeded.map((p) => (p.from >= m ? { ...p, employment } : p));
  return fixed.filter((p, i) => !(i > 0 && sameCo(fixed[i - 1], p)));
};
// O mês `ym` é ANTES do 1.º período da linha (antes da admissão)? Para o € (auditoria A-182, bloco 5): sem contrato nesse
// mês não há remuneração ("A remuneração é paga até ao último dia útil do mês a que se reporta", Cl. 50.ª cabine; Art. 36.º
// pilotos: os subsídios "proporcionalmente nos anos de contratação"). A regra "antes do 1.º vale o 1.º" fica só para o FTL.
// Linha vazia → false (não se sabe).
export const startsAfter = (history, ym) => {
  const h = normCompany(history);
  return h.length ? ymOf(ym) < h[0].from : false;
};
// O mês em que começou o que fazes AGORA: a companhia e a função (o último período de jobsOf). Uma mudança de vínculo não conta como
// começo (2026-12-23: contava, e "sempre foi assim" só corrigia desde o último vínculo). Linha vazia → '2000-01'.
export const companyStartYm = (history) => {
  const j = jobsOf({ companyHistory: history });
  return j.length ? j[j.length - 1].from : '2000-01';
};
export const migrateCompany = ({ companyHistory, company, crewType, employment, serviceStart } = {}) => {
  const existing = normCompany(companyHistory);
  // Corrigir a entrada para antes não mexia na linha (até 2026-12-23): esses meses ficavam "antes da admissão", sem salário. Com uma só
  // companhia, a linha começa na data do perfil.
  const start = ymOf(serviceStart);
  if (existing.length && isYm(start) && start < existing[0].from && existing.every((p) => p.company === existing[0].company)) return [{ ...existing[0], from: start }, ...existing.slice(1)];
  if (existing.length) return existing;
  if (!company) return [];
  return [{ company, crewType: typeOf(crewType), ...withEmp(employment), from: serviceStart ? ymOf(serviceStart) : '2000-01' }];
};

// Base = código IATA. Um período pode ter base null ("sem base conhecida": a companhia nova não
// tem bases no catálogo) — o FTL cai no conservador (na base), como sem base hoje.
const normBase = (history) =>
  (Array.isArray(history) ? history : [])
    .filter((p) => p && p.from)
    .map((p) => ({ base: p.base ? String(p.base).trim().toUpperCase() : null, from: ymOf(p.from) }))
    .sort(byFrom);
export const resolveBase = (history, ym) => {
  const p = pickAt(normBase(history), ym);
  return p ? p.base : null;
};
export const migrateBase = ({ baseHistory, base, serviceStart } = {}) => {
  const existing = normBase(baseHistory);
  if (existing.length) return existing;
  if (!base) return [];
  return [{ base: String(base).trim().toUpperCase(), from: serviceStart ? ymOf(serviceStart) : '2000-01' }];
};
// Mudança de base a partir de `from` (transferência). `correct: true` = "sempre foi esta" — corrige
// tudo o que havia DESDE `from` (o início na companhia atual), sem tocar na base de companhias antigas.
export const addBaseChange = (history, { base, from, correct = false } = {}) => {
  const m = ymOf(from);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) return normBase(history);
  const code = base ? String(base).trim().toUpperCase() : null;
  const line = correct ? normBase(history).filter((p) => p.from < m) : normBase(history);
  return putAt(line, { base: code, from: m }, (a, b) => a.base === b.base);
};

// ── OS PERÍODOS: a companhia E a função (2026-12-23, a B de design/mudar-companhia-3.html; golden scripts/company.test.js) ──
// As mudanças de vínculo ficam dentro do período. [{ company, crewType, from, until }] — `until` = o 1.º mês do seguinte (null = agora).
const sameJob = (a, b) => a.company === b.company && a.crewType === b.crewType;
export const jobsOf = (lines = {}) => {
  const out = [];
  for (const p of normCompany(lines.companyHistory)) {
    const prev = out[out.length - 1];
    if (prev && sameJob(prev, p)) continue;
    if (prev) prev.until = p.from;
    out.push({ company: p.company, crewType: p.crewType, from: p.from, until: null });
  }
  return out;
};
const isYm = (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const sameBase = (a, b) => a.base === b.base;
// Antes de mexer: cada período fica com a SUA entrada em cada linha. Dois períodos com o mesmo código (FO na TAP, FO na easyJet)
// partilhavam uma só, e mudar o primeiro mudava o segundo.
const openLines = (lines) => {
  const jobs = jobsOf(lines);
  const seed = (line) => (line.length ? jobs.reduce((acc, j) => (acc.some((p) => p.from === j.from) ? acc : [...acc, { ...pickAt(line, j.from), from: j.from }].sort(byFrom)), line) : line);
  return { jobs, crew: seed(norm(lines.crewHistory)), comp: normCompany(lines.companyHistory), base: seed(normBase(lines.baseHistory)) };
};
const tidyLine = (line, same) => line.slice().sort(byFrom).filter((p, i, a) => !(i > 0 && same(a[i - 1], p)));
const closeLines = ({ crew, comp, base }) => ({ crewHistory: tidyLine(crew, sameCrew), companyHistory: tidyLine(comp, sameCo), baseHistory: tidyLine(base, sameBase) });
const baseCode = (b) => (b ? String(b).trim().toUpperCase() : null);

// JUNTAR um período. Fica com os meses desde `from` até ao começo do seguinte; os outros períodos não mudam. Sem categoria (companhia
// sem acordo modelado) a linha da categoria fica como estava: esses meses não têm acordo, e ela não entra em nenhuma conta.
export const addJob = (lines = {}, { company, crewType, category = null, contract = '12/12', fleet = null, employment = null, base = null, from } = {}) => {
  const m = ymOf(from);
  if (!isYm(m)) return { error: 'no-month' };
  const o = openLines(lines), me = { company, crewType: typeOf(crewType) };
  if (o.jobs.some((j) => j.from === m)) return { error: 'same-month' };
  const index = o.jobs.filter((j) => j.from < m).length, prev = o.jobs[index - 1], next = o.jobs[index];
  if ((prev && sameJob(prev, me)) || (next && sameJob(next, me))) return { error: 'same-job' };
  const put = (line, entry) => [...line.filter((p) => p.from < m || (next && p.from >= next.from)), ...(entry ? [{ ...entry, from: m }] : [])];
  return { index, lines: closeLines({
    crew: put(o.crew, category ? { category, contract: contract || '12/12', ...withFleet(fleet) } : null),
    comp: put(o.comp, { ...me, ...withEmp(employment) }),
    base: put(o.base, { base: baseCode(base) }),
  }) };
};

// CORRIGIR um só período: a companhia, a função e o mês em que começou. `category`/`base` só vêm quando a companhia ou a função mudam
// (valem para o período todo); sem elas, as promoções e as transferências ficam onde estavam.
export const fixJob = (lines = {}, index, patch = {}) => {
  const o = openLines(lines), job = o.jobs[index], prev = o.jobs[index - 1], next = o.jobs[index + 1];
  if (!job) return { error: 'no-job' };
  const m = patch.from === undefined ? job.from : ymOf(patch.from);
  if (!isYm(m)) return { error: 'no-month' };
  if (prev && m <= prev.from) return { error: 'before-prev' };
  if (next && m >= next.from) return { error: 'after-next' };
  const me = { company: patch.company || job.company, crewType: patch.crewType ? typeOf(patch.crewType) : job.crewType };
  if ((prev && sameJob(prev, me)) || (next && sameJob(next, me))) return { error: 'same-job' };
  const redo = (line, mine) => {
    const cur = line.filter((p) => p.from >= job.from && !(next && p.from >= next.from));
    const at = cur.filter((p) => p.from <= (m > job.from ? m : job.from)).pop();   // o que valia no mês novo
    const seg = mine ? mine() : at ? [{ ...at, from: m }, ...cur.filter((p) => p.from > at.from && p.from > m)] : [];
    return [...line.filter((p) => p.from < job.from && p.from < m), ...seg, ...line.filter((p) => next && p.from >= next.from)];
  };
  return { index, lines: closeLines({
    crew: redo(o.crew, patch.category === undefined ? null : () => (patch.category ? [{ category: patch.category, contract: patch.contract || '12/12', ...withFleet(patch.fleet), from: m }] : [])),
    comp: redo(o.comp).map((p) => (p.from >= m && !(next && p.from >= next.from) ? { ...p, ...me } : p)),
    base: redo(o.base, patch.base === undefined ? null : () => [{ base: baseCode(patch.base), from: m }]),
  }) };
};

// TIRAR um período: os meses dele passam para o anterior (o primeiro não tem anterior: ficam antes da entrada). O único não se tira.
export const removeJob = (lines = {}, index) => {
  const o = openLines(lines), job = o.jobs[index], next = o.jobs[index + 1];
  if (!job) return { error: 'no-job' };
  if (o.jobs.length < 2) return { error: 'only-one' };
  const cut = (line) => line.filter((p) => p.from < job.from || (next && p.from >= next.from));
  return { lines: closeLines({ crew: cut(o.crew), comp: cut(o.comp), base: cut(o.base) }) };
};

// O começo da companhia ANTERIOR (null sem ela): a data de entrada na de agora tem de ser depois.
export const entryFloor = (companyHistory) => {
  const jobs = jobsOf({ companyHistory }), cur = jobs[jobs.length - 1];
  const prev = cur ? jobs.filter((j) => j.company !== cur.company).pop() : null;
  return prev ? prev.from : null;
};

// CORRIGIR A DATA DE ENTRADA NA COMPANHIA (o "Na easyJet desde" de "O teu trabalho"): mexe no começo do 1.º período nesta companhia.
// Com a mesma companhia desde sempre, só muda a linha dela (antes do 1.º período da categoria e da base já vale o 1.º). Não apaga
// nada: uma data que passe por cima da companhia anterior, ou do começo da função de agora (um contrato novo), deixa as linhas como
// estão. (Até 2026-12-23: com uma só companhia os meses recuperados ficavam sem salário, e com um vínculo mudado mexia no período errado.)
export const moveEmploymentStart = (lines = {}, newFrom) => {
  const m = ymOf(newFrom), jobs = jobsOf(lines);
  const asIs = { crewHistory: norm(lines.crewHistory), companyHistory: normCompany(lines.companyHistory), baseHistory: normBase(lines.baseHistory) };
  if (!jobs.length || !isYm(m)) return asIs;
  let k = jobs.length - 1;
  while (k > 0 && jobs[k - 1].company === jobs[k].company) k--;
  if (k < jobs.length - 1 && m >= jobs[k + 1].from) return asIs;
  const r = fixJob(lines, k, { from: m });
  if (r.error) return asIs;
  return k > 0 ? r.lines : { ...asIs, companyHistory: r.lines.companyHistory };
};
