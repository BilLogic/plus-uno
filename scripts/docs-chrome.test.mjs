/**
 * The three docs-chrome assertions from #263, and the numbers they were built
 * from. Every fixture below is a real measurement taken in a running Storybook
 * against Components/Buttons/Button, not an invented shape:
 *
 *   viewport   props table   wrapper   docs body (scroll/client)
 *   1440px     749           750       1140 / 1140
 *    900px     591           470        656 /  600
 *    768px     591           338        656 /  468
 *
 * and two attached canvases on the same page, one with a source panel beneath it
 * and one without, both rendering `border-bottom-width: 0`.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chromeFailures, measureScript } from './docs-chrome.mjs';

const page = (over = {}) => ({
  page: 'components-buttons-button--docs',
  width: 1440,
  bodyScroll: 1140,
  bodyClient: 1140,
  canvases: [],
  tables: [],
  ...over,
});

/* ------------------------------------------------- the page must not scroll */

test('a docs body wider than its viewport is reported', () => {
  // The 768px row above: 656 of content in a 468px column.
  const f = chromeFailures([page({ width: 768, bodyScroll: 656, bodyClient: 468 })]);
  assert.equal(f.length, 1);
  assert.match(f[0], /scrolls horizontally/);
  assert.match(f[0], /656/);
});

test('a page that fits reports nothing', () => {
  // The check has to be able to pass. This is the 1440px row.
  assert.deepEqual(chromeFailures([page()]), []);
});

test('a sub-pixel excess is not a defect', () => {
  // Layout widths are fractional; 1140.4 vs 1140 is rounding, not a bleed.
  assert.deepEqual(chromeFailures([page({ bodyScroll: 1141, bodyClient: 1140 })]), []);
  assert.equal(chromeFailures([page({ bodyScroll: 1142, bodyClient: 1140 })]).length, 1);
});

/* --------------------------------------------- a card must not open onto air */

test('an open bottom edge with no panel beneath it is reported', () => {
  const f = chromeFailures([
    page({ canvases: [{ label: 'Sizes', hasActions: false, borderBottomWidth: 0 }] }),
  ]);
  assert.equal(f.length, 1);
  assert.match(f[0], /Sizes/);
  assert.match(f[0], /open bottom edge/);
});

test('an open bottom edge WITH a panel beneath it is correct, not a defect', () => {
  // This is the whole point of the rule that opens it: canvas + extension. A
  // check that failed this would delete the design.
  assert.deepEqual(
    chromeFailures([
      page({ canvases: [{ label: 'Overview', hasActions: true, borderBottomWidth: 0 }] }),
    ]),
    [],
  );
});

test('a closed card with no panel is correct', () => {
  assert.deepEqual(
    chromeFailures([
      page({ canvases: [{ label: 'Sizes', hasActions: false, borderBottomWidth: 1 }] }),
    ]),
    [],
  );
});

/* ----------------------------------------- a wide table must scroll, not spill */

test('a table wider than a non-scrolling wrapper is reported', () => {
  // The 900px row: 591 in 470, overflow-x visible.
  const f = chromeFailures([
    page({
      width: 900,
      tables: [{ label: 'Props', intrinsic: 591, wrapperClient: 470, wrapperOverflowX: 'visible' }],
    }),
  ]);
  assert.equal(f.length, 1);
  assert.match(f[0], /spills rather than scrolling/);
});

test('the same table in a scrolling wrapper is correct', () => {
  // A props table wider than its column is normal — it is what the fix allows.
  for (const overflow of ['auto', 'scroll']) {
    assert.deepEqual(
      chromeFailures([
        page({
          tables: [{ label: 'Props', intrinsic: 591, wrapperClient: 338, wrapperOverflowX: overflow }],
        }),
      ]),
      [],
      overflow,
    );
  }
});

test('a table that fits does not need a scrolling wrapper', () => {
  // The 1440px row: 749 in 750, overflow-x visible, and nothing wrong with it.
  assert.deepEqual(
    chromeFailures([
      page({ tables: [{ label: 'Props', intrinsic: 749, wrapperClient: 750, wrapperOverflowX: 'visible' }] }),
    ]),
    [],
  );
});

/* ------------------------------------------------------- prose is the DS's own */

const prose = (over = {}) => ({
  label: 'p 0: Buttons are interactive',
  fontFamily: '"Google Sans Flex", "Google Sans Flex Fallback", sans-serif',
  fontSize: '16px',
  color: 'rgb(44, 44, 43)',
  measure: 74,
  ...over,
});

test("Storybook's own font is reported", () => {
  // What every docs page rendered before #252: Storybook styles prose with
  // `.css-… :where(p:not(…))`, a class in front of a zero-specificity `:where()`,
  // which beats an inherited `!important` outright.
  const f = chromeFailures([
    page({ prose: [prose({ fontFamily: '"Nunito Sans", -apple-system, sans-serif' })] }),
  ]);
  assert.equal(f.length, 1);
  assert.match(f[0], /renders in Nunito Sans/);
});

test('14px prose is reported', () => {
  const f = chromeFailures([page({ prose: [prose({ fontSize: '14px' })] })]);
  assert.equal(f.length, 1);
  assert.match(f[0], /14px, not 16px/);
});

test("Storybook's gray is reported", () => {
  // The one property the old rules never set, which is why prose read #2E3338
  // even on pages where the family was already right.
  const f = chromeFailures([page({ prose: [prose({ color: 'rgb(46, 51, 56)' })] })]);
  assert.equal(f.length, 1);
  assert.match(f[0], /rgb\(46, 51, 56\)/);
});

test('a line longer than 80 characters is reported', () => {
  // 134 was the longest in the corpus sample before the cap.
  const f = chromeFailures([page({ prose: [prose({ measure: 134 })] })]);
  assert.equal(f.length, 1);
  assert.match(f[0], /134 characters per line/);
});

test('80 characters exactly is not a failure', () => {
  // The bar is "at most 80", and an off-by-one here would fail correct pages.
  assert.deepEqual(chromeFailures([page({ prose: [prose({ measure: 80 })] })]), []);
  assert.equal(chromeFailures([page({ prose: [prose({ measure: 81 })] })]).length, 1);
});

test('correct prose reports nothing', () => {
  assert.deepEqual(chromeFailures([page({ prose: [prose(), prose(), prose()] })]), []);
});

test('a page measured before prose was collected does not throw', () => {
  // `prose` is absent from any measurement taken by an older driver, and a gate
  // that crashes on its own history reports nothing at all.
  assert.deepEqual(chromeFailures([{ ...page(), prose: undefined }]), []);
});

/* ------------------------------------------------------------------ reporting */

test('every failure is reported, not just the first', () => {
  // A gate that costs a fix-push-wait cycle per fact is a gate people route around.
  const f = chromeFailures([
    page({
      width: 768,
      bodyScroll: 656,
      bodyClient: 468,
      canvases: [{ label: 'Sizes', hasActions: false, borderBottomWidth: 0 }],
      tables: [{ label: 'Props', intrinsic: 591, wrapperClient: 338, wrapperOverflowX: 'visible' }],
    }),
    page({ width: 1440 }),
  ]);
  assert.equal(f.length, 3);
  assert.ok(f.every((l) => l.startsWith('components-buttons-button--docs @ 768px')));
});

/* ----------------------------------------------------------- the measurement */

test('the measured shape is what the assertions read', () => {
  // The script and the assertions have to agree about field names, and they are
  // separated by a browser boundary that no type checker crosses.
  const src = measureScript('x--docs');
  for (const key of ['bodyScroll', 'bodyClient', 'canvases', 'tables', 'hasActions', 'borderBottomWidth', 'intrinsic', 'wrapperClient', 'wrapperOverflowX']) {
    assert.ok(src.includes(key), key);
  }
  assert.ok(src.includes('"x--docs"'));
});

/* ------------------------------------------- the "On this page" rail (#toc) */

import { tocFailures, tocMeasureScript, TOC_LINE_BAND } from './docs-chrome.mjs';

const toc = (over = {}) => ({
  page: 'foundations-visual-typography--docs',
  entries: 30,
  untitled: [],
  wrapped: [],
  clicked: { label: 'Next session', top: 96, active: 'Next session' },
  strayNested: [],
  openNested: 3,
  last: { label: 'Related', top: 96, active: 'Related' },
  ...over,
});

test('a healthy rail reports nothing', () => {
  assert.deepEqual(tocFailures(toc()), []);
});

test('a click that leaves its heading below the toolbar band is reported', () => {
  const f = tocFailures(toc({ clicked: { label: 'Next session', top: 488, active: 'Next session' } }));
  assert.equal(f.length, 1);
  assert.match(f[0], /Next session.*488/);
});

test('a heading scrolled up under the toolbar is reported too', () => {
  assert.equal(tocFailures(toc({ clicked: { label: 'Next session', top: -40, active: 'Next session' } })).length, 1);
  assert.ok(TOC_LINE_BAND[0] <= 0 + 96 && TOC_LINE_BAND[1] >= 96);
});

test('an entry that is not the active one after its click is reported', () => {
  assert.equal(tocFailures(toc({ last: { label: 'Related', top: 96, active: 'Accessibility' } })).length, 1);
});

test('h3 entries of sections the reader is not in are reported', () => {
  assert.match(tocFailures(toc({ strayNested: ['Weights in use'] }))[0], /Weights in use/);
});

test('an expanded section with no h3 shown means collapsing hid everything', () => {
  assert.equal(tocFailures(toc({ openNested: 0 })).length, 1);
});

test('entries without a title tooltip or wrapping past one line are reported', () => {
  assert.equal(tocFailures(toc({ untitled: ['A'] })).length, 1);
  assert.equal(tocFailures(toc({ wrapped: ['A very long heading'] })).length, 1);
});

test('a rail with no entries is reported rather than passing empty', () => {
  assert.equal(tocFailures(toc({ entries: 0 })).length, 1);
});

test('the rail measurement script is a self-contained expression', () => {
  assert.equal(typeof tocMeasureScript(), 'string');
  assert.doesNotThrow(() => new Function(`return ${tocMeasureScript()}`));
});

// ---- managerFailures: the sidebar follows the Color mode global ---------------
import { colorNumbers, managerFailures, managerMeasureScript } from './docs-chrome.mjs';

const MGR_EXPECTED = {
  light: { mode: 'light-no-preference', sidebar: '#f9f8f7', selected: '#15696e' },
  dark: { mode: 'dark-no-preference', sidebar: '#141413', selected: '#5cb9c2' },
};
const mgrRead = (step, over = {}) => ({
  step,
  mode: MGR_EXPECTED[step].mode,
  sidebar: step === 'light' ? 'rgb(249, 248, 247)' : 'rgb(20, 20, 19)',
  selected: step === 'light' ? 'rgb(21, 105, 110)' : 'rgb(92, 185, 194)',
  ...over,
});

test('colorNumbers reads hex and rgb the same', () => {
  assert.equal(colorNumbers('#141413'), colorNumbers('rgb(20, 20, 19)'));
});

test('a sidebar that follows the mode passes', () => {
  assert.deepEqual(managerFailures([mgrRead('light'), mgrRead('dark')], MGR_EXPECTED), []);
});

test('a sidebar stuck on light after switching to dark fails', () => {
  const stuck = mgrRead('dark', { mode: 'light-no-preference', sidebar: 'rgb(249, 248, 247)', selected: 'rgb(21, 105, 110)' });
  const f = managerFailures([mgrRead('light'), stuck], MGR_EXPECTED);
  assert.ok(f.some((m) => /theme is "light-no-preference", expected "dark-no-preference"/.test(m)));
  assert.ok(f.some((m) => /left the sidebar the same color/.test(m)));
});

/* ------------------------------------------------- a page opens at its top */

import { openAtTopFailures } from './docs-chrome.mjs';

test('openAtTopFailures: pages at the top pass', () => {
  assert.deepEqual(openAtTopFailures([{ page: 'a--docs', scrollY: 0 }, { page: 'b--docs', scrollY: 0 }]), []);
});

test('openAtTopFailures: a page scrolled on mount is named with its offset', () => {
  const out = openAtTopFailures([{ page: 'components-messaging-spotlight--docs', scrollY: 5383 }]);
  assert.equal(out.length, 1);
  assert.match(out[0], /spotlight--docs: opened 5383px down/);
});

test('openAtTopFailures: a missing reading fails rather than passing silently', () => {
  assert.equal(openAtTopFailures([{ page: 'x--docs', scrollY: undefined }]).length, 1);
});

/* --------------------------------------- surviving a dev-server reload */

import { isContextDestroyedError, measureWithReloadRetry } from './docs-chrome.mjs';

test('measureWithReloadRetry: settles and retries up to 2 times when navigation destroys the context', async () => {
  let attempts = 0;
  let settles = 0;
  const scrollY = await measureWithReloadRetry(
    async () => {
      attempts++;
      if (attempts <= 2) {
        throw new Error('page.evaluate: Execution context was destroyed, most likely because of a navigation.');
      }
      return 0;
    },
    async () => {
      settles++;
    },
  );
  assert.equal(scrollY, 0);
  assert.equal(attempts, 3);
  assert.equal(settles, 2);
});

test('measureWithReloadRetry: rethrows once the 2 retries are exhausted', async () => {
  let attempts = 0;
  let settles = 0;
  await assert.rejects(
    () =>
      measureWithReloadRetry(
        async () => {
          attempts++;
          throw new Error('page.evaluate: Execution context was destroyed, most likely because of a navigation.');
        },
        async () => {
          settles++;
        },
      ),
    /Execution context was destroyed/,
  );
  assert.equal(attempts, 3);
  assert.equal(settles, 2);
});

test('measureWithReloadRetry: does not retry unrelated errors', async () => {
  let attempts = 0;
  let settles = 0;
  await assert.rejects(
    () =>
      measureWithReloadRetry(
        async () => {
          attempts++;
          throw new Error('page.waitForSelector: Timeout 60000ms exceeded.');
        },
        async () => {
          settles++;
        },
      ),
    /Timeout 60000ms exceeded/,
  );
  assert.equal(attempts, 1);
  assert.equal(settles, 0);
});

test('measureWithReloadRetry: still fails on a real mismatch, with or without a reload', async () => {
  let settles = 0;
  const direct = await measureWithReloadRetry(async () => 420, async () => { settles++; });
  assert.equal(settles, 0);
  assert.equal(openAtTopFailures([{ page: 'a--docs', scrollY: direct }]).length, 1);

  let reloadedOnce = false;
  const afterReload = await measureWithReloadRetry(
    async () => {
      if (!reloadedOnce) {
        reloadedOnce = true;
        throw new Error('Execution context was destroyed');
      }
      return 5383;
    },
    async () => { settles++; },
  );
  assert.equal(settles, 1);
  assert.match(openAtTopFailures([{ page: 'spotlight--docs', scrollY: afterReload }])[0], /opened 5383px down/);
});

test('isContextDestroyedError matches navigation-destroyed context errors only', () => {
  assert.equal(isContextDestroyedError(new Error('page.evaluate: Execution context was destroyed, most likely because of a navigation.')), true);
  assert.equal(isContextDestroyedError(new Error('Cannot find context with specified id')), true);
  assert.equal(isContextDestroyedError(new Error('page.goto: Navigation to "http://localhost:4300" is interrupted by another navigation')), true);
  assert.equal(isContextDestroyedError(new Error('Target page, context or browser has been closed')), false);
  assert.equal(isContextDestroyedError(new Error('Timeout 30000ms exceeded')), false);
});

/* -------------------------- every docs element uses the product type families */

test('chromeFailures: fails when any rendered docs element computes to a family other than Google Sans Flex or Google Sans Code', () => {
  const f = chromeFailures([
    page({
      nonProductFonts: [
        { label: 'span.plus-tag: Planned', fontFamily: '"Nunito Sans", sans-serif' },
        { label: 'td: ResponsiveWidth', fontFamily: 'Nunito, sans-serif' },
      ],
    }),
  ]);
  assert.equal(f.length, 2);
  assert.match(f[0], /span\.plus-tag: Planned.*Nunito Sans.*Google Sans Flex or Google Sans Code/);
  assert.match(f[1], /td: ResponsiveWidth.*Nunito.*Google Sans Flex or Google Sans Code/);
});

test('chromeFailures: passes when every rendered docs element uses Google Sans Flex or Google Sans Code', () => {
  const f = chromeFailures([
    page({
      nonProductFonts: [
        { label: 'span.plus-tag: Planned', fontFamily: '"Google Sans Flex", "Google Sans Flex Fallback", sans-serif' },
        { label: 'code: --body-sm', fontFamily: '"Google Sans Code", ui-monospace, monospace' },
      ],
    }),
  ]);
  assert.deepEqual(f, []);
});

test('chromeFailures and managerFailures cap reported font failures at 20 per sample while failing on any failure', () => {
  const thirtyBad = Array.from({ length: 30 }, (_, i) => ({
    label: `span.item-${i}: Row ${i}`,
    fontFamily: '"Nunito Sans", sans-serif',
  }));
  const docOut = chromeFailures([page({ nonProductFonts: thirtyBad })]);
  assert.equal(docOut.length, 20);

  const mgrOut = managerFailures(
    [
      mgrRead('light', {
        nonProductFonts: [
          { label: 'button.sidebar-item: Button', fontFamily: '"Nunito Sans", sans-serif' },
          { label: 'button[role="toolbar"]: Color mode', fontFamily: '-apple-system, sans-serif' },
        ],
      }),
      mgrRead('dark'),
    ],
    MGR_EXPECTED,
  );
  assert.equal(mgrOut.length, 2);
  assert.match(mgrOut[0], /manager light: element "button\.sidebar-item: Button" renders in Nunito Sans, not Google Sans Flex or Google Sans Code/);
  assert.match(mgrOut[1], /manager light: element "button\[role="toolbar"\]: Color mode" renders in -apple-system, not Google Sans Flex or Google Sans Code/);

  const mgrCapped = managerFailures([mgrRead('light', { nonProductFonts: thirtyBad }), mgrRead('dark')], MGR_EXPECTED);
  assert.equal(mgrCapped.length, 20);
});

test('managerMeasureScript samples both the sidebar and the toolbar for non-product fonts', () => {
  const src = managerMeasureScript('light');
  assert.equal(typeof src, 'string');
  assert.doesNotThrow(() => new Function(`return ${src}`));
  assert.ok(src.includes('.sidebar-container'));
  assert.ok(src.includes('toolbar'));
  assert.ok(src.includes('nonProductFonts'));
});



/* --------------------------------------------------------- the sidebar order */

import { sidebarOrderFailures } from './docs-chrome.mjs';

const ORDER = ['Get started', ['Design', '*'], 'Foundations', 'Components', '*'];
const titled = (...titles) => titles.map((title) => ({ title }));

test('sidebarOrderFailures: sections in the taxonomy order pass', () => {
  assert.deepEqual(sidebarOrderFailures(titled('Get started/Design', 'Foundations/Overview', 'Components/Button', 'Other/Page'), ORDER), []);
});

test('sidebarOrderFailures: an index Storybook left unsorted fails with both orders', () => {
  const out = sidebarOrderFailures(titled('Components/Button', 'Foundations/Overview', 'Get started/Design'), ORDER);
  assert.equal(out.length, 1);
  assert.match(out[0], /Components · Foundations · Get started, the taxonomy says Get started · Foundations · Components/);
});

test('sidebarOrderFailures: an index with none of the sections fails rather than passing silently', () => {
  assert.equal(sidebarOrderFailures([], ORDER).length, 1);
});

/* ------------------------------------------------ every docs page is browsable */

import { hiddenDocsFailures } from './docs-chrome.mjs';

test('hiddenDocsFailures: names a docs page with no dev tag, and leaves stories alone', () => {
  const out = hiddenDocsFailures([
    { id: 'a--docs', type: 'docs', importPath: './A.mdx', tags: ['dev'] },
    { id: 'b--docs', type: 'docs', importPath: './B.mdx', tags: ['test', 'attached-mdx'] },
    { id: 'b--one', type: 'story', importPath: './B.stories.jsx', tags: ['test'] },
  ]);
  assert.equal(out.length, 1);
  assert.match(out[0], /b--docs is not in the sidebar.*B\.mdx/);
});

test('hiddenDocsFailures: an index with no docs fails rather than passing silently', () => {
  assert.equal(hiddenDocsFailures([]).length, 1);
});

test('a component Storybook restyles is reported', () => {
  const f = chromeFailures([page({ leaks: ['td.plus-table-cell'] })]);
  assert.equal(f.length, 1);
  assert.match(f[0], /inside a component/);
});
