import { afterEach, describe, expect, it, vi } from 'vitest';
import { followHostColorModes, ownGlobalsHandler } from './color-modes.js';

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

describe('ownGlobalsHandler', () => {
    // Storybook calls a channel listener with the event as `this`; `from` names the channel that sent it.
    const channel = { sender: 'docs-page' };
    const deliver = (handler, from, payload) => handler.call({ from, args: [payload] }, payload);

    it('applies the globals this preview set after a toolbar switch', () => {
        const apply = vi.fn();
        deliver(ownGlobalsHandler(channel, apply), 'docs-page', { globals: { plusColorMode: 'dark', plusContrastMode: 'more' } });
        expect(apply).toHaveBeenCalledWith('dark', 'more');
    });

    it('ignores the light globals an embedded story frame announces', () => {
        const apply = vi.fn();
        deliver(ownGlobalsHandler(channel, apply), 'screen-frame', { globals: { plusColorMode: 'light' } });
        expect(apply).not.toHaveBeenCalled();
    });

    it('reads userGlobals and defaults a missing mode to light at standard contrast', () => {
        const apply = vi.fn();
        deliver(ownGlobalsHandler(channel, apply), 'docs-page', { userGlobals: {} });
        expect(apply).toHaveBeenCalledWith('light', 'no-preference');
    });
});
