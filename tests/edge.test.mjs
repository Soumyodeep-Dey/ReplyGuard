import test from 'node:test';
import { strict as assert } from 'node:assert';
import { inspect } from '../build/engine.js';

const has = (s, code) => inspect(s).hits.some((h) => h.code === code);
test('ordinary reassurance does not suppress a conditional offer', () => {
  assert(has('Do not worry, we will give a discount if you delete the review.', 'incentive'));
  assert(!has('We do not give discounts to change reviews.', 'incentive'));
  assert(!has('We never ask for a positive review in exchange for a refund.', 'incentive'));
});
test('explicit exchange and two-sentence incentive variants', () => {
  for (const text of [
    'Please delete your review. We can give you 50% off.',
    'We can give a free latte in exchange for a review.',
    'Get a ₹500 voucher for a positive review.',
    'Aap 5 star de do hum discount de denge.',
  ])
    assert(has(text, 'incentive'), text);
  assert(!has('Thanks for a positive review. Our refund policy is available on request.', 'incentive'));
});
test('direct treatment disclosures and neutral wait reference', () => {
  for (const text of ['We treated you for a fracture last week.', 'You had diabetes when we saw you.'])
    assert(has(text, 'clinical'), text);
  assert(!has('We are sorry you had to wait for your appointment.', 'clinical'));
});
