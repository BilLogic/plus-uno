import React, { useCallback, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Button as SdkButton } from '@ui-sdk/react/button';
import { AgentControl, AgentLabel, useAgentLayer } from '@/lib/agentLayer';
import { PresenceSlot } from '@/lib/listMotion';
import { useMotionReduced } from '@/lib/motionPreference';
import { reportFailure } from '@/lib/reportFailure';
import CloseButton from '@/components/buttons/CloseButton';
import { focusOnwardFrom } from '@/lib/focusable';
import { headingTag } from '@/lib/headingLevel';
import { MESSAGE_ICON_STYLE, messageIcon } from '../messageAppearance';
import Icon from '../../images-and-icons/Icon';
import './SectionMessage.scss';

/** The six styles, as the Figma Section message set names them. */
export const SECTION_MESSAGE_APPEARANCES = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

/** The default leading icon of each style: the shared glyph for its role. */
export const SECTION_MESSAGE_ICONS = Object.fromEntries(
    SECTION_MESSAGE_APPEARANCES.map((appearance) => [appearance, messageIcon(appearance)]),
);

/**
 * SectionMessage: a message that belongs to the page and stays there until
 * it is resolved or dismissed.
 *
 * @example
 * // Simple message
 * <SectionMessage appearance="warning">Warning message here</SectionMessage>
 *
 * // With title
 * <SectionMessage appearance="info" title="Info">This is an info message.</SectionMessage>
 *
 * // Rich content
 * <SectionMessage appearance="danger">
 *   <strong>Error:</strong> Something went wrong. <a href="/help">Get help</a>
 * </SectionMessage>
 *
 * // Leading icon: each style has a default; a name or a node replaces it, false removes it
 * <SectionMessage appearance="info" icon="bell">Reminders are on.</SectionMessage>
 * <SectionMessage appearance="warning" icon={false}>Sign-in didn't complete. Please try again.</SectionMessage>
 *
 * // Actions: link buttons after the body, in the order given
 * <SectionMessage appearance="warning" actions={[{ text: 'Reschedule', onClick: onReschedule }]}>
 *   This term's schedule is provisional.
 * </SectionMessage>
 */
const SectionMessage = ({
    id,
    appearance = 'primary',
    title,
    headingLevel,
    children,
    icon = true,
    actions,
    dismissible = true,
    onDismiss,
    className = '',
    style,
    ...props
}) => {
    const reduced = useMotionReduced();
    const [show, setShow] = useState(true);
    const actionsRef = useRef(null);
    const contentRef = useRef(null);
    const onDismissRef = useRef(onDismiss);
    onDismissRef.current = onDismiss;
    const handleExited = useCallback(() => {
        onDismissRef.current?.();
    }, []);

    const handleClose = () => {
        // Focus on the message moves on before it goes. `onDismiss` runs later, so a page can still say where.
        const message = contentRef.current?.closest('.plus-section-message');
        if (message?.contains(document.activeElement)) focusOnwardFrom(message)?.focus({ preventScroll: true });
        setShow(false);
    };

    const sectionMessageAppearance = appearance || 'primary';
    const HeadingTag = headingTag(headingLevel ?? 2);

    // The leading icon and the × center on the first line of text: the title
    // line when there is a title, otherwise the first body line. An invisible
    // strut in that line's text style gives each column exactly one line of
    // height; the icon stays a 16px square (the column's width) and the button
    // 24×24 whatever the text size.
    const firstLineClass = title ? 'plus-section-message-strut--title' : 'plus-section-message-strut--text';
    const strut = <span className={`plus-section-message-strut ${firstLineClass}`} aria-hidden="true">{'​'}</span>;

    // `true` (the default) is the style's own icon; a string is a Font Awesome
    // Free name, drawn regular where Free has a regular; a node renders as given.
    const visual = icon === true ? (SECTION_MESSAGE_ICONS[sectionMessageAppearance] ?? SECTION_MESSAGE_ICONS.primary) : icon;

    const actionElement = (text) => {
        const index = (actions ?? []).findIndex((action) => action.text === text);
        return actionsRef.current?.querySelectorAll('.plus-section-message-action')[index];
    };

    const alertElement = useAgentLayer(
        {
            name: 'section-message',
            state: {
                appearance: sectionMessageAppearance,
                choices: (actions ?? []).map((a) => a.text),
                dismissible,
            },
            actions: {
                choose: (text) => actionElement(text)?.click(),
                dismiss: () => {
                    if (dismissible) handleClose();
                },
            },
        },
        <div
            id={id}
            role="alert"
            className={`plus-section-message ${sectionMessageAppearance}`}
            {...props}
        >
            {visual !== false && visual != null && (
                <div className="plus-section-message-leading" aria-hidden="true">
                    {strut}
                    {typeof visual === 'string'
                        ? <Icon name={visual} iconStyle={icon === true ? MESSAGE_ICON_STYLE : undefined} className="plus-section-message-leading-icon" />
                        : <span className="plus-section-message-leading-icon">{visual}</span>}
                </div>
            )}

            <div className="plus-section-message-content" ref={contentRef}>
                {/* An agent lists the message by its title, or by its text when it has none. */}
                {title && <AgentLabel render={<HeadingTag className="plus-section-message-title">{title}</HeadingTag>} />}
                {title
                    ? <div className="plus-section-message-text">{children}</div>
                    : <AgentLabel render={<div className="plus-section-message-text">{children}</div>} />}
                {actions && actions.length > 0 && (
                    <div className="plus-section-message-actions" ref={actionsRef}>
                        {actions.map((action, index) => {
                            return (
                                <React.Fragment key={action.id ?? action.text}>
                                    {index > 0 && <span className="plus-section-message-actions-divider" aria-hidden="true" />}
                                    {/* `choose` presses the action it names, so that action's mark covers it. */}
                                    <AgentControl
                                        value={action.text}
                                        render={(
                                            <SdkButton
                                                render={action.href ? <a href={action.href} target={action.target} /> : undefined}
                                                className="plus-section-message-action"
                                                onClick={reportFailure(action.onClick)}
                                                data-agent-confirm={action['data-agent-confirm']}
                                            >
                                                {action.text}
                                            </SdkButton>
                                        )}
                                    />
                                </React.Fragment>
                            );
                        })}
                    </div>
                )}
            </div>

            {dismissible && (
                <div className="plus-section-message-dismiss">
                    {strut}
                    <CloseButton label="Dismiss message" onClick={handleClose} />
                </div>
            )}
        </div>
    );

    return (
        <PresenceSlot
            show={show}
            animateOnMount={!reduced}
            reducedMotion={reduced}
            className={className}
            style={style}
            onExited={handleExited}
        >
            {alertElement}
        </PresenceSlot>
    );
};

SectionMessage.propTypes = {
    /** Unique identifier for the section message element */
    id: PropTypes.string,
    /** Visual appearance */
    appearance: PropTypes.oneOf(SECTION_MESSAGE_APPEARANCES),
    /** Optional title/heading for the message */
    title: PropTypes.string,
    /** Heading level the title renders as, 1 through 6. Defaults to `h2`. */
    headingLevel: PropTypes.oneOf([1, 2, 3, 4, 5, 6]),
    /** Message content - supports text, JSX, or React components */
    children: PropTypes.node.isRequired,
    /** Leading icon on the first line: `true` for the style's default, a Font Awesome Free name (drawn regular where Free has a regular) or a node to replace it, `false` to remove it. Always decorative. */
    icon: PropTypes.oneOfType([PropTypes.bool, PropTypes.string, PropTypes.node]),
    /** Link-button actions after the body, in the order given. Avoid more than two. An `id` tells apart two actions with the same text when one message takes another's place. While `onClick`'s promise runs, the action is announced as busy and another press on it does nothing. `data-agent-confirm` says what an action does when only a person may press it. */
    actions: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        text: PropTypes.string.isRequired,
        href: PropTypes.string,
        target: PropTypes.string,
        onClick: PropTypes.func,
        'data-agent-confirm': PropTypes.string,
    })),
    /** Whether the message can be dismissed */
    dismissible: PropTypes.bool,
    /** Callback when the message is dismissed */
    onDismiss: PropTypes.func,
    /** Additional CSS classes */
    className: PropTypes.string,
};

export default SectionMessage;
