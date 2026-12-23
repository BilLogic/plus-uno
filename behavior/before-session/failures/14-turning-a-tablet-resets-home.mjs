import { expect, focus, wait } from '../scripts/lib.mjs';

export const title = 'Turning a tablet resets Home and loses focus';

const turned = async (open) => {
    const page = await open('home', { width: 1280, height: 820 });
    await page.getByRole('tab', { name: /^Done/ }).click();
    await wait(page, 200);
    await page.setViewportSize({ width: 820, height: 1180 });
    await wait(page, 500);
    return page;
};

export const checks = {
    'the chosen To do view stays': async (open) => {
        const page = await turned(open);
        const chosen = await page.getByRole('tab', { selected: true }).innerText();
        expect(/^Done/.test(chosen), `Done was chosen; now it is "${chosen.replace(/\s+/g, ' ')}"`);
    },
    'focus stays': async (open) => {
        const page = await turned(open);
        const now = await focus(page);
        expect(!/page body/.test(now), `focus was on Done; now it is on ${now}`);
    },
};
