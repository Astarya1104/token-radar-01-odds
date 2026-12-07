// Validate output/board.json against the gate's board contract:
// rows carry slug, name, rank, implied_value_usd (positive whole int <= 1e14) and farm_steps
// (3 to 12 strings, each 20 to 600 chars when trimmed); ranks are exactly 1..N; implied values do not rise.
import { readFileSync } from 'node:fs';

const b = JSON.parse(readFileSync('output/board.json', 'utf8'));
const rows = b.rows;
console.log('rows', rows.length);
let ok = true;
const ranks = [];
let prev = Infinity;
for (const r of rows) {
  if (typeof r.slug !== 'string' || r.slug.length === 0) { console.log('BAD slug', r.slug); ok = false; }
  if (typeof r.name !== 'string' || r.name.length === 0) { console.log('BAD name', r.slug); ok = false; }
  if (!Number.isInteger(r.rank) || r.rank < 1) { console.log('BAD rank', r.slug, r.rank); ok = false; }
  ranks.push(r.rank);
  const v = r.implied_value_usd;
  if (!Number.isInteger(v) || v <= 0 || v > 1e14) { console.log('BAD value', r.slug, v); ok = false; }
  if (v > prev) { console.log('VALUE ROSE at', r.slug, prev, '->', v); ok = false; }
  prev = v;
  if (!Array.isArray(r.farm_steps) || r.farm_steps.length < 3 || r.farm_steps.length > 12) {
    console.log('BAD steps count', r.slug, r.farm_steps && r.farm_steps.length); ok = false;
  } else {
    r.farm_steps.forEach((s, i) => {
      if (typeof s !== 'string' || s.trim().length < 20 || s.trim().length > 600) {
        console.log('BAD step len', r.slug, i, typeof s === 'string' ? s.trim().length : typeof s); ok = false;
      }
    });
  }
}
// ranks exactly 1..N in order
const want = rows.map((_, i) => i + 1);
const ranksOk = ranks.length === want.length && ranks.every((x, i) => x === want[i]);
console.log('ranks exactly 1..N in order:', ranksOk);
if (!ranksOk) ok = false;
console.log('BOARD CONTRACT:', ok ? 'PASS' : 'FAIL');
