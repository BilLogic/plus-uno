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

/**
 * How many breakout rooms to create, by the rule leads are taught: one for
 * each student, and spare ones for each tutor (3 with up to 4 tutors, 2 with
 * up to 8, 1 with more).
 */
export const roomsFor = (students, tutors) => {
    let spare = 1;
    if (tutors <= 4) spare = 3;
    else if (tutors <= 8) spare = 2;
    return students + spare * tutors;
};
