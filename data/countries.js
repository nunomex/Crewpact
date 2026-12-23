// Nomes localizados + bandeira dos países das bases (tabelas `countries`/`bases`).
// Os ~9 países do seed têm nome PT/EN aqui; fallback = catálogo `countries` (name) ou o ISO.
const NAMES = {
  GB: { pt: 'Reino Unido', en: 'United Kingdom' }, FR: { pt: 'França', en: 'France' },
  IT: { pt: 'Itália', en: 'Italy' }, ES: { pt: 'Espanha', en: 'Spain' },
  PT: { pt: 'Portugal', en: 'Portugal' }, CH: { pt: 'Suíça', en: 'Switzerland' },
  DE: { pt: 'Alemanha', en: 'Germany' }, NL: { pt: 'Países Baixos', en: 'Netherlands' },
  MA: { pt: 'Marrocos', en: 'Morocco' },
};

// Cidades das bases em português (2026-11-03): a tabela `bases` guarda o nome em inglês ("Lisbon",
// "Milan Malpensa"). Chave = código IATA da base. Fora do mapa → o nome da tabela.
export const CITY_PT = {
  LIS: 'Lisboa', OPO: 'Porto', FAO: 'Faro',
  AGP: 'Málaga', PMI: 'Palma de Maiorca', ALC: 'Alicante', BCN: 'Barcelona',
  GVA: 'Genebra', BSL: 'Basileia', BER: 'Berlim', AMS: 'Amesterdão', RAK: 'Marraquexe',
  MXP: 'Milão Malpensa', LIN: 'Milão Linate', NAP: 'Nápoles', FCO: 'Roma Fiumicino',
  BOD: 'Bordéus', LYS: 'Lyon', NTE: 'Nantes', NCE: 'Nice', CDG: 'Paris CDG', ORY: 'Paris Orly',
  EDI: 'Edimburgo', LGW: 'Londres Gatwick', LTN: 'Londres Luton', SEN: 'Londres Southend',
  // Os destinos onde se dorme (2026-12-23): o catálogo dos aeroportos escreve a freguesia, em inglês ("Ferno (VA)" é Milão Malpensa).
  LHR: 'Londres Heathrow', STN: 'Londres Stansted', MAN: 'Manchester', BHX: 'Birmingham', BRS: 'Bristol', LPL: 'Liverpool', NCL: 'Newcastle',
  GLA: 'Glasgow', BFS: 'Belfast', DUB: 'Dublin', MAD: 'Madrid', SVQ: 'Sevilha', BIO: 'Bilbau', VLC: 'Valência', IBZ: 'Ibiza', MAH: 'Menorca',
  TFS: 'Tenerife Sul', TFN: 'Tenerife Norte', LPA: 'Grã-Canária', ACE: 'Lanzarote', FUE: 'Fuerteventura', SCQ: 'Santiago de Compostela', OVD: 'Astúrias',
  VCE: 'Veneza', BGY: 'Bérgamo', TRN: 'Turim', VRN: 'Verona', PSA: 'Pisa', BLQ: 'Bolonha', FLR: 'Florença', PMO: 'Palermo', BRI: 'Bari', BDS: 'Brindisi',
  CTA: 'Catânia', CAG: 'Cagliari', OLB: 'Ólbia', TLS: 'Toulouse', LIL: 'Lille', MRS: 'Marselha', MPL: 'Montpellier', SXB: 'Estrasburgo', BVA: 'Paris Beauvais',
  ZRH: 'Zurique', MUC: 'Munique', HAM: 'Hamburgo', DUS: 'Düsseldorf', CGN: 'Colónia', STR: 'Estugarda', VIE: 'Viena', LUX: 'Luxemburgo', BRU: 'Bruxelas',
  CPH: 'Copenhaga', ARN: 'Estocolmo', OSL: 'Oslo', KEF: 'Reiquiavique', PRG: 'Praga', BUD: 'Budapeste', KRK: 'Cracóvia', WAW: 'Varsóvia', ATH: 'Atenas',
  AGA: 'Agadir', CMN: 'Casablanca', SID: 'Sal', BVC: 'Boa Vista', RAI: 'Praia', PXO: 'Porto Santo', TER: 'Terceira', SMA: 'Santa Maria',
};
// Em inglês, só onde o catálogo não diz o nome por que a cidade é conhecida.
export const CITY_EN = {
  BSL: 'Basel', MXP: 'Milan Malpensa', LIN: 'Milan Linate', NAP: 'Naples', FCO: 'Rome Fiumicino', CDG: 'Paris CDG', ORY: 'Paris Orly', LYS: 'Lyon',
  LGW: 'London Gatwick', LTN: 'London Luton', SEN: 'London Southend', LHR: 'London Heathrow', STN: 'London Stansted', NCL: 'Newcastle', MAH: 'Menorca',
  TFS: 'Tenerife South', TFN: 'Tenerife North', LPA: 'Gran Canaria', ACE: 'Lanzarote', FUE: 'Fuerteventura', OVD: 'Asturias', VCE: 'Venice', BGY: 'Bergamo',
  TRN: 'Turin', VRN: 'Verona', FLR: 'Florence', TLS: 'Toulouse', LIL: 'Lille', MRS: 'Marseille', MPL: 'Montpellier', BVA: 'Paris Beauvais', CGN: 'Cologne',
  BRU: 'Brussels', KRK: 'Krakow', ATH: 'Athens', SID: 'Sal', BVC: 'Boa Vista', PXO: 'Porto Santo', TER: 'Terceira', SMA: 'Santa Maria',
};

// Nome da cidade de uma base, localizado. `city` = o nome da tabela (inglês), usado em EN e como recurso.
export const baseCityName = (code, city, lang = 'pt') =>
  (lang === 'pt' && CITY_PT[code]) || city || code || '';

// Nome do país localizado. `catalog` = a tabela `countries` (fallback p/ países fora do mapa).
export const countryName = (cc, lang = 'pt', catalog = []) =>
  NAMES[cc]?.[lang] || (catalog.find((c) => c.code === cc) || {}).name || cc || '';

// Bandeira (regional indicator symbols) a partir do ISO-3166 alpha-2. No iOS mostra a
// bandeira; em alguns Android pode cair para as 2 letras — degradação aceitável (fica ao
// lado do nome do país). '' se o código não tiver 2 letras.
export const countryFlag = (cc) =>
  /^[A-Za-z]{2}$/.test(cc || '')
    ? cc.toUpperCase().replace(/./g, (c) => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65))
    : '';
