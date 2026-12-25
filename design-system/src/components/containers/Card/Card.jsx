import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { AgentLabel, useAgentLayer } from '@/lib/agentLayer';
import { headingTag, useHeadingLevel } from '@/lib/headingLevel';
import { useOwnPress } from '@/lib/pressTarget';
import './Card.scss';

/* A component of its own, because only a card that can be pressed has an agent layer. */
const CardAgent = ({ actions, children, ...props }) => useAgentLayer({ name: 'card', actions }, children, props);

/**
 * PLUS card: an optional image, content and footer on a `sunken`, `default`, or
 * `raised` surface.
 *
 * - **Surface**: `sunken` (default, flat), `default` (page surface with a 1px
 *   border, flat), or `raised` (raised surface and shadow). Every card carries
 *   a 1px border (transparent on sunken and raised) so forced colors draw its
 *   edge.
 * - **Image placement**: `top` (default), `start` or `end`. Side images apply
 *   at the 480 minimum width and fill the height. `imageSplit` chooses
 *   one third (default) or one half; half uses Heading md on a side card.
 *   Below the 480 minimum width, the image returns to the top with its own ratio.
 * - **Image ratio**: `imageRatio` is `16:9` (default), `4:3` or `1:1`. A top
 *   image's height is the card width times the ratio, rounded to a multiple of
 *   4 so the card stays on the 4 px grid; the picture crops to cover and the
 *   text sets the rest of the height.
 * - **Header** (`_Card header`): `title` (the card title type, shared with Card
 *   in `styles/_card-title.scss`, one heading level below its section) over an
 *   optional `description` (Body/default 14), with
 *   `actions` at the end of the row. `header` replaces that block with custom
 *   content, like the header's `custom` type, for tabs or a toolbar.
 * - **Spacing** comes from the Card tokens: padding uses `--card-pad` and radius
 *   uses `--card-radius` at every size, the header sits Card/stack-md above the body (`gap` picks the stack step),
 *   and the footer sits Card/stack-lg below. The footer hugs the start: one action that
 *   goes somewhere is a link (`appearance="link"`), two are a compact pair with no
 *   Primary, and a card that is all one action is clickable with no buttons.
 * - **Pressed as a whole**: `role="button"` with `onClick` draws the card as a
 *   native button, so it takes focus and answers Enter and Space by itself. It
 *   holds no other control.
 * - **A larger press area**: `onClick` with no role, around a Button or link of
 *   the card's own. A press on a control inside the card, or on any part of the
 *   component around it, or in a menu, Popup or Modal opened from it, never runs
 *   the card's `onClick`.
 * - The card hugs its content; in a row it stretches to the tallest card.
 * - **Elevation**: a clickable `sunken` or `default` card lifts to Raised on
 *   hover in place and settles to the raised shadow while pressed; a clickable
 *   `raised` card lifts to the raised hovered step under the overlay shadow and
 *   settles back onto the raised shadow while pressed; `dragging` puts any card
 *   on the overlay pair while it moves. The card also sets the current surface,
 *   so a sticky table cell inside it matches the card.
 */
const Card = ({
    id,
    title,
    description,
    actions,
    header,
    image,
    footer,
    surface = 'sunken',
    imagePlacement = 'top',
    imageRatio = '16:9',
    imageSplit = '1/3',
    gap = 'md',
    minWidth,
    dragging = false,
    className = '',
    style,
    children,
    ...props
}) => {
    const classes = [
        'plus-container-card',
        `plus-container-card--surface-${surface}`,
        image ? `plus-container-card--image-${imagePlacement}` : '',
        image ? `plus-container-card--ratio-${imageRatio.replace(':', '-')}` : '',
        image && imageSplit === '1/2' ? 'plus-container-card--image-half' : '',
        `plus-container-card-gap-${gap}`,
        props.onClick ? 'plus-container-card--clickable' : '',
        dragging ? 'plus-container-card--dragging' : '',
        className,
    ].filter(Boolean).join(' ');

    const cardStyle = {
        ...style,
        minWidth: minWidth ?? style?.minWidth,
    };

    const rootRef = useRef(null);
    const Title = headingTag(useHeadingLevel() + 1);
    const heading = <Title className="plus-container-card-title">{title}</Title>;
    const hasHeading = title || description || actions;

    // A button inside a form submits it unless it says otherwise. The native element carries the role.
    const isButton = props.role === 'button' && Boolean(props.onClick);
    const Root = isButton ? 'button' : 'div';
    const ownPress = useOwnPress(props.onClick, props.onPointerDownCapture);

    const cardEl = (
        <Root
            id={id}
            className={classes}
            style={cardStyle}
            {...props}
            {...ownPress}
            {...(isButton ? { type: 'button', role: undefined } : {})}
        >
            {image && <div className="plus-container-card-image">{image}</div>}
            <div className="plus-container-card-inner">
                <div className="plus-container-card-content">
                    {header && <div className="plus-container-card-header">{header}</div>}
                    {!header && hasHeading && (
                        <div className="plus-container-card-header plus-container-card-header--default">
                            <div className="plus-container-card-heading">
                                {title && (props.onClick && !props['aria-label'] ? <AgentLabel render={heading} /> : heading)}
                                {description && <p className="plus-container-card-description">{description}</p>}
                            </div>
                            {actions && <div className="plus-container-card-actions">{actions}</div>}
                        </div>
                    )}
                    {children != null && <div className="plus-container-card-body">{children}</div>}
                </div>
                {footer && <div className="plus-container-card-footer">{footer}</div>}
            </div>
        </Root>
    );

    if (!props.onClick) return cardEl;

    return (
        <CardAgent
            ref={rootRef}
            actions={{
                open: () => rootRef.current?.click(),
            }}
        >
            {cardEl}
        </CardAgent>
    );
};

Card.propTypes = {
    /** Id set on the card element. */
    id: PropTypes.string,
    /** The card's title, in the card title type (`styles/_card-title.scss`), tagged one heading level below its section
     * @ds-context Used in: Card.title (ds guide card)
     */
    title: PropTypes.node,
    /** Body/default 14 under the title
     * @ds-context Used in: Card.description (ds guide card)
     */
    description: PropTypes.node,
    /** Actions at the end of the header row: buttons, a pager or an overflow
     * @ds-context Used in: Card.actions (ds guide card)
     * @ds-context Governed by: Common actions (ds guide common-actions); Common actions (ds guide common-actions); Common actions (ds guide common-actions); Overflow (ds guide overflow)
     */
    actions: PropTypes.node,
    /** Custom header that replaces title, description and actions (tabs, a toolbar)
     * @ds-context Used in: Card.header (ds guide card)
     * @ds-context Governed by: Common actions (ds guide common-actions); Common actions (ds guide common-actions); Common actions (ds guide common-actions)
     */
    header: PropTypes.node,
    /** Image slot, full bleed: above the content, or at the start or end edge per `imagePlacement`
     * @ds-context Used in: Card.image (ds guide card)
     */
    image: PropTypes.node,
    /** Image position. Side placements apply from the 480 minimum width; narrower cards put the image on top. */
    imagePlacement: PropTypes.oneOf(['top', 'start', 'end']),
    /** Image shape on a top image: its height follows the card width at 16:9, 4:3 or 1:1, rounded to a multiple of 4, and the picture crops to cover. A side image fills the card height instead. */
    imageRatio: PropTypes.oneOf(['16:9', '4:3', '1:1']),
    /** Side image share. One half also steps the title up to Heading md. Ignored for top placement. */
    imageSplit: PropTypes.oneOf(['1/3', '1/2']),
    /** Footer slot: a link for one action that leaves, or a compact pair with no Primary, start-aligned, Card/stack-lg below the body
     * @ds-context Used in: Card.footer (ds guide card)
     * @ds-context Governed by: Common actions (ds guide common-actions); Common actions (ds guide common-actions); Common actions (ds guide common-actions)
     */
    footer: PropTypes.node,
    /** Surface level: sunken (default, flat), default (page fill with a 1px border, flat), or raised (raised fill and shadow) */
    surface: PropTypes.oneOf(['sunken', 'default', 'raised']),
    /** Header-to-body stack: Card/stack-sm · md · lg (4 · 8 · 12) */
    gap: PropTypes.oneOf(['sm', 'md', 'lg']),
    /** Minimum width constraint (number of px or any CSS length) */
    minWidth: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /**
     * Runs on a press on the card itself, never on one on a component inside it
     * that holds a control, or in a layer opened from it. Its presence adds the clickable class: a
     * pointer cursor and the hover lift. On its own it adds no way in by
     * keyboard; pass `role="button"` for a card pressed as a whole.
     */
    onClick: PropTypes.func,
    /**
     * With `onClick`, `button` draws the card as a native button: it takes
     * focus and answers Enter and Space, with no `tabIndex` or `onKeyDown` of
     * your own. Such a card holds no other control. Any other role goes on the
     * card's root element.
     */
    role: PropTypes.string,
    /**
     * Key handler, passed to the card's root element. A card with
     * `role="button"` needs none for Enter and Space.
     */
    onKeyDown: PropTypes.func,
    /** The card is being dragged: it lifts to the overlay pair */
    dragging: PropTypes.bool,
    /** Extra class names added to the card element beside the component's own. */
    className: PropTypes.string,
    /** Inline styles on the card element. */
    style: PropTypes.object,
    /** Body content slot
     * @ds-context Used in: Card.children (ds guide card)
     */
    children: PropTypes.node,
};

export default Card;
