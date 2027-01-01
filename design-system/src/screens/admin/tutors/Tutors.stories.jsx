import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { inTestRunner, pressKey, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { brokenHeaderWords, cutCells } from '@/storybook-docs/lib/cut-text.js';
import { expectFlagInWindow, WITHOUT_CHROME } from '@/storybook-docs/lib/flag-in-window.js';
import { expectModalInWindow } from '@/storybook-docs/lib/modal-in-window.js';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import { ALL_TUTORS, makeTutor, MY_TUTORS, SAMPLE_DUPLICATE_TUTOR, SAMPLE_FAILED_TUTOR } from '@/flows/admin/tutors/fixtures.js';

const TEST = ['!dev'];

/** At 1280, every cell of the table reads in full. Widths are only real in a browser, so the unit run skips it. */
const expectNoCutCells = async (getTable) => {
    if (navigator.userAgent.includes('jsdom')) return;
    await withTestViewport(1280, 800, async () => {
        // Every column but the action, whose press area reaches past its cell.
        const columns = () => [...getTable().tHead.rows[0].cells].slice(0, -1).map((_, at) => at);
        await waitFor(() => expect(cutCells(getTable(), columns())).toEqual([]));
    });
};

/**
 * Admin › Tutors: a supervisor's roster of tutors. It lists who is active,
 * onboarding or inactive, who has work missing and whom to remind, for the
 * supervisor's own tutors, the ones onboarding, or every tutor in the program.
 * Remind one tutor or several, and export the list. A double press on Remind
 * sends one reminder, and nothing more goes to a tutor while theirs is sending.
 *
 * One story per drawn board (My tutors, Loading, Couldn't load, Filter with no
 * match, Onboarding, No tutors onboarding, All tutors, Missing, Bulk selection,
 * Export this list, Export selected rows, Reminder sent, Reminder didn't send,
 * Reminder sent to selected rows, Selected rows weren't reminded). Interactive
 * walkthroughs are `Test: …` stories kept out of the sidebar via `TEST`.
 */
export default {
    title: 'Screens/Admin/Tutors/Overview',
    component: TutorsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        tutors: MY_TUTORS,
        onViewChange: fn(),
        onPageChange: fn(),
        onSort: fn(),
        onSelectionChange: fn(),
        onOpenTutor: fn(),
        onRemind: fn(),
        onRemindSelected: fn(),
        onExport: fn(),
        onDismissRemindResult: fn(),
        onRetry: fn(),
        onResetFilters: fn(),
        onAddTutors: fn(),
        onInbox: fn(),
        onAddTutorsSuccess: fn(),
        onImportTutorsSuccess: fn(),
        onDismissAddResult: fn(),
        onDownloadSkippedRows: fn(),
        onDownloadTemplate: fn(),
    },
};

/** Board 1: My tutors (default roster view for Sam Rivera). */
export const MyTutors = {
    name: 'My tutors',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        await expect(canvas.getByRole('heading', { level: 2, name: 'Tutor list' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'View: My tutors' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Status: All' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Role: All' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Missing: All' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next session: All' })).toBeInTheDocument();
        await expect(canvas.getByText(/1[–\-]25 of 28/)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Page 1' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Ben Carter' })).toBeInTheDocument();
    },
};

/** Board 2: Loading (shows 10 skeleton rows in the table body, without checkboxes). */
export const Loading = {
    name: 'Loading',
    args: {
        status: 'loading',
        view: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const table = canvas.getByRole('table', { name: 'Tutor list' });
        await expect(within(table).getAllByRole('row')).toHaveLength(11);
        await expect(canvas.queryByRole('checkbox')).toBeNull();
    },
};

/** Board 3: Couldn't load (error empty state under the real table header). */
export const CouldntLoad = {
    name: "Couldn't load",
    args: {
        status: 'error',
        view: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 3, name: 'Tutors didn’t load' });
        await expect(canvas.getByText('The list timed out. Your filters are kept.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    },
};

/** Board 4: Filter with no match (empty state with Reset filters). */
export const FilterWithNoMatch = {
    name: 'Filter with no match',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSearch: 'Nobody',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 3, name: 'No match in My tutors' });
        await expect(canvas.getByText('No name or next session’s school among your 28 tutors has “Nobody”.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
        await expect(canvas.getByText('0 of 28 tutors')).toBeInTheDocument();
    },
};

/** Board 5: Onboarding (shows step progress and note for the supervisor's 3 onboarding tutors). */
export const Onboarding = {
    name: 'Onboarding',
    args: {
        view: 'onboarding',
        tutors: ALL_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('columnheader', { name: /Onboarding steps/ });
        const table = canvas.getByRole('table', { name: 'Tutor list' });
        await expect(within(table).getAllByRole('row')).toHaveLength(4);
        await expect(canvas.getByText('11 of 15')).toBeInTheDocument();
        await expect(canvas.getByText('10 of 15')).toBeInTheDocument();
        await expect(canvas.getByText('4 of 15')).toBeInTheDocument();
        await expect(canvas.getByText('Sign-up opens at 15 of 15: 10 modules and 5 lessons.')).toBeInTheDocument();
    },
};

/** Board 6: No tutors onboarding. */
export const NoTutorsOnboarding = {
    name: 'No tutors onboarding',
    args: {
        view: 'onboarding',
        tutors: [],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 3, name: 'Nobody is onboarding' });
        await expect(canvas.getByText('New tutors appear here once you add them.')).toBeInTheDocument();
    },
};

/** Board 7: All tutors (140 tutors across Carnegie Mellon, Pitt, Duquesne, sorted ascending by surname). */
export const AllTutors = {
    name: 'All tutors',
    args: {
        view: 'all-tutors',
        tutors: ALL_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('button', { name: 'View: All tutors' });
        await expect(canvas.getByRole('button', { name: 'University: All' })).toBeInTheDocument();
        await expect(canvas.getByText(/1[–\-]25 of 140/)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Page 6' })).toBeInTheDocument();
        await expect(canvas.getByRole('columnheader', { name: /Tutor/ })).toHaveAttribute('aria-sort', 'ascending');
        await expect(canvas.getByRole('link', { name: 'Leo Adair' })).toBeInTheDocument();
    },
};

/** Board 8: Missing (tutors with missing compliance items). */
export const Missing = {
    name: 'Missing',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultFilters: { missing: 'Any' },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('button', { name: 'Missing: Any' });
        await expect(canvas.getByText('5 of 28 tutors')).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Hugo Baker' })).toBeInTheDocument();
    },
};

/** Test: filter missing items interactively. */
export const TestFilterMissing = {
    name: 'Test: filter missing',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const missingButton = await canvas.findByRole('button', { name: 'Missing: All' });
        await userEvent.click(missingButton);

        const body = within(canvasElement.ownerDocument.body);
        const option = await body.findByRole('option', { name: 'Any' });
        await userEvent.click(option);

        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Missing: Any' })).toBeInTheDocument();
        });
        await expect(canvas.getByText('5 of 28 tutors')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Remind Hugo Baker' })).toBeInTheDocument();
    },
};

/** Test: switch between views interactively. */
export const TestSwitchView = {
    name: 'Test: switch view',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: ALL_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const viewButton = await canvas.findByRole('button', { name: 'View: My tutors' });
        await userEvent.click(viewButton);

        const body = within(canvasElement.ownerDocument.body);
        const allOption = await body.findByRole('option', { name: 'All tutors' });
        await userEvent.click(allOption);

        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'View: All tutors' })).toBeInTheDocument();
        });
        await expect(canvas.getByRole('button', { name: 'University: All' })).toBeInTheDocument();
    },
};

/** At 1280 every tutor's name and next session shows whole. */
export const TestNamesAndNextSessionFit = {
    name: 'Test: names, missing work and next session fit at 1280',
    tags: TEST,
    args: MyTutors.args,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(1280, 800, async () => {
            const table = await within(canvasElement).findByRole('table');
            await waitFor(() => expect(cutCells(table, [1, 2, 3, 4, 5, 6, 7])).toEqual([]));
            await expect(brokenHeaderWords(table)).toEqual([]);
        });
    },
};

/** Test: search query and reset filters. */
export const TestSearchAndReset = {
    name: 'Test: search and reset',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const searchInput = await canvas.findByPlaceholderText('Search name or school');
        await userEvent.type(searchInput, 'Nobody');

        await waitFor(() => {
            expect(canvas.getByRole('heading', { level: 3, name: 'No match in My tutors' })).toBeInTheDocument();
        });

        const resetBtn = canvas.getByRole('button', { name: 'Reset filters' });
        await userEvent.click(resetBtn);

        await waitFor(() => {
            expect(canvas.getByRole('link', { name: 'Ben Carter' })).toBeInTheDocument();
        });
    },
};

/** Test: at 1024 and 1440 the page's own toolbar keeps Search at its 240, and the header hides nothing of it. */
export const TestSearchKeepsWidth = {
    name: 'Test: search keeps its width',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSearch: 'a',
    },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        const canvas = within(canvasElement);
        for (const width of [1024, 1440]) {
            await withTestViewport(width, 900, async () => {
                const field = (await canvas.findByPlaceholderText('Search name or school')).closest('.plus-search-field');
                await waitFor(() => expect(field.getBoundingClientRect().width, `at ${width}`).toBeCloseTo(240, 0));
                await expect(canvas.getByRole('button', { name: 'Reset filters' }), `Reset at ${width}`).toBeVisible();
            });
        }
    },
};

/** Test: clicking a tutor name link and row Remind. */
export const TestRowAndHeaderActions = {
    name: 'Test: row and header actions',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const tutorLink = await canvas.findByRole('link', { name: 'Ben Carter' });
        await expect(canvas.getByRole('columnheader', { name: /Tutor/ }), 'by last name from the start').toHaveAttribute('aria-sort', 'ascending');
        const names = canvas.getAllByRole('row').slice(1, 4).map((row) => within(row).getByRole('link').textContent);
        await expect(names).toEqual(['Leo Adair', 'Daniel Ahn', 'Diego Alvarez']);
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        // Sessions is in Toolkit too, so each row is the last of its name: the Admin group's.
        const order = ['Coaching', 'Tutors', 'Sessions', 'Students'].map((name) => within(nav).getAllByText(name).at(-1).closest('a, button'));
        await expect([...order].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))).toEqual(order);
        await userEvent.click(tutorLink);
        await expect(args.onOpenTutor).toHaveBeenCalledWith('ben-carter');

        const remindBtn = canvas.getByRole('button', { name: 'Remind Hugo Baker' });
        await userEvent.click(remindBtn);
        await expect(args.onRemind).toHaveBeenCalledWith('hugo-baker');

        const moreBtn = canvas.getByRole('button', { name: 'More actions' });
        await userEvent.click(moreBtn);
        const body = within(canvasElement.ownerDocument.body);
        await expect(await body.findByRole('menuitem', { name: 'Export this list' })).toBeInTheDocument();

        const addBtn = canvas.getByRole('button', { name: 'Add tutors' });
        await userEvent.click(addBtn);
        await expect(args.onAddTutors).toHaveBeenCalled();
    },
};

/** Board 9: Bulk selection (3 tutors selected, one of whom owes work: Remind counts that one). */
export const BulkSelection = {
    name: 'Bulk selection',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['ben-carter', 'amelia-blue', 'hugo-baker'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
        await expect(within(bulkBar).getByRole('button', { name: 'Remind, 1' })).toBeInTheDocument();
        await expect(within(bulkBar).getByRole('button', { name: 'Copy emails' })).toBeInTheDocument();
        await expect(within(bulkBar).getByRole('button', { name: 'Export' })).toBeInTheDocument();
    },
};

const pressCopyEmails = async (canvasElement) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
    await userEvent.click(await canvas.findByRole('button', { name: 'Copy emails' }));
    return canvas;
};

/** Emails copied: the selected tutors' emails are on the clipboard, and the Flag says to paste them into Bcc. */
export const EmailsCopied = {
    name: 'Emails copied',
    args: { ...BulkSelection.args, onCopyEmails: fn(() => Promise.resolve()) },
    play: async ({ canvasElement, args }) => {
        const canvas = await pressCopyEmails(canvasElement);
        const flag = (await canvas.findByText('Copied 3 emails')).closest('.plus-flag');
        await expect(within(flag).getByText('Paste them into Bcc in a new email, so tutors don’t see each other’s addresses.')).toBeInTheDocument();
        const [emails] = args.onCopyEmails.mock.lastCall;
        await expect(emails.split(', ')).toHaveLength(3);
        await expect(emails).toContain('hugo.baker@example.edu');
    },
};

/** Emails not copied: the browser refused, and the Flag says how to allow it. */
export const EmailsNotCopied = {
    name: "Emails weren't copied",
    args: { ...BulkSelection.args, onCopyEmails: fn(() => Promise.reject(new Error('refused'))) },
    play: async ({ canvasElement }) => {
        const canvas = await pressCopyEmails(canvasElement);
        await expect(await canvas.findByText('Emails weren’t copied')).toBeInTheDocument();
        await expect(canvas.getByText('3 selected')).toBeInTheDocument();
    },
};

/** Test: a tutor with no email is counted in the Flag, and one alone copies nothing. */
export const TestCopyWithoutAnEmail = {
    name: 'Test: copy emails when a tutor has none',
    tags: ['!dev'],
    args: {
        ...BulkSelection.args,
        tutors: MY_TUTORS.map((tutor) => (tutor.id === 'hugo-baker' ? { ...tutor, plusEmail: undefined, email: undefined } : tutor)),
        onCopyEmails: fn(() => Promise.resolve()),
    },
    play: async ({ canvasElement }) => {
        const canvas = await pressCopyEmails(canvasElement);
        const flag = (await canvas.findByText('Copied 2 emails')).closest('.plus-flag');
        await expect(within(flag).getByText(/^1 tutor has no email in PLUS\./)).toBeInTheDocument();
    },
};

/** Board 10: Export this list (Export modal for the full list of 28 tutors). */
export const ExportThisList = {
    name: 'Export this list',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultExportModal: { open: true, mode: 'list' },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(within(dialog).getByText('A CSV file of the 28 tutors in this list.')).toBeInTheDocument();
        await expect(within(dialog).getByText('It follows this view and its filters: My tutors, no filters on.')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Export' })).toBeInTheDocument();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Export tutors' }));
    },
};

/** Board 11: Export selected rows (Export modal for 3 selected tutors). */
export const ExportSelectedRows = {
    name: 'Export selected rows',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        defaultExportModal: { open: true, mode: 'selected' },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(within(dialog).getByText('A CSV file of the 3 tutors you selected.')).toBeInTheDocument();
        await expect(within(dialog).getByText('With the columns of this view: My tutors.')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Export' })).toBeInTheDocument();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Export tutors' }));
    },
};

/** Board 12: Reminder sent (success Flag for Dev Kapoor). */
export const ReminderSent = {
    name: 'Reminder sent',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        remindResult: {
            status: 'sent',
            tutorIds: ['dev-kapoor'],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const flagTitle = await canvas.findByText('Reminder sent');
        const flag = flagTitle.closest('.plus-flag');
        await expect(flag).toBeInTheDocument();
        await expect(within(flag).getByText('To Dev Kapoor in Slack')).toBeInTheDocument();
    },
};

/** Board 13: Reminder didn't send (error Flag for Dev Kapoor). */
export const ReminderDidntSend = {
    name: "Reminder didn't send",
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        remindResult: {
            status: 'failed',
            tutorIds: ['dev-kapoor'],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const flagTitle = await canvas.findByText(/Reminder didn[’']t send/);
        const flag = flagTitle.closest('.plus-flag');
        await expect(flag).toBeInTheDocument();
        await expect(within(flag).getByText('Nothing was sent to Dev Kapoor. Check your connection, then choose Remind again.')).toBeInTheDocument();
    },
};

/** Board 14: Reminder sent to selected rows (success Flag for 3 selected tutors). */
export const ReminderSentToSelectedRows = {
    name: 'Reminder sent to selected rows',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        remindResult: {
            status: 'sent',
            tutorIds: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
        const flagTitle = await canvas.findByText('Reminder sent');
        const flag = flagTitle.closest('.plus-flag');
        await expect(flag).toBeInTheDocument();
        await expect(within(flag).getByText('To 3 tutors in Slack')).toBeInTheDocument();
    },
};

/** Board 15: Selected rows weren't reminded (error Flag for 3 selected tutors). */
export const SelectedRowsWerentReminded = {
    name: "Selected rows weren't reminded",
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        remindResult: {
            status: 'failed',
            tutorIds: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
        const flagTitle = await canvas.findByText(/Reminder didn[’']t send/);
        const flag = flagTitle.closest('.plus-flag');
        await expect(flag).toBeInTheDocument();
        await expect(within(flag).getByText('Nothing was sent to the 3 tutors. Check your connection, then choose Remind again.')).toBeInTheDocument();
    },
};

/** Test: bulk Remind counts and messages only the selected tutors who owe work, and rows stay selected. */
export const TestBulkRemind = {
    name: 'Test: bulk remind',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['ben-carter', 'amelia-blue', 'hugo-baker'],
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await userEvent.click(within(bulkBar).getByRole('button', { name: 'Remind, 1' }));
        await expect(args.onRemindSelected).toHaveBeenCalledWith(['hugo-baker']);
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();

        // With nobody left who owes work, Remind goes and Export stays.
        const row = canvas.getByRole('link', { name: 'Hugo Baker' }).closest('tr');
        await userEvent.click(within(row).getByRole('checkbox'));
        const smallerBar = await canvas.findByRole('columnheader', { name: /2 selected/ });
        await expect(within(smallerBar).queryByRole('button', { name: /^Remind/ })).toBeNull();
        await expect(within(smallerBar).getByRole('button', { name: 'Export' })).toBeInTheDocument();
    },
};

/** On a phone, where the page is wider than the screen, a reminder's Flag is whole in the window. */
export const TestFlagOnAPhone = {
    name: 'Test: the Flag is in the window on a phone',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: ReminderDidntSend.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('Reminder didn’t send');
        await expectFlagInWindow(() => canvas.getByText('Reminder didn’t send'));
    },
};

/** On a phone, the Flag a download leaves over Add tutors is whole in the window, and closes. */
export const TestDownloadFlagOnAPhone = {
    name: 'Test: a download’s Flag is in the window on a phone',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: { open: true, defaultActiveTab: 'multiple', defaultStep: 'upload' },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = within(await canvas.findByRole('dialog', { name: 'Add a new tutor' }));
        await userEvent.click(dialog.getByRole('button', { name: /Download template/ }));
        await canvas.findByText('Downloaded CSV template');
        await expectFlagInWindow(() => canvas.getByText('Downloaded CSV template'));
        await userEvent.click(canvas.getByRole('button', { name: 'Dismiss flag' }));
        await waitFor(() => expect(canvas.queryByText('Downloaded CSV template')).toBeNull());
        await expect(canvas.getByRole('dialog', { name: 'Add a new tutor' })).toBeInTheDocument();

        // By keyboard: Tab goes round the pop-up and the Flag, and closing the Flag stays in the pop-up.
        if (navigator.userAgent.includes('jsdom') || !inTestRunner()) return;
        const download = dialog.getByRole('button', { name: /Download template/ });
        for (const close of ['Escape', 'Enter']) {
            await userEvent.click(download);
            const dismiss = await canvas.findByRole('button', { name: 'Dismiss flag' });
            for (let i = 0; i < 12 && document.activeElement !== dismiss; i += 1) await pressKey('Tab');
            await expect(dismiss, 'Tab reaches the Flag’s Dismiss').toHaveFocus();
            await pressKey(close);
            await waitFor(() => expect(canvas.queryByText('Downloaded CSV template')).toBeNull());
            const popUp = canvas.getByRole('dialog', { name: 'Add a new tutor' });
            await expect(popUp.contains(document.activeElement), `focus is in the pop-up after ${close}`).toBe(true);
        }
    },
};

/** A download from Add tutors stacks its Flag over the one the last import left, and both can be read and closed. */
export const TestDownloadFlagStacks = {
    name: 'Test: a download’s Flag stacks over the import’s',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        addResult: {
            type: 'multiple',
            status: 'success',
            title: '21 tutors added, 3 rows skipped',
            body: 'Download the 3 skipped rows to fix and import them again.',
            addedCount: 21,
            skippedCount: 3,
        },
        onDismissAddResult: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('21 tutors added, 3 rows skipped');
        await userEvent.click(canvas.getByRole('button', { name: 'Add tutors' }));
        const dialog = within(await canvas.findByRole('dialog', { name: 'Add a new tutor' }));
        await userEvent.click(dialog.getByRole('tab', { name: 'Multiple tutors' }));
        await userEvent.click(dialog.getByRole('button', { name: /Download template/ }));
        await canvas.findByText('Downloaded CSV template');
        const flagOf = (title) => canvas.getByText(title).closest('.plus-flag');
        const titles = () => [...canvasElement.querySelectorAll('.plus-flag-title')].map((title) => title.textContent);
        await waitFor(() => expect(titles()).toEqual(['Downloaded CSV template', '21 tutors added, 3 rows skipped']));
        const SIZES = [[1440, 900], [375, 740]];
        await expectFlagInWindow(() => canvas.getByText('Downloaded CSV template'), SIZES);
        await expectFlagInWindow(() => canvas.getByText('21 tutors added, 3 rows skipped'), SIZES);
        await userEvent.click(within(flagOf('21 tutors added, 3 rows skipped')).getByRole('button', { name: 'Dismiss flag' }));
        await expect(args.onDismissAddResult).toHaveBeenCalledTimes(1);
        await userEvent.click(within(flagOf('Downloaded CSV template')).getByRole('button', { name: 'Dismiss flag' }));
        await waitFor(() => expect(canvas.queryByText('Downloaded CSV template')).toBeNull());
        await expect(canvas.getByRole('dialog', { name: 'Add a new tutor' })).toBeInTheDocument();
    },
};

/** A Flag already up stays as it is while Add tutors opens and closes: the same Flag, in the same place, sliding in only once. */
export const TestFlagStaysPutOverAddTutors = {
    name: 'Test: a Flag stays put as Add tutors opens and closes',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: TestDownloadFlagStacks.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = '21 tutors added, 3 rows skipped';
        const flag = (await canvas.findByText(title)).closest('.plus-flag');
        const addTutors = canvas.getByRole('button', { name: 'Add tutors' });
        const isDrawn = !navigator.userAgent.includes('jsdom');
        if (isDrawn) await Promise.all(flag.getAnimations().map((animation) => animation.finished));

        // A Flag slides in from the side. Its height follows how far this test page is scrolled, so only the side counts.
        const places = new Set();
        let watching = isDrawn;
        const watch = () => {
            if (!watching) return;
            places.add(Math.round(canvas.getByText(title).closest('.plus-flag').getBoundingClientRect().left));
            requestAnimationFrame(watch);
        };
        watch();
        await userEvent.click(addTutors);
        const dialog = await canvas.findByRole('dialog', { name: 'Add a new tutor' });
        await waitFor(() => expect(dialog.contains(canvas.getByText(title)), 'the Flag is in the pop-up').toBe(true));
        await expect(canvas.getByText(title).closest('.plus-flag')).toBe(flag);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Not now' }));
        await waitFor(() => expect(addTutors).toHaveFocus());
        await expect(canvas.getByText(title).closest('.plus-flag')).toBe(flag);
        if (isDrawn) await new Promise((resolve) => { setTimeout(resolve, 400); });
        watching = false;
        await expect(places.size, `the Flag’s left edge was at ${[...places].join(', ')}`).toBeLessThanOrEqual(1);
    },
};

/** Test: opening export modal from header menu, verifying count follows filters, and exporting. */
export const TestModalCountAndExport = {
    name: 'Test: modal count and export',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultFilters: { missing: 'Any' },
        onExport: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('button', { name: 'Missing: Any' });
        await expect(canvas.getByText('5 of 28 tutors')).toBeInTheDocument();

        const moreBtn = canvas.getByRole('button', { name: 'More actions' });
        await userEvent.click(moreBtn);

        const body = within(canvasElement.ownerDocument.body);
        const exportMenuItem = await body.findByRole('menuitem', { name: 'Export this list' });
        // The menu takes no presses while it opens.
        await waitFor(() => expect(window.getComputedStyle(exportMenuItem).pointerEvents).not.toBe('none'));
        await userEvent.click(exportMenuItem);

        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(within(dialog).getByText('A CSV file of the 5 tutors in this list.')).toBeInTheDocument();
        await expect(within(dialog).getByText('It follows this view and its filters: My tutors, Missing: Any.')).toBeInTheDocument();

        const exportBtn = within(dialog).getByRole('button', { name: 'Export' });
        await userEvent.click(exportBtn);

        await expect(args.onExport).toHaveBeenCalledTimes(1);
        const exportCall = args.onExport.mock.calls[0][0];
        await expect(exportCall.tutorIds).toHaveLength(5);
        await expect(exportCall.view).toBe('my-tutors');
        await expect(exportCall.filters.missing).toBe('Any');

        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
        });
    },
};

/** Test: bulk export opens modal with selected count and exports with selected tutor ids. */
export const TestBulkExport = {
    name: 'Test: bulk export',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        onExport: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();

        const exportBtn = within(bulkBar).getByRole('button', { name: 'Export' });
        await userEvent.click(exportBtn);

        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(within(dialog).getByText('A CSV file of the 3 tutors you selected.')).toBeInTheDocument();
        await expect(within(dialog).getByText('With the columns of this view: My tutors.')).toBeInTheDocument();

        const confirmExport = within(dialog).getByRole('button', { name: 'Export' });
        await userEvent.click(confirmExport);

        await expect(args.onExport).toHaveBeenCalledTimes(1);
        await expect(args.onExport).toHaveBeenCalledWith({
            tutorIds: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
            view: 'my-tutors',
            filters: expect.any(Object),
        });

        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
        });
        await waitFor(() => {
            expect(exportBtn).toHaveFocus();
        });
    },
};

/** Test: Not now and close button (×) close the modal and return focus to the opener. */
export const TestExportModalDismissalAndFocus = {
    name: 'Test: export modal dismissal and focus',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const moreBtn = await canvas.findByRole('button', { name: 'More actions' });
        await userEvent.click(moreBtn);

        const body = within(canvasElement.ownerDocument.body);
        const exportMenuItem = await body.findByRole('menuitem', { name: 'Export this list' });
        // The menu takes no presses while it opens.
        await waitFor(() => expect(window.getComputedStyle(exportMenuItem).pointerEvents).not.toBe('none'));
        await userEvent.click(exportMenuItem);

        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        const notNowBtn = within(dialog).getByRole('button', { name: 'Not now' });
        await userEvent.click(notNowBtn);

        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
        });
        await waitFor(() => {
            expect(moreBtn).toHaveFocus();
        });

        // Test closing with close button (×) and returning focus to opener
        await waitFor(() => expect(body.queryByRole('menuitem', { name: 'Export this list' })).toBeNull());
        await userEvent.click(moreBtn);
        const exportMenuItem2 = await body.findByRole('menuitem', { name: 'Export this list' });
        // The menu takes no presses while it opens.
        await waitFor(() => expect(window.getComputedStyle(exportMenuItem2).pointerEvents).not.toBe('none'));
        await userEvent.click(exportMenuItem2);

        const dialog2 = await body.findByRole('dialog', { name: 'Export tutors' });
        const closeBtn = within(dialog2).getByRole('button', { name: 'Close' });
        await userEvent.click(closeBtn);

        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Export tutors' })).toBeNull();
        });
        await waitFor(() => {
            expect(moreBtn).toHaveFocus();
        });

        // Escape closes it from the page too, as after a press on plain text.
        await waitFor(() => expect(body.queryByRole('menuitem', { name: 'Export this list' })).toBeNull());
        await userEvent.click(moreBtn);
        const exportMenuItem3 = await body.findByRole('menuitem', { name: 'Export this list' });
        await waitFor(() => expect(window.getComputedStyle(exportMenuItem3).pointerEvents).not.toBe('none'));
        await userEvent.click(exportMenuItem3);
        const dialog3 = await body.findByRole('dialog', { name: 'Export tutors' });
        await waitFor(() => expect(within(dialog3).getByRole('button', { name: 'Export' })).toHaveFocus());
        canvasElement.ownerDocument.activeElement.blur();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'Export tutors' })).toBeNull());
        await waitFor(() => expect(moreBtn).toHaveFocus());
    },
};

/** Test: pressing "Dismiss flag" calls onDismissRemindResult. */
export const TestDismissFlag = {
    name: 'Test: dismiss flag',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        remindResult: {
            status: 'sent',
            tutorIds: ['dev-kapoor'],
        },
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const dismissBtn = await canvas.findByRole('button', { name: 'Dismiss flag' });
        await userEvent.click(dismissBtn);

        await waitFor(() => {
            expect(args.onDismissRemindResult).toHaveBeenCalledTimes(1);
        });
    },
};

/** Board: Add one tutor (Individual tutor tab with empty fields, supervisor rule preview). */
export const AddOneTutor = {
    name: 'Add one tutor',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'individual',
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        const indTab = await within(dialog).findByRole('tab', { name: 'Individual tutor' });
        await expect(indTab).toHaveAttribute('aria-selected', 'true');

        const firstNameInput = within(dialog).getByRole('textbox', { name: 'First name' });
        const lastNameInput = within(dialog).getByRole('textbox', { name: 'Last name' });
        const supervisorInput = within(dialog).getByRole('textbox', { name: 'Assigned supervisor' });

        await expect(firstNameInput).toHaveValue('');
        await expect(lastNameInput).toHaveValue('');
        await expect(supervisorInput).toHaveValue('');

        const addBtn = within(dialog).getByRole('button', { name: 'Add tutor' });
        await expect(addBtn).toBeEnabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Field errors (Empty field errors in Individual tab). */
export const FieldErrors = {
    name: 'Field errors',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'individual',
            defaultTried: true,
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByText('Enter a first name')).toBeInTheDocument();
        await expect(within(dialog).getByText('Enter a last name')).toBeInTheDocument();
        await expect(within(dialog).getByText('Enter an email')).toBeInTheDocument();

        const addBtn = within(dialog).getByRole('button', { name: 'Add tutor' });
        await expect(addBtn).toBeEnabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Duplicate email (Duplicate email error with link to profile). */
export const DuplicateEmail = {
    name: 'Duplicate email',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'individual',
            initialValues: SAMPLE_DUPLICATE_TUTOR,
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByRole('textbox', { name: 'First name' })).toHaveValue('Marcus');
        await expect(within(dialog).getByRole('textbox', { name: 'Last name' })).toHaveValue('Chen');
        await expect(within(dialog).getByRole('textbox', { name: 'Assigned supervisor' })).toHaveValue('Sam Rivera · last names A to K');

        const sentence = within(dialog).getByText(/Use a different email, or/);
        const profileLink = within(dialog).getByRole('link', { name: 'open Marcus Chen’s profile' });
        await expect(sentence).toHaveTextContent(/^Use a different email, or open Marcus Chen’s profile\.$/);
        // The link is part of the sentence: its text size, and no padding to open a gap around it.
        const linkStyle = window.getComputedStyle(profileLink);
        await expect(linkStyle.fontSize).toBe(window.getComputedStyle(sentence).fontSize);
        await expect(parseFloat(linkStyle.paddingInlineStart) || 0).toBe(0);
        // The Link takes its own click, by mouse and by Enter, and keeps the page in place.
        const startHash = window.location.hash;
        await userEvent.click(profileLink);
        await expect(window.location.hash).toBe(startHash);
        profileLink.focus();
        await userEvent.keyboard('{Enter}');
        await expect(window.location.hash).toBe(startHash);
        await expect(within(dialog).getByRole('textbox', { name: 'PLUS account email' })).toHaveValue('marcus.chen@example.edu');

        const addBtn = within(dialog).getByRole('button', { name: 'Add tutor' });
        await expect(addBtn).toBeEnabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Add didn't work (SectionMessage danger on add failure, keeping fields). */
export const AddDidntWork = {
    name: "Add didn't work",
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'individual',
            defaultFailed: true,
            initialValues: SAMPLE_FAILED_TUTOR,
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByText('Tutor wasn’t added')).toBeInTheDocument();
        await expect(within(dialog).getByText('Your entries are kept. Check your connection, then Try again.')).toBeInTheDocument();

        await expect(within(dialog).getByRole('textbox', { name: 'First name' })).toHaveValue('Tessa');
        await expect(within(dialog).getByRole('textbox', { name: 'Last name' })).toHaveValue('Whitlock');
        await expect(within(dialog).getByRole('textbox', { name: 'Assigned supervisor' })).toHaveValue('Dana Morris · last names L to Z');

        const tryAgainBtn = within(dialog).getByRole('button', { name: 'Try again' });
        await expect(tryAgainBtn).toBeEnabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Choose a CSV (Multiple tutors tab step 1 download and step 2 upload drop zone). */
export const ChooseACSV = {
    name: 'Choose a CSV',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'upload',
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByRole('heading', { name: 'Get the template' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Download template' })).toBeInTheDocument();

        const preview = within(dialog).getByLabelText('CSV template columns');
        await expect(within(preview).getByText('Amelia')).toBeInTheDocument();
        await expect(within(preview).getByText('Blue')).toBeInTheDocument();

        await expect(within(dialog).getByRole('heading', { name: 'Upload your CSV' })).toBeInTheDocument();
        await expect(within(dialog).getByText('CSV file, up to 200 rows')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Choose file' })).toBeInTheDocument();

        const importBtn = within(dialog).getByRole('button', { name: 'Import tutors' });
        await expect(importBtn).toBeInTheDocument();
        await expect(importBtn).toBeDisabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Reading the file (Parsing progress bar and percent). */
export const ReadingTheFile = {
    name: 'Reading the file',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'parsing',
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByText('fall-2026-tutors.csv')).toBeInTheDocument();
        await expect(within(dialog).getByText('68%')).toBeInTheDocument();
        const pbar = within(dialog).getByRole('progressbar', { name: 'Checking 24 rows' });
        await expect(pbar).toHaveAttribute('aria-valuenow', '68');
        await expect(within(dialog).getByText('Checking 24 rows against universities and current tutors…')).toBeInTheDocument();

        const importBtn = within(dialog).getByRole('button', { name: 'Import tutors' });
        await expect(importBtn).toBeInTheDocument();
        await expect(importBtn).toBeDisabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Rows need attention (Review table with Leah, Jae Min, Sofia fixes and summary). On a phone, each problem row opens to its fix, one at a time. */
export const RowsNeedAttention = {
    name: 'Rows need attention',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'rows',
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByText('3 rows need attention')).toBeInTheDocument();
        await expectNoCutCells(() => within(body.getByRole('dialog', { name: 'Add a new tutor' })).getByRole('table'));
        await expect(within(dialog).getByRole('button', { name: 'Download 3 rows' })).toBeInTheDocument();

        await expect(within(dialog).getByText('Leah Park')).toBeInTheDocument();
        await expect(within(dialog).getByText('Jae Min Cho')).toBeInTheDocument();
        await expect(within(dialog).getByText('Sofia Reyes')).toBeInTheDocument();

        await expect(within(dialog).getByText('21 tutors ready to import')).toBeInTheDocument();
        await expect(within(dialog).getByText(/12 Carnegie Mellon, 6 Pitt, 3 Duquesne/)).toBeInTheDocument();
        const importBtn = within(dialog).getByRole('button', { name: 'Import 21 tutors' });
        await expect(importBtn).toBeEnabled();
        await expectModalInWindow(canvasElement, () => body.getByRole('dialog', { name: 'Add a new tutor' }));
    },
};

/** Board: Done (Modal closed, Done Flag on Tutors list with counts and Download skipped rows action). */
export const Done = {
    name: 'Done',
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        addResult: {
            type: 'multiple',
            status: 'success',
            title: '21 tutors added, 3 rows skipped',
            body: 'Download the 3 skipped rows to fix and import them again.',
            addedCount: 21,
            skippedCount: 3,
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        await expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();

        const canvas = within(canvasElement);
        await expect(await canvas.findByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
        await expect(canvas.getByText('Download the 3 skipped rows to fix and import them again.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Download skipped rows' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Dismiss flag' })).toBeInTheDocument();
    },
};

/** Walk: add one tutor through to its Flag. */
export const TestAddOneTutorFlow = {
    name: 'Test: add one tutor through to its Flag',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'individual',
        },
    },
    play: async ({ canvasElement, args }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        const firstNameInput = within(dialog).getByRole('textbox', { name: 'First name' });
        const lastNameInput = within(dialog).getByRole('textbox', { name: 'Last name' });
        const emailInput = within(dialog).getByRole('textbox', { name: 'PLUS account email' });
        const supervisorInput = within(dialog).getByRole('textbox', { name: 'Assigned supervisor' });

        await userEvent.type(firstNameInput, 'Alex');
        await userEvent.type(lastNameInput, 'Chen');
        await expect(supervisorInput).toHaveValue('Sam Rivera · last names A to K');
        await userEvent.type(emailInput, 'alex.chen@example.edu');

        const addBtn = within(dialog).getByRole('button', { name: 'Add tutor' });
        await userEvent.click(addBtn);

        await waitFor(async () => {
            await expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
        });

        const canvas = within(canvasElement);
        const flagTitle = await canvas.findByText('Added Alex Chen');
        await expect(flagTitle).toBeInTheDocument();
        await expect(canvas.getByText('Alex gets an email invite to log in with Google.')).toBeInTheDocument();
        await expect(args.onAddTutorsSuccess).toHaveBeenCalledWith(
            expect.objectContaining({
                firstName: 'Alex',
                lastName: 'Chen',
                email: 'alex.chen@example.edu',
                supervisor: 'Sam Rivera · last names A to K',
            })
        );
    },
};

/** One tutor added: the Flag says they get an email invite. */
export const AddedOneTutor = {
    name: 'Added one tutor',
    // The list is the host's: it arrives back with the new Pending row.
    args: {
        ...TestAddOneTutorFlow.args,
        // No email on the row, so the form does not refuse the address it is about to add.
        tutors: [...MY_TUTORS, { ...makeTutor(['Alex Chen', 'Carnegie Mellon', 'Tutor', 'Pending', 0, 0, null, 'None booked']), plusEmail: '', email: '' }],
    },
    play: async (context) => {
        await TestAddOneTutorFlow.play(context);
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(within(context.canvasElement).getByText('Added Alex Chen'));
        // The new row sits below the fold; the screen scrolls to it.
        within(context.canvasElement).getByText('Alex Chen').scrollIntoView({ block: 'center' });
    },
};

/** Back on the list after a removal: the tutor is gone and the Flag says where their seats went. */
export const TutorRemoved = {
    name: 'Tutor removed',
    args: { tutors: MY_TUTORS.filter((tutor) => tutor.id !== 'ben-carter'), removeResult: { name: 'Ben Carter', seats: 2 } },
    play: async ({ canvasElement }) => {
        const flag = (await within(canvasElement).findByText('Removed Ben Carter')).closest('.plus-flag');
        await expect(within(flag).getByText('2 weekly seats go to fill-ins.')).toBeInTheDocument();
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/** Walk: fix each of the three rows and watch the counts and labels. */
export const TestFixAttentionRows = {
    name: 'Test: fix each of the three rows and watch the counts and labels',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'rows',
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        await expect(within(dialog).getByText('3 rows need attention')).toBeInTheDocument();
        await expect(within(dialog).getByText('21 tutors ready to import')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Import 21 tutors' })).toBeInTheDocument();

        // 1. Fix Sofia
        const useCmuBtn = within(dialog).getByRole('button', { name: 'Fix: use Carnegie Mellon for Sofia Reyes' });
        await userEvent.click(useCmuBtn);
        await expect(within(dialog).getByText('2 rows need attention')).toBeInTheDocument();
        await expect(within(dialog).getByText('22 tutors ready to import')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Import 22 tutors' })).toBeInTheDocument();

        // 2. Fix Jae Min
        const jaeMinInput = within(dialog).getByRole('textbox', { name: 'Email for Jae Min Cho' });
        await userEvent.clear(jaeMinInput);
        await userEvent.type(jaeMinInput, 'jae.cho@example.edu{Enter}');
        await expect(within(dialog).getByText('1 row needs attention')).toBeInTheDocument();
        await expect(within(dialog).getByText('23 tutors ready to import')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Import 23 tutors' })).toBeInTheDocument();

        // 3. Skip Leah
        const skipBtn = within(dialog).getByRole('button', { name: 'Skip duplicate for Leah Park' });
        await userEvent.click(skipBtn);
        await expect(within(dialog).queryByText(/rows? need attention/)).toBeNull();
        await expect(within(dialog).getByText('23 tutors ready to import')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Import 23 tutors' })).toBeInTheDocument();
    },
};

/** Walk: on a phone, fix all three rows by keyboard. */
export const TestFixAttentionRowsPhone = {
    name: 'Test: on a phone, fix all three rows by keyboard',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'rows',
        },
    },
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(375, 667, async () => {
            const body = within(canvasElement.ownerDocument.body);
            const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
            await expect(dialog).toBeInTheDocument();

            // Check initial phone state: 3 of 24 tutors need a fix
            await expect(within(dialog).getByRole('heading', { level: 2, name: '3 of 24 tutors need a fix' })).toBeInTheDocument();

            // 1. Fix Leah: open accordion by Enter, Tab to "Skip duplicate", press Enter
            const leahTrigger = within(dialog).getByRole('button', { name: /Leah Park/ });
            leahTrigger.focus();
            await userEvent.keyboard('{Enter}');
            const skipBtn = await within(dialog).findByRole('button', { name: 'Skip duplicate' });
            await userEvent.tab();
            await expect(skipBtn).toHaveFocus();
            await userEvent.keyboard('{Enter}');

            // Focus recovered to next row (Jae Min Cho)
            await waitFor(() => {
                expect(within(dialog).getByRole('button', { name: /Jae Min Cho/ })).toHaveFocus();
            });
            await expect(within(dialog).getByRole('heading', { level: 2, name: '2 of 24 tutors need a fix' })).toBeInTheDocument();

            // 2. Fix Jae Min: Jae Min trigger already focused! Press Enter to open
            await userEvent.keyboard('{Enter}');
            const jaeMinInput = await within(dialog).findByRole('textbox', { name: 'Email for Jae Min Cho' });
            await userEvent.tab();
            await expect(jaeMinInput).toHaveFocus();
            await userEvent.clear(jaeMinInput);
            await userEvent.type(jaeMinInput, 'jae.cho@example.edu');
            await userEvent.keyboard('{Enter}');

            // Focus recovered to Sofia Reyes
            const sofiaTrigger = within(dialog).getByRole('button', { name: /Sofia Reyes/ });
            await waitFor(() => {
                expect(sofiaTrigger).toHaveFocus();
            });
            await expect(within(dialog).getByRole('heading', { level: 2, name: '1 of 24 tutors needs a fix' })).toBeInTheDocument();

            // 3. Fix Sofia: open accordion by Enter, press Use Carnegie Mellon
            await userEvent.keyboard('{Enter}');
            const useCmuBtn = await within(dialog).findByRole('button', { name: 'Use Carnegie Mellon' });
            await userEvent.tab();
            await expect(useCmuBtn).toHaveFocus();
            await userEvent.keyboard('{Enter}');

            // When none are left: "23 tutors are ready"
            await expect(within(dialog).getByRole('heading', { level: 2, name: '23 tutors are ready' })).toBeInTheDocument();
            const importBtn = within(dialog).getByRole('button', { name: 'Import 23 tutors' });
            await expect(importBtn).toBeEnabled();
        });
    },
};

/** Walk: choose a file through reading to rows. */
export const TestChooseFileFlow = {
    name: 'Test: choose a file through reading to rows',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'upload',
        },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        const fileInput = dialog.querySelector('input[type="file"]');
        const testFile = new File(['name,surname\nAmelia,Blue'], 'fall-2026-tutors.csv', { type: 'text/csv' });
        await userEvent.setup({ pointerEventsCheck: 0 }).upload(fileInput, testFile);

        // Reading the file appears
        await expect(await within(dialog).findByText('fall-2026-tutors.csv')).toBeInTheDocument();
        await expect(within(dialog).getByText('68%')).toBeInTheDocument();

        // Simulated reading completes to rows
        await expect(await within(dialog).findByText('3 rows need attention', {}, { timeout: 3000 })).toBeInTheDocument();
        await expect(within(dialog).getByText('21 tutors ready to import')).toBeInTheDocument();
    },
};

/** Walk: import through to the Done Flag and its "Download skipped rows" action. */
export const TestImportFlow = {
    name: 'Test: import through to the Done Flag and its "Download skipped rows" action',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultAddTutorsModal: {
            open: true,
            defaultActiveTab: 'multiple',
            defaultStep: 'rows',
        },
    },
    play: async ({ canvasElement, args }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        const importBtn = within(dialog).getByRole('button', { name: 'Import 21 tutors' });
        await userEvent.click(importBtn);

        await waitFor(async () => {
            await expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
        });

        const canvas = within(canvasElement);
        await expect(await canvas.findByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
        const downloadSkippedBtn = canvas.getByRole('button', { name: 'Download skipped rows' });
        await userEvent.click(downloadSkippedBtn);
        await expect(args.onDownloadSkippedRows).toHaveBeenCalledTimes(1);
        await expect(args.onImportTutorsSuccess).toHaveBeenCalledWith(
            expect.objectContaining({
                addedCount: 21,
                skippedCount: 3,
            })
        );
    },
};

/** Walk: "Not now" and Close return focus to "Add tutors". */
export const TestAddTutorsDismissAndFocus = {
    name: 'Test: "Not now" and Close return focus to "Add tutors"',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);

        const addTutorsBtn = canvas.getByRole('button', { name: 'Add tutors' });
        await userEvent.click(addTutorsBtn);

        const dialog = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog).toBeInTheDocument();

        // 1. Not now button closes and returns focus
        const notNowBtn = within(dialog).getByRole('button', { name: 'Not now' });
        await userEvent.click(notNowBtn);

        await waitFor(async () => {
            await expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
        });
        await waitFor(() => expect(addTutorsBtn).toHaveFocus());

        // 2. Open again and test Close button
        await userEvent.click(addTutorsBtn);
        const dialog2 = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(dialog2).toBeInTheDocument();

        const closeBtn = within(dialog2).getByRole('button', { name: 'Close' });
        await userEvent.click(closeBtn);

        await waitFor(async () => {
            await expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
        });
        await waitFor(() => expect(addTutorsBtn).toHaveFocus());

        // 3. Focus starts on First name inside the Modal, and Escape closes it.
        await userEvent.click(addTutorsBtn);
        const dialog3 = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await waitFor(() => expect(within(dialog3).getByRole('textbox', { name: 'First name' })).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull());
        await waitFor(() => expect(addTutorsBtn).toHaveFocus());
    },
};

/** At 768 every row's word is on screen: the table leaves out columns rather than scroll. */
export const TestActionsOnScreenAt768 = {
    name: 'Test: row actions on screen at 768 and 1024',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        for (const [width, height] of [[768, 1024], [1024, 768]]) {
            await withTestViewport(width, height, async () => {
                for (const label of ['Tutor list']) {
                    const table = await within(canvasElement).findByRole('table', { name: label });
                    const region = table.closest('.plus-table-shell-scroll');
                    await waitFor(() => expect(region.scrollWidth, `${label} scrolls sideways`).toBeLessThanOrEqual(region.clientWidth));
                    const words = [...table.querySelectorAll('.plus-row-action__word')];
                    // No one in the onboarding view is behind on anything to be reminded of.
                    if (!args.view || args.view === 'my-tutors') await expect(words.length, label).toBeGreaterThan(0);
                    await waitFor(() => { for (const word of words) expect(word.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth); });
                    // The action column holds only the word, checked above; its press area reaches past the cell.
                    await waitFor(() => expect(cutCells(table, [...table.tHead.rows[0].cells].slice(0, -1).map((_, at) => at)), `${label} cuts text`).toEqual([]));
                }
            });
        }
    },
};

/** The same in the Onboarding view, whose progress column is the wider one. */
export const TestOnboardingActionsOnScreenAt768 = {
    ...TestActionsOnScreenAt768,
    name: 'Test: onboarding row actions on screen at 768 and 1024',
    args: { view: 'onboarding' },
};
