import { flushSync } from 'react-dom';

/**
 * What a key press waits for: the promises it started, and the ones those
 * start. A timer would wait too long, and let React finish work that a fast
 * next letter finds still waiting.
 */
const afterMicrotasks = async () => {
    for (let i = 0; i < 10; i += 1) await Promise.resolve();
};

/**
 * Types into a field one letter straight after another, as a text expander, or
 * a person on a slow computer, does.
 *
 * With real keys the browser lets React draw between a listener on the field
 * itself, where ui-sdk calls `onValueChange`, and React's own, which calls the
 * page's `onChange`. A script's events leave no such gap, so `userEvent.type`
 * can't show a field that draws its old text there. This draws in that gap for
 * every letter, whatever the machine's speed.
 *
 * @param {HTMLInputElement | HTMLTextAreaElement} field
 * @param {string} text
 */
export const typeFast = async (field, text) => {
    const drawInTheGap = () => flushSync(() => {});
    field.focus();
    // The focused look is drawn before a first key can come.
    await new Promise((resolve) => { setTimeout(resolve); });
    // Added after ui-sdk's listener, so it runs right after it.
    field.addEventListener('input', drawInTheGap);
    try {
        for (const letter of text) {
            // The browser's own typing: it fires what a key press fires.
            document.execCommand('insertText', false, letter);
            await afterMicrotasks();
        }
    } finally {
        field.removeEventListener('input', drawInTheGap);
    }
};
