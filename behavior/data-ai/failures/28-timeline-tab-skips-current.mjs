import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('28', 'Tab enters a Timeline on an older event’s link, not on the current event', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h(C.Timeline, { label: 'Maya', items: [1, 2, 3].map((i) => ({ id: `e${i}`, title: `Event ${i}`, date: `Dec ${i}`, status: i === 3 ? 'current' : 'complete', description: h('a', { href: '#x' }, `Notes ${i}`) })) }));
    await p.locator('#before').focus();
    await p.keyboard.press('Tab');
    const now = await focused(p);
    return now.includes('Event 3') ? null : `Tab lands on ${now}`;
});
