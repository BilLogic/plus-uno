import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { ToggleGroup as SdkToggleGroup } from '@ui-sdk/react/toggle';
import './ToggleGroup.scss';

const NOTHING_PRESSED = [];

/**
 * Toggle group: a row of `Toggle` buttons that share one value. At most one is
 * pressed, or several with `multiple`.
 *
 * Built on ui-sdk's ToggleGroup: a named `group` with one tab stop. Arrow keys
 * move between the buttons without pressing them, and wrap at the ends.
 */
const ToggleGroup = ({
    label,
    value,
    defaultValue,
    onValueChange,
    multiple = false,
    disabled = false,
    className,
    testId,
    children,
    ...props
}) => (
    <SdkToggleGroup
        // `null` is nothing pressed, as in every field.
        value={value === null ? NOTHING_PRESSED : value}
        defaultValue={defaultValue ?? undefined}
        onValueChange={onValueChange}
        multiple={multiple}
        disabled={disabled}
        aria-label={label}
        className={clsx('plus-toggle-group', className)}
        data-testid={testId}
        {...props}
    >
        {children}
    </SdkToggleGroup>
);

ToggleGroup.propTypes = {
    /** The group's accessible name, such as "Text format". Required: the row has no visible title of its own. */
    label: PropTypes.string.isRequired,
    /** The `Toggle` buttons, each with its own `value`. */
    children: PropTypes.node,
    /** The pressed toggles' values, when the page holds the state. Always a list, with one entry at most unless `multiple` is set. */
    value: PropTypes.arrayOf(PropTypes.string),
    /** The toggles pressed at first, when the group holds its own state. */
    defaultValue: PropTypes.arrayOf(PropTypes.string),
    /** Called with `(value, details)`: the list of pressed values after the press. */
    onValueChange: PropTypes.func,
    /** Lets several toggles stay pressed at once. */
    multiple: PropTypes.bool,
    /** Stops every press. The toggles stay in the tab order, so a person can still read them. */
    disabled: PropTypes.bool,
    /** Extra class names added to the group. */
    className: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default ToggleGroup;
