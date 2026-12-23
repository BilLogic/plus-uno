import { useRef } from 'react';

/** The longest a blocked submit keeps error messages quiet, in ms. It ends sooner, once the field is in view. */
const QUIET_MS = 3000;
let quiet = null;

/**
 * Error messages drawn from here on are not announced: a blocked submit
 * focuses the first field, which reads its own. Returns what ends it. A later
 * blocked submit takes over, so ending an earlier one changes nothing.
 */
export const quietErrors = () => {
    const mine = { until: performance.now() + QUIET_MS };
    quiet = mine;
    return () => { if (quiet === mine) quiet = null; };
};

const isQuiet = () => Boolean(quiet && performance.now() < quiet.until);

/**
 * The role of a field's error message: `alert`, so it is announced when it
 * appears, or none when it appears with a blocked submit (`useBlockedSubmit`).
 * That submit focuses the first field, whose description is the message, so an
 * alert would say it a second time, over every other field's. The role is
 * chosen when the message appears and kept until its words change.
 *
 * @param {import('react').ReactNode} message
 * @returns {'alert' | undefined}
 */
export function useErrorRole(message) {
    const words = typeof message === 'string' || typeof message === 'number' ? message : Boolean(message);
    const chosen = useRef({ words: false, role: undefined });
    if (chosen.current.words !== words) {
        chosen.current = { words, role: words && !isQuiet() ? 'alert' : undefined };
    }
    return chosen.current.role;
}
