import React from 'react';
import PropTypes from 'prop-types';

import { Card, EmptyState, Section, Skeleton } from '@/components';

import './TutorGroupsSection.scss';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { LoadFailed } from '../sessions/tableStates.jsx';
import { countOf } from './sessionViewModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Read-only', 'Empty', 'Loading', 'Errors'];

/** "4 of 5 here", or how many there are while nobody is marked. */
const hereLine = (students) => {
    const { all, here, unmarked } = countOf(students);
    if (unmarked === all) return `${all} ${all === 1 ? 'student' : 'students'}, not marked yet`;
    return `${here} of ${all} here`;
};

/** What a student's row says beside the name: nothing for one who is here on time, nor while nobody in the group is marked. */
const saidOf = (student, students) => {
    if (!student.attendance) return students.some((s) => s.attendance) ? 'Not marked' : null;
    return student.attendance === 'Present' ? null : student.attendance;
};

/**
 * Who works with whom in one session, to read: a card for each tutor with the
 * students the lead gave them. An absent or late student says so. The lead
 * moves students in their own view, never the supervisor here.
 */
const TutorGroupsSection = ({ groups = [], lead, isBefore = false, startsAt, status = 'ready', onRetry }) => {
    const total = groups.reduce((sum, group) => sum + group.students.length, 0);
    const by = lead ? `assigned by ${lead}` : 'no lead on this session';
    const body = () => {
        if (status === 'error') return <LoadFailed what="Assignments" onRetry={onRetry} />;
        if (status === 'loading') {
            return (
                <div className="plus-tutor-groups">
                    {[0, 1, 2, 3].map((i) => <Card key={i} surface="default"><Skeleton shape="text" lines={4} width="100%" /></Card>)}
                </div>
            );
        }
        if (groups.length === 0) {
            return (
                <EmptyState
                    spacing="compact"
                    header="Students aren’t assigned yet"
                    description={isBefore
                        ? `The lead assigns them once the session starts at ${startsAt}.`
                        : 'Each tutor’s students show here once the lead assigns them.'}
                />
            );
        }
        return (
            <ul className="plus-tutor-groups" aria-label="Tutors and their students">
                {groups.map(({ tutor, students }) => (
                    <li key={tutor.id} data-tutor-group={tutor.id}>
                        <Card surface="default" title={tutor.name} description={hereLine(students)} style={{ blockSize: '100%' }}>
                            <ul style={{ ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' }} aria-label={`${tutor.name}’s students`}>
                                {students.map((student) => (
                                    <li key={student.id} style={{ ...row, justifyContent: 'space-between' }}>
                                        <span style={student.attendance === 'Absent' ? subtle : undefined}>{student.name}</span>
                                        {saidOf(student, students) && <span className="body-sm" style={{ ...subtle, whiteSpace: 'nowrap' }}>{saidOf(student, students)}</span>}
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    </li>
                ))}
            </ul>
        );
    };
    return (
        <Section data-testid="tutor-groups" title="Assignments" description={status === 'ready' && total > 0 ? `${total} students with ${groups.length} tutors · ${by}` : undefined} isLoading={status === 'loading'}>
            {body()}
        </Section>
    );
};

TutorGroupsSection.propTypes = {
    /** Each tutor with the students the lead gave them, in roster order. */
    groups: PropTypes.arrayOf(PropTypes.shape({
        tutor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired }).isRequired,
        students: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string.isRequired,
            name: PropTypes.string.isRequired,
            attendance: PropTypes.oneOf(['Present', 'Late', 'Absent']),
        })).isRequired,
    })),
    /** Who leads the session, when someone does. */
    lead: PropTypes.string,
    /** The session has not started. */
    isBefore: PropTypes.bool,
    /** Its start as the empty state says it: "2:10 PM". */
    startsAt: PropTypes.string,
    /** Whether the assignments are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default TutorGroupsSection;
