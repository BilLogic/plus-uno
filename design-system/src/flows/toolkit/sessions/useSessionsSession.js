import { useRef, useState } from 'react';

import { useFlagQueue } from '@/components';

import { SUPERVISOR, TUTOR_WEEKLY, signedUpSession, slotDays, takenFillIn } from '../fixtures.js';
import useSaves from '../../shared/useSaves.js';
import { actionLabel } from './SessionsTable.jsx';
import { isDecided, isLate, leaveTag, startOf } from './callOff.js';
import {
    dateLabel as labelOf, dateOf, monthDay, mondayOf, toDate, weekLabel as bandOf, weekdayOf, weekdaysOf, weekdaysOfDay,
} from './slotDates.js';


/**
 * The sessions a weekly slot adds to Mine once the tutor signs up: one on
 * each day it meets (`slotDays`, school breaks skipped), as many as its row
 * counts, each tagged New with a tip that says what the tutor signed up for.
 * Mine places only those its ranges reach.
 */
export const sessionsOfSlot = (slot) => {
    const tip = `You signed up for ${weekdaysOf(slot)}`;
    return slotDays(slot).map((day) => signedUpSession(slot, day, labelOf(dateOf(day)), tip));
};

/** "2 of 5" with one more tutor signed up: "3 of 5". */
const oneMore = (tutors) => {
    const [signed, needed] = tutors.split(' of ');
    return `${Number(signed) + 1} of ${needed}`;
};

/** "2 of 5" with every spot taken: "5 of 5". */
const allTaken = (tutors) => {
    const needed = tutors.split(' of ')[1];
    return `${needed} of ${needed}`;
};

/**
 * Mine with the sessions the tutor added: fill-ins they took, tagged Fill-in, and the
 * sessions of weekly slots they signed up for, tagged New. Each lands in every
 * range whose span holds its day (from the Monday of the range's first
 * session to its last session): in the week band of the same week, or in a
 * band of its own, in date order, when the tutor has nothing else that week.
 * The list orders each week's rows itself. A session the range already lists
 * stays as listed.
 */
export const withTaken = (mine, taken) => {
    if (!taken.length) return mine;
    return Object.fromEntries(Object.entries(mine).map(([range, weeks]) => {
        const days = weeks.flatMap((week) => week.rows.map((row) => row.day)).sort();
        if (!days.length) return [range, weeks];
        const from = mondayOf(days[0]);
        const to = days[days.length - 1];
        const listed = new Set(weeks.flatMap((week) => week.rows.map((row) => row.id)));
        const landing = taken.filter((row) => row.day >= from && row.day <= to && !listed.has(row.id));
        if (!landing.length) return [range, weeks];
        const next = weeks.map((week) => ({ ...week, monday: mondayOf(week.rows[0]?.day ?? from), rows: [...week.rows] }));
        landing.forEach((row) => {
            const monday = mondayOf(row.day);
            const week = next.find((w) => w.rows.some((r) => mondayOf(r.day) === monday));
            if (week) week.rows.push(row);
            else next.push({ band: bandOf(monday), monday, rows: [row] });
        });
        return [range, next
            .sort((a, b) => a.monday.localeCompare(b.monday))
            .map(({ monday, ...week }) => week)];
    }));
};

/** Whether two moments, each a string or a Date, are the same. */
const sameMoment = (a, b) => Number(toDate(a)) === Number(toDate(b));

/** Whether two decisions on a call-off are the same one. */
const sameDecision = (a, b) => a.outcome === b?.outcome && sameMoment(a.at, b.at);

/** The row nearest after `row` in `rows` that has an action, else the nearest before it; null when there is none. */
const neighborOf = (rows, row) => {
    const at = rows.findIndex((r) => r.id === row.id);
    if (at < 0) return null;
    const after = rows.slice(at + 1).find(actionLabel);
    return after ?? [...rows.slice(0, at)].reverse().find(actionLabel) ?? null;
};

/** One weekly slot's key: its weekday, school and class, which a session of it shares wherever it is listed. */
const slotKeyOf = ({ weekday, school, period }) => `${weekday} ${school} ${period}`;

const isThenable = (value) => typeof value?.then === 'function';

/**
 * The Sessions page's session: what the tutor took and signed up for this
 * visit, the fill-ins another tutor took first (`gone`), the weekly slots
 * that filled while the tutor decided (`filled`), and the Flags that report
 * each take and sign-up.
 * Held in one hook so the app can hold it across areas and drills. Reads the drawn state's
 * `data` and returns the lists as the page shows them, with the handlers.
 * `data` is read on every render, so a list that refreshes shows at once. What
 * the tutor took or signed up for stays in Mine and All sessions when a
 * refreshed list no longer holds it.
 *
 * - `take(row, { from })`: a fill-in goes straight through. It leaves Open to
 *   you, lands in Mine and reads "You took this" in All sessions, and its own
 *   Flag, with Undo, goes on top of the stack, where it stays until dismissed or passed by a newer one. One another
 *   tutor took first leaves Open to you and All sessions, with a warning Flag.
 *   Returns the Flag's id and the row now in the taken one's place.
 * - `undo(flagId)`: gives that Flag's fill-in back and takes its Flag away. A
 *   call-off on it goes too, with its Flag, and `onWithdrawCallOff` hears it
 *   unless it was decided, so taking it again starts fresh.
 * - `dismiss(flagId)`: the Flag's ×, or a signed-up or call-off Flag leaving on its own; a take stays.
 * - `signUp(row, { from })`: signs the tutor up for a weekly slot, unless it
 *   filled meanwhile (`full`, or `alreadyFull`). Signed up, the slot leaves Open to you,
 *   reads "You signed up" with one more tutor in All sessions, adds its
 *   sessions to Mine tagged New, joins `week`, and its own Flag goes on top
 *   of the stack; `onSignUp` hears it. Found full, no one is signed up and
 *   `onSlotFilled` hears it instead. Returns the result, `signedUp` with the
 *   Flag's id, or `filled`.
 * - `markFull(row, { from })`: a slot found full leaves Open to you and reads
 *   "Weekly · Full" in All sessions. Returns the row now in its place, or
 *   null when a refreshed list had already dropped it from Open to you.
 *
 * - `callOff(row, { mode, reason, at })`: sends a call-off (or a swap, by
 *   `mode`) for one of the tutor's sessions at `at`, the page's "now". Under
 *   12 hours before the session it is late and goes to the supervisor;
 *   otherwise it is approved at once. Its own Flag goes on top of the stack,
 *   and `onCallOff` hears it with `{ mode, reason, late, sentAt }`, `sentAt` a
 *   Date the host keeps on its record. Returns the Flag's id and whether it
 *   was late.
 * - `withdraw(row)`: takes a call-off back, and its Flag with it; the row
 *   reads as before and a Flag says the tutor is back on. `onWithdrawCallOff` hears it.
 * - `leaveSlot(row, { reason, note, at })`: asks the supervisor to take the
 *   tutor off the weekly slot a session belongs to (`row.slot`). Every session
 *   of it reads Leave requested and stays theirs until it is approved. A slot
 *   signed up for this visit by mistake, its first session 12 or more hours
 *   away, is left at once. `onLeaveSlot` hears it with
 *   `{ reason, note, instant, sentAt }`; `withdrawLeave(row)` takes a waiting
 *   request back, and `onWithdrawLeave` hears that. `slotOf(row, at)` says
 *   what leaving covers.
 * - `earlier` is the Earlier group with each session reflected this visit
 *   reading Reflected; `reflect(row)` marks one, as its reflection is sent.
 * - `reset()`: forgets everything this visit took, signed up for and called
 *   off, and every Flag; the app calls it on Log out.
 *
 * `callOffs` is the call-offs as they stand, by session id, each
 * `{ mode, reason, sentAt, decision? }`: those the host holds (`callOffs`,
 * read on every render, so a decision the host records after mount shows at
 * once), with those sent this visit added and those withdrawn this visit
 * taken out. Where the host holds a call-off sent this visit, the host's
 * record wins. Withdrawing hides that one record: a decision the host then
 * records on it shows, and so does a new call-off. A record on a take that was
 * undone stays hidden, decided or not.
 *
 * A handler that returns a promise is waited for (`saves`, `useSaves`): nothing
 * on screen changes until it resolves, and `take`, `signUp`, `callOff`,
 * `withdraw` and `undo` return it as `pending`, which resolves to whether it
 * saved and never rejects. The same thing is not sent twice while it is on its
 * way. One that rejects stays in `failures`, each `{ key, kind, title, about,
 * dismissed }`, until `retry(key)` saves it or a new press replaces it;
 * `dismissFailure(key)` keeps it as told and `forget(key)` drops it. `onDone` runs when the
 * result lands, in the same pass as the lists change. A handler that returns
 * nothing lands at once, and `pending` is null.
 *
 * `week` is the tutor's weekly sessions as they stand now: their own
 * (`TUTOR_WEEKLY` unless another is given) and every slot they signed up for
 * this visit, each `{ weekday, school, time }`, for a sign-up's fit line.
 */
export const useSessionsSession = (data, {
    onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, onLeaveSlot, onWithdrawLeave,
    week: ownWeek = TUTOR_WEEKLY, callOffs: heldCallOffs = {}, supervisor = SUPERVISOR.name,
    didNotHappen = () => false,
    missed = () => null,
} = {}) => {
    // The rows taken and signed up for, as they were when pressed: a refreshed list may no longer hold them.
    const [takenRows, setTakenRows] = useState([]);
    // This visit's call-offs, kept apart from the host's so its later records still show: sent, by session id, and
    // withdrawn, the records taken back (`undone` when its take was undone).
    const [sent, setSent] = useState({});
    const [withdrawn, setWithdrawn] = useState({});
    // The Flag each call-off sent this visit left, by session id, so Withdraw or Undo takes it away.
    const callOffFlags = useRef({});
    const [gone, setGone] = useState([]);
    const [signedUpRows, setSignedUpRows] = useState([]);
    const [filled, setFilled] = useState([]);
    const [reflected, setReflected] = useState([]);
    // Requests to leave a weekly slot that wait for the supervisor, by the slot's key: `{ reason, note, sentAt }`.
    const [leaves, setLeaves] = useState({});
    const queue = useFlagQueue();
    const seq = useRef(0);
    const saves = useSaves();
    // What is on its way, so it is not sent twice; and the visit, so an answer after Log out changes nothing.
    const inFlight = useRef(new Map());
    const visit = useRef(0);

    // Sends to the host, then does `apply`: at once when the host answers at once, else when its promise resolves.
    const tell = (key, about, send, apply) => {
        if (inFlight.current.has(key)) return inFlight.current.get(key);
        const started = visit.current;
        const land = () => {
            if (visit.current === started) apply();
        };
        let answer;
        try {
            answer = send();
        } catch (error) {
            answer = Promise.reject(error);
        }
        if (!isThenable(answer)) {
            saves.forget(key);
            land();
            return null;
        }
        // The first run waits for the answer in hand; Try again sends afresh.
        const run = () => {
            const sent = answer ?? send();
            answer = null;
            return Promise.resolve(sent).then(land);
        };
        const pending = saves.save(key, run, about).then(() => true, () => false);
        inFlight.current.set(key, pending);
        pending.then(() => inFlight.current.delete(key));
        return pending;
    };

    const ids = (rows) => rows.map((row) => row.id);
    const taken = ids(takenRows);
    const signedUp = ids(signedUpRows);
    const byId = new Map([...takenRows, ...signedUpRows, ...data.all, ...data.open].map((row) => [row.id, row]));
    const inAll = ids(data.all);
    const own = [...takenRows, ...signedUpRows].filter((row) => !inAll.includes(row.id));
    const left = [...taken, ...gone, ...signedUp, ...filled];
    const open = data.open.filter((row) => !left.includes(row.id));
    const all = [...data.all, ...own]
        .filter((row) => !gone.includes(row.id))
        .map((row) => {
            if (taken.includes(row.id)) return { ...row, kind: 'took' };
            if (signedUp.includes(row.id)) {
                // Once the list's own count moves, it counts this tutor. A slot they filled is still theirs, not full.
                const before = signedUpRows.find((r) => r.id === row.id).tutors;
                return { ...row, kind: 'signed', full: false, tutors: row.tutors === before ? oneMore(row.tutors) : row.tutors };
            }
            if (filled.includes(row.id)) return { ...row, full: true, tutors: allTaken(row.tutors) };
            return row;
        });
    const listed = withTaken(data.mine, [
        ...taken.map((id) => takenFillIn(byId.get(id))),
        ...signedUp.flatMap((id) => sessionsOfSlot(byId.get(id))),
    ]);
    const week = [
        ...ownWeek,
        ...signedUp.map((id) => byId.get(id)).map((slot) => ({ weekday: weekdayOf(slot), school: slot.school, period: slot.period, time: slot.time, lastDay: slot.lastDay, rowId: slot.id })),
    ];
    const slots = new Map(week.map((slot) => [slotKeyOf(slot), slot]));
    // Each session of a weekly slot knows it, so its menu can offer to leave; a fill-in is one session, never a slot.
    const mine = Object.fromEntries(Object.entries(listed).map(([range, weeks]) => [range, weeks.map((band) => ({
        ...band,
        rows: band.rows.map((row) => {
            const slot = slotKeyOf({ weekday: dateOf(row.day).getDay(), school: row.school, period: row.period });
            if (row.canceled || taken.includes(row.id) || !slots.has(slot)) return row;
            return { ...row, slot, ...(leaves[slot] ? { leave: leaveTag(leaves[slot], supervisor) } : {}) };
        }),
    }))]));
    const earlier = data.earlier && {
        ...data.earlier,
        rows: data.earlier.rows.map((row) => {
            // A sent report outranks the rest: there is no reflection left for a session that did not happen.
            if (didNotHappen(row.id)) return { ...row, reflection: 'didNotHappen' };
            if (missed(row.id)) return { ...row, reflection: missed(row.id) };
            return reflected.includes(row.id) ? { ...row, reflection: 'reflected' } : row;
        }),
    };
    const isWithdrawn = (id, record) => (withdrawn[id] ?? []).some((was) => sameMoment(record.sentAt, was.sentAt)
        && (was.undone || !record.decision || sameDecision(record.decision, was.decision)));
    // A host may clear a call-off to null.
    const callOffs = {
        ...sent,
        ...Object.fromEntries(Object.entries(heldCallOffs).filter(([id, record]) => record && !isWithdrawn(id, record))),
    };
    const add = (setList, id) => setList((list) => (list.includes(id) ? list : [...list, id]));
    const addRow = (setRows, row) => setRows((rows) => (rows.some((r) => r.id === row.id) ? rows : [...rows, row]));

    // A call-off taken back, with the Flag it left.
    const forgetCallOff = (id, { undone = false } = {}) => {
        const flagId = callOffFlags.current[id];
        delete callOffFlags.current[id];
        setSent((all) => Object.fromEntries(Object.entries(all).filter(([other]) => other !== id)));
        if (callOffs[id]) setWithdrawn((was) => ({ ...was, [id]: [...(was[id] ?? []), { ...callOffs[id], undone }] }));
        if (flagId) queue.dismiss(flagId);
    };

    const take = (row, { from = 'open', onDone } = {}) => {
        const next = neighborOf(from === 'all' ? all : open, row);
        seq.current += 1;
        const id = `take-fill-in-${row.id}-${seq.current}`;
        const result = row.alreadyTaken ? 'takenFirst' : 'taken';
        const pending = tell(
            `take:${row.id}`,
            { kind: 'take', title: 'Fill-in wasn’t taken', about: `${row.school}, ${row.date}` },
            () => onTakeSession?.(row, { from }),
            () => {
                if (row.alreadyTaken) add(setGone, row.id);
                else addRow(setTakenRows, row);
                queue.push({ id, result, session: row, from, next });
                onDone?.({ result, next });
            },
        );
        return { id, result, next, pending };
    };

    const flagById = (flagId) => queue.visible.find((f) => f.id === flagId) ?? queue.queued.find((f) => f.id === flagId);

    const undo = (flagId, { onDone } = {}) => {
        const flag = flagById(flagId);
        if (!flag) return null;
        const { id } = flag.session;
        const record = callOffs[id];
        const pending = tell(
            `take:${id}`,
            { kind: 'undo', title: 'Fill-in wasn’t given back', about: `${flag.session.school}, ${flag.session.date}` },
            () => {
                const answers = [
                    // A decided call-off can no longer be withdrawn.
                    record && !isDecided(record) ? onWithdrawCallOff?.(takenFillIn(byId.get(id) ?? flag.session)) : undefined,
                    onUndoTake?.(flag.session, { from: flag.from }),
                ];
                return answers.some(isThenable) ? Promise.all(answers) : undefined;
            },
            () => {
                setTakenRows((rows) => rows.filter((row) => row.id !== id));
                if (record) forgetCallOff(id, { undone: true });
                queue.dismiss(flagId);
                onDone?.(flag);
            },
        );
        return { ...flag, pending };
    };

    const dismiss = (flagId) => {
        const flag = flagById(flagId);
        queue.dismiss(flagId);
        return flag ?? null;
    };

    const signUp = (row, { from = 'open', onDone } = {}) => {
        if (row.full || row.alreadyFull) {
            onSlotFilled?.(row, { from });
            return { result: 'filled' };
        }
        seq.current += 1;
        const id = `sign-up-${row.id}-${seq.current}`;
        const pending = tell(
            `sign-up:${row.id}`,
            { kind: 'signUp', title: 'Sign-up didn’t save', about: `${row.school}, ${weekdaysOf(row)}` },
            () => onSignUp?.(row, { from }),
            () => {
                addRow(setSignedUpRows, row);
                queue.push({ id, result: 'signedUp', session: row, from });
                onDone?.({ id });
            },
        );
        return { id, result: 'signedUp', pending };
    };

    const markFull = (row, { from = 'open' } = {}) => {
        const next = neighborOf(from === 'all' ? all : open, row);
        // A row the list already shows full needs no mark, so a spot that opens again shows.
        if (!row.full) add(setFilled, row.id);
        return { next };
    };

    const callOff = (row, { mode, reason, at, onDone }) => {
        const late = isLate(row, at);
        const sentAt = toDate(at);
        seq.current += 1;
        const id = `call-off-${row.id}-${seq.current}`;
        const pending = tell(
            `call-off:${row.id}`,
            { kind: 'callOff', title: mode === 'swap' ? 'Swap request didn’t send' : 'Call-off didn’t send', about: `${row.school}, ${row.date}` },
            () => onCallOff?.(row, { mode, reason, late, sentAt }),
            () => {
                callOffFlags.current[row.id] = id;
                setSent((all) => ({ ...all, [row.id]: { mode, reason, sentAt } }));
                // Only a record of this very moment is this new one; the others stay taken back while the host still holds them.
                setWithdrawn((was) => ({ ...was, [row.id]: (was[row.id] ?? []).filter((record) => !sameMoment(record.sentAt, sentAt)) }));
                queue.push({ id, result: late ? 'calledOffLate' : 'calledOff', mode, session: row, supervisor });
                onDone?.();
            },
        );
        return { id, late, pending };
    };

    const withdraw = (row, { onDone } = {}) => ({
        pending: tell(
            `call-off:${row.id}`,
            { kind: 'withdraw', title: 'Call-off wasn’t withdrawn', about: `${row.school}, ${row.date}` },
            () => onWithdrawCallOff?.(row),
            () => {
                forgetCallOff(row.id);
                seq.current += 1;
                queue.push({ id: `withdrawn-${row.id}-${seq.current}`, result: 'withdrawn', session: row });
                onDone?.();
            },
        ),
    });

    /**
     * What leaving a session's weekly slot covers, as of `at`: the sessions left in it, whether the next one is under 12
     * hours away, and whether the tutor signed up for it this visit, so a mistake needs no approval. Null when the
     * tutor is no longer on the slot.
     */
    const slotOf = (row, at) => {
        const slot = slots.get(row?.slot);
        if (!slot) return null;
        const next = Object.values(mine).flatMap((weeks) => weeks.flatMap((band) => band.rows))
            .filter((r) => r.slot === row.slot && startOf(r) > toDate(at))
            .sort((a, b) => a.day.localeCompare(b.day))[0];
        const days = next && slot.lastDay ? slotDays({ sortDate: next.day, lastDay: slot.lastDay }) : [];
        const soon = Boolean(next) && isLate(next, at);
        return {
            left: days.length ? `${days.length} ${days.length === 1 ? 'session' : 'sessions'}, ${monthDay(days[0])} to ${monthDay(days[days.length - 1])}` : 'Every session left',
            nextIsSoon: soon && !callOffs[next.id],
            canUndoSignUp: Boolean(slot.rowId) && !soon,
        };
    };

    const leaveSlot = (row, { reason, note, at, onDone }) => {
        const slot = slots.get(row.slot);
        const instant = reason === 'mistake' && slotOf(row, at).canUndoSignUp;
        const sentAt = toDate(at);
        seq.current += 1;
        const id = `leave-${row.slot}-${seq.current}`;
        const pending = tell(
            `leave:${row.slot}`,
            { kind: 'leave', title: 'Leave request didn’t send', about: `${row.school}, ${weekdaysOfDay(row.day)}` },
            () => onLeaveSlot?.(row, { reason, note, instant, sentAt }),
            () => {
                if (instant) {
                    Object.keys(callOffs).filter((key) => key.startsWith(`${slot.rowId}-`)).forEach((key) => forgetCallOff(key));
                    setSignedUpRows((rows) => rows.filter((r) => r.id !== slot.rowId));
                } else setLeaves((held) => ({ ...held, [row.slot]: { reason, note, sentAt } }));
                queue.push({ id, result: instant ? 'left' : 'leaveSent', session: row, supervisor });
                onDone?.();
            },
        );
        return { id, instant, pending };
    };

    const withdrawLeave = (row, { onDone } = {}) => ({
        pending: tell(
            `leave:${row.slot}`,
            { kind: 'withdrawLeave', title: 'Leave request wasn’t withdrawn', about: `${row.school}, ${weekdaysOfDay(row.day)}` },
            () => onWithdrawLeave?.(row),
            () => {
                setLeaves((held) => Object.fromEntries(Object.entries(held).filter(([key]) => key !== row.slot)));
                seq.current += 1;
                queue.push({ id: `stayed-${row.slot}-${seq.current}`, result: 'stayed', session: row });
                onDone?.();
            },
        ),
    });

    const reflect = (row) => add(setReflected, row.id);

    const reset = () => {
        setTakenRows([]);
        setSent({});
        setWithdrawn({});
        callOffFlags.current = {};
        setGone([]);
        setSignedUpRows([]);
        setFilled([]);
        setReflected([]);
        setLeaves({});
        queue.clear();
        visit.current += 1;
        inFlight.current.clear();
        saves.reset();
    };

    return {
        open, all, mine, week, callOffs, earlier, flags: queue.visible, take, undo, dismiss, signUp, markFull, callOff, withdraw, slotOf, leaveSlot, withdrawLeave, reflect, reset,
        failures: Object.entries(saves.entries)
            .filter(([, entry]) => entry.status === 'failed')
            .map(([key, entry]) => ({ key, ...entry })),
        saveOf: (key) => saves.entries[key]?.status,
        retry: saves.retry,
        dismissFailure: saves.dismiss,
        forget: saves.forget,
    };
};

export default useSessionsSession;
