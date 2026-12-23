import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { CollapsibleTrigger } from '@ui-sdk/react/collapsible';
import { mergeProps } from '@ui-sdk/react/primitive';

/**
 * A Collapsible trigger that shows and hides rows of a list already on the
 * page, not a `CollapsiblePanel`. ui-sdk clears `aria-controls` on a trigger
 * that mounts open with no panel, so the id of the list is written back.
 */
export const ControlsTrigger = ({ controls, ref, ...props }) => {
    const element = useRef(null);
    useEffect(() => {
        element.current?.setAttribute('aria-controls', controls);
    });
    return <CollapsibleTrigger {...mergeProps({ ref: element }, { ref })} {...props} />;
};

ControlsTrigger.propTypes = {
    /** The id of the list whose rows the trigger shows and hides. */
    controls: PropTypes.string.isRequired,
};
