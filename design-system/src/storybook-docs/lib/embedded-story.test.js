import { describe, expect, it, vi } from 'vitest';
import { keepEmbeddedStoryFromScrolling } from './embedded-story.js';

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
