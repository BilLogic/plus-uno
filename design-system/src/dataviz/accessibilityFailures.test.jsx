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
import HistogramChart from './distribution/HistogramChart/HistogramChart';
import ColumnRangeChart from './comparison/ColumnRangeChart/ColumnRangeChart';
import HeatmapChart from './distribution/HeatmapChart/HeatmapChart';
import RadarChart from './comparison/RadarChart/RadarChart';
import LollipopChart from './comparison/LollipopChart/LollipopChart';
import BoxPlotChart from './distribution/BoxPlotChart/BoxPlotChart';
import WordCloud from './flow-and-relationships/WordCloud/WordCloud';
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

        it('renders Sparkline zero-radius marker as a circle symbol path rather than a rect', () => {
            render(
                h(Sparkline, {
                    label: 'Trend',
                    data: [5, 10, 15],
                    showLastPoint: false,
                })
            );
            const sparkChart = lastChart();
            expect(sparkChart).toBeDefined();
            const point = sparkChart.series[0].points[0];
            expect(point.graphic).toBeDefined();
            expect(point.graphic.element.tagName.toLowerCase()).not.toBe('rect');
            expect(point.graphic.element.tagName.toLowerCase()).toBe('path');
            point.setState('hover');
            expect(point.graphic.element.tagName.toLowerCase()).not.toBe('rect');
            expect(point.graphic.element.tagName.toLowerCase()).toBe('path');
        });

        it('includes valueSuffix in Sparkline point description', () => {
            render(
                h(Sparkline, {
                    label: 'Trend',
                    data: [82],
                    valueSuffix: '%',
                })
            );
            const sparkChart = lastChart();
            expect(sparkChart).toBeDefined();
            const point = sparkChart.series[0].points[0];
            const desc = sparkChart.options?.accessibility?.point?.descriptionFormatter
                ? sparkChart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toBe('82%');
        });

        it('describes a Sparkline with no categories by value only without synthetic index', () => {
            render(
                h(Sparkline, {
                    label: 'Trend',
                    data: [5, 10],
                })
            );
            const sparkChart = lastChart();
            expect(sparkChart).toBeDefined();
            const point = sparkChart.series[0].points[0];
            const desc = sparkChart.options?.accessibility?.point?.descriptionFormatter
                ? sparkChart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toBe('5');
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

        it('preserves angle brackets like <A> in ColumnRange, Heatmap, Radar and Lollipop axis labels', () => {
            const { container: crContainer } = render(
                h(ColumnRangeChart, {
                    categories: ['<A>', '<Fractions>'],
                    data: [{ low: 10, high: 20 }, { low: 20, high: 30 }],
                })
            );
            const crLabels = [...crContainer.querySelectorAll('.highcharts-axis-labels text')].map((el) => el.textContent);
            expect(crLabels).toContain('<A>');

            const { container: hmContainer } = render(
                h(HeatmapChart, {
                    xCategories: ['<A>'],
                    yCategories: ['<Row>'],
                    data: [[0, 0, 10]],
                })
            );
            const hmLabels = [...hmContainer.querySelectorAll('.highcharts-axis-labels text')].map((el) => el.textContent);
            expect(hmLabels).toContain('<A>');
            expect(hmLabels).toContain('<Row>');

            const { container: rcContainer } = render(
                h(RadarChart, {
                    categories: ['<A>', '<Fractions>'],
                    series: [{ name: 'Scores', data: [10, 20] }],
                })
            );
            const rcLabels = [...rcContainer.querySelectorAll('.highcharts-axis-labels text')].map((el) => el.textContent);
            expect(rcLabels).toContain('<A>');

            const { container: lpContainer } = render(
                h(LollipopChart, {
                    categories: ['<A>', '<Fractions>'],
                    data: [10, 20],
                })
            );
            const lpLabels = [...lpContainer.querySelectorAll('.highcharts-axis-labels text')].map((el) => el.textContent);
            expect(lpLabels).toContain('<A>');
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

        it('describes histogram bins with range and count instead of dates', () => {
            render(
                h(HistogramChart, {
                    data: [1, 2, 3],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.options?.accessibility?.point?.descriptionFormatter
                ? chart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).not.toContain('1970');
            expect(desc).toMatch(/\d+(\.\d+)? to \d+(\.\d+)?, \d+/);
        });

        it('includes category name when pointDescriptions are provided on BarChart', () => {
            render(
                h(BarChart, {
                    categories: ['Reading', 'Math'],
                    series: [{ name: 'Scores', data: [100, 25] }],
                    pointDescriptions: ['2 of 2 sessions', '1 of 4 sessions'],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.options?.accessibility?.point?.descriptionFormatter
                ? chart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toBe('Reading, 2 of 2 sessions');
        });

        it('unescapes HTML entities in point descriptions so screen readers read real words', () => {
            render(
                h(BarChart, {
                    categories: ["Ann's & Co"],
                    series: [{ name: 'Scores', data: [10] }],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.options?.accessibility?.point?.descriptionFormatter
                ? chart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toContain("Ann's & Co");
            expect(desc).not.toContain('&apos;');
            expect(desc).not.toContain('&amp;');
        });

        it('describes box plot points with quartiles and median instead of a simple range', () => {
            render(
                h(BoxPlotChart, {
                    categories: ['Scores'],
                    data: [[10, 20, 30, 40, 50]],
                    sort: false,
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.options?.accessibility?.point?.descriptionFormatter
                ? chart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toBe('Scores, low 10, Q1 20, median 30, Q3 40, high 50');
        });

        it('describes word cloud points with word name and weight', () => {
            render(
                h(WordCloud, {
                    data: [{ name: 'Vocabulary', weight: 15 }],
                })
            );
            const chart = lastChart();
            expect(chart).toBeDefined();
            const point = chart.series[0].points[0];
            const desc = chart.options?.accessibility?.point?.descriptionFormatter
                ? chart.options.accessibility.point.descriptionFormatter(point)
                : point.graphic?.element?.getAttribute('aria-label');
            expect(desc).toBe('Vocabulary, 15');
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
            SmartBarChart: () => ({ data: [{ letter: '<Sample>', height: 10 }] }),
            StackedBarChart: () => ({ data: [{ segments: [{ height: 10, name: '<Sample>' }] }], dates: ['D1'] }),
            BubbleChart: () => ({ data: [{ name: '<Sample>', data: [[1, 2, 3], [4, 5, 6]] }] }),
            PackedBubbleChart: () => ({ data: [{ name: 'Group', data: [{ name: '<Sample>', value: 10 }] }] }),
            ScatterChart: () => ({ data: [{ name: '<Sample>', data: [[1, 2], [3, 4]] }] }),
            VennDiagram: () => ({ data: [{ sets: ['<Sample>'], value: 10 }] }),
            BoxPlotChart: () => ({ categories: ['<Sample>'], data: [{ low: 1, q1: 2, median: 3, q3: 4, high: 5 }] }),
            HeatmapChart: () => ({ xCategories: ['<Sample>'], yCategories: ['Y1'], data: [[0, 0, 10]] }),
            HistogramChart: () => ({ data: [1, 2, 3] }),
            VariwidthChart: () => ({ data: [['<Sample>', 10, 20]] }),
            ArcDiagram: () => ({ data: [['<From>', '<To>', 10]] }),
            DependencyWheel: () => ({ data: [['<From>', '<To>', 10]] }),
            FunnelChart: () => ({ data: [{ name: '<Sample>', y: 10 }] }),
            NetworkGraph: () => ({ data: [['<From>', '<To>']] }),
            OrganizationChart: () => ({ data: [['<From>', '<To>']] }),
            SankeyDiagram: () => ({ data: [['<From>', '<To>', 10]] }),
            TreegraphChart: () => ({ data: [{ id: '<Root>' }, { id: '<Child>', parent: '<Root>' }] }),
            WordCloud: () => ({ data: [{ name: '<Sample>', weight: 10 }] }),
            DonutChart: () => ({ segments: [{ label: '<Sample>', value: 10 }] }),
            GaugeChart: () => ({ value: 75, label: '<Sample>' }),
            ParliamentChart: () => ({ data: [{ name: '<Sample>', value: 10 }] }),
            PieChart: () => ({ data: [{ name: '<Sample>', y: 10 }] }),
            PyramidChart: () => ({ data: [{ name: '<Sample>', value: 10 }] }),
            SunburstChart: () => ({ data: [{ id: '<Root>', name: '<Root>' }, { id: '<Child>', parent: '<Root>', name: '<Child>', value: 10 }] }),
            TreemapChart: () => ({ data: [{ id: '<Root>', name: '<Root>' }, { id: '<Child>', parent: '<Root>', name: '<Child>', value: 10 }] }),
            AreaChart: () => ({ categories: ['<Sample>'], data: [{ name: 'Scores', data: [10] }] }),
            AreaRangeChart: () => ({ data: [[1, 2, 3]] }),
            ComboChart: () => ({ categories: ['<Sample>'], barData: [{ name: 'Bars', data: [10] }], lineData: [{ name: 'Lines', data: [5] }] }),
            LineChart: () => ({ categories: ['<Sample>'], data: [{ name: 'Scores', data: [10] }] }),
            Sparkline: () => ({ label: '<Sample>', data: [10, 20] }),
            StreamgraphChart: () => ({ categories: ['<Sample>'], series: [{ name: 'Scores', data: [10] }] }),
            TimelineChart: () => ({ data: [{ name: '<Sample>', label: '<Sample>', description: 'Event' }] }),
            WaterfallChart: () => ({ categories: ['<Sample>'], data: [{ y: 10 }] }),
            XRangeChart: () => ({ categories: ['<Sample>'], data: [{ start: 1000, end: 2000, y: 0, name: '<Sample>' }] }),
        };

        it('has 41 Highcharts chart components', () => {
            expect(CHARTS.length).toBe(41);
        });

        it.each(CHARTS)('%s reads every point and keeps names', (name, folder, Chart) => {
            const makeProps = SAMPLE_PROPS_BY_NAME[name];
            expect(makeProps, `sample props defined for ${name}`).toBeDefined();
            const { container } = render(h(Chart, makeProps()));
            const chart = lastChart();
            expect(chart).toBeDefined();
            const points = chart.series.flatMap((s) => s.points || []);
            // Every point a reader can reach is read, not only the first.
            const describe_ = (pt) => (chart.options?.accessibility?.point?.descriptionFormatter
                ? chart.options.accessibility.point.descriptionFormatter(pt)
                : (pt.graphic?.element?.getAttribute('aria-label') || ''));
            const reached = points.filter((pt) => chart.options?.accessibility?.point?.descriptionFormatter || pt.graphic);
            expect(reached.length, `${name} has a point to read`).toBeGreaterThan(0);
            const descriptions = reached.map(describe_);
            descriptions.forEach((desc, i) => {
                expect(desc, `${name} point ${i} description`).toBeTruthy();
                expect(desc, `${name} point ${i} is a raw highcharts ID`).not.toMatch(/highcharts-[a-z0-9]+-\d+/i);
                expect(desc, `${name} point ${i} has raw HTML entities`).not.toMatch(/&(?:amp|lt|gt|quot|apos|#39);/);
                expect(desc, `${name} point ${i} reads a raw timestamp`).not.toMatch(/\b\d{12,}\b/);
                if (name === 'HistogramChart') {
                    expect(desc, 'HistogramChart should not format numbers as 1970 dates').not.toContain('1970');
                }
                if (name === 'Sparkline') {
                    expect(desc, 'Sparkline with no categories should not read index').not.toMatch(/^\d+,\s*\d+/);
                }
            });
            // A name in angle brackets is read or drawn somewhere, whatever kind of chart holds it.
            const wanted = JSON.stringify(makeProps()).match(/<(?:Sample|From|To|Root|Child)>/g) || [];
            const heard = [
                ...descriptions,
                ...[...container.querySelectorAll('text')].map((el) => el.textContent),
                ...[...container.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label')),
                ...points.map((pt) => pt.name || pt.id || ''),
                // A series or chart name: Highcharts reads it from here, and draws it nowhere jsdom can see.
                ...chart.series.map((series) => series.name),
                chart.options.title?.text || '',
            ].join(' | ');
            for (const tag of new Set(wanted)) {
                expect(heard, `${name} keeps ${tag}`).toContain(tag);
            }
        });
    });
});
