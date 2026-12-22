const FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * An `onMouseDown` for a control beside a text field: a press on it leaves
 * focus in the field, so the field does not blur before the click lands. A
 * press on a field inside the control still puts the caret there.
 *
 * ui-sdk does this for its own parts but does not export it, and its public
 * `keepFocus` answers a different need: it follows an item that moved.
 */
export function pressKeepsFocus(event) {
    if (!event.target.closest(FIELDS)) event.preventDefault();
}
