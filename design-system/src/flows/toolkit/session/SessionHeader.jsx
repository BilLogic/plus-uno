import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, ButtonItem, DropdownMenu, Heading, IconButton, PageHeader, Popup, StatusTag, Tooltip } from '@/components';

/** The ways to get help the Need help? popup lists, in its order: where to ask, and what each route does. */
export const HELP_ROWS = [
    { title: 'Ask in the room first', text: 'Ask the lead in the main room or in the Zoom chat. They can see you there.' },
    { title: '#in-session-support', text: 'Ask in the Slack channel. Leads and supervisors read it.' },
    { title: 'No lead on the call?', text: 'This posts to #in-session-support in Slack.' },
];

/** The menu's trigger, by its accessible name. */
const MORE = 'More';

const subtle = { margin: 0, color: 'var(--ds-text-subtle)' };

/**
 * A stage's title row: the stage's title as the page's h1, then the
 * "Lead tutor requested" tag once the tutor has asked, or else the More menu
 * with Request lead tutor. Request lead tutor opens the Need help? popup
 * under the title: where to ask first, and a way to post the request. Not
 * now, Escape or a click away close it and return focus to More; Request
 * lead tutor sends the request, and the tag that replaces the menu takes
 * focus, with when the request was posted in its tooltip.
 */
const SessionHeader = ({ title, requestedAt = null, showMenu = true, onRequestLead }) => {
    const [helpOpen, setHelpOpen] = useState(false);
    const row = useRef(null);
    const tagId = useId();
    const asked = useRef(false);

    const focusMore = () => row.current?.querySelector(`button[aria-label="${MORE}"]`)?.focus();

    const closeHelp = () => {
        setHelpOpen(false);
        focusMore();
    };

    const request = () => {
        asked.current = true;
        setHelpOpen(false);
        onRequestLead?.();
    };

    // The tag that answers a request takes focus once it is drawn: the More menu it replaces is gone.
    useEffect(() => {
        if (!requestedAt || !asked.current) return;
        asked.current = false;
        row.current?.querySelector('[data-lead-requested]')?.focus();
    }, [requestedAt]);

    const tip = `Posted to #in-session-support at ${requestedAt}.`;

    return (
        <PageHeader
            disableTitleStyles
            title={(
                <span ref={row} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                    <Heading size="xxl">{title}</Heading>
                    {requestedAt ? (
                        <>
                            <Tooltip text={tip}>
                                <span tabIndex={0} data-lead-requested aria-describedby={tagId}>
                                    <StatusTag appearance="neutral">{`Lead tutor requested · ${requestedAt}`}</StatusTag>
                                </span>
                            </Tooltip>
                            <span id={tagId} className="visually-hidden">{tip}</span>
                        </>
                    ) : null}
                    {showMenu && !requestedAt ? (
                        <DropdownMenu
                            placement="bottom-start"
                            trigger={<IconButton icon="ellipsis" label={MORE} tooltip={MORE} appearance="subtle" />}
                        >
                            <ButtonItem onClick={() => setHelpOpen(true)}>Request lead tutor</ButtonItem>
                        </DropdownMenu>
                    ) : null}
                    <Popup
                        anchor={row}
                        show={helpOpen}
                        onToggle={(next) => { if (!next) closeHelp(); }}
                        placement="bottom-start"
                        title="Need help?"
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                            {HELP_ROWS.map((help) => (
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
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--inline-sm)' }}>
                                <Button text="Not now" spacing="compact" onClick={closeHelp} />
                                <Button text="Request lead tutor" appearance="primary" spacing="compact" onClick={request} />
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
    /** When the lead tutor request was posted, such as "3:58"; null until the tutor asks. */
    requestedAt: PropTypes.string,
    /** Whether the More menu shows: hidden on Reflect. */
    showMenu: PropTypes.bool,
    /** Request lead tutor in the Need help? popup. */
    onRequestLead: PropTypes.func,
};

export default SessionHeader;
