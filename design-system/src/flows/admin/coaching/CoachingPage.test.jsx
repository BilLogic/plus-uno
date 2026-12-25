import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PageWidthContext } from '@/lib/pageWidth';
import CoachingPage, { FLOW_PATTERNS } from './CoachingPage.jsx';
import FlagsTable, { PART_PATTERNS, visibleRecordings } from './FlagsTable.jsx';
import {
    CAUGHT_UP_RECORDINGS,
    COACHING_TODAY,
    DECIDED_RECORDINGS,
    DEFAULT_FILTERS,
    ME,
    OPEN_RECORDINGS,
    SCOPE_OPTIONS,
    SCOPES,
} from './fixtures.js';

const PROPS = {
    recordings: OPEN_RECORDINGS,
    decided: DECIDED_RECORDINGS,
    today: COACHING_TODAY,
    supervisor: ME,
    scopes: SCOPES,
    scopeOptions: SCOPE_OPTIONS,
};

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const table = () => screen.getByRole('table', { name: 'Flagged recordings' });
const bodyRows = () => within(table()).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);
const tutors = () => bodyRows().map((row) => row.cells[0].textContent);
const count = () => screen.getByRole('status');

/** Opens a filter's list by its button name and picks an option. */
const pickFilter = async (name, option) => {
    fireEvent.click(screen.getByRole('button', { name }));
    fireEvent.click(await screen.findByRole('option', { name: option }));
    await waitFor(() => expect(screen.queryByRole('option', { name: option })).toBeNull());
};

describe('Flows › Admin › Coaching', () => {
    it('declares its patterns', () => {
        expect(FLOW_PATTERNS).toEqual(['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators', 'Notifications', 'Common actions']);
        expect(PART_PATTERNS).toEqual(['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions']);
    });

    it('backs every drawn total with rows: 70 to review (14 mine) and 104 decided (19 mine)', () => {
        expect(OPEN_RECORDINGS).toHaveLength(70);
        expect(OPEN_RECORDINGS.filter((r) => r.supervisor === ME)).toHaveLength(14);
        expect(DECIDED_RECORDINGS).toHaveLength(104);
        expect(DECIDED_RECORDINGS.filter((r) => r.supervisor === ME)).toHaveLength(19);
        expect(new Set(OPEN_RECORDINGS.map((r) => r.id)).size).toBe(70);
    });

    it('opens on Coaching › Flags in a page header, with no tabs for areas not built', () => {
        render(<CoachingPage {...PROPS} />);
        const title = screen.getByRole('heading', { level: 1, name: 'Coaching' });
        const header = title.closest('header');
        expect(header).toHaveClass('plus-page-header');
        expect(within(header).getByText('Decide the moments the AI flagged in session recordings.')).toBeInTheDocument();
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.queryByRole('tab')).toBeNull();
        const nav = screen.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByText('Coaching').closest('a, button')).toHaveAttribute('aria-current', 'page');
    });

    it('lists the 14 recordings in my scope, High first, then oldest session first', () => {
        render(<CoachingPage {...PROPS} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Flagged recordings' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'View: To review' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Area: All' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Severity: All' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Filters/ }), 'no Filter menu: three quick filters').toBeNull();
        expect(screen.queryByRole('status'), 'my tutors is where the page starts, not a filter').toBeNull();
        expect(screen.getByText('1–14 of 14 recordings')).toBeInTheDocument();
        expect(tutors().slice(0, 5)).toEqual(['Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Lena Fischer', 'Ada Ibrahim']);
        expect(screen.queryByRole('columnheader', { name: /Supervisor/ })).toBeNull();
        const first = bodyRows()[0];
        expect(first).toHaveTextContent('High');
        expect(first).toHaveTextContent('+2 more');
        expect(bodyRows()[3]).not.toHaveTextContent('New');
        expect(bodyRows()[0].cells[bodyRows()[0].cells.length - 1]).toHaveTextContent('Nov 18');
    });

    it('marks a flag from today New in the discovery appearance, its tip read once', () => {
        render(<CoachingPage {...PROPS} />);
        const moment = within(bodyRows()[0].cells[1]);
        const tag = moment.getByText('New').closest('.plus-status');
        expect(tag).toHaveClass('plus-status--discovery');
        const focusable = tag.closest('[tabindex="0"]');
        expect(focusable).toHaveAccessibleDescription('Flagged today, Thu Nov 19');
        const hint = document.getElementById(focusable.getAttribute('aria-describedby'));
        expect(hint, 'the hint is a description only, not text read again in the flow').toHaveAttribute('hidden');
    });

    it('reports Start reviewing with the oldest High recording and goes nowhere', () => {
        const onStartReviewing = vi.fn();
        render(<CoachingPage {...PROPS} onStartReviewing={onStartReviewing} />);
        fireEvent.click(screen.getByRole('button', { name: 'Start reviewing' }));
        expect(onStartReviewing).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }));
        expect(screen.getByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
    });

    it('opens a recording in a floating Panel over the list, and Close returns focus to its row', async () => {
        const onReviewRecording = vi.fn();
        render(<CoachingPage {...PROPS} onReviewRecording={onReviewRecording} />);
        const trigger = within(bodyRows()[0]).getByRole('button', { name: 'Lucas Ferreira' });
        trigger.focus();
        fireEvent.click(trigger);
        const panel = await screen.findByRole('complementary', { name: 'Lucas Ferreira' });
        expect(panel).toHaveTextContent('Session Nov 18 · flagged Nov 19 · 3 flags');
        expect(panel).toHaveTextContent('14:20');
        expect(panel).toHaveTextContent('2 more flags in this recording. You decide them in order in the full review.');
        fireEvent.click(within(panel).getByRole('button', { name: 'Review recording' }));
        expect(onReviewRecording).toHaveBeenCalledWith(expect.objectContaining({ id: 'm1' }));
        fireEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        const next = await screen.findByRole('complementary', { name: 'Ben Adler' });
        fireEvent.click(within(next).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        await waitFor(() => expect(within(bodyRows()[0]).getByRole('button', { name: 'Lucas Ferreira' })).toHaveFocus());
    });

    it('keeps the recording Panel header to its title and a plain Close, with plain Previous and Next at the start of the footer', async () => {
        render(<CoachingPage {...PROPS} />);
        fireEvent.click(within(bodyRows()[0]).getByRole('button', { name: 'Lucas Ferreira' }));
        const panel = await screen.findByRole('complementary', { name: 'Lucas Ferreira' });
        const header = panel.querySelector('.plus-panel-header');
        const footer = panel.querySelector('.plus-panel-footer');

        expect(within(header).getByRole('heading', { name: 'Lucas Ferreira' })).toBeInTheDocument();
        expect(within(header).getAllByRole('button')).toHaveLength(1);
        expect(within(header).getByRole('button', { name: 'Close' })).toHaveClass('plus-btn--subtle');
        expect(within(header).queryByRole('button', { name: 'Previous' })).toBeNull();
        expect(within(header).queryByRole('button', { name: 'Next' })).toBeNull();

        const buttons = within(footer).getAllByRole('button');
        expect(buttons.map((b) => b.getAttribute('aria-label') || b.textContent)).toEqual(['Previous', 'Next', 'Review recording']);
        expect(buttons[0]).toHaveClass('plus-btn--subtle');
        expect(buttons[1]).toHaveClass('plus-btn--subtle');
    });

    it('returns focus to the row on Escape', async () => {
        render(<CoachingPage {...PROPS} />);
        const trigger = within(bodyRows()[4]).getByRole('button', { name: 'Ada Ibrahim' });
        trigger.focus();
        fireEvent.click(trigger);
        const panel = await screen.findByRole('complementary', { name: 'Ada Ibrahim' });
        fireEvent.keyDown(within(panel).getByRole('button', { name: 'Close' }), { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        await waitFor(() => expect(within(bodyRows()[4]).getByRole('button', { name: 'Ada Ibrahim' })).toHaveFocus());
    });

    it('moves focus to Previous when Next reaches the last row', async () => {
        render(<CoachingPage {...PROPS} />);
        fireEvent.click(within(bodyRows()[12]).getByRole('button', { name: 'Nadia Farah' }));
        const panel = await screen.findByRole('complementary', { name: 'Nadia Farah' });
        const next = within(panel).getByRole('button', { name: 'Next' });
        next.focus();
        fireEvent.click(next);
        const last = await screen.findByRole('complementary', { name: 'Isaac Bloom' });
        expect(within(last).getByRole('button', { name: 'Next' })).toBeDisabled();
        await waitFor(() => expect(within(last).getByRole('button', { name: 'Previous' })).toHaveFocus());
    });

    it('follows the visible sort: Next opens the next row as sorted', async () => {
        render(<CoachingPage {...PROPS} />);
        fireEvent.click(within(table()).getByRole('button', { name: /^Tutor/ }));
        const sorted = [...OPEN_RECORDINGS.filter((r) => r.supervisor === ME).map((r) => r.tutor)]
            .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        expect(tutors()).toEqual(sorted);
        fireEvent.click(within(bodyRows()[0]).getByRole('button', { name: sorted[0] }));
        const panel = await screen.findByRole('complementary', { name: sorted[0] });
        expect(bodyRows()[0]).toHaveClass('plus-dynamic-table-row--highlighted');
        fireEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        expect(await screen.findByRole('complementary', { name: sorted[1] })).toBeInTheDocument();
        expect(bodyRows()[1]).toHaveClass('plus-dynamic-table-row--highlighted');
    });

    it('turns the page when Next steps past the last row on it', async () => {
        render(<CoachingPage {...PROPS} defaultFilters={{ scope: 'All tutors' }} />);
        expect(screen.getByText('1–15 of 70 recordings')).toBeInTheDocument();
        const last = bodyRows()[14];
        const name = last.cells[0].textContent;
        fireEvent.click(within(last).getByRole('button', { name }));
        const panel = await screen.findByRole('complementary', { name });
        fireEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        await waitFor(() => expect(screen.getByText('16–30 of 70 recordings')).toBeInTheDocument());
        const opened = bodyRows()[0];
        expect(opened).toHaveClass('plus-dynamic-table-row--highlighted');
        expect(screen.getByRole('complementary', { name: opened.cells[0].textContent })).toBeInTheDocument();
    });

    it('shows every scope with a Supervisor column, and no count while nothing is filtered', () => {
        render(<CoachingPage {...PROPS} defaultFilters={{ scope: 'All tutors' }} />);
        expect(screen.getByRole('columnheader', { name: /Supervisor/ })).toBeInTheDocument();
        expect(bodyRows().length).toBe(15);
        expect(bodyRows()[0].cells[3]).toHaveTextContent('You');
        expect(screen.getByRole('button', { name: 'Scope: All tutors' })).toBeInTheDocument();
        expect(screen.queryByRole('status'), 'no count while nothing is filtered').toBeNull();
        expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
    });

    it('filters with three labeled quick filters, Scope options described, and counts the rows left', async () => {
        const onFilterChange = vi.fn();
        render(<CoachingPage {...PROPS} onFilterChange={onFilterChange} />);
        fireEvent.click(screen.getByRole('button', { name: 'Scope: My tutors' }));
        expect(await screen.findByRole('option', { name: /^My tutors/ })).toHaveTextContent('CMU, surnames A to K · 28 tutors');
        expect(screen.getByRole('option', { name: /^All tutors/ })).toHaveTextContent('Sam R. and Dana Morris · 142 rostered');
        fireEvent.click(screen.getByRole('option', { name: /^All tutors/ }));
        await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
        expect(onFilterChange).toHaveBeenLastCalledWith({ status: 'To review', scope: 'All tutors', area: 'All', severity: 'All' });
        fireEvent.click(screen.getByRole('button', { name: 'Area: All' }));
        expect(await screen.findByRole('option', { name: 'All areas' })).toBeInTheDocument();
        fireEvent.keyDown(document.activeElement, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
        fireEvent.click(screen.getByRole('button', { name: 'Severity: All' }));
        expect(await screen.findByRole('option', { name: 'All severities' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('option', { name: 'High' }));
        await waitFor(() => expect(screen.queryByRole('option')).toBeNull());
        expect(onFilterChange).toHaveBeenLastCalledWith({ status: 'To review', scope: 'All tutors', area: 'All', severity: 'High' });
        expect(tutors()).toEqual(['Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Paula Romero', 'Nell Turner']);
        expect(count()).toHaveTextContent('5 of 70 recordings');
        expect(screen.getByRole('button', { name: 'Severity: High' })).toBeInTheDocument();
    });

    it('switches the view to Decided from the View select', async () => {
        render(<CoachingPage {...PROPS} />);
        await pickFilter('View: To review', 'Decided');
        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
    });

    it('searches by tutor, and Reset filters clears the search and filters but keeps my tutors', async () => {
        const onSearchChange = vi.fn();
        render(<CoachingPage {...PROPS} onSearchChange={onSearchChange} />);
        fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'grace' } });
        expect(onSearchChange).toHaveBeenLastCalledWith('grace');
        expect(tutors()).toEqual(['Grace Kim']);
        expect(count()).toHaveTextContent('1 of 14 recordings');
        expect(screen.queryByRole('button', { name: 'Reset filters' }), 'a search alone has its own clear').toBeNull();
        await pickFilter('Severity: All', 'High');
        fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
        expect(screen.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
        expect(screen.getByRole('searchbox')).toHaveValue('');
        expect(screen.queryByRole('columnheader', { name: /Supervisor/ })).toBeNull();
        expect(screen.getByText('1–14 of 14 recordings')).toBeInTheDocument();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('says when nothing matches, with one Reset filters', () => {
        render(<CoachingPage {...PROPS} />);
        fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'nobody' } });
        expect(screen.getByText('No results. Try other filters.')).toBeInTheDocument();
        expect(count()).toHaveTextContent('0 of 14 recordings');
        const resets = screen.getAllByRole('button', { name: 'Reset filters' });
        expect(resets).toHaveLength(1);
        fireEvent.click(resets[0]);
        expect(screen.getByRole('searchbox')).toHaveValue('');
        expect(screen.getByText('1–14 of 14 recordings')).toBeInTheDocument();
    });

    it('lists decided recordings with their decision', () => {
        render(<CoachingPage {...PROPS} defaultFilters={{ status: 'Decided' }} />);
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        expect(tutors().slice(0, 8)).toEqual(['Jordan Diaz', 'Iris Cohen', 'Laura Benning', 'Grace Kim', 'Lucas Ferreira', 'Ben Adler', 'Lena Fischer', 'Ada Ibrahim']);
        expect(bodyRows()[0]).toHaveTextContent('Excused');
        expect(bodyRows()[1]).toHaveTextContent('Not a violation');
        expect(screen.getByText('1–15 of 19 recordings')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'View: Decided' })).toBeInTheDocument();
    });

    it('says when every recording in my scope is decided, and shows all tutors from there', () => {
        render(<CoachingPage {...PROPS} recordings={CAUGHT_UP_RECORDINGS} />);
        expect(screen.getByText('You’re caught up')).toBeInTheDocument();
        expect(screen.getByText('Every recording in your scope (CMU, surnames A to K) is decided. 56 recordings wait in Dana Morris’s scope (CMU, L to Z).')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        const seeAll = screen.getByRole('button', { name: 'See all tutors' });
        expect(seeAll).toHaveClass('plus-btn--primary');
        fireEvent.click(seeAll);
        expect(screen.getByRole('columnheader', { name: /Supervisor/ })).toBeInTheDocument();
        expect(tutors()[0]).toBe('Paula Romero');
    });

    it('marks the list busy while it loads, with skeleton rows and no Start reviewing', () => {
        const { container } = render(<FlagsTable {...PROPS} status="loading" />);
        expect(container.querySelector('section[aria-busy="true"]')).not.toBeNull();
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        expect(screen.queryByText('Lucas Ferreira')).toBeNull();
        expect(screen.queryByText(/of 70 recordings/)).toBeNull();
    });

    it('says the flags did not load, with a primary Try again', () => {
        const onRetry = vi.fn();
        render(<FlagsTable {...PROPS} status="error" onRetry={onRetry} />);
        expect(screen.getByText('Flags didn’t load')).toBeInTheDocument();
        expect(screen.getByText('The recordings service didn’t respond. Decisions you saved are kept.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Start reviewing' })).toBeNull();
        const retry = screen.getByRole('button', { name: 'Try again' });
        expect(retry).toHaveClass('plus-btn--primary');
        expect(retry.querySelector('.fa-arrow-rotate-right, [data-icon="arrow-rotate-right"]')).not.toBeNull();
        fireEvent.click(retry);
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

    it('exports as CSV naming the active scope when viewing All tutors', async () => {
        const onExport = vi.fn();
        render(<CoachingPage {...PROPS} defaultFilters={{ scope: 'All tutors' }} onExport={onExport} />);
        fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Export as CSV' }));
        expect(onExport).toHaveBeenCalled();
        expect(await screen.findByText('CSV exported')).toBeInTheDocument();
        expect(screen.getByText('All tutors, last 4 weeks.')).toBeInTheDocument();
    });

    describe('when another supervisor decides a recording', () => {
        const GONE = 'This recording no longer needs a review';
        const without = (id) => OPEN_RECORDINGS.filter((r) => r.id !== id);
        const openBen = async () => {
            const view = render(<CoachingPage {...PROPS} />);
            fireEvent.click(screen.getByRole('button', { name: 'Ben Adler' }));
            await screen.findByRole('complementary', { name: 'Ben Adler' });
            return view;
        };

        it('says so when it went while the list was on its way', async () => {
            const { rerender } = await openBen();
            rerender(<CoachingPage {...PROPS} recordings={[]} status="loading" />);
            rerender(<CoachingPage {...PROPS} recordings={without('m2')} />);
            const panel = await screen.findByRole('complementary', { name: 'Ben Adler' });
            expect(within(panel).getByRole('heading', { name: GONE })).toBeInTheDocument();
        });

        it('keeps saying so while the list is fetched again', async () => {
            const { rerender } = await openBen();
            rerender(<CoachingPage {...PROPS} recordings={without('m2')} />);
            rerender(<CoachingPage {...PROPS} recordings={[]} status="loading" />);
            expect(screen.getByRole('heading', { name: GONE })).toBeInTheDocument();
        });

        it('after stepping to it, leads back to the next row', async () => {
            const { rerender } = render(<CoachingPage {...PROPS} />);
            fireEvent.click(screen.getByRole('button', { name: 'Lucas Ferreira' }));
            const first = await screen.findByRole('complementary', { name: 'Lucas Ferreira' });
            fireEvent.click(within(first).getByRole('button', { name: 'Next' }));
            await screen.findByRole('complementary', { name: 'Ben Adler' });
            rerender(<CoachingPage {...PROPS} recordings={without('m2')} />);
            fireEvent.click(await screen.findByRole('button', { name: 'Back to recordings' }));
            await waitFor(() => expect(within(table()).getByRole('button', { name: 'Elena Hayes' })).toHaveFocus());
        });
    });

    it('filters in memory: scope, area, severity and search, sessions on real dates', () => {
        const all = { ...DEFAULT_FILTERS, scope: 'All tutors' };
        const data = { recordings: OPEN_RECORDINGS, decided: DECIDED_RECORDINGS, supervisor: ME };
        expect(visibleRecordings(data, DEFAULT_FILTERS, '').length).toBe(14);
        expect(visibleRecordings(data, all, '').length).toBe(70);
        expect(visibleRecordings(data, { ...all, severity: 'High' }, '').map((r) => r.id)).toEqual(['m1', 'm2', 'm3', 'u1', 'o1']);
        expect(visibleRecordings(data, { ...DEFAULT_FILTERS, area: 'Camera on' }, '').map((r) => r.id)).toEqual(['m7']);
        expect(visibleRecordings(data, all, 'ZOE').map((r) => r.id)).toEqual(['o6']);
        expect(visibleRecordings(data, { ...DEFAULT_FILTERS, status: 'Decided' }, '', { key: 'session', order: 'ascending' })[0].id).toBe('d0');
    });
});

describe('FlagsTable on a narrow page', () => {
    it('gives View its own row, so Search keeps room beside Filter', () => {
        const { container } = render(
            <PageWidthContext.Provider value={{ width: 375, narrow: true }}>
                <FlagsTable recordings={OPEN_RECORDINGS} supervisor={ME} today={COACHING_TODAY} />
            </PageWidthContext.Provider>,
        );
        const view = screen.getByRole('button', { name: /^View:/ });
        expect(container.querySelector('.plus-section-row--views')).toContainElement(view);
        expect(container.querySelector('.plus-section-row--filters')).not.toContainElement(view);
    });
});
