import React from 'react';
import PropTypes from 'prop-types';

import { Checkbox } from '@/components';

/**
 * One step of a session's setup checklist: a bordered row with a checkbox
 * and the step in words, and an optional second line under it. One click
 * anywhere on the row checks it; another unchecks it.
 */
const ChecklistRow = ({ id, text, sub, isChecked = false, onChange }) => (
    <Checkbox
        id={id}
        appearance="card"
        label={text}
        description={sub || undefined}
        isChecked={isChecked}
        onChange={(event) => onChange?.(event.target.checked)}
    />
);

ChecklistRow.propTypes = {
    /** The row's id, unique on the page. */
    id: PropTypes.string,
    /** The step, in words: the checkbox's name. */
    text: PropTypes.string.isRequired,
    /** Optional: a second line that says more about the step. */
    sub: PropTypes.string,
    /** Whether the step is done. */
    isChecked: PropTypes.bool,
    /** Called with the new checked value when the tutor checks or unchecks the step. */
    onChange: PropTypes.func,
};

export default ChecklistRow;
