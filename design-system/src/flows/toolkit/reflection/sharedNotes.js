/**
 * The student notes a reflection shares when it is submitted. Each tutor's
 * rough note is polished (wording only, the same canned fixes as Tidy up),
 * shown on Wrap-up, and posted under their name: nothing is shared that was
 * not on screen first.
 *
 * The tutor's choices sit in the `wrap-up` answers as `notes`, by student id:
 * `{ from, use: 'mine' }` or `{ from, text }` (their own edit). `from` is the
 * note the choice was made about, so a note rewritten since is polished anew.
 */
import { reflectedStudents } from './escalations.js';
import { TIDY } from './StudentsStep.fixtures.js';

/** The note with its wording fixed, or as written when there is nothing to fix. */
export const polishOf = (studentId, text) => (TIDY[studentId]?.original === text
    ? TIDY[studentId].segments.map((segment) => (typeof segment === 'string' ? segment : segment.to)).join('')
    : text);

/**
 * One entry per present or late student with a note: `{ student, mine,
 * polished, using, text }`, where `text` is what will be shared and `using`
 * is `polished`, `mine` or `edited`. A note the tutor has already been
 * through with Tidy up is left as they decided it.
 */
export const sharedNotesOf = (flowAnswers = {}, session) => reflectedStudents(flowAnswers, session).flatMap((student) => {
    const answers = flowAnswers.students ?? {};
    const mine = answers.notes?.[student.id] ?? student.note?.text ?? '';
    if (!mine.trim()) return [];
    const polished = answers.tidied?.[student.id] === mine ? mine : polishOf(student.id, mine);
    const kept = flowAnswers['wrap-up']?.notes?.[student.id];
    const choice = kept?.from === mine ? kept : null;
    let using = 'polished';
    let text = polished;
    if (choice?.use === 'mine') [using, text] = ['mine', mine];
    else if (choice && choice.text !== undefined) [using, text] = ['edited', choice.text];
    return [{ student, mine, polished, using, text }];
});

/** The answers as they are once sent: each session note reads as it was shared. */
export const withSharedNotes = (answers, session) => {
    const shared = sharedNotesOf(answers, session);
    if (!shared.length) return answers;
    const notes = { ...answers.students?.notes };
    shared.forEach(({ student, text }) => { notes[student.id] = text; });
    return { ...answers, students: { ...answers.students, notes } };
};
