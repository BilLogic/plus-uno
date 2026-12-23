import React from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Highcharts from './highchartsModules';
import HistogramChart from './distribution/HistogramChart/HistogramChart';
import NetworkGraph from './flow-and-relationships/NetworkGraph/NetworkGraph';
import LineChart from './temporal/LineChart/LineChart';
import PieChart from './part-to-whole/PieChart/PieChart';

const h = React.createElement;
const lastChart = () => Highcharts.charts.filter(Boolean).at(-1);

describe('HistogramChart with no data', () => {
    it('re-renders with no data several times without crashing, and survives empty -> data -> empty -> data', () => {
        const { rerender } = render(h(HistogramChart, { data: [] }));
        const chart = lastChart();
        expect(chart).toBeDefined();
        expect(chart.series[0].points.length).toBe(0);

        // Re-render empty several times (used to throw "Maximum call stack size exceeded")
        act(() => rerender(h(HistogramChart, { data: [] })));
        act(() => rerender(h(HistogramChart, { data: [] })));
        act(() => rerender(h(HistogramChart, { data: [] })));
        expect(chart.series[0].points.length).toBe(0);

        // Empty -> data
        act(() => rerender(h(HistogramChart, { data: [10, 20, 25, 30, 35, 40] })));
        expect(chart.series[0].points.length).toBeGreaterThan(0);

        // Data -> empty
        act(() => rerender(h(HistogramChart, { data: [] })));
        expect(chart.series[0].points.length).toBe(0);

        // Empty -> data
        act(() => rerender(h(HistogramChart, { data: [15, 25, 35, 45] })));
        expect(chart.series[0].points.length).toBeGreaterThan(0);
    });
});

describe('NetworkGraph with no data', () => {
    it('re-renders with no data several times without crashing, and survives empty -> data -> empty -> data', () => {
        const { rerender } = render(h(NetworkGraph, { data: [] }));
        const chart = lastChart();
        expect(chart).toBeDefined();
        const nodeCount = () => (chart.series[0].nodes || []).length;
        expect(nodeCount()).toBe(0);

        // Re-render empty several times (used to throw "Cannot read properties of undefined (reading 'forEach')")
        act(() => rerender(h(NetworkGraph, { data: [] })));
        act(() => rerender(h(NetworkGraph, { data: [] })));
        act(() => rerender(h(NetworkGraph, { data: [] })));
        expect(nodeCount()).toBe(0);

        // Empty -> data
        act(() => rerender(h(NetworkGraph, { data: [['A', 'B'], ['B', 'C']] })));
        expect(nodeCount()).toBe(3);

        // Data -> empty
        act(() => rerender(h(NetworkGraph, { data: [] })));
        expect(nodeCount()).toBe(0);

        // Empty -> data
        act(() => rerender(h(NetworkGraph, { data: [['X', 'Y']] })));
        expect(nodeCount()).toBe(2);
    });
});

describe('Arrow key on an empty chart', () => {
    it('does nothing instead of throwing Cannot read properties of undefined (reading "series")', () => {
        render(h(PieChart, { data: [] }));
        const chart = lastChart();
        expect(() => {
            chart.highlightAdjacentPoint(true);
        }).not.toThrow();
        expect(() => {
            chart.highlightAdjacentPoint(false);
        }).not.toThrow();
    });

    it.each([[true, 'first'], [false, 'last']])('starts from the nearest point when the %s series is empty', (next) => {
        const empty = { name: 'None yet', data: [] };
        const full = { name: 'Sessions', data: [3, 5] };
        render(h(LineChart, { categories: ['Mon', 'Tue'], data: next ? [empty, full] : [full, empty] }));
        const chart = lastChart();
        chart.highlightAdjacentPoint(next);
        expect(chart.highlightedPoint.y).toBe(next ? 3 : 5);
    });

    it('still walks points when the chart has data', () => {
        render(h(PieChart, { data: [{ name: 'A', y: 10 }, { name: 'B', y: 20 }], sort: false }));
        const chart = lastChart();
        expect(chart.highlightAdjacentPoint(true)).toBeTruthy();
        expect(chart.highlightedPoint).toBeDefined();
        expect(chart.highlightedPoint.name).toBe('A');

        expect(chart.highlightAdjacentPoint(true)).toBeTruthy();
        expect(chart.highlightedPoint.name).toBe('B');
    });
});

const EMPTY_PROPS_BY_NAME = {
    BarChart: () => ({ categories: [], series: [] }),
    RadarChart: () => ({ categories: [], series: [] }),
    ComboChart: () => ({ categories: [], barData: [], lineData: [] }),
    DonutChart: () => ({ segments: [] }),
    GaugeChart: () => ({ value: null }),
    HeatmapChart: () => ({ data: [], xCategories: [], yCategories: [] }),
};

// Every chart, exported from the barrel or not: `<family>/<Name>/<Name>.jsx`.
const CHARTS = Object.entries(import.meta.glob('./*/*/*.jsx', { eager: true }))
    .map(([path, module]) => [path.split('/').at(-1).replace('.jsx', ''), path.split('/').at(-2), module.default])
    // Dot rows is drawn in HTML, not by Highcharts, so none of this applies to it.
    .filter(([file, folder]) => file === folder && file !== 'DotRows');

describe('Every chart with no data', () => {
    it('finds all the charts', () => {
        expect(CHARTS.length).toBeGreaterThanOrEqual(41);
    });

    it.each(CHARTS)('%s survives its parent rendering again', (name, folder, Chart) => {
        const makeProps = EMPTY_PROPS_BY_NAME[name] ?? (() => ({ data: [] }));
        const { rerender } = render(h(Chart, makeProps()));
        act(() => rerender(h(Chart, makeProps())));
        act(() => rerender(h(Chart, makeProps())));
        const chart = lastChart();
        expect(chart).toBeDefined();
        expect(() => {
            chart.highlightAdjacentPoint(true);
            chart.highlightAdjacentPoint(false);
        }).not.toThrow();
    });
});
