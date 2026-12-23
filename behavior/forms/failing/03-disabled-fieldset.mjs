import { agent, field, is, log, popups, wait } from '../lib.mjs';

export const title = 'A disabled Fieldset disables every field in it, for people and for agents';
// The field's own box, at its arrow: the input inside is natively disabled and takes no press.
const press = async (page) => { const b = await field(page).boundingBox(); await page.mouse.click(b.x + b.width + 12, b.y + b.height / 2); };
export default async (open) => {
    const seen = [];
    const tree = await open('c=TreeSelect&wrap=disabled');
    await press(tree);
    await wait(tree, 400);
    if (await tree.getByRole('treeitem').count()) { await tree.getByRole('treeitem').last().click({ force: true }); await wait(tree, 300); }
    if ((await log(tree)).length) seen.push(`TreeSelect changed to ${JSON.stringify((await log(tree))[0][1])}`);
    for (const c of ['Select', 'TimePicker', 'Cascader', 'TagInput']) {
        const page = await open(`c=${c}&wrap=disabled`);
        await press(page);
        await wait(page, 400);
        if ((await popups(page)).length) seen.push(`${c} opened`);
    }
    const text = await open('c=RichTextEditor&wrap=disabled');
    await text.getByRole('textbox').click({ force: true });
    await text.keyboard.type('typed ');
    if ((await log(text)).length) seen.push('RichTextEditor took typing');
    const byAgent = await open('c=InlineEditableTextfield&wrap=disabled');
    if ((await agent(byAgent, { ref: 'First', action: 'edit' })).ok) seen.push('an agent opened InlineEditableTextfield');
    is(seen, [], 'what a disabled Fieldset let through');
};
