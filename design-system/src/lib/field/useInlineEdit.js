import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isComposing } from '@ui-sdk/core';
import { createSaveQueue } from './saveQueue';

/**
 * Editing in place, for a subtle field.
 *
 * Two models, chosen by `multiline`:
 *   - single-line (Text field): saves when the field loses focus or on
 *     Enter, and Esc cancels — Notion's model, with no buttons.
 *   - multi-line (Textarea): Save and Cancel buttons, and the field stays open
 *     when it loses focus — Atlassian's InlineEdit, because a click elsewhere
 *     mid-paragraph should not publish half a thought. Esc cancels there too.
 *
 * Saves from one field instance go out one at a time, in order (`createSaveQueue`,
 * which InlineEdit shares), keeping the `onSave` handler captured when each
 * was confirmed. While saving, `saving` is true and the host shows "saving…"
 * in Trailing. If a save fails, the error is reported even when a newer save is
 * waiting; if the final save throws or rejects, the field stays open in
 * `invalid` with the error as its caption until someone types, and what was
 * typed is kept.
 *
 * During a save, typing goes on, and newer text keeps the field open when the
 * save is done. Escape and Cancel do nothing while saving. A host that shows a
 * different record in the field must remount it with a React `key` per record.
 *
 * `enabled` false makes this a pass-through, so a host can call it
 * unconditionally and only a subtle field edits in place.
 *
 * @param {object} options
 * @param {boolean} options.enabled
 * @param {boolean} [options.multiline]
 * @param {string|number} [options.value] the saved value, when the caller holds it
 * @param {string|number} [options.defaultValue] the starting value otherwise
 * @param {(value: string) => (void|Promise<void>)} [options.onSave]
 */
export default function useInlineEdit({ enabled, multiline = false, value, defaultValue, onSave }) {
    const controlled = value !== undefined;
    const [savedInternal, setSavedInternal] = useState(defaultValue ?? '');
    const saved = String((controlled ? value : savedInternal) ?? '');

    const [draft, setDraftState] = useState(saved);
    const draftRef = useRef(saved);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [focused, setFocused] = useState(false);
    const canceling = useRef(false);
    const controlRef = useRef(null);
    const mounted = useRef(true);
    const latest = useRef({});
    latest.current = { saved, controlled, onSave };

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    // Someone typed text that has not been confirmed yet (or failed to save).
    const typed = useRef(false);
    // The last text confirmed on this field while saving, waiting, or before `value` catches up.
    const confirmed = useRef(null);
    // What saves on this field sent. The page may hand these back one behind the other.
    const sent = useRef([]);
    // The saved value this field last followed.
    const savedShown = useRef(saved);

    const drawDraft = useCallback((next) => {
        draftRef.current = next;
        setDraftState(next);
    }, []);

    const [queue] = useState(() => createSaveQueue({
        onError: ({ error: message }) => {
            if (mounted.current) setError(message);
            console.error(message);
        },
        done: ({ value: text, error: message }) => {
            if (!mounted.current) {
                if (message) console.error(message);
                return;
            }
            if (message) {
                typed.current = true;
                confirmed.current = null;
            } else {
                typed.current = draftRef.current !== text;
            }
            setError(message);
            setSaving(false);
        },
    }));

    const setDraft = useCallback((next) => {
        const base = confirmed.current !== null ? confirmed.current.value : latest.current.saved;
        typed.current = next !== base;
        drawDraft(next);
        setError(null);
    }, [drawDraft]);

    // A new saved value from outside replaces the draft, unless that would
    // throw away what someone typed. A field that is not enabled draws no draft, so
    // it follows once it is, before anyone sees the old one.
    useLayoutEffect(() => {
        if (!enabled) return;
        const isAnswer = sent.current.includes(saved);
        if (!queue.sending) sent.current = [];
        if (!isAnswer && savedShown.current !== saved) {
            confirmed.current = null;
            sent.current = [];
            if (!typed.current) drawDraft(saved);
        }
        const base = confirmed.current !== null ? confirmed.current.value : saved;
        if (draftRef.current === base) typed.current = false;
        savedShown.current = saved;
    }, [saved, enabled, saving, drawDraft, queue]);

    const save = useCallback(() => {
        const text = draftRef.current;
        if (!typed.current) return;
        if (confirmed.current !== null && Object.is(text, confirmed.current.value)) return;
        const { controlled: isHeld, onSave: saveHere } = latest.current;
        typed.current = false;
        confirmed.current = { value: text };
        sent.current.push(text);
        setError(null);
        setSaving(true);
        queue.save(text, {
            send: async () => {
                await saveHere?.(text);
                if (!isHeld && mounted.current) setSavedInternal(text);
            },
        });
    }, [queue]);

    const cancel = useCallback(() => {
        if (queue.sending) return;
        canceling.current = true;
        typed.current = false;
        confirmed.current = null;
        drawDraft(latest.current.saved);
        setError(null);
        if (controlRef.current) controlRef.current.blur();
        canceling.current = false;
    }, [drawDraft, queue]);

    if (!enabled) {
        return { enabled: false };
    }

    const onKeyDown = (event) => {
        // Until an input method finishes a word, Enter and Escape are its keys.
        if (isComposing(event)) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            cancel();
            return;
        }
        if (event.key !== 'Enter') return;
        if (multiline && !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        if (multiline) {
            save();
        } else {
            // Leaving the field is what saves it, so Enter and a click away
            // take the same path and cannot save twice.
            event.currentTarget.blur();
        }
    };

    const onFocus = () => setFocused(true);

    const onBlur = () => {
        setFocused(false);
        if (multiline || canceling.current) return;
        save();
    };

    return {
        enabled: true,
        draft,
        setDraft,
        saving,
        error,
        /** The editor is open: being typed in, holding unsaved text, saving or failed. */
        editing: focused || (typed.current && draft !== saved) || saving || Boolean(error),
        save,
        cancel,
        controlRef,
        handlers: { onKeyDown, onFocus, onBlur },
    };
}
