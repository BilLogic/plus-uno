/** What takes a press for itself inside a row: a press on one of these is never a press on the row. */
export const ROW_CONTROL = 'a, button, input, select, textarea, label, summary, [contenteditable="true"], [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="combobox"], [role="option"], [role="slider"], [role="tab"], [role="menuitem"]';

/** The link that names a row; there is one in a row that opens. */
const ROW_LINK = '[data-row-link]';

/**
 * Whether an event landed on a control in the row. Clipped text is a button for
 * the keyboard only, so a pointer press on it still belongs to the row.
 *
 * @param {Element} target
 * @returns {boolean}
 */
export const isOnRowControl = (target) => {
    const control = target.closest(ROW_CONTROL);
    return Boolean(control && !control.matches('[data-toggletip="in-place"]'));
};

/**
 * Whether the press that just ended was a drag over text in `element`. A press
 * that selects nothing clears the selection first, so one that is still there
 * was made by this press. A key or an agent (`detail` 0) selects nothing.
 *
 * @param {import('react').MouseEvent} event
 * @param {Element} element
 * @returns {boolean}
 */
export const isSelectingText = (event, element) => {
    if (event.detail === 0) return false;
    const selection = element.ownerDocument.getSelection();
    return Boolean(selection && !selection.isCollapsed && selection.rangeCount && selection.getRangeAt(0).intersectsNode(element));
};

/**
 * Whether a click is a press on the row itself: not on a control in it, not
 * from a menu the row opened (React sends those here too), and not the end of a
 * drag that selected text.
 *
 * @param {import('react').MouseEvent} event
 * @returns {boolean}
 */
export const isRowPress = (event) => {
    const row = event.currentTarget;
    return row.contains(event.target) && !isOnRowControl(event.target) && !isSelectingText(event, row);
};

/**
 * Hands a press on the row to the link that names it, with the keys held, so
 * the row does what the link does: open, or open in a new tab.
 *
 * @param {import('react').MouseEvent} event
 */
export const openRow = (event) => {
    if (!isRowPress(event)) return;
    const { ctrlKey, metaKey, shiftKey, altKey } = event;
    event.currentTarget.querySelector(ROW_LINK)?.dispatchEvent(new MouseEvent('click', {
        bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey, altKey,
    }));
};
