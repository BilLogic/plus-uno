import { afterEach, describe, expect, it } from 'vitest';
import { followHostColorModes } from './color-modes.js';

/** A story frame embedded in this page, as a docs page embeds a Screen. */
const embedFrame = () => {
    const frame = document.createElement('iframe');
    document.body.appendChild(frame);
    return frame;
};

const modesOf = (doc) => [doc.documentElement.getAttribute('data-color-mode'), doc.documentElement.getAttribute('data-contrast-mode')];

describe('followHostColorModes', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        document.documentElement.removeAttribute('data-color-mode');
        document.documentElement.removeAttribute('data-contrast-mode');
    });

    it('takes the docs page modes when the frame opens', () => {
        document.documentElement.setAttribute('data-color-mode', 'dark');
        document.documentElement.setAttribute('data-contrast-mode', 'more');
        const frame = embedFrame();
        const stop = followHostColorModes(frame.contentWindow);
        expect(modesOf(frame.contentDocument)).toEqual(['dark', 'more']);
        stop();
    });

    it('follows the docs page when the toolbar switches it', async () => {
        document.documentElement.setAttribute('data-color-mode', 'light');
        const frame = embedFrame();
        const stop = followHostColorModes(frame.contentWindow);
        document.documentElement.setAttribute('data-color-mode', 'dark');
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(modesOf(frame.contentDocument)[0]).toBe('dark');
        stop();
    });

    it('leaves a frame with no docs page above it to its own toolbar', () => {
        expect(followHostColorModes(window)).toBeNull();
    });
});
