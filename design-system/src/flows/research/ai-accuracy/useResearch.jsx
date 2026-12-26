import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import useSaves from '../../shared/useSaves.js';
import { nextRunId } from './accuracyModel.js';

/** The form of an experiment that no report prefills. */
export const NEW_FORM = 'new';

const without = (all, key) => {
    const { [key]: _was, ...rest } = all;
    return rest;
};

/** What the Flag says once a report's status changed. */
const SETTLED = {
    close: { title: 'Closed as not an AI issue', undo: 'Opens the report again' },
    watch: { title: 'Watching this report', undo: 'Stops watching the report' },
    unwatch: { title: 'Stopped watching', undo: 'Watches the report again' },
    reopen: { title: 'Report opened again', undo: 'Closes the report again' },
};

const settledAs = (action, by, now) => ({
    close: { status: 'closed', closed: { by, at: now, why: 'not-an-ai-issue' } },
    watch: { status: 'watching' },
    unwatch: { status: 'new' },
    reopen: { status: 'new', closed: undefined },
}[action]);

/**
 * What a researcher does on AI accuracy, kept by the page so it outlives a
 * change of tab. A report's status and a discarded draft show at once, with a
 * Flag and Undo, and are sent when that Flag's time ends. An experiment is
 * saved first and shows once the server has it, because the server numbers it.
 * A rating saves as it is given. Whatever fails to save says so in a Flag,
 * with what was typed kept.
 *
 * @param {object} options
 * @param {object[]} options.reports As the server has them.
 * @param {object[]} options.experiments As the server has them.
 * @param {object[]} options.sample The decided flags to spot-check.
 * @param {string} options.researcher The signed-in researcher's name.
 * @param {string} options.now The moment it is, in local time.
 * @param {(report: object, action: string) => unknown} [options.onSettleReport] Sends `close`, `watch`, `unwatch` or `reopen`.
 * @param {(form: object, report?: object) => unknown} [options.onCreateExperiment] Saves a draft; may resolve to `{ id }`.
 * @param {(run: object, form: object) => unknown} [options.onEditExperiment] Saves a change to a draft.
 * @param {(run: object) => unknown} [options.onDiscardExperiment] Deletes a draft.
 * @param {(flag: object, rating: { rating: string, note: string }) => unknown} [options.onRate] Saves one spot-check rating.
 * @param {(runId: string) => void} [options.onOpenRun] Opens an experiment, from the Flag that says it was made.
 */
export function useResearch({
    reports, experiments, sample, researcher, now,
    onSettleReport, onCreateExperiment, onEditExperiment, onDiscardExperiment, onRate, onOpenRun,
}) {
    const saves = useSaves();
    const [settled, setSettled] = useState({});
    const [created, setCreated] = useState([]);
    const [edited, setEdited] = useState({});
    const [discarded, setDiscarded] = useState({});
    const [forms, setForms] = useState({});
    const [rated, setRated] = useState({});
    const [ratingDrafts, setRatingDrafts] = useState({});
    const [skipped, setSkipped] = useState([]);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const putBack = ({ report, before, run }) => {
        if (report) setSettled((prev) => (before ? { ...prev, [report.id]: before } : without(prev, report.id)));
        if (run) setDiscarded((prev) => without(prev, run.id));
    };
    const send = ({ report, action, run }) => (run ? onDiscardExperiment?.(run) : onSettleReport?.(report, action));

    const pending = usePendingDecisions({
        onCommit: (decision) => new Promise((resolve) => resolve(send(decision))).catch((error) => {
            if (mounted.current) {
                putBack(decision);
                pending.note({ unsent: decision });
            }
            throw error;
        }),
        onUndo: putBack,
    });

    const known = new Set(experiments.map(({ id }) => id));
    const runs = [...created.filter(({ id }) => !known.has(id)), ...experiments]
        .filter(({ id }) => !discarded[id])
        .map((run) => (edited[run.id] && run.status === 'draft' ? { ...run, ...edited[run.id] } : run));
    const runById = (id) => runs.find((run) => run.id === id);
    const madeFrom = (report) => created.find((run) => run.reportId === report.id)?.id ?? report.runId;

    const rows = reports.map((report) => {
        const runId = madeFrom(report);
        const run = runId ? runById(runId) : undefined;
        // The report of a discarded draft is new again.
        const isLoose = report.status === 'testing' && !run;
        return { ...report, ...(isLoose ? { status: 'new' } : {}), runId: run?.id, ...settled[report.id] };
    });

    // Another researcher settled a report first, or made its experiment, while this one's choice still waited: theirs stands.
    const theirs = reports.map(({ id, status, runId }) => `${id} ${status} ${runId ?? ''}`).join('|');
    const wasTheirs = useRef(theirs);
    useLayoutEffect(() => {
        if (wasTheirs.current === theirs) return;
        const before = new Set(wasTheirs.current.split('|'));
        wasTheirs.current = theirs;
        const changed = new Set(theirs.split('|').filter((line) => !before.has(line)).map((line) => line.split(' ')[0]));
        pending.drop(({ report }) => report && changed.has(report.id)).forEach((decision) => {
            pending.note({ title: 'Another researcher changed this report first', why: `“${decision.report.title}” shows what they chose.` });
        });
        // Once the server has it, or has something newer, what was held here has done its work.
        setSettled((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !changed.has(id))));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only a report that changed is news
    }, [theirs]);

    // Another researcher's change to a draft, or this one's once the server has it, takes the place of what was typed here.
    const drafts = useRef(experiments);
    useLayoutEffect(() => {
        const was = new Map(drafts.current.map((run) => [run.id, run]));
        drafts.current = experiments;
        const isNews = ({ id, area, change, reviewers }) => {
            const before = was.get(id);
            return !before || before.area !== area || before.change !== change || before.reviewers.map((r) => r.name).join() !== reviewers.map((r) => r.name).join();
        };
        const changed = new Set(experiments.filter(isNews).map(({ id }) => id));
        if (changed.size > 0) setEdited((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !changed.has(id))));
    }, [experiments]);

    /** Sends what still waits on a report, or on the draft it led to, so a later choice never arrives before it. */
    const settleFirst = (report) => pending.waiting
        .filter(({ decision }) => decision && (decision.report?.id === report.id || decision.run?.reportId === report.id || (report.runId && decision.run?.id === report.runId)))
        .forEach(({ id }) => pending.commit(id));

    const settle = (report, action) => {
        // A second choice on one report makes the first final, so Undo goes back one step.
        settleFirst(report);
        const before = settled[report.id];
        setSettled((prev) => ({ ...prev, [report.id]: settledAs(action, researcher, now) }));
        pending.add({ report, action, before });
    };
    const discard = (run) => {
        setDiscarded((prev) => ({ ...prev, [run.id]: true }));
        pending.add({ run });
    };

    const setForm = (key, form) => setForms((prev) => (form ? { ...prev, [key]: form } : without(prev, key)));

    /** Saves the form under `key`. `onSaved` gets the experiment. */
    const saveExperiment = (key, form, { report, run, onSaved } = {}) => {
        if (report) settleFirst(report);
        const clean = { ...form, change: form.change.trim() };
        const reviewers = clean.reviewers.map((name) => ({ name, reviewed: run?.reviewers.find((r) => r.name === name)?.reviewed ?? 0 }));
        saves.save(`experiment ${key}`, async () => {
            const answer = run ? await onEditExperiment?.(run, clean) : await onCreateExperiment?.(clean, report);
            if (!mounted.current) return;
            const next = { area: clean.area, change: clean.change, reviewers };
            let saved;
            if (run) {
                saved = { ...run, ...next };
                setEdited((prev) => ({ ...prev, [run.id]: next }));
            } else {
                saved = {
                    ...next,
                    id: answer?.id ?? nextRunId([...created, ...experiments]),
                    status: 'draft',
                    createdBy: researcher,
                    createdAt: now,
                    decided: 0,
                    agreed: 0,
                    baseline: form.baseline ?? { decided: 0, agreed: 0 },
                    reportId: report?.id,
                };
                setCreated((prev) => [saved, ...prev]);
                pending.note({ made: saved });
            }
            setForm(key, null);
            onSaved?.(saved);
        }, { what: 'experiment', isEdit: Boolean(run) }).catch(reportError);
    };

    // A rating on its way counts as given. One that fails comes back.
    const ratingOf = (flag) => rated[flag.id] ?? flag.rated ?? (saves.entries[`rating ${flag.id}`]?.status === 'saving' ? ratingDrafts[flag.id] : undefined);
    const isRated = (flag) => Boolean(ratingOf(flag));
    const left = sample.filter((flag) => !isRated(flag));
    // A skipped one comes back after the rest.
    const queue = [...left.filter(({ id }) => !skipped.includes(id)), ...skipped.map((id) => left.find((flag) => flag.id === id)).filter(Boolean)];

    const toTheEnd = (flag) => setSkipped((prev) => [...prev.filter((id) => id !== flag.id), flag.id]);

    const rate = (flag, rating) => {
        // One that fails to save comes back last, never in place of the one being rated by then.
        toTheEnd(flag);
        setRatingDrafts((prev) => ({ ...prev, [flag.id]: rating }));
        saves.save(`rating ${flag.id}`, async () => {
            await onRate?.(flag, rating);
            if (!mounted.current) return;
            setRated((prev) => ({ ...prev, [flag.id]: rating }));
            setRatingDrafts((prev) => without(prev, flag.id));
        }, { what: 'rating', tutor: flag.tutor }).catch(reportError);
    };

    const saveFlags = Object.entries(saves.entries).filter(([, entry]) => entry.status === 'failed').map(([key, { what, isEdit, tutor }]) => {
        const isRating = what === 'rating';
        return {
            id: `save-${key}`,
            appearance: 'error',
            icon: <Icon name="triangle-exclamation" color="danger" />,
            defaultExpanded: true,
            sound: false,
            autohide: false,
            title: isRating ? `Your rating of ${tutor}’s flag didn’t save` : isEdit ? 'The draft didn’t save' : 'The experiment wasn’t created',
            children: isRating ? 'The flag is back in the spot-check, with your rating kept.' : 'What you wrote is kept.',
            actions: [{ text: 'Try again', onClick: () => saves.retry(key), 'data-agent-confirm': isRating ? 'Saves the rating' : 'Saves the experiment' }],
            onDismiss: () => saves.forget(key),
        };
    });

    const flags = [...saveFlags, ...pending.waiting.map(({ id, decision, news }) => {
        if (news?.unsent) {
            const { report, action, run } = news.unsent;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: run ? `${run.id} wasn’t discarded` : 'The report didn’t change',
                children: run ? 'The draft is back in Experiments.' : `“${report.title}” is back to what it was.`,
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        pending.commit(id);
                        if (run) discard(run);
                        else settle(report, action);
                    },
                    'data-agent-confirm': run ? `Discards ${run.id}` : 'Changes the report',
                }],
                onDismiss: pending.commit,
            };
        }
        if (news?.made) {
            return {
                id,
                icon: <Icon name="circle-check" color="success" />,
                title: `${news.made.id} is a draft`,
                children: news.made.change,
                actions: onOpenRun ? [{ text: `Open ${news.made.id}`, onClick: () => { pending.commit(id); onOpenRun(news.made.id); } }] : undefined,
                onDismiss: pending.commit,
                timer: true,
            };
        }
        if (news) return { id, icon: <Icon name="circle-info" />, title: news.title, children: news.why, onDismiss: pending.commit };
        const { report, action, run } = decision;
        const words = run ? { title: `Discarded ${run.id}`, undo: `Brings ${run.id} back` } : SETTLED[action];
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: words.title,
            children: run ? run.change : report.title,
            actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': words.undo }],
            onDismiss: pending.commit,
            timer: true,
            'data-agent-confirm': run ? `Makes discarding ${run.id} final` : 'Makes the change to the report final',
        };
    })];

    return {
        reports: rows,
        runs,
        runById,
        settle,
        discard,
        formOf: (key) => forms[key],
        setForm,
        saveExperiment,
        isSaving: (key) => saves.entries[`experiment ${key}`]?.status === 'saving',
        spotCheck: {
            sample,
            queue,
            ratingOf,
            draftOf: (flag) => ratingDrafts[flag.id] ?? { rating: null, note: '' },
            setDraft: (flag, change) => setRatingDrafts((prev) => ({ ...prev, [flag.id]: { rating: null, note: '', ...prev[flag.id], ...change } })),
            skip: toTheEnd,
            rate,
        },
        flags,
        newReports: rows.filter((report) => report.status === 'new' && !report.runId).length,
        /** Sends every choice that still waits, for when the person leaves the area and its Flags with it. */
        sendWaiting: () => pending.waiting.forEach(({ id, decision }) => { if (decision) pending.commit(id); }),
    };
}

export default useResearch;
