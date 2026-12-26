import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Frame, Sidebar } from '@/components';

import AiAccuracyView from './AiAccuracyView.jsx';
import { INBOX_COUNT, RESEARCHER_ACCOUNT, researchSidebarGroups } from './fixtures.js';
import useResearchSession, { TAB_VALUES } from './useResearchSession.js';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Forms', 'Notifications'];

export { RESEARCH_FLAGS } from './AiAccuracyView.jsx';

/**
 * Research › AI accuracy: where a researcher sees how often supervisors agree
 * with the compliance AI and tries changes to it. Reports is what supervisors
 * say it gets wrong; Agreement how often they agree, by area; Experiments each
 * change tried; Configurations what each run was made of.
 *
 * The page keeps what was changed, so a draft made from a report shows in
 * Experiments, its Flag stays through a change of tab, and the Sidebar's count
 * of new reports follows. A record that belongs to another tab opens there.
 * Everything is read from the fixtures into memory and reported through
 * callbacks.
 */
const AiAccuracyPage = ({
    reports,
    experiments,
    sample,
    now,
    account = RESEARCHER_ACCOUNT,
    inboxCount = INBOX_COUNT,
    defaultTab,
    onTabChange,
    onSettleReport,
    onCreateExperiment,
    onEditExperiment,
    onDiscardExperiment,
    onRate,
    onInbox = () => {},
    ...view
}) => {
    const [host, setHost] = useState(null);
    const session = useResearchSession({
        reports, experiments, sample, researcher: account.name, now, defaultTab, onTabChange,
        onSettleReport, onCreateExperiment, onEditExperiment, onDiscardExperiment, onRate,
    });
    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={researchSidebarGroups(session.research.newReports)}
                            activeId="ai-accuracy"
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                        />
                    )}
                >
                    <AiAccuracyView {...view} session={session} host={host} />
                </Frame>
            </div>
        </div>
    );
};

AiAccuracyPage.propTypes = {
    /** The tab it opens on. */
    defaultTab: PropTypes.oneOf(TAB_VALUES),
    /** Called with the tab when it changes. */
    onTabChange: PropTypes.func,
    /** Every report from supervisors, open and closed. Defaults to the fixtures'. */
    reports: PropTypes.arrayOf(PropTypes.object),
    /** What supervisors decided, by configuration, week and area. Defaults to the fixtures'. */
    decisions: PropTypes.arrayOf(PropTypes.object),
    /** By configuration and week, how many violations had their severity changed. */
    severity: PropTypes.arrayOf(PropTypes.object),
    /** Every experiment. Defaults to the fixtures'. */
    experiments: PropTypes.arrayOf(PropTypes.object),
    /** Last week's random sample of decided flags. Defaults to the fixtures' ten, two of them rated. */
    sample: PropTypes.arrayOf(PropTypes.object),
    /** The areas the AI flags. */
    areas: PropTypes.arrayOf(PropTypes.string),
    /** The Mondays with decided flags, oldest first. */
    weeks: PropTypes.arrayOf(PropTypes.string),
    /** What a supervisor wrote about an area last week, by area. */
    notes: PropTypes.object,
    /** Who can review an experiment. */
    reviewers: PropTypes.arrayOf(PropTypes.string),
    /** The moment it is, in local time. */
    now: PropTypes.string,
    /** Whether the page's records are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
    /** The signed-in researcher. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** Unread count on the Sidebar's bell. */
    inboxCount: PropTypes.number,
    /** How Reports opens: any of its `default` props. */
    reportsView: PropTypes.object,
    /** How Agreement opens: any of its `default` props. */
    agreementView: PropTypes.object,
    /** How Experiments opens: any of its `default` props. */
    experimentsView: PropTypes.object,
    /** Called with the report and `close`, `watch`, `unwatch` or `reopen` once it holds: when its Flag's time ends, the Flag is dismissed or the page is left. A promise that fails puts it back and says so. */
    onSettleReport: PropTypes.func,
    /** Called with an experiment's form, and the report it came from. It may resolve to `{ id }`, the number the server gave it. A promise that fails keeps the form and says so. */
    onCreateExperiment: PropTypes.func,
    /** Called with a draft and its changed form. */
    onEditExperiment: PropTypes.func,
    /** Called with a draft once discarding it holds. */
    onDiscardExperiment: PropTypes.func,
    /** Called with a sampled flag and `{ rating, note }`. A promise that fails puts the flag back in the sample and says so. */
    onRate: PropTypes.func,
    /** Called with a sampled flag, to open its recording at that moment. */
    onOpenMoment: PropTypes.func,
    /** The Sidebar's bell. */
    onInbox: PropTypes.func,
};

export default AiAccuracyPage;
