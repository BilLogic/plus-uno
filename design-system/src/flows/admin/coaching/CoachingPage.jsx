import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Flag, FlagGroup, Icon, Sidebar, StatusTag, Tabs } from '@/components';
import {
    Frame,
    Page,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelDownAction,
    PanelFooter,
    PanelHeader,
    PanelOverlay,
    PanelSubheader,
    PanelUpAction,
} from '@/templates';

import FlagsTable, { visibleRecordings } from './FlagsTable.jsx';
import { DEFAULT_FILTERS, INBOX_COUNT, SUPERVISOR_ACCOUNT, SUPERVISOR_SIDEBAR_GROUPS } from './fixtures.js';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators', 'Notifications', 'Common actions'];

/** The Coaching tabs. Only Flags is built; the others report a press and stay on Flags. */
export const COACHING_TABS = [
    { key: 'flags', label: 'Flags' },
    { key: 'highlights', label: 'Highlights' },
    { key: 'feedback', label: 'Feedback' },
    { key: 'debrief', label: 'Debrief' },
];

const subtle = { color: 'var(--ds-text-subtle)' };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * A recording's quick look, floating over the right edge of the list: its
 * session, the first flagged moment with its severity, area and time, how
 * many flags follow, and Review recording. Previous and Next step through the
 * list as it is filtered.
 */
const RecordingPanel = ({ recording, onPrevious, onNext, onClose, onReview }) => {
    const more = recording.flags - 1;
    return (
        <PanelContainer>
            <PanelHeader
                title={recording.tutor}
                actions={(
                    <>
                        <PanelUpAction onClick={onPrevious} isDisabled={!onPrevious} />
                        <PanelDownAction onClick={onNext} isDisabled={!onNext} />
                        <PanelCloseAction onClick={onClose} />
                    </>
                )}
            />
            <PanelSubheader>
                <span className="body-sm" style={subtle}>
                    {`Session ${recording.session} · flagged ${recording.flagged} · ${plural(recording.flags, 'flag')}`}
                </span>
            </PanelSubheader>
            <PanelBody>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <StatusTag appearance={recording.severity === 'High' ? 'danger' : 'neutral'}>{recording.severity}</StatusTag>
                            <span className="body-sm">{recording.area}</span>
                            <span className="body-sm" style={{ ...subtle, fontVariantNumeric: 'tabular-nums' }}>{recording.at}</span>
                        </div>
                        <p className="body-default" style={{ margin: 0 }}>{recording.moment}</p>
                    </div>
                    <p className="body-sm" style={{ margin: 0, ...subtle }}>
                        {more > 0
                            ? `${plural(more, 'more flag')} in this recording. You decide them in order in the full review.`
                            : 'The only flag in this recording.'}
                    </p>
                </div>
            </PanelBody>
            <PanelFooter>
                <Button appearance="primary" text="Review recording" onClick={() => onReview?.(recording)} />
            </PanelFooter>
        </PanelContainer>
    );
};

RecordingPanel.propTypes = {
    recording: PropTypes.object.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
    onReview: PropTypes.func,
};

/**
 * Admin › Coaching, Flags: the recordings the AI flagged in the supervisor's
 * scope, to decide one by one. A recording opens in a floating Panel over the
 * list; Start reviewing and Review recording report the recording and open
 * nothing yet. Filters, search and the open recording live in memory.
 */
export const CoachingPageBody = ({
    recordings = [],
    decided = [],
    totals,
    today,
    status = 'ready',
    defaultFilters,
    defaultSearch = '',
    defaultOpenId = null,
    onTabChange,
    onFilterChange,
    onSearchChange,
    onOpenRecording,
    onReviewRecording,
    onStartReviewing,
    onExport,
    onRetry,
    host,
}) => {
    const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS, ...defaultFilters }));
    const [search, setSearch] = useState(defaultSearch);
    const [openId, setOpenId] = useState(defaultOpenId);
    const [exported, setExported] = useState(false);
    const openerRef = useRef(null);

    const list = visibleRecordings({ recordings, decided }, filters, search);
    const openIndex = list.findIndex((r) => r.id === openId);
    const open = openIndex >= 0 && filters.status === 'To review' ? list[openIndex] : null;

    const openRecording = (recording) => {
        if (filters.status !== 'To review') return;
        openerRef.current = document.activeElement;
        setOpenId(recording.id);
        onOpenRecording?.(recording);
    };
    const step = (by) => {
        const next = list[openIndex + by];
        return next ? () => openRecording(next) : undefined;
    };

    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            {exported && (
                <FlagGroup position="top-end" containerPosition="absolute">
                    <Flag
                        id="coaching-export-flag"
                        appearance="normal"
                        icon={<Icon name="circle-check" color="success" />}
                        title="CSV exported"
                        onDismiss={() => setExported(false)}
                    >
                        Your scope, last 4 weeks.
                    </Flag>
                </FlagGroup>
            )}
            <Page
                header={(
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <h1 className="plus-template-page-title">Coaching</h1>
                        <p className="body-default" style={{ margin: 0, ...subtle }}>
                            Decide the moments the AI flagged in session recordings.
                        </p>
                    </div>
                )}
            >
                <Tabs activeKey="flags" onSelect={(key) => onTabChange?.(key)} aria-label="Coaching">
                    {COACHING_TABS.map((tab) => <Tabs.Tab key={tab.key} eventKey={tab.key}>{tab.label}</Tabs.Tab>)}
                    <Tabs.Panel eventKey="flags">
                        <FlagsTable
                            recordings={recordings}
                            decided={decided}
                            totals={totals}
                            today={today}
                            status={status}
                            filters={filters}
                            onFilterChange={(next) => {
                                setFilters(next);
                                onFilterChange?.(next);
                            }}
                            search={search}
                            onSearchChange={(next) => {
                                setSearch(next);
                                onSearchChange?.(next);
                            }}
                            openId={open?.id ?? null}
                            onOpenRecording={openRecording}
                            onReviewRecording={onReviewRecording}
                            onStartReviewing={onStartReviewing}
                            onExport={() => {
                                setExported(true);
                                onExport?.();
                            }}
                            onRetry={onRetry}
                        />
                    </Tabs.Panel>
                </Tabs>
            </Page>
            {host && (
                <PanelOverlay
                    isOpen={Boolean(open)}
                    onOpenChange={(next) => { if (!next) setOpenId(null); }}
                    placement="end"
                    label={open?.tutor ?? 'Recording'}
                    container={host}
                    triggerRef={openerRef}
                >
                    {open && (
                        <RecordingPanel
                            recording={open}
                            onPrevious={step(-1)}
                            onNext={step(1)}
                            onClose={() => setOpenId(null)}
                            onReview={onReviewRecording}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

CoachingPageBody.propTypes = {
    /** Recordings still to review, in every scope. Stories pass fixtures; never defaults to them. */
    recordings: FlagsTable.propTypes.recordings,
    /** Recordings already decided, in every scope. */
    decided: FlagsTable.propTypes.decided,
    /** How many recordings each Status holds across every scope: `{ open, decided }`. */
    totals: FlagsTable.propTypes.totals,
    /** Today's date, `{ short, long }`: a flag from today is New. */
    today: FlagsTable.propTypes.today,
    /** Whether the Flags list is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Filters the page opens with; anything left out is To review, Mine, all areas and severities. */
    defaultFilters: PropTypes.object,
    /** The tutor search the page opens with. */
    defaultSearch: PropTypes.string,
    /** The recording open in the Panel when the page opens. */
    defaultOpenId: PropTypes.string,
    /** Called with a tab's key when Highlights, Feedback or Debrief is pressed; they are not built yet. */
    onTabChange: PropTypes.func,
    /** Called with every filter when one changes. */
    onFilterChange: PropTypes.func,
    /** Called with the tutor search as it is typed. */
    onSearchChange: PropTypes.func,
    /** Called with a recording when it opens in the Panel. */
    onOpenRecording: PropTypes.func,
    /** Called with a recording when its full review is asked for; nothing opens yet. */
    onReviewRecording: PropTypes.func,
    /** Called with the oldest High recording when Start reviewing is pressed; nothing opens yet. */
    onStartReviewing: PropTypes.func,
    /** Called when Export as CSV is chosen. */
    onExport: PropTypes.func,
    /** Called when Try again is pressed after the list failed to load. */
    onRetry: PropTypes.func,
    /** The positioned element the Panel floats in. */
    host: PropTypes.object,
};

/** Admin › Coaching in its own Frame, with the supervisor Sidebar on Coaching. */
const CoachingPage = ({ account = SUPERVISOR_ACCOUNT, inboxCount = INBOX_COUNT, onInbox = () => {}, ...props }) => {
    const [host, setHost] = useState(null);
    return (
        <div ref={setHost} style={{ position: 'relative', blockSize: '100%' }}>
            <Frame
                sidebar={(
                    <Sidebar
                        storageKey={null}
                        groups={SUPERVISOR_SIDEBAR_GROUPS}
                        activeId="coaching"
                        account={account}
                        inboxCount={inboxCount}
                        onInbox={onInbox}
                    />
                )}
            >
                <CoachingPageBody host={host} {...props} />
            </Frame>
        </div>
    );
};

CoachingPage.propTypes = {
    ...CoachingPageBody.propTypes,
    /** The signed-in supervisor. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** Unread inbox count for the bell. */
    inboxCount: PropTypes.number,
    /** Called when the Sidebar's bell is pressed. */
    onInbox: PropTypes.func,
};

export default CoachingPage;
