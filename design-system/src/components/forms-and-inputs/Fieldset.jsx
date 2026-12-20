import React from 'react';
import PropTypes from 'prop-types';
import { FieldSet, FieldLegend } from '@ui-sdk/react/field';
import useFieldId from './useFieldId';
import { LabelMarker, LegacyFieldBridgeProvider, useLegacyFieldBridge } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';
import './Fieldset.scss';

/**
 * Fieldset — a legend plus the fields it groups.
 *
 * A thin, token-styled wrap around ui-sdk's FieldSet: `FieldSet` renders the
 * `<fieldset>`, `FieldLegend` (`render={<div />}`) renders a `<div>` wired to
 * `aria-labelledby` on the fieldset. `RadioGroup` and `CheckboxGroup` build on
 * this.
 */
const Fieldset = (rawProps) => {
    const {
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
    } = resolveLegacyProps('Fieldset', rawProps);

    const parentBridge = useLegacyFieldBridge();
    const isDisabled = Boolean(disabled || parentBridge.disabled);
    const fieldId = useFieldId(id);
    const errorId = error ? `${fieldId}-error` : undefined;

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
            aria-labelledby={props['aria-labelledby'] ?? (legend ? `${fieldId}-legend` : undefined)}
            aria-describedby={[describedBy, errorId].filter(Boolean).join(' ') || undefined}
            {...props}
        >
            <LegacyFieldBridgeProvider value={{ disabled: isDisabled, invalid: false }}>
                {legend && (
                    <FieldLegend render={<div />} id={`${fieldId}-legend`} className="plus-fieldset-legend">
                        {legend}<LabelMarker marker={labelMarker} />
                        {required && labelMarker !== 'required' && (
                            <>{' '}<span className="visually-hidden">(required)</span></>
                        )}
                    </FieldLegend>
                )}
                {children}
                {error && (
                    <div id={errorId} className="plus-fieldset-error" role="alert">
                        {error}
                    </div>
                )}
            </LegacyFieldBridgeProvider>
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
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Announces the group as required to assistive technology. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** One error for the group, announced when it appears. */
    error: PropTypes.node,
    /** The fields the legend groups. */
    children: PropTypes.node,
    /** Extra class on the `<fieldset>`, beside `plus-fieldset`. */
    className: PropTypes.string,
    /** Inline style on the `<fieldset>`. */
    style: PropTypes.object,
};

export default Fieldset;
