/** What a person can focus: the elements a browser gives focus to. */
export const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** Whether an element is on the page to be seen and used: not hidden, and not in a part the page has switched off. */
export const isShown = (el) => !el.closest('[inert]') && (el.checkVisibility?.({ visibilityProperty: true }) ?? true);

/** Whether an element would take focus now. */
export const canFocus = (el) => el.matches(FOCUSABLE) && !el.matches(':disabled') && isShown(el);
