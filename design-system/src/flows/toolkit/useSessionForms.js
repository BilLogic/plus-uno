import { useMemo, useState } from 'react';

import { SUBMITTED_REFLECTION_ANSWERS } from './reflection/ReflectionFlow.fixtures.js';
import { SUBMITTED } from './reflection/steps.js';

/** The form each action opens: starting a reflection, finishing its upload and reading it are one form, with one draft. */
const FORM_OF = { write: 'reflection', upload: 'reflection', view: 'reflection', report: 'report', 'explain-absence': 'absence' };

/** A submitted reflection opens read-only on Students. */
const READ_ONLY = { readOnly: true, initialScreen: 'students' };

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
 * @returns {{
 *   propsOf: (action: 'write' | 'upload' | 'view' | 'report' | 'explain-absence', sessionId: string, onSubmit?: (answers: object) => void) => object,
 *   reset: () => void,
 * }} `propsOf` gives the props that tie the form an action opens to what is kept of it; `onSubmit` also hears what was sent
 */
const useSessionForms = () => {
    const [drafts, setDrafts] = useState({});
    const [sent, setSent] = useState({});

    return useMemo(() => ({
        propsOf: (action, sessionId, onSubmit) => {
            const key = `${FORM_OF[action]}/${sessionId}`;
            const draft = drafts[key];
            const submitted = action === 'view' ? { ...READ_ONLY, initialAnswers: sent[key] ?? SUBMITTED_REFLECTION_ANSWERS } : {};
            return {
                ...submitted,
                // Unsent edits of a submitted reflection open as they were left: being edited.
                ...(draft ? { initialScreen: draft.screen, initialAnswers: draft.answers, initialEditing: action === 'view' || undefined } : {}),
                onDraftChange: (next) => {
                    // The confirmation is not a place to come back to: by then the draft is sent.
                    if (next.screen !== SUBMITTED) setDrafts((all) => ({ ...all, [key]: next }));
                },
                onSubmit: (answers) => {
                    setDrafts(({ [key]: _sent, ...rest }) => rest);
                    setSent((all) => ({ ...all, [key]: answers }));
                    onSubmit?.(answers);
                },
            };
        },
        reset: () => {
            setDrafts({});
            setSent({});
        },
    }), [drafts, sent]);
};

export default useSessionForms;
