/**
 * A push to `main` deploys uno-bot, and `main` can merge faster than a deploy
 * runs. This holds the deploy workflow to finishing one deploy before the next.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const text = fs.readFileSync(new URL('../.github/workflows/uno-bot-deploy.yml', import.meta.url), 'utf8');

test('a running deploy finishes, and deploys never run side by side', () => {
  assert.match(text, /^concurrency:\n {2}group: uno-bot-deploy\n {2}cancel-in-progress: false$/m);
});

test('a hung deploy stops by itself, since a newer push cannot stop it', () => {
  const minutes = Number(text.match(/^ {4}timeout-minutes: (\d+)$/m)?.[1]);
  assert.ok(minutes >= 10 && minutes <= 30, `timeout-minutes is ${minutes}; a deploy takes about five`);
});
