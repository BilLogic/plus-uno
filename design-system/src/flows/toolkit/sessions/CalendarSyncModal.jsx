import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    CloseButton,
    Icon,
    Image,
    Link,
    SectionMessage,
    TextField,
    Tooltip,
    VisuallyHidden,
    Card,
    Modal,
} from '@/components';

import googleCalendarMark from '@/assets/images/icons/google-calendar.png';
import appleCalendarMark from '@/assets/images/icons/apple-calendar.png';

import InPlaceModalLayer from '../../shared/InPlaceModalLayer.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Notifications'];

/** Where Google Calendar's "From URL" box lives. The message links to it; the page never goes there on its own. */
export const GOOGLE_ADD_BY_URL = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

/** How long the system gets to take the `webcal://` link before it counts as not taken. */
const OPEN_WAIT_MS = 1500;

export const TOOLTIP_GOOGLE = 'Updates every 8–24 hours. No manual refresh.';
export const TOOLTIP_APPLE = 'Updates about hourly. You can refresh anytime.';

const GOOGLE_STEPS = 'In Google Calendar, open Other calendars, choose +, then From URL, and paste it.';

/**
 * What the Modal says after an action, by name. `copied` and `copyByHand` follow Copy link; the two `apple` ones follow
 * Open in Apple when nothing took the link. A message that claims a copy shows only when the copy went through.
 */
const MESSAGES = {
    copied: { appearance: 'success', title: 'Link copied', body: GOOGLE_STEPS, google: true },
    copyByHand: { appearance: 'info', title: 'Copy the link', body: `Copy the link below. ${GOOGLE_STEPS}`, google: true, field: true },
    appleCopied: {
        appearance: 'warning',
        title: 'Link copied',
        body: 'Apple Calendar did not open. Add the link in Apple Calendar as a new calendar subscription.',
    },
    appleCopyByHand: {
        appearance: 'warning',
        title: 'Copy the link',
        body: 'Apple Calendar did not open. Copy the link below, then add it in Apple Calendar as a new calendar subscription.',
        field: true,
    },
};

/** The message names, for the stories that draw each state. */
export const CALENDAR_SYNC_MESSAGES = Object.keys(MESSAGES);

const webcalOf = (url) => url.replace(/^https?:/, 'webcal:');

const defaultCopy = async (text) => {
    if (!navigator.clipboard?.writeText) throw new Error('No clipboard');
    await navigator.clipboard.writeText(text);
};

/**
 * Hands the link to the system and resolves with whether something took it. A system that takes the link pulls focus
 * from the window or hides it; neither in time reads as not taken. A best guess: a calendar that opens without taking
 * focus reads as absent, so the fallback message can show even when Apple Calendar did open.
 */
const defaultOpenApple = (url) => new Promise((resolve) => {
    let taken = false;
    const take = () => { taken = true; };
    const onHide = () => { if (document.hidden) take(); };
    window.addEventListener('blur', take);
    document.addEventListener('visibilitychange', onHide);
    window.setTimeout(() => {
        window.removeEventListener('blur', take);
        document.removeEventListener('visibilitychange', onHide);
        resolve(taken);
    }, OPEN_WAIT_MS);
    window.location.assign(url);
});

/**
 * One calendar as one button, as the Handoff Spec draws it: the mark, the calendar's name and what choosing it does,
 * centered on a bordered Card clickable as a whole. Its Tooltip gives how often that calendar updates.
 */
const CalendarTile = ({ calendar, tileRef, mark, name, action, icon, tooltip, onActivate }) => {
    // The Tooltip's trigger is the wrapper, so the tile carries the delay as its own description for screen readers.
    const delayId = useId();
    const onKeyDown = (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onActivate();
    };
    return (
        <Tooltip text={tooltip} placement="top">
            <div ref={tileRef} style={{ display: 'grid' }}>
                <Card
                    data-calendar={calendar}
                    surface="default"
                    role="button"
                    tabIndex={0}
                    aria-describedby={delayId}
                    onClick={onActivate}
                    onKeyDown={onKeyDown}
                >
                    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--card-stack-sm)', textAlign: 'center' }}>
                        {/* The mark has its own rounded square, so it sits bare rather than in a Tile's frame. Decorative: the name says which calendar. */}
                        <span style={{ display: 'block', inlineSize: 'var(--image-xl)', blockSize: 'var(--image-xl)' }}>
                            <Image src={mark} alt="" />
                        </span>
                        <span className="body-default" style={{ color: 'var(--ds-text-brand)' }}>{name}</span>
                        <span className="body-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', color: 'var(--ds-text-subtle)' }}>
                            <Icon name={icon} size={12} />
                            {action}
                        </span>
                    </span>
                </Card>
                <VisuallyHidden id={delayId}>{tooltip}</VisuallyHidden>
            </div>
        </Tooltip>
    );
};

CalendarTile.propTypes = {
    calendar: PropTypes.oneOf(['google', 'apple']).isRequired,
    tileRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
    mark: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    action: PropTypes.string.isRequired,
    icon: PropTypes.string.isRequired,
    tooltip: PropTypes.string.isRequired,
    onActivate: PropTypes.func.isRequired,
};

/**
 * Calendar sync: subscribe a calendar to all of the tutor's sessions. Two choices and nothing per session: Google
 * takes a copied link, Apple takes the link from the system. Opens the same from every entry point. What follows an
 * action shows as a message at the top of the body and stays until it is dismissed or the Modal closes.
 */
const CalendarSyncModal = ({
    show = false,
    onClose,
    feedHref,
    helpHref,
    copy = defaultCopy,
    openApple = defaultOpenApple,
    initialMessage = null,
}) => {
    const [message, setMessage] = useState(initialMessage);
    const closeButton = useRef(null);
    const googleTile = useRef(null);
    const appleTile = useRef(null);
    const raisedBy = useRef(null);
    // Which opening this is: a copy or a hand-over that settles after the Modal closed belongs to an opening that is gone.
    const opening = useRef(0);

    useEffect(() => {
        opening.current += 1;
        if (show) closeButton.current?.focus();
        else setMessage(initialMessage);
    }, [show, initialMessage]);

    const copyLink = async (names) => {
        const mine = opening.current;
        let copied = true;
        try {
            await copy(feedHref);
        } catch {
            copied = false;
        }
        if (mine === opening.current) setMessage(copied ? names.copied : names.byHand);
    };

    const onCopyLink = () => {
        raisedBy.current = googleTile;
        return copyLink({ copied: 'copied', byHand: 'copyByHand' });
    };

    const onOpenApple = async () => {
        raisedBy.current = appleTile;
        const mine = opening.current;
        const taken = await openApple(webcalOf(feedHref));
        if (!taken && mine === opening.current) await copyLink({ copied: 'appleCopied', byHand: 'appleCopyByHand' });
    };

    // The message leaves with its Dismiss under focus: focus goes back to the action that raised it.
    const dismiss = () => {
        setMessage(null);
        raisedBy.current?.current?.querySelector('[role="button"]')?.focus();
    };

    const shown = MESSAGES[message];

    return (
        <InPlaceModalLayer show={show} onClose={onClose}>
            <Modal
                open={show}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                title="Calendar sync"
                description={(
                    <>
                        Automatically sync all of your sessions to your favorite calendar app.{' '}
                        {/* The link and its new-tab mark stay on one line. */}
                        <span style={{ whiteSpace: 'nowrap' }}><Link href={helpHref} isOpenInNewWindow>Learn more</Link></span>
                    </>
                )}
                onClose={onClose}
                // The header's Close, drawn here so the Modal can hand it focus on open.
                showCloseButton={false}
                headerActions={<CloseButton ref={closeButton} label="Close" onClick={onClose} />}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    {shown ? (
                        <div data-testid="calendar-sync-message" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <SectionMessage appearance={shown.appearance} title={shown.title} dismissible onDismiss={dismiss}>
                                {shown.body}
                                {shown.google ? (
                                    <>
                                        {' '}
                                        <Link href={GOOGLE_ADD_BY_URL} isOpenInNewWindow>Open Google Calendar</Link>
                                    </>
                                ) : null}
                            </SectionMessage>
                            {shown.field ? (
                                <TextField label="Calendar link" value={feedHref} readOnly onFocus={(event) => event.target.select?.()} />
                            ) : null}
                        </div>
                    ) : null}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--inline-md)' }}>
                        <CalendarTile
                            calendar="google"
                            tileRef={googleTile}
                            mark={googleCalendarMark}
                            name="Use GCal"
                            action="Copy link"
                            icon="link"
                            tooltip={TOOLTIP_GOOGLE}
                            onActivate={onCopyLink}
                        />
                        <CalendarTile
                            calendar="apple"
                            tileRef={appleTile}
                            mark={appleCalendarMark}
                            name="Use iCal"
                            action="Open in Apple"
                            icon="arrow-up-right-from-square"
                            tooltip={TOOLTIP_APPLE}
                            onActivate={onOpenApple}
                        />
                    </div>
                </div>
            </Modal>
        </InPlaceModalLayer>
    );
};

CalendarSyncModal.propTypes = {
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** Close and Escape. */
    onClose: PropTypes.func,
    /** The tutor's calendar feed link, over HTTPS. Apple gets the same link as `webcal://`. */
    feedHref: PropTypes.string.isRequired,
    /** The help article Learn more opens. */
    helpHref: PropTypes.string.isRequired,
    /** Writes the link to the clipboard and resolves, or rejects when the clipboard is refused. */
    copy: PropTypes.func,
    /** Hands the `webcal://` link to the system; resolves true when something took it, false when nothing did. */
    openApple: PropTypes.func,
    /** The message the Modal opens with, for a story that draws a state. In use it opens with none. */
    initialMessage: PropTypes.oneOf(CALENDAR_SYNC_MESSAGES),
};

export { CalendarSyncModal };
export default CalendarSyncModal;
