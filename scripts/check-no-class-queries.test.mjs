import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { queriesIn, run } from './check-no-class-queries.mjs';

test('reads the class out of each kind of query', () => {
    const text = [
        "host.querySelector('.plus-a');",
        'host?.querySelectorAll(`[data-id="${f(id)}"] .plus-b`);',
        "node.closest?.('.plus-c');",
        'node.matches(\n  ".plus-d, .plus-e",\n);',
        "host.querySelector('[data-own-mark] button');",
        "const style = 'div .plus-f';",
    ].join('\n');
    assert.deepEqual(queriesIn(text).map((q) => q.cls), ['plus-a', 'plus-b', 'plus-c', 'plus-d', 'plus-e']);
});

const scratch = (source) => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'class-queries-'));
    fs.writeFileSync(path.join(repoRoot, 'Screen.jsx'), source);
    return { repoRoot, files: ['Screen.jsx'] };
};
const entry = (count) => ({ at: 'Screen.jsx', class: 'plus-a', count });
const one = "x.querySelector('.plus-a');\n";

test('a listed query passes; a new or extra one fails on its line', () => {
    assert.deepEqual(run({ ...scratch(one), known: [entry(1)] }), []);
    assert.equal(run({ ...scratch(one), known: [] })[0].line, 1);
    assert.match(run({ ...scratch(one + one), known: [entry(1)] })[0].message, /2 here, 1 listed/);
});

test('an entry for a query that is gone fails', () => {
    assert.match(run({ ...scratch(''), known: [entry(1)] })[0].message, /stale entry/);
});
