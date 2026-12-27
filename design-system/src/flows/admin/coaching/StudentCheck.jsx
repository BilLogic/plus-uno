import React from 'react';
import PropTypes from 'prop-types';

import { CheckboxGroup } from '@/components';

const CHECKED = 'checked';

/**
 * The supervisor's word that a clip shows no student, asked before anyone but
 * its tutor can see it. AI removes student names first and can miss one, and
 * nothing in the app blurs a face, so this check is what catches the rest.
 */
const StudentCheck = ({ isChecked, onCheckedChange, isMissing = false, wayOut }) => (
    <CheckboxGroup
        legend="Check for students"
        options={[{
            value: CHECKED,
            label: 'I watched it all: no student’s face or name is seen or heard',
            description: `AI removes names but can miss one, and faces aren’t blurred. ${wayOut}`,
        }]}
        value={isChecked ? [CHECKED] : []}
        onValueChange={(value) => onCheckedChange(value.includes(CHECKED))}
        error={isMissing ? 'Watch the clip and check this first' : undefined}
    />
);

StudentCheck.propTypes = {
    isChecked: PropTypes.bool.isRequired,
    onCheckedChange: PropTypes.func.isRequired,
    /** Whether they tried to go on without it. */
    isMissing: PropTypes.bool,
    /** What to do when a student does show: "If you see or hear one, …". */
    wayOut: PropTypes.string.isRequired,
};

export default StudentCheck;
