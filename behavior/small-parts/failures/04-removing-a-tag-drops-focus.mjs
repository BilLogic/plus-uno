import { failure } from '../lib/failure.mjs';
import { ok } from '../lib/harness.mjs';

const remove = (name) => async (t) => { await t.button(name).focus(); await t.key('Enter'); await t.wait(300); ok(await t.focus() !== 'body', 'focus is on nothing'); };

await failure('4. Removing a tag by keyboard drops focus to nothing', [
    ['focus goes to a neighbor after a tag in the middle goes', 'bench:part=removable', remove('Remove Biology')],
    ['focus goes to a neighbor after the last tag goes', 'bench:part=removable', remove('Remove Drama')],
]);
