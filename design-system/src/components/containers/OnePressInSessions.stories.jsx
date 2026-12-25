import React from 'react';
import { expect, fn, waitFor, within } from 'storybook/test';

import { listen } from '@/lib/heard';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { SESSIONS_DEFAULT_NOW } from '@/flows/toolkit/fixtures.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { holdKey, inTestRunner, pressAt, pressKey, pressTwice, setTestViewport, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { focused } from '@/storybook-docs/lib/focused.js';

/**
 * One press does one thing on Sessions: a double press or a held Enter takes
 * one fill-in and gives none back, focus after a take is on a row and never on
 * a button, and Calendar sync hands the link over once. The presses are real
 * ones, because the browser decides where the second half of one lands.
 *
 * Run: npx vitest run --project=storybook design-system/src/components/containers/OnePressInSessions.stories.jsx
 */
export default {
    title: 'Components/Containers/One press in Sessions',
    component: SessionsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        state: 'open',
        now: SESSIONS_DEFAULT_NOW,
        defaultFormat: 'list',
        onTakeSession: fn(),
        onUndoTake: fn(),
        onOpenSession: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <SessionsPage {...args} />
        </div>
    ),
};

const TAKE_LINCOLN = 'Take session, Lincoln Middle, Fri, Nov 20';
const TAKE_ROOSEVELT = 'Take session, Roosevelt Middle, Wed, Nov 25';
/** Longer than a double press: a second press on its own, by someone who saw nothing happen. */
const SLOWLY = 700;
const QUICKLY = 150;

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const button = (canvas, name) => canvas.getByRole('button', { name });
const openTable = (canvas) => within(canvas.getByRole('table', { name: 'Open to you' }));
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const schoolsOf = (callback) => callback.mock.calls.map(([row]) => `${row.school}, ${row.date}`);

/** Presses a button twice, by mouse, finger or key. */
const twice = async (el, how, gap) => {
    await newPress(300);
    if (how === 'key' || how === 'space') el.focus();
    await pressTwice(how, gap, ...center(el));
    await wait(400);
};
/** A test of real presses, which only the runner can make. */
const pressed = (play) => async (context) => {
    if (!inTestRunner()) return;
    const canvas = within(context.canvasElement);
    await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
    await play({ ...context, canvas });
};

const takesOne = (how, gap = QUICKLY) => pressed(async ({ canvas, args }) => {
    await twice(button(canvas, TAKE_LINCOLN), how, gap);
    await expect(schoolsOf(args.onTakeSession)).toEqual(['Lincoln Middle, Fri, Nov 20']);
    await expect(args.onUndoTake, 'nothing is given back').not.toHaveBeenCalled();
    await expect(canvas.getByText('You\'re on Lincoln Middle, Fri Nov 20')).toBeVisible();
    await expect(openTable(canvas).getByRole('cell', { name: 'Wed, Nov 25' }), 'focus is on the next row').toHaveFocus();
});
export const DoubleClickTakesOne = { play: takesOne('mouse') };
export const DoubleTapTakesOne = { play: takesOne('tap') };
export const EnterTwiceTakesOne = { play: takesOne('key') };
export const SpaceTwiceTakesOne = { play: takesOne('space') };
/** Too far apart to be one double press, so where focus is decides: on no button. */
export const EnterAgainLaterTakesOne = { play: takesOne('key', SLOWLY) };

export const EnterHeldTakesOne = {
    play: pressed(async ({ canvas, args }) => {
        await newPress(300);
        button(canvas, TAKE_LINCOLN).focus();
        await holdKey('Enter', 1200);
        await wait(200);
        await expect(args.onTakeSession).toHaveBeenCalledTimes(1);
        await expect(args.onUndoTake).not.toHaveBeenCalled();
    }),
};

const takesNoneAfterTheFirst = (how, gap = QUICKLY) => pressed(async ({ canvas, args }) => {
    await twice(button(canvas, TAKE_LINCOLN), how, gap);
    await expect(schoolsOf(args.onTakeSession)).toEqual(['Lincoln Middle, Fri, Nov 20']);
    await expect(canvas.getByText('That fill-in was just taken')).toBeVisible();
    await expect(openTable(canvas).getByRole('cell', { name: 'Wed, Nov 25' })).toHaveFocus();
});
export const TakenFirstDoubleClick = { args: { state: 'takenFirst' }, play: takesNoneAfterTheFirst('mouse') };
export const TakenFirstEnterAgainLater = { args: { state: 'takenFirst' }, play: takesNoneAfterTheFirst('key', SLOWLY) };

/** In All sessions the row stays and only its button goes: focus is on that row, which now says who took it. */
export const AllSessionsEnterAgainLater = {
    args: { view: 'all' },
    play: pressed(async ({ canvas, args }) => {
        const all = within(canvas.getByRole('table', { name: 'All sessions' }));
        await twice(all.getByRole('button', { name: TAKE_LINCOLN }), 'key', SLOWLY);
        await expect(args.onTakeSession).toHaveBeenCalledTimes(1);
        await expect(args.onUndoTake).not.toHaveBeenCalled();
        const date = all.getByRole('cell', { name: 'Fri, Nov 20' });
        await expect(date).toHaveFocus();
        await expect(date.closest('tr')).toHaveTextContent('You took this');
    }),
};

const calendarTakesAndStays = (how, gap = QUICKLY) => pressed(async ({ canvas, args }) => {
    const calendar = within(canvas.getByRole('group', { name: /^Calendar, / }));
    await twice(calendar.getByRole('button', { name: TAKE_LINCOLN }), how, gap);
    await expect(args.onTakeSession).toHaveBeenCalledTimes(1);
    await expect(args.onUndoTake).not.toHaveBeenCalled();
    await expect(args.onOpenSession, 'the session just taken stays closed').not.toHaveBeenCalled();
    await expect(focused(), 'focus is on its block').toHaveTextContent('Ms. Park, period 5');
    await expect(document.activeElement.matches('button, a')).toBe(false);
});
export const CalendarDoubleClick = { args: { defaultFormat: 'calendar', view: 'all' }, play: calendarTakesAndStays('mouse') };
export const CalendarEnterAgainLater = { args: { defaultFormat: 'calendar', view: 'all' }, play: calendarTakesAndStays('key', SLOWLY) };

/** Undo takes its Flag away and the next one comes to its place. */
export const UndoTwiceGivesBackOne = {
    play: pressed(async ({ canvas, args }) => {
        await twice(button(canvas, TAKE_LINCOLN), 'mouse', QUICKLY);
        await newPress(300);
        await pressAt(...center(button(canvas, TAKE_ROOSEVELT)));
        await waitFor(() => expect(canvas.getAllByRole('button', { name: 'Undo' })).toHaveLength(2));
        await wait(500);
        // By then the next Flag has come to its place.
        await twice(canvas.getAllByRole('button', { name: 'Undo' })[0], 'mouse', 450);
        await expect(schoolsOf(args.onUndoTake)).toEqual(['Roosevelt Middle, Wed, Nov 25']);
        // One pressed on its own counts.
        await newPress(500);
        await pressAt(...center(button(canvas, 'Undo')));
        await waitFor(() => expect(args.onUndoTake).toHaveBeenCalledTimes(2));
    }),
};

/** Two takes a moment apart, on two rows that were both there, are both meant. */
export const TwoQuickTakesBothCount = {
    play: pressed(async ({ canvas, args }) => {
        await newPress(300);
        const lincoln = center(button(canvas, TAKE_LINCOLN));
        await pressAt(...center(button(canvas, TAKE_ROOSEVELT)));
        await pressAt(...lincoln);
        await waitFor(() => expect(schoolsOf(args.onTakeSession)).toEqual(['Roosevelt Middle, Wed, Nov 25', 'Lincoln Middle, Fri, Nov 20']));
    }),
};

/** On a small screen the page is scrolled to reach a Take session. The whole Flag comes into view, with the page back at its start. */
const isWholeOnScreen = (el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return left >= 0 && right <= window.innerWidth && top >= 0 && bottom <= window.innerHeight;
};
const sideways = (el) => { let far = 0; for (let box = el; box; box = box.parentElement) far += Math.abs(box.scrollLeft); return far; };
const flagWith = (canvas, title) => canvas.getByText(title).closest('li');
const showsTheFlag = (table, names = [[TAKE_LINCOLN, 'You\'re on Lincoln Middle, Fri Nov 20']]) => pressed(async ({ canvas }) => {
    await withTestViewport(375, 667, async () => {
        for (const [name, title] of names) {
            const take = within(canvas.getByRole(...table)).getByRole('button', { name });
            take.scrollIntoView({ block: 'center', inline: 'center' });
            await newPress(300);
            await pressAt(...center(take));
            await waitFor(() => expect(canvas.getByText(title)).toBeVisible());
            // It slides in; what counts is where it settles.
            await wait(900);
            const flag = flagWith(canvas, title);
            await expect(isWholeOnScreen(flag), `the whole Flag is on screen: ${JSON.stringify(flag.getBoundingClientRect())}`).toBe(true);
            await expect(sideways(flag), 'the page is not left off to the side').toBe(0);
        }
    });
});
const OPEN_TO_YOU = ['table', { name: 'Open to you' }];
export const SmallScreenShowsTheFlag = { play: showsTheFlag(OPEN_TO_YOU) };
export const SmallScreenCalendarShowsTheFlag = { args: { defaultFormat: 'calendar', view: 'all' }, play: showsTheFlag(['group', { name: /^Calendar, / }]) };
export const SmallScreenShowsEachStackedFlag = {
    play: showsTheFlag(OPEN_TO_YOU, [
        [TAKE_LINCOLN, 'You\'re on Lincoln Middle, Fri Nov 20'],
        [TAKE_ROOSEVELT, 'You\'re on Roosevelt Middle, Wed Nov 25'],
        ['Take session, Carver Middle, Mon, Dec 7', 'You\'re on Carver Middle, Mon Dec 7'],
    ]),
};

/**
 * Below 976px an open row leaves out its teacher period and tutor count, and the
 * type tag's tip says them, so the tag is the row's first tab stop.
 */
const undoByKeyboard = (tagFirst) => pressed(async ({ canvas, args }) => {
    const { said, stop } = listen();
    await newPress(300);
    button(canvas, TAKE_LINCOLN).focus();
    await pressKey('Enter');
    await waitFor(() => expect(said.join(' ')).toContain('You\'re on Lincoln Middle, Fri Nov 20'));
    await expect(said.join(' ')).toContain('Added to your schedule.');
    await expect(said.join(' ')).toContain('Press F6 for Undo.');
    stop();
    await expect(openTable(canvas).getByRole('cell', { name: 'Wed, Nov 25' })).toHaveFocus();
    await pressKey('F6');
    await pressKey('Tab');
    await expect(button(canvas, 'Undo')).toHaveFocus();
    await twice(button(canvas, 'Undo'), 'key', SLOWLY);
    await expect(args.onUndoTake).toHaveBeenCalledTimes(1);
    await expect(args.onTakeSession, 'it is not taken again').toHaveBeenCalledTimes(1);
    await expect(openTable(canvas).getByRole('cell', { name: 'Fri, Nov 20' })).toHaveFocus();
    if (tagFirst) {
        await pressKey('Tab');
        await expect(document.activeElement, 'the tag that says what the row leaves out').toHaveAccessibleDescription(/tutors\./);
    }
    await pressKey('Tab');
    await expect(button(canvas, TAKE_LINCOLN)).toHaveFocus();
});

/** Sizes the window before the page draws, so the tables never change shape mid-play. */
const atWidth = (width) => async () => {
    if (!inTestRunner()) return undefined;
    const { innerWidth, innerHeight } = window;
    await setTestViewport(width, 900);
    return () => setTestViewport(innerWidth, innerHeight);
};

/** By keyboard: the news is said, F6 goes to the Flag, Undo is the next Tab, and Undo's own Enter does nothing more. */
export const UndoByKeyboard = { beforeEach: atWidth(1280), play: undoByKeyboard(false) };
export const UndoByKeyboardNarrow = { beforeEach: atWidth(768), play: undoByKeyboard(true) };

/** F6 goes to the Flag and back to where focus was, as often as it is pressed. */
const goesAndComesBack = (table, place) => pressed(async ({ canvas }) => {
    const scope = within(canvas.getByRole(...table));
    await newPress(300);
    scope.getByRole('button', { name: TAKE_LINCOLN }).focus();
    await pressKey('Enter');
    await waitFor(() => expect(place(scope)).toHaveFocus());
    await wait(500);
    for (let i = 0; i < 2; i += 1) {
        await pressKey('F6');
        await expect(focused()).toHaveTextContent('You\'re on Lincoln Middle, Fri Nov 20');
        await pressKey('Tab');
        await expect(button(canvas, 'Undo')).toHaveFocus();
        await pressKey('F6');
        await expect(place(scope), 'focus is back where it was').toHaveFocus();
    }
});
export const F6BackToOpenToYou = { play: goesAndComesBack(OPEN_TO_YOU, (scope) => scope.getByRole('cell', { name: 'Wed, Nov 25' })) };
export const F6BackToAllSessions = { args: { view: 'all' }, play: goesAndComesBack(['table', { name: 'All sessions' }], (scope) => scope.getByRole('cell', { name: 'Fri, Nov 20' })) };
export const F6BackToTheCalendar = {
    args: { defaultFormat: 'calendar', view: 'all' },
    play: goesAndComesBack(['group', { name: /^Calendar, / }], (scope) => scope.getByText('Ms. Park').closest('li')),
};

// --- Calendar sync ---

const answer = (value, ms) => new Promise((resolve) => { setTimeout(resolve, ms, value); });
const syncing = (play) => pressed(async (context) => {
    const { canvas } = context;
    await pressAt(...center(button(canvas, 'Calendar sync')));
    const dialog = within(await canvas.findByRole('dialog', { name: 'Calendar sync' }));
    await newPress(500);
    await play({ ...context, dialog, google: dialog.getByRole('button', { name: /^Use GCal/ }), apple: dialog.getByRole('button', { name: /^Use iCal/ }) });
});
const handsOverOnce = (how) => syncing(async ({ args, apple }) => {
    await twice(apple, how, QUICKLY);
    await expect(args.calendarSync.openApple).toHaveBeenCalledTimes(1);
    // Pressed on its own once that is over, it hands the link over again.
    await newPress(900);
    await pressAt(...center(apple));
    await waitFor(() => expect(args.calendarSync.openApple).toHaveBeenCalledTimes(2));
});
const slowApple = () => ({ calendarSync: { copy: fn(() => answer(undefined, 0)), openApple: fn(() => answer(true, 800)) } });
export const SyncDoubleClick = { args: slowApple(), play: handsOverOnce('mouse') };
export const SyncDoubleTap = { args: slowApple(), play: handsOverOnce('tap') };
export const SyncEnterTwice = { args: slowApple(), play: handsOverOnce('key') };

/** Google's copy answers after Apple was chosen: the message is about Apple. */
export const SyncLastChoiceWins = {
    args: { calendarSync: { copy: fn(), openApple: fn(() => answer(false, 100)) } },
    play: syncing(async ({ args, dialog, google, apple }) => {
        args.calendarSync.copy.mockReset().mockImplementationOnce(() => answer(undefined, 900)).mockImplementation(() => answer(undefined, 50));
        await pressAt(...center(google));
        await pressAt(...center(apple));
        await waitFor(() => expect(dialog.getByText(/Apple Calendar did not open/)).toBeVisible());
        await wait(1200);
        await expect(args.calendarSync.openApple).toHaveBeenCalledTimes(1);
        await expect(dialog.getByText(/Apple Calendar did not open/)).toBeVisible();
        await expect(dialog.queryByText(/In Google Calendar/)).toBeNull();
    }),
};

/** Google again while its first copy is still under way: it is the last choice, copied once. */
export const SyncBackToTheFirstChoice = {
    args: { calendarSync: { copy: fn(), openApple: fn(() => answer(false, 1500)) } },
    play: syncing(async ({ args, dialog, google, apple }) => {
        args.calendarSync.copy.mockReset().mockImplementation(() => answer(undefined, 1200));
        await pressAt(...center(google));
        await pressAt(...center(apple));
        await pressAt(...center(google));
        await waitFor(() => expect(dialog.getByText(/In Google Calendar/)).toBeVisible(), { timeout: 3000 });
        await wait(1000);
        await expect(args.calendarSync.copy).toHaveBeenCalledTimes(1);
        await expect(dialog.queryByText(/Apple Calendar did not open/)).toBeNull();
    }),
};
