import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

const CHARTS = {
    SankeyDiagram: "{ data: [['Reading', 'Fluency', 5], ['Reading', 'Vocabulary', 3]] }",
    DependencyWheel: "{ data: [['Reading', 'Fluency', 5], ['Reading', 'Vocabulary', 3]] }",
    ArcDiagram: "{ data: [['Reading', 'Fluency', 5], ['Reading', 'Vocabulary', 3]] }",
    NetworkGraph: "{ data: [['Reading', 'Fluency'], ['Reading', 'Vocabulary']] }",
    XRangeChart: "{ categories: ['Ava'], data: [{ start: Date.UTC(2026, 8, 1), end: Date.UTC(2026, 8, 8), y: 0, name: 'Session' }] }",
};
await failure('21', 'A screen reader hears internal ids and raw timestamps for chart points', async ({ scene }) => {
    const wrong = [];
    for (const [name, props] of Object.entries(CHARTS)) {
        const p = await scene(`({ h, D }) => () => h(D.${name}, ${props})`);
        await p.waitForTimeout(900);
        const names = await p.locator('.highcharts-point[aria-label]').evaluateAll((all) => all.map((el) => el.getAttribute('aria-label')));
        if (!names.length) throw new Error(`${name} drew no named points.`);
        const bad = names.find((n) => /highcharts-\w+-\d+|\d,\d{3},\d{3},\d{3},\d{3}/.test(n));
        if (bad) wrong.push(`${name}: "${bad.replace(/highcharts-\w+-/, 'highcharts-…-')}"`);
    }
    return wrong.length ? wrong.join('; ') : null;
});
