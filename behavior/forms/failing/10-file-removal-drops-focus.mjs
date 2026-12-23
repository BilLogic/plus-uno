import { focus, log, need, ok, wait } from '../lib.mjs';

export const title = 'Removing a file by key leaves focus somewhere useful';
export default async (open) => {
    const page = await open('case=files');
    await page.getByRole('button', { name: 'Remove a1.pdf' }).focus();
    await page.keyboard.press('Enter');
    await wait(page, 400);
    need((await log(page)).length === 1, 'one file was removed');
    ok(await focus(page) !== 'BODY', 'after the file goes, nothing on the page has focus');
};
