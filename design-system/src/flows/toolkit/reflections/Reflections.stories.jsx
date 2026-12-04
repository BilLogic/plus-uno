import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { chooseReason } from '../no-show/NoShowFlow.play.js';
import { answerReport } from '../report/ReportFlow.play.js';
import { answerSessionInformation } from '../reflection/SessionInformationStep.play.js';
import { answerStudents } from '../reflection/StudentsStep.play.js';
import { answerWrapUp } from '../reflection/WrapUpStep.play.js';
import { REFLECTIONS_PAGE } from '../fixtures.js';
import ReflectionsJourney from './ReflectionsJourney.jsx';
import ReflectionsPage from './ReflectionsPage.jsx';

/**
 * Toolkit › Reflections: the tutor's own reflections on one page. The Due
 * banner says how many are owed (or that the tutor is caught up), the Past
 * week charts read the tutor's submitted answers, and All reflections lists
 * every session, owed first, with one Button per row named for what it
 * opens. A row's Button reports the row and its action through `onOpen`; the
 * banner's Write reflection calls `onWriteReflection`. Data lives in memory
 * and resets on reload.
 *
 * One story per drawn board (1.1 owed, 1.2 submitted), each ending on its
 * board; walks beyond a board are `Test: …` stories, kept out of the sidebar.
 * Whole flow is the journey: the list opens each row's form (Write, Explain
 * absence, Report what happened, View) and every way out comes back to it,
 * all in memory (`ReflectionsJourney.jsx`). A `Test: …` journey story walks
 * to each of the four forms and back.
 * A story with a play is a test: `Reflections.test.jsx` runs each one on
 * jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflections/Reflections.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflections',
    component: ReflectionsPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { state: 'owed', onOpen: fn(), onWriteReflection: fn(), onInbox: fn() },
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
 * From 1280 wide (Sidebar open) the School and period header reads on one
 * line: its label as tall as Date's, never wrapped a letter at a time. Rects
 * are only real in a browser, and below that width the columns are still a
 * design question, so jsdom and narrower frames skip it.
 */
const expectSchoolHeaderOneLine = async (canvas) => {
    if (window.innerWidth < 1280) return;
    const label = (name) => within(within(table(canvas)).getByRole('columnheader', { name: new RegExp(`^${name}`) }))
        .getByText(name).getBoundingClientRect();
    await expect(label('School and period').height, 'the School and period header is one line').toBe(label('Date').height);
};

const pill = (canvas, name) => canvas.getByRole('tab', { name });

/** Walks beyond a drawn board: run as tests, left out of the Storybook sidebar. */
const TEST = ['!dev'];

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

/**
 * Board 1.1, Reflections: owed. Four reflections to write, the oldest from
 * Tue, Nov 3; the on-time meter at 4 of 8; the charts count submitted
 * answers only; owed rows lead the table, each Button named for what it
 * opens, and the missed-session rows keep Overdue.
 */
export const Owed = {
    name: 'Reflections: owed',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();

        await expect(canvas.getByRole('button', { name: /^Inbox, 3 unread notifications/ })).toBeInTheDocument();
        await expect(canvas.queryByRole('link', { name: /^Inbox/ })).toBeNull();

        await expect(canvas.getByRole('heading', { name: '4 reflections to write' })).toBeInTheDocument();
        await expect(canvas.getByText('The oldest is from Tue, Nov 3 at Lincoln Middle.')).toBeInTheDocument();
        await expect(meter(canvas)).toHaveAttribute('aria-valuenow', '4');
        await expect(meter(canvas)).toHaveAttribute('aria-valuemax', '8');
        await expect(meter(canvas)).toHaveAttribute('aria-valuetext', '4 of 8');
        await expect(canvas.getByRole('button', { name: 'Write reflection' })).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { name: 'Past week' })).toBeInTheDocument();
        await expect(canvas.getByText('Nov 10 to Nov 17')).toBeInTheDocument();
        for (const title of ['Session ratings', 'Goal progress', 'Students who need support']) {
            await expect(canvas.getByRole('heading', { name: title })).toBeInTheDocument();
            await expect(chart(canvas, title)).toBeInTheDocument();
        }
        await expectQuietRatings(canvas, 'Tue, Nov 10', 'Tue, Nov 17', 5);
        const goalBar = within(chart(canvas, 'Goal progress')).getByRole('img', {
            name: '3 ahead of goal, 4 on track, 4 needs support, of 11 answers',
        });
        const [ahead, onTrack, needsSupport] = [...goalBar.children].map((seg) => seg.style.background);
        await expect(onTrack).toBe(needsSupport);
        await expect(ahead).not.toBe(onTrack);
        const swatches = within(chart(canvas, 'Goal progress')).getAllByRole('listitem').map((li) => li.firstElementChild.style.background);
        await expect(swatches).toEqual([ahead, onTrack, needsSupport]);
        await expect(canvas.getByText('11 answers across 5 reflections')).toBeInTheDocument();
        const support = within(chart(canvas, 'Students who need support')).getAllByRole('listitem');
        await expect(support.map((li) => li.textContent)).toEqual(['Iris Calloway3 of 3', 'Wren Haddad1 of 3']);
        await expect(canvas.getByText('Everyone else: on track or ahead')).toBeInTheDocument();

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
        await expect(within(unrecorded).getByRole('button', { name: 'Report what happened for Mon, Nov 9' })).toBeInTheDocument();
        await expect(within(rowFor(canvas, 'Tue, Nov 3')).getByRole('button', { name: 'Write the reflection for Tue, Nov 3' })).toBeInTheDocument();
        const escalated = rowFor(canvas, 'Thu, Nov 12');
        await expect(escalated).toHaveTextContent('Submitted');
        const escalation = within(escalated).getByText('Escalation · Closed').closest('[tabindex="0"]');
        await expect(escalation).toHaveAccessibleDescription("Sam R.: Called the school counselor; she checked in with Iris's family that week.");
        await expect(within(escalated).getByRole('button', { name: 'View the reflection for Thu, Nov 12' })).toBeInTheDocument();
        await expect(rowFor(canvas, 'Mon, Nov 9')).toHaveTextContent('Westview K-8 · Mr. Okafor');
        await expect(rowFor(canvas, 'Mon, Nov 9')).toHaveTextContent('Omar');
        await expect(canvas.getByText('1–9 of 9')).toBeInTheDocument();
        await expectActionHeaderHidden(canvas);
        await expectSchoolHeaderOneLine(canvas);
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
        await expect(canvas.getByText('No reflections to write.')).toBeInTheDocument();
        await expect(meter(canvas)).toHaveAttribute('aria-valuetext', '5 of 9');
        await expect(canvas.queryByRole('button', { name: 'Write reflection' })).toBeNull();

        await expect(canvas.getByText('Nov 9 to Nov 17')).toBeInTheDocument();
        await expect(canvas.getByText('12 answers across 6 reflections')).toBeInTheDocument();
        await expectQuietRatings(canvas, 'Mon, Nov 9', 'Tue, Nov 17', 6);

        const rows = bodyRows(canvas);
        await expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
            'Wed, Nov 18', 'Tue, Nov 17', 'Mon, Nov 16', 'Fri, Nov 13', 'Thu, Nov 12',
            'Tue, Nov 10', 'Mon, Nov 9', 'Thu, Nov 5', 'Tue, Nov 3',
        ]);
        for (const row of rows) {
            await expect(row).toHaveTextContent('Submitted');
            await expect(within(row).getByRole('button', { name: /^View the reflection for / })).toBeInTheDocument();
        }
        await expect(canvas.getByText('1–9 of 9')).toBeInTheDocument();
        await expectActionHeaderHidden(canvas);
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
 * The seam test: each row's Button reports its row and the action it names
 * through `onOpen`, and the banner's Write reflection calls its own handler.
 * Wiring those to the Reflect, No-show and Report forms is the journey's job;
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
            ['Report what happened for Mon, Nov 9', 'Mon, Nov 9', 'report'],
            ['View the reflection for Tue, Nov 17', 'Tue, Nov 17', 'view'],
        ];
        for (const [name, date, action] of cases) {
            await userEvent.click(canvas.getByRole('button', { name }));
            await expect(args.onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ date }), action);
        }
        await expect(args.onOpen).toHaveBeenCalledTimes(cases.length);

        await userEvent.click(canvas.getByRole('button', { name: 'Write reflection' }));
        await expect(args.onWriteReflection).toHaveBeenCalledTimes(1);
    },
};

/**
 * `returnFocusTo` puts focus on the Button it names when the page opens, as a
 * form left for the list does: here the Wed, Nov 18 row's Write.
 */
export const ReturnFocus = {
    name: 'Test: focus returned to a row',
    tags: TEST,
    args: { returnFocusTo: REFLECTIONS_PAGE.owed.reflections.find((row) => row.date === 'Wed, Nov 18').id },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const write = within(rowFor(canvas, 'Wed, Nov 18')).getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
        await waitFor(() => expect(write).toHaveFocus());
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

/** Back on the list with focus on the Button named `name`, the one that opened the form. */
const expectBackOn = async (canvas, name) => {
    await expectOnList(canvas);
    await waitFor(() => expect(canvas.getByRole('button', { name })).toHaveFocus());
};

/** A row reads as the list drew it: still owed with `status`, and its one Button `text`. */
const expectRowAsDrawn = async (canvas, date, status, text) => {
    const row = rowFor(canvas, date);
    await expect(row).toHaveTextContent(status);
    await expect(row).not.toHaveTextContent('Submitted');
    await expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual([text]);
};

/**
 * The whole flow, clickable from the list: each row's Button opens its form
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
        await expectBackOn(canvas, 'Explain absence for Thu, Nov 5');
    },
};

/**
 * Write on the Wed, Nov 18 row opens Reflect for that session at Session
 * information, entered from Reflections: due Thu, Nov 19, Lincoln Middle on
 * Wed, Nov 18 in the session switcher, its roster in the rows. The Sidebar's back arrow
 * returns to the list with focus on the row's Write. The Due banner's Write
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
            .toHaveAccessibleName('Switch session: Lincoln Middle · Ms. Whitaker · Wed Nov 18 3:30');
        await expect(canvas.getByText('Iris Calloway')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectBackOn(canvas, 'Write the reflection for Wed, Nov 18');

        await userEvent.click(canvas.getByRole('button', { name: 'Write reflection' }));
        await expectFormOpen(canvas, 'Session information');
        await expect(canvas.getByText('Reflect · due Thu, Nov 19 at 4:30 PM')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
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
 * session. Save and exit returns focus to the row's Button; opened again, a
 * reason chosen and sent, Back to reflections does too, the list as drawn.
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
        await expect(canvas.getByText(/^Lincoln Middle · Ms\. Whitaker · Thu,? Nov 5, 3:30 to 4:30$/)).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
        await expectBackOn(canvas, name);

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'Missed session');
        await chooseReason(canvasElement, 'Illness');
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const sent = await canvas.findByRole('dialog', { name: 'Sent to Sam R.' });
        const back = within(sent).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await userEvent.click(back);
        await expectBackOn(canvas, name);
        await expectRowAsDrawn(canvas, 'Thu, Nov 5', 'Overdue', 'Explain absence');
    },
};

/**
 * Report what happened on the Mon, Nov 9 row opens the report for that
 * session: its date on the form, Westview K-8 on Mon, Nov 9 in the session
 * switcher, and the due line 24 hours after it ended. The footer has no
 * Back: the Sidebar's back arrow returns to the list with focus on the row's
 * Button. Opened again, answered and sent, Back to reflections does too, the
 * list as drawn.
 */
export const JourneyReport = {
    name: 'Test: report what happened and come back',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const name = 'Report what happened for Mon, Nov 9';
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'Report what happened');
        await expect(canvas.getByText('Mon, Nov 9')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /^Switch session: / }))
            .toHaveAccessibleName('Switch session: Westview K-8 · Mr. Okafor · Mon Nov 9 2:15');
        await expect(canvas.queryByText(/Lincoln Middle/), 'nothing of the Lincoln sample is left').toBeNull();
        await expect(canvas.getByText('Reflect · due Tue, Nov 10 at 3:15 PM')).toBeInTheDocument();
        const footer = within(canvas.getByRole('group', { name: 'Report actions' }));
        await expect(footer.queryByRole('button', { name: 'Back' }), 'the report has no Back').toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectBackOn(canvas, name);

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'Report what happened');
        await answerReport(canvas, { reason: 'Technical difficulties', whatHappened: 'Zoom failed to connect.', recording: 'No' });
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const sent = await canvas.findByRole('dialog', { name: 'Report sent' });
        const back = within(sent).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await userEvent.click(back);
        await expectBackOn(canvas, name);
        await expectRowAsDrawn(canvas, 'Mon, Nov 9', 'Overdue', 'Report what happened');
    },
};

/**
 * View on a submitted row opens the reflection read-only on Students: answers
 * as text, nothing to edit, and one footer Button, Edit reflection. The
 * Sidebar's back arrow names Reflections and returns to the list with focus
 * on the row's View.
 */
export const JourneyView = {
    name: 'Test: view a submitted reflection and come back',
    tags: TEST,
    render: renderJourney,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const name = 'View the reflection for Tue, Nov 17';
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name }));
        await expectFormOpen(canvas, 'How did each student do?');
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        await expect(iris.getByText('Needs support')).toBeInTheDocument();
        for (const role of ['radio', 'checkbox', 'textbox']) {
            await expect(canvas.queryAllByRole(role), `no ${role} in the view`).toHaveLength(0);
        }
        const footer = within(canvas.getByRole('group', { name: 'Reflection actions' }));
        await expect(footer.getAllByRole('button').map((button) => button.textContent)).toEqual(['Edit reflection']);

        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await expectBackOn(canvas, name);
    },
};
