import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Flag,
    FlagGroup,
    Heading,
    Icon,
    PageHeader,
    Sidebar,
    StatusTag,
    Frame,
    Page,
    PanelActionGroup,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelDownAction,
    PanelFooter,
    PanelHeader,
    PanelOverlay,
    PanelUpAction,
} from '@/components';

import { FrameOverlay, OverFrame } from '../../shared/FrameOverlay.jsx';
import GonePanel from '../../shared/GonePanel.jsx';
import { useGoneWhileOpen } from '../../shared/useGoneWhileOpen.js';
import FlagsTable, { formatDay, pageOf, visibleRecordings } from './FlagsTable.jsx';
import { DEFAULT_FILTERS, INBOX_COUNT, SUPERVISOR_ACCOUNT, SUPERVISOR_SIDEBAR_GROUPS } from './fixtures.js';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators', 'Notifications', 'Common actions'];

const subtle = { color: 'var(--ds-text-subtle)' };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const GONE_HEADER = 'This recording no longer needs a review';
const GONE_WHY = 'Another supervisor decided it.';

/** One fact of the recording's Panel: a quiet label above its value. */
const RecordingFact = ({ label, children }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
        <h3 className="body-sm" style={{ margin: 0, ...subtle }}>{label}</h3>
        <span className="body-default">{children}</span>
    </div>
);

RecordingFact.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

/**
 * A recording's quick look, floating over the right edge of the list: its
 * first flagged moment with its severity, area and time, its session, how many
 * flags it holds, and Review recording. Previous and Next step through the
 * list as it is filtered and sorted; when one runs out under focus, focus moves
 * to the other.
 */
const RecordingPanel = ({ recording, onPrevious, onNext, onClose, onReview }) => {
    const previousRef = useRef(null);
    const nextRef = useRef(null);
    const stepped = useRef(null);

    useLayoutEffect(() => {
        if (stepped.current === 'next' && !onNext) previousRef.current?.focus();
        if (stepped.current === 'previous' && !onPrevious) nextRef.current?.focus();
        stepped.current = null;
    }, [recording.id, onNext, onPrevious]);

    const step = (direction, go) => (go ? () => {
        stepped.current = direction;
        go();
    } : undefined);

    return (
        <PanelContainer>
            <PanelHeader
                title={recording.tutor}
                actions={<PanelCloseAction onClick={onClose} />}
            />
            <PanelBody>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <Heading size="sm" as="h3">{recording.moment}</Heading>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <StatusTag appearance={recording.severity === 'High' ? 'danger' : 'neutral'}>{recording.severity}</StatusTag>
                            <span className="body-sm" style={{ ...subtle, fontVariantNumeric: 'tabular-nums' }}>{`${recording.area}, at ${recording.at}`}</span>
                        </div>
                    </div>
                    <RecordingFact label="Session">{`${formatDay(recording.session)}, flagged ${formatDay(recording.flagged)}`}</RecordingFact>
                    <RecordingFact label="In this recording">
                        {recording.flags > 1 ? `${plural(recording.flags, 'flag')}, decided in order` : '1 flag'}
                    </RecordingFact>
                </div>
            </PanelBody>
            <PanelFooter>
                <PanelActionGroup>
                    <PanelUpAction ref={previousRef} onClick={step('previous', onPrevious)} disabled={!onPrevious} />
                    <PanelDownAction ref={nextRef} onClick={step('next', onNext)} disabled={!onNext} />
                </PanelActionGroup>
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
 * nothing yet. Filters, search, sort, page and the open recording live in
 * memory, held here so the Panel steps through the rows as the table shows
 * them. When another supervisor decides the open recording, the Panel says so
 * and leads back to the list.
 */
export const CoachingPageBody = ({
    recordings = [],
    decided = [],
    supervisor = '',
    scopes = {},
    scopeOptions = [],
    today,
    status = 'ready',
    defaultFilters,
    defaultSearch = '',
    defaultOpenId = null,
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
    const [sort, setSort] = useState({ key: undefined, order: 'none' });
    const data = { recordings, decided, supervisor };
    const [page, setPage] = useState(() => {
        const index = visibleRecordings(data, filters, defaultSearch).findIndex((r) => r.id === defaultOpenId);
        return pageOf(index);
    });
    const [openId, setOpenId] = useState(defaultOpenId);
    const [exported, setExported] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const openerIdRef = useRef(defaultOpenId);

    const list = visibleRecordings(data, filters, search, sort);
    const openIndex = list.findIndex((r) => r.id === openId);
    const open = openIndex >= 0 && filters.status === 'To review' ? list[openIndex] : null;

    // The open recording, once someone else decides it: the Panel says so until it is closed. A list on its way is no news.
    const gone = useGoneWhileOpen({
        open,
        index: openIndex,
        isGone: (r) => {
            if (filters.status !== 'To review' || r.id !== openId) return false;
            return status === 'ready' ? !recordings.some((other) => other.id === r.id) : null;
        },
        words: (r) => `${r.tutor}. ${GONE_HEADER}. ${GONE_WHY}`,
    });

    const tutorButton = (id) => (id ? rootRef.current?.querySelector(`[data-recording-id="${id}"]`) : null);

    // The opener is kept from the first open; stepping through the list does not replace it.
    const openRecording = (recording, trigger) => {
        if (filters.status !== 'To review') return;
        if (!open) {
            openerIdRef.current = recording.id;
            triggerRef.current = trigger ?? tutorButton(recording.id);
        }
        setOpenId(recording.id);
        onOpenRecording?.(recording);
    };

    const listTitle = () => {
        const title = rootRef.current?.querySelector('.plus-container-section-title') ?? null;
        if (title && !title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
        return title;
    };

    // Focus goes back to the row that opened the Panel, or, once that row is on another page, the row open now.
    // A recording that went has no row: the one in its place takes focus, or the list's title, whichever row opened it.
    const close = () => {
        const inPlace = () => tutorButton(list[Math.min(gone.index, list.length - 1)]?.id) ?? listTitle();
        const back = () => tutorButton(openerIdRef.current) ?? tutorButton(open?.id);
        triggerRef.current = (gone ? inPlace() : back()) ?? triggerRef.current;
        setOpenId(null);
    };

    const step = (by) => {
        const index = openIndex + by;
        const next = list[index];
        return next ? () => {
            setPage(pageOf(index));
            openRecording(next);
        } : undefined;
    };

    const changeSort = (next) => {
        setSort(next);
        const index = open ? visibleRecordings(data, filters, search, next).findIndex((r) => r.id === open.id) : -1;
        setPage(pageOf(index));
    };

    const header = (
        <PageHeader
            disableTitleStyles
            title={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <Heading size="xxl">Coaching</Heading>
                    <span className="body-default" style={subtle}>Decide the moments the AI flagged in session recordings.</span>
                </div>
            )}
        />
    );

    return (
        <div ref={rootRef} style={{ position: 'relative', blockSize: '100%' }}>
            {exported && (
                <OverFrame>
                    <FlagGroup position="top-end" containerPosition="absolute">
                        <Flag
                            id="coaching-export-flag"
                            appearance="normal"
                            icon={<Icon name="circle-check" color="success" />}
                            title="CSV exported"
                            onOpenChange={(open) => !open && setExported(false)}
                        >
                            {`${filters.scope === 'Mine' ? 'Your scope' : filters.scope}, last 4 weeks.`}
                        </Flag>
                    </FlagGroup>
                </OverFrame>
            )}
            <Page header={header}>
                <FlagsTable
                    recordings={recordings}
                    decided={decided}
                    supervisor={supervisor}
                    scopes={scopes}
                    scopeOptions={scopeOptions}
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
                    sort={sort}
                    onSortChange={changeSort}
                    page={page}
                    onPageChange={setPage}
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
            </Page>
            {host && (
                <PanelOverlay
                    open={Boolean(open || gone)}
                    onOpenChange={(next) => { if (!next) close(); }}
                    placement="end"
                    label={(open ?? gone?.record)?.tutor ?? 'Recording'}
                    container={host}
                    triggerRef={triggerRef}
                >
                    {open && (
                        <RecordingPanel
                            recording={open}
                            onPrevious={step(-1)}
                            onNext={step(1)}
                            onClose={close}
                            onReview={onReviewRecording}
                        />
                    )}
                    {gone && (
                        <GonePanel
                            title={gone.record.tutor}
                            icon="flag"
                            header={GONE_HEADER}
                            description={GONE_WHY}
                            backText="Back to recordings"
                            onClose={close}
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
    /** The signed-in supervisor: Mine is their scope. */
    supervisor: FlagsTable.propTypes.supervisor,
    /** Each supervisor's scope as a sentence names it, by supervisor. */
    scopes: FlagsTable.propTypes.scopes,
    /** The Scope filter's options, with their descriptions. */
    scopeOptions: FlagsTable.propTypes.scopeOptions,
    /** Today, `{ date, long }`: a flag from this day is New. */
    today: FlagsTable.propTypes.today,
    /** Whether the Flags list is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Filters the page opens with; anything left out is To review, Mine, all areas and severities. */
    defaultFilters: PropTypes.object,
    /** The tutor search the page opens with. */
    defaultSearch: PropTypes.string,
    /** The recording open in the Panel when the page opens. */
    defaultOpenId: PropTypes.string,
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
                <FrameOverlay.Provider value={host}>
                    <CoachingPageBody host={host} {...props} />
                </FrameOverlay.Provider>
            </Frame>
        </div>
    );
};

CoachingPage.propTypes = {
    ...CoachingPageBody.propTypes,
    /** The signed-in supervisor's account. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** Unread inbox count for the bell. */
    inboxCount: PropTypes.number,
    /** Called when the Sidebar's bell is pressed. */
    onInbox: PropTypes.func,
};

export default CoachingPage;
