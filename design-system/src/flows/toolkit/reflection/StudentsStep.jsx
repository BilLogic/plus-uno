import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiNoteCleanup,
    AiQuestionBlock,
    Avatar,
    Icon,
    IconButton,
} from '@/components';

import StudentQuestions, {
    AVATAR_COLORS,
    blank,
    engagementLine,
    focusVisible,
    goalsSummary,
    NEVER,
    questionsLeft,
    stack,
    studentItemHeader,
    studentSummary,
    useOptionTips,
} from './StudentQuestions.jsx';
import { reflectedStudents } from './escalations.js';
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

export {
    AVATAR_COLORS,
    blank,
    engagementLine,
    focusVisible,
    goalsSummary,
    questionsLeft,
    stack,
    studentItemHeader,
    studentSummary,
    useOptionTips,
};

/** A gap's id: the gap summary links to `#students-<studentId>`, and following the link opens that section. */
export const SECTION_PREFIX = 'students-';
export const sectionId = (studentId) => `${SECTION_PREFIX}${studentId}`;

/** Keys that move a radio group's choice without choosing to move on. */
const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/** One answer set for one student, the rest kept. */
const withAnswer = (answers, key, studentId, value) => ({ ...answers, [key]: { ...answers[key], [studentId]: value } });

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
export const StudentsScreen = ({ session, answers: given, onAnswersChange, flowAnswers, showErrors }) => {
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
                    if (isOpen && goals) summary = goalsSummary(goals);

                    const note = answers.notes?.[id] ?? student.note?.text ?? '';
                    const tidyFix = TIDY[id];
                    const tidyState = tidy[id] ?? { status: 'idle', step: 0 };

                    const followUp = followUpFor(student, progress?.choice);
                    const asked = askedFor(student, followUp);
                    const kept = answers.followUps?.[id];
                    const followUpAnswer = kept?.answer ?? '';

                    return (
                        <StudentQuestions
                            key={id}
                            student={student}
                            index={index}
                            isOpen={isOpen}
                            isComplete={left === 0}
                            recorded={recorded}
                            note={note}
                            tidyState={tidyState}
                            tidyFix={tidyFix}
                            progress={progress}
                            effort={effort}
                            followUp={followUp}
                            asked={asked}
                            read={read[id] ?? 0}
                            held={heldFor(id)}
                            followUpAnswer={followUpAnswer}
                            concern={concern}
                            supervisor={supervisor}
                            showErrors={showErrors}
                            summary={summary}
                            onNoteChange={(text) => update('notes', id, text)}
                            onTidy={() => startTidy(student)}
                            onResolveTidy={(text) => {
                                update('notes', id, text);
                                setTidy((all) => ({ ...all, [id]: { status: 'idle', step: 0 } }));
                            }}
                            onProgressChoose={(choice) => pick('progress', id, { ...progress, choice })}
                            onProgressOther={(other) => update('progress', id, { ...latest.current.progress?.[id], other })}
                            onEffortChoose={(choice) => pick('effort', id, { ...effort, choice })}
                            onEffortOther={(other) => update('effort', id, { ...latest.current.effort?.[id], other })}
                            onFollowUpAnswer={(text) => update('followUps', id, { asked: true, question: followUp.question, answer: text })}
                            onConcernChoose={(choices) => pick('concerns', id, {
                                ...concern,
                                choices,
                                description: choices.length && !choices.includes('No') ? concern.description : '',
                            })}
                            onConcernDescribe={(description) => update('concerns', id, { ...latest.current.concerns?.[id], choices: concern.choices, description })}
                            inAccordion
                        />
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

/**
 * A submitted reflection's Students step, read-only: every student's section
 * open, what the session recorded with the session note and its time, then
 * Goal progress, Effort and the supervisor question, each answer as text (an
 * Other answer reads "Other", as the boards draw it). Nothing here takes an
 * answer; Edit reflection in the footer makes the step editable with the same
 * answers.
 */
export const StudentsView = ({ session, answers, flowAnswers }) => {
    const students = reflectedStudents(flowAnswers, session);
    const [open, setOpen] = useState(() => students.map((student) => student.id));
    const attendance = flowAnswers['session-information']?.attendance ?? {};

    return (
        <Accordion alwaysOpen activeKey={open} onSelect={setOpen}>
            {students.map((student, index) => {
                const id = student.id;
                const recorded = attendance[id] ?? student;
                const note = answers.notes?.[id] ?? student.note?.text ?? '';
                const noteAsRecorded = Boolean(student.note) && note === student.note.text;
                const goals = GOALS[id];
                const progress = answers.progress?.[id]?.choice;
                const effort = answers.effort?.[id]?.choice;
                const summary = open.includes(id) && goals
                    ? goalsSummary(goals)
                    : [progress, effort, recorded.engagement].filter(Boolean).join(' · ');
                return (
                    <StudentQuestions
                        key={id}
                        student={student}
                        index={index}
                        isOpen={open.includes(id)}
                        isComplete={questionsLeft(answers, id) === 0}
                        recorded={recorded}
                        note={note}
                        noteAsRecorded={noteAsRecorded}
                        progress={progress}
                        effort={effort}
                        concern={answers.concerns?.[id]}
                        summary={summary}
                        readOnly
                        inAccordion
                    />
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

/** Who sees what, beside the title: a tooltip only, never a help line. */
const VisibilityTip = () => (
    <IconButton icon="circle-info" label="Who sees this" tooltip={VISIBILITY_TIP} appearance="subtle" spacing="compact" />
);

const StudentsStep = {
    id: 'students',
    /** The patterns this step adds to the flow's own, declared for its agent view. */
    patterns: ['AI suggests, you decide', 'Read-only'],
    label: 'Students',
    title: 'How did each student do?',
    titleAside: <VisibilityTip />,
    help: '',
    Screen: StudentsScreen,
    View: StudentsView,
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
