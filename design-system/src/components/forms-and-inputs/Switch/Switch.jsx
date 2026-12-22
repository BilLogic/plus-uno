import React from 'react';
import PropTypes from 'prop-types';
import { Label } from '@ui-sdk/react/label';
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/react/switch';
import useFieldId from '../useFieldId';
import Spinner from '../../progress-and-loading/Spinner';
import { choiceClasses } from '../choiceItem';
import './Switch.scss';

/**
 * Switch — turns one setting on or off, and the change takes effect at once.
 * Controlled with `checked` or uncontrolled with `defaultChecked`.
 *
 * Built on ui-sdk's Switch: a `role="switch"` button with a hidden checkbox
 * beside it for form submission. Space switches it; Enter submits the form
 * around it, as on a Checkbox. Extra attributes (`aria-label`,
 * `aria-describedby`) go to the switch button.
 */
const Switch = ({
    id,
    name,
    label,
    value = 'on',
    checked,
    defaultChecked,
    size = 16,
    disabled = false,
    isLoading = false,
    readOnly = false,
    onCheckedChange,
    onChange,
    role,
    className = '',
    style,
    testId,
    ...props
}) => {

    // `name` is a form key, not an id: two switches sharing one name must not
    // share an id, so the id comes from `useFieldId`.
    const fieldId = useFieldId(id);
    const wrapperClasses = [
        'plus-switch-wrapper',
        `plus-switch-${size}`,
        // A choice row is 24 high only when there is a label beside the
        // track; a bare track (`aria-label` only) keeps its own height.
        label ? 'plus-switch-row' : '',
        disabled ? 'plus-switch-disabled' : '',
        choiceClasses({ readOnly }),
        className,
    ].filter(Boolean).join(' ');

    const handleCheckedChange = (next, details) => {
        onCheckedChange?.(next, details);
        onChange?.({ target: { name, value, checked: next } });
    };

    return (
        <div className={wrapperClasses} style={style}>
            <SdkSwitch
                id={fieldId}
                name={name}
                value={String(value)}
                checked={checked}
                defaultChecked={defaultChecked}
                disabled={disabled}
                // Loading blocks the change the way read-only does, for a person and an agent, but is announced as busy.
                readOnly={readOnly || isLoading}
                render={({ 'aria-readonly': announced, ...button }) => (
                    <button
                        {...button}
                        role={role ?? button.role}
                        aria-readonly={isLoading && !readOnly ? undefined : announced}
                    />
                )}
                aria-busy={isLoading || undefined}
                onCheckedChange={handleCheckedChange}
                className="plus-switch"
                data-testid={testId}
                {...props}
            >
                <SwitchThumb className="plus-switch-thumb" />
            </SdkSwitch>
            {isLoading && <Spinner size={16} label="Saving" className="plus-switch-spinner" />}
            {label && <Label htmlFor={fieldId} className="plus-switch-label">{label}</Label>}
        </div>
    );
};

Switch.propTypes = {
    /** Id of the switch, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key sent with the hidden checkbox and sent in the `onChange` payload. */
    name: PropTypes.string,
    /** Visible text beside the track. Where the label sits elsewhere, leave it out and pass `aria-label`. */
    label: PropTypes.node,
    /** Form value sent when the switch is on, and sent in the `onChange` payload. Defaults to `on`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Controlled on or off state. Pair it with `onCheckedChange`; when it is set, `defaultChecked` is ignored. */
    checked: PropTypes.bool,
    /** Starting state of an uncontrolled switch. */
    defaultChecked: PropTypes.bool,
    /** Track height in pixels: `16` (default) or `20`. */
    size: PropTypes.oneOf([16, 20]),
    /** Prevents interaction and dims the switch. */
    disabled: PropTypes.bool,
    /** Shows a spinner while a change is being saved and ignores input. */
    isLoading: PropTypes.bool,
    /** Shows the state without letting the user switch it. */
    readOnly: PropTypes.bool,
    /** Called with `(checked, details)` when the switch is switched. Not called while it is read-only or loading. */
    onCheckedChange: PropTypes.func,
    /** Deprecated. Called with `{ target: { name, value, checked } }` when the switch is switched; use `onCheckedChange`. */
    onChange: PropTypes.func,
    /** Replaces the `switch` role, such as `checkbox` where that is how people know the setting. */
    role: PropTypes.string,
    /** Called with the focus event when the switch gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the switch loses focus. */
    onBlur: PropTypes.func,
    /** Called with the click event on the switch. */
    onClick: PropTypes.func,
    /** Called with the key event on the switch, before the switch handles it. */
    onKeyDown: PropTypes.func,
    /** Extra class on the wrapper around the track and label. */
    className: PropTypes.string,
    /** Inline style on the wrapper around the track and label. */
    style: PropTypes.object,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default Switch;
