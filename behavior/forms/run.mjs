// node behavior/forms/run.mjs [numbers...] [--times 10] [--at 3]
// Runs the failing scripts. "fails" is the finding; "BROKEN" means the script itself needs a look. Exits 1 while any fails.
import fs from 'node:fs';
import { Failed, pool, start } from './lib.mjs';

const args = process.argv.slice(2);
const take = (name, otherwise) => { const i = args.indexOf(name); return i < 0 ? otherwise : Number(args.splice(i, 2)[1]); };
const times = take('--times', 1);
const at = take('--at', 3);
const dir = new URL('./failing/', import.meta.url);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && (!args.length || args.some((n) => Number(n) === parseInt(f, 10)))).sort();
const t = await start();
const results = await pool(files.flatMap((file) => Array.from({ length: times }, () => file)), at, async (file) => {
    const pages = [];
    const open = async (...a) => { const page = await t.open(...a); pages.push(page); return page; };
    try { await (await import(new URL(file, dir))).default(open); return { file, result: 'passes' }; }
    catch (e) { return { file, result: e instanceof Failed ? 'fails' : 'BROKEN', why: e.message.split('\n')[0] }; }
    finally { await Promise.all(pages.map((p) => p.context().close())); }
});
let bad = 0;
for (const file of files) {
    const mine = results.filter((r) => r.file === file);
    const n = (kind) => mine.filter((r) => r.result === kind).length;
    if (n('passes') < mine.length) bad++;
    console.log(`${file.replace('.mjs', '')}: fails ${n('fails')} of ${mine.length}${n('BROKEN') ? `, BROKEN ${n('BROKEN')}` : ''}. ${[...new Set(mine.map((r) => r.why).filter(Boolean))].join(' | ')}`);
}
await t.stop();
process.exit(bad ? 1 : 0);
