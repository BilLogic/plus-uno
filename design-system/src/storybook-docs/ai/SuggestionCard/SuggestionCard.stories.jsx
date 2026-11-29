import React from 'react';
import { EvidenceBlock } from '@/components';
import { expect, fn, userEvent, within } from 'storybook/test';

import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { fitsCanvas } from '@/storybook-docs/lib/anatomy-asserts.js';
import SuggestionCard from './SuggestionCard.jsx';

/**
 * The suggestion card, run in the Storybook tests: a Card composition, not a
 * component in the index. Every assertion is one a person could make by using
 * it: the three choices in their order, the source and band, what each decision
 * leaves behind, the callbacks' arguments and where focus lands.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/ai/SuggestionCard/SuggestionCard.stories.jsx
 */
export default {
    // A test harness and the AI suggests, you decide page's figures: `!dev` keeps it out of the sidebar. The page is AI UI/AI suggests, you decide.
    title: 'AI UI/AI suggests, you decide/Suggestion card',
    component: SuggestionCard,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const ITEM = { id: 'flag-1' };
const STAGE = 560; // docs-literal

/** The evidence slot's content: the claim line and the recording at that moment. */
const Excerpt = () => (
    <EvidenceBlock
        lines={[{ speaker: 'Maya', time: '4:09', text: 'Sorry, my link was slow today.', isClaim: true }]}
        recording={{ href: 'https://recordings.example/session-12', start: 549, end: 556, time: '4:09' }}
    />
);

const FLAG = {
    item: ITEM,
    kind: 'flag',
    confidence: 'High',
    title: "Maya joined Leo's session late",
    reason: "The session started at 4:00 and the tutor's first message is at 4:09.",
    evidence: <Excerpt />,
};

const staged = (story) => <FitStage width={STAGE} scrollable>{story}</FitStage>;

/** One AI flag, open: Dismiss, Edit, Accept, with its source and confidence band. */
export const Open = {
    render: () => staged(<SuggestionCard {...FLAG} />),
    play: async ({ canvas, canvasElement }) => {
        const group = canvas.getByRole('group', { name: 'Decision' });
        await expect(within(group).getAllByRole('button').map((b) => b.textContent.trim()), 'Accept, the primary, is last')
            .toEqual(['Dismiss', 'Edit', 'Accept']);
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await expect(canvas.getByText('High confidence'), 'a flag shows a band, never a number').toBeVisible();
        await expect(canvas.getByText(FLAG.reason), 'the reason is the description').toBeVisible();
        await expect(canvas.getByRole('heading', { name: 'Evidence' }), 'the evidence sits in the body').toBeVisible();
        await fitsCanvas(canvasElement);
    },
};

/** Only an AI flag carries a band: a supervisor's suggestion and a plain AI suggestion do not. */
export const WithoutConfidence = {
    render: () => staged(
        <SuggestionCard
            item={ITEM}
            title="Follow up with Maya on fractions"
            reason="Three of her last four sessions ended with the same question unanswered."
            source="supervisor"
        />,
    ),
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Suggested by your supervisor')).toBeInTheDocument();
        await expect(canvas.queryByText(/confidence/)).toBeNull();
    },
};

/** Edit: the reason leaves the description for a field named Reason, with Cancel and Save. */
export const Editing = {
    render: () => staged(<SuggestionCard {...FLAG} defaultState="editing" />),
    play: async ({ canvas }) => {
        const reason = canvas.getByRole('textbox', { name: 'Reason' });
        await expect(reason).toHaveValue(FLAG.reason);
        await expect(canvas.queryByText(FLAG.reason), 'the reason is not shown twice').toBeNull();
        const group = canvas.getByRole('group', { name: 'Edit' });
        await expect(within(group).getAllByRole('button').map((b) => b.textContent.trim())).toEqual(['Cancel', 'Save']);
    },
};

/** Accepted: the source stays, a note says a supervisor approved it, and no footer is left. */
export const Accepted = {
    render: () => staged(<SuggestionCard {...FLAG} defaultState="accepted" />),
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await expect(canvas.getByText('Supervisor approved')).toBeVisible();
        await expect(canvas.queryByRole('button', { name: 'Accept' })).toBeNull();
    },
};

/** Edited: the new reason shows, the note says a supervisor edited it, and no footer is left. */
export const Edited = {
    render: () => staged(<SuggestionCard {...FLAG} reason="The first message is at 4:09." defaultState="edited" />),
    play: async ({ canvas }) => {
        await expect(canvas.getByText('The first message is at 4:09.')).toBeVisible();
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await expect(canvas.getByText('Supervisor edited')).toBeVisible();
        await expect(canvas.queryByRole('group', { name: 'Decision' }), 'no choices are left').toBeNull();
    },
};

/** Dismissed: an AI flag is recorded as Not a violation, with its source, and no footer is left. */
export const Dismissed = {
    render: () => staged(<SuggestionCard {...FLAG} defaultState="dismissed" />),
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Not a violation')).toBeVisible();
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await expect(canvas.queryByRole('group', { name: 'Decision' }), 'no choices are left').toBeNull();
    },
};

/** The callbacks hand back the item, and focus lands where the person is still working. */
export const Decide = {
    args: { onAccept: fn(), onEdit: fn(), onSave: fn(), onDismiss: fn() },
    render: ({ onAccept, onEdit, onSave, onDismiss }) => staged(
        <SuggestionCard {...FLAG} onAccept={onAccept} onEdit={onEdit} onSave={onSave} onDismiss={onDismiss} />,
    ),
    play: async ({ canvas, args }) => {
        // Edit moves focus into the field; Cancel hands it back to Edit.
        await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
        await expect(args.onEdit).toHaveBeenLastCalledWith(ITEM);
        await expect(canvas.getByRole('textbox', { name: 'Reason' })).toHaveFocus();
        await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
        await expect(canvas.getByRole('button', { name: 'Edit' })).toHaveFocus();

        // Save hands back the new reason and puts focus on the card.
        await userEvent.click(canvas.getByRole('button', { name: 'Edit' }));
        const reason = canvas.getByRole('textbox', { name: 'Reason' });
        await userEvent.clear(reason);
        await userEvent.type(reason, 'The first message is at 4:09.');
        await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
        await expect(args.onSave).toHaveBeenLastCalledWith(ITEM, 'The first message is at 4:09.');
        await expect(canvas.getByRole('group', { name: FLAG.title })).toHaveFocus();
        await expect(canvas.getByText('Supervisor edited')).toBeVisible();
        await expect(args.onAccept).not.toHaveBeenCalled();
        await expect(args.onDismiss).not.toHaveBeenCalled();
    },
};

/** Accept hands back the item and puts focus on the card, whose name is its title. */
export const AcceptMovesFocus = {
    args: { onAccept: fn() },
    render: ({ onAccept }) => staged(<SuggestionCard {...FLAG} onAccept={onAccept} />),
    play: async ({ canvas, args }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Accept' }));
        await expect(args.onAccept).toHaveBeenCalledTimes(1);
        await expect(args.onAccept).toHaveBeenLastCalledWith(ITEM);
        await expect(canvas.getByRole('group', { name: FLAG.title })).toHaveFocus();
        await expect(canvas.getByRole('status')).toHaveTextContent('Accepted.');
    },
};

/** Dismiss hands back the item and puts focus on the card. */
export const DismissMovesFocus = {
    args: { onDismiss: fn() },
    render: ({ onDismiss }) => staged(<SuggestionCard {...FLAG} onDismiss={onDismiss} />),
    play: async ({ canvas, args }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
        await expect(args.onDismiss).toHaveBeenLastCalledWith(ITEM);
        await expect(canvas.getByRole('group', { name: FLAG.title })).toHaveFocus();
    },
};
