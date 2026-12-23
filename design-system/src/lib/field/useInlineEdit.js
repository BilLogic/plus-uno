import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { isComposing } from '@ui-sdk/core';

/** What a failed save says when the error carries no message of its own. */
export const SAVE_FAILED = 'Couldn’t save. Try again.';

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
 * While `onSave` runs, `saving` is true and the host shows "saving…" in
 * Trailing. If it throws or rejects, the field stays open in `invalid` with
 * the error as its caption until someone types, and what was typed is kept.
 *
 * The rules during a save are InlineEdit's (`inlineEditBehavior.js`); change both:
 *   - typing goes on, and newer text keeps the field open when the save is done
 *   - asking to save the same text again does nothing; asking to save newer
 *     text sends it once the save in hand is done
 *   - Escape and Cancel do nothing, because the save is already on its way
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
    const latest = useRef({});
    latest.current = { saved, onSave };

    // Someone typed text that is not saved yet.
    const typed = useRef(false);
    // The text being saved, and newer text someone asked to save meanwhile, each as `{ text }`.
    const sending = useRef(null);
    const waiting = useRef(null);
    // What the last save sent. The page may hand these back one behind the other.
    const sent = useRef([]);
    // The saved value this field last followed.
    const savedShown = useRef(saved);

    const drawDraft = useCallback((next) => {
        draftRef.current = next;
        setDraftState(next);
    }, []);

    const setDraft = useCallback((next) => {
        typed.current = next !== (sending.current ? sending.current.text : latest.current.saved);
        drawDraft(next);
        setError(null);
    }, [drawDraft]);

    // A new saved value from outside replaces the draft, unless that would
    // throw away what someone typed. A field that is not enabled draws no draft, so
    // it follows once it is, before anyone sees the old one.
    useLayoutEffect(() => {
        if (!enabled || sending.current) return;
        const isAnswer = sent.current.includes(saved);
        sent.current = [];
        if (draftRef.current === saved) typed.current = false;
        if (!typed.current && !isAnswer && savedShown.current !== saved) drawDraft(saved);
        savedShown.current = saved;
    }, [saved, enabled, saving, drawDraft]);

    const save = useCallback(async () => {
        let text = draftRef.current;
        if (sending.current) {
            waiting.current = text === sending.current.text ? null : { text };
            return;
        }
        // A page may take a moment to hand the new value back, so what was just saved is not sent again.
        if (!typed.current || text === latest.current.saved) {
            setError(null);
            return;
        }
        setSaving(true);
        setError(null);
        sent.current = [];
        let message;
        for (;;) {
            sent.current.push(text);
            sending.current = { text };
            waiting.current = null;
            message = null;
            try {
                await latest.current.onSave?.(text);
                if (!controlled) setSavedInternal(text);
            } catch (failure) {
                message = (failure && failure.message) || SAVE_FAILED;
            }
            if (!waiting.current) break;
            text = waiting.current.text;
        }
        sending.current = null;
        typed.current = Boolean(message) || draftRef.current !== text;
        setError(message);
        setSaving(false);
    }, [controlled]);

    const cancel = useCallback(() => {
        if (sending.current) return;
        canceling.current = true;
        typed.current = false;
        drawDraft(latest.current.saved);
        setError(null);
        if (controlRef.current) controlRef.current.blur();
        canceling.current = false;
    }, [drawDraft]);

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
