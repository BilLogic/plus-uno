import { useRef } from 'react';

/** The longest a blocked submit keeps error messages quiet, in ms. It ends sooner, once the field is in view. */
const QUIET_MS = 3000;
let quietUntil = 0;

/** Error messages drawn from here on are not announced: a blocked submit focuses the first field, which reads its own. */
export const quietErrors = () => { quietUntil = performance.now() + QUIET_MS; };

/** Error messages are announced again as they appear. */
export const speakErrors = () => { quietUntil = 0; };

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
        chosen.current = { words, role: words && performance.now() >= quietUntil ? 'alert' : undefined };
    }
    return chosen.current.role;
}
