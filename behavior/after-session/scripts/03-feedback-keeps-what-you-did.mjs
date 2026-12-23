// A reply, a draft or a rating is still there after the item folds or the period changes.
import { check, FEEDBACK } from './lib.mjs';

const SUPERVISOR = /Plan one step/;
const AI = /I.m bad at this/;
const press = async ({ button, wait }, name) => { await button(name).click(); await wait(600); };
const otherPeriodAndBack = async ({ page, button, wait }) => {
    for (const period of [/Oct 19/, /Nov 2/]) {
        await button(/^Period/).click();
        await page.getByRole('option', { name: period }).click();
        await wait(600);
    }
};
const sendReply = async (t) => {
    await t.story(`${FEEDBACK}current`);
    await press(t, SUPERVISOR);
    await t.button('Reply', { exact: true }).click();
    await t.page.getByRole('textbox').fill('I will try it on Thursday.');
    await t.button('Send reply').click();
    await t.wait(400);
};
const replies = ({ page }) => page.locator('main').getByText('I will try it on Thursday.').count();

await check({
    'a sent reply, after folding the item': async (t) => {
        await sendReply(t);
        await press(t, SUPERVISOR);
        await press(t, SUPERVISOR);
        const n = await replies(t);
        return { holds: n === 1, saw: `${n} replies` };
    },
    'a reply being written, after folding the item': async (t) => {
        await t.story(`${FEEDBACK}current`);
        await press(t, SUPERVISOR);
        await t.button('Reply', { exact: true }).click();
        await t.page.getByRole('textbox').fill('I will try it on Thursday.');
        await press(t, SUPERVISOR);
        await press(t, SUPERVISOR);
        const kept = await t.page.getByRole('textbox').evaluateAll((all) => all.map((el) => el.value).join());
        return { holds: kept.includes('Thursday'), saw: kept || 'no field, no text' };
    },
    'a rating comment being written, after opening another item': async (t) => {
        await t.story(`${FEEDBACK}current`);
        await press(t, AI);
        await t.button('Not helpful', { exact: true }).click();
        await t.wait(300);
        await t.page.getByRole('textbox').fill('Too long to say.');
        await press(t, SUPERVISOR);
        await press(t, AI);
        const kept = await t.page.getByRole('textbox').evaluateAll((all) => all.map((el) => el.value).join());
        return { holds: kept.includes('Too long'), saw: kept || 'no field, no text' };
    },
    'a rating, after looking at another period': async (t) => {
        await t.story(`${FEEDBACK}current`);
        await press(t, AI);
        await t.button('Helpful', { exact: true }).click();
        await t.wait(600);
        await otherPeriodAndBack(t);
        const tags = await t.page.getByText('Rated Helpful').count();
        await press(t, AI);
        const again = await t.button('Helpful', { exact: true }).count();
        return { holds: tags === 1 && again === 0, saw: `${tags} "Rated" tags, asks for a rating again: ${again > 0}` };
    },
});
