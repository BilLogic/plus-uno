import { useEffect, useMemo, useRef, useState } from 'react';

import { useFocusNext } from './useFocusNext.js';

/**
 * A Panel opened from a list's rows: which record is open, the steps to the one
 * before or after, and where focus goes. Closing returns focus to the control
 * that opened the record, or to the row it is on now; a step that disables its
 * own button moves focus to the other one.
 *
 * The caller marks the Panel's content with `panel` (a selector) and its two
 * step buttons with `data-panel-step` (`previous`, `next`).
 *
 * @param {object} options
 * @param {HTMLElement | null} options.host The list's own box.
 * @param {string} options.panel A selector for the Panel's content.
 * @param {string[]} options.order The ids the steps walk, as the list orders them.
 * @param {(id: string) => HTMLElement | null} options.linkFor The control on the page that opens a record.
 * @param {() => HTMLElement | null} options.fallback Where focus goes when a record has no control on the page.
 * @param {string | null} [options.defaultSelectedId] The record open at first.
 * @param {boolean} [options.isActive] False while the list is out of sight, which closes its Panel.
 * @param {(id: string) => void} [options.onStep] Called with the record a step lands on, so a paged list can follow it.
 */
export function useRowPanel({ host, panel, order, linkFor, fallback, defaultSelectedId = null, isActive = true, onStep }) {
    const [selectedId, setSelectedId] = useState(defaultSelectedId);
    const focusNext = useFocusNext(host);
    const opener = useRef(null);
    const lastId = useRef(defaultSelectedId);
    const latest = useRef({});
    latest.current = { linkFor, fallback, isActive };

    const panelElement = () => (host?.ownerDocument ?? document).querySelector(panel)?.closest('[role="complementary"]') ?? null;

    // Read when focus goes back, so a row drawn again since still gets it.
    const triggerRef = useMemo(() => ({
        get current() {
            // The list went out of sight with its Panel open: focus stays where whatever took its place put it.
            const at = document.activeElement;
            if (!latest.current.isActive && at && at !== document.body && !panelElement()?.contains(at)) return at;
            const from = opener.current?.isConnected ? opener.current : null;
            return from ?? latest.current.linkFor(lastId.current) ?? latest.current.fallback();
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps -- read when focus goes back
    }), []);

    const show = (id, from) => {
        opener.current = from ?? null;
        lastId.current = id;
        setSelectedId(id);
    };

    const close = () => setSelectedId(null);

    /** Opens a record from outside the list, with focus on the Panel. */
    const showFromAfar = (id) => {
        show(id);
        focusNext.current = panelElement;
    };

    const index = order.indexOf(selectedId);
    const step = (by) => {
        const to = index + by;
        show(order[to]);
        onStep?.(order[to]);
        const isAtEdge = by > 0 ? to === order.length - 1 : to === 0;
        if (isAtEdge) {
            const other = by > 0 ? 'previous' : 'next';
            focusNext.current = () => panelElement()?.querySelector(`[data-panel-step="${other}"]`);
        }
    };

    useEffect(() => {
        if (!isActive) setSelectedId(null);
    }, [isActive]);

    return {
        selectedId: isActive ? selectedId : null,
        index,
        show,
        showFromAfar,
        close,
        previous: index > 0 ? () => step(-1) : undefined,
        next: index >= 0 && index < order.length - 1 ? () => step(1) : undefined,
        triggerRef,
        focusNext,
        panelElement,
    };
}

export default useRowPanel;
