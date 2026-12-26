import React from 'react';
import PropTypes from 'prop-types';

import {
    Facts,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    SectionMessage,
} from '@/components';

import { formatTime } from '../../shared/sessionTimes.js';
import { dateLabel, toDate } from '../../toolkit/sessions/slotDates.js';
import { momentOf } from './escalationModel.js';
import { column, PanelSteps, subtle } from './panelPieces.jsx';

/** What one tutor reported after one session, to read: a supervisor changes nothing here. */
const ReflectionPanel = ({ reflection, onOpenEscalation, onPrevious, onNext, onClose }) => (
    // The Panel floats outside the page's heading outline: its title opens at h2.
    <HeadingContextProvider value={2}>
        <PanelContainer data-reflection-panel="">
            <PanelHeader title={`${reflection.tutor} · reflection`} actions={<PanelCloseAction onClick={onClose} />} />
            <PanelBody>
                <div style={column('var(--stack-xl)')}>
                    <div style={column()}>
                        <Heading size="sm" as="h3">{`${reflection.school}, ${dateLabel(toDate(reflection.sessionAt))}, ${formatTime(reflection.sessionAt)}`}</Heading>
                        <span className="body-sm" style={subtle}>{`Submitted ${momentOf(reflection.submittedAt)}`}</span>
                        {reflection.editedAt && <span className="body-sm" style={subtle}>{`Edited ${momentOf(reflection.editedAt)}`}</span>}
                    </div>
                    {reflection.escalationId && (
                        <SectionMessage
                            title="Escalated"
                            headingLevel={3}
                            dismissible={false}
                            actions={onOpenEscalation ? [{ text: 'Open escalation', onClick: onOpenEscalation }] : undefined}
                        >
                            {`${reflection.tutor.split(' ')[0]} raised a concern in this reflection.`}
                        </SectionMessage>
                    )}
                    <Facts
                        items={[
                            { label: 'How did the session go?', value: `${reflection.rating} of 5` },
                            { label: 'Recording', value: reflection.recording },
                        ]}
                    />
                    <div style={column('var(--stack-lg)')}>
                        <Heading size="xs" as="h3">Students</Heading>
                        <ul style={{ ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' }}>
                            {reflection.students.map(({ name, progress, effort, engagement }) => (
                                <li key={name} style={column('0')}>
                                    <span className="body-default">{name}</span>
                                    <span className="body-sm" style={subtle}>{[progress, effort, engagement].join(' · ')}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div style={column()}>
                        <Heading size="xs" as="h3">Session note</Heading>
                        {reflection.note
                            ? <p className="body-default" style={{ margin: 0 }}>{reflection.note}</p>
                            : <span className="body-default" style={subtle}>No note</span>}
                    </div>
                </div>
            </PanelBody>
            <PanelFooter>
                <PanelSteps noun="reflection" onPrevious={onPrevious} onNext={onNext} />
            </PanelFooter>
        </PanelContainer>
    </HeadingContextProvider>
);

ReflectionPanel.propTypes = {
    /** One of `REFLECTIONS`. */
    reflection: PropTypes.object.isRequired,
    /** Opens the escalation it raised. */
    onOpenEscalation: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default ReflectionPanel;
