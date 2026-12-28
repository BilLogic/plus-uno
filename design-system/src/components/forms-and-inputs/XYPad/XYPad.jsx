import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useDisabled } from '@/lib/disabled';
import { xyPad } from './xyPadBehavior';
import './XYPad.scss';

const Thumb = ({ label }) => usePart(xyPad, 'thumb', {}, { className: 'plus-xy-pad__thumb', 'aria-label': label, render: <div /> });

Thumb.propTypes = {
    label: PropTypes.string.isRequired,
};

const withDefaults = (axis, name) => ({ min: 0, max: 100, step: 1, label: name, ...axis });

/**
 * XYPad: picks two numbers at once by placing one point on a square.
 */
const XYPad = ({
    label,
    x,
    y,
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
    disabled: disabledProp = false,
    className = '',
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const across = withDefaults(x, 'Across');
    const up = withDefaults(y, 'Up');
    const [ownValue, setOwnValue] = useState(() => defaultValue ?? { x: (across.min + across.max) / 2, y: (up.min + up.max) / 2 });
    const controlled = value !== undefined;
    const current = controlled ? value : ownValue;

    const handle = usePrimitive(xyPad, {
        value: current,
        x: across,
        y: up,
        disabled,
        onValueCommit,
        onValueChange: (next, details) => {
            onValueChange?.(next, details);
            if (!details.canceled && !controlled) setOwnValue(next);
        },
    });

    const pad = usePart(handle, 'root', {}, {
        ref: groupRef,
        className: 'plus-xy-pad__surface',
        'data-disabled': disabled ? '' : undefined,
        render: <div />,
        children: <Thumb label={label} />,
    });

    return (
        <div className={['plus-xy-pad', className].filter(Boolean).join(' ')} {...props}>
            {pad}
            {/* The thumb says the same to a screen reader. */}
            <div className="plus-xy-pad__values" aria-hidden="true">
                <span>{`${across.label}: ${current.x}`}</span>
                <span>{`${up.label}: ${current.y}`}</span>
            </div>
        </div>
    );
};

const axisShape = PropTypes.shape({
    /** Name of the axis, shown under the pad and read out. */
    label: PropTypes.string,
    /** Smallest number. Defaults to 0. */
    min: PropTypes.number,
    /** Largest number. Defaults to 100. */
    max: PropTypes.number,
    /** How far an arrow key moves. Defaults to 1. */
    step: PropTypes.number,
});

const pointShape = PropTypes.shape({ x: PropTypes.number.isRequired, y: PropTypes.number.isRequired });

XYPad.propTypes = {
    /** Accessible name of the thumb. */
    label: PropTypes.string.isRequired,
    /** The axis from left to right. */
    x: axisShape,
    /** The axis from bottom to top. */
    y: axisShape,
    /** Controlled `{ x, y }`. */
    value: pointShape,
    /** First value when uncontrolled. Defaults to the middle. */
    defaultValue: pointShape,
    /** Called with `(value, details)` as the thumb moves. */
    onValueChange: PropTypes.func,
    /** Called with `(value, details)` when a drag or key press ends. */
    onValueCommit: PropTypes.func,
    /** The thumb can't be moved. */
    disabled: PropTypes.bool,
    /** Additional class name on the wrapper. */
    className: PropTypes.string,
};

export default XYPad;
