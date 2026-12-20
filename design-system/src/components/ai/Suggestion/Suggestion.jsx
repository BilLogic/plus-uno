import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { useTagContext } from '../../labels/Tag';
import { useAgentLayer } from '@/lib/agentLayer';
import { resolveLegacyProps } from '@/lib/legacyProps';
import Icon from '../../images-and-icons/Icon';
import './Suggestion.scss';

/**
 * `Suggestion` — a value the system proposes that a person can accept, such as
 * an AI-suggested focus area.
 *
 * A BUTTON, NOT A LABEL. It has the same height, padding and radius as Tag so
 * it sits in the tag row where the value will land, and a dashed border and
 * discovery-purple words so it never reads as a value already chosen.
 *
 * TWO TYPES. `insert` (the default) proposes a value for the field: accepted,
 * the field turns it into a Tag, and `onAccept` hands back `value`. `prompt`
 * proposes words to send or to fill a text box: `onAccept` hands back `text`.
 * The component does not change itself when accepted; the field that owns the
 * value decides what appears next.
 *
 * DISABLED. `disabled` disables one suggestion; a disabled field or TagGroup
 * disables all of them through `TagContext`, the value a Tag reads, so a
 * suggestion can never disagree with the tags beside it. Disabled, it is a native disabled button:
 * out of the tab order, announced as disabled, and never accepted.
 */

export const SUGGESTION_TYPES = ['insert', 'prompt'];

/** The glyph says which kind of proposal it is; the name says what it does. */
const ICONS = {
    insert: 'plus',
    prompt: 'wand-magic-sparkles',
};

/** Suggestion: a tag for a value or question the system proposes, which a person accepts or leaves. */
export const Suggestion = (rawProps) => {
    const {
        label,
        type = 'insert',
        value,
        text,
        onAccept,
        onClick,
        disabled: disabledProp = false,
        className = '',
        id,
        ...rest
    } = resolveLegacyProps('Suggestion', rawProps);
    const buttonRef = useRef(null);
    const { isDisabled: fieldDisabled = false } = useTagContext() || {};
    const isDisabled = Boolean(disabledProp || fieldDisabled);
    const isPrompt = type === 'prompt';
    // Anything but `prompt` is an insert, so an unknown type still renders one.
    const kind = isPrompt ? 'prompt' : 'insert';

    // Pressing an insert adds a value, so its name says "Add". A prompt is not
    // added to anything; it sends or fills its words, so it is named by them.
    const name = kind === 'prompt' ? `${label}, suggested` : `Add ${label}, suggested`;

    const classes = [
        'plus-suggestion',
        `plus-suggestion--${kind}`,
        className,
    ].filter(Boolean).join(' ');

    return useAgentLayer(
        {
            name: 'suggestion',
            state: { type: kind, text: isPrompt ? (text ?? label) : label, disabled: isDisabled },
            actions: { accept: () => buttonRef.current?.click() },
        },
        <button
            {...rest}
            ref={buttonRef}
            data-agent-confirm={isPrompt ? `Uses the suggested prompt ${label}` : `Adds the suggested value ${label}`}
            type="button"
            id={id}
            className={classes}
            // The name and the press are the component's own: they come after
            // the spread, so a stray `aria-label` or `onClick` cannot replace
            // them. A caller's `onClick` still fires, before `onAccept`.
            aria-label={name}
            // After the spread, so a stray `disabled` in `rest` never reaches the button.
            disabled={isDisabled || undefined}
            onClick={(e) => {
                onClick?.(e);
                onAccept?.(isPrompt ? (text ?? label) : (value ?? label), e);
            }}
        >
            <Icon name={ICONS[kind]} className="plus-suggestion__icon" />
            <span className="plus-suggestion__label">{label}</span>
        </button>,
    );
};

/*
 * The marker TagGroup looks for, rather than comparing component identity,
 * so a memoized Suggestion, or a wrapper that copies this marker, is still
 * kept out of `+n` and at the end of the row.
 */
Suggestion.isSuggestion = true;

Suggestion.propTypes = {
    /** The proposed value's words. The accessible name is built from it. */
    label: PropTypes.string.isRequired,
    /** `insert` adds a value to the field; `prompt` sends or fills text. */
    type: PropTypes.oneOf(SUGGESTION_TYPES),
    /** `insert` only: what `onAccept` receives. Defaults to `label`. */
    value: PropTypes.any,
    /** `prompt` only: the text `onAccept` receives. Defaults to `label`. */
    text: PropTypes.string,
    /** Called with the value (insert) or the text (prompt), then the click event. */
    onAccept: PropTypes.func,
    /** Disables this suggestion. A disabled field or TagGroup disables all of its suggestions through `TagContext`. */
    disabled: PropTypes.bool,
    /** @deprecated Use `disabled`. */
    isDisabled: PropTypes.bool,
    /** Fires on press, before `onAccept`. It never replaces `onAccept`. */
    onClick: PropTypes.func,
    className: PropTypes.string,
    id: PropTypes.string,
};

export default Suggestion;
