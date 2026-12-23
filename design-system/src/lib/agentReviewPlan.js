/**
 * Reads the plan an agent hands over, and words what a person reads and hears
 * about it. `agentReview.js` holds the decisions.
 */

export const plural = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`;
/** The value every routine change shares, or null when they differ. */
export const routineValue = (routine) => {
    const values = new Set(routine.map((change) => change.to));
    return values.size === 1 ? [...values][0] : null;
};
/** "6 Present". */
export const routineWords = (routine) => `${routine.length} ${routineValue(routine) ?? 'routine changes'}`;
export const valueIn = (record, field) => record?.[field] ?? null;
const names = (changes) => changes.map((change) => change.name).join(', ');
export const isOpen = (change) => change.state === 'open';
export const count = (changes, state) => changes.filter((change) => change.state === state).length;

/** In the table when every change is a row of it, else in the list. */
export const viewOf = (changes, tableIds = []) => (changes.every((change) => tableIds.includes(change.record)) ? 'table' : 'list');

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
export const titleOf = ({ changes, left, routine, assistant }) => {
    if (!left.length) return `Changes from ${assistant}`;
    return !routine.length && left.length < changes.length ? `${left.length} left to check` : `${plural(left.length)} from ${assistant}`;
};

/** "all" would seem to reach what is already kept, so once there is a decision it says how many others. */
export const undoAllLabelOf = (changes, left) => {
    if (left.length < 2) return null;
    const isDecided = changes.some((change) => change.state === 'kept' || change.state === 'undone' || change.state === 'undoing' || change.state === 'restored');
    return isDecided ? `Undo the other ${left.length}` : 'Undo all';
};

/** The one answer to whether an Undo still waits for its save: the result and the Flag both read it. */
export const isUndoDue = (change) => change.state === 'undoing' && !change.isSent;

const NOT_HERE = 'no longer on this page';

/** Saved, but the page holds another value now: a person's edit since, or what the server made of it. */
const isChangedSince = (change) => change.state === 'outdated' || (change.state === 'kept' && change.isEdited);

/** Undone by the person, but not yet sent or not yet on the page. */
const waitingText = (undone, undoing) => undoing > 0 && (undone ? `${undoing} ${undoing === 1 ? 'is' : 'are'} waiting.` : `Undoing ${plural(undoing)}…`);

/** What a finished review says. */
export const resultOf = (changes) => {
    const [undone, undoing, left, gone] = ['restored', 'undoing', 'undone', 'gone'].map((state) => count(changes, state));
    const stale = changes.filter(isChangedSince).length;
    const saved = count(changes, 'kept') - changes.filter((change) => change.state === 'kept' && change.isEdited).length;
    if (!saved && !undone && !undoing && !stale && !gone) return 'Nothing was changed.';
    return [
        saved ? `${plural(saved)} saved.` : (!undone && !undoing && 'No changes saved.'),
        undone && `${undone} undone.`,
        waitingText(undone, undoing),
        left && `${left} left as ${left === 1 ? 'it was' : 'they were'}.`,
        stale && `${stale} changed since.`,
        gone && `${gone} ${NOT_HERE}.`,
    ].filter(Boolean).join(' ');
};

/** What a finished review says once it has been undone. */
export const undoneText = (changes) => {
    const [undone, undoing, edited, gone] = ['restored', 'undoing', 'kept', 'gone'].map((state) => count(changes, state));
    return [
        undone ? `${plural(undone)} undone.` : (!undoing && 'Nothing to undo.'),
        waitingText(undone, undoing),
        edited && `${edited} changed since ${edited === 1 ? 'stays as it is' : 'stay as they are'}.`,
        gone && `${gone} ${NOT_HERE}.`,
    ].filter(Boolean).join(' ');
};

/** Names every one that failed, since the first failure's words may still be on their way. */
const failedText = (verb, changes) => (changes.length ? `Could not ${verb} ${names(changes)}.` : '');
export const FAILURES = {
    save: (change) => Boolean(change.hasFailed) && (isOpen(change) || change.state === 'gone'),
    undo: (change) => Boolean(change.hasUndoFailed) && change.state === 'kept' && !change.isEdited,
};
/** Those that turned so since the plan was last drawn. */
export const unseen = (test, was, changes) => changes.filter((change, index) => test(change) && !test(was[index]));

/** Changes a plan opened without, because an earlier save of the same records has had no answer. */
export const leftOutText = (names) => (names.length ? `New changes for ${names.join(', ')} were left out.` : '');

/** What the page did to the plan since it was last drawn. */
export const newsOf = (was, changes) => {
    const stale = unseen((change) => change.state === 'outdated', was, changes);
    const gone = unseen((change) => change.state === 'gone', was, changes);
    return [
        ...Object.entries(FAILURES).map(([verb, test]) => failedText(verb, unseen(test, was, changes).length ? changes.filter(test) : [])),
        stale.length ? `${names(stale)} changed since, so ${stale.length === 1 ? 'that change is' : 'those changes are'} out of date.` : '',
        gone.length ? `${names(gone)} ${gone.length === 1 ? 'is' : 'are'} ${NOT_HERE}.` : '',
    ].filter(Boolean).join(' ');
};
