/**
 * Canned answers that span the Reflection flow's steps, so no one step owns
 * them (see the ownership contract in `steps.js`). Session data is in
 * `../fixtures.js`.
 */
import { REFLECTION_SESSION } from '../fixtures.js';
import SessionInformationStep from './SessionInformationStep.jsx';
import { followUpFor } from './StudentsStep.fixtures.js';

const IRIS = 'iris-calloway';

/** Each present or late student's Goal progress, Effort and supervisor concern answer, as board 3.6 shows them. */
const STUDENT_PICKS = {
    [IRIS]: [{ choice: 'Needs support' }, { choice: 'Gave up quickly' }, { choices: ['No'] }],
    'mateo-brandt': [{ choice: 'Ahead of goal' }, { choice: 'Went above and beyond' }, { choices: ['No'] }],
    'wren-haddad': [{ choice: 'On track' }, { choice: 'Consistent' }, { choices: ['No'] }],
    'tobias-kerr': [{ choice: 'On track' }, { choice: 'Consistent' }, { choices: ['No'] }],
};

const byStudent = (at) => Object.fromEntries(Object.entries(STUDENT_PICKS).map(([id, picks]) => [id, picks[at]]));

/**
 * A submitted reflection's answers, by step id: all three steps complete,
 * as board 3.6 holds them. Students' View story and the Reflections
 * journey's View both open it. The recording uploaded, every student answered
 * with Iris's follow-up written, and Wrap-up rated 2 with Tech friction and
 * nothing for the supervisor.
 */
export const SUBMITTED_REFLECTION_ANSWERS = {
    [SessionInformationStep.id]: {
        ...SessionInformationStep.initialAnswers(REFLECTION_SESSION),
        recording: { state: 'uploaded', percent: 100 },
    },
    students: {
        progress: byStudent(0),
        effort: byStudent(1),
        concerns: byStudent(2),
        followUps: { [IRIS]: { asked: true, question: followUpFor({ id: IRIS, firstName: 'Iris' }).question } },
    },
    'wrap-up': { rating: 2, better: ['Tech friction'], concern: { choices: ['No'], description: '' } },
};
