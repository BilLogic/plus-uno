import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import TutorsPage from './TutorsPage.jsx';
import { ALL_TUTORS, MY_TUTORS } from './fixtures.js';

const TEST = ['!dev'];

/**
 * Admin › Tutors: a supervisor's roster of tutors. It shows who is active,
 * onboarding or inactive, who has work missing and whom to remind, for the
 * supervisor's own tutors, the ones onboarding, or every tutor in the program,
 * with row Remind results, bulk actions, and the Export dialog.
 *
 * One story per drawn board (My tutors, Loading, Couldn't load, Filter with no
 * match, Onboarding, No tutors onboarding, All tutors, Missing, Bulk selection,
 * Export this list, Export selected rows, Reminder sent, Reminder didn't send,
 * Reminder sent to selected rows, Selected rows weren't reminded). Interactive
 * walkthroughs are `Test: …` stories kept out of the sidebar via `TEST`.
 */
export default {
    title: 'Flows/Admin/Tutors',
    component: TutorsPage,
    tags: ['!autodocs'],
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
        await expect(canvas.getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();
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
        defaultSearch: 'Lakeview',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 3, name: 'No match in My tutors' });
        await expect(canvas.getByText('“Lakeview” is not one of your 28 tutors.')).toBeInTheDocument();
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
        await expect(canvas.getByRole('button', { name: 'Leo Adair' })).toBeInTheDocument();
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
        await expect(canvas.getByRole('button', { name: 'Dev Kapoor' })).toBeInTheDocument();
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
        await expect(canvas.getByRole('button', { name: 'Remind Dev Kapoor' })).toBeInTheDocument();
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
        const searchInput = await canvas.findByPlaceholderText('Search tutor name');
        await userEvent.type(searchInput, 'Lakeview');

        await waitFor(() => {
            expect(canvas.getByRole('heading', { level: 3, name: 'No match in My tutors' })).toBeInTheDocument();
        });

        const resetBtn = canvas.getByRole('button', { name: 'Reset filters' });
        await userEvent.click(resetBtn);

        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();
        });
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
        const tutorLink = await canvas.findByRole('button', { name: 'Ben Carter' });
        await userEvent.click(tutorLink);
        await expect(args.onOpenTutor).toHaveBeenCalledWith('ben-carter');

        const remindBtn = canvas.getByRole('button', { name: 'Remind Dev Kapoor' });
        await userEvent.click(remindBtn);
        await expect(args.onRemind).toHaveBeenCalledWith('dev-kapoor');

        const moreBtn = canvas.getByRole('button', { name: 'More actions' });
        await userEvent.click(moreBtn);
        const body = within(canvasElement.ownerDocument.body);
        await expect(await body.findByRole('menuitem', { name: 'Export this list' })).toBeInTheDocument();

        const addBtn = canvas.getByRole('button', { name: 'Add tutors' });
        await userEvent.click(addBtn);
        await expect(args.onAddTutors).toHaveBeenCalled();
    },
};

/** Board 9: Bulk selection (3 tutors selected, showing the bulk action bar). */
export const BulkSelection = {
    name: 'Bulk selection',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['ben-carter', 'nina-becker', 'liam-brown'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
        await expect(within(bulkBar).getByRole('button', { name: 'Remind' })).toBeInTheDocument();
        await expect(within(bulkBar).getByRole('button', { name: 'Export' })).toBeInTheDocument();
    },
};

/** Board 10: Export this list (Export modal for the full list of 28 tutors). */
export const ExportThisList = {
    name: 'Export this list',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultExportModal: { isOpen: true, mode: 'list' },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(within(dialog).getByText('A CSV file of the 28 tutors in this list.')).toBeInTheDocument();
        await expect(within(dialog).getByText('It follows this view and its filters: My tutors, no filters on.')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Export' })).toBeInTheDocument();
    },
};

/** Board 11: Export selected rows (Export modal for 3 selected tutors). */
export const ExportSelectedRows = {
    name: 'Export selected rows',
    args: {
        view: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['dev-kapoor', 'marcus-chen', 'evan-brooks'],
        defaultExportModal: { isOpen: true, mode: 'selected' },
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(within(dialog).getByText('A CSV file of the 3 tutors you selected.')).toBeInTheDocument();
        await expect(within(dialog).getByText('With the columns of this view: My tutors.')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Export' })).toBeInTheDocument();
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
        const flag = flagTitle.closest('[role="status"]');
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
        const flag = flagTitle.closest('[role="status"]');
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
        const flag = flagTitle.closest('[role="status"]');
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
        const flag = flagTitle.closest('[role="status"]');
        await expect(flag).toBeInTheDocument();
        await expect(within(flag).getByText('Nothing was sent to the 3 tutors. Check your connection, then choose Remind again.')).toBeInTheDocument();
    },
};

/** Test: bulk Remind calls onRemindSelected with selected ids and rows stay selected. */
export const TestBulkRemind = {
    name: 'Test: bulk remind',
    tags: TEST,
    args: {
        defaultView: 'my-tutors',
        tutors: MY_TUTORS,
        defaultSelectedRowKeys: ['ben-carter', 'nina-becker', 'liam-brown'],
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const bulkBar = await canvas.findByRole('columnheader', { name: /3 selected/ });
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();

        const bulkRemindBtn = within(bulkBar).getByRole('button', { name: 'Remind' });
        await userEvent.click(bulkRemindBtn);

        await expect(args.onRemindSelected).toHaveBeenCalledWith(['ben-carter', 'nina-becker', 'liam-brown']);
        await expect(within(bulkBar).getByText('3 selected')).toBeInTheDocument();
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
