import { useRef, useState } from 'react';

import { EXPERIMENTS, NOW, REPORTS, RESEARCHER_ACCOUNT, SPOT_CHECK } from './fixtures.js';
import { useResearch } from './useResearch.jsx';

/** The page's tabs, in order. */
export const TAB_VALUES = ['reports', 'agreement', 'experiments', 'configurations'];

/**
 * What a researcher does in Research, held above the page so it outlives
 * leaving the area: the open tab, the tabs already visited, the record another
 * tab asked for, and everything `useResearch` keeps (choices, drafts, ratings
 * and saves on their way).
 *
 * @param {object} options `useResearch`'s options, which default to the fixtures.
 * @param {string} [options.defaultTab] The tab it opens on.
 * @param {(tab: string) => void} [options.onTabChange] Called with the tab when it changes.
 */
export function useResearchSession({
    reports = REPORTS,
    experiments = EXPERIMENTS,
    sample = SPOT_CHECK,
    researcher = RESEARCHER_ACCOUNT.name,
    now = NOW,
    defaultTab = 'reports',
    onTabChange,
    ...callbacks
} = {}) {
    const [tab, setTab] = useState(defaultTab);
    // A tab is drawn from its first visit on, then kept, so its filters are there on the way back.
    const [visited, setVisited] = useState([defaultTab]);
    // A record asked for from another tab: which tab opens it, and a number that is new for each ask.
    const [ask, setAsk] = useState(null);
    const asks = useRef(0);

    const go = (next) => {
        setTab(next);
        setVisited((prev) => (prev.includes(next) ? prev : [...prev, next]));
        onTabChange?.(next);
    };
    const openIn = (next, id) => {
        asks.current += 1;
        setAsk({ tab: next, id, at: asks.current });
        go(next);
    };
    const openRun = (id) => openIn('experiments', id);
    const research = useResearch({ ...callbacks, reports, experiments, sample, researcher, now, onOpenRun: openRun });

    return {
        research,
        tab,
        visited,
        go,
        askFor: (name) => (ask?.tab === name ? ask : undefined),
        /** The ask was met: coming back to the area does not open the record again. */
        clearAsk: () => setAsk(null),
        openRun,
        openReport: (id) => openIn('reports', id),
    };
}

export default useResearchSession;
