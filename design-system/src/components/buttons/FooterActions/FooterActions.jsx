import React, { useEffect, useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { mergeProps } from '@ui-sdk/react/primitive';
import './FooterActions.scss';

const isLeadingNode = (node, totalCount) => {
    if (!React.isValidElement(node)) return false;
    const { appearance, role, href } = node.props ?? {};
    if (node.props?.['data-footer-leading']) return true;
    if (appearance === 'link' || appearance === 'danger-link') return true;
    if (role === 'link' || href != null) return true;
    if (appearance === 'danger' && totalCount >= 2) return true;
    return false;
};

/** A leading action is always text with no fill: a destructive one is a danger link, any other a link. */
const leadingAppearance = (node) =>
    node.props.appearance === 'danger' || node.props.appearance === 'danger-link' ? 'danger-link' : 'link';

const trackListFor = (count, { hasLeading }) => {
    if (hasLeading) {
        if (count === 1) return ['3-4'];
        if (count === 2) return ['3', '4'];
        return ['2', '3', '4'];
    }
    if (count === 1) return ['3-4'];
    if (count === 2) return ['1-2', '3-4'];
    if (count === 3) return ['2', '3', '4'];
    return ['1', '2', '3', '4'];
};

/** Layout rounds a width to 1/64, so a label that exactly fits can measure a hair over. */
const ROUNDING = 0.02;

/** A footer this wide or narrower gives a lone action the full width. */
const NARROW_WIDTH = 400;

/**
 * Stacks the footer when an action needs more than its place in the one-row
 * layout, and puts it back in one row when every action fits. CSS cannot ask
 * whether a label fits, so this lays the footer out in one row, compares each
 * action's place with its natural width, and sets `data-stacked`. It all
 * happens before the browser paints. The height is held meanwhile, so a page
 * scrolled to its end stays put. Returns whether the layout changed.
 */
const stackToFit = (footer) => {
    const wasStacked = footer.hasAttribute('data-stacked');
    const widths = () => [...footer.children].map((action) => action.getBoundingClientRect().width);
    const { blockSize } = footer.style;
    footer.style.blockSize = getComputedStyle(footer).blockSize;
    footer.removeAttribute('data-stacked');
    footer.toggleAttribute('data-narrow', footer.getBoundingClientRect().width <= NARROW_WIDTH);
    const places = widths();
    footer.setAttribute('data-measuring', '');
    const needs = widths();
    footer.removeAttribute('data-measuring');
    footer.style.blockSize = blockSize;
    const isStacked = needs.some((need, index) => need > places[index] + ROUNDING);
    footer.toggleAttribute('data-stacked', isStacked);
    return isStacked !== wasStacked;
};

/**
 * Fits the footer after every render, and again when its width or the drawn
 * width of a label changes, which a late font or a new text size also does.
 */
const useStackToFit = (ref) => {
    useLayoutEffect(() => {
        const footer = ref.current;
        stackToFit(footer);
        if (typeof ResizeObserver === 'undefined') return undefined;
        let frame;
        const observer = new ResizeObserver(() => {
            if (!stackToFit(footer)) return;
            // A new layout resizes what is watched. Watching again from the next frame keeps that from reading as a resize loop.
            observer.disconnect();
            frame = requestAnimationFrame(watch);
        });
        const watch = () => [footer, ...footer.querySelectorAll('.plus-btn-text')].forEach((el) => observer.observe(el));
        watch();
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    });
};

/**
 * FooterActions — 4-track footer layout for Modal, Panel and a multi-step task's footer.
 *
 * Divides the footer into 4 equal tracks separated by `--inline-md`. Every
 * filled action button is cloned at `spacing="spacious"` (48) with
 * `shouldFitContainer`, unless it sets its own spacing: the Frame footer of a
 * multi-step task passes `spacing="default"` (32). A leading action hugs the left edge without taking a
 * filled track and is always drawn as a link (`link`, or `danger-link` for a
 * destructive one), and footers up to 400 wide give a single action the full
 * width. If a
 * label needs more room, actions stack: the leading action on its
 * own row at the start, then the filled ones at full width, the last two
 * sharing a row in halves when both labels fit there.
 */
export const FooterActions = ({
    leadingAction,
    className,
    style,
    children,
    ref,
    'data-probe': probe = 'footer',
    ...props
}) => {
    const footer = useRef(null);
    useStackToFit(footer);

    const items = React.Children.toArray(children).filter(React.isValidElement);
    const explicitLeading = leadingAction;
    const implicitLeading =
        !explicitLeading && items.length >= 2 && isLeadingNode(items[0], items.length)
            ? items[0]
            : null;
    const leadingNode = explicitLeading ?? implicitLeading;
    const filledNodes = implicitLeading ? items.slice(1) : items;

    const filledCount = filledNodes.length;
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' && filledCount > 3) {
            console.warn(
                `FooterActions: received ${filledCount} filled action buttons; the 4-track footer layout supports at most 3 filled buttons.`
            );
        }
    }, [filledCount]);

    const hasLeading = Boolean(leadingNode);
    const tracks = trackListFor(filledNodes.length, { hasLeading });
    const leadingSingleTrack = hasLeading && filledNodes.length >= 3;

    return (
        <div
            className={clsx('plus-footer-actions', className)}
            data-probe={probe}
            style={style}
            {...props}
            {...mergeProps({ ref: footer }, { ref })}
        >
            {React.isValidElement(leadingNode)
                ? React.cloneElement(leadingNode, {
                      appearance: leadingAppearance(leadingNode),
                      spacing: leadingNode.props.spacing ?? 'spacious',
                      shouldFitContainer: false,
                      className: clsx(
                          leadingNode.props.className,
                          'plus-footer-actions__leading',
                          leadingSingleTrack && 'plus-footer-actions__leading--single'
                      ),
                  })
                : leadingNode}
            {filledNodes.map((node, index) => {
                const track = tracks[index];
                return React.cloneElement(node, {
                    spacing: node.props.spacing ?? 'spacious',
                    shouldFitContainer: true,
                    className: clsx(
                        node.props.className,
                        track && `plus-footer-actions__track-${track}`
                    ),
                });
            })}
        </div>
    );
};

FooterActions.propTypes = {
    /** Optional leading action hugging the left content edge without taking a filled track. It is drawn as a `link`, or a `danger-link` when it is a `danger` action. */
    leadingAction: PropTypes.node,
    /** Filled action buttons placed across the 4 tracks. */
    children: PropTypes.node,
    /** Extra class names added to the footer grid container. */
    className: PropTypes.string,
    /** Inline style overrides on the footer grid container. */
    style: PropTypes.object,
};

export default FooterActions;
