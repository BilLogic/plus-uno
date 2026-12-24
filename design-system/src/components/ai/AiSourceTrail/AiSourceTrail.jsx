import React, { useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { readPx } from '@/lib/overlay';
import Icon from '../../images-and-icons/Icon';
import './AiSourceTrail.scss';

/** Bar heights for the recording preview, out of 40. Decorative: the marked span carries the meaning. */
const WAVE = [
    21, 24, 21, 21, 23, 25, 13, 12, 23, 22, 26, 12, 10, 21, 16, 11, 9, 24, 8, 26, 19, 21, 26, 12, 26, 2, 4, 2,
    2, 2, 2, 2, 4, 2, 3, 3, 3, 4, 2, 23, 14, 16, 22, 7, 9, 21, 15, 20, 24, 9, 15, 17, 14, 23, 16, 7,
];
const WAVE_BAR = 10;

/** How long one source's preview plays, and the least time AiQuestionBlock keeps it on screen. */
export const AI_SOURCE_STEP_MS = 1800;

const sourceShape = PropTypes.shape({
    /** A stable id. */
    key: PropTypes.string.isRequired,
    /** A Font Awesome Free icon name for the kind of source. */
    icon: PropTypes.string.isRequired,
    /** The source's name in the trail, such as "Past session transcript". */
    label: PropTypes.string.isRequired,
    /** What is happening while it is read, such as "Reading a past transcript". */
    status: PropTypes.string.isRequired,
    /** Lines from the source. The one with `hit` is the one that mattered. */
    lines: PropTypes.arrayOf(PropTypes.shape({ when: PropTypes.string, text: PropTypes.string.isRequired, hit: PropTypes.bool })),
    /** A recording's span instead of lines: the clip's ends, the marked moment and where it sits (0 to 1). */
    clip: PropTypes.shape({ start: PropTypes.string, end: PropTypes.string, mark: PropTypes.string, from: PropTypes.number, to: PropTypes.number }),
    /** One line on what this source showed. */
    finding: PropTypes.string,
});

/** A share of the clip (0 to 1) as a CSS length. */
const percent = (share) => `${share * 100}%`;

/** Where the marked span sits on the recording: read from the data, so it is set inline. */
const spanOf = ({ from, to }) => {
    const start = percent(from);
    const size = percent(to - from);
    return { insetInlineStart: start, inlineSize: size };
};

/** Center of the marked span (0 to 1), clamped inside the recording. */
const markShare = ({ from, to }) => Math.min(Math.max((from + to) / 2, 0), 1);

/** Fallback gap in px when `--inline-sm` can't be read; matches `--inline-sm`. */
const EDGE_GAP = 4;

/** Places the marked time under its stretch, clamped inside the row, hiding any edge time it touches. */
const ClipTimes = ({ clip }) => {
    const rowRef = useRef(null);
    const startRef = useRef(null);
    const markRef = useRef(null);
    const endRef = useRef(null);
    const [layout, setLayout] = useState(null);
    const mid = markShare(clip);

    useLayoutEffect(() => {
        const row = rowRef.current;
        const mark = markRef.current;
        if (!row || !mark) return undefined;

        const measure = () => {
            const rowWidth = row.offsetWidth;
            const markWidth = mark.offsetWidth;
            if (!rowWidth || !markWidth) return;
            const gap = readPx('--inline-sm', EDGE_GAP);
            const ideal = mid * rowWidth - markWidth / 2;
            const start = Math.min(Math.max(0, ideal), Math.max(0, rowWidth - markWidth));
            const end = start + markWidth;
            const startWidth = startRef.current?.offsetWidth ?? 0;
            const endWidth = endRef.current?.offsetWidth ?? 0;
            const hideStart = Boolean(clip.start) && start < startWidth + gap;
            const hideEnd = Boolean(clip.end) && end > rowWidth - endWidth - gap;
            setLayout((prev) => (
                prev && prev.start === start && prev.hideStart === hideStart && prev.hideEnd === hideEnd
                    ? prev
                    : { start, hideStart, hideEnd }
            ));
        };

        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        return () => observer.disconnect();
    }, [mid, clip.start, clip.mark, clip.end]);

    const markStyle = layout
        ? { insetInlineStart: `${layout.start}px`, transform: 'none' }
        : { insetInlineStart: percent(mid) };

    return (
        <div ref={rowRef} className="plus-ai-trail__times">
            <span ref={startRef} data-touching={layout?.hideStart ? '' : undefined}>{clip.start}</span>
            <span ref={markRef} className="plus-ai-trail__mark" style={markStyle}>{clip.mark}</span>
            <span ref={endRef} data-touching={layout?.hideEnd ? '' : undefined}>{clip.end}</span>
        </div>
    );
};

ClipTimes.propTypes = {
    clip: PropTypes.shape({ start: PropTypes.string, end: PropTypes.string, mark: PropTypes.string, from: PropTypes.number, to: PropTypes.number }).isRequired,
};

const Preview = ({ source }) => (
    <div className="plus-ai-trail__preview">
        <div className="plus-ai-trail__frame">
            {source.clip ? (
                <div className="plus-ai-trail__clip">
                    <div className="plus-ai-trail__wave">
                        <span className="plus-ai-trail__span" style={spanOf(source.clip)} />
                        <svg viewBox={`0 0 ${WAVE.length * WAVE_BAR} 40`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
                            {WAVE.map((height, index) => (
                                <rect key={index} x={index * WAVE_BAR} y={(40 - height) / 2} width={WAVE_BAR - 2} height={height} rx="1" />
                            ))}
                        </svg>
                        <span className="plus-ai-trail__playhead" />
                    </div>
                    <ClipTimes clip={source.clip} />
                </div>
            ) : (
                <div className="plus-ai-trail__window">
                    <span className="plus-ai-trail__sweep" />
                    <ul className="plus-ai-trail__lines">
                        {(source.lines ?? []).map((line, index) => (
                            <li key={index} className={line.hit ? 'plus-ai-trail__line plus-ai-trail__line--hit' : 'plus-ai-trail__line'}>
                                {line.when && <span className="plus-ai-trail__when">{line.when}</span>}
                                <span className="plus-ai-trail__text">{line.text}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
        {source.finding && <p className="plus-ai-trail__finding">{source.finding}</p>}
    </div>
);

Preview.propTypes = { source: sourceShape.isRequired };

/**
 * `AiSourceTrail` — what the AI is reading, one source at a time: a trail of
 * steps on the left, and a preview of the current source on the right with the
 * line that mattered and what it showed.
 *
 * `read` is how many sources are finished. The next one is current, and once all
 * are read the preview stays on the last. It is presentational: the owner moves
 * `read` as the real work finishes, no faster than `stepMs`, which is also how
 * long one preview takes to play.
 *
 * The trail and the previews are decoration for sighted people. Pair it with a
 * live status line that names the current source, as AiQuestionBlock does.
 */
const AiSourceTrail = ({ sources, read = 0, stepMs = AI_SOURCE_STEP_MS, className = '' }) => {
    const current = Math.min(read, sources.length - 1);
    const source = sources[current];
    if (!source) return null;
    const stepDuration = `${stepMs}ms`;
    return (
        <div className={['plus-ai-trail', className].filter(Boolean).join(' ')} style={{ '--ai-trail-step': stepDuration }}>
            <div className="plus-ai-trail__layout">
                <ol className="plus-ai-trail__steps">
                    {sources.map((item, index) => {
                        let state = 'waiting';
                        if (index < read) state = 'done';
                        else if (index === current) state = 'current';
                        return (
                            <li
                                key={item.key}
                                className="plus-ai-trail__step"
                                data-state={state}
                                aria-current={state === 'current' ? 'step' : undefined}
                            >
                                <span className="plus-ai-trail__node" aria-hidden="true">
                                    <Icon name={state === 'done' ? 'check' : item.icon} size={12} />
                                </span>
                                <span className="plus-ai-trail__label">{item.label}</span>
                                {/* The check is decoration, so the words carry it too. */}
                                {state === 'done' && <span className="visually-hidden">, read</span>}
                            </li>
                        );
                    })}
                </ol>
                <div aria-hidden="true">
                    <Preview key={source.key} source={source} />
                </div>
            </div>
        </div>
    );
};

AiSourceTrail.propTypes = {
    /** The sources, in the order they are read. */
    sources: PropTypes.arrayOf(sourceShape).isRequired,
    /** How many sources are finished. */
    read: PropTypes.number,
    /** How long one source's preview plays, in milliseconds. */
    stepMs: PropTypes.number,
    /** Extra class names. */
    className: PropTypes.string,
};

export const AI_SOURCE_SHAPE = sourceShape;
export default AiSourceTrail;
