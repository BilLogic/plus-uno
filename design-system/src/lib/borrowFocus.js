/** What can hold focus. */
export const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

export const isShown = (el) => !el.closest('[inert]') && (el.checkVisibility?.({ visibilityProperty: true }) ?? true);

export const canFocus = (el) => el.matches(FOCUSABLE) && !el.matches(':disabled') && isShown(el);

/** Lets a box that is no tab stop take focus once, until focus leaves it. */
export const borrowFocus = (el) => {
    if (!el || canFocus(el)) return el;
    el.setAttribute('tabindex', '-1');
    const onBlur = () => {
        // The browser window went away, not focus: it comes back to this element.
        if (document.activeElement === el) return;
        el.removeEventListener('blur', onBlur);
        if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex');
    };
    el.addEventListener('blur', onBlur);
    return el;
};
