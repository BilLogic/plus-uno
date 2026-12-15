/**
 * Three made-up students for the past-notes states, with the notes the
 * pop-up gets for each (`{ when, author, text }`, newest first, "You" for the
 * signed-in tutor). Other tutors' notes sit among them: they never count.
 */
export const NO_PAST_NOTES = {
    student: { id: 'nova-ellis', name: 'Nova Ellis', firstName: 'Nova', goalStatus: 'Checked' },
    notes: [
        { when: 'Nov 11', author: 'Priya S.', text: 'Likes to read the problem aloud before starting.' },
    ],
};

export const TWO_PAST_NOTES = {
    student: { id: 'kit-morales', name: 'Kit Morales', firstName: 'Kit', goalStatus: 'Checked' },
    notes: [
        { when: 'Nov 12', author: 'You', text: 'Says his name KEET. Prefers the whiteboard over talking a problem through.' },
        { when: 'Nov 10', author: 'Dana R.', text: 'Quick with facts, slower on word problems.' },
        { when: 'Nov 5', author: 'You', text: 'Stuck on negative slopes. Revisit next time.' },
    ],
};

/** Six of the tutor's own notes, one of them blank, so five count. */
export const SIX_PAST_NOTES = {
    student: { id: 'ravi-okafor', name: 'Ravi Okafor', firstName: 'Ravi', goalStatus: 'Checked' },
    notes: [
        { when: 'Nov 12', author: 'You', text: 'Finished the worksheet early and asked for a harder one.' },
        { when: 'Nov 11', author: 'Marcus L.', text: 'Rushed the units twice. Reading the problem back fixed it.' },
        { when: 'Nov 10', author: 'You', text: 'Needs a check-in to get started. Once going, works alone.' },
        { when: 'Nov 5', author: 'You', text: '' },
        { when: 'Oct 29', author: 'You', text: 'Explained his steps clearly without being asked.' },
        { when: 'Oct 22', author: 'You', text: 'Phone out during the second problem. A quick reset worked.' },
        { when: 'Oct 15', author: 'You', text: 'First session. Quiet at first, then warmed up after one easy problem.' },
    ],
};
