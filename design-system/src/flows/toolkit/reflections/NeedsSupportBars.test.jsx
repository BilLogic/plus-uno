import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { CHART_TRACK_THICKNESS } from '@/dataviz/chartTheme';
import { NeedsSupportBars } from './ReflectionsPage.jsx';

const capturedOptions = [];
vi.mock('@/dataviz/PlusChart', () => ({
    default: (props) => {
        capturedOptions.push(props.options);
        return React.createElement('div', { 'data-testid': 'plus-chart' });
    },
}));

describe('Students who need support', () => {
    const students = [{ name: 'Tamsin Oduya', sessions: 1, of: 4 }, { name: 'Bram Lindqvist', sessions: 2, of: 2 }];

    it("measures each bar against the student's own total, most sessions first", () => {
        render(<NeedsSupportBars students={students} />);
        const { xAxis, yAxis, series } = capturedOptions.at(-1);
        expect(xAxis[0].categories).toEqual(['Bram Lindqvist', 'Tamsin Oduya']);
        expect(series[0].data.map((d) => d.y)).toEqual([100, 25]);
        expect(yAxis.max).toBe(100);
        expect(xAxis[1].categories).toEqual(['2 of 2', '1 of 4']);
    });

    it('draws bars as thick as a progress bar', () => {
        render(<NeedsSupportBars students={students} />);
        expect(capturedOptions.at(-1).plotOptions.bar.pointWidth).toBe(CHART_TRACK_THICKNESS);
    });

    it('reads each bar as its count and total, not the share', () => {
        render(<NeedsSupportBars students={students} />);
        const [series] = capturedOptions.at(-1).series;
        expect(series.data.map((d) => d.custom.description)).toEqual(['2 of 2 sessions', '1 of 4 sessions']);
        expect(series.tooltip.pointFormat).not.toMatch(/point\.y|valueSuffix/);
    });
});
