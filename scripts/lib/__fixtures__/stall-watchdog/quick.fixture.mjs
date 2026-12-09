// A test file that answers at once, run beside the hanging one so the watchdog
// is seen naming only the file that stopped.
import { expect, test } from 'vitest';

test('answers', () => {
  expect(1 + 1).toBe(2);
});
