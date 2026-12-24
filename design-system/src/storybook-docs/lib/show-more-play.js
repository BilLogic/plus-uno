import { expect, waitFor } from 'storybook/test';
import { listen } from '@/lib/heard';
import { pressAt, pressKey, tapAt } from './test-viewport.js';

/** Longer than the announcer takes to speak (100ms), so a second message would have arrived. */
const QUIET_MS = 300;
const quiet = () => new Promise((resolve) => { setTimeout(resolve, QUIET_MS); });

const middleOf = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};

/**
 * Presses a "Show n more" button through a real keyboard, mouse and finger,
 * and checks that each press says the count once and leaves focus on the same
 * button. Plain Storybook has no real input to send, so it presses nothing.
 * @param {HTMLElement} button the button that opens and closes the list
 * @param {{ open: string, close: string }} words what is said after each
 */
export const expectShowMoreHeard = async (button, words) => {
    // Stories share one announcer, and a story that ends on a press leaves its message on the way: let it be said before listening.
    await quiet();
    const { said, stop } = listen();
    try {
        button.scrollIntoView({ block: 'center' });
        button.focus();
        const presses = [
            ['Enter opens', () => pressKey('Enter'), words.open],
            ['Space closes', () => pressKey('Space'), words.close],
            ['Enter opens again', () => pressKey('Enter'), words.open],
            ['the mouse closes', () => pressAt(...middleOf(button)), words.close],
            ['the mouse opens', () => pressAt(...middleOf(button)), words.open],
            ['a tap closes', () => tapAt(...middleOf(button)), words.close],
            ['a tap opens', () => tapAt(...middleOf(button)), words.open],
            ['Enter closes', () => pressKey('Enter'), words.close],
        ];
        for (const [how, press, text] of presses) {
            said.length = 0;
            button.scrollIntoView({ block: 'center' });
            if (!await press()) return;
            await waitFor(() => expect(said, `${how}: the count is said`).toContain(text));
            await quiet();
            await expect(said, `${how}: once, and nothing else`).toEqual([text]);
            await expect(document.activeElement, `${how}: focus stays on the button`).toBe(button);
        }
    } finally {
        stop();
    }
};
