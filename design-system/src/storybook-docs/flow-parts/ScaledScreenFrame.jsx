import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Link, Spinner } from '@/components';
import { EMBEDDED_PARAM } from '@/storybook-docs/lib/embedded-story.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 800;
const FALLBACK_SCALE = 0.25;

/** The story's own frame address: where Storybook serves one story with nothing around it. */
export const storyFrameSrc = (storyId) => `iframe.html?viewMode=story&id=${storyId}&${EMBEDDED_PARAM}`;

/**
 * A full-page screen shown inside a docs page: the story itself, laid out at
 * 1280 by 800 in its own frame and scaled down to the width it is given. Its
 * own frame runs the story's play function, so a state a click reaches shows
 * as that state, and keeps the screen's headings out of the docs outline.
 * The story loads when the frame comes near the viewport, one screen at a
 * time as a reader scrolls, and a Spinner stands in until it has.
 * With `href` the frame is a picture that links there; without it the screen
 * can be used in place.
 */
export const ScaledScreenFrame = ({ storyId, label, href, linkText }) => {
    const containerRef = useRef(null);
    const [scale, setScale] = useState(FALLBACK_SCALE);
    const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
    const [loaded, setLoaded] = useState(false);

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
    }, [storyId]);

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
            {near ? (
                <iframe
                    key={storyId}
                    src={storyFrameSrc(storyId)}
                    title={label}
                    onLoad={() => setLoaded(true)}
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
