import React from 'react';
import PropTypes from 'prop-types';
import { Preferences as SdkPreferences, usePreference } from '@ui-sdk/react/preferences';
import { createSavedPreference } from './savedPreference';

export { createSavedPreference, usePreference };

/**
 * Preferences: shows saved choices on the part of the page inside it, as data
 * attributes. It draws nothing of its own.
 */
const Preferences = ({ preferences, children, ...props }) => (
    <SdkPreferences preferences={preferences} {...props}>{children}</SdkPreferences>
);

Preferences.propTypes = {
    /** The choices to show, each from `createSavedPreference`. Keep the array stable. */
    preferences: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** The part of the page that follows the choices. */
    children: PropTypes.node,
    /** Class name on the wrapper. */
    className: PropTypes.string,
};

export default Preferences;
