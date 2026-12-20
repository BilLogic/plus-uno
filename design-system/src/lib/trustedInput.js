import { definePrimitive } from '@ui-sdk/core';
import { mount } from '@ui-sdk/core/testing';

/**
 * Typing, key presses and mouse clicks that ui-sdk reads as a person's. Its
 * trigger menu opens only on typing a browser marked as trusted, which
 * `userEvent` and `fireEvent` cannot send. ui-sdk's test kit sends such input
 * but gives it only to a mounted view, so a bare view is mounted for the
 * call and the input goes to whatever has focus on the page. Tests and
 * stories only; never import it into a component.
 */
const bare = definePrimitive({
    name: 'trusted-input',
    state: () => ({}),
    sync: () => ({}),
    controlled: [],
    api: () => ({}),
    slots: (slot) => ({ root: slot({}) }),
    agent: { actions: [] },
});

const withView = async (run) => {
    const view = mount(bare, {}, '<root></root>');
    try {
        await run(view);
    } finally {
        view.unmount();
    }
};

/** Types text into the focused element, a key per character. */
export const type = (text) => withView((view) => view.type(text));

/** Presses keys one after another on the focused element, such as `keys('ArrowDown', 'Enter')`. */
export const keys = (...names) => withView((view) => view.keys(...names));

/** Clicks an element with a mouse: down, focus, up, then click. */
export const click = (element) => withView((view) => view.click(element));
