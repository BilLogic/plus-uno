import React from 'react';


import { expect, userEvent, waitFor, within } from 'storybook/test';

import { heard } from '@/lib/heard';
import { FitStage, ScreenStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { TextField } from '@/components';
import { BesideThePage, CHANGES, FromTheChat, InTheTable } from './agentReviewDemo.jsx';

/**
 * Reviewing several of an agent's changes: the page's two live examples, one
 * per view. The rules are tested in `flows/agentReview.test.jsx`; these check
 * what only a browser shows.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/ai/AiSuggestions/AgentReview.stories.jsx
 */
export default {
    // The page's figures: `!dev` keeps them out of the sidebar. The page is AI UI/AI suggests, you decide (AiSuggestions.mdx).
    title: 'AI UI/AI suggests, you decide/Review several changes',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

/** Every change is a row of the one table on screen, so the review happens in the table. */
export const InTable = {
    name: 'In the table',
    render: () => <FitStage width={960} scrollable><InTheTable /></FitStage>,
};

/** The changes reach a second session, so the review sits beside the page. */
export const BesidePage = {
    name: 'Beside the page',
    parameters: { layout: 'fullscreen' },
    render: () => <ScreenStage width={1280} scrollable><BesideThePage /></ScreenStage>,
};

// docs-literal: a phone's screen, below every PLUS breakpoint, so no token holds it.
const SMALL = { options: { small: { name: 'Small', styles: { width: '390px', height: '844px' } } } };

/** A table outside a Frame takes the narrow window's width, so Keep and Undo stay in view beside each change. In a Frame the list opens instead (`InAFramePhone`). */
export const InTableSmallScreen = {
    name: 'In the table, small screen',
    tags: ['test'],
    parameters: { viewport: SMALL },
    globals: { viewport: { value: 'small' } },
    render: () => <InTheTable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const keep = await canvas.findByRole('button', { name: 'Keep Absent for Ben Okafor' });
        await expect(window.innerWidth).toBe(390);
        await waitFor(() => expect(keep.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth));
        await userEvent.click(keep);
        await waitFor(() => expect(canvas.getByText('Cleo Tran')).toHaveFocus());
        await waitFor(() => expect(heard()).toBe('Kept Absent for Ben Okafor. 7 left.'));
    },
};

/** Where the list covers the page, focus starts on the first change's name, so a stray press decides nothing. */
export const BesidePageSmallScreen = {
    name: 'Beside the page, small screen',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: SMALL },
    globals: { viewport: { value: 'small' } },
    render: () => <BesideThePage />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const name = await page.findByText('Ben Okafor', { selector: '.plus-agent-review-name' });
        await waitFor(() => expect(name).toHaveFocus());
        await userEvent.click(page.getByRole('button', { name: 'Keep 6 Present' }));
        await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
        await waitFor(() => expect(heard()).toBe('Kept 6 Present. 2 left.'));
        await userEvent.click(page.getByRole('button', { name: 'Undo the other 2' }));
        await waitFor(() => expect(page.getByRole('group', { name: 'Review finished' })).toHaveTextContent('6 changes saved. 2 left as they were.'));
    },
};

// docs-literal: a screen wide enough to dock the Panel, which no token holds.
const WIDE = { options: { wide: { name: 'Wide', styles: { width: '1280px', height: '800px' } } } };

const handOver = { current: null };
const Arriving = () => (
    <>
        <TextField label="Note" />
        <BesideThePage initialChanges={null} proposeRef={handOver} />
    </>
);
/** The chat and the list take turns in the Panel, as they do where the person asks there. */
const Asking = () => <BesideThePage initialChanges={null} proposeRef={handOver} chat={<TextField label="Message" />} />;
const isListOpen = (page) => page.queryByRole('button', { name: 'Undo all' }) !== null;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** The list docks beside a person who is on something else, and leaves their focus there. */
export const BesidePageLeavesFocus = {
    name: 'Beside the page, a person is elsewhere',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: WIDE },
    globals: { viewport: { value: 'wide' } },
    render: () => <Arriving />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const held = page.getByRole('button', { name: 'Notes and goals, Dev Patel' });
        held.focus();
        handOver.current(CHANGES);
        await waitFor(() => expect(isListOpen(page)).toBe(true));
        await wait(500);
        await expect(held).toHaveFocus();
    },
};

/** On a small screen the list would cover what a person is typing, so it waits, then starts on the first name. */
export const BesidePageWaits = {
    name: 'Beside the page, a person is typing',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: SMALL },
    globals: { viewport: { value: 'small' } },
    render: () => <Arriving />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const note = page.getByLabelText('Note');
        await userEvent.type(note, 'Ben is');
        handOver.current(CHANGES);
        // Longer than the pause that ends typing: the list would cover the note.
        await wait(2800);
        await expect(isListOpen(page)).toBe(false);
        await expect(note).toHaveFocus();
        await userEvent.type(note, ' late');
        await expect(note).toHaveValue('Ben is late');
        note.blur();
        await waitFor(() => expect(isListOpen(page)).toBe(true));
        await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
    },
};

/** On a small screen an empty box does not hold the plan back: they asked, so the list opens on the first name. */
export const BesidePageAsked = {
    name: 'Beside the page, a person has asked',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: SMALL },
    globals: { viewport: { value: 'small' } },
    render: () => <Arriving />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        page.getByLabelText('Note').focus();
        handOver.current(CHANGES);
        await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
    },
};

// docs-literal: a tablet's width, where the Panel floats over the page, which no token holds.
const TABLET = { options: { tablet: { name: 'Tablet', styles: { width: '700px', height: '900px' } } } };

/** Where the chat floats, the list takes its place at once, and the chat is back when the list closes. */
export const BesidePageFloatingChat = {
    name: 'Beside the page, asked from a floating chat',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: TABLET },
    globals: { viewport: { value: 'tablet' } },
    render: () => <Asking />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        (await page.findByLabelText('Message')).focus();
        handOver.current(CHANGES);
        await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
        await userEvent.click(page.getByRole('button', { name: 'Close' }));
        const box = await page.findByLabelText('Message');
        await waitFor(() => expect(box.closest('.plus-frame__panel')).toContainElement(document.activeElement));
    },
};

/** Where the list takes the chat's place, a half-written message holds the plan back and an empty box does not. */
export const BesidePageReplacesChat = {
    name: 'Beside the page, in place of the chat',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: WIDE },
    globals: { viewport: { value: 'wide' } },
    render: () => <Asking />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const box = await page.findByLabelText('Message');
        await userEvent.type(box, 'And');
        handOver.current(CHANGES);
        await wait(2800);
        await expect(isListOpen(page)).toBe(false);
        await expect(box).toHaveFocus();
        await userEvent.clear(box);
        await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
    },
};

const ask = async (page) => {
    const chat = await page.findByRole('dialog', { name: 'AI chat' });
    const box = within(chat).getByRole('textbox', { name: 'Message to AI chat' });
    await userEvent.type(box, 'Mark attendance from the Zoom call{Enter}');
    await within(chat).findByText(/suggested attendance for all 8 students/, { selector: '[role="log"] *' });
    return { chat, box };
};
/** The review waits behind a full-screen chat, which says so; the person goes to it, and their half-written message is there when they come back. */
const goToTheReview = (name, check) => async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const { chat, box } = await ask(page);
    await userEvent.type(box, 'Also');
    const go = await within(chat).findByRole('button', { name: 'Review 8 changes' });
    await wait(2800);
    await expect(chat).toBeVisible();
    await expect(box).toHaveFocus();
    await expect(page.queryByRole('button', { name, hidden: true })).toBeNull();

    await userEvent.click(go);
    await waitFor(() => expect(page.getByRole('button', { name })).toBeVisible());
    await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
    await check?.();
    await userEvent.click(page.getByRole('button', { name: 'Undo all' }));
    await userEvent.click(await page.findByRole('button', { name: /^(Close|Dismiss message)$/ }));
    await userEvent.click(await page.findByRole('button', { name: 'AI chat' }));
    const again = await page.findByRole('dialog', { name: 'AI chat' });
    await expect(within(again).getByRole('textbox', { name: 'Message to AI chat' })).toHaveValue('Also');
    await expect(within(again).getByRole('log')).toHaveTextContent('Mark attendance from the Zoom call');
    await userEvent.click(within(again).getByRole('button', { name: 'Close chat' }));
    await waitFor(() => expect(page.queryByRole('dialog', { name: 'AI chat' })).toBeNull());
};

export const FromFullScreenChat = {
    name: 'In the table, asked from the full-screen chat',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: WIDE },
    globals: { viewport: { value: 'wide' } },
    render: () => <FromTheChat />,
    play: goToTheReview('Keep Absent for Ben Okafor'),
};

export const FromFullScreenChatToList = {
    ...FromFullScreenChat,
    name: 'Beside the page, asked from the full-screen chat',
    render: () => <FromTheChat isAcross />,
};

export const FromFullScreenChatSmallScreen = {
    ...FromFullScreenChatToList,
    name: 'Beside the page, asked from the chat, small screen',
    parameters: { layout: 'fullscreen', viewport: SMALL },
    globals: { viewport: { value: 'small' } },
};

/** Every Keep and Undo, and the button for the routine ones, with no sideways scroll to reach it. */
const expectButtonsInView = async (count) => {
    const buttons = [...document.querySelectorAll('.plus-agent-review-actions button, .plus-agent-review-group-head button')].filter((each) => /^(Keep|Undo) /.test(each.getAttribute('aria-label') ?? each.textContent));
    await expect(buttons.length).toBe(count);
    for (const each of buttons) {
        each.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const { left, right } = each.getBoundingClientRect();
        const name = each.getAttribute('aria-label') ?? each.textContent;
        await expect(left, `${name} starts in view`).toBeGreaterThanOrEqual(0);
        await expect(right, `${name} ends in view`).toBeLessThanOrEqual(window.innerWidth);
        await expect([...document.querySelectorAll('*')].filter((el) => el.scrollLeft !== 0).map((el) => el.className || el.tagName), `${name} needs no sideways scroll`).toEqual([]);
    }
};
const inTable = () => document.querySelector('[role="group"][aria-label="Students"] .plus-agent-review-name') !== null;
const inList = () => document.querySelector('.plus-agent-review-panel .plus-agent-review-name') !== null;
// Two for each of the 8 changes, "Keep 6 Present" and "Undo all".
const ALL_BUTTONS = 18;

/** Every change is a row of the one table, but on a phone a Frame's page is wider than the screen, so the review opens in the list. */
export const InAFramePhone = {
    name: 'One table in a Frame, on a phone',
    tags: ['test'],
    parameters: { layout: 'fullscreen' },
    render: () => <BesideThePage isAcross={false} initialChanges={null} proposeRef={handOver} />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        for (const width of [390, 375]) {
            await withTestViewport(width, 844, async () => {
                handOver.current(CHANGES);
                await waitFor(() => expect(inTable() || inList()).toBe(true));
                await waitFor(() => expectButtonsInView(ALL_BUTTONS));
                await expect([inTable(), inList()]).toEqual([false, true]);
                await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
                // The header is as tall through the review and after it, and purple only during it.
                const header = document.querySelector('.plus-agent-review-panel .plus-panel-header');
                const plain = getComputedStyle(document.querySelector('.plus-agent-review-list')).backgroundColor;
                const look = () => [header.getBoundingClientRect().height, getComputedStyle(header).backgroundColor === plain];
                const [height, isPlain] = look();
                await expect(isPlain).toBe(false);
                await userEvent.click(page.getByRole('button', { name: 'Undo Absent for Ben Okafor' }));
                await waitFor(() => expect(page.getByRole('button', { name: 'Undo the other 7' })).toBeVisible());
                await expect(look()).toEqual([height, false]);
                await userEvent.click(page.getByRole('button', { name: 'Undo the other 7' }));
                await waitFor(() => expect(look()).toEqual([height, true]));
                await userEvent.click(await page.findByRole('button', { name: 'Close' }));
                await waitFor(() => expect(inList()).toBe(false));
            });
        }
    },
};

/** Wherever a Frame's page fits, the review is in the table, and its buttons are in view. */
export const InAFrameWide = {
    ...InAFramePhone,
    name: 'One table in a Frame, with room',
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        for (const width of [768, 1024, 1280]) {
            await withTestViewport(width, 900, async () => {
                // The Frame lays itself out for the new width first.
                await wait(300);
                handOver.current(CHANGES);
                await waitFor(() => expect(inTable()).toBe(true));
                await expect(inList()).toBe(false);
                await expectButtonsInView(ALL_BUTTONS);
                await userEvent.click(page.getByRole('button', { name: 'Undo all' }));
                await userEvent.click(await page.findByRole('button', { name: 'Dismiss message' }));
            });
        }
    },
};

/** Turned from wide to narrow, the review goes to the list with every decision in place, and stays there when it is turned back. */
export const TurnedDuringReview = {
    ...InAFramePhone,
    name: 'One table in a Frame, turned during the review',
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await withTestViewport(1024, 768, async () => {
            handOver.current(CHANGES);
            await userEvent.click(await page.findByRole('button', { name: 'Keep Absent for Ben Okafor' }));
            await userEvent.click(page.getByRole('button', { name: 'Undo Late for Cleo Tran' }));
            await expect(inTable()).toBe(true);
            await withTestViewport(700, 1024, async () => {
                await waitFor(() => expect([inTable(), inList()]).toEqual([false, true]));
                // The 6 left, "Keep 6 Present" and "Undo the other 6".
                await waitFor(() => expectButtonsInView(14));
                await waitFor(() => expect(page.getByText('Ana Reyes', { selector: '.plus-agent-review-name' })).toHaveFocus());
            });
            await wait(800);
            await expect([inTable(), inList()]).toEqual([false, true]);
            await userEvent.click(page.getByRole('button', { name: 'Keep 6 Present' }));
            await waitFor(() => expect(page.getByRole('group', { name: 'Review finished' })).toHaveTextContent('7 changes saved. 1 left as it was.'));
        });
    },
};

/** Longer than the Sidebar takes to slide, and the list to open after it. */
const staysInTable = async (what) => {
    for (const end = Date.now() + 1200; Date.now() < end; await wait(50)) await expect(inList(), `${what} opened the list`).toBe(false);
    await expect(inTable()).toBe(true);
    await expectButtonsInView(ALL_BUTTONS);
};
const turnsAndStays = (turns, andThen = async () => {}) => async ({ canvasElement }) => {
    const [[first]] = turns;
    await withTestViewport(first, 900, async () => {
        await wait(600);
        handOver.current(CHANGES);
        await waitFor(() => expect(inTable()).toBe(true));
        for (const [from, to] of turns) {
            await withTestViewport(from, 900, async () => {
                await withTestViewport(to, 900, () => staysInTable(`${from} to ${to}`));
                await staysInTable(`${to} back to ${from}`);
            });
        }
        await andThen(within(canvasElement.ownerDocument.body));
    });
};

/** The table fits at both widths, so the review stays in it while the Sidebar slides out of the way, on the way back, and when the Sidebar is closed and opened by hand. */
export const TurnedAndStillFits = {
    ...InAFramePhone,
    name: 'One table in a Frame, turned to a width that still fits',
    play: turnsAndStays([[1024, 768]], async (page) => {
        await userEvent.click(page.getByRole('button', { name: 'Close sidebar' }));
        await staysInTable('closing the Sidebar');
        await userEvent.click(page.getByRole('button', { name: 'Open sidebar' }));
        await staysInTable('opening the Sidebar');
    }),
};

/** The same at the sizes of two other tablets. */
export const TurnedAndStillFitsTablets = {
    ...InAFramePhone,
    name: 'One table in a Frame, turned to a width that still fits, other tablets',
    play: turnsAndStays([[1180, 820], [1024, 960]]),
};

/** The same with reduced motion, where the Sidebar fades. */
export const TurnedAndStillFitsReduced = {
    ...InAFramePhone,
    name: 'One table in a Frame, turned to a width that still fits, reduced motion',
    decorators: [withReducedMotion],
    play: turnsAndStays([[1024, 768], [1180, 820]]),
};

/** A result from the table stays there when the screen turns: its Undo is in view, and nothing opens over the page. */
export const TurnedAfterReview = {
    ...InAFramePhone,
    name: 'One table in a Frame, turned after the review',
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await withTestViewport(1024, 768, async () => {
            handOver.current(CHANGES);
            await userEvent.click(await page.findByRole('button', { name: 'Keep 6 Present' }));
            await userEvent.click(page.getByRole('button', { name: 'Undo the other 2' }));
            await withTestViewport(390, 844, async () => {
                await wait(800);
                const undo = within(page.getByRole('group', { name: 'Review finished' })).getByRole('button', { name: 'Undo' });
                await expect(undo.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
                await expect(page.queryByRole('button', { name: 'Close' })).toBeNull();
                await userEvent.click(undo);
                await waitFor(() => expect(page.getByRole('group', { name: 'Review finished' })).toHaveTextContent('6 changes undone.'));
            });
        });
    },
};

/** On a phone the chat's own way to the review leads to the list too. */
export const FromFullScreenChatPhone = {
    ...FromFullScreenChatSmallScreen,
    name: 'One table, asked from the chat, on a phone',
    render: () => <FromTheChat />,
    play: async (context) => {
        // Focus goes to the first name while the Panel slides in, and the page stays where it is.
        let hasMoved = false;
        const watch = () => { hasMoved ||= document.documentElement.scrollLeft !== 0; };
        document.addEventListener('scroll', watch, true);
        await goToTheReview('Keep Absent for Ben Okafor', async () => {
            await expect([inTable(), inList()]).toEqual([false, true]);
            await wait(800);
            document.removeEventListener('scroll', watch, true);
            await expect(hasMoved).toBe(false);
            await expectButtonsInView(ALL_BUTTONS);
        })(context);
    },
};

/** The button joins the end of the conversation, and leaves someone who has scrolled up where they are reading. */
export const ChatButtonLeavesScroll = {
    ...FromFullScreenChat,
    name: 'The chat’s button, a person has scrolled up',
    render: () => <FromTheChat proposeRef={handOver} />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const chat = await page.findByRole('dialog', { name: 'AI chat' });
        await userEvent.type(within(chat).getByRole('textbox', { name: 'Message to AI chat' }), 'What happened this week?{Enter}');
        const log = within(chat).getByRole('log');
        await waitFor(() => expect(log.scrollHeight).toBeGreaterThan(log.clientHeight + 200));
        await wait(300);
        log.scrollTop = 0;
        await wait(300);
        handOver.current(CHANGES);
        const go = await within(chat).findByRole('button', { name: 'Review 8 changes' });
        await wait(600);
        await expect(log.scrollTop).toBe(0);

        log.scrollTop = log.scrollHeight;
        await waitFor(() => expect(go.getBoundingClientRect().bottom).toBeLessThanOrEqual(log.getBoundingClientRect().bottom));
        // It lines up with the reply's text.
        const reply = log.querySelector('.plus-ai-message__body');
        await expect(Math.abs(go.getBoundingClientRect().left - reply.getBoundingClientRect().left)).toBeLessThan(1);
    },
};

/** Saves that never answer, until a test answers them, with the 30 seconds the page gives them cut short. */
const answers = {};
const stuckSaves = {
    beforeEach: () => {
        const original = window.setTimeout;
        window.setTimeout = (run, ms, ...rest) => original(run, ms === 30000 ? 400 : ms, ...rest);
        return () => { window.setTimeout = original; };
    },
};
const answerTo = (id) => (['ben', 'cleo'].includes(id) ? new Promise((done) => { answers[id] = done; }) : undefined);
const focusName = () => document.activeElement?.closest('.plus-flag, [role="group"], button, .plus-agent-review-name')?.textContent;
const pressByKey = async (page, name) => { (await page.findByRole('button', { name })).focus(); await userEvent.keyboard('{Enter}'); };
/** From the review to a Flag's "Got it": F6, then Tab. */
const reachGotIt = async (page) => {
    const got = await page.findByRole('button', { name: 'Got it' });
    await waitFor(() => expect(got.closest('.plus-flag')).toHaveAttribute('tabindex', '0'));
    await userEvent.keyboard('{F6}');
    for (let i = 0; i < 6 && document.activeElement !== got; i += 1) await userEvent.tab();
    await expect(got).toHaveFocus();
};
const flagIsGone = (page) => waitFor(() => expect(page.queryByRole('button', { name: 'Got it' })).toBeNull());
const afterGotIt = (isAcross, width) => ({
    ...InAFramePhone,
    ...stuckSaves,
    render: () => <BesideThePage isAcross={isAcross} initialChanges={null} proposeRef={handOver} answerTo={answerTo} />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const back = async (text, what) => {
            await flagIsGone(page);
            await waitFor(() => expect(focusName(), what).toMatch(text));
        };
        await withTestViewport(width, 900, async () => {
            await wait(300);
            handOver.current(CHANGES);
            await pressByKey(page, 'Keep Absent for Ben Okafor');
            await reachGotIt(page);
            await userEvent.keyboard('{Enter}');
            await back(/^Cleo Tran$/, 'open: back to the name they were on');

            // The person was on Keep, which a second Enter would press.
            await pressByKey(page, 'Keep Late for Cleo Tran');
            await page.findByRole('button', { name: 'Got it' });
            page.getByRole('button', { name: 'Keep Present for Dev Patel' }).focus();
            await reachGotIt(page);
            await userEvent.keyboard('{Enter}{Enter}');
            await back(/^Dev Patel$/, 'open: to the name, not to Keep');
            await expect(page.getByRole('button', { name: 'Keep Present for Dev Patel' })).toBeInTheDocument();

            await pressByKey(page, 'Undo the other 6');
            await waitFor(() => expect(focusName()).toMatch(/2 changes saved/));
            await pressByKey(page, 'Undo');
            await reachGotIt(page);
            await userEvent.keyboard('{Enter}{Enter}');
            await back(/Undoing 2 changes/, 'finished: to the result');
        });
    },
});
export const GotItTableWide = { ...afterGotIt(false, 1440), name: 'A stuck save: after Got it, in the table' };
export const GotItListWide = { ...afterGotIt(true, 1440), name: 'A stuck save: after Got it, in the list' };
export const GotItListPhone = { ...afterGotIt(false, 390), name: 'A stuck save: after Got it, on a phone' };

/** The save answers while the person is on its Flag, so the Flag goes by itself; and with the mouse, focus goes back to what had it. */
export const FlagLeavesByItself = {
    ...GotItTableWide,
    name: 'A stuck save: its Flag leaves by itself, and by mouse',
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await withTestViewport(1440, 900, async () => {
            await wait(300);
            handOver.current(CHANGES);
            await pressByKey(page, 'Keep Absent for Ben Okafor');
            await pressByKey(page, 'Keep Late for Cleo Tran');
            await waitFor(() => expect(page.getByText(/^Changes for .* may not have saved$/)).toHaveTextContent('Ben Okafor, Cleo Tran'));
            page.getByRole('button', { name: 'Undo Present for Ana Reyes' }).focus();
            await reachGotIt(page);
            // One of the two answers: the Flag stays, and so does focus.
            answers.ben();
            await waitFor(() => expect(page.getByText(/^Changes for .* may not have saved$/)).toHaveTextContent('Changes for Cleo Tran'));
            await expect(page.getByRole('button', { name: 'Got it' })).toHaveFocus();
            answers.cleo();
            await flagIsGone(page);
            await waitFor(() => expect(focusName()).toBe('Ana Reyes'));
        });
    },
};

export const GotItByMouse = {
    ...GotItTableWide,
    name: 'A stuck save: after Got it by mouse',
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        await withTestViewport(1440, 900, async () => {
            await wait(300);
            handOver.current(CHANGES);
            await pressByKey(page, 'Keep Absent for Ben Okafor');
            const got = await page.findByRole('button', { name: 'Got it' });
            const keep = page.getByRole('button', { name: 'Keep Late for Cleo Tran' });
            keep.focus();
            await userEvent.click(got);
            await flagIsGone(page);
            await wait(300);
            await expect(keep).toHaveFocus();
        });
    },
};
