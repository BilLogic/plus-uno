// @vitest-environment node
/**
 * Emulating a media preference through the runner changes the whole browser
 * page, and Vitest runs story files side by side on that page. A file that
 * flips one makes an unrelated file read the wrong preference while it runs:
 * the Spinner "Reduced Motion" story saw `none` at rest, and Progress
 * indicator's "Timed" story drew its bars full.
 *
 * So nothing sets a media preference for the page: no runner command passes
 * `reducedMotion`, `colorScheme`, `contrast` or `forcedColors` to
 * `emulateMedia`, and no story file or story helper reaches such a command by
 * any route. A story proves reduced motion inside its own document
 * (`storybook-docs/lib/reduced-motion.js`) and the OS color scheme and
 * contrast the same way (`storybook-docs/lib/color-preferences.js`). Pattern
 * pages hold their own state through props.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = resolve(__dirname, '../..');
const SRC = resolve(__dirname, '../src');
const PATTERNS = resolve(SRC, 'storybook-docs/patterns');

const listed = (root, match) =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && match.test(f.name))
    .map((f) => resolve(f.parentPath, f.name));

const storyFiles = listed(SRC, /\.stories\.(jsx?|tsx?)$|\.mdx$/);
const helperFiles = listed(resolve(SRC, 'storybook-docs/lib'), /\.(jsx?|tsx?)$/);
const patternFiles = listed(PATTERNS, /\.(jsx?|mdx)$/);

/** Where runner commands are defined: the Vite configs that hold `browser.commands`, and the Storybook config. */
const configFiles = [
  ...['vite.config.js', 'design-system/vite.config.js'].map((f) => resolve(REPO, f)).filter(existsSync),
  ...listed(resolve(REPO, '.storybook'), /\.(jsx?|tsx?|mjs)$/),
];

/**
 * Any `emulateMedia(` call in a runner config, whatever its argument: a
 * variable or a spread would otherwise carry a media feature past a check of
 * the argument's keys. `emulateMedia({ media: 'print' })` has no use in these
 * files either; a command that needs one reads the argument in its own test.
 */
const EMULATES_PAGE_MEDIA = /\bemulateMedia\s*\(/;

/** The removed commands. */
const COMMANDS = '(emulateReducedMotion|emulateColorPreferences|emulateForcedColors)';

/**
 * Any route to a removed command: a call or import of the helper, or the
 * command's name handed to `runBrowserCommand` or `triggerCommand`. A comment
 * naming the helper in backticks is not a use.
 */
const REACHES_PAGE_MEDIA = new RegExp(
  `\\b${COMMANDS}\\s*\\(|import\\s*{[^}]*\\b${COMMANDS}\\b|(runBrowserCommand|triggerCommand)\\s*\\(\\s*['"\`]${COMMANDS}['"\`]`,
);

describe('no runner command emulates a media preference for the page', () => {
  it('finds the config files', () => expect(configFiles.length).toBeGreaterThan(0));
  for (const file of configFiles) {
    it(file.slice(REPO.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(EMULATES_PAGE_MEDIA);
    });
  }
});

describe('no story file or story helper reaches a media-emulation runner command', () => {
  it('finds the story files and helpers', () => {
    expect(storyFiles.length).toBeGreaterThan(0);
    expect(helperFiles.length).toBeGreaterThan(0);
  });
  for (const file of [...storyFiles, ...helperFiles]) {
    it(file.slice(SRC.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(REACHES_PAGE_MEDIA);
    });
  }
});

describe('the patterns catch each route back', () => {
  it.each([
    ["emulateReducedMotion: async ({ page }, value) => { await page.emulateMedia({ reducedMotion: value }); }", EMULATES_PAGE_MEDIA],
    ["await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });", EMULATES_PAGE_MEDIA],
    ['await page.emulateMedia({ colorScheme, contrast });', EMULATES_PAGE_MEDIA],
    ["await page.emulateMedia({ contrast: 'more' });", EMULATES_PAGE_MEDIA],
    ["await page.emulateMedia({ forcedColors: 'active' });", EMULATES_PAGE_MEDIA],
    ['await page.emulateMedia(media);', EMULATES_PAGE_MEDIA],
    ['await page.emulateMedia({ ...preferences });', EMULATES_PAGE_MEDIA],
    ["await emulateReducedMotion('reduce');", REACHES_PAGE_MEDIA],
    ["await emulateColorPreferences('dark', null);", REACHES_PAGE_MEDIA],
    ["import { emulateColorPreferences } from './test-viewport.js';", REACHES_PAGE_MEDIA],
    ["import { emulateReducedMotion } from './test-viewport.js';", REACHES_PAGE_MEDIA],
    ["runBrowserCommand('emulateColorPreferences', ['dark', null])", REACHES_PAGE_MEDIA],
    ["runBrowserCommand('emulateForcedColors', ['active'])", REACHES_PAGE_MEDIA],
    ['await commands.triggerCommand("emulateReducedMotion", [null]);', REACHES_PAGE_MEDIA],
    ['await commands.triggerCommand("emulateColorPreferences", [null, null]);', REACHES_PAGE_MEDIA],
  ])('%s', (source, pattern) => expect(source).toMatch(pattern));

  it.each([
    ['rather than calling `emulateMedia` on the page, which', EMULATES_PAGE_MEDIA],
    ['page.emulateMediaFeatures is not a thing', EMULATES_PAGE_MEDIA],
    ['rather than calling `emulateReducedMotion`, which', REACHES_PAGE_MEDIA],
    ['rather than calling `emulateColorPreferences`, which', REACHES_PAGE_MEDIA],
  ])('leaves alone: %s', (source, pattern) => expect(source).not.toMatch(pattern));
});

/** Any mention of a page-wide command, a call or not: pattern pages hold their own state through props. */
const MENTIONS_PAGE_MEDIA = /emulate(ReducedMotion|ColorPreferences|ForcedColors)/;

describe('the mention pattern catches a pattern page naming a command', () => {
  it.each(['rather than calling `emulateColorPreferences`', "await emulateForcedColors('active');", 'emulateReducedMotion'])(
    '%s',
    (source) => expect(source).toMatch(MENTIONS_PAGE_MEDIA),
  );
  it('leaves alone a page that names none', () => expect('Reduced motion is held through props.').not.toMatch(MENTIONS_PAGE_MEDIA));
});

describe('pattern pages never mention a page-wide media emulation command', () => {
  it('finds the pattern files', () => expect(patternFiles.length).toBeGreaterThan(0));
  for (const file of patternFiles) {
    it(file.slice(PATTERNS.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(MENTIONS_PAGE_MEDIA);
    });
  }
});
