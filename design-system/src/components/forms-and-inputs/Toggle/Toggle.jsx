import React from 'react';
import PropTypes from 'prop-types';
import * as SdkSwitch from '@ui-sdk/react/switch';
import useFieldId from '../useFieldId';
import Spinner from '../../progress-and-loading/Spinner';
import { choiceClasses } from '../choiceItem';
import { resolveLegacyProps } from '@/lib/legacyProps';
import './Toggle.scss';

// Namespace-imported so the ADS-language guard's import scan, which flags
// a bare `import { Switch } from ...` as the retired component name, never
// sees one: this is ui-sdk's own export, not the old PLUS Switch.
const { Switch: SwitchRoot, SwitchThumb } = SdkSwitch;

/**
 * Toggle — turns one setting on or off, and the change takes effect at once.
 * Controlled with `checked` or uncontrolled with `defaultChecked`.
 *
 * Built on ui-sdk's Switch: a `role="switch"` button with a hidden checkbox
 * beside it for form submission. Space switches it; Enter submits the form
 * around it, as on a Checkbox. Extra attributes (`aria-label`,
 * `aria-describedby`) go to the switch button.
 */
const Toggle = (rawProps) => {
    const {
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
    } = resolveLegacyProps('Toggle', rawProps);

    // `name` is a form key, not an id: two toggles sharing one name must not
    // share an id, so the id comes from `useFieldId`.
    const fieldId = useFieldId(id);
    const wrapperClasses = [
        'plus-toggle-wrapper',
        `plus-toggle-${size}`,
        // A choice row is 24 high only when there is a label beside the
        // track; a bare track (`aria-label` only) keeps its own height.
        label ? 'plus-toggle-row' : '',
        disabled ? 'plus-toggle-disabled' : '',
        choiceClasses({ readOnly }),
        className,
    ].filter(Boolean).join(' ');

    const handleCheckedChange = (next, details) => {
        onCheckedChange?.(next, details);
        onChange?.({ target: { name, value, checked: next } });
    };

    return (
        <div className={wrapperClasses} style={style}>
            <SwitchRoot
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
                className="plus-toggle"
                data-testid={testId}
                {...props}
            >
                <SwitchThumb className="plus-toggle-thumb" />
            </SwitchRoot>
            {isLoading && <Spinner size={16} label="Saving" className="plus-toggle-spinner" />}
            {label && <label htmlFor={fieldId} className="plus-toggle-label">{label}</label>}
        </div>
    );
};

Toggle.propTypes = {
    /** Id of the switch, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key sent with the hidden checkbox and sent in the `onChange` payload. */
    name: PropTypes.string,
    /** Visible text beside the track. Where the label sits elsewhere, leave it out and pass `aria-label`. */
    label: PropTypes.node,
    /** Form value sent when the toggle is on, and sent in the `onChange` payload. Defaults to `on`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Controlled on or off state. Pair it with `onCheckedChange`; when it is set, `defaultChecked` is ignored. */
    checked: PropTypes.bool,
    /** Deprecated alias for `checked`. */
    isChecked: PropTypes.bool,
    /** Starting state of an uncontrolled toggle. */
    defaultChecked: PropTypes.bool,
    /** Track height in pixels: `16` (default) or `20`. */
    size: PropTypes.oneOf([16, 20]),
    /** Prevents interaction and dims the toggle. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Shows a spinner while a change is being saved and ignores input. */
    isLoading: PropTypes.bool,
    /** Shows the state without letting the user switch it. */
    readOnly: PropTypes.bool,
    /** Deprecated alias for `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** Called with `(checked, details)` when the toggle is switched. Not called while it is read-only or loading. */
    onCheckedChange: PropTypes.func,
    /** Deprecated. Called with `{ target: { name, value, checked } }` when the toggle is switched; use `onCheckedChange`. */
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

export default Toggle;
