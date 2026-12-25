/** The attendance a student counts as having been in the session with. */
const ATTENDED = ['Present', 'Late'];

/**
 * The students a reflection asks about: the present and late ones, in roster
 * order, by the attendance Session information settled on (or the session's
 * own, before that step is answered).
 *
 * @param {object} flowAnswers every step's answers, by step id
 * @param {object} session the session fixture
 * @returns {object[]} the session's student records
 */
export const reflectedStudents = (flowAnswers = {}, session) => {
    const settled = flowAnswers['session-information']?.attendance ?? {};
    return session.students.filter((student) => ATTENDED.includes(settled[student.id]?.attendance ?? student.attendance));
};

/** Whether a student's supervisor concern answer, `{ choices, description }`, raises a concern: some choice, and not "No". */
export const raisesConcern = (answer) => {
    const choices = answer?.choices ?? [];
    return choices.length > 0 && !choices.includes('No');
};

/**
 * A closed escalation, as the one tag on its session's row tells it in Sessions
 * and in Reflections: that it closed, then what the supervisor did.
 *
 * @param {string} note the supervisor's closing note, with their name
 * @returns {string}
 */
export const closedEscalationTip = (note) => `Escalation closed. ${note}`;

/**
 * What the submitted reflection sent on to the supervisor, as the sentences
 * the confirmation shows before "You can still change any answer from
 * Reflections." One sentence names every present or late student a concern
 * was raised about (students `concerns[studentId]`, declared in `steps.js`),
 * by first name in roster order, joined with "and". One more says a concern
 * about the whole session went (Wrap-up's `concern`). With no supervisor to
 * name there is no sentence.
 *
 * @param {object} flowAnswers every step's answers, by step id
 * @param {object} session the session fixture
 * @returns {string[]} e.g. `['Your escalation about Iris and Mateo went to Sam R.']`
 */
export const escalationsOf = (flowAnswers = {}, session) => {
    const recipient = session?.supervisor?.name;
    if (!recipient) return [];
    const concerns = flowAnswers.students?.concerns ?? {};
    const names = reflectedStudents(flowAnswers, session)
        .filter((student) => raisesConcern(concerns[student.id]))
        .map((student) => student.firstName);
    // A name that ends in an initial ("Sam R.") already ends the sentence.
    const supervisor = recipient.replace(/\.$/, '');
    return [
        names.length ? `Your escalation about ${names.join(' and ')} went to ${supervisor}.` : null,
        raisesConcern(flowAnswers['wrap-up']?.concern) ? `Your concern about the session went to ${supervisor}.` : null,
    ].filter(Boolean);
};
