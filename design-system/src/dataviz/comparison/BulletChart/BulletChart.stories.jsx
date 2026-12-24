import React from 'react';
import { expect, waitFor } from 'storybook/test';
import { Heading } from '@/components';
import BulletChart from './BulletChart';

export default {
    title: 'Data visualizations/Comparison/Bullet chart',
    component: BulletChart,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        data: { control: 'object', description: 'Array of { y, target }' },
        categories: { control: 'object', description: 'Metric labels' },
        height: { control: 'number', description: 'Chart height in pixels' },
        sort: { control: 'boolean', description: 'Sort categories from most to least by default; pass false for ordinal or temporal axes' },
        bands: { control: 'boolean', description: 'Draw the danger, warning and success ranges behind the bars (off by default)' },
        max: { control: 'number', description: 'The top of the value scale' },
        vertical: { control: 'boolean', description: 'Stand the bars upright' },
        valueAxis: { control: 'boolean', description: "Show the value scale's numbers" },
        unit: { control: 'text', description: "The values' unit, shown in the tooltip" },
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

const kpiData = {
    categories: ['Session completion', 'Attendance', 'Reflection rate'],
    data: [
        { y: 78, target: 85 },
        { y: 92, target: 90 },
        { y: 64, target: 75 },
    ],
    height: 250,
};

export const Overview = {
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Program goals against targets</Heading>
                <p style={captionStyle}>
                    Shows each value against its target tick.
                </p>
                <BulletChart {...kpiData} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelector('.highcharts-container')).not.toBeNull();
        });
        expect(canvasElement.querySelectorAll('.highcharts-plot-band')).toHaveLength(0);
        for (const label of canvasElement.querySelectorAll('.highcharts-axis-labels text')) {
            if (!label.textContent?.trim()) continue;
            const style = getComputedStyle(label);
            expect(style.fontFamily).toContain('Google Sans Flex');
            expect(style.fontVariantNumeric).toBe('tabular-nums');
        }
        const target = canvasElement.querySelector('.highcharts-bullet-target');
        expect(Number(target.getAttribute('height'))).toBe(7);
    },
};

export const Interactive = {
    args: {
        categories: ['Attendance rate (%)'],
        data: [{ y: 86, target: 90 }],
        height: 120,
        sort: true,
    },
};

/** Bars against their targets on the values' own scale, upright, one column a week. */
export const OwnScale = {
    name: 'Own scale',
    args: {
        categories: ['Week 1', 'Week 2', 'Week 3'],
        data: [{ y: 40, target: 40 }, { y: 20, target: 40 }, { y: 14, target: 25 }],
        height: 160,
        sort: false,
        max: 60,
        vertical: true,
        valueAxis: false,
        unit: 'min',
    },
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(canvasElement.querySelector('.highcharts-bullet-target')).not.toBeNull());
        await expect(canvasElement.querySelectorAll('.highcharts-plot-band')).toHaveLength(0);
        await expect(canvasElement.querySelector('.highcharts-axis-title')).toBeNull();
        await expect(canvasElement.querySelectorAll('.highcharts-bullet-target')).toHaveLength(3);
    },
};

/** Asks for the three quality ranges behind the bars. */
export const WithBands = {
    name: 'With bands',
    args: {
        ...kpiData,
        bands: true,
    },
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelector('.highcharts-container')).not.toBeNull();
        });
        await expect(canvasElement.querySelectorAll('.highcharts-plot-band')).toHaveLength(3);
    },
};
