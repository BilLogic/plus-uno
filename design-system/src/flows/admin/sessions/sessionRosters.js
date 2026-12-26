import { hasStarted } from '../session-view/sessionViewModel.js';
import { classOf } from '../students/studentModel.js';

/** Which class a student is in on a day, or null once they are off the roster. A move that starts later counts from its day. */
const classOn = (student, day) => {
    if (student.status !== 'active') return null;
    const { classId, upcoming } = student;
    return classOf(upcoming && upcoming.on <= day ? upcoming.classId : classId);
};

const isTaughtIn = (session) => {
    const day = session.startsAt.slice(0, 10);
    return (student) => {
        const taught = classOn(student, day);
        return taught?.school === session.school && taught.teacher === session.teacher;
    };
};

/**
 * The sessions with who joined or left their class counted.
 *
 * `sessions` give each `roster` as it was with the students in `before`. One
 * that has not started goes up or down by what changed in its teacher's class
 * since. One that has started keeps the roster it ran with. A session whose
 * teacher has no class in Students stays as given.
 */
export const withRosters = (sessions, { before, students, now }) => {
    if (students === before) return sessions;
    return sessions.map((session) => {
        if (hasStarted(session, now)) return session;
        const isTaught = isTaughtIn(session);
        const change = students.filter(isTaught).length - before.filter(isTaught).length;
        return change === 0 ? session : { ...session, roster: session.roster + change };
    });
};
