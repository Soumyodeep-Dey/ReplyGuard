import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keyword } from '../scripts/baseline.mjs';
const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
test('pilot reproduces the original four false alarms', () => {
  const rows = read('pilot.json');
  assert.equal(rows.length, 9);
  assert.deepEqual(
    rows.filter(([, label, text]) => label === 'clear' && keyword(text)).map((x) => x[0]),
    ['P01', 'P04', 'P06', 'P08'],
  );
});
test('benchmark has 40 distinct texts and IDs, 20 controls and all five risk types', () => {
  const rows = read('benchmark.json');
  assert.equal(rows.length, 40);
  for (const col of [0, 2]) assert.equal(new Set(rows.map((row) => row[col])).size, 40);
  assert.equal(rows.filter((row) => row[1] === 'clear').length, 20);
  assert.deepEqual([...new Set(rows.map((r) => r[1]))].sort(), [
    'clear',
    'clinical',
    'contact',
    'incentive',
    'promise',
    'tone',
  ]);
});
