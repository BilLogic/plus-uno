/**
 * Sample data for Admin › Sessions, Escalations tab: the concerns raised in
 * reflections and coaching reviews, as Sam Rivera sees them on Thu, Nov 19 at
 * 1:52 PM. Three are open, one of them from Sam's own tutors.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

/** Who can own an escalation. */
export const SUPERVISORS = ['Dana Morris', 'Priya Nair', 'Sam Rivera'];

export const PRIORITIES = ['High', 'Medium', 'Low'];

/** What an escalation can be about, as a reflection asks it. */
export const CONCERNS = ['Well-being concern', 'Behavioral concern', 'School staff behavior', 'Tutor or lead behavior', 'Other concern'];

/**
 * Every escalation, open and closed.
 *
 * - `about`: who it concerns, a student or, from a coaching review, a tutor.
 * - `reporter`: the tutor whose reflection raised it; a coaching review has none.
 * - `sessionAt`: the session's start; `raisedAt`: when it was raised. Local time.
 * - `due`: a day set by hand; left out, the priority decides it.
 * - `isMine`: it comes from one of Sam's own tutors.
 * - `closed`: once closed, by whom, when, the closing note and whether the
 *   reporter sees it.
 */
export const ESCALATIONS = [
    {
        id: 'jalen-thompson',
        about: 'Jalen Thompson',
        reporter: 'Grace Kim',
        concern: 'Well-being concern',
        source: 'Reflection',
        priority: 'High',
        owner: 'Sam Rivera',
        school: 'Carver Middle',
        teacher: 'Mr. Grant',
        sessionAt: '2026-11-18T14:10',
        raisedAt: '2026-11-18T15:12',
        recording: '50 min',
        quote: 'Said he feels stuck on fractions and doesn’t want to come back; frustrated and quiet the whole session.',
        tags: ['Needs support', 'Low energy'],
        activity: [
            { id: 'raised', title: 'Raised by Grace Kim', at: '2026-11-18T15:12' },
            { id: 'owner', title: 'Given to Sam Rivera', at: '2026-11-18T15:12' },
            { id: 'priority', title: 'Sam Rivera set High', at: '2026-11-18T16:05' },
        ],
        isMine: true,
    },
    {
        id: 'noor-haddad',
        about: 'Noor Haddad',
        reporter: 'Leah Park',
        concern: 'Behavioral concern',
        source: 'Reflection',
        priority: 'Medium',
        owner: 'Dana Morris',
        school: 'Garfield Middle',
        teacher: 'Ms. Rowe',
        sessionAt: '2026-11-18T14:10',
        raisedAt: '2026-11-18T15:30',
        recording: '48 min',
        quote: 'Kept muting the group and left twice. Came back when I asked, but the others lost the thread.',
        tags: ['On track', 'Distracted'],
        activity: [
            { id: 'raised', title: 'Raised by Leah Park', at: '2026-11-18T15:30' },
            { id: 'owner', title: 'Given to Dana Morris', at: '2026-11-18T15:30' },
        ],
        isMine: false,
    },
    {
        id: 'theo-lang',
        about: 'Theo Lang',
        concern: 'Tutor or lead behavior',
        source: 'Coaching review',
        priority: 'Medium',
        owner: 'Dana Morris',
        school: 'Westview K-8',
        teacher: 'Ms. Frost',
        sessionAt: '2026-11-16T08:40',
        raisedAt: '2026-11-17T10:20',
        recording: '46 min',
        quote: 'Gave the answers for most of the second half instead of asking for the next step.',
        tags: [],
        activity: [
            { id: 'raised', title: 'Raised from a coaching review', at: '2026-11-17T10:20' },
            { id: 'owner', title: 'Given to Dana Morris', at: '2026-11-17T10:20' },
        ],
        isMine: false,
    },
    ...[
        ['kiera-wintervale', 'Kiera Wintervale', 'Jordan Diaz', 'Well-being concern', 'High', 'Lincoln Middle', 'Ms. Whitaker', '2026-11-12T15:30', '2026-11-12T16:40', '2026-11-13T11:10', 'Called the school counselor; she checked in with Kiera’s family that week.', true, 'Cried when we opened the ratio table and said nothing goes right this month.'],
        ['mateo-ruiz', 'Mateo Ruiz', 'Gwen Dalton', 'Behavioral concern', 'Medium', 'Adams Middle', 'Mr. Shaw', '2026-11-05T14:30', '2026-11-05T16:40', '2026-11-06T14:25', 'Moved the student to a lead’s group; the teacher agreed.', true, 'Wrote rude notes on the shared board about another student.'],
        ['nia-coleman', 'Nia Coleman', 'Grace Kim', 'School staff behavior', 'Low', 'Carver Middle', 'Mr. Grant', '2026-10-28T14:10', '2026-10-28T16:40', '2026-11-03T10:40', 'Talked with Mr. Grant; the aide stays in the room now.', false, 'The aide left for twenty minutes and nobody at the school answered.'],
        ['dev-kapoor', 'Dev Kapoor', null, 'Tutor or lead behavior', 'High', 'Lincoln Middle', 'Ms. Whitaker', '2026-11-11T12:50', '2026-11-11T16:40', '2026-11-13T16:30', 'Talked with Dev about the conduct flag; folded into the November review.', false, 'Raised their voice at a student who had not started the warm-up.'],
        ['jayden-reyes', 'Jayden Reyes', 'Felix Hart', 'Behavioral concern', 'Medium', 'Lincoln Middle', 'Ms. Whitaker', '2026-10-28T15:30', '2026-10-28T16:40', '2026-10-29T09:15', 'Moved him next to a lead; no repeat the next week.', false, 'Talked over the others for most of the session.'],
        ['room-12', 'Room 12', 'Mia Castro', 'Other concern', 'Medium', 'Madison Middle', 'Mr. Bell', '2026-10-19T10:20', '2026-10-19T16:40', '2026-10-22T13:05', 'Fire drill mid-session. The school now pauses sessions during drills.', true, 'The whole class left halfway and nobody told us why.'],
    ].map(([id, about, reporter, concern, priority, school, teacher, sessionAt, raisedAt, closedAt, note, isShared, quote]) => ({
        id,
        about,
        ...(reporter ? { reporter } : {}),
        concern,
        source: reporter ? 'Reflection' : 'Coaching review',
        priority,
        owner: 'Sam Rivera',
        school,
        teacher,
        sessionAt,
        raisedAt,
        recording: '50 min',
        quote,
        tags: [],
        activity: [],
        isMine: true,
        closed: { by: 'Sam Rivera', at: closedAt, note, isShared: Boolean(reporter) && isShared },
    })),
];
