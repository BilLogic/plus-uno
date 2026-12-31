import React, { useEffect, useState } from 'react';
import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { setTestViewport, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';
import { brokenHeaderWords, cutCells } from '@/storybook-docs/lib/cut-text.js';
import { chooseReason } from '@/flows/toolkit/no-show/NoShowFlow.play.js';
import { answerReport } from '@/flows/toolkit/report/ReportFlow.play.js';
import { answerSessionInformation } from '@/flows/toolkit/reflection/SessionInformationStep.play.js';
import { answerStudents } from '@/flows/toolkit/reflection/StudentsStep.play.js';
import { answerWrapUp } from '@/flows/toolkit/reflection/WrapUpStep.play.js';
import { REFLECTIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import ReflectionsJourney from '@/flows/toolkit/reflections/ReflectionsJourney.jsx';
import ReflectionsPage from '@/flows/toolkit/reflections/ReflectionsPage.jsx';

/**
 * Toolkit › Reflections: the tutor's own reflections on one page. The Due
 * banner says how many are owed (or that the tutor is caught up), the Past
 * week charts read the tutor's submitted answers, and All reflections lists
 * every session, owed first, each row opening its form or the sent
 * reflection. An owed row says what it waits for in one word. Both report the row and its action through `onOpen`; the
 * banner's Write reflection calls `onWriteReflection`. Data lives in memory
 * and resets on reload.
 *
 * One story per drawn board (1.1 owed, 1.2 submitted), each ending on its
 * board, then a new tutor's page, loading and the load that failed; walks beyond a board are `Test: …` stories, kept out of the sidebar.
 * Whole flow is the journey: the list opens each row's form (reflect, explain an
 * absence, report what happened, or read a sent one) and every way out comes back to it,
 * all in memory (`ReflectionsJourney.jsx`), with the list as it was left and
 * each form's answers kept until they are sent. A `Test: …` journey story walks
 * to each of the four forms and back.
 * A story with a play is a test: `Reflections.test.jsx` runs each one on
 * jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/reflections/Reflections.stories.jsx
 */
export default {
    // These stories read every column, so they run on a 1280 screen; narrower ones leave columns out.
    beforeEach: async () => {
        if (!window.__vitest_browser__) return undefined;
        const { innerWidth, innerHeight } = window;
        await setTestViewport(1280, 900);
        return () => setTestViewport(innerWidth, innerHeight);
    },
    title: 'Screens/Toolkit/Reflections/Overview',
    component: ReflectionsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true, redline: { phone: true } },
    args: { state: 'owed', onOpen: fn(), onWriteReflection: fn(), onRetry: fn(), onInbox: fn(), onViewChange: fn() },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <ReflectionsPage {...args} />
        </div>
    ),
};

const table = (canvas) => canvas.getByRole('table', { name: 'Reflections, owed first' });

/** The body rows of the All reflections table, top to bottom. */
const bodyRows = (canvas) => within(table(canvas)).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

const rowFor = (canvas, date) => {
    const row = bodyRows(canvas).find((r) => within(r).queryByText(date));
    if (!row) throw new Error(`No row for ${date}`);
    return row;
};

/**
 * The buttons' column is announced as "Action" and draws no heading, as the
 * boards draw it. Rects are only real in a browser; jsdom checks the name.
 */
const expectActionHeaderHidden = async (canvas) => {
    const header = within(table(canvas)).getByRole('columnheader', { name: 'Action' });
    const box = within(header).getByText('Action').getBoundingClientRect();
    await expect(box.width * box.height, 'the Action header is not drawn').toBeLessThanOrEqual(1);
};

/**
 * From 1280 wide (Sidebar open) the School and Teacher headers read on one
 * line: its label as tall as Date's, never wrapped a letter at a time. Rects
 * are only real in a browser, and below that width the columns are still a
 * design question, so jsdom and narrower frames skip it.
 */
const expectSchoolHeaderOneLine = async (canvas) => {
    if (window.innerWidth < 1280) return;
    const label = (name) => within(within(table(canvas)).getByRole('columnheader', { name: new RegExp(`^${name}`) }))
        .getByText(name).getBoundingClientRect();
    await expect(label('School').height, 'the School header is one line').toBe(label('Date').height);
    await expect(label('Teacher').height, 'the Teacher header is one line').toBe(label('Date').height);
};

const pill = (canvas, name) => canvas.getByRole('tab', { name });

/**
 * From 1280 wide the three page blocks keep the Page stack gap, Time shows
 * whole, and the ring on a view pill that has focus is not clipped by the views scroller.
 * Tab boxes stay on the section's left edge. Rects are only real in a
 * browser, so jsdom and narrower frames skip this.
 */
const expectReflectionsLayout = async (canvas) => {
    if (window.innerWidth < 1280) return;
    const due = canvas.getByTestId('due-banner');
    const past = canvas.getByTestId('charts-section');
    const all = canvas.getByTestId('reflections-table');
    const stack = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--page-stack-md'));
    await expect(past.getBoundingClientRect().top - due.getBoundingClientRect().bottom, 'Past week sits a page stack below the Due banner').toBeGreaterThanOrEqual(stack - 1);
    await expect(all.getBoundingClientRect().top - past.getBoundingClientRect().bottom, 'All reflections sits a page stack below Past week').toBeGreaterThanOrEqual(stack - 1);

    const timeCells = [...table(canvas).querySelectorAll('tbody tr')].map((row) => row.querySelectorAll('td')[1]?.querySelector('.plus-table-cell-text'));
    for (const text of timeCells) {
        if (!text || !text.clientWidth) continue;
        await expect(text.scrollWidth, `Time "${text.textContent}" shows whole`).toBeLessThanOrEqual(text.clientWidth + 1);
        await expect(text.textContent, 'Time keeps AM/PM').toMatch(/[AP]M$/);
    }

    const views = canvas.getByRole('tablist', { name: 'Which reflections' }).closest('.plus-section-row__views');
    const tabs = [...views.querySelectorAll('[role="tab"]')];
    const heading = canvas.getByRole('heading', { name: 'All reflections' });
    await expect(Math.abs(tabs[0].getBoundingClientRect().left - heading.getBoundingClientRect().left), 'the first pill stays on the section edge').toBeLessThanOrEqual(1);
    for (const tab of tabs) {
        await expect(Math.round(tab.getBoundingClientRect().height), `${tab.textContent} stays 32 tall`).toBe(32);
    }
    tabs[0].focus();
    const ring = parseFloat(getComputedStyle(tabs[0]).outlineWidth) + parseFloat(getComputedStyle(tabs[0]).outlineOffset);
    const tabBox = tabs[0].getBoundingClientRect();
    const viewsBox = views.getBoundingClientRect();
    await expect(tabBox.top - ring, 'the focus ring is not cut at the top').toBeGreaterThanOrEqual(viewsBox.top - 0.5);
    await expect(tabBox.bottom + ring, 'the focus ring is not cut at the bottom').toBeLessThanOrEqual(viewsBox.bottom + 0.5);
    await expect(tabBox.left - ring, 'the focus ring is not cut at the left').toBeGreaterThanOrEqual(viewsBox.left - 0.5);
};

/**
 * Runs a layout check at the width the boards draw. The test runner's own
 * window is narrower, so without this the check would skip itself there.
 */
const atDrawnWidth = async (run) => {
    if (navigator.userAgent.includes('jsdom')) return;
    await withTestViewport(1280, 900, run);
};

/** Walks beyond a drawn board: run as tests, left out of the Storybook sidebar. */
const TEST = ['!dev'];

/** What Sam R. wrote on closing the Thu, Nov 12 escalation, as the row's one tag tells it. */
const CLOSED_ESCALATION = "Escalation closed. Sam R.: Called the school counselor; she checked in with Iris's family that week.";

/** The Due banner's on-time meter. */
const meter = (canvas) => canvas.getByRole('meter', { name: 'Written within 24 hours' });

/** A chart, named by its card title. */
const chart = (canvas, title) => canvas.getByRole('group', { name: title });

/**
 * Session ratings as the Charts part draws it: one line, no legend, and only
 * the first and last session dates on the axis, level. The chart keeps its
 * screen-reader summary.
 */
const expectQuietRatings = async (canvas, first, last, points) => {
    const ratings = chart(canvas, 'Session ratings');
    await waitFor(() => expect(ratings.querySelector('.highcharts-container')).not.toBeNull());
    await expect(within(ratings).queryByRole('list', { name: /^Toggle series visibility/ })).toBeNull();
    await expect(within(ratings).queryByRole('button', { name: 'Show Your rating' })).toBeNull();
    const labels = [...ratings.querySelectorAll('.highcharts-xaxis-labels text')]
        .filter((label) => /^\w{3}, \w{3} \d+$/.test(label.textContent?.trim()));
    await expect(labels.map((label) => label.textContent)).toEqual([first, last]);
    for (const label of labels) await expect(label.getAttribute('transform') ?? '').not.toContain('rotate');
    await expect(within(ratings).getByText(`Line chart with ${points} data points.`)).toBeInTheDocument();
};

/** The lines a chart draws for a selector: those with a stroke, so a zero-width grid line does not count. */
const drawnLines = (root, selector) => [...root.querySelectorAll(selector)].filter((line) => Number(line.getAttribute('stroke-width') ?? 1) > 0);

/** Waits for the chart in a card to draw, and returns the card's chart group. */
const drawnChart = async (canvas, title) => {
    const group = chart(canvas, title);
    await waitFor(() => expect(group.querySelector('.highcharts-container')).not.toBeNull());
    return group;
};

/**
 * The fills of a chart's bars or segments, in data order. Bars are drawn
 * only in a browser: jsdom has no layout to size the plot, so there it is
 * empty and the checks on it hold vacuously.
 */
const pointFills = (group) => [...group.querySelectorAll('.highcharts-series .highcharts-point')].map((point) => point.getAttribute('fill'));

/**
 * The legend's counts sit flush to the chart's end edge and its names at the
 * start, as the Charts part sets them. Boxes are only real in a browser.
 */
const expectCountsAtEnd = async (group) => {
    const chartBox = group.querySelector('.highcharts-container').getBoundingClientRect();
    for (const item of group.querySelectorAll('.highcharts-legend-item')) {
        const count = within(item).getByText(/^\d+$/).getBoundingClientRect();
        if (!count.width) continue;
        await expect(Math.abs(chartBox.right - count.right), 'the count ends at the chart edge').toBeLessThanOrEqual(1);
    }
};

/** Each goal answer's fixed color, in form order, whatever the counts. */
const GOAL_COLORS = ['var(--chart-success-bold)', 'var(--chart-success)', 'var(--chart-warning)'];

/**
 * Goal progress as the Charts part draws it: one bar of the answers in form
 * order, no axes, and a legend that carries the counts, its swatches in the
 * segments' colors. Returns the colors, in form order.
 */
const expectGoalProgress = async (canvas, legend) => {
    const goals = await drawnChart(canvas, 'Goal progress');
    await expect(within(goals).getByText('Bar chart with 3 data series.')).toBeInTheDocument();
    // The legend only names the segments: no show/hide buttons, and a click hides nothing.
    await expect(within(goals).queryByRole('list', { name: /^Toggle series visibility/ })).toBeNull();
    // Each legend line holds the name and, apart from it, the count.
    const items = [...goals.querySelectorAll('.highcharts-legend-item')];
    const lines = items.map((item) => `${within(item).getByText(/\D/).textContent} ${within(item).getByText(/^\d+$/).textContent}`);
    await expect(lines).toEqual(legend);
    await userEvent.click(within(items[0]).getByText(/\D/));
    await expect(goals.querySelector('.highcharts-legend-item-hidden')).toBeNull();
    await userEvent.unhover(within(items[0]).getByText(/\D/));
    // The legend fits under the bar; boxes are only real in a browser.
    const last = items.at(-1).getBoundingClientRect();
    if (last.height) await expect(last.bottom, 'the legend fits the chart').toBeLessThanOrEqual(goals.querySelector('.highcharts-container').getBoundingClientRect().bottom);
    await expect(goals.querySelector('.highcharts-axis-labels')).toBeNull();
    await expect(drawnLines(goals, '.highcharts-grid path, .highcharts-axis-line')).toEqual([]);
    const swatches = [...goals.querySelectorAll('.highcharts-legend-item .highcharts-point')].map((swatch) => swatch.getAttribute('fill'));
    const segments = pointFills(goals);
    if (segments.length) await expect(segments).toEqual(swatches);
    await expectCountsAtEnd(goals);
    return swatches;
};

/**
 * Needs support as the Charts part draws it: one row per student, most
 * sessions first, with a dot per session, oldest first, filled in the Needs
 * support color where that was the answer.
 */
const expectNeedsSupport = async (canvas, students) => {
    const rows = within(chart(canvas, 'Needs support')).getAllByRole('img');
    await expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual(students.map(({ name, count }) => `${name}, ${count} sessions`));
    for (const [i, row] of rows.entries()) {
        const marks = [...row.querySelectorAll('.plus-dot-rows__dot')].map((dot) => dot.classList.contains('plus-dot-rows__dot--on'));
        await expect(marks).toEqual(students[i].marks);
    }
};

/** The words the charts leave to their hover text and their screen-reader summaries. */
const expectQuietCards = async (canvas, answers) => {
    const summaries = ['Your answer to "How did it go?" 1 is Rough, 5 is Great.', `"Goal progress this week", one answer per student. ${answers}.`, 'Same goal question, by student. Everyone else: on track or ahead.'];
    // A chart can redraw and replace its summary right after it is found, so the query and the check retry together.
    for (const words of summaries) await waitFor(() => expect(canvas.getByText(words)).toBeInTheDocument());
    const captions = [...canvas.getByTestId('charts-section').querySelectorAll('.plus-container-card-description')].map((caption) => caption.textContent);
    await expect(captions).toEqual(['By session']);
};

const NEEDS_SUPPORT = [
    { name: 'Iris Calloway', count: '3 of 3', marks: [true, true, true] },
    { name: 'Wren Haddad', count: '1 of 3', marks: [false, true, false] },
];

/**
 * Board 1.1, Reflections: owed. Four reflections to write: the card names the
 * one its button opens, Wed, Nov 18, then the oldest, Tue, Nov 3; the on-time
 * meter at 4 of 8; the charts count submitted
 * answers only; owed rows lead the table, each with one word for what it
 * opens, and the missed-session rows keep Overdue. Each row has one tag; Thu,
 * Nov 12's closed escalation is in its Submitted tag's tooltip.
 */
export const Owed = {
    name: 'Reflections: owed',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();

        await expect(canvas.getByRole('button', { name: /^Inbox, 3 unread notifications/ })).toBeInTheDocument();
        await expect(canvas.queryByRole('link', { name: /^Inbox/ })).toBeNull();

        await expect(canvas.getByRole('heading', { name: '4 reflections to write' })).toBeInTheDocument();
        await expect(canvas.getByText('Next is Wed, Nov 18, due in 5 h. The oldest is from Tue, Nov 3.')).toBeInTheDocument();
        await expect(meter(canvas)).toHaveAttribute('aria-valuenow', '4');
        await expect(meter(canvas)).toHaveAttribute('aria-valuemax', '8');
        await expect(meter(canvas)).toHaveAttribute('aria-valuetext', '4 of 8');
        await expect(canvas.getByRole('button', { name: 'Write reflection' })).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { name: 'Past week' })).toBeInTheDocument();
        await expect(canvas.getByText('Nov 10 to Nov 17')).toBeInTheDocument();
        for (const title of ['Session ratings', 'Goal progress', 'Needs support']) {
            await expect(canvas.getByRole('heading', { name: title })).toBeInTheDocument();
            await expect(chart(canvas, title)).toBeInTheDocument();
        }
        await expectQuietRatings(canvas, 'Tue, Nov 10', 'Tue, Nov 17', 5);
        const goalColors = await expectGoalProgress(canvas, ['Ahead of goal 3', 'On track 4', 'Needs support 4']);
        await expect(goalColors).toEqual(GOAL_COLORS);
        await expectNeedsSupport(canvas, NEEDS_SUPPORT);
        await expectQuietCards(canvas, '11 answers across 5 reflections');

        await expect(canvas.getByRole('heading', { name: 'All reflections' })).toBeInTheDocument();
        await expect(pill(canvas, 'All')).toHaveAttribute('aria-selected', 'true');
        const dates = bodyRows(canvas).map((row) => row.textContent);
        await expect(dates).toHaveLength(9);
        await expect(dates[0]).toContain('Wed, Nov 18');
        await expect(dates[0]).toContain('Due in 5 h');
        await expect(dates[4]).toContain('Tue, Nov 17');

        const missed = rowFor(canvas, 'Thu, Nov 5');
        await expect(missed).toHaveTextContent('Overdue');
        await expect(within(missed).getByRole('button', { name: 'Explain absence for Thu, Nov 5' })).toBeInTheDocument();
        const unrecorded = rowFor(canvas, 'Mon, Nov 9');
        await expect(unrecorded).toHaveTextContent('Overdue');
        await expect(within(unrecorded).getByRole('button', { name: 'Write the reflection for Mon, Nov 9' })).toBeInTheDocument();
        await expect(within(rowFor(canvas, 'Tue, Nov 3')).getByRole('button', { name: 'Write the reflection for Tue, Nov 3' })).toBeInTheDocument();
        const escalated = rowFor(canvas, 'Thu, Nov 12');
        await expect(escalated).toHaveTextContent('Submitted');
        await expect(within(escalated).queryByText('Escalation · Closed')).toBeNull();
        await expect(within(escalated).getByText('Submitted').closest('[tabindex="0"]')).toHaveAccessibleDescription(CLOSED_ESCALATION);
        // One tag a row, whatever else happened to the session.
        for (const row of bodyRows(canvas)) await expect(row.querySelectorAll('.plus-status')).toHaveLength(1);
        await expect(within(escalated).getByRole('link', { name: 'Thu, Nov 12' })).toBeInTheDocument();
        await expect(rowFor(canvas, 'Mon, Nov 9')).toHaveTextContent('Westview K-8');
        await expect(rowFor(canvas, 'Mon, Nov 9')).toHaveTextContent('Mr. Okafor');
        await expect(rowFor(canvas, 'Mon, Nov 9')).toHaveTextContent('Omar');
        await expect(canvas.getByText('1–9 of 9')).toBeInTheDocument();
        await expectActionHeaderHidden(canvas);
        await atDrawnWidth(async () => {
            await expectSchoolHeaderOneLine(canvas);
            await expectReflectionsLayout(canvas);
        });
    },
};

/** A missed session's row, further down All reflections, offering Explain. */
export const OwedMissedSession = {
    name: 'Reflections: a missed session',
    play: async ({ canvasElement }) => {
        const explain = await within(canvasElement).findByRole('button', { name: 'Explain absence for Thu, Nov 5' });
        // The row is below the fold; the screen scrolls to it.
        explain.scrollIntoView({ block: 'center' });
    },
};

/** On a phone, nothing scrolls sideways, and the card's Write reflection and each row's button are in view. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    args: Owed.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByTestId('due-banner-write-button'),
            ...canvas.getAllByRole('button', { name: /^(Write|View) the reflection for/ }).slice(0, 3),
        ]);
    },
};

/**
 * Board 1.2, Reflections: submitted. Caught up: the banner says so with no
 * action and the meter stays; the charts count the longer period; the table
 * lists the nine sessions, all submitted, newest first.
 */
export const Submitted = {
    name: 'Reflections: submitted',
    args: { state: 'caughtUp' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { name: "You're caught up" })).toBeInTheDocument();
        await expect(canvas.queryByText('No reflections to write.')).toBeNull();
        await expect(meter(canvas)).toHaveAttribute('aria-valuetext', '5 of 9');
        await expect(canvas.queryByRole('button', { name: 'Write reflection' })).toBeNull();

        await expect(canvas.getByText('Nov 9 to Nov 17')).toBeInTheDocument();
        await expectQuietRatings(canvas, 'Mon, Nov 9', 'Tue, Nov 17', 6);
        const goalColors = await expectGoalProgress(canvas, ['Ahead of goal 3', 'On track 5', 'Needs support 4']);
        await expect(goalColors).toEqual(GOAL_COLORS);
        await expectNeedsSupport(canvas, NEEDS_SUPPORT);
        await expectQuietCards(canvas, '12 answers across 6 reflections');

        const rows = bodyRows(canvas);
        await expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
            'Wed, Nov 18', 'Tue, Nov 17', 'Mon, Nov 16', 'Fri, Nov 13', 'Thu, Nov 12',
            'Tue, Nov 10', 'Mon, Nov 9', 'Thu, Nov 5', 'Tue, Nov 3',
        ]);
        for (const row of rows) {
            await expect(row).toHaveTextContent(/Submitted|Didn’t happen|Pending/);
            await expect(within(row).getByRole('link')).toHaveAttribute('href');
            await expect(row.querySelector('.plus-row-action'), 'a sent row asks for nothing').toBeNull();
        }
        await expect(canvas.getByText('1–9 of 9')).toBeInTheDocument();
        await expectActionHeaderHidden(canvas);
    },
};

/**
 * A new tutor, before the first session: the empty state says when the first
 * reflection is due and links to the Help Center. There is no card, no chart
 * and no list until there is a reflection, and Feedback has nothing to rate
 * yet either.
 */
export const NewTutor = {
    name: 'New tutor',
    args: { state: 'new' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'No reflections yet' })).toBeInTheDocument();
        await expect(canvas.getByText('Your first one is due 24 hours after your first session ends.')).toBeInTheDocument();
        const help = canvas.getByRole('link', { name: /^How reflections work ?\(opens in a new tab\)$/ });
        await expect(help).toHaveAttribute('href', 'https://plus-tutors.notion.site/Complete-and-Manage-Session-Reflections-392b7cca4982804cb6bdf4a0c7f9c435');
        await expect(help).toHaveAttribute('target', '_blank');
        await expect(help).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(canvas.queryByTestId('due-banner')).toBeNull();
        await expect(canvas.queryByRole('heading', { name: 'Past week' })).toBeNull();
        await expect(canvas.queryByRole('table')).toBeNull();
    },
};

/** Loading: the shapes of the top card, the charts and the list, and a status that says so. */
export const Loading = {
    name: 'Loading',
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
        await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Loading reflections…'));
        await expect(canvasElement.querySelector('[aria-busy="true"]')).toBeInTheDocument();
        await expect(canvas.queryByRole('table')).toBeNull();
        await expect(canvas.queryByText("You're caught up")).toBeNull();
    },
};

/** Error: the reflections did not load, with Try again. */
export const LoadError = {
    name: 'Error',
    args: { state: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const alert = await canvas.findByRole('alert');
        await expect(within(alert).getByRole('heading', { level: 2, name: 'Your reflections didn’t load' })).toBeInTheDocument();
        await expect(alert).toHaveTextContent('Check your connection, then try again.');
        await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
        await expect(canvas.queryByRole('table')).toBeNull();
    },
};

/** Moves the mounted `LoadingHost` to a state, as a load that ends does. */
let showState;

/** Holds the page's state as a host does, from `state`: Try again loads, and a play ends the load with `showState`. */
const LoadingHost = ({ state: initial, ...args }) => {
    const [state, setState] = useState(initial);
    useEffect(() => { showState = setState; }, []);
    return (
        <div style={{ blockSize: '100vh' }}>
            <ReflectionsPage {...args} state={state} onRetry={() => setState('loading')} />
        </div>
    );
};

/**
 * Try again takes itself away, so focus goes to the page title and stays
 * there while the page loads and once the list is in.
 */
export const RetryKeepsFocus = {
    name: 'Test: try again keeps focus',
    tags: TEST,
    args: { state: 'error' },
    render: (args) => <LoadingHost {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        (await canvas.findByRole('button', { name: 'Try again' })).focus();
        await userEvent.keyboard('{Enter}');
        const title = canvas.getByRole('heading', { level: 1, name: 'Reflections' });
        await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Loading reflections…'));
        await expect(title).toHaveFocus();
        showState('owed');
        await expect(await canvas.findByRole('table', { name: 'Reflections, owed first' })).toBeInTheDocument();
        await expect(title).toHaveFocus();
        await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Reflections loaded'));
    },
};

/** The tops of the page's blocks and of the list's first row, in order down the page. */
const blockTops = (root) => [
    ...root.querySelectorAll('.plus-container-card, .plus-container-section, tbody tr:first-child'),
].map((block) => Math.round(block.getBoundingClientRect().top));

/** The loading shapes stand where the page's own blocks will: nothing moves when the reflections arrive. */
export const LoadingHoldsTheShape = {
    name: 'Test: nothing moves when the list loads',
    tags: TEST,
    args: { state: 'loading' },
    render: (args) => <LoadingHost {...args} />,
    play: async ({ canvasElement }) => {
        // Boxes are only real in a browser.
        if (navigator.userAgent.includes('jsdom')) return;
        const loading = {};
        const widths = [1440, 1280, 1024, 768];
        for (const width of widths) await withTestViewport(width, 900, async () => {
            await expect(canvasElement.querySelector('main [aria-busy="true"]'), `still loading at ${width}`).toBeInTheDocument();
            loading[width] = blockTops(canvasElement);
        });
        showState('owed');
        await within(canvasElement).findByRole('table', { name: 'Reflections, owed first' });
        for (const width of widths) {
            await withTestViewport(width, 900, async () => {
                await waitFor(() => expect(blockTops(canvasElement), `the blocks at ${width}`).toEqual(loading[width]));
            });
        }
    },
};

/**
 * The closed escalation behind a Submitted tag is read without a mouse: the
 * tag takes keyboard focus and shows Sam R.'s note, and a press shows it too,
 * as a tap on a tablet does.
 */
export const ReadAClosedEscalation = {
    name: 'Test: read a closed escalation',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const tag = within(rowFor(canvas, 'Thu, Nov 12')).getByText('Submitted').closest('[tabindex="0"]');
        await expect(tag, 'the tag takes focus').not.toBeNull();
        tag.focus();
        await expect(await body.findByRole('tooltip')).toHaveTextContent(CLOSED_ESCALATION);
        tag.blur();
        await waitFor(() => expect(body.queryByRole('tooltip')).toBeNull());
        await userEvent.pointer([{ keys: '[TouchA]', target: tag }]);
        await expect(await body.findByRole('tooltip')).toHaveTextContent(CLOSED_ESCALATION);
    },
};

/** The pills filter the table: To write keeps the owed rows, Submitted the rest, All brings every row back. */
export const FilterByPills = {
    name: 'Test: filter with the pills',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await expect(bodyRows(canvas)).toHaveLength(9);

        await userEvent.click(pill(canvas, 'To write'));
        await expect(pill(canvas, 'To write')).toHaveAttribute('aria-selected', 'true');
        const owed = bodyRows(canvas);
        await expect(owed).toHaveLength(4);
        for (const row of owed) await expect(row).not.toHaveTextContent('Submitted');

        await userEvent.click(pill(canvas, 'Submitted'));
        const submitted = bodyRows(canvas);
        await expect(submitted).toHaveLength(5);
        for (const row of submitted) await expect(row).toHaveTextContent('Submitted');

        await userEvent.click(pill(canvas, 'All'));
        await expect(bodyRows(canvas)).toHaveLength(9);
        await atDrawnWidth(() => expectReflectionsLayout(canvas));
    },
};

/** Caught up, To write has nothing left: the empty state stands in for the table. */
export const CaughtUpToWrite = {
    name: 'Test: caught up, To write',
    tags: TEST,
    args: { state: 'caughtUp' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await userEvent.click(pill(canvas, 'To write'));
        await expect(await canvas.findByText('All done')).toBeInTheDocument();
        await expect(canvas.getByText('No reflections to write right now.')).toBeInTheDocument();
        await expect(canvas.queryByRole('columnheader', { name: /Date/ })).toBeNull();
    },
};

/**
 * The seam test: each row, and the word on an owed one, reports the row and what
 * it opens through `onOpen`, and the banner's Write reflection calls its own handler.
 * Wiring those to the Reflect and No-show forms is the journey's job;
 * this story holds the contract it builds on.
 */
export const RowActions = {
    name: 'Test: row actions',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        const cases = [
            ['Write the reflection for Wed, Nov 18', 'Wed, Nov 18', 'write'],
            ['Explain absence for Thu, Nov 5', 'Thu, Nov 5', 'explain-absence'],
            ['Write the reflection for Mon, Nov 9', 'Mon, Nov 9', 'write'],
        ];
        for (const [name, date, action] of cases) {
            await userEvent.click(canvas.getByRole('button', { name }));
            await expect(args.onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ date }), action);
        }
        await expect(args.onOpen, 'a word never opens the row too').toHaveBeenCalledTimes(cases.length);

        // The row opens the same place as its word; a sent one has no word and opens to be read.
        for (const [date, action] of [['Mon, Nov 9', 'write'], ['Tue, Nov 17', 'view']]) {
            await userEvent.click(canvas.getByRole('link', { name: date }));
            await expect(args.onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ date }), action);
        }
        const sent = rowFor(canvas, 'Tue, Nov 17');
        await expect(within(sent).queryByText('View'), 'a sent row asks for nothing').toBeNull();
        await userEvent.click(within(sent).getByText('Lincoln Middle'));
        await expect(args.onOpen).toHaveBeenCalledTimes(cases.length + 3);

        await userEvent.click(canvas.getByRole('button', { name: 'Write reflection' }));
        await expect(args.onWriteReflection).toHaveBeenCalledTimes(1);
    },
};

/** At 768 the date, the time and the students show whole. */
export const TestRowsFitTablet = {
    name: 'Test: rows fit at 768',
    tags: TEST,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(768, 1024, async () => {
            const table = await within(canvasElement).findByRole('table');
            await waitFor(() => expect(cutCells(table, [0, 1, 4])).toEqual([]));
            await expect(brokenHeaderWords(table)).toEqual([]);
        });
    },
};

/** At 1280 no cell in any column is cut, and the table does not scroll sideways. */
export const TestRowsFitDesktop = {
    name: 'Test: rows fit at 1280',
    tags: TEST,
    play: async ({ canvasElement }) => {
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(1280, 800, async () => {
            const table = await within(canvasElement).findByRole('table');
            await waitFor(() => expect(cutCells(table, [0, 1, 2, 3, 4, 5, 6])).toEqual([]));
            for (let el = table.parentElement; el && el !== canvasElement.ownerDocument.body; el = el.parentElement) {
                if (['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) {
                    await expect(el.scrollWidth, 'the table scrolls sideways').toBeLessThanOrEqual(el.clientWidth);
                }
            }
        });
    },
};

/**
 * `returnFocusTo` puts focus on the row it names when the page opens, as a
 * form left for the list does: here the Wed, Nov 18 row's Write.
 */
export const ReturnFocus = {
    name: 'Test: focus returned to a row',
    tags: TEST,
    args: { returnFocusTo: REFLECTIONS_PAGE.owed.reflections.find((row) => row.date === 'Wed, Nov 18').id },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const name = canvas.getByRole('link', { name: 'Wed, Nov 18' });
        await waitFor(() => expect(name).toHaveFocus());
    },
};

/* The journey: the list opens each row's form and every way out comes back. */

/** The journey's render, keyed by `state` so changing the control starts it over: the list and the form it opens fill the story's window, as a page fills the app. */
const renderJourney = ({ state }) => (
    <div style={{ blockSize: '100vh' }}>
        <ReflectionsJourney key={state} state={state} />
    </div>
);

/** A form is open: its page title, named `title`, shows and holds focus. */
const expectFormOpen = async (canvas, title) => {
    const heading = await canvas.findByRole('heading', { level: 1, name: title });
    await waitFor(() => expect(heading).toHaveFocus());
};

/** Back on the list as drawn: its title shows again, the form is gone, and four are still to write. */
const expectOnList = async (canvas) => {
    await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument());
    await expect(canvas.getByRole('table', { name: 'Reflections, owed first' })).toBeInTheDocument();
    await expect(canvas.queryByRole('group', { name: /actions$/ }), 'no form footer is left').toBeNull();
    await expect(canvas.queryByRole('dialog')).toBeNull();
    await expect(canvas.getByRole('heading', { name: '4 reflections to write' })).toBeInTheDocument();
};

/** Back on the list with focus on the banner's Button named `name`, which opened the form. */
const expectBackOn = async (canvas, name) => {
    await expectOnList(canvas);
    await waitFor(() => expect(canvas.getByRole('button', { name })).toHaveFocus());
};

/** Back on the list with focus on the name of the row that opened the form. */
const expectBackOnRow = async (canvas, date) => {
    await expectOnList(canvas);
    await waitFor(() => expect(canvas.getByRole('link', { name: date })).toHaveFocus());
};

/** A row reads as the list drew it: still owed with `status`, and its one word `text`. */
const expectRowAsDrawn = async (canvas, date, status, text) => {
    const row = rowFor(canvas, date);
    await expect(row).toHaveTextContent(status);
    await expect(row).not.toHaveTextContent('Submitted');
    await expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual([text]);
};

/**
 * The whole flow, clickable from the list: each row opens its form
 * for that row's session, and every way out of a form (its Sidebar back
 * arrow, Save and exit, or its confirmation) returns to the list. The play
 * walks one: Explain absence on Thu, Nov 5 and back by the Sidebar's arrow.
 */
export const WholeFlow = {
    name: 'Whole flow',
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await userEvent.click(canvas.getByRole('button', { name: 'Explain absence for Thu, Nov 5' }));
        await expectFormOpen(canvas, 'Missed session');
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectBackOnRow(canvas, 'Thu, Nov 5');
    },
};

/**
 * Write on the Wed, Nov 18 row opens Reflect for that session at Session
 * information, entered from Reflections: due Thu, Nov 19, Lincoln Middle on
 * Wed, Nov 18 in the session switcher, its roster in the rows. The Sidebar's back arrow
 * returns to the list with focus on the row's name. The Due banner's Write
 * reflection opens the first owed row with its own action, the same form:
 * Save and exit returns focus to the banner's Button, and so does Back to
 * reflections once the three steps are answered and submitted. The list
 * returns as drawn: what it shows after a send is not drawn.
 */
export const JourneyWrite = {
    name: 'Test: write a reflection and come back',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' }));
        await expectFormOpen(canvas, 'Session information');
        await expect(canvas.getByRole('navigation', { name: 'Reflection steps' })).toBeInTheDocument();
        await expect(canvas.getByText('Reflect · due Thu, Nov 19 at 4:30 PM')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /^Switch session: / }))
            .toHaveAccessibleName('Switch session: Wed Nov 18 3:30 PM · Ms. Whitaker');
        await expect(canvas.getByText('Iris Calloway')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectBackOnRow(canvas, 'Wed, Nov 18');

        await userEvent.click(canvas.getByRole('button', { name: 'Write reflection' }));
        await expectFormOpen(canvas, 'Session information');
        await expect(canvas.getByText('Reflect · due Thu, Nov 19 at 4:30 PM')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await expectBackOn(canvas, 'Write reflection');

        await userEvent.click(canvas.getByRole('button', { name: 'Write reflection' }));
        await expectFormOpen(canvas, 'Session information');
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
        await answerStudents(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await canvas.findByRole('heading', { level: 1, name: 'Wrap-up' });
        await answerWrapUp(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const confirmation = await canvas.findByRole('dialog', { name: 'Reflection submitted' });
        const back = within(confirmation).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await userEvent.click(back);
        await expectBackOn(canvas, 'Write reflection');
        await expectRowAsDrawn(canvas, 'Wed, Nov 18', 'Due in 5 h', 'Write');
    },
};

/**
 * Explain absence on the Thu, Nov 5 row opens the No-show form for that
 * session. Save and exit returns focus to the row's name; opened again, a
 * reason chosen and sent, Back to reflections does too. The row then reads
 * Pending, asks for nothing, and opens what was sent as text with Edit
 * explanation, whose Save changes keeps what was changed.
 */
export const JourneyExplainAbsence = {
    name: 'Test: explain an absence and come back',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const name = 'Explain absence for Thu, Nov 5';
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'Missed session');
        await expect(canvas.getByText(/^Lincoln Middle · Ms\. Whitaker · Thu, Nov 5 · 3:30–4:30 PM$/)).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await expectBackOnRow(canvas, 'Thu, Nov 5');

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'Missed session');
        await chooseReason(canvasElement, 'Illness');
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const sent = await canvas.findByRole('dialog', { name: 'Sent to Sam R.' });
        const back = within(sent).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await userEvent.click(back);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const row = rowFor(canvas, 'Thu, Nov 5');
        await expect(row).toHaveTextContent('Pending');
        await expect(within(row).queryByRole('button')).toBeNull();
        await expect(canvas.getByRole('heading', { name: '3 reflections to write' })).toBeInTheDocument();

        await userEvent.click(within(row).getByRole('link', { name: 'Thu, Nov 5' }));
        await expectFormOpen(canvas, 'Missed session');
        await expect(canvas.getByText('Sent to Sam R. on Nov 19')).toBeInTheDocument();
        await expect(canvas.getByText('Illness')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Edit explanation' }));
        await userEvent.type(canvas.getByRole('textbox', { name: /^Anything to add/ }), 'I had a fever.');
        await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
        await expect(await canvas.findByText('I had a fever.')).toBeInTheDocument();
        await expect(canvas.queryByRole('dialog')).toBeNull();
    },
};

/**
 * Mon, Nov 9 did not happen. Its reflection opens on Session information, and
 * ticking Session did not happen turns the page into the report for that
 * session; unticking turns it back. Sent, the row reads Didn't happen, asks for
 * nothing, and opens the report as text with Edit report, whose Save changes
 * keeps what was changed.
 */
export const JourneyReport = {
    name: 'Test: report a session that did not happen and change it',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const name = 'Write the reflection for Mon, Nov 9';
        const tick = () => canvas.getByRole('checkbox', { name: 'Session did not happen' });
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'Session information');
        await userEvent.click(tick());
        await waitFor(() => expect(tick()).toHaveFocus());
        await expect(tick()).toBeChecked();
        await expect(canvas.getByRole('textbox', { name: 'What happened?' })).toBeInTheDocument();
        await userEvent.click(tick());
        await waitFor(() => expect(tick()).toHaveFocus());
        await expect(canvas.queryByRole('textbox', { name: 'What happened?' })).toBeNull();

        await userEvent.click(tick());
        await answerReport(canvas, { reason: 'Technical difficulties', whatHappened: 'Zoom failed to connect.', recording: 'No' });
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        const sent = await canvas.findByRole('dialog', { name: 'Report sent' });
        const back = within(sent).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await userEvent.click(back);

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const row = rowFor(canvas, 'Mon, Nov 9');
        await expect(row).toHaveTextContent('Didn’t happen');
        await expect(row).not.toHaveTextContent('Overdue');
        await expect(within(row).queryByRole('button')).toBeNull();
        await expect(canvas.getByRole('heading', { name: '3 reflections to write' })).toBeInTheDocument();

        await userEvent.click(within(row).getByRole('link', { name: 'Mon, Nov 9' }));
        await expectFormOpen(canvas, 'Session didn’t happen');
        await expect(canvas.getByText('Zoom failed to connect.')).toBeInTheDocument();
        await expect(canvas.getByText('Sent to Sam R. on Nov 19')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Edit report' }));
        await rewrite(canvas.getByRole('textbox', { name: 'What happened?' }), 'The school closed early.');
        await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
        await expect(await canvas.findByText('The school closed early.')).toBeInTheDocument();
        await expect(canvas.queryByRole('dialog')).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Edit report' })).toBeInTheDocument();
    },
};

/**
 * A submitted row opens the reflection read-only on Students: answers
 * as text, nothing to edit, and one footer Button, Edit reflection. The
 * Sidebar's back arrow names Reflections and returns to the list with focus
 * on the row's name.
 */
export const JourneyView = {
    name: 'Test: view a submitted reflection and come back',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const name = 'Tue, Nov 17';
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('link', { name }));
        await expectFormOpen(canvas, 'How did each student do?');
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        await expect(iris.getByText('Needs support')).toBeInTheDocument();
        for (const role of ['radio', 'checkbox', 'textbox']) {
            await expect(canvas.queryAllByRole(role), `no ${role} in the view`).toHaveLength(0);
        }
        const footer = within(canvas.getByRole('group', { name: 'Reflection actions' }));
        await expect(footer.getAllByRole('button').map((button) => button.textContent)).toEqual(['Edit reflection']);

        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectBackOnRow(canvas, 'Tue, Nov 17');
    },
};

/** What opens a row's form: its Button. */
const openerOf = (canvasElement, rowId) => canvasElement.querySelector(`[data-drill-row="${rowId}"]`).querySelector('a[href], button');
const openRow = async (canvasElement, rowId, title) => {
    await userEvent.click(openerOf(canvasElement, rowId));
    await expectFormOpen(within(canvasElement), title);
};

/** Save and exit, then the list with focus on the row that opened the form. */
const saveAndExit = async (canvasElement, rowId) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
    await expectOnList(canvas);
    await waitFor(() => expect(openerOf(canvasElement, rowId)).toHaveFocus());
};

const NOV_18 = 'lincoln-middle-2026-11-18';
const NOV_3 = 'lincoln-middle-2026-11-03';
const NOV_5 = 'lincoln-middle-2026-11-05';
const NOV_9 = 'westview-k-8-2026-11-09';
const NOV_17 = 'lincoln-middle-2026-11-17';

const sessionNote = async (canvas) => {
    const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
    return iris.getByRole('textbox', { name: /^Session note/ });
};
const rewrite = async (field, text) => {
    await userEvent.clear(field);
    await userEvent.type(field, text);
};

/** From the list, a row's reflection past Session information, with nothing recorded. */
const openAtStudents = async (canvasElement, rowId) => {
    const canvas = within(canvasElement);
    await openRow(canvasElement, rowId, 'Session information');
    const noRecording = canvas.getByRole('switch', { name: 'I did not record this session' });
    await expect(noRecording, 'nothing of another session shows').not.toBeChecked();
    await userEvent.click(noRecording);
    await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
    await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
};

/** Save and exit keeps a reflection: opened again, it is on the step the tutor had reached with what they wrote, however often they leave. */
export const KeepsReflections = {
    name: 'Test: save and exit keeps a reflection',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = 'How did each student do?';
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await openAtStudents(canvasElement, NOV_18);
        await rewrite(await sessionNote(canvas), 'More time.');
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await saveAndExit(canvasElement, NOV_18);

        await openRow(canvasElement, NOV_18, title);
        await expect(await sessionNote(canvas)).toHaveValue('More time.');
        await userEvent.type(await sessionNote(canvas), ' Twice.');
        await saveAndExit(canvasElement, NOV_18);

        await openRow(canvasElement, NOV_18, title);
        await expect(await sessionNote(canvas)).toHaveValue('More time. Twice.');
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await expect(canvas.getByRole('switch', { name: 'I did not record this session' })).toBeChecked();

        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await canvas.findByRole('heading', { level: 1, name: title });
        await answerStudents(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await canvas.findByRole('heading', { level: 1, name: 'Wrap-up' });
        await answerWrapUp(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        const confirmation = await canvas.findByRole('dialog', { name: 'Reflection submitted' });
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Back to reflections' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
    },
};

/** Two reflections at once each keep their own answers, and neither shows in the other. */
export const KeepsTwoReflectionsApart = {
    name: 'Test: two reflections are kept apart',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const notes = { [NOV_18]: 'Quiet.', [NOV_3]: 'Lively.' };
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        for (const [rowId, text] of Object.entries(notes)) {
            await openAtStudents(canvasElement, rowId);
            await rewrite(await sessionNote(canvas), text);
            await saveAndExit(canvasElement, rowId);
        }
        for (const [rowId, text] of Object.entries(notes)) {
            await openRow(canvasElement, rowId, 'How did each student do?');
            await expect(await sessionNote(canvas)).toHaveValue(text);
            await saveAndExit(canvasElement, rowId);
        }
    },
};

/** Save and exit keeps a report begun, tick and all. */
export const KeepsAReport = {
    name: 'Test: save and exit keeps a report',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = 'Session information';
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await openRow(canvasElement, NOV_9, title);
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Session did not happen' }));
        await answerReport(canvas, { reason: 'Technical difficulties', whatHappened: 'No Zoom.', recording: 'No' });
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await saveAndExit(canvasElement, NOV_9);

        await openRow(canvasElement, NOV_9, title);
        await expect(canvas.getByRole('checkbox', { name: 'Session did not happen' })).toBeChecked();
        await expect(canvas.getByRole('textbox', { name: 'What happened?' })).toHaveValue('No Zoom.');
        await expect(canvas.getByRole('checkbox', { name: 'Technical difficulties' })).toBeChecked();
        await expect(canvas.getByRole('radio', { name: 'No' })).toBeChecked();
    },
};

/** Save and exit keeps a missed session's explanation. Once it is sent, the row opens what was sent. */
export const KeepsAnExplanation = {
    name: 'Test: save and exit keeps an explanation',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = 'Missed session';
        const notes = () => canvas.getByRole('textbox', { name: /^Anything to add/ });
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await openRow(canvasElement, NOV_5, title);
        await chooseReason(canvasElement, 'Other');
        await userEvent.type(canvas.getByRole('textbox', { name: /^What happened/ }), 'No bus.');
        await userEvent.type(notes(), 'I called.');
        await saveAndExit(canvasElement, NOV_5);

        await openRow(canvasElement, NOV_5, title);
        await expect(canvas.getByRole('textbox', { name: /^What happened/ })).toHaveValue('No bus.');
        await expect(notes()).toHaveValue('I called.');
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        await userEvent.click(within(await canvas.findByRole('dialog')).getByRole('button', { name: 'Back to reflections' }));
        await canvas.findByRole('heading', { name: '3 reflections to write' });

        await userEvent.click(within(rowFor(canvas, 'Thu, Nov 5')).getByRole('link', { name: 'Thu, Nov 5' }));
        await expectFormOpen(canvas, title);
        await expect(canvas.getByText('No bus.')).toBeInTheDocument();
        await expect(canvas.getByText('I called.')).toBeInTheDocument();
        await expect(canvas.queryByRole('textbox')).toBeNull();
    },
};

/**
 * Edits to a submitted reflection are kept the same way: left before Submit,
 * the row opens on them, still being edited. Once sent, the row reads the new
 * answers. Another submitted reflection has neither.
 */
export const KeepsEditsOfASubmittedReflection = {
    name: 'Test: save and exit keeps the edits of a submitted reflection',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = 'How did each student do?';
        const iris = () => canvas.findByRole('region', { name: /^Iris Calloway/ });
        const consistent = async () => within(await iris()).getByRole('radio', { name: 'Consistent' });
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await openRow(canvasElement, NOV_17, title);
        await userEvent.click(canvas.getByRole('button', { name: 'Edit reflection' }));
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Edit reflection' })).toBeNull());
        await userEvent.click(await consistent());
        await saveAndExit(canvasElement, NOV_17);

        await openRow(canvasElement, NOV_17, title);
        await expect(await consistent()).toBeChecked();
        await expect(canvas.queryByText(/· due /), 'still a submitted reflection').toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
        await canvas.findByRole('button', { name: 'Edit reflection' });
        await expect(await iris(), 'the view shows what was saved').toHaveTextContent('Consistent');
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectOnList(canvas);

        await openRow(canvasElement, NOV_17, title);
        await expect(canvas.getByRole('button', { name: 'Edit reflection' })).toBeInTheDocument();
        await expect(await iris()).toHaveTextContent('Consistent');
        await expect(await iris()).not.toHaveTextContent('Gave up quickly');
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectOnList(canvas);

        await openRow(canvasElement, 'westview-k-8-2026-11-16', title);
        await expect(await iris()).toHaveTextContent('Gave up quickly');
    },
};

/** Fills the list to 60 rows for one story, and takes them out again. */
const withSixtyRows = () => {
    const rows = REFLECTIONS_PAGE.owed.reflections;
    const { length } = rows;
    const last = rows.at(-1);
    while (rows.length < 60) rows.push({ ...last, id: `more-${rows.length}`, date: `Mon, Oct ${(rows.length % 28) + 1}`, sortDate: `2026-10-${String((rows.length % 28) + 1).padStart(2, '0')}` });
    return () => { rows.length = length; };
};

/** Back from a form the list is as the tutor left it: the same view, sort and page, with focus on the row that opened the form. */
export const KeepsTheList = {
    name: 'Test: the list keeps its view, sort and page',
    tags: TEST,
    beforeEach: withSixtyRows,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = 'How did each student do?';
        const header = (name) => within(table(canvas)).getByRole('columnheader', { name });
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await userEvent.click(pill(canvas, 'Submitted'));
        await userEvent.click(within(header(/^Date/)).getByRole('button'));
        await waitFor(() => expect(header(/^Date/)).toHaveAttribute('aria-sort', 'ascending'));
        await userEvent.click(canvas.getByRole('button', { name: /page 2/i }));
        await waitFor(() => expect(canvas.getByText('26–50 of 56')).toBeInTheDocument());

        const rowId = bodyRows(canvas)[5].dataset.drillRow;
        await openRow(canvasElement, rowId, title);
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectOnList(canvas);
        await expect(pill(canvas, 'Submitted')).toHaveAttribute('aria-selected', 'true');
        await expect(header(/^Date/)).toHaveAttribute('aria-sort', 'ascending');
        await expect(canvas.getByText('26–50 of 56')).toBeInTheDocument();
        await waitFor(() => expect(openerOf(canvasElement, rowId)).toHaveFocus());
    },
};

/** A send that fails the first time and lands the second. */
const failsOnce = () => {
    let sends = 0;
    return fn(() => {
        sends += 1;
        return sends === 1
            ? new Promise((resolve, reject) => setTimeout(() => reject(new Error('offline')), 300))
            : Promise.resolve();
    });
};

/** Test: a send that fails after its form is closed is told by a Flag, whose Try again sends it. */
export const TestSubmitFailsAfterLeaving = {
    name: 'Test: a send that fails after leaving is told',
    tags: TEST,
    args: { onSubmitForm: failsOnce() },
    render: ({ state, onSubmitForm }) => (
        <div style={{ blockSize: '100vh' }}>
            <ReflectionsJourney state={state} onSubmitForm={onSubmitForm} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await userEvent.click(canvas.getByRole('button', { name: 'Explain absence for Thu, Nov 5' }));
        await chooseReason(canvasElement, 'Illness');
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await body.findByText('Your explanation didn’t submit');
        await userEvent.click(body.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(body.queryByText('Your explanation didn’t submit')).toBeNull());
        await expect(args.onSubmitForm).toHaveBeenCalledTimes(2);
    },
};

/** At 768 every row's word is on screen: the table leaves out columns rather than scroll. */
export const TestActionsOnScreenAt768 = {
    name: 'Test: row actions on screen at 768 and 1024',
    tags: TEST,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        for (const [width, height] of [[768, 1024], [1024, 768]]) {
            await withTestViewport(width, height, async () => {
                for (const label of ['Reflections, owed first']) {
                    const table = await within(canvasElement).findByRole('table', { name: label });
                    const region = table.closest('.plus-table-shell-scroll');
                    await waitFor(() => expect(region.scrollWidth, `${label} scrolls sideways`).toBeLessThanOrEqual(region.clientWidth));
                    const words = [...table.querySelectorAll('.plus-row-action__word')];
                    await expect(words.length, label).toBeGreaterThan(0);
                    await waitFor(() => { for (const word of words) expect(word.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth); });
                    await waitFor(() => expect(cutCells(table, [...table.tHead.rows[0].cells].map((_, at) => at)), `${label} cuts text`).toEqual([]));
                }
            });
        }
    },
};

/** A missed session once the supervisor has decided: the outcome, and nothing left to change. */
export const MissedSessionDecided = {
    name: 'Missed session: unexcused',
    render: () => (
        <NoShowFlow
            readOnly
            decision="unexcused"
            initialAnswers={{ reason: 'Illness', notes: 'I had a fever and messaged the lead at 2:40 PM.', sentOn: 'Nov 6' }}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Unexcused')).toBeInTheDocument();
        await expect(canvas.getByText('Sent to Sam R. on Nov 6')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Edit explanation' })).toBeNull();
    },
};
