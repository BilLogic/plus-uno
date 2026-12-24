import { useCallback, useRef } from 'react';

import { isSecondHalf } from '@/lib/onePress';

/**
 * For a press that sends something and leaves its control on screen. The second half of a double press sends
 * nothing, and while a send's promise is running, nothing more goes to the same one.
 *
 * `send` gets the keys that are free, so a bulk send leaves out whoever is already on the way.
 *
 * @returns {(event: Event | React.SyntheticEvent | undefined, keys: string | string[], send: (free: string[]) => unknown) => void}
 */
export function useSendOnce() {
    const underWay = useRef(new Set());
    return useCallback((event, keys, send) => {
        if (isSecondHalf(event)) return;
        const free = [keys].flat().filter((key) => !underWay.current.has(key));
        if (free.length === 0) return;
        const result = send(free);
        if (!result?.then) return;
        free.forEach((key) => underWay.current.add(key));
        const done = () => free.forEach((key) => underWay.current.delete(key));
        result.then(done, (error) => {
            done();
            reportError(error);
        });
    }, []);
}

export default useSendOnce;
