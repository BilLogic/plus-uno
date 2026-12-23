/* Runs the probes: node behavior/small-parts/run.mjs [words in a probe's name] [--times=N] [--rebuild] [--jobs=N] [--shard=1/3] [--file=nesting] [--json=file] */
import { readdirSync, writeFileSync } from 'node:fs';
import { start } from './lib/harness.mjs';
import { failureOf } from './lib/known.mjs';

const args = process.argv.slice(2);
const flag = (name, or) => args.find((a) => a.startsWith(`--${name}`))?.split('=')[1] ?? or;
const words = args.filter((a) => !a.startsWith('--'));
const times = Number(flag('times', 1));
const files = readdirSync(new URL('./probes/', import.meta.url)).filter((f) => f.endsWith('.mjs') && f.includes(flag('file', '')));
const probes = (await Promise.all(files.map((f) => import(`./probes/${f}`)))).flatMap((m) => m.default)
    .filter((p) => words.every((w) => `${p.parts.join(' ')} ${p.name}`.toLowerCase().includes(w.toLowerCase())));

const [shard, shards] = flag('shard', '1/1').split('/').map(Number);
const { open, stop } = await start({ rebuild: args.includes('--rebuild') });
const results = [];
const noise = new Map();
const queue = probes.filter((_, i) => i % shards === shard - 1).flatMap((p) => Array.from({ length: times }, () => p));
const work = async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
        let t; let error = null;
        try {
            t = await open(p.at, p.opts);
            await Promise.race([p.run(t), new Promise((_, no) => { setTimeout(() => no(new Error('timed out')), p.limit ?? 25000); })]);
        } catch (e) { error = e.message.split('\n').slice(0, 3).join(' | ').slice(0, 420); }
        for (const line of t?.noise ?? []) { const key = line.replace(/:r[\w]+:|«\w+»|\d{3,}/g, '#'); noise.set(key, [...(noise.get(key) ?? []), `${p.parts[0]}: ${p.name}`]); }
        await t?.context.close();
        results.push({ parts: p.parts, ways: p.ways, name: p.name, error });
    }
};
await Promise.all(Array.from({ length: Number(flag('jobs', 4)) }, work));
await stop();

const byName = Map.groupBy(results, (r) => `${r.parts.join(', ')}: ${r.name}`);
for (const [name, runs] of byName) {
    const failed = runs.filter((r) => r.error);
    if (failed.length) console.log(`FAIL ${failed.length}/${runs.length}  ${failureOf(name) ? `#${failureOf(name)}` : 'NEW'}  [${runs[0].ways}] ${name}\n       ${failed[0].error}`);
}
console.log(`\n${byName.size} probes, ${[...byName.values()].filter((r) => r.some((x) => x.error)).length} failing`);
for (const [line, from] of noise) console.log(`NOISE x${from.length} (${from[0]}) ${line.slice(0, 260)}`);
if (flag('json')) writeFileSync(flag('json'), JSON.stringify({ results, noise: [...noise].map(([line, from]) => ({ line, from: [...new Set(from)] })) }, null, 1));
