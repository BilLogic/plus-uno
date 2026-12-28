import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { createUndoStack, matchesShortcut } from '@ui-sdk/core';
import { Label } from '@ui-sdk/react/label';
import { useAgentLayer } from '@/lib/agentLayer';
import Button from '../../buttons/Button';
import TextArea from '../../forms-and-inputs/TextArea';
import Icon from '../../images-and-icons/Icon';
import GenerativeBorder from '../GenerativeBorder';
import AiIcon from '../AiIcon';
import Popup from '../../containers/Popup';
import './AiNoteCleanup.scss';

export const AI_NOTE_STATUSES = ['idle', 'working', 'review'];

/** The two things a tidy does, named while it works. */
export const AI_NOTE_STEPS = ['Reading your note', 'Fixing wording only'];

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
 * - **review**: each change is tinted in place. Hover one, or press Enter on
 *   it, to see what it was, then Keep or Undo it; the field counts what is left
 *   and offers "Undo all" and "Keep all". Mod and Z takes back the last Keep or
 *   Undo while changes are left, and Mod, Shift and Z makes it again.
 *
 * `segments` is the tidied note in order: plain strings, and changes as
 * `{ id, from, to }`. When the last change is decided, `onResolve` gets the
 * note as it now reads and the page goes back to `idle` with it. When it
 * returns a promise that rejects, every change can be decided again.
 *
 * Focus that is inside the component stays inside: on the note while it works,
 * on the first change when the review arrives, on the next change after Keep or
 * Undo, and on the note once all are decided. Focus elsewhere is left alone.
 * One status line announces the step, the changes left and the finish.
 */
const AiNoteCleanup = ({
    label = 'Session note',
    time,
    placeholder,
    value,
    defaultValue = '',
    onValueChange: onChange,
    status = 'idle',
    step = 0,
    segments = NO_SEGMENTS,
    onTidy,
    onResolve,
    rows = 2,
    className = '',
}) => {
    const [ownValue, setOwnValue] = useState(defaultValue ?? '');
    const [decisions, setDecisions] = useState({});
    const [finished, setFinished] = useState(false);
    const fieldId = useId();
    const rootRef = useRef(null);
    const reviewRef = useRef(null);
    const controlled = value !== undefined;
    // `null` is an empty value, as it is in every field.
    const text = controlled ? value ?? '' : ownValue;

    // A new review starts with nothing decided: other changes, or the same ones once `status` has left the review.
    // By their words, since a page may write the list where it uses it, a new array each time it draws.
    const changesKey = JSON.stringify(segments);
    // The choices made so far in this review, for Mod and Z.
    const [history] = useState(() => createUndoStack({}));
    const review = useRef(0);
    useEffect(() => {
        review.current += 1;
        setDecisions({});
        history.reset({});
    }, [status, changesKey, history]);
    // A new tidy has not finished yet.
    useEffect(() => { if (status !== 'idle') setFinished(false); }, [status]);

    // A review with nothing in it would resolve to an empty note: show the field instead.
    let view = status === 'working' ? 'working' : 'idle';
    if (status === 'review' && segments.length > 0) view = 'review';

    const changes = segments.filter((segment) => typeof segment !== 'string');
    const left = changes.filter((change) => !decisions[change.id]).length;
    const inPlaces = (effect) => (left > 0 ? `${effect} in ${left} ${left === 1 ? 'place' : 'places'}` : 'Every change is already decided');

    // Whether focus is in here, the change popups included, read before the DOM changes under it.
    const hasFocus = () => {
        const active = typeof document === 'undefined' ? null : document.activeElement;
        if (!active) return false;
        return Boolean(rootRef.current?.contains(active)) || active.closest('[data-ai-note]')?.dataset.aiNote === fieldId;
    };
    const heldFocus = useRef(false);
    heldFocus.current = hasFocus();

    // Where focus goes next: a change's id, or the note.
    const target = useRef(null);
    const shownView = useRef(view);
    useLayoutEffect(() => {
        const arrived = shownView.current !== view;
        shownView.current = view;
        let next = target.current;
        target.current = null;
        if (!next && arrived && heldFocus.current) next = view === 'review' ? changes.find((change) => !decisions[change.id])?.id : 'note';
        if (!next) return;
        const root = rootRef.current;
        const change = view === 'review' ? Array.from(root.querySelectorAll('[data-change]')).find((node) => node.dataset.change === next) : null;
        // With no field to go to (the page stays on the review), the review itself holds focus.
        (change ?? root.querySelector('textarea') ?? reviewRef.current)?.focus();
    });

    const update = (next) => {
        if (!controlled) setOwnValue(next);
        onChange?.(next);
    };

    const decide = (ids, decision) => {
        // Every change is decided already, and the note went out then.
        if (ids.length === 0) return;
        const next = { ...decisions };
        ids.forEach((id) => { next[id] = decision; });
        setDecisions(next);
        history.record(next);
        if (hasFocus()) {
            // The next undecided change after this one, else the first left, else the note.
            const from = changes.findIndex((change) => change.id === ids[0]);
            const after = [...changes.slice(from + 1), ...changes.slice(0, from)];
            target.current = after.find((change) => !next[change.id])?.id ?? 'note';
        }
        if (changes.every((change) => next[change.id])) {
            setFinished(true);
            const note = resolve(segments, next);
            update(note);
            const current = review.current;
            const saving = onResolve?.(note);
            // A save that fails leaves nothing decided, unless the page has moved on.
            if (typeof saving?.then === 'function') {
                saving.then(null, () => {
                    if (review.current !== current) return;
                    setFinished(false);
                    setDecisions({});
                    history.reset({});
                });
            }
        }
    };
    // Only while the review is open: once the last change is decided, the note has gone to the page.
    const handleReviewKeys = (event) => {
        // A page may stay on the review after that: nothing is left to take back.
        if (left === 0) return;
        const redo = matchesShortcut(event.nativeEvent, 'mod+shift+z');
        if (!redo && !matchesShortcut(event.nativeEvent, 'mod+z')) return;
        const next = redo ? history.redo() : history.undo();
        if (!next) return;
        event.preventDefault();
        setDecisions(next);
        const changed = changes.find((change) => Boolean(next[change.id]) !== Boolean(decisions[change.id]));
        const open = changes.find((change) => !next[change.id]);
        target.current = changed && !next[changed.id] ? changed.id : open?.id ?? 'note';
    };
    const undecided = () => changes.filter((change) => !decisions[change.id]).map((change) => change.id);

    const classes = ['plus-ai-note', `plus-ai-note--${status}`, className].filter(Boolean).join(' ');

    // Beside the label: when the note was written, or that it may be left empty.
    const legend = (labelProps) => (
        <div className="plus-ai-note__legend">
            {labelProps ? <Label className="plus-ai-note__label" {...labelProps}>{label}</Label> : <span className="plus-ai-note__label">{label}</span>}
            {time && <span className="plus-ai-note__time">{time}</span>}
            {!time && text.trim() === '' && <span className="plus-ai-note__time">(optional)</span>}
        </div>
    );

    const working = view === 'working';
    let announcement = finished ? 'All changes decided' : '';
    if (working) announcement = AI_NOTE_STEPS[step] ?? '';
    if (view === 'review' && left > 0) announcement = `${left} ${left === 1 ? 'change' : 'changes'} to review`;

    return useAgentLayer(
        {
            name: 'ai-note-cleanup',
            state: {
                label,
                status: view,
                value: text,
                left,
                changes: changes.map((change) => ({
                    id: change.id, from: change.from, to: change.to, decision: decisions[change.id] ?? null,
                })),
            },
        },
        <div ref={rootRef} className={classes}>
            {view === 'review' ? (
                <>
                    {legend()}
                    <div ref={reviewRef} className="plus-ai-note__review" role="group" aria-label={`${label}, suggested changes`} tabIndex={-1} onKeyDown={handleReviewKeys}>
                        <p className="plus-ai-note__text">
                            {segments.map((segment, index) => {
                                if (typeof segment === 'string') return <React.Fragment key={`text-${index}`}>{segment}</React.Fragment>;
                                const decision = decisions[segment.id];
                                if (decision) {
                                    return <React.Fragment key={`change-${segment.id}`}>{decision === 'kept' ? segment.to : segment.from}</React.Fragment>;
                                }
                                return (
                                    <Popup
                                        key={`change-${segment.id}`}
                                        triggerType={['hover', 'focus', 'click']}
                                        placement="top"
                                        label={`Change from ${segment.from}`}
                                        data-ai-note={fieldId}
                                        trigger={<button type="button" className="plus-ai-note__change" data-change={segment.id}>{segment.to}</button>}
                                    >
                                        <div className="plus-ai-note__was">
                                            <span>Was <s>{segment.from}</s></span>
                                            <Button appearance="subtle" spacing="compact" iconBefore="check" text="Keep" onClick={() => decide([segment.id], 'kept')} data-agent-confirm={`Keeps this change\nReplaces “${segment.from}” with “${segment.to}”`} />
                                            <Button appearance="subtle" spacing="compact" iconBefore="rotate-left" text="Undo" onClick={() => decide([segment.id], 'undone')} data-agent-confirm={`Undoes this change\nPuts back “${segment.from}”`} />
                                        </div>
                                    </Popup>
                                );
                            })}
                        </p>
                        <div className="plus-ai-note__actions">
                            <span className="plus-ai-note__count">{`${left} ${left === 1 ? 'change' : 'changes'}`}</span>
                            <span className="plus-ai-note__separator" aria-hidden="true">·</span>
                            <Button appearance="subtle" spacing="compact" text="Undo all" onClick={() => decide(undecided(), 'undone')} data-agent-confirm={`Undoes every change\n${inPlaces('Puts back the original words')}`} />
                            <span className="plus-ai-note__separator" aria-hidden="true">·</span>
                            <Button appearance="primary" spacing="compact" text="Keep all" onClick={() => decide(undecided(), 'kept')} data-agent-confirm={`Keeps every change\n${inPlaces('Replaces the original words')}`} />
                        </div>
                    </div>
                </>
            ) : (
                <>
                    {legend({ htmlFor: fieldId })}
                    <GenerativeBorder isActive={working} radius="radius-control-lg">
                        <div className="plus-ai-note__field">
                            {working && <span className="plus-ai-note__sweep" aria-hidden="true" />}
                            <TextArea
                                id={fieldId}
                                rows={rows}
                                placeholder={placeholder}
                                value={text}
                                readOnly={working}
                                aria-busy={working || undefined}
                                onChange={(event) => {
                                    setFinished(false);
                                    update(event.target.value);
                                }}
                            />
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
                                        <Button appearance="subtle" iconBefore={<AiIcon name="generate" size={12} className="plus-ai-note__ai" />} text="Tidy up" onClick={onTidy} />
                                    </div>
                                )
                            )}
                        </div>
                    </GenerativeBorder>
                </>
            )}
            {/* Mounted in every state, so each change of words is announced. A region of its own, not ui-sdk's
                shared one: several notes can be tidied at once, and the shared one keeps only the last words. */}
            <span className="visually-hidden" role="status">{announcement}</span>
        </div>,
    );
};

AiNoteCleanup.propTypes = {
    /** The field's label. */
    label: PropTypes.string,
    /** When the note was written, beside the label, such as "3:52 PM". */
    time: PropTypes.string,
    /** Shown in an empty field, such as "Add a note about Maya". */
    placeholder: PropTypes.string,
    /** The note, when the page owns it. Pair it with `onValueChange`. */
    value: PropTypes.string,
    /** The note to start with, when the field holds its own. */
    defaultValue: PropTypes.string,
    /** Called with the note on each edit and when a review ends. */
    onValueChange: PropTypes.func,
    /** Writing, being tidied or reviewing the changes. */
    status: PropTypes.oneOf(AI_NOTE_STATUSES),
    /** While working, which step is under way: 0 reading, 1 fixing. */
    step: PropTypes.number,
    /** In review, the tidied note: strings and `{ id, from, to }` changes, in order. A new array starts a new review. */
    segments: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({ id: PropTypes.string.isRequired, from: PropTypes.string.isRequired, to: PropTypes.string.isRequired }),
    ])),
    /** Called by "Tidy up": the page's cue to start. */
    onTidy: PropTypes.func,
    /** Called with the final note, once, when every change is decided. Return a promise of the save: if it rejects, every change can be decided again, and the page says what failed. */
    onResolve: PropTypes.func,
    /** The field's height in rows. */
    rows: PropTypes.number,
    /** Extra class names. */
    className: PropTypes.string,
};

export default AiNoteCleanup;
