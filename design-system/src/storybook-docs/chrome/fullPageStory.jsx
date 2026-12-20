import { useLayoutEffect, useSyncExternalStore } from 'react';
import PropTypes from 'prop-types';

let openCount = 0;
const listeners = new Set();
const adjustOpenCount = (by) => {
    openCount += by;
    listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/** Whether a story context is a full page (`parameters.fullPage`) open on its own, not on a docs page. */
export const isFullPageStory = ({ viewMode, parameters } = {}) => viewMode === 'story' && !!parameters?.fullPage;

/**
 * Says that a full-page story is open on its own, for as long as it is mounted.
 * The docs' floating button is mounted once outside every story and covers the
 * screen's bottom-right corner, so it reads this and steps aside.
 */
export const FullPageStory = ({ active, children }) => {
    useLayoutEffect(() => {
        if (!active) return undefined;
        adjustOpenCount(1);
        return () => adjustOpenCount(-1);
    }, [active]);
    return children;
};

FullPageStory.propTypes = { active: PropTypes.bool.isRequired, children: PropTypes.node.isRequired };

/** Whether a full-page story is open on its own. */
export const useFullPageStory = () => useSyncExternalStore(subscribe, () => openCount > 0);
