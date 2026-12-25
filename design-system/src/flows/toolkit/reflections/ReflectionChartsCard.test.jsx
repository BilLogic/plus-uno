import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

    it('equal counts no longer share a color', () => {
        const series = goalSeries({ ahead: 3, onTrack: 4, needsSupport: 4 });
        const onTrack = series.find((s) => s.name === 'On track');
        const needsSupport = series.find((s) => s.name === 'Needs support');
        expect(onTrack.color).not.toBe(needsSupport.color);
    });
});

describe('Past week words', () => {
    const optionsOf = (seriesName) => capturedOptions.find((options) => options.series.some((s) => s.name === seriesName));
    const card = (title) => screen.getByRole('heading', { name: title }).closest('[data-testid="charts-card"]');

    beforeEach(() => {
        render(<ReflectionChartsCard pastWeek={pastWeek} />);
    });

    it.each(['Session ratings', 'Goal progress'])('%s prints its title and its chart, no other words', (title) => {
        expect(card(title)).toHaveTextContent(new RegExp(`^${title}$`));
    });

    it.each([
        ['Your rating', ['Your answer to "How did it go?"', '1 is Rough, 5 is Great.']],
        ['Ahead of goal', ['"Goal progress this week", one answer per student.', '11 answers across 5 reflections.']],
    ])('keeps the words taken off the card in the hover text and the spoken text: %s', (series, words) => {
        const { tooltip, accessibility } = optionsOf(series);
        const hover = document.createElement('div');
        hover.innerHTML = tooltip.footerFormat;
        for (const text of words) {
            expect(hover).toHaveTextContent(text);
            expect(accessibility.description).toContain(text);
        }
    });
});

describe('Needs support', () => {
    const students = [
        { name: 'Tamsin Oduya', sessions: [false, true, false, false] },
        { name: 'Bram Lindqvist', sessions: [true, true] },
    ];

    beforeEach(() => {
        render(<ReflectionChartsCard pastWeek={{ ...pastWeek, needsSupport: students }} />);
    });

    it('lists the most sessions first, each read as its count and total', () => {
        const chart = screen.getByRole('group', { name: 'Needs support' });
        expect(within(chart).getAllByRole('img').map((row) => row.getAttribute('aria-label'))).toEqual(['Bram Lindqvist, 2 of 2 sessions', 'Tamsin Oduya, 1 of 4 sessions']);
    });

    it('prints "By session" and the names, no other words', () => {
        const words = screen.getByRole('heading', { name: 'Needs support' }).closest('[data-testid="charts-card"]').cloneNode(true);
        words.querySelectorAll('.visually-hidden').forEach((hidden) => hidden.remove());
        expect(words.textContent).toBe('Needs supportBy sessionBram LindqvistTamsin Oduya');
    });

    it('keeps the words taken off the card in the hover text and the spoken text', async () => {
        const words = 'Same goal question, by student. Everyone else: on track or ahead.';
        const chart = screen.getByRole('group', { name: 'Needs support' });
        expect(within(chart).getByText(words)).toHaveClass('visually-hidden');
        await userEvent.tab();
        await userEvent.tab();
        const tip = await screen.findByRole('tooltip');
        expect(tip).toHaveTextContent('1 of 4 sessions');
        expect(tip).toHaveTextContent(words);
    });
});
