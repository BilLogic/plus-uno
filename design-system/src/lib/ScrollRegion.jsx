import React from 'react';
import PropTypes from 'prop-types';
import { ScrollArea, ScrollAreaViewport } from '@ui-sdk/react/scroll-area';

// No box around the scrolling element: it stays its parent's own child, flex or grid item.
const noBox = ({ children }) => children;

/**
 * A box that scrolls, on ui-sdk's scroll area with the browser's own
 * scrollbars. Its class sets `overflow`, so a region can scroll one way only.
 * It is a tab stop while it scrolls and holds nothing a person can
 * Tab to; otherwise Tab goes to what is inside, and the arrow keys scroll it
 * from there. Internal: a page uses the container that owns the region, or
 * `ScrollBar`.
 *
 * @param {object} props what the scrolling element takes, its `ref` included
 * @param {string} [props.as] the element to render
 * @param {object} [props.scrollingProps] more props for the element, only while it scrolls: a role and a name
 * @param {boolean} [props.ownTabStop] keeps the tab stop beside the controls inside, for content that uses the
 *   arrow keys for something else
 */
export const ScrollRegion = ({
    as: Tag = 'div', scrollingProps, ownTabStop = false, children, ...props
}) => (
    <ScrollArea render={noBox}>
        <ScrollAreaViewport
            {...props}
            // ui-sdk leaves a `tabindex` it finds on the element alone.
            tabIndex={ownTabStop ? -1 : props.tabIndex}
            render={({ style, ...sdkProps }, { overflowX, overflowY }) => {
                // ui-sdk scrolls both ways inline, and hides the scrollbar until the page has loaded.
                const { overflow, scrollbarWidth, ...rest } = style ?? {};
                const scrolls = overflowX || overflowY;
                const stop = ownTabStop && scrolls ? { tabIndex: 0 } : null;
                return <Tag {...sdkProps} {...stop} {...(scrolls ? scrollingProps : null)} style={rest} />;
            }}
        >
            {children}
        </ScrollAreaViewport>
    </ScrollArea>
);

ScrollRegion.propTypes = {
    as: PropTypes.elementType,
    scrollingProps: PropTypes.object,
    ownTabStop: PropTypes.bool,
    tabIndex: PropTypes.number,
    children: PropTypes.node,
};

export default ScrollRegion;
