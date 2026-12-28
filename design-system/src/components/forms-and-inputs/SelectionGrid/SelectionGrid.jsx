import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useDisabled } from '@/lib/disabled';
import Icon from '../../images-and-icons/Icon';
import { selectionGrid } from './selectionGridBehavior';
import './SelectionGrid.scss';

const Item = ({ value, children, ...props }) => usePart(selectionGrid, 'item', { value }, { ...props, children, render: <div /> });

Item.propTypes = {
    value: PropTypes.string.isRequired,
    children: PropTypes.node,
};

// Always drawn: its style hides it until a box is being drawn.
const Box = () => usePart(selectionGrid, 'box', {}, { className: 'plus-selection-grid__box', 'aria-hidden': true, render: <div /> });

/**
 * SelectionGrid: tiles to pick several of, one at a time or with a box drawn round them.
 */
const SelectionGrid = ({
    items,
    label,
    value,
    defaultValue = [],
    onValueChange,
    disabled: disabledProp = false,
    className = '',
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const [ownValue, setOwnValue] = useState(defaultValue);
    const controlled = value !== undefined;
    const current = controlled ? value : ownValue;
    const fixed = useMemo(() => items.filter((item) => item.disabled).map((item) => item.value), [items]);

    const labels = useMemo(() => Object.fromEntries(items.map((item) => [item.value, item.label])), [items]);

    const handle = usePrimitive(selectionGrid, {
        value: current,
        fixed,
        labels,
        disabled,
        onValueChange: (next, details) => {
            onValueChange?.(next, details);
            if (!details.canceled && !controlled) setOwnValue(next);
        },
    });

    return usePart(handle, 'root', {}, {
        ...props,
        ref: groupRef,
        role: 'listbox',
        'aria-label': label,
        'aria-multiselectable': 'true',
        'aria-disabled': disabled ? 'true' : undefined,
        className: ['plus-selection-grid', className].filter(Boolean).join(' '),
        render: <div />,
        children: (
            <>
                {items.map((item) => (
                    <Item
                        key={item.value}
                        value={item.value}
                        role="option"
                        aria-disabled={disabled || item.disabled ? 'true' : undefined}
                        className="plus-selection-grid__item"
                    >
                        <span className="plus-selection-grid__check" aria-hidden="true">
                            <Icon name="check" size={12} />
                        </span>
                        <span className="plus-selection-grid__text">
                            <span>{item.label}</span>
                            {item.description && <span className="plus-selection-grid__description">{item.description}</span>}
                        </span>
                    </Item>
                ))}
                <Box />
            </>
        ),
    });
};

SelectionGrid.propTypes = {
    /** The tiles, in reading order. */
    items: PropTypes.arrayOf(PropTypes.shape({
        /** Unique string value of the tile. */
        value: PropTypes.string.isRequired,
        /** Name of the tile. */
        label: PropTypes.string.isRequired,
        /** A short second line. */
        description: PropTypes.string,
        /** The tile can't be picked or unpicked. */
        disabled: PropTypes.bool,
    })).isRequired,
    /** Accessible name of the list. */
    label: PropTypes.string.isRequired,
    /** Controlled selected values. */
    value: PropTypes.arrayOf(PropTypes.string),
    /** First selected values when uncontrolled. */
    defaultValue: PropTypes.arrayOf(PropTypes.string),
    /** Called with `(value, details)` when the selection changes. */
    onValueChange: PropTypes.func,
    /** Nothing can be picked. */
    disabled: PropTypes.bool,
    /** Additional class name on the list. */
    className: PropTypes.string,
};

export default SelectionGrid;
