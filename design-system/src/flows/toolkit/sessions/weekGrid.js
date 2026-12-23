/**
 * The Schedule's Calendar as data: which blocks a week draws, on which day
 * and hours, how each reads, the all-day notes, and the hours the grid spans.
 * Nothing here reads the clock; `today` and `now` are given.
 */

import { slotDays } from '../fixtures.js';
import { formatHour, formatTime } from './sessionTimes.js';
import {
    addDays, dateLabel, dateOf, dayOf, hoursOf, mondayOf, toDate, weekdaysOf,
} from './slotDates.js';

/** The days the grid draws, Monday to Friday, of the week from `monday`: each `{ day, label }`. */
export const weekDays = (monday) => [0, 1, 2, 3, 4].map((n) => {
    const day = addDays(monday, n);
    return { day, label: dateLabel(dateOf(day)) };
});

/** The Monday `weeks` weeks after `monday`; a negative count goes back. */
export const shiftWeek = (monday, weeks) => addDays(monday, weeks * 7);

/** The Monday of the week `now` falls in: where the Calendar opens and where Today takes it. */
export const weekOfNow = (now) => mondayOf(dayOf(toDate(now)));

/**
 * The kinds of block Mine shows: `past` (a session of the tutor's already
 * behind them), `today`, `mine` (one still ahead) and `new` (a session of a
 * weekly slot the tutor signed up for this visit) and `calledOff` (one with a
 * call-off, whatever its day). All sessions adds `open`
 * (a fill-in anyone may take) and `sign` (a session of a weekly slot with a
 * spot left).
 */
const IN_MINE = new Set(['past', 'today', 'mine', 'new', 'calledOff']);

/** Whether a view (`mine` or `all`) shows a block. */
const isShown = (block, view) => view === 'all' || IN_MINE.has(block.kind);

const blockOf = (row, day, kind, extra = {}) => {
    const [start, end] = hoursOf(row.time);
    return {
        key: `${day} ${start} ${row.school} ${row.period}`, day, start, end, time: row.time, school: row.school, kind, row, ...extra,
    };
};

/**
 * Every block and all-day note the Schedule holds, from what the list shows:
 * Mine's sessions in every range (a canceled one is a note on each day it
 * covers, not a block), the Earlier group's (past), and from All sessions the
 * fill-ins still open, the fill-ins taken this visit, and each session of a
 * weekly slot, open to sign up or signed up for this visit (`new`, with the
 * tip its New tag gives). A full slot and a session All sessions lists as the
 * tutor's own add nothing more. One session listed twice is one block, as All
 * sessions reads it, unless Mine has it canceled or called off: then it reads
 * so. `callOffs` holds the call-offs by session id.
 */
export const scheduleOf = ({ mine = {}, earlier, all = [], today, callOffs = {} }) => {
    const blocks = new Map();
    const notes = new Map();
    const canceled = new Set();
    const put = (block, id = block.row.id) => {
        if (canceled.has(id) || blocks.get(block.key)?.kind === 'calledOff') return;
        blocks.set(block.key, block);
    };
    const ownKind = (day) => {
        if (day < today) return 'past';
        return day === today ? 'today' : 'mine';
    };

    Object.values(mine).flat().flatMap((week) => week.rows).forEach((row) => {
        if (row.canceled) {
            canceled.add(row.id);
            const note = row.allDay ?? { text: 'Canceled by the school', tip: row.canceled };
            (note.days ?? [row.day]).forEach((day) => notes.set(`${day} ${note.text}`, { key: `${row.id}-${day}`, day, text: note.text, tip: note.tip }));
            return;
        }
        const callOff = callOffs[row.id];
        put(callOff ? blockOf(row, row.day, 'calledOff', { callOff }) : blockOf(row, row.day, ownKind(row.day)));
    });
    (earlier?.rows ?? []).forEach((row) => put(blockOf(row, row.day, 'past')));
    all.forEach((row) => {
        if (row.kind === 'fill-in') put(blockOf(row, row.sortDate, 'open'));
        else if (row.kind === 'took') put(blockOf(row, row.sortDate, ownKind(row.sortDate)));
        else if (row.kind === 'weekly' && !row.full) slotDays(row).forEach((day) => put(blockOf(row, day, 'sign')));
        else if (row.kind === 'signed') {
            const tip = `You signed up for ${weekdaysOf(row)}`;
            slotDays(row).forEach((day) => put(blockOf(row, day, 'new', { tip }), `${row.id}-${day}`));
        }
    });
    return { blocks: [...blocks.values()], notes: [...notes.values()] };
};

/** The hours a grid spans when its week has no session: four from noon. */
const EMPTY_WEEK_HOURS = { from: 12, to: 16 };

/**
 * The hours the grid spans for a week's blocks: from the earliest start to
 * the latest end, out to the hour, with half an hour at least below the last
 * block, and four hours at least.
 */
export const hourRange = (blocks) => {
    if (!blocks.length) return EMPTY_WEEK_HOURS;
    const from = Math.floor(Math.min(...blocks.map((b) => b.start)));
    const last = Math.max(...blocks.map((b) => b.end));
    let to = Math.ceil(last);
    if (last > to - 0.5) to += 1;
    if (to - from < 4) to = from + 4;
    return { from, to };
};

/** An hour line's label: "10 AM", "12 PM", "4 PM". */
export const hourLabel = (hour) => formatHour(hour);

/** The moment `now` as the clock reads it: "1:52 PM". */
export const clockLabel = (now) => formatTime(toDate(now));

/** The moment `now` in hours on a 24-hour clock: 1:52 PM is 13.87. */
export const hoursOfNow = (now) => {
    const date = toDate(now);
    return date.getHours() + date.getMinutes() / 60;
};

/**
 * The week the grid draws from `monday`: its five days, each with its blocks
 * in the view (`mine` or `all`) in time order and its all-day notes, and the
 * hours it spans, which follow every block of the week in either view so the
 * grid holds still when the view changes.
 */
export const weekOf = ({ blocks, notes }, monday, view) => {
    const days = weekDays(monday);
    const inWeek = blocks.filter((b) => days.some((d) => d.day === b.day));
    return {
        range: hourRange(inWeek),
        days: days.map((d) => ({
            ...d,
            blocks: inWeek.filter((b) => b.day === d.day && isShown(b, view)).sort((a, b) => a.start - b.start),
            notes: notes.filter((n) => n.day === d.day),
        })),
    };
};
