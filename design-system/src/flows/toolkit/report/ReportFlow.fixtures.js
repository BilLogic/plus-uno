/**
 * Canned data only Report what happened draws; the session it reports on is
 * `REPORT_SESSION` in `../fixtures.js`.
 *
 * - `reasons` — the answers to "Why didn't it happen?", in the order the
 *   boards list them.
 * - `reasonTips` — each reason's example, shown in its Tooltip.
 */
export const REPORT_FIXTURES = {
    reasons: [
        'Unforeseen circumstances',
        'Technical difficulties',
        'Participant absence',
        'Schedule conflict',
        'Communication error',
        'Other',
    ],
    reasonTips: {
        'Unforeseen circumstances': 'Emergencies or sudden disruptions.',
        'Technical difficulties': 'Internet issues or software malfunctions.',
        'Participant absence': 'Student no-show or tutor unavailable.',
        'Schedule conflict': 'Overlapping commitments.',
        'Communication error': 'Missed notifications or miscommunication.',
        Other: 'Anything not listed. Add a short note.',
    },
};
