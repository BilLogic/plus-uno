import { useState } from 'react';

/**
 * A required field left empty on submit: the browser blocks the form and the
 * field draws itself invalid until it is typed in.
 *
 * ui-sdk calls `onValueChange` from a listener on the control itself, before
 * React hears the event and calls `onChange`. State set there is drawn between
 * the two. A page that holds the text through `onChange` has not stored it yet,
 * so the field is drawn with its old text and the letter is gone. So with
 * `onChange`, typing clears the message there, together with the page's own
 * change.
 *
 * @param {object} options
 * @param {boolean} options.required
 * @param {(event: object) => void} [options.onChange] the caller's
 */
export default function useMissing({ required, onChange }) {
    const [missing, setMissing] = useState(false);
    return {
        missing,
        handlers: {
            onInvalid: () => { if (required) setMissing(true); },
            /** Call it with ui-sdk's details from `onValueChange`. */
            onValueChange: (details) => {
                if (!onChange || details?.reason !== 'input-change') setMissing(false);
            },
            /** Give this to the control in place of the caller's. */
            onChange: onChange && ((event) => {
                setMissing(false);
                onChange(event);
            }),
        },
    };
}
