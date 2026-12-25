import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { flushSync } from 'react-dom';
import { clsx } from 'clsx';
import { useAgentLayer } from '@/lib/agentLayer';
import IconButton from '@/components/buttons/IconButton';
import VisuallyHidden from '@/components/utilities/VisuallyHidden';
import './NotificationItem.scss';
import { useFocusHandover } from '@/lib/useFocusHandover';

/**
 * `NotificationItem` — one row for an update that arrived over time, shared by
 * the Inbox, a Home card and a full notifications page.
 *
 * The whole row is a single link (`href`). When `unread` is true, the row shows
 * the selected fill and an unread dot paired with the visually hidden word
 * "Unread" so assistive technology announces it. When `onMarkRead` is also
 * passed, a compact "Mark as read" `IconButton` sits as a sibling of the link
 * over the trailing slot. It takes the dot's place on hover and keyboard focus.
 * A touch doesn't bring it up: a touched row keeps its dot. While it isn't
 * showing it takes no press, so a press there opens the update.
 *
 * Anatomy (`__start`, `__body` [`__label`, `__description`], `__end`) matches
 * `FileItem` and `SettingRow` so all three can lift onto a shared row base.
 */
const NotificationItem = ({
    actor,
    title,
    meta,
    unread = false,
    href = '#',
    onMarkRead,
    onClick,
    onPointerEnter,
    onPointerLeave,
    id,
    className,
    style,
    testId,
    'data-hovered': dataHovered,
    ...rest
}) => {
    const [hovered, setHovered] = useState(false);
    // Whether Mark as read can be pressed is settled as a press begins, and holds until its click. On the way there a
    // finger gives the row hover and takes keyboard focus off it, which would bring the button up or take it away
    // under the press. So a touched row leaves both out of its styles until a mouse moves on it, and a button that
    // was showing as the finger landed stays `shown` for that press.
    const [touched, setTouched] = useState(null);
    const actionsRef = useRef(null);
    // At once: the mouse's click may come before React would next draw.
    const mouseIsBack = (event) => {
        if (touched !== null && event.pointerType !== 'touch') flushSync(() => setTouched(null));
    };
    const pressEnds = () => { if (touched === 'shown') setTouched('hidden'); };
    const actionable = Boolean(unread && onMarkRead);
    const resolvedHovered = dataHovered !== undefined ? dataHovered : (hovered ? '' : undefined);

    const linkRef = useRef(null);
    const rowLink = useAgentLayer(
        {
            name: 'notification-item',
            state: {
                unread,
                href: href ?? null,
            },
            actions: {
                open: () => linkRef.current?.click(),
                markRead: () => {
                    if (actionable) onMarkRead();
                },
            },
        },
        <a
            href={href}
            className={clsx(
                'plus-notification-item__link',
                unread && 'plus-notification-item__link--unread'
            )}
            onClick={onClick}
        >
            {actor != null && (
                <span className="plus-notification-item__start" aria-hidden="true">
                    {actor}
                </span>
            )}
            <span className="plus-notification-item__body">
                <span className="plus-notification-item__label">{title}</span>
                {meta != null && (
                    <>
                        {' '}
                        <span className="plus-notification-item__description">{meta}</span>
                    </>
                )}
            </span>
            <span className="plus-notification-item__end">
                {unread && (
                    <>
                        <span className="plus-notification-item__dot" aria-hidden="true" />
                        {' '}
                        <VisuallyHidden>Unread</VisuallyHidden>
                    </>
                )}
            </span>
        </a>,
        { ref: linkRef }
    );

    // Mark as read is drawn only while there is something to mark, so focus goes on to the row's link.
    const rowRef = useRef(null);
    useFocusHandover(rowRef, () => linkRef.current);

    return (
        <div
            ref={rowRef}
            data-slot="notification-item-row"
            id={id}
            data-testid={testId}
            data-hovered={resolvedHovered}
            data-touched={touched ?? undefined}
            onPointerDownCapture={(event) => {
                if (event.pointerType !== 'touch' || !actionsRef.current) return;
                setTouched(getComputedStyle(actionsRef.current).pointerEvents === 'none' ? 'hidden' : 'shown');
            }}
            onPointerMoveCapture={mouseIsBack}
            onPointerCancelCapture={pressEnds}
            onClickCapture={pressEnds}
            onPointerEnter={(event) => {
                mouseIsBack(event);
                if (event.pointerType !== 'touch') setHovered(true);
                onPointerEnter?.(event);
            }}
            onPointerLeave={(event) => {
                // A finger lifting is not the mouse going.
                if (event.pointerType !== 'touch') setHovered(false);
                onPointerLeave?.(event);
            }}
            className={clsx(
                'plus-notification-item',
                unread && 'plus-notification-item--unread',
                actionable && 'plus-notification-item--actionable',
                className
            )}
            style={style}
            {...rest}
        >
            {rowLink}

            {actionable && (
                <div ref={actionsRef} className="plus-notification-item__actions">
                    <IconButton
                        icon="check"
                        label="Mark as read"
                        tooltip="Mark as read"
                        appearance="subtle"
                        spacing="compact"
                        onClick={onMarkRead}
                    />
                </div>
            )}
        </div>
    );
};

NotificationItem.displayName = 'NotificationItem';

NotificationItem.propTypes = {
    /** Leading actor visual: an `Avatar` for a person or a `Tile` for the system. Hidden from the link's accessible name because `title` names who acted. */
    actor: PropTypes.node,
    /** Who did what, such as `"Ana Ruiz moved Thursday's session"`. */
    title: PropTypes.node.isRequired,
    /** Context and relative time on one line, such as `"Sessions · 2m"`. */
    meta: PropTypes.node,
    /** Marks the row unread with the selected fill, an unread dot and an announced `"Unread"` state. */
    unread: PropTypes.bool,
    /** Destination URL for the notification row. */
    href: PropTypes.string,
    /** Called when the user activates the `"Mark as read"` button on an unread item. The button shows on mouse hover and keyboard focus; a touch doesn't bring it up. */
    onMarkRead: PropTypes.func,
    /** Click handler forwarded to the row link. */
    onClick: PropTypes.func,
    /** Pointer-enter handler on the row container. */
    onPointerEnter: PropTypes.func,
    /** Pointer-leave handler on the row container. */
    onPointerLeave: PropTypes.func,
    /** Optional `id` on the row container. */
    id: PropTypes.string,
    /** Extra class names on the row container. */
    className: PropTypes.string,
    /** Inline style on the row container. */
    style: PropTypes.object,
    /** Maps to `data-testid` on the row container. */
    testId: PropTypes.string,
};

export default NotificationItem;
