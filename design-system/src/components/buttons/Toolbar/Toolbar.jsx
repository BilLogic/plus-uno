import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import {
    Toolbar as SdkToolbar,
    ToolbarButton as SdkToolbarButton,
    ToolbarGroup as SdkToolbarGroup,
    ToolbarSeparator as SdkToolbarSeparator,
} from '@ui-sdk/react/toolbar';
import './Toolbar.scss';

/**
 * Toolbar: a row (or column) of related controls with one tab stop. It is built
 * on ui-sdk's Toolbar: arrow keys move between the items, Home and End jump to
 * the ends, and in right-to-left text Left and Right swap. A `Toggle`, a
 * `ToggleGroup` or an `IconButton` with `isSelected` joins by itself; wrap any
 * other button in `ToolbarButton`.
 */
const Toolbar = ({ label, orientation = 'horizontal', appearance = 'bordered', disabled = false, loop = true, className, children, ...props }) => (
    <SdkToolbar
        {...props}
        aria-label={label}
        orientation={orientation}
        disabled={disabled}
        loop={loop}
        className={clsx('plus-toolbar', `plus-toolbar--${appearance}`, className)}
    >
        {children}
    </SdkToolbar>
);

Toolbar.propTypes = {
    /** Names the toolbar for assistive tech, such as "Text formatting". */
    label: PropTypes.string.isRequired,
    /** Which way the items run, and which arrow keys move between them. */
    orientation: PropTypes.oneOf(['horizontal', 'vertical']),
    /** `bordered` draws its own box; `plain` draws none, for a toolbar inside another component's box. */
    appearance: PropTypes.oneOf(['bordered', 'plain']),
    /** Stops every item. They stay reachable by arrow keys, so the toolbar keeps its tab stop. */
    disabled: PropTypes.bool,
    /** Whether arrow keys wrap from the last item to the first. */
    loop: PropTypes.bool,
    /** Extra class names. */
    className: PropTypes.string,
    /** The controls. */
    children: PropTypes.node,
};

/** Makes one button an item of the toolbar: `<ToolbarButton><IconButton … /></ToolbarButton>`. */
export const ToolbarButton = ({ children, ...props }) => <SdkToolbarButton {...props} render={children} />;

ToolbarButton.propTypes = {
    /** The one button to draw, such as an `IconButton` or a `Button`. */
    children: PropTypes.element.isRequired,
};

/** Items that belong together. */
export const ToolbarGroup = ({ label, className, children, ...props }) => (
    <SdkToolbarGroup {...props} aria-label={label} className={clsx('plus-toolbar-group', className)}>
        {children}
    </SdkToolbarGroup>
);

ToolbarGroup.propTypes = {
    /** Names the group for assistive tech. */
    label: PropTypes.string,
    /** Disables every item in the group. */
    disabled: PropTypes.bool,
    /** Extra class names. */
    className: PropTypes.string,
    children: PropTypes.node,
};

/** A line between groups of items. */
export const ToolbarSeparator = ({ className, ...props }) => (
    <SdkToolbarSeparator {...props} className={clsx('plus-toolbar-separator', className)} />
);

ToolbarSeparator.propTypes = {
    /** Extra class names. */
    className: PropTypes.string,
};

export default Toolbar;
