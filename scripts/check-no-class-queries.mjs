#!/usr/bin/env node
/**
 * check:no-class-queries — a screen reaches a PLUS component by ref or prop, not
 * by looking its class name up in the page.
 *
 * A class name is the component's own business: renaming one, or moving the
 * element that carries it, breaks the screen with nothing to say so. Agents also
 * copy what they find in screens, so each query is an example of the workaround.
 *
 * The queries that were here when the check landed are listed, per file and class,
 * with a count, in scripts/exceptions.json. A new one fails, and so does a listed
 * one that is gone, so the list only shrinks.
 *
 * It reads the selector written at the call (querySelector, querySelectorAll,
 * closest, matches). A selector built in a variable first is not seen.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { EXCEPTIONS, loadExceptions } from './lib/exceptions.mjs';
import { main } from './lib/findings.mjs';

export const SEARCH_ROOTS = ['design-system/src/flows', 'design-system/src/screens', 'design-system/src/pages'];
// Tests, stories and the layout expectations they share look at the drawn page; that is their job.
const SKIP = /\.(test|stories|play)\.|\/expect[A-Z]\w*\.js$/;
const QUERY = /\b(?:querySelector(?:All)?|closest|matches)(?:\?\.)?\(\s*(['"`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g;
const CLASS = /\.(plus-[\w-]+)/g;

/** Every PLUS class a file's queries name: `{ cls, line }`, one per class per query. */
export function queriesIn(text) {
    const found = [];
    for (const query of text.matchAll(QUERY)) {
        const line = text.slice(0, query.index).split('\n').length;
        for (const [, cls] of query[2].matchAll(CLASS)) found.push({ cls, line });
    }
    return found;
}

function sourcesOf(repoRoot) {
    const listed = execFileSync('git', ['ls-files', '-z', '--', ...SEARCH_ROOTS], { cwd: repoRoot, encoding: 'utf8' });
    return listed.split('\0').filter((file) => /\.(js|jsx|ts|tsx)$/.test(file) && !SKIP.test(file));
}

export const knownQueries = () => loadExceptions('check:no-class-queries', 'known');

export function run({ repoRoot = REPO_ROOT, files = sourcesOf(repoRoot), known = knownQueries() } = {}) {
    const seen = new Map(); // "file\0class" -> line numbers
    for (const file of files) {
        for (const { cls, line } of queriesIn(fs.readFileSync(path.join(repoRoot, file), 'utf8'))) {
            const key = `${file}\0${cls}`;
            seen.set(key, [...(seen.get(key) ?? []), line]);
        }
    }

    const found = [];
    const held = new Map(known.map((entry) => [`${entry.at}\0${entry.class}`, entry.count]));
    for (const [key, lines] of seen) {
        const [file, cls] = key.split('\0');
        const allowed = held.get(key) ?? 0;
        if (lines.length <= allowed) continue;
        const more = allowed ? ` (${lines.length} here, ${allowed} listed)` : '';
        found.push({ file, line: lines.at(-1), message: `queries a PLUS component by its class .${cls}${more}` });
    }
    for (const [key, count] of held) {
        const [file, cls] = key.split('\0');
        const now = seen.get(key)?.length ?? 0;
        if (now < count) {
            found.push({ file: EXCEPTIONS, message: `stale entry: ${file} .${cls} lists ${count}, found ${now}; lower the count or drop the entry` });
        }
    }
    return found;
}

export function summary() {
    const total = knownQueries().reduce((sum, entry) => sum + entry.count, 0);
    return `no new class queries of PLUS components in screens (${total} known ones listed)`;
}

const REMEDY =
    'Ask the component instead. Buttons and EmptyState take `ref`; Modal takes `primaryButton.ref` and `secondaryButton.ref`; ' +
    'table bulk actions take `bulkActions[].ref`; `sectionTitleIn(host)` finds a Section title; RadioGroup equal columns are ' +
    '`minOptionWidth`. If the component offers nothing for it, add the ref or prop to the component.';

main(import.meta.url, 'check:no-class-queries', { run, summary, remedy: REMEDY });
