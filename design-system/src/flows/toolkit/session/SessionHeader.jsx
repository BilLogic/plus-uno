import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, PageHeader, Popup } from '@/components';

import { TipTag } from '@/flows/shared/describedControls.jsx';
import { isFocusNowhere } from '@/lib/personBusy';

/** The ways to get help the Need help? popup lists, in its order: where to ask, and what each route does. */
export const HELP_ROWS = [
    { title: 'Ask in the room first', text: 'Ask the lead in the main room or in the Zoom chat. They can see you there.' },
    { title: 'Need another tutor for a student?', text: 'Such as a language you don’t share. Ask the lead: they can move the student to another tutor.' },
    { title: 'No lead on the call?', text: 'This posts to #in-session-support in Slack. Leads and supervisors read it.' },
];

/** What a lead reads there: rows for a room short of students or tutors. A lead has no lead to ask. */
export const LEAD_HELP_ROWS = [
    { title: 'Few or no students?', text: 'Wait 10 minutes from the start. Then this posts to #in-session-support in Slack and tags the supervisors.' },
    { title: 'Until they answer', text: 'Keep every tutor in the room. Supervisors decide whether tutors stay, move or leave.' },
];

/** The button that opens the popup, named as the popup is. */
const HELP = 'Need help?';

const subtle = { margin: 0, color: 'var(--ds-text-subtle)' };

/**
 * A stage's title row: the stage's title as the page's h1, then the
 * "Lead tutor requested" tag once the tutor has asked, or else the Need help?
 * button, which opens the popup of that name under the title: where to ask
 * first, and a way to post the request. Not now, Escape or a click away close
 * it and return focus to the button; Request lead tutor sends the request,
 * and the tag that replaces the button takes
 * focus, with when the request was posted in its tooltip. A lead has no lead
 * to ask, so their popup is about a room short of students, and asks the
 * supervisors.
 */
const SessionHeader = ({ title, requestedAt = null, onRequestLead, isLead = false }) => {
    const [helpOpen, setHelpOpen] = useState(false);
    const helpRows = isLead ? LEAD_HELP_ROWS : HELP_ROWS;
    const row = useRef(null);
    const tagId = useId();
    const asked = useRef(false);

    const focusHelp = () => row.current?.querySelector('[data-need-help]')?.focus();

    const closeHelp = () => {
        setHelpOpen(false);
        focusHelp();
    };

    const request = () => {
        asked.current = true;
        setHelpOpen(false);
        onRequestLead?.();
    };

    // The tag that answers a request takes focus once it is drawn: the button it replaces is gone.
    useEffect(() => {
        if (!requestedAt || !asked.current) return;
        asked.current = false;
        row.current?.querySelector(`[aria-describedby="${CSS.escape(tagId)}"]`)?.focus();
    }, [requestedAt, tagId]);

    const tip = `Posted to #in-session-support at ${requestedAt}.`;

    return (
        <PageHeader
            disableTitleStyles
            title={(
                <span ref={row} style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                    <Heading size="xxl">{title}</Heading>
                    {requestedAt ? (
                        <TipTag id={tagId} tip={tip} appearance="neutral">{`${isLead ? 'Supervisors asked' : 'Lead tutor requested'} · ${requestedAt}`}</TipTag>
                    ) : (
                        <Button
                            text={HELP}
                            spacing="compact"
                            aria-haspopup="dialog"
                            aria-expanded={helpOpen}
                            data-need-help
                            onClick={() => setHelpOpen(true)}
                        />
                    )}
                    <Popup
                        anchor={row}
                        open={helpOpen}
                        onOpenChange={(next) => {
                            if (next) return;
                            closeHelp();
                            // A press on empty page moves focus after this; give it back if it landed on nothing of its own.
                            setTimeout(() => {
                                if (isFocusNowhere() || document.activeElement.contains(row.current)) focusHelp();
                            });
                        }}
                        placement="bottom-start"
                        title={HELP}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                            {helpRows.map((help) => (
                                <div
                                    key={help.title}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 'var(--stack-sm)',
                                        paddingBlockStart: 'var(--stack-md)',
                                        borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                                    }}
                                >
                                    <p className="body-default" style={{ margin: 0, color: 'var(--ds-text)', fontWeight: 'var(--type-weight-medium)' }}>{help.title}</p>
                                    <p className="body-sm" style={subtle}>{help.text}</p>
                                </div>
                            ))}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--inline-md)' }}>
                                <Button text="Not now" spacing="compact" onClick={closeHelp} />
                                <Button text={isLead ? 'Ask supervisors' : 'Request lead tutor'} appearance="primary" spacing="compact" onClick={request} data-agent-confirm={`Asks for ${isLead ? 'a supervisor' : 'a lead tutor'} in Slack\nPosts to #in-session-support, which leads and supervisors read`} />
                            </div>
                        </div>
                    </Popup>
                </span>
            )}
        />
    );
};

SessionHeader.propTypes = {
    /** The stage's title, the page's h1. */
    title: PropTypes.string.isRequired,
    /** When the lead tutor request was posted, such as "3:58 PM"; null until the tutor asks. */
    requestedAt: PropTypes.string,
    /** Whether the reader leads this session: the popup asks supervisors instead of a lead. */
    isLead: PropTypes.bool,
    /** Request lead tutor in the Need help? popup, or Ask supervisors for a lead. */
    onRequestLead: PropTypes.func,
};

export default SessionHeader;
