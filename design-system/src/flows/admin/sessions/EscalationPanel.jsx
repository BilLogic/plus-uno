import React, { useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    DatePicker,
    Facts,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    Select,
    StatusTag,
    Switch,
    Tag,
    TextArea,
    Timeline,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { formatTime } from '../../shared/sessionTimes.js';
import { dateLabel, dayOf, toDate } from '../../toolkit/sessions/slotDates.js';
import { PRIORITIES, SUPERVISORS } from './escalationFixtures.js';
import { dayWord, dueOf, isOverdue, momentOf, raisedIn, shortDayOf } from './escalationModel.js';
import { column, Disclosure, PanelSteps, row, subtle } from './panelPieces.jsx';

const firstNameOf = (name) => name.split(' ')[0];

const PRIORITY_OPTIONS = PRIORITIES.map((value) => ({ value, label: value }));

const ownerOptions = (supervisor, owner) => [...new Set([...SUPERVISORS, supervisor, owner])]
    .map((value) => ({ value, label: value === supervisor ? `${value} (you)` : value }));

/** When it is due, and why, under its field. */
const dueCaption = (escalation, now) => {
    if (isOverdue(escalation, now)) return 'Overdue';
    return escalation.due ? 'Set by hand. Clear it to follow the priority.' : `${escalation.priority} is due ${escalation.priority === 'High' ? 'the next school day' : 'in 2 school days'}`;
};

/** The three things a supervisor sets on an open one. Each saves as it changes. */
const Triage = ({ escalation, supervisor, now, onChange }) => {
    const id = useId();
    const due = dueOf(escalation);
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--stack-lg) var(--inline-lg)', alignItems: 'start' }}>
            <Select
                label="Priority"
                options={PRIORITY_OPTIONS}
                value={escalation.priority}
                onValueChange={(value) => onChange('priority', value)}
                isSearchable={false}
                clearable={false}
            />
            <Select
                label="Owner"
                options={ownerOptions(supervisor, escalation.owner)}
                value={escalation.owner}
                onValueChange={(value) => onChange('owner', value)}
                isSearchable={false}
                clearable={false}
            />
            <div style={{ ...column(), gridColumn: '1 / -1' }}>
                <label htmlFor={`${id}-due`} className="body-sm" style={{ fontWeight: 'var(--type-weight-medium)' }}>Due</label>
                <DatePicker
                    id={`${id}-due`}
                    value={due}
                    today={dayOf(toDate(now))}
                    aria-describedby={`${id}-why`}
                    onValueChange={(value) => { if (value !== due) onChange('due', value); }}
                />
                <span id={`${id}-why`} className="body-sm" style={isOverdue(escalation, now) ? { color: 'var(--ds-text-warning)' } : subtle}>{dueCaption(escalation, now)}</span>
            </div>
        </div>
    );
};

Triage.propTypes = {
    escalation: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    now: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
};

/**
 * One escalation. Open: what happened, then who handles it and by when, then
 * the closing note, which it asks for before it closes. Closed: the same facts
 * and the note, to read.
 */
const EscalationPanel = ({ escalation, supervisor, now, draft, onDraft, onChange, onCloseEscalation, onOpenSession, onPrevious, onNext, onClose }) => {
    const [missedFor, setMissedFor] = useState(null);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const { closed, reporter } = escalation;
    const first = reporter && firstNameOf(reporter);
    const isMissed = missedFor === escalation.id && !draft.note.trim();
    const session = `${dateLabel(toDate(escalation.sessionAt))}, ${formatTime(escalation.sessionAt)}`;

    const closeIt = (event) => {
        if (isSecondHalf(event)) return;
        if (!draft.note.trim()) {
            setMissedFor(escalation.id);
            showFirstField();
            return;
        }
        onCloseEscalation({ note: draft.note.trim(), isShared: Boolean(reporter) && draft.isShared });
    };

    const facts = [
        { label: 'Concern', value: escalation.concern },
        {
            label: 'Session',
            value: onOpenSession
                ? (
                    <Button
                        appearance="link"
                        spacing="compact"
                        text={session}
                        aria-label={`Open the session, ${session}`}
                        onClick={onOpenSession}
                        style={{ marginInline: 'calc(-1 * var(--inline-md))', marginBlock: 'calc(-1 * var(--stack-sm))' }}
                    />
                )
                : session,
        },
        { label: 'School', value: [escalation.school, escalation.teacher].filter(Boolean).join(' · ') },
        { label: 'Recording', value: escalation.recording },
        ...(closed ? [{ label: 'Priority', value: escalation.priority }, { label: 'Owner', value: escalation.owner }] : []),
    ];

    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-escalation-panel="">
                <PanelHeader title={escalation.about} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={formRef} style={column('var(--stack-xl)')}>
                        <div style={{ ...row, flexWrap: 'wrap' }}>
                            <StatusTag>{closed ? 'Closed' : 'Open'}</StatusTag>
                            <span className="body-sm" style={subtle}>{`From ${raisedIn(escalation)}, ${momentOf(escalation.raisedAt)}`}</span>
                        </div>
                        {!closed && <Triage key={escalation.id} escalation={escalation} supervisor={supervisor} now={now} onChange={onChange} />}
                        <div style={column('var(--stack-md)')}>
                            <Heading size="xs" as="h3">What happened</Heading>
                            <p className="body-default" style={{ margin: 0 }}>{`“${escalation.quote}”`}</p>
                            {escalation.tags.length > 0 && (
                                <div style={{ ...row, flexWrap: 'wrap', gap: 'var(--inline-sm)' }}>
                                    {escalation.tags.map((tag) => <Tag key={tag} text={tag} />)}
                                </div>
                            )}
                        </div>
                        <Facts items={facts} />
                        {escalation.activity.length > 0 && (
                            <Disclosure key={`activity-${escalation.id}`} label={`Activity (${escalation.activity.length})`}>
                                <Timeline
                                    label="Activity"
                                    items={[...escalation.activity].reverse().map(({ id, title, at }) => ({ id, title, date: momentOf(at), dateTime: at }))}
                                />
                            </Disclosure>
                        )}
                        {closed ? (
                            <div style={column('var(--stack-md)')}>
                                <Heading size="xs" as="h3">Closing note</Heading>
                                <p className="body-default" style={{ margin: 0 }}>{closed.note}</p>
                                <span className="body-sm" style={subtle}>
                                    {`${closed.by}, ${shortDayOf(closed.at)} · ${closed.isShared && first ? `Shared with ${first}` : 'Supervisors only'}`}
                                </span>
                            </div>
                        ) : (
                            <div style={column('var(--stack-md)')}>
                                <TextArea
                                    label="Closing note"
                                    placeholder="What you did and what happens next"
                                    value={draft.note}
                                    onValueChange={(note) => onDraft({ note })}
                                    invalid={isMissed}
                                    errorMessage="Write what you did before closing"
                                />
                                {first ? (
                                    <>
                                        <Switch label={`Share this note with ${first}`} checked={draft.isShared} onCheckedChange={(isShared) => onDraft({ isShared })} />
                                        <span className="body-sm" style={subtle}>
                                            {draft.isShared
                                                ? `${first} gets this note by email and sees Closed on the session.`
                                                : `Only supervisors see this note. ${first} sees Closed on the session either way.`}
                                        </span>
                                    </>
                                ) : <span className="body-sm" style={subtle}>Only supervisors see this note.</span>}
                            </div>
                        )}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, justifyContent: 'space-between', inlineSize: '100%' }}>
                        <PanelSteps noun="escalation" onPrevious={onPrevious} onNext={onNext} />
                        {!closed && (
                            <Button
                                appearance="primary"
                                text="Close escalation"
                                onClick={closeIt}
                                data-agent-confirm={draft.note.trim()
                                    ? `Closes ${escalation.about}’s escalation\n${first ? `${first} ${draft.isShared ? 'gets your note by email' : 'sees it is closed'}` : 'Only supervisors see your note'}`
                                    : undefined}
                            />
                        )}
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

EscalationPanel.propTypes = {
    /** One of `ESCALATIONS`, with what changed on it since. */
    escalation: PropTypes.object.isRequired,
    /** The signed-in supervisor's name. */
    supervisor: PropTypes.string.isRequired,
    now: PropTypes.string.isRequired,
    /** The closing note so far, and whether the reporter gets it. */
    draft: PropTypes.shape({ note: PropTypes.string.isRequired, isShared: PropTypes.bool.isRequired }).isRequired,
    onDraft: PropTypes.func.isRequired,
    /** Called with `priority`, `owner` or `due`, and its new value. */
    onChange: PropTypes.func.isRequired,
    /** Called with the note and who sees it. */
    onCloseEscalation: PropTypes.func.isRequired,
    /** Opens its session in the Schedule. Left out when the Schedule doesn't hold it. */
    onOpenSession: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default EscalationPanel;
