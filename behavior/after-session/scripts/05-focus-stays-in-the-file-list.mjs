// Retry and Remove leave focus somewhere in the recording group.
import { check, focusOf, REFLECTION } from './lib.mjs';

const after = (id, name) => async ({ page, story, button, wait }) => {
    await story(`${REFLECTION}${id}`);
    await button(name).first().focus();
    await page.keyboard.press('Enter');
    await wait(700);
    const saw = await focusOf(page);
    return { holds: saw !== 'nothing', saw };
};

await check({
    'Retry a failed file': after('session-information-upload-failed', 'Retry'),
    'Remove a file': after('session-information-uploaded', /^Remove/),
});
