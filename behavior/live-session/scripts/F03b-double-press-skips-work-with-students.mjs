import { check, expect, pressTwice } from './lib.mjs';

await check('A double press on Next in Get ready skips Work with students', { props: { initialStage: 'get-ready' } }, async (t) => {
    await pressTwice(t.page, t.button('Next: Work with students'));
    await t.wait(500);
    const title = await t.page.locator('h1').innerText();
    expect(title === 'Work with students', `The tutor is on “${title}”`);
});
