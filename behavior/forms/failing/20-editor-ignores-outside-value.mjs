import { focus, is, log, need, wait } from '../lib.mjs';

export const title = 'An editor with focus shows the value its page sets';
export default async (open) => {
    const page = await open('case=editorSave');
    await page.getByRole('textbox').click();
    await page.keyboard.type('Well done');
    await page.keyboard.press('Control+Enter');
    await wait(page, 300);
    need((await log(page)).length === 1, 'the note was sent once');
    await page.getByRole('button', { name: 'Send' }).focus();
    await wait(page, 200);
    is((await page.getByRole('textbox').innerText()).trim(), '', 'text left on screen after the page emptied the field');
};
