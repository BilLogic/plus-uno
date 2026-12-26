import React from 'react';
import PropTypes from 'prop-types';

import { Avatar, Button, EmptyState, Section } from '@/components';

import { isHere, whereabouts } from './assignments.js';
import { FieldMenu } from './StudentTable.jsx';
import { ATTENDANCE_OPTIONS } from '../fixtures.js';
import './RosterSectionLeadTutor.scss';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Indicators'];

/** What marking a tutor does, where only a person may let an agent do it. Nobody's students move by it. */
const confirmOf = (tutor, value) => `Marks ${tutor.name} ${value}\n${value === 'Absent' ? 'Their students need a tutor until you reassign them' : 'Nobody’s students move'}`;

const Row = ({ person, children }) => (
    <li className="plus-lead-roster-row" data-person={person.id}>
        <Avatar initials={person.initials} size={32} />
        <span className="body-default plus-lead-roster-name">{person.name}</span>
        {children}
    </li>
);

Row.propTypes = {
    person: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired, initials: PropTypes.string }).isRequired,
    children: PropTypes.node,
};

/**
 * Who is on the session, for the lead: each tutor with an attendance menu,
 * and beside them each student as they stand, to read. Tutors mark their own
 * students in Work with students. Marking a tutor moves nobody's students.
 * Add tutor is for one who joined but isn't in the list.
 */
const RosterSectionLeadTutor = ({ tutors, students, onMarkTutor, onAddTutor }) => (
    <div className="plus-lead-roster">
        <Section title={`Tutors (${tutors.length})`} actions={onAddTutor ? <Button text="Add tutor" iconBefore="plus" onClick={onAddTutor} /> : undefined}>
            {tutors.length ? (
                <ul className="plus-lead-roster-list" aria-label="Tutors">
                    {tutors.map((tutor) => (
                        <Row key={tutor.id} person={tutor}>
                            <FieldMenu
                                field="Attendance"
                                cell="tutor-attendance"
                                student={tutor}
                                value={tutor.attendance}
                                options={ATTENDANCE_OPTIONS}
                                onPick={(value) => onMarkTutor?.(tutor.id, value)}
                                confirmFor={(value) => confirmOf(tutor, value)}
                            />
                        </Row>
                    ))}
                </ul>
            ) : (
                <EmptyState spacing="compact" header="No tutors yet" description="Tutors who sign up for this session show here. Request tutors asks for more in Slack." />
            )}
        </Section>
        <Section title={`Students (${students.length})`}>
            {students.length ? (
                <ul className="plus-lead-roster-list" aria-label="Students">
                    {students.map((student) => (
                        <Row key={student.id} person={student}>
                            <span className="body-sm" style={{ color: isHere(student.attendance) ? 'var(--ds-text)' : 'var(--ds-text-subtle)' }}>
                                {whereabouts(student.attendance) ?? student.attendance}
                            </span>
                        </Row>
                    ))}
                </ul>
            ) : (
                <EmptyState spacing="compact" header="No students on this roster" description="Students show here once they are on the class roster." />
            )}
        </Section>
    </div>
);

const personShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string,
    /** `Present`, `Late`, `Absent`, or null while not marked. */
    attendance: PropTypes.oneOf(ATTENDANCE_OPTIONS),
});

RosterSectionLeadTutor.propTypes = {
    /** The session's tutors, in the roster's order; the lead isn't one of them. */
    tutors: PropTypes.arrayOf(personShape).isRequired,
    /** The session's students, in the roster's order. */
    students: PropTypes.arrayOf(personShape).isRequired,
    /** Marks a tutor: called with the tutor's id and `Present`, `Late` or `Absent`. */
    onMarkTutor: PropTypes.func,
    /** Opens Add tutor; without it there is no button. */
    onAddTutor: PropTypes.func,
};

export default RosterSectionLeadTutor;
