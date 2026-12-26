import React from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    StatusTag,
} from '@/components';

import { ATTENDANCE_TONE } from '../../toolkit/session/StudentTable.jsx';
import { column, PanelSteps, row, subtle } from '../sessions/panelPieces.jsx';
import { countOf } from './sessionViewModel.js';

/** "Fully engaged · Goal: Checked"; an absent student has neither. */
const lineOf = ({ attendance, engagement, goal }) => {
    if (attendance === 'Absent') return null;
    return [engagement ?? 'Engagement not marked', goal && `Goal: ${goal}`].filter(Boolean).join(' · ');
};

/** One tutor's students in a session, to read: what the tutor has marked for each, and the note they wrote. */
const StudentsPanel = ({ tutor, students, onOpenTutor, onPrevious, onNext, onClose }) => {
    const { all, here } = countOf(students);
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-students-panel="">
                <PanelHeader title={tutor.name} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div style={column('var(--stack-lg)')}>
                        <Heading size="xs" as="h3">{`${here} of ${all} students here`}</Heading>
                        <ul style={{ ...column('var(--stack-lg)'), margin: 0, padding: 0, listStyle: 'none' }}>
                            {students.map((student) => {
                                const line = lineOf(student);
                                return (
                                    <li key={student.id} style={column()}>
                                        <div style={{ ...row, justifyContent: 'space-between' }}>
                                            <span className="body-default">{student.name}</span>
                                            <StatusTag appearance={ATTENDANCE_TONE[student.attendance] ?? 'neutral'}>{student.attendance ?? 'Not marked'}</StatusTag>
                                        </div>
                                        {line && <span className="body-sm" style={subtle}>{line}</span>}
                                        {student.note && <p className="body-sm" style={{ margin: 0 }}>{student.note}</p>}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </PanelBody>
                <PanelFooter>
                    <PanelSteps noun="tutor" onPrevious={onPrevious} onNext={onNext} />
                    {onOpenTutor && <Button text={`Open ${tutor.name.split(' ')[0]}’s page`} onClick={onOpenTutor} />}
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

StudentsPanel.propTypes = {
    tutor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired }).isRequired,
    /** The tutor's students, with `attendance`, `engagement`, `goal` and `note` as far as they are marked. */
    students: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Opens the tutor's page. */
    onOpenTutor: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default StudentsPanel;
