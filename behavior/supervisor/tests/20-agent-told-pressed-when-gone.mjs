import { expect, open, run, test } from '../lib.mjs';

/** An agent asks to press a marked button; it leaves the page before the person says yes. */
const pressGone = async (p, label, leave) => {
    const result = p.act([{ ref: label, action: 'press' }]);
    await p.settle(700);
    await leave();
    await p.settle(400);
    await p.btn('Allow').click();
    return Promise.race([result, p.settle(4000).then(() => ({ ok: 'no answer' }))]);
};
test('on Sessions: the call-off was decided while the question was up', async () => {
    const p = await open({ s: 'sessions' }, { person: true });
    await p.btn('Decide Amelia Blue').click();
    await p.settle();
    const { ok, steps } = await pressGone(p, 'Excuse, next', () => p.evaluate(() => window.__drop('amelia-blue')));
    expect(ok === false, `the agent was told ${steps?.[0]?.result}; ${await p.locator('.plus-flag').count()} call-offs were excused`);
});
test('ui-sdk alone: a marked button that left', async () => {
    const p = await open({ s: 'gone' }, { person: true });
    const { ok, steps } = await pressGone(p, 'Excuse', () => p.evaluate(() => window.__drop()));
    expect(ok === false, `the agent was told ${steps?.[0]?.result}; the button ran ${(await p.log('excuse')).length} times`);
});
await run();
