import React from 'react';
import PropTypes from 'prop-types';
import { FieldSet, FieldLegend } from '@ui-sdk/react/field';
import useFieldId from './useFieldId';
import { LabelMarker, FieldsetDisabledProvider, useFieldsetDisabled } from '@/lib/field';
import { useErrorRole } from '@/lib/errorRole';
import './Fieldset.scss';

/**
 * Fieldset — a legend plus the fields it groups.
 *
 * A thin, token-styled wrap around ui-sdk's FieldSet: `FieldSet` renders the
 * `<fieldset>`, `FieldLegend` (`render={<div />}`) renders a `<div>` wired to
 * `aria-labelledby` on the fieldset. `RadioGroup` and `CheckboxGroup` build on
 * this. With `role="presentation"`, which `RadioGroup` passes, the fieldset
 * draws and disables but is no group of its own: the legend and the error go
 * to the group inside it, so each is read once.
 */
const Fieldset = ({
    id,
    legend,
    labelMarker,
    disabled = false,
    required = false,
    error,
    children,
    className = '',
    style,
    'aria-describedby': describedBy,
    ...props
}) => {

    const fieldsetDisabled = useFieldsetDisabled();
    const isDisabled = disabled || fieldsetDisabled;
    const fieldId = useFieldId(id);
    const errorId = error ? `${fieldId}-error` : undefined;
    const errorRole = useErrorRole(error);

    const isGroup = props.role !== 'presentation';
    // ui-sdk's legend names the fieldset, which a presentational one may not have.
    const Legend = isGroup ? FieldLegend : 'div';

    const classes = [
        'plus-fieldset',
        error ? 'plus-fieldset-invalid' : '',
        className,
    ].filter(Boolean).join(' ');

    return (
        <FieldSet
            id={fieldId}
            className={classes}
            style={style}
            disabled={isDisabled}
            aria-labelledby={isGroup && legend ? `${fieldId}-legend` : undefined}
            aria-describedby={(isGroup && [describedBy, errorId].filter(Boolean).join(' ')) || undefined}
            {...props}
        >
            <FieldsetDisabledProvider value={isDisabled}>
                {legend && (
                    <Legend {...(isGroup && { render: <div /> })} id={`${fieldId}-legend`} className="plus-fieldset-legend">
                        {legend}<LabelMarker marker={labelMarker} />
                        {required && labelMarker !== 'required' && (
                            <>{' '}<span className="visually-hidden">(required)</span></>
                        )}
                    </Legend>
                )}
                {children}
                {error && (
                    <div id={errorId} className="plus-fieldset-error" role={errorRole}>
                        {error}
                    </div>
                )}
            </FieldsetDisabledProvider>
        </FieldSet>
    );
};

Fieldset.propTypes = {
    /** Id of the fieldset. The legend and error ids derive from it. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Labels the fieldset's contents. */
    legend: PropTypes.node,
    /** Marks the form's minority case in plain text after the legend: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Disables the fieldset and every control inside it. */
    disabled: PropTypes.bool,
    /** Announces the group as required to assistive technology. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** One error for the group, announced when it appears, or read with the focused control when a blocked submit focuses the group. */
    error: PropTypes.node,
    /** The fields the legend groups. */
    children: PropTypes.node,
    /** Extra class on the `<fieldset>`, beside `plus-fieldset`. */
    className: PropTypes.string,
    /** Inline style on the `<fieldset>`. */
    style: PropTypes.object,
};

export default Fieldset;
