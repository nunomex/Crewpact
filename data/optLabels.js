// CrewPact · Os nomes das opções de um acordo (categorias, contratos, frotas) para as listas de escolha. PURO.
// Códigos curtos ficam na coluna; os compridos ("PPY 9/12", "sazonal-50") já vão no nome.
export const shortCode = (code) => (code && String(code).length <= 5 ? String(code) : null);
// O código não se repete no nome: "Tempo inteiro (12/12)" → "Tempo inteiro".
export const cleanLabel = (label, code) => {
  if (!code || !label || !label.includes(code)) return label;
  return label.replace(`(${code})`, '').replace(code, '').replace(/\s{2,}/g, ' ').trim() || label;
};
// Lista de opções a partir dos ids de um acordo.
export const itemsOf = (ids, labelFn, lang) => (ids || []).map((id) => ({ id, code: shortCode(id), label: cleanLabel(labelFn(id, lang), id) }));
