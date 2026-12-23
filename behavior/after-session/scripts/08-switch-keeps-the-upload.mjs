// "I did not record this session" on, then off, brings the uploaded files back.
import { check, REFLECTION } from './lib.mjs';

await check({
    'on and off by mistake': async ({ page, story, wait }) => {
        await story(`${REFLECTION}session-information-uploaded`);
        const files = () => page.getByRole('group', { name: 'Files in this folder' }).getByRole('button').count();
        const before = await files();
        await page.getByRole('switch').click();
        await wait(300);
        await page.getByRole('switch').click();
        await wait(300);
        const now = await files();
        return { holds: now === before, saw: `${before} files, then ${now}` };
    },
});
