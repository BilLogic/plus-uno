import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Toggle as SdkToggle } from '@ui-sdk/react/toggle';
import { devWarn } from '@/lib/devWarn';
import ButtonContent, { buttonClasses } from '../Button/ButtonContent';
import '../Button/Button.scss';

export const TOGGLE_APPEARANCES = ['default', 'subtle'];
export const TOGGLE_SPACINGS = ['default', 'compact'];

const warn = devWarn('Toggle');

/** Props of `Switch`, which was called Toggle: a page that still passes one means the on/off setting. */
const SWITCH_PROPS = ['checked', 'defaultChecked', 'onCheckedChange', 'label', 'readOnly', 'size'];

const withoutSwitchProps = (props) => {
    const passed = SWITCH_PROPS.filter((name) => props[name] !== undefined);
    if (!passed.length) return props;
    warn(`Toggle has no \`${passed.join('`, `')}\`. For a setting that is on or off, use Switch.`);
    return Object.fromEntries(Object.entries(props).filter(([name]) => !SWITCH_PROPS.includes(name)));
};

/**
 * Toggle: a button that stays pressed until it is pressed again, such as Bold
 * or Pin. Controlled with `pressed` or uncontrolled with `defaultPressed`.
 * Inside a `ToggleGroup`, give it a `value` and the group holds the state.
 *
 * Built on ui-sdk's Toggle and drawn as a Button: `aria-pressed` says whether
 * it is pressed, and Enter or Space presses it.
 */
const Toggle = ({
    text,
    children,
    iconBefore,
    iconAfter,
    appearance = 'default',
    spacing = 'default',
    pressed,
    defaultPressed,
    onPressedChange,
    value,
    disabled = false,
    title,
    className,
    testId,
    ...props
}) => (
    <SdkToggle
        // `null` is not pressed; ui-sdk would leave it neither.
        pressed={pressed === null ? false : pressed}
        defaultPressed={defaultPressed}
        onPressedChange={onPressedChange}
        value={value}
        disabled={disabled}
        // A disabled button carries no tooltip: the reason is visible text beside it.
        title={disabled ? undefined : title}
        data-testid={testId}
        {...withoutSwitchProps(props)}
        className={(state) => clsx(
            buttonClasses({ appearance, spacing, selected: state.pressed, iconOnly: !text && !children }),
            className,
        )}
    >
        <ButtonContent text={text} iconBefore={iconBefore} iconAfter={iconAfter}>{children}</ButtonContent>
    </SdkToggle>
);

Toggle.propTypes = {
    /** The label. It names what the button turns on and stays the same while pressed. `children` works too; `text` wins when both are given. */
    text: PropTypes.string,
    /** The label, used when `text` is not given. Omit both for an icon-only toggle and pass `aria-label`. */
    children: PropTypes.node,
    /** An icon before the label: a Font Awesome Free name (`star`) or a node. */
    iconBefore: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** An icon after the label: a Font Awesome Free name or a node. */
    iconAfter: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** The look at rest. `default` has a fill; `subtle` has none, for toolbars. Both take the selected fill while pressed. */
    appearance: PropTypes.oneOf(TOGGLE_APPEARANCES),
    /** `default` draws 32. `compact` draws 24. */
    spacing: PropTypes.oneOf(TOGGLE_SPACINGS),
    /** Whether it is pressed, when the page holds the state. Pair it with `onPressedChange`. */
    pressed: PropTypes.bool,
    /** Whether it starts pressed, when it holds its own state. */
    defaultPressed: PropTypes.bool,
    /** Called with `(pressed, details)` when a press changes it. */
    onPressedChange: PropTypes.func,
    /** Its name in a `ToggleGroup`, unique in the group. */
    value: PropTypes.string,
    /** Prevents interaction and drops the `title`. Say why in visible text beside it. */
    disabled: PropTypes.bool,
    /** The native tooltip on hover, for an icon-only toggle. */
    title: PropTypes.string,
    /** Called with the click event. Use `onPressedChange` for the state. */
    onClick: PropTypes.func,
    /** Extra class names added to the button. */
    className: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default Toggle;
