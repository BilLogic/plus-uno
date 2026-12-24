import React from 'react';
import { expect, waitFor } from 'storybook/test';
import { Heading } from '@/components';
import DependencyWheel from './DependencyWheel';

export default {
    title: 'Data visualizations/Flow & relationships/Dependency wheel',
    component: DependencyWheel,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        data: { control: 'object', description: 'Array of [from, to, weight] connection rows' },
        height: { control: 'number', description: 'Chart height in pixels' },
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

const skillConnections = [
    ['Reading', 'Comprehension', 5],
    ['Reading', 'Vocabulary', 4],
    ['Writing', 'Grammar', 4],
    ['Writing', 'Vocabulary', 3],
    ['Math', 'Problem solving', 5],
    ['Math', 'Logic', 4],
    ['Comprehension', 'Critical thinking', 3],
    ['Problem solving', 'Critical thinking', 4],
    ['Logic', 'Critical thinking', 3],
];

export const Overview = {
    render: () => (
        <div style={stackStyle}>
            <section style={sectionStyle}>
                <Heading as="h3" size="sm">Skill interconnections</Heading>
                <p style={captionStyle}>
                    How reading, writing and math skills reinforce each other across tutoring sessions.
                </p>
                <DependencyWheel data={skillConnections} height={500} />
            </section>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelectorAll('.highcharts-container .highcharts-series').length).toBe(1);
        });
        const container = canvasElement.querySelector('.highcharts-container');
        const Highcharts = (await import('@/dataviz/highchartsModules')).default;
        const chart = Highcharts.charts.find((c) => c && c.container === container);
        const series = chart.series[0];
        expect(series.options.size).toBe('90%');
        const upperNodes = series.nodes.filter((n) => n.angle < 0 || n.angle > Math.PI);
        expect(upperNodes.length).toBeGreaterThan(0);
        const groupCTM = series.group.element.getScreenCTM();
        const centerPt = new DOMPoint(series.nodes[0].shapeArgs.x, series.nodes[0].shapeArgs.y).matrixTransform(groupCTM);
        const outerEdgePt = new DOMPoint(series.nodes[0].shapeArgs.x + series.nodes[0].shapeArgs.r, series.nodes[0].shapeArgs.y).matrixTransform(groupCTM);
        const outerRadiusScreen = Math.hypot(outerEdgePt.x - centerPt.x, outerEdgePt.y - centerPt.y);

        for (const node of series.nodes) {
            const textEl = node.dataLabel?.element?.querySelector('text') || node.dataLabel?.element;
            const textCTM = textEl.getScreenCTM();
            const numChars = textEl.getNumberOfChars();
            for (let i = 0; i < numChars; i++) {
                const pt = textEl.getStartPositionOfChar(i);
                const s = pt.matrixTransform(textCTM);
                const dist = Math.hypot(s.x - centerPt.x, s.y - centerPt.y);
                expect(dist, `${node.name} char ${i} outside ring`).toBeGreaterThan(outerRadiusScreen);
            }
        }
        for (const node of canvasElement.querySelectorAll('.highcharts-container text, .highcharts-container tspan')) {
            if (!node.textContent?.trim()) continue;
            const style = getComputedStyle(node);
            expect(style.fontFamily).toContain('Google Sans Flex');
            expect(style.fontWeight).toBe('500');
        }
    },
};

export const Phone = {
    render: () => (
        <div style={{ width: 375 }}>
            <DependencyWheel data={skillConnections} height={500} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelectorAll('.highcharts-container .highcharts-series').length).toBe(1);
        });
        const container = canvasElement.querySelector('.highcharts-container');
        const Highcharts = (await import('@/dataviz/highchartsModules')).default;
        const chart = Highcharts.charts.find((c) => c && c.container === container);
        const series = chart.series[0];

        const groupCTM = series.group.element.getScreenCTM();
        const centerPt = new DOMPoint(series.nodes[0].shapeArgs.x, series.nodes[0].shapeArgs.y).matrixTransform(groupCTM);
        const outerEdgePt = new DOMPoint(series.nodes[0].shapeArgs.x + series.nodes[0].shapeArgs.r, series.nodes[0].shapeArgs.y).matrixTransform(groupCTM);
        const outerRadiusScreen = Math.hypot(outerEdgePt.x - centerPt.x, outerEdgePt.y - centerPt.y);

        for (const node of series.nodes) {
            const textEl = node.dataLabel?.element?.querySelector('text') || node.dataLabel?.element;
            const textCTM = textEl.getScreenCTM();
            const numChars = textEl.getNumberOfChars();
            expect(numChars, `${node.name} full text rendered`).toBe(node.name.length);

            const pathEl = node.dataLabelPath?.element;
            expect(pathEl, `${node.name} dataLabelPath`).toBeDefined();
            const pathLength = pathEl.getTotalLength();
            const textLength = textEl.getComputedTextLength();
            expect(pathLength, `${node.name} path holds full text`).toBeGreaterThanOrEqual(textLength);

            for (let i = 0; i < numChars; i++) {
                const pt = textEl.getStartPositionOfChar(i);
                const s = pt.matrixTransform(textCTM);
                const dist = Math.hypot(s.x - centerPt.x, s.y - centerPt.y);
                expect(dist, `${node.name} char ${i} outside ring`).toBeGreaterThan(outerRadiusScreen);
            }
        }
    },
};

export const Interactive = {
    args: {
        height: 500,
        data: [
            ['Social-emotional', 'Relationship', 18],
            ['Social-emotional', 'Advocacy', 9],
            ['Mastering content', 'Technology tools', 12],
            ['Mastering content', 'Relationship', 7],
            ['Advocacy', 'Relationship', 11],
        ],
    },
};
