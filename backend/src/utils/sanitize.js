export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ');
}

export function normalizeUsername(username) {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, '');
}

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}
