import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import CoachingPage from './CoachingPage.jsx';
import {
    CAUGHT_UP_RECORDINGS,
    CAUGHT_UP_TOTALS,
    COACHING_TODAY,
    DECIDED_RECORDINGS,
    OPEN_RECORDINGS,
    TOTALS,
} from './fixtures.js';

/**
 * Admin › Coaching, Flags: the recordings the AI flagged in Sam Rivera's
 * scope (CMU, surnames A to K) on Thu Nov 19, one row per recording, High
 * first and then the oldest session first. A row opens the recording in a
 * floating Panel over the list, with Previous and Next through the list.
 * Status, Scope, Area and Severity filter the list, and a tutor search narrows
 * it, with a count and Reset filters once filtered. Start reviewing, a row's
 * moment and the Panel's Review recording report the recording through
 * `onStartReviewing` and `onReviewRecording`; the review screen is not built
 * yet, so nothing opens. Highlights, Feedback and Debrief report through
 * `onTabChange` and stay on Flags. Data lives in memory and resets on reload.
 *
 * One story per drawn board (1 Flags in my scope, 1.1 the recording Panel),
 * each ending on its board; walks beyond a board are `Test: …` stories, kept
 * out of the sidebar. A story with a play is a test: `Coaching.test.jsx` runs
 * each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/admin/coaching
 */
export default {
    title: 'Flows/Admin/Coaching',
    component: CoachingPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        recordings: OPEN_RECORDINGS,
        decided: DECIDED_RECORDINGS,
        totals: TOTALS,
        today: COACHING_TODAY,
        onTabChange: fn(),
        onFilterChange: fn(),
        onSearchChange: fn(),
        onOpenRecording: fn(),
        onReviewRecording: fn(),
        onStartReviewing: fn(),
        onExport: fn(),
        onRetry: fn(),
        onInbox: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <CoachingPage {...args} />
        </div>
    ),
};

/** Walks beyond a drawn board: run as tests, left out of the Storybook sidebar. */
const TEST = ['!dev'];

const table = (canvas) => canvas.getByRole('table', { name: 'Flagged recordings' });
const bodyRows = (canvas) => within(table(canvas)).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);
const tutors = (canvas) => bodyRows(canvas).map((row) => row.cells[0].textContent);
const body = (canvasElement) => within(canvasElement.ownerDocument.body);

const pickFilter = async (canvasElement, name, option) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name }));
    await userEvent.click(await body(canvasElement).findByRole('option', { name: option }));
};

/** The page as board 1 draws it: Coaching › Flags, my 14 recordings to review. */
const expectMine = async (canvas) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
    await expect(canvas.getByRole('tab', { name: 'Flags' })).toHaveAttribute('aria-selected', 'true');
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    await expect(within(nav).getByText('Coaching').closest('a, button')).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('heading', { level: 2, name: 'Flagged recordings' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Start reviewing' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Status: To review' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Scope: Mine · CMU, A to K' })).toBeInTheDocument();
    await expect(canvas.getByText('14 of 70 recordings')).toBeInTheDocument();
    await expect(tutors(canvas)).toEqual([
        'Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Lena Fischer', 'Ada Ibrahim', 'Jonah Kline', 'Andre Daniels',
        'Marcus Bell', 'Sofia Alvarez', 'Tomás Greer', 'Grace Kim', 'Ethan Cho', 'Nadia Farah', 'Isaac Bloom',
    ]);
    const moment = within(bodyRows(canvas)[0].cells[1]);
    await expect(moment.getByText('High')).toBeInTheDocument();
    await expect(moment.getByText('New').closest('[tabindex="0"]')).toHaveAccessibleDescription('Flagged today, Thu Nov 19');
    await expect(moment.getByRole('button', { name: '“Come on, this is easy stuff” after a wrong answer.' })).toBeInTheDocument();
    await expect(moment.getByText('+2 more').closest('[tabindex="0"]')).toHaveAccessibleDescription('3 flags in this recording; you decide them in order');
    await expect(within(bodyRows(canvas)[3].cells[1]).queryByText('New'), 'a flag from before today is not New').toBeNull();
    await expect(canvas.getByText('1–14 of 14 recordings')).toBeInTheDocument();
};

/**
 * Board 1, Flags: recordings to review in my scope. Status: To review and
 * Scope: Mine · CMU, A to K; 14 recordings, the three High ones first.
 */
export const Mine = {
    name: 'Flags: recordings to review in my scope',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Coaching' });
        await expectMine(canvas);
        await expect(canvas.queryByRole('complementary')).toBeNull();
    },
};

/**
 * Board 1.1, Flags: recording detail Panel. Lucas Ferreira's recording floats
 * over the right edge of the list: the session, the first flagged moment with
 * its severity, area and time, and the two flags after it.
 */
export const RecordingOpen = {
    name: 'Flags: recording detail Panel',
    args: { defaultOpenId: 'm1' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Lucas Ferreira' });
        await expect(panel).toHaveTextContent('Session Nov 18 · flagged Nov 19 · 3 flags');
        await expect(panel).toHaveTextContent('HighCommunication & Conduct14:20');
        await expect(panel).toHaveTextContent('“Come on, this is easy stuff” after a wrong answer.');
        await expect(panel).toHaveTextContent('2 more flags in this recording. You decide them in order in the full review.');
        await expect(within(panel).getByRole('button', { name: 'Review recording' })).toBeInTheDocument();
        await expect(within(panel).getByRole('button', { name: 'Previous' })).toBeDisabled();
        await expect(table(canvas)).toBeInTheDocument();
    },
};

/** A row opens its recording; Next and Previous step through the list; Close and Escape put it away. */
export const OpenAndStep = {
    name: 'Test: open a recording and step through',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Lena Fischer' }));
        let panel = await body(canvasElement).findByRole('complementary', { name: 'Lena Fischer' });
        await expect(args.onOpenRecording).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm4' }));
        await expect(panel).toHaveTextContent('The only flag in this recording.');
        await userEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        panel = await body(canvasElement).findByRole('complementary', { name: 'Ada Ibrahim' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Previous' }));
        panel = await body(canvasElement).findByRole('complementary', { name: 'Lena Fischer' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(body(canvasElement).queryByRole('complementary')).toBeNull());

        await userEvent.click(canvas.getByRole('button', { name: 'Isaac Bloom' }));
        panel = await body(canvasElement).findByRole('complementary', { name: 'Isaac Bloom' });
        await expect(within(panel).getByRole('button', { name: 'Next' })).toBeDisabled();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body(canvasElement).queryByRole('complementary')).toBeNull());
    },
};

/** Start reviewing, a row's moment and Review recording report their recording; nothing opens yet. */
export const ReviewActions = {
    name: 'Test: review actions report their recording',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start reviewing' }));
        await expect(args.onStartReviewing).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm1', severity: 'High' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Camera off for 4 minutes of breakout goal setting.' }));
        await expect(args.onReviewRecording).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm7' }));
        await expect(body(canvasElement).queryByRole('complementary'), 'the moment opens the review, not the Panel').toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Elena Hayes' }));
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Elena Hayes' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Review recording' }));
        await expect(args.onReviewRecording).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm3' }));
        await expectMine(canvas);
    },
};

/** Highlights, Feedback and Debrief are not built: a press reports the tab and Flags stays. */
export const OtherTabs = {
    name: 'Test: other tabs report and stay on Flags',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('tab', { name: 'Highlights' }));
        await expect(args.onTabChange).toHaveBeenLastCalledWith('highlights');
        await expect(canvas.getByRole('tab', { name: 'Flags' })).toHaveAttribute('aria-selected', 'true');
        await expect(table(canvas)).toBeInTheDocument();
    },
};

/** Scope: All tutors adds the Supervisor column; Severity: High keeps the five High recordings. */
export const AllTutorsHigh = {
    name: 'Test: all tutors, High only',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('table', { name: 'Flagged recordings' });
        await pickFilter(canvasElement, 'Scope: Mine · CMU, A to K', /^All tutors/);
        await expect(await canvas.findByRole('columnheader', { name: /Supervisor/ })).toBeInTheDocument();
        await expect(canvas.queryByText(/of 70 recordings/)).toBeNull();
        await pickFilter(canvasElement, 'Severity: All', 'High');
        await expect(args.onFilterChange).toHaveBeenLastCalledWith({ status: 'To review', scope: 'All tutors', area: 'All', severity: 'High' });
        await expect(tutors(canvas)).toEqual(['Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Paula Romero', 'Nell Turner']);
        await expect(bodyRows(canvas).map((row) => row.cells[3].textContent)).toEqual(['You', 'You', 'You', 'Dana Morris', 'Dana Morris']);
        await expect(canvas.getByText('5 of 70 recordings')).toBeInTheDocument();
    },
};

/** A tutor search narrows the list and counts it; Reset filters clears it and shows every tutor. */
export const SearchAndReset = {
    name: 'Test: search and reset',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.type(await canvas.findByRole('searchbox'), 'nadia');
        await expect(args.onSearchChange).toHaveBeenLastCalledWith('nadia');
        await expect(tutors(canvas)).toEqual(['Nadia Farah']);
        await expect(canvas.getByText('1 of 70 recordings')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await expect(canvas.getByRole('searchbox')).toHaveValue('');
        await expect(canvas.getByRole('button', { name: 'Scope: All tutors' })).toBeInTheDocument();
        await expect(canvas.getByText('1–15 of 23 recordings')).toBeInTheDocument();
    },
};

/** Status: Decided lists my decided recordings, each with its decision, and no Start reviewing. */
export const Decided = {
    name: 'Test: decided recordings',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('table', { name: 'Flagged recordings' });
        await pickFilter(canvasElement, 'Status: To review', 'Decided');
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Start reviewing' })).toBeNull());
        await expect(canvas.getByText('8 of 104 recordings')).toBeInTheDocument();
        const decisions = bodyRows(canvas).map((row) => row.cells[1].textContent.split('.').pop().replace('”', ''));
        await expect(decisions).toEqual(['Excused', 'Not a violation', 'Not a violation', 'Unexcused', 'Unexcused', 'Excused', 'Excused', 'Unexcused']);
        await userEvent.click(canvas.getByText('Jordan Diaz'));
        await expect(body(canvasElement).queryByRole('complementary'), 'a decided recording has no quick look').toBeNull();
    },
};

/** More actions › Export as CSV says it exported my scope. */
export const ExportCsv = {
    name: 'Test: export as CSV',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'More actions' }));
        await userEvent.click(await body(canvasElement).findByRole('menuitem', { name: 'Export as CSV' }));
        await expect(args.onExport).toHaveBeenCalled();
        await expect(await canvas.findByText('CSV exported')).toBeInTheDocument();
        await expect(canvas.getByText('Your scope, last 4 weeks.')).toBeInTheDocument();
    },
};

/** Caught up in my scope: See all tutors lists the recordings waiting in Dana Morris’s scope. */
export const CaughtUpSeeAll = {
    name: 'Test: caught up, see all tutors',
    tags: TEST,
    args: { recordings: CAUGHT_UP_RECORDINGS, totals: CAUGHT_UP_TOTALS },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('You’re caught up')).toBeInTheDocument();
        await expect(canvas.getByText('0 of 56 recordings')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'See all tutors' }));
        await expect(await canvas.findByRole('table', { name: 'Flagged recordings' })).toBeInTheDocument();
        await expect(tutors(canvas).slice(0, 2)).toEqual(['Paula Romero', 'Nell Turner']);
    },
};
