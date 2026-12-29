import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    Avatar,
    Button,
    Checkbox,
    EmptyState,
    ScrollBar,
    Section,
    SegmentedControl,
    Select,
    StatusTag,
} from '@/components';

import './RecordingReview.scss';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { AREAS } from './fixtures.js';
import { CONDUCT, formatAt, isInside, rangeOf, SHORT_AREAS, spokenAt, visitFor } from './reviewModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Selection', 'Common actions', 'Empty'];

const VIEWS = [{ value: 'all', label: 'All' }, { value: 'flagged', label: 'Flagged' }];
const AREA_OPTIONS = AREAS.map((value) => ({ value, label: value }));

const EVENTS = {
    quiet: { label: 'Quiet', appearance: 'warning' },
    screen: { label: 'On screen', appearance: 'info' },
    iready: { label: 'iReady', appearance: 'info' },
    chat: { label: 'Chat', appearance: 'neutral' },
    moment: { label: 'AI note', appearance: 'neutral' },
};

/** How long a line lasts when it has no end of its own, in seconds. */
const LINE_SECONDS = 12;

const initialsOf = (name) => name.replace('.', '').split(' ').map((part) => part[0]).join('').slice(0, 2);

/** One line: a box to pick it, its time, and who said what or what happened. */
const Line = ({ line, isRemark, isFlagged, isNow, isPicked, onPick, onSeek }) => {
    const event = EVENTS[line.kind];
    return (
        <li className="plus-transcript__line" data-kind={event ? line.kind : undefined} data-flagged={isFlagged ? '' : undefined} data-remark={isRemark ? '' : undefined} data-now={isNow ? '' : undefined} data-picked={isPicked ? '' : undefined} data-line-at={line.at}>
            <Checkbox checked={isPicked} onCheckedChange={() => onPick(line.at)} aria-label={`Pick the line at ${spokenAt(line.at)}`} />
            <Button
                className="plus-transcript__time"
                appearance="subtle"
                spacing="compact"
                text={formatAt(line.at)}
                aria-label={`Go to ${formatAt(line.at)}`}
                onClick={() => onSeek(line.at)}
            />
            <div className="plus-transcript__words">
                {event ? (
                    <span className="plus-transcript__event">
                        <StatusTag appearance={event.appearance}>{event.label}</StatusTag>
                        <span className="body-default">{line.to ? `${rangeOf({ from: line.at, to: line.to })}. ${line.text}` : line.text}</span>
                    </span>
                ) : (
                    <>
                        <span className="body-sm plus-transcript__who" data-role={line.role}>{`${line.who}, ${line.role}`}</span>
                        <span className="body-default">{line.text}</span>
                    </>
                )}
            </div>
        </li>
    );
};

Line.propTypes = {
    line: PropTypes.object.isRequired,
    isRemark: PropTypes.bool,
    isFlagged: PropTypes.bool,
    isNow: PropTypes.bool,
    isPicked: PropTypes.bool,
    onPick: PropTypes.func.isRequired,
    onSeek: PropTypes.func.isRequired,
};

/** What the picked lines can do: copy when they are, or become a flag. */
const PickBar = ({ range, onCopy, onFlag, onClear }) => {
    const [area, setArea] = useState(CONDUCT);
    const [isCopied, setIsCopied] = useState(false);
    useEffect(() => setIsCopied(false), [range.from, range.to]);
    return (
        <div role="group" aria-label="Picked lines" style={{ ...column('var(--stack-md)'), paddingBlock: 'var(--stack-md)' }}>
            <div style={{ ...row, flexWrap: 'wrap' }}>
                <span className="body-default" style={{ fontVariantNumeric: 'tabular-nums' }}>{rangeOf(range)}</span>
                <Button
                    appearance="subtle"
                    spacing="compact"
                    iconBefore={isCopied ? 'check' : 'copy'}
                    text={isCopied ? 'Copied' : 'Copy time'}
                    onClick={async () => {
                        await onCopy(rangeOf(range));
                        setIsCopied(true);
                    }}
                />
                <Button appearance="subtle" spacing="compact" text="Clear" aria-label="Clear the picked lines" onClick={onClear} />
            </div>
            <div style={{ ...row, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: '1 1 calc(var(--width-500) * 3)', minInlineSize: 0 }}>
                    <Select label="Area" options={AREA_OPTIONS} value={area} onValueChange={setArea} isSearchable={false} clearable={false} spacing="compact" />
                </div>
                <Button appearance="default" iconBefore="flag" text="Flag these lines" onClick={() => onFlag({ ...range, area })} />
            </div>
        </div>
    );
};

PickBar.propTypes = {
    range: PropTypes.object.isRequired,
    onCopy: PropTypes.func.isRequired,
    onFlag: PropTypes.func.isRequired,
    onClear: PropTypes.func.isRequired,
};

/** The stretch of lines from one second to another, as a pick or a flag covers them. */
const stretchOf = (lines, picked) => {
    if (picked.length === 0) return null;
    const from = Math.min(...picked);
    const last = lines.findLast((line) => line.at <= Math.max(...picked));
    return { from, to: last?.to ?? Math.max(...picked) + LINE_SECONDS };
};

/**
 * What was said and what happened, by visit. A line's time moves the recording
 * there; its box picks it, and a second box picks everything between. A flagged
 * stretch opens with its flag, which opens the decision. Flagged keeps only the
 * visits that hold one.
 */
const Transcript = ({
    recording,
    flags,
    activeFlagId = null,
    time,
    defaultView = 'all',
    defaultPicked = [],
    onSeek,
    onSelectFlag,
    onFlagLines,
    onPickedChange,
    onCopy = (text) => navigator.clipboard?.writeText(text),
}) => {
    const { visits, lines } = recording;
    const [view, setView] = useState(defaultView);
    const [picked, setPicked] = useState(defaultPicked);
    const flagged = new Set(flags.map((flag) => visitFor(visits, flag.from).id));
    const active = flags.find((flag) => flag.id === activeFlagId);
    const [open, setOpen] = useState(() => [visitFor(visits, active?.from ?? 0).id]);
    const root = useRef(null);
    const boxRef = useRef(null);

    const pick = (next) => {
        setPicked(next);
        onPickedChange?.(stretchOf(lines, next));
    };
    // Another box picks the whole stretch up to it; one inside the stretch starts over from there.
    const toggle = (at) => {
        const range = stretchOf(lines, picked);
        if (picked.includes(at)) pick(picked.length === 1 ? [] : [at]);
        else if (!range) pick([at]);
        else pick(lines.map((line) => line.at).filter((other) => other >= Math.min(range.from, at) && other <= Math.max(...picked, at)));
    };

    // The visit of the flag being decided opens, and its first line comes into the transcript's own view.
    useEffect(() => {
        if (!active) return undefined;
        const id = visitFor(visits, active.from).id;
        setOpen((all) => (all.includes(id) ? all : [...all, id]));
        const later = setTimeout(() => {
            const head = root.current?.querySelector(`[data-flag-head="${active.id}"]`);
            const box = boxRef.current;
            if (!head || !box) return;
            // The flag's heading goes to the top, so no line is cut in half above it.
            const offsetOf = (el) => box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top;
            const end = box.scrollHeight - box.clientHeight;
            const want = offsetOf(head);
            // Too near the end to reach the top: stop at a line's edge above it instead.
            const edge = want <= end ? want : Math.max(0, ...[...box.querySelectorAll('li')].map(offsetOf).filter((top) => top <= end));
            box.scrollTo?.({ top: edge });
        }, 300);
        return () => clearTimeout(later);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only another flag moves it
    }, [activeFlagId, recording.id]);

    const range = stretchOf(lines, picked);
    const nowAt = lines.findLast((line) => line.at <= time && time - line.at <= LINE_SECONDS)?.at;
    const shown = visits.filter((visit) => view === 'all' || flagged.has(visit.id));

    const linesOf = (visit) => {
        const own = lines.filter((line) => visitFor(visits, line.at).id === visit.id);
        const heads = flags.filter((flag) => visitFor(visits, flag.from).id === visit.id);
        return own.flatMap((line, i) => [
            ...heads.filter((flag) => flag.from <= line.at && (i === 0 || flag.from > own[i - 1].at)).map((flag) => ({ flag })),
            { line },
        ]).concat(heads.filter((flag) => own.length === 0 || flag.from > own.at(-1).at).map((flag) => ({ flag })));
    };

    const list = (
        <Accordion
            multiple
            appearance="grouped"
            flush
            label="Visits"
            value={open}
            onValueChange={(next) => setOpen(next ?? [])}
            items={shown.map((visit) => ({
                value: visit.id,
                elemBefore: <Avatar size={24} initials={initialsOf(visit.student)} />,
                header: (
                    <span className="plus-transcript__visit">
                        <span>{`${visit.student}, ${visit.round.toLowerCase()}`}</span>
                        {' '}
                        <span className="body-sm" style={subtle}>{rangeOf(visit)}</span>
                    </span>
                ),
                body: (
                    <ul className="plus-transcript__lines">
                        {linesOf(visit).map(({ flag, line }) => (flag ? (
                            <li key={flag.id} data-flag-head={flag.id}>
                                <Button
                                    appearance="default"
                                    spacing="compact"
                                    isSelected={flag.id === activeFlagId}
                                    iconBefore="flag"
                                    text={`Flag ${flags.indexOf(flag) + 1}: ${[SHORT_AREAS[flag.area] ?? flag.area, flag.severity].filter(Boolean).join(', ')}`}
                                    onClick={() => onSelectFlag?.(flag)}
                                />
                            </li>
                        ) : (
                            <Line
                                key={`${line.at}-${line.kind}`}
                                line={line}
                                isRemark={line.kind === 'speech' && flags.some((f) => f.from === line.at)}
                                isFlagged={flags.some((f) => isInside(line.at, f))}
                                isNow={line.at === nowAt}
                                isPicked={Boolean(range) && isInside(line.at, range) && picked.includes(line.at)}
                                onPick={toggle}
                                onSeek={(at) => onSeek?.(at)}
                            />
                        )))}
                    </ul>
                ),
            }))}
        />
    );

    return (
        <div ref={root} data-testid="transcript">
            <Section
                title="Transcript"
                spacing="default"
                actions={<SegmentedControl label="Show" options={VIEWS} value={view} onValueChange={setView} spacing="compact" />}
            >
                {range && (
                    <PickBar
                        range={range}
                        onCopy={onCopy}
                        onFlag={(stretch) => {
                            pick([]);
                            onFlagLines?.(stretch);
                        }}
                        onClear={() => pick([])}
                    />
                )}
                {shown.length === 0 ? (
                    <EmptyState spacing="compact" icon="flag" header="No flags in this recording" primaryAction={<Button appearance="default" text="Show all" onClick={() => setView('all')} />} />
                ) : <ScrollBar ref={boxRef} maxHeight="var(--_transcript-max)" aria-label="Transcript">{list}</ScrollBar>}
            </Section>
        </div>
    );
};

Transcript.propTypes = {
    /** The recording as `reviewOf` gives it: its `visits` and `lines`. */
    recording: PropTypes.object.isRequired,
    /** Its flags in time order. */
    flags: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** The flag being decided: its visit opens. */
    activeFlagId: PropTypes.string,
    /** Where the recording is, in seconds: the line being said is marked. */
    time: PropTypes.number.isRequired,
    /** `all`, or `flagged` for only the visits that hold a flag. */
    defaultView: PropTypes.oneOf(['all', 'flagged']),
    /** The lines picked at first, by their second. */
    defaultPicked: PropTypes.arrayOf(PropTypes.number),
    /** Called with the second of the line whose time is pressed. */
    onSeek: PropTypes.func,
    /** Called with the flag whose mark is pressed. */
    onSelectFlag: PropTypes.func,
    /** Called with `{ from, to, area }` when the picked lines become a flag. */
    onFlagLines: PropTypes.func,
    /** Called with the picked stretch, or null. */
    onPickedChange: PropTypes.func,
    /** Copies the picked time. */
    onCopy: PropTypes.func,
};

export default Transcript;
