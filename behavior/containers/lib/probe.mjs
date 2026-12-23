// Runs many small checks at once and prints what did not hold. A check is tagged with the component and the attack (1 to 10) it covers.
import { writeFileSync, mkdirSync } from 'fs';
import { launch, openPage, startServer } from './harness.mjs';

export const run = async (file, probes, { workers = 3, tries = 1 } = {}) => {
    const only = process.argv[2];
    const stop = await startServer();
    const browser = await launch();
    const all = probes.filter(([title]) => !only || title.includes(only)).flatMap((probe) => Array.from({ length: tries }, () => probe));
    const results = [];
    const next = async () => {
        while (all.length) {
            const [title, tags, page, check, options] = all.shift();
            const wrong = [];
            let tab;
            let checks = 0;
            const is = (what, got, want) => { checks += 1; const ok = want instanceof RegExp ? want.test(String(got)) : JSON.stringify(got) === JSON.stringify(want); if (!ok) wrong.push(`${what}: got ${JSON.stringify(got)}, wanted ${want instanceof RegExp ? want : JSON.stringify(want)}`); };
            try { tab = await openPage(browser, page, options); await check(tab, is); } catch (error) { wrong.push(`threw ${error.message.split('\n').slice(0, 3).join(' ').slice(0, 260)}`); }
            const said = [...new Set(tab?.said ?? [])];
            await tab?.context().close();
            results.push({ title, tags, checks, wrong, said });
        }
    };
    await Promise.all(Array.from({ length: workers }, next));
    await browser.close(); stop();
    for (const { title, wrong, said } of results) {
        if (wrong.length || said.length) console.log(`${wrong.length ? 'XX' : 'ok'} ${title}${wrong.map((line) => `\n     ${line}`).join('')}${said.map((line) => `\n     says ${line}`).join('')}`);
    }
    console.log(`${file}: ${results.length} probes, ${results.reduce((sum, r) => sum + r.checks, 0)} checks, ${results.filter((r) => r.wrong.length).length} did not hold`);
    if (process.env.PROBE_OUT) { mkdirSync(process.env.PROBE_OUT, { recursive: true }); writeFileSync(`${process.env.PROBE_OUT}/${file}.json`, JSON.stringify(results, null, 1)); }
};
