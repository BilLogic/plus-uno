import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const shut = (find) => async (t) => { const b = find(t); const at = await b.boundingBox(); await t.page.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await t.wait(250); same(await b.getAttribute('aria-expanded'), 'false', 'aria-expanded after a press'); };

await failure('12. A menu in a disabled fieldset opens on a press (ui-sdk)', [
    ['ui-sdk’s own Menu, nothing of ours on it', 'bench:case=fieldset', shut((t) => t.button('Bare'))],
    ['Avatar group’s +n', 'bench:case=fieldset', shut((t) => t.page.getByRole('button', { name: /more people/ }))],
    ['Tag group’s +n', 'bench:part=tags&in=fieldset', shut((t) => t.page.getByRole('button', { name: /more tags/ }))],
]);
