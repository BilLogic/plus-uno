import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { bindScrollPicker } from '@ui-sdk/core';
import { Listbox, ListboxItem } from '@ui-sdk/react/listbox';
import { useDisabled } from '@/lib/disabled';
import './WheelPicker.scss';

/**
 * WheelPicker: one choice from an ordered list, picked by scrolling it to the middle.
 */
const WheelPicker = ({
    label,
    options,
    value,
    defaultValue,
    onValueChange,
    disabled: disabledProp = false,
    className = '',
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const [ownValue, setOwnValue] = useState(defaultValue ?? options[0]?.value);
    const controlled = value !== undefined;
    const current = controlled ? value : ownValue;
    const listRef = useRef(null);

    const choose = (next, details) => {
        if (disabled || next === current || next === null || next === undefined) return;
        onValueChange?.(next, details);
        if (!details?.canceled && !controlled) setOwnValue(next);
    };
    // The picker is bound once; it calls whatever this render would.
    const latest = useRef(choose);
    latest.current = (index, details) => choose(options[index]?.value, { ...details, reason: 'scroll' });
    const chooseNow = useRef(choose);
    chooseNow.current = choose;

    useLayoutEffect(
        () => bindScrollPicker(listRef.current, { onSelect: (index, details) => latest.current(index, details) }),
        [],
    );

    return (
        <div
            ref={groupRef}
            className={['plus-wheel-picker', className].filter(Boolean).join(' ')}
            data-disabled={disabled ? '' : undefined}
            {...props}
        >
            <Listbox
                ref={listRef}
                className="plus-wheel-picker__list"
                aria-label={label}
                keepInView={false}
                activation="automatic"
                disabled={disabled}
                value={current ?? null}
                onValueChange={(next, details) => chooseNow.current(next, details)}
            >
                {options.map((option) => (
                    <ListboxItem key={option.value} value={option.value} className="plus-wheel-picker__item">
                        {option.label}
                    </ListboxItem>
                ))}
            </Listbox>
        </div>
    );
};

WheelPicker.propTypes = {
    /** Accessible name of the list. */
    label: PropTypes.string.isRequired,
    /** The choices, in order. */
    options: PropTypes.arrayOf(PropTypes.shape({
        /** Unique string value. */
        value: PropTypes.string.isRequired,
        /** Text shown. */
        label: PropTypes.string.isRequired,
    })).isRequired,
    /** Controlled chosen value. */
    value: PropTypes.string,
    /** First chosen value when uncontrolled. Defaults to the first option. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` when another option is chosen. */
    onValueChange: PropTypes.func,
    /** Nothing can be chosen. */
    disabled: PropTypes.bool,
    /** Additional class name on the wrapper. */
    className: PropTypes.string,
};

export default WheelPicker;
