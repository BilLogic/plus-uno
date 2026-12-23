/* Every chart with no data: mounts, takes a key, is rendered again by its page. */
import { open, focused } from '../lib.mjs';
const { scene, close } = await open();
const first = await scene(({ h }) => () => h('p', null, 'x'));
const names = await first.evaluate(() => Object.keys(window.H.D).filter((n) => /^[A-Z]/.test(n) && !/^CHART_|_SIZES$/.test(n)));
const queue = [...names];
const rows = [];
await Promise.all(Array.from({ length: 4 }, async () => {
    for (let n = queue.shift(); n; n = queue.shift()) {
        const p = await scene(`({ h, D, useState }) => () => { const [k, set] = useState(0); window.scene.again = () => set((x) => x + 1); return h('div', { 'data-k': k }, h(D['${n}'], { data: [], categories: [], series: [], segments: [], barData: [], lineData: [], dates: [], xCategories: [], yCategories: [] })); }`);
        const errors = [];
        let step = 'mount';
        p.on('pageerror', (e) => errors.push(`${step}: ${e.message.slice(0, 90)}`));
        await p.waitForTimeout(900);
        step = 'arrow key';
        await p.locator('#before').focus();
        await p.keyboard.press('Tab');
        const stop = await focused(p);
        await p.keyboard.press('ArrowRight');
        await p.waitForTimeout(200);
        step = 're-render';
        await p.evaluate(() => window.scene.again?.());
        await p.waitForTimeout(600);
        const gone = !(await p.locator('[data-k]').count());
        rows.push([n, stop.slice(0, 30), gone ? 'PAGE GONE' : '', [...new Set(errors)].join(' | ')]);
        await p.close();
    }
}));
rows.sort().forEach((r) => console.log(r.filter(Boolean).join('  ·  ')));
await close();
