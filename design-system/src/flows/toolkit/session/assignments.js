/**
 * Who works with whom in a session, worked out from three records: the
 * tutors and their attendance, the students and theirs, and `assigned`, each
 * student's tutor by student id. Nothing here holds state; the lead's stages
 * and any read-only view of them read the same answers.
 */

/** A list no tutor heads: the students whose tutor is absent, or who have none yet. */
export const NEEDS_TUTOR = 'needs-tutor';

/** Present and Late are both here. */
export const isHere = (attendance) => attendance === 'Present' || attendance === 'Late';

/** Where a student who isn't here stands, in words; null for one who is. */
export const whereabouts = (attendance) => {
    if (isHere(attendance)) return null;
    return attendance === 'Absent' ? 'Absent' : 'Not here yet';
};

/** `4 students`, `1 student`. */
export const countOf = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** A person's first name, with a last initial when someone else in `people` shares it. */
export const shortNameOf = (person, people) => {
    const [first, ...rest] = person.name.split(' ');
    const isShared = people.some((other) => other.id !== person.id && other.name.split(' ')[0] === first);
    return isShared && rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
};

/** `Leah`, `Leah and Jordan`, `Leah, Jordan and Diego`. */
export const listOf = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

/** Students who are here first, each part in the order given. */
const hereFirst = (students) => [
    ...students.filter((s) => isHere(s.attendance)),
    ...students.filter((s) => !isHere(s.attendance)),
];

/**
 * The session as groups: one per tutor who isn't absent, in the order given
 * with fill-in tutors first and the lead last, and `needing`, the students no
 * tutor has.
 */
export const groupsOf = ({ tutors, lead = null, students, assigned }) => {
    const working = [
        ...tutors.filter((t) => t.isFillIn),
        ...tutors.filter((t) => !t.isFillIn),
    ].filter((t) => t.attendance !== 'Absent');
    const heads = lead ? [...working, { ...lead, isLead: true }] : working;
    const headIds = new Set(heads.map((t) => t.id));
    return {
        groups: heads.map((tutor) => ({ id: tutor.id, tutor, students: hereFirst(students.filter((s) => assigned[s.id] === tutor.id)) })),
        needing: hereFirst(students.filter((s) => !headIds.has(assigned[s.id]))),
    };
};

/** The groups Reassign can give students to: tutors marked here, or, before anyone is marked, every tutor not absent. Never the lead. */
export const takersOf = (groups) => {
    const tutors = groups.filter((g) => !g.tutor.isLead);
    const here = tutors.filter((g) => isHere(g.tutor.attendance));
    if (here.length) return here;
    return tutors.every((g) => !g.tutor.attendance) ? tutors : [];
};

/**
 * Shares `needing` between the tutors who are here: each student goes to the
 * tutor with the fewest students in the room, then the fewest in all, then
 * the one listed first. Nobody else moves. Returns `{ studentId, tutorId }` each.
 */
export const shareOut = (groups, needing) => {
    const loads = takersOf(groups).map((g) => ({
        id: g.id,
        here: g.students.filter((s) => isHere(s.attendance)).length,
        all: g.students.length,
    }));
    if (!loads.length) return [];
    return needing.map((student) => {
        const least = loads.reduce((best, next) => (next.here < best.here || (next.here === best.here && next.all < best.all) ? next : best));
        least.all += 1;
        if (isHere(student.attendance)) least.here += 1;
        return { studentId: student.id, tutorId: least.id };
    });
};

/** Spare rooms in each tutor's block, by how many tutors there are, so a big session stays under the number Zoom lists well. */
const spareFor = (tutors) => {
    if (tutors <= 4) return 3;
    return tutors <= 8 ? 2 : 1;
};

/**
 * How many breakout rooms to create, by the rule leads are taught: one for
 * each student, and spare ones for each tutor (3 with up to 4 tutors, 2 with
 * up to 8, 1 with more).
 */
export const roomsFor = (students, tutors) => students + spareFor(tutors) * tutors;

/**
 * The session's breakout rooms when they are first numbered: `blocks`, each
 * tutor's rooms in a row, one for each of their students and the spare ones;
 * `spots`, each student's room and whose list gave it; and `total`, how many
 * to create. A student no tutor has gets a room after the last block.
 */
export const firstRooms = ({ groups, students, assigned }) => {
    const heads = groups.filter((g) => !g.tutor.isLead || g.students.length);
    const spare = spareFor(heads.length);
    const blocks = {};
    const spots = {};
    let last = 0;
    heads.forEach(({ id }) => {
        // In the roster's order, so marking attendance never renumbers anyone.
        const theirs = students.filter((s) => assigned[s.id] === id);
        theirs.forEach((s, at) => { spots[s.id] = { tutorId: id, room: last + at + 1 }; });
        blocks[id] = { from: last + 1, to: last + theirs.length + spare };
        last = blocks[id].to;
    });
    return { blocks, spots, total: roomsFor(students.length, heads.length) };
};

/**
 * The same rooms after students moved. Only a student whose tutor changed
 * gets another room: the lowest free one in the new tutor's block, or, when
 * that is full, the lowest free one anywhere. A tutor who joined later has no
 * block, so their students stay in the rooms they are in. A student in
 * `needing` keeps the room they had, and gets none until a tutor takes them.
 */
export const settleRooms = (rooms, students, assigned, needing = []) => {
    const waiting = new Set(needing.filter((s) => !rooms.spots[s.id]).map((s) => s.id));
    const isSettled = (id) => waiting.has(id) || (rooms.spots[id]?.tutorId ?? null) === (assigned[id] ?? null);
    if (students.every((s) => isSettled(s.id))) return rooms;
    const spots = {};
    const taken = new Set();
    const give = (id, room) => {
        spots[id] = { tutorId: assigned[id], room };
        taken.add(room);
    };
    const free = (from, to) => {
        for (let room = from; room <= to; room += 1) if (!taken.has(room)) return room;
        return null;
    };
    const moving = [];
    students.filter((s) => assigned[s.id] && !waiting.has(s.id)).forEach(({ id }) => {
        const was = rooms.spots[id];
        if (was && (isSettled(id) || !rooms.blocks[assigned[id]])) give(id, was.room);
        else moving.push(id);
    });
    moving.forEach((id) => {
        const block = rooms.blocks[assigned[id]];
        give(id, (block && free(block.from, block.to)) ?? free(1, Infinity));
    });
    return { ...rooms, spots, total: Math.max(rooms.total, ...taken) };
};

/** A tutor's rooms in words: `Rooms 1–7`, `Rooms 1–7, 22`, `Room 4`; null when they have none. */
export const roomRangeOf = (rooms, tutorId) => {
    const block = rooms.blocks[tutorId];
    const own = new Set(Object.values(rooms.spots).filter((s) => s.tutorId === tutorId).map((s) => s.room));
    for (let room = block?.from; room <= block?.to; room += 1) own.add(room);
    if (!own.size) return null;
    const runs = [];
    [...own].sort((a, b) => a - b).forEach((room) => {
        const run = runs[runs.length - 1];
        if (run && run[1] === room - 1) run[1] = room;
        else runs.push([room, room]);
    });
    return `${own.size === 1 ? 'Room' : 'Rooms'} ${runs.map(([from, to]) => (from === to ? from : `${from}–${to}`)).join(', ')}`;
};

/**
 * What Copy assignments puts on the clipboard for the Zoom chat: each tutor's
 * rooms, then who is in which. Everyone in the call reads that chat, so a
 * student goes by first name, and nothing says who is missing.
 */
export const assignmentsText = ({ groups, rooms }) => {
    const students = groups.flatMap((g) => g.students);
    const parts = groups.filter((g) => g.students.length).map((g) => {
        const inOrder = [...g.students].sort((a, b) => rooms.spots[a.id].room - rooms.spots[b.id].room);
        return [`${g.tutor.name}: ${roomRangeOf(rooms, g.id)}`, ...inOrder.map((s) => `${rooms.spots[s.id].room} ${shortNameOf(s, students)}`)].join('\n');
    });
    return ['Breakout rooms', ...parts].join('\n\n');
};

/** The groups with more students than the school plans for each tutor (`limit`), not counting anyone absent; none when it has no plan. */
export const overLimit = (groups, limit) => (limit
    ? groups.map((g) => ({ ...g, count: g.students.filter((s) => s.attendance !== 'Absent').length })).filter((g) => g.count > limit)
    : []);
