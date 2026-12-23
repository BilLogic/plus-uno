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

