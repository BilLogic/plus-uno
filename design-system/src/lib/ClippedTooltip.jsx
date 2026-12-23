import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import Tooltip from '@/components/messaging/Tooltip';
import { useIsTruncated } from './useIsTruncated';

/**
 * Tooltip props that make clipped plain text a toggletip in place while
 * `clipped`, and keep it one while focused after it fits again, so focus is
 * never dropped. For a caller that measures its own text, such as Tag.
 *
 * @param {boolean} clipped - the text is clipped and has a tip to show
 * @returns {{ toggleable: 'in-place'|false, onFocus: Function, onBlur: Function }}
 */
export const useInPlaceToggletip = (clipped) => {
    const [focused, setFocused] = useState(false);
    return {
        toggleable: clipped || focused ? 'in-place' : false,
        // Its own focus only: React's focus events bubble, and clipped text can sit inside other clipped text.
        onFocus: (event) => { if (event.target === event.currentTarget) setFocused(true); },
        onBlur: (event) => { if (event.target === event.currentTarget) setFocused(false); },
    };
};

/**
 * The one way clipped text gets its full text: a Tooltip that is on only while
 * the text is clipped, never the browser `title`.
 *
 * The tooltip goes on the element the render prop returns, and `measureRef`
 * goes on the element that ellipsizes. A control (a button, a link, a sort
 * header) carries the tooltip on itself and adds no tab stop.
 *
 * `plainText` is for text that is not inside a control. While it is clipped,
 * the element becomes a toggletip in place (`Tooltip toggleable="in-place"`):
 * a button named by its own text, so a keyboard user lands on something that
 * says what it is. Enter or Space opens the tip; a pointer press goes on to the
 * row or card around it, and hover shows the tip. Text that fits stays plain
 * text with no tab stop, and text that stops being clipped while focused stays
 * a button until focus leaves it.
 *
 * Nothing is wrapped or remounted as the text is clipped or not, so its box
 * and the element a person is focused on stay as they are when the page resizes.
 *
 * @param {object} props
 * @param {React.ReactNode} props.text - the full text, shown while clipped; an empty string leaves the tooltip off
 * @param {React.ReactNode} [props.textWhenFits] - shown even while the text fits, for a control that has a tooltip of its own, such as a sort action
 * @param {'top'|'bottom'|'left'|'right'} [props.placement]
 * @param {boolean} [props.open] - holds the tooltip open, for a docs picture of the open state; leave it out to open on hover and focus
 * @param {unknown[]} [props.deps] - what changes the text's width besides a resize
 * @param {boolean} [props.plainText] - the text is not inside a control, so while clipped it becomes the toggletip itself
 * @param {(state: { measureRef: React.RefObject<Element>, truncated: boolean }) => React.ReactElement} props.children
 * @returns {JSX.Element}
 */
export const ClippedTooltip = ({ text, textWhenFits, placement, open, deps = [], plainText = false, children }) => {
    const measureRef = useRef(null);
    const truncated = useIsTruncated(measureRef, [text, ...deps]);
    const shown = truncated ? text : textWhenFits;
    const toggletip = useInPlaceToggletip(Boolean(shown));
    return (
        <Tooltip
            text={shown || ' '}
            placement={placement}
            open={open}
            trigger={shown ? ['hover', 'focus'] : []}
            {...(plainText ? toggletip : null)}
        >
            {children({ measureRef, truncated: Boolean(truncated && text) })}
        </Tooltip>
    );
};

ClippedTooltip.propTypes = {
    text: PropTypes.node,
    textWhenFits: PropTypes.node,
    placement: PropTypes.oneOf(['top', 'bottom', 'left', 'right']),
    open: PropTypes.bool,
    deps: PropTypes.array,
    plainText: PropTypes.bool,
    children: PropTypes.func.isRequired,
};

export default ClippedTooltip;
