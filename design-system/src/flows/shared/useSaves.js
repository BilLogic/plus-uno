import { useCallback, useMemo, useRef, useState } from 'react';

const call = (run) => {
    try {
        return Promise.resolve(run());
    } catch (error) {
        return Promise.reject(error);
    }
};

/**
 * The one home for saves that are on their way or failed, so a save is told
 * about wherever the person is by then. Each thing saved has a `key` (its
 * session, student and kind): saves of one key go one at a time, in order,
 * and only the newest one's result counts.
 *
 * `entries[key]` is `{ ...about, status: 'saving' | 'failed', dismissed }`;
 * a key that saved, or was never sent, has none. `save(key, run, about)`
 * calls `run` (at once when nothing else is on its way for the key) and
 * returns its promise. `run` does everything a successful save does, so
 * `retry(key)`, which calls the newest `run` again, does it too. `dismiss`
 * keeps the failure and marks it told, `forget(key)` drops it. `reset` forgets everything, as Log out does.
 */
const useSaves = () => {
    const [entries, setEntries] = useState({});
    const jobs = useRef(new Map());

    const put = useCallback((key, entry) => setEntries((all) => {
        const { [key]: _was, ...rest } = all;
        return entry ? { ...rest, [key]: entry } : rest;
    }), []);

    const save = useCallback((key, run, about = {}) => {
        const job = jobs.current.get(key) ?? { turn: 0, tail: null };
        jobs.current.set(key, job);
        job.turn += 1;
        job.run = run;
        job.about = about;
        const { turn } = job;
        put(key, { ...about, status: 'saving' });
        const result = job.tail ? job.tail.then(() => call(run)) : call(run);
        const settle = (status) => {
            // Forgotten by `reset`, or a newer save of the same thing is still to come.
            if (jobs.current.get(key) !== job || job.turn !== turn) return;
            job.tail = null;
            put(key, status ? { ...about, status } : null);
        };
        job.tail = result.then(() => settle(null), () => settle('failed'));
        return result;
    }, [put]);

    const retry = useCallback((key) => {
        const job = jobs.current.get(key);
        // One already on its way is not sent twice.
        if (!job || job.tail) return;
        save(key, job.run, job.about).catch(() => {});
    }, [save]);

    const dismiss = useCallback((key) => setEntries((all) => (
        all[key] ? { ...all, [key]: { ...all[key], dismissed: true } } : all
    )), []);

    const forget = useCallback((key) => {
        if (!jobs.current.has(key)) return;
        jobs.current.delete(key);
        put(key, null);
    }, [put]);

    const reset = useCallback(() => {
        jobs.current.clear();
        setEntries({});
    }, []);

    return useMemo(() => ({ entries, save, retry, dismiss, forget, reset }), [dismiss, entries, forget, reset, retry, save]);
};

export default useSaves;
