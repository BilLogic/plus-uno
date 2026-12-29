import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Card,
    Heading,
    IconButton,
    RadioGroup,
    SectionMessage,
    Select,
    StatusTag,
    TextArea,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { dayWord, dueOf } from '../sessions/escalationModel.js';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { AREAS, SEVERITIES } from './fixtures.js';
import {
    EXCUSED,
    isEscalating,
    missingFrom,
    NOT_A_VIOLATION,
    rangeOf,
    REASONS,
    UNEXCUSED,
} from './reviewModel.js';
import './RecordingReview.scss';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Errors', 'Common actions', 'Notifications'];

const DECISIONS = [
    { value: UNEXCUSED, label: UNEXCUSED, tooltip: 'It broke a rule. It counts in the tutor’s coaching.' },
    { value: EXCUSED, label: EXCUSED, tooltip: 'It broke a rule, for a good reason.' },
    { value: NOT_A_VIOLATION, label: NOT_A_VIOLATION, tooltip: 'The flag is wrong.' },
];

const optionsOf = (values) => values.map((value) => ({ value, label: value }));

const DECISION_LOOKS = { [UNEXCUSED]: 'warning', [EXCUSED]: 'neutral', [NOT_A_VIOLATION]: 'neutral' };

/** "tomorrow", or "Mon, Nov 23" inside a sentence. */
const dueWords = (escalation, now) => {
    const word = dayWord(dueOf(escalation), now);
    return word.includes(',') ? word : word.toLowerCase();
};

/** The flag's title row: which one of how many, its time, and the steps to the ones beside it. */
const Header = ({ title, titleRef, flag, position, count, onPrevious, onNext, onPlay }) => (
    <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div style={{ ...row, flexWrap: 'wrap' }}>
            <Heading as="h2" size="sm" ref={titleRef}>{title ?? (flag.isYours ? 'Your new flag' : `Flag ${position} of ${count}`)}</Heading>
            <Button
                appearance="default"
                spacing="compact"
                iconBefore="play"
                text={rangeOf(flag)}
                aria-label={`Play the flagged part, ${rangeOf(flag)}`}
                onClick={onPlay}
            />
        </div>
        {count > 1 && (
            <div style={{ ...row, gap: 'var(--inline-sm)' }}>
                <IconButton icon="chevron-left" label="Previous flag" appearance="subtle" onClick={onPrevious} />
                <IconButton icon="chevron-right" label="Next flag" appearance="subtle" onClick={onNext} />
            </div>
        )}
    </div>
);

Header.propTypes = {
    title: PropTypes.string,
    titleRef: PropTypes.object,
    flag: PropTypes.object.isRequired,
    position: PropTypes.number.isRequired,
    count: PropTypes.number.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onPlay: PropTypes.func,
};

/** What was decided, by whom, and what a colleague thought, once it is no longer a draft. */
const Decided = ({ flag, decision, supervisor, now, hasNext, onOpenEscalation, onChangeDecision, onNextFlag }) => {
    const isMine = decision.by === supervisor;
    const { escalation } = decision;
    return (
        <div style={column('var(--stack-lg)')}>
            <div style={{ ...row, flexWrap: 'wrap' }}>
                <StatusTag appearance={DECISION_LOOKS[decision.decision]}>{decision.decision}</StatusTag>
                <span className="body-default">
                    {[decision.area ?? flag.area, decision.severity && decision.decision !== NOT_A_VIOLATION && decision.severity, decision.decision === NOT_A_VIOLATION && decision.reason]
                        .filter(Boolean).join(', ')}
                </span>
            </div>
            {decision.note && <p className="body-default" style={{ margin: 0 }}>{decision.note}</p>}
            {!isMine && (
                <SectionMessage appearance="info" title={`${decision.by} decided this one`} headingLevel={3} dismissible={false}>
                    Their decision stands. There is nothing left for you to do here.
                </SectionMessage>
            )}
            {isMine && flag.colleague && (
                <span className="body-sm" style={subtle}>{`${flag.colleague.by} said ${flag.colleague.decision}, ${flag.colleague.severity}.`}</span>
            )}
            {escalation && (
                <SectionMessage
                    appearance="warning"
                    title={`Escalated: ${escalation.about}`}
                    headingLevel={3}
                    dismissible={false}
                    actions={onOpenEscalation ? [{ text: 'Open escalation', onClick: () => onOpenEscalation(escalation) }] : undefined}
                >
                    {escalation.closed
                        ? `${escalation.closed.by === supervisor ? 'You' : escalation.closed.by} closed it. Your decision stands.`
                        : `${escalation.owner === supervisor ? 'You own it' : `${escalation.owner} owns it`}. Due ${dueWords(escalation, now)}. It won’t become coaching.`}
                </SectionMessage>
            )}
            <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {/* A closed escalation is on record, so the decision that raised it can't take it back. */}
                {isMine && !escalation?.closed && <Button appearance="default" text="Change decision" onClick={onChangeDecision} data-agent-confirm={escalation ? 'Withdraws the escalation' : undefined} />}
                {hasNext && <Button appearance="primary" text="Next flag" onClick={onNextFlag} />}
            </div>
        </div>
    );
};

Decided.propTypes = {
    flag: PropTypes.object.isRequired,
    decision: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    now: PropTypes.string.isRequired,
    hasNext: PropTypes.bool,
    onOpenEscalation: PropTypes.func,
    onChangeDecision: PropTypes.func,
    onNextFlag: PropTypes.func,
};

/**
 * One flag and its decision: what the AI saw and how sure it is, then
 * Unexcused, Excused or Not a violation. Area and severity start as the AI's,
 * behind Change. Saving asks for whatever is missing, keeps the answers when it
 * fails, and says before it saves when a High conduct flag will be escalated.
 */
const FlagDecision = ({
    flag,
    position,
    count,
    draft,
    decision,
    status,
    supervisor,
    now,
    hasNext = false,
    titleRef,
    onDraft,
    onSave,
    onDiscard,
    onChangeDecision,
    onNextFlag,
    onPrevious,
    onNext,
    onPlay,
    onOpenEscalation,
}) => {
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const [isAsked, setIsAsked] = useState(false);
    const [isChanging, setIsChanging] = useState(false);
    const [hasNote, setHasNote] = useState(false);
    useEffect(() => {
        setIsAsked(false);
        setIsChanging(false);
        setHasNote(false);
    }, [flag.id]);

    const missing = missingFrom(draft);
    const said = isAsked ? missing : {};
    const stands = draft.decision && draft.decision !== NOT_A_VIOLATION;
    const showsFields = stands && (isChanging || flag.isYours || !draft.severity);
    const showsNote = hasNote || Boolean(draft.note) || Boolean(missing.note);
    const willEscalate = isEscalating(draft);
    const isSaving = status === 'saving';

    // A save that failed brings Try again into view.
    useEffect(() => {
        if (status !== 'failed') return undefined;
        // After the error message has opened, or the button moves down again behind the fold.
        const later = setTimeout(() => formRef.current?.lastElementChild?.scrollIntoView?.({ block: 'nearest' }), 400);
        return () => clearTimeout(later);
    }, [status]);

    const save = (event) => {
        if (isSecondHalf(event) || isSaving) return undefined;
        if (Object.keys(missing).length > 0) {
            setIsAsked(true);
            showFirstField();
            return undefined;
        }
        return onSave?.();
    };

    const header = (
        <Header
            titleRef={titleRef}
            flag={flag}
            position={position}
            count={count}
            onPrevious={onPrevious}
            onNext={onNext}
            onPlay={onPlay}
        />
    );

    if (decision) {
        return (
            <Card surface="default" data-testid="flag-decision">
                <div style={column('var(--stack-lg)')}>
                    {header}
                    {flag.why && <p className="body-default" style={{ margin: 0 }}>{flag.why}</p>}
                    <Decided
                        flag={flag}
                        decision={decision}
                        supervisor={supervisor}
                        now={now}
                        hasNext={hasNext}
                        onOpenEscalation={onOpenEscalation}
                        onChangeDecision={onChangeDecision}
                        onNextFlag={onNextFlag}
                    />
                </div>
            </Card>
        );
    }

    return (
        <Card surface="default" data-testid="flag-decision">
            <div ref={formRef} style={column('var(--stack-md)')}>
                {header}
                {flag.isYours
                    ? <p className="body-default" style={{ margin: 0 }}>You marked this part. Say what kind of flag it is.</p>
                    : (
                        <p className="body-default" style={{ margin: 0 }}>
                            {`${flag.why} `}
                            <span style={{ ...subtle, whiteSpace: 'nowrap' }}>{`AI, ${flag.confidence} confidence.`}</span>
                        </p>
                    )}
                {status === 'failed' && (
                    <SectionMessage appearance="danger" title="Your decision didn’t save" headingLevel={3} dismissible={false}>
                        Your answers are kept. Check your connection, then try again.
                    </SectionMessage>
                )}
                <RadioGroup
                    legend="Decision"
                    minOptionWidth="var(--width-1000)"
                    options={flag.isYours ? DECISIONS.slice(0, 2) : DECISIONS}
                    value={draft.decision}
                    disabled={isSaving}
                    onValueChange={(value) => onDraft({ decision: value })}
                    error={said.decision}
                />
                {stands && !showsFields && (
                    <div style={{ ...row, flexWrap: 'wrap' }}>
                        <span className="body-default">{`${draft.area}, ${draft.severity}`}</span>
                        <Button appearance="link" spacing="compact" text="Change" aria-label="Change the area or severity" onClick={() => setIsChanging(true)} />
                    </div>
                )}
                {showsFields && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, calc(var(--width-500) * 3)), 1fr))', gap: 'var(--stack-lg) var(--inline-lg)', alignItems: 'start' }}>
                        <Select label="Area" options={optionsOf(AREAS)} value={draft.area} isSearchable={false} clearable={false} disabled={isSaving} onValueChange={(area) => onDraft({ area })} />
                        <Select
                            label="Severity"
                            placeholder="Choose one"
                            options={optionsOf(SEVERITIES)}
                            value={draft.severity ?? undefined}
                            isSearchable={false}
                            clearable={false}
                            disabled={isSaving}
                            invalid={Boolean(said.severity)}
                            errorMessage={said.severity}
                            onValueChange={(severity) => onDraft({ severity })}
                        />
                    </div>
                )}
                {willEscalate && (
                    <SectionMessage appearance="warning" headingLevel={3} title="This goes to Escalations, not coaching" dismissible={false}>
                        High conduct flags are handled there. You own it until you give it to someone else.
                    </SectionMessage>
                )}
                {draft.decision === NOT_A_VIOLATION && (
                    <RadioGroup
                        legend="Why isn’t it a violation?"
                        options={REASONS}
                        value={draft.reason}
                        disabled={isSaving}
                        onValueChange={(reason) => onDraft({ reason })}
                        error={said.reason}
                    />
                )}
                {showsNote ? (
                    <TextArea
                        label="Note for the record"
                        labelMarker={missing.note || draft.reason === 'Other' ? undefined : 'optional'}
                        caption="Only supervisors see it."
                        value={draft.note}
                        disabled={isSaving}
                        invalid={Boolean(said.note)}
                        errorMessage={said.note}
                        onValueChange={(note) => onDraft({ note })}
                    />
                ) : null}
                <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {!showsNote && <Button appearance="subtle" iconBefore="plus" text="Add a note" onClick={() => setHasNote(true)} style={{ marginInlineEnd: 'auto', marginInlineStart: 'calc(-1 * var(--inline-lg))' }} />}
                    {flag.isYours && <Button appearance="default" text="Discard" disabled={isSaving} onClick={onDiscard} />}
                    <Button
                        appearance="primary"
                        text={status === 'failed' ? 'Try again' : willEscalate ? 'Save and escalate' : hasNext ? 'Save and next' : 'Save'}
                        isLoading={isSaving}
                        onClick={save}
                        data-agent-confirm={draft.decision ? `Saves ${draft.decision}${willEscalate ? '\nEscalates the tutor’s conduct' : ''}` : undefined}
                    />
                </div>
            </div>
        </Card>
    );
};

FlagDecision.propTypes = {
    /** The flag: its area, severity, `from` and `to` in seconds, why the AI raised it, and `isYours` for one the supervisor added. */
    flag: PropTypes.object.isRequired,
    /** Which flag of the recording it is, from 1. */
    position: PropTypes.number.isRequired,
    /** How many flags the recording has. */
    count: PropTypes.number.isRequired,
    /** The answer so far: `decision`, `area`, `severity`, `reason`, `note`. */
    draft: PropTypes.object.isRequired,
    /** The saved decision, the supervisor's own or a colleague's. With it the card only shows it. */
    decision: PropTypes.object,
    /** `saving` while it is on its way, `failed` when it did not save. */
    status: PropTypes.oneOf(['saving', 'failed', null]),
    /** The name of the supervisor deciding, to tell their decisions from a colleague’s. */
    supervisor: PropTypes.string.isRequired,
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** Whether another flag of the recording still needs a decision. */
    hasNext: PropTypes.bool,
    /** Given the title, so the page can move focus to it. */
    titleRef: PropTypes.object,
    /** Called with the changed part of the answer: `decision`, `area`, `severity`, `reason` or `note`. */
    onDraft: PropTypes.func,
    /** Called when the decision is saved with nothing missing. */
    onSave: PropTypes.func,
    /** Takes away a flag the supervisor added. */
    onDiscard: PropTypes.func,
    /** Opens a saved decision again. */
    onChangeDecision: PropTypes.func,
    /** Called from Next flag, to move to one that still needs a decision. */
    onNextFlag: PropTypes.func,
    /** Goes to the flag before. */
    onPrevious: PropTypes.func,
    /** Goes to the flag after. */
    onNext: PropTypes.func,
    /** Plays the flagged part. */
    onPlay: PropTypes.func,
    /** Opens the escalation a decision raised. Left out where there is nowhere to open it. */
    onOpenEscalation: PropTypes.func,
};

export default FlagDecision;
