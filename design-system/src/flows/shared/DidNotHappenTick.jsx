import React from 'react';
import PropTypes from 'prop-types';

import { Checkbox } from '@/components';

/** The tick's id, so focus can stay on it as the form under it changes. */
export const DID_NOT_HAPPEN_ID = 'session-did-not-happen';

/** The tick that turns a session's reflection into a report: the session did not happen. */
const DidNotHappenTick = ({ checked, onChange }) => (
    <Checkbox id={DID_NOT_HAPPEN_ID} label="Session did not happen" checked={checked} onCheckedChange={onChange} />
);

DidNotHappenTick.propTypes = {
    checked: PropTypes.bool.isRequired,
    onChange: PropTypes.func.isRequired,
};

export default DidNotHappenTick;
