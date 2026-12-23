import { useLayoutEffect, useRef } from 'react';
import { announce } from '@ui-sdk/core';
import { isFocusNowhere } from './personBusy';
import { focusTargetIn } from './useFocusRecovery';

/**
 * The behavior behind a "Show n more" button and its "Show less". Each press
 * says once how many items show now, "Showing 6 of 6 students", and focus
 * stays on the button, or goes to the first new item when the button is gone.
 * The caller keeps the state, the list, the button and its label.
 *
 *     const { listRef, buttonRef, press } = useShowMore({ shown, total: students.length, noun: 'students' });
 *     <Button ref={buttonRef} onClick={press(() => setAll(!all))} … />
 *
 * Rows that arrive later, from a server, are said once they show. The hook
 * can't tell a load that failed from a slow one, so after a failure the next
 * change to how many show is said, whatever made it.
 *
 * @param {object} options
 * @param {number} options.shown how many items show now
 * @param {number} options.total how many the list holds; with a filter on, how many match it
 * @param {string} options.noun what the items are, in the plural: a list that folds holds two or more
 * @param {boolean} [options.open] pass it when a press can open the list without changing how many items show
 * @returns {{ listRef: React.RefObject<HTMLElement>, buttonRef: React.RefObject<HTMLElement>, press: (handler: Function) => Function }}
 *   `listRef` goes on the element whose children are the items; only a button that goes away needs it.
 *   `buttonRef` goes on the button, and `press` wraps the handler that changes the list.
 */
export function useShowMore({ shown, total, noun, open }) {
    const listRef = useRef(null);
    const buttonRef = useRef(null);
    // What the list was at the press, until the list answers it.
    const pressed = useRef(null);

    // A layout effect, so focus has its new place before the browser paints, for rows that load later too.
    useLayoutEffect(() => {
        const was = pressed.current;
        if (!was || (was.shown === shown && was.open === open)) return;
        pressed.current = null;
        if (isFocusNowhere()) {
            if (!buttonRef.current) {
                const firstNew = [...(listRef.current?.children ?? [])].find((item) => !was.items.has(item));
                focusTargetIn(firstNew)?.focus();
            } else if (was.hadFocus) {
                buttonRef.current.focus();
            }
        }
        // After the focus move: a screen reader reads the item it lands on, then this.
        announce(`Showing ${shown} of ${total} ${noun}`);
    }, [shown, total, noun, open]);

    const press = (handler) => (...args) => {
        pressed.current = {
            shown,
            open,
            items: new Set(listRef.current?.children),
            hadFocus: !isFocusNowhere(),
        };
        return handler?.(...args);
    };

    return { listRef, buttonRef, press };
}
