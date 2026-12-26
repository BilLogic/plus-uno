/**
 * The student notes a reflection shares when it is submitted. Each tutor's
 * rough note is polished (wording only, the same canned fixes as Tidy up),
 * shown on Wrap-up, and posted under their name: nothing is shared that was
 * not on screen first. The tutor's own words stay as written in the `students`
 * answers' `notes`; what was shared is kept beside them in `shared`.
 *
 * The tutor's choices sit in the `wrap-up` answers as `notes`, by student id:
 * `{ from, use: 'mine' }` or `{ from, text }` (their own edit). `from` is the
 * note the choice was made about, so a note rewritten since is polished anew.
 */
import { TIDY } from './StudentsStep.fixtures.js';

/** The note with its wording fixed, or as written when there is nothing to fix. */
export const polishOf = (studentId, text) => (TIDY[studentId]?.original === text
    ? TIDY[studentId].segments.map((segment) => (typeof segment === 'string' ? segment : segment.to)).join('')
    : text);

/**
 * One entry per student with a note, absent ones too (their Today's note has
 * nowhere else to be seen before it is shared): `{ student, mine,
 * polished, using, text }`, where `text` is what will be shared and `using`
 * is `polished`, `mine` or `edited`. A note the tutor has already been
 * through with Tidy up is left as they decided it.
 */
export const sharedNotesOf = (flowAnswers = {}, session) => session.students.flatMap((student) => {
    const answers = flowAnswers.students ?? {};
    const mine = answers.notes?.[student.id] ?? student.note?.text ?? '';
    if (!mine.trim()) return [];
    // Already shared, or through Tidy up: these words are settled.
    const settled = answers.shared?.[student.id] === mine || answers.tidied?.[student.id] === mine;
    const polished = settled ? mine : polishOf(student.id, mine);
    const kept = flowAnswers['wrap-up']?.notes?.[student.id];
    const choice = kept?.from === mine ? kept : null;
    let using = 'polished';
    let text = polished;
    if (choice?.use === 'mine') [using, text] = ['mine', mine];
    else if (choice && choice.text !== undefined) [using, text] = ['edited', choice.text];
    return [{ student, mine, polished, using, text }];
});

const textsOf = (entries) => Object.fromEntries(entries.map(({ student, text }) => [student.id, text]));

/** The answers with `students.shared` holding what Submit shares, exactly as Wrap-up lists it. */
export const withSharedNotes = (answers, session) => ({
    ...answers,
    students: { ...answers.students, shared: textsOf(sharedNotesOf(answers, session)) },
});

/** The answers of a reflection sent before Wrap-up listed notes: its notes count as shared as written. */
export const asAlreadyShared = (answers, session) => (answers.students?.shared ? answers : {
    ...answers,
    students: {
        ...answers.students,
        shared: Object.fromEntries(sharedNotesOf(answers, session).map(({ student, mine }) => [student.id, mine])),
    },
});

/** Whether saving now would share something other than what was shared last. */
export const sharingChanged = (answers, session) => {
    const now = textsOf(sharedNotesOf(answers, session));
    const was = answers.students?.shared ?? {};
    return [...new Set([...Object.keys(now), ...Object.keys(was)])].some((id) => (now[id] ?? '') !== (was[id] ?? ''));
};
