import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import CoachingPage, { FLOW_PATTERNS } from './CoachingPage.jsx';
import FlagsTable, { PART_PATTERNS, visibleRecordings } from './FlagsTable.jsx';
import {
    CAUGHT_UP_RECORDINGS,
    CAUGHT_UP_TOTALS,
    COACHING_TODAY,
    DECIDED_RECORDINGS,
    DEFAULT_FILTERS,
    OPEN_RECORDINGS,
    TOTALS,
} from './fixtures.js';

const PROPS = { recordings: OPEN_RECORDINGS, decided: DECIDED_RECORDINGS, totals: TOTALS, today: COACHING_TODAY };

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const table = () => screen.getByRole('table', { name: 'Flagged recordings' });
const bodyRows = () => within(table()).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);
const tutors = () => bodyRows().map((row) => row.cells[0].textContent);

describe('Flows › Admin › Coaching', () => {
    it('declares its patterns', () => {
        expect(FLOW_PATTERNS).toEqual(['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators', 'Notifications', 'Common actions']);
        expect(PART_PATTERNS).toEqual(['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions']);
    });

    it('opens on Coaching › Flags with the Coaching row selected in the Sidebar', () => {
        render(<CoachingPage {...PROPS} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
        expect(screen.getByText('Decide the moments the AI flagged in session recordings.')).toBeInTheDocument();
        const tabs = screen.getAllByRole('tab').map((tab) => tab.textContent);
        expect(tabs).toEqual(['Flags', 'Highlights', 'Feedback', 'Debrief']);
        expect(screen.getByRole('tab', { name: 'Flags' })).toHaveAttribute('aria-selected', 'true');
        const nav = screen.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByText('Coaching').closest('a, button')).toHaveAttribute('aria-current', 'page');
    });

    it('lists the 14 recordings in my scope, High first, then oldest session first', () => {
        render(<CoachingPage {...PROPS} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Flagged recordings' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Status: To review' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Scope: Mine · CMU, A to K' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Area: All' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Severity: All' })).toBeInTheDocument();
        expect(screen.getByText('14 of 70 recordings')).toBeInTheDocument();
        expect(screen.getByText('1–14 of 14 recordings')).toBeInTheDocument();
        expect(tutors().slice(0, 5)).toEqual(['Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Lena Fischer', 'Ada Ibrahim']);
        expect(screen.queryByRole('columnheader', { name: /Supervisor/ })).toBeNull();
        const first = bodyRows()[0];
        expect(first).toHaveTextContent('High');
        expect(first).toHaveTextContent('New');
        expect(first).toHaveTextContent('+2 more');
        expect(bodyRows()[3]).not.toHaveTextContent('New');
    });

    it('reports Start reviewing with the oldest High recording and goes nowhere', () => {
        const onStartReviewing = vi.fn();
        render(<CoachingPage {...PROPS} onStartReviewing={onStartReviewing} />);
        fireEvent.click(screen.getByRole('button', { name: 'Start reviewing' }));
        expect(onStartReviewing).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }));
        expect(screen.getByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
    });

    it('opens a recording in a floating Panel over the list, and closes it', async () => {
        const onReviewRecording = vi.fn();
        render(<CoachingPage {...PROPS} onReviewRecording={onReviewRecording} />);
        fireEvent.click(within(bodyRows()[0]).getByRole('button', { name: 'Lucas Ferreira' }));
        const panel = await screen.findByRole('complementary', { name: 'Lucas Ferreira' });
        expect(panel).toHaveTextContent('Session Nov 18 · flagged Nov 19 · 3 flags');
        expect(panel).toHaveTextContent('14:20');
        expect(panel).toHaveTextContent('“Come on, this is easy stuff” after a wrong answer.');
        expect(panel).toHaveTextContent('2 more flags in this recording. You decide them in order in the full review.');
        fireEvent.click(within(panel).getByRole('button', { name: 'Review recording' }));
        expect(onReviewRecording).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }));
        fireEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        expect(await screen.findByRole('complementary', { name: 'Ben Adler' })).toBeInTheDocument();
        fireEvent.click(within(screen.getByRole('complementary')).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        expect(table()).toBeInTheDocument();
    });

    it('shows every scope with a Supervisor column, and Reset filters returns to all tutors', () => {
        render(<CoachingPage {...PROPS} defaultFilters={{ scope: 'All tutors' }} />);
        expect(screen.getByRole('columnheader', { name: /Supervisor/ })).toBeInTheDocument();
        expect(bodyRows().length).toBe(15);
        expect(screen.getByText('1–15 of 23 recordings')).toBeInTheDocument();
        expect(bodyRows()[0].cells[3]).toHaveTextContent('You');
    });

    it('searches by tutor and resets', () => {
        const onSearchChange = vi.fn();
        render(<CoachingPage {...PROPS} onSearchChange={onSearchChange} />);
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'grace' } });
        expect(onSearchChange).toHaveBeenLastCalledWith('grace');
        expect(tutors()).toEqual(['Grace Kim']);
        expect(screen.getByText('1 of 70 recordings')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
        expect(screen.getByRole('button', { name: 'Scope: All tutors' })).toBeInTheDocument();
        expect(screen.getByRole('searchbox')).toHaveValue('');
        expect(screen.queryByText(/of 70 recordings$/)).toBeNull();
    });

    it('lists decided recordings with their decision', () => {
        render(<CoachingPage {...PROPS} defaultFilters={{ status: 'Decided' }} />);
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        expect(tutors()).toEqual(['Jordan Diaz', 'Iris Cohen', 'Laura Benning', 'Grace Kim', 'Lucas Ferreira', 'Ben Adler', 'Lena Fischer', 'Ada Ibrahim']);
        expect(bodyRows()[0]).toHaveTextContent('Excused');
        expect(bodyRows()[1]).toHaveTextContent('Not a violation');
        expect(screen.getByText('8 of 104 recordings')).toBeInTheDocument();
    });

    it('says when every recording in my scope is decided, and shows all tutors from there', () => {
        render(<CoachingPage {...PROPS} recordings={CAUGHT_UP_RECORDINGS} totals={CAUGHT_UP_TOTALS} />);
        expect(screen.getByText('You’re caught up')).toBeInTheDocument();
        expect(screen.getByText('Every recording in your scope (CMU, surnames A to K) is decided. 56 recordings wait in Dana Morris’s scope (CMU, L to Z).')).toBeInTheDocument();
        expect(screen.getByText('0 of 56 recordings')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'See all tutors' }));
        expect(screen.getByRole('button', { name: 'Scope: All tutors' })).toBeInTheDocument();
        expect(tutors()[0]).toBe('Paula Romero');
    });

    it('draws skeleton rows while loading, and Start reviewing waits', () => {
        render(<FlagsTable {...PROPS} status="loading" />);
        expect(screen.getByRole('button', { name: 'Start reviewing' })).toBeDisabled();
        expect(screen.queryByText('Lucas Ferreira')).toBeNull();
        expect(screen.queryByText(/of 70 recordings/)).toBeNull();
    });

    it('says the flags did not load, with Try again', () => {
        const onRetry = vi.fn();
        render(<FlagsTable {...PROPS} status="error" onRetry={onRetry} />);
        expect(screen.getByText('Flags didn’t load')).toBeInTheDocument();
        expect(screen.getByText('The recordings service didn’t respond. Decisions you saved are kept.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetry).toHaveBeenCalled();
    });

    it('exports as CSV from More actions and says so', async () => {
        const onExport = vi.fn();
        render(<CoachingPage {...PROPS} onExport={onExport} />);
        fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Export as CSV' }));
        expect(onExport).toHaveBeenCalled();
        expect(await screen.findByText('CSV exported')).toBeInTheDocument();
        expect(screen.getByText('Your scope, last 4 weeks.')).toBeInTheDocument();
    });

    it('filters in memory: scope, area, severity and search', () => {
        const all = { ...DEFAULT_FILTERS, scope: 'All tutors' };
        expect(visibleRecordings(PROPS, DEFAULT_FILTERS, '').length).toBe(14);
        expect(visibleRecordings(PROPS, all, '').length).toBe(23);
        expect(visibleRecordings(PROPS, { ...all, severity: 'High' }, '').map((r) => r.id)).toEqual(['m1', 'm2', 'm3', 'u1', 'o1']);
        expect(visibleRecordings(PROPS, { ...DEFAULT_FILTERS, area: 'Camera On' }, '').map((r) => r.id)).toEqual(['m7']);
        expect(visibleRecordings(PROPS, all, 'ZOE').map((r) => r.id)).toEqual(['o6']);
    });
});
