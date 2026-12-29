import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    ButtonItem,
    Button,
    Card,
    CheckboxItem,
    DropdownMenu,
    DropdownMenuSection,
    EmptyState,
    Heading,
    Icon,
    Illustration,
    Page,
    PageHeader,
    Skeleton,
    VisuallyHidden,
} from '@/components';

import './RecordingReview.scss';
import { dateLabel, toDate } from '../../toolkit/sessions/slotDates.js';
import { formatTime } from '../../shared/sessionTimes.js';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { focusTitle } from './focusTitle.js';
import FlagDecision from './FlagDecision.jsx';
import HighlightModal from './HighlightModal.jsx';
import RecordingPlayer, { ALL_LANES } from './RecordingPlayer.jsx';
import { CONDUCT, nextToDecide } from './reviewModel.js';
import Transcript from './Transcript.jsx';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Forms', 'Errors', 'Loading', 'Notifications', 'Common actions'];

/** A flag plays from this many seconds before it, so what led to it is seen. */
const LEAD = 10;

/** A clip or a flag started from one second covers this many. */
const MOMENT = 30;

const SHORT_AREAS = { [CONDUCT]: 'Conduct', 'Assigned student coverage': 'Coverage', 'Conversational engagement': 'Engagement', 'Greeting & transitions': 'Greeting', 'Rotation patterns': 'Rotation', 'Student non-compliance': 'Off task' };

/** The inner Sidebar of a review: the recordings to go through, then this one's flags. */
export const reviewSidebar = ({ recordings, recordingId, flags, isDecided, onSelectRecording }) => ({
    areaLabel: 'Coaching',
    label: 'Flags in this recording',
    switcher: {
        label: 'Recording',
        value: recordingId,
        options: recordings.map((r) => ({ id: r.id, text: r.tutor })),
        onChange: (id) => onSelectRecording(id),
    },
    rows: flags.map((flag, i) => ({
        id: flag.id,
        text: `Flag ${i + 1} · ${SHORT_AREAS[flag.area] ?? flag.area}`,
        done: isDecided(flag),
        doneLabel: 'Decided',
    })),
});

/** What comes after the last flag: the recording is done, and the next one waits. */
const Finished = ({ titleRef, tutor, next, onNextRecording, onBack }) => (
    <Card surface="default" data-testid="recording-finished">
        <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={row}>
                <Icon name="circle-check" color="success" />
                <Heading as="h2" size="sm" ref={titleRef}>{`${tutor}’s recording is done`}</Heading>
            </div>
            <div style={row}>
                <Button appearance={next ? 'default' : 'primary'} text="Back to Coaching" onClick={onBack} />
                {next && <Button appearance="primary" text={`Next: ${next.tutor}`} onClick={onNextRecording} />}
            </div>
        </div>
    </Card>
);

Finished.propTypes = {
    titleRef: PropTypes.object,
    tutor: PropTypes.string.isRequired,
    next: PropTypes.object,
    onNextRecording: PropTypes.func,
    onBack: PropTypes.func,
};

/**
 * Review a recording: watch the flagged part, read what was said, decide, and
 * go on to the next. The player sits over its timeline and the decision, with
 * the transcript beside them, or under them where the page is narrow. A saved
 * decision opens the next flag that still needs one, and plays it when Autoplay
 * is on; nothing moves on while an answer is only a draft. The page draws the
 * inner Sidebar around it (`reviewSidebar`).
 */
const RecordingReview = ({
    review,
    recordings,
    decisions,
    flagId,
    supervisor,
    colleagues = [],
    now,
    status = 'ready',
    videoStatus = 'ready',
    defaultTime,
    defaultLanes = ALL_LANES,
    defaultPicked,
    defaultTranscriptView,
    defaultIsAddingHighlight = false,
    onSelectFlag,
    onSelectRecording,
    onAddHighlight,
    onOpenEscalation,
    onRetry,
    onRetryVideo,
    onBack,
}) => {
    const flags = decisions.flagsOf(review);
    const flag = flags.find((f) => f.id === flagId) ?? flags[0];
    const [time, setTime] = useState(defaultTime ?? flag.from);
    const [playing, setPlaying] = useState(null);
    const [speed, setSpeed] = useState(1);
    const [lanes, setLanes] = useState(defaultLanes);
    const [isAutoplay, setIsAutoplay] = useState(true);
    const [picked, setPicked] = useState(null);
    const [clip, setClip] = useState(defaultIsAddingHighlight ? { from: time, to: Math.min(review.length, time + MOMENT) } : null);
    const titleRef = useRef(null);
    const headingRef = useRef(null);
    const movesFocus = useRef(null);

    const position = recordings.findIndex((r) => r.id === review.id);
    const isDecided = (f) => Boolean(decisions.decisionOf(f));
    const isDone = decisions.isDone(review);
    const left = nextToDecide(flags, flag.id, isDecided);
    const nextRecording = [...recordings.slice(position + 1), ...recordings.slice(0, position)].find((r) => !r.isDone) ?? null;

    // A review opens over the list whose button had focus: its title takes it.
    useEffect(() => { focusTitle(headingRef.current); }, []);

    // The player's clock: a second of recording for each second, times the speed. It stops at the end of what it was asked to play.
    useEffect(() => {
        if (!playing) return undefined;
        const timer = setInterval(() => setTime((was) => Math.min(playing.to, was + speed)), 1000);
        return () => clearInterval(timer);
    }, [playing, speed]);
    useEffect(() => {
        if (playing && time >= playing.to) setPlaying(null);
    }, [playing, time]);

    // Another recording starts at its own first flag, at rest.
    const lastReview = useRef(review.id);
    useEffect(() => {
        if (lastReview.current === review.id) return;
        lastReview.current = review.id;
        setPlaying(null);
        setPicked(null);
        setTime(flag.from);
        focusTitle(headingRef.current);
    }, [review.id, flag.from]);

    useLayoutEffect(() => {
        if (!movesFocus.current) return;
        movesFocus.current = null;
        focusTitle(titleRef.current);
    });

    const openFlag = (next, { plays = false } = {}) => {
        movesFocus.current = true;
        onSelectFlag?.(next.id);
        setTime(plays ? Math.max(0, next.from - LEAD) : next.from);
        setPlaying(plays ? { to: next.to } : null);
    };
    const play = (to = review.length) => setPlaying({ to });
    const seek = (to) => {
        setTime(to);
        // Past what it was playing, or before it, it goes on to the end.
        if (playing) setPlaying({ to: review.length });
    };

    const save = async () => {
        const saving = flag;
        if (await decisions.save(review, saving)) latest.current.afterSave(saving);
    };
    const latest = useRef({});
    latest.current.afterSave = (saved) => {
        // Still on the flag that saved: the supervisor may have gone elsewhere while it was on its way.
        if (saved.id !== flag.id) return;
        const next = nextToDecide(flags, saved.id, isDecided);
        if (next) openFlag(next, { plays: isAutoplay && videoStatus === 'ready' });
        else movesFocus.current = true;
    };

    const startFlag = (stretch) => openFlag(decisions.addFlag(review, stretch));
    const discard = () => {
        decisions.discardFlag(review, flag);
        const other = left ?? flags.find((f) => f.id !== flag.id);
        if (other) openFlag(other);
    };
    const stepBy = (by) => openFlag(flags[(flags.indexOf(flag) + by + flags.length) % flags.length]);

    const headerWords = `${review.tutor}, ${review.school}`;
    const place = `${dateLabel(toDate(review.startsAt))}, ${formatTime(review.startsAt)} · Recording ${position + 1} of ${recordings.length}`;
    const header = (
        <PageHeader
            disableTitleStyles
            title={(
                <div style={column()}>
                    <Heading size="xxl" as="h1" ref={headingRef}>{headerWords}</Heading>
                    <p className="body-default" style={{ ...subtle, margin: 0 }}>{place}</p>
                </div>
            )}
            actions={(
                <DropdownMenu trigger={<Button appearance="default" text="More" iconAfter="chevron-down" />} placement="bottom-end">
                    <CheckboxItem checked={isAutoplay} onCheckedChange={setIsAutoplay} description="Plays the next flag once you save" elemAfter={isAutoplay ? <Icon name="check" size={16} /> : undefined}>Autoplay</CheckboxItem>
                    {colleagues.length > 0 && (
                        <DropdownMenuSection title="Give this recording to">
                            {colleagues.map((name) => (
                                <ButtonItem key={name} onClick={() => decisions.reassign(review, name)}>{name}</ButtonItem>
                            ))}
                        </DropdownMenuSection>
                    )}
                </DropdownMenu>
            )}
        />
    );

    if (status === 'error') {
        return (
            <Page header={<PageHeader disableTitleStyles title={<Heading size="xxl" as="h1" ref={headingRef}>{headerWords}</Heading>} />}>
                <EmptyState
                    image={<Illustration scene="couldnt-load" size={240} />}
                    header="This recording didn’t load"
                    description="Decisions you saved are kept."
                    primaryAction={<Button appearance="primary" iconBefore="arrow-rotate-right" text="Try again" onClick={() => onRetry?.()} />}
                    secondaryAction={<Button appearance="default" text="Back to Coaching" onClick={onBack} />}
                />
            </Page>
        );
    }

    if (status === 'loading') {
        return (
            <Page header={header}>
                <div className="plus-recording-review" role="status" aria-busy="true">
                    <VisuallyHidden>Loading the recording…</VisuallyHidden>
                    <div className="plus-recording-review__columns">
                        <div className="plus-recording-review__main">
                            <Skeleton shape="rect" width="100%" height="var(--width-1500)" />
                            <Skeleton shape="rect" width="100%" height="var(--control-md)" />
                            <Skeleton shape="rect" width="100%" height="var(--width-1500)" />
                        </div>
                        <div style={column('var(--stack-md)')}>
                            {['60%', '90%', '75%', '85%', '50%'].map((width) => <Skeleton key={width} shape="text" width={width} />)}
                        </div>
                    </div>
                </div>
            </Page>
        );
    }

    return (
        <Page header={header}>
            <div className="plus-recording-review" data-testid="recording-review">
                <div className="plus-recording-review__columns">
                    <div className="plus-recording-review__main">
                        <RecordingPlayer
                            recording={review}
                            flags={flags}
                            isDecided={isDecided}
                            activeFlagId={flag.id}
                            time={time}
                            isPlaying={Boolean(playing)}
                            speed={speed}
                            lanes={lanes}
                            videoStatus={videoStatus}
                            onSeek={seek}
                            onPlayingChange={(on) => (on ? play() : setPlaying(null))}
                            onSpeedChange={setSpeed}
                            onLanesChange={setLanes}
                            onSelectFlag={(next) => openFlag(next, { plays: videoStatus === 'ready' })}
                            onAddHighlight={() => {
                                setPlaying(null);
                                setClip(picked ?? { from: time, to: Math.min(review.length, time + MOMENT) });
                            }}
                            onFlagMoment={() => startFlag({ from: time, to: Math.min(review.length, time + MOMENT), area: CONDUCT })}
                            onRetryVideo={onRetryVideo}
                        />
                        {isDone && (
                            <Finished
                                titleRef={decisions.decisionOf(flag) ? titleRef : undefined}
                                tutor={review.tutor}
                                next={nextRecording}
                                onNextRecording={() => onSelectRecording?.(nextRecording.id)}
                                onBack={onBack}
                            />
                        )}
                        <FlagDecision
                            flag={flag}
                            position={flags.indexOf(flag) + 1}
                            count={flags.length}
                            draft={decisions.draftOf(flag)}
                            decision={decisions.decisionOf(flag)}
                            status={decisions.statusOf(flag)}
                            supervisor={supervisor}
                            now={now}
                            hasNext={Boolean(left)}
                            titleRef={isDone ? undefined : titleRef}
                            onDraft={(change) => decisions.setDraft(flag, change)}
                            onSave={save}
                            onDiscard={discard}
                            onChangeDecision={() => {
                                movesFocus.current = true;
                                decisions.undo(flag, decisions.decisionOf(flag));
                            }}
                            onNextFlag={() => openFlag(left)}
                            onPrevious={() => stepBy(-1)}
                            onNext={() => stepBy(1)}
                            onPlay={() => {
                                setTime(Math.max(0, flag.from - LEAD));
                                play(flag.to);
                            }}
                            onOpenEscalation={onOpenEscalation}
                        />
                    </div>
                    <div className="plus-recording-review__transcript">
                        <Transcript
                            key={review.id}
                            recording={review}
                            flags={flags}
                            activeFlagId={flag.id}
                            time={time}
                            defaultView={defaultTranscriptView}
                            defaultPicked={defaultPicked}
                            onSeek={seek}
                            onSelectFlag={(next) => openFlag(next)}
                            onFlagLines={startFlag}
                            onPickedChange={setPicked}
                        />
                    </div>
                </div>
            </div>
            {clip && (
                <HighlightModal
                    recording={review}
                    defaultRange={clip}
                    onAdd={async (added) => {
                        await onAddHighlight?.(review, added);
                        setClip(null);
                    }}
                    onClose={() => setClip(null)}
                />
            )}
        </Page>
    );
};

RecordingReview.propTypes = {
    /** The recording, as `reviewOf` gives it. */
    review: PropTypes.object.isRequired,
    /** The recordings to go through, in the queue's order: `id`, `tutor` and whether each `isDone`. */
    recordings: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** What `useFlagDecisions` returns, kept by the page. */
    decisions: PropTypes.object.isRequired,
    /** The flag open. The first one when it is left out. */
    flagId: PropTypes.string,
    supervisor: PropTypes.string.isRequired,
    /** Who else could review it. */
    colleagues: PropTypes.arrayOf(PropTypes.string),
    now: PropTypes.string.isRequired,
    /** Whether the recording's flags and transcript are ready, on their way, or failed. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Whether the video itself is. Without it, the transcript and the decision still work. */
    videoStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Where it opens, in seconds. The open flag's start when left out. */
    defaultTime: PropTypes.number,
    defaultLanes: PropTypes.arrayOf(PropTypes.string),
    /** Transcript lines picked at first, by their second. */
    defaultPicked: PropTypes.arrayOf(PropTypes.number),
    defaultTranscriptView: PropTypes.oneOf(['all', 'flagged']),
    /** Opens with the Add to highlights Modal. */
    defaultIsAddingHighlight: PropTypes.bool,
    onSelectFlag: PropTypes.func,
    onSelectRecording: PropTypes.func,
    /** Called with the recording and the clip. A promise that fails keeps the Modal open. */
    onAddHighlight: PropTypes.func,
    onOpenEscalation: PropTypes.func,
    onRetry: PropTypes.func,
    onRetryVideo: PropTypes.func,
    onBack: PropTypes.func,
};

export default RecordingReview;
