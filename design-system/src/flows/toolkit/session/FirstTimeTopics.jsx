import React from 'react';
import PropTypes from 'prop-types';

/**
 * What to talk about with a student, by first name, in the order the tutor
 * training gives: say hello, ask about their day, then the work. They are
 * suggestions: the kickoff has no script and nothing here is required.
 */
export const firstTimeTopics = (first) => [
    `Say hi to ${first} by name and ask how their day is going.`,
    'Ask about something fun they did lately, before any math.',
    'Ask what they’re working on, and have them share their screen.',
    'Ask for one thing they want to finish today.',
    'Show them how to raise their hand in Zoom, and say you’ll be back.',
];

const STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' };
const LIST = { margin: 0, paddingInlineStart: 'var(--inline-xl)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };
const HINT = { margin: 0, color: 'var(--ds-text-subtle)' };

/**
 * The kickoff with a student no tutor has written about yet: suggested topics
 * in Tips' place, and what to write in Today's note under them. The note is
 * the only thing kept, and the next tutor's tips start from it.
 */
const FirstTimeTopics = ({ firstName }) => (
    <div style={STACK} data-first-time>
        <ul className="body-default" style={LIST}>
            {firstTimeTopics(firstName).map((topic) => <li key={topic}>{topic}</li>)}
        </ul>
        <p className="body-sm" style={HINT}>
            In Today’s note, write what helped and what to follow up on. Leave out diagnoses, labels and private details.
        </p>
    </div>
);

FirstTimeTopics.propTypes = {
    /** The student's first name, as the pop-up shows them. */
    firstName: PropTypes.string.isRequired,
};

export default FirstTimeTopics;
