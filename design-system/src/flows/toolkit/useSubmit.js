import { useEffect, useRef, useState } from 'react';

const isThenable = (value) => typeof value?.then === 'function';

/**
 * A form's Submit, told as it goes: a send that takes time holds the form until
 * it lands, and one that fails says so and can be pressed again.
 *
 * `onSubmit` may return a promise: the form waits for it, and `onSent` runs when
 * it lands. Anything else counts as sent at once. A host that keeps the save
 * (`useSessionForms`) passes `submitStatus`, so a form opened again while its
 * answers are still on their way, or after they failed, says so too.
 *
 * @param {{
 *   onSubmit?: (answers: object) => unknown,
 *   onSent: () => void,
 *   submitStatus?: 'saving' | 'failed' | null,
 *   onShownChange?: (isShown: boolean) => void,
 * }} options
 * @returns {{ isSending: boolean, hasFailed: boolean, submit: (answers: object) => (Promise<void> | undefined) }}
 */
const useSubmit = ({ onSubmit, onSent, submitStatus, onShownChange }) => {
    const [own, setOwn] = useState(null);
    const status = submitStatus === undefined ? own : submitStatus;
    const sending = useRef(false);
    const was = useRef(status);
    const shown = useRef(onShownChange);
    shown.current = onShownChange;

    useEffect(() => {
        shown.current?.(true);
        return () => shown.current?.(false);
    }, []);

    // A send this form did not start (it was opened again meanwhile) lands here too.
    useEffect(() => {
        const landed = was.current === 'saving' && !status;
        was.current = status;
        if (landed) onSent();
    }, [onSent, status]);

    const submit = (answers) => {
        if (sending.current || status === 'saving') return undefined;
        let result;
        try {
            result = onSubmit?.(answers);
        } catch (error) {
            result = Promise.reject(error);
        }
        if (!isThenable(result)) {
            onSent();
            return undefined;
        }
        sending.current = true;
        setOwn('saving');
        // Never rejects: the button waits on it, and the failure is the form's message.
        return result.then(
            () => {
                sending.current = false;
                setOwn(null);
                onSent();
            },
            () => {
                sending.current = false;
                setOwn('failed');
            },
        );
    };

    return { isSending: status === 'saving', hasFailed: status === 'failed', submit };
};

export default useSubmit;
