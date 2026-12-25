import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { compare, pressEach } from './check-focus-kept.mjs';
import { openRatchet } from './lib/ratchet.mjs';

const opened = (keys) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'focus-'));
  const ratchet = () => openRatchet({ file: 'record.json', repoRoot: root });
  ratchet().update(keys, { seed: { why: 'x' } });
  return ratchet();
};

test('a button not in the record is new; one the run no longer finds is gone', () => {
  assert.deepEqual(compare(['Tag|Remove', 'Card|Close'], opened(['Tag|Remove', 'Modal|Undo'])), {
    added: ['Card|Close'],
    gone: ['Modal|Undo'],
  });
});

test('a filtered run says nothing about what it did not visit', () => {
  assert.deepEqual(compare([], opened(['Tag|Remove']), { partial: true }).gone, []);
});

/** A page whose buttons are `[kind, keepsFocus]`; `evaluate` answers by the function it is sent. */
const fakePage = (buttons) => {
  let at = null;
  let lost = false;
  return {
    presses: 0,
    evaluate: async (fn, arg) => {
      if (fn.name === 'buttonKinds') return buttons.map(([kind]) => kind);
      if (fn.name === 'focusNth') {
        at = arg.nth;
        lost = false;
        return true;
      }
      return fn.name === 'focusFell' ? lost : 0;
    },
    keyboard: {
      async press() {
        this.owner.presses += 1;
        lost = !buttons[at][1];
      },
    },
    waitForTimeout: async () => {},
  };
};

test('each kind is pressed once a story, on a fresh story after the first press', async () => {
  const page = fakePage([['Remove', false], ['Remove', false], ['Save', true]]);
  page.keyboard.owner = page;
  let reloads = 0;
  const pressed = new Map();
  const { lost } = await pressEach(pressed)(page, { title: 'Tag' }, async () => { reloads += 1; });
  assert.deepEqual(lost, ['Tag|Remove']);
  assert.equal(page.presses, 3, 'a loss is pressed twice, a kept focus once');
  assert.equal(reloads, 2);
});

test('a kind stops being pressed after its share of stories', async () => {
  const pressed = new Map();
  let presses = 0;
  for (let story = 0; story < 20; story += 1) {
    const page = fakePage([['Close', true]]);
    page.keyboard.owner = page;
    await pressEach(pressed)(page, { title: 'Modal' }, async () => {});
    presses += page.presses;
  }
  assert.equal(presses, 8);
});

test('a loss that does not happen again on a quiet story is not reported', async () => {
  const buttons = [['Open', false]];
  const page = fakePage(buttons);
  page.keyboard.owner = page;
  const { lost } = await pressEach(new Map())(page, { title: 'Popup' }, async () => { buttons[0][1] = true; });
  assert.deepEqual(lost, []);
});
