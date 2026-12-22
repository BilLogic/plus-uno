import { useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createVirtualizer } from '@ui-sdk/core';

/** Rows drawn beyond each edge of the visible window. */
const OVERSCAN = 6;
/** A row's height before one like it has been measured. */
const FALLBACK_ROW_HEIGHT = 36;

const NO_ROWS = [];
const noSubscription = () => () => {};
const noRows = () => NO_ROWS;

/**
 * Which rows of a long option list to draw, and where, from ui-sdk's
 * virtualizer. The highlighted row stays drawn while it is scrolled out of
 * view, so the field's `aria-activedescendant` always points at a real row.
 *
 * @param {object} args
 * @param {boolean} args.enabled false for a list short enough to draw whole
 * @param {Array} args.options every normalized option, in order
 * @param {{ current: HTMLElement|null }} args.listRef the element that scrolls
 * @param {number} args.pickedAt the picked option's index, or -1; the list opens there
 * @param {React.Ref} args.ref gets `reveal(index)`, for the root's `onHighlight`
 * @returns {{ rows: Array<{ index: number, gap: number }>, end: number, measure: (index: number) => Function, keepRow: (index: number) => void }}
 * `gap` is the empty space above a row and `end` the space below the last one, in pixels.
 */
export default function useVirtualRows({ enabled, options, listRef, pickedAt, ref }) {
    // Set while rendering: a row is measured before any effect here runs.
    const latest = useRef(options);
    const highlighted = useRef(pickedAt);
    if (latest.current !== options) {
        const value = latest.current[highlighted.current]?.value;
        const moved = value === undefined ? -1 : options.findIndex((option) => option.value === value);
        if (moved >= 0) highlighted.current = moved;
        latest.current = options;
    }
    // Rows with a description are taller, so each kind keeps its own guess.
    const heights = useRef({});
    const learned = useRef(false);
    const measures = useRef(new Map());
    const kindOf = (index) => (latest.current[index]?.description ? 'described' : 'plain');

    const [virtualizer] = useState(() => createVirtualizer({
        count: () => latest.current.length,
        key: (index) => String(latest.current[index]?.value),
        estimate: (index) => heights.current[kindOf(index)] ?? FALLBACK_ROW_HEIGHT,
        overscan: OVERSCAN,
        keep: () => (highlighted.current >= 0 && highlighted.current < latest.current.length ? [highlighted.current] : NO_ROWS),
    }));
    const items = useSyncExternalStore(
        enabled ? virtualizer.subscribe : noSubscription,
        enabled ? virtualizer.items : noRows,
        noRows,
    );

    useLayoutEffect(() => {
        if (enabled) virtualizer.refresh();
    }, [enabled, options, virtualizer]);

    useLayoutEffect(() => {
        if (!enabled || !listRef.current) return undefined;
        return virtualizer.connect(listRef.current);
    }, [enabled, listRef, virtualizer]);

    // The first height of its kind replaces the guess for every row not drawn yet.
    useLayoutEffect(() => {
        if (!learned.current) return;
        learned.current = false;
        virtualizer.refresh();
    });

    const reveal = (index = -1) => {
        highlighted.current = index;
        if (!enabled) return;
        virtualizer.refresh();
        if (index >= 0 && index < options.length) virtualizer.scrollToIndex(index);
    };
    useImperativeHandle(ref, () => ({ reveal }));

    // A long list opens at the picked row. ui-sdk reports the highlight too, but only once the row is drawn.
    useLayoutEffect(() => {
        if (pickedAt < 0) return;
        reveal(pickedAt);
        // Out of view from the top, it opens as the first row in view.
        if (enabled && listRef.current?.scrollTop > 0) virtualizer.scrollToIndex(pickedAt, { align: 'start' });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    /** The ref for row `index`, the same function every time so React never rebinds it. */
    const measure = (index) => {
        if (!measures.current.has(index)) {
            measures.current.set(index, (node) => {
                const kind = kindOf(index);
                if (node?.offsetHeight && !heights.current[kind]) {
                    heights.current[kind] = node.offsetHeight;
                    learned.current = true;
                }
                return virtualizer.measure(index, node);
            });
        }
        return measures.current.get(index);
    };

    /** Keeps row `index` drawn. ui-sdk doesn't report the row it highlights as a list opens, so the row says so itself. */
    const keepRow = (index) => { highlighted.current = index; };

    let end = 0;
    const rows = items.filter((item) => item.index < options.length).map(({ index, start, size }) => {
        const gap = Math.max(start - end, 0);
        end = start + size;
        return { index, gap };
    });
    return { rows, end: Math.max((enabled ? virtualizer.size() : 0) - end, 0), measure, keepRow };
}
