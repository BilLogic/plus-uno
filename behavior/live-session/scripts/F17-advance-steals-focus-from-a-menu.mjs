import { check, expect } from './lib.mjs';

await check('Moving on from Get ready takes focus out of an open menu and leaves the menu there', { props: { initialStage: 'get-ready' } }, async (t) => {
    for (const box of await t.page.getByRole('checkbox').all()) await box.click();
    await t.page.getByRole('button', { name: /^Switch session/ }).focus();
    await t.page.keyboard.press('Enter');
    await t.wait(1000);
    const isOpen = await t.page.getByRole('menuitem').count() > 0;
    expect(!isOpen || (await t.focused()).startsWith('menuitem'), `The menu is open and the arrow keys do nothing in it. Focus is on ${await t.focused()}`);
});
