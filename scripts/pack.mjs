import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
// Generate from the current engine, never package stale scores.
execFileSync(process.execPath, ['scripts/evaluate.mjs']);
const file = (path) => readFileSync(path, 'utf8');
const result = await build({
  entryPoints: ['src/ui.ts'],
  bundle: true,
  write: false,
  platform: 'browser',
  target: 'es2022',
  format: 'iife',
  charset: 'utf8',
  define: { BENCH: file('results/benchmark.json') },
});
const html = file('app/shell.html')
  .replace('/*STYLE*/', () => file('app/style.css'))
  .replace('/*APP*/', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
writeFileSync('ReplyGuard.html', html);
console.log('Built standalone ReplyGuard.html, ' + Buffer.byteLength(html) + ' bytes');
