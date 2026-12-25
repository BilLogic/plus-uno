import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { announce } from '@ui-sdk/core';

/**
 * The value a field shows. A page that passes one holds it: the field shows the page's value and
 * never a copy, so a change the page turns down, alters or answers late reads as what the page
 * holds at that moment. Without one the field keeps its own.
 *
 * The value keeps its identity while its content stays the same, so a page may write a list inline.
 *
 * @param {*} given the page's value as the field reads it, or undefined when it passes none
 * @param {*} [start] what the field starts with when the page passes none
 * @returns {[*, (next: *) => void]} the value, and what keeps a new one, which does nothing while the page holds it
 */
export default function useHeldValue(given, start) {
    const isGiven = given !== undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const stable = useMemo(() => given, [JSON.stringify(given)]);
    const [own, setOwn] = useState(isGiven ? stable : start);
    // A page that stops passing a value leaves the field on the last one.
    useEffect(() => { if (isGiven) setOwn(stable); }, [isGiven, stable]);
    const keep = useCallback((next) => { if (!isGiven) setOwn(next); }, [isGiven]);
    return [isGiven ? stable : own, keep];
}

/** How long a page has to answer, in milliseconds, before the person hears that it did not take the change. */
const ANSWER_TIME = 500;

/**
 * Says how the page answered a change, once it has: a page may turn it down, and then what the person
 * picked or typed is simply gone from the field, which a screen reader hears nothing of.
 *
 * @param {*} held the value the field shows
 * @returns {(change: { isKept: (held: *) => boolean, kept?: string, late?: string, refused: string | ((held: *) => string) }) => void}
 *   call it as the change is handed to the page. `kept` is said once the page has the change, `refused` if it
 *   has not. `late` is said instead of `kept` when the page has it only after that. Leave `kept` out when
 *   the text the person typed already says it.
 */
export function useAnswer(held) {
    const [change, setChange] = useState(null);
    const refusedOnce = useRef(null);
    useEffect(() => {
        if (!change) return undefined;
        const { isKept, kept, late = kept, refused } = change;
        if (isKept(held)) {
            const words = refusedOnce.current === change ? late : kept;
            if (words) announce(words);
            setChange(null);
            return undefined;
        }
        if (refusedOnce.current === change) return undefined;
        const timer = setTimeout(() => {
            refusedOnce.current = change;
            announce(typeof refused === 'function' ? refused(held) : refused);
        }, ANSWER_TIME);
        return () => clearTimeout(timer);
    }, [change, held]);
    return setChange;
}

/** The words for a typed value the page has only now, and for one it does not have. */
export const savedLate = (wanted) => (wanted ? `${wanted} is saved.` : 'Cleared.');
export const notSaved = (wanted, shown) => `${wanted ? `${wanted} is not saved.` : 'Not cleared.'} ${shown ? `The value is ${shown}.` : 'The field is empty.'}`;
