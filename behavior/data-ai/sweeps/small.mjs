/* The small AI parts, Tree's failed load and two chats on a page. */
import { sweep, focused, logOf, snapshot } from '../lib.mjs';
const W = (p, n = 500) => p.waitForTimeout(n);
await sweep({
    'tree failed load, then again': async (s) => {
        const p = await s(({ h, C, log, useState }) => { let n = 0; return () => { const [kids, setKids] = useState([]); return h(C.Tree, { label: 'T', items: [{ value: 'a', label: 'Algebra', children: kids }], loadChildren: async () => { n += 1; log('load', n); if (n === 1) throw new Error('offline'); setKids([{ value: 's', label: 'Slope' }]); } }); }; });
        await p.locator('#before').focus(); await p.keyboard.press('Tab'); await p.keyboard.press('ArrowRight'); await W(p, 900);
        const first = await p.locator('[role=tree]').innerText();
        const retry = p.getByText(/try again|retry/i).first(); if (await retry.count()) await retry.click(); await W(p, 900);
        return [first, await p.locator('[role=tree]').innerText(), await logOf(p)];
    },
    'suggestion and starters, double press': async (s) => {
        const p = await s(({ h, C, log }) => () => h('div', null, h(C.Suggestion, { label: 'Fractions', onAccept: () => log('accept'), onClick: () => log('click') }), h(C.PromptStarters, { label: 'S', starters: [{ id: 'a', label: 'Summarize', text: 'x' }], onSelect: () => log('starter') })));
        const names = await p.getByRole('button').allTextContents();
        await p.getByRole('button', { name: /Fractions/ }).first().dblclick(); await p.getByRole('button', { name: /Summarize/ }).dblclick(); await W(p);
        return [names, await logOf(p)];
    },
    'evidence, 500 lines and mashing': async (s) => {
        const p = await s(({ h, C }) => () => h(C.EvidenceBlock, { lines: [{ text: 'Hi' }], before: Array.from({ length: 500 }, (_, i) => ({ text: `Line ${i}` })), after: [{ text: 'z' }] }));
        const b = p.locator('button[aria-expanded]').first(); const o = [await p.locator('button').allTextContents()];
        await b.focus(); for (let i = 0; i < 9; i += 1) await p.keyboard.press('Enter'); await W(p, 900);
        return [o, await b.getAttribute('aria-expanded'), await focused(p), await p.getByText('Line 250').isVisible()];
    },
    'question, mashing its trail': async (s) => {
        const p = await s(({ h, C }) => () => h(C.AiQuestionBlock, { name: 'Maya', status: 'ready', question: 'What helped?', sources: [{ key: 'a', label: 'Notes', finding: 'x' }] }));
        const b = p.locator('button[aria-expanded]').first(); if (!await b.count()) return 'no trail button';
        await b.focus(); for (let i = 0; i < 9; i += 1) await p.keyboard.press('Enter'); await W(p, 900);
        return [await b.getAttribute('aria-expanded'), await focused(p)];
    },
    'two chats': async (s) => {
        const p = await s(({ h, C }) => () => h('div', null, h(C.AiChat, { title: 'One', storageKey: 'one', defaultOpen: true, launcher: false, respond: async () => 'a' }), h(C.AiChat, { title: 'Two', storageKey: 'two', respond: async () => 'b' })));
        const ids = await p.evaluate(() => { const x = [...document.querySelectorAll('[id]')].map((e) => e.id); return x.filter((v, i) => x.indexOf(v) !== i); });
        await p.locator('textarea').first().fill('for one'); await p.keyboard.press('Enter'); await W(p, 900);
        return [ids, await p.evaluate(() => Object.keys(sessionStorage).map((k) => `${k}=${sessionStorage[k].slice(0, 60)}`)), (await snapshot(p)).map((c) => `${c.component}:${c.label}`)];
    },
})();
