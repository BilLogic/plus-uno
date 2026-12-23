import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const refused = (ref, action, args = []) => async (t) => { await t.act({ ref, action, args }); await t.wait(100); same(await t.log(), [], 'what the agent did'); };

await failure('11. An agent can do in a disabled Fieldset what a person cannot', [
    ['remove a tag', 'bench:case=fieldset', refused('Music', 'remove')],
    ['go to another step of a Progress indicator', 'bench:case=fieldset', refused('Slides', 'select', [1])],
]);
