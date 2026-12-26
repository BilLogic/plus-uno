import { useState } from 'react';

import useSaves from '../../shared/useSaves.js';

/** The fields each section of Profile saves together. */
export const PROFILE_SECTIONS = {
    about: ['photo', 'preferredName', 'pronouns', 'slackEmail', 'otherEmail'],
    background: ['university', 'position', 'graduates', 'languages'],
};

/** Only people who are studying have a graduation term. */
export const isStudying = (values) => values.position !== 'Working professional';

/** A name, an @ and a dotted host: enough to catch a slip, and the server has the last word. */
const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** What each field asks for when it is missing or wrong, or null. */
const CHECKS = {
    slackEmail: ({ slackEmail = '' }) => {
        if (!slackEmail.trim()) return 'Add your Slack email';
        return isEmail(slackEmail) ? null : 'Enter an email like name@example.edu';
    },
    otherEmail: ({ otherEmail = '' }) => (!otherEmail.trim() || isEmail(otherEmail) ? null : 'Enter an email like name@example.edu'),
    university: ({ university }) => (university ? null : 'Pick your university'),
    position: ({ position }) => (position ? null : 'Pick what you are doing now'),
    graduates: (values) => (!isStudying(values) || values.graduates ? null : 'Pick when you graduate'),
    languages: ({ languages }) => (languages?.length ? null : 'Pick at least one language'),
};

/** Every problem in `fields` of `values`, by field. */
export const profileProblems = (values, fields = Object.keys(CHECKS)) => Object.fromEntries(
    fields.map((field) => [field, CHECKS[field]?.(values) ?? null]).filter(([, problem]) => problem),
);

/**
 * The tutor's profile: what is saved, what they have typed since, and how each
 * section's save stands. Kept above the page, so an edit the tutor walks away
 * from is still there when they come back.
 *
 * `onSave(section, values)` may return a promise; a rejection keeps the edit
 * and marks the section failed.
 */
export default function useProfile({ initialValues = {}, onSave } = {}) {
    const [saved, setSaved] = useState(initialValues);
    const [draft, setDraft] = useState(initialValues);
    const [tried, setTried] = useState({});
    const [justSaved, setJustSaved] = useState({});
    const saves = useSaves();

    const change = (section, field, value) => {
        setDraft((all) => ({ ...all, [field]: value }));
        setJustSaved((all) => ({ ...all, [section]: false }));
    };

    /** Saves one section, or returns false when something in it needs fixing first. */
    const save = (section) => {
        const fields = PROFILE_SECTIONS[section];
        setTried((all) => ({ ...all, [section]: true }));
        if (Object.keys(profileProblems(draft, fields)).length) return false;
        const sent = Object.fromEntries(fields.map((field) => [field, draft[field]]));
        setJustSaved((all) => ({ ...all, [section]: false }));
        const sending = saves.save(section, async () => {
            await onSave?.(section, sent);
            setSaved((all) => ({ ...all, ...sent }));
            setTried((all) => ({ ...all, [section]: false }));
            setJustSaved((all) => ({ ...all, [section]: true }));
        });
        // useSaves marks a failure on the section, and the page says so above Save.
        sending.then(undefined, () => {});
        return true;
    };

    const reset = () => {
        saves.reset();
        setSaved(initialValues);
        setDraft(initialValues);
        setTried({});
        setJustSaved({});
    };

    /** `saving`, `failed`, `saved` (nothing typed since) or null. */
    const statusOf = (section) => {
        const status = saves.entries[section]?.status;
        if (status) return status;
        const isSame = PROFILE_SECTIONS[section].every((field) => draft[field] === saved[field]);
        return justSaved[section] && isSame ? 'saved' : null;
    };

    return {
        values: draft,
        /** How many answers are still missing from what is saved. */
        missingCount: Object.keys(profileProblems(saved)).length,
        problemsOf: (section) => (tried[section] ? profileProblems(draft, PROFILE_SECTIONS[section]) : {}),
        statusOf,
        change,
        save,
        reset,
    };
}
