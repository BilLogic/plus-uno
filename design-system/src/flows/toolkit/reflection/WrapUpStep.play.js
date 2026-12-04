import { userEvent } from 'storybook/test';

import { pickOption } from '../choices.play.js';

/**
 * The whole-flow test's answers for Wrap-up: everything a tutor must do on
 * this step before Submit reaches the confirmation, done through the step's
 * visible controls. `canvas` is the story's `within(canvasElement)`.
 *
 * Rates the session 4, picks Clear structure under What worked, and tells
 * the supervisor No. You and Form feedback stay unanswered.
 */
export const answerWrapUp = async (canvas) => {
    await userEvent.click(await canvas.findByRole('radio', { name: 'Rate 4' }));
    await pickOption(await canvas.findByRole('group', { name: /^What worked\?/ }), 'Clear structure');
    await pickOption(canvas.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ }), 'No');
};
