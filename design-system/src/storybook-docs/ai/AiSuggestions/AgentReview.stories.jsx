import React from 'react';


import { expect, userEvent, waitFor, within } from 'storybook/test';

import { heard } from '@/lib/heard';
import { FitStage, ScreenStage } from '@/storybook-docs/lib/fit-stage.jsx';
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

/** On a small screen Keep and Undo stay in view beside each change, with no sideways scroll. */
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
const goToTheReview = (name) => async ({ canvasElement }) => {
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
