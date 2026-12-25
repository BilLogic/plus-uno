import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Heading } from '@/components';
import { CHART_BAR_HEIGHT } from '@/dataviz/chartTheme';
import { CATEGORICAL, STATUS } from '@/dataviz/palette';
import StackedBarChart from './StackedBarChart';

export default {
    title: 'Data visualizations/Comparison/Stacked bar chart',
    component: StackedBarChart,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        height: { control: 'number', description: 'Chart height in pixels' },
        dates: { control: 'object', description: 'Category labels' },
        data: { control: 'object', description: 'Array of { segments: [...] }' },
        sort: { control: 'boolean', description: 'Sort columns from most to least by total height; false by default because dates is a temporal axis' },
        horizontal: { control: 'boolean', description: 'Lay the bars on their side; false by default' },
        showAxes: { control: 'boolean', description: 'Draw the axes, their labels and grid lines; true by default' },
        showLegend: { control: 'boolean', description: 'Name each segment with its count in a legend; false by default' },
        note: { control: 'text', description: 'Words about the whole chart, at the end of every tooltip and in the screen-reader summary' },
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

const weeklyData = {
    height: 300,
    dates: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    data: [
        {
            segments: [
                { value: '10', color: CATEGORICAL[0], height: '20' },
                { value: '40', color: CATEGORICAL[1], height: '80' },
            ],
        },
        {
            segments: [
                { value: '20', color: CATEGORICAL[0], height: '40' },
                { value: '30', color: CATEGORICAL[1], height: '60' },
            ],
        },
        {
            segments: [
                { value: '15', color: CATEGORICAL[0], height: '30' },
                { value: '35', color: CATEGORICAL[1], height: '70' },
            ],
        },
        {
            segments: [
                { value: '25', color: CATEGORICAL[0], height: '50' },
                { value: '25', color: CATEGORICAL[1], height: '50' },
            ],
        },
        {
            segments: [
                { value: '5', color: CATEGORICAL[0], height: '10' },
                { value: '45', color: CATEGORICAL[1], height: '90' },
            ],
        },
    ],
};

export const Overview = {
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Weekly breakdown</Heading>
                <p style={captionStyle}>
                    Shows part-to-whole relationships across weekdays with contrasting segment labels.
                </p>
                <StackedBarChart {...weeklyData} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelector('.highcharts-container')).not.toBeNull();
        });
        for (const node of canvasElement.querySelectorAll('.highcharts-axis-labels text, .plus-chart-value')) {
            if (!node.textContent?.trim()) continue;
            const style = getComputedStyle(node);
            expect(style.fontFamily).toContain('Google Sans Flex');
            expect(style.fontVariantNumeric).toBe('tabular-nums');
            expect(style.fontWeight).toBe('500');
        }
    },
};

/** One total in a card: a week's goal answers, one segment per answer, named. */
const goalAnswers = {
    height: 120,
    dates: ['This week'],
    data: [
        {
            segments: [
                { name: 'Ahead of goal', value: 3, height: '3', color: STATUS.successBold },
                { name: 'On track', value: 5, height: '5', color: STATUS.success },
                { name: 'Needs support', value: 4, height: '4', color: STATUS.warning },
            ],
        },
    ],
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

/**
 * `horizontal` lays the stack on its side: the category label sits at the
 * start of its bar, set against it, rather than centered under a column.
 */
export const Horizontal = {
    render: () => <StackedBarChart {...goalAnswers} horizontal />,
    play: async ({ canvasElement }) => {
        const chart = await drawnChart(canvasElement);
        await expect(within(chart).getByText('Bar chart with 3 data series.')).toBeInTheDocument();
        const label = within(canvasElement).getByText('This week').closest('text');
        await expect(label).toHaveAttribute('text-anchor', 'end');
    },
};

/**
 * `showAxes={false}` drops both axes, their labels, ticks and grid lines,
 * and the chart's own inset, so one bar spans its card. Each segment keeps
 * its tooltip and its screen-reader label.
 */
export const WithoutAxes = {
    name: 'Without axes',
    render: () => <StackedBarChart {...goalAnswers} horizontal showAxes={false} />,
    play: async ({ canvasElement }) => {
        const chart = await drawnChart(canvasElement);
        await expect(canvasElement.querySelector('.highcharts-axis-labels')).toBeNull();
        await expect(drawnLines(canvasElement, '.highcharts-grid path')).toEqual([]);
        await expect(drawnLines(canvasElement, '.highcharts-axis-line')).toEqual([]);
        await expect(within(chart).getByText('Bar chart with 3 data series.')).toBeInTheDocument();
    },
};

/**
 * `showLegend` names each segment with its count, in stacking order, and
 * the counts leave the segments: the legend is their one home. Each line
 * runs the chart's width, the name at its start and the count at its end.
 */
export const WithLegend = {
    name: 'With legend',
    render: () => <StackedBarChart {...goalAnswers} height={CHART_BAR_HEIGHT} horizontal showAxes={false} showLegend />,
    play: async ({ canvasElement }) => {
        const chart = await drawnChart(canvasElement);
        // A static legend: no show/hide buttons for assistive tech, no pointer.
        await expect(within(chart).queryByRole('list', { name: /^Toggle series visibility/ })).toBeNull();
        await expect(within(chart).queryAllByRole('button', { name: /^Show / })).toEqual([]);
        const items = [...canvasElement.querySelectorAll('.highcharts-legend-item')];
        await expect(items.map((item) => item.textContent)).toEqual(['Ahead of goal3', 'On track5', 'Needs support4']);
        await expect(getComputedStyle(within(items[0]).getByText('Ahead of goal')).cursor).toBe('default');
        // Clicking a line hides nothing.
        await userEvent.click(within(items[0]).getByText('Ahead of goal'));
        await expect(canvasElement.querySelector('.highcharts-legend-item-hidden')).toBeNull();
        await userEvent.unhover(within(items[0]).getByText('Ahead of goal'));
        // Names at the start, counts flush to the chart's end edge, and the last line inside the
        // chart; boxes are only real in a browser.
        const box = canvasElement.querySelector('.highcharts-container').getBoundingClientRect();
        for (const item of items) {
            const count = within(item).getByText(/^\d+$/).getBoundingClientRect();
            if (count.width) await expect(Math.abs(box.right - count.right)).toBeLessThanOrEqual(1);
        }
        const last = items.at(-1).getBoundingClientRect();
        if (last.height) await expect(last.bottom, 'the legend fits the chart').toBeLessThanOrEqual(box.bottom);
        await expect(canvasElement.querySelector('.highcharts-data-label')).toBeNull();
        const swatches = [...canvasElement.querySelectorAll('.highcharts-legend-item .plus-chart-legend-swatch')];
        await expect(swatches.map((swatch) => swatch.style.background)).toEqual([STATUS.successBold, STATUS.success, STATUS.warning]);

        for (let i = 0; i < items.length; i++) {
            const swatch = swatches[i];
            const nameEl = within(items[i]).getByText(['Ahead of goal', 'On track', 'Needs support'][i]);
            const sBox = swatch.getBoundingClientRect();
            const nBox = nameEl.getBoundingClientRect();
            if (sBox.height) {
                const swatchCenter = (sBox.top + sBox.bottom) / 2;
                const nameCenter = (nBox.top + nBox.bottom) / 2;
                expect(Math.abs(swatchCenter - nameCenter)).toBeLessThanOrEqual(1);
            }
        }
    },
};

/**
 * `note` holds words about the whole chart that its card does not print: they
 * close every tooltip, and the screen-reader summary reads them.
 */
export const WithNote = {
    name: 'With note',
    render: () => <StackedBarChart {...goalAnswers} height={CHART_BAR_HEIGHT} horizontal showAxes={false} showLegend note="One answer per student." />,
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        await expect(within(canvasElement).getByText('One answer per student.')).toBeInTheDocument();
        // Points are drawn, and so reached, only in a browser. Focus opens the same tooltip as hover.
        if (!canvasElement.querySelector('.highcharts-point')) return;
        await userEvent.tab();
        await waitFor(() => expect(document.querySelector('.highcharts-tooltip-container .plus-chart-note')).toHaveTextContent('One answer per student.'));
    },
};

export const Interactive = {
    args: {
        height: 300,
        sort: false,
        dates: ['Jan', 'Feb', 'Mar'],
        data: [
            {
                segments: [
                    { value: '30', color: CATEGORICAL[0], height: '60' },
                    { value: '20', color: CATEGORICAL[1], height: '40' },
                ],
            },
            {
                segments: [
                    { value: '25', color: CATEGORICAL[0], height: '50' },
                    { value: '25', color: CATEGORICAL[1], height: '50' },
                ],
            },
            {
                segments: [
                    { value: '40', color: CATEGORICAL[0], height: '80' },
                    { value: '10', color: CATEGORICAL[1], height: '20' },
                ],
            },
        ],
    },
};
