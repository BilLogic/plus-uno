import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Link, Spinner } from '@/components';
import { EMBEDDED_PARAM } from '@/storybook-docs/lib/embedded-story.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { requestTurn, TURN_TIMEOUT_MS } from './frameTurns.js';

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 800;
const FALLBACK_SCALE = 0.25;

/** The story's own frame address: where Storybook serves one story with nothing around it. */
export const storyFrameSrc = (storyId) => `iframe.html?viewMode=story&id=${storyId}&${EMBEDDED_PARAM}`;

const PICTURE_FRAME = '[data-scaled-screen-frame][inert]';
const STORY_FINISHED = 'storyFinished';

const storyChannel = (iframe) => iframe?.contentWindow?.__STORYBOOK_ADDONS_CHANNEL__;

/** Frames focus is being taken back from. */
const takingBack = new WeakSet();

/**
 * A menu closes when focus leaves it, so taking focus back would change the
 * state the picture is there to show. This keeps the story's own window from
 * hearing that it lost focus. Call it as the frame loads: it has to listen
 * before the story does.
 */
const keepPicture = (iframe) => {
    const mute = (event) => {
        if (takingBack.has(iframe)) event.stopImmediatePropagation();
    };
    ['blur', 'focusout'].forEach((type) => iframe.contentWindow?.addEventListener(type, mute, true));
};

/**
 * `inert` stops clicks, but a story can still focus itself, and typing would
 * then go into the picture. Returns focus to the page once that story has
 * finished playing: sooner would cut off a play function that types.
 */
const returnFocus = (picture, previous, finished) => {
    const frame = document.activeElement;
    /* Only its own story: another frame's may still be playing. */
    if (frame?.tagName !== 'IFRAME' || !picture?.contains(frame)) return;
    const channel = storyChannel(frame);
    if (channel && !finished && !channel.last(STORY_FINISHED)) return;
    takingBack.add(frame);
    frame.blur();
    window.focus();
    takingBack.delete(frame);
    if (previous?.isConnected) previous.focus({ preventScroll: true });
};

/**
 * A full-page screen shown inside a docs page: the story itself, laid out at
 * 1280 by 800 in its own frame and scaled down to the width it is given. Its
 * own frame runs the story's play function, so a state a click reaches shows
 * as that state, and keeps the screen's headings out of the docs outline.
 * Frames near the viewport take turns loading their stories, one at a time in
 * the order they arrive, and a Spinner stands in until a frame loads.
 * With `href` the frame is a picture that links there, and hands back any
 * focus its story takes before the next frame starts; without it the screen
 * can be used in place.
 */
export const ScaledScreenFrame = ({ storyId, label, href, linkText }) => {
    const containerRef = useRef(null);
    const previousFocusRef = useRef(null);
    const hrefRef = useRef(href);
    hrefRef.current = href;
    const finishedRef = useRef(false);
    const turnRef = useRef(null);
    const [scale, setScale] = useState(FALLBACK_SCALE);
    const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
    const [loaded, setLoaded] = useState(false);
    const [turnStoryId, setTurnStoryId] = useState(null);
    const hasTurn = near && turnStoryId === storyId;

    useEffect(() => {
        if (!href) return undefined;
        let timer;
        /* Inside the blur event the browser is still moving focus, so wait for it to land. */
        const returnFocusSoon = () => {
            clearTimeout(timer);
            timer = setTimeout(() => returnFocus(containerRef.current, previousFocusRef.current, finishedRef.current), 0);
        };
        const remember = ({ target }) => {
            if (!target.closest?.(PICTURE_FRAME)) previousFocusRef.current = target;
        };
        document.addEventListener('focusin', remember);
        window.addEventListener('blur', returnFocusSoon);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('focusin', remember);
            window.removeEventListener('blur', returnFocusSoon);
        };
    }, [href]);

    useEffect(() => {
        const container = containerRef.current;
        if (near || !container) return undefined;
        const observer = new IntersectionObserver(
            (entries) => { if (entries.some((entry) => entry.isIntersecting)) setNear(true); },
            { rootMargin: '200px' }, /* docs-literal: not a size on the page; how far outside the viewport a frame starts loading */
        );
        observer.observe(container);
        return () => observer.disconnect();
    }, [near]);

    useEffect(() => {
        setLoaded(false);
        finishedRef.current = false;
    }, [storyId]);

    useEffect(() => {
        if (!near) return undefined;
        let cancelled = false;
        let released = false;
        let timer;
        let channel;

        const finish = () => {
            if (released) return;
            released = true;
            clearTimeout(timer);
            channel?.off?.(STORY_FINISHED, onStoryFinished);
            if (turnRef.current?.finish === finish) turnRef.current = null;
            /* Hand back picture focus before releasing so the next frame does not steal it. */
            if (hrefRef.current) {
                finishedRef.current = true;
                returnFocus(containerRef.current, previousFocusRef.current, true);
            }
            release();
        };
        const onStoryFinished = () => finish();

        const attachLoad = (iframe) => {
            if (cancelled || released) return;
            channel = storyChannel(iframe);
            if (!channel) {
                finish();
                return;
            }
            channel.on?.(STORY_FINISHED, onStoryFinished);
            if (channel.last?.(STORY_FINISHED)) {
                finish();
            }
        };

        const release = requestTurn(() => {
            if (cancelled) return;
            turnRef.current = { storyId, finish, attachLoad };
            /* A story still playing keeps its focus; only its place in the queue goes. */
            timer = setTimeout(() => release(), TURN_TIMEOUT_MS);
            setTurnStoryId(storyId);
        });

        return () => {
            cancelled = true;
            clearTimeout(timer);
            channel?.off?.(STORY_FINISHED, onStoryFinished);
            if (turnRef.current?.finish === finish) turnRef.current = null;
            released = true;
            release();
            setTurnStoryId(null);
        };
    }, [near, storyId]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return undefined;
        const measure = () => {
            const available = container.clientWidth;
            setScale(available > 0 ? Math.min(1, available / STAGE_WIDTH) : FALLBACK_SCALE);
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    const frame = (
        <div
            ref={containerRef}
            data-scaled-screen-frame
            data-story-id={storyId}
            className="docs-story not-prose sb-unstyled"
            inert={href ? true : undefined}
            aria-hidden={href ? 'true' : undefined}
            style={{
                inlineSize: '100%',
                blockSize: Math.round(STAGE_HEIGHT * scale),
                overflow: 'hidden',
                position: 'relative',
                backgroundColor: 'var(--ds-surface-sunken)',
                border: 'var(--border-width-default) solid var(--ds-border)',
                borderRadius: 'var(--radius-md)',
            }}
        >
            {loaded ? null : (
                <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                    <Spinner label={`Loading ${label}`} />
                </div>
            )}
            {hasTurn ? (
                <iframe
                    key={storyId}
                    src={storyFrameSrc(storyId)}
                    title={label}
                    onLoad={({ currentTarget }) => {
                        setLoaded(true);
                        if (href) keepPicture(currentTarget);
                        if (turnRef.current?.storyId === storyId) {
                            turnRef.current.attachLoad(currentTarget);
                        }
                    }}
                    tabIndex={href ? -1 : undefined}
                    style={{
                        inlineSize: STAGE_WIDTH,
                        blockSize: STAGE_HEIGHT,
                        border: 0,
                        position: 'absolute',
                        insetBlockStart: 0,
                        insetInlineStart: 0,
                        transform: `scale(${scale})`,
                        transformOrigin: 'top left',
                        pointerEvents: href ? 'none' : 'auto',
                    }}
                />
            ) : null}
        </div>
    );

    if (!href) return frame;

    const defaultLinkText = label.includes(':') ? `Open the ${label.split(':')[0]} screen` : `Open the ${label} screen`;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            {frame}
            <div style={{ ...typeStyle('body-sm') }}>
                <Link href={href}>
                    {linkText || defaultLinkText}
                </Link>
            </div>
        </div>
    );
};

ScaledScreenFrame.propTypes = {
    /** The story to show, by its Storybook id. */
    storyId: PropTypes.string.isRequired,
    /** What the frame shows, for a screen reader. */
    label: PropTypes.string.isRequired,
    /** Where the frame links to. Without it the screen can be used in place. */
    href: PropTypes.string,
    /** Text for the sibling link when href is provided. */
    linkText: PropTypes.string,
};

export default ScaledScreenFrame;
