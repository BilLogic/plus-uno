import React, { useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Collapsible, CollapsibleTrigger } from '@ui-sdk/react/collapsible';
import { headingTag, useHeadingLevel } from '@/lib/headingLevel';
import Button from '../../forms-and-inputs/Button';
import LinkButton from '../../forms-and-inputs/LinkButton';
import VisuallyHidden from '../../text-and-data-display/VisuallyHidden';
import './EvidenceBlock.scss';

export const EVIDENCE_KINDS = ['excerpt', 'chart'];

/** Seconds as m:ss, the way a recording's clock reads. */
const clock = (seconds) => {
    const whole = Math.max(0, Math.round(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

/**
 * The recording's address with the span in it, as a media fragment: `#t=start,end`
 * (or `#t=start` with no end). Without a start it is the address as given.
 */
export const recordingHref = ({ href, start, end }) => {
    if (typeof start !== 'number') return href;
    const base = href.split('#')[0];
    return `${base}#t=${typeof end === 'number' ? `${start},${end}` : start}`;
};

/** One spoken line: who said it and when, then the words. The claim is a highlight. */
const Line = ({ speaker, time, text, isClaim = false }) => {
    const meta = [speaker, time].filter(Boolean).join(', ');
    const words = <span className="plus-evidence__text">{text}</span>;
    return (
        <li className="plus-evidence__line">
            {meta && <span className="plus-evidence__meta">{`${meta}:`}</span>}
            {meta && ' '}
            {isClaim ? <mark className="plus-evidence__claim"><VisuallyHidden>Flagged: </VisuallyHidden>{words}</mark> : words}
        </li>
    );
};

const LINE_SHAPE = PropTypes.shape({
    speaker: PropTypes.string,
    time: PropTypes.string,
    text: PropTypes.string.isRequired,
    isClaim: PropTypes.bool,
});

/**
 * `EvidenceBlock` — what a proposal rests on, close enough to check without
 * opening another page: a sunken block titled "Evidence".
 *
 * - **excerpt** (the default) shows `lines`, the claim line highlighted, and a
 *   link button, "Show conversation around it", that opens the `before` and
 *   `after` lines around them ("Hide conversation around it" closes them again,
 *   and `aria-expanded` follows). Without surrounding lines there is no button.
 * - **chart** holds a chart passed as `children`, for a point that compares things.
 * - **recording** adds a link to the recording at the span: "Open recording at
 *   9:09" for an excerpt, "Open recording" for a chart. The address carries the
 *   span as `#t=start,end`.
 */
const EvidenceBlock = ({
    kind = 'excerpt',
    title = 'Evidence',
    lines = [],
    before = [],
    after = [],
    recording,
    open,
    defaultOpen,
    onOpenChange,
    isExpanded,
    defaultExpanded = false,
    onToggle,
    children,
    className = '',
}) => {
    const Title = headingTag(useHeadingLevel() + 1);
    const controlledOpen = open !== undefined ? open : isExpanded;
    const initialOpen = defaultOpen !== undefined ? defaultOpen : defaultExpanded;
    const isControlled = controlledOpen !== undefined;
    const [own, setOwn] = useState(initialOpen);
    const lastControlledRef = useRef(isControlled ? controlledOpen : initialOpen);
    const wasControlledRef = useRef(isControlled);
    if (isControlled) {
        lastControlledRef.current = controlledOpen;
    } else if (wasControlledRef.current && own !== lastControlledRef.current) {
        setOwn(lastControlledRef.current);
    }
    wasControlledRef.current = isControlled;

    const expanded = isControlled ? controlledOpen : own;
    const regionId = useId();
    const isChart = kind === 'chart';
    const hasAround = !isChart && (before.length > 0 || after.length > 0);

    const handleOpenChange = (next, details) => {
        if (!isControlled) setOwn(next);
        onOpenChange?.(next, details);
        onToggle?.(next);
    };

    const spoken = isChart ? [] : [...(expanded ? before : []), ...lines, ...(expanded ? after : [])];
    const at = recording?.time ?? (typeof recording?.start === 'number' ? clock(recording.start) : undefined);
    const recordingName = !isChart && at ? `Open recording at ${at}` : 'Open recording';

    const bodyContent = (
        <div className="plus-evidence__body">
            {isChart ? children : (
                <ul id={regionId} className="plus-evidence__lines">
                    {spoken.map((line, index) => <Line key={`${line.time ?? ''}-${index}`} {...line} />)}
                </ul>
            )}
            {(hasAround || recording) && (
                <div className="plus-evidence__actions">
                    {hasAround && (
                        <CollapsibleTrigger
                            render={(triggerProps) => (
                                <Button
                                    {...triggerProps}
                                    appearance="link"
                                    text={expanded ? 'Hide conversation around it' : 'Show conversation around it'}
                                    aria-controls={regionId}
                                />
                            )}
                        />
                    )}
                    {recording && (
                        <LinkButton appearance="link" href={recordingHref(recording)} text={recordingName} />
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div className={['plus-evidence', className].filter(Boolean).join(' ')}>
            <Title className="plus-evidence__title">{title}</Title>
            {hasAround ? (
                <Collapsible open={expanded} onOpenChange={handleOpenChange}>
                    {bodyContent}
                </Collapsible>
            ) : bodyContent}
        </div>
    );
};

EvidenceBlock.propTypes = {
    /** `excerpt` shows lines of what was said, with the claim highlighted. `chart` holds a chart passed as `children`. */
    kind: PropTypes.oneOf(EVIDENCE_KINDS),
    /** The block's heading. */
    title: PropTypes.string,
    /** The excerpt: the lines the claim rests on. Mark the claim line with `isClaim`. */
    lines: PropTypes.arrayOf(LINE_SHAPE),
    /** The lines just before the excerpt, shown by "Show conversation around it". */
    before: PropTypes.arrayOf(LINE_SHAPE),
    /** The lines just after the excerpt, shown by "Show conversation around it". */
    after: PropTypes.arrayOf(LINE_SHAPE),
    /** The recording the evidence comes from. `href` is its address, `start` and `end` the span in seconds, and `time` the words for the start when they differ from the clock (`4:09`). */
    recording: PropTypes.shape({
        href: PropTypes.string.isRequired,
        start: PropTypes.number,
        end: PropTypes.number,
        time: PropTypes.string,
    }),
    /** Controls whether the surrounding lines show. Pair it with `onOpenChange`. */
    open: PropTypes.bool,
    /** Deprecated alias for `open`. */
    isExpanded: PropTypes.bool,
    /** Whether the surrounding lines start shown, when the block holds its own state. */
    defaultOpen: PropTypes.bool,
    /** Deprecated alias for `defaultOpen`. */
    defaultExpanded: PropTypes.bool,
    /** Called with `(open, details)` when "Show" or "Hide conversation around it" is pressed. */
    onOpenChange: PropTypes.func,
    /** Deprecated alias for `onOpenChange`. */
    onToggle: PropTypes.func,
    /** `chart` only: the chart that is the evidence. */
    children: PropTypes.node,
    /** Extra class names added to the block beside the component's own. */
    className: PropTypes.string,
};

export default EvidenceBlock;
