import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { brokenHeaderWords, cutCells } from '@/storybook-docs/lib/cut-text.js';
import { expectFlagInWindow, WITHOUT_CHROME } from '@/storybook-docs/lib/flag-in-window.js';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import { listen } from '@/lib/heard.js';
import {
    AREAS,
    CAUGHT_UP_RECORDINGS,
    COACHING_TODAY,
    DECIDED_RECORDINGS,
    ME,
    OPEN_RECORDINGS,
    SCOPE_OPTIONS,
    SCOPES,
} from '@/flows/admin/coaching/fixtures.js';

/**
 * Admin › Coaching, Flags: the recordings the AI flagged in Sam Rivera's
 * scope (CMU, surnames A to K) on Thu Nov 19, one row per recording, High
 * first and then the oldest session first. A row opens the recording in a
 * floating Panel over the list, with Previous and Next through the list as
 * it is sorted. A View select switches To review and Decided; Scope, Area
 * and Severity filter the list, and a tutor search narrows it, with a count
 * and Reset filters once filtered. Start reviewing, a row's moment and the Panel's Review
 * recording report the recording through `onStartReviewing` and
 * `onReviewRecording`; the review screen is not built yet, so nothing opens.
 * When another supervisor decides the open recording, the Panel says so and
 * leads back to the list. Only Flags is built, so the page shows no tabs. Data lives in memory and
 * resets on reload.
 *
 * One story per drawn board (1 Flags in my scope, 1.1 the recording Panel),
 * each ending on its board; walks beyond a board are `Test: …` stories, kept
 * out of the sidebar. A story with a play is a test: `Coaching.test.jsx` runs
 * each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/admin/coaching
 */
export default {
    title: 'Screens/Admin/Coaching/Overview',
    component: CoachingPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        recordings: OPEN_RECORDINGS,
        decided: DECIDED_RECORDINGS,
        supervisor: ME,
        scopes: SCOPES,
        scopeOptions: SCOPE_OPTIONS,
        today: COACHING_TODAY,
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

/** A filter's trigger: on the row, or in the Filter button's menu where the header has folded them. */
const findTrigger = async (canvasElement, name) => {
    const canvas = within(canvasElement);
    const inRow = canvas.queryByRole('button', { name });
    if (inRow) return inRow;
    const menu = () => body(canvasElement).queryByRole('dialog', { name: 'Filters' });
    if (!menu()) await userEvent.click(canvas.getByRole('button', { name: /^Filter( \d)?$/ }));
    await waitFor(() => expect(menu()).toBeVisible());
    return within(menu()).getByRole('button', { name });
};

const pickFilter = async (canvasElement, name, option) => {
    await clickWhenPointable(await findTrigger(canvasElement, name));
    await clickWhenPointable(await body(canvasElement).findByRole('option', { name: option }));
};

/** The page as board 1 draws it: Coaching › Flags, my 14 recordings to review. */
const expectMine = async (canvas) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
    await expect(canvas.queryByRole('tab'), 'only Flags is built, so there are no tabs').toBeNull();
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    await expect(within(nav).getByText('Coaching').closest('a, button')).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('heading', { level: 2, name: 'Flagged recordings' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Start reviewing' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'View: To review' })).toBeInTheDocument();
    const scope = await findTrigger(canvas.getByRole('main').ownerDocument.body, 'Scope: My tutors');
    await expect(scope).toBeInTheDocument();
    if (scope.closest('[role="dialog"]')) await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('status'), 'my tutors is where the page starts, not a filter').toBeNull();
    await expect(tutors(canvas)).toEqual([
        'Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Lena Fischer', 'Ada Ibrahim', 'Jonah Kline', 'Andre Daniels',
        'Marcus Bell', 'Sofia Alvarez', 'Tomás Greer', 'Grace Kim', 'Ethan Cho', 'Nadia Farah', 'Isaac Bloom',
    ]);
    const moment = within(bodyRows(canvas)[0].cells[1]);
    await expect(moment.getByText('High')).toBeInTheDocument();
    await expect(moment.getByText('New').closest('.plus-status')).toHaveClass('plus-status--discovery');
    await expect(moment.getByText('New').closest('[tabindex="0"]')).toHaveAccessibleDescription('Flagged today, Thu Nov 19');
    await expect(moment.getByText('“Come on, this is easy stuff” after a wrong answer.')).toBeInTheDocument();
    await expect(moment.getByText('+2 more').closest('[tabindex="0"]')).toHaveAccessibleDescription('3 flags in this recording; you decide them in order');
    await expect(within(bodyRows(canvas)[3].cells[1]).queryByText('New'), 'a flag from before today is not New').toBeNull();
    await expect(canvas.getByText('1–14 of 14 recordings')).toBeInTheDocument();
};

/**
 * Board 1, Flags: recordings to review in my scope. Status: To review and
 * Scope: My tutors; 14 recordings, the three High ones first.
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
 * its severity, area and time, and how many flags it holds.
 */
export const RecordingOpen = {
    name: 'Flags: recording detail Panel',
    args: { defaultOpenId: 'm1' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Lucas Ferreira' });
        await expect(panel).toHaveTextContent('SessionNov 18, flagged Nov 19');
        await expect(panel).toHaveTextContent('HighCommunication & conduct, at 14:20');
        await expect(panel).toHaveTextContent('“Come on, this is easy stuff” after a wrong answer.');
        await expect(panel).toHaveTextContent('In this recording3 flags, decided in order');
        await expect(within(panel).getByRole('button', { name: 'Review recording' })).toBeInTheDocument();
        await expect(within(panel).getByRole('button', { name: 'Previous' })).toBeDisabled();
        await expect(table(canvas)).toBeInTheDocument();
    },
};

/** A row opens its recording; Next and Previous step through the list; Close and Escape put it away and return focus to the row. */
export const OpenAndStep = {
    name: 'Test: open a recording and step through',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('link', { name: 'Lena Fischer' }));
        let panel = await body(canvasElement).findByRole('complementary', { name: 'Lena Fischer' });
        await expect(args.onOpenRecording).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm4' }));
        await expect(panel).toHaveTextContent('In this recording1 flag');
        await userEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        panel = await body(canvasElement).findByRole('complementary', { name: 'Ada Ibrahim' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Previous' }));
        panel = await body(canvasElement).findByRole('complementary', { name: 'Lena Fischer' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(body(canvasElement).queryByRole('complementary')).toBeNull());
        await waitFor(() => expect(canvas.getByRole('link', { name: 'Lena Fischer' })).toHaveFocus());

        await userEvent.click(canvas.getByRole('link', { name: 'Isaac Bloom' }));
        panel = await body(canvasElement).findByRole('complementary', { name: 'Isaac Bloom' });
        await expect(within(panel).getByRole('button', { name: 'Next' })).toBeDisabled();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body(canvasElement).queryByRole('complementary')).toBeNull());
        await waitFor(() => expect(canvas.getByRole('link', { name: 'Isaac Bloom' })).toHaveFocus());
    },
};

/** Sorted by Tutor, the open row and Next follow the sorted rows. */
export const SortAndStep = {
    name: 'Test: sort, then step through as sorted',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(within(await canvas.findByRole('table', { name: 'Flagged recordings' })).getByRole('button', { name: /^Tutor/ }));
        await expect(tutors(canvas).slice(0, 3)).toEqual(['Ada Ibrahim', 'Andre Daniels', 'Ben Adler']);
        await userEvent.click(canvas.getByRole('link', { name: 'Ada Ibrahim' }));
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Ada Ibrahim' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Next' }));
        await expect(await body(canvasElement).findByRole('complementary', { name: 'Andre Daniels' })).toBeInTheDocument();
    },
};

/** Takes a recording off the list from outside, as another supervisor deciding it does. */
let decideElsewhere;
const LiveRecordings = ({ recordings, ...args }) => {
    const [waiting, setWaiting] = useState(recordings);
    useEffect(() => {
        decideElsewhere = (id) => setWaiting((prev) => prev.filter((r) => r.id !== id));
    }, []);
    return (
        <div style={{ blockSize: '100vh' }}>
            <CoachingPage {...args} recordings={waiting} />
        </div>
    );
};

/** Another supervisor decides the open recording: the Panel stays and says why, once, and its way back lands on the next row. */
export const DecidedElsewhereWhileOpen = {
    name: 'Test: the open recording is decided by someone else',
    tags: TEST,
    render: (args) => <LiveRecordings {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const words = 'This recording no longer needs a review';
        await userEvent.click(await canvas.findByRole('link', { name: 'Ben Adler' }));
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Ben Adler' });
        await waitFor(() => expect(panel).toContainElement(document.activeElement));
        const heard = listen();
        decideElsewhere('m2');

        await expect(await within(panel).findByRole('heading', { name: words })).toBeInTheDocument();
        await expect(within(panel).getByRole('heading', { name: 'Ben Adler' })).toBeInTheDocument();
        await expect(within(panel).getByText('Another supervisor decided it.')).toBeInTheDocument();
        await expect(within(panel).queryByRole('button', { name: 'Review recording' })).toBeNull();
        await waitFor(() => expect(panel, 'focus stays in the Panel, not on the page').toHaveFocus());
        await waitFor(() => expect(heard.said.filter((text) => text.includes(words))).toHaveLength(1));
        await expect(tutors(canvas).slice(0, 2)).toEqual(['Lucas Ferreira', 'Elena Hayes']);

        await userEvent.click(within(panel).getByRole('button', { name: 'Back to recordings' }));
        await waitFor(() => expect(canvas.getByRole('link', { name: 'Elena Hayes' })).toHaveFocus());
        await waitFor(() => expect(body(canvasElement).queryByRole('complementary')).toBeNull());
        await expect(heard.said.filter((text) => text.includes(words)), 'it is said once').toHaveLength(1);
        heard.stop();
        await expect(args.onReviewRecording).not.toHaveBeenCalled();
    },
};

/** Stepped to and then decided elsewhere: Escape goes to the next row, as the way back does. */
export const DecidedElsewhereAfterStepping = {
    name: 'Test: a recording stepped to is decided by someone else',
    tags: TEST,
    render: (args) => <LiveRecordings {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('link', { name: 'Lucas Ferreira' }));
        const first = await body(canvasElement).findByRole('complementary', { name: 'Lucas Ferreira' });
        await userEvent.click(within(first).getByRole('button', { name: 'Next' }));
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Ben Adler' });
        decideElsewhere('m2');
        await within(panel).findByRole('heading', { name: 'This recording no longer needs a review' });
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.getByRole('link', { name: 'Elena Hayes' })).toHaveFocus());
    },
};

/** Start reviewing and Review recording report their recording; a row's moment is text, and pressing it opens the Panel. */
export const ReviewActions = {
    name: 'Test: review actions report their recording',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start reviewing' }));
        await expect(args.onStartReviewing).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm1', severity: 'High' }));
        await expect(canvas.queryByRole('button', { name: 'Camera off for 4 minutes of breakout goal setting.' })).toBeNull();
        await userEvent.click(canvas.getByText('Camera off for 4 minutes of breakout goal setting.'));
        await body(canvasElement).findByRole('complementary');
        await expect(args.onReviewRecording).not.toHaveBeenCalled();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body(canvasElement).queryByRole('complementary')).toBeNull());
        await userEvent.click(canvas.getByRole('link', { name: 'Elena Hayes' }));
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Elena Hayes' });
        await userEvent.click(within(panel).getByRole('button', { name: 'Review recording' }));
        await expect(args.onReviewRecording).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm3' }));
        await expectMine(canvas);
    },
};

/** Scope: All tutors adds the Supervisor column; Severity: High keeps the five High recordings. */
export const AllTutorsHigh = {
    name: 'Test: all tutors, High only',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('table', { name: 'Flagged recordings' });
        await pickFilter(canvasElement, 'Scope: My tutors', /^All tutors/);
        await expect(await canvas.findByRole('columnheader', { name: /Supervisor/ })).toBeInTheDocument();
        await expect(canvas.queryByRole('status')).toBeNull();
        await pickFilter(canvasElement, 'Severity: All', 'High');
        await expect(args.onFilterChange).toHaveBeenLastCalledWith({ status: 'To review', scope: 'All tutors', area: 'All', severity: 'High' });
        await expect(tutors(canvas)).toEqual(['Lucas Ferreira', 'Ben Adler', 'Elena Hayes', 'Paula Romero', 'Nell Turner']);
        await expect(bodyRows(canvas).map((row) => row.cells[3].textContent)).toEqual(['You', 'You', 'You', 'Dana Morris', 'Dana Morris']);
        await expect(canvas.getByRole('status')).toHaveTextContent('5 of 70 recordings');
    },
};

/**
 * Every body cell whose text is cut: an element that clips (overflow other
 * than visible) and holds more than it shows. The moment's quote is the one
 * text allowed to end in an ellipsis, and it shows whole on hover or focus,
 * so it is left out.
 */
const isQuote = (el) => el.matches('.plus-flag-moment__quote');
const clippedCells = (canvas) => bodyRows(canvas).flatMap((row) => [...row.cells]
    .filter((cell) => [cell, ...cell.querySelectorAll('*')].some((el) => !isQuote(el) && getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth))
    .map((cell) => cell.textContent));

/** How many lines an element's drawn text takes: text runs whose middles sit apart count as separate lines. */
const lineTops = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const middles = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        // Hidden text and screen-reader-only text (a 1px box) are not drawn.
        if (!node.textContent.trim() || node.parentElement.closest('[hidden]') || node.parentElement.getBoundingClientRect().width <= 1) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) if (rect.width > 0) middles.push(rect.top + rect.height / 2);
    }
    // Middles within a few pixels share a line: a tag and a quote centered together differ by a fraction.
    middles.sort((a, b) => a - b);
    return middles.filter((middle, i) => i === 0 || middle - middles[i - 1] > 4).length;
};

/** Header cells whose label takes more than one line. */
const wrappedHeaders = (canvas) => within(table(canvas)).getAllByRole('columnheader')
    .filter((th) => lineTops(th) > 1)
    .map((th) => th.textContent);

/** First flagged moment cells not laid out on one line: tags, quote and "+N more" side by side. */
const brokenMoments = (canvas) => bodyRows(canvas)
    .filter((row) => lineTops(row.cells[1]) > 1)
    .map((row) => row.cells[1].textContent);

/**
 * At 1280 wide with the Panel closed no body cell is cut and every header
 * reads on one line: in my scope, and under All tutors with the Supervisor
 * column, every Area shows whole. Each First flagged moment sits on one
 * line, its tags, quote and "+N more" together.
 */
export const NothingClippedAt1280 = {
    name: 'Test: nothing clipped or wrapped at 1280',
    tags: TEST,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(1280, 800, async () => {
            const canvas = within(canvasElement);
            await canvas.findByRole('table', { name: 'Flagged recordings' });
            await waitFor(() => expect(clippedCells(canvas), 'cells cut in my scope').toEqual([]));
            await expect(wrappedHeaders(canvas), 'headers on two lines in my scope').toEqual([]);
            await expect(brokenMoments(canvas), 'moments split across lines in my scope').toEqual([]);
            await pickFilter(canvasElement, 'Scope: My tutors', /^All tutors/);
            await canvas.findByRole('columnheader', { name: /Supervisor/ });
            await expect(wrappedHeaders(canvas), 'headers on two lines under All tutors').toEqual([]);
            let text = 'All';
            for (const area of AREAS) {
                await pickFilter(canvasElement, `Area: ${text}`, area);
                text = area;
                await waitFor(() => expect(bodyRows(canvas)[0].cells[2]).toHaveTextContent(area));
                await expect(clippedCells(canvas), `cells cut under All tutors, ${area}`).toEqual([]);
                await expect(brokenMoments(canvas), `moments split across lines under All tutors, ${area}`).toEqual([]);
            }
        });
    },
};

/** At 768 the moment's quote wraps and shows whole, and no row is shorter than the text in it. */
export const FitsTablet = {
    name: 'Test: quotes wrap at 768',
    tags: TEST,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(768, 1024, async () => {
            const canvas = within(canvasElement);
            const flags = await canvas.findByRole('table', { name: 'Flagged recordings' });
            await waitFor(() => expect(cutCells(flags, [0, 1, 2, 3])).toEqual([]));
            await expect(brokenHeaderWords(flags)).toEqual([]);
            const spilled = bodyRows(canvas).filter((row) => {
                const quote = row.cells[1].querySelector('.plus-flag-moment__quote').getBoundingClientRect();
                const cell = row.getBoundingClientRect();
                return quote.top < cell.top || quote.bottom > cell.bottom;
            });
            await expect(spilled.map((row) => row.textContent)).toEqual([]);
        });
    },
};

/** A tutor search narrows the list and counts it; Reset filters clears it, back to my tutors. */
export const SearchAndReset = {
    name: 'Test: search and reset',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.type(await canvas.findByRole('searchbox'), 'nadia');
        await expect(args.onSearchChange).toHaveBeenLastCalledWith('nadia');
        await expect(tutors(canvas)).toEqual(['Nadia Farah']);
        await expect(canvas.getByRole('status')).toHaveTextContent('1 of 14 recordings');
        await expect(canvas.queryByRole('button', { name: 'Reset filters' }), 'a search alone has its own clear').toBeNull();
        await pickFilter(canvasElement, 'Severity: All', 'High');
        await userEvent.click(await canvas.findByRole('button', { name: 'Reset filters' }));
        await expect(canvas.getByRole('searchbox')).toHaveValue('');
        await expect(canvas.queryByRole('columnheader', { name: /Supervisor/ })).toBeNull();
        await expect(canvas.getByText('1–14 of 14 recordings')).toBeInTheDocument();
        await userEvent.type(canvas.getByRole('searchbox'), 'zed');
        await expect(await canvas.findByText('No flags match “zed”')).toBeInTheDocument();
    },
};

/** Status: Decided lists my decided recordings, each with its decision, and no Start reviewing. */
export const Decided = {
    name: 'Test: decided recordings',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('table', { name: 'Flagged recordings' });
        await pickFilter(canvasElement, 'View: To review', 'Decided');
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Start reviewing' })).toBeNull());
        await expect(canvas.queryByRole('status'), 'nothing narrows the list, so no count').toBeNull();
        await expect(canvas.getByText('1–15 of 19 recordings')).toBeInTheDocument();
        const decisions = bodyRows(canvas).slice(0, 8).map((row) => row.cells[1].textContent.split('.').pop().replace('”', ''));
        await expect(decisions).toEqual(['Excused', 'Not a violation', 'Not a violation', 'Unexcused', 'Unexcused', 'Excused', 'Excused', 'Unexcused']);
        const tagOf = (text) => canvas.getAllByText(text)[0].closest('.plus-status');
        await expect(tagOf('Unexcused'), 'Unexcused is a warning, not an error').toHaveClass('plus-status--warning');
        await expect(tagOf('Excused')).toHaveClass('plus-status--neutral');
        await userEvent.click(canvas.getByText('Jordan Diaz'));
        await expect(body(canvasElement).queryByRole('complementary'), 'a decided recording has no quick look').toBeNull();
    },
};

/** More actions › Export as CSV says it exported my scope. */
export const ExportCsv = {
    name: 'Test: export as CSV',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'More actions' }));
        await userEvent.click(await body(canvasElement).findByRole('menuitem', { name: 'Export as CSV' }));
        await expect(args.onExport).toHaveBeenCalled();
        await expect(await canvas.findByText('CSV exported')).toBeInTheDocument();
        await expect(canvas.getByText('Your scope, last 4 weeks.')).toBeInTheDocument();
        await expectFlagInWindow(() => canvas.getByText('CSV exported'));
    },
};

/** More actions › Export as CSV when viewing All tutors names that list. */
export const ExportCsvAllTutors = {
    name: 'Test: export as CSV names all tutors',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: { defaultFilters: { scope: 'All tutors' } },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'More actions' }));
        await userEvent.click(await body(canvasElement).findByRole('menuitem', { name: 'Export as CSV' }));
        await expect(args.onExport).toHaveBeenCalled();
        await expect(await canvas.findByText('CSV exported')).toBeInTheDocument();
        await expect(canvas.getByText('All tutors, last 4 weeks.')).toBeInTheDocument();
        await expectFlagInWindow(() => canvas.getByText('CSV exported'));
    },
};

/** Caught up in my scope: See all tutors lists the recordings waiting in Dana Morris’s scope. */
export const CaughtUpSeeAll = {
    name: 'Test: caught up, see all tutors',
    tags: TEST,
    args: { recordings: CAUGHT_UP_RECORDINGS },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('You’re caught up')).toBeInTheDocument();
        await expect(canvas.queryByRole('status')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'See all tutors' }));
        await expect(await canvas.findByRole('table', { name: 'Flagged recordings' })).toBeInTheDocument();
        await expect(tutors(canvas).slice(0, 2)).toEqual(['Paula Romero', 'Nell Turner']);
    },
};
