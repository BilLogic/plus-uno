import { expect, userEvent, waitFor, within } from 'storybook/test';

const PRESSES = {
    mouse: (trigger) => userEvent.click(trigger),
    keyboard: async (trigger) => {
        trigger.focus();
        await userEvent.keyboard('{Enter}');
    },
    touch: (trigger) => userEvent.pointer({ keys: '[TouchA]', target: trigger }),
};

/** Past the end of the closing motion: opened again before that, even contents that were about to go are still there. */
const SETTLED_MS = 600;

/**
 * Types in a field behind a disclosure, then closes and opens it by mouse,
 * keyboard and touch: the words are there each time, and out of reach while it
 * is closed.
 */
export const expectKeepsTypedWords = async (canvasElement, { trigger: name, field: label }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name });
    const field = () => canvas.getByLabelText(label);
    await userEvent.click(trigger);
    await userEvent.type(field(), 'Asked for more practice');
    for (const [way, press] of Object.entries(PRESSES)) {
        await press(trigger);
        await expect(trigger, `${way}: closed`).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(field(), `${way}: closed, the field is out of sight`).not.toBeVisible());
        await expect(canvas.queryByRole('textbox'), `${way}: and out of reach`).toBeNull();
        await new Promise((done) => { setTimeout(done, SETTLED_MS); });
        await press(trigger);
        await expect(trigger, `${way}: open again`).toHaveAttribute('aria-expanded', 'true');
        await waitFor(() => expect(field()).toBeVisible());
        await expect(field(), `${way}: the words are still there`).toHaveValue('Asked for more practice');
    }
};
