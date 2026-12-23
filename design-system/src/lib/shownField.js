/** The control a blocked submit focused, until it loses focus. */
let shown = null;

/**
 * Focuses a control for a person who did not move there: without scrolling,
 * and without opening its tip, which would cover the question they are being
 * shown. The tip opens as usual on hover and on any later focus.
 */
export const focusShownField = (control) => {
    shown = control;
    const onBlur = () => {
        // The browser window went away, not focus: it comes back to this control.
        if (control.ownerDocument.activeElement === control) return;
        control.removeEventListener('blur', onBlur);
        if (shown === control) shown = null;
    };
    control.addEventListener('blur', onBlur);
    control.focus({ preventScroll: true });
};

/** Whether a blocked submit put focus on this control. */
export const isShownField = (control) => Boolean(control) && shown === control;
