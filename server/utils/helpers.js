function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function generateReferenceNo(db) {
  const year = new Date().getFullYear();
  const row = db
    .prepare(`SELECT COUNT(*) as c FROM enquiries WHERE reference_no LIKE ?`)
    .get(`SVS-${year}-%`);
  const next = 1001 + (row?.c || 0);
  const randSuffix = Math.floor(Math.random() * 90 + 10);
  const candidate = `SVS-${year}-${next}`;
  const exists = db.prepare(`SELECT 1 FROM enquiries WHERE reference_no = ?`).get(candidate);
  return exists ? `SVS-${year}-${next}${randSuffix}` : candidate;
}

function sanitizeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

module.exports = { slugify, generateReferenceNo, sanitizeUrl };
