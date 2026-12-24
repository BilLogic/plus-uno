import { useRef } from 'react';

/** What takes a press for itself. A `label` passes its press to the field it names. A dialog takes every press on it. */
const CONTROL = [
    'a[href]', 'button', 'input', 'select', 'textarea', 'label', 'summary', 'audio[controls]', 'video[controls]',
    '[contenteditable]:not([contenteditable="false"])',
    ...['button', 'link', 'checkbox', 'radio', 'switch', 'slider', 'combobox', 'textbox', 'tab', 'option', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'dialog', 'alertdialog']
        .map((role) => `[role="${role}"]`),
    // A Card that can be pressed: only that one has an agent layer.
    '[data-slot="card"]',
// Clipped text is a button for the keyboard only (`Tooltip toggleable="in-place"`): a pointer press on it belongs to what is around it.
].map((selector) => `${selector}:not([data-toggletip="in-place"])`).join(', ');

/**
 * What a control's track, padding and blank parts belong to: a component's root,
 * which carries ui-sdk's `data-slot` from its own part or from `useAgentLayer`
 * (one drawn around those, such as a Switch with its label, sets it itself), or
 * a named group of controls. An `AgentLabel` only marks words.
 */
const COMPONENT = '[data-slot]:not([data-slot$="-label"]), [role="group"], fieldset';

/** A control that is off lets the press through to whatever is behind it. */
const OFF = ':disabled, [aria-disabled="true"]';

const isOver = (el, { clientX, clientY }) => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return clientX >= left && clientX < right && clientY >= top && clientY < bottom;
};

const isOwn = ({ target, currentTarget: surface }) => {
    if (!surface.contains(target)) return false;
    for (let el = target; el !== surface; el = el.parentElement) {
        if (el.matches(CONTROL) || (el.matches(COMPONENT) && el.querySelector(CONTROL))) return false;
    }
    return true;
};

/**
 * The handlers of a surface that acts on a press and also holds other things,
 * such as a Card: `onPress` runs only when the press belongs to the surface.
 *
 * It does not when the press was
 * - on a control inside the surface, one that is off included, or on any part
 *   of the component around it, such as a slider's track or a field's box;
 * - begun on one of those and let go outside it, as when text in a field is
 *   selected past its edge;
 * - on another surface inside this one that takes presses of its own;
 * - in a layer opened from the surface. React sends a menu's, Popup's or Modal's
 *   events up through the component that opened it, though the layer sits outside
 *   the surface on the page.
 *
 * Display-only components, such as an Avatar or a ProgressBar, hold no control,
 * so a press on one is the surface's.
 *
 * @param {((event: React.MouseEvent) => void) | undefined} onPress
 * @param {(event: React.PointerEvent) => void} [onPointerDownCapture] the surface's own, if it has one
 * @returns {{ onClick?: Function, onPointerDownCapture?: Function }} nothing to spread without an `onPress`
 */
export const useOwnPress = (onPress, onPointerDownCapture) => {
    const began = useRef(true);
    if (!onPress) return {};
    return {
        onPointerDownCapture: (event) => {
            began.current = isOwn(event);
            onPointerDownCapture?.(event);
        },
        onClick: (event) => {
            // A click from a key or from code has no pointer behind it, and a control that is off takes neither.
            const byPointer = event.detail > 0;
            if (!isOwn(event) || (byPointer && !began.current)) return;
            if (byPointer && [...event.currentTarget.querySelectorAll(OFF)].some((el) => isOver(el, event))) return;
            onPress(event);
        },
    };
};
