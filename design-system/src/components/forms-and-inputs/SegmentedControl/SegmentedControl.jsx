import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import {
    SegmentedControl as SdkSegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import { useMotionReduced } from '@/lib/motionPreference';
import { devWarn } from '@/lib/devWarn';
import { resolveLegacyProps } from '@/lib/legacyProps';
import Icon from '../../images-and-icons/Icon';
import Tooltip from '../../overlays-and-layering/Tooltip/Tooltip';
import './SegmentedControl.scss';

const warn = devWarn('SegmentedControl');

export const SEGMENTED_CONTROL_SPACINGS = ['default', 'compact'];
const MAX_SEGMENTS = 5;
const MAX_ICON_ONLY_SEGMENTS = 6;

const isOff = (option) => Boolean(option.disabled ?? option.isDisabled);

/**
 * The raised chip under the selected segment. ui-sdk measures the segment and
 * the stylesheet glides the chip there. Under reduced motion it jumps instead
 * and fades in: `data-fade` flips on each new selection, which restarts the fade.
 */
const Indicator = ({ value, ...props }) => {
    const reduced = useMotionReduced();
    const [shown, setShown] = useState(value);
    const [fade, setFade] = useState();
    if (shown !== value) {
        setShown(value);
        if (reduced) setFade(fade === 'on' ? 'off' : 'on');
    }
    if (!reduced && fade) setFade(undefined);
    return <span {...props} data-reduced={reduced || undefined} data-fade={fade} />;
};

Indicator.propTypes = { value: PropTypes.string };

/**
 * Segmented control: switches how the same content is shown (Table / Cards,
 * Day / Week / Month, Form / Code). Exactly one segment is selected and the
 * view changes at once, with no apply step.
 *
 * Built on ui-sdk's SegmentedControl: a `radiogroup` of `radio` segments with
 * one tab stop. An arrow key selects the next segment as it moves there, and
 * wraps at the ends.
 */
const SegmentedControl = (rawProps) => {
    const {
        label,
        options = [],
        value,
        defaultValue,
        onValueChange,
        onChange,
        spacing = 'default',
        shouldFitContainer = false,
        disabled = false,
        className,
        testId,
        ...props
    } = resolveLegacyProps('SegmentedControl', rawProps);

    const iconOnlyCount = options.filter((o) => o.isIconOnly).length;
    const limit = iconOnlyCount === options.length ? MAX_ICON_ONLY_SEGMENTS : MAX_SEGMENTS;
    if (options.length > limit) {
        warn(`${options.length} segments is more than ${limit}; use Tabs or a Select for a longer list.`);
    }
    if (!label) warn('`label` names the group for assistive technology; pass it.');

    const handleValueChange = (next, details) => {
        onValueChange?.(next, details);
        onChange?.(next);
    };

    const renderSegment = (option) => {
        const glyph = option.icon
            ? <span className="plus-segmented-control__icon">{typeof option.icon === 'string' ? <Icon name={option.icon} /> : option.icon}</span>
            : null;
        const iconOnly = Boolean(option.isIconOnly && option.icon);
        const off = disabled || isOff(option);
        const segment = (
            <SegmentedControlItem
                key={option.value}
                value={option.value}
                disabled={off}
                aria-label={iconOnly ? option.label : undefined}
                className={clsx('plus-segmented-control__item', iconOnly && 'plus-segmented-control__item--icon-only')}
            >
                {glyph}
                {!iconOnly && <span className="plus-segmented-control__text">{option.label}</span>}
            </SegmentedControlItem>
        );
        return iconOnly && !off ? <Tooltip key={option.value} text={option.label}>{segment}</Tooltip> : segment;
    };

    return (
        <SdkSegmentedControl
            value={value}
            defaultValue={value === undefined ? defaultValue ?? options.find((o) => !isOff(o))?.value : undefined}
            onValueChange={handleValueChange}
            disabled={disabled}
            aria-label={label}
            className={clsx(
                'plus-segmented-control',
                `plus-segmented-control--spacing-${spacing}`,
                shouldFitContainer && 'plus-segmented-control--fit-container',
                className,
            )}
            data-testid={testId}
            {...props}
        >
            <SegmentedControlIndicator
                className="plus-segmented-control__indicator"
                aria-hidden="true"
                render={(indicatorProps, state) => <Indicator {...indicatorProps} value={state.value} />}
            />
            {options.map(renderSegment)}
        </SdkSegmentedControl>
    );
};

SegmentedControl.propTypes = {
    /** The group's accessible name, such as "Format". Required: the control has no visible title of its own. */
    label: PropTypes.string.isRequired,
    /** The segments: two to five, or up to six when every segment is icon-only (one text segment makes it five). Each is `{ value, label, icon, isIconOnly, disabled }`; an icon-only segment draws just the icon and shows `label` in a Tooltip and as its accessible name. */
    options: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        icon: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
        isIconOnly: PropTypes.bool,
        disabled: PropTypes.bool,
        isDisabled: PropTypes.bool,
    })).isRequired,
    /** The selected segment's value. Pair it with `onValueChange`; when set, `defaultValue` is ignored. Keep it set, or leave it out, for the life of the control. */
    value: PropTypes.string,
    /** Starting value of an uncontrolled control. Defaults to the first enabled segment. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` when a different segment is picked. */
    onValueChange: PropTypes.func,
    /** Deprecated. Called with the chosen segment's value; use `onValueChange`. */
    onChange: PropTypes.func,
    /** `default` draws a 32 control. `compact` draws 24. */
    spacing: PropTypes.oneOf(SEGMENTED_CONTROL_SPACINGS),
    /** Segments share the width of the container equally, for a narrow slot. */
    shouldFitContainer: PropTypes.bool,
    /** Prevents interaction with every segment. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Extra class on the group. */
    className: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default SegmentedControl;
