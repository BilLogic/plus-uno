import { button, expect, row } from '../scripts/lib.mjs';

export const title = 'Buttons on one screen share a name';

const shared = (page) => page.evaluate(() => {
    const counts = {};
    window.agent.snapshot().filter((c) => c.component === 'button' && c.row).forEach((c) => { counts[c.label] = (counts[c.label] ?? 0) + 1; });
    return Object.entries(counts).filter(([, n]) => n > 1).map(([name, n]) => `"${name}" ×${n}`);
});

export const checks = {
    'To do rows on Home': async (open) => {
        const page = await open('home');
        const names = await shared(page);
        expect(!names.length, names.join(', '));
    },
    'school names in the Schedule list': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'semester' } } });
        const names = await shared(page);
        expect(!names.length, names.join(', '));
    },
    'an open fill-in in the list and the Calendar': async (open) => {
        const page = await open('sessions', { probe: { props: { defaultFormat: 'calendar', week: '2026-11-23', view: 'all' } } });
        const names = await shared(page);
        expect(!names.length, names.join(', '));
    },
};
