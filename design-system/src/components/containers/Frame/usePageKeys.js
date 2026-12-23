import { useEffect } from 'react';
import { isComposing } from '@ui-sdk/core';
import { isApple } from '@ui-sdk/core/renderer';
import { isAnythingOpen } from '@/lib/overlay';

/** How far Chrome scrolls for an arrow key. */
const LINE = 40;
/** And for a full page: seven eighths of what shows, or on a Mac all but 40 of it where that is more. */
const pageStep = (height) => (isApple() ? Math.max(height * 0.875, height - 40) : height * 0.875);

/** Where each key takes the Page: the axis it moves on, and the new position on it. */
const KEYS = {
    ' ': { axis: 'y', to: (at, page, event) => at + (event.shiftKey ? -1 : 1) * pageStep(page.clientHeight) },
    PageDown: { axis: 'y', to: (at, page) => at + pageStep(page.clientHeight) },
    PageUp: { axis: 'y', to: (at, page) => at - pageStep(page.clientHeight) },
    Home: { axis: 'y', to: () => 0 },
    End: { axis: 'y', to: (at, page) => page.scrollHeight },
    ArrowDown: { axis: 'y', to: (at) => at + LINE },
    ArrowUp: { axis: 'y', to: (at) => at - LINE },
    ArrowRight: { axis: 'x', to: (at) => at + LINE },
    ArrowLeft: { axis: 'x', to: (at) => at - LINE },
};

const overflows = (el, axis) => (axis === 'y' ? el.scrollHeight > el.clientHeight : el.scrollWidth > el.clientWidth);

/** Whether the browser would scroll something itself: a scroller around `node`, or the document. */
const browserScrolls = (node, axis, doc) => {
    if (overflows(doc.scrollingElement ?? doc.documentElement, axis)) return true;
    for (let el = node; el && el !== doc.body; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (/auto|scroll/.test(axis === 'y' ? style.overflowY : style.overflowX) && overflows(el, axis)) return true;
    }
    return false;
};

/** A plain Sidebar row or button. It uses Space and Enter; one that opens a menu also uses the arrows. */
const PLAIN_CONTROL = 'button:not([role], [aria-haspopup]), a[href]:not([role])';

/**
 * Space, Page Up, Page Down, Home, End and the arrows scroll the Page as they
 * scroll a document. A browser sends them to whatever scrolls around the focus,
 * or around the last press when nothing has focus. On arrival, and after a press
 * beside the Page, that is nothing: the document around a Frame does not scroll.
 *
 * Only those presses are taken. A key goes on to the browser when a control used
 * it, when anything but a plain Sidebar row has focus, when a menu, a Modal, a
 * question or a floating Panel is open, or when the browser has something of its
 * own to scroll. Focus never moves, so a screen reader hears nothing and the Page
 * is no new tab stop. These are not `registerShortcut` keys: ui-sdk would list
 * them among the app's own shortcuts.
 *
 * @param {React.RefObject<HTMLElement>} pageRef the element that scrolls
 * @param {React.RefObject<HTMLElement>} sidebarRef the docked Sidebar
 * @param {boolean} reduced whether motion is reduced: the Page then jumps
 */
export const usePageKeys = (pageRef, sidebarRef, reduced) => {
    useEffect(() => {
        const doc = pageRef.current.ownerDocument;
        const view = doc.defaultView;
        let pressed = null;
        // Where a smooth scroll is going, so a held key adds to it and not to where the Page has got to.
        let goal = null;

        const onPress = (event) => { pressed = event.target; };
        const onScrollEnd = () => { goal = null; };
        const onKeyDown = (event) => {
            const key = KEYS[event.key];
            if (!key || event.defaultPrevented || isComposing(event)) return;
            if (event.ctrlKey || event.metaKey || event.altKey || (event.shiftKey && event.key !== ' ')) return;
            const page = pageRef.current;
            const { target } = event;
            const isUnfocused = [doc, doc.documentElement, doc.body].includes(target);
            const isOnSidebarRow = event.key !== ' ' && target.matches?.(PLAIN_CONTROL) && sidebarRef.current?.contains(target);
            if (!isUnfocused && !isOnSidebarRow) return;
            if (!page || !overflows(page, key.axis) || page.closest('[inert]') || isAnythingOpen()) return;
            const from = isUnfocused ? pressed : target;
            if (browserScrolls(from?.isConnected ? from : null, key.axis, doc)) return;

            event.preventDefault();
            const side = key.axis === 'y' ? 'top' : 'left';
            const [at, end] = key.axis === 'y'
                ? [page.scrollTop, page.scrollHeight - page.clientHeight]
                : [page.scrollLeft, page.scrollWidth - page.clientWidth];
            const to = Math.min(Math.max(key.to(goal?.side === side ? goal.to : at, page, event), 0), end);
            goal = to === at ? null : { side, to };
            page.scrollTo({ [side]: to, behavior: reduced ? 'instant' : 'smooth' });
        };

        // Last of all, so a control or a shortcut that uses the key has had it.
        view.addEventListener('keydown', onKeyDown);
        doc.addEventListener('pointerdown', onPress, true);
        // `scrollend` does not bubble.
        doc.addEventListener('scrollend', onScrollEnd, true);
        return () => {
            view.removeEventListener('keydown', onKeyDown);
            doc.removeEventListener('pointerdown', onPress, true);
            doc.removeEventListener('scrollend', onScrollEnd, true);
        };
    }, [pageRef, sidebarRef, reduced]);
};
