import { userEvent, within } from 'storybook/test';

/**
 * Picks the option `name` in a soft choice group the way a tutor does: on its
 * visible row. A soft group hides the checkbox or radio itself (it takes no
 * pointer events), so a click on the control passes on jsdom but a real
 * browser refuses it. The control is found by role and name first, so the
 * pick still checks the option's accessible name; its soft row, as the
 * choice components' own stories find a row, takes the click.
 *
 * The Reflection flow (`reflection/`) and Report what happened (`report/`)
 * both pick options with it.
 */
export const pickOption = async (group, name) => {
    const scope = within(group);
    const control = scope.queryByRole('checkbox', { name }) ?? scope.getByRole('radio', { name });
    const row = control.closest('.plus-choice-soft');
    if (!row) throw new Error(`The option "${name}" is not in a soft row.`);
    await userEvent.click(row);
};
