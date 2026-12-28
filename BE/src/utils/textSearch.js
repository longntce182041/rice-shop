function normalizeName(str) {
  if (str === null || str === undefined) return '';
  return String(str).trim().replace(/\s+/g, ' ');
}

function normalizeVi(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function matchesVi(source, query) {
  const normalizedQuery = normalizeVi(query);
  if (!normalizedQuery) return true;
  return normalizeVi(source).includes(normalizedQuery);
}

module.exports = {
  normalizeName,
  normalizeVi,
  matchesVi,
};
