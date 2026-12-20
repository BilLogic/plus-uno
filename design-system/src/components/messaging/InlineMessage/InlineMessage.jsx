import React from 'react';
import PropTypes from 'prop-types';
import { resolveLegacyProps } from '@/lib/legacyProps';
import Popup from '../../overlays-and-layering/Popup/Popup';
import { IconButton } from '../../forms-and-inputs/IconButton/IconButton';
import { messageIcon } from '../messageAppearance';
import Icon from '../../images-and-icons/Icon';
import './InlineMessage.scss';

/**
 * The appearances this library has a role token for. `connectivity` and
 * `confirmation` are folded into `info` and `success` until those roles exist
 * as their own tokens.
 */
export const INLINE_MESSAGE_APPEARANCES = ['info', 'warning', 'danger', 'success'];

/** Each appearance's glyph (the shared one) and icon role token. */
const INLINE_MESSAGE_ICONS = {
    info: { glyph: messageIcon('info'), token: '--ds-icon-information' },
    warning: { glyph: messageIcon('warning'), token: '--ds-icon-warning' },
    danger: { glyph: messageIcon('danger'), token: '--ds-icon-danger' },
    success: { glyph: messageIcon('success'), token: '--ds-icon-success' },
};

/**
 * InlineMessage: a compact icon trigger that opens a Popup carrying the full
 * message. Built on Popup so placement, dismissal and focus return are
 * shared with every other popup in the system.
 */
export const InlineMessage = (rawProps) => {
    const {
        appearance = 'info',
        label,
        title,
        secondaryText,
        placement = 'bottom-start',
        defaultOpen = false,
        open,
        onOpenChange,
        children,
        className = '',
        id,
    } = resolveLegacyProps('InlineMessage', rawProps);
    const { glyph, token } = INLINE_MESSAGE_ICONS[appearance];

    return (
        <Popup
            trigger={(
                <IconButton
                    icon={<Icon name={glyph} style={{ color: `var(${token})` }} />}
                    label={label}
                    appearance="subtle"
                    spacing="compact"
                    className="plus-inline-message-trigger"
                />
            )}
            placement={placement}
            defaultOpen={defaultOpen}
            open={open}
            onOpenChange={onOpenChange ? (next, details) => onOpenChange(next, details) : undefined}
            id={id}
            className={`plus-inline-message ${className}`}
        >
            <div className="plus-inline-message-content">
                {(title || secondaryText) && (
                    <div className="plus-inline-message-heading">
                        {title && <strong className="plus-inline-message-title">{title}</strong>}
                        {secondaryText && <span className="plus-inline-message-secondary">{secondaryText}</span>}
                    </div>
                )}
                {children}
            </div>
        </Popup>
    );
};

InlineMessage.propTypes = {
    /** The trigger's icon and tint. */
    appearance: PropTypes.oneOf(INLINE_MESSAGE_APPEARANCES),
    /** The trigger icon's accessible name and tooltip. Required: it is the only visible part before the popup opens. */
    label: PropTypes.string.isRequired,
    /** Bolded first line of the popup. */
    title: PropTypes.node,
    /** A second line, when the title alone does not say enough. */
    secondaryText: PropTypes.node,
    /** Where the popup opens relative to the trigger. */
    placement: PropTypes.oneOf(['auto', 'top', 'bottom', 'left', 'right', 'top-start', 'top-end', 'bottom-start', 'bottom-end', 'right-start', 'right-end', 'left-start', 'left-end']),
    /** Whether the message popup starts open. */
    defaultOpen: PropTypes.bool,
    /** Controls whether the popup is open. Pair with `onOpenChange`. */
    open: PropTypes.bool,
    /** @deprecated Use `open`. */
    isOpen: PropTypes.bool,
    /** Called with the next open state and Base UI's change details, `onOpenChange(isOpen, details)`, when a press, Escape or an outside press changes it. `details.cancel()` keeps the popup as it is. */
    onOpenChange: PropTypes.func,
    /** The popup's body content. */
    children: PropTypes.node,
    className: PropTypes.string,
    id: PropTypes.string,
};

export default InlineMessage;
