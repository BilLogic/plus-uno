import { landOnSection, openSection } from './section-links.js';

/**
 * In-page links on docs pages (`<a href="#section">`): a page's Contents list
 * and the hand-written `](#…)` links in MDX. Inside the Storybook manager the
 * docs render in an iframe, and a plain hash link there navigates the whole tab
 * away instead of scrolling. This scrolls to the target itself and records the
 * hash with `replaceState`, so the link works in the manager and in the bare
 * iframe alike. A section in a closed tab opens that tab first. A link whose
 * target is not on the page is left alone.
 */
export function handleInPageLink(event, doc = document, win = window) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return false;
    const id = decodeURIComponent(link.getAttribute('href').slice(1));
    const target = id && doc.getElementById(id);
    if (!target && !(id && openSection(id))) return false;
    event.preventDefault();
    // An instant jump: a smooth scroll is cancelled inside the Storybook iframe, and docs motion is springs, not CSS smooth scrolling.
    if (target) target.scrollIntoView({ block: 'start' });
    else landOnSection(id, { win });
    win.history.replaceState(win.history.state, '', `#${id}`);
    return true;
}

/** Storybook's own event for "open this address in the manager", the one its Markdown links use. */
export const NAVIGATE_URL = 'navigateUrl';

/**
 * Links to another page (`<a href="?path=/docs/…">`). The browser reads that address
 * against the iframe, so the whole tab would leave the manager and lose the sidebar.
 * The manager is asked to open it instead, with its `#section`. A link with a target,
 * and a page opened outside the manager, keep the browser's own behavior.
 */
export function handlePageLink(event, win = window) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    const link = event.target instanceof Element ? event.target.closest('a[href^="?path=/"]') : null;
    const channel = win.__STORYBOOK_ADDONS_CHANNEL__;
    if (!link || link.target || win.parent === win || !channel) return false;
    event.preventDefault();
    channel.emit(NAVIGATE_URL, link.getAttribute('href'));
    return true;
}

/** Install the handlers once per preview document. */
export function mountInPageAnchors(doc = typeof document === 'undefined' ? null : document) {
    if (!doc || doc.__plusInPageAnchors) return;
    doc.__plusInPageAnchors = true;
    doc.addEventListener('click', (event) => handleInPageLink(event, doc, doc.defaultView) || handlePageLink(event, doc.defaultView));
}
