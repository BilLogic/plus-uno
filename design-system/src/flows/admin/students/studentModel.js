/**
 * Students and roster requests as data: what a request asks, what a decision
 * does to the records, whether it can still be taken back, and which rows a
 * view shows. Nothing here reads the clock or changes what it is given.
 */

import { addDays, dayOf, monthDay, toDate } from '../../toolkit/sessions/slotDates.js';
import { dayWord } from '../sessions/escalationModel.js';
import { CLASSES, UNDO_DAYS } from './studentFixtures.js';

export const ALL = 'all';

export const TYPES = {
    move: 'Move to another class',
    left: 'Left the school',
    remove: 'Take off the roster',
    confirm: 'Confirm the class',
    duplicate: 'Possible duplicate',
    details: 'Missing details',
    name: 'Preferred name',
    missing: 'Missing from the roster',
    note: 'Note from a teacher',
    'school-update': 'School update',
};

export const OUTCOMES = {
    approved: { label: 'Approved', appearance: 'success' },
    declined: { label: 'Declined', appearance: 'neutral' },
    merged: { label: 'Combined', appearance: 'success' },
    'kept-separate': { label: 'Kept separate', appearance: 'neutral' },
    'data-team': { label: 'With the data team', appearance: 'info' },
    'details-added': { label: 'Details added', appearance: 'success' },
    'class-confirmed': { label: 'Class confirmed', appearance: 'success' },
    'name-kept': { label: 'Name kept', appearance: 'success' },
    'name-reverted': { label: 'Name put back', appearance: 'neutral' },
    applied: { label: 'Applied', appearance: 'success' },
    skipped: { label: 'Skipped', appearance: 'neutral' },
    closed: { label: 'Closed', appearance: 'neutral' },
    added: { label: 'Added', appearance: 'success' },
};

export const classOf = (id) => CLASSES.find((c) => c.id === id) ?? null;

/** "Mr. Osei, Grade 7". */
export const classWords = (id) => {
    const found = classOf(id);
    return found ? `${found.teacher}, Grade ${found.grade}` : 'No class yet';
};

/** "Mr. Osei’s class". */
export const teachersClass = (id) => `${classOf(id)?.teacher}’s class`;

export const classOptions = (school) => CLASSES
    .filter((c) => !school || c.school === school)
    .map((c) => ({ value: c.id, label: `${c.teacher}, Grade ${c.grade}`, ...(school ? {} : { group: c.school }) }));

export const schoolOf = (student) => classOf(student?.classId)?.school ?? null;

/** "2 sessions", "1 note". */
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A record by its id, or the one it was combined into. */
export const findStudent = (students, id) => students.find((s) => s.id === id) ?? students.find((s) => s.aliases?.includes(id)) ?? null;

export const isPending = (on, now) => Boolean(on) && on > dayOf(toDate(now));

const change = (students, id, next) => {
    const target = findStudent(students, id);
    return target ? students.map((s) => (s === target ? { ...s, ...(typeof next === 'function' ? next(s) : next) } : s)) : students;
};

/** The record that stays when two become one: its own details win, the other's fill what it lacks. */
export const combined = (kept, dropped) => ({
    ...kept,
    // Someone still on a roster stays on it, whichever record is kept.
    ...(kept.status !== 'active' && dropped.status === 'active' ? { status: 'active', classId: dropped.classId } : {}),
    upcoming: kept.upcoming ?? dropped.upcoming,
    grade: kept.grade ?? dropped.grade,
    group: kept.group ?? dropped.group,
    schoolId: kept.schoolId ?? dropped.schoolId,
    tutors: [...new Set([...kept.tutors, ...dropped.tutors])],
    sessions: kept.sessions + dropped.sessions,
    notes: kept.notes + dropped.notes,
    lastSession: [kept.lastSession, dropped.lastSession].filter(Boolean).sort().at(-1) ?? null,
    addedInSession: kept.schoolId ? kept.addedInSession : undefined,
    aliases: [...(kept.aliases ?? []), dropped.id, ...(dropped.aliases ?? [])],
});

const applyChange = (students, item, matches) => {
    if (item.kind === 'moves') return change(students, item.studentId, { classId: item.toClassId, grade: classOf(item.toClassId).grade, upcoming: undefined });
    if (item.kind === 'leaves') return change(students, item.studentId, { status: 'left', upcoming: undefined });
    const details = { classId: item.classId, grade: item.grade, schoolId: item.schoolId, status: 'active' };
    if (matches[item.id]?.same) return change(students, matches[item.id].studentId, details);
    return [...students, { id: `school-${item.schoolId}`, name: item.name, group: null, tutors: [], lastSession: null, sessions: 0, notes: 0, ...details }];
};

/** The records after a decision. One that changes nothing (declined, kept separate) returns them as they were. */
export const applyDecision = (students, { request, outcome, ...choice }, now) => {
    const { studentId } = request;
    switch (outcome) {
        case 'approved': {
            if (request.type === 'left') return change(students, studentId, { status: 'left', upcoming: undefined });
            if (request.type === 'remove') return change(students, studentId, { status: 'removed', upcoming: undefined });
            if (request.type !== 'move') return students;
            const { grade } = classOf(request.toClassId);
            return change(students, studentId, isPending(request.on, now)
                ? { upcoming: { classId: request.toClassId, on: request.on } }
                : { classId: request.toClassId, grade, upcoming: undefined });
        }
        case 'merged': {
            const kept = findStudent(students, choice.keepId);
            const dropped = findStudent(students, choice.keepId === studentId ? request.otherId : studentId);
            if (!kept || !dropped || kept === dropped) return students;
            return students.filter((s) => s !== dropped).map((s) => (s === kept ? combined(kept, dropped) : s));
        }
        case 'details-added':
        case 'class-confirmed':
            return change(students, studentId, (s) => ({
                classId: choice.classId ?? s.classId,
                grade: choice.grade ?? classOf(choice.classId)?.grade ?? s.grade,
                group: choice.group ?? s.group,
                addedInSession: outcome === 'details-added' ? undefined : s.addedInSession,
            }));
        case 'name-reverted':
            return change(students, studentId, (s) => ({ name: s.legalName ?? s.name, legalName: undefined }));
        case 'applied':
            return request.changes
                .filter(({ id }) => choice.include.includes(id))
                .reduce((next, item) => applyChange(next, item, choice.matches ?? {}), students);
        case 'added': {
            if (choice.student) return [...students, choice.student];
            const target = classOf(choice.classId);
            return change(students, studentId, { classId: target.id, grade: target.grade, status: 'active', upcoming: undefined });
        }
        default:
            return students;
    }
};

/** Puts back every record a past decision changed. */
export const restore = (students, { before }) => before.reduce((next, record) => (
    next.some((s) => s.id === record.id) ? next.map((s) => (s.id === record.id ? record : s)) : [...next, record]
), students);

/** The students a decision is about, by id. */
export const touchedBy = ({ request, include, matches = {}, student }) => {
    if (request.type === 'school-update') {
        return request.changes
            .filter(({ id }) => include?.includes(id))
            .map((item) => item.studentId ?? (matches[item.id]?.same ? matches[item.id].studentId : `school-${item.schoolId}`));
    }
    return [student?.id ?? request.studentId, request.otherId].filter(Boolean);
};

const CHANGES_NOTHING = ['declined', 'kept-separate', 'data-team', 'name-kept', 'skipped', 'closed'];

/**
 * Whether a decision can be taken back: `{ can: true }`, or why not. It can for
 * `UNDO_DAYS`, and only while no later decision changed the same student, whose
 * change an Undo would lose. `standing` is every decision made, newest first.
 */
export const undoOf = (decision, standing, now) => {
    if (addDays(decision.at.slice(0, 10), UNDO_DAYS) < dayOf(toDate(now))) return { can: false, why: `Final after ${UNDO_DAYS} days` };
    const mine = new Set(touchedBy(decision));
    const later = standing.slice(0, standing.indexOf(decision))
        .find((d) => !CHANGES_NOTHING.includes(d.outcome) && touchedBy(d).some((id) => mine.has(id)));
    return later ? { can: false, why: 'Undo the later change first' } : { can: true };
};

/** Records of the same student as `name`: the same words in either name, whatever the case or accents. */
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();

/** Students a typed name or school ID could mean, the closest first. A first or last name alone is enough, so "Luis" finds both. */
export const lookUp = (students, query) => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    if (words.join('').length < 2) return [];
    const scoreOf = (s) => {
        if (s.schoolId && s.schoolId === words.join('')) return 100;
        const names = plain(`${s.name} ${s.legalName ?? ''}`).split(/\s+/);
        return words.filter((word) => names.some((name) => name.startsWith(word) || (word.length > 3 && name.length > 3 && word.startsWith(name.slice(0, -1))))).length;
    };
    return students
        .map((s) => ({ s, score: scoreOf(s) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score || a.s.name.localeCompare(b.s.name))
        .map(({ s }) => s);
};

export const sameName = (a, b) => plain(a) === plain(b);

/** The day a decision or a request reads: "Today", "Tue, Nov 17". */
export const sentWord = (iso, now) => dayWord(iso.slice(0, 10), now);

/** What a request asks, in a few words. */
export const askOf = (request) => {
    if (request.type === 'move') return `Move to ${teachersClass(request.toClassId)}`;
    if (request.type === 'school-update') return count(request.changes.length, 'roster change');
    if (request.type === 'add') return 'Added to the roster';
    return TYPES[request.type];
};

/** Who a request is about: the student as they are now, or the school. */
export const aboutOf = (request, students) => {
    if (request.type === 'school-update') return request.school;
    if (request.type === 'note') return request.from;
    return findStudent(students, request.studentId)?.name ?? request.name ?? 'A student';
};

/** "tutor" and "lead tutor" see decisions in PLUS; a teacher reads them in the weekly report. */
export const toldHow = ({ from, role }) => {
    const first = from.split(' ')[0];
    if (role === 'teacher') return `${from} sees it in the Weekly Class Report.`;
    if (role === 'school system') return 'The school is not told.';
    return `${first} sees it at their next session.`;
};

/** Why nothing is left to do for a request whose student has changed since, or '' when something is. */
export const staleOf = (request, students) => {
    const student = findStudent(students, request.studentId);
    if (['school-update', 'note'].includes(request.type)) return '';
    if (request.type === 'missing') {
        const there = students.find((s) => s.status === 'active' && s.classId === request.classId && sameName(s.name, request.name));
        return there ? `${there.name} is already in ${teachersClass(request.classId)}.` : '';
    }
    if (!student) return 'This student is no longer in PLUS.';
    if (request.type === 'duplicate' && student === findStudent(students, request.otherId)) return 'These are already one record.';
    if (student.status !== 'active' && ['move', 'left', 'remove', 'confirm'].includes(request.type)) return `${student.name} is already off the roster.`;
    if (request.type === 'move' && (student.classId === request.toClassId || student.upcoming?.classId === request.toClassId)) return `${student.name} is already set for ${teachersClass(request.toClassId)}.`;
    return '';
};

/**
 * Why a request can't be approved together with others, or '' for a simple move:
 * one that stays in the school, still has something to change, and that nothing
 * else waiting speaks against. `open` is every request that waits.
 */
export const whyAlone = (request, students, open) => {
    if (request.type !== 'move') return `${askOf(request)}: needs its own answer`;
    const stale = staleOf(request, students);
    if (stale) return stale;
    const student = findStudent(students, request.studentId);
    if (classOf(request.toClassId)?.school !== schoolOf(student)) return 'Moves to another school';
    const isAbout = (id) => Boolean(id) && findStudent(students, id) === student;
    const update = open.find((r) => r.type === 'school-update' && r.changes.some((c) => isAbout(c.studentId) && !(c.kind === 'moves' && c.toClassId === request.toClassId)));
    if (update) return `${update.school}’s update says something else`;
    return open.some((r) => r.id !== request.id && (isAbout(r.studentId) || isAbout(r.otherId))) ? 'Another request is about them too' : '';
};

/**
 * A school update's changes against what PLUS has now. Ones PLUS already shows
 * drop out. Each other carries its `line`, and what a supervisor should know:
 * `settles`, an open request it answers; `against`, a decision or request it
 * goes against, so it starts left out; `match`, a student it may already be.
 */
export const readUpdate = (request, students, open, standing) => request.changes.flatMap((item) => {
    if (item.kind === 'joins') {
        const match = students.find((s) => s.schoolId === item.schoolId) ?? students.find((s) => sameName(s.name, item.name) && !s.schoolId);
        if (match && match.schoolId === item.schoolId && match.classId === item.classId && match.status === 'active') return [];
        return [{ ...item, line: `Joins ${teachersClass(item.classId)}`, match: match ?? null }];
    }
    const student = findStudent(students, item.studentId);
    if (!student || student.status !== 'active') return [];
    if (item.kind === 'moves' && student.classId === item.toClassId) return [];
    const type = item.kind === 'moves' ? 'move' : 'left';
    const asked = open.find((r) => r.type === type && findStudent(students, r.studentId) === student);
    const agrees = asked && (type === 'left' || asked.toClassId === item.toClassId);
    const decision = item.kind === 'moves' && standing.find((d) => d.request.type === 'move' && d.outcome === 'approved' && d.request.studentId === student.id);
    const against = asked && !agrees
        ? `${asked.from} asked for ${teachersClass(asked.toClassId)}`
        : decision ? `${decision.by} approved ${teachersClass(decision.request.toClassId)} on ${monthDay(decision.at.slice(0, 10))}` : '';
    return [{
        ...item,
        name: student.name,
        line: item.kind === 'moves'
            ? `${classOf(student.classId).teacher} to ${classOf(item.toClassId).teacher}`
            : `Leaves ${teachersClass(student.classId)}${student.lastSession ? `, last session ${monthDay(student.lastSession)}` : ''}`,
        settles: agrees ? asked : null,
        against,
    }];
});

/** Whether an update takes off so many that the school's file is likely broken. */
export const looksBroken = (request) => request.changes.filter(({ kind }) => kind === 'leaves').length > request.rosterSize * 0.2;

const byText = (value) => (a, b) => value(a).localeCompare(value(b), undefined, { sensitivity: 'base' });

const STUDENT_SORTS = {
    name: byText((s) => s.name),
    school: byText((s) => schoolOf(s) ?? ''),
    teacher: byText((s) => classWords(s.classId)),
    group: byText((s) => s.group ?? '~'),
    last: byText((s) => s.lastSession ?? ''),
};

const has = (query, values) => !query || values.some((value) => value && plain(String(value)).includes(query));

/** The students a view's filters and search hold, in order. */
export const studentsShown = (students, filters, search, sort) => {
    const query = plain(search);
    const rows = students.filter((s) => (
        (filters.status === ALL || (filters.status === 'active' ? s.status === 'active' : s.status !== 'active'))
        && (filters.school === ALL || schoolOf(s) === filters.school)
        && (filters.classId === ALL || s.classId === filters.classId)
        && (filters.group === ALL || (filters.group === 'none' ? !s.group : s.group === filters.group))
        && has(query, [s.name, s.legalName, s.schoolId, s.tutors.join(' '), classWords(s.classId)])
    ));
    const compare = STUDENT_SORTS[sort.key] ?? STUDENT_SORTS.name;
    return rows.sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1) || STUDENT_SORTS.name(a, b));
};

export const requestSchool = (request, students) => request.school ?? classOf(request.classId)?.school ?? schoolOf(findStudent(students, request.studentId));

const requestSorts = (students) => ({
    about: byText((r) => aboutOf(r, students)),
    ask: byText((r) => askOf(r)),
    from: byText((r) => r.from),
    sent: byText((r) => r.sentAt),
});

/** The requests the queue shows, the longest waiting first. */
export const requestsShown = (requests, students, filters, search, sort) => {
    const query = plain(search);
    const sorts = requestSorts(students);
    const compare = sorts[sort.key] ?? sorts.sent;
    return requests
        .filter((r) => (
            (filters.type === ALL || r.type === filters.type)
            && (filters.school === ALL || requestSchool(r, students) === filters.school)
            && has(query, [aboutOf(r, students), r.from, askOf(r), r.note, classWords(r.classId ?? findStudent(students, r.studentId)?.classId)])
        ))
        .sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1) || sorts.sent(a, b));
};
