import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/react/resizable';
import './SplitView.scss';

/**
 * SplitView: two or more panes a person resizes against each other, such as a
 * recording beside its transcript. It is built on ui-sdk's Resizable: the
 * handle drags, steps with the arrow keys (Shift for 10%), goes to its limit
 * with Home and End, and collapses a collapsible pane with Enter or a double
 * press. A layout is one percentage per pane, adding up to 100.
 */
const SplitView = ({ orientation = 'horizontal', appearance = 'bordered', value, defaultValue, onValueChange, onValueCommit, disabled = false, autoSaveId, className, children, ...props }) => (
    <Resizable
        {...props}
        orientation={orientation}
        layout={value}
        defaultLayout={defaultValue}
        onLayoutChange={onValueChange}
        onLayoutCommit={onValueCommit}
        disabled={disabled}
        autoSaveId={autoSaveId}
        className={clsx('plus-split-view', `plus-split-view--${appearance}`, className)}
    >
        {children}
    </Resizable>
);

SplitView.propTypes = {
    /** `horizontal` panes sit side by side; `vertical` panes stack, and need a height. */
    orientation: PropTypes.oneOf(['horizontal', 'vertical']),
    /** `bordered` draws a box around the panes; `plain` draws only the lines between them. */
    appearance: PropTypes.oneOf(['bordered', 'plain']),
    /** Each pane's size in percent, in order, when the page holds them. */
    value: PropTypes.arrayOf(PropTypes.number),
    /** The sizes at first, when the SplitView holds them. */
    defaultValue: PropTypes.arrayOf(PropTypes.number),
    /** Called with `(value, details)` as the sizes change. `details.cancel()` keeps the old ones. */
    onValueChange: PropTypes.func,
    /** Called once a drag or a key ends, with `(value, details)`: the moment to save. */
    onValueCommit: PropTypes.func,
    /** Stops every handle. */
    disabled: PropTypes.bool,
    /** Remembers the sizes in this browser under this key. Give each pane an `id` with it. */
    autoSaveId: PropTypes.string,
    /** Extra class names. */
    className: PropTypes.string,
    /** `SplitViewPane`s with a `SplitViewHandle` between each two.
     * @ds-context Used in: Split view.children (ds guide split view)
     */
    children: PropTypes.node,
};

/** One pane of a SplitView. It scrolls when its content is taller than it is. */
export const SplitViewPane = ({ className, children, ...props }) => (
    <ResizablePanel {...props} className={clsx('plus-split-view-pane', className)}>
        {children}
    </ResizablePanel>
);

SplitViewPane.propTypes = {
    /** Where the pane starts: a percentage, or a string such as `"240px"`. */
    defaultSize: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** The smallest it gets while open. */
    minSize: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** The largest it gets. */
    maxSize: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Lets it close past its smallest size, by dragging or with Enter on the handle. */
    collapsible: PropTypes.bool,
    /** The size a collapsed pane keeps; 0 by default. */
    collapsedSize: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Extra class names. */
    className: PropTypes.string,
    children: PropTypes.node,
};

/** The line between two panes: what a person drags or moves with the keyboard. */
export const SplitViewHandle = ({ label, className, ...props }) => (
    <ResizableHandle {...props} aria-label={label} className={clsx('plus-split-view-handle', className)} />
);

SplitViewHandle.propTypes = {
    /** Names the handle, such as "Resize transcript". */
    label: PropTypes.string.isRequired,
    /** Fixes this handle in place. */
    disabled: PropTypes.bool,
    /** Extra class names. */
    className: PropTypes.string,
};

export default SplitView;
