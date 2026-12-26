import { useEffect, useRef } from 'react';

const TRIES = 20;
const EVERY_MS = 50;

/**
 * Where focus goes once the next render lands, for a list whose rows come and
 * go. Set the returned ref to a function that finds the element.
 *
 * A row that comes back is drawn again once the table's entry motion settles,
 * so focus is held on it for a short while: put back whenever it falls to the
 * page, until it lands somewhere else. Until the target has had focus once, a
 * place the table chose doesn't count as somewhere else: it gives a removed
 * row's focus to the next name or the empty state, and may do so while a Modal
 * still covers the target.
 *
 * @param {HTMLElement | null} host The list's own box.
 * @returns {React.MutableRefObject<(() => HTMLElement | null) | null>}
 */
export function useFocusNext(host) {
    const focusNext = useRef(null);
    const holding = useRef(null);
    useEffect(() => () => clearTimeout(holding.current), []);
    useEffect(() => {
        const target = focusNext.current;
        if (!target) return;
        focusNext.current = null;
        clearTimeout(holding.current);
        const doc = host?.ownerDocument ?? document;
        let tries = 0;
        let landed = false;
        const hold = () => {
            const el = target();
            const active = doc.activeElement;
            landed = landed || (Boolean(el) && active === el);
            const isHandedOver = !landed && active?.tabIndex < 0 && host?.contains(active);
            const lost = !active || active === doc.body || !active.isConnected || isHandedOver;
            if (el && active !== el && (tries === 0 || lost)) el.focus();
            else if (tries > 0 && !lost && active !== el) return;
            tries += 1;
            if (tries < TRIES) holding.current = setTimeout(hold, EVERY_MS);
        };
        hold();
    });
    return focusNext;
}

export default useFocusNext;
