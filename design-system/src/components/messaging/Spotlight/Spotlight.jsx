import React, { createContext, useContext, useRef } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Popover, PopoverContent, PopoverDescription, PopoverTitle } from '@ui-sdk/react/popover';
import { useMotionReduced } from '@/lib/motionPreference';
import { changeDetails, useLayer } from '@/lib/overlay';
import { Button } from '../../buttons/Button/Button';
import CloseButton from '../../buttons/CloseButton';
import './Spotlight.scss';

export const SPOTLIGHT_PLACEMENTS = [
    'top', 'top-start', 'top-end',
    'bottom', 'bottom-start', 'bottom-end',
    'left', 'right',
    'auto',
];

/**
 * Shares one anchor ref between a `SpotlightTarget` and the `Spotlight`
 * anchored to it, so a caller never wires the ref through props itself.
 */
const SpotlightContext = createContext(null);

export const SpotlightProvider = ({ children }) => {
    const anchorRef = useRef(null);
    return <SpotlightContext.Provider value={anchorRef}>{children}</SpotlightContext.Provider>;
};

SpotlightProvider.propTypes = { children: PropTypes.node };

/** SpotlightTarget: the element a Spotlight points at. Renders its child as-is, with the shared ref attached. */
export const SpotlightTarget = ({ children }) => {
    const anchorRef = useContext(SpotlightContext);
    return React.cloneElement(React.Children.only(children), { ref: anchorRef });
};

SpotlightTarget.propTypes = { children: PropTypes.element.isRequired };

/** SpotlightHeader: the headline and its dismiss control, which is the dialog's first focusable element. */
const SpotlightHeader = ({ headline, dismissControl }) => (
    <div className="plus-spotlight-header">
        {dismissControl && <div className="plus-spotlight-dismiss">{dismissControl}</div>}
        <PopoverTitle className="plus-spotlight-headline">{headline}</PopoverTitle>
    </div>
);

SpotlightHeader.propTypes = { headline: PropTypes.node, dismissControl: PropTypes.node };

/** Each action's Button appearance and its inverse-ground class, spelled out so a search for either finds it. */
const ACTION = {
    primary: { appearance: 'default', className: 'plus-spotlight-action--primary' },
    secondary: { appearance: 'subtle', className: 'plus-spotlight-action--secondary' },
};

/** SpotlightAction: a footer Button, a link when `href` is given and a button otherwise. */
export const SpotlightAction = ({ appearance = 'primary', href, onClick, children, ...props }) => {
    const action = ACTION[appearance] ?? ACTION.primary;
    return (
        <Button
            appearance={action.appearance}
            className={clsx('plus-spotlight-action', action.className)}
            href={href}
            role={href ? 'link' : undefined}
            onClick={onClick}
            {...props}
        >
            {children}
        </Button>
    );
};

SpotlightAction.propTypes = {
    appearance: PropTypes.oneOf(['primary', 'secondary']),
    /** A link action when given; a button action otherwise. */
    href: PropTypes.string,
    onClick: PropTypes.func,
    children: PropTypes.node,
};

/**
 * Spotlight: a one-step onboarding callout anchored to a `SpotlightTarget`,
 * built on `@ui-sdk/react/popover`.
 */
export const Spotlight = ({
    target,
    placement = 'bottom',
    headline,
    children,
    media,
    stepCount,
    primaryAction,
    secondaryAction,
    dismissible = true,
    onOpenChange,
    open = true,
    className,
}) => {

    const contextAnchor = useContext(SpotlightContext);
    const anchor = target ?? contextAnchor;
    const reduced = useMotionReduced();
    const hasStepCount = Boolean(stepCount);
    const hasFooter = Boolean(hasStepCount || primaryAction || secondaryAction);

    const layer = useLayer({
        placement,
        anchor,
        sideOffset: 8,
        dismissible,
        open,
        // A section that closes around it hides it: nobody dismissed it, so it comes back with the section.
        onOpenChange: (next, details) => { if (!next && details?.reason !== 'area-close') onOpenChange?.(false, details); },
    });

    const dismissControl = dismissible && (
        <CloseButton
            label="Dismiss"
            appearance="inverse"
            isTooltipDisabled
            className="plus-spotlight-dismiss-button"
            onClick={(event) => onOpenChange?.(false, changeDetails('close-press', event))}
        />
    );

    return (
        <Popover
            open={layer.open}
            onOpenChange={layer.onOpenChange}
            onDismissAttempt={layer.onDismissAttempt}
            dismissible={dismissible}
            container={layer.container}
        >
            <PopoverContent
                {...layer.contentProps}
                className={clsx('plus-spotlight', className)}
                data-reduced={reduced ? 'true' : undefined}
            >
                <SpotlightHeader headline={headline} dismissControl={dismissControl} />
                {media && <div className="plus-spotlight-media">{media}</div>}
                <PopoverDescription className="plus-spotlight-body">{children}</PopoverDescription>
                {hasFooter && (
                    <div className="plus-spotlight-footer">
                        {hasStepCount && <span className="plus-spotlight-step-count">{stepCount}</span>}
                        <div className="plus-spotlight-actions">
                            {secondaryAction}
                            {primaryAction}
                        </div>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
};

Spotlight.propTypes = {
    /** The anchor element, when not read from the nearest SpotlightProvider's SpotlightTarget. */
    target: PropTypes.oneOfType([PropTypes.object, PropTypes.func]),
    placement: PropTypes.oneOf(SPOTLIGHT_PLACEMENTS),
    headline: PropTypes.node,
    children: PropTypes.node,
    media: PropTypes.node,
    stepCount: PropTypes.node,
    /** A `SpotlightAction`, rendered after `secondaryAction`. */
    primaryAction: PropTypes.node,
    secondaryAction: PropTypes.node,
    dismissible: PropTypes.bool,
    /** Called with `(open, details)` when the spotlight asks to close: its Dismiss button, Escape or a press outside. `open` is `false`; `details` holds the `reason` and the `event`. */
    onOpenChange: PropTypes.func,
    /** Controls whether the spotlight is open. */
    open: PropTypes.bool,
    className: PropTypes.string,
};

export default Spotlight;
