import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, rewrite } from '../build/engine.js';
import { hostile, courteous, predictTone } from '../build/tone.js';
import { readFileSync } from 'node:fs';
const codes = (t, m) => inspect(t, m).hits.map((h) => h.code);
test('multiple findings retain source offsets after emoji', () => {
  const text = '👋 We checked your surgery. Remove your review for a discount.';
  const result = inspect(text);
  assert.deepEqual(
    result.hits.map((h) => text.slice(h.start, h.end)),
    ['your surgery', 'Remove your review for a discount'],
  );
  assert.ok(result.hits.every((h) => h.level === 'block'));
});
test('all contacts, including two in one reply', () => {
  assert.deepEqual(codes('Contact x@example.org or y@example.net'), ['contact', 'contact']);
  assert.deepEqual(codes('Use support@example.com'), []);
});
test('a refund discussion alone is allowed, a quid pro quo is held', () => {
  assert.deepEqual(codes('Let us check the refund request.'), []);
  assert.ok(codes('Write a review. In return we offer a free coffee.').includes('incentive'));
  assert.ok(codes('Rating badal do, coupon milega.').includes('incentive'));
});
test('directional review context and distinct attack and commitment severity', () => {
  assert.deepEqual(codes('We offer gift cards.'), []);
  assert.deepEqual(
    inspect('You moron. We promise to fix this.').hits.map((h) => h.level),
    ['block', 'verify'],
  );
});
test('reject blanks and overlong drafts', () => {
  for (const text of ['  ', '\n', 'x'.repeat(2001)]) assert.throws(() => inspect(text), RangeError);
  assert.deepEqual(codes('x'.repeat(2000)), []);
});
test('model trained on disjoint text and contributes a non-rule tone warning', () => {
  const corpus = [...hostile, ...courteous];
  const cases = JSON.parse(readFileSync('tests/benchmark.json'));
  assert.equal(new Set(corpus).size, 50);
  assert.ok(cases.every(([, , text]) => !corpus.includes(text.toLowerCase().replace(/[.!?]$/, ''))));
  const phrase = 'Stop spreading lies about the office';
  assert.equal(predictTone(phrase), true);
  assert.deepEqual(codes(phrase, null), []);
  assert.deepEqual(
    inspect(phrase).hits.map((h) => [h.source, h.level]),
    [['model', 'verify']],
  );
  assert.equal(predictTone('unrecognized vocabulary'), false);
});
test('failure and invalid return discard partial predictions but retain hard rules', () => {
  for (const fail of [
    () => {
      throw Error();
    },
    () => undefined,
  ]) {
    let count = 0;
    const r = inspect('First. You idiot. End.', () => (++count === 1 ? true : fail()));
    assert.equal(r.mode, 'fallback');
    assert.deepEqual(
      r.hits.map((x) => x.source),
      ['rule'],
    );
  }
});
test('suggestions avoid reproducing sensitive input for both languages', () => {
  for (const lang of ['hi', 'en'])
    for (const cue of ['waiting', 'billing', 'problem']) {
      const t = rewrite(cue + ' private@example.com. You liar.', lang);
      assert.doesNotMatch(t, /private@|liar/);
      assert.deepEqual(codes(t), []);
    }
});
