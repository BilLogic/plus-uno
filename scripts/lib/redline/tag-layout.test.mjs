import assert from 'node:assert/strict';
import { test } from 'node:test';

import { intersects, placeTag, placeTags } from './tag-layout.mjs';

test('intersects: detects overlapping boxes and recognizes separate boxes', () => {
  const a = { left: 10, top: 10, width: 50, height: 20 };
  const b = { left: 40, top: 20, width: 50, height: 20 };
  const c = { left: 70, top: 10, width: 50, height: 20 };

  assert.equal(intersects(a, b), true, 'overlapping boxes intersect');
  assert.equal(intersects(a, c), false, 'boxes side by side do not intersect');
  assert.equal(intersects(a, { left: 60, top: 10, width: 50, height: 20 }), false, 'touching edges do not intersect with gap 0');
  assert.equal(intersects(a, { left: 60, top: 10, width: 50, height: 20 }, 2), true, 'touching edges intersect with margin gap');
});

test('placeTag: places candidate above anchor when clear', () => {
  const anchor = { left: 100, top: 200, width: 80, height: 32 };
  const result = placeTag({ anchor, width: 60, height: 16 }, [], { width: 1280, height: 900 });

  assert.equal(result.left, 100);
  assert.equal(result.top, 184); // 200 - 16
  assert.equal(result.moved, false);
});

test('placeTag: goes beside the anchor when above is taken', () => {
  const anchor = { left: 100, top: 200, width: 80, height: 32 };
  const first = { left: 100, top: 184, width: 60, height: 16 };
  const second = placeTag({ anchor, width: 60, height: 16 }, [first], { width: 1280, height: 900 });

  // Above is taken by `first`, so the tag goes beside the anchor on its right, level with its top.
  assert.equal(second.left, 184);
  assert.equal(second.top, 200);
  assert.equal(second.moved, true);
  assert.equal(intersects(second, first), false);
  assert.equal(intersects(second, anchor), false);
});

test('placeTags: crowded input like reflection fixture buttons: no two placed tags intersect and all stay inside viewport', () => {
  const viewport = { width: 1280, height: 900 };

  // Realistic boxes from the reflection fixture at 1280:
  // Button 1 ("Save draft") at left: 24, top: 440, width: 96, height: 30.
  // Button 2 ("Submit reflection") at left: 128, top: 440, width: 140, height: 58.
  // Multiple findings on Button 1 and Button 2 produce 6 crowded tags in close proximity.
  const btn1 = { left: 24, top: 440, width: 96, height: 30 };
  const btn2 = { left: 128, top: 440, width: 140, height: 58 };

  const crowdedTags = [
    { anchor: btn1, text: 'control-height -2', width: 110, height: 16 },
    { anchor: btn1, text: 'control-height -28', width: 116, height: 16 },
    { anchor: btn1, text: 'center-line +14', width: 98, height: 16 },
    { anchor: btn1, text: 'one-primary +1', width: 92, height: 16 },
    { anchor: btn2, text: 'control-height +10', width: 116, height: 16 },
    { anchor: btn2, text: 'one-primary +1', width: 92, height: 16 },
  ];

  const placed = placeTags(crowdedTags, viewport);

  assert.equal(placed.length, crowdedTags.length, 'all tags are placed');

  // Verify that every tag stays within viewport boundaries
  for (let i = 0; i < placed.length; i++) {
    const t = placed[i];
    assert.ok(t.left >= 0, `tag ${i} left >= 0`);
    assert.ok(t.left + t.width <= viewport.width, `tag ${i} right <= viewport.width`);
    assert.ok(t.top >= 0, `tag ${i} top >= 0`);
    assert.ok(t.top + t.height <= viewport.height, `tag ${i} bottom <= viewport.height`);
  }

  // Verify that no two placed tags intersect
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      assert.equal(
        intersects(placed[i], placed[j]),
        false,
        `tag ${i} (${placed[i].text}) and tag ${j} (${placed[j].text}) do not intersect`,
      );
    }
  }

  // Verify that tags on Button 1 and Button 2 do not cover their button texts
  const btn1Interior = { left: btn1.left, top: btn1.top + 2, width: btn1.width, height: btn1.height - 4 };
  const btn2Interior = { left: btn2.left, top: btn2.top + 2, width: btn2.width, height: btn2.height - 4 };
  for (const t of placed) {
    assert.equal(intersects(t, btn1Interior), false, `tag ${t.text} does not cover button 1 text`);
    assert.equal(intersects(t, btn2Interior), false, `tag ${t.text} does not cover button 2 text`);
  }
});

test('placeTags: moves down first, then to the right when viewport bottom is reached', () => {
  const viewport = { width: 400, height: 100 };
  const anchor = { left: 10, top: 40, width: 80, height: 20 };

  // Stack many tags on one anchor with a small viewport height (100px)
  const tags = [
    { anchor, width: 60, height: 16, text: 't1' },
    { anchor, width: 60, height: 16, text: 't2' },
    { anchor, width: 60, height: 16, text: 't3' },
    { anchor, width: 60, height: 16, text: 't4' },
    { anchor, width: 60, height: 16, text: 't5' },
  ];

  const placed = placeTags(tags, viewport);

  assert.equal(placed.length, 5);

  // No two placed tags intersect
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      assert.equal(
        intersects(placed[i], placed[j]),
        false,
        `tag ${i} and tag ${j} do not intersect`,
      );
    }
  }

  // Tags that could not fit vertically in column 1 moved to the right
  const movedRight = placed.filter((t) => t.left > anchor.left);
  assert.ok(movedRight.length > 0, 'tags that reached bottom moved to the right');
});

test('placeTags: treats heading obstacle as obstacle so tag never covers a heading', () => {
  const viewport = { width: 1280, height: 900 };
  const heading = { left: 28, top: 170, width: 216, height: 32 }; // TRAINING
  const list = { left: 28, top: 204, width: 216, height: 66 };
  const tags = [{ anchor: list, text: 'heading-gap 2 ≠ 8', width: 110, height: 16 }];

  const placed = placeTags(tags, viewport, [heading, list]);
  assert.equal(placed.length, 1);
  // Tag must not intersect the heading
  assert.equal(intersects(placed[0], heading), false, 'tag does not cover the heading');
});

test('placeTag: moves down past the anchor when above and beside are both taken', () => {
  const anchor = { left: 100, top: 200, width: 80, height: 32 };
  const first = { left: 100, top: 184, width: 60, height: 16 };
  const blocker = { left: 184, top: 200, width: 60, height: 16 };
  const third = placeTag({ anchor, width: 60, height: 16 }, [first, blocker], { width: 1280, height: 900 });
  assert.equal(third.left, 100);
  assert.equal(third.top, 234);
  assert.equal(intersects(third, anchor), false);
});
