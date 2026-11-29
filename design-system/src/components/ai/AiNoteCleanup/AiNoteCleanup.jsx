import React, { useEffect, useId, useState } from 'react';
import PropTypes from 'prop-types';
import { Button as BaseButton } from '@base-ui/react/button';
import Button from '../../forms-and-inputs/Button';
import TextArea from '../../forms-and-inputs/TextArea';
import Icon from '../../images-and-icons/Icon';
import GenerativeBorder from '../GenerativeBorder';
import AiIcon from '../AiIcon';
import Popup from '../../overlays-and-layering/Popup';
import './AiNoteCleanup.scss';

export const AI_NOTE_STATUSES = ['idle', 'working', 'review'];

/** The two things a tidy does, named while it works. */
export const AI_NOTE_STEPS = ['Reading your note', 'Fixing wording only'];

/** One array for every render, so the review's reset effect runs only when a review arrives. */
const NO_SEGMENTS = [];

/** The note with every change decided: kept changes take the new words, the rest the old. */
const resolve = (segments, decisions) => segments
    .map((segment) => {
        if (typeof segment === 'string') return segment;
        return decisions[segment.id] === 'kept' ? segment.to : segment.from;
    })
    .join('');

/**
 * `AiNoteCleanup` — a note field the AI can tidy. It fixes wording only, and
 * the person keeps or undoes each change.
 *
 * THREE STATES, set by `status`:
 * - **idle**: a TextArea with "Tidy up" inside it. With nothing written there
 *   is no Tidy up.
 * - **working**: the Generative border turns, light sweeps the field, and two
 *   steps are named in turn, "Reading your note" then "Fixing wording only".
 * - **review**: each change is tinted in place. Hover or focus one to see what
 *   it was, then Keep or Undo it; the field counts what is left and offers
 *   "Undo all" and "Keep all".
 *
 * `segments` is the tidied note in order: plain strings, and changes as
 * `{ id, from, to }`. When the last change is decided, `onResolve` gets the
 * note as it now reads and the page goes back to `idle` with it.
 */
const AiNoteCleanup = ({
    label = 'Session note',
    time,
    placeholder,
    value,
    defaultValue = '',
    onChange,
    status = 'idle',
    step = 0,
    segments = NO_SEGMENTS,
    onTidy,
    onResolve,
    rows = 2,
    className = '',
}) => {
    const [ownValue, setOwnValue] = useState(defaultValue);
    const [decisions, setDecisions] = useState({});
    const fieldId = useId();
    const controlled = value !== undefined;
    const text = controlled ? value : ownValue;

    // A new review starts with nothing decided.
    useEffect(() => { setDecisions({}); }, [segments]);

    const changes = segments.filter((segment) => typeof segment !== 'string');
    const left = changes.filter((change) => !decisions[change.id]).length;

    const update = (next) => {
        if (!controlled) setOwnValue(next);
        onChange?.(next);
    };

    const decide = (ids, decision) => {
        const next = { ...decisions };
        ids.forEach((id) => { next[id] = decision; });
        setDecisions(next);
        if (changes.every((change) => next[change.id])) {
            const note = resolve(segments, next);
            update(note);
            onResolve?.(note);
        }
    };
    const undecided = () => changes.filter((change) => !decisions[change.id]).map((change) => change.id);

    const classes = ['plus-ai-note', `plus-ai-note--${status}`, className].filter(Boolean).join(' ');

    // Beside the label: when the note was written, or that it may be left empty.
    const legend = (labelProps) => (
        <div className="plus-ai-note__legend">
            {labelProps ? <label className="plus-ai-note__label" {...labelProps}>{label}</label> : <span className="plus-ai-note__label">{label}</span>}
            {time && <span className="plus-ai-note__time">{time}</span>}
            {!time && text.trim() === '' && <span className="plus-ai-note__time">(optional)</span>}
        </div>
    );

    // A review with nothing in it would resolve to an empty note: show the field instead.
    if (status === 'review' && segments.length > 0) {
        return (
            <div className={classes}>
                {legend()}
                <div className="plus-ai-note__review" role="group" aria-label={`${label}, suggested changes`}>
                    <p className="plus-ai-note__text">
                        {segments.map((segment, index) => {
                            if (typeof segment === 'string') return <React.Fragment key={index}>{segment}</React.Fragment>;
                            const decision = decisions[segment.id];
                            if (decision) {
                                return <React.Fragment key={segment.id}>{decision === 'kept' ? segment.to : segment.from}</React.Fragment>;
                            }
                            return (
                                <Popup
                                    key={segment.id}
                                    triggerType={['hover', 'focus', 'click']}
                                    placement="top"
                                    label={`Change from ${segment.from}`}
                                    trigger={<BaseButton className="plus-ai-note__change">{segment.to}</BaseButton>}
                                >
                                    <div className="plus-ai-note__was">
                                        <span>Was <s>{segment.from}</s></span>
                                        <Button appearance="subtle" spacing="compact" iconBefore="check" text="Keep" onClick={() => decide([segment.id], 'kept')} />
                                        <Button appearance="subtle" spacing="compact" iconBefore="rotate-left" text="Undo" onClick={() => decide([segment.id], 'undone')} />
                                    </div>
                                </Popup>
                            );
                        })}
                    </p>
                    <div className="plus-ai-note__actions">
                        <span className="plus-ai-note__count" role="status">{`${left} ${left === 1 ? 'change' : 'changes'}`}</span>
                        <span className="plus-ai-note__separator" aria-hidden="true">·</span>
                        <Button appearance="subtle" spacing="compact" text="Undo all" onClick={() => decide(undecided(), 'undone')} />
                        <span className="plus-ai-note__separator" aria-hidden="true">·</span>
                        <Button appearance="primary" spacing="compact" text="Keep all" onClick={() => decide(undecided(), 'kept')} />
                    </div>
                </div>
            </div>
        );
    }

    const working = status === 'working';
    return (
        <div className={classes}>
            {legend({ htmlFor: fieldId })}
            <GenerativeBorder isActive={working} radius="radius-control-lg">
                <div className="plus-ai-note__field">
                    <TextArea
                        id={fieldId}
                        rows={rows}
                        placeholder={placeholder}
                        value={text}
                        readOnly={working}
                        aria-busy={working || undefined}
                        onChange={(event) => update(event.target.value)}
                    />
                    {working && <span className="plus-ai-note__sweep" aria-hidden="true" />}
                    {working ? (
                        <ol className="plus-ai-note__steps">
                            {AI_NOTE_STEPS.map((name, index) => {
                                let state = 'waiting';
                                if (index < step) state = 'done';
                                else if (index === step) state = 'current';
                                return (
                                    <li key={name} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
                                        <span className="plus-ai-note__mark" aria-hidden="true">
                                            {state === 'done' ? <Icon name="check" size={12} /> : <span className="plus-ai-note__dot" />}
                                        </span>
                                        {name}
                                    </li>
                                );
                            })}
                        </ol>
                    ) : (
                        text.trim() !== '' && (
                            <div className="plus-ai-note__actions">
                                <Button appearance="subtle" spacing="compact" iconBefore={<AiIcon name="generate" size={12} className="plus-ai-note__ai" />} text="Tidy up" onClick={onTidy} />
                            </div>
                        )
                    )}
                    <span className="plus-ai-note__sr" role="status">{working ? AI_NOTE_STEPS[step] ?? '' : ''}</span>
                </div>
            </GenerativeBorder>
        </div>
    );
};

AiNoteCleanup.propTypes = {
    /** The field's label. */
    label: PropTypes.string,
    /** When the note was written, beside the label, such as "3:52 PM". */
    time: PropTypes.string,
    /** Shown in an empty field, such as "Add a note about Maya". */
    placeholder: PropTypes.string,
    /** The note, when the page owns it. Pair it with `onChange`. */
    value: PropTypes.string,
    /** The note to start with, when the field holds its own. */
    defaultValue: PropTypes.string,
    /** Called with the note on each edit and when a review ends. */
    onChange: PropTypes.func,
    /** Writing, being tidied or reviewing the changes. */
    status: PropTypes.oneOf(AI_NOTE_STATUSES),
    /** While working, which step is under way: 0 reading, 1 fixing. */
    step: PropTypes.number,
    /** In review, the tidied note: strings and `{ id, from, to }` changes, in order. */
    segments: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({ id: PropTypes.string.isRequired, from: PropTypes.string.isRequired, to: PropTypes.string.isRequired }),
    ])),
    /** Called by "Tidy up": the page's cue to start. */
    onTidy: PropTypes.func,
    /** Called with the final note once every change is decided. */
    onResolve: PropTypes.func,
    /** The field's height in rows. */
    rows: PropTypes.number,
    /** Extra class names. */
    className: PropTypes.string,
};

export default AiNoteCleanup;
