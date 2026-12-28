import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { Listbox as SdkListbox } from '@ui-sdk/react/listbox';
import { FieldCaption, FieldFrame, FieldLabel, fieldDescription, useMissing } from '@/lib/field';
import { useDisabled } from '@/lib/disabled';
import OptionList, { listboxParts, toListItems } from '../_internal/OptionList';
import ListboxMessage from '../_internal/ListboxMessage';
import fieldMessage from '../_internal/fieldMessage';
import useFieldId from '../useFieldId';
import './Listbox.scss';

/**
 * Listbox — a list that stays open on the page, for picking in place.
 *
 * ui-sdk's Listbox (roving focus, typeahead, Shift ranges, Ctrl or Cmd with A, the form value and
 * agent actions) drawing the rows Select draws, in a PLUS field with a label and a message.
 * A list that opens from a field is `Select`; one that opens from a button is `PopupSelect`.
 *
 * Props it does not name go to the list: `activation`, `deselectable`, `loop`, `data-*`.
 */
const Listbox = ({
    id,
    label,
    labelMarker,
    required = false,
    isLabelHidden = false,
    info,
    caption,
    options = [],
    multiple = false,
    value,
    defaultValue,
    onValueChange,
    marker = 'check',
    spacing = 'default',
    disabled: disabledProp = false,
    readOnly = false,
    invalid = false,
    errorMessage,
    warningMessage,
    successMessage,
    emptyMessage = 'No options',
    className = '',
    style,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': describedBy,
    onHighlight,
    ...props
}) => {
    const fieldId = useFieldId(id);
    const labelId = label ? `${fieldId}-label` : undefined;
    const [disabled, groupRef] = useDisabled(disabledProp);
    const listRef = useRef(null);
    const { missing, handlers } = useMissing({ required });
    const { tone, message } = fieldMessage({
        invalid: invalid || missing, errorMessage, warningMessage, successMessage, caption,
    });
    const { messageId, describedBy: description } = fieldDescription({ fieldId, message, describedBy });

    return (
        <FieldFrame ref={groupRef} disabled={disabledProp} invalid={tone === 'invalid'} className={['plus-list-box-field', className].filter(Boolean).join(' ')} style={style}>
            <FieldLabel id={labelId} htmlFor={fieldId} labelMarker={labelMarker} required={required} info={info} hidden={isLabelHidden}>
                {label}
            </FieldLabel>
            <div
                className={['plus-list-box', `plus-list-box--${tone}`, disabled && 'plus-list-box--disabled', readOnly && 'plus-list-box--readonly'].filter(Boolean).join(' ')}
                // The hidden input inside is the one a blocked submit finds empty.
                onInvalid={handlers.onInvalid}
            >
                {/* A list with no options is no listbox: only the words for it are drawn. */}
                {options.length === 0 ? (
                    <>
                        <ListboxMessage kind="empty">{emptyMessage}</ListboxMessage>
                        {/* With no list there is nothing to hold the form back, so this does. */}
                        {required && (
                            <input className="plus-list-box__required" required disabled={disabled} value="" onChange={() => {}} tabIndex={-1} aria-hidden="true" />
                        )}
                    </>
                ) : (
                    <SdkListbox
                        {...props}
                        // The rows stack, so the arrows that move are always Up and Down.
                        orientation="vertical"
                        id={fieldId}
                        className="plus-list-box__list"
                        multiple={multiple}
                        // `undefined` leaves the list to keep its own; `null` is nothing picked.
                        value={value}
                        defaultValue={defaultValue}
                        disabled={disabled}
                        readOnly={readOnly}
                        required={required}
                        items={toListItems(options)}
                        itemToValue={(next) => String(next)}
                        aria-label={ariaLabel}
                        aria-labelledby={ariaLabelledBy ?? labelId}
                        aria-describedby={description}
                        aria-invalid={tone === 'invalid' || undefined}
                        onHighlight={(item, details) => {
                            listRef.current?.reveal(details.index);
                            onHighlight?.(item, details);
                        }}
                        onValueChange={(next, details) => {
                            handlers.onValueChange(details);
                            onValueChange?.(next, details);
                        }}
                    >
                        <OptionList
                            ref={listRef}
                            parts={listboxParts}
                            options={options}
                            value={value ?? defaultValue}
                            multi={multiple}
                            marker={marker}
                            spacing={spacing}
                        />
                    </SdkListbox>
                )}
            </div>
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
};

const picked = PropTypes.oneOfType([PropTypes.string, PropTypes.number]);

Listbox.propTypes = {
    /** Id of the list. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Submits the choice with a form, one entry per pick. */
    name: PropTypes.string,
    /** Visible label above the list. It names the list. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** A form does not submit with nothing picked. */
    required: PropTypes.bool,
    /** Hides the label visually. It still names the list. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the list. A message takes its place. */
    caption: PropTypes.node,
    /** Strings, or objects with `value`, `label`, `description`, `disabled`, `group`, `elemBefore` and `elemAfter`, as Select takes. */
    options: PropTypes.array,
    /** Several options can be picked; the value is then a list. */
    multiple: PropTypes.bool,
    /** The picked option's `value`, a list with `multiple`, or `null` for none. */
    value: PropTypes.oneOfType([picked, PropTypes.arrayOf(picked)]),
    /** The choice an uncontrolled list starts with. */
    defaultValue: PropTypes.oneOfType([picked, PropTypes.arrayOf(picked)]),
    /** `(value, details)`; `details.cancel()` keeps the old choice. */
    onValueChange: PropTypes.func,
    /** `(item, details)` as the arrows or the pointer reach a row, for a preview beside the list. */
    onHighlight: PropTypes.func,
    /** How a single pick is marked: a check at the row's end, a radio before it, or the fill alone. A `multiple` list shows checkboxes. */
    marker: PropTypes.oneOf(['check', 'radio', 'none']),
    /** `default` draws 32 rows; `compact` draws 24 rows. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Dims the list and takes it out of the tab order and the form. */
    disabled: PropTypes.bool,
    /** The list can be browsed but the choice stays. */
    readOnly: PropTypes.bool,
    /** Draws the error border; `errorMessage` says why. */
    invalid: PropTypes.bool,
    /** Why the choice is not accepted. */
    errorMessage: PropTypes.node,
    /** Draws the warning border and says this. */
    warningMessage: PropTypes.node,
    /** Says the choice is confirmed. */
    successMessage: PropTypes.node,
    /** Shown when `options` is empty. */
    emptyMessage: PropTypes.node,
    /** Extra class on the field wrapper. */
    className: PropTypes.string,
    /** Inline style on the field wrapper. */
    style: PropTypes.object,
};

export default Listbox;
