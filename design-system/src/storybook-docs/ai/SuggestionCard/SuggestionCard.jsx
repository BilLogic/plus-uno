import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
    Button,
    ButtonGroup,
    PROVENANCE_SOURCES,
    ProvenanceIndicator,
    StatusTag,
    TextField,
    VisuallyHidden,
    Card,
} from '@/components';
import './SuggestionCard.scss';

/**
 * The suggestion card: one proposal a person decides, composed from the Card
 * template and existing components. It is a composition, not a component in the
 * index; it becomes one only if three or more surfaces share it unchanged.
 *
 * Its parts always sit in the same order: the title, a one-line reason (the
 * card's description), a row with the provenance indicator and, for an AI flag,
 * the confidence band, an evidence slot, and the footer: Dismiss (subtle), Edit
 * (default) and Accept (primary, at the end).
 *
 * STATES. `open` offers the three choices. `editing` swaps the reason for a
 * "Reason" field with Cancel and Save. `accepted` and `edited` show the source
 * with a "Supervisor approved" or "Supervisor edited" note, and `dismissed`
 * shows "Not a violation" for a flag. A decided card has no footer: nothing is
 * left to choose, and nothing is undone.
 *
 * FOCUS. Edit moves focus into the Reason field; Cancel hands it back to Edit;
 * Accept, Save and Dismiss move it to the card itself, whose name is the title,
 * because the button that held it has gone. A polite status says what happened.
 *
 * Leave `state` out and the card holds its own; pass it to control the card.
 */

export const SUGGESTION_CARD_STATES = ['open', 'editing', 'accepted', 'edited', 'dismissed'];
export const SUGGESTION_CARD_CONFIDENCE = ['High', 'Medium', 'Low'];

/** The decision each decided state hands the provenance indicator. */
const DECISIONS = { accepted: 'approved', edited: 'edited' };

/** What a screen reader hears when a decision lands. */
const ANNOUNCEMENTS = { accepted: 'Accepted.', edited: 'Reason saved.', dismissed: 'Dismissed.' };

const DECIDED = ['accepted', 'edited', 'dismissed'];

const SuggestionCard = ({
    item,
    title,
    reason,
    source = 'ai',
    sourceName,
    kind = 'suggestion',
    confidence,
    evidence,
    state,
    defaultState = 'open',
    onAccept,
    onEdit,
    onSave,
    onDismiss,
    className = '',
}) => {
    const controlled = state !== undefined;
    const [ownState, setOwnState] = useState(defaultState);
    const current = controlled ? state : ownState;
    const [savedReason, setSavedReason] = useState(reason);
    const [draft, setDraft] = useState(reason);
    // Adjusted during render: a new `reason` replaces the saved one, and every
    // way into editing (button or `state`) starts from the saved one.
    const [given, setGiven] = useState(reason);
    const [seen, setSeen] = useState(current);
    if (given !== reason) {
        setGiven(reason);
        setSavedReason(reason);
    }
    if (seen !== current) {
        setSeen(current);
        if (current === 'editing') setDraft(savedReason ?? '');
    }
    const rootRef = useRef(null);
    const inputRef = useRef(null);
    const before = useRef(current);

    // A new reason from the page replaces the one the card is holding.
    useEffect(() => { setSavedReason(reason); }, [reason]);

    // Focus follows the decision: into the field, back to Edit, or onto the card.
    useEffect(() => {
        const from = before.current;
        before.current = current;
        if (from === current || !rootRef.current) return;
        if (current === 'editing') {
            inputRef.current?.focus();
        } else if (current === 'open' && from === 'editing') {
            [...rootRef.current.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Edit')?.focus();
        } else if (DECIDED.includes(current)) {
            rootRef.current.focus();
        }
    }, [current]);

    const go = (next) => { if (!controlled) setOwnState(next); };
    const isFlag = kind === 'flag';
    const showConfidence = isFlag && source === 'ai' && confidence;
    const editing = current === 'editing';
    const decided = DECIDED.includes(current);

    let footer; // a decided card has no footer
    if (editing) {
        footer = (
            <ButtonGroup label="Edit">
                <Button appearance="subtle" text="Cancel" onClick={() => go('open')} />
                <Button
                    appearance="primary"
                    text="Save"
                    disabled={!draft.trim()}
                    onClick={() => {
                        const next = draft.trim();
                        setSavedReason(next);
                        onSave?.(item, next);
                        go('edited');
                    }}
                />
            </ButtonGroup>
        );
    } else if (!decided) {
        footer = (
            <ButtonGroup label="Decision">
                <Button appearance="subtle" text="Dismiss" onClick={() => { onDismiss?.(item); go('dismissed'); }} />
                <Button text="Edit" onClick={() => { onEdit?.(item); go('editing'); }} />
                <Button appearance="primary" text="Accept" onClick={() => { onAccept?.(item); go('accepted'); }} />
            </ButtonGroup>
        );
    }

    return (
        <div
            ref={rootRef}
            role="group"
            aria-label={typeof title === 'string' ? title : undefined}
            tabIndex={-1}
            data-state={current}
            className={['plus-suggestion-card', className].filter(Boolean).join(' ')}
        >
            <Card
                surface="default"
                title={title}
                description={editing ? undefined : savedReason}
                footer={footer}
            >
                <div className="plus-suggestion-card__body">
                    <div className="plus-suggestion-card__marks">
                        <ProvenanceIndicator source={source} name={sourceName} decision={DECISIONS[current] ?? 'none'} />
                        {showConfidence && <StatusTag appearance="neutral">{`${confidence} confidence`}</StatusTag>}
                        {current === 'dismissed' && isFlag && <StatusTag appearance="neutral">Not a violation</StatusTag>}
                    </div>
                    {editing && (
                        <TextField
                            label="Reason"
                            value={draft}
                            inputRef={inputRef}
                            onChange={(event) => setDraft(event.target.value)}
                        />
                    )}
                    {evidence}
                </div>
            </Card>
            <VisuallyHidden role="status">{ANNOUNCEMENTS[current] ?? ''}</VisuallyHidden>
        </div>
    );
};

SuggestionCard.propTypes = {
    /** What the proposal is about: the record the callbacks hand back, never read by the card. */
    item: PropTypes.any,
    /** The proposal, in the Card's title: "Maya joined Leo's session late". It names the card for assistive technology. */
    title: PropTypes.node.isRequired,
    /** The one-line reason, in the Card's description. Hidden while editing. */
    reason: PropTypes.string,
    /** Who suggested it. */
    source: PropTypes.oneOf(PROVENANCE_SOURCES),
    /** The team's or supervisor's own name, in place of the generic label. */
    sourceName: PropTypes.string,
    /** `flag` is an AI flag: it carries a confidence band, and a dismissed one is recorded as "Not a violation". */
    kind: PropTypes.oneOf(['suggestion', 'flag']),
    /** The confidence band of an AI flag. Never a number. */
    confidence: PropTypes.oneOf(SUGGESTION_CARD_CONFIDENCE),
    /** What the proposal rests on: an evidence block, or a chart. */
    evidence: PropTypes.node,
    /** Controls the card's state. Leave it out and the card holds its own. */
    state: PropTypes.oneOf(SUGGESTION_CARD_STATES),
    /** The state an uncontrolled card starts in. */
    defaultState: PropTypes.oneOf(SUGGESTION_CARD_STATES),
    /** Called with `item` when Accept is pressed. */
    onAccept: PropTypes.func,
    /** Called with `item` when Edit is pressed, as the reason opens for changing. */
    onEdit: PropTypes.func,
    /** Called with `item` and the new reason when Save is pressed. */
    onSave: PropTypes.func,
    /** Called with `item` when Dismiss is pressed. */
    onDismiss: PropTypes.func,
    /** Extra class names added to the card's wrapper. */
    className: PropTypes.string,
};

export default SuggestionCard;
