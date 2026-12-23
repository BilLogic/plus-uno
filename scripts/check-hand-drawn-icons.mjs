#!/usr/bin/env node
/**
 * `npm run check:hand-drawn-icons`: every icon is drawn by `Icon`.
 *
 * An `<i className="fa-solid fa-robot">` written by hand skips what `Icon` settles
 * for every icon: regular where Free has it, hidden from a screen reader or named,
 * and one place to change how icons are drawn.
 *
 * WHAT IT READS. Every tracked `.js`, `.jsx` and `.mdx` file under
 * `design-system/src`, tests and generated files aside.
 *
 * WHAT IT COUNTS. A `class` or `className` on any element that holds a Font Awesome
 * family (`fa-solid`, `fa-regular`, `fa-brands`, `fas`, `far`, `fab`) or calls
 * `iconClass(...)`. A family inside an icon name (`<Icon name="fa-brands fa-slack">`,
 * `icon="fa-brands fa-slack"`) is how a brand mark is asked for, and does not count.
 *
 * WHAT IT CANNOT SEE: a class that reaches the attribute through a variable or a
 * helper of another name. It reads what is written in the attribute, no further.
 *
 * WHAT IT SKIPS: comments, inline code in backticks in `.mdx`, and an element whose
 * previous line carries `hand-drawn-icon: <reason>`. `Icon` itself is the one
 * file that writes the classes.
 */
import { REPO_ROOT } from './lib/corpus.mjs';
import { main } from './lib/findings.mjs';
import { trackedSources } from './lib/tracked-sources.mjs';

export const SEARCH_ROOTS = ['design-system/src'];
export const SEARCHED = /(?<!\.test|\.generated)\.(jsx?|mdx)$/;
/** A corpus smaller than this means the glob broke, not that the code is clean. */
export const MIN_FILES = 1000;

const ICON = 'design-system/src/components/images-and-icons/Icon/Icon.jsx';
const EXEMPT = /hand-drawn-icon:\s*\S/;
/** A class attribute and its whole value: a quoted string, or a brace up to the brace that closes it. */
const CLASS_ATTR = /\bclass(?:Name)?=(?:"[^"]*"|'[^']*'|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})/g;
const FAMILY = /(?<![\w-])(?:fa-(?:solid|regular|brands)|fa[srb])(?![\w-])|\biconClass\(/;

/** A string, kept, or a comment, blanked. Strings come first, so the `/*` in `accept="image/*"` opens no comment. */
const STRING_OR_COMMENT = /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`)|\/\*[\s\S]*?\*\/|^[^\S\n]*\/\/.*$/gm;

/** The text with comments, and inline code in MDX, blanked. Lengths and line breaks stay, so positions hold. */
function codeOnly(text, mdx) {
  const blank = (match) => match.replace(/[^\n]/g, ' ');
  const code = text.replace(STRING_OR_COMMENT, (match, string) => (string ? match : blank(match)));
  return mdx ? code.replace(/`[^`\n]*`/g, blank) : code;
}

/** The 1-based lines of the hand-drawn icons in one file's text. */
export function scan(text, { mdx = false } = {}) {
  const lines = text.split('\n');
  const code = codeOnly(text, mdx);
  return [...code.matchAll(CLASS_ATTR)]
    .filter(([attr]) => FAMILY.test(attr))
    .map(({ index }) => {
      // The element opens on its own line, which can be above the attribute's.
      const lineAt = (at) => code.slice(0, at).split('\n').length;
      return { line: lineAt(index), opens: lineAt(code.lastIndexOf('<', index)) };
    })
    .filter(({ opens }) => !EXEMPT.test(lines[opens - 2] ?? ''))
    .map(({ line }) => line);
}

const sourcesOf = (repoRoot) => trackedSources(repoRoot, SEARCH_ROOTS, SEARCHED);

export const REMEDY =
  '  -> draw it with `Icon` (`<Icon name="robot" />`), or pass the name to the part that takes one.\n' +
  '     Where no component can render, put `hand-drawn-icon: <reason>` in a comment on the line above.';

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, sources, minFiles = MIN_FILES } = {}) {
  const files = sources ?? sourcesOf(repoRoot);
  const findings = files.length < minFiles
    ? [{ message: `${files.length} files searched, fewer than the ${minFiles} this was measured over.` }]
    : [];
  for (const { path: file, text } of files) {
    if (file === ICON) continue;
    for (const line of scan(text, { mdx: file.endsWith('.mdx') })) {
      findings.push({ file, line, message: 'Font Awesome classes written by hand: use Icon' });
    }
  }
  return findings;
}

export function summary({ repoRoot = REPO_ROOT, sources } = {}) {
  return `${(sources ?? sourcesOf(repoRoot)).length} files swept, every icon is drawn by Icon.`;
}

main(import.meta.url, 'check:hand-drawn-icons', { run, summary, remedy: REMEDY });
