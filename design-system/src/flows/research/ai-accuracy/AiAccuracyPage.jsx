import React, { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { FlagGroup, Frame, Heading, Page, PageHeader, Sidebar, Tabs } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import { BESIDE_PANEL } from '../../admin/sessions/panelPieces.jsx';
import { ALL_AREAS, LIVE, totalOf } from './accuracyModel.js';
import AgreementTable from './AgreementTable.jsx';
import ConfigurationsTable from './ConfigurationsTable.jsx';
import ExperimentsTable from './ExperimentsTable.jsx';
import {
    AREA_NOTES, AREAS, DECISIONS, EXPERIMENTS, INBOX_COUNT, NOW, REPORTS, RESEARCHER_ACCOUNT, researchSidebarGroups, REVIEWERS, SEVERITY, SPOT_CHECK, WEEKS,
} from './fixtures.js';
import ReportsTable from './ReportsTable.jsx';
import { useResearch } from './useResearch.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Forms', 'Notifications'];

/** Test id of the page's Flags. */
export const RESEARCH_FLAGS = 'research-flags';

/** The Flags over the page, whichever tab made them. Drawn from inside the Page, whose width it reads. */
const PageFlags = ({ flags, hasPanel }) => {
    const isNarrow = usePageNarrow();
    return (
        <FlagGroup
            position="top-end"
            data-testid={RESEARCH_FLAGS}
            // On a narrow page the Panel leaves no room beside it: the Flags sit over its top.
            style={hasPanel && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
            flags={flags}
        />
    );
};

PageFlags.propTypes = {
    flags: PropTypes.arrayOf(PropTypes.object).isRequired,
    hasPanel: PropTypes.bool,
};

const HEADER = (
    <PageHeader
        disableTitleStyles
        title={(
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <Heading size="xxl">AI accuracy</Heading>
                <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                    How often supervisors agree with the compliance AI, and what we change to improve it.
                </p>
            </div>
        )}
    />
);

/** The page's tabs, in order. */
const TABS = [
    { value: 'reports', label: 'Reports' },
    { value: 'agreement', label: 'Agreement' },
    { value: 'experiments', label: 'Experiments' },
    { value: 'configurations', label: 'Configurations' },
];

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
    reports = REPORTS,
    decisions = DECISIONS,
    severity = SEVERITY,
    experiments = EXPERIMENTS,
    sample = SPOT_CHECK,
    areas = AREAS,
    weeks = WEEKS,
    notes = AREA_NOTES,
    reviewers = REVIEWERS,
    now = NOW,
    status = 'ready',
    onRetry,
    account = RESEARCHER_ACCOUNT,
    inboxCount = INBOX_COUNT,
    defaultTab = 'reports',
    onTabChange,
    reportsView,
    agreementView,
    experimentsView,
    onSettleReport,
    onCreateExperiment,
    onEditExperiment,
    onDiscardExperiment,
    onRate,
    onOpenMoment,
    onInbox = () => {},
}) => {
    const [host, setHost] = useState(null);
    const [tab, setTab] = useState(defaultTab);
    // A tab is drawn from its first visit on, then kept, so its filters are there on the way back.
    const [visited, setVisited] = useState([defaultTab]);
    // A record asked for from another tab: which tab opens it, and a number that is new for each ask.
    const [ask, setAsk] = useState(null);
    const asks = useRef(0);
    const [openPanels, setOpenPanels] = useState({});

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
    const askFor = (name) => (ask?.tab === name ? ask : undefined);
    const openRun = (id) => openIn('experiments', id);
    const openReport = (id) => openIn('reports', id);

    const research = useResearch({
        reports, experiments, sample, researcher: account.name, now,
        onSettleReport, onCreateExperiment, onEditExperiment, onDiscardExperiment, onRate, onOpenRun: openRun,
    });

    const lastWeek = weeks[weeks.length - 1];
    const weekOf = useMemo(() => {
        const live = decisions.filter((d) => d.configuration === LIVE && d.week === lastWeek);
        return (area) => (area === ALL_AREAS ? totalOf(live) : live.find((d) => d.area === area) ?? totalOf([]));
    }, [decisions, lastWeek]);

    const report = useCallback((name, isOpen) => setOpenPanels((prev) => (Boolean(prev[name]) === isOpen ? prev : { ...prev, [name]: isOpen })), []);
    const reporters = useRef({});
    TABS.forEach(({ value }) => { reporters.current[value] ??= (isOpen) => report(value, isOpen); });
    const shared = (name) => ({ research, panelContainer: host, isActive: tab === name, onPanelOpenChange: reporters.current[name], status, onRetry });

    const content = {
        reports: () => (
            <ReportsTable {...reportsView} {...shared('reports')} weekOf={weekOf} areas={areas} reviewers={reviewers} openRequest={askFor('reports')} onOpenRun={openRun} />
        ),
        agreement: () => (
            <AgreementTable
                {...agreementView}
                {...shared('agreement')}
                decisions={decisions}
                severity={severity}
                areas={areas}
                weeks={weeks}
                notes={notes}
                onOpenReport={openReport}
                onOpenMoment={onOpenMoment}
            />
        ),
        experiments: () => (
            <ExperimentsTable
                {...experimentsView}
                {...shared('experiments')}
                weekOf={weekOf}
                areas={areas}
                reviewers={reviewers}
                openRequest={askFor('experiments')}
                onOpenReport={openReport}
            />
        ),
        configurations: () => <ConfigurationsTable research={research} onOpenRun={openRun} status={status} onRetry={onRetry} />,
    };

    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={researchSidebarGroups(research.reports.filter((r) => r.status === 'new' && !r.runId).length)}
                            activeId="ai-accuracy"
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                        />
                    )}
                >
                    <Page header={HEADER}>
                        <Tabs value={tab} onValueChange={go} aria-label="AI accuracy views">
                            {TABS.map(({ value, label }) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
                            {TABS.map(({ value }) => (
                                <Tabs.Panel key={value} value={value} keepMounted style={{ inlineSize: '100%' }}>
                                    {/* Tabs aligns its children to the start, so the content asks for the full width, a page stack under the tabs. */}
                                    <div style={{ inlineSize: '100%', paddingBlockStart: 'var(--page-stack-md)' }}>
                                        {host && visited.includes(value) && content[value]()}
                                    </div>
                                </Tabs.Panel>
                            ))}
                        </Tabs>
                        {host && research.flags.length > 0 && createPortal(<PageFlags flags={research.flags} hasPanel={Boolean(openPanels[tab])} />, host)}
                    </Page>
                </Frame>
            </div>
        </div>
    );
};

AiAccuracyPage.propTypes = {
    /** The tab it opens on. */
    defaultTab: PropTypes.oneOf(TABS.map(({ value }) => value)),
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
