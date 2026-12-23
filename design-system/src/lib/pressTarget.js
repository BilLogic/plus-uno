/** What takes a press for itself, wherever it sits. A `label` passes its press to the field it names. */
const CONTROL = [
    'a[href]', 'button', 'input', 'select', 'textarea', 'label', 'summary', 'audio[controls]', 'video[controls]',
    '[contenteditable]:not([contenteditable="false"])',
    ...['button', 'link', 'checkbox', 'radio', 'switch', 'slider', 'combobox', 'textbox', 'tab', 'option', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem']
        .map((role) => `[role="${role}"]`),
].join(', ');

/** Clipped text is a button for the keyboard only (`Tooltip toggleable="in-place"`): a pointer press on it belongs to what is around it. */
const KEYBOARD_ONLY = '[data-toggletip="in-place"]';

/**
 * Whether a press belongs to the element that is handling it, for a surface
 * that acts on a press and also holds other things, such as a Card.
 *
 * It does not when the press was on a button, link or field inside the surface,
 * or in a layer opened from there. React sends a menu's, Popup's or Modal's
 * events up through the component that opened it, though the layer sits outside
 * the surface on the page.
 *
 * @param {React.SyntheticEvent} event read in the surface's own handler
 * @returns {boolean}
 */
export const isOwnPress = ({ target, currentTarget }) => {
    if (!currentTarget.contains(target)) return false;
    for (let el = target.closest(CONTROL); el && el !== currentTarget && currentTarget.contains(el); el = el.parentElement.closest(CONTROL)) {
        if (!el.matches(KEYBOARD_ONLY)) return false;
    }
    return true;
};
