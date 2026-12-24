import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { announce } from '@ui-sdk/core';
import {
    count, FAILURES, isOpen, isUndoDue, leftOutText, newsOf, plural, readPlan, resultOf, routineValue, routineWords, titleOf, undoAllLabelOf, undoneText, unseen, valueIn, viewOf,
} from './agentReviewPlan';
import { assistantName } from './assistantName';
import { CUT_OFF_LIMIT, isCutOff, isLayoutMoving, watchCutOff } from './pageWidth';
import { hasDraft, isFocusNowhere, isPageOutOfSight, isPersonBusy, isTypedIn, LOOK_EVERY, oncePersonIsFree, watchTyping } from './personBusy';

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

/** What comes this soon after a person pressed to see the review is their press still, unless they have gone on to something else. */
const PRESS_LASTS = 1000;

/** How long a save may take before the person hears it may not have saved, and the next plan no longer waits for it. */
const SAVE_LIMIT = 30 * 1000;

const pick = (record, keys) => Object.fromEntries(keys.map((key) => [key, valueIn(record, key)]));
const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);
const watched = (change, fields) => fields[change.field].watches ?? [change.field];

/**
 * Brings each change up to what the page holds now. An open one goes out of
 * date when its value changed, and goes when its record left the page. A kept
 * one is left out of Undo once the page holds something else. An Undo counts as
 * done once it was sent and the page shows the old value, and one still waiting
 * for its save goes when its record left.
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
        if (isUndoDue(change) && !subjects.some(({ id }) => id === change.record)) return put({ state: 'gone' });
        const now = pick(record, watched(change, fields));
        const isNew = change.after && same(change.after, now);
        if (change.state === 'undoing' || (change.state === 'restored' && !change.isDone)) {
            if (!isNew && !same(change.before, now)) return put({ state: 'kept', isEdited: true, isReplaced: true });
            const state = !isNew && change.isSent ? 'restored' : 'undoing';
            const isDone = state === 'restored' && Boolean(change.isAnswered);
            return state === change.state && isDone === Boolean(change.isDone) ? change : put({ state, isDone });
        }
        if (change.state !== 'kept' || change.isReplaced) return change;
        // Neither value: someone else's, whatever it turns to later.
        if (!isNew && !same(change.before, now)) return put({ isEdited: true, isReplaced: true });
        if (change.isEdited) return change;
        // The page may take a moment to show what it is saving.
        if (isNew) return change.hasLanded ? change : put({ hasLanded: true });
        return change.hasLanded ? put({ isEdited: true }) : change;
    });
    return differs ? next : changes;
};

/** Whether the last review saved something that Undo can still put back. */
const canUndo = (plan) => Boolean(plan) && !plan.isUndone && !plan.changes.some(isOpen) && plan.changes.some((change) => change.state === 'kept' && !change.isEdited);

/** What a review that has been undone, all or in part, says of itself. An Undo that failed leaves the rest of them on their way. */
const undoNewsOf = (plan) => {
    if (!plan || plan.changes.some(isOpen)) return '';
    if (plan.isUndone) return undoneText(plan.changes);
    return count(plan.changes, 'undoing') + count(plan.changes, 'restored') > 0 ? resultOf(plan.changes) : '';
};

/**
 * Lets a person review several of an agent's changes together. Give the result
 * to `AgentReviewStatus`, which takes the agent's plan, and to the table and
 * `ReviewList`; the plan itself picks which of the two draws it.
 *
 * What a person presses is drawn at once. Everything else goes through one
 * gate: a plan that arrives, a save that fails late, a record that changes, a
 * table that leaves and the time running out all wait while the person types
 * or has something open, and then draw where things stand by then. Only their
 * own press takes focus from a field.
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
 * @param {(id: string, record: object) => void | Promise<unknown>} options.onSave a promise that rejects, or a throw, puts the change back to decide; the page puts its own value back. An Undo of the same record waits for the promise. The next plan does too, for 30 seconds; then the person hears it may not have saved
 * @param {string[]} [options.tableIds] the records in the one table on screen. While that table is cut off, as on a phone, the review is in the list instead, where the page has a Frame with `ReviewList` in its `panel`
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
    // What the page is still saving, by change id. An Undo pressed in the meantime waits here for its save.
    const sending = useRef(new Map());
    // Saves that failed with no review left to put them back in.
    const [lost, setLost] = useState([]);
    // The names a plan opened without, since a save of theirs hangs. The agent reads them until its next plan.
    const [leftOut, setLeftOut] = useState([]);
    const [, redraw] = useReducer((times) => times + 1, 0);
    /** Shows the Flag about saves that hang again, after a person closed it. */
    const remind = useCallback((saves) => {
        setLost((all) => [...all, ...saves.map(({ late }) => late).filter((late) => !all.includes(late))]);
    }, []);
    const isHanging = (change) => [...sending.current.values()].some((each) => each.late && each.change.record === change.record);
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
        const { id, onlyIfLost, isPanelOpening } = goTo.current;
        goTo.current = null;
        clearTimeout(settling.current);
        const panel = panelRef.current;
        const box = () => (panel?.open ? document.getElementById(panel.panelId) : null);
        // A floating Panel takes focus itself when what had it is replaced.
        const isLost = () => isFocusNowhere() || document.activeElement === box();
        // The list has closed: to the chat it took the Panel from, or to the page.
        const find = () => (id === 'panel' && box() ? box() : nodes.current.get(id === 'panel' ? 'page' : id));
        // One still sliding in would scroll the page sideways after it.
        if (!onlyIfLost || isLost()) find()?.focus({ preventScroll: isPanelOpening });
        else settling.current = setTimeout(() => { if (isLost()) find()?.focus(); }, FOCUS_SETTLES);
    });
    /** Where a person picks the review up again: the first change left, or the result. */
    const placeToGo = useCallback(() => nodes.current.get(drawn.current?.changes.find(isOpen)?.id ?? 'result'), []);
    const refFor = useCallback((id) => (node) => { if (node) nodes.current.set(id, node); else nodes.current.delete(id); }, []);

    // What waits for the person: a plan that arrived, and a drawing that is behind.
    const waiting = useRef(null);
    const [isWaiting, setIsWaiting] = useState(false);
    // The last plan went before the person could decide on any of it.
    const [noLongerApplies, setNoLongerApplies] = useState(false);
    const catching = useRef(null);
    const going = useRef(null);
    // When the person pressed to see the review, until they press or type anything else, or are in a field.
    const askedAt = useRef(-Infinity);
    const isAsked = () => Date.now() - askedAt.current < PRESS_LASTS && !isTypedIn(document.activeElement);
    useEffect(() => {
        const forget = () => { askedAt.current = -Infinity; };
        ['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, forget, true));
        return () => ['pointerdown', 'keydown'].forEach((type) => document.removeEventListener(type, forget, true));
    }, []);
    // When the wait for the next decision last began.
    const waitsSince = useRef(0);
    useEffect(() => () => { clearTimeout(settling.current); waiting.current?.stop(); catching.current?.(); going.current?.(); sending.current.forEach(({ timer }) => clearTimeout(timer)); }, []);

    // How far an Undo has come, as last said.
    const undoSaid = useRef('');

    /**
     * Draws where the plan stands, and says `say`, what is new and how many are left.
     * `press` is a person's own, with the change it was on. It moves focus to the next
     * change; anything else moves focus only when it was lost.
     */
    const draw = useCallback(({ say = '', press = null } = {}) => {
        const next = truth.current;
        const was = drawn.current;
        if (next === was) return;
        const isNew = next?.id !== was?.id;
        const left = next?.changes.filter(isOpen) ?? [];
        // The table's buttons go, and focus may stay where it was, so nothing else would say it.
        const moved = next && !isNew && next.view !== was.view ? 'Moved to a list.' : '';
        // A failure is said again with the move, which would otherwise talk over it.
        const before = moved ? was.changes.map((change) => ({ ...change, hasFailed: false, hasUndoFailed: false })) : was?.changes;
        const news = !next || isNew || next.isUndone ? '' : newsOf(before, next.changes);
        if (next && next.view !== was?.view) next.takesFocus = Boolean(press) || isFocusNowhere();
        drawn.current = next;
        setPlan(next);
        if (!next) goTo.current = { id: was.view === 'list' ? 'panel' : 'page', onlyIfLost: true };
        else if (press || say || news || moved || isNew) {
            if (isNew) announce(`${plural(left.length)} from ${assistant} to check. Nothing is saved yet.`);
            else if (!next.isUndone) {
                undoSaid.current = undoNewsOf(next);
                announce([news, moved, say, left.length ? `${left.length} left.` : resultOf(next.changes)].filter(Boolean).join(' '));
            }
            const at = next.changes.findIndex((change) => change.id === press?.from);
            const to = left.find((change) => next.changes.indexOf(change) > at) ?? left[0];
            // A Panel that opens takes focus itself.
            const isPanelOpening = next.view === 'list' && was?.view !== 'list';
            goTo.current = { id: to?.id ?? 'result', onlyIfLost: !press || isPanelOpening, isPanelOpening };
        }
    }, [assistant]);

    // Said once it holds still: on most pages an Undo is done as soon as it is pressed.
    const undoNews = undoNewsOf(plan);
    useEffect(() => {
        const timer = setTimeout(() => {
            if (undoNews && undoNews !== undoSaid.current) announce(undoNews);
            undoSaid.current = undoNews;
        }, undoNews ? FOCUS_SETTLES : 0);
        return () => clearTimeout(timer);
    }, [undoNews]);

    /** Draws what no press did, once the person is free. */
    const catchUp = useCallback(() => {
        const isBusy = () => isBusyFor(truth.current?.view);
        if (!isBusy()) { draw(); return; }
        catching.current ??= oncePersonIsFree(() => { catching.current = null; draw(); }, isBusy);
        // The chat over the page says how many are left as it changes.
        redraw();
    }, [draw, isBusyFor]);

    /**
     * Where changes would show now: their table may have come or gone while they waited. In the list
     * too when the table is cut off, since Keep and Undo are at its end, if there is a Panel for it.
     */
    const viewNow = useCallback((changes) => {
        const view = viewOf(changes.filter((change) => change.state !== 'gone'), latest.current.tableIds);
        return view === 'table' && panelRef.current && isCutOff(nodes.current.get('page')) ? 'list' : view;
    }, []);

    /** Whether the table is cut off only until something has slid out of its way, so it is too soon to tell where changes would show. */
    const turningLooks = useRef(0);
    const isTurning = useCallback((changes) => {
        const table = nodes.current.get('page');
        if (viewNow(changes) !== 'list' || !isCutOff(table) || !isLayoutMoving(table)) { turningLooks.current = 0; return false; }
        turningLooks.current += 1;
        return turningLooks.current * LOOK_EVERY <= CUT_OFF_LIMIT;
    }, [viewNow]);

    /** Lets go of a plan with nothing left to decide, so the agent can hand over the next one. */
    const drop = useCallback(() => {
        waiting.current?.stop();
        waiting.current = null;
        setIsWaiting(false);
        setNoLongerApplies(true);
        announce(`The changes from ${assistant} no longer apply. Nothing was saved.`);
    }, [assistant]);

    /** Opens a plan, checked against the page as it is now. */
    const show = useCallback((next) => {
        // A second save of a record whose first one hangs could overtake it.
        const offered = compare(next.changes, latest.current).filter(isOpen);
        const changes = compare(next.changes, latest.current).filter((change) => !isHanging(change));
        const names = offered.filter(isHanging).map(({ name }) => name);
        setLeftOut(names);
        // The Flag about those saves says who, and reads it out, even one the person had closed.
        if (names.length) remind([...sending.current.values()].filter(({ late, change }) => late && names.includes(change.name)));
        waiting.current = null;
        setIsWaiting(false);
        if (!changes.some(isOpen)) {
            if (!names.length) drop();
            return;
        }
        truth.current = { id: {}, changes, view: viewNow(changes), takesFocus: isFocusNowhere() };
        draw({ press: isAsked() ? {} : null });
    }, [draw, drop, viewNow, remind]);

    const actions = useMemo(() => {
        const now = () => latest.current;
        const put = (changes, more) => { truth.current = { ...truth.current, changes, isUndone: false, ...more }; };
        /** Changes one change of the plan by what a save came to, which draws once the person is free. */
        const settle = (id, more) => {
            if (!truth.current?.changes.some((change) => change.id === id)) return;
            put(truth.current.changes.map((change) => (change.id === id ? { ...change, ...more } : change)), { isUndone: truth.current.isUndone && !more.hasUndoFailed });
            catchUp();
        };
        /** Open both in truth and in what is drawn: a press decides only what the person was shown as open. */
        const isOffered = (change, index) => isOpen(change) && isOpen(drawn.current.changes[index]);
        const isHere = (change) => now().subjects.some(({ id }) => id === change.record);

        /** Hands one record to the page, and takes back what came of it. */
        const send = (verb, change, value) => {
            const { id, record, name } = change;
            const settled = () => {
                const entry = sending.current.get(id);
                sending.current.delete(id);
                clearTimeout(entry.timer);
                if (entry.late) setLost((all) => all.filter((each) => each !== entry.late));
                return entry;
            };
            const landed = () => {
                const { isUndoWaiting, change: current } = settled();
                if (isUndoWaiting) undoOne(current);
                else if (verb === 'undo') settle(id, { isAnswered: true });
            };
            const failed = () => {
                const { isUndoWaiting, change: current } = settled();
                // It was undone before it was saved, so nothing is left to undo.
                if (isUndoWaiting) { settle(id, { isSent: true, isAnswered: true }); return; }
                // Someone has set another value since, which is what the page keeps.
                const { isReplaced = false } = compare([current], now())[0];
                if (!truth.current?.changes.some((each) => each.id === id)) { if (!isReplaced) setLost((all) => [...all, { verb, name }]); }
                else if (verb === 'save') settle(id, isReplaced ? { state: 'outdated' } : { state: isHere(current) ? 'open' : 'gone', hasFailed: true, isEdited: false, isRollingBack: true });
                else settle(id, { state: 'kept', hasUndoFailed: !isReplaced, isEdited: isReplaced, isReplaced, hasLanded: false });
            };
            const entry = { change, isUndoWaiting: false };
            sending.current.set(id, entry);
            // It stays in `sending`, so an Undo still goes after it, however late that is.
            entry.timer = setTimeout(() => { entry.late = { verb: 'late', name }; setLost((all) => [...all, entry.late]); }, SAVE_LIMIT);
            try {
                const answer = now().onSave(record, value);
                if (typeof answer?.then === 'function') answer.then(landed, failed);
                else landed();
            } catch {
                failed();
            }
        };
        /** Puts one value back, unless it was edited or its record left since. */
        const undoOne = (change) => {
            if (change.state === 'gone' || !isHere(change)) settle(change.id, { state: 'gone' });
            else if (change.isEdited) settle(change.id, { state: 'kept', isEdited: true });
            else {
                settle(change.id, { isSent: true });
                send('undo', { ...change, isSent: true }, { ...now().records[change.record], ...change.before });
            }
        };

        const keep = (which, say, from) => {
            const saves = [];
            const changes = truth.current.changes.map((change, index) => {
                if (!isOffered(change, index) || !which(change)) return change;
                const record = now().records[change.record] ?? {};
                const isStillShown = change.isRollingBack && valueIn(record, change.field) === change.to;
                if (valueIn(record, change.field) !== change.from && !isStillShown) return { ...change, state: 'outdated' };
                const { apply = (row, to) => ({ ...row, [change.field]: to }) } = now().fields[change.field];
                const value = apply(record, change.to);
                const keys = watched(change, now().fields);
                const kept = {
                    ...change, state: 'kept', before: isStillShown ? change.before : pick(record, keys), after: pick(value, keys),
                    hasLanded: false, isEdited: false, isReplaced: false, hasFailed: false, isRollingBack: false, hasUndoFailed: false,
                };
                saves.push({ change: kept, value });
                return kept;
            });
            put(changes);
            draw({ say: saves.length ? say(saves.map(({ change }) => change)) : '', press: { from } });
            saves.forEach(({ change, value }) => send('save', change, value));
        };

        const leave = (which, { say = '', press } = {}) => {
            const isLeft = (change, index) => isOffered(change, index) && which(change);
            const isAny = truth.current.changes.some(isLeft);
            put(truth.current.changes.map((change, index) => (isLeft(change, index) ? { ...change, state: 'undone' } : change)));
            draw({ say: isAny ? say : '', press });
        };
        // A failure that came while they were busy shows before anything closes over it.
        const end = (press, finish) => {
            const isNewFailure = truth.current?.id === drawn.current?.id && Object.values(FAILURES).some((test) => unseen(test, drawn.current?.changes ?? [], truth.current?.changes ?? []).length);
            if (isNewFailure) draw({ press });
            else finish();
        };
        const clear = () => { truth.current = null; draw(); };

        return {
            keep: (change) => keep(({ id }) => id === change.id, () => `Kept ${change.to} for ${change.name}.`, change.id),
            undo: (change) => leave(({ id }) => id === change.id, { say: `Left ${change.name} as it was.`, press: { from: change.id } }),
            keepRoutine: () => keep((change) => !change.needsLook, (kept) => `Kept ${routineWords(kept)}.`),
            undoAll: () => leave(() => true, { press: {} }),
            /** Leaves the rest as it was. The result stays while there is something to undo, until it is closed too. */
            close: () => end({}, () => {
                const changes = truth.current?.changes ?? [];
                if (changes.some(isOpen) && count(changes, 'kept')) leave(() => true, { press: {} });
                else clear();
            }),
            /** Nobody pressed anything for a while: an open review ends, and a finished one closes. */
            timeOut: () => {
                const changes = truth.current?.changes ?? [];
                if (changes.some(isOpen) || !isPageOutOfSight()) { end(null, () => (changes.some(isOpen) ? leave(() => true, { say: 'Nobody answered in time.' }) : clear())); return; }
                // Behind a chat, what failed since they last saw the review is told in a Flag.
                const failed = Object.entries(FAILURES).flatMap(([verb, test]) => unseen(test, drawn.current.changes, changes).map(({ name }) => ({ verb, name })));
                if (failed.length) setLost((all) => [...all, ...failed]);
                clear();
            },
            /** Puts back the values from before the review, except any edited since. One still being saved is put back once that is done. */
            undoSaved: () => {
                const undos = [];
                const changes = truth.current.changes.map((change, index) => {
                    // Its save failed before they saw that, so the old value is already there.
                    if (isOpen(change) && !isOpen(drawn.current.changes[index])) return { ...change, state: 'undoing', isSent: true, isAnswered: true };
                    if (change.state !== 'kept') return change;
                    const undo = change.isEdited ? change : { ...change, state: isHere(change) ? 'undoing' : 'gone', isSent: false, isAnswered: false, isDone: false, hasUndoFailed: false };
                    undos.push(undo);
                    return undo;
                });
                put(changes, { isUndone: !changes.some(isOpen) });
                draw({ press: {} });
                undos.forEach((change) => {
                    const saving = sending.current.get(change.id);
                    if (saving) Object.assign(saving, { change, isUndoWaiting: true });
                    else undoOne(change);
                });
                remind([...sending.current.values()].filter(({ late, change }) => late && isUndoDue(change)));
            },
            /** Takes the person to the review once nothing covers it. The AI chat calls it as it closes. */
            goToReview: () => {
                askedAt.current = Date.now();
                waitsSince.current = Date.now();
                // One that waits opens by itself, and takes focus for the same press.
                if (waiting.current) return;
                going.current?.();
                going.current = oncePersonIsFree(
                    () => { if (isAsked()) placeToGo()?.focus(); },
                    () => isAsked() && isBusyFor(drawn.current?.view),
                );
            },
            /** Clears the failures that came after a review had closed. */
            dismissLost: () => setLost((all) => all.filter(({ verb }) => verb === 'late')),
            dismissUnsure: () => setLost((all) => all.filter(({ verb }) => verb !== 'late')),
            propose: (given) => {
                if (truth.current?.changes.some(isOpen)) throw new Error('A person is already reviewing a plan. Wait until they finish.');
                if (waiting.current) {
                    // It may still come back to decide: that save can fail, or leave the value as the plan found it.
                    const open = waiting.current.changes.filter(isOpen);
                    if (open.every(isHanging)) throw new Error(`A plan is already waiting, and an earlier save for ${open.map(({ name }) => name).join(', ')} has not finished. The person can decide only once it has. Try again later.`);
                    throw new Error('A plan is already waiting for the person. Wait until they have answered it.');
                }
                if (canUndo(truth.current)) {
                    throw new Error(`The person can still undo what the last review saved. Hand this plan over again once they close that, or after ${Math.ceil(timeout / 60000)} minutes, when it closes by itself.`);
                }
                const next = readPlan(given, now());
                const hanging = next.changes.filter(isHanging);
                if (hanging.length) throw new Error(`An earlier save has not finished for ${hanging.map(({ name }) => name).join(', ')}. Leave them out.`);
                setLeftOut([]);
                setNoLongerApplies(false);
                // An Undo that fails in the meantime is theirs to try again first.
                const isBusy = () => canUndo(truth.current) || canUndo(drawn.current) || [...sending.current.values()].some(({ late }) => !late) || isBusyFor(viewNow((waiting.current ?? next).changes)) || isTurning((waiting.current ?? next).changes);
                if (isBusy()) {
                    waiting.current = { changes: next.changes, stop: oncePersonIsFree(() => show(waiting.current), isBusy) };
                    setIsWaiting(true);
                    return `The person is busy, or the page is still saving, so the plan is waiting. ${plural(next.changes.length)} will show when they finish. Nothing is saved until they keep it. If the page changes so that none of it applies, the plan is dropped and noLongerApplies turns true.`;
                }
                show(next);
                return `The person is reviewing ${plural(next.changes.length)}. Nothing is saved until they keep it.`;
            },
        };
    }, [draw, catchUp, show, viewNow, isTurning, isBusyFor, remind, placeToGo, timeout]);

    // The table may stop fitting at any time, such as when a tablet is turned.
    const isTableOpen = plan?.view === 'table' && plan.changes.some(isOpen);
    const [isTooWide, setIsTooWide] = useState(false);
    useEffect(() => {
        const table = isTableOpen && nodes.current.get('page');
        if (!table) return undefined;
        const stop = watchCutOff(table, setIsTooWide);
        return () => { stop(); setIsTooWide(false); };
    }, [isTableOpen]);

    // An edit on the page wins over the plan, open or waiting.
    useEffect(() => {
        const now = latest.current;
        if (waiting.current) {
            const { changes } = waiting.current;
            waiting.current.changes = compare(changes, now);
            // One behind a save that hangs is still open, since that save may fail.
            if (!waiting.current.changes.some(isOpen)) drop();
            else if (waiting.current.changes !== changes) redraw();
        }
        sending.current.forEach((each) => {
            const [change] = compare([each.change], now);
            // What the Flag advises may differ now, with no plan left to draw it.
            if (isUndoDue(each.change) !== isUndoDue(change)) redraw();
            each.change = change;
        });
        const open = truth.current;
        if (!open) return;
        const changes = compare(open.changes, now);
        // Its table left the screen, or no longer fits it, so the rest is reviewed in the list. It stays there: a review
        // moves only when it has to. Until it is drawn there, a table that fits again keeps it.
        const { view: shown } = drawn.current?.id === open.id ? drawn.current : open;
        const fitting = isTooWide && panelRef.current ? 'list' : viewOf(changes.filter(isOpen), now.tableIds);
        const view = shown === 'table' && changes.some(isOpen) ? fitting : open.view;
        if (changes === open.changes && view === open.view) return;
        truth.current = { ...open, changes, view };
        catchUp();
    }, [records, subjects, tableIds, plan, isTooWide, catchUp, drop]);

    // Each decision starts the wait again, and so does coming back to a page that was out of sight. A finished
    // review runs out there too: nothing is left to decide, and it holds back the agent's next plan.
    const { timeOut } = actions;
    useEffect(() => {
        if (!plan) return undefined;
        waitsSince.current = Date.now();
        let wasFree = true;
        const timer = setInterval(() => {
            const isOver = !truth.current?.changes.some(isOpen);
            const isAway = isPageOutOfSight();
            if (isAway && !isOver) waitsSince.current = Date.now();
            if (Date.now() - waitsSince.current < timeout) return;
            const isFree = isAway || !isBusyFor(plan.view);
            if (isFree && wasFree) { clearInterval(timer); timeOut(); }
            wasFree = isFree;
        }, Math.min(LOOK_EVERY, timeout));
        return () => clearInterval(timer);
    }, [plan, timeout, timeOut, isBusyFor]);

    const changes = plan?.changes ?? [];
    const left = changes.filter(isOpen);
    const isReviewing = left.length > 0;
    const routine = left.filter((change) => !change.needsLook);
    const toCheck = left.length - routine.length;
    const isFinished = plan !== null && !isReviewing;
    const saved = count(changes, 'kept');
    const lostBy = (verb) => lost.filter((each) => each.verb === verb).map(({ name }) => name).join(', ');
    // As things stand now, which is ahead of what is drawn while something covers the page.
    const toDecide = (waiting.current ? waiting.current.changes.filter((change) => !isHanging(change)) : truth.current?.changes ?? []).filter(isOpen).length;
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
        /** The last plan was dropped, since every value in it had changed before the person could decide. */
        noLongerApplies,
        /** For `AiChat`'s `pageNotice`: that changes wait on the page the chat is over. Null with none left to decide. */
        notice: toDecide > 0 ? { text: `Review ${plural(toDecide)}`, announcement: `${plural(toDecide)} to check on the page.`, onClick: actions.goToReview } : null,
        isReviewing,
        isFinished,
        saved,
        canUndo: canUndo(plan),
        /** Why an agent may not close the view: the person is not done with it. Null when they are. */
        heldBecause: isReviewing ? 'A person is reviewing changes here.' : (canUndo(plan) ? 'A person can still undo changes here.' : null),
        /** "Could not save Ana Reyes", for saves that failed after their review had closed. */
        lost: ['save', 'undo'].map((verb) => [verb, lostBy(verb)]).filter(([, who]) => who).map(([verb, who]) => `Could not ${verb} ${who}`).join('. '),
        /** "Changes for Ana Reyes may not have saved", while a save hangs. */
        unsure: lostBy('late') && `Changes for ${lostBy('late')} may not have saved`,
        /** An Undo waits behind a save that hangs, and leaving the page would drop it. As the plan on screen has it, so the result never says otherwise. */
        isUndoHeld: [...sending.current.values()].some(({ late, change }) => late && isUndoDue(changes.find(({ id }) => id === change.id) ?? change)),
        /** The names the last plan opened without, since a save of theirs hangs. */
        leftOut,
        /** The same for the person, while those saves still hang. */
        leftOutText: leftOutText(leftOut.filter((name) => [...sending.current.values()].some(({ late, change }) => late && change.name === name))),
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
            if (!isOpen(change)) return '';
            return [
                change.hasFailed ? 'Could not save. Try again' : '',
                change.why,
                fields[change.field].alsoDoes?.(records[change.record] ?? {}, change.to),
            ].filter(Boolean).join('. ');
        },
        refFor,
        /** The first change left, the result, or the page's table once neither is there. */
        placeToGo: () => placeToGo() ?? nodes.current.get('page') ?? null,
        panelRef,
    };
};
