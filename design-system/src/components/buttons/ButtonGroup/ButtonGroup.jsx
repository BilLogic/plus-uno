import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import './ButtonGroup.scss';

/** Layout rounds a width to 1/64, so a label that exactly fits can measure a hair over. */
const ROUNDING = 0.02;

/**
 * Stacks the group when a button's label needs more than its place in the row,
 * and puts it back in one row when every label fits. CSS cannot ask whether a
 * label fits, so this lays the group out in a row, compares each button's place
 * with its natural width, and sets `data-stacked`, all before the browser
 * paints. Returns whether the layout changed.
 */
const stackToFit = (group) => {
    const wasStacked = group.hasAttribute('data-stacked');
    const widths = () => [...group.children].map((button) => button.getBoundingClientRect().width);
    group.removeAttribute('data-stacked');
    const places = widths();
    group.setAttribute('data-measuring', '');
    const needs = widths();
    group.removeAttribute('data-measuring');
    const isStacked = needs.some((need, index) => need > places[index] + ROUNDING);
    group.toggleAttribute('data-stacked', isStacked);
    return isStacked !== wasStacked;
};

/** Fits the group after every render, and when its width or a label's drawn width changes. */
const useStackToFit = (ref, active) => {
    useLayoutEffect(() => {
        const group = ref.current;
        if (!active) return undefined;
        stackToFit(group);
        if (typeof ResizeObserver === 'undefined') return undefined;
        let frame;
        const observer = new ResizeObserver(() => {
            if (!stackToFit(group)) return;
            // A new layout resizes what is watched. Watching again from the next frame keeps that from reading as a resize loop.
            observer.disconnect();
            frame = requestAnimationFrame(watch);
        });
        const watch = () => [group, ...group.querySelectorAll('.plus-btn-text')].forEach((el) => observer.observe(el));
        watch();
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    });
};

/**
 * Button group: a plain row of spaced buttons for related actions. A
 * container for `Button` children, each keeping its own `appearance`
 * and `spacing`. `label` names the group for assistive technology. To switch
 * between views of the same content, use `SegmentedControl`. With `stack`, the
 * group takes its parent's width and stacks its buttons when one would be cut.
 */
const ButtonGroup = ({
    children,
    label,
    testId,
    className,
    id,
    stack = false,
    ...props
}) => {
    const ref = useRef(null);
    useStackToFit(ref, stack);
    return (
        <div
            ref={ref}
            data-stack={stack ? '' : undefined}
            id={id}
            className={['plus-button-group', className].filter(Boolean).join(' ')}
            role="group"
            aria-label={label}
            data-testid={testId}
            {...props}
        >
            {children}
        </div>
    );
};

ButtonGroup.propTypes = {
    /** The buttons to render inside the group. */
    children: PropTypes.node,
    /** The group's accessible name. Strongly recommended. */
    label: PropTypes.string,
    /** Stack the buttons, each on a full row, when a label would not fit in one row. For answers that must be read whole. */
    stack: PropTypes.bool,
    /** A `data-testid` hook for automated tests. */
    testId: PropTypes.string,
    /** Additional CSS classes. */
    className: PropTypes.string,
    /** HTML ID attribute. */
    id: PropTypes.string,
};

export default ButtonGroup;
