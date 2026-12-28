import React from 'react';
import PropTypes from 'prop-types';
import Preferences, { usePreference } from '../../utilities/Preferences/Preferences';
import SegmentedControl from '../SegmentedControl';
import { colorMode } from './colorMode';

export { colorMode };

const OPTIONS = [
    { value: 'light', label: 'Light', icon: 'sun' },
    { value: 'dark', label: 'Dark', icon: 'moon' },
    { value: 'auto', label: 'System', icon: 'desktop' },
];

const PREFERENCES = [colorMode];

/**
 * ThemeControl: lets a person choose light, dark or their device's color mode.
 */
const ThemeControl = ({ label = 'Color mode', isIconOnly = false, onValueChange, ...props }) => {
    const { value } = usePreference(colorMode);
    return (
        <Preferences preferences={PREFERENCES}>
            <SegmentedControl
                label={label}
                options={isIconOnly ? OPTIONS.map((option) => ({ ...option, isIconOnly })) : OPTIONS}
                value={value}
                onValueChange={(next, details) => {
                    onValueChange?.(next, details);
                    if (!details?.canceled) colorMode.set(next);
                }}
                {...props}
            />
        </Preferences>
    );
};

ThemeControl.propTypes = {
    /** The group's accessible name. */
    label: PropTypes.string,
    /** Shows the icons alone, with each name in a tooltip. */
    isIconOnly: PropTypes.bool,
    /** Called with `(value, details)` when a person picks `light`, `dark` or `auto`. */
    onValueChange: PropTypes.func,
    /** `default` draws a 32 control. `compact` draws 24. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Prevents changing the color mode here. */
    disabled: PropTypes.bool,
    /** Extra class on the group. */
    className: PropTypes.string,
};

export default ThemeControl;
