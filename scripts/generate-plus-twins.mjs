/**
 * Write the table of PLUS twins in `docs/engineering/ui-sdk.md` § Use ours
 * instead: for each ui-sdk component, the PLUS components built on it. The rows
 * come from imports (`scripts/lib/plus-twins.mjs`); the rest of the page is
 * written by hand.
 *
 * Usage:
 *   node scripts/generate-plus-twins.mjs
 *   node scripts/generate-plus-twins.mjs --check   (CI: fail if stale, write nothing)
 */

import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { isEntry } from './lib/findings.mjs';
import { plusTwins } from './lib/plus-twins.mjs';

export const PAGE = 'docs/engineering/ui-sdk.md';
const START = '<!-- plus-twins:start -->';
const END = '<!-- plus-twins:end -->';

const names = (list) => (list.length ? ` ${list.map((name) => `\`${name}\``).join(', ')} ` : ' ');

/** The page with the table between its markers rewritten from `rows`. */
export function renderPage(page, rows) {
  const [from, to] = [page.indexOf(START), page.indexOf(END)];
  if (from < 0 || to < from) throw new Error(`${PAGE} needs ${START} and ${END} around its table of PLUS twins`);
  const table = [
    '| ui-sdk component | Use ours | Also inside |',
    '|---|---|---|',
    ...rows.map(({ sdk, twins, inside }) => `| \`${sdk}\` |${names(twins)}|${names(inside)}|`),
  ].join('\n');
  return `${page.slice(0, from)}${START}\n${table}\n${page.slice(to)}`;
}

/** What to say of a page whose table no longer matches the imports: the rows that differ, and the command. */
export function staleMessage(page, fresh) {
  const [had, has] = [page.split('\n'), fresh.split('\n')];
  return [
    `✗ ${PAGE} § Use ours instead is stale: a component's ui-sdk imports changed. Run: npm run regenerate`,
    ...had.filter((line) => !has.includes(line)).map((line) => `  - ${line}`),
    ...has.filter((line) => !had.includes(line)).map((line) => `  + ${line}`),
  ].join('\n');
}

if (isEntry(import.meta.url)) {
  const file = path.join(REPO_ROOT, PAGE);
  const page = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const fresh = renderPage(page, plusTwins(REPO_ROOT));
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(file, fresh);
    console.log(`✓ wrote the table of PLUS twins in ${PAGE}`);
  } else if (fresh === page) {
    console.log(`✓ the table of PLUS twins in ${PAGE} matches the imports`);
  } else {
    console.error(staleMessage(page, fresh));
    process.exit(1);
  }
}
