import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

import { expectFitsPhone } from '../../expectFitsPhone.js';
import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';

/**
 * Toolkit › Feedback: the tutor's two-week wrap. The page header holds
 * "Period:", which steps back through two-week periods. Under it, the
 * reflection streak: a flame, how many on-time reflections in a row (saying
 * "ended with" for an earlier period), a dot per session and a summary.
 * Then two lists, Doing well (words, no bar) and Try next (keeping its bar),
 * of items from AI (at most two a period, each with a meter, an excerpt from
 * the session and a FeedbackRating) and from the supervisor (with their note
 * and Reply). The Sidebar's Feedback count goes down when an AI item is rated
 * and disappears at 0. Items are closed on one line and open one at a time.
 * A rating reports `{ rating }` (Helpful) or `{ rating, comment }` (Send after
 * Not helpful or Inaccurate) through `onRate` and folds the item to a "Rated …"
 * tag; Send reply reports the text through `onReply` and adds it to the thread.
 * Data lives in memory and resets on reload.
 *
 * One story per drawn board (1 to 1.5), each ending on its board; walks
 * beyond a board are `Test: …` stories, kept out of the sidebar. A story
 * with a play is a test: `Feedback.test.jsx` runs each one on jsdom, and the
 * Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/feedback/Feedback.stories.jsx
 */
export default {
    title: 'Screens/Toolkit/Feedback/Overview',
    component: FeedbackPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true, redline: { phone: true } },
    args: {
        state: 'current',
        onPeriodChange: fn(),
        onRetry: fn(),
        onRate: fn(),
        onReply: fn(),
        onLearnMore: fn(),
        onInbox: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <FeedbackPage {...args} />
        </div>
    ),
};

/** Walks beyond a drawn board: run as tests, left out of the Storybook sidebar. */
const TEST = ['!dev'];

const SELF_TALK = /^Next time a student says/;
const FIRST_STEP = /^Plan one step to name/;

const list = (canvas, name) => canvas.getByRole('region', { name });
/** An item row is the button that opens it. */
const rows = (canvas, name) => within(list(canvas, name)).getAllByRole('button').filter((button) => button.hasAttribute('aria-expanded'));
const summary = (canvas) => canvas.getByText(/ reflections on time/);

/** The tutor Sidebar with the Feedback row selected. */
const expectFeedbackSelected = async (canvas) => {
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const row = within(nav).getAllByText('Feedback')[0].closest('a, button');
    await expect(row).toHaveAttribute('aria-current', 'page');
};

/**
 * Board 1, Feedback: streak, doing well, try next. Nov 2 to 13: six
 * on-time reflections in a row, one dot late of eight; Doing well holds
 * the AI item on greeting Kiera (words, no bar); Try next the AI item on
 * negative self-talk and Sam R.'s first step. Every item is closed.
 */
export const Current = {
    name: 'Feedback: streak, doing well, try next',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Feedback' })).toBeInTheDocument();
        await expectFeedbackSelected(canvas);
        await expect(canvas.getByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Nov 2 to 13');
        await expect(canvas.getByRole('heading', { level: 2, name: 'You have 6 on-time reflections in a row' })).toBeInTheDocument();
        await expect(canvas.getByRole('img', { name: '7 of 8 sessions had a reflection on time' })).toBeInTheDocument();
        await expect(summary(canvas)).toHaveTextContent('8 sessions · 7 reflections on time · you tried last time’s tip with Kiera');
        await expect(rows(canvas, 'Doing well')).toHaveLength(1);
        await expect(rows(canvas, 'Try next')).toHaveLength(2);
        for (const row of [...rows(canvas, 'Doing well'), ...rows(canvas, 'Try next')]) await expect(row).toHaveAttribute('aria-expanded', 'false');
        await expect(canvas.getByRole('button', { name: SELF_TALK })).toHaveTextContent('Seen in 3 of 8 sessions');
        await expect(canvas.getByRole('button', { name: FIRST_STEP })).toHaveTextContent('Sam R.');
        const [wellRow] = rows(canvas, 'Doing well');
        await expect(within(wellRow).queryByTestId('feedback-item-meter-bar')).toBeNull();
        await expect(within(canvas.getByRole('button', { name: SELF_TALK })).getByTestId('feedback-item-meter-bar')).toBeInTheDocument();
    },
};

/** "Period:" open, listing the two-week periods. */
export const PeriodOpen = {
    name: 'Feedback: the period select open',
    play: async ({ canvasElement }) => {
        const button = await within(canvasElement).findByRole('button', { name: /^Period: / });
        await userEvent.click(button);
        await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'true'));
    },
};

/** An AI item open on why, the meter, the excerpt from the session and the rating. */
export const ItemOpen = {
    name: 'Feedback: an AI item open',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const row = await canvas.findByRole('button', { name: SELF_TALK });
        await userEvent.click(row);
        await expect(row).toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.getByText('Omar · Mon, Nov 2 · 2:31 PM')).toBeInTheDocument();
        row.scrollIntoView({ block: 'start' });
    },
};

/** On a phone, nothing scrolls sideways, and the period and every item can be opened. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: /^Period: / }),
            ...rows(canvas, 'Doing well'),
            ...rows(canvas, 'Try next'),
        ]);
    },
};

/**
 * Board 1.1, an earlier period, from the period select: Oct 19 to 30, ended
 * with four on-time reflections in a row over seven sessions, one AI item
 * to try and two of Sam R.'s to keep doing.
 */
export const Earlier = {
    name: 'An earlier period, from the period select',
    args: { state: 'earlier' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Oct 19 to 30');
        await expect(canvas.getByRole('heading', { level: 2, name: 'You ended with 4 on-time reflections in a row' })).toBeInTheDocument();
        await expect(summary(canvas)).toHaveTextContent('7 sessions · 6 reflections on time');
        await expect(rows(canvas, 'Try next')).toHaveLength(1);
        await expect(rows(canvas, 'Doing well')).toHaveLength(2);
    },
};

/**
 * Board 1.2, new tutor, example: no period yet and no streak; the page says
 * when the first feedback arrives and shows two example AI items, tagged
 * Example, with no approval and no rating.
 */
export const NewTutor = {
    name: 'New tutor, example',
    args: { state: 'new' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Your first feedback arrives after your first two weeks of sessions' })).toBeInTheDocument();
        await expect(canvas.getByText('Here is an example of what it will look like.')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /^Period: / })).toBeNull();
        await expect(canvas.getAllByText('Example')).toHaveLength(2);
        await expect(canvas.queryByRole('img', { name: /^Approved/ })).toBeNull();
    },
};

/**
 * Board 1.3, no recordings this period: supervisor items only. Sam R.'s
 * first step is open on its note, with Reply; nothing is written by AI, so
 * there is no excerpt and no rating.
 */
export const NoRecordings = {
    name: 'No recordings this period: supervisor items only',
    args: { state: 'noRecordings' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const open = await canvas.findByRole('button', { name: FIRST_STEP });
        await expect(open).toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.getByRole('article')).toHaveTextContent('Try this with Kiera first. You already know how she sounds when she is stuck.');
        await expect(canvas.getByRole('button', { name: 'Reply' })).toBeInTheDocument();
        await expect(canvas.queryByText('AI')).toBeNull();
        await expect(canvas.queryByRole('group', { name: 'Rate this item' })).toBeNull();
        await expect(rows(canvas, 'Doing well')).toHaveLength(2);
    },
};

/** Board 1.4, loading: the shapes of the streak and both lists, and a status that says so. */
export const Loading = {
    name: 'Loading',
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('status')).toHaveTextContent('Loading feedback…');
        await expect(canvas.queryByRole('region', { name: 'Doing well' })).toBeNull();
    },
};

/** Board 1.5, error: the feedback did not load, with Try again. */
export const LoadError = {
    name: 'Error',
    args: { state: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const alert = await canvas.findByRole('alert');
        await expect(within(alert).getByRole('heading', { name: 'Your feedback didn’t load' })).toBeInTheDocument();
        await expect(alert).toHaveTextContent('Check your connection, then try again.');
        await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};

/**
 * Rate an AI item with evidence: open it, read why and the excerpt, pick
 * Not helpful, write what would have helped and Send; the item folds to
 * "Rated Not helpful" with focus on its row.
 */
export const RateAnItem = {
    name: 'Test: rate an AI item',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const row = await canvas.findByRole('button', { name: SELF_TALK });
        await userEvent.click(row);
        await expect(row).toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.getByText('Omar · Mon, Nov 2 · 2:31 PM')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Not helpful' }));
        const field = canvas.getByRole('textbox', { name: /^What would have helped\?/ });
        await userEvent.type(field, 'Show me how to word the question so it does not sound like a test.');
        await userEvent.click(canvas.getByRole('button', { name: 'Send' }));

        await expect(args.onRate).toHaveBeenLastCalledWith(
            expect.objectContaining({ id: 'self-talk' }),
            { rating: 'not-helpful', comment: 'Show me how to word the question so it does not sound like a test.' },
        );
        await expect(row).toHaveAttribute('aria-expanded', 'false');
        await expect(row).toHaveTextContent('Rated Not helpful');
        await expect(row).toHaveFocus();
    },
};

/** Reply to a supervisor item: open it, press Reply, write and send; the reply joins the thread under the note. */
export const ReplyToSupervisor = {
    name: 'Test: reply to a supervisor item',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: FIRST_STEP }));
        await userEvent.click(canvas.getByRole('button', { name: 'Reply' }));
        await userEvent.type(canvas.getByRole('textbox', { name: 'Reply to Sam R.' }), 'Will do. I have it on my Get ready list.');
        await userEvent.click(canvas.getByRole('button', { name: 'Send reply' }));
        await expect(canvas.getByRole('button', { name: 'Reply' })).toHaveFocus();

        await expect(args.onReply).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'first-step' }), 'Will do. I have it on my Get ready list.');
        const thread = canvas.getAllByRole('article');
        await expect(thread).toHaveLength(2);
        await expect(thread[1]).toHaveTextContent('Jordan Diaz');
        await expect(thread[1]).toHaveTextContent('Will do. I have it on my Get ready list.');
    },
};

/** Check an earlier period: pick Oct 19 to 30 under "Period:"; its streak and items replace the current ones. */
export const PickEarlierPeriod = {
    name: 'Test: check an earlier period',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: /^Period: / }));
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(await body.findByRole('option', { name: 'Oct 19 to 30' }));

        await expect(args.onPeriodChange).toHaveBeenLastCalledWith('oct-19');
        await expect(canvas.getByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Oct 19 to 30');
        await expect(canvas.getByRole('heading', { level: 2, name: 'You ended with 4 on-time reflections in a row' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /^Greet each student by name/ })).toBeInTheDocument();
    },
};

/** The Sidebar's Feedback count goes down when an AI item is rated, and disappears at 0. */
export const CountDropsOnRating = {
    name: 'Test: count goes down on the full page',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const feedbackRow = () => within(nav).getAllByText('Feedback')[0].closest('a, button');

        await expect(feedbackRow()).toHaveTextContent(/^Feedback, 2/);

        // Rate the first item Helpful
        await userEvent.click(await canvas.findByRole('button', { name: SELF_TALK }));
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await expect(feedbackRow()).toHaveTextContent(/^Feedback, 1/);

        // Rate the second item Helpful
        await userEvent.click(await canvas.findByRole('button', { name: /^You greeted Kiera by name/ }));
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await expect(feedbackRow()).not.toHaveTextContent(/\d/);
    },
};

/** The row skeletons in Loading are as wide as their list container. */
export const SkeletonRowsAsWideAsList = {
    name: 'Test: skeleton rows are as wide as their list',
    tags: TEST,
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('status')).toHaveTextContent('Loading feedback…');

        const busy = canvasElement.querySelector('[aria-busy="true"]');
        const skeletons = busy.querySelectorAll('.plus-skeleton--rect');
        await expect(skeletons).toHaveLength(3);
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips them.
        if (navigator.userAgent.includes('jsdom')) return;
        const sections = busy.querySelectorAll(':scope > div:not(:first-child)');
        for (const section of sections) {
            const listWidth = section.getBoundingClientRect().width;
            await expect(listWidth).toBeGreaterThan(0);
            for (const skeleton of section.querySelectorAll('.plus-skeleton--rect')) {
                await expect(Math.round(skeleton.getBoundingClientRect().width)).toBe(Math.round(listWidth));
                await expect(skeleton.style.getPropertyValue('--plus-skeleton-width')).toBe('100%');
            }
        }
    },
};

/** Picks a period from the page header, and waits for its streak. */
const pickPeriod = async (canvasElement, period, streak) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Period: / }));
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name: period }));
    const heading = period === 'Nov 2 to 13'
        ? `You have ${streak} on-time reflections in a row`
        : `You ended with ${streak} on-time reflections in a row`;
    await expect(await canvas.findByRole('heading', { level: 2, name: heading })).toBeInTheDocument();
};
const lookAtAnotherPeriod = async (canvasElement) => {
    await pickPeriod(canvasElement, 'Oct 19 to 30', 4);
    await pickPeriod(canvasElement, 'Nov 2 to 13', 6);
};
const press = async (canvas, name, isOpen) => {
    const row = canvas.getByRole('button', { name });
    await userEvent.click(row);
    await waitFor(() => expect(row).toHaveAttribute('aria-expanded', String(isOpen)));
    await expect(row, 'focus stays on the row that was pressed').toHaveFocus();
};

/** A sent reply and a half-written one stay when the item folds and when the tutor looks at another period. */
export const KeepsReplies = {
    name: 'Test: replies stay when an item folds or the period changes',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const field = () => canvas.findByRole('textbox', { name: 'Reply to Sam R.' });
        const thread = () => canvas.getAllByRole('article').map((note) => note.textContent);
        args.onReply.mockClear();
        await canvas.findByRole('heading', { level: 1, name: 'Feedback' });
        await press(canvas, FIRST_STEP, true);
        await userEvent.click(canvas.getByRole('button', { name: 'Reply' }));
        await userEvent.type(await field(), 'I will try it on Thursday.');
        await userEvent.click(canvas.getByRole('button', { name: 'Send reply' }));
        await userEvent.click(await canvas.findByRole('button', { name: 'Reply' }));
        await userEvent.type(await field(), 'Kiera asked');

        const written = await field();
        await press(canvas, FIRST_STEP, false);
        await waitFor(() => expect(written, 'the folded item is closed; its field stays, hidden').not.toBeVisible());
        await press(canvas, FIRST_STEP, true);
        await expect(await field()).toHaveValue('Kiera asked');
        await expect(thread()[1]).toContain('I will try it on Thursday.');

        await lookAtAnotherPeriod(canvasElement);
        await expect(canvas.getByRole('button', { name: FIRST_STEP }), 'a period opens with its items folded').toHaveAttribute('aria-expanded', 'false');
        await press(canvas, FIRST_STEP, true);
        await expect(thread()).toHaveLength(2);
        await userEvent.type(await field(), ' for help first.');
        await userEvent.click(canvas.getByRole('button', { name: 'Send reply' }));
        await expect(thread()[2]).toContain('Kiera asked for help first.');
        await expect(args.onReply).toHaveBeenCalledTimes(2);

        await userEvent.click(await canvas.findByRole('button', { name: 'Reply' }));
        await userEvent.type(await field(), 'Never mind');
        await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
        await press(canvas, FIRST_STEP, false);
        await press(canvas, FIRST_STEP, true);
        await expect(canvas.queryByRole('textbox'), 'Cancel is the one press that drops a reply').toBeNull();
    },
};

/** A rating and its half-written comment stay, and a rating sent once is not asked for again. */
export const KeepsRatings = {
    name: 'Test: a rating stays when an item folds or the period changes',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const comment = () => canvas.findByRole('textbox', { name: /^What would have helped\?/ });
        args.onRate.mockClear();
        await canvas.findByRole('heading', { level: 1, name: 'Feedback' });
        await press(canvas, SELF_TALK, true);
        await userEvent.click(canvas.getByRole('button', { name: 'Not helpful' }));
        await userEvent.type(await comment(), 'Show me');

        // Another item opens, which folds this one.
        const written = await comment();
        await press(canvas, FIRST_STEP, true);
        await waitFor(() => expect(written, 'the folded item is closed; its field stays, hidden').not.toBeVisible());
        await press(canvas, SELF_TALK, true);
        await expect(await comment()).toHaveValue('Show me');
        await lookAtAnotherPeriod(canvasElement);
        await press(canvas, SELF_TALK, true);
        await expect(canvas.getByRole('button', { name: 'Not helpful' })).toHaveAttribute('aria-pressed', 'true');
        await userEvent.type(await comment(), ' the words.');
        await expect(args.onRate, 'nothing is rated before Send').not.toHaveBeenCalled();
        await userEvent.dblClick(canvas.getByRole('button', { name: 'Send' }));
        await expect(args.onRate).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'self-talk' }), { rating: 'not-helpful', comment: 'Show me the words.' });

        await lookAtAnotherPeriod(canvasElement);
        await expect(canvas.getByRole('button', { name: /^Period: / }), 'focus stays on the select').toHaveFocus();
        await expect(canvas.getByRole('button', { name: SELF_TALK })).toHaveTextContent('Rated Not helpful');
        await press(canvas, SELF_TALK, true);
        await expect(canvas.queryByRole('group', { name: 'Rate this item' })).toBeNull();
        await expect(args.onRate).toHaveBeenCalledTimes(1);
    },
};

/** At 375 wide, the streak heading wraps and is whole on screen, and the content takes the page's width. */
export const StreakHeadingWholeAt375 = {
    name: 'Test: streak heading is whole at 375',
    tags: TEST,
    play: async ({ canvasElement }) => {
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(375, 812, async () => {
            const canvas = within(canvasElement);
            await waitFor(() => {
                const surface = canvasElement.querySelector('.plus-frame__surface');
                expect(surface?.getBoundingClientRect().left).toBeLessThanOrEqual(24);
            }, { timeout: 3000 });

            const heading = await canvas.findByRole('heading', { level: 2, name: 'You have 6 on-time reflections in a row' });

            // Under 768 the Frame's content takes the page's width, so nothing scrolls sideways
            const content = canvasElement.querySelector('.plus-frame__content');
            await expect(content.scrollWidth).toBeLessThanOrEqual(375);

            // The heading wraps so it is whole on screen within the 375 viewport
            const headingRect = heading.getBoundingClientRect();
            await expect(headingRect.right).toBeLessThanOrEqual(375);
            await expect(headingRect.height).toBeGreaterThan(28);
        });
    },
};
