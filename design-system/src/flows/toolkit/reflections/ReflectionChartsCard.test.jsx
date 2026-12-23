import React from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { STATUS } from '@/dataviz/palette';
import { REFLECTIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import ReflectionChartsCard from './ReflectionChartsCard.jsx';

const capturedOptions = [];
vi.mock('@/dataviz/PlusChart', () => ({
    default: (props) => {
        capturedOptions.push(props.options);
        return React.createElement('div', { 'data-testid': 'plus-chart' });
    },
}));

const { pastWeek } = REFLECTIONS_PAGE.owed;

const goalSeries = (goals) => {
    render(<ReflectionChartsCard pastWeek={{ ...pastWeek, goals }} />);
    return capturedOptions.find((options) => options.series.some((s) => s.name === 'Ahead of goal')).series;
};

beforeEach(() => {
    capturedOptions.length = 0;
});

describe('Goal progress', () => {
    const FIXED = { 'Ahead of goal': STATUS.successBold, 'On track': STATUS.success, 'Needs support': STATUS.warning };

    it.each([
        ['two equal counts', { ahead: 3, onTrack: 4, needsSupport: 4 }],
        ['all equal', { ahead: 2, onTrack: 2, needsSupport: 2 }],
        ['a zero', { ahead: 0, onTrack: 4, needsSupport: 1 }],
        ['all zero', { ahead: 0, onTrack: 0, needsSupport: 0 }],
        ['ahead, on track, needs support', { ahead: 3, onTrack: 2, needsSupport: 1 }],
        ['ahead, needs support, on track', { ahead: 3, onTrack: 1, needsSupport: 2 }],
        ['on track, ahead, needs support', { ahead: 2, onTrack: 3, needsSupport: 1 }],
        ['on track, needs support, ahead', { ahead: 1, onTrack: 3, needsSupport: 2 }],
        ['needs support, ahead, on track', { ahead: 2, onTrack: 1, needsSupport: 3 }],
        ['needs support, on track, ahead', { ahead: 1, onTrack: 2, needsSupport: 3 }],
    ])('gives each answer one fixed color whatever its size: %s', (_, goals) => {
        const series = goalSeries(goals);
        expect(Object.fromEntries(series.map((s) => [s.name, s.color]))).toEqual(FIXED);
        expect(Object.fromEntries(series.map((s) => [s.name, s.data[0].color]))).toEqual(FIXED);
    });
});
