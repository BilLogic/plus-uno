import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('01', 'Closing an Accordion section throws away what was typed in it', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h(C.Accordion, { items: [{ value: 'note', header: 'Notes', body: h(C.TextField, { label: 'Anything else?' }) }] }));
    const header = p.getByRole('button', { name: 'Notes' });
    await header.click();
    await p.getByLabel('Anything else?').fill('Maya asked for more practice');
    await header.click();
    await p.waitForTimeout(700);
    await header.click();
    const value = await p.getByLabel('Anything else?').inputValue();
    return value === 'Maya asked for more practice' ? null : `after closing and opening, the field holds "${value}"`;
});
