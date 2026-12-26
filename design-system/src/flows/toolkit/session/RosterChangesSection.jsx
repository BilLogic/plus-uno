import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { isComposing } from '@ui-sdk/core';

import { Avatar, Button, ButtonGroup, RadioGroup, SectionMessage, StatusTag, TextArea, TextField } from '@/components';
import { isFocusNowhere } from '@/lib/personBusy';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Errors', 'Notifications'];

/** What a roster change can be, as "What changed?" lists it. */
export const ROSTER_CHANGE_KINDS = [
    { value: 'moved', label: 'Moved to another class' },
    { value: 'left', label: 'Left the school' },
    { value: 'same', label: 'Same student as another record' },
    { value: 'other', label: 'Something else' },
];

/** A report before anything is picked. */
export const EMPTY_REPORT = { change: null, detail: '', match: null, note: '' };

/** The walk-in prompt's answers, in the order its buttons show them. */
export const WALK_IN_ANSWERS = ['Yes, usual class', 'Only visiting today', 'Not sure'];

const firstOf = (name) => name.split(' ')[0];
const lastOf = (name) => name.split(' ').slice(1).join(' ');

/**
 * A student as the session view shows them once a preferred name is saved:
 * the preferred name in place of the first name everywhere, with the legal
 * name kept for the editor's caption. With no name saved, as they are.
 */
export const shownAs = (student, saved) => {
    const legalName = student.name;
    if (!saved) return { ...student, legalName };
    return { ...student, name: `${saved.name} ${lastOf(legalName)}`.trim(), firstName: saved.name, legalName };
};

/** The tag beside a student's name: Move pending once a roster change is sent, Added today for a walk-in, or Last name needed for one added without it. */
export const rosterTagOf = (student, { report, walkIn, supervisor }) => {
    const first = student.firstName ?? student.name.split(' ')[0];
    if (report) {
        return { text: 'Move pending', appearance: 'warning', tip: `Sent to ${supervisor} at ${report.at}. ${first} stays here until it's approved.` };
    }
    if (walkIn?.isLastNameMissing) {
        return { text: 'Last name needed', appearance: 'warning', tip: `${walkIn.addedBy} added ${first} at ${walkIn.at}. PLUS staff add the last name from the school's record.` };
    }
    if (walkIn) {
        return { text: 'Added today', appearance: 'info', tip: `${walkIn.addedBy} added ${first} at ${walkIn.at}. ${first} stays on this roster.` };
    }
    return undefined;
};

/** What the wrap-up's roster recap says a sent report asks for. */
export const reportChangeText = (report, records = []) => {
    const at = `sent ${report.at}`;
    if (report.change === 'moved') return `Move to ${report.detail} · ${at}`;
    if (report.change === 'left') return `Left the school · ${at}`;
    if (report.change === 'same') {
        const record = records.find((r) => r.id === report.match);
        return `Same student as ${record ? record.name : 'another record'} · ${at}`;
    }
    return `Something else · ${at}`;
};

/** A report as it is sent: only the answers that belong to the change picked. */
export const reportToSend = (report) => ({
    ...report,
    detail: report.change === 'moved' ? report.detail.trim() : '',
    match: report.change === 'same' ? report.match : null,
});

/** What a report is still missing, by field, in the order the form asks; none when it can be sent. */
export const reportErrors = (report) => {
    const errors = {};
    if (!report.change) errors.change = 'Pick what changed';
    else if (report.change === 'moved' && !report.detail.trim()) errors.detail = 'Add the class';
    else if (report.change === 'same' && !report.match) errors.match = 'Pick the record';
    return errors;
};

const STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };
const EDITOR = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };
// The field carries no caption, so its box ends the column and Save and Cancel line up with it from the bottom.
const EDIT_ROW = { display: 'flex', alignItems: 'flex-end', gap: 'var(--inline-md)', flexWrap: 'wrap' };
const NAME_FIELD = { inlineSize: 'var(--field-width-md)', maxInlineSize: '100%' };
const HELPER = { margin: 0, color: 'var(--ds-text-subtle)' };
const RECORD_LABEL = { display: 'flex', alignItems: 'flex-start', gap: 'var(--inline-md)' };
const RECORD_TEXT = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };
const RECORD_NAME = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--inline-md)' };
const LINE = { margin: 0, color: 'var(--ds-text-subtle)' };

/**
 * The preferred-name editor the student pop-up's More menu opens in place of
 * its title: the Preferred name field, starting from the name the student
 * goes by now, Save and Cancel beside it, and the legal name under it. It
 * takes focus as it opens. Enter saves and Escape cancels, without closing
 * the pop-up; Save with the name emptied or unchanged is a Cancel.
 */
export const PreferredNameEdit = ({
    legalName,
    isLegalNameHidden = false,
    defaultValue = '',
    onSave,
    onCancel,
    saving = false,
}) => {
    const [value, setValue] = useState(defaultValue);
    const [failed, setFailed] = useState(false);
    const [isSavingHere, setIsSaving] = useState(false);
    const isSaving = isSavingHere || saving;
    const input = useRef(null);
    const baseId = useId();
    const helperId = `${baseId}-legal`;
    const errorId = `${baseId}-error`;

    useEffect(() => {
        input.current?.focus();
        input.current?.select();
    }, []);

    // Empty when Save would change nothing.
    const newName = value.trim() === defaultValue ? '' : value.trim();

    const save = async () => {
        if (isSaving) return;
        if (!newName) {
            onCancel?.();
            return;
        }
        setFailed(false);
        setIsSaving(true);
        try {
            await onSave?.(newName);
        } catch {
            setFailed(true);
        } finally {
            setIsSaving(false);
        }
    };

    const keyDown = (event) => {
        // The Enter that finishes a word being composed (Japanese, Chinese, Korean) is the keyboard's.
        if (isComposing(event)) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            save();
        } else if (event.key === 'Escape') {
            // Taken here, so the pop-up stays open: Escape leaves the editor only.
            event.preventDefault();
            event.stopPropagation();
            if (!isSaving) onCancel?.();
        }
    };

    // The failure message and the legal name sit under the whole row, so neither pushes the field above Save and Cancel; the field names the legal name as its description, Try again names the message.
    return (
        <div style={EDITOR} data-name-edit>
            <div style={EDIT_ROW}>
                <div style={NAME_FIELD}>
                    <TextField
                        label="Preferred name"
                        spacing="compact"
                        value={value}
                        inputRef={input}
                        autoComplete="off"
                        aria-describedby={helperId}
                        onChange={(event) => setValue(event.target.value)}
                        onKeyDown={keyDown}
                    />
                </div>
                <Button
                    text={failed ? 'Try again' : 'Save'}
                    appearance="primary"
                    aria-describedby={failed ? errorId : undefined}
                    onClick={save}
                    isLoading={isSaving}
                    data-agent-confirm={`Changes the name every tutor sees for ${legalName}\n${newName ? `Shows “${newName}” instead` : 'No new name is typed yet'}`}
                />
                <Button text="Cancel" onClick={onCancel} disabled={isSaving} />
            </div>
            {failed ? (
                <SectionMessage
                    id={errorId}
                    appearance="danger"
                    title="Preferred name didn’t save"
                    dismissible={false}
                >
                    The name you typed is kept. Check your connection, then Try again.
                </SectionMessage>
            ) : null}
            <p id={helperId} className="body-sm" style={HELPER}>{isLegalNameHidden ? 'Their legal name stays on the record.' : `Legal name stays ${legalName}.`}</p>
        </div>
    );
};

PreferredNameEdit.propTypes = {
    /** The student's legal name, which the caption says stays. */
    legalName: PropTypes.string.isRequired,
    /** The record holds another legal name, not known here: the caption says it stays, without naming it. */
    isLegalNameHidden: PropTypes.bool,
    /** The name the field starts from: the first name the student goes by now. */
    defaultValue: PropTypes.string,
    /** Save, or Enter: called with the name as typed, trimmed, when it is new. */
    onSave: PropTypes.func,
    /** Cancel, or Escape; neither takes a press while a save is on its way. */
    onCancel: PropTypes.func,
    /** A save sent before the editor opened is still on its way. */
    saving: PropTypes.bool,
};

const recordShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string.isRequired,
    grade: PropTypes.string.isRequired,
    teacher: PropTypes.string.isRequired,
    lastSeen: PropTypes.string.isRequired,
});

/**
 * The record matcher: "Which record?", the school's other student records
 * as cards to pick one from, each with its initials, then its name over its
 * grade, teacher and when last seen; the picked one is tagged Selected.
 */
export const RecordMatcher = ({ records, value, error, onChange }) => (
    <RadioGroup
        legend="Which record?"
        appearance="card"
        value={value}
        error={error}
        onValueChange={onChange}
        data-record-matcher
        options={records.map((record) => ({
            value: record.id,
            // The detail goes in the label, under the name and beside the avatar; the radio's own caption would start under the avatar.
            label: (
                <span style={RECORD_LABEL}>
                    <Avatar initials={record.initials} size={24} />
                    <span style={RECORD_TEXT}>
                        <span style={RECORD_NAME}>
                            {record.name}
                            {/* The radio says it is picked; the tag shows it. */}
                            {record.id === value ? <span aria-hidden="true"><StatusTag appearance="info">Selected</StatusTag></span> : null}
                        </span>
                        <span className="body-sm" style={LINE}>{`${record.grade} · ${record.teacher} · last seen ${record.lastSeen}`}</span>
                    </span>
                </span>
            ),
        }))}
    />
);

RecordMatcher.propTypes = {
    /** The records to pick from: `{ id, name, initials, grade, teacher, lastSeen }` each. */
    records: PropTypes.arrayOf(recordShape).isRequired,
    /** The picked record's id. */
    value: PropTypes.string,
    /** What to fix, after a blocked send. */
    error: PropTypes.string,
    /** Called with the picked record's id. */
    onChange: PropTypes.func,
};

/**
 * Roster changes in the session view. Report a roster change is the form
 * the student pop-up switches to from its More menu, sent to the supervisor
 * to approve; around it, the preferred-name editor, the record matcher, the
 * walk-in prompt and the supervisor's decisions at the next session.
 *
 * The report: "What changed?" picks one of four; a move asks which class
 * now, and the same student as another record asks which record, from the
 * school's own students, each under the choice it follows. A note is optional.
 * Nothing changes on the roster until the supervisor approves. Sent with
 * something missing, the form stays and marks the field to fix.
 */
const RosterChangesSection = ({ report = EMPTY_REPORT, records = [], errors = {}, onChange }) => {
    const set = (part) => onChange?.({ ...report, ...part });
    const follow = {
        moved: (
            <TextField
                label="Which class now?"
                value={report.detail}
                invalid={Boolean(errors.detail)}
                errorMessage={errors.detail}
                autoComplete="off"
                data-report-detail
                onChange={(event) => set({ detail: event.target.value })}
            />
        ),
        same: <RecordMatcher records={records} value={report.match} error={errors.match} onChange={(match) => set({ match })} />,
    };
    return (
        <div style={STACK} data-roster-report>
            <RadioGroup
                legend="What changed?"
                value={report.change}
                error={errors.change}
                onValueChange={(change) => set({ change })}
                options={ROSTER_CHANGE_KINDS.map((kind) => (follow[kind.value] ? { ...kind, reveal: follow[kind.value] } : kind))}
            />
            <TextArea
                label="Anything to add?"
                labelMarker="optional"
                rows={3}
                value={report.note}
                onChange={(event) => set({ note: event.target.value })}
            />
        </div>
    );
};

RosterChangesSection.propTypes = {
    /** The report as filled so far: `{ change, detail, match, note }`. */
    report: PropTypes.shape({
        change: PropTypes.oneOf(ROSTER_CHANGE_KINDS.map((kind) => kind.value)),
        detail: PropTypes.string,
        match: PropTypes.string,
        note: PropTypes.string,
    }),
    /** The school's other student records, for the record matcher: `{ id, name, initials, grade, teacher, lastSeen }` each. */
    records: PropTypes.arrayOf(recordShape),
    /** What to fix, by field (`change`, `detail`, `match`), after a blocked send. */
    errors: PropTypes.objectOf(PropTypes.string),
    /** Called with the whole report on every change. */
    onChange: PropTypes.func,
};

/**
 * The walk-in prompt under the Students list, for a student added during
 * the session: asks whether this is their usual class, for the supervisor
 * keeping the teacher's roster. Each answer is a button that sends on one
 * press, and the prompt goes.
 */
export const WalkInPrompt = ({ student, teacher, onAnswer, onLeftFocus }) => {
    // Someone else can settle it while a person is on an answer: say so, once it has gone.
    const left = useRef(onLeftFocus);
    left.current = onLeftFocus;
    useLayoutEffect(() => {
        const { id } = student;
        // Runs before the prompt is taken out, so it can still see where focus is.
        return () => {
            if (!document.querySelector(`[data-walk-in="${CSS.escape(id)}"]`)?.contains(document.activeElement)) return;
            requestAnimationFrame(() => { if (isFocusNowhere()) left.current?.(id); });
        };
    }, [student.id]);

    const first = student.firstName ?? firstOf(student.name);
    const question = `Is this ${first}'s usual class?`;
    return (
        <SectionMessage appearance="info" title={question} headingLevel={3} dismissible={false} data-walk-in={student.id}>
            <div style={STACK}>
                <p style={LINE}>{`Helps your supervisor keep ${teacher}'s roster right.`}</p>
                <ButtonGroup label={question} stack>
                    {WALK_IN_ANSWERS.map((answer) => (
                        <Button
                            key={answer}
                            text={answer}
                            spacing="default"
                            onClick={() => onAnswer?.(student.id, answer)}
                            data-agent-confirm={`Tells your supervisor about ${first}’s class\nAnswers “${answer}”`}
                        />
                    ))}
                </ButtonGroup>
            </div>
        </SectionMessage>
    );
};

WalkInPrompt.propTypes = {
    /** Called with the student's id when the prompt goes while focus is in it and nothing else takes it. */
    onLeftFocus: PropTypes.func,
    /** The student added today: `{ id, name, firstName }`. */
    student: PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        firstName: PropTypes.string,
    }).isRequired,
    /** The class's teacher, whose roster the answer helps keep. */
    teacher: PropTypes.string.isRequired,
    /** Called with the student's id and the answer picked. */
    onAnswer: PropTypes.func,
};

/** An outcome as its message words it. */
export const outcomeText = (outcome, supervisor) => (outcome.decision === 'approved'
    ? `${supervisor} approved: ${outcome.student} moved to ${outcome.toClass}.`
    : `${supervisor} declined your request for ${outcome.student}: "${outcome.reason}"`);

/**
 * What the supervisor decided on roster changes sent last session, above
 * Students at the next session: approved in success, declined in warning
 * with the reason. Each has its own Dismiss.
 */
export const RosterOutcomes = ({ outcomes, supervisor, onDismiss }) => outcomes.map((outcome) => (
    <SectionMessage
        key={outcome.id}
        appearance={outcome.decision === 'approved' ? 'success' : 'warning'}
        onDismiss={() => onDismiss?.(outcome.id)}
        data-roster-outcome={outcome.id}
    >
        {outcomeText(outcome, supervisor)}
    </SectionMessage>
));

RosterOutcomes.propTypes = {
    /** The decisions, in the order they came: `{ id, decision: 'approved' | 'declined', student, toClass, reason }`. */
    outcomes: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        decision: PropTypes.oneOf(['approved', 'declined']).isRequired,
        student: PropTypes.string.isRequired,
        toClass: PropTypes.string,
        reason: PropTypes.string,
    })).isRequired,
    /** Who decided: the session's supervisor. */
    supervisor: PropTypes.string.isRequired,
    /** Dismiss: called with the outcome's id. */
    onDismiss: PropTypes.func,
};

export { RosterChangesSection, RosterChangesSection as RosterChanges };
export default RosterChangesSection;
