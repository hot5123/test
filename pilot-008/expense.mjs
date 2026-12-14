const CATEGORY_RE = /^[a-z][a-z0-9_-]{0,31}$/;
const FORBIDDEN_CATEGORIES = new Set(['constructor', 'prototype', '__proto__']);

function validateCategory(category) {
  if (typeof category !== 'string') {
    throw new TypeError('Invalid category');
  }
  if (FORBIDDEN_CATEGORIES.has(category)) {
    throw new TypeError('Invalid category');
  }
  if (!CATEGORY_RE.test(category)) {
    throw new TypeError('Invalid category');
  }
}

function validateAmount(amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new TypeError('Invalid amount');
  }
}

function assertSafeAdd(a, b) {
  if (a > Number.MAX_SAFE_INTEGER - b) {
    throw new RangeError('Unsafe aggregate');
  }
  return a + b;
}

export function summarize(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('Entries must be an array');
  }

  let total = 0;
  let count = 0;
  const byCategory = {};

  for (const entry of entries) {
    if (entry === null || typeof entry !== 'object') {
      throw new TypeError('Invalid entry');
    }

    const { category, amount } = entry;
    validateCategory(category);
    validateAmount(amount);

    const current = Object.prototype.hasOwnProperty.call(byCategory, category)
      ? byCategory[category]
      : 0;

    byCategory[category] = assertSafeAdd(current, amount);
    total = assertSafeAdd(total, amount);
    count += 1;
  }

  return { total, count, byCategory };
}

export function parseCsv(text) {
  if (typeof text !== 'string') {
    throw new TypeError('CSV text must be a string');
  }

  const normalized = text.replace(/\r\n/g, '\n');
  if (normalized.includes('\r')) {
    throw new TypeError('Malformed CSV');
  }

  const lines = normalized.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  if (lines.length === 0 || lines[0] !== 'category,amount') {
    throw new TypeError('Malformed CSV header');
  }

  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line === '') {
      throw new TypeError('Malformed CSV row');
    }

    const parts = line.split(',');
    if (parts.length !== 2) {
      throw new TypeError('Malformed CSV row');
    }

    const [category, amountText] = parts;
    validateCategory(category);

    if (!/^\d+$/.test(amountText)) {
      throw new TypeError('Malformed amount');
    }

    const amount = Number(amountText);
    validateAmount(amount);

    rows.push({ category, amount });
  }

  // Enforce the same aggregate safety rules as summarize.
  summarize(rows);

  return rows;
}

export function renderReport(entries) {
  const summary = summarize(entries);
  let out = `TOTAL ${summary.total} KRW | COUNT ${summary.count}\n`;

  const categories = Object.keys(summary.byCategory).sort();
  for (const category of categories) {
    out += `${category}: ${summary.byCategory[category]} KRW\n`;
  }

  return out;
}
