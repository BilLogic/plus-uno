import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { FlagGroup, Frame, Heading, Page, PageHeader, Sidebar, Tabs } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import { FrameOverlay } from '../../shared/FrameOverlay.jsx';
import { BESIDE_PANEL } from '../sessions/panelPieces.jsx';
import DebriefView from './DebriefView.jsx';
import DebriefPresent, { presentSidebar, presentSteps } from './DebriefPresent.jsx';
import FeedbackView from './FeedbackView.jsx';
import FlagsQueue from './FlagsQueue.jsx';
import { coachingSidebarGroups, INBOX_COUNT, SUPERVISOR_ACCOUNT } from './fixtures.js';
import HighlightsView from './HighlightsView.jsx';
import RecordingReview, { reviewSidebar } from './RecordingReview.jsx';
import { useAdminCoaching } from './useAdminCoaching.js';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation', 'Indicators', 'Notifications', 'Common actions'];

/** The page's tabs, in order, each with the line under the page's title. */
const TABS = [
    { value: 'flags', label: 'Flags', line: 'Decide the moments the AI flagged in session recordings.' },
    { value: 'highlights', label: 'Highlights', line: 'Share good moments from recordings, once their tutors agree.' },
    { value: 'feedback', label: 'Feedback', line: 'Check what tutors are about to read, and follow up on it.' },
    { value: 'debrief', label: 'Debrief', line: 'Plan the weekly meeting with your leads.' },
];

/** The page's Flags, whichever tab made them. Drawn from inside the Page, whose width it reads. */
const PageFlags = ({ flags, hasPanel }) => {
    const isNarrow = usePageNarrow();
    return (
        <FlagGroup
            position="top-end"
            data-testid="coaching-flags"
            style={hasPanel && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
            flags={flags}
        />
    );
};

PageFlags.propTypes = { flags: PropTypes.arrayOf(PropTypes.object).isRequired, hasPanel: PropTypes.bool };

/**
 * Admin › Coaching: where a supervisor turns recordings into coaching. Flags
 * lists what the AI flagged, and opens each recording's review over the page;
 * Highlights holds good moments to share; Feedback the coach reviews about to
 * go out, and what became of earlier advice; Debrief the weekly meeting with
 * the leads, which can be presented from here.
 *
 * The page keeps every decision, so its Flag and Undo stay through a change of
 * tab, a decided recording leaves the queue, and the Sidebar's count follows. A
 * tab keeps its filters once it has been opened, and so does the queue behind a
 * review. Everything is read from the fixtures into memory and reported
 * through callbacks.
 */
export const CoachingPageBody = ({
    coaching,
    host,
    colleagues,
    scopes,
    scopeOptions,
    today,
    status = 'ready',
    onSidebarChange,
    defaultTab = 'flags',
    onTabChange,
    defaultReviewId = null,
    review: reviewProps,
    highlightsView,
    feedbackView,
    debriefView,
    defaultIsPresenting = false,
    defaultFilters,
    defaultSearch,
    defaultOpenId,
    onFilterChange,
    onSearchChange,
    onOpenRecording,
    onReviewRecording,
    onStartReviewing,
    onExport,
    onRetry,
    onAddHighlight,
    onOpenEscalation,
}) => {
    const { recordings, waiting, decided, supervisor, now, decisions, highlights, feedback, follow, debrief, reviewFor, isFinished } = coaching;
    const [tab, setTab] = useState(defaultTab);
    // A tab is drawn from its first visit on, then kept, so its filters and page are there on the way back.
    const [visited, setVisited] = useState([defaultTab]);
    const [openPanels, setOpenPanels] = useState({});
    // The review open over the page: its recording, its flag, and the recordings it goes through, as the list stood when it began.
    const [reviewing, setReviewing] = useState(() => {
        const first = recordings.find((r) => r.id === defaultReviewId);
        return first ? { id: first.id, flagId: reviewProps?.defaultFlagId, queue: recordings.filter((r) => r.supervisor === supervisor) } : null;
    });
    const [step, setStep] = useState(defaultIsPresenting ? presentSteps(debrief)[0].id : null);
    const others = colleagues ?? [...new Set(recordings.map((r) => r.supervisor))].filter((name) => name !== supervisor);

    const focusRow = useRef(null);
    const presentRef = useRef(null);
    const stopPresenting = () => {
        setStep(null);
        returnTo.current = 'present';
    };
    const returnTo = useRef(null);
    const startReview = (recording, queue) => {
        if (!recording) return;
        setReviewing({ id: recording.id, flagId: undefined, queue });
    };
    const leaveReview = () => {
        returnTo.current = reviewing.id;
        setReviewing(null);
    };
    useEffect(() => {
        if (reviewing || step !== null || returnTo.current === null) return;
        const back = returnTo.current;
        returnTo.current = null;
        if (back === 'present') presentRef.current?.focus();
        else focusRow.current?.(back);
    }, [reviewing, step]);

    // Given to someone else: the review goes on to the next recording, or back to the list after the last.
    const givenAway = reviewing && decisions.givenTo(reviewing.id);
    useEffect(() => {
        if (!givenAway) return;
        const left = reviewing.queue.filter((r) => !decisions.givenTo(r.id) && !isFinished(r));
        if (left.length > 0) setReviewing({ ...reviewing, id: left[0].id, flagId: undefined });
        else leaveReview();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the open one is given away
    }, [givenAway]);

    const go = (next) => {
        setTab(next);
        setVisited((prev) => (prev.includes(next) ? prev : [...prev, next]));
        onTabChange?.(next);
    };
    const report = useCallback((name, isOpen) => setOpenPanels((prev) => (Boolean(prev[name]) === isOpen ? prev : { ...prev, [name]: isOpen })), []);
    const reporters = useMemo(() => Object.fromEntries(TABS.map(({ value }) => [value, (isOpen) => report(value, isOpen)])), [report]);

    const isPresenting = step !== null;
    const isCovered = Boolean(reviewing) || isPresenting;
    const shared = (name) => ({ isActive: tab === name && !isCovered, onPanelOpenChange: reporters[name], status, onRetry });

    const content = {
        flags: () => (
            <FlagsQueue
                {...shared('flags')}
                host={host}
                focusRef={focusRow}
                recordings={waiting}
                decided={decided}
                supervisor={supervisor}
                scopes={scopes}
                scopeOptions={scopeOptions}
                today={today}
                defaultFilters={defaultFilters}
                defaultSearch={defaultSearch}
                defaultOpenId={defaultOpenId}
                onFilterChange={onFilterChange}
                onSearchChange={onSearchChange}
                onOpenRecording={onOpenRecording}
                onReviewRecording={(recording, queue) => {
                    onReviewRecording?.(recording);
                    startReview(recording, queue);
                }}
                onStartReviewing={(recording, queue) => {
                    onStartReviewing?.(recording);
                    startReview(recording, queue);
                }}
                onExport={(what) => {
                    decisions.note({ title: 'CSV exported', why: what });
                    onExport?.();
                }}
            />
        ),
        highlights: () => <HighlightsView {...highlightsView} {...shared('highlights')} panelContainer={host} held={highlights} onGoToFlags={() => go('flags')} />,
        feedback: () => <FeedbackView {...feedbackView} {...shared('feedback')} panelContainer={host} held={feedback} follow={follow} now={now} />,
        debrief: () => <DebriefView {...debriefView} status={status} onRetry={onRetry} held={debrief} presentRef={presentRef} onPresent={() => setStep(presentSteps(debrief)[0].id)} />,
    };

    const openRecording = reviewing ? reviewing.queue.find((r) => r.id === reviewing.id) : null;
    const review = openRecording ? reviewFor(openRecording) : null;
    const reviewFlags = review ? decisions.flagsOf(review) : [];
    const flagId = reviewFlags.some((f) => f.id === reviewing?.flagId) ? reviewing.flagId : reviewFlags[0]?.id;
    const queue = reviewing ? reviewing.queue.filter((r) => !decisions.givenTo(r.id)).map((r) => ({ id: r.id, tutor: r.tutor, isDone: isFinished(r) })) : [];
    const selectRecording = (id) => setReviewing((was) => ({ ...was, id, flagId: undefined }));
    const selectFlag = (id) => setReviewing((was) => ({ ...was, flagId: id }));

    const sidebar = () => {
        if (review) {
            return {
                inner: reviewSidebar({ recordings: queue, recordingId: review.id, flags: reviewFlags, isDecided: (f) => Boolean(decisions.decisionOf(f)), onSelectRecording: selectRecording }),
                activeId: flagId,
                onSelect: selectFlag,
                onBack: leaveReview,
            };
        }
        if (isPresenting) return { inner: presentSidebar(debrief, step), activeId: step, onSelect: setStep, onBack: stopPresenting };
        return null;
    };
    // Reported only when what the Sidebar shows has changed; its handlers read the newest render.
    const shownSidebar = sidebar();
    const latest = useRef(null);
    latest.current = shownSidebar;
    const words = JSON.stringify(shownSidebar);
    useEffect(() => {
        if (!latest.current) return undefined;
        const { inner, activeId } = latest.current;
        onSidebarChange?.({
            inner: { ...inner, ...(inner.switcher ? { switcher: { ...inner.switcher, onChange: (id) => latest.current?.inner.switcher?.onChange(id) } } : {}) },
            activeId,
            onSelect: (id) => latest.current?.onSelect(id),
            onBack: () => latest.current?.onBack(),
        });
        return () => onSidebarChange?.(null);
    }, [words, onSidebarChange]);

    return (
        <>
            {/* Kept behind a review or a presentation, so the list comes back as it was left. */}
            <div style={{ display: isCovered ? 'none' : 'block', inlineSize: '100%', blockSize: '100%' }}>
                <Page
                    header={(
                        <PageHeader
                            disableTitleStyles
                            title={(
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <Heading size="xxl">Coaching</Heading>
                                    <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{TABS.find(({ value }) => value === tab).line}</p>
                                </div>
                            )}
                        />
                    )}
                >
                    <Tabs value={tab} onValueChange={go} aria-label="Coaching views">
                        {TABS.map(({ value, label }) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
                        {TABS.map(({ value }) => (
                            <Tabs.Panel key={value} value={value} keepMounted style={{ inlineSize: '100%' }}>
                                <div style={{ inlineSize: '100%', paddingBlockStart: 'var(--page-stack-md)' }}>
                                    {visited.includes(value) && content[value]()}
                                </div>
                            </Tabs.Panel>
                        ))}
                    </Tabs>
                </Page>
            </div>
            {review && (
                <RecordingReview
                    {...reviewProps}
                    review={review}
                    recordings={queue}
                    decisions={decisions}
                    flagId={flagId}
                    supervisor={supervisor}
                    colleagues={others}
                    now={now}
                    onSelectFlag={selectFlag}
                    onSelectRecording={selectRecording}
                    onAddHighlight={async (recording, clip) => {
                        await onAddHighlight?.(recording, clip);
                        highlights.add(recording, clip);
                    }}
                    onOpenEscalation={onOpenEscalation}
                    onRetry={onRetry}
                    onBack={leaveReview}
                />
            )}
            {isPresenting && <DebriefPresent held={debrief} step={step} onStep={setStep} onClose={stopPresenting} />}
            {host && coaching.flags.length > 0 && createPortal(<PageFlags flags={coaching.flags} hasPanel={!isCovered && Boolean(openPanels[tab])} />, host)}
        </>
    );
};

/** Admin › Coaching in its own Frame, with the supervisor Sidebar on Coaching. */
const CoachingPage = ({ account = SUPERVISOR_ACCOUNT, inboxCount = INBOX_COUNT, onInbox = () => {}, ...props }) => {
    const [host, setHost] = useState(null);
    const [report, setReport] = useState(null);
    const coaching = useAdminCoaching(props);
    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
            <Frame
                sidebarDocked
                sidebar={(
                    <Sidebar
                        storageKey={null}
                        groups={coachingSidebarGroups(coaching.left)}
                        activeId="coaching"
                        account={account}
                        inboxCount={inboxCount}
                        onInbox={onInbox}
                        {...report}
                    />
                )}
            >
                <FrameOverlay.Provider value={host}>
                    <CoachingPageBody {...props} coaching={coaching} host={host} onSidebarChange={setReport} />
                </FrameOverlay.Provider>
            </Frame>
        </div>
    );
};

CoachingPageBody.propTypes = {
    /** What `useAdminCoaching` returns, kept by whoever outlives the page. */
    coaching: PropTypes.object.isRequired,
    /** The positioned element the Panel, the Modals and the Flags are drawn in. */
    host: PropTypes.object,
    /** Called with the inner Sidebar a review or a presentation needs, as Sidebar props, and with null once it is over. */
    onSidebarChange: PropTypes.func,
    /** Who else a recording can be given to. Everyone else in the recordings when left out. */
    colleagues: PropTypes.arrayOf(PropTypes.string),
    scopes: FlagsQueue.propTypes.scopes,
    scopeOptions: FlagsQueue.propTypes.scopeOptions,
    today: FlagsQueue.propTypes.today,
    /** Whether the page's records are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** The tab it opens on. */
    defaultTab: PropTypes.oneOf(TABS.map(({ value }) => value)),
    onTabChange: PropTypes.func,
    /** The recording whose review is open at first. */
    defaultReviewId: PropTypes.string,
    /** How a review opens: any of `RecordingReview`'s `default` props and states, `defaultFlagId`, and drafts or decisions made before. */
    review: PropTypes.object,
    /** How Highlights opens: any of its `default` props. */
    highlightsView: PropTypes.object,
    /** How Feedback opens: any of its `default` props. */
    feedbackView: PropTypes.object,
    /** How Debrief opens: any of `useDebrief`'s `defaults`. */
    debriefView: PropTypes.object,
    /** Opens with the debrief presented. */
    defaultIsPresenting: PropTypes.bool,
    defaultFilters: PropTypes.object,
    defaultSearch: PropTypes.string,
    /** The recording open in the Flags Panel at first. */
    defaultOpenId: PropTypes.string,
    onFilterChange: PropTypes.func,
    onSearchChange: PropTypes.func,
    onOpenRecording: PropTypes.func,
    /** Called with a recording when its review opens from the Panel. */
    onReviewRecording: PropTypes.func,
    /** Called with the oldest High recording when Start reviewing opens it. */
    onStartReviewing: PropTypes.func,
    onExport: PropTypes.func,
    onRetry: PropTypes.func,
    /** Saves a clip from a recording. A promise that fails keeps the Modal open. */
    onAddHighlight: PropTypes.func,
    /** Leads to the escalation a decision raised, in Sessions. */
    onOpenEscalation: PropTypes.func,
};

const { coaching: _coaching, host: _host, onSidebarChange: _onSidebarChange, ...bodyPropTypes } = CoachingPageBody.propTypes;

CoachingPage.propTypes = {
    ...bodyPropTypes,
    /** Recordings still to review, in every scope. Stories pass fixtures; never defaults to them. */
    recordings: FlagsQueue.propTypes.recordings,
    /** Recordings already decided, in every scope. */
    decided: FlagsQueue.propTypes.decided,
    /** Suggested and shared moments. Defaults to the fixtures'. */
    highlights: PropTypes.arrayOf(PropTypes.object),
    /** The coach reviews to check, by suggestion and tutor. Defaults to the fixtures'. */
    wraps: PropTypes.object,
    /** Advice given before, and whether it landed. Defaults to the fixtures'. */
    followUps: PropTypes.arrayOf(PropTypes.object),
    /** Last week's debrief actions. Defaults to the fixtures'. */
    lastWeek: PropTypes.arrayOf(PropTypes.object),
    /** This week's debrief points. Defaults to the fixtures'. */
    points: PropTypes.arrayOf(PropTypes.object),
    /** Who the debrief goes to. Defaults to the fixtures'. */
    leads: PropTypes.arrayOf(PropTypes.string),
    /** The signed-in supervisor: My tutors is their scope. */
    supervisor: PropTypes.string,
    /** The moment it is, in local time. */
    now: PropTypes.string,
    /** Saves a flag's decision. A promise that fails keeps the draft. */
    onDecideFlag: PropTypes.func,
    onUndoFlag: PropTypes.func,
    /** Gives a recording to another supervisor once its Flag's time ends. */
    onReassign: PropTypes.func,
    /** Called with a highlight and the places it goes, none for not a highlight, once its Flag's time ends. */
    onDecideHighlight: PropTypes.func,
    onUndoHighlight: PropTypes.func,
    /** Called with what was accepted once its Flag's time ends. */
    onSendWraps: PropTypes.func,
    /** Sends a lesson or a note. A promise that fails keeps the Modal open. */
    onFollowUp: PropTypes.func,
    /** Saves the debrief's draft. */
    onSaveDebrief: PropTypes.func,
    /** Sends the debrief to the leads. A promise that fails keeps the draft. */
    onSendDebrief: PropTypes.func,
    /** The signed-in supervisor's account. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** Unread inbox count for the bell. */
    inboxCount: PropTypes.number,
    onInbox: PropTypes.func,
};

export default CoachingPage;
