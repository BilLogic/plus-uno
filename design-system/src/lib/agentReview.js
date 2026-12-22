import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assistantName } from './assistantName';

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

/** How long a review waits for the next decision. The same 5 minutes as a single question. */
const TIMEOUT = 5 * 60 * 1000;

const plural = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`;
/** The value every routine change shares, or "routine changes" when they differ. */
const routineValue = (routine) => {
    const values = new Set(routine.map((change) => change.to));
    return values.size === 1 ? [...values][0] : 'routine changes';
};
/** "6 Present". */
const routineWords = (routine) => `${routine.length} ${routineValue(routine)}`;
const valueIn = (record, field) => record?.[field] ?? null;
const pick = (record, keys) => Object.fromEntries(keys.map((key) => [key, valueIn(record, key)]));
const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);
const watched = (change, fields) => fields[change.field].watches ?? [change.field];
const isOpen = (change) => change.state === 'open';
const count = (changes, state) => changes.filter((change) => change.state === state).length;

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
    return { changes, view: changes.every((change) => tableIds.includes(change.record)) ? 'table' : 'list' };
};

/** What a review is called while it is open, and in the list after. */
const titleOf = ({ changes, left, routine, assistant }) => {
    if (!left.length) return `Changes from ${assistant}`;
    return !routine.length && left.length < changes.length ? `${left.length} left to check` : `${plural(left.length)} from ${assistant}`;
};

/** What a finished review says. */
const resultOf = (changes) => {
    const [saved, left, stale] = ['kept', 'undone', 'outdated'].map((state) => count(changes, state));
    if (!saved && !stale) return 'Nothing was changed.';
    return [
        saved ? `${plural(saved)} saved.` : 'No changes saved.',
        left ? `${left} left as ${left === 1 ? 'it was' : 'they were'}.` : '',
        stale ? `${stale} you changed yourself.` : '',
    ].filter(Boolean).join(' ');
};

/** What a finished review says once it has been undone. */
const undoneText = (changes) => {
    const [undone, edited] = [count(changes, 'restored'), count(changes, 'kept')];
    return [
        undone ? `${plural(undone)} undone.` : 'Nothing to undo.',
        edited ? `${edited} you changed since ${edited === 1 ? 'stays' : 'stay'} as you set ${edited === 1 ? 'it' : 'them'}.` : '',
    ].filter(Boolean).join(' ');
};

/** Marks what a person changed: an open change goes out of date, and a kept one is left out of Undo. */
const compare = (changes, records, fields) => {
    let differs = false;
    const next = changes.map((change) => {
        const record = records[change.record];
        const put = (more) => { differs = true; return { ...change, ...more }; };
        if (isOpen(change) && valueIn(record, change.field) !== change.from) return put({ state: 'outdated' });
        if (change.state !== 'kept' || change.isEdited) return change;
        const holds = same(change.after, pick(record, watched(change, fields)));
        // The page may take a moment to show a value it is saving.
        if (!change.hasLanded) return holds ? put({ hasLanded: true }) : change;
        return holds ? change : put({ isEdited: true });
    });
    return differs ? next : changes;
};

/**
 * Lets a person review several of an agent's changes together. Give the result
 * to `AgentReviewStatus`, which takes the agent's plan, and to the table and
 * `ReviewList`; the plan itself picks which of the two draws it.
 *
 * Every function here answers for a person, so a control that calls one sits
 * inside `data-agent-hidden`: an agent can neither read it nor press it.
 *
 * @param {object} options
 * @param {Record<string, { options: string[], isRoutine?: (change: { from: string | null, to: string }) => boolean, watches?: string[], apply?: (record: object, to: string) => object, tone?: Record<string, string> }>} options.fields
 *   What a review may hold. `isRoutine` is the design system's rule, and a field without one always needs a look. `apply` returns the record with the new value, and `watches` names every key it may touch.
 * @param {{ id: string, name: string, where?: string }[]} options.subjects each record's name, in the page's order; `where` says which page or table, when there are several
 * @param {Record<string, object>} options.records the values now, by record id
 * @param {(id: string, record: object) => void} options.onSave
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

    // Focus moves once the change has drawn: to a change's name, or to the result.
    const nodes = useRef(new Map());
    const goTo = useRef(null);
    useEffect(() => {
        if (!goTo.current) return;
        nodes.current.get(goTo.current)?.focus();
        goTo.current = null;
    });
    const refFor = useCallback((id) => (node) => { if (node) nodes.current.set(id, node); else nodes.current.delete(id); }, []);

    /** Draws the changes, says what happened and how many are left, and moves focus when a person's press did it. */
    const settle = useCallback((changes, what, focusFrom) => {
        const left = changes.filter(isOpen);
        const next = { ...latest.current.plan, changes, isUndone: false };
        latest.current.plan = next;
        setPlan(next);
        setSaid([what, left.length ? `${left.length} left.` : resultOf(changes)].filter(Boolean).join(' '));
        if (focusFrom === undefined) return;
        const at = changes.findIndex((change) => change.id === focusFrom);
        goTo.current = (left.find((change) => changes.indexOf(change) > at) ?? left[0])?.id ?? 'result';
    }, []);

    const actions = useMemo(() => {
        const now = () => latest.current;

        const keep = (which, what, focusFrom) => {
            const working = { ...now().records };
            const saves = [];
            const changes = now().plan.changes.map((change) => {
                if (!isOpen(change) || !which(change)) return change;
                const record = working[change.record] ?? {};
                if (valueIn(record, change.field) !== change.from) return { ...change, state: 'outdated' };
                const { apply = (row, to) => ({ ...row, [change.field]: to }) } = now().fields[change.field];
                const after = apply(record, change.to);
                const keys = watched(change, now().fields);
                working[change.record] = after;
                saves.push([change.record, after]);
                return { ...change, state: 'kept', before: pick(record, keys), after: pick(after, keys), hasLanded: false, isEdited: false };
            });
            settle(changes, what, focusFrom);
            saves.forEach((save) => now().onSave(...save));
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
                    const record = working[change.record];
                    if (change.state !== 'kept' || change.isEdited || !same(change.after, pick(record, watched(change, now().fields)))) return change;
                    working[change.record] = { ...record, ...change.before };
                    saves.push([change.record, working[change.record]]);
                    return { ...change, state: 'restored' };
                });
                const next = { ...now().plan, changes, isUndone: true };
                latest.current.plan = next;
                setPlan(next);
                setSaid(undoneText(changes));
                goTo.current = 'result';
                saves.forEach((save) => now().onSave(...save));
            },
            propose: (given) => {
                if (now().plan?.changes.some(isOpen)) throw new Error('A person is already reviewing a plan. Wait until they finish.');
                const next = readPlan(given, now());
                latest.current.plan = next;
                setPlan(next);
                setSaid(`${plural(next.changes.length)} from ${assistant} to check. Nothing is saved yet.`);
                return `The person is reviewing ${plural(next.changes.length)}. Nothing is saved until they keep it.`;
            },
        };
    }, [settle, assistant]);

    // A person's edit wins over the plan.
    useEffect(() => {
        const { plan: open } = latest.current;
        if (!open || open.isUndone) return;
        const changes = compare(open.changes, records, latest.current.fields);
        if (changes === open.changes) return;
        const stale = changes.filter((change, index) => change.state === 'outdated' && isOpen(open.changes[index]));
        if (stale.length) settle(changes, `${stale.map((change) => change.name).join(', ')} is out of date, because you changed it.`);
        else setPlan((was) => ({ ...was, changes }));
    }, [records, plan, settle]);

    const changes = plan?.changes ?? [];
    const left = changes.filter(isOpen);
    const isReviewing = left.length > 0;

    // Nobody answers for a while: nothing more is saved. Each decision starts the wait again.
    const { timeOut } = actions;
    useEffect(() => {
        if (!isReviewing) return undefined;
        const timer = setTimeout(timeOut, timeout);
        return () => clearTimeout(timer);
    }, [isReviewing, plan, timeout, timeOut]);

    const routine = left.filter((change) => !change.needsLook);
    const toCheck = left.length - routine.length;
    const isFinished = plan !== null && !isReviewing;
    const saved = count(changes, 'kept');
    return {
        ...actions,
        /** Every change, those that need a look first. */
        changes,
        left,
        routine,
        /** `table`, `list`, or null with nothing to review. */
        view: plan?.view ?? null,
        isReviewing,
        isFinished,
        saved,
        canUndo: isFinished && saved > 0 && !plan.isUndone,
        title: titleOf({ changes, left, routine, assistant }),
        toCheck,
        routineLabel: `Keep ${routineWords(routine)}`,
        routineValue: routineValue(routine),
        result: isFinished ? (plan.isUndone ? undoneText(changes) : resultOf(changes)) : '',
        said,
        /** The value a record holds now, for a change. */
        valueOf: (change) => valueIn(records[change.record], change.field),
        toneOf: (change, value) => fields[change.field].tone?.[value] ?? 'neutral',
        /** Also what keeping it does, when it does more than the value says. */
        reasonOf: (change) => [change.why, fields[change.field].alsoDoes?.(records[change.record] ?? {}, change.to)].filter(Boolean).join('. '),
        refFor,
    };
};
