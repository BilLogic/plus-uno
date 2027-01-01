import React, { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Button, TextField } from '@/components';
import FeedbackRating, { FEEDBACK_RATINGS } from './FeedbackRating';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `FeedbackRating` — rate one item as Helpful, Not helpful or Inaccurate, with
 * a follow-up in place for the last two. A separate component from `AiFeedback`,
 * which stays the thumbs on a chat answer.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and the vitest file beside it checks the same props. Every
 * assertion is one a person could make: the buttons' names and `aria-pressed`,
 * the follow-up that opens, the payloads handed back, where focus lands.
 */

export default {
    title: 'AI UI/Components/Feedback rating',
    component: FeedbackRating,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Three compact toggle buttons, Helpful, Not helpful and Inaccurate, at most one chosen. '
                    + 'Not helpful and Inaccurate open an optional follow-up in place, with Send.',
            },
        },
    },
    argTypes: groupArgTypes(FeedbackRating, {
        value: { control: 'inline-radio', options: FEEDBACK_RATINGS },
        defaultValue: { control: false },
        label: { control: 'text' },
        className: { control: false },
    }),
};

const NAMES = ['Helpful', 'Not helpful', 'Inaccurate'];

/* ----------------------------------------------------------------- stories */

/** Three toggles in a named group, none chosen. */
export const Ratings = () => <FeedbackRating onFeedback={() => {}} />;

Ratings.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'Rate this item' });
    await expect(within(group).getAllByRole('button').map((b) => b.textContent.trim())).toEqual(NAMES);
    for (const name of NAMES) {
        await expect(canvas.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    }
    await expect(canvas.queryByRole('textbox')).toBeNull();
};

/** One chosen at most; a second press clears it. Helpful asks nothing. */
export const OneAtATime = {
    args: { onFeedback: fn() },
    render: ({ onFeedback }) => <FeedbackRating onFeedback={onFeedback} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const helpful = canvas.getByRole('button', { name: 'Helpful' });
        const inaccurate = canvas.getByRole('button', { name: 'Inaccurate' });

        await userEvent.click(helpful);
        await expect(args.onFeedback).toHaveBeenLastCalledWith({ rating: 'helpful' });
        await expect(helpful).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.queryByRole('textbox'), 'Helpful asks nothing').toBeNull();

        await userEvent.click(inaccurate);
        await expect(helpful).toHaveAttribute('aria-pressed', 'false');
        await expect(inaccurate).toHaveAttribute('aria-pressed', 'true');

        await userEvent.click(inaccurate);
        await expect(args.onFeedback).toHaveBeenLastCalledWith({ rating: null });
        await expect(inaccurate).toHaveAttribute('aria-pressed', 'false');
    },
};

/** Not helpful opens "What would have helped?" in place, marked optional, with focus in it. */
export const NotHelpful = {
    args: { onFeedback: fn() },
    render: ({ onFeedback }) => <FeedbackRating onFeedback={onFeedback} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Not helpful' }));
        const field = canvas.getByRole('textbox', { name: /What would have helped\?/ });
        await expect(field).toHaveFocus();
        await expect(field).not.toBeRequired();
        await expect(canvas.getByText(/optional/i)).toBeVisible();

        await userEvent.type(field, 'A shorter note.');
        await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
        await expect(args.onFeedback).toHaveBeenLastCalledWith({ rating: 'not-helpful', comment: 'A shorter note.' });
        await expect(canvas.queryByRole('textbox'), 'Send closes the follow-up').toBeNull();
        await expect(canvas.getByRole('button', { name: 'Not helpful' }), 'and hands focus back').toHaveFocus();
        await expect(canvas.getByRole('button', { name: 'Not helpful' })).toHaveAttribute('aria-pressed', 'true');
    },
};

/** Inaccurate opens "What is inaccurate?"; Send works with the field left empty. */
export const Inaccurate = {
    args: { onFeedback: fn() },
    render: ({ onFeedback }) => <FeedbackRating onFeedback={onFeedback} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Inaccurate' }));
        await expect(canvas.getByRole('textbox', { name: /What is inaccurate\?/ })).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
        await expect(args.onFeedback).toHaveBeenLastCalledWith({ rating: 'inaccurate', comment: '' });
    },
};

/** Changing the rating keeps the comment and moves focus to the new question, by mouse, keyboard and touch. */
export const ChangingTheRating = {
    args: { onFeedback: fn() },
    render: ({ onFeedback }) => <FeedbackRating onFeedback={onFeedback} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const words = 'She was absent that day.';
        const expectKept = async (question, way) => {
            const field = canvas.getByRole('textbox', { name: question });
            await expect(field, `${way}: the words stay`).toHaveValue(words);
            await expect(field, `${way}: focus is in the new question`).toHaveFocus();
        };
        await userEvent.click(canvas.getByRole('button', { name: 'Not helpful' }));
        await userEvent.keyboard(words);

        await userEvent.click(canvas.getByRole('button', { name: 'Inaccurate' }));
        await expectKept(/What is inaccurate\?/, 'mouse');
        canvas.getByRole('button', { name: 'Not helpful' }).focus();
        await userEvent.keyboard(' ');
        await expectKept(/What would have helped\?/, 'keyboard');
        await userEvent.pointer({ keys: '[TouchA]', target: canvas.getByRole('button', { name: 'Inaccurate' }) });
        await expectKept(/What is inaccurate\?/, 'touch');
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Not helpful' }));
        await expectKept(/What would have helped\?/, 'through Helpful, which asks nothing');

        await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
        await expect(args.onFeedback).toHaveBeenLastCalledWith({ rating: 'not-helpful', comment: words });
        await userEvent.click(canvas.getByRole('button', { name: 'Inaccurate' }));
        await expect(canvas.getByRole('textbox'), 'a sent comment does not come back').toHaveValue('');
    },
};

const SavedRating = () => {
    const [rating, setRating] = useState(null);
    return (
        <>
            <TextField label="Note" />
            <Button text="Rating arrives" onMouseDown={(event) => event.preventDefault()} onClick={() => setRating('inaccurate')} />
            <FeedbackRating value={rating} />
            <FeedbackRating label="Rated before" defaultValue="not-helpful" />
        </>
    );
};

/** A rating nobody pressed, saved before or arriving late, leaves focus where the person is typing. */
export const SavedRatingLeavesFocus = {
    render: () => <SavedRating />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('textbox', { name: /What would have helped/ }), 'open, without focus').not.toHaveFocus();
        const note = canvas.getByRole('textbox', { name: 'Note' });
        await userEvent.type(note, 'Maya ');
        await userEvent.click(canvas.getByRole('button', { name: 'Rating arrives' }));
        await canvas.findByRole('textbox', { name: /What is inaccurate/ });
        await userEvent.keyboard('did well');
        await expect(note).toHaveValue('Maya did well');
    },
};

/** The page can own the rating. */
export const Controlled = () => {
    const [rating, setRating] = useState('helpful');
    return <FeedbackRating value={rating} onFeedback={({ rating: next }) => setRating(next)} />;
};

Controlled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Not helpful' }));
    await expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'false');
    await expect(canvas.getByRole('button', { name: 'Not helpful' })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('textbox', { name: /What would have helped/ })).toBeVisible();
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => <FeedbackRating {...args} />;
Interactive.args = { label: 'Rate this item' };

/** The controls drive `value` and `label`. */
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: 'Rate this item' })).toBeVisible();
};

/** At rest: three unchosen toggles. Hover, press and focus are the Button's own. */
export const Rest = () => <FeedbackRating onFeedback={() => {}} />;

Rest.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'false');
};
