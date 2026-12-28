import React from 'react';
import PropTypes from 'prop-types';
import { ScrollRegion } from '@/lib/ScrollRegion';
import './ScrollBar.scss';

/**
 * ScrollBar — a wrapper that applies the Design System's tokenized custom
 * scrollbar styling (thin width, border-colored thumb, transparent track)
 * to its scrollable content.
 */
const ScrollBar = ({
    children,
    maxHeight = 'var(--scroll-bar-max-height)',
    horizontal = false,
    id,
    'aria-label': ariaLabel = 'Scrollable content',
    className = '',
    style,
    ...props
}) => {
    const classes = [
        'plus-scrollbar',
        horizontal ? 'plus-scrollbar-horizontal' : 'plus-scrollbar-vertical',
        className
    ].filter(Boolean).join(' ');

    const inlineStyles = {
        ...(horizontal ? {} : { maxHeight }),
        ...style
    };

    return (
        <ScrollRegion
            id={id}
            className={classes}
            style={inlineStyles}
            // No `role="region"`: that creates a landmark, and several
            // ScrollBars on one page would collide under "landmark-unique".
            aria-label={ariaLabel}
            {...props}
        >
            {children}
        </ScrollRegion>
    );
};

ScrollBar.propTypes = {
    /** The box that scrolls, for a caller that moves it. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    children: PropTypes.node,
    /** The height at which vertical scrolling starts, as a CSS length such as `240px` or a number of pixels. Ignored when `horizontal` is set. */
    maxHeight: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Scrolls sideways instead of up and down. `maxHeight` is ignored. */
    horizontal: PropTypes.bool,
    id: PropTypes.string,
    /** Names the scrollable region for assistive technology. Defaults to `Scrollable content`. */
    'aria-label': PropTypes.string,
    className: PropTypes.string,
    style: PropTypes.object
};

export default ScrollBar;
