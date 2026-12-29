import React from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CheckboxItem,
    DropdownMenu,
    DropdownMenuSection,
    Icon,
    IconButton,
    RadioItem,
    Range,
    SectionMessage,
    Skeleton,
    VisuallyHidden,
} from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import './RecordingReview.scss';
import { column, subtle } from '../sessions/panelPieces.jsx';
import { formatAt, rangeOf, spokenAt, visitAt } from './reviewModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Loading', 'Errors'];

export const SPEEDS = [1, 1.5, 2];
const SKIP = 10;

/** The lanes under the slider. Flags always show; the rest are the supervisor's choice. */
export const LANES = [
    { key: 'visits', label: 'Visits', about: 'Which student, and when', icon: 'users' },
    { key: 'screen', label: 'On screen', about: 'Camera, iReady or the tutor’s screen', icon: 'desktop' },
    { key: 'audio', label: 'Audio', about: 'How much is said, and quiet stretches', icon: 'microphone' },
    { key: 'chat', label: 'Chat', about: 'Messages in the Zoom chat', icon: 'comment' },
    { key: 'reviews', label: 'Reviews', about: 'Past decisions by you and colleagues', icon: 'user-check' },
];

export const ALL_LANES = LANES.map((lane) => lane.key);

/** The color of each thing on screen; its words are on the span too. */
const SCREEN_TONES = { iReady: 'share', Camera: 'camera', 'Tutor’s screen': 'tutor', 'Camera off': 'off' };

/** The words a span has room for; the whole name is in its title. */
const SCREEN_WORDS = { iReady: 'iReady', Camera: 'Camera', 'Tutor’s screen': 'Tutor', 'Camera off': 'Off', 'Main room': 'Main' };

/** A span too short for its word shows its picture. */
const SCREEN_ICONS = { iReady: 'desktop', Camera: 'video', 'Tutor’s screen': 'chalkboard-user', 'Camera off': 'video-slash' };

/** Time labels over the lanes, this far apart. */
const TICK = 300;

/** Marks closer than this share of the recording go on a second row, so each can be pressed. */
const TOO_CLOSE = 0.12;

const initialsOf = (name) => name.replace('.', '').split(' ').map((part) => part[0]).join('').slice(0, 2);

const tick = <Icon name="check" size={16} />;

/** A drawn, made-up face: nobody on a sample recording is a real person. */
const Face = ({ who }) => (
    <svg className="plus-recording-stage__face" data-face={who} viewBox="0 0 48 48" aria-hidden="true">
        <path className="plus-recording-stage__shirt" d="M6 48c0-11 8-16 18-16s18 5 18 16z" />
        <rect className="plus-recording-stage__skin" x="20" y="26" width="8" height="9" rx="3" />
        <circle className="plus-recording-stage__skin" cx="24" cy="19" r="11" />
        <path
            className="plus-recording-stage__hair"
            d={who === 'student'
                ? 'M11 27c-3-14 3-22 13-22s16 8 13 22l-3-2c1-6 0-9-2-11-5 3-12 4-16 2-1 2-2 5-2 9z'
                : 'M13 19c-1-9 4-13 11-13s12 4 11 13c-2-4-4-6-6-7-4 3-10 3-13 1-2 1-3 3-3 6z'}
        />
        <circle className="plus-recording-stage__line" cx="20" cy="20" r="1.3" />
        <circle className="plus-recording-stage__line" cx="28" cy="20" r="1.3" />
        <path className="plus-recording-stage__mouth" d="M21 25h6" />
    </svg>
);

Face.propTypes = { who: PropTypes.oneOf(['tutor', 'student']).isRequired };

/** Where a number sits on the drawn number line, from -8 to 8. */
const onLine = (n) => `${((Number(n) + 8) / 16) * 100}%`;

/** A camera tile: a made-up person, or the note that their camera is off. */
const Camera = ({ name, who, isOff = false }) => (
    <span className="plus-recording-stage__camera" data-off={isOff ? '' : undefined}>
        {isOff ? <Icon name="video-slash" size={16} /> : <Face who={who} />}
        <span className="body-sm plus-recording-stage__tag">{isOff ? `${name}, camera off` : name}</span>
    </span>
);

Camera.propTypes = { name: PropTypes.string.isRequired, who: PropTypes.oneOf(['tutor', 'student']).isRequired, isOff: PropTypes.bool };

/** A clip's still: the tutor and a student on camera, drawn like the recording it was cut from. */
export const ClipStill = ({ tutor }) => (
    <div className="plus-recording-stage plus-recording-stage--still" data-look={(tutor.length + tutor.charCodeAt(0)) % 3}>
        <div className="plus-recording-stage__room">
            <Camera name="Student" who="student" />
            <Camera name={tutor.split(' ')[0]} who="tutor" />
        </div>
    </div>
);

ClipStill.propTypes = { tutor: PropTypes.string.isRequired };

/** What is shared or on camera at this second, over what is being said. Drawn, since no sample has a video. */
const Stage = ({ tutor, visits, lines, onScreen, problem, time }) => {
    const visit = visitAt(visits, time);
    const said = lines.findLast((line) => line.kind === 'speech' && line.at <= time && line.at > time - 20);
    const showing = onScreen.find((s) => time >= s.from && time < s.to)?.text ?? 'Main room';
    const student = visit?.student;
    const entered = lines.findLast((line) => line.answer && line.at <= time && visit && line.at >= visit.from);
    const answer = entered?.answer;
    const shares = student && showing === 'iReady';
    return (
        <div className="plus-recording-stage" data-testid="recording-stage">
            {shares ? (
                <div className="plus-recording-stage__screen" role="img" aria-label={`${student}’s shared screen. ${problem.ask}. ${answer ? `Answer: ${answer}` : 'No answer yet'}`}>
                    <span className="body-sm plus-recording-stage__bar">
                        <strong>iReady</strong>
                        <span>{problem.lesson}</span>
                        <span>{problem.place}</span>
                    </span>
                    <span className="plus-recording-stage__work">
                        <span className="plus-recording-stage__sheet">
                            <span className="body-sm plus-recording-stage__label">Solve</span>
                            <span className="plus-recording-stage__ask">{problem.ask}</span>
                            <span className="body-default plus-recording-stage__reply">
                                Answer
                                <span className="plus-recording-stage__answer" data-wrong={entered?.isWrong ? '' : undefined}>
                                    {answer ?? '\u00A0'}
                                    {entered?.isWrong && <span className="body-sm plus-recording-stage__verdict">Not quite</span>}
                                    <span className="plus-recording-stage__cursor">
                                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1l11 7-5 1 3 5-2 1-3-5-4 4z" /></svg>
                                        <span className="body-sm">{student.split(' ')[0]}</span>
                                    </span>
                                </span>
                            </span>
                        </span>
                        <span className="plus-recording-stage__sheet">
                            <span className="body-sm plus-recording-stage__label">Number line</span>
                            <span className="plus-recording-stage__axis">
                                {answer && <span className="plus-recording-stage__point" style={{ '--from': onLine(answer) }} />}
                                {[-8, -4, 0, 4, 8].map((n) => <span key={n} className="body-sm plus-recording-stage__tick" style={{ '--from': onLine(n) }}>{n}</span>)}
                            </span>
                        </span>
                    </span>
                    <span className="body-sm plus-recording-stage__sharing">{`${student} is sharing screen`}</span>
                </div>
            ) : (
                <div className="plus-recording-stage__room">
                    {student && <Camera name={student} who="student" isOff={showing === 'Camera off'} />}
                    <Camera name={tutor} who="tutor" />
                </div>
            )}
            {shares && (
                <span className="plus-recording-stage__tiles">
                    <Camera name={tutor.split(' ')[0]} who="tutor" />
                    <Camera name={student.split(' ')[0]} who="student" />
                </span>
            )}
            <p className="body-default plus-recording-stage__caption" aria-hidden="true">{said ? `${said.who}: ${said.text}` : (visit ? '\u00A0' : 'Between students')}</p>
        </div>
    );
};

Stage.propTypes = {
    tutor: PropTypes.string.isRequired,
    visits: PropTypes.array.isRequired,
    lines: PropTypes.array.isRequired,
    onScreen: PropTypes.array.isRequired,
    problem: PropTypes.object.isRequired,
    time: PropTypes.number.isRequired,
};

/** One lane: its name, then its track on the slider's scale. */
const Lane = ({ name, icon, rows = 1, children }) => (
    <>
        <span className="body-sm plus-recording-lane__name plus-icon-fit">
            <Icon name={icon} size={12} />
            {name}
        </span>
        <div className="plus-recording-lane__track" data-rows={rows} role="group" aria-label={name}>{children}</div>
    </>
);

Lane.propTypes = { name: PropTypes.string.isRequired, icon: PropTypes.string.isRequired, rows: PropTypes.number, children: PropTypes.node };

/** Which row each mark takes: the second when it would sit on the one before it. */
const rowsFor = (marks, length) => {
    const last = [-Infinity, -Infinity];
    return marks.map(({ from }) => {
        const at = from / length;
        const line = at - last[0] < TOO_CLOSE && at - last[1] >= TOO_CLOSE ? 1 : 0;
        last[line] = at;
        return line;
    });
};

/**
 * A recording's player: the picture, its controls, then the timeline. The
 * slider moves through the recording by key or pointer; the lanes under it
 * share its scale, so a flag, a visit and a quiet stretch line up. A flag is
 * numbered and named, never told by color alone.
 */
const RecordingPlayer = ({
    recording,
    flags,
    isDecided = () => false,
    activeFlagId = null,
    time,
    isPlaying = false,
    speed = 1,
    lanes = ALL_LANES,
    videoStatus = 'ready',
    onSeek,
    onPlayingChange,
    onSpeedChange,
    onLanesChange,
    onSelectFlag,
    onAddHighlight,
    onFlagMoment,
    onRetryVideo,
}) => {
    const isNarrow = usePageNarrow();
    const { length, visits, lines, onScreen, speech, problem } = recording;
    const share = (seconds) => `${(seconds / length) * 100}%`;
    const visit = visitAt(visits, time);
    const flagRows = rowsFor(flags, length);
    const has = (lane) => lanes.includes(lane);
    const seek = (to) => onSeek?.(Math.min(length, Math.max(0, to)));

    return (
        <div data-testid="recording-player" className="plus-recording-player" style={column('var(--stack-md)')}>
            {videoStatus === 'loading' && <Skeleton shape="rect" width="100%" style={{ aspectRatio: '5 / 2', blockSize: 'auto', maxBlockSize: 'var(--_stage-max)' }} />}
            {/* Short, so the decision under the timeline stays on screen without the picture. */}
            {videoStatus === 'error' && (
                <SectionMessage
                    appearance="danger"
                    title="The video didn’t load"
                    headingLevel={2}
                    dismissible={false}
                    actions={[{ text: 'Try again', onClick: () => onRetryVideo?.() }]}
                >
                    You can still read the transcript and decide.
                </SectionMessage>
            )}
            {videoStatus === 'ready' && <Stage tutor={recording.tutor} visits={visits} lines={lines} onScreen={onScreen} problem={problem} time={time} />}
            <div className="plus-recording-controls">
                <IconButton
                    icon={isPlaying ? 'pause' : 'play'}
                    label={isPlaying ? 'Pause' : 'Play'}
                    appearance="primary"
                    disabled={videoStatus !== 'ready'}
                    onClick={() => onPlayingChange?.(!isPlaying)}
                />
                <IconButton icon="rotate-left" label={`Back ${SKIP} seconds`} appearance="subtle" onClick={() => seek(time - SKIP)} />
                <IconButton icon="rotate-right" label={`Forward ${SKIP} seconds`} appearance="subtle" onClick={() => seek(time + SKIP)} />
                <span className="body-default plus-recording-controls__time">{`${formatAt(time)} / ${formatAt(length)}`}</span>
                <span className="body-sm plus-recording-controls__visit" style={subtle}>{visit ? visit.student : 'Between students'}</span>
                <div className="plus-recording-controls__end">
                    {/* The words where the row has room for them, the star alone where it has not. */}
                    <span className="plus-recording-controls__highlight">
                        <Button appearance="default" spacing="compact" iconBefore="star" text="Add to highlights" onClick={onAddHighlight} />
                    </span>
                    <span className="plus-recording-controls__star">
                        <IconButton icon="star" label="Add to highlights" appearance="default" spacing="compact" onClick={onAddHighlight} />
                    </span>
                    <Button appearance="default" spacing="compact" iconBefore="flag" text="Flag moment" onClick={onFlagMoment} />
                    <DropdownMenu
                        placement="bottom-end"
                        trigger={<Button appearance="subtle" spacing="compact" text={`${speed}x`} iconAfter="chevron-down" aria-label={`Speed, ${speed}x`} />}
                    >
                        <DropdownMenuSection title="Speed" value={String(speed)} onValueChange={(value) => onSpeedChange?.(Number(value))}>
                            {SPEEDS.map((value) => <RadioItem key={value} value={String(value)} elemAfter={value === speed ? tick : undefined}>{`${value}x`}</RadioItem>)}
                        </DropdownMenuSection>
                    </DropdownMenu>
                    <DropdownMenu
                        placement="bottom-end"
                        trigger={<Button appearance="subtle" spacing="compact" text={`Lanes ${lanes.length + 1} of ${LANES.length + 1}`} iconAfter="chevron-down" aria-label={`Lanes, ${lanes.length + 1} of ${LANES.length + 1} shown`} />}
                    >
                        <CheckboxItem checked disabled description="Always on" elemAfter={tick}>Flags</CheckboxItem>
                        {LANES.map(({ key, label, about }) => (
                            <CheckboxItem
                                key={key}
                                checked={has(key)}
                                description={about}
                                elemAfter={has(key) ? tick : undefined}
                                onCheckedChange={(on) => onLanesChange?.(LANES.map((lane) => lane.key).filter((k) => (k === key ? on : has(k))))}
                            >
                                {label}
                            </CheckboxItem>
                        ))}
                    </DropdownMenu>
                </div>
            </div>
            <div className="plus-recording-lanes" style={{ '--at': share(time) }}>
                <span aria-hidden="true" />
                <div className="body-sm plus-recording-lane__ruler" aria-hidden="true">
                    {Array.from({ length: Math.floor(length / TICK) + 1 }, (_, i) => (
                        <span key={i} style={{ '--from': share(i * TICK), visibility: Math.abs(i * TICK - time) < TICK / 2 ? 'hidden' : undefined }}>{formatAt(i * TICK)}</span>
                    ))}
                    <span className="plus-recording-lane__now" style={{ '--from': share(time) }}>{formatAt(time)}</span>
                </div>
                <span aria-hidden="true" />
                <Range
                    label="Time in the recording"
                    showLabel={false}
                    min={0}
                    max={length}
                    value={Math.round(time)}
                    onValueChange={seek}
                />
                <Lane name="Flags" icon="flag" rows={flagRows.includes(1) ? 2 : 1}>
                    {flags.map((flag) => (
                        <span
                            key={`${flag.id}-stretch`}
                            aria-hidden="true"
                            className="plus-recording-lane__stretch"
                            data-severity={flag.confidence ? flag.severity : 'added'}
                            style={{ '--from': share(flag.from), '--span': share(flag.to - flag.from) }}
                        />
                    ))}
                    {flags.map((flag, i) => (
                        <Button
                            key={flag.id}
                            className="plus-recording-lane__mark plus-recording-lane__flag"
                            style={{ '--from': share(flag.to), '--row': flagRows[i] }}
                            appearance="default"
                            spacing="compact"
                            isSelected={flag.id === activeFlagId}
                            iconBefore={isDecided(flag) ? 'check' : undefined}
                            text={String(i + 1)}
                            aria-label={`Flag ${i + 1}, ${[flag.area, flag.severity, `at ${spokenAt(flag.from)}`, isDecided(flag) && 'decided'].filter(Boolean).join(', ')}`}
                            onClick={() => onSelectFlag?.(flag)}
                        />
                    ))}
                </Lane>
                {has('visits') && (
                    <Lane name="Visits" icon="users">
                        {visits.map((v) => (
                            <Button
                                key={v.id}
                                className="plus-recording-lane__span"
                                style={{ '--from': share(v.from), '--span': share(v.to - v.from) }}
                                appearance="default"
                                spacing="compact"
                                isSelected={v === visit}
                                text={isNarrow ? initialsOf(v.student) : v.student}
                                aria-label={`Go to ${v.student}, ${v.round.toLowerCase()}, ${rangeOf(v)}`}
                                onClick={() => seek(v.from)}
                            />
                        ))}
                    </Lane>
                )}
                {has('screen') && (
                    <Lane name="On screen" icon="desktop">
                        {onScreen.filter((s) => s.to - s.from > 45).map((s) => (
                            <span
                                key={s.from}
                                className="body-sm plus-recording-lane__span"
                                data-short={s.to - s.from < 200 ? '' : undefined}
                                data-tone={SCREEN_TONES[s.text]}
                                style={{ '--from': share(s.from), '--span': share(s.to - s.from) }}
                                title={`${s.text}, ${rangeOf(s)}`}
                            >
                                {!isNarrow && s.to - s.from >= 200
                                    ? SCREEN_WORDS[s.text] ?? s.text
                                    : s.to - s.from >= 90 && SCREEN_ICONS[s.text] && <span className="plus-icon-fit"><Icon name={SCREEN_ICONS[s.text]} size={12} /></span>}
                            </span>
                        ))}
                    </Lane>
                )}
                {has('audio') && (
                    <Lane name="Audio" icon="microphone">
                        {speech.map((loud, minute) => (
                            // eslint-disable-next-line react/no-array-index-key -- a minute is its place
                            <span key={minute} aria-hidden="true" className="plus-recording-lane__bar" style={{ '--from': share(minute * 60), '--span': share(Math.min(60, length - minute * 60)), '--loud': loud }} />
                        ))}
                        {lines.filter((line) => line.kind === 'quiet').map((line) => (
                            <span
                                key={line.at}
                                className="body-sm plus-recording-lane__span plus-recording-lane__span--quiet"
                                style={{ '--from': share(line.at), '--span': share(line.to - line.at) }}
                                title={`Quiet, ${rangeOf({ from: line.at, to: line.to })}`}
                            >
                                Quiet
                            </span>
                        ))}
                    </Lane>
                )}
                {has('chat') && (
                    <Lane name="Chat" icon="comment">
                        {lines.filter((line) => line.kind === 'chat').map((line) => (
                            <Button
                                key={line.at}
                                className="plus-recording-lane__mark"
                                style={{ '--from': share(line.at), '--row': 0 }}
                                appearance="subtle"
                                spacing="compact"
                                iconBefore="comment"
                                aria-label={`Go to the chat at ${spokenAt(line.at)}. ${line.text}`}
                                onClick={() => seek(line.at)}
                            />
                        ))}
                    </Lane>
                )}
                {has('reviews') && (
                    <Lane name="Reviews" icon="user-check">
                        {flags.filter((flag) => flag.colleague || isDecided(flag)).map((flag) => {
                            const who = isDecided(flag) ? (flag.colleague ? `You and ${flag.colleague.by}` : 'You') : null;
                            const words = who
                                ? `${who} reviewed the flag at ${formatAt(flag.from)}`
                                : `${flag.colleague.by} reviewed the flag at ${formatAt(flag.from)}. Their call shows after you decide.`;
                            return (
                                <span key={flag.id} className="body-sm plus-recording-lane__review" style={{ '--from': share(flag.from) }} title={words}>
                                    <Icon name={who ? 'check' : 'eye-slash'} size={12} />
                                    <span aria-hidden="true">{who ? 'Reviewed' : 'Hidden until you decide'}</span>
                                    <VisuallyHidden>{words}</VisuallyHidden>
                                </span>
                            );
                        })}
                    </Lane>
                )}
            </div>
        </div>
    );
};

RecordingPlayer.propTypes = {
    /** The recording as `reviewOf` gives it: `tutor`, `length`, `visits`, `lines`, `onScreen` and `speech`. */
    recording: PropTypes.object.isRequired,
    /** Its flags in time order, the supervisor's own among them. */
    flags: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Whether a flag has a decision: its mark takes a tick. */
    isDecided: PropTypes.func,
    /** The flag open under the player. */
    activeFlagId: PropTypes.string,
    /** Where the recording is, in seconds. */
    time: PropTypes.number.isRequired,
    /** Whether the recording is playing. */
    isPlaying: PropTypes.bool,
    /** One of `SPEEDS`. */
    speed: PropTypes.number,
    /** The lanes shown besides Flags, by key. */
    lanes: PropTypes.arrayOf(PropTypes.string),
    /** Whether the video is ready, on its way, or failed. The timeline works either way. */
    videoStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called with the second to go to. */
    onSeek: PropTypes.func,
    /** Called with true from Play and false from Pause. */
    onPlayingChange: PropTypes.func,
    /** Called with the picked speed, a number. */
    onSpeedChange: PropTypes.func,
    /** Called with the keys of the lanes to show. */
    onLanesChange: PropTypes.func,
    /** Called with the flag whose mark is pressed. */
    onSelectFlag: PropTypes.func,
    /** Starts a highlight from this second. */
    onAddHighlight: PropTypes.func,
    /** Starts a flag from this second. */
    onFlagMoment: PropTypes.func,
    /** Called when Try again is pressed after the video failed. */
    onRetryVideo: PropTypes.func,
};

export default RecordingPlayer;
