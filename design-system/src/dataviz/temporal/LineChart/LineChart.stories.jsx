import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Heading } from '@/components';
import LineChart from './LineChart';

export default {
    title: 'Data visualizations/Temporal/Line chart',
    component: LineChart,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        xAxisLabel: { control: 'text', description: 'Label for the X axis' },
        yAxisLabel: { control: 'text', description: 'Label for the Y axis' },
        categories: { control: 'object', description: 'Array of X-axis period labels' },
        data: { control: 'object', description: 'Array of series { name, data, color, categories }' },
        height: { control: 'number', description: 'Chart height in pixels' },
        yDomain: { control: 'object', description: 'Optional [min, max] domain for the Y axis' },
        yTicks: { control: 'object', description: 'Optional explicit tick values for the Y axis' },
        sort: { control: 'boolean', description: 'Sort categories from most to least; false by default on temporal axes' },
        showLegend: { control: 'boolean', description: 'Show the legend; true by default' },
        xAxisLabelsAtEnds: { control: 'boolean', description: 'Label only the first and last points on the X axis, level; false by default' },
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

const usersData = {
    xAxisLabel: 'Month',
    yAxisLabel: 'Active students',
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    data: [
        { name: '2025', data: [100, 120, 140, 130, 150, 170] },
        { name: '2026', data: [130, 150, 160, 180, 200, 220] },
    ],
};

export const Overview = {
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Monthly active students</Heading>
                <p style={captionStyle}>
                    Tracks participation over time with a year-over-year comparison.
                </p>
                <LineChart {...usersData} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelector('.highcharts-container')).not.toBeNull();
        });
        for (const label of canvasElement.querySelectorAll('.highcharts-axis-labels text')) {
            if (!label.textContent?.trim()) continue;
            const style = getComputedStyle(label);
            expect(style.fontFamily).toContain('Google Sans Flex');
            expect(style.fontVariantNumeric).toBe('tabular-nums');
        }
    },
};

const ratingsData = {
    height: 200,
    categories: ['Nov 10', 'Nov 11', 'Nov 12', 'Nov 13', 'Nov 14', 'Nov 15', 'Nov 16', 'Nov 17'],
    data: [{ name: 'Your rating', data: [3, 4, 2, 4, 5, 3, 4, 5] }],
    yDomain: [1, 5],
    yTicks: [1, 3, 5],
};

/** Waits for the chart to draw, then returns its root. */
const drawnChart = async (canvasElement) => {
    await waitFor(() => {
        expect(canvasElement.querySelector('.highcharts-container')).not.toBeNull();
    });
    return canvasElement;
};

/** The category labels the X axis draws, left to right. */
const xAxisLabels = (canvasElement, categories) =>
    [...canvasElement.querySelectorAll('.highcharts-xaxis-labels text')]
        .filter((label) => categories.includes(label.textContent?.trim()));

/**
 * The chart keeps its accessible name and its screen-reader summary, the data
 * alternative that names its type and point count.
 */
const expectAccessibleChart = async (canvasElement, pointCount) => {
    const chart = within(canvasElement).getByRole('group', { name: /^Chart\b/ });
    await expect(within(chart).getByText(`Line chart with ${pointCount} data points.`)).toBeInTheDocument();
};

/**
 * One series needs no legend: `showLegend={false}` drops it, and the card
 * title names the line instead.
 */
export const WithoutLegend = {
    name: 'Without legend',
    render: () => <LineChart {...ratingsData} showLegend={false} />,
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('list', { name: /^Toggle series visibility/ })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Show Your rating' })).toBeNull();
        await expectAccessibleChart(canvasElement, ratingsData.categories.length);
    },
};

/**
 * A small chart in a card labels only its first and last points, level, so
 * the dates do not crowd or tilt.
 */
export const LabelsAtEnds = {
    name: 'Labels at ends',
    render: () => <LineChart {...ratingsData} xAxisLabelsAtEnds />,
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        const labels = xAxisLabels(canvasElement, ratingsData.categories);
        await expect(labels.map((label) => label.textContent)).toEqual(['Nov 10', 'Nov 17']);
        for (const label of labels) {
            await expect(label.getAttribute('transform') ?? '').not.toContain('rotate');
        }
        await expectAccessibleChart(canvasElement, ratingsData.categories.length);
    },
};

/**
 * `note` holds words about the whole chart that its card does not print: they
 * close every tooltip, and the screen-reader summary reads them.
 */
export const WithNote = {
    name: 'With note',
    render: () => <LineChart {...ratingsData} showLegend={false} note="1 is Rough, 5 is Great." />,
    play: async ({ canvasElement }) => {
        await drawnChart(canvasElement);
        await expect(within(canvasElement).getByText('1 is Rough, 5 is Great.')).toBeInTheDocument();
        // Points are drawn, and so hovered, only in a browser.
        const point = canvasElement.querySelector('.highcharts-point');
        if (!point) return;
        await userEvent.hover(point);
        await waitFor(() => expect(document.querySelector('.highcharts-tooltip-container .plus-chart-note')).toHaveTextContent('1 is Rough, 5 is Great.'));
        await userEvent.unhover(point);
    },
};

export const Interactive = {
    args: {
        xAxisLabel: 'Week',
        yAxisLabel: 'Sessions per week',
        categories: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6'],
        height: 300,
        sort: false,
        data: [
            { name: 'Lincoln Middle', data: [18, 25, 22, 40, 35, 50] },
            { name: 'Roosevelt K-8', data: [20, 18, 30, 28, 45, 42] },
        ],
    },
};
