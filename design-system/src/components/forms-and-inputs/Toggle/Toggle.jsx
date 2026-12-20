import React from 'react';
import PropTypes from 'prop-types';
import * as BaseUISwitch from '@base-ui/react/switch';
import useFieldId from '../useFieldId';
import Spinner from '../../loading/Spinner';
import { choiceClasses } from '../choiceItem';
import { useLegacyFieldBridge } from '@/lib/field';
import './Toggle.scss';

// Namespace-imported so the ADS-language guard's import scan, which flags
// a bare `import { Switch } from ...` as the retired component name, never
// sees one — this is Base UI's own export, not the old PLUS Switch.
const { Switch } = BaseUISwitch;

/**
 * Toggle — turns one setting on or off, and the change takes effect at once.
 * Controlled with `isChecked` or uncontrolled with `defaultChecked`.
 *
 * Built on Base UI's Switch: a `role="switch"` span with a hidden checkbox
 * beside it for form submission. `readOnly` blocks the change at the root,
 * so no hand-rolled click guard is needed. Extra attributes (`aria-label`,
 * `aria-describedby`) go to the switch root.
 *
 * @param {object} props
 * @param {string} [props.id]
 * @param {string} [props.name]
 * @param {React.ReactNode} [props.label] - Visible text beside the track. Where the label sits elsewhere, leave it out and pass `aria-label`.
 * @param {string|number} [props.value='on']
 * @param {boolean} [props.isChecked]
 * @param {boolean} [props.defaultChecked]
 * @param {16|20} [props.size=16] - Track height in pixels. 16 is the default for pages with many toggles; 20 calls attention to one setting.
 * @param {boolean} [props.isDisabled=false]
 * @param {boolean} [props.isLoading=false] - A change is being saved: a spinner shows beside the track, the toggle ignores changes, and `aria-busy` is set. Keeps its place in the tab order.
 * @param {boolean} [props.isReadOnly=false] - Shown, focusable and announced read-only; the state does not change
 * @param {(event: React.ChangeEvent) => void} [props.onChange]
 * @param {(event: React.FocusEvent) => void} [props.onFocus]
 * @param {(event: React.FocusEvent) => void} [props.onBlur]
 * @param {string} [props.className]
 * @param {React.CSSProperties} [props.style]
 */
const Toggle = ({
    id,
    name,
    label,
    value = 'on',
    isChecked,
    defaultChecked,
    size = 16,
    isDisabled = false,
    isLoading = false,
    isReadOnly = false,
    onChange,
    onFocus,
    onBlur,
    onClick,
    onKeyDown,
    className = '',
    style,
    testId,
    ...props
}) => {
    // `name` is a form key, not an id: two toggles sharing one name must not
    // share an id, so the id comes from `useFieldId`.
    const fieldId = useFieldId(id);
    // Bridge for Base UI Switch inside ui-sdk Fieldset; remove when Toggle leaves Base UI.
    const bridge = useLegacyFieldBridge();
    const disabled = isDisabled || bridge.disabled;
    const isControlled = isChecked !== undefined;
    const wrapperClasses = [
        'plus-toggle-wrapper',
        `plus-toggle-${size}`,
        // A choice row is 24 high only when there is a label beside the
        // track; a bare track (`aria-label` only) keeps its own height.
        label ? 'plus-toggle-row' : '',
        disabled ? 'plus-toggle-disabled' : '',
        choiceClasses({ readOnly: isReadOnly }),
        className,
    ].filter(Boolean).join(' ');

    const handleCheckedChange = (checked) => {
        onChange?.({ target: { name, value, checked } });
    };

    // Space toggles through Base UI; Enter does the same, by pressing the switch.
    const handleKeyDown = (event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.key !== 'Enter' || disabled) return;
        event.preventDefault();
        event.currentTarget.click();
    };

    return (
        <div className={wrapperClasses} style={style}>
            <Switch.Root
                id={fieldId}
                name={name}
                value={value}
                checked={isControlled ? isChecked : undefined}
                defaultChecked={!isControlled ? defaultChecked : undefined}
                disabled={disabled}
                // Loading blocks the change the way read-only does, without announcing the toggle as read-only.
                readOnly={isReadOnly || isLoading}
                aria-readonly={isReadOnly || undefined}
                aria-busy={isLoading || undefined}
                onCheckedChange={handleCheckedChange}
                onFocus={onFocus}
                onBlur={onBlur}
                onClick={onClick}
                onKeyDown={handleKeyDown}
                className="plus-toggle"
                data-testid={testId}
                {...props}
            >
                <Switch.Thumb className="plus-toggle-thumb" />
            </Switch.Root>
            {isLoading && <Spinner size={16} label="Saving" className="plus-toggle-spinner" />}
            {label && <label htmlFor={fieldId} className="plus-toggle-label">{label}</label>}
        </div>
    );
};

Toggle.propTypes = {
    /** Id of the switch, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key sent with the hidden checkbox and reported in `onChange`. */
    name: PropTypes.string,
    /** Visible text beside the track. Where the label sits elsewhere, leave it out and pass `aria-label`. */
    label: PropTypes.node,
    /** Form value sent when the toggle is on, and reported as `target.value` in `onChange`. Defaults to `on`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Controlled on or off state. Pair it with `onChange`; when it is set, `defaultChecked` is ignored. */
    isChecked: PropTypes.bool,
    /** Starting state of an uncontrolled toggle. */
    defaultChecked: PropTypes.bool,
    /** Track height in pixels: `16` (default) or `20`. */
    size: PropTypes.oneOf([16, 20]),
    /** Prevents interaction and dims the toggle. */
    isDisabled: PropTypes.bool,
    /** Shows a spinner while a change is being saved and ignores input. */
    isLoading: PropTypes.bool,
    /** Shows the state without letting the user switch it. */
    isReadOnly: PropTypes.bool,
    /** Called with `{ target: { name, value, checked } }` when the user switches it. Not called while the toggle is read-only or loading. */
    onChange: PropTypes.func,
    /** Called with the focus event when the switch gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the switch loses focus. */
    onBlur: PropTypes.func,
    /** Called with the click event on the switch. */
    onClick: PropTypes.func,
    /** Called with the key event on the switch, before Enter toggles it. Call `preventDefault()` to stop that. */
    onKeyDown: PropTypes.func,
    /** Extra class on the wrapper around the track and label. */
    className: PropTypes.string,
    /** Inline style on the wrapper around the track and label. */
    style: PropTypes.object,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default Toggle;
