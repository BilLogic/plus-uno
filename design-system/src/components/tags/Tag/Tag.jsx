import React, { createContext, useContext, useRef } from 'react';
import PropTypes from 'prop-types';
import { Avatar, AvatarFallback, AvatarImage } from '@ui-sdk/react/avatar';
import { AgentLabel, useAgentLayer } from '@/lib/agentLayer';
import { avatarLookOf, AVATAR_TYPE_LOOKS } from '../../../lib/avatarTypes';
import { devWarn } from '../../../lib/devWarn';
import CountTag from '../CountTag';
import Tooltip from '../../messaging/Tooltip';
import { useIsTruncated } from '../../../lib/useIsTruncated';
import { useInPlaceToggletip } from '../../../lib/ClippedTooltip';
import Icon from '../../images-and-icons/Icon';
import './Tag.scss';

/**
 * `Tag` — a category: a subject, a focus area, a person, anything that is not a
 * number or a changing condition.
 *
 * WHICH LABEL, IN THREE QUESTIONS. Is it a number? Count tag. Is it the condition
 * something is in, and can that condition change? Status tag. Otherwise, Tag.
 *
 * OUTLINED, SO IT NEVER READS AS A STATUS. A Status tag is filled because its color
 * is a meaning; a Tag is outlined because its color is only a category. The text
 * stays neutral, and the hue sits on the border. One size, 20 tall, for every
 * behavior.
 *
 * TWO OPT-IN LEADS. A plain tag leads with nothing. `swatchBefore` adds a 10
 * color square for a tag that uses color to find its way around, such as a chart
 * legend entry: `true` takes the tag's own color, and a background color token
 * names another. `elemBefore` adds an icon, only when it means something: a skill
 * area, a date, AI. It is 12, in the tag's own color. Both can sit on one tag, the
 * swatch first.
 *
 * FOUR TYPES. A plain tag is the default. A person, an agent or a team leads
 * with a 16 avatar in the shape and color `Avatar` gives that type
 * (`lib/avatarTypes.js`): a person is round (and so round is the whole
 * tag, and its ×), in the same color their Avatar has everywhere, an agent is a purple square with a robot, a team a teal square.
 * The tag stays 20 tall, with an even 1 between its border and the avatar.
 *
 * ON AN IMAGE. `isElevated` lifts a read-only or link tag onto a photo or a
 * video: a solid surface fill, no border, the Elevation 2 shadow, neutral text,
 * and the hue still on the swatch, so it reads on any picture. A person, agent
 * or team tag takes the same ground and keeps its avatar's fill. In a disabled
 * field the ground and shadow stay and only the content turns Secondary
 * (Text). Focus, on the tag or on a link's ×, has a surface gap inside the
 * ring. Editing happens off the image, so a removable or selectable tag
 * ignores it.
 *
 * WHAT A TAG DOES FOLLOWS FROM ITS PROPS. `href` makes a link. `isSelected`, true
 * or false, makes a toggle: it publishes `aria-pressed` and fires `onClick`, which
 * is what an answer tag needs. `isRemovable` adds a Remove button. With none of
 * them a tag only names something.
 *
 * DISABLED. `disabled` disables one tag. A field disables all of its tags at
 * once by wrapping them in `TagContext.Provider`, so a tag can never disagree
 * with the tags beside it.
 */

/**
 * The color names are categories, never statuses, so there is no `success` or
 * `danger` here, and no red. Each name is the accent family it names, a color
 * with no meaning tied to it; the name-to-token map is in `Tag.scss`. All ten
 * are the palette: what a picker offers and a random color draws from.
 * Orange, lime and brown are also the accents three SMART subjects alias.
 */
export const TAG_COLORS = ['gray', 'blue', 'green', 'purple', 'magenta', 'yellow', 'teal', 'orange', 'lime', 'brown'];

/** The two colored-material treatments, and the colors each takes (a status, brand or category identity). */
export const TAG_MATERIALS = ['bold', 'subtle'];
export const TAG_MATERIAL_COLORS = ['brand', 'success', 'warning', 'danger', 'information', 'discovery'];

/** The types that lead with a 16 avatar: a person, an agent or a team. */
export const AVATAR_TAG_TYPES = ['person', 'agent', 'team'];

/** What the tag names: a plain category, or one of the avatar types. */
export const TAG_TYPES = ['plain', ...AVATAR_TAG_TYPES];

/**
 * Curriculum subject → Tag `color` hue. Kept as a separate map because it names
 * the Tag color a competency area draws. The competency layer (`color.*.competency.{subject}`) holds the
 * same pairing in the tokens; `CompetencyTag` reads it through this map, so the
 * Tag stays a Tag in every prop and slot.
 */
export const TAG_COLOR_OF_CURRICULUM = Object.freeze({
    'social-emotional': 'orange',
    'mastering-content': 'teal',
    advocacy: 'lime',
    relationship: 'magenta',
    'technology-tools': 'brown',
});

/**
 * What a tag does, from its props: `href` makes a link, a boolean `isSelected`
 * a toggle, `isRemovable` a removable tag, and anything else is read-only.
 * Exported so TagGroup's `+n` menu gives a hidden tag the same action the tag
 * itself has.
 */
export const resolveTagKind = ({ href, isSelected, isRemovable } = {}) => {
    if (href) return 'link';
    if (isSelected !== undefined) return 'selectable';
    return isRemovable ? 'removable' : 'read-only';
};

/**
 * Disabled state for every tag inside a field. A field wraps its tags in
 * `<TagContext.Provider value={{ disabled: true }}>`.
 */
export const TagContext = createContext({ disabled: false });

/** What the containing field says about its tags. */
export const useTagContext = () => useContext(TagContext);

/**
 * A swatch color is a token, never a raw color: a background (or chart) color
 * token, written `background-accent-blue-bolder` or with its `--ds-` prefix.
 * Returns the custom property name, or null when the value is not one.
 */
const SWATCH_TOKEN = /^(?:--ds-)?((?:background|chart)-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
const swatchTokenOf = (value) => {
    if (typeof value !== 'string') return null;
    const match = SWATCH_TOKEN.exec(value.trim());
    return match ? `--ds-${match[1]}` : null;
};

const warn = devWarn('Tag');

/**
 * What stands in for a missing avatar: the first letter of the name, large
 * enough to read at this size. An agent shows its robot instead.
 */
const initialOf = (label) => {
    if (typeof label !== 'string') return '';
    // Whole characters, not UTF-16 halves, so an emoji is never split. Cut again
    // after upper-casing, since one letter can become two (ß is SS).
    const [first = ''] = label.trim();
    const [letter = ''] = first.toUpperCase();
    return letter;
};

/*
 * The spinner in an avatar's box, drawn as Figma draws it: a 12 ring, 1.8
 * thick, three quarters of the way round. It is an SVG stroke rather than a
 * border because a browser rounds a 1.8 border down to whole device pixels.
 * The radius is the stroke's centerline (6 less half the 1.8), and the arc is
 * three quarters of its circumference.
 */
const SPINNER_RADIUS = 5.1;
const SPINNER_CIRCUMFERENCE = 2 * Math.PI * SPINNER_RADIUS;
const SPINNER_DASHARRAY = `${(SPINNER_CIRCUMFERENCE * 3) / 4} ${SPINNER_CIRCUMFERENCE}`;

const AvatarSpinner = () => (
    <svg className="plus-tag__avatar-spinner" viewBox="0 0 12 12" focusable="false">
        <circle cx="6" cy="6" r={SPINNER_RADIUS} fill="none" strokeWidth="1.8" strokeDasharray={SPINNER_DASHARRAY} />
    </svg>
);

/**
 * The 16 avatar of a person, agent or team tag. An image source renders as an
 * image once it loads, any other node as itself, and a missing, loading or
 * broken source as one letter, or an agent's robot.
 * While saving, the box holds the spinner instead. The box is the same size in
 * every case, so a photo that fails to load never moves the tag. Decorative:
 * the tag's words already name who it is.
 *
 * The image stays mounted through a save, so the tag goes back to its photo or
 * its letter without fetching again.
 */
const TagAvatar = ({ type, avatar, label, isLoading }) => {
    const isNode = Boolean(avatar) && typeof avatar !== 'string';

    return (
        <Avatar
            className={`plus-tag__avatar${isLoading ? ' plus-tag__avatar--saving' : ''}`}
            aria-hidden="true"
        >
            {avatar && !isNode && <AvatarImage className="plus-tag__avatar-img" src={avatar} alt="" />}
            {isLoading && <AvatarSpinner />}
            {!isLoading && (isNode
                ? avatar
                : (
                    <AvatarFallback className={type === 'agent' ? undefined : 'plus-tag__initials'}>
                        {type === 'agent' ? <Icon name={AVATAR_TYPE_LOOKS.agent.icon} /> : initialOf(label)}
                    </AvatarFallback>
                ))}
        </Avatar>
    );
};

/* A component of its own, because a read-only tag has no agent layer. The rest is what a Tooltip adds. */
const TagAgent = ({ state, actions, children, ...props }) => useAgentLayer({ name: 'tag', state, actions }, children, props);

/** A small outlined label that names a category, person, agent or team. It can also act as a link, a toggle or a removable tag, depending on its props. */
export const Tag = ({
    text,
    children,
    color,
    colorFrom,
    type = 'plain',
    avatar,
    trailingMetric,
    elemBefore,
    swatchBefore,
    maxWidth = 180,
    href,
    linkComponent,
    isSelected,
    isRemovable = false,
    disabled: disabledProp = false,
    isLoading = false,
    isElevated = false,
    material,
    materialColor = 'brand',
    onClick,
    onAfterRemoveAction,
    removeButtonLabel,
    className = '',
    id,
    style: styleProp,
    ...rest
}) => {
    const { disabled: fieldDisabled = false } = useTagContext() || {};
    const disabled = Boolean(disabledProp || fieldDisabled);
    const label = children ?? text;
    const labelRef = useRef(null);
    // Only a clipped label gets a tooltip: with a 180 cap on every tag, a
    // tooltip on every tag would repeat what most of them already show.
    const truncated = useIsTruncated(labelRef, [label, maxWidth]);

    const resolved = resolveTagKind({ href, isSelected, isRemovable });
    const hasAvatar = AVATAR_TAG_TYPES.includes(type);
    const look = hasAvatar ? avatarLookOf(type, colorFrom || (typeof label === 'string' ? label : undefined)) : undefined;
    // With no color set, an avatar takes its type's or its person's and a plain tag is gray.
    const resolvedColor = TAG_COLORS.includes(color) ? color : look?.color ?? 'gray';
    if (!hasAvatar && avatar) {
        warn('`avatar` is only shown on type="person", "agent" or "team"; a plain tag has no avatar.');
    }
    if (hasAvatar && elemBefore) {
        warn(`\`elemBefore\` is ignored on type="${type}"; an avatar type leads with its avatar.`);
    }
    const swatchToken = swatchTokenOf(swatchBefore);
    if (swatchBefore && swatchBefore !== true && !swatchToken) {
        warn('`swatchBefore` takes `true` or a background color token such as "background-accent-blue-bolder", not a raw color; the swatch uses the tag\'s own color.');
    }
    if (hasAvatar && swatchBefore) {
        warn(`\`swatchBefore\` is ignored on type="${type}"; an avatar type leads with its avatar.`);
    }
    // The letter comes from the words, so a label that is not text leaves the
    // avatar blank. An agent has its robot.
    if (hasAvatar && type !== 'agent' && !avatar && typeof label !== 'string') {
        warn(`the label is not text, so a type="${type}" tag has no letter to fall back on. Pass \`avatar\`.`);
    }

    const isSelectable = resolved === 'selectable';
    const isLink = resolved === 'link';

    // A trailing metric is a filter's result count, so it belongs to selectable only. On
    // a removable tag it would crowd the ×; elsewhere it would read as a Count tag
    // sitting beside a tag rather than part of it.
    if (trailingMetric !== undefined && trailingMetric !== null && !isSelectable) {
        warn(`\`trailingMetric\` is only shown on a selectable tag; it is ignored on "${resolved}".`);
    }
    const showCount = isSelectable && trailingMetric !== undefined && trailingMetric !== null;

    // Elevated is for a tag sitting on a picture, which is only ever read or
    // followed: a value is edited off the image, where the outline reads.
    const canElevate = resolved === 'read-only' || isLink;
    if (isElevated && !canElevate) {
        warn(`\`isElevated\` is only for a read-only tag or a link; it is ignored on "${resolved}".`);
    }

    // Colored material is for a read-only tag over media or a material surface.
    let effectiveMaterial = null;
    if (material !== undefined) {
        if (!TAG_MATERIALS.includes(material)) {
            warn(`material="${material}" is not one of ${TAG_MATERIALS.join(', ')}; it is ignored.`);
        } else if (resolved !== 'read-only' || disabled) {
            warn(`\`material\` is only for a read-only tag; it is ignored on "${disabled ? 'disabled' : resolved}".`);
        } else if (!TAG_MATERIAL_COLORS.includes(materialColor)) {
            warn(`materialColor="${materialColor}" is not one of ${TAG_MATERIAL_COLORS.join(', ')}; it is ignored.`);
        } else if (isElevated) {
            warn('`material` and `isElevated` are two grounds for a tag on a picture; `isElevated` wins.');
        } else {
            effectiveMaterial = material;
        }
    }

    // The × renders for removable, and for a link with `isRemovable`. Never in a
    // disabled field: a value you cannot change has nothing to remove.
    const hasRemove = isRemovable && !disabled;

    // A × named only "Remove" is one of a row of identical controls.
    if (hasRemove && !removeButtonLabel && typeof label !== 'string') {
        warn('the label is not text, so the × is named only "Remove". Pass `removeButtonLabel` to say what it removes.');
    }

    // A disabled tag drops its behavior class, so no hover, press or underline
    // rule written for the behavior can reach it.
    const classes = [
        'plus-tag',
        `plus-tag--${resolvedColor}`,
        hasAvatar ? `plus-tag--avatar plus-tag--${look.shape}` : '',
        disabled ? 'plus-tag--disabled' : `plus-tag--${resolved}`,
        isSelectable && isSelected ? 'plus-tag--selected' : '',
        isLoading ? 'plus-tag--loading' : '',
        isElevated && canElevate ? 'plus-tag--elevated' : '',
        effectiveMaterial ? `plus-tag--material-${effectiveMaterial} plus-tag--material-${materialColor}` : '',
        className,
    ].filter(Boolean).join(' ');

    // The cap is a custom property so the stylesheet can still clamp it to a
    // narrow container: `min(cap, 100%)`.
    const style = maxWidth
        ? { '--plus-tag-max': typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth, ...styleProp }
        : styleProp;

    // Saving swaps the avatar, the icon, or a swatch with no icon beside it, for a
    // spinner in the same box, so a tag that leads with something keeps its width.
    // The overflow `+n` is a count of hidden tags, not a category, so it carries
    // no swatch.
    const spinner = <span className="plus-tag__spinner" aria-hidden="true" />;
    let lead = null;
    if (hasAvatar) {
        lead = <TagAvatar type={type} avatar={avatar} label={label} isLoading={isLoading} />;
    } else if (isLoading && !elemBefore) {
        lead = spinner;
    } else if (swatchBefore || elemBefore) {
        lead = (
            <>
                {swatchBefore && (
                    <span
                        className={['plus-tag__swatch', swatchToken ? 'plus-tag__swatch--custom' : ''].filter(Boolean).join(' ')}
                        style={swatchToken ? { '--plus-tag-swatch': `var(${swatchToken})` } : undefined}
                        // Decorative: the swatch repeats what the words already say.
                        aria-hidden="true"
                    />
                )}
                {elemBefore && <span className="plus-tag__elem-before">{isLoading ? spinner : elemBefore}</span>}
            </>
        );
    }

    /*
     * The tooltip goes on whatever takes focus. A tag that is already a control
     * carries it on the control, so a clipped label adds no second tab stop. On
     * a span tag the clipped label becomes a toggletip in place, a button named
     * by its own text, and only while clipped.
     * The Tooltip is always mounted and switched on by truncation, so nothing a
     * person is focused on remounts when the page resizes.
     */
    const tooltipText = typeof label === 'string' ? label : '';
    const isControl = isSelectable || (isLink && !disabled);
    const toggletip = useInPlaceToggletip(Boolean(!isControl && !disabled && truncated && tooltipText));
    const withTooltip = (element) => (
        <Tooltip text={tooltipText || ' '} trigger={truncated && tooltipText ? ['hover', 'focus'] : []} {...(isControl ? null : toggletip)}>
            {element}
        </Tooltip>
    );

    const labelSpan = (
        <span
            ref={labelRef}
            className="plus-tag__label"
        >
            {label}
        </span>
    );
    // The span around a removable tag, or a disabled link, has no name of its own, so its words name it to an agent.
    const isNamedByLabel = !isControl && (isRemovable || isLink);
    const labelNode = isControl ? labelSpan : withTooltip(isNamedByLabel ? <AgentLabel render={labelSpan} /> : labelSpan);

    /*
     * One live region per tag, always mounted and outside the control, so
     * "Saving" is announced once when it appears and never becomes part of
     * the control's name.
     */
    const status = (
        <span className="plus-tag__status" role="status">{isLoading ? 'Saving' : ''}</span>
    );

    const triggerRemove = (e) => {
        if (isLoading) return;
        onAfterRemoveAction?.(typeof label === 'string' ? label : undefined, e);
    };

    const removeButton = hasRemove ? (
        <button
            type="button"
            className="plus-tag__remove"
            aria-label={removeButtonLabel || (typeof label === 'string' ? `Remove ${label}` : 'Remove')}
            // While the value saves, the × stays where it is (the tag keeps its
            // shape) but does nothing, so a second action cannot queue behind
            // the first. `aria-disabled` keeps it focusable, where `disabled`
            // would throw focus to the page.
            aria-disabled={isLoading ? 'true' : undefined}
            onClick={(e) => {
                e.stopPropagation();
                triggerRemove(e);
            }}
        >
            <Icon name="xmark" />
        </button>
    ) : null;

    const shared = { id, className: classes, style, ...rest };

    const agentState = {
        text: typeof label === 'string' ? label : null,
        selected: isSelectable ? Boolean(isSelected) : null,
        href: href ?? null,
        loading: isLoading,
        disabled,
    };

    /*
     * A selectable tag is a toggle, so it publishes `aria-pressed`, unless the
     * caller passes `aria-expanded`: then it is a button that opens something
     * (TagGroup's `+n`), and "not pressed" would be the wrong thing to say.
     */
    const pressed = isSelectable && rest['aria-expanded'] === undefined ? isSelected : undefined;

    if (isSelectable) {
        const isMenuTrigger = rest['aria-expanded'] !== undefined || rest['aria-haspopup'] !== undefined;
        const buttonEl = (
            <button
                type="button"
                {...shared}
                disabled={disabled || undefined}
                aria-disabled={isLoading ? 'true' : undefined}
                // `aria-pressed` makes a selectable tag a toggle rather
                // than a button that looks different afterwards.
                aria-pressed={pressed}
                onClick={(e) => {
                    if (isLoading) return;
                    onClick?.(e);
                }}
            >
                {lead}
                {labelNode}
                {showCount && <CountTag value={trailingMetric} />}
            </button>
        );
        return (
            <>
                {withTooltip(
                    isMenuTrigger
                        ? buttonEl
                        : <TagAgent state={agentState}>{buttonEl}</TagAgent>,
                )}
                {status}
            </>
        );
    }

    if (isLink && !disabled) {
        const Link = linkComponent || 'a';
        const linkProps = {
            href,
            'aria-disabled': isLoading ? 'true' : undefined,
            onClick: (e) => {
                if (isLoading) {
                    e.preventDefault();
                    return;
                }
                onClick?.(e);
            },
        };
        if (hasRemove) {
            // Two targets, never one inside the other: the text is the link and
            // the × is its sibling, so removing a tag can never follow it. Tab
            // order is the DOM order, link then ×.
            return (
                <>
                    <span {...shared} className={`${classes} plus-tag--split`}>
                        {withTooltip(
                            // One entry for an agent: ui-sdk answers `press` with a click on the link.
                            <TagAgent state={agentState} actions={{ press: () => {}, remove: () => triggerRemove() }}>
                                <Link className="plus-tag__link" {...linkProps}>
                                    {lead}
                                    {labelNode}
                                </Link>
                            </TagAgent>,
                        )}
                        {removeButton}
                    </span>
                    {status}
                </>
            );
        }
        return (
            <>
                {withTooltip(
                    <TagAgent state={agentState}>
                        <Link {...shared} {...linkProps}>
                            {lead}
                            {labelNode}
                        </Link>
                    </TagAgent>,
                )}
                {status}
            </>
        );
    }

    const plainSpan = (
        <span {...shared} aria-disabled={disabled ? 'true' : undefined}>
            {lead}
            {labelNode}
            {removeButton}
            {/*
              * A span has no disabled state a screen reader reliably
              * announces (ARIA 1.2 does not support aria-disabled on a
              * generic element), so a disabled tag that is not a button
              * says it in words: its text is read as "Science, disabled".
              * `aria-disabled` is set as well, as Tabs sets it on a
              * disabled tab, so the tag reads as inactive to tools: its
              * words are text.disabled, which an inactive component may be.
              */}
            {disabled && <span className="visually-hidden">, disabled</span>}
        </span>
    );

    return (
        <>
            {isRemovable || isLink ? (
                <TagAgent
                    state={agentState}
                    actions={{ remove: () => triggerRemove() }}
                >
                    {plainSpan}
                </TagAgent>
            ) : plainSpan}
            {status}
        </>
    );
};

Tag.propTypes = {
    /** The label (alternative to children). */
    text: PropTypes.string,
    /** The label (takes precedence over `text`). */
    children: PropTypes.node,
    /** A category color: an accent family, on the border (and on the swatch when `swatchBefore` is on). Never a status. A plain tag is gray by default. On an avatar type the border is neutral and the color fills the avatar; left out, a person's comes from who they are, an agent's is purple and a team's is teal. */
    color: PropTypes.oneOf(TAG_COLORS),
    /** Person tags only: who the color is worked out from, when the label is not enough: a stable id, else their full name. Give the same one to their `Avatar`. Defaults to the label. */
    colorFrom: PropTypes.string,
    /** What the tag names. `plain` leads with nothing unless `swatchBefore` or `elemBefore` is set; `person` (round, in a color of their own), `agent` (square and purple, with a robot) and `team` (square and teal) lead with a 16 avatar. */
    type: PropTypes.oneOf(TAG_TYPES),
    /** The avatar of a person, agent or team tag: an image source, or a node. Missing or broken, it falls back to one letter, or to an agent's robot. Decorative. */
    avatar: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** Selectable tags only: a neutral Count tag after the label, such as a filter's result count. Ignored with a warning elsewhere. */
    trailingMetric: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** The leading icon slot, empty by default: an icon in front of the text, only when it means something, such as a skill area, a date or AI. Drawn at 12 in the tag's own color, whatever size it is given. Plain tags only: an avatar type leads with its avatar. Sits after `swatchBefore` when both are set. */
    elemBefore: PropTypes.node,
    /** A 10 color square in front of the text, off by default, for a tag that uses color for wayfinding such as a chart legend entry. `true` draws it in the tag's own color; a background color token (`background-accent-blue-bolder`, or `--ds-background-accent-blue-bolder`) draws a custom one. Never a raw CSS color. Plain tags only. */
    swatchBefore: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
    /** Caps the whole tag (default 180). A clipped label ellipsizes and shows its full text as a tooltip. */
    maxWidth: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Makes the tag a link to this address. */
    href: PropTypes.string,
    /** Router link to render instead of `<a>` for a link tag. */
    linkComponent: PropTypes.elementType,
    /** Makes the tag a toggle, true or false: it publishes `aria-pressed` and fires `onClick`. Leave it out for a tag that is not selectable. */
    isSelected: PropTypes.bool,
    /** Adds a Remove button, with the 2px focus ring on the button itself. Not shown while the tag is disabled. */
    isRemovable: PropTypes.bool,
    /** Disables this tag. A field disables all of its tags through `TagContext`. */
    disabled: PropTypes.bool,
    /** Saving: a spinner replaces the avatar, the icon, or a swatch with no icon beside it, and the tag ignores presses until it is done. */
    isLoading: PropTypes.bool,
    /** For a tag on an image or video: a solid surface fill, no border and the Elevation 2 shadow, with the hue kept on the swatch, when there is one, or the avatar's own fill. Disabled keeps the ground and shadow and turns the content Secondary (Text). Focus on the tag or a link's × has a surface gap inside the ring. Read-only and link tags only; ignored with a warning on removable and selectable ones. */
    isElevated: PropTypes.bool,
    /** Colored material for a read-only tag over media or a material surface: a bold or subtle fill with the material edge. */
    material: PropTypes.oneOf(TAG_MATERIALS),
    /** The color of the material: a status, brand or category identity. */
    materialColor: PropTypes.oneOf(TAG_MATERIAL_COLORS),
    /** Fires on a selectable tag and on a link. */
    onClick: PropTypes.func,
    /** Called with the tag's text and the event after the Remove button is pressed. The caller removes the tag. */
    onAfterRemoveAction: PropTypes.func,
    /** Overrides the Remove button's accessible name. Defaults to `Remove <label>`. */
    removeButtonLabel: PropTypes.string,
    /** Extra class on the tag element. */
    className: PropTypes.string,
    /** Id set on the tag element. */
    id: PropTypes.string,
    /** Inline style on the tag element, merged over the `maxWidth` cap. */
    style: PropTypes.object,
};

export default Tag;
