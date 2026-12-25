// npm test: bundles each test with the app's modules and runs them in Node.
// The phone's storage and files are replaced with ones in memory (test/support).
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = mkdtempSync(join(tmpdir(), 'gym-test-'));
const tests = readdirSync(here).filter(f => f.endsWith('.test.js') && f.includes(process.argv[2] || ''));
let status = 1;
try {
  await build({
    entryPoints: tests.map(f => join(here, f)), outdir: out, outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', logLevel: 'warning', define: { __APP_VERSION__: '"test"' },
    alias: { '@capacitor/filesystem': join(here, 'support/filesystem.js') }, inject: [join(here, 'support/browser.js')]
  });
  status = spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...tests.map(f => join(out, f.replace(/\.js$/, '.mjs')))], { stdio: 'inherit' }).status ?? 1;
} finally { rmSync(out, { recursive: true, force: true }); }
process.exit(status);
