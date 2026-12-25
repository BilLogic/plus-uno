import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { isFocusNowhere } from '@/lib/personBusy';

/**
 * Home's cards, laid out as one list or as two columns. Each card is drawn once
 * into a box of its own, and a change of layout moves the boxes: what a person
 * chose in a card, and their focus, stay. Rendering a different tree for a
 * narrow page would make every card again.
 *
 * Flow-local Part.
 */
const ArrangedCards = ({ cards, columns, stacked }) => {
    const [boxes] = useState(() => new Map());
    const listRef = useRef(null);
    const columnRefs = useRef([]);
    const shown = cards.filter(([, card]) => card);
    for (const [key] of shown) {
        if (boxes.has(key)) continue;
        const box = document.createElement('div');
        box.style.display = 'contents';
        boxes.set(key, box);
    }

    // Read while the old layout is still up: moving a box drops the focus inside it.
    const active = typeof document === 'undefined' ? null : document.activeElement;
    const held = [...boxes.values()].some((box) => box.contains(active)) ? active : null;

    useLayoutEffect(() => {
        const inOrder = stacked
            ? [[listRef.current, shown.map(([key]) => key)]]
            : columns.map(({ keys }, i) => [columnRefs.current[i], keys]);
        for (const [parent, keys] of inOrder) {
            keys.map((key) => boxes.get(key)).filter(Boolean).forEach((box, i) => {
                if (parent.children[i] !== box) parent.insertBefore(box, parent.children[i] ?? null);
            });
        }
        if (held?.isConnected && isFocusNowhere()) held.focus({ preventScroll: true });
    });

    return (
        <>
            <div
                ref={listRef}
                data-testid="home-columns"
                className={`plus-home-columns${stacked ? ' plus-home-columns--stacked' : ''}`}
            >
                {stacked ? null : columns.map(({ style }, i) => (
                    // The columns are fixed places, so their order is their identity.
                    <div key={i} ref={(node) => { columnRefs.current[i] = node; }} style={style} />
                ))}
            </div>
            {shown.map(([key, card]) => createPortal(card, boxes.get(key), key))}
        </>
    );
};

ArrangedCards.propTypes = {
    /** `[key, card]` pairs, in the order one list reads them. A falsy card is left out. */
    cards: PropTypes.arrayOf(PropTypes.array).isRequired,
    /** The columns side by side: each one's `keys`, top down, and its `style`. */
    columns: PropTypes.arrayOf(PropTypes.shape({ keys: PropTypes.arrayOf(PropTypes.string), style: PropTypes.object })).isRequired,
    stacked: PropTypes.bool.isRequired,
};

export default ArrangedCards;
