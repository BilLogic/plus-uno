// A test file that stops answering. The loop never yields, so no timer in its
// worker can fire and the per-test timeout never ends it: the shape a story file
// takes when its page or worker stops answering. Run only by
// `scripts/lib/storybook-watchdog.test.mjs`, through the config beside it.
import { test } from 'vitest';

test('never answers', () => {
  for (;;) { /* spin */ }
});
