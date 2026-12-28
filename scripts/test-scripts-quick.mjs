/**
 * `test:scripts` without the eval's browser rehearsals, for use while building.
 * CI has no Chromium and skips the same tests; `test:scripts` and `check:harness`
 * run them wherever Chromium is installed. The file list is read from
 * package.json, so there is one.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { scripts } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const [, ...args] = scripts['test:scripts'].split(' ');
const run = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', env: { ...process.env, SKIP_BROWSER_TESTS: '1' } });
process.exit(run.status ?? 1);
