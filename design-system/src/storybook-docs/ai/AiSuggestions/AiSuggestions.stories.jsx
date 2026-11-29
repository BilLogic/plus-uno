import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { fitsCanvas } from '@/storybook-docs/lib/anatomy-asserts.js';
import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import { AcceptEditDismiss, STAGE } from './aiSuggestionsDemo.jsx';

/**
 * AI suggests, you decide: the page's flag example, run in the Storybook tests. It
 * composes the real Card, Tag, Status tag, Button and Text field and asserts
 * the rulings it shows: the same three choices in the same order, a source
 * that stays after every decision, a note for an edit, and a dismissed AI flag
 * recorded as Not a violation. Each decision is its own example, since nothing
 * is undone.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/ai/AiSuggestions/AiSuggestions.stories.jsx
 */
export default {
    // A test harness and the page's figures: `!dev` keeps it out of the sidebar. The page is AI UI/AI suggests, you decide (AiSuggestions.mdx).
    title: 'AI UI/AI suggests, you decide/Examples',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const staged = (story, width = STAGE) => <FitStage width={width} scrollable>{story}</FitStage>;

/** One AI flag, open: the same three choices, in the same order. */
export const Decide = {
    name: 'Accept, Edit or Dismiss',
    render: () => staged(<AcceptEditDismiss />),
    play: async ({ canvas, canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const choices = within(canvas.getByRole('group', { name: 'Decision' })).getAllByRole('button').map((b) => b.textContent.trim());
        await expect(choices, 'the same three choices, Accept the Primary and last').toEqual(['Dismiss', 'Edit', 'Accept']);
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await expect(canvas.getByText('High confidence'), 'a flag shows its confidence as a band').toBeInTheDocument();
        await fitsCanvas(canvasElement);
    },
};

/** Accept: the source stays and a note says a person approved it. */
export const Accepted = {
    render: () => staged(<AcceptEditDismiss />),
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Accept' }));
        await expect(canvas.getByText('Supervisor approved'), 'an accepted item says a person approved it').toBeInTheDocument();
        await expect(canvas.getByText('Suggested by AI'), 'and keeps its source').toBeInTheDocument();
        await fitsCanvas(canvasElement);
    },
};

/** Edit: the reason opens for changing; once saved the source stays and a note says it was edited. */
export const Edited = {
    render: () => staged(<AcceptEditDismiss />),
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
        const reason = canvas.getByRole('textbox', { name: 'Reason' });
        await userEvent.clear(reason);
        await userEvent.type(reason, 'The first message is at 4:09.');
        await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
        await expect(canvas.getByText('Supervisor edited'), 'an edit adds a note').toBeInTheDocument();
        await expect(canvas.getByText('Suggested by AI'), 'and never erases the source').toBeInTheDocument();
        await fitsCanvas(canvasElement);
    },
};

/** Dismiss: the flag is recorded as Not a violation, with its source. */
export const Dismissed = {
    render: () => staged(<AcceptEditDismiss />),
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
        await expect(canvas.getByText('Not a violation'), 'a dismissed AI flag is recorded as Not a violation').toBeInTheDocument();
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await fitsCanvas(canvasElement);
    },
};
