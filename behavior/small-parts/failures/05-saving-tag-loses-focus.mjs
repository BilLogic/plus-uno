import { failure } from '../lib/failure.mjs';
import { ok } from '../lib/harness.mjs';

const at = (t, name) => t.page.getByRole('button', { name }).first();

await failure('5. A Status or Date tag that saves after a pick hands focus to the next control', [
    ['Status tag, by keyboard: focus stays on the tag while it saves', 'bench:part=status&saves=true', async (t) => { await at(t, /Attendance/).focus(); await t.key('Enter'); await t.wait(200); await t.key('ArrowDown', 'Enter'); await t.wait(300); ok(/Attendance/.test(await t.focus()), `focus is on "${await t.focus()}"`); }],
    ['Date tag, by keyboard: focus stays on the tag while it saves', 'bench:part=date&saves=true', async (t) => { await at(t, /Due date/).focus(); await t.key('Enter'); await t.wait(250); await t.key('Tab', 'Tab', 'ArrowRight', 'Enter'); await t.wait(200); await t.key('Escape'); await t.wait(300); ok((await t.log()).some((x) => x.startsWith('pick')), 'nothing was picked'); ok(/Due date/.test(await t.focus()), `focus is on "${await t.focus()}"`); }],
]);
