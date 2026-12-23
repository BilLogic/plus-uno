import { createInlineEdit, definePrimitive, isComposing } from '@ui-sdk/core';
import { SAVE_FAILED } from '@/lib/field';
import { isInPopupsOf } from '@/lib/overlay';

/** What the edit view's control is, to put focus in it when the view opens: a field, or a button that opens a list.
 * ui-sdk adds a hidden one of its own for a form. */
const CONTROL = ':is(input, textarea, select, [contenteditable="true"], button[aria-expanded]):not([aria-hidden="true"])';

/** ui-sdk edits one value at a time by its id; an InlineEdit holds one. */
const VALUE = 'value';

/**
 * The edit view's control, as ui-sdk's editor. Its value is the draft, which the
 * field already draws, so there is nothing to write into it. The text of a
 * combobox is left alone: selecting it reads as a search.
 */
const editorOf = (control, store) => ({
    get value() { return store.get().draft; },
    set value(_) { /* drawn by the field */ },
    parentElement: null,
    focus: () => control.focus(),
    select: () => {
        if (control.matches('input:not([role="combobox"]), textarea')) control.select();
    },
});

/** An option as state: an agent reads `null` for a value that is not there. */
const fromOptions = (options) => ({ label: options.label ?? null, value: options.value ?? null });

/**
 * The behavior of InlineEdit, on ui-sdk's `createInlineEdit`: what starts an
 * edit, what saves it, what puts the old value back, and where focus goes. A
 * person and an agent run the same edit.
 *
 * Three pieces are PLUS's, because ui-sdk's would lose something:
 * - **The draft is kept here**, not read from the input. The edit view can be
 *   any field, and a Select's input shows a label, not its value.
 * - **Saving can take time.** ui-sdk asks for a yes or no at once, so the edit
 *   answers no, stays open while `validate` and `onConfirm` run, and ends when
 *   they are done.
 * - **Tab moves to the confirm and cancel buttons.** ui-sdk saves on Tab, which
 *   would put the two buttons out of a keyboard's reach.
 */
export const inlineEdit = definePrimitive({
    name: 'inline-edit',
    // What an agent reads.
    controlled: ['label', 'value', 'draft', 'editing', 'saving', 'error'],
    state: (options) => ({
        ...fromOptions(options),
        draft: options.startOpen ? options.value ?? null : null,
        editing: Boolean(options.startOpen),
        saving: false,
        error: null,
    }),
    sync: fromOptions,
    api: (context) => {
        const { store, options } = context;
        // The save in hand went through, so ui-sdk may end the edit.
        let saved = false;
        // The edit ended from inside the editor, so the read view takes focus.
        let returnsFocus = false;
        // Stops listening for focus leaving a popup that the edit view opened.
        let stopWatching;
        context.onDestroy(() => stopWatching?.());

        const inline = createInlineEdit(
            {
                ...context,
                // ui-sdk keeps the id being edited; the state keeps a plain yes or no, and the draft goes with it.
                store: {
                    ...store,
                    get: () => ({ editing: store.get().editing ? VALUE : null }),
                    set: ({ editing }) => store.set({
                        editing: Boolean(editing),
                        draft: editing ? store.get().value : null,
                        error: null,
                    }),
                },
            },
            {
                key: 'editing',
                value: () => store.get().value,
                commit: (_, draft, { reason }) => {
                    if (!saved) save(draft, reason);
                    return saved;
                },
            },
        );

        const save = async (draft, reason) => {
            if (store.get().saving) return;
            store.set({ saving: true });
            let error = null;
            try {
                error = (await options().validate?.(draft)) || null;
                if (!error) await options().onConfirm?.(draft);
            } catch (failure) {
                error = failure?.message || SAVE_FAILED;
            }
            store.set({ saving: false, error });
            if (error) return;
            saved = true;
            end(reason);
            saved = false;
        };

        const end = (reason, event) => {
            returnsFocus = reason !== 'focus-out';
            inline.end(reason, event);
        };

        const start = (run) => {
            if (!store.get().editing && run()) options().onEdit?.();
        };
        const edit = () => start(() => inline.start(VALUE));

        /** What the edit view's field holds now. */
        const write = (next) => {
            if (store.get().editing) store.set({ draft: next, error: null });
        };

        return {
            edit,
            write,
            change: (next) => {
                edit();
                write(next);
            },
            confirm: () => end('imperative'),
            cancel: () => {
                if (!store.get().editing || store.get().saving) return;
                returnsFocus = true;
                inline.cancel();
                options().onCancel?.();
            },

            // A typed letter does not open the edit: it would replace the text, and leaving saves.
            readKeydown: (event) => {
                if (event.key === 'Enter' || event.key === 'F2') start(() => inline.keydown(event, VALUE));
            },

            editKeydown: (event) => {
                const { key, target } = event;
                if (!store.get().editing || event.defaultPrevented || isComposing(event)) return;
                if (key !== 'Enter' && key !== 'Escape') return;
                if (key === 'Enter') {
                    if (target.closest('button, a')) return;
                    // A text area keeps Enter for a new line; the modifier confirms.
                    if (target.tagName === 'TEXTAREA' && !(event.metaKey || event.ctrlKey)) return;
                }
                if (store.get().saving) {
                    event.preventDefault();
                    return;
                }
                returnsFocus = true;
                inline.inputKeydown(event);
                if (key === 'Escape') options().onCancel?.();
            },

            // Moving between the field, its buttons and a popup it opened is not leaving it.
            leave: (event, root) => {
                const isInside = (node) => root.contains(node) || isInPopupsOf(root, node);
                if (options().keepOpenOnBlur || root.contains(event.relatedTarget)) return;
                if (!isInPopupsOf(root, event.relatedTarget)) {
                    end('focus-out', event);
                    return;
                }
                // The popup is not in `root`, so leaving from there is heard on the page.
                stopWatching?.();
                const watch = ({ target }) => {
                    if (isInside(target)) return;
                    stopWatching();
                    if (store.get().editing) end('focus-out', event);
                };
                document.addEventListener('focusin', watch);
                stopWatching = () => document.removeEventListener('focusin', watch);
            },

            /** Hands ui-sdk the edit view's control, which it focuses. Returns its cleanup. */
            bindControl: () => {
                const control = context.element('root')?.querySelector(CONTROL);
                return control ? inline.bindInput(editorOf(control, store)) : undefined;
            },

            // ui-sdk returns focus to the element the edit began on, but the read view is a
            // new one by then. Focus that went elsewhere during a slow save stays there.
            takeFocus: (read) => {
                if (!returnsFocus) return;
                returnsFocus = false;
                const { activeElement, body } = read.ownerDocument;
                if (!activeElement || activeElement === body) read.focus();
            },
        };
    },
    slots: (slot) => ({
        root: slot({
            state: ({ draft, editing, saving, error }) => ({ draft, editing, saving, error }),
            on: {
                keydown: (event, { api }) => api.editKeydown(event),
                focusout: (event, { api, el }) => api.leave(event, el),
            },
        }),
        // The words an agent finds it by.
        label: slot({}),
        read: slot({
            attrs: () => ({ type: 'button' }),
            bind: (el, { api }) => api.takeFocus(el),
            on: {
                click: (event, { api }) => api.edit(),
                keydown: (event, { api }) => api.readKeydown(event),
            },
        }),
    }),
    agent: { actions: ['edit', 'change', 'confirm', 'cancel'] },
});
