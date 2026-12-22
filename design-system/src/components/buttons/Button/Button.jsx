import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Button as SdkButton } from '@ui-sdk/react/button';
import { mergeProps } from '@ui-sdk/react/primitive';
import { Toggle as SdkToggle } from '@ui-sdk/react/toggle';
import AiIcon from '../../ai/AiIcon';
import Icon from '../../images-and-icons/Icon';
import Spinner from '../../progress-and-loading/Spinner/Spinner';
import './Button.scss';

export const BUTTON_APPEARANCES = ['default', 'primary', 'subtle', 'warning', 'danger', 'discovery', 'ai', 'link', 'danger-link'];
export const BUTTON_SPACINGS = ['default', 'compact', 'spacious'];

/** The icon slots and the label, in order. */
const ButtonContent = ({ children, text, iconBefore, iconAfter }) => {
    const content = text || children;

    const renderIcon = (icon, position) => {
        if (!icon) return null;
        const glyph = typeof icon === 'string'
            ? <Icon name={icon} />
            : icon;
        return <span className={`plus-btn-visual plus-btn-visual--${position}`}>{glyph}</span>;
    };

    return (
        <>
            {renderIcon(iconBefore, 'before')}
            {content && <span className="plus-btn-text">{content}</span>}
            {renderIcon(iconAfter, 'after')}
        </>
    );
};

ButtonContent.propTypes = {
    children: PropTypes.node,
    text: PropTypes.string,
    iconBefore: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    iconAfter: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
};

/**
 * Button: triggers an action.
 */
export const Button = ({
    // Content
    text,
    children,
    title,

    // Appearance
    appearance = 'default',
    spacing = 'default',
    shouldFitContainer = false,
    className,

    // Behavior
    onClick,
    isSelected,
    isLoading = false,
    type = 'button',
    as: Component,

    // Icons
    iconBefore,
    iconAfter,

    id,
    testId,
    href,
    target,
    rel,
    role,
    disabled = false,
    ref,
    ...props
}) => {
    const element = useRef(null);
    const unavailable = Boolean(disabled || isLoading);
    const iconOnly = !text && !children;
    // The AI appearance always carries the sparkle and takes no other leading icon, so it reads as AI before its label does.
    if (appearance === 'ai' && iconOnly && process.env.NODE_ENV !== 'production') {
        console.warn('Button: the ai appearance needs a text label beside the sparkle.');
    }
    const leadingIcon = appearance === 'ai' ? <AiIcon name="generate" /> : iconBefore;

    const isAnchor = !Component && (href != null || target != null || rel != null);
    let renderElement;
    if (Component) {
        renderElement = (
            <Component
                {...(href !== undefined ? { href } : {})}
                {...(target !== undefined ? { target } : {})}
                {...(rel !== undefined ? { rel } : {})}
            />
        );
    } else if (isAnchor) {
        renderElement = <a href={href} target={target} rel={rel} />;
    }

    // A button that says whether it is selected is ui-sdk's Toggle, so an agent reads its state. The parent owns
    // `isSelected`. A press from code or an agent carries no event, so it clicks the element: `onClick`, and
    // whatever wraps the button, such as a Tooltip, gets the event a person's click gives.
    // Moving between a boolean and unset rebuilds the element, so a caller passes one or the other throughout.
    const isToggle = typeof isSelected === 'boolean' && role !== 'link' && type === 'button';
    // ui-sdk keeps a failed action in its own state. The page's error handling still has to hear of it.
    const handleClick = onClick && ((event, details) => {
        try {
            const result = onClick(event, details);
            result?.then?.(undefined, reportError);
            return result;
        } catch (error) {
            reportError(error);
            throw error;
        }
    });
    const Part = isToggle ? SdkToggle : SdkButton;
    const partProps = isToggle
        ? {
            pressed: isSelected,
            onPressedChange: (_, details) => {
                if (details.reason === 'imperative') element.current?.click();
            },
        }
        : {
            type,
            'aria-pressed': role === 'link' ? undefined : isSelected,
            'aria-current': role === 'link' && isSelected ? 'true' : undefined,
        };

    return (
        <Part
            id={id}
            {...partProps}
            disabled={unavailable}
            focusableWhenDisabled={isLoading ? true : props.focusableWhenDisabled}
            onClick={isToggle ? onClick : handleClick}
            render={renderElement}
            role={role}
            // A disabled button carries no tooltip, native or otherwise: the reason is visible text beside it.
            title={unavailable ? undefined : title}
            data-testid={testId}
            aria-busy={isLoading || undefined}
            {...props}
            {...mergeProps({ ref: element }, { ref })}
            className={(sdkState) => clsx(
                'plus-btn',
                `plus-btn--${appearance}`,
                {
                    'plus-btn--compact': spacing === 'compact',
                    'plus-btn--spacious': spacing === 'spacious',
                    'plus-btn--fit-container': shouldFitContainer,
                    'plus-btn--loading': isLoading || sdkState.pending,
                    'plus-btn--selected': isSelected,
                    'plus-btn--icon-only': iconOnly,
                },
                className
            )}
        >
            {(sdkState) => (
                <>
                    <ButtonContent text={text} iconBefore={leadingIcon} iconAfter={iconAfter}>
                        {children}
                    </ButtonContent>
                    {/* The button's own name and `aria-busy` carry the state, so the spinner is hidden from assistive tech. */}
                    {(isLoading || sdkState.pending) && (
                        <span className="plus-btn-spinner" aria-hidden="true">
                            <Spinner size={16} />
                        </span>
                    )}
                </>
            )}
        </Part>
    );
};

Button.propTypes = {
    // Content
    /** The label. `children` works too; `text` wins when both are given. */
    text: PropTypes.string,
    /** The label, used when `text` is not given. Omit both for an icon-only button. */
    children: PropTypes.node,
    /** The `title` attribute, a native tooltip on hover. It is left off while the button is disabled or loading. */
    title: PropTypes.string,

    // Appearance
    /** The visual style. `primary` is for the main action on a page, `default` for secondary actions and `subtle` for low-emphasis ones. `warning` and `danger` mark risky or destructive actions, `discovery` points out something new, `ai` is for AI actions and needs a text label, and `link` and `danger-link` draw as text with no fill: `link` for an action that leaves (Save and exit, Open profile), `danger-link` for a footer's leading destructive action (Delete, Discard). */
    appearance: PropTypes.oneOf(BUTTON_APPEARANCES),
    /** `default` draws 32. `compact` draws 24, for tables and tight toolbars. `spacious` draws 48, for modal and panel footers. */
    spacing: PropTypes.oneOf(BUTTON_SPACINGS),
    /** Stretches the button to the full width of its container, with the label centered. */
    shouldFitContainer: PropTypes.bool,
    /** Extra class names added to the button element beside the component's own. */
    className: PropTypes.string,

    // Behavior
    /** Called with the click event when the button is activated by mouse, keyboard or an agent. It does not fire while `disabled` or `isLoading` is set. Return a promise and the button shows its spinner and takes no press until the promise settles. */
    onClick: PropTypes.func,
    /** Prevents interaction. Leave an action enabled and explain what is missing when it is pressed; disable only while the action is sending (`isLoading` blocks the press for you). A disabled button leaves the tab order and carries no tooltip. */
    disabled: PropTypes.bool,
    /** Keeps a disabled button in the tab order, so keyboard and screen reader users can still find it. It takes no press either way. */
    focusableWhenDisabled: PropTypes.bool,
    /** Marks the button selected and sets `aria-pressed`. For a link role it sets `aria-current` instead. Keep it a boolean while the button is on screen; leave it out on a button that is never selected. */
    isSelected: PropTypes.bool,
    /** Shows a spinner in place of the label, blocks interaction and sets `aria-busy`. The button keeps keyboard focus. */
    isLoading: PropTypes.bool,
    /** The native button `type`: `button` (default), `submit` or `reset`. Used only when the button renders as a `button` element. */
    type: PropTypes.string,
    /** Renders the button as this element or component instead, such as a router link. Without it the button is an anchor when `href`, `target` or `rel` is set, otherwise a `button`. */
    as: PropTypes.elementType,
    /** Renders as an anchor when set (and no `as` overrides it). */
    href: PropTypes.string,
    /** The anchor `target` attribute, such as `_blank`. Used only when the button renders as an anchor. */
    target: PropTypes.string,
    /** The anchor `rel` attribute. Used only when the button renders as an anchor. */
    rel: PropTypes.string,
    /** Overrides the ARIA role of the rendered element. An anchor is a link without it. */
    role: PropTypes.string,

    // Icons: a Font Awesome Free glyph name (`plus`) or a node.
    /** A Font Awesome Free glyph name (`plus`) or a node, placed before the label. Ignored when `appearance` is `ai`, which always shows its own sparkle. */
    iconBefore: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** A Font Awesome Free glyph name (`arrow-right`) or a node, placed after the label. */
    iconAfter: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),

    /** The `id` attribute of the rendered element. */
    id: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default Button;
