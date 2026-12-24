import React from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Highcharts from './highchartsModules';
import Sparkline from './temporal/Sparkline/Sparkline';
import BarChart from './comparison/BarChart/BarChart';
import PieChart from './part-to-whole/PieChart/PieChart';
import OrganizationChart from './flow-and-relationships/OrganizationChart/OrganizationChart';
import SankeyDiagram from './flow-and-relationships/SankeyDiagram/SankeyDiagram';
import XRangeChart from './temporal/XRangeChart/XRangeChart';
import { pointDescription } from './chartFormat';

const h = React.createElement;
const lastChart = () => Highcharts.charts.filter(Boolean).at(-1);

describe('Chart accessibility and keyboard navigation', () => {
    describe('Sparkline keyboard and points', () => {
        it('has accessible points that can be navigated with arrow keys', () => {
                        render(
                h(Sparkline, {
                    label: 'Average score, last 7 weeks',
                    data: [64, 70, 68, 74, 77, 79, 82],
                    categories: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'],
                })
            );
            const sparkChart = lastChart();
            expect(sparkChart).toBeDefined();

            // All points should have graphics and be highlightable
            const points = sparkChart.series[0].points;
            expect(points.length).toBe(7);
            for (const pt of points) {
                expect(pt.graphic).toBeDefined();
            }

            // Keyboard navigation should walk through points
            expect(sparkChart.highlightAdjacentPoint(true)).toBeTruthy();
            expect(sparkChart.highlightedPoint).toBe(points[0]);
            expect(sparkChart.highlightAdjacentPoint(true)).toBeTruthy();
            expect(sparkChart.highlightedPoint).toBe(points[1]);
        });
    });

    describe('Name such as <Fractions> in BarChart', () => {
        it('renders category names containing angle brackets without stripping them', () => {
            const { container } = render(
                h(BarChart, {
                    categories: ['<Fractions>', 'Algebra', 'Geometry'],
                    series: [{ name: 'Scores', data: [85, 90, 75] }],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();

            // Check axis labels in DOM
            const axisLabels = [...container.querySelectorAll('.highcharts-axis-labels text')].map((el) => el.textContent);
            expect(axisLabels).toContain('<Fractions>');
        });

        it('preserves angle brackets in point names and descriptions across charts as plain text', () => {
            const { container: sankeyContainer } = render(
                h(SankeyDiagram, {
                    data: [['<Reading>', '<Fluency>', 5]],
                })
            );
            const sankeyChart = lastChart();
            expect(sankeyChart).toBeDefined();
            const point = sankeyChart.series[0].points[0];
            const desc = sankeyChart.accessibility?.getPointDescription
                ? sankeyChart.accessibility.getPointDescription(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toContain('<Reading>');
            expect(desc).toContain('<Fluency>');
            expect(desc).not.toContain('&lt;');
            expect(desc).not.toContain('&gt;');

            const rawData = [{ name: '<Fractions>', y: 10 }, { name: 'Algebra', y: 20 }];
            const { container: pieContainer } = render(
                h(PieChart, {
                    data: rawData,
                })
            );
            const pieChart = lastChart();
            const piePoint1 = pieChart.series[0].points.find((p) => p.y === 10);
            expect(piePoint1.name).toBe('<Fractions>');
            expect(piePoint1.dataLabel?.element?.textContent).toContain('<Fractions>');
            const pieAria = piePoint1.graphic?.element?.getAttribute('aria-label');
            expect(pieAria).toContain('<Fractions>');
            expect(pieAria).not.toContain('&lt;');
        });
    });

    describe('Points heard in words instead of IDs or raw timestamps', () => {
        it('describes sankey / flow points with words "from to to, weight"', () => {
            render(
                h(SankeyDiagram, {
                    data: [['Reading', 'Fluency', 5]],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.accessibility?.getPointDescription
                ? chart.accessibility.getPointDescription(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).not.toContain('highcharts-');
            expect(desc).toContain('Reading to Fluency, 5');
        });

        it('describes xrange points with formatted dates instead of raw millisecond timestamps', () => {
            const monday = Date.UTC(2026, 8, 7);
            const day = 24 * 60 * 60 * 1000;
            render(
                h(XRangeChart, {
                    categories: ['Tutor A'],
                    data: [{ start: monday, end: monday + day, y: 0, name: 'Lincoln Middle' }],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.accessibility?.getPointDescription
                ? chart.accessibility.getPointDescription(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).not.toMatch(/1,788,825,600,000|1788825600000/);
        });

        it('formats datetime axis points as dates even when timestamp is small', () => {
            const timestamp = 86400000 * 10; // 10 days after epoch, well below 1e11
            const pt = {
                x: timestamp,
                y: 42,
                series: {
                    chart: { series: [] },
                    xAxis: { isDatetimeAxis: true },
                },
            };
            const desc = pointDescription(pt);
            expect(desc).toContain('Jan 11, 1970');
            expect(desc).toContain('42');
        });
    });

    describe('Safe point iteration on series drawPoints', () => {
        it('does not throw when this.points is null or undefined on uninitialized series', () => {
            const dummySeries = {
                options: { marker: { enabled: true } },
                points: null,
                condemnedPoints: [],
                chart: { renderer: {} },
            };
            expect(() => {
                Highcharts.Series.prototype.drawPoints.call(dummySeries, []);
            }).not.toThrow();
        });
    });

    describe('All 41 charts: point descriptions and angle bracket names', () => {
        const CHARTS = Object.entries(import.meta.glob('./*/*/*.jsx', { eager: true }))
            .map(([path, module]) => [path.split('/').at(-1).replace('.jsx', ''), path.split('/').at(-2), module.default])
            .filter(([file, folder]) => file === folder && file !== 'DotRows');

        const SAMPLE_PROPS_BY_NAME = {
            BarChart: () => ({ categories: ['<Sample>'], series: [{ name: 'Scores', data: [10] }] }),
            BulletChart: () => ({ categories: ['<Sample>'], data: [{ y: 50, target: 70 }] }),
            ColumnRangeChart: () => ({ categories: ['<Sample>'], data: [{ low: 10, high: 20 }] }),
            DumbbellChart: () => ({ categories: ['<Sample>'], data: [{ low: 10, high: 20 }] }),
            LollipopChart: () => ({ categories: ['<Sample>'], data: [10] }),
            ParetoChart: () => ({ categories: ['<Sample>'], data: [10] }),
            RadarChart: () => ({ categories: ['<Sample>'], series: [{ name: 'Scores', data: [10] }] }),
            SmartBarChart: () => ({ data: [{ category: '<Sample>', value: 10 }] }),
            StackedBarChart: () => ({ data: [{ segments: [{ height: 10, label: '<Sample>' }] }], dates: ['D1'] }),
            BubbleChart: () => ({ data: [{ x: 1, y: 2, z: 3, name: '<Sample>' }] }),
            PackedBubbleChart: () => ({ data: [{ name: '<Sample>', value: 10 }] }),
            ScatterChart: () => ({ data: [{ x: 1, y: 2, name: '<Sample>' }] }),
            VennDiagram: () => ({ data: [{ sets: ['<Sample>'], value: 10 }] }),
            BoxPlotChart: () => ({ categories: ['<Sample>'], data: [{ low: 1, q1: 2, median: 3, q3: 4, high: 5 }] }),
            HeatmapChart: () => ({ xCategories: ['<Sample>'], yCategories: ['Y1'], data: [[0, 0, 10]] }),
            HistogramChart: () => ({ data: [1, 2, 3] }),
            VariwidthChart: () => ({ data: [['<Sample>', 10, 20]] }),
            ArcDiagram: () => ({ data: [['<From>', '<To>', 10]] }),
            DependencyWheel: () => ({ data: [['<From>', '<To>', 10]] }),
            FunnelChart: () => ({ data: [['<Sample>', 10]] }),
            NetworkGraph: () => ({ data: [['<From>', '<To>']] }),
            OrganizationChart: () => ({ data: [['<From>', '<To>']] }),
            SankeyDiagram: () => ({ data: [['<From>', '<To>', 10]] }),
            TreegraphChart: () => ({ data: [{ id: '<Root>' }, { id: '<Child>', parent: '<Root>' }] }),
            WordCloud: () => ({ data: [{ name: '<Sample>', weight: 10 }] }),
            DonutChart: () => ({ segments: [{ name: '<Sample>', value: 10 }] }),
            GaugeChart: () => ({ value: 75, label: '<Sample>' }),
            ParliamentChart: () => ({ data: [{ name: '<Sample>', y: 10 }] }),
            PieChart: () => ({ data: [{ name: '<Sample>', y: 10 }] }),
            PyramidChart: () => ({ data: [['<Sample>', 10]] }),
            SunburstChart: () => ({ data: [{ id: '<Root>', name: '<Root>' }, { id: '<Child>', parent: '<Root>', name: '<Child>', value: 10 }] }),
            TreemapChart: () => ({ data: [{ id: '<Root>', name: '<Root>' }, { id: '<Child>', parent: '<Root>', name: '<Child>', value: 10 }] }),
            AreaChart: () => ({ categories: ['<Sample>'], data: [{ name: 'Scores', data: [10] }] }),
            AreaRangeChart: () => ({ data: [[1, 2, 3]] }),
            ComboChart: () => ({ categories: ['<Sample>'], barData: [10], lineData: [5] }),
            LineChart: () => ({ categories: ['<Sample>'], data: [10] }),
            Sparkline: () => ({ label: '<Sample>', data: [10, 20] }),
            StreamgraphChart: () => ({ categories: ['<Sample>'], series: [{ name: 'Scores', data: [10] }] }),
            TimelineChart: () => ({ data: [{ name: '<Sample>', label: '<Sample>', description: 'Event' }] }),
            WaterfallChart: () => ({ categories: ['<Sample>'], data: [{ y: 10 }] }),
            XRangeChart: () => ({ categories: ['<Sample>'], data: [{ start: 1000, end: 2000, y: 0, name: '<Sample>' }] }),
        };

        it('has 41 Highcharts chart components', () => {
            expect(CHARTS.length).toBe(41);
        });

        it.each(CHARTS)('%s has accessible point description', (name, folder, Chart) => {
            const makeProps = SAMPLE_PROPS_BY_NAME[name];
            expect(makeProps, `sample props defined for ${name}`).toBeDefined();
            render(h(Chart, makeProps()));
            const chart = lastChart();
            expect(chart).toBeDefined();
            const points = chart.series.flatMap((s) => s.points || []);
            if (points.length > 0) {
                const pt = points[0];
                const desc = chart.options?.accessibility?.point?.descriptionFormatter
                    ? chart.options.accessibility.point.descriptionFormatter(pt)
                    : (pt.graphic?.element?.getAttribute('aria-label') || '');
                expect(desc, `${name} point description`).toBeTruthy();
                expect(desc, `${name} should not be raw highcharts ID`).not.toMatch(/^highcharts-[a-z0-9]+-\d+$/i);
            }
        });
    });
});
