import { useEffect, useRef, useState } from 'react';
import { announce } from '@ui-sdk/core';

/**
 * Notices when the record open in a Panel leaves its list from outside, such as
 * when someone else decides it, so the Panel can say why rather than vanish.
 *
 * Only a record the Panel was showing counts: one a search or a filter has
 * already hidden goes quietly. Draw `GonePanel` for what this returns, until
 * the person closes it.
 *
 * It says `words` once for each record, politely. When the control in focus
 * went with the record, focus moves to the Panel itself, so the keyboard and a
 * screen reader stay where the news is; focus anywhere else stays put.
 *
 * @param {object} options
 * @param {{ id: string } | null} options.open The record the Panel shows, as its list has it now.
 * @param {number} options.index Its place in the list.
 * @param {(record: object) => boolean | null} options.isGone Whether a record that is no longer `open` was taken from outside, and its Panel not closed since. `null` while that is not known yet, such as while the list is fetched again: the record is remembered, and what shows stays.
 * @param {(record: object) => string} options.words What to say about it, or '' when something else says it.
 * @returns {{ record: object, index: number } | null} The record that went, and the place it had.
 */
export function useGoneWhileOpen({ open, index, isGone, words }) {
    const [last, setLast] = useState({ record: open, index });
    const verdict = !open && last.record ? isGone(last.record) : false;
    const isUnknown = verdict === null;
    const gone = verdict || (isUnknown && last.isGone) ? last : null;
    const next = gone || isUnknown ? { ...last, isGone: Boolean(gone) } : { record: open, index, isGone: false };
    if (next.record !== last.record || next.index !== last.index || next.isGone !== Boolean(last.isGone)) setLast(next);

    const goneId = gone?.record.id;
    const say = useRef(words);
    say.current = words;
    useEffect(() => {
        if (goneId === undefined) return;
        const text = say.current(gone.record);
        if (text) announce(text);
        if (!document.activeElement || document.activeElement === document.body) {
            document.querySelector('[data-gone-panel]')?.closest('[role="complementary"]')?.focus({ preventScroll: true });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each record that goes
    }, [goneId]);

    return gone;
}

export default useGoneWhileOpen;
