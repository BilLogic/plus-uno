/** A missed session's outcome, as its tag says it: waiting on the supervisor, then their decision. */
export const MISSED_TAGS = {
    pending: { text: 'Pending', appearance: 'info' },
    excused: { text: 'Excused', appearance: 'neutral' },
    unexcused: { text: 'Unexcused', appearance: 'warning' },
};

/**
 * Missed sessions as a supervisor reads them, newest first. One with no
 * `decision` waits for it; `unexcusedBefore` is the tutor's count this term
 * without it.
 */
export const MISSED_RECORDS = [
    {
        id: 'ben-carter-nov-5',
        tutor: 'Ben Carter',
        tutorId: 'ben-carter',
        school: 'Lincoln Middle',
        teacher: 'Ms. Whitaker',
        date: 'Thu, Nov 5',
        time: '3:30–4:30 PM',
        unexcusedBefore: 2,
        explanation: { reason: 'Illness', other: '', notes: 'I had a fever and messaged the lead at 2:40 PM.' },
    },
    {
        id: 'ben-carter-oct-28',
        tutor: 'Ben Carter',
        tutorId: 'ben-carter',
        school: 'Roosevelt Middle',
        teacher: 'Mr. Haddad',
        date: 'Wed, Oct 28',
        time: '10:00–11:00 AM',
        decision: 'unexcused',
        explanation: { reason: 'Transportation', other: '', notes: '' },
    },
    {
        id: 'ben-carter-oct-12',
        tutor: 'Ben Carter',
        tutorId: 'ben-carter',
        school: 'Westview K-8',
        teacher: 'Mr. Okafor',
        date: 'Mon, Oct 12',
        time: '2:15–3:15 PM',
        decision: 'excused',
        explanation: { reason: 'Academic commitment', other: '', notes: '' },
    },
    {
        id: 'ben-carter-sep-29',
        tutor: 'Ben Carter',
        tutorId: 'ben-carter',
        school: 'Lincoln Middle',
        teacher: 'Ms. Whitaker',
        date: 'Tue, Sep 29',
        time: '3:30–4:30 PM',
        decision: 'unexcused',
        explanation: { reason: 'Job conflict', other: '', notes: '' },
    },
];
