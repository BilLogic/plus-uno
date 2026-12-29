/**
 * The one frame for an interactive docs figure: a bar that names what is shown
 * on the left and holds the preview controls on the right, then the figure.
 * A story canvas with copyable code is Storybook's own card, which it matches.
 *
 * Which control goes in the bar: a segmented control for two to four choices, a
 * select for more, a switch for on and off, a slider only for a continuous value
 * (in the figure, beside what it tunes), and an icon button for play and pause.
 * A component's props stay in the playground's Controls table.
 */
import React from 'react';
import PropTypes from 'prop-types';
import { typeStyle } from './lib/type-style.js';

const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-lg)' };

export const ExampleFrame = React.forwardRef(({ as: Tag = 'div', title, titleId, lead, controls, children, style, bodyStyle, ...rest }, ref) => (
    <Tag
        ref={ref}
        data-docs-stage=""
        data-example-frame=""
        style={{
            boxSizing: 'border-box',
            width: '100%',
            border: 'var(--border-width-default) solid var(--ds-border)',
            borderRadius: 'var(--card-radius)',
            background: 'var(--ds-surface)',
            color: 'var(--ds-text)',
            ...typeStyle('body-default'),
            ...style,
        }}
        {...rest}
    >
        {title || lead || controls ? (
            <div
                data-example-bar=""
                style={{
                    ...row,
                    justifyContent: 'space-between',
                    padding: 'var(--pad-y-md) var(--card-pad)',
                    borderBottom: 'var(--border-width-default) solid var(--ds-border)',
                }}
            >
                <div style={row}>
                    {title ? <span id={titleId} style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>{title}</span> : null}
                    {lead}
                </div>
                <div style={{ ...row, justifyContent: 'flex-end', marginInlineStart: 'auto' }}>{controls}</div>
            </div>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', padding: 'var(--card-pad)', ...bodyStyle }}>
            {children}
        </div>
    </Tag>
));
ExampleFrame.displayName = 'ExampleFrame';
ExampleFrame.propTypes = {
    as: PropTypes.elementType,
    title: PropTypes.node,
    titleId: PropTypes.string,
    lead: PropTypes.node,
    controls: PropTypes.node,
    children: PropTypes.node,
    style: PropTypes.object,
    bodyStyle: PropTypes.object,
};
