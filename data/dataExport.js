// Exportação completa dos dados pessoais (RGPD — direito de acesso/portabilidade,
// Art. 15/20): um JSON estruturado de TUDO o que a app guarda sobre o utilizador —
// conta, perfil, escala (duties, com os outros serviços do dia), códigos por conhecer, histórico FTL (dayLog), eventos AE, validades, hotéis,
// casos e mudanças da escala, nome e número dos documentos, links da chegada e calendário (2026-12-24). Módulo PURO
// (sem React Native) → testável por golden. Não inclui flags internas de sync
// (dirty/snap/updated_at) nem duties apagadas; é uma cópia limpa dos dados do user.

// Marcas da sincronização: são da app, não da pessoa.
const INTERNAL = ['dirty', 'snap', 'updated_at', 'deleted'];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !INTERNAL.includes(k)));

const cleanDuties = (duties = {}) => {
  const out = {};
  for (const date in duties) {
    const d = duties[date];
    if (!d || d.deleted) continue;
    const extra = (Array.isArray(d.extra) ? d.extra : []).filter((x) => x && !x.deleted);
    out[date] = {
      ...oneDuty(date, d),
      ...(extra.length ? { extra: extra.map((x) => oneDuty(date, x)) } : {}),   // os outros serviços do mesmo dia
    };
  }
  return out;
};

const oneDuty = (date, d) => ({
  date,
  report_time: d.report_time || null,
  block_off: d.block_off || null,
  block_on: d.block_on || null,
  sectors: d.sectors || 0,
  flight_minutes: d.flight_minutes || 0,
  route: d.route || null,
  kind: d.kind || 'flight',
  nightStop: !!d.nightStop,
  signOff: d.signOff || null,                  // fim de serviço real (sign-off)
  legs: Array.isArray(d.legs) ? d.legs : null, // off/on + nº de voo por setor
  special: d.special || null,                  // casos especiais FTL (205c/205g/225 + discrição 205f)
  role: d.role || (d.instructor ? 'instr' : null),   // papel desempenhado (instr/uprank/CCLT/CTI)
  dayOffWorked: d.dayOffWorked || null,        // folga publicada trabalhada (ddo/wfly)
  officeType: d.officeType || null,            // dia de escritório OFC4/OFC8 (Anexo I.14)
  eLearning: !!d.eLearning,                    // formação e-learning (sem pagamento variável)
  accommodation: d.accommodation || false,     // alojamento (split 220 d/e · standby 225(e))
  source: d.source || 'manual',
});

export const buildDataExport = ({ account = {}, profile = {}, duties = {}, dayLog = {}, aeExtras = {}, aeEvents = [],
  validities = [], hotels = {}, claims = {}, rosterLog = [], unknownCodes = {}, document = null, arrivalLinks = [], calendar = null, generatedAt = null } = {}) => {
  const d = cleanDuties(duties);
  const docs = (validities || []).filter((v) => v && !v.deleted).map(clean);
  return {
    app: 'CrewPact',
    schema: 1,
    exportedAt: generatedAt || new Date().toISOString(),
    account: { email: account.email || null, name: account.name || null },
    profile: {
      company: profile.company || null,
      crewType: profile.crewType || null,
      category: profile.crewCategory || null,
      contract: profile.crewContract || null,
      fleet: profile.crewFleet || null,           // frota WB/NB (só AE com `FLEETS`, ex. TAP)
      crewHistory: profile.crewHistory || null,   // linha do tempo categoria/contrato (effective-dated)
      companyHistory: profile.companyHistory || null,   // linha do tempo companhia+tipo (2026-11-03)
      baseHistory: profile.baseHistory || null,         // linha do tempo da base (2026-11-03)
      base: profile.base || null,
      serviceStart: profile.serviceStart || null,
      serviceStartExact: !!profile.serviceStartExact,
      largada: profile.largada || null,             // a data de que contam as anuidades e a senioridade (TAP)
      lifestyle: !!profile.lifestyle,
      instructorRated: !!profile.instructorRated,
      postFlightMin: profile.postFlightMin || 0,    // serviço pós-voo/débrief (min, do OM)
      vacationDaysYear: profile.vacationDaysYear ?? 22,   // plafond anual de férias (dias; CT Art. 238.º)
      employment: profile.employment || 'employee', // vínculo (por conta de outrem/agência/independente)
      aeCovered: profile.aeCovered !== false,        // abrangido pelo AE (cobertura do pagamento)
    },
    duties: d,
    ftlDayLog: dayLog || {},
    aeExtras: aeExtras || {},          // legado (contadores migrados — normalmente vazio)
    aeExtraEvents: Array.isArray(aeEvents) ? aeEvents : [],   // extras como EVENTOS DATADOS
    validities: docs,                        // validades & documentos (só datas e notas: a app não guarda ficheiros)
    hotels: hotels || {},                    // por aeroporto: nome, telefone, nota
    claims: claims || {},                    // o que já se disse de cada caso das Mudanças da escala
    rosterChanges: rosterLog || [],          // as mudanças da escala que a app guardou
    unknownCodes: unknownCodes || {},        // os códigos da escala que a app não conhece, por dia
    document: document || null,              // o nome e o nº de tripulante que vão nos papéis
    arrivalLinks: arrivalLinks || [],        // os links da chegada ainda a funcionar
    calendar: calendar || null,              // o calendário de onde se lê a escala
    counts: {
      duties: Object.keys(d).length,
      ftlDays: Object.keys(dayLog || {}).length,
      aeMonths: Object.keys(aeExtras || {}).length,
      validities: docs.length,
      hotels: Object.keys(hotels || {}).length,
    },
  };
};

// JSON indentado (pronto para partilha/ficheiro).
export const dataExportJson = (input) => JSON.stringify(buildDataExport(input), null, 2);
