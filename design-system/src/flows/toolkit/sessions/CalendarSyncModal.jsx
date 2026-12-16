import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, CloseButton, Link, SectionMessage, TextField, Tooltip } from '@/components';
import { Card, Modal } from '@/templates';

import InPlaceModalLayer from '../../shared/InPlaceModalLayer.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Notifications'];

/** Where Google Calendar's "From URL" box lives; the Google state's link opens it in a new tab. */
export const GOOGLE_ADD_BY_URL = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

/** How long the confirmation message stays before leaving on its own (about 8 seconds). */
export const ALERT_MS = 8000;

/** How long to wait for the system to take the `webcal://` link before treating the handler as absent. */
export const HANDOFF_MS = 1500;

/** Tooltip copy for each calendar choice button. */
export const TOOLTIP_GCAL = 'Updates every 8–24 hours. No manual refresh.';
export const TOOLTIP_ICAL = 'Updates about hourly. You can refresh anytime.';

/** Delay line explaining calendar update frequencies. */
export const DELAY_CAVEAT = 'Google updates every 8–24 hours and Apple about hourly. Sessions always shows the latest.';

/** Messages shown inside the modal after action. */
export const GOOGLE_ALERT = 'In Google Calendar, open Other calendars, choose +, then From URL, and paste it.';
export const GOOGLE_ALERT_NO_CLIPBOARD = 'Copy the link below. In Google Calendar, open Other calendars, choose +, then From URL, and paste it.';
export const APPLE_FALLBACK_ALERT = 'Apple Calendar did not open. Add the link in Apple Calendar as a new calendar subscription.';
export const APPLE_FALLBACK_ALERT_NO_CLIPBOARD = 'Apple Calendar did not open. Copy the link below, then add it in Apple Calendar as a new calendar subscription.';

const webcalOf = (url) => String(url || '').replace(/^https?:/, 'webcal:');

/**
 * The system takes the link when the window loses focus or hides; true when neither happens in time.
 * A best guess: a handler that opens without taking focus reads as absent, so the fallback alert can show even when Apple Calendar did open.
 */
const handoffFailed = (waitMs) => new Promise((resolve) => {
    let taken = false;
    const taken_ = () => { taken = true; };
    const onHide = () => { if (document.hidden) taken_(); };
    window.addEventListener('blur', taken_);
    document.addEventListener('visibilitychange', onHide);
    window.setTimeout(() => {
        window.removeEventListener('blur', taken_);
        document.removeEventListener('visibilitychange', onHide);
        resolve(!taken);
    }, waitMs);
});

export const defaultCopy = async (text) => {
    if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
    }
    await navigator.clipboard.writeText(text);
};

export const defaultOpenWebcal = (url) => {
    window.location.assign(url);
};

const Tile = ({ title, button, tooltip, onPress, testId }) => (
    <Card surface="default" title={title}>
        <Tooltip text={tooltip} placement="top" delayShow={0}>
            <Button text={button} onClick={onPress} testId={testId} />
        </Tooltip>
    </Card>
);

Tile.propTypes = {
    title: PropTypes.string.isRequired,
    button: PropTypes.string.isRequired,
    tooltip: PropTypes.string.isRequired,
    onPress: PropTypes.func.isRequired,
    testId: PropTypes.string,
};

/**
 * Calendar sync Modal: automatically sync all sessions to Google Calendar or Apple Calendar.
 * Passive Modal with Close and Escape; focus returns to the control that opened it.
 */
export const CalendarSyncModal = ({
    isOpen = false,
    show = isOpen,
    onClose,
    feedHref,
    feedUrl = feedHref || 'https://app.example.edu/calendar/feed/sample-token.ics',
    helpHref,
    helpUrl = helpHref || 'https://help.example.edu/calendar-sync',
    copy,
    copyText = copy || defaultCopy,
    openApple,
    openWebcal = openApple || defaultOpenWebcal,
    alertMs = ALERT_MS,
    handoffMs = HANDOFF_MS,
    onCopyLink,
    onOpenApple,
}) => {
    const isVisible = Boolean(show || isOpen);
    // null | 'google' | 'apple'
    const [state, setState] = useState(null);
    const [showLink, setShowLink] = useState(false);
    const [held, setHeld] = useState(false);
    const [copies, setCopies] = useState(0);

    const alertRef = useRef(null);
    const tilesRef = useRef(null);
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    // Reset alert state whenever the modal closes
    useEffect(() => {
        if (!isVisible) {
            setState(null);
            setShowLink(false);
            setHeld(false);
            setCopies(0);
        }
    }, [isVisible]);

    const leaveAlert = () => {
        if (!mounted.current) return;
        const alertEl = alertRef.current;
        const focusWasInAlert = alertEl && alertEl.contains(document.activeElement);
        setState(null);
        setShowLink(false);
        setHeld(false);
        if (focusWasInAlert) {
            requestAnimationFrame(() => {
                const btn = tilesRef.current?.querySelector('button');
                btn?.focus();
            });
        }
    };

    // Auto-dismissible timer for copied alerts when clipboard succeeded
    useEffect(() => {
        if (!state || showLink || held) return;
        const timer = window.setTimeout(leaveAlert, alertMs);
        return () => window.clearTimeout(timer);
    }, [state, showLink, held, copies, alertMs]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleCopy = async (targetChoice) => {
        let clipboardOk = false;
        try {
            await copyText(feedUrl);
            clipboardOk = true;
            if (mounted.current) setShowLink(false);
        } catch {
            clipboardOk = false;
            if (mounted.current) setShowLink(true);
        }
        if (mounted.current) {
            setState(targetChoice);
            setCopies((n) => n + 1);
        }
        onCopyLink?.(feedUrl);
        return clipboardOk;
    };

    const handleOpenApple = async () => {
        onOpenApple?.(feedUrl);
        const failedPromise = handoffFailed(handoffMs);
        openWebcal(webcalOf(feedUrl));
        const didFail = await failedPromise;
        if (didFail && mounted.current) {
            await handleCopy('apple');
        }
    };

    const alertMessage = state === 'google'
        ? (
            <SectionMessage
                appearance={showLink ? 'info' : 'success'}
                title={showLink ? 'Copy the link' : 'Link copied'}
                dismissible
                onDismiss={leaveAlert}
                actions={[{ text: 'Open Google Calendar', href: GOOGLE_ADD_BY_URL, target: '_blank' }]}
            >
                {showLink ? GOOGLE_ALERT_NO_CLIPBOARD : GOOGLE_ALERT}
            </SectionMessage>
        )
        : state === 'apple'
            ? (
                <SectionMessage
                    appearance={showLink ? 'info' : 'warning'}
                    title={showLink ? 'Copy the link' : 'Link copied'}
                    dismissible
                    onDismiss={leaveAlert}
                >
                    {showLink ? APPLE_FALLBACK_ALERT_NO_CLIPBOARD : APPLE_FALLBACK_ALERT}
                </SectionMessage>
            )
            : null;

    const alertBlock = alertMessage ? (
        <div
            ref={alertRef}
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(e) => {
                if (!alertRef.current?.contains(e.relatedTarget)) {
                    setHeld(false);
                }
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}
        >
            {alertMessage}
            {showLink && (
                <TextField
                    label="Calendar link"
                    value={feedUrl}
                    isReadOnly
                    onFocus={(e) => e.target.select?.()}
                />
            )}
        </div>
    ) : null;

    return (
        <InPlaceModalLayer show={isVisible} onClose={onClose}>
            <Modal
                show={isVisible}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                title="Calendar sync"
                description={(
                    <span>
                        Automatically sync all of your sessions to your favorite calendar app.{' '}
                        <Link href={helpUrl} target="_blank" rel="noopener">Learn more</Link>
                    </span>
                )}
                showCloseButton={false}
                headerActions={<CloseButton label="Close" onClick={onClose} />}
                footer={null}
                onClose={onClose}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                    <div
                        ref={tilesRef}
                        style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--inline-xl)' }}
                    >
                        <Tile
                            title="Google Calendar"
                            button="Copy link"
                            tooltip={TOOLTIP_GCAL}
                            onPress={() => handleCopy('google')}
                            testId="calendar-sync-gcal"
                        />
                        <Tile
                            title="Apple Calendar"
                            button="Open in Apple"
                            tooltip={TOOLTIP_ICAL}
                            onPress={handleOpenApple}
                            testId="calendar-sync-ical"
                        />
                    </div>
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                        {DELAY_CAVEAT}
                    </p>
                    {alertBlock}
                </div>
            </Modal>
        </InPlaceModalLayer>
    );
};

CalendarSyncModal.propTypes = {
    /** Whether the modal is open. */
    isOpen: PropTypes.bool,
    /** Alias for isOpen. */
    show: PropTypes.bool,
    /** Closes the modal. */
    onClose: PropTypes.func,
    /** The feed link (HTTPS). */
    feedHref: PropTypes.string,
    /** Alias for feedHref. */
    feedUrl: PropTypes.string,
    /** The Help article URL. */
    helpHref: PropTypes.string,
    /** Alias for helpHref. */
    helpUrl: PropTypes.string,
    /** Injectable clipboard write function. */
    copy: PropTypes.func,
    /** Alias for copy. */
    copyText: PropTypes.func,
    /** Injectable webcal handler function. */
    openApple: PropTypes.func,
    /** Alias for openApple. */
    openWebcal: PropTypes.func,
    /** Milliseconds before the copied alert dismisses itself. */
    alertMs: PropTypes.number,
    /** Milliseconds to wait for OS blur before falling back. */
    handoffMs: PropTypes.number,
    /** Callback invoked when the feed link is copied. */
    onCopyLink: PropTypes.func,
    /** Callback invoked when Apple Calendar handoff is attempted. */
    onOpenApple: PropTypes.func,
};

export default CalendarSyncModal;
