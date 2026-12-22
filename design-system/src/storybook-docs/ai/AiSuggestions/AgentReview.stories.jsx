import React from 'react';


import { expect, userEvent, waitFor, within } from 'storybook/test';

import { FitStage, ScreenStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { TextField } from '@/components';
import { BesideThePage, CHANGES, InTheTable } from './agentReviewDemo.jsx';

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
        await expect(canvas.getByRole('status', { name: 'Changes to review' })).toHaveTextContent('Kept Absent for Ben Okafor. 7 left.');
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
        await userEvent.click(page.getByRole('button', { name: 'Undo the other 2' }));
        await waitFor(() => expect(page.getByRole('group', { name: 'Review finished' })).toHaveTextContent('6 changes saved. 2 left as they were.'));
    },
};

const handOver = { current: null };
const Arriving = () => (
    <>
        <TextField label="Note" />
        <BesideThePage initialChanges={null} proposeRef={handOver} />
    </>
);
const isListOpen = (page) => page.queryByRole('button', { name: 'Undo all' }) !== null;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** The list docks beside a person who is on something else, and leaves their focus there. */
export const BesidePageLeavesFocus = {
    name: 'Beside the page, a person is elsewhere',
    tags: ['test'],
    parameters: { layout: 'fullscreen', viewport: { options: { wide: { name: 'Wide', styles: { width: '1280px', height: '800px' } } } } }, // docs-literal: a screen wide enough to dock the Panel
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
        await wait(700);
        await expect(isListOpen(page)).toBe(false);
        await userEvent.type(note, ' late');
        await expect(note).toHaveValue('Ben is late');
        note.blur();
        await waitFor(() => expect(isListOpen(page)).toBe(true));
        await waitFor(() => expect(page.getByText('Ben Okafor', { selector: '.plus-agent-review-name' })).toHaveFocus());
    },
};
