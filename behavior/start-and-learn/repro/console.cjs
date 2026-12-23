/** Opens every story in scope and lists what the console said. */
const { session } = require('./lib.cjs');

/** Split across processes with SHARD=0..n and SHARDS=n. */
const SHARDS = Number(process.env.SHARDS || 1); const SHARD = Number(process.env.SHARD || 0);
(async () => {
    const s = await session();
    const base = process.env.STRESS_URL || 'http://localhost:4310';
    const { entries } = await (await fetch(`${base}/index.json`)).json();
    const ids = Object.values(entries).filter((e) => e.type === 'story' && (e.id.length % SHARDS === SHARD) && (/^Screens\/(Login|Training)/.test(e.title) || /^Flows\/Onboarding|Continued learning/.test(e.title))).map((e) => e.id);
    const queue = [...ids]; const failed = [];
    await Promise.all(Array.from({ length: 4 }, async () => {
        while (queue.length) {
            const id = queue.shift();
            try { const p = await s.page(id, { ready: '#storybook-root > *' }); await p.context().close(); } catch (e) { failed.push(`${id}: ${e.message.split('\n')[0]}`); }
        }
    }));
    const by = {};
    s.problems.forEach((line) => { const [id, ...rest] = line.split(': '); const text = rest.join(': '); (by[text] ??= new Set()).add(id); });
    console.log(`${ids.length} stories opened`);
    Object.entries(by).forEach(([text, where]) => console.log(`${where.size} × ${text}\n   e.g. ${[...where][0]}`));
    failed.forEach((f) => console.log('did not open:', f));
    await s.close();
})();
