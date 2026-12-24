import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { borrowFocus } from './focusable';

const CONTROL = 'a[href], button, input, select, textarea, [tabindex]';

/** Whether a Fieldset, or a disabled field, around this is disabled. It reaches what opens in a popup or a Modal, which the page's own nesting does not. */
const FieldsetDisabledContext = createContext(false);
export const FieldsetDisabledProvider = FieldsetDisabledContext.Provider;
/** What the group around says, before a field adds its own `disabled`. */
export const useGroupDisabled = () => useContext(FieldsetDisabledContext);

const isFieldsetOff = (fieldset, el) => fieldset.disabled && !fieldset.querySelector(':scope > legend')?.contains(el);

/** Calls `onChange` with whether a `<fieldset>` around `el` is disabled, now and on every change. As in HTML, its `<legend>` stays on. */
const watchFieldsets = (el, onChange) => {
    const fieldsets = [];
    for (let node = el.parentElement?.closest('fieldset'); node; node = node.parentElement?.closest('fieldset')) {
        if (!node.classList.contains('plus-fieldset')) fieldsets.push(node);
    }
    const check = () => onChange(fieldsets.some((fieldset) => isFieldsetOff(fieldset, el)));
    check();
    if (!fieldsets.length) return () => {};
    const observer = new MutationObserver(check);
    for (const fieldset of fieldsets) observer.observe(fieldset, { attributeFilter: ['disabled'] });
    return () => observer.disconnect();
};

/**
 * The one answer to "is this disabled?": its own prop, or the group around it.
 * The group is a `Fieldset`, a plain `<fieldset>`, or a field that is itself disabled.
 * Every field, menu and agent layer asks here and nowhere else.
 *
 * @param {boolean} [own] the component's own `disabled`
 * @returns {[boolean, (el: Element | null) => (() => void) | void]} the answer, and a ref for the component's
 *   outermost element, which finds a plain `<fieldset>`. A `Fieldset` is found without it.
 */
export function useDisabled(own = false) {
    const inFieldset = useContext(FieldsetDisabledContext);
    const [inPlainFieldset, setInPlainFieldset] = useState(false);
    const stop = useRef(null);
    const ref = useCallback((el) => {
        stop.current?.();
        stop.current = el ? watchFieldsets(el, setInPlainFieldset) : null;
    }, []);
    return [Boolean(own || inFieldset || inPlainFieldset), ref];
}

/**
 * A change callback for a ui-sdk part that has no `disabled` of its own. In a disabled group it
 * cancels the change, a person's or an agent's, and ui-sdk tells the agent it was refused.
 */
export const unlessDisabled = (disabled, onChange) => (next, details) => {
    if (disabled) details.cancel();
    else onChange?.(next, details);
};

/** Whether a trigger element refuses a press by its own props: disabled, marked so, or a component that is saving. */
const isTriggerOff = ({ type, props }) => Boolean(props.disabled) || String(props['aria-disabled']) === 'true'
    || (typeof type !== 'string' && Boolean(props.isLoading));

/**
 * The same answer for what a trigger opens: the trigger's own props, or the group around it.
 *
 * @param {React.ReactElement} [trigger] none for a surface that no control opens, which is never disabled
 * @param {(node: Element | null) => void} setNode takes the trigger's element
 * @returns {[boolean, (node: Element | null) => void]} whether it can't open, and the trigger's ref
 */
export function useTriggerDisabled(trigger, setNode) {
    const [isDisabled, groupRef] = useDisabled(trigger && isTriggerOff(trigger));
    const ref = useCallback((node) => {
        setNode(node);
        groupRef(node);
    }, [setNode, groupRef]);
    return [Boolean(trigger) && isDisabled, ref];
}

/**
 * Puts focus somewhere safe when the control that held it is disabled: the control itself if it
 * still takes focus, else the box around it. Tab goes on from there, and Enter presses nothing.
 */
const keepPlace = (control) => {
    const isControl = control.matches(CONTROL);
    const box = control.closest('.plus-field-stack, .plus-file-item') ?? (isControl ? control.parentElement : control);
    for (let el = isControl && !control.matches(':disabled') ? control : box; el && el !== document.body; el = el.parentElement) {
        borrowFocus(el).focus({ preventScroll: true });
        if (document.activeElement === el) return;
        el.removeAttribute('tabindex');
        el.removeAttribute('data-borrowed-focus');
    }
};

/**
 * Closes what a control has open when the control is disabled, and leaves it closed when it is
 * enabled again. Focus that was on the control or in what it opened stays beside it (`keepPlace`),
 * never on the page and never on another control. `useLayer` calls it for every popup and menu.
 *
 * @param {{ disabled: boolean, open: boolean, onClose: () => void, control: () => Element | null | undefined, holdsFocus?: (focused: Element) => boolean }} options
 *   `control` is what opened it, `holdsFocus` whether an element is in what it opened
 * @returns {boolean} whether to show it
 */
export function useOpenUnlessDisabled({ disabled, open, onClose, control, holdsFocus }) {
    const [isOff, setIsOff] = useState(disabled);
    // Read while rendering: the browser drops focus from a row or an input as soon as it is disabled.
    const hadFocus = useRef(null);
    if (!disabled || !open) hadFocus.current = null;
    else if (!isOff) hadFocus.current ??= document.activeElement;
    useLayoutEffect(() => {
        if (disabled && open) {
            const owner = control();
            const focused = hadFocus.current;
            if (owner && (owner.contains(focused) || holdsFocus?.(focused))) keepPlace(owner);
            onClose();
        }
        setIsOff(disabled);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [disabled, open]);
    return open && !isOff;
}
