/** The attendance a student counts as having been in the session with. */
const ATTENDED = ['Present', 'Late'];

/**
 * The students a reflection asks about: the present and late ones, in roster
 * order, by the attendance Session information settled on (or the session's
 * own, before that step is answered).
 *
 * @param {object} session the session fixture
 * @param {object} flowAnswers every step's answers, by step id
 * @returns {object[]} the session's student records
 */
export const reflectedStudents = (session, flowAnswers = {}) => {
    const settled = flowAnswers['session-information']?.attendance ?? {};
    return session.students.filter((student) => ATTENDED.includes(settled[student.id]?.attendance ?? student.attendance));
};

/**
 * Whether a supervisor concern answer raises a concern: any choice but "No".
 * An answer is `{ choices, description }`, or a bare list of choices.
 */
export const raisesConcern = (answer) => {
    const choices = Array.isArray(answer) ? answer : answer?.choices ?? [];
    return choices.some((choice) => choice !== 'No');
};

/** "Iris", "Iris and Tobias", "Iris, Mateo and Tobias". */
const listOf = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/**
 * What the submitted reflection sent on to the supervisor, as the sentences
 * the confirmation shows before "You can still change any answer from
 * Reflections." Read from the answers the steps declare in `steps.js`: a
 * concern raised about a present or late student (students
 * `concerns[studentId]`), then one about the whole session (wrap-up
 * `concern`). One sentence names them all, or there is none.
 *
 * @param {object} flowAnswers every step's answers, by step id
 * @param {object} session the session fixture
 * @returns {string[]} e.g. `['Your escalation about Iris and this session went to Sam R.']`
 */
export const escalationsOf = (flowAnswers = {}, session) => {
    const concerns = flowAnswers.students?.concerns ?? {};
    const names = reflectedStudents(session, flowAnswers)
        .filter((student) => raisesConcern(concerns[student.id]))
        .map((student) => student.firstName);
    if (raisesConcern(flowAnswers['wrap-up']?.concern)) names.push('this session');
    if (!names.length) return [];
    // A name that ends in an initial ("Sam R.") already ends the sentence.
    const supervisor = session.supervisor.name.replace(/\.$/, '');
    return [`Your escalation about ${listOf(names)} went to ${supervisor}.`];
};
