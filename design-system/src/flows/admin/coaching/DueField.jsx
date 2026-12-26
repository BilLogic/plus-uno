import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { DatePicker } from '@/components';

import { column } from '../sessions/panelPieces.jsx';

/** A due date under its label, with what is wrong with it. */
const DueField = ({ value, today, isInvalid, onValueChange }) => {
    const id = useId();
    return (
        <div style={column()}>
            <label htmlFor={id} className="body-sm">Due</label>
            <DatePicker id={id} value={value} today={today} aria-describedby={isInvalid ? `${id}-error` : undefined} onValueChange={onValueChange} />
            {isInvalid && <span id={`${id}-error`} role="alert" className="body-sm" style={{ color: 'var(--ds-text-danger)' }}>Choose today or a later day</span>}
        </div>
    );
};

DueField.propTypes = { value: PropTypes.string, today: PropTypes.string.isRequired, isInvalid: PropTypes.bool, onValueChange: PropTypes.func.isRequired };

export default DueField;
