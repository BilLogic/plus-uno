import { expect, userEvent, waitFor } from 'storybook/test';

import { pickOption } from '../choices.play.js';

/**
 * The whole-flow test's answers for Wrap-up: everything a tutor must do on
 * this step before Submit reaches the confirmation, done through the step's
 * visible controls. `canvas` is the story's `within(canvasElement)`.
 *
 * Rates the session 4, picks Clear structure under What worked, and tells
 * the supervisor No. You and Form feedback stay unanswered. Then scrolls to
 * the notes being shared, since Submit holds once for a list not yet seen.
 */
export const answerWrapUp = async (canvas) => {
    await userEvent.click(await canvas.findByRole('radio', { name: 'Rate 4' }));
    await pickOption(await canvas.findByRole('group', { name: /^What worked\?/ }), 'Clear structure');
    await pickOption(canvas.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ }), 'No');
    await seeSharedNotes(await canvas.findByRole('group', { name: 'Notes you’re sharing' }).catch(() => null));
};

/** Brings the end of the shared notes on screen, as a tutor reading them does. */
export const seeSharedNotes = async (list) => {
    if (!list) return;
    list.scrollIntoView({ block: 'end' });
    await waitFor(() => expect(list.dataset.seen).toBe('true'));
};
