import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion, AiNoteCleanup, AiQuestionBlock, Avatar, CheckboxGroup, Facts, Icon, IconButton, RadioGroup, TextArea, Tooltip,
} from '@/components';

import { reflectedStudents } from './escalations.js';
import {
    CONCERN_OPTIONS, EFFORT_OPTIONS, GOAL_PROGRESS_OPTIONS, GOALS, TIDY, TIMING, VISIBILITY_TIP, followUpFor,
} from './StudentsStep.fixtures.js';

/** Avatar grounds, in roster order. */
const AVATAR_COLORS = ['purple', 'blue', 'yellow', 'teal', 'green', 'magenta'];

/** The DOM id of a student's section: the gap summary's link moves focus there, which opens it. */
const sectionId = (studentId) => `students-${studentId}`;

const blank = (text) => !(text ?? '').trim();

/**
 * How many of a student's required questions are left: Goal progress and
 * Effort (with a note when Other is picked), and the supervisor question
 * (with what happened when a concern is raised).
 */
const questionsLeft = (answers, studentId) => {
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

/** "No" stands alone: picking it clears the concerns, and picking a concern clears "No". */
const nextConcernChoices = (before, after) => {
    if (after.includes('No') && !before.includes('No')) return ['No'];
    return after.filter((choice) => choice !== 'No' || after.length === 1);
};

/** An option whose label shows its tooltip on hover. */
const withTip = ({ value, tip }) => ({
    value,
    label: tip ? <Tooltip text={tip}><span>{value}</span></Tooltip> : value,
});

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/** A required choice question with an "Other" note revealed under Other. */
const ChoiceQuestion = ({ legend, options, answer, onChange, showErrors }) => {
    const choice = answer?.choice ?? null;
    const otherMissing = showErrors && choice === 'Other' && blank(answer?.other);
    return (
        <RadioGroup
            legend={legend}
            orientation="inline"
            value={choice}
            onChange={(next) => onChange({ ...answer, choice: next })}
            error={showErrors && !choice ? 'Choose one' : undefined}
            options={options.map((option) => ({
                ...withTip(option),
                reveal: option.value === 'Other' ? (
                    <TextArea
                        label="Other, please specify"
                        rows={1}
                        value={answer?.other ?? ''}
                        onChange={(event) => onChange({ ...answer, other: event.target.value })}
                        isInvalid={otherMissing}
                        errorMessage={otherMissing ? 'Add a short note' : undefined}
                    />
                ) : undefined,
            }))}
        />
    );
};

ChoiceQuestion.propTypes = {
    legend: PropTypes.string.isRequired,
    options: PropTypes.arrayOf(PropTypes.object).isRequired,
    answer: PropTypes.object,
    onChange: PropTypes.func.isRequired,
    showErrors: PropTypes.bool,
};

/**
 * Step 2, Students: one Accordion section per present or late student, one
 * open at a time, the first unfinished one to start. Each holds what the
 * session recorded (read-only), the session note with Tidy up, Goal progress,
 * Effort, the AI follow-up question once both are answered, and the
 * supervisor concern question. Finishing a section by its last pick opens the
 * next. The step contract is in `steps.js`.
 *
 * The AI's work is canned (`StudentsStep.fixtures.js`): Tidy up offers its
 * wording fixes for a note that still reads as written, and the follow-up
 * question reads its sources one at a time before it asks. Both are optional
 * and neither blocks Next.
 */
const StudentsScreen = ({ session, answers: given, onAnswersChange, flowAnswers, showErrors }) => {
    // The answers as this screen last set them. While the step slides in, the
    // stage holds the screen's first props, so the screen keeps its own copy and
    // takes the given answers again only when they change.
    const [own, setOwn] = useState({ given, answers: given });
    let answers = own.answers;
    if (own.given !== given) {
        answers = given;
        setOwn({ given, answers: given });
    }
    // Timers and async updates write to the answers as they are now, not as they were.
    const latest = useRef(answers);
    latest.current = answers;
    const update = (key, studentId, value) => {
        const now = latest.current;
        const next = { ...now, [key]: { ...now[key], [studentId]: value } };
        latest.current = next;
        setOwn((o) => ({ ...o, answers: next }));
        onAnswersChange(next);
        return next;
    };

    const students = reflectedStudents(session, flowAnswers);
    const firstOpen = () => students.find((student) => questionsLeft(answers, student.id) > 0)?.id ?? students[0]?.id ?? null;
    const [open, setOpen] = useState(firstOpen);
    // Per student: Tidy up's status and step, and how many sources the follow-up has read.
    const [tidy, setTidy] = useState({});
    const [read, setRead] = useState({});

    // A pick that finishes a section opens the next one, or closes the last.
    const pick = (key, studentId, value) => {
        const wasLeft = questionsLeft(latest.current, studentId);
        const next = update(key, studentId, value);
        if (wasLeft > 0 && questionsLeft(next, studentId) === 0) {
            const at = students.findIndex((student) => student.id === studentId);
            setOpen(students[at + 1]?.id ?? null);
        }
    };

    // Tidy up: two named steps, then the review, on the fixture's clock.
    const timers = useRef([]);
    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    const later = (ms, fn) => { timers.current.push(setTimeout(fn, ms)); };
    const startTidy = (studentId) => {
        setTidy((all) => ({ ...all, [studentId]: { status: 'working', step: 0 } }));
        later(TIMING.tidyFixing, () => setTidy((all) => ({ ...all, [studentId]: { status: 'working', step: 1 } })));
        later(TIMING.tidyReview, () => setTidy((all) => ({ ...all, [studentId]: { status: 'review', step: 1 } })));
    };

    // The follow-up question is written once Goal progress and Effort are answered, one source at a time.
    const writing = students
        .filter((student) => answers.progress?.[student.id]?.choice && answers.effort?.[student.id]?.choice && !answers.followUps?.[student.id]?.asked)
        .map((student) => student.id);
    const writingKey = writing.join(' ');
    useEffect(() => {
        if (!writing.length) return undefined;
        const timer = setTimeout(() => {
            const nextRead = { ...read };
            writing.forEach((studentId) => {
                const student = students.find((s) => s.id === studentId);
                const count = (read[studentId] ?? 0) + 1;
                const { sources } = followUpFor(student, latest.current.progress?.[studentId]?.choice);
                if (count > sources.length) update('followUps', studentId, { ...latest.current.followUps?.[studentId], asked: true });
                else nextRead[studentId] = count;
            });
            setRead(nextRead);
        }, TIMING.followUpRead);
        return () => clearTimeout(timer);
    // `writing` and `students` come from the answers; the key and `read` stand for them.
    }, [writingKey, read]);

    const attendance = flowAnswers['session-information']?.attendance ?? {};

    return (
        <Accordion activeKey={open ?? []} onSelect={(key) => setOpen(key)}>
            {students.map((student, index) => {
                const id = student.id;
                const left = questionsLeft(answers, id);
                const progress = answers.progress?.[id];
                const effort = answers.effort?.[id];
                const concern = answers.concerns?.[id] ?? { choices: [] };
                const recorded = attendance[id] ?? student;
                // The session's own engagement keeps its reason; one changed in Session information stands alone.
                const engagement = recorded.engagement === student.engagement
                    ? [student.engagement, student.attendanceReason].filter(Boolean).join(' · ')
                    : recorded.engagement;
                const goals = GOALS[id];
                const isOpen = open === id;
                const marked = showErrors && left > 0;

                let summary = left === 3 ? '3 questions' : `${left} left`;
                if (left === 0) summary = [progress.choice, effort.choice, recorded.engagement].filter(Boolean).join(' · ');
                if (marked) {
                    summary = (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', color: 'var(--ds-text-danger)' }}>
                            <Icon name="circle-exclamation" size={12} color="danger" />
                            {`${left} left`}
                        </span>
                    );
                }
                if (isOpen && goals) summary = `Goals: ${goals.minutes} min of practice and ${goals.skills} skills a week`;

                const note = answers.notes?.[id] ?? student.note?.text ?? '';
                const tidyFix = TIDY[id];
                const tidyState = tidy[id] ?? { status: 'idle', step: 0 };
                const canFix = Boolean(tidyFix) && note === tidyFix.original;

                const followUp = followUpFor(student, progress?.choice);
                const asked = answers.followUps?.[id];
                const needsDescription = concern.choices.length > 0 && !concern.choices.includes('No');
                const descriptionMissing = showErrors && needsDescription && blank(concern.description);

                return (
                    <Accordion.Item
                        key={id}
                        id={sectionId(id)}
                        tabIndex={-1}
                        onFocus={(event) => { if (event.target === event.currentTarget) setOpen(id); }}
                        eventKey={id}
                        elemBefore={<Avatar initials={student.initials} size={32} color={AVATAR_COLORS[index % AVATAR_COLORS.length]} />}
                        header={(
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                {student.name}
                                {left === 0 ? <Icon name="circle-check" size={12} color="success" label="Done" /> : null}
                            </span>
                        )}
                        summary={summary}
                    >
                        <div style={stack('--stack-2xl')}>
                            <Facts
                                items={[
                                    { label: 'Attendance', value: recorded.attendance },
                                    { label: 'Engagement', value: engagement },
                                ]}
                            />
                            <AiNoteCleanup
                                label="Session note"
                                time={student.note && note === student.note.text ? `${student.note.time} PM` : undefined}
                                placeholder={`Add a note about ${student.firstName}`}
                                value={note}
                                onChange={(text) => update('notes', id, text)}
                                status={tidyState.status}
                                step={tidyState.step}
                                segments={tidyState.status === 'review' && canFix ? tidyFix.segments : undefined}
                                onTidy={() => startTidy(id)}
                                onResolve={() => setTidy((all) => ({ ...all, [id]: { status: 'idle', step: 0 } }))}
                            />
                            <ChoiceQuestion
                                legend="Goal progress this week"
                                options={GOAL_PROGRESS_OPTIONS}
                                answer={progress}
                                onChange={(next) => pick('progress', id, next)}
                                showErrors={showErrors}
                            />
                            <ChoiceQuestion
                                legend="Effort"
                                options={EFFORT_OPTIONS}
                                answer={effort}
                                onChange={(next) => pick('effort', id, next)}
                                showErrors={showErrors}
                            />
                            {progress?.choice && effort?.choice ? (
                                <AiQuestionBlock
                                    name={student.firstName}
                                    status={asked?.asked ? 'ready' : 'generating'}
                                    sources={followUp.sources}
                                    read={asked?.asked ? followUp.sources.length : read[id] ?? 0}
                                    stepMs={TIMING.followUpRead}
                                    question={followUp.question}
                                    answer={asked?.answer ?? ''}
                                    onAnswerChange={(text) => update('followUps', id, { ...latest.current.followUps?.[id], answer: text })}
                                />
                            ) : null}
                            <div style={stack('--stack-md')}>
                                <CheckboxGroup
                                    legend={(
                                        <span style={stack('--stack-sm')}>
                                            <span>{`Anything your supervisor should know about ${student.firstName}?`}</span>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
                                        </span>
                                    )}
                                    orientation="inline"
                                    options={CONCERN_OPTIONS.map(withTip)}
                                    value={concern.choices}
                                    onChange={(choices) => pick('concerns', id, { ...concern, choices: nextConcernChoices(concern.choices, choices) })}
                                    error={showErrors && !concern.choices.length ? 'Choose one' : undefined}
                                />
                                {needsDescription ? (
                                    <TextArea
                                        label="What happened?"
                                        rows={3}
                                        value={concern.description ?? ''}
                                        onChange={(event) => update('concerns', id, { ...concern, description: event.target.value })}
                                        caption={`Goes to ${session.supervisor.name} when you submit.`}
                                        isInvalid={descriptionMissing}
                                        errorMessage={descriptionMissing ? `Say what happened so ${session.supervisor.name} can follow up.` : undefined}
                                    />
                                ) : null}
                            </div>
                        </div>
                    </Accordion.Item>
                );
            })}
        </Accordion>
    );
};

StudentsScreen.propTypes = {
    session: PropTypes.object.isRequired,
    answers: PropTypes.object.isRequired,
    onAnswersChange: PropTypes.func.isRequired,
    flowAnswers: PropTypes.object.isRequired,
    showErrors: PropTypes.bool,
};

/** Who sees what, beside the title: a tooltip only, never a help line. */
const VisibilityTip = () => (
    <IconButton icon="circle-info" label="Who sees this" tooltip={VISIBILITY_TIP} appearance="subtle" spacing="compact" />
);

const StudentsStep = {
    id: 'students',
    label: 'Students',
    title: 'How did each student do?',
    titleAside: <VisibilityTip />,
    help: '',
    Screen: StudentsScreen,
    /** One gap per student with questions left, naming how many. */
    validate: (answers, { session, flowAnswers }) => reflectedStudents(session, flowAnswers)
        .map((student) => ({ student, left: questionsLeft(answers, student.id) }))
        .filter(({ left }) => left > 0)
        .map(({ student, left }) => ({
            id: sectionId(student.id),
            label: `${student.firstName}: ${left} question${left === 1 ? '' : 's'} left`,
        })),
};

export default StudentsStep;
