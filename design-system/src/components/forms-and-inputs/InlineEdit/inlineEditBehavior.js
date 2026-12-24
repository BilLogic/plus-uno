import { createInlineEdit, definePrimitive, isComposing } from '@ui-sdk/core';
import { createSaveQueue } from '@/lib/field';
import { hasPopupOpenInside, isInPopupsOf } from '@/lib/overlay';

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
const fromOptions = (options) => ({ label: options.label ?? null, value: options.value ?? null, disabled: Boolean(options.disabled) });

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
 *   the queue is done. Meanwhile typing goes on, and newer text keeps the edit
 *   open. Saves go out one at a time, in order, keeping the `validate` and
 *   `onConfirm` captured when each was confirmed (`createSaveQueue`, which the
 *   subtle fields share). Waiting saves still go out after unmount, and a
 *   failed save is reported even when a newer one is waiting. Escape and Cancel
 *   do nothing while saving. A host switching records must remount with a
 *   React `key` per record.
 * - **Tab moves to the confirm and cancel buttons.** ui-sdk saves on Tab, which
 *   would put the two buttons out of a keyboard's reach.
 */
export const inlineEdit = definePrimitive({
    name: 'inline-edit',
    // What an agent reads.
    controlled: ['label', 'value', 'draft', 'editing', 'saving', 'error', 'disabled'],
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
        // The last confirmed draft on this edit, cleared on failure, external value change, cancel, or edit start.
        let confirmed = null;
        // Values sent during the active save, so an earlier echo doesn't reset `confirmed`.
        let sent = [];
        let lastValue = store.get().value;
        let destroyed = false;

        context.onDestroy(() => {
            destroyed = true;
        });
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
                    if (saved) return true;
                    if (confirmed && Object.is(draft, confirmed.value)) return true;
                    save(draft, reason);
                    return saved;
                },
            },
        );

        const queue = createSaveQueue({
            onError: ({ error }) => {
                if (!destroyed) store.set({ error });
                console.error(error);
            },
            done: ({ value, reason, error }) => {
                if (error) confirmed = null;
                if (destroyed) {
                    if (error) console.error(error);
                    return;
                }
                store.set({ saving: false, error });
                if (error || !Object.is(store.get().draft, value)) return;
                saved = true;
                end(reason);
                saved = false;
            },
        });

        store.subscribe(() => {
            const currentValue = store.get().value;
            if (Object.is(currentValue, lastValue)) return;
            const isAnswer = sent.includes(currentValue);
            lastValue = currentValue;
            if (!queue.sending) sent = [];
            if (!isAnswer) {
                confirmed = null;
                sent = [];
            }
        });

        const save = (draft, reason) => {
            if (store.get().disabled) return;
            if (confirmed && Object.is(draft, confirmed.value)) return;
            confirmed = { value: draft };
            sent.push(draft);
            store.set({ saving: true, error: null });
            const { validate, onConfirm } = options();
            queue.save(draft, {
                reason,
                send: async () => {
                    const refusal = await validate?.(draft);
                    if (!refusal) await onConfirm?.(draft);
                    return refusal;
                },
            });
        };

        const end = (reason, event) => {
            const { saving, draft, disabled } = store.get();
            if (!saved && disabled) return;
            if (saving) {
                save(draft, reason);
                return;
            }
            returnsFocus = reason !== 'focus-out';
            inline.end(reason, event);
        };

        const start = (run) => {
            if (!store.get().editing && !store.get().disabled && run()) {
                confirmed = null;
                sent = [];
                options().onEdit?.();
            }
        };
        const edit = () => start(() => inline.start(VALUE));

        /** What the edit view's field holds now. */
        const write = (next) => {
            if (!store.get().editing) return;
            store.set({ draft: next, error: null });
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
                if (!store.get().editing || store.get().saving || store.get().disabled) return;
                confirmed = null;
                sent = [];
                returnsFocus = true;
                inline.cancel();
                options().onCancel?.();
            },

            // A typed letter does not open the edit: it would replace the text, and leaving saves.
            readKeydown: (event) => {
                if (event.key === 'Enter' || event.key === 'F2') start(() => inline.keydown(event, VALUE));
            },

            editKeydown: (event, root) => {
                const { key, target } = event;
                if (!store.get().editing || store.get().disabled || event.defaultPrevented || isComposing(event)) return;
                if (key !== 'Enter' && key !== 'Escape') return;
                if (key === 'Enter') {
                    if (target.closest('button, a')) return;
                    // A text area keeps Enter for a new line; the modifier confirms.
                    if (target.tagName === 'TEXTAREA' && !(event.metaKey || event.ctrlKey)) return;
                // One Escape closes one thing: a list open in here goes first.
                } else if (hasPopupOpenInside(root)) return;
                if (store.get().saving) {
                    event.preventDefault();
                    if (key === 'Enter') end('enter-key', event);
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
                keydown: (event, { api, el }) => api.editKeydown(event, el),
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
