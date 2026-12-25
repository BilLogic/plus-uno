/** What a person can focus: the elements a browser gives focus to. */
export const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** Whether an element is on the page to be seen and used: not hidden, and not in a part the page has switched off. */
export const isShown = (el) => !el.closest('[inert]') && (el.checkVisibility?.({ visibilityProperty: true }) ?? true);

/** Whether an element would take focus now. */
export const canFocus = (el) => el.matches(FOCUSABLE) && !el.matches(':disabled') && isShown(el);

/** Lets a box that is no tab stop take focus once, until focus leaves it. */
export const borrowFocus = (el) => {
    if (!el || canFocus(el)) return el;
    el.setAttribute('tabindex', '-1');
    // Draws the PLUS focus ring on it, not the browser's outline (`styles/_base.scss`).
    el.setAttribute('data-borrowed-focus', '');
    const onBlur = () => {
        // The browser window went away, not focus: it comes back to this element.
        if (document.activeElement === el) return;
        el.removeEventListener('blur', onBlur);
        el.removeAttribute('data-borrowed-focus');
        if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex');
    };
    el.addEventListener('blur', onBlur);
    return el;
};

/** What a keyboard reaches after `leaving`, else before it, inside the same dialog or page. For something about to go. */
export const focusOnwardFrom = (leaving) => {
    const scope = leaving.closest('[role="dialog"], [role="alertdialog"]') ?? leaving.ownerDocument.body;
    const rest = [...scope.querySelectorAll(FOCUSABLE)]
        .filter((el) => !leaving.contains(el) && el.tabIndex >= 0 && canFocus(el));
    return rest.find((el) => leaving.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? rest.at(-1) ?? null;
};

/** Whether focus is on nothing: no element, or the body. */
export const isFocusNowhere = () => !document.activeElement || document.activeElement === document.body;
