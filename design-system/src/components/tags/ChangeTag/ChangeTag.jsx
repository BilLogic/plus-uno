import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { devWarn } from '../../../lib/devWarn';

import VisuallyHidden from '@/components/utilities/VisuallyHidden';
import Icon from '../../images-and-icons/Icon';
import './ChangeTag.scss';

/**
 * `ChangeTag` — change over time, such as "▲ 3 vs last week".
 *
 * THE CARET IS THE DIRECTION. `value` is a signed number: above zero draws a
 * caret up, below zero a caret down, and the amount has no plus or minus. Zero
 * is a dash in the box. `null` means there is nothing to compare: it says "No
 * data" with no box, so it can't be read as no change.
 *
 * THE TONE IS A SEPARATE CALL. `goodDirection` says which way is good: `up`
 * for sessions held, `down` for no-shows, `none` for a change with no value
 * judgment (hours tutored). Success and danger come from that, never from the
 * caret, so "up is bad" needs no hand-flipped color.
 *
 * COLOR NEVER CARRIES IT ALONE. The caret's shape says the direction, and a
 * screen reader hears it in words ("Up 3 vs last week"); the visible tag is
 * `aria-hidden` so nothing is read twice. An icon in the caret's place may not
 * say up or down, so `iconBefore` brings the plus or minus back.
 *
 * A CHANGE TAG IS NEVER A BUTTON. It is a `span` with no role, no click
 * handler and no tab stop.
 */

export const CHANGE_TAG_FORMATS = ['number', 'percent', 'points'];
export const CHANGE_TAG_GOOD_DIRECTIONS = ['up', 'down', 'none'];

/** The mark each direction draws. */
export const CHANGE_TAG_ICONS = {
    up: 'caret-up',
    down: 'caret-down',
    flat: 'minus',
};

/** The sign beside a replaced caret. A true minus, not a hyphen, so "−12%" lines up with "+12%". */
const SIGNS = { up: '+', down: '−' };
const NO_DATA = 'No data';

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

const warn = devWarn('ChangeTag');

/**
 * What the tag shows and says for a value. `direction` is `up`, `down`,
 * `flat`, or `null` when there is no number to compare. No change has no
 * `text`: its dash is an icon.
 */
export const describeChange = (value, format = 'number') => {
    const n = value === null || value === undefined || value === '' ? NaN : Number(value);
    if (!Number.isFinite(n)) {
        return { direction: null, text: NO_DATA, spoken: 'No change data' };
    }
    const amount = numberFormat.format(Math.abs(n));
    const direction = n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
    if (direction === 'flat') {
        return { direction, text: '', spoken: 'No change' };
    }
    const unit = format === 'percent' ? '%' : format === 'points' ? (Math.abs(n) === 1 ? ' point' : ' points') : '';
    return {
        direction,
        text: format === 'percent' ? `${amount}%` : format === 'points' ? `${amount} pts` : amount,
        spoken: `${direction === 'up' ? 'Up' : 'Down'} ${amount}${unit}`,
    };
};

/** The tone a direction takes, given which way is good. */
export const changeTone = (direction, goodDirection = 'none') => {
    if (goodDirection === 'none' || direction === null || direction === 'flat') return 'neutral';
    return direction === goodDirection ? 'success' : 'danger';
};

/** A small label for change over time, such as "▲ 3 vs last week". The caret says up or down, `goodDirection` sets the tone, and the change is spoken in words. It is never a button. */
export const ChangeTag = ({
    value,
    format = 'number',
    goodDirection = 'none',
    comparison,
    iconBefore,
    className = '',
    id,
    onClick,
    role,
    tabIndex,
    ...rest
}) => {
    for (const [name, given] of [['onClick', onClick], ['role', role], ['tabIndex', tabIndex]]) {
        if (given !== undefined) {
            warn(`\`${name}\` is ignored: a Change tag is never a button.`);
        }
    }

    let effectiveFormat = format;
    if (!CHANGE_TAG_FORMATS.includes(format)) {
        warn(`format="${format}" is not one of ${CHANGE_TAG_FORMATS.join(', ')}; it falls back to number.`);
        effectiveFormat = 'number';
    }

    let effectiveGood = goodDirection;
    if (!CHANGE_TAG_GOOD_DIRECTIONS.includes(goodDirection)) {
        warn(`goodDirection="${goodDirection}" is not one of ${CHANGE_TAG_GOOD_DIRECTIONS.join(', ')}; it falls back to none.`);
        effectiveGood = 'none';
    }

    const { direction, text, spoken } = describeChange(value, effectiveFormat);
    const tone = changeTone(direction, effectiveGood);
    const moved = direction === 'up' || direction === 'down';
    const shown = moved && iconBefore ? `${SIGNS[direction]}${text}` : text;

    /*
     * A new value fades in. The value, or its dash, is keyed on how many times
     * it has changed (a 3 that turns from up to down has the same text), so a
     * re-render with the same value keeps its element, and the first render
     * does not animate at all: only a change does. The tag's color change is a
     * plain transition on the element that stays.
     */
    const change = `${direction} ${shown}`;
    const lastChange = useRef(change);
    const changes = useRef(0);
    if (lastChange.current !== change) {
        lastChange.current = change;
        changes.current += 1;
    }
    const entering = changes.current > 0 && 'plus-change-tag__entering';

    const classes = [
        'plus-change-tag',
        `plus-change-tag--${tone}`,
        className,
    ].filter(Boolean).join(' ');

    return (
        <span id={id} className={classes} {...rest}>
            <span className={direction ? 'plus-change-tag__tag' : 'plus-change-tag__no-data'} aria-hidden="true">
                {moved && (
                    <span className="plus-change-tag__visual">
                        <Icon name={iconBefore || CHANGE_TAG_ICONS[direction]} />
                    </span>
                )}
                {direction === 'flat' ? (
                    <span key={changes.current} className={['plus-change-tag__visual', entering].filter(Boolean).join(' ')}>
                        <Icon name={CHANGE_TAG_ICONS.flat} />
                    </span>
                ) : (
                    <span key={changes.current} className={[direction && 'plus-change-tag__value', entering].filter(Boolean).join(' ') || undefined}>{shown}</span>
                )}
            </span>
            {comparison !== undefined && comparison !== null && comparison !== '' && (
                <span className="plus-change-tag__comparison" aria-hidden="true">{comparison}</span>
            )}
            <VisuallyHidden>
                {spoken}
                {comparison !== undefined && comparison !== null && comparison !== '' && <> {comparison}</>}
            </VisuallyHidden>
        </span>
    );
};

ChangeTag.propTypes = {
    /** The signed change. Above zero is up, below is down, zero is a dash; `null` shows "No data" with no box and reads "No change data". */
    value: PropTypes.number,
    /** `number` (3), `percent` (12%) or `points` (3 pts). The caret says the direction, so there is no plus or minus. */
    format: PropTypes.oneOf(CHANGE_TAG_FORMATS),
    /** Which way is good: `up` or `down` turn the tag success or danger; `none` keeps it neutral for a change with no value judgment. */
    goodDirection: PropTypes.oneOf(CHANGE_TAG_GOOD_DIRECTIONS),
    /** What the change is measured against, such as "vs last week", in subtle text after the tag. */
    comparison: PropTypes.node,
    /** Replaces the caret: a Font Awesome Free name (`arrow-trend-up`). The value then shows its plus or minus, so the direction never rests on color alone. No change keeps its dash. */
    iconBefore: PropTypes.string,
    /** Extra class names added to the tag element beside the component's own. */
    className: PropTypes.string,
    /** The `id` attribute of the tag element. */
    id: PropTypes.string,
};

export default ChangeTag;
