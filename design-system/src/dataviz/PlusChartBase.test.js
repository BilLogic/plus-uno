import React, { createRef } from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PlusChart from './PlusChart';
import chartTheme, { CHART_LYING_AXIS_TICK_INTERVAL } from './chartTheme';

/** What every chart takes from the shared base, read on a real Highcharts chart. */
const h = React.createElement;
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
