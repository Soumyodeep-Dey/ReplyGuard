import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../build/workflow.js';
const text = 'Thank you for the feedback.';
test('stale drafts, context changes, old revisions and double approval fail', () => {
  const s = new Session();
  s.check('late', text);
  assert.throws(() => s.approve('late', text + ' ', 1, true));
  assert.throws(() => s.approve('changed', text, 1, true));
  s.check('late', text);
  assert.throws(() => s.approve('late', text, 1, true));
  assert.throws(() => s.approve('late', text, 2, false));
  s.approve('late', text, 2, true);
  assert.throws(() => s.approve('late', text, 2, true));
  s.edit();
  assert.equal(s.approved, false);
  assert.equal(s.events[0].action, 'approval cancelled');
  assert.throws(() => s.approve('late', text, 2, true));
});
test('blocking flags cannot be accepted or cleared by mutating returned data', () => {
  const s = new Session(),
    reply = 'Drop the review. You idiot.';
  const result = s.check('', reply);
  result.hits.length = 0;
  s.report.hits.length = 0;
  assert.throws(() => s.approve('', reply, 1, true), /required edits/);
  assert.equal(s.approved, false);
});
test('verification warnings require confirmation and the trail contains no draft or review', () => {
  const s = new Session(),
    reply = 'We guarantee it will be ready.';
  s.check('private text', reply);
  assert.throws(() => s.approve('private text', reply, 1, false));
  s.approve('private text', reply, 1, true);
  assert.equal(s.approved, true);
  assert.doesNotMatch(JSON.stringify(s.events), /private text|guarantee/);
  s.events.length = 0;
  assert.equal(s.events.length, 2);
});
test('failed recheck invalidates past approval, entries capped at fifty', () => {
  const s = new Session();
  s.check('', text);
  s.approve('', text, 1, true);
  assert.throws(() => s.check('', ' '));
  assert.equal(s.approved, false);
  for (let i = 0; i < 60; i++) s.check('', 'Thanks');
  assert.equal(s.events.length, 50);
});
