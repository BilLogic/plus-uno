import { userEvent, within } from 'storybook/test';

/**
 * Picks the option `name` in a soft choice group the way a tutor does: on its
 * visible row. A soft group hides the checkbox or radio itself (it takes no
 * pointer events), so a click on the control passes on jsdom but a real
 * browser refuses it. The control is found by role and name first, so the
 * pick still checks the option's accessible name; its soft row, as the
 * choice components' own stories find a row, takes the click.
 */
export const pickOption = async (group, name) => {
    const scope = within(group);
    const control = scope.queryByRole('checkbox', { name }) ?? scope.getByRole('radio', { name });
    const row = control.closest('.plus-choice-soft');
    if (!row) throw new Error(`The option "${name}" is not in a soft row.`);
    await userEvent.click(row);
};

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
