import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BRAND, CATEGORICAL, SMART, toneByRank } from '@/dataviz/palette';
import { CHART_BAR_RADIUS, CHART_LINE_WIDTH_NUMBER, CHART_RADAR_FILL_OPACITY, CHART_TRACK_THICKNESS, CHART_LIST_LINE_HEIGHT, CHART_LEGEND_LINE_GAP } from '@/dataviz/chartTheme';
import { escapeHtml } from '@/dataviz/chartFormat';
import { CHROME } from '@/dataviz/palette';
import BarChart, { buildBarAxes } from './BarChart.jsx';
import BulletChart from '../BulletChart/BulletChart.jsx';
import ColumnRangeChart from '../ColumnRangeChart/ColumnRangeChart.jsx';
import DumbbellChart from '../DumbbellChart/DumbbellChart.jsx';
import LollipopChart from '../LollipopChart/LollipopChart.jsx';
import ParetoChart from '../ParetoChart/ParetoChart.jsx';
import RadarChart from '../RadarChart/RadarChart.jsx';
import SmartBarChart from '../SmartBarChart/SmartBarChart.jsx';
import StackedBarChart from '../StackedBarChart/StackedBarChart.jsx';

const capturedOptions = [];
vi.mock('@/dataviz/PlusChart', () => ({
    default: (props) => {
        capturedOptions.push(props.options);
        return React.createElement('div', { 'data-testid': 'plus-chart' });
    },
}));

const base = { categories: ['Math', 'Science', 'Art'] };

describe('buildBarAxes', () => {
    it('keeps the category names on xAxis for a horizontal chart, so the bars are labeled by name', () => {
        const { xAxis, yAxis } = buildBarAxes({ ...base, horizontal: true });
        expect(xAxis.categories).toEqual(base.categories);
        expect(yAxis.categories).toBeUndefined();
    });

    it('leaves value ticks to the axis: no fixed tick positions unless asked', () => {
        const { yAxis } = buildBarAxes({ ...base, horizontal: true });
        expect(yAxis.tickPositions).toBeUndefined();
        expect(yAxis.tickInterval).toBeUndefined();
    });

    it('reads the label switches and the max as drawn when horizontal', () => {
        const { xAxis, yAxis } = buildBarAxes({ ...base, horizontal: true, xAxisMax: 100, hideYAxisLabels: true });
        expect(xAxis.labels.enabled).toBe(false);
        expect(yAxis.labels.enabled).toBe(true);
        expect(yAxis.max).toBe(100);
    });

    it('keeps a column chart as before', () => {
        const { xAxis, yAxis } = buildBarAxes({ ...base, horizontal: false, yAxisMax: 80, yAxisLabel: 'Score' });
        expect(xAxis.categories).toEqual(base.categories);
        expect(yAxis.max).toBe(80);
        expect(yAxis.title.text).toBe('Score');
    });
});

describe('BarChart', () => {
    it('sorts categories from most to least by default and enters on the shared spring without animation props', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(BarChart, {
                categories: ['Math', 'Science', 'Art'],
                series: [{ name: 'Score', data: [50, 90, 70] }],
                horizontal: true,
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['Science', 'Art', 'Math']);
        expect(options.series[0].data).toEqual([90, 70, 50]);
        expect(options.plotOptions.series?.animation).not.toBe(false);
        expect(options.chart.animation).not.toBe(false);
    });

    it('keeps input order when sort={false} is passed for ordinal or temporal axes', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(BarChart, {
                categories: ['Mon', 'Tue', 'Wed'],
                series: [{ name: 'Sessions', data: [12, 24, 18] }],
                sort: false,
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['Mon', 'Tue', 'Wed']);
        expect(options.series[0].data).toEqual([12, 24, 18]);
    });
});

describe('Comparison family charts on the shared foundation', () => {
    it('BulletChart sorts most to least, uses BRAND and valueSpan without <b>', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(BulletChart, {
                categories: ['A', 'B'],
                data: [{ y: 60, target: 75 }, { y: 90, target: 85 }],
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['B', 'A']);
        expect(options.series[0].data.map((d) => d.y)).toEqual([90, 60]);
        expect(options.plotOptions.bullet.color).toBe(BRAND);
        expect(options.plotOptions.bullet.borderRadius).toEqual(CHART_BAR_RADIUS);
        expect(options.tooltip.pointFormat).not.toContain('<b>');
        expect(options.tooltip.pointFormat).toContain('plus-chart-value');
    });

    it('BulletChart draws no quality bands and keeps its value axis by default, with no axis title', () => {
        capturedOptions.length = 0;
        render(React.createElement(BulletChart, { categories: ['A'], data: [{ y: 60, target: 75 }] }));
        const options = capturedOptions.at(-1);
        expect(options.yAxis.plotBands).toEqual([]);
        expect(options.yAxis.max).toBe(100);
        expect(options.yAxis.title.text).toBeNull();
        expect(options.yAxis.labels?.enabled).not.toBe(false);
        expect(options.chart.inverted).toBe(true);
    });

    it('BulletChart draws the three quality bands when bands is true', () => {
        capturedOptions.length = 0;
        render(React.createElement(BulletChart, { categories: ['A'], data: [{ y: 60, target: 75 }], bands: true }));
        const options = capturedOptions.at(-1);
        expect(options.yAxis.plotBands).toHaveLength(3);
    });

    it('BulletChart takes its own scale, stands upright and names its unit when asked', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(BulletChart, {
                categories: ['Week 1', 'Week 2'],
                data: [{ y: 20, target: 40 }, { y: 42, target: 40 }],
                sort: false,
                max: 60,
                vertical: true,
                valueAxis: false,
                unit: 'min',
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.yAxis.plotBands).toEqual([]);
        expect(options.yAxis.max).toBe(60);
        expect(options.yAxis.labels.enabled).toBe(false);
        expect(options.chart.inverted).toBe(false);
        expect(options.tooltip.pointFormat).toContain(' of ');
        expect(options.tooltip.pointFormat).toContain(' min');
        expect(options.tooltip.pointFormat).not.toContain('target:');
    });

    it('ColumnRangeChart uses BRAND for its single series, CHART_BAR_RADIUS, and sorts by span (high - low) by default', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(ColumnRangeChart, {
                categories: ['High but narrow', 'Wide span'],
                data: [{ low: 50, high: 60 }, { low: 10, high: 45 }],
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['Wide span', 'High but narrow']);
        expect(options.series[0].data).toEqual([[10, 45], [50, 60]]);
        expect(options.series[0].color).toBe(BRAND);
        expect(options.plotOptions.columnrange.borderRadius).toEqual(CHART_BAR_RADIUS);
    });

    it('DumbbellChart uses CHART_LINE_WIDTH_NUMBER and sorts categories by gap (|high - low|) by default', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(DumbbellChart, {
                categories: ['High score, small gap', 'Big swing'],
                data: [{ low: 85, high: 90 }, { low: 80, high: 40 }],
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['Big swing', 'High score, small gap']);
        expect(options.series[0].data.map((d) => [d.low, d.high])).toEqual([[80, 40], [85, 90]]);
        expect(options.series[0].connectorWidth).toBe(CHART_LINE_WIDTH_NUMBER);
    });

    it('LollipopChart uses BRAND, valueSpan without <b>, and sorts categories by default', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(LollipopChart, {
                categories: ['A', 'B'],
                data: [42, 88],
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['B', 'A']);
        expect(options.series[0].data).toEqual([88, 42]);
        expect(options.series[0].color).toBe(BRAND);
        expect(options.tooltip.pointFormat).not.toContain('<b>');
        expect(options.tooltip.pointFormat).toContain('plus-chart-value');
    });

    it('ParetoChart always sorts categories most to least without a sort prop and rounds columns with CHART_BAR_RADIUS', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(ParetoChart, {
                categories: ['Minor', 'Major'],
                data: [15, 65],
            }),
        );
        const options = capturedOptions.at(-1);
        expect(ParetoChart.propTypes.sort).toBeUndefined();
        expect(options.xAxis.categories).toEqual(['Major', 'Minor']);
        expect(options.series[1].data).toEqual([65, 15]);
        expect(options.series[0].marker.lineColor).toBe(CHROME.separator);
        expect(options.series[0].marker.lineWidth).toBe(CHART_LINE_WIDTH_NUMBER);
        expect(options.plotOptions.column.borderRadius).toEqual(CHART_BAR_RADIUS);
        expect(options.yAxis[1].labels.style.fontVariantNumeric).toBe('tabular-nums');
    });

    it('RadarChart defaults to sort={false}, never colors axis label text with categoryColors, and reorders icons and colors via order when sort={true}', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(RadarChart, {
                categories: ['Math', 'Reading'],
                categoryColors: [SMART['mastering-content'], SMART.advocacy],
                series: [{ name: 'Score', data: [70, 90] }],
            }),
        );
        const defaultOptions = capturedOptions.at(-1);
        expect(defaultOptions.xAxis.categories).toEqual(['Math', 'Reading']);
        expect(defaultOptions.series[0].data).toEqual([70, 90]);
        expect(defaultOptions.plotOptions.area.fillOpacity).toBe(CHART_RADAR_FILL_OPACITY);
        expect(defaultOptions.plotOptions.area.fillOpacity).toBe(0.3);
        expect(defaultOptions.xAxis.labels.formatter).toBeUndefined();

        render(
            React.createElement(RadarChart, {
                categories: ['Math', 'Reading'],
                categoryIcons: ['fa-calculator', 'fa-book-open'],
                categoryColors: [SMART['mastering-content'], SMART.advocacy],
                series: [{ name: 'Score', data: [70, 90] }],
                sort: true,
            }),
        );
        const sortedOptions = capturedOptions.at(-1);
        expect(sortedOptions.xAxis.categories).toEqual(['Reading', 'Math']);
        expect(sortedOptions.series[0].data).toEqual([90, 70]);
        const iconHtml = sortedOptions.xAxis.labels.formatter.call({ pos: 0, value: 'Reading' });
        expect(iconHtml).toContain('fa-book-open');
        expect(iconHtml).toContain('var(--icon-md)');
        expect(iconHtml).toContain(SMART.advocacy);
        expect(iconHtml).not.toContain('14px');
        expect(sortedOptions.tooltip.pointFormat).not.toContain('<b>');
        expect(sortedOptions.tooltip.pointFormat).not.toMatch(/style="color:\{series\.color\}">[^●]/);
    });

    it('SmartBarChart uses CHART_BAR_RADIUS, sorts most to least by default without mutating color, and pairs sort={false} with toneByRank', () => {
        capturedOptions.length = 0;
        render(
            React.createElement(SmartBarChart, {
                data: [
                    { letter: 'C', height: '40%', color: BRAND },
                    { letter: 'A', height: '90%', color: BRAND },
                    { letter: 'B', height: '65%', color: BRAND },
                ],
            }),
        );
        const options = capturedOptions.at(-1);
        expect(options.xAxis.categories).toEqual(['A', 'B', 'C']);
        expect(options.series[1].data.map((d) => d.y)).toEqual([90, 65, 40]);
        expect(options.plotOptions.column.borderRadius).toEqual(CHART_BAR_RADIUS);
        expect(options.tooltip.pointFormat).not.toContain('<b>');

        render(
            React.createElement(SmartBarChart, {
                sort: false,
                data: toneByRank(
                    [
                        { letter: 'A', height: '50' },
                        { letter: 'B', height: '100' },
                        { letter: 'C', height: '75' },
                        { letter: 'D', height: '25' },
                        { letter: 'E', height: '0' },
                    ],
                    'blue',
                    (d) => parseFloat(d.height),
                ),
            }),
        );
        const ordinalOptions = capturedOptions.at(-1);
        expect(ordinalOptions.xAxis.categories).toEqual(['A', 'B', 'C', 'D', 'E']);
        expect(ordinalOptions.series[1].data[1].color).toBe('var(--chart-blue-boldest)');
        expect(ordinalOptions.series[1].data[4].color).toBe('var(--ds-background-accent-blue-subtle)');
    });

    it('StackedBarChart defaults to sort={false} for temporal dates, sorts by total height when sort={true}, and drops weight 300 and pointWidth 48', () => {
        capturedOptions.length = 0;
        const data = [
            { segments: [{ value: '20', height: '20%', color: CATEGORICAL[0] }] },
            { segments: [{ value: '50', height: '50%', color: CATEGORICAL[0] }] },
        ];
        render(
            React.createElement(StackedBarChart, {
                dates: ['Mon', 'Tue'],
                data,
            }),
        );
        const defaultOptions = capturedOptions.at(-1);
        expect(defaultOptions.xAxis.categories).toEqual(['Mon', 'Tue']);
        expect(defaultOptions.series[0].data.map((d) => d.y)).toEqual([20, 50]);
        expect(defaultOptions.plotOptions.column.pointWidth).toBeUndefined();
        expect(defaultOptions.plotOptions.column.dataLabels.style).toBeUndefined();

        render(
            React.createElement(StackedBarChart, {
                dates: ['School A', 'School B'],
                data,
                sort: true,
            }),
        );
        const sortedOptions = capturedOptions.at(-1);
        expect(sortedOptions.xAxis.categories).toEqual(['School B', 'School A']);
        expect(sortedOptions.series[0].data.map((d) => d.y)).toEqual([50, 20]);
    });
});

describe('BarChart as a list in a card', () => {
    const rows = {
        categories: ['Rowan <b>Petrakis</b>', 'Juno Achterberg'],
        series: [{ name: 'Sessions', data: [100, { y: 25, color: CATEGORICAL[1] }] }],
        horizontal: true,
        sort: false,
        showValueAxis: false,
        endLabels: ['2 of 2', '1 of 4'],
    };
    const renderRows = (props = {}) => {
        render(React.createElement(BarChart, { ...rows, ...props }));
        return capturedOptions.at(-1);
    };

    it('prints each row label whole, names in body text and end labels subtle', () => {
        const [names, ends] = renderRows().xAxis;
        expect(names.labels.style.whiteSpace).toBe('nowrap');
        expect(names.labels.style.color).toBe(CHROME.text);
        expect(ends.labels.style.whiteSpace).toBe('nowrap');
        expect(ends.labels.style.color).toBe(CHROME.textSubtle);
    });

    it('keeps the end labels out of the chart summary', () => {
        const options = renderRows();
        expect(options.xAxis[1].accessibility).toEqual({ enabled: false });
        expect(options.lang.accessibility.axis.xAxisDescriptionPlural).toMatch(/^The chart has 1 X axis/);
    });

    it('sets the bars\' thickness from pointWidth, and leaves it unset by default', () => {
        expect(renderRows({ pointWidth: CHART_TRACK_THICKNESS }).plotOptions.bar.pointWidth).toBe(CHART_TRACK_THICKNESS);
        expect(renderRows().plotOptions.bar.pointWidth).toBeUndefined();
        expect(renderRows().plotOptions.column.pointWidth).toBeUndefined();
    });

    it('reads each bar\'s value in words, escaped for the tooltip, and skips the plotted range', () => {
        const words = ['2 of 2 sessions', '1 of 4 <i>sessions</i>'];
        const options = renderRows({ pointDescriptions: words });
        const [series] = options.series;
        expect(series.data.map((d) => d.y)).toEqual([100, 25]);
        expect(series.data[1].color).toBe(CATEGORICAL[1]);
        expect(series.data.map((d) => d.custom.description)).toEqual(words);
        expect(series.data[1].custom.descriptionHtml).toBe('1 of 4 &lt;i&gt;sessions&lt;/i&gt;');
        expect(series.accessibility.point.valueDescriptionFormat).toBe('{xDescription}{separator}{point.custom.description}.');
        expect(series.tooltip.pointFormat).toContain('{point.custom.descriptionHtml}');
        expect(series.tooltip.pointFormat).not.toContain('{point.y}');
        expect(options.yAxis.accessibility).toEqual({ enabled: false });
    });

    it('leaves the tooltip, points and summary alone without descriptions', () => {
        const options = renderRows();
        expect(options.series[0].data).toEqual(rows.series[0].data);
        expect(options.series[0].tooltip).toBeUndefined();
        expect(options.yAxis.accessibility).toBeUndefined();
    });
});

describe('escapeHtml', () => {
    it('prints markup as text', () => {
        expect(escapeHtml('<img src=x onerror=alert(1)> & "q" \'s')).toBe('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;q&quot; &apos;s');
        expect(escapeHtml(3)).toBe('3');
    });
});

describe('StackedBarChart with a legend', () => {
    const answers = {
        dates: ['This week'],
        horizontal: true,
        showAxes: false,
        showLegend: true,
        height: 24,
        data: [{
            segments: [
                { name: 'Ahead <b>of</b> goal', value: 3, height: '25%', color: CATEGORICAL[0] },
                { name: 'On track', value: 5, height: '75%', color: CATEGORICAL[1] },
            ],
        }],
    };
    const legendLabel = (options, index) => options.legend.labelFormatter.call({
        name: options.series[index].name,
        options: options.series[index],
        chart: { chartWidth: 300, options: { chart: { spacing: [0, 0, 0, 0] } } },
    });

    it('counts each segment by its value, not its height, and escapes its name', () => {
        render(React.createElement(StackedBarChart, answers));
        const options = capturedOptions.at(-1);
        const first = legendLabel(options, 0);
        expect(first).toContain('<span>Ahead &lt;b&gt;of&lt;/b&gt; goal</span><span>3</span>');
        expect(first).not.toContain('<b>');
        expect(legendLabel(options, 1)).toContain('<span>On track</span><span>5</span>');
    });

    it('keeps the legend static: a click hides nothing and assistive tech gets no toggles', () => {
        render(React.createElement(StackedBarChart, answers));
        const { legend } = capturedOptions.at(-1);
        expect(legend.events.itemClick()).toBe(false);
        expect(legend.accessibility).toEqual({ enabled: false });
        expect(legend.itemStyle.cursor).toBe('default');
    });

    it('grows the chart by a line per segment under the bars\' height, the legend floating beneath', () => {
        render(React.createElement(StackedBarChart, answers));
        const { chart, legend } = capturedOptions.at(-1);
        expect(chart.height - chart.marginBottom).toBe(answers.height);
        expect(chart.marginBottom).toBeGreaterThan(0);
        expect(legend.floating).toBe(true);
        expect(legend.y).toBeGreaterThanOrEqual(answers.height);

        render(React.createElement(StackedBarChart, { ...answers, data: [{ segments: [...answers.data[0].segments, { name: 'Needs support', value: 4, height: '4', color: CATEGORICAL[2] }] }] }));
        const three = capturedOptions.at(-1).chart;
        expect(three.marginBottom - chart.marginBottom).toBe(CHART_LIST_LINE_HEIGHT + CHART_LEGEND_LINE_GAP);
    });

    it('rounds the bar at both ends with no axes, and draws the hairline on the segments, not the swatches', () => {
        render(React.createElement(StackedBarChart, answers));
        const options = capturedOptions.at(-1);
        expect(options.plotOptions.bar.borderRadius).toMatchObject({ where: 'all', scope: 'stack' });
        expect(options.plotOptions.bar.borderWidth).toBe(0);
        expect(options.series[0].data[0]).toMatchObject({ borderWidth: CHART_LINE_WIDTH_NUMBER });

        render(React.createElement(StackedBarChart, { ...answers, showAxes: true, showLegend: false }));
        expect(capturedOptions.at(-1).plotOptions.bar.borderRadius).toEqual(CHART_BAR_RADIUS);
    });
});
