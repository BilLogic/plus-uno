import React from 'react';
import PropTypes from 'prop-types';

import {
    Facts,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    SectionMessage,
} from '@/components';

import { monthDay } from '../../toolkit/sessions/slotDates.js';
import { column, PanelSteps } from '../sessions/panelPieces.jsx';
import { askOf, classWords, count, isPending, schoolOf, sentWord } from './studentModel.js';

const STATUS_WORDS = { active: 'Active', left: 'Left the school', removed: 'Off the roster' };

/** One student, to read: where they are, who tutors them, and any request that waits on them. */
const StudentPanel = ({ student, requests = [], now, onOpenRequest, onPrevious, onNext, onClose }) => (
    // The Panel floats outside the page's heading outline: its title opens at h2.
    <HeadingContextProvider value={2}>
        <PanelContainer data-student-panel="">
            <PanelHeader title={student.name} actions={<PanelCloseAction onClick={onClose} />} />
            <PanelBody>
                <div style={column('var(--stack-xl)')}>
                    {requests.map((request) => (
                        <SectionMessage
                            key={request.id}
                            title={askOf(request)}
                            headingLevel={3}
                            dismissible={false}
                            actions={onOpenRequest ? [{ text: 'Open request', onClick: () => onOpenRequest(request.id) }] : undefined}
                        >
                            {`${request.from} asked ${sentWord(request.sentAt, now).toLowerCase() === 'today' ? 'today' : `on ${monthDay(request.sentAt.slice(0, 10))}`}.`}
                        </SectionMessage>
                    ))}
                    <Facts
                        items={[
                            { label: 'Status', value: STATUS_WORDS[student.status] },
                            ...(student.legalName ? [{ label: 'Legal name', value: student.legalName }] : []),
                            { label: 'School', value: schoolOf(student) },
                            { label: 'Teacher', value: classWords(student.classId) },
                            ...(isPending(student.upcoming?.on, now) ? [{ label: `From ${monthDay(student.upcoming.on)}`, value: classWords(student.upcoming.classId) }] : []),
                            { label: 'Grade', value: student.grade ? String(student.grade) : 'Not given yet' },
                            { label: 'Group', value: student.group ?? 'None yet' },
                            { label: student.tutors.length === 1 ? 'Tutor' : 'Tutors', value: student.tutors.join(', ') || 'None yet' },
                            { label: 'School ID', value: student.schoolId ?? 'Not given yet' },
                            { label: 'On record', value: `${count(student.sessions, 'session')}, ${count(student.notes, 'note')}` },
                            { label: 'Last session', value: student.lastSession ? sentWord(student.lastSession, now) : 'None yet' },
                        ]}
                    />
                </div>
            </PanelBody>
            <PanelFooter>
                <PanelSteps noun="student" onPrevious={onPrevious} onNext={onNext} />
            </PanelFooter>
        </PanelContainer>
    </HeadingContextProvider>
);

StudentPanel.propTypes = {
    /** One of `STUDENTS`, with what changed on it since. */
    student: PropTypes.object.isRequired,
    /** The requests that wait on this student. */
    requests: PropTypes.arrayOf(PropTypes.object),
    now: PropTypes.string.isRequired,
    /** Opens one in Roster requests. */
    onOpenRequest: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default StudentPanel;
