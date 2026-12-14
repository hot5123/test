# expense reporting library (PILOT-008)

A small, dependency-free Node.js ES module for validating, parsing, aggregating, and rendering expense entries in KRW.

## Requirements

- Node.js 22+
- ES module usage
- No external dependencies

## API

The module exports three named functions:

- `summarize(entries)`
- `parseCsv(text)`
- `renderReport(entries)`

---

## `summarize(entries)`

Validates and aggregates an array of expense entries.

Each entry must be an object with:

- `category`: string matching
  - `/^[a-z][a-z0-9_-]{0,31}$/`
  - and not one of: `constructor`, `prototype`, `__proto__`
- `amount`: positive safe integer (`Number.isSafeInteger(amount) && amount > 0`)

Also rejects unsafe aggregate totals (overall total or per-category sum exceeding `Number.MAX_SAFE_INTEGER`).

Returns a plain object:

```js
{ total, count, byCategory }
```

Example:

```js
summarize([
  { category: 'food', amount: 1200 },
  { category: 'travel', amount: 300 },
  { category: 'food', amount: 800 }
]);
// => { total: 2300, count: 3, byCategory: { food: 2000, travel: 300 } }
```

---

## `parseCsv(text)`

Parses CSV text with exact header:

```text
category,amount
```

Rules:

- Rows are simple unquoted comma-separated values: `category,amount`
- Line endings: LF (`\n`) or CRLF (`\r\n`)
- Optional final newline is allowed
- Rejects malformed rows
- `amount` must be decimal digits only (no sign, exponent, or decimal point)
- Applies the same category/amount validation rules as `summarize`
- Enforces safe aggregate constraints

Example:

```js
parseCsv('category,amount\r\nfood,100\r\ntravel,200\r\n');
// => [
//   { category: 'food', amount: 100 },
//   { category: 'travel', amount: 200 }
// ]
```

---

## `renderReport(entries)`

Builds a deterministic report string from validated entries.

Format:

1. First line: `TOTAL N KRW | COUNT N`
2. Then one line per category sorted lexically:
   - `category: N KRW`
3. Every line ends with `\n`

Example:

```js
renderReport([
  { category: 'travel', amount: 200 },
  { category: 'food', amount: 100 }
]);
// => 'TOTAL 300 KRW | COUNT 2\nfood: 100 KRW\ntravel: 200 KRW\n'
```

---

## Usage

```js
import { summarize, parseCsv, renderReport } from './expense.mjs';

const entries = parseCsv('category,amount\nfood,1000\ntravel,2500\n');
const summary = summarize(entries);
const report = renderReport(entries);
```

## Limits and Notes

- No I/O in the library (no file/network access)
- No mutation of input arrays/objects
- Throws on invalid inputs rather than coercing values
- Designed for integer KRW only

## Test command

```bash
node --test ACCEPTANCE.mjs
```
