/** The sample reading list the stories and docs share: one student, four sources. */
export const SAMPLE_SOURCES = [
    {
        key: 'notes', icon: 'user', label: 'Your notes on Maya', status: 'Reading your notes',
        lines: [
            { when: 'Mar 30', text: 'Asked to redo #4 on her own.' },
            { when: 'Apr 6', text: 'Likes to write it out before answering.' },
            { when: 'Apr 13', text: 'Checked her work without being asked.' },
            { when: 'Today', text: 'quiet during word problems', hit: true },
        ],
        finding: 'Today she went quiet on word problems.',
    },
    {
        key: 'reflections', icon: 'clock', label: 'Her previous 6 reflections', status: 'Reading 6 reflections',
        lines: [
            { when: 'Mar 2', text: 'On track. Warmed up fast.' },
            { when: 'Mar 9', text: 'Consistent. Asked good questions.' },
            { when: 'Mar 23', text: 'On track. Helped with step 1.' },
            { when: 'Mar 16', text: 'Quiet on fractions, then got them all.', hit: true },
        ],
        finding: 'Quiet has meant working it out before.',
    },
    {
        key: 'transcript', icon: 'ellipsis', label: 'Past session transcript', status: 'Reading a past transcript',
        lines: [
            { when: '3:48', text: 'You: Okay, try number five.' },
            { when: '3:49', text: 'Maya: Mm-hm.' },
            { when: '3:51', text: 'You: How is it going over there?' },
            { when: '3:52', text: 'Maya: Hold on, I am writing it out.', hit: true },
        ],
        finding: 'She said she was writing, not whether it worked.',
    },
    {
        key: 'recording', icon: 'video', label: 'Past session recording', status: 'Checking a past recording',
        clip: { start: '3:30', end: '4:30', mark: '3:52 to 4:31', from: 0.45, to: 0.7 },
        finding: 'A long quiet stretch only you can read.',
    },
];
