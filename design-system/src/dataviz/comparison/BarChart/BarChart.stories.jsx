import React from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { Heading } from '@/components';
import BarChart from './BarChart';
import { CHART_TRACK_THICKNESS } from '@/dataviz/chartTheme';

export default {
    title: 'Data visualizations/Comparison/Bar chart',
    component: BarChart,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        horizontal: { control: 'boolean', description: 'Display bars horizontally instead of vertically' },
        sort: { control: 'boolean', description: 'Sort categories from most to least by default; pass false for ordinal or temporal axes' },
        yAxisLabel: { control: 'text', description: 'Label for the value axis' },
        categories: { control: 'object', description: 'Array of category labels' },
        series: { control: 'object', description: 'Array of data series { name, data }' },
        height: { control: 'number', description: 'Chart height in pixels' },
        showValueAxis: { control: 'boolean', description: 'Draw the value axis: its labels, grid lines and baseline; true by default' },
        pointWidth: { control: 'number', description: 'Each bar\'s thickness in pixels, from a chart size role such as CHART_TRACK_THICKNESS; unset, bars size to their rows' },
        pointDescriptions: { control: 'object', description: 'Each bar\'s value in words, one per category in display order, read by screen readers and shown in the tooltip in place of the plotted number' },
        endLabels: { control: 'object', description: 'Text at the end of each bar\'s row, one per category, horizontal only' },
    },
};

const stackStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--stack-2xl)',
};

const sectionStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--card-stack-md)',
};

const captionStyle = {
    margin: 0,
    color: 'var(--ds-text-subtle)',
};

const verticalData = {
    yAxisLabel: 'Enrolled students',
    categories: ['Math', 'Science', 'History', 'Art'],
    series: [
        { name: '2023', data: [50, 40, 35, 60] },
        { name: '2024', data: [65, 55, 45, 70] },
    ],
};

const horizontalData = {
    horizontal: true,
    yAxisLabel: 'Completion rate (%)',
    categories: ['Module 1', 'Module 2', 'Module 3'],
    series: [{ name: 'Avg', data: [85, 90, 75] }],
};

const groupedData = {
    sort: false,
    yAxisLabel: 'Sessions',
    categories: ['Q1', 'Q2', 'Q3', 'Q4'],
    series: [
        { name: 'Cohort A', data: [100, 150, 120, 180] },
        { name: 'Cohort B', data: [80, 110, 100, 140] },
        { name: 'Cohort C', data: [50, 80, 70, 90] },
    ],
};

export const Overview = {
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Vertical (column chart)</Heading>
                <p style={captionStyle}>
                    Default orientation for short category labels, sorted from most to least.
                </p>
                <BarChart {...verticalData} />
            </section>

            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Horizontal (bar chart)</Heading>
                <p style={captionStyle}>
                    Use when category labels are long or when showing a ranked list.
                </p>
                <BarChart {...horizontalData} />
            </section>

            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Grouped over time (sort opted out)</Heading>
                <p style={captionStyle}>
                    Pass {'sort={false}'} on temporal axes such as quarters to preserve chronological order.
                </p>
                <BarChart {...groupedData} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelectorAll('.highcharts-container').length).toBe(3);
        });
        for (const label of canvasElement.querySelectorAll('.highcharts-axis-labels text')) {
            if (!label.textContent?.trim()) continue;
            const style = getComputedStyle(label);
            expect(style.fontFamily).toContain('Google Sans Flex');
            expect(style.fontVariantNumeric).toBe('tabular-nums');
        }
    },
};

/** Sessions answered "Needs support", of each student's three, most first. */
const supportRows = {
    horizontal: true,
    sort: false,
    height: 96,
    xAxisMax: 3,
    categories: ['Rowan Petrakis', 'Juno Achterberg', 'Ellis Tamura'],
    series: [{ name: 'Needs support', data: [3, 2, 1] }],
};

/** The lines a chart draws for a selector: those with a stroke, so a zero-width grid line does not count. */
const drawnLines = (root, selector) => [...root.querySelectorAll(selector)].filter((line) => Number(line.getAttribute('stroke-width') ?? 1) > 0);

/** Waits for the chart to draw, then returns its accessible group. */
const drawnChart = async (canvasElement) => {
    await waitFor(() => {
        expect(canvasElement.querySelector('.highcharts-container')).not.toBeNull();
    });
    return within(canvasElement).getByRole('group', { name: /^Chart\b/ });
};

/** The labels each category axis draws, start side first. */
const categoryLabels = (canvasElement) => [...canvasElement.querySelectorAll('.highcharts-xaxis-labels')]
    .map((axis) => [...axis.querySelectorAll('text')].map((label) => label.textContent));

/**
 * `showValueAxis={false}` drops the value axis: no value labels, grid lines
 * or baseline. The category labels stay to name the bars, and every bar
 * keeps its tooltip and its screen-reader label.
 */
export const WithoutValueAxis = {
    name: 'Without value axis',
    render: () => <BarChart {...supportRows} showLegend={false} showValueAxis={false} />,
    play: async ({ canvasElement }) => {
        const chart = await drawnChart(canvasElement);
        await expect(canvasElement.querySelector('.highcharts-yaxis-labels')).toBeNull();
        await expect(drawnLines(canvasElement, '.highcharts-grid path')).toEqual([]);
        await expect(drawnLines(canvasElement, '.highcharts-axis-line')).toEqual([]);
        await expect(categoryLabels(canvasElement)).toEqual([supportRows.categories]);
        await expect(within(chart).getByText('Bar chart with 3 bars.')).toBeInTheDocument();
    },
};

/**
 * `endLabels` sets text at the end of each bar's row, across from its
 * category, such as a count against its whole.
 */
export const EndLabels = {
    name: 'End labels',
    render: () => (
        <BarChart {...supportRows} showLegend={false} showValueAxis={false} endLabels={['3 of 3', '2 of 3', '1 of 3']} />
    ),
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        await expect(categoryLabels(canvasElement)).toEqual([supportRows.categories, ['3 of 3', '2 of 3', '1 of 3']]);
    },
};

/**
 * `pointWidth` sets each bar's thickness in pixels. Pass a chart size role,
 * such as `CHART_TRACK_THICKNESS` (`--progress-bar-height`) for bars that
 * read as progress tracks. Unset, bars size to their rows.
 */
export const PointWidth = {
    name: 'Point width',
    render: () => (
        <BarChart {...supportRows} showLegend={false} showValueAxis={false} pointWidth={CHART_TRACK_THICKNESS} />
    ),
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        const track = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--progress-bar-height'));
        const bars = [...canvasElement.querySelectorAll('.highcharts-series .highcharts-point')]
            .map((bar) => bar.getBoundingClientRect())
            .filter((box) => box.width > 0);
        // Bars are only drawn in a browser; jsdom has no layout to size the plot.
        for (const bar of bars) await expect(Math.round(bar.height)).toBe(track);
    },
};

/**
 * Category names containing markup or angle brackets (e.g. `<Fractions>`)
 * print as text and are not stripped.
 */
export const AngleBracketNames = {
    name: 'Angle bracket names',
    render: () => (
        <BarChart
            horizontal
            sort={false}
            showLegend={false}
            showValueAxis={false}
            categories={['<Fractions>', 'Algebra', 'Geometry']}
            series={[{ name: 'Scores', data: [85, 90, 75] }]}
        />
    ),
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        await expect(categoryLabels(canvasElement)[0]).toContain('<Fractions>');
    },
};

export const Interactive = {
    args: {
        horizontal: false,
        sort: true,
        yAxisLabel: 'Sessions per week',
        categories: ['Lincoln Middle', 'Roosevelt K-8', 'North High', 'Oakwood Elementary'],
        series: [
            { name: 'Fall term', data: [45, 72, 58, 91] },
            { name: 'Spring term', data: [52, 79, 64, 96] },
        ],
        height: 300,
    },
};

const WEEKS = [5, 4, 3, 2, 1];

/** A chart whose data shrinks under the reader: the buttons change it without taking focus. */
const Shrinking = () => {
    const [count, setCount] = React.useState(WEEKS.length);
    return (
        <>
            <button type="button" onClick={() => setCount(3)}>Three weeks</button>
            <button type="button" onClick={() => setCount(0)}>No weeks</button>
            <BarChart
                sort={false}
                categories={WEEKS.slice(0, count).map((_, i) => `Week ${i + 1}`)}
                series={[{ name: 'Hours', data: WEEKS.slice(0, count) }]}
                height={300}
            />
        </>
    );
};

/** Test walk: focus stays in the chart when the bar it is on goes away. */
export const TestFocusStaysWhenBarsGo = {
    name: 'Test: focus stays in the chart when the bar it is on goes away',
    render: () => <Shrinking />,
    play: async ({ canvasElement }) => {
        // jsdom draws no bars.
        if (navigator.userAgent.includes('jsdom')) return;
        const canvas = within(canvasElement);
        const press = async (keyCode, key) => {
            document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true }));
            await new Promise((done) => setTimeout(done, 100));
        };
        const container = await waitFor(() => {
            const found = canvasElement.querySelector('.highcharts-container');
            expect(found?.querySelectorAll('.highcharts-point').length).toBeGreaterThanOrEqual(5);
            return found;
        });
        container.focus();
        for (let step = 0; step < 4; step += 1) await press(39, 'ArrowRight');
        await waitFor(() => expect(document.activeElement.getAttribute('aria-label')).toContain('Week 5'));
        canvas.getByRole('button', { name: 'Three weeks' }).click();
        await waitFor(() => expect(document.activeElement.getAttribute('aria-label')).toContain('Week 3'));
        canvas.getByRole('button', { name: 'No weeks' }).click();
        // The reader is still in the chart, not back at the top of the page.
        await waitFor(() => expect(canvasElement.querySelector('[data-highcharts-chart]')).toContainElement(document.activeElement), { timeout: 3000 });
    },
};
