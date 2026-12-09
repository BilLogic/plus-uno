// @vitest-environment node
/**
 * Emulating a media preference through the runner changes the whole browser
 * page, and Vitest runs story files side by side on that page. A file that
 * flips one makes an unrelated file read the wrong preference while it runs:
 * the Spinner "Reduced Motion" story saw `none` at rest, and Progress
 * indicator's "Timed" story drew its bars full.
 *
 * So no story file sets the reduced-motion preference for the page. A story
 * proves reduced motion inside its own document: CSS motion through the
 * stylesheet's own `prefers-reduced-motion` rules (`reduceMotionRules` in
 * `storybook-docs/lib/reduced-motion.js`), motion read in script through the
 * `withReducedMotion` decorator. Pattern pages also leave the color
 * preferences alone; they hold their own state through props.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../src');
const PATTERNS = resolve(SRC, 'storybook-docs/patterns');

const listed = (root, match) =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && match.test(f.name))
    .map((f) => resolve(f.parentPath, f.name));

const storyFiles = listed(SRC, /\.stories\.(jsx?|tsx?)$|\.mdx$/);
const patternFiles = listed(PATTERNS, /\.(jsx?|mdx)$/);

/** A call or an import of the page-wide command; a comment naming it is not a use. */
const SETS_REDUCED_MOTION = /\bemulateReducedMotion\s*\(|import\s*{[^}]*\bemulateReducedMotion\b/;

describe('no story file sets the page-wide reduced-motion preference', () => {
  it('finds the story files', () => expect(storyFiles.length).toBeGreaterThan(0));
  for (const file of storyFiles) {
    it(file.slice(SRC.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(SETS_REDUCED_MOTION);
    });
  }
});

describe('pattern pages never emulate a page-wide media preference', () => {
  it('finds the pattern files', () => expect(patternFiles.length).toBeGreaterThan(0));
  for (const file of patternFiles) {
    it(file.slice(PATTERNS.length + 1), () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(/emulate(ReducedMotion|ColorPreferences)/);
    });
  }
});
