import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('15', 'Focus is lost when the Carousel moves off the slide it is in', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h('div', { style: { width: 600 } }, h(C.Carousel, { 'aria-label': 'News', autoplay: false, slides: [1, 2, 3].map((i) => ({ title: `Slide ${i}`, media: h('button', null, `Read ${i}`) })) })));
    await p.getByRole('button', { name: 'Read 1' }).focus();
    await actOn(p, 'carousel', 'News', 'setPage', 2);
    await p.waitForTimeout(1000);
    const now = await focused(p);
    return now.startsWith('nothing') ? 'focus is on nothing' : null;
});
