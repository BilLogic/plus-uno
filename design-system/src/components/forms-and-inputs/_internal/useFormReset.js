import { useEffect, useRef } from 'react';

/**
 * Puts a field that keeps its own value back to its starting one when its form is reset. A field the
 * browser does not reset for us needs this: what it shows is state, not the input's default.
 *
 * @param {() => Element | null | undefined} getField an element of the field: a form control, or any element inside the form
 * @param {() => void} reset puts the value back; a value the page holds is the page's to reset
 */
export default function useFormReset(getField, reset) {
    const latest = useRef(null);
    latest.current = { getField, reset };

    useEffect(() => {
        const onReset = (event) => {
            const node = latest.current.getField();
            const form = node?.form ?? node?.closest?.('form');
            if (!form || form !== event.target) return;
            // After every listener has had the event, so a reset the page cancels changes nothing.
            setTimeout(() => { if (!event.defaultPrevented) latest.current.reset(); });
        };
        document.addEventListener('reset', onReset);
        return () => document.removeEventListener('reset', onReset);
    }, []);
}
