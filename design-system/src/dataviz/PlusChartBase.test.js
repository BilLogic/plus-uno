import React, { createRef } from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Highcharts from './highchartsModules';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import PlusChart from './PlusChart';
import chartTheme, {
    CHART_FILL_OPACITY,
    CHART_INACTIVE_OPACITY,
    CHART_LINE_WIDTH_NUMBER,
    CHART_LINK_OPACITY,
    CHART_LYING_AXIS_TICK_INTERVAL,
    CHART_OVERLAP_OPACITY,
} from './chartTheme';
import { BRAND, CATEGORICAL, CHROME, NEUTRAL, STATUS, hoveredColor } from './palette';
import WaterfallChart from './temporal/WaterfallChart/WaterfallChart';
import OrganizationChart from './flow-and-relationships/OrganizationChart/OrganizationChart';
import SankeyDiagram from './flow-and-relationships/SankeyDiagram/SankeyDiagram';
import ArcDiagram from './flow-and-relationships/ArcDiagram/ArcDiagram';
import DependencyWheel from './flow-and-relationships/DependencyWheel/DependencyWheel';
import BulletChart from './comparison/BulletChart/BulletChart';
import DumbbellChart from './comparison/DumbbellChart/DumbbellChart';
import HistogramChart from './distribution/HistogramChart/HistogramChart';
import PackedBubbleChart from './correlation/PackedBubbleChart/PackedBubbleChart';
import VennDiagram from './correlation/VennDiagram/VennDiagram';
import TreemapChart from './part-to-whole/TreemapChart/TreemapChart';

/** What every chart takes from the shared base, read on a real Highcharts chart. */
const h = React.createElement;
const withReducedMotion = (child) => h(MotionPreferenceContext.Provider, { value: true }, child);
const drawn = (options) => {
    const ref = createRef();
    const view = render(h(PlusChart, { ref, options }));
    return { chart: ref.current.chart, ...view };
};
const options = (chart, yAxis = {}) => ({
    ...chartTheme,
    chart: { ...chartTheme.chart, ...chart },
    yAxis: { ...chartTheme.yAxis, ...yAxis },
    series: [{ name: 'Score', data: [10, 60, 100] }],
});

describe('a value axis that lies flat', () => {
    it.each([['bar'], ['bullet', true], ['lollipop', true], ['dumbbell', true]])('spaces its numbers out and centers the last one: %s', (type, inverted) => {
        const { chart } = drawn(options({ type, inverted }));
        expect(chart.yAxis[0].options.tickPixelInterval).toBe(CHART_LYING_AXIS_TICK_INTERVAL);
        expect(chart.yAxis[0].options.labels.overflow).toBe('allow');
        expect(chart.yAxis[0].options.labels.style.color).toBe(chartTheme.yAxis.labels.style.color);
    });

    it('keeps the numbers of an upright value axis, and a chart\'s own choice', () => {
        const upright = drawn(options({ type: 'column' })).chart.yAxis[0].options;
        expect(upright.tickPixelInterval).toBe(72);
        expect(upright.labels.overflow).not.toBe('allow');
        expect(drawn(options({ type: 'bar' }, { tickPixelInterval: 40 })).chart.yAxis[0].options.tickPixelInterval).toBe(40);
    });
});

describe('a chart drawn before its font arrives', () => {
    const real = Object.getOwnPropertyDescriptor(document, 'fonts');
    const fontSet = () => {
        const fonts = new EventTarget();
        Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
        return (...families) => act(() => {
            fonts.dispatchEvent(Object.assign(new Event('loadingdone'), { fontfaces: families.map((family) => ({ family })) }));
        });
    };
    afterEach(() => {
        if (real) Object.defineProperty(document, 'fonts', real);
        else delete document.fonts;
    });
    const withFont = () => options({ type: 'column', style: { fontFamily: '"Google Sans Flex", sans-serif' } });

    it('measures its text again and is laid out once more', () => {
        const arrive = fontSet();
        const { chart } = drawn(withFont());
        const redraw = vi.spyOn(chart, 'redraw');
        chart.renderer.cache.stale = { width: 1, height: 1 };
        arrive('"Google Sans Flex"');
        expect(redraw).toHaveBeenCalledTimes(1);
        expect(chart.renderer.cache.stale).toBeUndefined();
    });

    it.each(['treemap', 'timeline'])('keeps the range a series gave its axis: %s', (type) => {
        const arrive = fontSet();
        const { chart } = drawn({ ...withFont(), yAxis: undefined, series: [{ type, data: [{ name: 'Math', value: 3 }, { name: 'Reading', value: 1 }] }] });
        const range = () => chart.axes.map(({ min, max }) => [min, max]);
        const before = range();
        arrive('Google Sans Flex');
        expect(range()).toEqual(before);
    });

    it('stays as it is for a font it does not use, and once it is gone', () => {
        const arrive = fontSet();
        const { chart, unmount } = drawn(withFont());
        const redraw = vi.spyOn(chart, 'redraw');
        arrive('Font Awesome 6 Free');
        expect(redraw).not.toHaveBeenCalled();
        unmount();
        expect(() => arrive('Google Sans Flex')).not.toThrow();
        expect(redraw).not.toHaveBeenCalled();
    });
});

describe('hover states on charts colored by level, sign, or type options', () => {
    const realGetBBox = window.SVGElement?.prototype?.getBBox;
    beforeEach(() => {
        if (window.SVGElement) {
            window.SVGElement.prototype.getBBox = function () {
                return { x: 0, y: 0, width: 20, height: 12 };
            };
        }
    });
    afterEach(() => {
        if (realGetBBox) window.SVGElement.prototype.getBBox = realGetBBox;
        else if (window.SVGElement) delete window.SVGElement.prototype.getBBox;
    });

    it('gives a gain in WaterfallChart its own hovered color, not the series loss hover color', () => {
        render(withReducedMotion(h(WaterfallChart, {
            categories: ['Start', 'Gain', 'Loss'],
            data: [100, 50, -30],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const gainPoint = chart.series[0].points[1];
        const lossPoint = chart.series[0].points[2];

        gainPoint.setState('hover');
        expect(gainPoint.graphic.element.getAttribute('fill')).toBe(hoveredColor(STATUS.success));

        lossPoint.setState('hover');
        expect(lossPoint.graphic.element.getAttribute('fill')).toBe(hoveredColor(STATUS.danger));
    });

    it('gives each level in OrganizationChart its own hovered color instead of series hover color', () => {
        render(withReducedMotion(h(OrganizationChart, {
            data: [
                ['Director', 'Lead Math'],
                ['Lead Math', 'Tutor A'],
            ],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400);
        const nodes = chart.series[0].nodes;
        const level0Node = nodes.find((n) => n.id === 'Director');
        const level1Node = nodes.find((n) => n.id === 'Lead Math');

        level0Node.setState('hover');
        expect(level0Node.graphic.element.getAttribute('fill')).toBe(hoveredColor(CATEGORICAL[0]));

        level1Node.setState('hover');
        expect(level1Node.graphic.element.getAttribute('fill')).toBe(hoveredColor(CATEGORICAL[1]));
    });

    it('gives BulletChart and HistogramChart brand hover instead of slot 1 hover', () => {
        render(withReducedMotion(h(BulletChart, {
            categories: ['Math'],
            data: [{ y: 80, target: 100 }],
        })));
        const bulletChart = Highcharts.charts.filter(Boolean).at(-1);
        bulletChart.setSize(400, 400);
        const bulletPoint = bulletChart.series[0].points[0];
        bulletPoint.setState('hover');
        expect(bulletPoint.graphic.element.getAttribute('fill')).toBe(hoveredColor(BRAND));

        render(withReducedMotion(h(HistogramChart, {
            data: [10, 20, 20, 30, 40],
        })));
        const histogramChart = Highcharts.charts.filter(Boolean).at(-1);
        histogramChart.setSize(400, 400, false);
        const histPoint = histogramChart.series[0].points[0];
        histPoint.setState('hover');
        expect(histPoint.graphic.element.getAttribute('fill')).toBe(hoveredColor(BRAND));
    });
});

describe('PackedBubbleChart group circles and bubbles', () => {
    it('paints group circle with its chart color at CHART_FILL_OPACITY and bubbles at CHART_OVERLAP_OPACITY', () => {
        render(withReducedMotion(h(PackedBubbleChart, {
            data: [
                {
                    name: 'Group 1',
                    data: [{ name: 'A', value: 100 }, { name: 'B', value: 50 }],
                },
                {
                    name: 'Group 2',
                    data: [{ name: 'C', value: 80 }],
                },
            ],
            splitSeries: true,
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const parentCircle = chart.series[0].parentNode.graphic.element;
        expect(parentCircle.getAttribute('fill')).toBe(CATEGORICAL[0]);
        expect(Number(parentCircle.getAttribute('opacity'))).toBe(CHART_FILL_OPACITY);

        const bubble = chart.series[0].points[0].graphic.element;
        expect(Number(bubble.getAttribute('fill-opacity'))).toBe(CHART_OVERLAP_OPACITY);
    });
});

describe('VennDiagram colors and edges', () => {
    it('colors single sets with CHART_FILL_OPACITY and 2px stroke in circle own color, and leaves overlaps with no fill', () => {
        render(withReducedMotion(h(VennDiagram, {
            data: [
                { sets: ['Math'], value: 10, name: 'Math' },
                { sets: ['Science'], value: 8, name: 'Science' },
                { sets: ['Math', 'Science'], value: 3, name: 'Math & Science' },
            ],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const set1 = chart.series[0].points[0].graphic.element;
        expect(set1.getAttribute('fill')).toBe(CATEGORICAL[0]);
        expect(set1.getAttribute('stroke')).toBe(CATEGORICAL[0]);
        expect(Number(set1.getAttribute('stroke-width'))).toBe(CHART_LINE_WIDTH_NUMBER);

        const overlap = chart.series[0].points[2].graphic.element;
        expect(overlap.getAttribute('fill')).toBe('none');
    });
});

describe('TreemapChart border styling', () => {
    it('uses CHROME.separator for borderColor and CHART_LINE_WIDTH_NUMBER for borderWidth', () => {
        render(withReducedMotion(h(TreemapChart, {
            data: [
                { name: 'Math', value: 50 },
                { name: 'Science', value: 30 },
            ],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const tile = chart.series[0].points[0].graphic.element;
        expect(tile.getAttribute('stroke')).toBe(CHROME.separator);
        expect(Number(tile.getAttribute('stroke-width'))).toBe(CHART_LINE_WIDTH_NUMBER);
    });
});

describe('OrganizationChart links and WaterfallChart step lines', () => {
    it('paints OrganizationChart links at full strength with no box outline', () => {
        render(withReducedMotion(h(OrganizationChart, {
            data: [
                ['Director', 'Lead Math'],
            ],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const node = chart.series[0].nodes[0].graphic.element;
        const borderWidth = Number(node.getAttribute('stroke-width') ?? 0);
        expect(borderWidth).toBe(0);

        const link = chart.series[0].points[0];
        expect(Number(link.graphic.element.getAttribute('opacity') ?? 1)).toBe(1);
        link.setState('inactive');
        expect(Number(link.graphic.element.getAttribute('opacity'))).toBe(CHART_INACTIVE_OPACITY);
    });

    it('paints SankeyDiagram links at CHART_LINK_OPACITY and inactive links at CHART_INACTIVE_OPACITY', () => {
        render(withReducedMotion(h(SankeyDiagram, {
            data: [
                ['A', 'X', 5],
                ['B', 'Y', 5],
            ],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const link = chart.series[0].points[0];
        const linkElem = link.graphic.element;
        const restOpacity = Number(linkElem.getAttribute('fill-opacity') ?? linkElem.getAttribute('opacity'));
        expect(restOpacity).toBe(CHART_LINK_OPACITY);

        link.setState('inactive');
        const inactiveOpacity = Number(linkElem.getAttribute('fill-opacity') ?? linkElem.getAttribute('opacity'));
        expect(inactiveOpacity).toBe(CHART_INACTIVE_OPACITY);

        render(withReducedMotion(h(ArcDiagram, {
            data: [
                ['A', 'B', 5],
                ['C', 'D', 5],
            ],
        })));
        const arcChart = Highcharts.charts.filter(Boolean).at(-1);
        arcChart.setSize(400, 400, false);
        const arcLink = arcChart.series[0].points[0];
        const arcLinkElem = arcLink.graphic.element;
        expect(Number(arcLinkElem.getAttribute('fill-opacity') ?? arcLinkElem.getAttribute('opacity'))).toBe(CHART_LINK_OPACITY);
        arcLink.setState('inactive');
        expect(Number(arcLinkElem.getAttribute('fill-opacity') ?? arcLinkElem.getAttribute('opacity'))).toBe(CHART_INACTIVE_OPACITY);
    });

    it('paints WaterfallChart step lines in CHROME.link', () => {
        render(withReducedMotion(h(WaterfallChart, {
            categories: ['Start', 'Change', 'End'],
            data: [100, -20, { isSum: true }],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const stepLines = chart.series[0].graph.element;
        expect(stepLines.getAttribute('stroke')).toBe(CHROME.link);
    });
});

describe('BulletChart target mark', () => {
    it('paints target mark with STATUS.success fill and 2px CHROME.surface border', () => {
        render(withReducedMotion(h(BulletChart, {
            categories: ['Math'],
            data: [{ y: 80, target: 100 }],
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);
        const target = chart.series[0].points[0].targetGraphic.element;
        expect(target.getAttribute('fill')).toBe(STATUS.success);
        expect(target.getAttribute('stroke')).toBe(CHROME.surface);
        expect(Number(target.getAttribute('stroke-width'))).toBe(CHART_LINE_WIDTH_NUMBER);
        expect(chart.series[0].options.targetOptions.height).toBe(3 + 2 * CHART_LINE_WIDTH_NUMBER);
    });
});

describe('DumbbellChart colors and legend entries', () => {
    it('paints low end with NEUTRAL, high end with BRAND, and renders one legend entry per end', () => {
        render(withReducedMotion(h(DumbbellChart, {
            categories: ['Math'],
            data: [{ low: 50, high: 90 }],
            lowLabel: 'Pre-test',
            highLabel: 'Post-test',
        })));
        const chart = Highcharts.charts.filter(Boolean).at(-1);
        chart.setSize(400, 400, false);

        expect(chart.series[0].color).toBe(BRAND);
        expect(chart.series[0].options.lowColor).toBe(NEUTRAL);

        const legendItems = chart.legend.allItems;
        expect(legendItems.length).toBe(2);
        expect(legendItems[0].name).toBe('Pre-test');
        expect(legendItems[0].color).toBe(NEUTRAL);
        expect(legendItems[1].name).toBe('Post-test');
        expect(legendItems[1].color).toBe(BRAND);

        expect(chart.options.plotOptions.dumbbell.grouping).toBe(false);
    });
});
