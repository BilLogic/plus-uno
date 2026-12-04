import { expect, userEvent, within } from 'storybook/test';

/** The present and late students of the Toolkit session, in the order the step lists them. */
export const STUDENT_NAMES = ['Iris Calloway', 'Mateo Brandt', 'Wren Haddad', 'Tobias Kerr'];

/** One student's section, opened if it is closed; returns its open body. */
export const openSection = async (canvas, name) => {
    const trigger = canvas.getByRole('button', { name: new RegExp(`^${name}`) });
    if (trigger.getAttribute('aria-expanded') !== 'true') await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    return within(await canvas.findByRole('region', { name: new RegExp(`^${name}`) }));
};

/** Answers one open section's required questions with plain picks. */
export const answerSection = async (section, { progress = 'On track', effort = 'Consistent', concern = 'No' } = {}) => {
    await userEvent.click(section.getByRole('radio', { name: progress }));
    await userEvent.click(section.getByRole('radio', { name: effort }));
    await userEvent.click(section.getByRole('checkbox', { name: concern }));
};

/**
 * The whole-flow test's answers for Students: everything a tutor must do on
 * this step before Next: Wrap-up lets them on, done through the step's visible
 * controls. Each present or late student's Goal progress, Effort and
 * supervisor concern question; the session note and the AI follow-up are
 * optional. `canvas` is the story's `within(canvasElement)`; `names` limits
 * it to the sections not answered yet.
 */
export const answerStudents = async (canvas, names = STUDENT_NAMES) => {
    for (const name of names) {
        await answerSection(await openSection(canvas, name));
    }
};
