import React from 'react';
import { composeStories } from '@storybook/react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TutorsPage, { attendanceAppearance, getExportModalContent } from './TutorsPage.jsx';
import { ALL_TUTORS, MY_TUTORS } from './fixtures.js';
import * as stories from '@/screens/admin/tutors/Tutors.stories.jsx';

const composed = composeStories(stories);

const SENT = { status: 'sent', tutorIds: ['dev-kapoor'] };

/** Longer than a screen reader's announcement waits before it is written. */
const settle = () => act(() => new Promise((resolve) => { setTimeout(resolve, 700); }));

/** Counts how often each text is written where a screen reader reads it out. */
const countAnnouncements = () => {
    const said = [];
    const observer = new MutationObserver((records) => {
        const written = new Set(records.map(({ target }) => target.parentElement?.closest('[aria-live]') ?? (target.matches?.('[aria-live]') ? target : null)));
        written.forEach((region) => { if (region?.textContent) said.push(region.textContent); });
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    return { heard: (text) => said.filter((words) => words.includes(text)).length, stop: () => observer.disconnect() };
};

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.MyTutors.load();
    document.body.innerHTML = '';
});

describe('Flows › Admin › Tutors › attendance marking', () => {
    it.each([
        [100, null],
        [90, null],
        [89, 'warning'],
        [61, 'warning'],
        [60, 'danger'],
        [0, 'danger'],
    ])('marks %i%% as %s', (value, expected) => {
        expect(attendanceAppearance(value)).toBe(expected);
    });

    it('shows each state in the sample list: plain 90, warning 70, danger 60', () => {
        render(<TutorsPage tutors={MY_TUTORS} />);
        expect(screen.getAllByText('90%')[0].closest('[class*="status-tag"], [class*="tag"]')).toBeNull();
        expect(screen.getByText('70%').closest('[class*="warning"]')).not.toBeNull();
        expect(screen.getByText('60%').closest('[class*="danger"]')).not.toBeNull();
    });
});

describe('Flows › Admin › Tutors', () => {
    describe('TutorsPage direct unit tests', () => {
        it('renders exactly one h1 heading titled "Tutors"', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Tutors');
        });

        it('renders Sidebar with Home, exactly one Inbox control, Slack, Training, Toolkit, Admin', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            const sidebarNav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(sidebarNav).getByRole('button', { name: 'Home' })).toBeInTheDocument();
            expect(screen.getAllByRole('button', { name: /Inbox/ })).toHaveLength(1);
            expect(within(sidebarNav).getByRole('link', { name: /Slack/ })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: /Lessons/ })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Onboarding' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Clips' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Sessions' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: /Tutors/ })).toBeInTheDocument();
        });

        it('renders the "Tutor list" section and table in default My tutors view', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Tutor list' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'View: My tutors' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Status: All' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Role: All' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Missing: All' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next session: All' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /University:/ })).toBeNull();

            const table = screen.getByRole('table', { name: 'Tutor list' });
            expect(table).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Ben Carter' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Amelia Blue' })).toBeInTheDocument();
        });

        it('filters Onboarding view to only the supervisor’s own onboarding tutors (exactly 3 rows)', async () => {
            render(<TutorsPage view="onboarding" tutors={ALL_TUTORS} />);
            expect(screen.getByRole('button', { name: 'View: Onboarding' })).toBeInTheDocument();
            expect(screen.getByRole('columnheader', { name: /Onboarding steps/ })).toBeInTheDocument();

            const table = screen.getByRole('table', { name: 'Tutor list' });
            // Header row + 3 data rows = 4 rows
            const rows = within(table).getAllByRole('row');
            expect(rows).toHaveLength(4);

            expect(screen.getByRole('link', { name: 'Caleb Fox' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Iris Eaton' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Will Fraser' })).toBeInTheDocument();

            expect(screen.getByText('11 of 15')).toBeInTheDocument();
            expect(screen.getByText('10 of 15')).toBeInTheDocument();
            expect(screen.getByText('4 of 15')).toBeInTheDocument();
            expect(screen.getByText('Sign-up opens at 15 of 15: 10 modules and 5 lessons.')).toBeInTheDocument();
        });

        it('shows All tutors view with University filter and default surname sort', async () => {
            render(<TutorsPage view="all-tutors" tutors={ALL_TUTORS} />);
            expect(screen.getByRole('button', { name: 'View: All tutors' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'University: All' })).toBeInTheDocument();

            const tutorCol = screen.getByRole('columnheader', { name: /Tutor/ });
            expect(tutorCol).toHaveAttribute('aria-sort', 'ascending');

            // Page 1 is sorted Leo Adair through Farah Haddad
            expect(screen.getByRole('link', { name: 'Leo Adair' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Farah Haddad' })).toBeInTheDocument();
            expect(screen.getByText(/1[–\-]25 of 140/)).toBeInTheDocument();
        });

        it('supports sorting by Tutor surname when clicking column header', async () => {
            render(<TutorsPage view="my-tutors" tutors={MY_TUTORS} />);
            const tutorCol = screen.getByRole('columnheader', { name: /Tutor/ });
            const sortBtn = within(tutorCol).getByRole('button');

            // By last name from the start, so Adair is first
            const rowsAsc = screen.getAllByRole('row');
            expect(within(rowsAsc[1]).getByRole('link', { name: 'Leo Adair' })).toBeInTheDocument();

            fireEvent.click(sortBtn);
            expect(tutorCol).toHaveAttribute('aria-sort', 'descending');
        });

        it('filters by Status', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            const statusBtn = screen.getByRole('button', { name: 'Status: All' });
            fireEvent.click(statusBtn);

            const inactiveOpt = screen.getByRole('option', { name: 'Inactive' });
            fireEvent.click(inactiveOpt);

            expect(screen.getByRole('button', { name: 'Status: Inactive' })).toBeInTheDocument();
            expect(screen.getByText('1 of 28 tutors')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Liam Brown' })).toBeInTheDocument();
            expect(screen.queryByRole('link', { name: 'Ben Carter' })).toBeNull();
        });

        it('filters by Role', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            const roleBtn = screen.getByRole('button', { name: 'Role: All' });
            fireEvent.click(roleBtn);

            const leadOpt = screen.getByRole('option', { name: 'Lead' });
            fireEvent.click(leadOpt);

            expect(screen.getByRole('button', { name: 'Role: Lead' })).toBeInTheDocument();
            expect(screen.getByText('4 of 28 tutors')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Amelia Blue' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Marcus Chen' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Daniel Ahn' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Sofia Bianchi' })).toBeInTheDocument();
        });

        it('filters by Next session', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            const nextBtn = screen.getByRole('button', { name: 'Next session: All' });
            fireEvent.click(nextBtn);

            const noneBookedOpt = screen.getByRole('option', { name: 'None booked' });
            fireEvent.click(noneBookedOpt);

            expect(screen.getByRole('button', { name: 'Next session: None booked' })).toBeInTheDocument();
            expect(screen.getByText('4 of 28 tutors')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Liam Brown' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Caleb Fox' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Iris Eaton' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Will Fraser' })).toBeInTheDocument();
        });

        it('filters by University in All tutors view', async () => {
            render(<TutorsPage view="all-tutors" tutors={ALL_TUTORS} />);
            const uniBtn = screen.getByRole('button', { name: 'University: All' });
            fireEvent.click(uniBtn);

            const pittOpt = screen.getByRole('option', { name: 'Pitt' });
            fireEvent.click(pittOpt);

            expect(screen.getByRole('button', { name: 'University: Pitt' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Zoe Adler' })).toBeInTheDocument();
            expect(screen.queryByRole('link', { name: 'Leo Adair' })).toBeNull();
        });

        it('renders 10 skeleton rows on Loading with no checkboxes', async () => {
            render(<TutorsPage status="loading" tutors={MY_TUTORS} />);
            const table = screen.getByRole('table', { name: 'Tutor list' });
            const rows = within(table).getAllByRole('row');
            // 1 header + 10 skeleton rows
            expect(rows).toHaveLength(11);
            expect(screen.queryByRole('checkbox')).toBeNull();
        });

        it('renders error state and retains filters when filter is applied', async () => {
            const onRetry = vi.fn();
            render(<TutorsPage status="error" defaultFilters={{ status: 'Inactive' }} tutors={MY_TUTORS} onRetry={onRetry} />);

            expect(screen.getByRole('heading', { level: 3, name: 'Tutors didn’t load' })).toBeInTheDocument();
            expect(screen.getByText('The list timed out. Your filters are kept.')).toBeInTheDocument();

            // Filters still shown
            expect(screen.getByRole('button', { name: 'Status: Inactive' })).toBeInTheDocument();

            const retryBtn = screen.getByRole('button', { name: 'Try again' });
            fireEvent.click(retryBtn);
            expect(onRetry).toHaveBeenCalled();
        });

        it('shows filtered empty state with Reset filters and no made-up body when filters match nobody', async () => {
            render(<TutorsPage tutors={MY_TUTORS} defaultFilters={{ status: 'Inactive', role: 'Lead' }} />);
            expect(screen.getByRole('heading', { level: 3, name: 'No match in My tutors' })).toBeInTheDocument();
            expect(screen.queryByText('No tutors found.')).toBeNull();
            expect(screen.queryByText('No tutors match the applied filters.')).toBeNull();

            const resetBtn = screen.getByRole('button', { name: 'Reset filters' });
            fireEvent.click(resetBtn);
            expect(screen.getByRole('link', { name: 'Ben Carter' })).toBeInTheDocument();
        });

        it('finds tutors by the school of their next session', () => {
            const there = ALL_TUTORS.filter((tutor) => tutor.nextSession.endsWith('· Garfield'));
            render(<TutorsPage view="all-tutors" tutors={ALL_TUTORS} defaultSearch="garfield" />);
            expect(screen.getByText(`${there.length} of 140 tutors`)).toBeInTheDocument();
        });

        it('shows search miss copy with no "your" in All tutors', async () => {
            render(<TutorsPage view="all-tutors" tutors={ALL_TUTORS} defaultSearch="NonexistentTutor" />);
            expect(screen.getByRole('heading', { level: 3, name: 'No match in All tutors' })).toBeInTheDocument();
            expect(screen.getByText('No name or next session’s school among the 140 tutors has “NonexistentTutor”.')).toBeInTheDocument();
            expect(screen.queryByText(/your 140 tutors/)).toBeNull();
        });

        it('calls onOpenTutor with tutor id when a tutor name is clicked', async () => {
            const onOpenTutor = vi.fn();
            render(<TutorsPage tutors={MY_TUTORS} onOpenTutor={onOpenTutor} />);
            const tutorLink = screen.getByRole('link', { name: 'Ben Carter' });
            fireEvent.click(tutorLink);
            expect(onOpenTutor).toHaveBeenCalledWith('ben-carter');
        });

        it('opens the tutor from anywhere on the row, and never from its checkbox or its word', () => {
            const onOpenTutor = vi.fn();
            const onRemind = vi.fn();
            render(<TutorsPage tutors={MY_TUTORS} onOpenTutor={onOpenTutor} onRemind={onRemind} />);
            const row = screen.getByRole('link', { name: 'Hugo Baker' }).closest('tr');
            fireEvent.click(within(row).getByRole('checkbox'));
            const remind = within(row).getByRole('button', { name: 'Remind Hugo Baker' });
            expect(remind).toHaveTextContent(/^Remind$/);
            fireEvent.click(remind);
            expect(onRemind).toHaveBeenCalledTimes(1);
            expect(onOpenTutor).not.toHaveBeenCalled();
            fireEvent.click(within(row).getByText('1 reflection · 1 recording'));
            expect(onOpenTutor).toHaveBeenCalledWith('hugo-baker');
        });

        it('calls onRemind with tutor id when row Remind button is clicked', async () => {
            const onRemind = vi.fn();
            render(<TutorsPage tutors={MY_TUTORS} onRemind={onRemind} />);
            const remindDev = screen.getByRole('button', { name: 'Remind Hugo Baker' });
            fireEvent.click(remindDev);
            expect(onRemind).toHaveBeenCalledWith('hugo-baker');
        });

        it('renders text values for attendance and next session without class-based assertions', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            expect(screen.getByText('70%')).toBeInTheDocument();
            expect(screen.getByText('60%')).toBeInTheDocument();
            expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
            expect(screen.getAllByText('90%').length).toBeGreaterThan(0);
            expect(screen.getAllByText('None yet').length).toBeGreaterThan(0);
            expect(screen.getByText('Fri 9:10 AM · Roosevelt')).toBeInTheDocument();
            expect(screen.getByText('Thu 2:10 PM · Garfield')).toBeInTheDocument();
        });

        it('renders tutor roles and statuses perceived by assistive tech and text', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);
            expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
            expect(screen.getByText('Inactive')).toBeInTheDocument();
            expect(screen.getByText('Pending')).toBeInTheDocument();

            // Lead role is indicated with a Lead tag
            const leads = screen.getAllByText('Lead');
            expect(leads.length).toBeGreaterThan(0);

            // Avoid matching the column header by looking in row data cells for the Tutor role
            const rows = screen.getAllByRole('row');
            // row[1] is Ben Carter, whose role is Tutor
            const roleCell = within(rows[1]).getAllByRole('cell')[3]; // cell 0: select, 1: name, 2: status, 3: role
            expect(roleCell).toHaveTextContent('Tutor');
        });
    });

    describe('Modal sentences (getExportModalContent)', () => {
        it('returns exact board sentences for selected mode with 3 tutors', () => {
            const content = getExportModalContent('selected', 3, 'My tutors');
            expect(content.firstSentence).toBe('A CSV file of the 3 tutors you selected.');
            expect(content.secondSentence).toBe('With the columns of this view: My tutors.');
        });

        it('handles single tutor in selected mode (not drawn on boards)', () => {
            const content = getExportModalContent('selected', 1, 'My tutors');
            expect(content.firstSentence).toBe('A CSV file of the 1 tutor you selected.');
            expect(content.secondSentence).toBe('With the columns of this view: My tutors.');
        });

        it('returns exact board sentences for list mode with no filters', () => {
            const content = getExportModalContent('list', 28, 'My tutors', {});
            expect(content.firstSentence).toBe('A CSV file of the 28 tutors in this list.');
            expect(content.secondSentence).toBe('It follows this view and its filters: My tutors, no filters on.');
        });

        it('handles single tutor in list mode (not drawn on boards)', () => {
            const content = getExportModalContent('list', 1, 'My tutors', {});
            expect(content.firstSentence).toBe('A CSV file of the 1 tutor in this list.');
        });

        it('formats active search in list mode (not drawn on boards)', () => {
            const content = getExportModalContent('list', 2, 'My tutors', {}, 'Dev');
            expect(content.secondSentence).toBe('It follows this view and its filters: My tutors, “Dev”.');
        });

        it('formats single and multiple filters in list mode (not drawn on boards)', () => {
            const statusContent = getExportModalContent('list', 3, 'My tutors', { status: 'Inactive' });
            expect(statusContent.secondSentence).toBe('It follows this view and its filters: My tutors, Status: Inactive.');

            const roleContent = getExportModalContent('list', 5, 'My tutors', { role: 'Lead' });
            expect(roleContent.secondSentence).toBe('It follows this view and its filters: My tutors, Role: Lead.');

            const missingContent = getExportModalContent('list', 5, 'My tutors', { missing: 'Any' });
            expect(missingContent.secondSentence).toBe('It follows this view and its filters: My tutors, Missing: Any.');

            const sessionContent = getExportModalContent('list', 2, 'My tutors', { nextSession: 'None booked' });
            expect(sessionContent.secondSentence).toBe('It follows this view and its filters: My tutors, Next session: None booked.');

            const uniContent = getExportModalContent('list', 14, 'All tutors', { university: 'Pitt' });
            expect(uniContent.secondSentence).toBe('It follows this view and its filters: All tutors, University: Pitt.');

            const multiContent = getExportModalContent(
                'list',
                1,
                'My tutors',
                { status: 'Active', missing: '1 recording' },
                'Dev'
            );
            expect(multiContent.secondSentence).toBe(
                'It follows this view and its filters: My tutors, “Dev”, Status: Active, Missing: 1 recording.'
            );
        });
    });

    describe('Remind Flag, selection bar, and Export Modal', () => {
        it('renders success Flag with normal appearance, and success icon', () => {
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    remindResult={{ status: 'sent', tutorIds: ['hugo-baker'] }}
                />
            );
            const flagTitle = screen.getByText('Reminder sent');
            const flag = flagTitle.closest('.plus-flag');
            expect(flag).toBeInTheDocument();
            expect(within(flag).getByText('To Hugo Baker in Slack')).toBeInTheDocument();
            expect(within(flag).getByRole('button', { name: 'Dismiss flag' })).toBeInTheDocument();
            expect(flag.querySelector('.plus-icon--color-success')).toBeInTheDocument();
        });

        it('renders success Flag for multiple tutors remind', () => {
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    remindResult={{ status: 'sent', tutorIds: ['hugo-baker', 'marcus-chen', 'evan-brooks'] }}
                />
            );
            const flagTitle = screen.getByText('Reminder sent');
            const flag = flagTitle.closest('.plus-flag');
            expect(flag).toBeInTheDocument();
            expect(within(flag).getByText('To 3 tutors in Slack')).toBeInTheDocument();
        });

        it('renders error Flag with normal appearance, and danger icon', () => {
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    remindResult={{ status: 'failed', tutorIds: ['hugo-baker'] }}
                />
            );
            const flagTitle = screen.getByText(/Reminder didn[’']t send/);
            const flag = flagTitle.closest('.plus-flag');
            expect(flag).toBeInTheDocument();
            expect(within(flag).getByText('Nothing was sent to Hugo Baker. Check your connection, then choose Remind again.')).toBeInTheDocument();
            expect(within(flag).getByRole('button', { name: 'Dismiss flag' })).toBeInTheDocument();
            expect(flag.querySelector('.plus-icon--color-danger')).toBeInTheDocument();
        });

        it('renders error Flag for multiple tutors failure', () => {
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    remindResult={{ status: 'failed', tutorIds: ['dev-kapoor', 'marcus-chen', 'evan-brooks'] }}
                />
            );
            const flagTitle = screen.getByText(/Reminder didn[’']t send/);
            const flag = flagTitle.closest('.plus-flag');
            expect(flag).toBeInTheDocument();
            expect(within(flag).getByText('Nothing was sent to the 3 tutors. Check your connection, then choose Remind again.')).toBeInTheDocument();
        });

        it('calls onDismissRemindResult when Dismiss flag button is clicked', () => {
            const onDismiss = vi.fn();
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    remindResult={{ status: 'sent', tutorIds: ['dev-kapoor'] }}
                    onDismissRemindResult={onDismiss}
                />
            );
            const dismissBtn = screen.getByRole('button', { name: 'Dismiss flag' });
            fireEvent.click(dismissBtn);
            expect(onDismiss).toHaveBeenCalledTimes(1);
        });

        it('keeps a failure Flag past the auto-close time', () => {
            vi.useFakeTimers();
            try {
                const onDismiss = vi.fn();
                render(
                    <TutorsPage
                        tutors={MY_TUTORS}
                        remindResult={{ status: 'failed', tutorIds: ['dev-kapoor'] }}
                        onDismissRemindResult={onDismiss}
                    />
                );
                expect(screen.getByText(/Reminder didn[’']t send/)).toBeInTheDocument();
                vi.advanceTimersByTime(20000);
                expect(onDismiss).not.toHaveBeenCalled();
                expect(screen.getByText(/Reminder didn[’']t send/)).toBeInTheDocument();
            } finally {
                vi.useRealTimers();
            }
        });

        it('renders selection bar and handles bulk Remind for those who owe, keeping rows selected', () => {
            const onRemindSelected = vi.fn();
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    defaultSelectedRowKeys={['ben-carter', 'amelia-blue', 'dev-kapoor']}
                    onRemindSelected={onRemindSelected}
                />
            );
            const bulkBar = screen.getByRole('columnheader', { name: /3 selected/ });
            expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
            const bulkRemind = within(bulkBar).getByRole('button', { name: 'Remind, 1' });
            const bulkExport = within(bulkBar).getByRole('button', { name: 'Export' });
            expect(bulkRemind).toBeInTheDocument();
            expect(bulkExport).toBeInTheDocument();

            fireEvent.click(bulkRemind);
            expect(onRemindSelected).toHaveBeenCalledWith(['dev-kapoor']);
            expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
        });

        it('offers no Remind when nobody selected owes anything', () => {
            render(<TutorsPage tutors={MY_TUTORS} defaultSelectedRowKeys={['ben-carter', 'nina-becker', 'liam-brown']} />);
            const bulkBar = screen.getByRole('columnheader', { name: /3 selected/ });
            expect(within(bulkBar).queryByRole('button', { name: /^Remind/ })).toBeNull();
            expect(within(bulkBar).getByRole('button', { name: 'Export' })).toBeInTheDocument();
        });

        it('reads a Flag out once, though Add tutors opens over it and closes again', async () => {
            const { heard, stop } = countAnnouncements();
            try {
                render(<TutorsPage tutors={MY_TUTORS} addResult={{ type: 'multiple', status: 'success', title: '21 tutors added', body: 'Download the 3 skipped rows.', addedCount: 21, skippedCount: 3 }} />);
                const flag = screen.getByText('21 tutors added').closest('.plus-flag');
                await waitFor(() => expect(heard('21 tutors added')).toBe(1));
                for (let i = 0; i < 2; i += 1) {
                    fireEvent.click(screen.getByRole('button', { name: 'Add tutors' }));
                    const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });
                    await waitFor(() => expect(dialog).toContainElement(screen.getByText('21 tutors added')));
                    expect(screen.getByText('21 tutors added').closest('.plus-flag')).toBe(flag);
                    await settle();
                    fireEvent.click(within(dialog).getByRole('button', { name: 'Not now' }));
                    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
                    expect(screen.getByText('21 tutors added').closest('.plus-flag')).toBe(flag);
                    await settle();
                }
                expect(heard('21 tutors added')).toBe(1);
            } finally {
                stop();
            }
        }, 20000);

        it('keeps a Flag’s time running as Add tutors opens and closes', async () => {
            vi.useFakeTimers();
            try {
                const onDismissRemindResult = vi.fn();
                render(<TutorsPage tutors={MY_TUTORS} remindResult={SENT} onDismissRemindResult={onDismissRemindResult} />);
                const pass = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
                await pass(3000);
                fireEvent.click(screen.getByRole('button', { name: 'Add tutors' }));
                await pass(3000);
                fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
                await pass(1500);
                expect(onDismissRemindResult).not.toHaveBeenCalled();
                await pass(1000);
                expect(onDismissRemindResult).toHaveBeenCalledTimes(1);
                expect(onDismissRemindResult).toHaveBeenCalledWith(expect.objectContaining({ reason: 'timeout' }));
            } finally {
                vi.useRealTimers();
            }
        });

        it('shows Flags newest first, whichever came first', () => {
            const added = { type: 'single', status: 'success', title: 'Added Alex Chen', body: 'Alex gets an email invite to log in with Google.' };
            const removed = { name: 'Ben Carter', seats: 0 };
            const reminded = { status: 'sent', tutorIds: ['dev-kapoor'] };
            const again = { status: 'sent', tutorIds: ['marcus-chen'] };
            const titles = () => [...document.querySelectorAll('.plus-flag-title')].map((title) => title.textContent);
            const { rerender } = render(<TutorsPage tutors={MY_TUTORS} remindResult={reminded} />);
            rerender(<TutorsPage tutors={MY_TUTORS} remindResult={reminded} removeResult={removed} />);
            expect(titles()).toEqual(['Removed Ben Carter', 'Reminder sent']);
            rerender(<TutorsPage tutors={MY_TUTORS} remindResult={reminded} removeResult={removed} addResult={added} />);
            expect(titles()).toEqual(['Added Alex Chen', 'Removed Ben Carter', 'Reminder sent']);
            rerender(<TutorsPage tutors={MY_TUTORS} remindResult={again} removeResult={removed} addResult={added} />);
            expect(titles()).toEqual(['Reminder sent', 'Added Alex Chen', 'Removed Ben Carter']);
        });

        it.each([
            [2, '2 weekly seats go to fill-ins.'],
            [1, '1 weekly seat goes to a fill-in.'],
            [0, null],
        ])('says who was removed and where %i weekly seats go', (seats, line) => {
            render(<TutorsPage tutors={MY_TUTORS} removeResult={{ name: 'Ben Carter', seats }} />);
            const flag = screen.getByText('Removed Ben Carter').closest('.plus-flag');
            if (line) expect(within(flag).getByText(line)).toBeInTheDocument();
            else expect(within(flag).queryByText(/seat/)).toBeNull();
            expect(within(flag).queryByRole('button', { name: 'Undo' })).toBeNull();
        });

        it('retains selection when switching view', () => {
            render(
                <TutorsPage
                    tutors={ALL_TUTORS}
                    defaultSelectedRowKeys={['ben-carter', 'nina-becker', 'liam-brown']}
                />
            );
            const viewBtn = screen.getByRole('button', { name: 'View: My tutors' });
            fireEvent.click(viewBtn);
            const allTutorsOpt = screen.getByRole('option', { name: 'All tutors' });
            fireEvent.click(allTutorsOpt);

            const bulkBar = screen.getByRole('columnheader', { name: /3 selected/ });
            expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
        });

        it('counts and reminds only tutors in the list, and brings the others back with the search cleared', async () => {
            const onRemindSelected = vi.fn();
            // Both owe work: Remind counts only those who do.
            render(<TutorsPage tutors={MY_TUTORS} onRemindSelected={onRemindSelected} defaultSelectedRowKeys={['dev-kapoor', 'marcus-chen']} />);
            const search = screen.getByRole('searchbox');
            fireEvent.input(search, { target: { value: 'Dev Kapoor' } });
            expect(await screen.findByText('1 selected')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Remind, 1' }));
            expect(onRemindSelected).toHaveBeenLastCalledWith(['dev-kapoor']);
            fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
            fireEvent.input(search, { target: { value: '' } });
            fireEvent.click(await screen.findByRole('button', { name: 'Remind, 1' }));
            expect(onRemindSelected).toHaveBeenLastCalledWith(['marcus-chen']);
        });

        it('opens Export modal from header "..." menu and exports list', async () => {
            const onExport = vi.fn();
            render(<TutorsPage tutors={MY_TUTORS} onExport={onExport} />);

            const moreBtn = screen.getByRole('button', { name: 'More actions' });
            fireEvent.click(moreBtn);

            const exportMenuItem = await screen.findByRole('menuitem', { name: 'Export this list' });
            fireEvent.click(exportMenuItem);

            const dialog = await screen.findByRole('dialog', { name: 'Export tutors' });
            expect(within(dialog).getByText('A CSV file of the 28 tutors in this list.')).toBeInTheDocument();
            expect(within(dialog).getByText('It follows this view and its filters: My tutors, no filters on.')).toBeInTheDocument();

            // Focus moves to modal's Export button
            const exportBtn = within(dialog).getByRole('button', { name: 'Export' });
            expect(exportBtn).toHaveFocus();

            fireEvent.click(exportBtn);

            expect(onExport).toHaveBeenCalledTimes(1);
            const callArgs = onExport.mock.calls[0][0];
            expect(callArgs.tutorIds).toHaveLength(28);
            expect(callArgs.view).toBe('my-tutors');
            expect(callArgs.filters).toBeDefined();

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
            });
            await waitFor(() => {
                expect(moreBtn).toHaveFocus();
            });
        });

        it('reflects active filters in Export modal sentence and count', async () => {
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    defaultFilters={{ missing: 'Any' }}
                    defaultExportModal={{ open: true, mode: 'list' }}
                />
            );

            const dialog = await screen.findByRole('dialog', { name: 'Export tutors' });
            expect(within(dialog).getByText('A CSV file of the 5 tutors in this list.')).toBeInTheDocument();
            expect(within(dialog).getByText('It follows this view and its filters: My tutors, Missing: Any.')).toBeInTheDocument();
        });

        it('opens Export modal from bulk bar and exports selected rows returning focus to bar Export button', async () => {
            const onExport = vi.fn();
            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    defaultSelectedRowKeys={['dev-kapoor', 'marcus-chen', 'evan-brooks']}
                    onExport={onExport}
                />
            );

            const bulkBar = screen.getByRole('columnheader', { name: /3 selected/ });
            const exportBtn = within(bulkBar).getByRole('button', { name: 'Export' });
            fireEvent.click(exportBtn);

            const dialog = await screen.findByRole('dialog', { name: 'Export tutors' });
            expect(within(dialog).getByText('A CSV file of the 3 tutors you selected.')).toBeInTheDocument();
            expect(within(dialog).getByText('With the columns of this view: My tutors.')).toBeInTheDocument();

            // Modal moves focus to its Export button
            const confirmBtn = within(dialog).getByRole('button', { name: 'Export' });
            expect(confirmBtn).toHaveFocus();

            fireEvent.click(confirmBtn);

            expect(onExport).toHaveBeenCalledTimes(1);
            expect(onExport).toHaveBeenCalledWith({
                tutorIds: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
                view: 'my-tutors',
                filters: expect.any(Object),
            });

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
            });
            await waitFor(() => {
                expect(exportBtn).toHaveFocus();
            });
        });

        it('closes Export modal on Not now and returns focus to opener', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);

            const moreBtn = screen.getByRole('button', { name: 'More actions' });
            fireEvent.click(moreBtn);

            const exportMenuItem = await screen.findByRole('menuitem', { name: 'Export this list' });
            fireEvent.click(exportMenuItem);

            const dialog = await screen.findByRole('dialog', { name: 'Export tutors' });
            const notNowBtn = within(dialog).getByRole('button', { name: 'Not now' });
            fireEvent.click(notNowBtn);

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
            });
            await waitFor(() => {
                expect(moreBtn).toHaveFocus();
            });
        });

        it('closes Export modal on close button (×) and returns focus to opener', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);

            const moreBtn = screen.getByRole('button', { name: 'More actions' });
            fireEvent.click(moreBtn);

            const exportMenuItem = await screen.findByRole('menuitem', { name: 'Export this list' });
            fireEvent.click(exportMenuItem);

            const dialog = await screen.findByRole('dialog', { name: 'Export tutors' });
            const closeBtn = within(dialog).getByRole('button', { name: 'Close' });
            fireEvent.click(closeBtn);

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
            });
            await waitFor(() => {
                expect(moreBtn).toHaveFocus();
            });
        });

        it('renders in-place overlay making content behind inert', async () => {
            render(<TutorsPage tutors={MY_TUTORS} defaultExportModal={{ open: true, mode: 'list' }} />);

            const dialog = await screen.findByRole('dialog', { name: 'Export tutors' });
            expect(dialog).toBeInTheDocument();

            // The content behind is marked inert and aria-hidden
            const mainContent = document.querySelector('[inert]');
            expect(mainContent).toBeInTheDocument();
            expect(mainContent).toHaveAttribute('aria-hidden', 'true');
        });

        it('opens Add tutors modal from "Add tutors" button, calls onAddTutors, and marks background inert', async () => {
            const onAddTutors = vi.fn();
            render(<TutorsPage tutors={MY_TUTORS} onAddTutors={onAddTutors} />);

            const addBtn = screen.getByRole('button', { name: 'Add tutors' });
            fireEvent.click(addBtn);

            expect(onAddTutors).toHaveBeenCalledTimes(1);
            const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });
            expect(dialog).toBeInTheDocument();

            const mainContent = document.querySelector('[inert]');
            expect(mainContent).toBeInTheDocument();
            expect(mainContent).toHaveAttribute('aria-hidden', 'true');
        });

        it('closes Add tutors modal on "Not now" and returns focus to "Add tutors" button', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);

            const addBtn = screen.getByRole('button', { name: 'Add tutors' });
            fireEvent.click(addBtn);

            const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });
            const notNowBtn = within(dialog).getByRole('button', { name: 'Not now' });
            fireEvent.click(notNowBtn);

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
            });
            await waitFor(() => {
                expect(addBtn).toHaveFocus();
            });
        });

        it('closes Add tutors modal on Close button and returns focus to "Add tutors" button', async () => {
            render(<TutorsPage tutors={MY_TUTORS} />);

            const addBtn = screen.getByRole('button', { name: 'Add tutors' });
            fireEvent.click(addBtn);

            const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });
            const closeBtn = within(dialog).getByRole('button', { name: 'Close' });
            fireEvent.click(closeBtn);

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
            });
            await waitFor(() => {
                expect(addBtn).toHaveFocus();
            });
        });

        it('shows Done Flag when importing tutors from CSV with action "Download skipped rows"', async () => {
            const onDownloadSkippedRows = vi.fn();
            const onDismissAddResult = vi.fn();

            render(
                <TutorsPage
                    tutors={MY_TUTORS}
                    addResult={{
                        status: 'success',
                        type: 'multiple',
                        title: '21 tutors added, 3 rows skipped',
                        body: 'Download the 3 skipped rows to fix and import them again.',
                        addedCount: 21,
                        skippedCount: 3,
                    }}
                    onDownloadSkippedRows={onDownloadSkippedRows}
                    onDismissAddResult={onDismissAddResult}
                />
            );

            expect(screen.getByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
            expect(screen.getByText('Download the 3 skipped rows to fix and import them again.')).toBeInTheDocument();

            const downloadAction = screen.getByRole('button', { name: 'Download skipped rows' });
            expect(downloadAction).toBeInTheDocument();
            fireEvent.click(downloadAction);
            expect(onDownloadSkippedRows).toHaveBeenCalledTimes(1);

            const dismissBtn = screen.getByRole('button', { name: /Dismiss/ });
            fireEvent.click(dismissBtn);
            expect(onDismissAddResult).toHaveBeenCalledTimes(1);
        });

        it('closes the Add tutor Flag automatically so Add tutors is not blocked', async () => {
            vi.useFakeTimers();
            try {
                const onDismissAddResult = vi.fn();
                render(
                    <TutorsPage
                        tutors={MY_TUTORS}
                        addResult={{
                            status: 'success',
                            type: 'single',
                            title: 'Added Alex Chen',
                            body: 'Alex gets an email invite to log in with Google.',
                        }}
                        onDismissAddResult={onDismissAddResult}
                    />
                );

                expect(screen.getByText('Added Alex Chen')).toBeInTheDocument();
                act(() => {
                    vi.advanceTimersByTime(8000);
                });
                expect(onDismissAddResult).toHaveBeenCalledTimes(1);
            } finally {
                vi.useRealTimers();
            }
        });

        it('keeps the bulk-import Flag open until dismissed so the download link stays', () => {
            vi.useFakeTimers();
            try {
                const onDismissAddResult = vi.fn();
                render(
                    <TutorsPage
                        tutors={MY_TUTORS}
                        addResult={{
                            status: 'success',
                            type: 'multiple',
                            title: '21 tutors added, 3 rows skipped',
                            body: 'Download the 3 skipped rows to fix and import them again.',
                            addedCount: 21,
                            skippedCount: 3,
                        }}
                        onDismissAddResult={onDismissAddResult}
                    />
                );

                expect(screen.getByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
                expect(screen.getByRole('button', { name: 'Download skipped rows' })).toBeInTheDocument();
                act(() => {
                    vi.advanceTimersByTime(8000);
                });
                expect(onDismissAddResult).not.toHaveBeenCalled();
                expect(screen.getByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
            } finally {
                vi.useRealTimers();
            }
        });
    });

    describe('Storybook plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) {
                it(Story.storyName ?? key, async () => {
                    await Story.run();
                }, 20000);
            }
        }
    });
});
