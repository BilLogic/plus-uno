import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { FlagGroup, Heading, Page, PageHeader, Tabs } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import { BESIDE_PANEL } from '../../admin/sessions/panelPieces.jsx';
import { ALL_AREAS, LIVE, totalOf } from './accuracyModel.js';
import AgreementTable from './AgreementTable.jsx';
import ConfigurationsTable from './ConfigurationsTable.jsx';
import ExperimentsTable from './ExperimentsTable.jsx';
import { AREA_NOTES, AREAS, DECISIONS, REVIEWERS, SEVERITY, WEEKS } from './fixtures.js';
import ReportsTable from './ReportsTable.jsx';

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
 * AI accuracy without its Frame and Sidebar: the page, its Panels and its Flags,
 * fed by `useResearchSession`. The app draws it inside its own Frame.
 *
 * Leaving it sends the choices that still wait for their Flags to end. One that
 * fails then is told on the way back.
 */
export const AiAccuracyView = ({
    session,
    host,
    decisions = DECISIONS,
    severity = SEVERITY,
    areas = AREAS,
    weeks = WEEKS,
    notes = AREA_NOTES,
    reviewers = REVIEWERS,
    status = 'ready',
    onRetry,
    reportsView,
    agreementView,
    experimentsView,
    onOpenMoment,
}) => {
    const { research, tab, visited, go, askFor, openRun, openReport } = session;
    const [openPanels, setOpenPanels] = useState({});

    const latest = useRef(session);
    latest.current = session;
    useEffect(() => () => {
        latest.current.research.sendWaiting();
        latest.current.clearAsk();
    }, []);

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
    );
};

AiAccuracyView.propTypes = {
    /** What `useResearchSession` returns. */
    session: PropTypes.object.isRequired,
    /** The positioned element the Panels and the Flags float over. Nothing is drawn in the tabs until it is there. */
    host: PropTypes.object,
    /** What supervisors decided, by configuration, week and area. Defaults to the fixtures'. */
    decisions: PropTypes.arrayOf(PropTypes.object),
    /** By configuration and week, how many violations had their severity changed. */
    severity: PropTypes.arrayOf(PropTypes.object),
    /** The areas the AI flags. */
    areas: PropTypes.arrayOf(PropTypes.string),
    /** The Mondays with decided flags, oldest first. */
    weeks: PropTypes.arrayOf(PropTypes.string),
    /** What a supervisor wrote about an area last week, by area. */
    notes: PropTypes.object,
    /** Who can review an experiment. */
    reviewers: PropTypes.arrayOf(PropTypes.string),
    /** Whether the page's records are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
    /** How Reports opens: any of its `default` props. */
    reportsView: PropTypes.object,
    /** How Agreement opens: any of its `default` props. */
    agreementView: PropTypes.object,
    /** How Experiments opens: any of its `default` props. */
    experimentsView: PropTypes.object,
    /** Called with a sampled flag, to open its recording at that moment. */
    onOpenMoment: PropTypes.func,
};

export default AiAccuracyView;
