import React from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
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
    { key: 'visits', label: 'Visits', about: 'Which student, and when' },
    { key: 'screen', label: 'On screen', about: 'Camera, iReady or the tutor’s screen' },
    { key: 'audio', label: 'Audio', about: 'How much is said, and quiet stretches' },
    { key: 'chat', label: 'Chat', about: 'Messages in the Zoom chat' },
];

/** Marks closer than this share of the recording go on a second row, so each can be pressed. */
const TOO_CLOSE = 0.12;

const initialsOf = (name) => name.replace('.', '').split(' ').map((part) => part[0]).join('').slice(0, 2);

const tick = <Icon name="check" size={16} />;

/** Who is on the call at this second, over what is being said. Stands in for the video, which no sample has. */
const Stage = ({ tutor, visits, lines, time }) => {
    const visit = visitAt(visits, time);
    const said = lines.findLast((line) => line.kind === 'speech' && line.at <= time && line.at > time - 20);
    return (
        <div className="plus-recording-stage" data-testid="recording-stage">
            <div className="plus-recording-stage__people">
                {[tutor, visit?.student].filter(Boolean).map((name) => (
                    <span key={name} className="plus-recording-stage__person">
                        <Avatar size={40} initials={initialsOf(name)} />
                        <span className="body-sm">{name}</span>
                    </span>
                ))}
            </div>
            <p className="body-default plus-recording-stage__caption" aria-hidden="true">{said?.text ?? (visit ? '\u00A0' : 'Between students')}</p>
        </div>
    );
};

Stage.propTypes = {
    tutor: PropTypes.string.isRequired,
    visits: PropTypes.array.isRequired,
    lines: PropTypes.array.isRequired,
    time: PropTypes.number.isRequired,
};

/** One lane: its name, then its track on the slider's scale. */
const Lane = ({ name, rows = 1, children }) => (
    <>
        <span className="body-sm plus-recording-lane__name">{name}</span>
        <div className="plus-recording-lane__track" data-rows={rows} role="group" aria-label={name}>{children}</div>
    </>
);

Lane.propTypes = { name: PropTypes.string.isRequired, rows: PropTypes.number, children: PropTypes.node };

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
    lanes = ['visits'],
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
    const { length, visits, lines, onScreen, speech } = recording;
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
            {videoStatus === 'ready' && <Stage tutor={recording.tutor} visits={visits} lines={lines} time={time} />}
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
                <span className="body-sm" style={subtle}>{visit ? `${visit.student}, ${visit.round.toLowerCase()}` : 'Between students'}</span>
                <div className="plus-recording-controls__end">
                    <Button appearance="default" iconBefore="star" text="Add to highlights" onClick={onAddHighlight} />
                    <Button appearance="default" iconBefore="flag" text="Flag moment" onClick={onFlagMoment} />
                    <DropdownMenu
                        placement="bottom-end"
                        trigger={<Button appearance="subtle" text={`${speed}x`} iconAfter="chevron-down" aria-label={`Speed, ${speed}x`} />}
                    >
                        <DropdownMenuSection title="Speed" value={String(speed)} onValueChange={(value) => onSpeedChange?.(Number(value))}>
                            {SPEEDS.map((value) => <RadioItem key={value} value={String(value)} elemAfter={value === speed ? tick : undefined}>{`${value}x`}</RadioItem>)}
                        </DropdownMenuSection>
                    </DropdownMenu>
                    <DropdownMenu
                        placement="bottom-end"
                        trigger={<Button appearance="subtle" text="Lanes" iconAfter="chevron-down" aria-label={`Lanes, ${lanes.length + 1} of ${LANES.length + 1} shown`} />}
                    >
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
            <div className="plus-recording-lanes">
                <span aria-hidden="true" />
                <Range
                    label="Time in the recording"
                    showLabel={false}
                    min={0}
                    max={length}
                    value={Math.round(time)}
                    onValueChange={seek}
                />
                <Lane name="Flags" rows={flagRows.includes(1) ? 2 : 1}>
                    {flags.map((flag, i) => (
                        <Button
                            key={flag.id}
                            className="plus-recording-lane__mark"
                            style={{ '--from': share(flag.from), '--row': flagRows[i] }}
                            appearance="default"
                            spacing="compact"
                            isSelected={flag.id === activeFlagId}
                            iconBefore={isDecided(flag) ? 'check' : 'flag'}
                            text={String(i + 1)}
                            aria-label={`Flag ${i + 1}, ${[flag.area, flag.severity, `at ${spokenAt(flag.from)}`, isDecided(flag) && 'decided'].filter(Boolean).join(', ')}`}
                            onClick={() => onSelectFlag?.(flag)}
                        />
                    ))}
                </Lane>
                {has('visits') && (
                    <Lane name="Visits">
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
                    <Lane name="On screen">
                        {onScreen.map((s) => (
                            <span
                                key={s.from}
                                className="body-sm plus-recording-lane__span"
                                style={{ '--from': share(s.from), '--span': share(s.to - s.from) }}
                                title={`${s.text}, ${rangeOf(s)}`}
                            >
                                {!isNarrow && s.to - s.from >= 240 ? s.text : ''}
                            </span>
                        ))}
                    </Lane>
                )}
                {has('audio') && (
                    <Lane name="Audio">
                        {speech.map((loud, minute) => (
                            // eslint-disable-next-line react/no-array-index-key -- a minute is its place
                            <span key={minute} aria-hidden="true" className="plus-recording-lane__bar" style={{ '--from': share(minute * 60), '--span': share(60), '--loud': loud }} />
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
                    <Lane name="Chat">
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
