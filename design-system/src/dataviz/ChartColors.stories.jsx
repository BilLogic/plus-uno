import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Highcharts from '@/dataviz/highchartsModules';
import { hoveredColor } from '@/dataviz/palette';
import { pointsOf } from '@/dataviz/chartLabelInk';
import {
    BarChart,
    Button,
    DonutChart,
    GaugeChart,
    HeatmapChart,
    LineChart,
    PieChart,
    Sparkline,
    StackedBarChart,
    WaterfallChart,
    chartPalette,
} from '@/components';
import { ChartMotionArea } from '@/dataviz/chartMotion';
import { contrastRatio } from '@/dataviz/colorMode';
import { probe, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { applyColorModes, COLOR_MODES, inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const { BRAND, CATEGORICAL, CHROME, HUES, NEUTRAL, SMART, STATUS, divergingRamp, sequentialRamp, sequentialTone } = chartPalette;

/**
 * One of each chart family the theme dresses, so a check can hold every one of
 * them to the tokens in every color mode, and axe can read them in dark.
 */
const heading = { ...typeStyle('heading-md'), color: 'var(--ds-text)' };
const heat = [[0, 0, 4], [0, 1, 18], [1, 0, 30], [1, 1, 52], [2, 0, 61], [2, 1, 90]];

/** Every chart's playground story, with the args its docs page shows. */
const PLAYGROUNDS = Object.entries(import.meta.glob('./*/*/*.stories.jsx', { eager: true }))
    .map(([path, mod]) => ({ name: path.split('/').at(-2), mod }))
    .sort((a, b) => a.name.localeCompare(b.name));

const Playground = ({ mod }) => {
    const story = mod.Interactive;
    const args = { ...mod.default.args, ...story.args };
    const Component = mod.default.component;
    return story.render ? story.render(args) : <Component {...args} />;
};

const Gallery = () => (
    <ChartMotionArea>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--stack-xl) var(--inline-xl)', color: 'var(--ds-text)' }}>
            <section data-chart="bar">
                <h3 style={heading}>Bar, two series</h3>
                <BarChart height={220} categories={['Grade 6', 'Grade 7', 'Grade 8']} series={[{ name: 'This term', data: [45, 72, 58] }, { name: 'Last term', data: [32, 55, 48] }]} />
            </section>
            <section data-chart="line">
                <h3 style={heading}>Line, one series</h3>
                <LineChart height={220} data={[{ name: 'Average score', data: [60, 66, 71, 74], categories: ['Week 1', 'Week 2', 'Week 3', 'Week 4'] }]} />
            </section>
            <section data-chart="stacked">
                <h3 style={heading}>Stacked bar</h3>
                <StackedBarChart height={220} dates={['Mon', 'Tue']} data={[
                    { segments: [{ value: '10', height: '20' }, { value: '40', height: '80' }] },
                    { segments: [{ value: '30', height: '60' }, { value: '20', height: '40' }] },
                ]} />
            </section>
            <section data-chart="pie">
                <h3 style={heading}>Pie</h3>
                <PieChart height={220} data={[{ name: 'Lincoln Middle', y: 40 }, { name: 'Roosevelt K-8', y: 30 }, { name: 'North High', y: 20 }, { name: 'Other', y: 10 }]} />
            </section>
            <section data-chart="donut">
                <h3 style={heading}>Donut</h3>
                <DonutChart size={180} value="75%" label="Completed" segments={[{ value: 75, color: BRAND, label: 'Done' }, { value: 25, color: CHROME.track, label: 'Remaining' }]} />
            </section>
            <section data-chart="gauge">
                <h3 style={heading}>Gauge</h3>
                <GaugeChart height={220} value={82} label="Attendance" />
            </section>
            <section data-chart="waterfall">
                <h3 style={heading}>Waterfall</h3>
                <WaterfallChart height={220} categories={['Start', 'Gained', 'Lost', 'End']} data={[{ y: 100, color: BRAND }, 40, -25, { isSum: true, color: BRAND }]} />
            </section>
            <section data-chart="heatmap">
                <h3 style={heading}>Heatmap</h3>
                <HeatmapChart height={220} xCategories={['Mon', 'Tue', 'Wed']} yCategories={['AM', 'PM']} data={heat} showLegend={false} />
            </section>
            <section data-chart="diverging">
                <h3 style={heading}>Heatmap, diverging</h3>
                <HeatmapChart height={220} xCategories={['Mon', 'Tue', 'Wed']} yCategories={['AM', 'PM']} data={heat} diverging={['orange', 'blue']} showLegend={false} />
            </section>
            <section data-chart="sparkline">
                <h3 style={heading}>Sparkline</h3>
                <Sparkline label="Average score" data={[60, 66, 71, 74]} />
            </section>
            {PLAYGROUNDS.map(({ name, mod }) => (
                <section key={name} data-chart={name}>
                    <h3 style={heading}>{name}</h3>
                    <Playground mod={mod} />
                </section>
            ))}
        </div>
    </ChartMotionArea>
);

export default {
    title: 'Data visualizations/Chart colors',
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { disable: true } },
};

/** Every mark color a chart may draw, by token name. */
const markTokens = () => {
    const name = (value) => value.match(/^var\((--[\w-]+)\)$/)[1];
    return [
        ...CATEGORICAL, BRAND, NEUTRAL, ...Object.values(STATUS), ...Object.values(SMART),
        CHROME.track, CHROME.separator, CHROME.grid, CHROME.link, CHROME.surface,
        ...['bold', 'bolder', 'boldest'].map((e) => `var(--chart-gray-${e})`),
        // The smallest of several bars: past the ramp's cell ground.
        ...HUES.map((h) => sequentialTone(1, 2, h)),
    ].map(name).concat(HUES.flatMap((h) => sequentialRamp(h)));
};
/** Charts whose fills a color axis interpolates between ramp stops; their ends are checked instead. */
const INTERPOLATED = new Set(['heatmap', 'diverging', 'HeatmapChart']);
const INK_TOKENS = ['--ds-text', '--ds-text-subtle', '--ds-text-subtlest', '--ds-text-inverse', '--ds-text-disabled'];

/**
 * A color as rgb channels. Highcharts mixes the stops of a solid gauge with
 * `color-mix()`, which computes to `color(srgb …)` rather than `rgb()`.
 */
const channels = (color) => {
    const srgb = color.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
    if (srgb) return srgb.slice(1, 4).map((c) => Math.round(Number(c) * 255));
    return (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
};
const key = (color) => channels(color).join(',');

const isPainted = (value) => value && value !== 'none' && !/rgba\([^)]*,\s*0\s*\)/.test(value) && !/rgb\([^)]*\/\s*0\s*\)/.test(value);

const toRgb = (c) => `rgb(${channels(c).join(', ')})`;

/** Opacity tokens that govern see-through fills, links, and overlaps in charts. */
const OPACITY_TOKENS = [
    '--ds-opacity-chart-fill',
    '--ds-opacity-chart-overlap',
    '--ds-opacity-chart-inactive',
    '--chart-link-opacity',
    '--ds-opacity-disabled',
    '--ds-opacity-loading',
];

/**
 * Approved exceptions where a painted mark cannot meet 3:1 contrast against the page.
 * Listed by name with their reason; thresholds are never lowered globally.
 */
const MARK_CONTRAST_EXCEPTIONS = [
    {
        match: (chart, what) => ['heatmap', 'diverging', 'HeatmapChart'].includes(chart) && what === 'fill',
        reason: 'the palest ramp steps are cell grounds',
    },
    {
        match: (chart, what, paint, borderInverse) => what === 'stroke' && key(paint) === key(borderInverse),
        reason: 'separators between marks use the separator token (border-inverse)',
    },
    {
        match: (chart, what, paint, borderInverse, surface) => chart === 'BulletChart' && what === 'stroke' && key(paint) === key(surface),
        reason: 'bullet target border uses the surface token to separate target mark from bands',
    },
    {
        match: (chart, what, paint, borderInverse, surface, track) => what === 'fill' && key(paint) === key(track),
        reason: 'background tracks use background-neutral-hovered',
    },
];

/**
 * Approved exceptions where a name on a mark cannot meet 4.5:1 contrast on its painted ground.
 * Listed by name with their reason; thresholds are never lowered globally.
 */
const NAME_CONTRAST_EXCEPTIONS = [
    {
        match: (chart) => ['HeatmapChart', 'heatmap', 'diverging'].includes(chart),
        reason: 'some heatmap names are 4.34 to 4.49 on 500-step ramp cells where only pure black reaches 4.5',
    },
    {
        match: (chart) => chart === 'PackedBubbleChart',
        reason: 'cluster title sits over overlapping bubble marks',
    },
    {
        match: (chart) => chart === 'SankeyDiagram',
        reason: 'node labels extend horizontally across connector links',
    },
];

/** The fills and strokes a chart's marks compute to, and where each came from. */
const markPaints = (container) => [
    ...container.querySelectorAll(
        '.highcharts-series-group :is(circle, path, rect, polygon):not(.highcharts-data-label *):not(.highcharts-tracker-line):not(.highcharts-tracker)'
    ),
]
    // A group only passes its inherited paint on; the shapes inside it are what draw.
    .filter((el, idx, arr) => el instanceof SVGGeometryElement && arr.indexOf(el) === idx)
    .flatMap((el) => {
        const style = getComputedStyle(el);
        const paints = [];
        if (isPainted(style.fill)) paints.push(['fill', style.fill]);
        if (isPainted(style.stroke) && parseFloat(style.strokeWidth) > 0) paints.push(['stroke', style.stroke]);
        return paints;
    });

/** The marks of a chart drawn in HTML rather than SVG. */
const HTML_MARKS = '.plus-dot-rows__dot';

/** The grounds and edges HTML marks compute to. */
const htmlMarkPaints = (section) => [...section.querySelectorAll(HTML_MARKS)].flatMap((el) => {
    const style = getComputedStyle(el);
    return [['background', style.backgroundColor], ['border', style.borderTopColor]].filter(([, paint]) => isPainted(paint));
});

/** The see-through amounts a chart's shapes paint that no opacity token holds. Reads only. */
const untokenedOpacities = (container, allowed) => [...container.querySelectorAll('.highcharts-series-group :is(path, rect, circle, polygon)')]
    .flatMap((shape) => {
        const style = getComputedStyle(shape);
        if (style.visibility === 'hidden' || style.display === 'none') return [];
        const amounts = [
            ['fillOpacity', parseFloat(style.fillOpacity)],
            ['strokeOpacity', parseFloat(style.strokeWidth) > 0 ? parseFloat(style.strokeOpacity) : 1],
            ['opacity', parseFloat(style.opacity)],
        ];
        return amounts
            .filter(([, amount]) => amount > 0 && amount < 1 && ![...allowed].some((val) => Math.abs(val - amount) < 0.02))
            .map(([name, amount]) => `${name} ${amount}`);
    });

const rendered = async (canvasElement) => {
    await waitFor(() => {
        for (const section of canvasElement.querySelectorAll('[data-chart]')) {
            expect(section.querySelector(`.highcharts-series, svg path, ${HTML_MARKS}`), section.dataset.chart).not.toBeNull();
        }
    });
};

/**
 * In each of `modes`, each chart draws only chart tokens: series, separators and tracks are
 * `--chart-*` or the chrome tokens, axis labels are text tokens and grid lines are the border.
 * A heatmap's ends are its ramp's ends.
 */
const expectTokenPaints = async (canvasElement, modes) => {
    await rendered(canvasElement);
    // Every stray paint, in every mode, so one run names them all.
    const strays = [];
    let lasting = false;
    await inEveryColorMode(async (mode) => {
        const allowed = new Set(markTokens().map((t) => key(tokenColor(canvasElement, t))));
        const tokenByColor = new Map();
        for (const t of markTokens()) {
            const col = tokenColor(canvasElement, t);
            if (!tokenByColor.has(key(col))) {
                tokenByColor.set(key(col), t);
            }
        }
        const inks = new Set(INK_TOKENS.map((t) => tokenColor(canvasElement, t)));
        const border = tokenColor(canvasElement, '--ds-border');
        const page = toRgb(tokenColor(canvasElement, '--ds-surface'));
        const borderInverse = toRgb(tokenColor(canvasElement, '--ds-border-inverse'));
        const surface = toRgb(tokenColor(canvasElement, '--ds-surface'));
        const track = toRgb(tokenColor(canvasElement, '--ds-background-neutral-hovered'));
        const allowedOpacities = new Set([
            0, 1,
            ...OPACITY_TOKENS.map((t) => parseFloat(probe(canvasElement, 'opacity', `var(${t})`))),
        ]);

        for (const section of canvasElement.querySelectorAll('[data-chart]')) {
            const chart = section.dataset.chart;
            for (const [what, paint] of htmlMarkPaints(section)) {
                if (!allowed.has(key(paint))) strays.push(`${mode}: ${chart} mark ${what} ${paint}`);
                const ratio = contrastRatio(toRgb(paint), page);
                if (ratio < 3.0) {
                    const exc = MARK_CONTRAST_EXCEPTIONS.find((e) => e.match(chart, what, toRgb(paint), borderInverse, surface, track));
                    if (!exc) strays.push(`${mode}: ${chart} mark ${what} ${paint} contrast ${ratio.toFixed(2)} under 3:1 against page`);
                }
            }
            const container = section.querySelector('.highcharts-container');
            if (!container) continue; // the donut draws its own SVG, and DotRows HTML
            if (!INTERPOLATED.has(chart)) {
                for (const [what, paint] of markPaints(container)) {
                    if (!allowed.has(key(paint))) strays.push(`${mode}: ${chart} mark ${what} ${paint}`);
                    const ratio = contrastRatio(toRgb(paint), page);
                    if (ratio < 3.0) {
                        const exc = MARK_CONTRAST_EXCEPTIONS.find((e) => e.match(chart, what, toRgb(paint), borderInverse, surface, track));
                        if (!exc) strays.push(`${mode}: ${chart} mark ${what} ${paint} contrast ${ratio.toFixed(2)} under 3:1 against page`);
                    }
                }
            }
            // See-through amounts must come from opacity tokens. A series still fading in
            // passes through other amounts, so give it time to settle before judging.
            const seeThrough = () => untokenedOpacities(container, allowedOpacities);
            // One wait that runs out is enough: an amount that lasts is a fault, and more waits would only time the test out.
            if (!lasting) await waitFor(() => expect(seeThrough()).toEqual([]), { timeout: 1500 }).catch(() => { lasting = true; });
            strays.push(...seeThrough().map((found) => `${mode}: ${chart} see-through ${found} has no token`));
            for (const label of container.querySelectorAll('.highcharts-axis-labels text, .highcharts-legend-item text')) {
                if (!inks.has(getComputedStyle(label).fill)) strays.push(`${mode}: ${chart} label ${getComputedStyle(label).fill}`);
            }
            // A color axis's ticks are separators on its gradient, not grid lines.
            for (const line of container.querySelectorAll('.highcharts-grid:not(.highcharts-coloraxis-grid) .highcharts-grid-line')) {
                if (getComputedStyle(line).stroke !== border) strays.push(`${mode}: ${chart} grid line ${getComputedStyle(line).stroke}`);
            }

            // Hover states: pointing at a mark produces that mark's own -hovered token
            const chartInstance = Highcharts.charts.find((c) => c && c.container === container);
            if (chartInstance) {
                chartInstance.series.forEach((s) => {
                    if (s.options.states?.hover) s.options.states.hover.animation = false;
                });
                const points = chartInstance.series
                    .flatMap((s) => pointsOf(s))
                    .filter((p) => p.graphic?.element && p.graphic.element instanceof SVGGeometryElement);
                for (const p of points) {
                    const restFill = getComputedStyle(p.graphic.element).fill;
                    if (!isPainted(restFill)) continue;
                    const restToken = tokenByColor.get(key(restFill));
                    if (!restToken) continue;
                    const hToken = hoveredColor(`var(${restToken})`);
                    if (!hToken) continue;
                    const expectedHoverColor = tokenColor(canvasElement, hToken.match(/^var\((--[\w-]+)\)$/)[1]);

                    p.setState('hover');
                    const paintedHoverFill = getComputedStyle(p.graphic.element).fill;
                    p.setState('');

                    if (key(paintedHoverFill) !== key(restFill) && key(paintedHoverFill) !== key(expectedHoverColor)) {
                        strays.push(`${mode}: ${chart} mark hovered to ${paintedHoverFill}, expected own -hovered ${hToken} (${expectedHoverColor})`);
                    }
                }
            }
        }
        // A heatmap resolves its ramp when the mode changes, so its cells settle a render later.
        // With a gallery of charts re-rendering beside it, a busy machine can take over a second.
        // The ramp's colors are read first: a probe inside waitFor is a DOM change, which re-runs it.
        const fills = (chart) => [...canvasElement.querySelectorAll(`[data-chart="${chart}"] .highcharts-heatmap-series .highcharts-point`)]
            .map((c) => getComputedStyle(c).fill);
        for (const [chart, ramp] of [['heatmap', sequentialRamp('blue')], ['diverging', divergingRamp('orange', 'blue')]]) {
            const [rampLow, rampHigh] = [ramp[0], ramp.at(-1)].map((t) => tokenColor(canvasElement, t));
            await waitFor(() => {
                const cells = fills(chart);
                expect(cells[0], `${mode}: ${chart} lowest cell is the ramp's start`).toBe(rampLow);
                expect(cells.at(-1), `${mode}: ${chart} highest cell is the ramp's end`).toBe(rampHigh);
            }, { timeout: 5000 });
        }
    }, modes);
    await expect([...new Set(strays)], 'paints that are not chart, text or border tokens').toEqual([]);
};

/** `COLOR_MODES` by contrast. A story each keeps both inside the test time limit on a busy machine. */
const STANDARD_CONTRAST = COLOR_MODES.filter(([, contrast]) => contrast === 'no-preference');
const MORE_CONTRAST = COLOR_MODES.filter(([, contrast]) => contrast !== 'no-preference');

/** Light and dark draw chart tokens only; type, numbers and a selected point follow theirs. */
export const EveryChartAtStandardContrast = {
    render: () => <Gallery />,
    play: async ({ canvasElement }) => {
        await expectTokenPaints(canvasElement, STANDARD_CONTRAST);

        // Type & numbers: every chart text node renders in Google Sans Flex
        // (never a system-font fallback), weights are 500 only,
        // and number slots compute tabular-nums.
        const typeStrays = [];
        for (const section of canvasElement.querySelectorAll('[data-chart]')) {
            const chart = section.dataset.chart;
            const container = section.querySelector('.highcharts-container');
            if (!container) continue;

            const textNodes = container.querySelectorAll(
                'text, tspan, .highcharts-data-label span, .highcharts-data-labels span, .plus-chart-value',
            );
            for (const node of textNodes) {
                if (!node.textContent?.trim()) continue;
                const style = getComputedStyle(node);
                if (
                    !style.fontFamily.includes('Google Sans Flex') ||
                    style.fontFamily.includes('-apple-system') ||
                    style.fontFamily.includes('BlinkMacSystemFont')
                ) {
                    typeStrays.push(`${chart} family: ${style.fontFamily}`);
                }
                if (style.fontWeight !== '500') {
                    typeStrays.push(`${chart} weight: ${style.fontWeight} (${node.textContent.trim()})`);
                }
            }

            const numberNodes = container.querySelectorAll(
                '.highcharts-axis-labels text, .highcharts-data-label text, .highcharts-data-labels text, .highcharts-data-labels span, .highcharts-legend-item text, .plus-chart-value',
            );
            for (const node of numberNodes) {
                if (!node.textContent?.trim()) continue;
                const style = getComputedStyle(node);
                if (style.fontVariantNumeric !== 'tabular-nums') {
                    typeStrays.push(`${chart} tabular: ${style.fontVariantNumeric}`);
                }
            }
        }
        await expect([...new Set(typeStrays)], 'chart text family, weight or tabular-nums strays').toEqual([]);

        // States: selecting a point uses --ds-background-selected + --ds-border-selected, never --chart-brand.
        const pieContainer = canvasElement.querySelector('[data-chart="pie"] .highcharts-container');
        const pieChart = Highcharts.charts.find((c) => c && c.container === pieContainer);
        expect(pieChart, 'pie chart instance').toBeDefined();
        const slice = pieChart.series[0].points[0];
        slice.select(true, false);
        try {
            const sliceStyle = getComputedStyle(slice.graphic.element);
            const selectedFill = tokenColor(canvasElement, '--ds-background-selected');
            const selectedBorder = tokenColor(canvasElement, '--ds-border-selected');
            const brandFill = tokenColor(canvasElement, '--chart-brand');
            expect(sliceStyle.fill).toBe(selectedFill);
            expect(sliceStyle.fill).not.toBe(brandFill);
            expect(sliceStyle.stroke).toBe(selectedBorder);
        } finally {
            slice.select(false, false);
        }
    },
};

/** Light and dark at more contrast draw chart tokens only. */
export const EveryChartAtMoreContrast = {
    render: () => <Gallery />,
    play: ({ canvasElement }) => expectTokenPaints(canvasElement, MORE_CONTRAST),
};

/** Charts that print names or numbers on their marks. */
const NAMES_ON_MARKS = ['ArcDiagram', 'HeatmapChart', 'OrganizationChart', 'PackedBubbleChart', 'SankeyDiagram', 'StackedBarChart', 'SunburstChart', 'TreegraphChart', 'TreemapChart', 'VennDiagram'];

/** Reads the color painted at a point of a chart: every mark there, in paint order, opacity included; null off every mark. */
const painter = (container, page) => {
    const marks = [...container.querySelectorAll('.highcharts-series-group :is(path, rect, circle):not(.highcharts-data-label *)')].flatMap((shape) => {
        const { fill, fillOpacity, visibility } = getComputedStyle(shape);
        if (!isPainted(fill) || visibility === 'hidden') return [];
        let alpha = Number(fillOpacity) * Number(fill.match(/(?:\/|rgba\([^)]*,)\s*([\d.]+)\)$/)?.[1] ?? 1);
        for (let el = shape; el !== container; el = el.parentElement) alpha *= Number(getComputedStyle(el).opacity);
        const matrix = shape.getScreenCTM()?.inverse();
        return matrix ? [{ shape, matrix, color: channels(fill), alpha }] : [];
    });
    return (x, y) => {
        const under = marks.filter(({ shape, matrix }) => shape.isPointInFill(new DOMPoint(x, y).matrixTransform(matrix)));
        const ground = under.reduce((below, { color, alpha }) => color.map((c, i) => Math.round(c * alpha + below[i] * (1 - alpha))), channels(page));
        return under.length ? `rgb(${ground.join(', ')})` : null;
    };
};

/** Every name with a mark under it: its chart, words, computed ink and the colors painted along it. */
const namesOnFills = (canvasElement, page) => [...canvasElement.querySelectorAll('[data-chart] .highcharts-container')].flatMap((container) => {
    const paintedAt = painter(container, page);
    return [...container.querySelectorAll('.highcharts-data-label:not(.highcharts-data-label-hidden)')].flatMap((label) => {
        // A name is SVG text, or HTML in the charts that lay out a box.
        const html = label.querySelector('foreignObject > div');
        const text = html ?? label.querySelector('text');
        const box = text?.getBoundingClientRect();
        if (!box?.width || !text.textContent.trim() || getComputedStyle(label).visibility === 'hidden') return [];
        // A label in its own box, such as a timeline's, reads on the box.
        const ownBox = label.querySelector('.highcharts-label-box');
        if (ownBox && isPainted(getComputedStyle(ownBox).fill)) return [];
        const spots = [0.05, 0.25, 0.5, 0.75, 0.95].map((share) => {
            if (html) return paintedAt(box.x + box.width * share, box.y + box.height / 2);
            // The letter itself, so a turned or curved name is read where it runs.
            const letter = text.getExtentOfChar(Math.round(share * (text.getNumberOfChars() - 1)));
            const at = new DOMPoint(letter.x + letter.width / 2, letter.y + letter.height / 2).matrixTransform(text.getScreenCTM());
            return paintedAt(at.x, at.y);
        });
        if (!spots.some(Boolean)) return [];
        const ink = html ? getComputedStyle(html.querySelector('h4') ?? html).color : getComputedStyle([...text.querySelectorAll('tspan')].findLast((span) => span.textContent.trim()) ?? text).fill;
        return [{ chart: container.closest('[data-chart]').dataset.chart, name: text.textContent, ink, grounds: spots.map((spot) => spot ?? page) }];
    });
});

/**
 * A name on a mark is white or near-black, whichever reads better on the color
 * painted under it, see-through marks included, and again after a mode switch.
 */
export const NamesOnFills = {
    render: () => (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--stack-xl) var(--inline-xl)' }}>
            {PLAYGROUNDS.filter(({ name }) => NAMES_ON_MARKS.includes(name)).map(({ name, mod }) => (
                <section key={name} data-chart={name}><Playground mod={mod} /></section>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        await rendered(canvasElement);
        await inEveryColorMode(async (mode) => {
            const inks = ['--ds-text-chart-light', '--ds-text-chart-dark'].map((t) => tokenColor(canvasElement, t));
            const page = tokenColor(canvasElement, '--ds-surface');
            await waitFor(() => {
                const names = namesOnFills(canvasElement, page);
                const charts = new Set(names.map(({ chart }) => chart));
                for (const chart of NAMES_ON_MARKS) {
                    expect(charts, `${mode}: a name on a mark`).toContain(chart);
                }
                const wrong = names
                    // The better ink is the one whose worst contrast along the name is higher.
                    .filter(({ ink, grounds }) => {
                        const worst = (color) => Math.min(...grounds.map((ground) => contrastRatio(color, ground)));
                        return !inks.includes(ink) || worst(ink) < Math.max(...inks.map(worst));
                    })
                    .map(({ chart, name, ink, grounds }) => `${mode}: ${chart} "${name}" ${ink} on ${[...new Set(grounds)].join(' and ')}`);
                expect(wrong).toEqual([]);

                // Contrast on painted ground must be at least 4.5:1 unless listed in exceptions
                const lowContrast = names
                    .flatMap(({ chart, name, ink, grounds }) => {
                        const rgbInk = toRgb(ink);
                        const worst = Math.min(...grounds.map((g) => contrastRatio(rgbInk, toRgb(g))));
                        if (worst < 4.5) {
                            const exc = NAME_CONTRAST_EXCEPTIONS.find((e) => e.match(chart, name));
                            if (!exc) return [`${mode}: ${chart} "${name}" ${ink} contrast ${worst.toFixed(2)} under 4.5:1 on painted ground`];
                        }
                        return [];
                    });
                expect(lowContrast).toEqual([]);
            }, { timeout: 12000, interval: 250 });
        });
    },
};

/** A number in a label takes the size and tracking of the words beside it. */
export const NumbersMatchTheirWords = {
    render: () => <Gallery />,
    play: async ({ canvasElement }) => {
        await rendered(canvasElement);
        const strays = [];
        let numbers = 0;
        for (const value of canvasElement.querySelectorAll('.highcharts-data-label text .plus-chart-value')) {
            // A timeline's value span is its event's name, a heading over the description.
            if (value.closest('[data-chart="TimelineChart"]')) continue;
            const [own, words] = [value, value.closest('text')].map((el) => getComputedStyle(el));
            numbers += 1;
            if (own.fontSize !== words.fontSize || own.letterSpacing !== words.letterSpacing) {
                strays.push(`${value.closest('[data-chart]').dataset.chart}: ${own.fontSize} beside ${words.fontSize}`);
            }
        }
        await expect(numbers).toBeGreaterThan(0);
        await expect([...new Set(strays)]).toEqual([]);
    },
};

/** The same charts in dark, so the accessibility check reads them on the dark surface. */
export const Dark = {
    render: () => <Gallery />,
    globals: { plusColorMode: 'dark' },
    play: async ({ canvasElement }) => {
        await rendered(canvasElement);
        await expect(document.documentElement.getAttribute('data-color-mode')).toBe('dark');
    },
};

/** The charts that resolve their colors per mode, late in an area of charts, so their entrances wait. */
const RESOLVED_PER_MODE = ['HeatmapChart', 'PackedBubbleChart', 'StackedBarChart', 'TreemapChart'];

const LateCharts = () => {
    const [opened, setOpened] = useState(0);
    return (
        <>
            <Button onClick={() => setOpened((n) => n + 1)}>Open charts</Button>
            {opened > 0 && (
                <ChartMotionArea key={opened}>
                    {Array.from({ length: 18 }, (_, i) => <Sparkline key={i} label="Average score" data={[60, 66]} />)}
                    {PLAYGROUNDS.filter(({ name }) => RESOLVED_PER_MODE.includes(name)).map(({ name, mod }) => (
                        <section key={name} data-chart={name}><Playground mod={mod} /></section>
                    ))}
                    <section data-chart="diverging">
                        <HeatmapChart height={220} xCategories={['Mon', 'Tue', 'Wed']} yCategories={['AM', 'PM']} data={heat} diverging={['orange', 'blue']} showLegend={false} />
                    </section>
                </ChartMotionArea>
            )}
        </>
    );
};

/**
 * A chart whose entrance is still waiting its turn when the mode switches ends
 * in the same colors as one that opened in that mode.
 */
export const ModeSwitchBeforeEntrance = {
    render: () => <LateCharts />,
    play: async ({ canvasElement }) => {
        const open = within(canvasElement).getByRole('button', { name: 'Open charts' });
        // The last entrance waits under 500 ms and runs about 300 ms.
        const entranceOver = () => new Promise((resolve) => { setTimeout(resolve, 1200); });
        const colors = () => Object.fromEntries([...canvasElement.querySelectorAll('[data-chart]')].map((section) => [
            section.dataset.chart,
            [
                ...markPaints(section).map(([what, paint]) => `${what} ${paint}`),
                ...[...section.querySelectorAll('[class*="highcharts-data-label"] span')].map((label) => `label ${getComputedStyle(label).color}`),
            ],
        ]));
        const root = document.documentElement;
        const saved = ['data-color-mode', 'data-contrast-mode'].map((name) => root.getAttribute(name) ?? '');
        try {
            applyColorModes('light', 'no-preference');
            await userEvent.click(open);
            applyColorModes('dark', 'no-preference');
            await entranceOver();
            const switched = colors();

            await userEvent.click(open);
            await entranceOver();
            await expect(Object.keys(switched).sort()).toEqual([...RESOLVED_PER_MODE, 'diverging'].sort());
            await expect(switched).toEqual(colors());
        } finally {
            applyColorModes(saved[0] || 'light', saved[1] || 'no-preference');
        }
    },
};
