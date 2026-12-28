import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';

import {
    Button,
    CompetencyTag,
    EmptyState,
    Heading,
    Icon,
    PageHeader,
    ProgressTracker,
    RadioGroup,
    ScrollBar,
    Select,
    SectionMessage,
    Sidebar,
    Skeleton,
    StepStage,
    TextArea,
    VisuallyHidden,
    useBlockedSubmit,
} from '@/components';
import { useAnnounceLoaded } from '@/lib/useAnnounceLoaded';

import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import { focusStepTitle } from '../../shared/focusStepTitle.js';
import useSubmit from '../../toolkit/useSubmit.js';
import { ClipThumbnail } from './ClipCard.jsx';
import ClipTranscript from './ClipTranscript.jsx';
import ClipTrim from './ClipTrim.jsx';
import ClipVideo from './ClipVideo.jsx';
import { RECORDINGS } from './clipFixtures.js';
import { formatTime } from './clipTime.js';
import { firstWindow } from './clipTrim.js';
import { COMPETENCIES } from './fixtures.js';
import useClipClock from './useClipClock.js';
import './Clip.scss';
import { LoadFailed } from '../../shared/LoadFailed';

/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Empty', 'Loading', 'Common actions', 'Navigation'];

/** The screens: pick the moment, describe it, then sent. */
export const SUGGEST_SCREENS = ['pick', 'describe', 'sent'];

/** The most characters a reason takes: it stands on one or two lines under the clip. */
export const WHY_LIMIT = 120;

const STAGES = [
    { id: 'review', label: 'In review by a supervisor', status: 'current' },
    { id: 'approved', label: 'Approved for Clips', status: 'unvisited' },
    { id: 'published', label: 'Published in Clips', status: 'unvisited' },
];

const EMPTY = { recordingId: null, windows: {}, why: '', competency: null };

/** The step that picks a start and an end in one recording. Its video starts over with another recording. */
const PickMoment = ({ recording, win, onChange, trimRef }) => {
    const transcriptBox = useRef(null);
    const clock = useClipClock({ length: recording.length, defaultTime: win.start });
    const [isPreviewing, setPreviewing] = useState(false);

    useEffect(() => { if (!clock.isPlaying) setPreviewing(false); }, [clock.isPlaying]);
    const seek = (time) => {
        setPreviewing(false);
        clock.seek(time);
    };
    const preview = () => {
        if (isPreviewing) {
            clock.pause();
            return;
        }
        setPreviewing(true);
        clock.play({ from: win.start, until: win.end });
    };

    const transcript = <ClipTranscript transcript={recording.transcript} time={clock.time} range={win} onSeek={seek} boxRef={transcriptBox} />;

    return (
        <>
            <div className="plus-clip-suggest">
                <ClipVideo name={recording.label} length={recording.length} clock={{ ...clock, seek }} color="blue" />
                {recording.transcript.length > 0 ? (
                    <ScrollBar ref={transcriptBox} className="plus-clip-suggest__transcript" maxHeight="none" aria-label="Transcript of the recording">{transcript}</ScrollBar>
                ) : transcript}
            </div>
            <ClipTrim
                ref={trimRef}
                total={recording.length}
                value={win}
                time={clock.time}
                isPreviewing={isPreviewing}
                onPreview={preview}
                onChange={(next) => {
                    // A preview of the old start and end would mislead. The video shows the edge that moved, as it moves.
                    if (isPreviewing) clock.pause();
                    seek(next.start === win.start ? next.end : next.start);
                    onChange(next);
                }}
            />
        </>
    );
};

const recordingShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    length: PropTypes.number.isRequired,
    transcript: PropTypes.array.isRequired,
});
const windowShape = PropTypes.shape({ start: PropTypes.number.isRequired, end: PropTypes.number.isRequired });

PickMoment.propTypes = {
    recording: recordingShape.isRequired,
    win: windowShape.isRequired,
    onChange: PropTypes.func.isRequired,
    /** The trimmer, for the step to ask whether a typed time could not be read. */
    trimRef: PropTypes.shape({ current: PropTypes.object }),
};

const Still = ({ length }) => (
    <div className="plus-clip-suggest__still"><ClipThumbnail color="blue" length={length} hasPlay={false} /></div>
);

Still.propTypes = { length: PropTypes.string.isRequired };

/**
 * The body of Suggest a clip (everything inside the Frame): pick a moment of one of the tutor's own
 * recordings, say why it helps and which competency it shows, then send it to a supervisor.
 */
export const SuggestClipBody = ({
    recordings = RECORDINGS,
    status = 'ready',
    initialScreen = 'pick',
    initialDraft,
    initialTried = false,
    onDraftChange,
    onSubmit,
    onSaveDraft,
    onLeave,
    onRetry,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const root = useRef(null);
    const trim = useRef(null);
    const [screen, setScreen] = useState(initialScreen);
    const [draft, setDraft] = useState(() => ({ ...EMPTY, ...initialDraft }));
    const [tried, setTried] = useState(initialTried);
    const [saveStatus, setSaveStatus] = useState('idle');
    const { showFirstField, showMessage } = useBlockedSubmit(root);
    useAnnounceLoaded(status, 'Recordings loaded');

    const recording = recordings.find((r) => r.id === draft.recordingId) ?? recordings[0];
    const win = recording ? (draft.windows[recording.id] ?? firstWindow(recording.length)) : null;
    const competency = COMPETENCIES.find((c) => c.id === draft.competency);
    const isReady = status === 'ready' && Boolean(recording);
    const isStarted = draft.recordingId !== null || Object.keys(draft.windows).length > 0 || Boolean(draft.why.trim()) || Boolean(draft.competency);

    const set = (change) => {
        const next = { ...draft, ...change };
        setDraft(next);
        setSaveStatus('idle');
        onDraftChange?.({ ...next, screen });
    };

    const lastScreen = useRef(screen);
    useEffect(() => {
        if (lastScreen.current === screen) return;
        lastScreen.current = screen;
        focusStepTitle(root.current);
        if (screen === 'sent') announce('Sent for review');
    }, [screen]);

    const goTo = useCallback((next) => {
        // A time that could not be read is on this step, so it is put right here first.
        if (trim.current?.querySelector('[aria-invalid="true"]')) {
            showFirstField();
            return;
        }
        setScreen(next);
        onDraftChange?.({ ...draft, screen: next });
    }, [draft, onDraftChange, showFirstField]);

    const showSent = useCallback(() => setScreen('sent'), []);
    const { isSending, hasFailed, submit } = useSubmit({ onSubmit, onSent: showSent });

    const gaps = { why: !draft.why.trim(), competency: !draft.competency };
    const send = () => {
        if (gaps.why || gaps.competency) {
            setTried(true);
            showFirstField();
            return undefined;
        }
        const sending = submit({
            recordingId: recording.id, start: win.start, end: win.end, why: draft.why.trim(), competency: draft.competency,
        });
        return sending;
    };
    const wasFailed = useRef(false);
    useEffect(() => {
        if (hasFailed && !wasFailed.current) showMessage();
        wasFailed.current = hasFailed;
    }, [hasFailed, showMessage]);

    const saveAndExit = async () => {
        if (saveStatus === 'saving') return;
        setSaveStatus('saving');
        try {
            await onSaveDraft?.(draft);
        } catch {
            setSaveStatus('failed');
            return;
        }
        onLeave?.();
    };

    const isSent = screen === 'sent';
    const sidebarInner = useMemo(() => ({
        areaLabel: 'Clips',
        label: 'Suggest a clip',
        rows: isReady ? [
            { id: 'pick', text: 'Pick the moment', done: screen !== 'pick', disabled: isSent || isSending },
            { id: 'describe', text: 'Describe the moment', done: isSent, disabled: isSent || isSending },
        ] : [],
    }), [isReady, isSending, isSent, screen]);
    const activeId = isReady && !isSent ? screen : undefined;

    useEffect(() => {
        onSidebarChange?.({ inner: sidebarInner, activeId, onSelect: goTo });
    }, [activeId, goTo, onSidebarChange, sidebarInner]);
    useEffect(() => () => onSidebarChange?.(null), [onSidebarChange]);

    const shell = {
        ref: root,
        hasOwnFrame,
        header: <PageHeader title="Suggest a clip" />,
        sidebar: <Sidebar user="tutor" storageKey={null} activeId={activeId} inner={sidebarInner} onBack={onLeave} onSelect={goTo} />,
    };

    if (status === 'loading') {
        return (
            <FlowShell {...shell}>
                <div role="status" aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
                    <VisuallyHidden>Loading your recordings…</VisuallyHidden>
                    <Skeleton shape="text" width="40%" height="var(--height-150)" />
                    <Skeleton shape="rect" width="100%" height="var(--width-1500)" radius="card-radius-md" />
                    <Skeleton shape="rect" width="100%" height="var(--height-300)" />
                </div>
            </FlowShell>
        );
    }
    if (status === 'error') {
        return (
            <FlowShell {...shell}>
                <LoadFailed
                    header="Your recordings didn’t load"
                    description="Check your connection, then try again."
                    onRetry={onRetry}
                />
            </FlowShell>
        );
    }
    if (!recording) {
        return (
            <FlowShell {...shell}>
                <EmptyState
                    icon="video"
                    header="No recordings yet"
                    description="Clips come from your own session recordings. Upload one with your next reflection, then suggest a moment from it."
                    primaryAction={<Button appearance="primary" text="Back to Clips" onClick={onLeave} />}
                />
            </FlowShell>
        );
    }

    const length = formatTime(win.end - win.start);
    const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' };
    const saveSlot = isSent ? null : (
        <SaveAndExit appearance="link" spacing="default" saved={isStarted && saveStatus !== 'failed'} onExit={saveAndExit} />
    );
    // Keyed by step, so the rest of a double press never lands on the next step's button.
    const actions = {
        pick: [<Button key="next-pick" appearance="primary" text="Next" onClick={() => goTo('describe')} />],
        describe: [
            <Button key="back-describe" text="Back" disabled={isSending} onClick={() => goTo('pick')} />,
            <Button
                key="send-describe"
                appearance="primary"
                text={hasFailed ? 'Try again' : 'Submit suggestion'}
                isLoading={isSending}
                onClick={send}
                data-agent-confirm="Sends your clip to a supervisor for review"
            />,
        ],
        sent: [<Button key="done" appearance="primary" text="Back to Clips" onClick={onLeave} />],
    }[screen];

    return (
        <FlowShell {...shell} actionsLabel="Suggestion actions" leadingAction={saveSlot} actions={actions}>
            <StepStage step={SUGGEST_SCREENS.indexOf(screen)} axis="down">
                <div className="plus-clip-suggest-fit" style={stack}>
                    {saveStatus === 'failed' ? (
                        <SectionMessage appearance="danger" title="Your suggestion didn’t save" dismissible={false}>
                            Check your connection, then choose Save and exit again.
                        </SectionMessage>
                    ) : null}
                    {screen === 'pick' ? (
                        <>
                            <Heading as="h2" size="lg">Pick the moment</Heading>
                            <Select
                                label="Recording"
                                isSearchable={false}
                                clearable={false}
                                options={recordings.map((r) => ({ value: r.id, label: r.label }))}
                                value={recording.id}
                                onValueChange={(id) => set({ recordingId: id })}
                            />
                            <PickMoment
                                key={recording.id}
                                recording={recording}
                                win={win}
                                trimRef={trim}
                                onChange={(next) => set({ recordingId: recording.id, windows: { ...draft.windows, [recording.id]: next } })}
                            />
                        </>
                    ) : null}
                    {screen === 'describe' ? (
                        <>
                            {hasFailed ? (
                                <SectionMessage appearance="danger" title="Your suggestion didn’t send" dismissible={false}>
                                    Check your connection, then Try again. Your answers are still here.
                                </SectionMessage>
                            ) : null}
                            <Heading as="h2" size="lg">Describe the moment</Heading>
                            <div className="plus-clip-suggest" inert={isSending}>
                                <div className="plus-clip-suggest__side">
                                    <Still length={length} />
                                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                        {`${recording.label} · ${formatTime(win.start)} to ${formatTime(win.end)}`}
                                    </span>
                                    <p className="body-default" style={{ margin: 0 }}>
                                        AI removes student names and blurs their faces, then a supervisor reviews the clip before other tutors see it.
                                    </p>
                                </div>
                                <div className="plus-clip-suggest__side">
                                    <TextArea
                                        label="Why this moment"
                                        rows={2}
                                        maxLength={WHY_LIMIT}
                                        value={draft.why}
                                        onValueChange={(why) => set({ why })}
                                        invalid={tried && gaps.why}
                                        errorMessage="Say what other tutors can learn from it."
                                    />
                                    <RadioGroup
                                        legend="Competency"
                                        options={COMPETENCIES.map((c) => ({ value: c.id, label: c.title }))}
                                        value={draft.competency}
                                        onValueChange={(id) => set({ competency: id })}
                                        error={tried && gaps.competency ? 'Pick the competency it shows best.' : undefined}
                                    />
                                </div>
                            </div>
                        </>
                    ) : null}
                    {isSent ? (
                        <>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                <Icon name="circle-check" iconStyle="solid" color="success" />
                                <Heading as="h2" size="lg">Sent for review</Heading>
                            </span>
                            <div className="plus-clip-suggest">
                                <Still length={length} />
                                <div className="plus-clip-suggest__side">
                                    <p className="body-default" style={{ margin: 0 }}>{draft.why.trim()}</p>
                                    {competency ? <span><CompetencyTag subject={competency.subject} text={competency.title} /></span> : null}
                                    <ProgressTracker orientation="vertical" label="What happens next" items={STAGES} />
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </StepStage>
        </FlowShell>
    );
};

SuggestClipBody.propTypes = {
    /** The tutor's own recordings, newest first: `id`, `label`, `length` in seconds and `transcript`. Empty says how to get one. */
    recordings: PropTypes.arrayOf(recordingShape),
    /** The recordings: `ready`, `loading` or `error`. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** The step that opens. */
    initialScreen: PropTypes.oneOf(SUGGEST_SCREENS),
    /** What was picked and written before: `recordingId`, `windows` (a clip for each recording), `why` and `competency`. */
    initialDraft: PropTypes.shape({
        recordingId: PropTypes.string,
        windows: PropTypes.objectOf(windowShape),
        why: PropTypes.string,
        competency: PropTypes.string,
    }),
    /** Opens the second step as after a Submit with something missing. */
    initialTried: PropTypes.bool,
    /** Called with the draft and its `screen` on every change. */
    onDraftChange: PropTypes.func,
    /** Called with `{ recordingId, start, end, why, competency }`. Return a promise: a failed one keeps every answer. */
    onSubmit: PropTypes.func,
    /** Save and exit, with the draft. Return a promise: a failed one stays on the page and says so. */
    onSaveDraft: PropTypes.func,
    /** Back to Clips: the Sidebar's back arrow, Save and exit once saved, and Back to Clips. */
    onLeave: PropTypes.func,
    /** Try again, when the recordings did not load. */
    onRetry: PropTypes.func,
    /** Called with `{ inner, activeId, onSelect }` for a host's Sidebar, and `null` on leaving. */
    onSidebarChange: PropTypes.func,
    /** Draws its own Frame. */
    hasOwnFrame: PropTypes.bool,
};

/** Training › Clips › Suggest a clip, in its own Frame with the Sidebar listing its two steps. */
const SuggestClipFlow = (props) => <SuggestClipBody {...props} hasOwnFrame />;

const { hasOwnFrame: _hasOwnFrame, onSidebarChange: _onSidebarChange, ...flowPropTypes } = SuggestClipBody.propTypes;
SuggestClipFlow.propTypes = flowPropTypes;

export default SuggestClipFlow;
