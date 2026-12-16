import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

const STAGE_WIDTH = 1280;
const FALLBACK_HEIGHT = 800;
const FALLBACK_SCALE = 0.25;

/**
 * A contained, scaled frame for a full-page screen.
 * Lays out children at 1280px wide and scales down with a CSS transform so it reads
 * as a thumbnail without covering or escaping the docs page.
 * Keeps headings inside from reaching the docs outline.
 */
export const ScaledScreenFrame = ({
    children,
    href,
    title,
    minHeight = 200,
    className = '',
}) => {
    const containerRef = useRef(null);
    const innerRef = useRef(null);
    const [scale, setScale] = useState(FALLBACK_SCALE);
    const [contentHeight, setContentHeight] = useState(FALLBACK_HEIGHT);

    useLayoutEffect(() => {
        const container = containerRef.current;
        const inner = innerRef.current;
        if (!container) return undefined;

        const updateMeasurements = () => {
            const available = container.clientWidth;
            const nextScale = available > 0 ? Math.min(1, available / STAGE_WIDTH) : FALLBACK_SCALE;
            setScale(nextScale);
            if (inner) {
                const measuredH = inner.offsetHeight || inner.scrollHeight || FALLBACK_HEIGHT;
                setContentHeight(measuredH);
            }
        };

        updateMeasurements();

        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(updateMeasurements);
        observer.observe(container);
        if (inner) observer.observe(inner);

        return () => observer.disconnect();
    }, []);

    const effectiveScale = scale > 0 ? scale : FALLBACK_SCALE;
    const computedHeight = Math.max(minHeight, Math.round(contentHeight * effectiveScale));

    const frame = (
        <div
            ref={containerRef}
            data-scaled-screen-frame
            className={`docs-story not-prose sb-unstyled skip-toc ${className}`.trim()}
            aria-hidden="true"
            inert={true}
            style={{
                width: '100%',
                height: computedHeight,
                overflow: 'hidden',
                backgroundColor: 'var(--ds-surface-sunken)',
                border: 'var(--border-width-default) solid var(--ds-border)',
                borderRadius: 'var(--card-radius, var(--radius-md))',
                position: 'relative',
            }}
        >
            <div
                ref={innerRef}
                style={{
                    width: STAGE_WIDTH,
                    minWidth: STAGE_WIDTH,
                    transform: `scale(${effectiveScale})`,
                    transformOrigin: 'top left',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    pointerEvents: href ? 'none' : 'auto',
                }}
            >
                {children}
            </div>
        </div>
    );

    if (href) {
        return (
            <a
                href={href}
                style={{
                    display: 'block',
                    textDecoration: 'none',
                    color: 'inherit',
                }}
                title={title || 'View on Screen page'}
            >
                {frame}
            </a>
        );
    }

    return frame;
};

ScaledScreenFrame.propTypes = {
    children: PropTypes.node,
    href: PropTypes.string,
    title: PropTypes.string,
    minHeight: PropTypes.number,
    className: PropTypes.string,
};

export default ScaledScreenFrame;
