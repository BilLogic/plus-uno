import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import TutorsPage from './TutorsPage.jsx';
import { ALL_TUTORS, MY_TUTORS } from './fixtures.js';

const TEST = ['!dev'];

/**
 * Admin › Tutors: a supervisor's roster of tutors. It shows who is active,
 * onboarding or inactive, who has work missing and whom to remind, for the
 * supervisor's own tutors, the ones onboarding, or every tutor in the program.
 *
 * One story per drawn board (My tutors, Loading, Couldn't load, Filter with no
 * match, Onboarding, No tutors onboarding, All tutors, Missing). Interactive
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
        onRetry: fn(),
        onResetFilters: fn(),
        onMore: fn(),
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
        await expect(args.onMore).toHaveBeenCalled();

        const addBtn = canvas.getByRole('button', { name: 'Add tutors' });
        await userEvent.click(addBtn);
        await expect(args.onAddTutors).toHaveBeenCalled();
    },
};
