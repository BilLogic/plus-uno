import { start } from './harness.mjs';

/**
 * One failure: `checks` are [what should happen, page, run, page options]. A check throws when it doesn't.
 * Fails (exit 1) while any check fails; passes once the cause is fixed. `--times=10` counts how often.
 */
export const failure = async (title, checks) => {
    const times = Number(process.argv.find((a) => a.startsWith('--times='))?.split('=')[1] ?? 1);
    const { open, stop } = await start({ rebuild: process.argv.includes('--rebuild') });
    let failed = 0;
    console.log(title);
    await Promise.all(checks.map(async ([should, at, run, opts]) => {
        let bad = 0; let why = '';
        for (let i = 0; i < times; i += 1) {
            const t = await open(at, opts);
            try { await run(t); } catch (error) { bad += 1; why = error.message.split('\n')[0]; }
            await t.context.close();
        }
        failed += bad;
        console.log(`  ${bad ? 'FAILS' : 'holds'} ${bad}/${times}  ${should}${why ? `\n               ${why}` : ''}`);
    }));
    await stop();
    process.exitCode = failed ? 1 : 0;
};
