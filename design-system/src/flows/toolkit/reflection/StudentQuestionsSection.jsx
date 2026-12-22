import React, { useState } from 'react';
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
    Tooltip,
} from '@/components';

import { SESSION_INFORMATION_FIXTURES } from './SessionInformationStep.fixtures.js';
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

export const AVATAR_COLORS = ['purple', 'blue', 'yellow', 'teal', 'green', 'magenta'];

export const blank = (text) => !(text ?? '').trim();
export const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/** The longest a timer can wait: a follow-up held in its thinking state never gives up. */
export const NEVER = 2 ** 31 - 1;

/** Whether the focused control was reached by keyboard. */
export const focusVisible = (node) => {
    try {
        return node.matches(':focus-visible');
    } catch {
        return true;
    }
};

/**
 * Option labels with their definition in a tooltip. Hover drives it, and so
 * does keyboard focus on the option's own radio or checkbox: the label is not
 * a focus stop, so the group around it opens the tooltip of the option that
 * has focus. Spread `handlers` on an element around the group.
 */
export const useOptionTips = () => {
    const [focused, setFocused] = useState(null);
    const handlers = {
        onFocus: (event) => {
            const role = event.target.getAttribute?.('role');
            if ((role !== 'radio' && role !== 'checkbox') || !focusVisible(event.target)) {
                setFocused(null);
                return;
            }
            let node = event.target;
            while (node && node !== event.currentTarget && !node.querySelector('[data-option]')) node = node.parentElement;
            setFocused(node && node !== event.currentTarget ? node.querySelector('[data-option]').dataset.option : null);
        },
        onBlur: () => setFocused(null),
    };
    const option = ({ value, tip }) => ({
        value,
        label: tip
            ? <Tooltip text={tip} open={focused === value ? true : undefined}><span data-option={value}>{value}</span></Tooltip>
            : <span data-option={value}>{value}</span>,
    });
    return [option, handlers];
};

/** The session record's Engagement: the session's own keeps its reason; one changed in Session information stands alone. */
export const engagementLine = (recorded, student) => (recorded.engagement === student.engagement
    ? [student.engagement, student.attendanceReason].filter(Boolean).join(' · ')
    : recorded.engagement);

/** The open section's summary: the student's weekly goals. */
export const goalsSummary = (goals) => `Goals: ${goals.minutes} min of practice and ${goals.skills} skills a week`;

/** A student's Accordion.Item header: the avatar before it, the name with the Done icon once nothing is left. */
export const studentItemHeader = (student, index, done) => {
    const color = SESSION_INFORMATION_FIXTURES.avatarColors[student.id] ?? AVATAR_COLORS[index % AVATAR_COLORS.length];
    return {
        elemBefore: <Avatar initials={student.initials} size={32} color={color} />,
        header: (
            <span data-student={student.id} data-testid="student-questions-header" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                {student.name}
                {done ? <Icon name="circle-check" size={12} color="success" label="Done" /> : null}
            </span>
        ),
    };
};

/** A required choice question with an "Other" note revealed under Other. */
export const ChoiceQuestion = ({ legend, options, answer, onChoose, onOther, showErrors }) => {
    const [tipped, tipHandlers] = useOptionTips();
    const choice = answer?.choice ?? null;
    const otherMissing = showErrors && choice === 'Other' && blank(answer?.other);
    return (
        <div {...tipHandlers} data-testid="student-questions-options">
            <RadioGroup
                legend={legend}
                orientation="inline"
                value={choice}
                onValueChange={onChoose}
                error={showErrors && !choice ? 'Choose one' : undefined}
                options={options.map((option) => ({
                    ...tipped(option),
                    reveal: option.value === 'Other' ? (
                        <TextArea
                            label="Other, please specify"
                            rows={1}
                            value={answer?.other ?? ''}
                            onChange={(event) => onOther?.(event.target.value)}
                            invalid={otherMissing}
                            errorMessage={otherMissing ? 'Add a short note' : undefined}
                        />
                    ) : undefined,
                }))}
            />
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
    const [tipped, tipHandlers] = useOptionTips();
    const needsDescription = concern.choices.length > 0 && !concern.choices.includes('No');
    const descriptionMissing = showErrors && needsDescription && blank(concern.description);
    return (
        <div style={stack('--stack-md')}>
            <div {...tipHandlers} data-testid="student-questions-supervisor">
                <CheckboxGroup
                    legend={(
                        <span style={stack('--stack-sm')}>
                            <span>{`Anything your supervisor should know about ${student.firstName}?`}</span>
                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
                        </span>
                    )}
                    orientation="inline"
                    options={CONCERN_OPTIONS.map(tipped)}
                    value={concern.choices}
                    onValueChange={(choices) => onChoose?.(nextConcernChoices(concern.choices, choices))}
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

/**
 * The view's answers as the boards draw them: each question's label over its
 * answer, in one description list. The session record above stays on Facts,
 * which sets label and value side by side.
 */
export const Answers = ({ items }) => (
    <dl style={{ ...stack('--stack-2xl'), margin: 0 }}>
        {items.map(({ label, value }) => (
            <div key={label} style={stack('--stack-sm')}>
                <dt className="body-default" style={{ color: 'var(--ds-text)' }}>{label}</dt>
                <dd className="body-default" style={{ margin: 0, color: 'var(--ds-text)' }}>{value}</dd>
            </div>
        ))}
    </dl>
);

Answers.propTypes = {
    items: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string.isRequired, value: PropTypes.node })).isRequired,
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
    index = 0,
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

    const content = readOnly ? (
        <div style={stack('--stack-2xl')}>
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
                ]}
            />
            <Answers
                items={[
                    { label: 'Goal progress this week', value: typeof progress === 'object' ? progress?.choice : progress },
                    { label: 'Effort', value: typeof effort === 'object' ? effort?.choice : effort },
                    {
                        label: `Anything your supervisor should know about ${student.firstName}?`,
                        value: (concern?.choices ?? []).join(', '),
                    },
                ]}
            />
        </div>
    ) : (
        <div style={stack('--stack-2xl')}>
            <Facts
                items={[
                    { label: 'Attendance', value: recorded.attendance },
                    { label: 'Engagement', value: engagementLine(recorded, student) },
                ]}
            />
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
            {...studentItemHeader(student, index, isComplete)}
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
    student: PropTypes.shape({
        id: PropTypes.string.isRequired,
        firstName: PropTypes.string,
        lastName: PropTypes.string,
        name: PropTypes.string,
        initials: PropTypes.string,
        goals: PropTypes.object,
        note: PropTypes.shape({ text: PropTypes.string, time: PropTypes.string }),
    }).isRequired,
    index: PropTypes.number,
    open: PropTypes.bool,
    isComplete: PropTypes.bool,
    recorded: PropTypes.shape({ attendance: PropTypes.string, engagement: PropTypes.string }),
    note: PropTypes.string,
    noteAsRecorded: PropTypes.bool,
    tidyState: PropTypes.shape({ status: PropTypes.string, step: PropTypes.number }),
    tidyFix: PropTypes.shape({ segments: PropTypes.array }),
    progress: PropTypes.oneOfType([PropTypes.string, PropTypes.shape({ choice: PropTypes.string, other: PropTypes.string })]),
    effort: PropTypes.oneOfType([PropTypes.string, PropTypes.shape({ choice: PropTypes.string, other: PropTypes.string })]),
    followUp: PropTypes.shape({ sources: PropTypes.array, question: PropTypes.string }),
    asked: PropTypes.bool,
    read: PropTypes.number,
    held: PropTypes.bool,
    followUpAnswer: PropTypes.string,
    concern: PropTypes.shape({ choices: PropTypes.array, description: PropTypes.string }),
    supervisor: PropTypes.string,
    showErrors: PropTypes.bool,
    readOnly: PropTypes.bool,
    inAccordion: PropTypes.bool,
    summary: PropTypes.node,
    onNoteChange: PropTypes.func,
    onTidy: PropTypes.func,
    onResolveTidy: PropTypes.func,
    onProgressChoose: PropTypes.func,
    onProgressOther: PropTypes.func,
    onEffortChoose: PropTypes.func,
    onEffortOther: PropTypes.func,
    onFollowUpAnswer: PropTypes.func,
    onConcernChoose: PropTypes.func,
    onConcernDescribe: PropTypes.func,
    onToggle: PropTypes.func,
};

export { StudentQuestionsSection, StudentQuestionsSection as StudentQuestions };
export default StudentQuestionsSection;
