import { definePrimitive, createRovingFocus } from '@ui-sdk/core';

const CONTROL = 'a[href], button, input, select, textarea';
const TEXT_ENTRY = 'textarea, input:not([type="checkbox"], [type="radio"], [type="button"])';

/**
 * The behavior of a standalone `MenuGroup`: one tab stop among its rows, and
 * Up, Down, Home and End inside it. Up and Down wrap, and a disabled row is
 * skipped. Inside a DropdownMenu ui-sdk's menu does this instead.
 *
 * A row's focus goes to the row, or to the control inside it when a
 * `CustomItem` wraps one, so a checkbox row still reads as a checkbox.
 */
export const menuGroup = definePrimitive({
    name: 'menu-group',
    state: () => ({ focused: null }),
    api: (context) => {
        const targets = new WeakMap();
        const roving = createRovingFocus(context, {
            slot: 'item',
            key: 'focused',
            loop: () => true,
            focusable: (item) => !item.props.disabled,
        });

        return {
            roving,

            bindRow(el, part) {
                const target = (part.props.custom && !el.matches(CONTROL) && el.querySelector(CONTROL)) || el;
                targets.set(el, target);
                const unbind = roving.bind(target, part);
                if (!part.props.custom) return unbind;

                // The control is the caller's, so its tab stop is written here rather than rendered.
                const given = target.getAttribute('tabindex');
                const write = () => target.setAttribute('tabindex', roving.tabIndex(part.store.get(), part));
                write();
                const unsubscribe = part.store.subscribe(write);
                return () => {
                    unsubscribe();
                    unbind();
                    if (given === null) target.removeAttribute('tabindex');
                    else target.setAttribute('tabindex', given);
                };
            },

            rowKeydown(event, el) {
                const inText = event.target.matches?.(TEXT_ENTRY);
                if (inText && (event.key === 'Home' || event.key === 'End')) return;
                roving.keydown(event, targets.get(el) ?? el);
            },
        };
    },
    slots: (slot) => ({
        root: slot({}),
        item: slot({
            props: { value: { kind: 'key', required: true }, disabled: 'boolean', custom: 'boolean' },
            attrs: (state, part) => (part.props.custom ? {} : { tabindex: part.api.roving.tabIndex(state, part) }),
            bind: (el, part) => part.api.bindRow(el, part),
            on: { keydown: (event, { el, api }) => api.rowKeydown(event, el) },
        }),
    }),
    agent: { actions: [] },
});
