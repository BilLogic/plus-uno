// @vitest-environment node
/**
 * Emulating a media preference through the runner changes the whole browser
 * page, and Vitest runs story files side by side on that page. A file that
 * flips one makes an unrelated file read the wrong preference while it runs:
 * the Spinner "Reduced Motion" story saw `none` at rest, and Progress
 * indicator's "Timed" story drew its bars full.
 *
 * So nothing sets the reduced-motion preference for the page: no runner
 * command passes `reducedMotion` to `emulateMedia`, and no story file or
 * story helper reaches such a command by any route. A story proves reduced
 * motion inside its own document (`storybook-docs/lib/reduced-motion.js`).
 * Pattern pages also leave the color preferences alone; they hold their own
 * state through props.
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

/** A runner command that hands the reduced-motion feature to Playwright's page-wide media emulation. */
const EMULATES_REDUCED_MOTION = /emulateMedia\s*\(\s*\{[^}]*\breducedMotion\b/;

/**
 * Any route to the removed command: a call or import of the helper, or the
 * command's name handed to `runBrowserCommand` or `triggerCommand`. A comment
 * naming the helper in backticks is not a use.
 */
const REACHES_REDUCED_MOTION =
  /\bemulateReducedMotion\s*\(|import\s*{[^}]*\bemulateReducedMotion\b|(runBrowserCommand|triggerCommand)\s*\(\s*['"`]emulateReducedMotion['"`]/;

describe('no runner command emulates reduced motion for the page', () => {
  it('finds the config files', () => expect(configFiles.length).toBeGreaterThan(0));
  for (const file of configFiles) {
    it(file.slice(REPO.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(EMULATES_REDUCED_MOTION);
    });
  }
});

describe('no story file or story helper reaches a reduced-motion runner command', () => {
  it('finds the story files and helpers', () => {
    expect(storyFiles.length).toBeGreaterThan(0);
    expect(helperFiles.length).toBeGreaterThan(0);
  });
  for (const file of [...storyFiles, ...helperFiles]) {
    it(file.slice(SRC.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(REACHES_REDUCED_MOTION);
    });
  }
});

describe('the patterns catch each route back', () => {
  it.each([
    ["emulateReducedMotion: async ({ page }, value) => { await page.emulateMedia({ reducedMotion: value }); }", EMULATES_REDUCED_MOTION],
    ["await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });", EMULATES_REDUCED_MOTION],
    ["await emulateReducedMotion('reduce');", REACHES_REDUCED_MOTION],
    ["import { emulateReducedMotion } from './test-viewport.js';", REACHES_REDUCED_MOTION],
    ["runBrowserCommand('emulateReducedMotion', ['reduce'])", REACHES_REDUCED_MOTION],
    ['await commands.triggerCommand("emulateReducedMotion", [null]);', REACHES_REDUCED_MOTION],
  ])('%s', (source, pattern) => expect(source).toMatch(pattern));

  it.each([
    ['await page.emulateMedia({ colorScheme, contrast });', EMULATES_REDUCED_MOTION],
    ['rather than calling `emulateReducedMotion`, which', REACHES_REDUCED_MOTION],
  ])('leaves alone: %s', (source, pattern) => expect(source).not.toMatch(pattern));
});

describe('pattern pages never emulate a page-wide media preference', () => {
  it('finds the pattern files', () => expect(patternFiles.length).toBeGreaterThan(0));
  for (const file of patternFiles) {
    it(file.slice(PATTERNS.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(/emulate(ReducedMotion|ColorPreferences)/);
    });
  }
});
