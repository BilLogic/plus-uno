import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, CloseButton, Link, SectionMessage, TextField, Tooltip } from '@/components';
import { Card, Modal } from '@/templates';

import InPlaceModalLayer from '../../shared/InPlaceModalLayer.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Notifications'];

/** The Help Center article the subtitle's Learn more opens (Handoff Spec, "Learn more"). */
export const CALENDAR_HELP_URL = 'https://app.notion.com/p/3b4b7cca4982812088f7cde4b758ab8e';

/** Where Google Calendar's "From URL" box lives; the Google state's link opens it in a new tab and never navigates on its own. */
export const GOOGLE_ADD_BY_URL = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

/** A stand-in feed link: the build has no feed or token, so nothing at this address exists. */
export const SAMPLE_FEED_URL = 'https://app.example.com/calendar/feed/sample-token.ics';

/** How long the Google alert stays before it leaves on its own (Handoff Spec: about 8 seconds). */
export const ALERT_MS = 8000;

/** How long to wait for the OS to take the `webcal://` link before treating the handler as absent. */
export const HANDOFF_MS = 1500;

/** The PRD's hover copy for each tile's button. */
export const TOOLTIP_GCAL = 'Updates every 8–24 hours. No manual refresh.';
export const TOOLTIP_ICAL = 'Updates about hourly. You can refresh anytime.';

/** Open question: the PRD fixes the tooltips but not a visible line; this is built from the same two facts. */
export const DELAY_CAVEAT = 'Google updates every 8–24 hours and Apple about hourly. Your Sessions always shows the latest.';

/** Open question: the alert copy is unwritten. It restates the path the PRD names (Other calendars, +, From URL). */
export const GOOGLE_ALERT = 'In Google Calendar, open Other calendars, choose +, then From URL, and paste it.';
export const GOOGLE_ALERT_NO_CLIPBOARD = 'Copy the link below. In Google Calendar, open Other calendars, choose +, then From URL, and paste it.';
export const APPLE_FALLBACK_ALERT = 'The link is copied. Add it in Apple Calendar as a new calendar subscription.';
export const APPLE_FALLBACK_ALERT_NO_CLIPBOARD = 'Copy the link below, then add it in Apple Calendar as a new calendar subscription.';

const webcalOf = (url) => url.replace(/^https?:/, 'webcal:');

/**
 * The OS takes the link when the page loses focus or hides; true when neither happens in time. A best guess: a handler
 * that opens without taking focus reads as absent, so the fallback alert can show even when Apple Calendar did open.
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

const defaultCopy = (text) => {
    if (!navigator.clipboard?.writeText) return Promise.reject(new Error('no clipboard'));
    return navigator.clipboard.writeText(text);
};

const defaultOpenWebcal = (url) => { window.location.href = url; };

/** One calendar tile: its name, and the one button that does it, with the PRD's hover copy. */
const Tile = ({ title, button, tooltip, onPress, testId }) => (
    <Card surface="default" title={title}>
        <Tooltip text={tooltip} placement="top">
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
 * Calendar Sync: one Passive Modal that opens in the same subscribe-only state
 * from every entry point and never covers a single session. Two tiles, Use GCal
 * and Use iCal, each with one button; the delay caveat is always on the page,
 * and each button carries the PRD's hover copy.
 *
 * The alert is a SectionMessage in the Modal, not a Flag: it carries the next steps and a link, and a Flag would sit
 * outside the Modal's inert layer. It holds its time while the pointer or focus is on it.
 *
 * Use GCal › Copy Link copies the feed link and switches the Modal to its
 * Google state: a dismissible alert, gone by itself after about 8 seconds, with
 * a link to Google Calendar's settings that opens in a new tab and never
 * navigates by itself. With no clipboard the link shows in a selectable field.
 *
 * Use iCal › Open In Apple hands the feed to the OS as `webcal://`. When
 * nothing takes it, the Modal falls back to Copy Link and says so.
 *
 * It draws in place (`inline`) on the flows' in-place Modal layer, as the
 * sign-up Modal does: the host makes what is behind it inert and hands focus
 * back when it closes. Open, it focuses its Close button, and Escape closes it.
 * It always reopens in the subscribe-only state.
 */
const CalendarSyncModal = ({
    show = false,
    onClose,
    feedUrl = SAMPLE_FEED_URL,
    copyText = defaultCopy,
    openWebcal = defaultOpenWebcal,
    handoffMs = HANDOFF_MS,
    alertMs = ALERT_MS,
    onCopyLink,
    onOpenApple,
}) => {
    const closeButton = useRef(null);
    // 'sync' is the subscribe-only state; 'google' adds the Google alert; 'apple' the fallback alert.
    const [state, setState] = useState('sync');
    // The link in a selectable field, when the clipboard refused it.
    const [showLink, setShowLink] = useState(false);
    // Whether the pointer or focus is on the alert, and how many copies it has shown for: both hold or restart its time.
    const [held, setHeld] = useState(false);
    const [copies, setCopies] = useState(0);
    const alertRef = useRef(null);
    const tilesRef = useRef(null);
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    useEffect(() => {
        if (show) closeButton.current?.focus();
        else {
            setState('sync');
            setShowLink(false);
        }
    }, [show]);

    // The alert leaves for the subscribe-only state; focus inside it goes to the first tile's button, not to the page behind.
    const leaveAlert = () => {
        if (alertRef.current?.contains(document.activeElement)) tilesRef.current?.querySelector('button')?.focus();
        setHeld(false);
        setState('sync');
    };

    // The alert leaves by itself after `alertMs`, unless the pointer or focus is on it; each copy starts the time again.
    useEffect(() => {
        if (state === 'sync' || held) return undefined;
        const timer = window.setTimeout(leaveAlert, alertMs);
        return () => window.clearTimeout(timer);
    }, [state, held, copies, alertMs]); // eslint-disable-line react-hooks/exhaustive-deps

    const copy = async (next) => {
        try {
            await copyText(feedUrl);
            if (!mounted.current) return;
            setShowLink(false);
        } catch {
            if (!mounted.current) return;
            setShowLink(true);
        }
        setState(next);
        setCopies((n) => n + 1);
        onCopyLink?.(feedUrl);
    };

    const openApple = async () => {
        onOpenApple?.(feedUrl);
        const failed = handoffFailed(handoffMs);
        openWebcal(webcalOf(feedUrl));
        if (await failed && mounted.current) await copy('apple');
    };

    const alertMessage = state === 'google'
        ? (
            <SectionMessage
                appearance={showLink ? 'info' : 'success'}
                title={showLink ? 'Copy the link' : 'Link copied'}
                onDismiss={leaveAlert}
                actions={[{ text: 'Google Calendar', href: GOOGLE_ADD_BY_URL, target: '_blank' }]}
            >
                {showLink ? GOOGLE_ALERT_NO_CLIPBOARD : GOOGLE_ALERT}
            </SectionMessage>
        )
        : state === 'apple'
            ? (
                <SectionMessage appearance="warning" title="Apple Calendar didn’t open" onDismiss={leaveAlert}>
                    {showLink ? APPLE_FALLBACK_ALERT_NO_CLIPBOARD : APPLE_FALLBACK_ALERT}
                </SectionMessage>
            )
            : null;

    // The alert holds its time while the pointer or focus is inside it, so it cannot leave under a press.
    const alert = alertMessage ? (
        <div
            ref={alertRef}
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false); }}
        >
            {alertMessage}
        </div>
    ) : null;

    return (
        <InPlaceModalLayer show={show} onClose={onClose}>
            <Modal
                show={show}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                title="Calendar Sync"
                description={(
                    <>
                        Automatically sync all of your sessions to your favorite calendar app.{' '}
                        <Link href={CALENDAR_HELP_URL} target="_blank" rel="noopener">Learn more</Link>
                    </>
                )}
                onClose={onClose}
                // The header's Close, drawn here so the Modal can hand it focus on open.
                showCloseButton={false}
                headerActions={<CloseButton ref={closeButton} label="Close" onClick={onClose} />}
                showBottomButtons={false}
            >
                <div data-testid="calendar-sync-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                    {alert}
                    <div ref={tilesRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--inline-xl)' }}>
                        <Tile title="Use GCal" button="Copy Link" tooltip={TOOLTIP_GCAL} onPress={() => copy('google')} testId="calendar-sync-gcal" />
                        <Tile title="Use iCal" button="Open In Apple" tooltip={TOOLTIP_ICAL} onPress={openApple} testId="calendar-sync-ical" />
                    </div>
                    {showLink ? (
                        <TextField
                            label="Calendar link"
                            caption="Copying didn’t work. Select the link and copy it yourself."
                            value={feedUrl}
                            isReadOnly
                            onFocus={(event) => event.target.select?.()}
                        />
                    ) : null}
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>{DELAY_CAVEAT}</p>
                </div>
            </Modal>
        </InPlaceModalLayer>
    );
};

CalendarSyncModal.propTypes = {
    /** Whether the Modal is open. Closed, it resets to the subscribe-only state. */
    show: PropTypes.bool,
    /** Close, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
    /** The tutor's feed link. The build has no feed: it defaults to a stand-in that points at nothing. */
    feedUrl: PropTypes.string,
    /** Writes the link to the clipboard; a rejection shows the link in a selectable field. Defaults to the browser clipboard. */
    copyText: PropTypes.func,
    /** Hands the `webcal://` link to the OS. Defaults to navigating the window to it. */
    openWebcal: PropTypes.func,
    /** Milliseconds to wait for the OS to take the `webcal://` link before falling back to Copy Link. */
    handoffMs: PropTypes.number,
    /** Milliseconds before an alert leaves on its own. Defaults to 8000. */
    alertMs: PropTypes.number,
    /** Copy Link was pressed on Use GCal, or the Apple handoff fell back to it: called with the feed link. */
    onCopyLink: PropTypes.func,
    /** Open In Apple was pressed: called with the feed link. */
    onOpenApple: PropTypes.func,
};

export default CalendarSyncModal;
