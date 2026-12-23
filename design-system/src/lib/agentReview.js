import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { announce } from '@ui-sdk/core';
import { assistantName } from './assistantName';
import { hasDraft, isFocusNowhere, isPersonBusy, oncePersonIsFree, watchTyping } from './personBusy';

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

/** How long a review waits for the next decision, and its result for an Undo. The same 5 minutes as a single question. */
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
        if (seen.has(record)) throw new Error(`The plan has two changes for ${subject.name}. A review holds one each. Put the other in the next review.`);
        seen.add(record);
        const from = valueIn(records[record], field);
        if (from === to) throw new Error(`${subject.name} is already ${to}. Leave it out.`);
        return {
            id: `${record}:${field}`, record, field, from, to, why: why.trim(), name: subject.name, where: subject.where, state: 'open',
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
        stale ? `${stale} changed since.` : '',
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
        edited ? `${edited} changed since ${edited === 1 ? 'stays as it is' : 'stay as they are'}.` : '',
        different ? `${different} ${different === 1 ? 'has another value and stays as it is' : 'have another value and stay as they are'}.` : '',
        gone ? `${gone} ${NOT_HERE}.` : '',
    ].filter(Boolean).join(' ');
};

/**
 * Brings each change up to what the page holds now. An open one goes out of
 * date when its value changed, and goes when its record left the page.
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

/** Whether the last review saved something that Undo can still put back. */
const canUndo = (plan) => Boolean(plan) && !plan.isUndone && !plan.changes.some(isOpen) && plan.changes.some((change) => change.state === 'kept' && !change.isEdited);

/** What the page did to the plan since it was last drawn. */
const newsOf = (was, changes, valueOf) => {
    const turned = (test) => changes.filter((change, index) => test(change) && !test(was[index]));
    // Names every one that failed, since the first failure's words may still be on their way.
    const failed = (test, verb) => (turned(test).length ? `Could not ${verb} ${names(changes.filter(test))}.` : '');
    const stale = turned((change) => change.state === 'outdated');
    const gone = turned((change) => change.state === 'gone');
    const different = turned((change) => Boolean(change.isDifferent));
    return [
        failed((change) => isOpen(change) && change.hasFailed, 'save'),
        failed((change) => change.state === 'kept' && change.hasUndoFailed, 'undo'),
        stale.length ? `${names(stale)} changed since, so ${stale.length === 1 ? 'that change is' : 'those changes are'} out of date.` : '',
        gone.length ? `${names(gone)} ${gone.length === 1 ? 'is' : 'are'} ${NOT_HERE}.` : '',
        ...different.map((change) => `${change.name} was saved as ${valueOf(change) ?? 'not set'}, not ${change.to}.`),
    ].filter(Boolean).join(' ');
};

/**
 * Lets a person review several of an agent's changes together. Give the result
 * to `AgentReviewStatus`, which takes the agent's plan, and to the table and
 * `ReviewList`; the plan itself picks which of the two draws it.
 *
 * What a person presses is drawn at once. Everything else goes through one
 * gate: a plan that arrives, a save that fails late, a record that changes, a
 * table that leaves and the time running out all wait while the person types
 * or has something open, and then draw where things stand by then.
 *
 * Every function here but `propose` answers for a person, so a control that
 * calls one sits inside `data-agent-hidden`: an agent can neither read it nor
 * press it.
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
 * @param {number} [options.timeout] milliseconds without a decision before the review ends, and before its result closes
 */
export const useAgentReview = ({ fields, subjects, records, onSave, tableIds, initialChanges, assistant = assistantName(), timeout = TIMEOUT }) => {
    const [plan, setPlan] = useState(() => (initialChanges ? readPlan(initialChanges, { fields, subjects, records, tableIds }) : null));
    // Where the plan stands, which may be ahead of what is drawn (`plan`) while the person is busy.
    const truth = useRef(plan);
    const drawn = useRef(plan);
    const latest = useRef(null);
    latest.current = { fields, subjects, records, onSave, tableIds };
    // Saves that failed with no review left to put them back in.
    const [lost, setLost] = useState([]);
    // The Frame's Panel around the list, which `AgentReviewStatus` fills in; null outside a Frame.
    const panelRef = useRef(null);
    useEffect(watchTyping, []);

    /** Whether the person is busy, given where the changes would show. */
    const isBusyFor = useCallback((view) => {
        const panel = panelRef.current;
        const isList = view === 'list';
        const isInTable = view === 'table' || drawn.current?.view === 'table';
        const box = isList && panel?.open ? document.getElementById(panel.panelId) : null;
        return isPersonBusy({
            // The table changes shape around it.
            removes: (field) => isInTable && Boolean(field.closest('table')),
            // The list floats over the page.
            covers: () => isList && panel?.opensAs === 'overlay',
            // The Panel the list is in, or takes over from a chat.
            except: box,
        }) || (Boolean(box) && drawn.current?.view !== 'list' && hasDraft(box));
    }, []);

    // Focus moves once the change has drawn: to a change's name, to the result, or back to the page.
    // When no press of theirs did it, focus moves only if it is on nothing.
    const nodes = useRef(new Map());
    const goTo = useRef(null);
    const settling = useRef(null);
    useEffect(() => {
        if (!goTo.current) return;
        const { id, onlyIfLost } = goTo.current;
        goTo.current = null;
        clearTimeout(settling.current);
        const panel = panelRef.current;
        const box = () => (panel?.open ? document.getElementById(panel.panelId) : null);
        // A floating Panel takes focus itself when what had it is replaced.
        const isLost = () => isFocusNowhere() || document.activeElement === box();
        // The list has closed: to the chat it took the Panel from, or to the page.
        const find = () => (id === 'panel' && box() ? box() : nodes.current.get(id === 'panel' ? 'page' : id));
        if (!onlyIfLost || isLost()) find()?.focus();
        else settling.current = setTimeout(() => { if (isLost()) find()?.focus(); }, FOCUS_SETTLES);
    });
    const refFor = useCallback((id) => (node) => { if (node) nodes.current.set(id, node); else nodes.current.delete(id); }, []);

    // What waits for the person: a plan that arrived, and a drawing that is behind.
    const waiting = useRef(null);
    const [isWaiting, setIsWaiting] = useState(false);
    const catching = useRef(null);
    useEffect(() => () => { clearTimeout(settling.current); waiting.current?.stop(); catching.current?.(); }, []);

    /** Draws where the plan stands, says what is new and how many are left, and moves focus: from the change a press decided, or only if it was lost. */
    const draw = useCallback((press) => {
        const next = truth.current;
        const was = drawn.current;
        if (next === was) return;
        const isNew = next?.id !== was?.id;
        const left = next?.changes.filter(isOpen) ?? [];
        const { records: now } = latest.current;
        const news = !next || isNew || next.isUndone ? '' : newsOf(was.changes, next.changes, (change) => valueIn(now[change.record], change.field));
        if (next && next.view !== was?.view) next.takesFocus = isFocusNowhere();
        drawn.current = next;
        setPlan(next);
        if (!next) goTo.current = { id: was.view === 'list' ? 'panel' : 'page', onlyIfLost: true };
        else if (press || news || isNew) {
            if (isNew) announce(`${plural(left.length)} from ${assistant} to check. Nothing is saved yet.`);
            else announce([news, press?.what, left.length ? `${left.length} left.` : (next.isUndone ? undoneText : resultOf)(next.changes)].filter(Boolean).join(' '));
            const at = next.changes.findIndex((change) => change.id === press?.from);
            const to = left.find((change) => next.changes.indexOf(change) > at) ?? left[0];
            goTo.current = { id: to?.id ?? 'result', onlyIfLost: !press };
        }
    }, [assistant]);

    /** Draws what no press did, once the person is free. */
    const catchUp = useCallback(() => {
        const isBusy = () => isBusyFor(truth.current?.view);
        if (!isBusy()) draw();
        else catching.current ??= oncePersonIsFree(() => { catching.current = null; draw(); }, isBusy);
    }, [draw, isBusyFor]);

    /** Opens a plan, checked against the page as it is now. */
    const show = useCallback((next) => {
        const changes = compare(next.changes, latest.current);
        waiting.current = null;
        setIsWaiting(false);
        if (!changes.some(isOpen)) {
            announce(`The changes from ${assistant} no longer apply. Nothing was saved.`);
            return;
        }
        const view = viewOf(changes.filter((change) => change.state !== 'gone'), latest.current.tableIds);
        truth.current = { id: {}, changes, view, takesFocus: isFocusNowhere() };
        draw();
    }, [assistant, draw]);

    const actions = useMemo(() => {
        const now = () => latest.current;
        const put = (changes, more) => { truth.current = { ...truth.current, changes, isUndone: false, ...more }; };

        /** Hands each record to the page. A failure goes back to its change, or is kept in `lost` when the review has closed. */
        const save = (saves, verb, failedChange) => saves.forEach(({ change: { id, record, name, token }, value }) => {
            const failed = () => {
                const changes = truth.current?.changes ?? [];
                if (changes.some((change) => change.id === id && change.token === token)) {
                    put(changes.map((change) => (change.id === id ? { ...change, token: null, isEdited: false, ...failedChange } : change)));
                    catchUp();
                } else setLost((all) => [...all, { verb, name }]);
            };
            try {
                Promise.resolve(now().onSave(record, value)).catch(failed);
            } catch {
                failed();
            }
        });

        const keep = (which, say, from) => {
            const saves = [];
            const changes = truth.current.changes.map((change) => {
                if (!isOpen(change) || !which(change)) return change;
                const record = now().records[change.record] ?? {};
                const isStillShown = change.isRollingBack && valueIn(record, change.field) === change.to;
                if (valueIn(record, change.field) !== change.from && !isStillShown) return { ...change, state: 'outdated' };
                const { apply = (row, to) => ({ ...row, [change.field]: to }) } = now().fields[change.field];
                const value = apply(record, change.to);
                const keys = watched(change, now().fields);
                const kept = {
                    ...change, state: 'kept', token: {}, before: isStillShown ? change.before : pick(record, keys), after: pick(value, keys),
                    hasLanded: false, isEdited: false, isDifferent: false, hasFailed: false, isRollingBack: false, hasUndoFailed: false,
                };
                saves.push({ change: kept, value });
                return kept;
            });
            put(changes);
            draw({ what: saves.length ? say(saves.map(({ change }) => change)) : '', from });
            save(saves, 'save', { state: 'open', hasFailed: true, isRollingBack: true, isDifferent: false });
        };

        const leave = (which, say = '', from = null) => {
            const isLeft = (change) => isOpen(change) && which(change);
            const what = truth.current.changes.some(isLeft) ? say : '';
            put(truth.current.changes.map((change) => (isLeft(change) ? { ...change, state: 'undone' } : change)));
            draw({ what, from });
        };
        // A failure that came while they were busy shows before anything closes over it.
        const end = (finish) => {
            const isUnseen = truth.current?.changes.some((change, index) => change.token === null && drawn.current.changes[index].token);
            if (isUnseen) draw({});
            else finish();
        };
        const clear = () => { truth.current = null; draw(); };

        return {
            keep: (change) => keep(({ id }) => id === change.id, () => `Kept ${change.to} for ${change.name}.`, change.id),
            undo: (change) => leave(({ id }) => id === change.id, `Left ${change.name} as it was.`, change.id),
            keepRoutine: () => keep((change) => !change.needsLook, (kept) => `Kept ${routineWords(kept)}.`),
            undoAll: () => leave(() => true),
            /** Leaves the rest as it was. The result stays while there is something to undo, until it is closed too. */
            close: () => end(() => {
                const changes = truth.current?.changes ?? [];
                if (changes.some(isOpen) && count(changes, 'kept')) leave(() => true);
                else clear();
            }),
            /** Nobody pressed anything for a while: an open review ends, and a finished one closes. */
            timeOut: () => end(() => (truth.current?.changes.some(isOpen) ? leave(() => true, 'Nobody answered in time.') : clear())),
            /** Puts back the values from before the review, except any edited since. */
            undoSaved: () => {
                const saves = [];
                const changes = truth.current.changes.map((change) => {
                    if (change.state !== 'kept') return change;
                    if (!now().subjects.some(({ id }) => id === change.record)) return { ...change, state: 'gone' };
                    if (change.isEdited) return change;
                    const restored = { ...change, state: 'restored', token: {}, hasUndoFailed: false };
                    saves.push({ change: restored, value: { ...now().records[change.record], ...change.before } });
                    return restored;
                });
                put(changes, { isUndone: !changes.some(isOpen) });
                draw({});
                save(saves, 'undo', { state: 'kept', hasUndoFailed: true, hasLanded: false });
            },
            /** Clears the failures that came after a review had closed. */
            dismissLost: () => setLost([]),
            propose: (given) => {
                if (truth.current?.changes.some(isOpen)) throw new Error('A person is already reviewing a plan. Wait until they finish.');
                if (waiting.current) throw new Error('A plan is already waiting for the person. Wait until they have answered it.');
                if (canUndo(truth.current)) {
                    throw new Error(`The person can still undo what the last review saved. Hand this plan over again once they close that, or after ${Math.ceil(timeout / 60000)} minutes, when it closes by itself.`);
                }
                const next = readPlan(given, now());
                // An Undo that fails in the meantime is theirs to try again first.
                const isBusy = () => canUndo(truth.current) || isBusyFor(next.view);
                if (isBusy()) {
                    waiting.current = { changes: next.changes, stop: oncePersonIsFree(() => show(waiting.current), isBusy) };
                    setIsWaiting(true);
                    return `The person is busy, so the plan is waiting for them. ${plural(next.changes.length)} will show when they finish. Nothing is saved until they keep it.`;
                }
                show(next);
                return `The person is reviewing ${plural(next.changes.length)}. Nothing is saved until they keep it.`;
            },
        };
    }, [draw, catchUp, show, isBusyFor, timeout]);

    // An edit on the page wins over the plan, open or waiting.
    useEffect(() => {
        const now = latest.current;
        if (waiting.current) waiting.current.changes = compare(waiting.current.changes, now);
        const open = truth.current;
        if (!open || open.isUndone) return;
        const changes = compare(open.changes, now);
        // Its table left the screen, so the rest is reviewed in the list.
        const view = open.view === 'table' && changes.some(isOpen) ? viewOf(changes.filter(isOpen), now.tableIds) : open.view;
        if (changes === open.changes && view === open.view) return;
        truth.current = { ...open, changes, view };
        catchUp();
    }, [records, subjects, tableIds, plan, catchUp]);

    // Each decision starts the wait again.
    const { timeOut } = actions;
    useEffect(() => {
        if (!plan) return undefined;
        let stop;
        const isBusy = () => isBusyFor(plan.view);
        const timer = setTimeout(() => { if (isBusy()) stop = oncePersonIsFree(timeOut, isBusy); else timeOut(); }, timeout);
        return () => { clearTimeout(timer); stop?.(); };
    }, [plan, timeout, timeOut, isBusyFor]);

    const changes = plan?.changes ?? [];
    const left = changes.filter(isOpen);
    const isReviewing = left.length > 0;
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
        canUndo: canUndo(plan),
        /** Why an agent may not close the view: the person is not done with it. Null when they are. */
        heldBecause: isReviewing ? 'A person is reviewing changes here.' : (canUndo(plan) ? 'A person can still undo changes here.' : null),
        /** "Could not save Ana Reyes", for saves that failed after their review had closed. */
        lost: ['save', 'undo'].map((verb) => [verb, lost.filter((each) => each.verb === verb).map(({ name }) => name).join(', ')])
            .filter(([, who]) => who).map(([verb, who]) => `Could not ${verb} ${who}`).join('. '),
        title: titleOf({ changes, left, routine, assistant }),
        toCheck,
        /** For every change still open: gone once one is left, which has its own Undo. */
        undoAllLabel: undoAllLabelOf(changes, left),
        routineLabel: `Keep ${routineWords(routine)}`,
        routineValue: routineValue(routine),
        result: isFinished ? (plan.isUndone ? undoneText(changes) : resultOf(changes)) : '',
        toneOf: (change, value) => fields[change.field].tone?.[value] ?? 'neutral',
        /** Why, with what else keeping it does; or what became of the change. Empty when there is nothing to say. */
        reasonOf: (change) => {
            if (change.state === 'outdated') return `Out of date. This changed to ${valueOf(change) ?? 'Not set'}.`;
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
