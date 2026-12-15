import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Code, Link, SectionMessage } from '@/components';
import { Modal } from '@/templates';
import CalendarChoice from './CalendarChoice.jsx';
import {
    GOOGLE_ADD_BY_URL, HELP_CENTER_ARTICLE, copyToClipboard, feedUrl, forcedStates, openWebcal, webcalUrl,
} from '../feed.js';
import './CalendarSyncModal.css';

/** How long the Google-state message stays before it leaves on its own (Handoff Spec: about 8 seconds). */
export const GOOGLE_MESSAGE_MS = 8000;

/**
 * Where the PRD and Handoff Spec give no wording, the slot shows this marker
 * instead of invented copy. The README lists each one as an open question.
 */
const Pending = ({ children }) => <span className="calendar-sync__pending">[Copy pending: {children}]</span>;
Pending.propTypes = { children: PropTypes.node.isRequired };

/**
 * The Calendar Sync Modal (Card 1986): subscribe-only, the same from every
 * entry point, never scoped to one session. Two choices, Use GCal and Use iCal,
 * and one message slot under them.
 *
 * `message` is what the slot shows:
 * - `null` — the default (Only Sync) state
 * - `google` — after Copy Link: the link is on the clipboard
 * - `clipboardDenied` — Copy Link with no clipboard permission: the feed link as selectable text
 * - `webcalFailed` — Open In Apple where no handler fired: falls back to Copy Link
 */
const CalendarSyncModal = ({ show, onClose }) => {
    const [message, setMessage] = useState(null);
    const forced = forcedStates();
    const url = feedUrl();

    // Every opening starts in the default state.
    useEffect(() => {
        if (show) setMessage(null);
    }, [show]);

    // The Google state leaves on its own after about 8 seconds.
    useEffect(() => {
        if (message !== 'google') return undefined;
        const timer = window.setTimeout(() => setMessage(null), GOOGLE_MESSAGE_MS);
        return () => window.clearTimeout(timer);
    }, [message]);

    const copyLink = async (onCopied) => {
        const copied = await copyToClipboard(url, { denied: forced.clipboardDenied });
        setMessage(copied ? onCopied : 'clipboardDenied');
    };

    const openInApple = async () => {
        const handled = await openWebcal(webcalUrl(url), { fails: forced.webcalFails });
        if (!handled) copyLink('webcalFailed');
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            width="6-col"
            showBottomButtons={false}
            title="Sync to Calendar"
            description={(
                <>
                    Automatically sync all of your sessions to your favorite calendar app.
                    {' '}
                    <Link href={HELP_CENTER_ARTICLE} isOpenInNewWindow>Learn more</Link>
                </>
            )}
        >
            <div className="calendar-sync__body">
                <div className="calendar-sync__choices">
                    <CalendarChoice
                        icon="fa-brands fa-google"
                        name="Use GCal"
                        action="Copy Link"
                        actionIcon="link"
                        tooltip="Updates every 8–24 hours. No manual refresh."
                        onAction={() => copyLink('google')}
                    />
                    <CalendarChoice
                        icon="fa-brands fa-apple"
                        name="Use iCal"
                        action="Open In Apple"
                        actionIcon="arrow-up-right-from-square"
                        tooltip="Updates about hourly. You can refresh anytime."
                        onAction={openInApple}
                    />
                </div>

                {message === 'google' && (
                    <SectionMessage appearance="success" title="Link Copied!" headingLevel={2} onDismiss={() => setMessage(null)}>
                        Paste into
                        {' '}
                        <Link href={GOOGLE_ADD_BY_URL} isOpenInNewWindow>Google Calendar</Link>
                        {' '}
                        to finish setup
                    </SectionMessage>
                )}

                {message === 'clipboardDenied' && (
                    <div className="calendar-sync__fallback">
                        <Pending>the label over the link</Pending>
                        <p className="calendar-sync__link"><Code>{url}</Code></p>
                        <Pending>what to do with the link</Pending>
                    </div>
                )}

                {message === 'webcalFailed' && (
                    <SectionMessage appearance="success" title="Link Copied!" headingLevel={2} onDismiss={() => setMessage(null)}>
                        <Pending>what an Apple user does when Apple Calendar did not open</Pending>
                    </SectionMessage>
                )}
            </div>
        </Modal>
    );
};

CalendarSyncModal.propTypes = {
    /** Whether the Modal is open. */
    show: PropTypes.bool.isRequired,
    /** Called when the Modal asks to close: Close, Escape or the Blanket. */
    onClose: PropTypes.func.isRequired,
};

export default CalendarSyncModal;
