// Run from the project root after npm run build. Chrome can be replaced by
// Playwright's Chromium via RG_BROWSER=chromium.
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const browser = await chromium.launch({ channel: process.env.RG_BROWSER || 'chrome' });
const bundle = pathToFileURL('ReplyGuard.html').href;
const fixture = JSON.parse(await readFile('results/benchmark.json', 'utf8'));
const problems = [];
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1350, height: 920 } });
  page.setDefaultTimeout(4000);
  page.on('request', (r) => {
    if (/^http/i.test(r.url())) problems.push('network request: ' + r.url());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
  });
  const at = (selector) => page.locator(selector);
  const click = (selector) => at(selector).click();
  const status = () => at('#summary b').textContent();
  const download = async (id) => {
    const [file] = await Promise.all([page.waitForEvent('download'), click(id)]);
    return JSON.parse(await readFile(await file.path(), 'utf8'));
  };
  await page.goto(bundle);
  assert.equal(await status(), 'Revision required');
  assert.equal(await at('#paint mark').count(), 2);
  assert(await at('#confirm').isDisabled());
  await click('.issue:first-child button');
  assert.equal(
    await at('#draft').evaluate((t) => t.value.slice(t.selectionStart, t.selectionEnd)),
    'your root canal',
  );
  await click('#use');
  assert(await at('#approve').isDisabled());
  assert.equal(await status(), 'Ready to check');
  await click('#scan');
  assert.equal(await status(), 'Ready for review');
  await click('#confirm');
  await click('#approve');
  assert.equal(await status(), 'Approved locally');
  assert(await at('#approve').isDisabled());
  await click('#edit');
  await at('#review').fill('now changed private text');
  assert.equal(await status(), 'Ready to check');
  await click('[data-page=log]');
  const trail = await download('#exportLog');
  assert.deepEqual(
    trail.map((e) => e.action),
    ['approval cancelled', 'approved', 'checked', 'checked'],
  );
  assert.doesNotMatch(
    JSON.stringify(trail),
    /root canal|now changed|private text|appointment|20% discount/,
  );
  console.log(
    'PASS highlights, blocked approval, rewrite, confirmation, edit cancellation, text-free history',
  );
  await click('[data-page=desk]');
  await at('#sample').selectOption('1');
  assert.match(await at('#rewrite').textContent(), /Kripya/);
  await at('#lang').selectOption('en');
  assert.match(await at('#rewrite').textContent(), /Please/);
  for (const [n, title] of [
    'Revision required',
    'Revision required',
    'Revision required',
    'Verify before approval',
    'Verify before approval',
    'Ready for review',
  ].entries()) {
    await at('#sample').selectOption(String(n));
    assert.equal(await status(), title);
  }
  await click('#new');
  assert(await at('#scan').isDisabled());
  await at('#draft').fill('   ');
  assert(await at('#scan').isDisabled());
  await at('#review').fill('<img src=x onerror="throw 1">');
  await at('#draft').fill('A contact a@example.org. <script>throw 1</script>');
  await click('#scan');
  assert.equal(await at('#quote img, #paint script').count(), 0);
  assert.equal(await status(), 'Revision required');
  console.log('PASS six examples, language switch, blank input, text-only rendering');
  await click('[data-page=evidence]');
  const report = await download('#export');
  assert.deepEqual(report, fixture);
  await at('#filter').selectOption('miss');
  assert.equal(await at('#cases .case').count(), 1);
  assert.match(await at('#cases').innerText(), /F16/);
  await at('#filter').selectOption('ml');
  assert.equal(await at('#cases .case').count(), 2);
  await at('#filter').selectOption('all');
  for (const [n, row] of fixture.rows.entries()) {
    await at('#cases .case button').nth(n).click();
    assert.equal(await at('#draft').inputValue(), row.text);
    assert.equal(await at('.issue').count(), row.hybrid.length, row.id);
    assert.equal((await status()) === 'Ready for review', row.hybrid.length === 0, row.id);
    await click('[data-page=evidence]');
  }
  console.log('PASS JSON matches regenerated evaluation and 40 case replays match the engine');
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const tab of ['desk', 'evidence', 'log']) {
      await click('[data-page=' + tab + ']');
      if (tab === 'desk') await at('#sample').selectOption('0');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      assert.equal(overflow, 0, tab + ' width ' + width);
    }
  }
  await page.reload();
  await click('[data-page=log]');
  assert.equal(await at('.record').count(), 1);
  assert.deepEqual(problems, []);
  console.log(
    'PASS 15 layout checks, session reset, no HTTP(S) requests or runtime errors, Chrome ' +
      browser.version(),
  );
} finally {
  await browser.close();
}
