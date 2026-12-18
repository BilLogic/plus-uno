import { expect, userEvent, waitFor } from 'storybook/test';

/**
 * Clicks a listbox option once it takes pointer input. A list sets
 * `pointer-events: none` on its options while it opens, and a click in that
 * window lands on nothing.
 * @param {HTMLElement} option
 */
export const clickWhenPointable = async (option) => {
    await waitFor(() => expect(getComputedStyle(option).pointerEvents).not.toBe('none'));
    await userEvent.click(option);
};
