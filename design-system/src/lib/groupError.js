/** A message a control reads as it takes focus: a group's error, one field's own, or one a page draws itself, marked `data-group-message`. */
export const ERROR = '.plus-fieldset-error, .plus-field-caption__message--invalid, [data-group-message]';

const ATTRIBUTE = 'aria-describedby';
const idsOf = (el) => (el.getAttribute(ATTRIBUTE) ?? '').split(/\s+/).filter(Boolean);
/** Writes only a change, so watching the attribute cannot go round in a circle. */
const setIds = (el, ids) => {
    if (ids.join(' ') === idsOf(el).join(' ')) return;
    if (ids.length) el.setAttribute(ATTRIBUTE, ids.join(' '));
    else el.removeAttribute(ATTRIBUTE);
};
const without = (ids, id) => ids.filter((each) => each !== id);

/** Hands back the message a control is reading now. One control has focus, so one at most reads. */
let handBack = () => {};

/**
 * Lets the control that has focus read its group's error. Many screen readers
 * read a control's own description and skip its group's, so while the control
 * has focus the message describes it and not the group, and it is read once.
 * When focus leaves, it describes the group again.
 *
 * React writes both attributes too, so they are watched and put right after
 * any change: whatever else describes the control or the group stays, a
 * message that clears leaves neither pointing at it, and a control that is
 * replaced gives the message back to the group.
 *
 * @param {HTMLElement} form the form the control is in
 * @param {HTMLElement} control the control, before it is focused
 * @returns {() => void} hands the message back and stops
 */
export const readGroupError = (form, control) => {
    // Focus may be moving between two controls of one group: the message goes back first, to be found there.
    handBack();
    const find = (id) => form.querySelector(`#${CSS.escape(id)}`);
    const errorOf = (el) => idsOf(el).find((id) => find(id)?.matches(ERROR));
    // A control with an error of its own already reads one.
    if (errorOf(control)) return () => {};
    let group = control.parentElement;
    while (group && form.contains(group) && !errorOf(group)) group = group.parentElement;
    if (!group || !form.contains(group)) return () => {};

    const id = errorOf(group);
    let isReading = true;
    const watcher = new MutationObserver(() => sync());
    const sync = () => {
        if (isReading && !control.isConnected) { stop(); return; }
        const hasMessage = Boolean(find(id));
        const own = without(idsOf(control), id);
        const groups = without(idsOf(group), id);
        setIds(control, isReading && hasMessage ? [...own, id] : own);
        setIds(group, !isReading && hasMessage ? [...groups, id] : groups);
    };
    const stop = () => {
        if (!isReading) return;
        isReading = false;
        watcher.disconnect();
        control.removeEventListener('blur', leave);
        sync();
    };
    function leave() {
        // The browser window went away, not focus: it comes back to this control.
        if (control.ownerDocument.activeElement !== control) stop();
    }

    sync();
    control.addEventListener('blur', leave);
    // The whole form: a radio group's message is drawn beside the group, not in it.
    watcher.observe(form, { attributes: true, attributeFilter: [ATTRIBUTE], childList: true, subtree: true });
    handBack = stop;
    return stop;
};
