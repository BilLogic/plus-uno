// The stall watchdog's fixture run: two test files, one that answers and one
// that never does, under the watchdog with a limit short enough for a unit test.
// Threads, so the spinning worker ends with the process the watchdog stops.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: here,
  test: {
    include: ['*.fixture.mjs'],
    pool: 'threads',
    reporters: [
      'default',
      [path.join(here, '../../storybook-watchdog.mjs'), { limitMs: 1500, intervalMs: 100 }],
    ],
  },
});
