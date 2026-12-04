import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion, AiNoteCleanup, AiQuestionBlock, Avatar, CheckboxGroup, Facts, Icon, IconButton, RadioGroup, TextArea, Tooltip,
} from '@/components';

import { reflectedStudents } from './escalations.js';
import {
    CONCERN_OPTIONS, EFFORT_OPTIONS, GOAL_PROGRESS_OPTIONS, GOALS, TIDY, TIMING, VISIBILITY_TIP, followUpFor, noteTime,
} from './StudentsStep.fixtures.js';

/** Avatar grounds, in roster order. */
const AVATAR_COLORS = ['purple', 'blue', 'yellow', 'teal', 'green', 'magenta'];

/** A gap's id: the gap summary links to `#students-<studentId>`, and following the link opens that section. */
const SECTION_PREFIX = 'students-';
const sectionId = (studentId) => `${SECTION_PREFIX}${studentId}`;

/** The longest a timer can wait: a follow-up held in its thinking state never gives up. */
const NEVER = 2 ** 31 - 1;

/** Keys that move a radio group's choice without choosing to move on. */
const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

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

/** One answer set for one student, the rest kept. */
const withAnswer = (answers, key, studentId, value) => ({ ...answers, [key]: { ...answers[key], [studentId]: value } });

/** "No" stands alone: picking it clears the concerns, and picking a concern clears "No". */
const nextConcernChoices = (before, after) => {
    if (after.includes('No') && !before.includes('No')) return ['No'];
    return after.filter((choice) => choice !== 'No' || after.length === 1);
};

/** Whether the focused control was reached by keyboard. */
const focusVisible = (node) => {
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
const useOptionTips = () => {
    const [focused, setFocused] = useState(null);
    const handlers = {
        onFocus: (event) => {
            const role = event.target.getAttribute?.('role');
            if ((role !== 'radio' && role !== 'checkbox') || !focusVisible(event.target)) {
                setFocused(null);
                return;
            }
            // The nearest ancestor holding an option label is the focused option's own item.
            let node = event.target;
            while (node && node !== event.currentTarget && !node.querySelector('[data-option]')) node = node.parentElement;
            setFocused(node && node !== event.currentTarget ? node.querySelector('[data-option]').dataset.option : null);
        },
        onBlur: () => setFocused(null),
    };
    const option = ({ value, tip }) => ({
        value,
        label: tip
            ? <Tooltip text={tip} show={focused === value ? true : undefined}><span data-option={value}>{value}</span></Tooltip>
            : <span data-option={value}>{value}</span>,
    });
    return [option, handlers];
};

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/** A required choice question with an "Other" note revealed under Other. */
const ChoiceQuestion = ({ legend, options, answer, onChoose, onOther, showErrors }) => {
    const [tipped, tipHandlers] = useOptionTips();
    const choice = answer?.choice ?? null;
    const otherMissing = showErrors && choice === 'Other' && blank(answer?.other);
    return (
        <div {...tipHandlers}>
            <RadioGroup
                legend={legend}
                orientation="inline"
                value={choice}
                onChange={onChoose}
                error={showErrors && !choice ? 'Choose one' : undefined}
                options={options.map((option) => ({
                    ...tipped(option),
                    reveal: option.value === 'Other' ? (
                        <TextArea
                            label="Other, please specify"
                            rows={1}
                            value={answer?.other ?? ''}
                            onChange={(event) => onOther(event.target.value)}
                            isInvalid={otherMissing}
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
    onOther: PropTypes.func.isRequired,
    showErrors: PropTypes.bool,
};

/** The supervisor concern question, with what happened asked for once a concern is raised. */
const ConcernQuestion = ({ student, concern, supervisor, onChoose, onDescribe, showErrors }) => {
    const [tipped, tipHandlers] = useOptionTips();
    const needsDescription = concern.choices.length > 0 && !concern.choices.includes('No');
    const descriptionMissing = showErrors && needsDescription && blank(concern.description);
    return (
        <div style={stack('--stack-md')}>
            <div {...tipHandlers}>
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
                    onChange={(choices) => onChoose(nextConcernChoices(concern.choices, choices))}
                    error={showErrors && !concern.choices.length ? 'Select at least one option.' : undefined}
                />
            </div>
            {needsDescription ? (
                <TextArea
                    label="What happened?"
                    rows={3}
                    value={concern.description ?? ''}
                    onChange={(event) => onDescribe(event.target.value)}
                    caption={`Goes to ${supervisor} when you submit.`}
                    isInvalid={descriptionMissing}
                    errorMessage={descriptionMissing ? `Say what happened so ${supervisor} can follow up.` : undefined}
                />
            ) : null}
        </div>
    );
};

ConcernQuestion.propTypes = {
    student: PropTypes.object.isRequired,
    concern: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    onChoose: PropTypes.func.isRequired,
    onDescribe: PropTypes.func.isRequired,
    showErrors: PropTypes.bool,
};

/**
 * Step 2, Students: one Accordion section per present or late student, one
 * open at a time, the first unfinished one to start. Each holds what the
 * session recorded (read-only), the session note with Tidy up, Goal progress,
 * Effort, the AI follow-up question once both are answered, and the
 * supervisor concern question. Finishing a section by its last pick (a click,
 * Space or Enter, not an arrow key moving through a radio group) opens the
 * next and moves focus to its header. The step contract is in `steps.js`.
 *
 * The AI's work is canned (`StudentsStep.fixtures.js`): Tidy up offers its
 * wording fixes for a note that still reads as written, and the first
 * student's follow-up question reads its sources one at a time before it
 * asks; every other student's arrives written. Both are optional and neither
 * blocks Next. A follow-up answer belongs to its question: a new Goal progress
 * that changes the question clears the answer.
 */
const StudentsScreen = ({ session, answers: given, onAnswersChange, flowAnswers, showErrors }) => {
    // The stage holds the screen's arrival props while the step slides in, so the screen keeps its own copy of the answers.
    const [own, setOwn] = useState({ given, answers: given });
    let answers = own.answers;
    if (own.given !== given) {
        answers = given;
        setOwn({ given, answers: given });
    }
    // Timers and async updates write to the answers as they are now, not as they were.
    const latest = useRef(answers);
    useLayoutEffect(() => { latest.current = answers; });
    const commit = (next) => {
        latest.current = next;
        setOwn((o) => ({ ...o, answers: next }));
        onAnswersChange(next);
        return next;
    };
    const update = (key, studentId, value) => commit(withAnswer(latest.current, key, studentId, value));

    const students = reflectedStudents(flowAnswers, session);
    const firstOpen = () => students.find((student) => questionsLeft(answers, student.id) > 0)?.id ?? students[0]?.id ?? null;
    const [open, setOpen] = useState(firstOpen);
    // Per student: Tidy up's status and step, and how many sources the follow-up has read.
    const [tidy, setTidy] = useState({});
    const [read, setRead] = useState({});

    // Focus follows a section that opens on its own, to its header.
    const listRef = useRef(null);
    const [focusOn, setFocusOn] = useState(null);
    useEffect(() => {
        if (!focusOn) return;
        listRef.current?.querySelector(`[data-student="${focusOn}"]`)?.closest('button')?.focus();
        setFocusOn(null);
    }, [focusOn]);

    // The key that made the latest change: an arrow key only moves through a radio group.
    const lastKey = useRef(null);

    // A pick that finishes a section opens the next one, or closes the last.
    const pick = (key, studentId, value) => {
        const now = latest.current;
        let next = withAnswer(now, key, studentId, value);
        if (key === 'progress') {
            const kept = now.followUps?.[studentId];
            const student = students.find((s) => s.id === studentId);
            if (kept?.question && kept.question !== followUpFor(student, value.choice).question) {
                next = withAnswer(next, 'followUps', studentId, undefined);
            }
        }
        commit(next);
        if (ARROW_KEYS.includes(lastKey.current)) return;
        if (questionsLeft(now, studentId) > 0 && questionsLeft(next, studentId) === 0) {
            const following = students[students.findIndex((student) => student.id === studentId) + 1]?.id;
            setOpen(following ?? null);
            setFocusOn(following ?? studentId);
        }
    };

    // The gap summary's link to a student opens their section and moves focus to its header.
    const studentIds = students.map((student) => student.id).join(' ');
    useEffect(() => {
        const doc = listRef.current?.ownerDocument;
        if (!doc) return undefined;
        const follow = (event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = event.target.closest?.(`a[href^="#${SECTION_PREFIX}"]`);
            if (!link) return;
            // Only a link in this screen's own flow.
            const flow = listRef.current?.closest('[data-reflection-flow]');
            if (!flow || link.closest('[data-reflection-flow]') !== flow) return;
            const id = link.getAttribute('href').slice(SECTION_PREFIX.length + 1);
            if (!studentIds.split(' ').includes(id)) return;
            setOpen(id);
            setFocusOn(id);
        };
        doc.addEventListener('click', follow);
        return () => doc.removeEventListener('click', follow);
    }, [studentIds]);

    // Tidy up: two named steps, then the review on the fixture's clock, or back to the note when there is nothing to fix.
    const timers = useRef([]);
    useEffect(() => () => timers.current.forEach(clearTimeout), []);
    const later = (ms, fn) => { timers.current.push(setTimeout(fn, ms)); };
    const startTidy = (student) => {
        const id = student.id;
        setTidy((all) => ({ ...all, [id]: { status: 'working', step: 0 } }));
        later(TIMING.tidyFixing, () => setTidy((all) => ({ ...all, [id]: { status: 'working', step: 1 } })));
        later(TIMING.tidyReview, () => {
            const note = latest.current.notes?.[id] ?? student.note?.text ?? '';
            const fixable = Boolean(TIDY[id]) && note === TIDY[id].original;
            setTidy((all) => ({ ...all, [id]: fixable ? { status: 'review', step: 1 } : { status: 'idle', step: 0 } }));
        });
    };

    // A follow-up is asked once it has been written for the question it holds.
    const askedFor = (student, followUp) => {
        const kept = answers.followUps?.[student.id];
        return !followUp.thinks || Boolean(kept?.asked && kept.question === followUp.question);
    };

    // A follow-up answer of `{ held: true }` keeps it thinking: the story that shows the thinking state starts from one.
    const heldFor = (studentId) => Boolean(answers.followUps?.[studentId]?.held);

    // The first student's follow-up is written once Goal progress and Effort are answered, one source at a time.
    const writing = students
        .filter((student) => {
            const progress = answers.progress?.[student.id]?.choice;
            return progress && answers.effort?.[student.id]?.choice && !heldFor(student.id) && !askedFor(student, followUpFor(student, progress));
        })
        .map((student) => student.id);
    const writingKey = writing.join(' ');
    useEffect(() => {
        if (!writing.length) return undefined;
        const timer = setTimeout(() => {
            const nextRead = { ...read };
            writing.forEach((studentId) => {
                const student = students.find((s) => s.id === studentId);
                const count = (read[studentId] ?? 0) + 1;
                const { sources, question } = followUpFor(student, latest.current.progress?.[studentId]?.choice);
                if (count > sources.length) {
                    update('followUps', studentId, { asked: true, question, answer: '' });
                    nextRead[studentId] = 0;
                } else nextRead[studentId] = count;
            });
            setRead(nextRead);
        }, TIMING.followUpRead);
        return () => clearTimeout(timer);
    // `writing` and `students` come from the answers; the key and `read` stand for them.
    }, [writingKey, read]);

    const attendance = flowAnswers['session-information']?.attendance ?? {};
    const supervisor = session?.supervisor?.name ?? '';

    return (
        <div
            ref={listRef}
            onKeyDownCapture={(event) => { lastKey.current = event.key; }}
            onPointerDownCapture={() => { lastKey.current = null; }}
        >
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

                    const followUp = followUpFor(student, progress?.choice);
                    const asked = askedFor(student, followUp);
                    const kept = answers.followUps?.[id];
                    const followUpAnswer = kept?.answer ?? '';

                    return (
                        <Accordion.Item
                            key={id}
                            eventKey={id}
                            elemBefore={<Avatar initials={student.initials} size={32} color={AVATAR_COLORS[index % AVATAR_COLORS.length]} />}
                            header={(
                                <span data-student={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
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
                                    time={student.note && note === student.note.text ? noteTime(student.note.time) : undefined}
                                    placeholder={`Add a note about ${student.firstName}`}
                                    value={note}
                                    onChange={(text) => update('notes', id, text)}
                                    status={tidyState.status}
                                    step={tidyState.step}
                                    segments={tidyState.status === 'review' && tidyFix ? tidyFix.segments : undefined}
                                    onTidy={() => startTidy(student)}
                                    onResolve={() => setTidy((all) => ({ ...all, [id]: { status: 'idle', step: 0 } }))}
                                />
                                <ChoiceQuestion
                                    legend="Goal progress this week"
                                    options={GOAL_PROGRESS_OPTIONS}
                                    answer={progress}
                                    onChoose={(choice) => pick('progress', id, { ...progress, choice })}
                                    onOther={(other) => update('progress', id, { ...latest.current.progress?.[id], other })}
                                    showErrors={showErrors}
                                />
                                <ChoiceQuestion
                                    legend="Effort"
                                    options={EFFORT_OPTIONS}
                                    answer={effort}
                                    onChoose={(choice) => pick('effort', id, { ...effort, choice })}
                                    onOther={(other) => update('effort', id, { ...latest.current.effort?.[id], other })}
                                    showErrors={showErrors}
                                />
                                {progress?.choice && effort?.choice ? (
                                    <AiQuestionBlock
                                        name={student.firstName}
                                        status={asked ? 'ready' : 'generating'}
                                        sources={followUp.sources}
                                        read={asked ? followUp.sources.length : read[id] ?? 0}
                                        stepMs={TIMING.followUpRead}
                                        timeoutMs={heldFor(id) ? NEVER : undefined}
                                        question={followUp.question}
                                        answer={followUpAnswer}
                                        onAnswerChange={(text) => update('followUps', id, { asked: true, question: followUp.question, answer: text })}
                                    />
                                ) : null}
                                <ConcernQuestion
                                    student={student}
                                    concern={concern}
                                    supervisor={supervisor}
                                    onChoose={(choices) => pick('concerns', id, {
                                        ...concern,
                                        choices,
                                        // Nothing to describe once no concern is raised.
                                        description: choices.length && !choices.includes('No') ? concern.description : '',
                                    })}
                                    onDescribe={(description) => update('concerns', id, { ...latest.current.concerns?.[id], choices: concern.choices, description })}
                                    showErrors={showErrors}
                                />
                            </div>
                        </Accordion.Item>
                    );
                })}
            </Accordion>
        </div>
    );
};

StudentsScreen.propTypes = {
    session: PropTypes.object.isRequired,
    answers: PropTypes.object.isRequired,
    onAnswersChange: PropTypes.func.isRequired,
    flowAnswers: PropTypes.object.isRequired,
    showErrors: PropTypes.bool,
};

/** A choice answer as text; an Other answer carries its note. */
const choiceText = (answer) => {
    if (!answer?.choice) return '';
    return answer.choice === 'Other' && !blank(answer.other) ? `Other: ${answer.other.trim()}` : answer.choice;
};

/** One answered question in the view: its label, then the answer as text. */
const Answer = ({ label, value }) => (
    <div style={stack('--stack-sm')}>
        <p className="body-default" style={{ margin: 0, color: 'var(--ds-text)' }}>{label}</p>
        <p className="body-default" style={{ margin: 0, color: 'var(--ds-text)', fontWeight: 'var(--type-weight-medium)' }}>{value}</p>
    </div>
);

Answer.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.node,
};

/**
 * A submitted reflection's Students step, read-only: every student's section
 * open, what the session recorded with the session note and its time, then
 * Goal progress, Effort and the supervisor question with each answer as text.
 * Nothing here takes an answer; Edit reflection in the footer makes the step
 * editable with the same answers.
 */
const StudentsView = ({ session, answers, flowAnswers }) => {
    const students = reflectedStudents(flowAnswers, session);
    const [open, setOpen] = useState(() => students.map((student) => student.id));
    const attendance = flowAnswers['session-information']?.attendance ?? {};

    return (
        <Accordion alwaysOpen activeKey={open} onSelect={setOpen}>
            {students.map((student, index) => {
                const id = student.id;
                const recorded = attendance[id] ?? student;
                const engagement = recorded.engagement === student.engagement
                    ? [student.engagement, student.attendanceReason].filter(Boolean).join(' · ')
                    : recorded.engagement;
                const note = answers.notes?.[id] ?? student.note?.text ?? '';
                const noteAsRecorded = Boolean(student.note) && note === student.note.text;
                const goals = GOALS[id];
                const progress = answers.progress?.[id];
                const effort = answers.effort?.[id];
                const left = questionsLeft(answers, id);
                const summary = open.includes(id) && goals
                    ? `Goals: ${goals.minutes} min of practice and ${goals.skills} skills a week`
                    : [progress?.choice, effort?.choice, recorded.engagement].filter(Boolean).join(' · ');
                return (
                    <Accordion.Item
                        key={id}
                        eventKey={id}
                        elemBefore={<Avatar initials={student.initials} size={32} color={AVATAR_COLORS[index % AVATAR_COLORS.length]} />}
                        header={(
                            <span data-student={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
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
                                    ...(note ? [{
                                        label: 'Session note',
                                        value: (
                                            <>
                                                {note}
                                                {noteAsRecorded ? <span style={{ color: 'var(--ds-text-subtle)' }}>{` · ${noteTime(student.note.time)}`}</span> : null}
                                            </>
                                        ),
                                    }] : []),
                                ]}
                            />
                            <Answer label="Goal progress this week" value={choiceText(progress)} />
                            <Answer label="Effort" value={choiceText(effort)} />
                            <Answer
                                label={`Anything your supervisor should know about ${student.firstName}?`}
                                value={(answers.concerns?.[id]?.choices ?? []).join(', ')}
                            />
                        </div>
                    </Accordion.Item>
                );
            })}
        </Accordion>
    );
};

StudentsView.propTypes = {
    session: PropTypes.object.isRequired,
    answers: PropTypes.object.isRequired,
    flowAnswers: PropTypes.object.isRequired,
};

/** The step's page body: the form, or the read-only view of a submitted reflection. */
const StudentsBody = ({ readOnly = false, ...props }) => (readOnly ? <StudentsView {...props} /> : <StudentsScreen {...props} />);

StudentsBody.propTypes = {
    readOnly: PropTypes.bool,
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
    Screen: StudentsBody,
    /** One gap per student with questions left, naming how many. */
    validate: (answers, { session, flowAnswers }) => reflectedStudents(flowAnswers, session)
        .map((student) => ({ student, left: questionsLeft(answers, student.id) }))
        .filter(({ left }) => left > 0)
        .map(({ student, left }) => ({
            id: sectionId(student.id),
            label: `${student.firstName}: ${left} question${left === 1 ? '' : 's'} left`,
        })),
};

export default StudentsStep;
