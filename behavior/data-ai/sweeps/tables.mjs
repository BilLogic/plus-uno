import { open, snapshot, act, focused, logOf } from '../lib.mjs';
const k = await open();
const only = process.argv[2];
const t = async (name, fn) => {
  if (only && !name.includes(only)) return;
  const pages = [];
  try { const r = await fn(async (...a) => { const p = await k.scene(...a); pages.push(p); return p; }); console.log(`\n## ${name}\n`, typeof r === 'string' ? r : JSON.stringify(r)); }
  catch (e) { console.log(`\n## ${name}\n THREW`, e.message.slice(0, 500)); }
  for (const p of pages) { if (p.noise.length) console.log('  noise:', [...new Set(p.noise)].map((s) => s.slice(0, 260))); await p.context().close(); }
};
const table = ({ h, C, log, useState }) => () => {
  const [rows, setRows] = useState(() => Array.from({ length: 500 }, (_, i) => ({ key: `r${i}`, cells: [{ key: `Student ${i}`, content: `Student ${i}` }, { key: i % 60, content: String(i % 60) }, { content: h(C.Button, { text: `Open ${i}`, onClick: () => log('open', i) }) }] })));
  const [props, set] = useState({});
  Object.assign(window.scene, { setRows, set });
  return h(C.DynamicTable, { label: 'Students', isSelectable: true, rowsPerPage: 25, onSelectionChange: (s, d) => log('sel', s.length, d.reason, d.source), onPageChange: (p) => log('page', p), onSort: (s) => log('sort', s.key, s.sortOrder), bulkActions: [{ label: 'Message', onClick: () => log('message') }, { label: 'Remove', onClick: () => log('remove') }], head: { cells: [{ key: 'n', content: 'Name', isSortable: true }, { key: 'm', content: 'Minutes', isSortable: true }, { key: 'a', content: 'Action' }] }, rows, ...props });
};
const checked = (p) => p.locator('tbody [role=checkbox][aria-checked=true], tbody input:checked').count();
const count = (p) => p.locator('.plus-table-bulk-actions__count').innerText().catch(() => 'no bar');
const box = (p, n) => p.getByRole('checkbox', { name: `Select row ${n}`, exact: true });
const pg = (p, n) => p.getByRole('button', { name: new RegExp(`(page )?${n}$`, 'i') }).first().click();

await t('select all p1, p2 select all, back', async (s) => { const p = await s(table);
  await p.getByRole('checkbox', { name: 'Select all rows' }).click(); const a = await count(p);
  await p.getByRole('button', { name: /next/i }).click(); const b = [await count(p), await checked(p)];
  await p.getByRole('checkbox', { name: 'Select all rows' }).click(); const c = await count(p);
  await p.getByRole('checkbox', { name: 'Select all rows' }).click(); const d = await count(p); return { a, b, c, d, log: await logOf(p) }; });
await t('shift range across pages', async (s) => { const p = await s(table);
  await box(p, 3).click(); await p.getByRole('button', { name: /next/i }).click(); await box(p, 30).click({ modifiers: ['Shift'] }); return [await count(p), await logOf(p)]; });
await t('shift range after sort', async (s) => { const p = await s(table);
  await box(p, 3).click(); await p.evaluate(() => window.agent.act({ steps: [{ ref: 'Students', action: 'setSort', args: ['m', 'descending'] }] })); await box(p, 5).click({ modifiers: ['Shift'] }); return [await count(p), await logOf(p)]; });
await t('sort keeps page?', async (s) => { const p = await s(table); await p.getByRole('button', { name: /next/i }).click(); await p.getByRole('button', { name: /^Minutes/ }).click(); return [await p.locator('.plus-table-footer-range').innerText(), await focused(p), await p.evaluate(() => window.heard)]; });
await t('agent selects while person on sort button', async (s) => { const p = await s(table); await p.getByRole('button', { name: /^Minutes/ }).focus(); await act(p, 'Students', 'setSelected', ['r1', 'r2']); await p.waitForTimeout(300); return [await focused(p), await count(p)]; });
await t('agent clears selection while person on bulk button', async (s) => { const p = await s(table); await box(p, 1).click(); await p.getByRole('button', { name: 'Message' }).focus(); await act(p, 'Students', 'setSelected', []); await p.waitForTimeout(300); return [await focused(p), await count(p)]; });
await t('rows filtered under selection', async (s) => { const p = await s(table); await box(p, 1).click(); await box(p, 2).click(); await p.evaluate(() => window.scene.setRows((r) => r.slice(10))); await p.waitForTimeout(300); return [await count(p), await checked(p), await p.evaluate(() => window.agent.snapshot().filter((c) => c.component === 'DynamicTable').map((c) => c.selected))]; });
await t('filtered to fewer pages then back', async (s) => { const p = await s(table); await act(p, 'Students', 'setPage', 10); const a = await p.locator('.plus-table-footer-range').innerText(); await p.evaluate(() => { window.all = null; window.scene.setRows((r) => { window.all = r; return r.slice(0, 30); }); }); await p.waitForTimeout(200); const b = await p.locator('.plus-table-footer-range').innerText(); await p.evaluate(() => window.scene.setRows(window.all)); await p.waitForTimeout(200); return [a, b, await p.locator('.plus-table-footer-range').innerText(), await logOf(p)]; });
await t('focus paging: next to last page', async (s) => { const p = await s(table); await act(p, 'Students', 'setPage', 19); const n = p.getByRole('button', { name: /next/i }); await n.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300); return [await p.locator('.plus-table-footer-range').innerText(), await focused(p)]; });
await t('agent pages while person in row', async (s) => { const p = await s(table); await p.getByRole('button', { name: 'Open 3', exact: true }).focus(); await act(p, 'Students', 'setPage', 2); await p.waitForTimeout(400); return await focused(p); });
await t('agent sorts while person in row', async (s) => { const p = await s(table); await p.getByRole('button', { name: 'Open 3', exact: true }).focus(); await act(p, 'Students', 'setSort', 'm', 'descending'); await p.waitForTimeout(400); return [await focused(p)]; });
await t('ctrl+A, keyboard', async (s) => { const p = await s(table); await box(p, 1).focus(); await p.keyboard.press('Control+a'); const a = await count(p); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Shift+ArrowDown'); await p.keyboard.press('Shift+ArrowDown'); return [a, await count(p), await focused(p), await logOf(p)]; });
await t('dup keys', async (s) => { const p = await s(table); await p.evaluate(() => window.scene.setRows((r) => [r[0], { ...r[1], key: 'r0' }, ...r.slice(2)])); await box(p, 1).click(); return [await count(p), await checked(p)]; });
await t('numeric zero key column sort', async (s) => { const p = await s(table); await p.evaluate(() => window.scene.set({ head: { cells: [{ key: 0, content: 'Name', isSortable: true }, { key: 1, content: 'Minutes', isSortable: true }, { key: 2, content: 'Action' }] } })); const b = p.getByRole('button', { name: /^Name/ }); await b.click(); await b.click(); return [await p.locator('tbody tr').first().innerText(), await p.locator('th[aria-sort]').evaluateAll((e) => e.map((x) => x.getAttribute('aria-sort'))), await logOf(p)]; });
await t('numeric row keys select', async (s) => { const p = await s(table); await p.evaluate(() => window.scene.setRows((r) => r.map((x, i) => ({ ...x, key: i })))); await box(p, 1).click(); await box(p, 2).click(); return [await count(p), await checked(p)]; });
await t('empty/dates/null sort', async (s) => { const p = await s(({ h, C }) => () => h(C.DynamicTable, { label: 'T', head: { cells: [{ key: 'n', content: 'Name', isSortable: true }] }, rows: [3, null, -5, 10, undefined, 0, -20].map((v, i) => ({ key: i, cells: [{ key: v, content: String(v) }] })) })); const o = []; for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: /^Name/ }).click(); await p.waitForTimeout(500); o.push(await p.locator('tbody tr').allInnerTexts()); } return o; });
await t('500 rows one page: perf and tab stops', async (s) => { const p = await s(table); await p.evaluate(() => window.scene.set({ rowsPerPage: undefined })); await p.waitForTimeout(500); const m = async (f) => p.evaluate(async (src) => { const t0 = performance.now(); await eval(src); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); return Math.round(performance.now() - t0); }, f);
  const sel = await m(`document.querySelector('tbody [role=checkbox], tbody input[type=checkbox]').click()`); const all = await m(`document.querySelector('thead [role=checkbox], thead input[type=checkbox]').click()`); const c = await count(p); const srt = await m(`window.agent.act({steps:[{ref:'Students',action:'setSort',args:['m','descending']}]})`); return { sel, all, c, srt }; });
await t('disabled/loading: agent acts', async (s) => { const p = await s(table); await p.evaluate(() => window.scene.set({ isLoading: true })); const r = await act(p, 'Students', 'setSelected', ['r1']); await p.evaluate(() => window.scene.set({ state: 'error' })); const r2 = await act(p, 'Students', 'setSelected', ['r2']); return [r.steps?.[0], r2.steps?.[0], await count(p)]; });
await t('agent setSelected off page', async (s) => { const p = await s(table); const r = await act(p, 'Students', 'setSelected', ['r100', 'r1']); return [r.steps?.[0], await count(p)]; });
await t('double press bulk action', async (s) => { const p = await s(table); await box(p, 1).click(); await p.getByRole('button', { name: 'Remove' }).dblclick(); return await logOf(p); });
await t('agent bulk action w/ confirm none; person changes selection meanwhile', async (s) => { const p = await s(table); await p.evaluate(() => window.scene.set({ bulkActions: [{ label: 'Remove', onClick: () => window.log.push(['removed']), 'data-agent-confirm': 'Removes 1 tutor\nCan not undo' }] })); await box(p, 1).click(); await p.evaluate(() => { window.r = window.agent.act({ steps: [{ ref: 'Remove', action: 'press' }] }).catch((e) => e.message); }); await p.waitForTimeout(600); const dlg = await p.getByRole('dialog').innerText().catch(() => p.getByRole('alertdialog').innerText()); return [dlg, await focused(p)]; });
await k.close();
