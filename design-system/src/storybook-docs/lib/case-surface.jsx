import React from 'react';
import PropTypes from 'prop-types';
import Blanket from '@/components/containers/Modal/Blanket';

const PADDING = {
    md: 'var(--pad-y-md) var(--pad-x-md)',
    sm: 'var(--pad-y-sm) var(--pad-x-md)',
    none: undefined,
};

const BORDER = {
    all: {
        border: 'var(--border-width-default) solid var(--ds-border)',
        borderRadius: 'var(--radius-md)',
    },
    top: {
        borderTop: 'var(--border-width-default) solid var(--ds-border)',
    },
    none: {},
};

/**
 * Shared token-styled surface for the live do/don't `*Cases.jsx` examples on
 * container docs pages. Keeps each case unstyled by Storybook docs prose and
 * lets callers supply layout props (`ref`, `border`, `padding`, `surface`, `style`).
 */
export const CaseSurface = React.forwardRef(function CaseSurface(
    { children, border = 'all', padding = 'md', surface = true, className = '', style, ...rest },
    ref,
) {
    // A drawn page frame fills a Do and Don't well, so the two of a pair match (docs-rhythm.css).
    const own = surface && border === 'all' ? 'sb-unstyled docs-case-surface' : 'sb-unstyled';
    const classes = className ? `${own} ${className}` : own;
    return (
        <div
            ref={ref}
            className={classes}
            style={{
                inlineSize: '100%',
                ...(PADDING[padding] ? { padding: PADDING[padding] } : {}),
                ...BORDER[border],
                ...(surface ? { background: 'var(--ds-surface)' } : {}),
                ...style,
            }}
            {...rest}
        >
            {children}
        </div>
    );
});

CaseSurface.propTypes = {
    children: PropTypes.node,
    border: PropTypes.oneOf(['all', 'top', 'none']),
    padding: PropTypes.oneOf(['md', 'sm', 'none']),
    surface: PropTypes.bool,
    className: PropTypes.string,
    style: PropTypes.object,
};

/** Inline Blanket wrapper for modal and overlay do/don't case examples. */
export const CaseBlanket = ({ children, height = 300 }) => (
    <CaseSurface border="none" padding="none" surface={false}>
        <Blanket
            inline
            screenHeight={height}
            style={{
                padding: 'var(--pad-y-md) var(--pad-x-md)',
                borderRadius: 'var(--radius-md)',
            }}
        >
            {children}
        </Blanket>
    </CaseSurface>
);

CaseBlanket.propTypes = {
    children: PropTypes.node,
    height: PropTypes.number,
};
