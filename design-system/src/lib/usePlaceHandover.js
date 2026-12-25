import { useEffect } from 'react';

import { FOCUSABLE, borrowFocus, canFocus } from './focusable';
import { isFocusNowhere } from './personBusy';

const HEADING = 'h1, h2, h3';

/** Two frames: a component that moves its own focus after a change has done so by then. */
const afterTheirOwn = (run) => requestAnimationFrame(() => requestAnimationFrame(run));

/**
 * Keeps a person's place on a page. A press that takes its own control away
 * (Try again, Reset filters, Save) would leave focus on nothing, and the next
 * Tab would start from the top. Focus goes instead to the nearest thing that
 * is still there: its first control, else its heading, else itself. On the page
 * as a whole that is the title. A component that moves focus itself wins.
 *
 * @param {import('react').RefObject<Element | null>} rootRef The page.
 */
export const usePlaceHandover = (rootRef) => {
    useEffect(() => {
        const root = rootRef.current;
        if (!root || typeof MutationObserver === 'undefined') return undefined;
        const doc = root.ownerDocument;
        // The focused element and everything around it, up to the page.
        let held = [];

        const hold = (event) => {
            held = [];
            for (let node = event.target; node && node !== root; node = node.parentElement) held.push(node);
        };
        // A press elsewhere is the person leaving: what goes later takes nothing with it.
        const leave = (event) => {
            if (held.length && !held[0].contains(event.target)) held = [];
        };
        const handOn = () => {
            if (!held.length || held[0].isConnected) return;
            const around = held;
            held = [];
            afterTheirOwn(() => {
                if (!root.isConnected || !isFocusNowhere()) return;
                const home = around.find((node) => node.isConnected) ?? root;
                const control = home === root ? null : [...home.querySelectorAll(FOCUSABLE)].find((el) => el.tabIndex >= 0 && canFocus(el));
                const target = control ?? home.querySelector(HEADING) ?? home;
                borrowFocus(target).focus({ preventScroll: true });
            });
        };

        const observer = new MutationObserver(handOn);
        observer.observe(root, { childList: true, subtree: true });
        root.addEventListener('focusin', hold);
        doc.addEventListener('pointerdown', leave, true);
        return () => {
            observer.disconnect();
            root.removeEventListener('focusin', hold);
            doc.removeEventListener('pointerdown', leave, true);
        };
    }, [rootRef]);
};
