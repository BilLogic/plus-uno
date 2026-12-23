import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NAVIGATE_URL, handleInPageLink, handlePageLink } from './in-page-anchors';
import { onOpenSection } from './section-links';

const click = (el, init = {}) => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
    Object.defineProperty(event, 'target', { value: el });
    return event;
};

describe('in-page docs links', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <nav><a id="to-a" href="#foundation-overview"><span id="inner">Overview</span></a>
            <a id="to-missing" href="#nowhere">Missing</a>
            <a id="away" href="https://example.com/">Away</a></nav>
            <section id="foundation-overview"></section>`;
        Element.prototype.scrollIntoView = vi.fn();
        window.history.replaceState(null, '', '/');
    });

    it('scrolls to the section and records the hash instead of navigating', () => {
        const event = click(document.getElementById('inner'));
        expect(handleInPageLink(event)).toBe(true);
        expect(event.defaultPrevented).toBe(true);
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();
        expect(window.location.hash).toBe('#foundation-overview');
    });

    it('leaves a link alone when its target is not on the page', () => {
        const event = click(document.getElementById('to-missing'));
        expect(handleInPageLink(event)).toBe(false);
        expect(event.defaultPrevented).toBe(false);
    });

    it('leaves external links and modified clicks alone', () => {
        expect(handleInPageLink(click(document.getElementById('away')))).toBe(false);
        expect(handleInPageLink(click(document.getElementById('to-a'), { metaKey: true }))).toBe(false);
    });
});

describe('a link to a section in a closed tab', () => {
    it('opens the tab and records the hash', () => {
        document.body.innerHTML = '<a id="to-usage" href="#related">Related</a>';
        const opened = vi.fn((id) => id === 'related');
        const remove = onOpenSection(opened);
        const event = click(document.getElementById('to-usage'));
        expect(handleInPageLink(event)).toBe(true);
        expect(opened).toHaveBeenCalledWith('related');
        expect(event.defaultPrevented).toBe(true);
        expect(window.location.hash).toBe('#related');
        remove();
    });
});

describe('links to another docs page', () => {
    const href = '?path=/docs/patterns-forms--docs#motion';
    const inManager = (emit) => ({ parent: {}, __STORYBOOK_ADDONS_CHANNEL__: { emit } });
    beforeEach(() => {
        document.body.innerHTML = `<a id="page" href="${href}">Forms</a><a id="top" target="_top" href="${href}">Forms</a>`;
    });

    it('asks the manager to open the page, so the sidebar stays', () => {
        const emit = vi.fn();
        const event = click(document.getElementById('page'));
        expect(handlePageLink(event, inManager(emit))).toBe(true);
        expect(event.defaultPrevented).toBe(true);
        expect(emit).toHaveBeenCalledWith(NAVIGATE_URL, href);
    });

    it('leaves a link with a target, a new-tab click and a page outside the manager to the browser', () => {
        const emit = vi.fn();
        expect(handlePageLink(click(document.getElementById('top')), inManager(emit))).toBe(false);
        expect(handlePageLink(click(document.getElementById('page'), { metaKey: true }), inManager(emit))).toBe(false);
        expect(handlePageLink(click(document.getElementById('page')), window)).toBe(false);
        expect(emit).not.toHaveBeenCalled();
    });
});
