import { userEvent, within } from 'storybook/test';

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
    const worked = await canvas.findByRole('group', { name: /^What worked\?/ });
    await userEvent.click(within(worked).getByRole('checkbox', { name: 'Clear structure' }));
    const supervisor = canvas.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ });
    await userEvent.click(within(supervisor).getByRole('checkbox', { name: 'No' }));
};
