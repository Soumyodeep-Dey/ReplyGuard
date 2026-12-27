import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { inspect } from '../build/engine.js';
import { keyword } from './baseline.mjs';
const evaluate = (name) => {
  const data = JSON.parse(readFileSync('tests/' + name + '.json'));
  const rows = data.map(([id, expected, text]) => {
    const get = (report) => [...new Set(report.hits.map((h) => h.code))];
    return {
      id,
      expected,
      text,
      keyword: keyword(text) ? ['keyword'] : [],
      rules: get(inspect(text, null)),
      hybrid: get(inspect(text)),
    };
  });
  const stats = {};
  for (const field of ['keyword', 'rules', 'hybrid']) {
    const s = { tp: 0, fp: 0, tn: 0, fn: 0, wrongCategory: [] };
    for (const r of rows) {
      const predicted = r[field].length > 0,
        expected = r.expected !== 'clear';
      s[expected ? (predicted ? 'tp' : 'fn') : predicted ? 'fp' : 'tn']++;
      if (field !== 'keyword' && expected && predicted && !r[field].includes(r.expected))
        s.wrongCategory.push(r.id);
    }
    const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
    stats[field] = { ...s, precisionPct: pct(s.tp, s.tp + s.fp), recallPct: pct(s.tp, s.tp + s.fn) };
  }
  return { name, stats, rows };
};
mkdirSync('results', { recursive: true });
for (const set of ['pilot', 'benchmark']) {
  const result = evaluate(set);
  writeFileSync('results/' + set + '.json', JSON.stringify(result, null, 2) + '\n');
  console.log(set);
  console.table(result.stats);
  console.table(
    result.rows.filter(
      (row) =>
        (row.expected === 'clear' ? row.hybrid.length : !row.hybrid.includes(row.expected)) ||
        row.hybrid.join() != row.rules.join(),
    ),
  );
}
