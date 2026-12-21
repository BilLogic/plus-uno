import { describe, expect, it, vi } from 'vitest';
import { keepEmbeddedStoryFromScrolling, listenToTheManagerOnly } from './embedded-story.js';

/** A frame's window, in a page scrolled to 40, whose `scrollIntoView` also moves that page, as a browser's does. */
const frameIn = (search) => {
    const page = { scrollTop: 40, scrollLeft: 0, parentElement: null };
    page.scrollTo = ({ top, left }) => { page.scrollTop = top; page.scrollLeft = left; };
    const inner = vi.fn(() => { page.scrollTop = 1200; });
    class Element { scrollIntoView(options) { return inner(options); } }
    class HTMLElement extends Element { focus() {} }
    const win = { location: { search }, frameElement: { parentElement: page }, Element, HTMLElement };
    return { win, page, inner };
};

describe('keepEmbeddedStoryFromScrolling', () => {
    it('scrolls inside the frame and leaves the docs page where it was', () => {
        const { win, page, inner } = frameIn('?id=x&embedded=1');
        keepEmbeddedStoryFromScrolling(win);
        new win.HTMLElement().scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        expect(inner).toHaveBeenCalledWith({ block: 'nearest', behavior: 'instant' });
        expect(page.scrollTop).toBe(40);
    });

    it('leaves a story outside a docs page alone', () => {
        const { win, page } = frameIn('?id=x');
        keepEmbeddedStoryFromScrolling(win);
        new win.HTMLElement().scrollIntoView();
        expect(page.scrollTop).toBe(1200);
    });
});

describe('listenToTheManagerOnly', () => {
    const channelMessage = JSON.stringify({ key: 'storybook-channel', event: { type: 'globalsUpdated', args: [{ globals: { plusColorMode: 'light' } }] } });

    /** The docs page's own window, with a story frame embedded in it and a channel listener of Storybook's. */
    const docsPage = () => {
        const frame = document.createElement('iframe');
        document.body.appendChild(frame);
        const heard = vi.fn();
        window.addEventListener('message', heard);
        const send = (source, data = channelMessage) =>
            window.dispatchEvent(new MessageEvent('message', { data, source, origin: window.location.origin }));
        const cleanup = () => { window.removeEventListener('message', heard); frame.remove(); };
        return { frame, heard, send, cleanup };
    };

    it('drops a channel message from a story frame the page embeds', () => {
        const { frame, heard, send, cleanup } = docsPage();
        const stop = listenToTheManagerOnly(window);
        send(frame.contentWindow);
        expect(heard).not.toHaveBeenCalled();
        stop();
        cleanup();
    });

    it('still hears the manager above it, and messages that are not the channel', () => {
        const { frame, heard, send, cleanup } = docsPage();
        const stop = listenToTheManagerOnly(window);
        send(window.parent);
        send(frame.contentWindow, JSON.stringify({ key: 'something-else' }));
        expect(heard).toHaveBeenCalledTimes(2);
        stop();
        cleanup();
    });
});
