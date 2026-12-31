import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { brokenHeaderWords, cutCells } from '@/storybook-docs/lib/cut-text.js';
import { expectFlagInWindow, WITHOUT_CHROME } from '@/storybook-docs/lib/flag-in-window.js';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays.js';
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
 * and Reset filters once filtered. Start reviewing and the Panel's Review
 * recording open the review over the page: the recording, its transcript and
 * its flags, decided one by one. When another supervisor decides the open
 * recording, the Panel says so and leads back to the list.
 *
 * Highlights, Feedback (coach reviews and follow-ups) and Debrief are the
 * page's other tabs. Data lives in memory and resets on reload.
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
    await expect(canvas.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Flags', 'Highlights', 'Feedback', 'Debrief']);
    await expect(canvas.getByRole('tab', { name: 'Flags' })).toHaveAttribute('aria-selected', 'true');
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

/** Start reviewing and Review recording open their recording, and leaving it puts focus back on the row; a row's moment is text, and pressing it opens the Panel. */
export const ReviewActions = {
    name: 'Test: review actions report their recording',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start reviewing' }));
        await expect(args.onStartReviewing).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'm1', severity: 'High' }));
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await newPress();
        await press(canvasElement, 'button', 'Coaching');
        await level1(canvasElement, 'Coaching');
        await newPress();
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
        await level1(canvasElement, /^Elena Hayes/);
        await newPress();
        await press(canvasElement, 'button', 'Coaching');
        await level1(canvasElement, 'Coaching');
        await waitFor(() => expect(canvas.getByRole('link', { name: 'Elena Hayes' })).toHaveFocus());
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

/** The morning coach reviews are drafted: Mon Nov 30, ten days after the page's other stories. */
const DRAFTS_READY = '2026-11-30T09:10';

/** Waits until the Sidebar has finished turning into the review's or the presentation's own. */
const settled = (canvasElement) => settleAnimations(canvasElement, 3000);
const level1 = async (canvasElement, name) => {
    const title = await within(canvasElement).findByRole('heading', { level: 1, name });
    await settled(canvasElement);
    return title;
};
/** The Coaching tab the page shows. */
const expectTab = async (canvasElement, name) => expect(await within(canvasElement).findByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
const press = async (canvasElement, role, name) => clickWhenPointable(await body(canvasElement).findByRole(role, { name }));
const said = async (canvasElement, words) => expect(await body(canvasElement).findByText(words)).toBeInTheDocument();

/** A recording's review: the player over its timeline, the decision, and the transcript beside them. */
export const Review = {
    name: 'Review: the first flag',
    args: { defaultReviewId: 'm1' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await expect(title, 'opening a review puts focus on its title').toHaveFocus();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flag 1 of 3' })).toBeInTheDocument();
        await expect(canvas.getByRole('radio', { name: 'Unexcused' })).not.toBeChecked();
        await expect(canvas.getByRole('slider', { name: 'Time in the recording' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { name: 'Transcript' })).toBeInTheDocument();
    },
};

/** In a short window the picture gives up height, so every decision is on screen without scrolling. */
export const ReviewShortWindow = {
    name: 'Test: the decision fits a short window',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: { defaultReviewId: 'm1' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        // jsdom lays nothing out: only the browser run can measure.
        if (!window.__vitest_browser__) return;
        await withTestViewport(1280, 650, async () => {
            await settled(canvasElement);
            // The whole group, so the line under each choice counts too.
            const choices = canvas.getByRole('radio', { name: 'Not a violation' }).closest('.plus-radio-group-options');
            await waitFor(() => expect(choices.getBoundingClientRect().bottom).toBeLessThanOrEqual(650));
            const stage = canvas.getByTestId('recording-stage');
            await expect(stage.scrollHeight, 'the names and words still fit the picture').toBeLessThanOrEqual(stage.clientHeight);
        });
    },
};

/** A decision that failed to save keeps the answer, and offers Try again. */
export const ReviewSaveFailed = {
    name: 'Review: the decision didn’t save',
    args: { defaultReviewId: 'm1', onDecideFlag: fn(async () => { throw new Error('offline'); }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await press(canvasElement, 'radio', 'Excused');
        await press(canvasElement, 'button', 'Save and escalate');
        await expect(await canvas.findByRole('heading', { name: 'Your decision didn’t save' })).toBeInTheDocument();
        await expect(canvas.getByRole('radio', { name: 'Excused' }), 'the answer is kept').toBeChecked();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeEnabled();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flag 1 of 3' }), 'it stays on the flag').toBeInTheDocument();
    },
};

/** A High conduct flag that was escalated: it leads to the escalation, and can still change. */
export const ReviewEscalated = {
    name: 'Review: escalated',
    args: { defaultReviewId: 'm1', onDecideFlag: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await press(canvasElement, 'radio', 'Unexcused');
        await expect(await canvas.findByRole('heading', { name: 'This goes to Escalations, not coaching' })).toBeInTheDocument();
        await press(canvasElement, 'button', 'Add a note');
        await userEvent.type(await canvas.findByRole('textbox', { name: /Note for the record/ }), 'Spoke over Noor twice.');
        await press(canvasElement, 'button', 'Save and escalate');
        await said(canvasElement, 'Lucas’s flag was escalated');
        await expect(args.onDecideFlag).toHaveBeenLastCalledWith(expect.objectContaining({ area: 'Communication & conduct' }), expect.objectContaining({ escalation: expect.objectContaining({ about: 'Lucas Ferreira', priority: 'High', owner: ME }) }));
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Flag 2 of 3' })).toBeInTheDocument();
        await press(canvasElement, 'button', 'Previous flag');
        const change = await canvas.findByRole('button', { name: 'Change decision' });
        await expect(change).toBeInTheDocument();
        // The decision is below the fold; the screen scrolls to it once the card has stopped growing.
        await settleAnimations(canvasElement);
        change.scrollIntoView({ block: 'center' });
        // Resting the pointer on the Flag holds its countdown, so its Undo stays with the story.
        const flag = canvas.queryByText('Lucas’s flag was escalated')?.closest('.plus-flag');
        if (flag) await userEvent.hover(flag);
    },
};

/** The recording is on its way. */
export const ReviewLoading = {
    name: 'Review: loading',
    args: { defaultReviewId: 'm1', review: { status: 'loading' } },
    play: async ({ canvasElement }) => {
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await expect(within(canvasElement).queryByRole('radio')).toBeNull();
    },
};

/** The recording didn't load. */
export const ReviewError = {
    name: 'Review: didn’t load',
    args: { defaultReviewId: 'm1', review: { status: 'error' } },
    play: async ({ canvasElement, args }) => {
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await press(canvasElement, 'button', 'Try again');
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/** The video didn't load: the transcript still tells what happened, so the flag can be decided. */
export const ReviewVideoError = {
    name: 'Review: the video didn’t load',
    args: { defaultReviewId: 'm1', review: { videoStatus: 'error' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        const message = canvas.getByRole('heading', { name: 'The video didn’t load' }).closest('.plus-section-message');
        await expect(message.getBoundingClientRect().height, 'short, so the decision stays on screen').toBeLessThan(160);
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeEnabled();
        await expect(canvas.getByRole('radio', { name: 'Unexcused' })).toBeEnabled();
    },
};

/** Add to highlights, from the moment playing. */
export const ReviewAddHighlight = {
    name: 'Review: add to highlights',
    args: { defaultReviewId: 'm1', review: { defaultTime: 1150, defaultIsAddingHighlight: true } },
    play: async ({ canvasElement }) => {
        const dialog = await body(canvasElement).findByRole('dialog', { name: 'Add to highlights' });
        await expect(within(dialog).getByRole('textbox', { name: 'Start' })).toHaveValue('19:10');
        await expect(within(dialog).getByRole('checkbox', { name: STUDENT_CHECK })).not.toBeChecked();
        await settled(canvasElement);
    },
};

/** Start to finish: every flag decided in turn, then the next recording, and back to the list where the decided ones are gone. */
export const ReviewAll = {
    name: 'Test: decide every flag, then the next recording',
    tags: TEST,
    args: { onDecideFlag: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await press(canvasElement, 'button', 'Start reviewing');
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await press(canvasElement, 'button', 'Save and next');
        await expect(args.onDecideFlag, 'nothing chosen, nothing saved').not.toHaveBeenCalled();
        for (const [i, next] of ['Flag 2 of 3', 'Flag 3 of 3', null].entries()) {
            await press(canvasElement, 'radio', 'Excused');
            await newPress();
            await press(canvasElement, 'button', /^Save/);
            await waitFor(() => expect(args.onDecideFlag).toHaveBeenCalledTimes(i + 1));
            if (next) await expect(await canvas.findByRole('heading', { level: 2, name: next })).toHaveFocus();
            await newPress();
        }
        await expect(await canvas.findByRole('heading', { name: 'Lucas Ferreira’s recording is done' })).toHaveFocus();
        await press(canvasElement, 'button', 'Next: Ben Adler');
        await level1(canvasElement, /^Ben Adler/);
        await newPress();
        await press(canvasElement, 'button', 'Coaching');
        await level1(canvasElement, 'Coaching');
        await expect(tutors(canvas)[0], 'the decided recording left the list').toBe('Ben Adler');
        await settled(canvasElement);
    },
};

/** Undo on the Flag takes a decision back, and the answer is there to change. */
export const ReviewUndo = {
    name: 'Test: undo a decision',
    tags: TEST,
    args: { defaultReviewId: 'm1', review: { defaultFlagId: 'm1-2' }, onDecideFlag: fn(), onUndoFlag: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await level1(canvasElement, 'Lucas Ferreira, Carver Middle');
        await press(canvasElement, 'radio', 'Excused');
        await press(canvasElement, 'button', 'Save and next');
        await said(canvasElement, 'Decision saved');
        await newPress();
        await press(canvasElement, 'button', 'Undo');
        await expect(args.onUndoFlag).toHaveBeenCalledTimes(1);
        await press(canvasElement, 'button', 'Previous flag');
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'Excused' })).toBeChecked());
        await expect(canvas.getByRole('button', { name: /^Save/ })).toBeEnabled();
    },
};

/** A card's words: who suggested the moment, and nothing a filter says. */
/** What the supervisor confirms before a clip can go past its tutor. */
const STUDENT_CHECK = /no student’s face or name/;

const SUGGESTION = /Suggested by (AI|the research team)|Picked by/;

/** Highlights to approve: moments leads, the AI and the research team suggested. */
export const Highlights = {
    name: 'Highlights: to approve',
    args: { defaultTab: 'highlights' },
    play: async ({ canvasElement }) => {
        await expectTab(canvasElement, 'Highlights');
        await expect(within(canvasElement).getAllByRole('button', { name: SUGGESTION })).toHaveLength(3);
    },
};

/** One highlight in its Panel: where it goes, and who is asked first. */
export const HighlightOpen = {
    name: 'Highlights: approve one',
    args: { defaultTab: 'highlights', highlightsView: { defaultSelectedId: 'grace-check' } },
    play: async ({ canvasElement }) => {
        const panel = await body(canvasElement).findByRole('complementary', { name: 'Letting the student check their own answer' });
        await expect(within(panel).getByRole('checkbox', { name: 'Clips library' })).toBeChecked();
        await expect(within(panel).getByRole('checkbox', { name: STUDENT_CHECK })).not.toBeChecked();
        await expect(within(panel).getByText(/one Slack reminder on day 5/)).toBeInTheDocument();
    },
};

/** Approve, and the tutor is asked; with only their own review picked, nobody has to be. */
export const HighlightApprove = {
    name: 'Test: approve a highlight',
    tags: TEST,
    args: { defaultTab: 'highlights', highlightsView: { defaultSelectedId: 'grace-check' } },
    play: async ({ canvasElement }) => {
        await press(canvasElement, 'checkbox', 'Clips library');
        await expect(await body(canvasElement).findByRole('button', { name: 'Approve' })).toBeEnabled();
        await newPress();
        await press(canvasElement, 'checkbox', 'Clips library');
        await newPress();
        await press(canvasElement, 'button', 'Approve and ask Grace');
        await expect(await body(canvasElement).findByText('Watch the clip and check this first')).toBeInTheDocument();
        await waitFor(() => expect(body(canvasElement).getByRole('checkbox', { name: STUDENT_CHECK }), 'focus goes to what is missing').toHaveFocus());
        await newPress();
        await press(canvasElement, 'checkbox', STUDENT_CHECK);
        await newPress();
        await press(canvasElement, 'button', 'Approve and ask Grace');
        await said(canvasElement, 'Grace is asked to share it');
        await waitFor(() => expect(within(canvasElement).getAllByRole('button', { name: SUGGESTION })).toHaveLength(2));
        await newPress();
        await press(canvasElement, 'button', 'Undo');
        await waitFor(() => expect(within(canvasElement).getAllByRole('button', { name: SUGGESTION })).toHaveLength(3));
    },
};

/** Approved, and asked: each waits for its tutor's yes. */
export const HighlightsWaiting = {
    name: 'Highlights: waiting on tutors',
    args: { defaultTab: 'highlights', highlightsView: { defaultStatus: 'waiting' } },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('Asked, until Fri, Nov 20')).toBeInTheDocument();
    },
};

/** Nothing suggested. */
export const HighlightsEmpty = {
    name: 'Highlights: none to approve',
    args: { defaultTab: 'highlights', highlights: [] },
    play: async ({ canvasElement }) => {
        await press(canvasElement, 'button', 'Go to Flags');
        await expectTab(canvasElement, 'Flags');
        await press(canvasElement, 'tab', 'Highlights');
        await expectTab(canvasElement, 'Highlights');
    },
};

/** Coach reviews drafted: each suggestion once, for every tutor who would get it. */
export const Feedback = {
    name: 'Feedback: by suggestion',
    args: { defaultTab: 'feedback', now: DRAFTS_READY },
    play: async ({ canvasElement }) => {
        await expectTab(canvasElement, 'Feedback');
        await expect(await within(canvasElement).findByRole('button', { name: 'Accept all ready (7)' })).toBeEnabled();
    },
};

/** Accept all ready leaves only what needs a look. */
export const FeedbackAcceptReady = {
    name: 'Test: accept every ready suggestion',
    tags: TEST,
    args: { defaultTab: 'feedback', now: DRAFTS_READY },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await press(canvasElement, 'button', 'Accept all ready (7)');
        await said(canvasElement, '7 suggestions accepted');
        await waitFor(() => expect(within(canvas.getByRole('table', { name: 'Suggestions' })).getAllByRole('row')).toHaveLength(2));
        await expect(canvas.getByRole('button', { name: 'Review Visit each assigned student once before anyone twice' })).toBeInTheDocument();
        await newPress();
        await press(canvasElement, 'button', 'Undo');
        await expect(await canvas.findByRole('button', { name: 'Accept all ready (7)' })).toBeEnabled();
    },
};

/** One suggestion in its Panel: its words, and who gets it. */
export const FeedbackSuggestion = {
    name: 'Feedback: one suggestion',
    args: { defaultTab: 'feedback', now: DRAFTS_READY, feedbackView: { reviews: { defaultSelectedId: 'quiet-minutes' } } },
    play: async ({ canvasElement }) => {
        await expect(await body(canvasElement).findByRole('button', { name: 'Accept for 4 tutors' })).toBeEnabled();
        await userEvent.click(body(canvasElement).getByRole('checkbox', { name: 'Nadia Farah' }));
        await expect(await body(canvasElement).findByRole('button', { name: 'Accept for 3 tutors' })).toBeEnabled();
        await newPress();
        await userEvent.click(body(canvasElement).getByRole('checkbox', { name: 'Nadia Farah' }));
        await expect(await body(canvasElement).findByRole('button', { name: 'Accept for 4 tutors' })).toBeEnabled();
    },
};

/** The same reviews, one row a tutor. */
export const FeedbackByTutor = {
    name: 'Feedback: by tutor',
    args: { defaultTab: 'feedback', now: DRAFTS_READY, feedbackView: { reviews: { defaultGroup: 'tutor' } } },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('link', { name: 'Ben Adler' })).toBeInTheDocument();
        await expect(within(canvasElement).getByText('1–10 of 19')).toBeInTheDocument();
    },
};

/** One tutor's review, item by item. */
export const FeedbackTutor = {
    name: 'Feedback: one tutor',
    args: { defaultTab: 'feedback', now: DRAFTS_READY, feedbackView: { reviews: { defaultGroup: 'tutor', defaultSelectedId: 'Ben Adler' } } },
    play: async ({ canvasElement }) => {
        await expect(await body(canvasElement).findByRole('button', { name: 'Accept all (4)' })).toBeEnabled();
    },
};

/** An item the supervisor adds to a tutor's review. */
export const FeedbackAddItem = {
    name: 'Feedback: add an item',
    args: { defaultTab: 'feedback', now: DRAFTS_READY, feedbackView: { reviews: { defaultGroup: 'tutor', defaultSelectedId: 'Ben Adler', defaultIsAdding: true } } },
    play: async ({ canvasElement }) => {
        await expect(await body(canvasElement).findByRole('textbox', { name: 'What went well' })).toBeInTheDocument();
        await expect(body(canvasElement).getByRole('button', { name: 'Add item' })).toBeInTheDocument();
    },
};

/** Before the drafts are written. */
export const FeedbackNotDrafted = {
    name: 'Feedback: drafts not ready',
    args: { defaultTab: 'feedback', feedbackView: { defaultView: 'reviews' } },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('No coach reviews to check yet')).toBeInTheDocument();
    },
};

/** Tutors whose earlier advice hasn't landed, and what to try next. */
export const FollowUps = {
    name: 'Follow-ups',
    args: { defaultTab: 'feedback' },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('button', { name: 'Assign a lesson to Marcus Bell' })).toBeInTheDocument();
    },
};

/** Assign a lesson, with a due date and a note. */
export const FollowUpLesson = {
    name: 'Follow-ups: assign a lesson',
    args: { defaultTab: 'feedback', feedbackView: { followUps: { defaultOpenId: 'marcus' } } },
    play: async ({ canvasElement }) => {
        const dialog = await body(canvasElement).findByRole('dialog', { name: 'Assign a lesson to Marcus Bell' });
        await expect(within(dialog).getByLabelText('Due')).toBeInTheDocument();
    },
};

/** Assigned: the row moves to In progress, and focus goes back to the list. */
export const FollowUpAssign = {
    name: 'Test: assign a lesson and remind',
    tags: TEST,
    args: { defaultTab: 'feedback', onFollowUp: fn() },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await press(canvasElement, 'button', 'Assign a lesson to Marcus Bell');
        await newPress();
        await press(canvasElement, 'button', 'Assign lesson');
        await said(canvasElement, 'Lesson assigned');
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Assign a lesson to Marcus Bell' })).toBeNull());
        await waitFor(() => expect(canvasElement).toContainElement(document.activeElement));
        await newPress();
        await press(canvasElement, 'button', 'Remind Tomás Greer');
        await newPress();
        await press(canvasElement, 'button', 'Send on Slack');
        await said(canvasElement, 'Tomás gets a reminder');
        await expect(await canvas.findByText('Reminded today')).toBeInTheDocument();
    },
};

/** Send a note: now on Slack, in the Friday digest by email, or with the next coach review. */
export const FollowUpNote = {
    name: 'Follow-ups: send a note',
    args: { defaultTab: 'feedback', feedbackView: { followUps: { defaultOpenId: 'ada' } } },
    play: async ({ canvasElement }) => {
        await expect(await body(canvasElement).findByRole('button', { name: 'Add to Friday digest' })).toBeEnabled();
        await press(canvasElement, 'radio', 'Now, on Slack');
        await expect(await body(canvasElement).findByRole('button', { name: 'Send on Slack' })).toBeEnabled();
    },
};

/** Remind a tutor of what is under way. */
export const FollowUpRemind = {
    name: 'Follow-ups: remind',
    args: { defaultTab: 'feedback', feedbackView: { followUps: { defaultOpenId: 'tomas' } } },
    play: async ({ canvasElement }) => {
        await expect(await body(canvasElement).findByRole('dialog', { name: 'Remind Tomás Greer?' })).toBeInTheDocument();
    },
};

/** Nobody to follow up with. */
export const FollowUpsEmpty = {
    name: 'Follow-ups: none',
    args: { defaultTab: 'feedback', followUps: [] },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('No follow-ups')).toBeInTheDocument();
    },
};

/** The week's debrief, before it goes to the leads. */
export const Debrief = {
    name: 'Debrief: draft',
    args: { defaultTab: 'debrief' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectTab(canvasElement, 'Debrief');
        await expect(canvas.getByRole('button', { name: 'Send to 8 leads' })).toBeEnabled();
        await expect(canvas.getByRole('heading', { level: 2, name: 'This week’s agenda' })).toBeInTheDocument();
    },
};

/** What each lead gets, before it is sent. */
export const DebriefSend = {
    name: 'Debrief: send',
    args: { defaultTab: 'debrief', debriefView: { defaultModal: 'send' } },
    play: async ({ canvasElement }) => {
        await expect(await body(canvasElement).findByRole('dialog', { name: 'Send the debrief to 8 leads?' })).toBeInTheDocument();
    },
};

/** Carry over what wasn't done, take a point off and put it back, then send. */
export const DebriefPrepare = {
    name: 'Test: prepare and send the debrief',
    tags: TEST,
    args: { defaultTab: 'debrief', onSendDebrief: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await press(canvasElement, 'button', /^Carry to this week/);
        await waitFor(() => expect(canvas.queryByRole('button', { name: /^Carry to this week/ })).toBeNull());
        await newPress();
        const first = canvas.getAllByRole('button', { name: /^Remove: Quiet stretches/ })[0];
        await clickWhenPointable(first);
        await waitFor(() => expect(canvas.queryByRole('button', { name: /^Remove: Quiet stretches/ })).toBeNull());
        await newPress();
        await press(canvasElement, 'button', 'Undo');
        await expect(await canvas.findByRole('button', { name: /^Remove: Quiet stretches/ })).toBeInTheDocument();
        await newPress();
        await press(canvasElement, 'button', 'Send to 8 leads');
        await newPress();
        await press(canvasElement, 'button', 'Send');
        await waitFor(() => expect(args.onSendDebrief).toHaveBeenCalledTimes(1));
        await said(canvasElement, 'Debrief sent');
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Send to 8 leads' })).toBeNull());
    },
};

/** Changed after the leads got it: they get the update only when it is sent. */
export const DebriefChanged = {
    name: 'Debrief: changed since it was sent',
    args: { defaultTab: 'debrief', debriefView: { defaults: { sentAt: '2026-11-19T13:40', isChanged: true } } },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('button', { name: 'Send update' })).toBeEnabled();
    },
};

/** The draft didn't save. */
export const DebriefNotSaved = {
    name: 'Debrief: not saved',
    args: { defaultTab: 'debrief', debriefView: { defaults: { saveStatus: 'failed' } } },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('button', { name: 'Try again' })).toBeInTheDocument();
    },
};

/** On the shared screen: one step at a time, with nothing about where a point came from. */
export const DebriefPresenting = {
    name: 'Debrief: presenting',
    args: { defaultTab: 'debrief', defaultIsPresenting: true },
    play: async ({ canvasElement }) => {
        await expect(await level1(canvasElement, 'Last week: 3 of 4 actions done')).toHaveFocus();
    },
};

/** Through every step, then back to Present. */
export const DebriefPresentThrough = {
    name: 'Test: present the debrief to the end',
    tags: TEST,
    args: { defaultTab: 'debrief' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await press(canvasElement, 'button', 'Present');
        await level1(canvasElement, 'Last week: 3 of 4 actions done');
        for (let i = 0; i < 4; i += 1) {
            for (const source of canvas.queryAllByText('Suggested by AI')) await expect(source, 'the leads don’t see where a point came from').not.toBeVisible();
            await newPress();
            await press(canvasElement, 'button', 'Next');
        }
        await level1(canvasElement, 'New actions');
        await newPress();
        await press(canvasElement, 'button', 'Done');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Present' })).toHaveFocus());
        await settled(canvasElement);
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
