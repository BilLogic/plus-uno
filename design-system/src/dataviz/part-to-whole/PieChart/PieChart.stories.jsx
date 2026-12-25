import React from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { Heading } from '@/components';
import Highcharts from '@/dataviz/highchartsModules';
import PieChart from './PieChart';

export default {
    title: 'Data visualizations/Part-to-whole/Pie chart',
    component: PieChart,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        data: { control: 'object', description: 'Array of { name, y, color? }' },
        height: { control: 'number', description: 'Chart height in pixels' },
        showLegend: { control: 'boolean', description: 'Show legend' },
        sort: { control: 'boolean', description: 'Sort slices from most to least by default' },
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
    gap: 'var(--stack-xl)',
};

const captionStyle = {
    margin: 0,
    color: 'var(--ds-text-subtle)',
};

const subjectShareData = {
    data: [
        { name: 'Reading', y: 28 },
        { name: 'Math', y: 45 },
        { name: 'Science', y: 15 },
        { name: 'Writing', y: 8 },
        { name: 'Other', y: 4 },
    ],
};

export const Overview = {
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Sessions by subject</Heading>
                <p style={captionStyle}>
                    Slices sort from largest to smallest and label each share with tabular figures.
                </p>
                <PieChart {...subjectShareData} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelectorAll('.highcharts-container').length).toBe(1);
        });
        for (const label of canvasElement.querySelectorAll('.highcharts-data-label text')) {
            if (!label.textContent?.trim()) continue;
            const style = getComputedStyle(label);
            expect(style.fontFamily).toContain('Google Sans Flex');
            expect(style.fontVariantNumeric).toBe('tabular-nums');
        }
    },
};

export const Interactive = {
    args: {
        height: 400,
        showLegend: true,
        sort: true,
        data: [
            { name: 'Lincoln Middle', y: 40 },
            { name: 'Roosevelt K-8', y: 30 },
            { name: 'North High', y: 20 },
            { name: 'Oakwood Elementary', y: 10 },
        ],
    },
};

export const EmptyKeyboardNavigation = {
    name: 'Empty keyboard navigation',
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Empty chart</Heading>
                <PieChart data={[]} />
            </section>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Populated chart</Heading>
                <PieChart {...subjectShareData} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelectorAll('.highcharts-container').length).toBe(2);
        });

        const containers = canvasElement.querySelectorAll('.highcharts-container');

        // Tab 1: focus the empty chart
        await userEvent.tab();
        await expect(containers[0].parentElement, 'Tab reaches the empty chart').toContainElement(document.activeElement);
        const focused = document.activeElement;
        containers[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', keyCode: 39, bubbles: true }));
        containers[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', keyCode: 37, bubbles: true }));
        await expect(document.activeElement, 'an arrow key leaves focus where it was').toBe(focused);

        // Tab into the chart with data
        await userEvent.tab();
        await userEvent.tab();

        const populatedChart = Highcharts.charts.filter(Boolean).at(-1);
        expect(populatedChart).toBeDefined();

        // Highcharts highlights the first point on keyboard navigation init
        await waitFor(() => {
            expect(populatedChart.highlightedPoint).toBeDefined();
        });
        const firstPoint = populatedChart.highlightedPoint;

        // ArrowRight moves to the next point
        containers[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', keyCode: 39, bubbles: true }));
        await waitFor(() => {
            expect(populatedChart.highlightedPoint).toBeDefined();
            expect(populatedChart.highlightedPoint).not.toBe(firstPoint);
        });
    },
};
