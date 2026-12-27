import React, { useId } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiNoteCleanup,
    AiQuestionBlock,
    Avatar,
    CheckboxGroup,
    Facts,
    Icon,
    RadioGroup,
    TextArea,
} from '@/components';

import {
    CONCERN_OPTIONS,
    EFFORT_OPTIONS,
    GOAL_PROGRESS_OPTIONS,
    GOALS,
    TIDY,
    TIMING,
    VISIBILITY_TIP,
    followUpFor,
    noteTime,
} from './StudentsStep.fixtures.js';
import { raisesConcern } from './escalations.js';

export const blank = (text) => !(text ?? '').trim();
export const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/** The longest a timer can wait: a follow-up held in its thinking state never gives up. */
export const NEVER = 2 ** 31 - 1;

/** An option whose label carries its definition: the tip belongs to the option's own control. */
export const tippedOption = ({ value, tip }) => ({ value, label: value, tooltip: tip });

/** The session record's Engagement: the session's own keeps its reason; one changed in Session information stands alone. */
export const engagementLine = (recorded, student) => (recorded.engagement === student.engagement
    ? [student.engagement, student.attendanceReason].filter(Boolean).join(' · ')
    : recorded.engagement);

/** The open section's summary: the student's weekly goals. */
export const goalsSummary = (goals) => `Goals: ${goals.minutes} min of practice and ${goals.skills} skills a week`;

/** A student's Accordion.Item header: the avatar before it, the name with the Done icon once nothing is left. */
export const studentItemHeader = (student, done) => ({
    elemBefore: <Avatar initials={student.initials} size={32} />,
    header: (
        <span data-student={student.id} data-testid="student-questions-header" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
            {student.name}
            {done ? <Icon name="circle-check" size={12} color="success" label="Done" /> : null}
        </span>
    ),
});

/** A required choice question with an "Other" note shown under the group. */
export const ChoiceQuestion = ({ legend, options, answer, onChoose, onOther, showErrors }) => {
    const choice = answer?.choice ?? null;
    const isOther = choice === 'Other';
    const otherMissing = showErrors && isOther && blank(answer?.other);
    return (
        <div data-testid="student-questions-options" style={stack('--stack-md')}>
            <RadioGroup
                legend={legend}
                orientation="inline"
                value={choice}
                onValueChange={onChoose}
                error={showErrors && !choice ? 'Choose one' : undefined}
                options={options.map(tippedOption)}
            />
            {isOther ? (
                <TextArea
                    label="Other, please specify"
                    rows={1}
                    value={answer?.other ?? ''}
                    onChange={(event) => onOther?.(event.target.value)}
                    invalid={otherMissing}
                    errorMessage={otherMissing ? 'Add a short note' : undefined}
                />
            ) : null}
        </div>
    );
};

ChoiceQuestion.propTypes = {
    legend: PropTypes.string.isRequired,
    options: PropTypes.arrayOf(PropTypes.object).isRequired,
    answer: PropTypes.object,
    onChoose: PropTypes.func.isRequired,
    onOther: PropTypes.func,
    showErrors: PropTypes.bool,
};

/** "No" stands alone: picking it clears the concerns, and picking a concern clears "No". */
export const nextConcernChoices = (before = [], after = []) => {
    if (after.includes('No') && !before.includes('No')) return ['No'];
    return after.filter((choice) => choice !== 'No' || after.length === 1);
};

/** The supervisor concern question, with what happened asked for once a concern is raised. */
export const ConcernQuestion = ({ student, concern = { choices: [] }, supervisor = 'Sam R.', onChoose, onDescribe, showErrors }) => {
    const needsDescription = concern.choices.length > 0 && !concern.choices.includes('No');
    const descriptionMissing = showErrors && needsDescription && blank(concern.description);
    return (
        <div style={stack('--stack-md')}>
            <div data-testid="student-questions-supervisor">
                <CheckboxGroup
                    legend={(
                        <span style={stack('--stack-sm')}>
                            <span>{`Anything your supervisor should know about ${student.firstName}?`}</span>
                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
                        </span>
                    )}
                    orientation="inline"
                    options={CONCERN_OPTIONS.map(tippedOption)}
                    value={concern.choices}
                    onValueChange={(choices, details) => onChoose?.(nextConcernChoices(concern.choices, choices), details)}
                    error={showErrors && !concern.choices.length ? 'Select at least one option.' : undefined}
                />
            </div>
            {needsDescription ? (
                <TextArea
                    label="What happened?"
                    rows={3}
                    value={concern.description ?? ''}
                    onChange={(event) => onDescribe?.(event.target.value)}
                    caption={`Goes to ${supervisor} when you submit.`}
                    invalid={descriptionMissing}
                    errorMessage={descriptionMissing ? `Say what happened so ${supervisor} can follow up.` : undefined}
                />
            ) : null}
        </div>
    );
};

ConcernQuestion.propTypes = {
    student: PropTypes.object.isRequired,
    concern: PropTypes.object,
    supervisor: PropTypes.string,
    onChoose: PropTypes.func,
    onDescribe: PropTypes.func,
    showErrors: PropTypes.bool,
};

/** A choice as read back: "Other" with what was written under it. */
const choiceWithNote = (answer) => {
    if (typeof answer !== 'object') return answer;
    return answer?.choice === 'Other' && !blank(answer.other) ? `Other: ${answer.other}` : answer?.choice;
};

/**
 * The summary shown on a student's Accordion.Item when all three questions are answered:
 * Goal progress, Effort, and concerns.
 */
export const studentSummary = (answers, studentId) => {
    const parts = [
        answers.progress?.[studentId]?.choice,
        answers.effort?.[studentId]?.choice,
    ].filter(Boolean);
    const concerns = (answers.concerns?.[studentId]?.choices ?? []).filter((c) => c !== 'No');
    if (concerns.length) parts.push(concerns.join(', '));
    return parts.join(' · ');
};

/**
 * How many of a student's required questions are left: Goal progress and
 * Effort (with a note when Other is picked), and the supervisor question
 * (with what happened when a concern is raised).
 */
export const questionsLeft = (answers, studentId) => {
    const progress = answers.progress?.[studentId];
    const effort = answers.effort?.[studentId];
    const concern = answers.concerns?.[studentId];
    const choices = concern?.choices ?? [];
    let left = 0;
    [progress, effort].forEach((answer) => {
        if (!answer?.choice) left += 1;
        else if (answer.choice === 'Other' && blank(answer.other)) left += 1;
    });
    if (!choices.length || (!choices.includes('No') && blank(concern?.description))) left += 1;
    return left;
};

/**
 * One student's section on the Students step: it opens to the session record and three questions, and collapses to a summary row once answered.
 */
const StudentQuestionsSection = ({
    student,
    open = true,
    isComplete = false,
    recorded = { attendance: 'Present', engagement: 'Partially engaged' },
    note = '',
    noteAsRecorded = true,
    tidyState = { status: 'idle', step: 0 },
    tidyFix,
    progress = { choice: null, other: '' },
    effort = { choice: null, other: '' },
    followUp,
    asked = false,
    read = 0,
    held = false,
    followUpAnswer = '',
    concern = { choices: [], description: '' },
    supervisor = 'Sam R.',
    showErrors = false,
    readOnly = false,
    closingNote,
    inAccordion = false,
    summary: summaryProp,
    onNoteChange,
    onTidy,
    onResolveTidy,
    onProgressChoose,
    onProgressOther,
    onEffortChoose,
    onEffortOther,
    onFollowUpAnswer,
    onConcernChoose,
    onConcernDescribe,
    onToggle,
    ...props
}) => {
    const id = student.id;
    const readersId = useId();
    const goals = GOALS[id];
    const resolvedFollowUp = followUp ?? followUpFor(student, progress?.choice);

    let summary = summaryProp;
    if (summary === undefined) {
        if (readOnly) {
            summary = undefined;
        } else if (open && goals) {
            summary = goalsSummary(goals);
        } else if (isComplete) {
            summary = [progress?.choice, effort?.choice, recorded?.engagement].filter(Boolean).join(' · ');
        } else {
            summary = '3 questions';
        }
    }

    const concernChoices = (concern?.choices ?? []).join(', ');
    // A submitted reflection is one list: every answer is a short label and its value on one row.
    const content = readOnly ? (
        <Facts
            items={[
                { label: 'Attendance', value: recorded.attendance },
                { label: 'Engagement', value: engagementLine(recorded, student) },
                ...(note ? [{
                    label: 'Session note',
                    value: (
                        <>
                            {note}
                            {noteAsRecorded ? (
                                <span style={{ color: 'var(--ds-text-subtle)' }}>
                                    {` · ${noteTime(student.note?.time)}`}
                                </span>
                            ) : null}
                        </>
                    ),
                }] : []),
                { label: 'Goal progress', value: choiceWithNote(progress) },
                { label: 'Effort', value: choiceWithNote(effort) },
                {
                    label: 'Concern',
                    value: concern?.description && raisesConcern(concern) ? (
                        <>
                            {concernChoices}
                            <span style={{ display: 'block' }}>{concern.description}</span>
                        </>
                    ) : concernChoices,
                },
                // The supervisor's closing note, under the concern it answers.
                ...(closingNote && raisesConcern(concern) ? [{ label: 'Escalation closed', value: closingNote }] : []),
            ]}
        />
    ) : (
        <div style={stack('--stack-2xl')}>
            <Facts
                items={[
                    { label: 'Attendance', value: recorded.attendance },
                    { label: 'Engagement', value: engagementLine(recorded, student) },
                ]}
            />
            {/* Who reads the note, in sight beside the field and said on entering it. */}
            <div role="group" aria-label="Session note" aria-describedby={readersId} style={stack('--stack-sm')}>
                <AiNoteCleanup
                    label="Session note"
                    time={student.note && note === student.note.text ? noteTime(student.note.time) : undefined}
                    placeholder={`Add a note about ${student.firstName}`}
                    value={note}
                    onValueChange={onNoteChange}
                    status={tidyState?.status}
                    step={tidyState?.step}
                    segments={tidyState?.status === 'review' && tidyFix ? tidyFix.segments : undefined}
                    onTidy={onTidy}
                    onResolve={onResolveTidy}
                />
                <p id={readersId} className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>Fellow tutors and supervisors can read this note and see who wrote it.</p>
            </div>
            <ChoiceQuestion
                legend="Goal progress this week"
                options={GOAL_PROGRESS_OPTIONS}
                answer={progress}
                onChoose={onProgressChoose}
                onOther={onProgressOther}
                showErrors={showErrors}
            />
            <ChoiceQuestion
                legend="Effort"
                options={EFFORT_OPTIONS}
                answer={effort}
                onChoose={onEffortChoose}
                onOther={onEffortOther}
                showErrors={showErrors}
            />
            {progress?.choice && effort?.choice && resolvedFollowUp ? (
                <AiQuestionBlock
                    name={student.firstName}
                    status={asked ? 'ready' : 'generating'}
                    sources={resolvedFollowUp.sources}
                    read={asked ? resolvedFollowUp.sources.length : read}
                    stepMs={TIMING.followUpRead}
                    timeoutMs={held ? NEVER : undefined}
                    question={resolvedFollowUp.question}
                    answer={followUpAnswer}
                    onAnswerChange={onFollowUpAnswer}
                />
            ) : null}
            <ConcernQuestion
                student={student}
                concern={concern}
                supervisor={supervisor}
                onChoose={onConcernChoose}
                onDescribe={onConcernDescribe}
                showErrors={showErrors}
            />
        </div>
    );

    const item = (
        <Accordion.Item
            key={id}
            data-testid="student-questions-item"
            value={id}
            {...studentItemHeader(student, isComplete)}
            summary={summary}
            {...props}
        >
            {content}
        </Accordion.Item>
    );

    if (inAccordion) return item;

    return (
        <Accordion value={open ? [id] : []} onValueChange={onToggle}>
            {item}
        </Accordion>
    );
};

StudentQuestionsSection.propTypes = {
    /** The student: `id`, names, weekly `goals` and the `note` recorded in the session. */
    student: PropTypes.shape({
        id: PropTypes.string.isRequired,
        firstName: PropTypes.string,
        lastName: PropTypes.string,
        name: PropTypes.string,
        initials: PropTypes.string,
        goals: PropTypes.object,
        note: PropTypes.shape({ text: PropTypes.string, time: PropTypes.string }),
    }).isRequired,
    /** Whether the section is open, when it stands alone. */
    open: PropTypes.bool,
    /** Marks the student as answered, and summarizes the answers when closed. */
    isComplete: PropTypes.bool,
    /** The `attendance` and `engagement` recorded for the session. */
    recorded: PropTypes.shape({ attendance: PropTypes.string, engagement: PropTypes.string }),
    /** The session note about the student. */
    note: PropTypes.string,
    /** Whether the note is still as taken in the session, which shows its time. */
    noteAsRecorded: PropTypes.bool,
    /** Where Tidy up is with the note: its `status` and `step`. */
    tidyState: PropTypes.shape({ status: PropTypes.string, step: PropTypes.number }),
    /** The changes Tidy up suggests, as `segments` to review. */
    tidyFix: PropTypes.shape({ segments: PropTypes.array }),
    /** The goal progress answer: a `choice`, and the `other` text. */
    progress: PropTypes.oneOfType([PropTypes.string, PropTypes.shape({ choice: PropTypes.string, other: PropTypes.string })]),
    /** The effort answer: a `choice`, and the `other` text. */
    effort: PropTypes.oneOfType([PropTypes.string, PropTypes.shape({ choice: PropTypes.string, other: PropTypes.string })]),
    /** The AI’s follow-up question and its `sources`. Picked from the progress answer when left out. */
    followUp: PropTypes.shape({ sources: PropTypes.array, question: PropTypes.string }),
    /** Shows the follow-up question as ready rather than being written. */
    asked: PropTypes.bool,
    /** How many of the follow-up’s sources have been read. */
    read: PropTypes.number,
    /** Keeps the follow-up in its writing state without giving up. */
    held: PropTypes.bool,
    /** The tutor’s answer to the follow-up. */
    followUpAnswer: PropTypes.string,
    /** What the supervisor should know: the picked `choices` and a `description`. */
    concern: PropTypes.shape({ choices: PropTypes.array, description: PropTypes.string }),
    /** Who a concern goes to. */
    supervisor: PropTypes.string,
    /** Marks what is still missing. */
    showErrors: PropTypes.bool,
    /** Shows a submitted reflection as a list of answers. */
    readOnly: PropTypes.bool,
    /** The supervisor's closing note, with their name: shown on a submitted reflection under the concern it answers. */
    closingNote: PropTypes.string,
    /** Renders only the Accordion item, for a list the page already has. */
    inAccordion: PropTypes.bool,
    /** Replaces the line shown beside the student’s name. */
    summary: PropTypes.node,
    /** Called with the note as it is typed. */
    onNoteChange: PropTypes.func,
    /** Starts Tidy up on the note. */
    onTidy: PropTypes.func,
    /** Called when the suggested changes are accepted or set aside. */
    onResolveTidy: PropTypes.func,
    /** Called with the picked goal progress. */
    onProgressChoose: PropTypes.func,
    /** Called with the text for Other on goal progress. */
    onProgressOther: PropTypes.func,
    /** Called with the picked effort. */
    onEffortChoose: PropTypes.func,
    /** Called with the text for Other on effort. */
    onEffortOther: PropTypes.func,
    /** Called with the answer to the follow-up. */
    onFollowUpAnswer: PropTypes.func,
    /** Called with the picked concerns. */
    onConcernChoose: PropTypes.func,
    /** Called with what happened. */
    onConcernDescribe: PropTypes.func,
    /** Called with the open sections when this one opens or closes. */
    onToggle: PropTypes.func,
};

export { StudentQuestionsSection, StudentQuestionsSection as StudentQuestions };
export default StudentQuestionsSection;
