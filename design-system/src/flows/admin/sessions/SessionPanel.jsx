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
    SectionMessage,
    StatusTag,
} from '@/components';

import { column, PanelSteps, Person, row, subtle } from './panelPieces.jsx';
import { makeLeadConfirm } from './useCallOffDecisions.jsx';
import { comingTo, hasEnded, leadOf, whenOf } from './scheduleModel.js';

/** What a tutor's tag says, or null: who leads, who called off and who could step in. */
const tagFor = (tutor, lead, needsLead) => {
    if (tutor.hasCalledOff) return { text: tutor.isLead ? 'Lead · called off' : 'Called off', appearance: 'warning' };
    if (tutor === lead) return { text: 'Lead', appearance: 'neutral' };
    return needsLead && tutor.canLead ? { text: 'Can lead', appearance: 'neutral' } : null;
};

/** What the session is short of, in the words of its message; null when it is fine, over or canceled. */
export const messageFor = ({ session, request, isWaiting, lead, now }) => {
    if (session.canceled || hasEnded(session, now)) return null;
    const gone = session.tutors.find((tutor) => tutor.hasCalledOff);
    const calledOff = request && gone
        ? `${gone.name}${gone.isLead ? ', the lead,' : ''} called off at ${request.asked}, ${request.noticeHours} hours before.`
        : '';
    if (!lead) return { title: 'No lead', text: calledOff || 'Nobody signed up can lead yet.' };
    if (isWaiting) return { title: 'Call-off to decide', text: calledOff };
    const short = session.seats - comingTo(session).length;
    return short > 0 ? { title: `${short} ${short === 1 ? 'tutor' : 'tutors'} short`, text: 'The open seat goes to fill-ins.' } : null;
};

/**
 * One session, read from the Schedule: when it is, what it still needs from the
 * supervisor with the button for it, who is on it and how many students.
 */
const SessionPanel = ({ session, request, isWaiting, leadName, now, onMakeLead, onDecideCallOff, onOpenSession, onPrevious, onNext, onClose }) => {
    const lead = leadOf(session, leadName);
    const isOver = hasEnded(session, now);
    const message = messageFor({ session, request, isWaiting, lead, now });
    const fillIn = !lead && request?.fillIn;
    const actions = [
        ...(fillIn ? [{ id: 'lead', text: `Make ${fillIn} lead`, onClick: onMakeLead, 'data-agent-confirm': makeLeadConfirm(request) }] : []),
        ...(isWaiting ? [{ id: 'decide', text: 'Decide call-off', onClick: onDecideCallOff }] : []),
    ];
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-session-panel="">
                <PanelHeader title={session.school} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div style={column('var(--stack-xl)')}>
                        <div style={column()}>
                            <Heading size="sm" as="h3">{whenOf(session)}</Heading>
                            <span className="body-sm" style={subtle}>{session.teacher}</span>
                        </div>
                        {session.canceled && (
                            <SectionMessage title="Canceled" headingLevel={3} dismissible={false}>{session.canceled}</SectionMessage>
                        )}
                        {message && (
                            <SectionMessage appearance="warning" title={message.title} headingLevel={3} dismissible={false} actions={actions}>
                                {message.text}
                            </SectionMessage>
                        )}
                        {leadName && lead && !isOver && (
                            <SectionMessage appearance="success" dismissible={false}>{`${lead.name} leads this session.`}</SectionMessage>
                        )}
                        <div style={column('var(--stack-md)')}>
                            <div style={{ ...row, justifyContent: 'space-between' }}>
                                <Heading size="xs" as="h3">Tutors</Heading>
                                <span className="body-sm" style={subtle}>{`${comingTo(session).length} of ${session.seats}`}</span>
                            </div>
                            <ul style={{ ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' }}>
                                {session.tutors.map((tutor) => {
                                    const tag = isOver && tutor.hasCalledOff ? { text: 'Called off', appearance: 'neutral' } : tagFor(tutor, lead, !lead && !isOver && !session.canceled);
                                    return (
                                        <li key={tutor.id} style={{ ...row, justifyContent: 'space-between' }}>
                                            <Person name={tutor.name} />
                                            {tag && <StatusTag appearance={tag.appearance}>{tag.text}</StatusTag>}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                        <div style={column()}>
                            <Heading size="xs" as="h3">Students</Heading>
                            <span className="body-default">{`${session.roster} on the roster`}</span>
                        </div>
                    </div>
                </PanelBody>
                <PanelFooter>
                    <PanelSteps noun="session" onPrevious={onPrevious} onNext={onNext} />
                    {onOpenSession && <Button text="Open session" onClick={onOpenSession} />}
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

SessionPanel.propTypes = {
    /** One of `SESSIONS`. */
    session: PropTypes.object.isRequired,
    /** The call-off from this session, decided or not. */
    request: PropTypes.object,
    /** Whether that call-off still waits for a decision. */
    isWaiting: PropTypes.bool,
    /** The tutor made lead since the lead called off. */
    leadName: PropTypes.string,
    now: PropTypes.string.isRequired,
    onMakeLead: PropTypes.func,
    onDecideCallOff: PropTypes.func,
    /** Opens the session on its own: its roster, assignments, students and reflections. */
    onOpenSession: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default SessionPanel;
