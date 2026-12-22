import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assistantName } from './assistantName';
import { isFocusNowhere, isPersonBusy, oncePersonIsFree, watchTyping } from './personBusy';

/**
 * One plan of an agent's changes, and a person's decision on each. The table
 * and the list beside the page both draw this object, so a count, a reason or
 * a decision can't differ between them.
 *
 * ui-sdk's `stageChanges` and `createHistory` (experimental) are not used:
 * `stageChanges` puts the values on the controls at once, which on a PLUS page
 * saves them before a person has said yes, and `undoSource('agent')` finds
 * nothing to undo, because here a person's press saves each change. Both also
 * reach only controls with a `set…` action, and attendance is a menu. A later
 * version that fits is a change to this file alone.
 */

/** The component name an agent finds a review by, which the bridge knows too. */
export const PLAN_ENTRY = 'agent-review';

/** Long enough for a closing menu to give focus back. */
const FOCUS_SETTLES = 250;

/** How long a review waits for the next decision. The same 5 minutes as a single question. */
const TIMEOUT = 5 * 60 * 1000;

const plural = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`;
/** The value every routine change shares, or null when they differ. */
const routineValue = (routine) => {
    const values = new Set(routine.map((change) => change.to));
    return values.size === 1 ? [...values][0] : null;
};
/** "6 Present". */
const routineWords = (routine) => `${routine.length} ${routineValue(routine) ?? 'routine changes'}`;
const valueIn = (record, field) => record?.[field] ?? null;
const pick = (record, keys) => Object.fromEntries(keys.map((key) => [key, valueIn(record, key)]));
const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);
const watched = (change, fields) => fields[change.field].watches ?? [change.field];
const names = (changes) => changes.map((change) => change.name).join(', ');
const isOpen = (change) => change.state === 'open';
const count = (changes, state) => changes.filter((change) => change.state === state).length;

/** In the table when every change is a row of it, else in the list. */
const viewOf = (changes, tableIds = []) => (changes.every((change) => tableIds.includes(change.record)) ? 'table' : 'list');

/**
 * Checks what an agent handed over and turns it into the plan. Only `record`,
 * `field`, `to` and `why` are the agent's: the name, the old value, and
 * whether a change is routine come from the page.
 *
 * @throws {Error} in words the agent can act on
 */
export const readPlan = (given, { fields, subjects, records, tableIds = [] }) => {
    if (!Array.isArray(given)) throw new Error('A plan is a list of changes: [{ record, field, to, why }].');
    if (given.length < 2) throw new Error('A review holds two or more changes. For one, use its own control, which asks the person.');
    const seen = new Set();
    const changes = given.map((entry) => {
        const { record, field, to, why } = entry ?? {};
        if (!Object.hasOwn(fields, field ?? '')) {
            throw new Error(`"${field}" can't be in a review. It takes ${Object.keys(fields).join(', ')}. Anything that can't be undone or affects someone else is asked alone, by its own control.`);
        }
        const subject = subjects.find((each) => each.id === record);
        if (!subject) throw new Error(`There is no record "${record}" here. It takes ${subjects.map((each) => each.id).join(', ')}.`);
        const { options, isRoutine } = fields[field];
        if (!options.includes(to)) throw new Error(`${field} takes ${options.join(', ')}, not ${JSON.stringify(to)}.`);
        if (typeof why !== 'string' || !why.trim()) throw new Error(`Say why ${subject.name} changes, in one short line.`);
        const id = `${record}:${field}`;
        if (seen.has(id)) throw new Error(`${field} for ${subject.name} is in the plan twice.`);
        seen.add(id);
        const from = valueIn(records[record], field);
        if (from === to) throw new Error(`${subject.name} is already ${to}. Leave it out.`);
        return {
            id, record, field, from, to, why: why.trim(), name: subject.name, where: subject.where, state: 'open',
            needsLook: !isRoutine?.({ from, to }),
        };
    });
    const place = (change) => subjects.findIndex((each) => each.id === change.record);
    changes.sort((a, b) => Number(b.needsLook) - Number(a.needsLook) || place(a) - place(b));
    return { changes, view: viewOf(changes, tableIds) };
};

/** What a review is called while it is open, and in the list after. */
const titleOf = ({ changes, left, routine, assistant }) => {
    if (!left.length) return `Changes from ${assistant}`;
    return !routine.length && left.length < changes.length ? `${left.length} left to check` : `${plural(left.length)} from ${assistant}`;
};

/** "all" would seem to reach what is already kept, so once there is a decision it says how many others. */
const undoAllLabelOf = (changes, left) => {
    if (left.length < 2) return null;
    const isDecided = changes.some((change) => change.state === 'kept' || change.state === 'undone' || change.state === 'restored');
    return isDecided ? `Undo the other ${left.length}` : 'Undo all';
};

const NOT_HERE = 'no longer on this page';

/** What a finished review says. */
const resultOf = (changes) => {
    const [kept, undone, left, stale, gone] = ['kept', 'restored', 'undone', 'outdated', 'gone'].map((state) => count(changes, state));
    const different = changes.filter((change) => change.isDifferent).length;
    const saved = kept - different;
    if (!kept && !undone && !stale && !gone) return 'Nothing was changed.';
    return [
        saved ? `${plural(saved)} saved.` : '',
        !kept && !undone ? 'No changes saved.' : '',
        different ? `${different} saved with another value.` : '',
        undone ? `${undone} undone.` : '',
        left ? `${left} left as ${left === 1 ? 'it was' : 'they were'}.` : '',
        stale ? `${stale} you changed yourself.` : '',
        gone ? `${gone} ${NOT_HERE}.` : '',
    ].filter(Boolean).join(' ');
};

/** What a finished review says once it has been undone. */
const undoneText = (changes) => {
    const [undone, kept, gone] = [count(changes, 'restored'), count(changes, 'kept'), count(changes, 'gone')];
    const different = changes.filter((change) => change.isDifferent).length;
    const edited = kept - different;
    return [
        undone ? `${plural(undone)} undone.` : 'Nothing to undo.',
        edited ? `${edited} you changed since ${edited === 1 ? 'stays' : 'stay'} as you set ${edited === 1 ? 'it' : 'them'}.` : '',
        different ? `${different} ${different === 1 ? 'has another value and stays as it is' : 'have another value and stay as they are'}.` : '',
        gone ? `${gone} ${NOT_HERE}.` : '',
    ].filter(Boolean).join(' ');
};

/**
 * Brings each change up to what the page holds now. An open one goes out of
 * date when a person changed its value, and goes when its record left the page.
 * A kept one is left out of Undo when it was edited since, or was saved as
 * something else.
 */
const compare = (changes, { records, subjects, fields }) => {
    let differs = false;
    const next = changes.map((change) => {
        const record = records[change.record];
        const put = (more) => { differs = true; return { ...change, ...more }; };
        const value = valueIn(record, change.field);
        if (isOpen(change)) {
            if (!subjects.some(({ id }) => id === change.record)) return put({ state: 'gone' });
            if (value === change.from) return change.isRollingBack ? put({ isRollingBack: false }) : change;
            // A save that failed may show its value for a moment longer.
            return change.isRollingBack && value === change.to ? change : put({ state: 'outdated' });
        }
        if (change.state !== 'kept' || change.isEdited) return change;
        const now = pick(record, watched(change, fields));
        // The page may take a moment to show what it is saving.
        if (same(change.after, now)) return change.hasLanded ? change : put({ hasLanded: true });
        if (change.hasLanded) return put({ isEdited: true });
        return same(change.before, now) ? change : put({ isEdited: true, isDifferent: true });
    });
    return differs ? next : changes;
};

/** What the page did to the plan between two looks at it. */
const newsOf = (was, changes, valueOf) => {
    const turned = (test) => changes.filter((change, index) => test(change) && !test(was[index]));
    const stale = turned((change) => change.state === 'outdated');
    const gone = turned((change) => change.state === 'gone');
    const different = turned((change) => Boolean(change.isDifferent));
    return [
        stale.length ? `${names(stale)} ${stale.length === 1 ? 'is' : 'are'} out of date, because you changed ${stale.length === 1 ? 'it' : 'them'}.` : '',
        gone.length ? `${names(gone)} ${gone.length === 1 ? 'is' : 'are'} ${NOT_HERE}.` : '',
        ...different.map((change) => `${change.name} was saved as ${valueOf(change) ?? 'not set'}, not ${change.to}.`),
    ].filter(Boolean).join(' ');
};

/**
 * Lets a person review several of an agent's changes together. Give the result
 * to `AgentReviewStatus`, which takes the agent's plan, and to the table and
 * `ReviewList`; the plan itself picks which of the two draws it.
 *
 * A plan never interrupts a person. While they type or have something open it
 * waits, then is checked again before it shows. A pause ends typing, unless
 * showing the plan would take the field they are in.
 *
 * Every function here answers for a person, so a control that calls one sits
 * inside `data-agent-hidden`: an agent can neither read it nor press it.
 *
 * @param {object} options
 * @param {Record<string, { options: string[], isRoutine?: (change: { from: string | null, to: string }) => boolean, watches?: string[], apply?: (record: object, to: string) => object, tone?: Record<string, string> }>} options.fields
 *   What a review may hold. `isRoutine` is the design system's rule, and a field without one always needs a look. `apply` returns the record with the new value, and `watches` names every key it may touch.
 * @param {{ id: string, name: string, where?: string }[]} options.subjects each record's name, in the page's order; `where` says which page or table, when there are several
 * @param {Record<string, object>} options.records the values now, by record id
 * @param {(id: string, record: object) => void | Promise<unknown>} options.onSave a promise that rejects, or a throw, puts the change back to decide; the page puts its own value back
 * @param {string[]} [options.tableIds] the records in the one table on screen
 * @param {{ record: string, field: string, to: string, why: string }[]} [options.initialChanges] a plan to open on, for a story
 * @param {string} [options.assistant]
 * @param {number} [options.timeout] milliseconds without a decision before the review closes
 */
export const useAgentReview = ({ fields, subjects, records, onSave, tableIds, initialChanges, assistant = assistantName(), timeout = TIMEOUT }) => {
    const [plan, setPlan] = useState(() => (initialChanges ? readPlan(initialChanges, { fields, subjects, records, tableIds }) : null));
    const [said, setSaid] = useState('');
    const latest = useRef(null);
    latest.current = { fields, subjects, records, onSave, tableIds, plan };
    // A plan that arrived while the person was busy.
    const waiting = useRef(null);
    const [isWaiting, setIsWaiting] = useState(false);
    // The Frame's Panel around the list, which `AgentReviewStatus` fills in; null outside a Frame.
    const panelRef = useRef(null);
    useEffect(watchTyping, []);
    /** Whether the person is busy, given where these changes would show. */
    const isBusyFor = useCallback((changes) => {
        const inTable = viewOf(changes, latest.current.tableIds) === 'table';
        const panel = panelRef.current;
        return isPersonBusy({
            // The table changes shape around it.
            removes: (field) => inTable && Boolean(field.closest('table')),
            // The list floats over the page, or takes the place of what is in the Panel.
            covers: (field) => !inTable && Boolean(panel) && (panel.opensAs === 'overlay' || Boolean(document.getElementById(panel.panelId)?.contains(field))),
        });
    }, []);

    // Focus moves once the change has drawn: to a change's name, or to the result.
    // When no press of theirs did it, focus moves only if it is on nothing.
    const nodes = useRef(new Map());
    const goTo = useRef(null);
    const settling = useRef(null);
    useEffect(() => {
        if (!goTo.current) return;
        const { id, onlyIfLost } = goTo.current;
        goTo.current = null;
        clearTimeout(settling.current);
        const move = () => nodes.current.get(id)?.focus();
        if (!onlyIfLost || isFocusNowhere()) move();
        else settling.current = setTimeout(() => { if (isFocusNowhere()) move(); }, FOCUS_SETTLES);
    });
    useEffect(() => () => clearTimeout(settling.current), []);
    const refFor = useCallback((id) => (node) => { if (node) nodes.current.set(id, node); else nodes.current.delete(id); }, []);

    /** Draws the changes, says what happened and how many are left, and moves focus: from the change a press decided, or only if it was lost. */
    const settle = useCallback((changes, what, focusFrom, more) => {
        const left = changes.filter(isOpen);
        const next = { ...latest.current.plan, changes, isUndone: false, ...more };
        latest.current.plan = next;
        setPlan(next);
        setSaid([what, left.length ? `${left.length} left.` : resultOf(changes)].filter(Boolean).join(' '));
        const at = changes.findIndex((change) => change.id === focusFrom);
        const to = left.find((change) => changes.indexOf(change) > at) ?? left[0];
        goTo.current = { id: to?.id ?? 'result', onlyIfLost: focusFrom === undefined };
    }, []);

    /** Opens a plan, once nothing it would disturb is under way. */
    const show = useCallback((next) => {
        const now = latest.current;
        const changes = compare(next.changes, now);
        const left = changes.filter(isOpen);
        waiting.current = null;
        setIsWaiting(false);
        if (!left.length) {
            setSaid(`The changes from ${assistant} no longer apply. Nothing was saved.`);
            return;
        }
        const view = viewOf(changes.filter((change) => change.state !== 'gone'), now.tableIds);
        now.plan = { changes, view, takesFocus: isFocusNowhere() };
        setPlan(now.plan);
        setSaid(`${plural(left.length)} from ${assistant} to check. Nothing is saved yet.`);
        goTo.current = { id: left[0].id, onlyIfLost: true };
    }, [assistant]);

    useEffect(() => (isWaiting
        ? oncePersonIsFree(() => show(waiting.current), () => isBusyFor(waiting.current.changes))
        : undefined), [isWaiting, show, isBusyFor]);

    const actions = useMemo(() => {
        const now = () => latest.current;

        /** Hands each record to the page, and calls `onFail` with the ids of its changes if that fails. */
        const save = (saves, onFail) => saves.forEach(([record, value, id, token]) => {
            const failed = () => {
                const change = now().plan?.changes.find((each) => each.id === id);
                if (change?.token === token) onFail(change);
            };
            try {
                Promise.resolve(now().onSave(record, value)).catch(failed);
            } catch {
                failed();
            }
        });
        const replace = (id, more) => now().plan.changes.map((change) => (change.id === id ? { ...change, ...more } : change));

        const keepFailed = (change) => {
            const changes = replace(change.id, { state: 'open', token: null, hasFailed: true, isRollingBack: true, isEdited: false, isDifferent: false });
            settle(changes, `Could not save ${names(changes.filter((each) => isOpen(each) && each.hasFailed))}.`);
        };
        const undoFailed = (change) => {
            const changes = replace(change.id, { state: 'kept', token: null, hasUndoFailed: true, hasLanded: false, isEdited: false });
            settle(changes, `Could not undo ${names(changes.filter((each) => each.hasUndoFailed))}.`);
        };

        const keep = (which, what, focusFrom) => {
            const working = { ...now().records };
            const saves = [];
            const changes = now().plan.changes.map((change) => {
                if (!isOpen(change) || !which(change)) return change;
                const record = working[change.record] ?? {};
                const isStillShown = change.isRollingBack && valueIn(record, change.field) === change.to;
                if (valueIn(record, change.field) !== change.from && !isStillShown) return { ...change, state: 'outdated' };
                const { apply = (row, to) => ({ ...row, [change.field]: to }) } = now().fields[change.field];
                const after = apply(record, change.to);
                const keys = watched(change, now().fields);
                working[change.record] = after;
                const token = {};
                saves.push([change.record, after, change.id, token]);
                return {
                    ...change, state: 'kept', token, before: isStillShown ? change.before : pick(record, keys), after: pick(after, keys),
                    hasLanded: false, isEdited: false, isDifferent: false, hasFailed: false, isRollingBack: false, hasUndoFailed: false,
                };
            });
            settle(changes, what, focusFrom);
            save(saves, keepFailed);
        };

        const leave = (which, what, focusFrom) => settle(
            now().plan.changes.map((change) => (isOpen(change) && which(change) ? { ...change, state: 'undone' } : change)), what, focusFrom,
        );

        return {
            keep: (change) => keep(({ id }) => id === change.id, `Kept ${change.to} for ${change.name}.`, change.id),
            undo: (change) => leave(({ id }) => id === change.id, `Left ${change.name} as it was.`, change.id),
            keepRoutine: () => {
                const routine = now().plan.changes.filter((change) => isOpen(change) && !change.needsLook);
                keep((change) => !change.needsLook, `Kept ${routineWords(routine)}.`, null);
            },
            undoAll: () => leave(() => true, '', null),
            /** Leaves the rest as it was. The result stays while there is something to undo. */
            close: () => {
                const { plan: open } = now();
                if (!open) return;
                if (open.changes.some(isOpen) && count(open.changes, 'kept')) leave(() => true, '', null);
                else { setPlan(null); setSaid(''); }
            },
            timeOut: () => leave(() => true, 'Nobody answered in time.'),
            /** Puts back the values from before the review, except any a person has edited since. */
            undoSaved: () => {
                const working = { ...now().records };
                const saves = [];
                const changes = now().plan.changes.map((change) => {
                    if (change.state !== 'kept') return change;
                    if (!now().subjects.some(({ id }) => id === change.record)) return { ...change, state: 'gone' };
                    if (change.isEdited) return change;
                    const token = {};
                    working[change.record] = { ...working[change.record], ...change.before };
                    saves.push([change.record, working[change.record], change.id, token]);
                    return { ...change, state: 'restored', token, hasUndoFailed: false };
                });
                const next = { ...now().plan, changes, isUndone: true };
                latest.current.plan = next;
                setPlan(next);
                setSaid(undoneText(changes));
                goTo.current = { id: 'result' };
                save(saves, undoFailed);
            },
            propose: (given) => {
                if (now().plan?.changes.some(isOpen)) throw new Error('A person is already reviewing a plan. Wait until they finish.');
                if (waiting.current) throw new Error('A plan is already waiting for the person. Wait until they have answered it.');
                const next = readPlan(given, now());
                if (isBusyFor(next.changes)) {
                    waiting.current = next;
                    setIsWaiting(true);
                    return `The person is busy, so the plan is waiting for them. ${plural(next.changes.length)} will show when they finish. Nothing is saved until they keep it.`;
                }
                show(next);
                return `The person is reviewing ${plural(next.changes.length)}. Nothing is saved until they keep it.`;
            },
        };
    }, [settle, show, isBusyFor]);

    // A person's edit wins over the plan, open or waiting.
    useEffect(() => {
        const now = latest.current;
        if (waiting.current) waiting.current = { ...waiting.current, changes: compare(waiting.current.changes, now) };
        const { plan: open } = now;
        if (!open || open.isUndone) return;
        const changes = compare(open.changes, now);
        // Its table left the screen, so the rest is reviewed in the list.
        const view = open.view === 'table' && changes.some(isOpen) ? viewOf(changes.filter(isOpen), now.tableIds) : open.view;
        if (changes === open.changes && view === open.view) return;
        const news = newsOf(open.changes, changes, (change) => valueIn(now.records[change.record], change.field));
        if (news) settle(changes, news, undefined, { view });
        else {
            now.plan = { ...open, changes, view };
            setPlan(now.plan);
        }
    }, [records, subjects, tableIds, plan, settle]);

    const changes = plan?.changes ?? [];
    const left = changes.filter(isOpen);
    const isReviewing = left.length > 0;
    const isInTable = plan?.view === 'table';

    // Nobody answers for a while: nothing more is saved. Each decision starts the wait again.
    const { timeOut } = actions;
    useEffect(() => {
        if (!isReviewing) return undefined;
        let stop;
        // The table changes shape again, so that waits for the person as well.
        const timer = setTimeout(() => {
            if (isInTable && isPersonBusy()) stop = oncePersonIsFree(timeOut);
            else timeOut();
        }, timeout);
        return () => { clearTimeout(timer); stop?.(); };
    }, [isReviewing, isInTable, plan, timeout, timeOut]);

    const routine = left.filter((change) => !change.needsLook);
    const toCheck = left.length - routine.length;
    const isFinished = plan !== null && !isReviewing;
    const saved = count(changes, 'kept');
    const valueOf = (change) => valueIn(records[change.record], change.field);
    return {
        ...actions,
        /** Every change, those that need a look first. */
        changes,
        left,
        routine,
        /** `table`, `list`, or null with nothing to review. */
        view: plan?.view ?? null,
        /** Whether the Panel with the list may take focus as it opens: only when focus was on nothing. */
        takesFocus: plan?.takesFocus ?? true,
        /** A plan has arrived and shows once the person is free. */
        isWaiting,
        isReviewing,
        isFinished,
        saved,
        canUndo: isFinished && !plan.isUndone && changes.some((change) => change.state === 'kept' && !change.isEdited),
        title: titleOf({ changes, left, routine, assistant }),
        toCheck,
        /** For every change still open: gone once one is left, which has its own Undo. */
        undoAllLabel: undoAllLabelOf(changes, left),
        routineLabel: `Keep ${routineWords(routine)}`,
        routineValue: routineValue(routine),
        result: isFinished ? (plan.isUndone ? undoneText(changes) : resultOf(changes)) : '',
        said,
        toneOf: (change, value) => fields[change.field].tone?.[value] ?? 'neutral',
        /** Why, with what else keeping it does; or what became of the change. Empty when there is nothing to say. */
        reasonOf: (change) => {
            if (change.state === 'outdated') return `Out of date. You set this to ${valueOf(change) ?? 'Not set'}.`;
            if (change.isDifferent && change.state === 'kept') return `Saved as ${valueOf(change) ?? 'Not set'}, not ${change.to}.`;
            if (!isOpen(change)) return '';
            return [
                change.hasFailed ? 'Could not save. Try again' : '',
                change.why,
                fields[change.field].alsoDoes?.(records[change.record] ?? {}, change.to),
            ].filter(Boolean).join('. ');
        },
        refFor,
        panelRef,
    };
};
