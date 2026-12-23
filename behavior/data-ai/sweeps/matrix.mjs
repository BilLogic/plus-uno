/* Every interactive component, two copies at once, inside each container, at desktop, 375 with touch and 200% zoom. */
import { open } from '../lib.mjs';
const PARTS = {
    Accordion: "{ items: [{ value: 'a', header: 'One', body: h('button', null, 'In') }, { value: 'b', header: 'Two', body: 'x' }] }",
    Carousel: "{ 'aria-label': n, autoplay: false, slides: [1, 2, 3].map((i) => ({ title: 'T' + i, media: 'M' + i })) }",
    CodeBlock: "{ label: n, text: 'const word = 1; '.repeat(40) }",
    DynamicTable: "{ label: n, isSelectable: true, rowsPerPage: 2, head: { cells: [{ key: 'n', content: 'Name', isSortable: true, isResizable: true }, { key: 'm', content: 'Minutes' }] }, rows: [1, 2, 3].map((i) => ({ key: i, cells: [{ content: 'Student ' + i }, { content: '5' }] })) }",
    SortableList: "{ label: n, onRemove: () => {}, items: ['A', 'B', 'C'].map((x) => ({ id: x, label: x })) }",
    StaticTable: "{ 'aria-label': n, headers: ['Name', 'Minutes'], rows: [['Ava', '5'], ['Ben', '6']] }",
    Timeline: "{ label: n, items: [1, 2].map((i) => ({ id: 'e' + i, title: 'Event ' + i, date: 'Dec ' + i })) }",
    Tree: "{ label: n, items: [{ value: 'a', label: 'Algebra', children: [{ value: 's', label: 'Slope' }] }, { value: 'b', label: 'Biology' }] }",
    TreeTable: "{ label: n, head: { cells: [{ key: 'n', content: 'Name' }] }, items: [{ id: 'a', cells: [{ content: 'Lincoln' }], children: [{ id: 'c', cells: [{ content: 'Room 1' }] }] }] }",
    Waterfall: "{ label: n, items: [{ value: 'a', label: 'Plan', start: 0, duration: 5, children: [{ value: 'c', label: 'Read', start: 0, duration: 2 }] }] }",
    AiMessage: "{ text: 'Answer', onFeedback: () => {}, sources: [{ title: 'Notes', href: '#n' }] }",
    AiNoteCleanup: "{ label: n, defaultValue: 'A note', onTidy: () => {} }",
    AiQuestionBlock: "{ name: n, status: 'ready', question: 'What helped?', sources: [{ key: 'a', label: 'Notes', finding: 'x' }] }",
    EvidenceBlock: "{ lines: [{ text: 'Hi' }], before: [{ text: 'b' }], recording: { href: '#r', start: 4 } }",
    FeedbackRating: "{ label: n }",
    PromptInput: "{ label: n, onAddFiles: () => {}, skills: [{ value: 'a', label: 'Plan' }], defaultValue: 'words' }",
    PromptStarters: "{ label: n, starters: [{ id: 'a', label: 'Summarize', text: 'x' }, { id: 'b', label: 'Plan', text: 'y' }] }",
    Suggestion: "{ label: 'Fractions ' + n }",
    BarChart: "{ categories: ['a', 'b'], series: [{ name: 'Hours', data: [1, 2] }] }",
    LineChart: "{ categories: ['a', 'b'], data: [{ name: 'Hours', data: [1, 2] }] }",
    DonutChart: "{ segments: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }], value: '3', label: 'Hours' }",
};
const WRAPS = {
    page: 'two',
    modal: "h(C.Modal, { open, onOpenChange: setOpen, title: 'Outer' }, two)",
    panel: "h('div', { style: { height: 700 } }, h(C.Frame, { panelLabel: 'Side', panelOpen: open, onPanelOpenChange: setOpen, panel: h(C.Panel, { title: 'Side' }, two) }, h('p', null, 'Page')))",
    popup: "h(C.Popup, { label: 'Outer', defaultOpen: true, trigger: h(C.Button, { text: 'Outer' }) }, two)",
    accordionInModal: "h(C.Modal, { open, onOpenChange: setOpen, title: 'Outer' }, h(C.Accordion, { defaultValue: 'x', items: [{ value: 'x', header: 'Section', body: two }] }))",
    cell: "h(C.StaticTable, { headers: ['Cell'], rows: [[two]] })",
    scroller: "h('div', { style: { height: 220, overflow: 'auto' } }, two)",
    disabled: "h('fieldset', { disabled: true }, two)",
    phone: 'two',
    zoom: 'two',
};
const CONTEXT = { phone: { viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, zoom: { viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 } };
const jobs = Object.keys(PARTS).flatMap((part) => Object.keys(WRAPS).map((wrap) => [part, wrap])).filter(([a, b]) => !process.argv[2] || `${a}/${b}`.includes(process.argv[2]));
const kit = await open();
const total = jobs.length;
const notes = [];
await Promise.all(Array.from({ length: 5 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [part, wrap] = job;
        const say = (what) => notes.push(`${part}/${wrap}: ${what}`);
        const p = await kit.scene(`({ h, C, D, log, useState }) => () => { const [open, setOpen] = useState(true); const P = C['${part}'] ?? D['${part}']; const one = (n) => h(P, ${PARTS[part]}); const two = h('div', null, h('div', { id: 'first' }, one('First')), h('div', { id: 'second' }, one('Second'))); return ${WRAPS[wrap]}; }`, { context: CONTEXT[wrap] });
        try {
            await p.waitForTimeout(wrap === 'page' || /Chart/.test(part) ? 900 : 600);
            const r = await p.evaluate(() => {
                const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
                return { shown: Boolean(document.querySelector('#first')?.getBoundingClientRect().width), dup: ids.filter((x, i) => ids.indexOf(x) !== i), wide: document.documentElement.scrollWidth - innerWidth, nameless: window.agent.snapshot().filter((c) => c.actions.length && !c.label && !c.trigger).map((c) => c.component) };
            });
            if (!r.shown) { say('NOT SHOWN'); continue; }
            if (r.dup.length) say(`repeated ids ${r.dup.slice(0, 3)}`);
            if (r.wide > 1) say(`page ${r.wide}px too wide`);
            // Through every stop by Tab: each is named and ringed, and none holds on to focus.
            const layered = ['modal', 'accordionInModal', 'popup'].includes(wrap);
            if (!layered) await p.locator('#before').focus();
            const seen = []; let out = false;
            for (let i = 0; i < 60 && !out; i += 1) {
                await p.keyboard.press('Tab');
                const f = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return { body: true }; const s = getComputedStyle(a); const ring = (el) => { const c = getComputedStyle(el); return c.outlineStyle !== 'none' || c.boxShadow !== 'none'; }; a.dataset.n ??= String(document.querySelectorAll('[data-n]').length + 1); return { n: a.dataset.n, id: a.id, inside: Boolean(a.closest('#first, #second')), name: a.getAttribute('aria-label') || a.getAttribute('aria-labelledby') || a.labels?.length || a.textContent.trim(), ring: ring(a) || (a.parentElement && ring(a.closest('.plus-field') ?? a.parentElement)) || Boolean(document.querySelector('.highcharts-focus-border')), tag: `${a.tagName}.${(a.className?.baseVal ?? a.className ?? '').toString().slice(0, 40)}` }; });
                if (f.body || f.id === 'after' || (layered && seen.some((x) => x.n === f.n))) { out = true; break; }
                if (seen.at(-1)?.n === f.n) { say(`Tab stays on ${f.tag}`); break; }
                if (f.inside && !f.name) say(`stop with no name: ${f.tag}`);
                if (f.inside && !f.ring) say(`stop with no ring: ${f.tag}`);
                seen.push(f);
            }
            if (!out) say(`Tab never came out after ${seen.length} stops`);
            if (wrap === 'disabled' && seen.some((x) => x.inside)) say(`${seen.filter((x) => x.inside).length} stops still take focus: ${seen.filter((x) => x.inside)[0].tag}`);
            if (['modal', 'accordionInModal'].includes(wrap)) {
                await p.keyboard.press('Escape'); await p.waitForTimeout(500);
                if (await p.getByRole('dialog').count()) say('one Escape did not close the Modal');
            }
            p.noise.forEach((n) => say(n.slice(0, 160)));
        } catch (e) { say(`THREW ${e.message.slice(0, 200)}`); } finally { await p.context().close(); }
    }
}));
await kit.close();
console.log(`${total} scenes, ${new Set(notes.map((n) => n.split(':')[0])).size} with a note`);
const group = {};
notes.forEach((n) => { const [where, ...what] = n.split(': '); (group[what.join(': ')] ??= new Set()).add(where); });
Object.entries(group).sort((a, b) => b[1].size - a[1].size).forEach(([k, v]) => console.log(`${v.size} × ${k}\n    ${[...v].slice(0, 10).join(', ')}`));
