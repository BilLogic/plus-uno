import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, PageHeader, SectionMessage, StatusTag } from '@/components';

import { formatTime } from '../../shared/sessionTimes.js';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { messageFor } from '../sessions/SessionPanel.jsx';
import { leadOf, whenOf } from '../sessions/scheduleModel.js';
import { makeLeadConfirm } from '../sessions/useCallOffDecisions.jsx';
import LiveStudentsTable from './LiveStudentsTable.jsx';
import SessionReflectionsTable from './SessionReflectionsTable.jsx';
import { hasStarted, isRoomOpen, phaseOf, reflectionRows, reflectionsDueAt, roomOpensAt, STAGES, weekdayTime } from './sessionViewModel.js';
import TutorGroupsSection from './TutorGroupsSection.jsx';
import TutorRosterTable from './TutorRosterTable.jsx';
import { undoConfirm } from './useCancellations.jsx';

const PHASE_TAG = {
    running: { text: 'Running now', appearance: 'success' },
    over: { text: 'Ended', appearance: 'neutral' },
};

/** The page's header while a session is open: which one, when, whether it runs, and what a supervisor can do about it. */
export const SessionViewHeader = ({ session, now, onJoinZoom, onCancel }) => {
    const phase = phaseOf(session, now);
    const tag = session.canceled ? { text: 'Canceled', appearance: 'neutral' } : PHASE_TAG[phase];
    const canJoin = isRoomOpen(session, now);
    return (
        <PageHeader
            disableTitleStyles
            title={(
                <div style={column()}>
                    <div style={{ ...row, flexWrap: 'wrap' }}>
                        <Heading size="xxl">{session.school}</Heading>
                        {tag && <StatusTag appearance={tag.appearance}>{tag.text}</StatusTag>}
                    </div>
                    <p className="body-default" style={{ margin: 0, ...subtle }}>
                        {`${whenOf(session)} · ${session.teacher} · ${session.roster} students`}
                    </p>
                    {phase === 'before' && !canJoin && !session.canceled && (
                        <p className="body-default" style={{ margin: 0, ...subtle }}>{`Zoom opens at ${formatTime(roomOpensAt(session))}`}</p>
                    )}
                </div>
            )}
            actions={(canJoin || (phase === 'before' && !session.canceled)) ? (
                <div style={{ ...row, flexWrap: 'wrap' }}>
                    {phase === 'before' && <Button text="Cancel session" data-cancel-session="" onClick={onCancel} />}
                    {canJoin && <Button appearance="primary" iconBefore="video" text="Join Zoom" onClick={onJoinZoom} />}
                </div>
            ) : undefined}
        />
    );
};

SessionViewHeader.propTypes = {
    session: PropTypes.object.isRequired,
    now: PropTypes.string.isRequired,
    onJoinZoom: PropTypes.func,
    onCancel: PropTypes.func,
};

/** An email to the teacher, to be written and sent outside the app. */
const teacherMail = (session) => `mailto:${session.teacherEmail}?subject=${encodeURIComponent(`PLUS tutoring is canceled: ${whenOf(session)}`)}`;

/**
 * What a canceled session says in place of what it needs, with Undo until its
 * start. Until then it also says who tells the school: the supervisor who
 * canceled it, by email outside the app.
 */
const CanceledMessage = ({ session, now, onUndo }) => {
    const canUndo = !hasStarted(session, now);
    const isMine = Boolean(session.canceledAt);
    const actions = canUndo ? [
        ...(isMine && session.teacherEmail ? [{ text: `Email ${session.teacher}`, href: teacherMail(session) }] : []),
        { text: 'Undo cancellation', onClick: onUndo, 'data-agent-confirm': undoConfirm(session) },
    ] : undefined;
    return (
        <SectionMessage
            title="Canceled"
            headingLevel={2}
            dismissible={false}
            actions={actions}
        >
            <div style={column()}>
                <span>{[session.canceled, session.cancelNote].filter(Boolean).join(' · ')}</span>
                {isMine && <span>{`You canceled it ${weekdayTime(session.canceledAt)}. Its tutors were told by email.`}</span>}
                {canUndo && <span>{isMine ? `The school isn’t told. Tell ${session.teacher} yourself.` : 'The supervisor who canceled it tells the school.'}</span>}
                {canUndo && <span>{`You can undo this until it starts, ${weekdayTime(session.startsAt)}.`}</span>}
            </div>
        </SectionMessage>
    );
};

CanceledMessage.propTypes = {
    session: PropTypes.object.isRequired,
    now: PropTypes.string.isRequired,
    onUndo: PropTypes.func,
};

/**
 * One session under its header, on the stage chosen in the Sidebar: what it
 * needs from the supervisor first, then who is on it, who works with whom, how
 * each tutor's students are doing, or the reflections it owes. Everything but
 * who leads and whether it runs is the lead's and the tutors' to change, so it
 * is here to read.
 */
export const SessionViewBody = ({
    session,
    stage,
    now,
    record,
    reflections = [],
    request,
    isWaiting = false,
    leadName,
    status = 'ready',
    onRetry,
    updatesStoppedAt,
    onRetryUpdates,
    emailOf,
    defaultSelectedId,
    panelContainer,
    onPanelOpenChange,
    onMakeLead,
    onDecideCallOff,
    onUndoCancel,
    onOpenTutor,
    onOpenEscalation,
}) => {
    // A Panel open at first belongs to the first stage alone.
    const [firstStage] = useState(stage);
    const lead = leadOf(session, leadName);
    const phase = phaseOf(session, now);
    const need = messageFor({ session, request, isWaiting, lead, now });
    const fillIn = !lead && request?.fillIn;
    const actions = [
        ...(fillIn ? [{ id: 'lead', text: `Make ${fillIn} lead`, onClick: onMakeLead, 'data-agent-confirm': makeLeadConfirm(request) }] : []),
        ...(isWaiting ? [{ id: 'decide', text: 'Decide call-off', onClick: onDecideCallOff }] : []),
    ];
    const groups = (record?.groups ?? []).map(({ tutorId, students }) => ({ tutor: session.tutors.find((t) => t.id === tutorId), students })).filter((group) => group.tutor);
    const starts = formatTime(session.startsAt);
    const shared = { status, onRetry };
    const panels = { panelContainer, onPanelOpenChange, defaultSelectedId: stage === firstStage ? defaultSelectedId : undefined };

    const content = {
        roster: () => (
            <TutorRosterTable {...shared} session={session} leadName={leadName} attendance={record?.attendance} needsLead={need?.title === 'No lead'} emailOf={emailOf} />
        ),
        assignments: () => (
            <TutorGroupsSection {...shared} groups={groups} lead={lead?.name} isBefore={phase === 'before'} startsAt={starts} />
        ),
        work: () => (
            <LiveStudentsTable {...shared} {...panels} groups={groups} isBefore={phase === 'before'} startsAt={starts} onOpenTutor={onOpenTutor} />
        ),
        reflect: () => (
            <SessionReflectionsTable
                {...shared}
                {...panels}
                rows={reflectionRows(session, { record, reflections, now })}
                isOver={phase === 'over'}
                dueLabel={weekdayTime(reflectionsDueAt(session))}
                endsAt={formatTime(session.endsAt)}
                emailOf={emailOf}
                onOpenEscalation={onOpenEscalation}
            />
        ),
    };

    return (
        <div data-session-view-stage={stage} style={column('var(--page-stack-md)')}>
            {session.canceled && <CanceledMessage session={session} now={now} onUndo={onUndoCancel} />}
            {need && (
                <SectionMessage appearance="warning" title={need.title} headingLevel={2} dismissible={false} actions={actions}>
                    {need.text}
                </SectionMessage>
            )}
            {updatesStoppedAt && phase === 'running' && (
                <SectionMessage
                    appearance="warning"
                    title={`Last updated ${formatTime(updatesStoppedAt)}`}
                    headingLevel={2}
                    dismissible={false}
                    actions={[{ text: 'Try again', onClick: onRetryUpdates }]}
                >
                    What tutors marked since then isn’t shown.
                </SectionMessage>
            )}
            {content[stage]()}
        </div>
    );
};

SessionViewBody.propTypes = {
    /** One of `SESSIONS`. */
    session: PropTypes.object.isRequired,
    /** The stage shown. */
    stage: PropTypes.oneOf(STAGES.map(({ id }) => id)).isRequired,
    now: PropTypes.string.isRequired,
    /** What its lead and tutors have marked, as `recordOf` describes it; null before it starts. */
    record: PropTypes.shape({ attendance: PropTypes.object, groups: PropTypes.arrayOf(PropTypes.object) }),
    /** Submitted reflections, this session's among them. */
    reflections: PropTypes.arrayOf(PropTypes.object),
    /** The call-off from this session, decided or not. */
    request: PropTypes.object,
    /** Whether that call-off still waits for a decision. */
    isWaiting: PropTypes.bool,
    /** The tutor made lead since the lead called off. */
    leadName: PropTypes.string,
    /** Whether the record is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    onRetry: PropTypes.func,
    /** When live updates stopped, while they are stopped. */
    updatesStoppedAt: PropTypes.string,
    onRetryUpdates: PropTypes.func,
    emailOf: PropTypes.func,
    /** The tutor whose Panel is open at first, by id. */
    defaultSelectedId: PropTypes.string,
    panelContainer: PropTypes.object,
    onPanelOpenChange: PropTypes.func,
    onMakeLead: PropTypes.func,
    onDecideCallOff: PropTypes.func,
    onUndoCancel: PropTypes.func,
    onOpenTutor: PropTypes.func,
    onOpenEscalation: PropTypes.func,
};
