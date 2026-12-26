import { useMemo, useRef, useState } from 'react';

import useSaves from '../shared/useSaves.js';

import { SUBMITTED_REFLECTION_ANSWERS } from './reflection/ReflectionFlow.fixtures.js';
import { SUBMITTED } from './reflection/steps.js';

/** The form each action opens: starting a reflection, finishing its upload and reading it are one form, with one draft. */
const FORM_OF = { write: 'reflection', upload: 'reflection', view: 'reflection', 'explain-absence': 'absence' };

/** A submitted reflection opens read-only on Students. */
const READ_ONLY = { readOnly: true, initialScreen: 'students' };

/** What a failed send's Flag is called, by form. */
export const SUBMIT_FAILED_TITLES = {
    reflection: 'Your reflection didn’t submit',
    report: 'Your report didn’t submit',
    absence: 'Your explanation didn’t submit',
};

const isThenable = (value) => typeof value?.then === 'function';

/**
 * What a tutor wrote in the forms about a session (a reflection, a report, an
 * absence explained), kept in memory by form and session. A page that opens
 * these forms calls this above them: leaving a form keeps its answers and the
 * step it was on, and opening it again brings them back.
 *
 * A draft goes once it is sent. What was sent stays, for the submitted
 * reflection a row opens to read. `reset` empties both, as Log out does and
 * as a reload does.
 *
 * `onSend(form, sessionId, answers)` sends one to the server. When it returns a
 * promise, the draft is kept until that lands, the form opened again says the
 * send is on its way or failed, and `failures` lists each failed send whose form
 * is closed, for `SubmitFailedFlags`.
 *
 * @param {{ onSend?: (form: 'reflection' | 'report' | 'absence', sessionId: string, answers: object) => unknown }} [options]
 * @returns {{
 *   failures: { id: string, title: string, retry: () => void, dismiss: () => void }[],
 *   propsOf: (action: 'write' | 'upload' | 'view' | 'report' | 'explain-absence', sessionId: string, onSubmit?: (answers: object) => void) => object,
 *   listed: (rows: object[]) => object[],
 *   didNotHappen: (sessionId: string) => boolean,
 *   reset: () => void,
 * }} `listed` marks the list's rows whose report was sent this visit; `propsOf` gives the props that tie the form an action opens to what is kept of it; `onSubmit` also hears what was sent
 */
const useSessionForms = ({ onSend } = {}) => {
    const saves = useSaves();
    // The key of the form on screen: its own message tells its failure, so no Flag does.
    const [shown, setShown] = useState(null);
    const [drafts, setDrafts] = useState({});
    const [sent, setSent] = useState({});
    // Which visit this is, so a send that lands after Log out brings nothing back.
    const visit = useRef(0);

    return useMemo(() => ({
        failures: Object.entries(saves.entries)
            .filter(([key, entry]) => entry.status === 'failed' && !entry.dismissed && key !== shown)
            .map(([key, entry]) => ({
                id: `submit-${key}`,
                title: SUBMIT_FAILED_TITLES[entry.form],
                retry: () => saves.retry(key),
                dismiss: () => saves.dismiss(key),
            })),
        propsOf: (action, sessionId, onSubmit, drawnReport) => {
            const key = `${FORM_OF[action]}/${sessionId}`;
            const draft = drafts[key];
            // A row drawn as already reported holds its report itself, until this visit sends a changed one.
            const drawn = drawnReport ? { 'session-information': { didNotHappen: true, report: drawnReport } } : SUBMITTED_REFLECTION_ANSWERS;
            // An explanation already sent reads back as text; one not sent yet is a blank form.
            const explained = action === 'explain-absence' ? (sent[key] ?? drawnReport) : null;
            let submitted = {};
            if (action === 'view') submitted = { ...READ_ONLY, initialAnswers: sent[key] ?? drawn };
            else if (explained) submitted = { readOnly: true, initialAnswers: explained };
            return {
                ...submitted,
                // Unsent edits of a submitted reflection open as they were left: being edited.
                ...(draft ? { initialScreen: draft.screen, initialAnswers: draft.answers, initialEditing: action === 'view' || Boolean(explained) || undefined } : {}),
                submitStatus: saves.entries[key]?.status ?? null,
                onShownChange: (isShown) => setShown((now) => {
                    if (isShown) return key;
                    return now === key ? null : now;
                }),
                onDraftChange: (next) => {
                    // Changed answers are sent by pressing again: the Flag's Try again would send the old ones.
                    if (saves.entries[key]?.status === 'failed' && JSON.stringify(next.answers) !== JSON.stringify(draft?.answers)) saves.dismiss(key);
                    // The confirmation is not a place to come back to: by then the draft is sent.
                    if (next.screen !== SUBMITTED) setDrafts((all) => ({ ...all, [key]: next }));
                },
                onSubmit: (answers) => {
                    const started = visit.current;
                    const landed = () => {
                        if (visit.current !== started) return;
                        setDrafts(({ [key]: _sent, ...rest }) => rest);
                        setSent((all) => ({ ...all, [key]: answers }));
                        onSubmit?.(answers);
                    };
                    const send = () => onSend?.(FORM_OF[action], sessionId, answers);
                    let first;
                    try {
                        first = send();
                    } catch (error) {
                        // A send that throws at once failed like any other.
                        first = Promise.reject(error);
                        first.catch(() => {});
                    }
                    if (!isThenable(first)) {
                        landed();
                        return undefined;
                    }
                    // Try again sends once more; the first press has already sent.
                    return saves.save(key, () => {
                        const result = first ?? send();
                        first = null;
                        return Promise.resolve(result).then(landed);
                    }, { form: answers?.['session-information']?.didNotHappen ? 'report' : FORM_OF[action] });
                },
            };
        },
        listed: (rows) => rows.map((row) => {
            const explanation = sent[`absence/${row.session?.id ?? row.id}`];
            if (explanation) return { ...row, owed: null, due: null, missed: row.missed ?? 'pending', explanation };
            const report = sent[`reflection/${row.session?.id ?? row.id}`]?.['session-information']?.report;
            return report ? { ...row, owed: null, due: null, didNotHappen: true, report } : row;
        }),
        missed: (sessionId) => (sent[`absence/${sessionId}`] ? 'pending' : null),
        didNotHappen: (sessionId) => Boolean(sent[`reflection/${sessionId}`]?.['session-information']?.didNotHappen),
        reset: () => {
            visit.current += 1;
            saves.reset();
            setDrafts({});
            setSent({});
        },
    }), [drafts, onSend, saves, sent, shown]);
};

export default useSessionForms;
