import { failure } from '../lib.mjs';

await failure('33', 'An empty Network graph takes the page down when its page renders again', async ({ scene }) => {
    const p = await scene(({ h, D, useState }) => () => { const [n, set] = useState(0); window.scene.again = () => set((x) => x + 1); return h('div', null, h('p', { id: 'rest' }, `Rest of the page ${n}`), h(D.NetworkGraph, { data: [] })); });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.waitForTimeout(1200);
    await p.evaluate(() => window.scene.again());
    await p.waitForTimeout(600);
    return (await p.locator('#rest').count()) ? null : `everything the page showed is gone: ${errors[0]}`;
});
