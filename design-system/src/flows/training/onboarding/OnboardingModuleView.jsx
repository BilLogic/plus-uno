import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CheckboxGroup,
    EmptyState,
    Heading,
    Icon,
    Illustration,
    Image,
    PageHeader,
    RadioGroup,
    SectionMessage,
    Sidebar,
    Skeleton,
    TextArea,
    VisuallyHidden,
    StepStage,
    useBlockedSubmit,
} from '@/components';

import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import { useLiveRef } from '../../shared/useLiveRef.js';
import ModuleBlocks from './ModuleBlocks.jsx';
import { COVER_STEP_ID, MODULE_DONE_STEP_ID, countWord, isRight, leftAfter, ordinal, rows, stepsOf } from './moduleSteps.js';
import { useAnnounceLoaded } from '@/lib/useAnnounceLoaded';

/** The patterns this view follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Loading', 'Notifications', 'Common actions', 'Navigation', 'Disabled'];

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap });
const meta = { color: 'var(--ds-text-subtle)' };
const iconWrap = { display: 'inline-flex', alignItems: 'center', blockSize: '1lh' };
const resultRow = {
    display: 'flex',
    gap: 'var(--inline-md)',
    paddingBlock: 'var(--stack-md)',
    borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
};

/** The cover step: the module's 16:9 cover (none when it has none yet), its counts, and what it covers. */
const CoverStep = ({ module }) => {
    const counts = [
        `Module ${module.number} of ${module.total}`,
        module.time,
        `${module.sections.length} reading sections`,
        `${module.questions} questions`,
    ].join(' · ');
    return (
        <div style={column('var(--stack-2xl)')}>
            {module.cover ? (
                <div
                    data-testid="module-cover"
                    style={{ aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 'var(--radius-md)' }}
                >
                    <Image src={module.cover} alt="" style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }} />
                </div>
            ) : null}
            <div style={column('var(--stack-sm)')}>
                <div className="body-sm" style={meta}>{counts}</div>
                <Heading as="h2" size="lg">Before you start</Heading>
            </div>
            <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>{module.overview}</p>
            <div style={column('var(--stack-md)')}>
                <Heading as="h3" size="md">In this module</Heading>
                <ul className="body-md" style={{ ...column('var(--stack-sm)'), margin: 0, paddingInlineStart: 'var(--inline-xl)', color: 'var(--ds-text)' }}>
                    {module.covers.map((line) => <li key={line}>{line}</li>)}
                </ul>
            </div>
        </div>
    );
};

CoverStep.propTypes = { module: PropTypes.object.isRequired };

/** A reading section: "Section 1 of 4", its heading, then its blocks. */
const ReadingStep = ({ module, section, profile }) => (
    <div style={column('var(--stack-2xl)')}>
        <div style={column('var(--stack-sm)')}>
            <div className="body-sm" style={meta}>
                {`Section ${module.sections.indexOf(section) + 1} of ${module.sections.length}`}
            </div>
            <Heading as="h2" size="lg">{section.title}</Heading>
        </div>
        <ModuleBlocks section={section} profile={profile} />
    </div>
);

ReadingStep.propTypes = {
    module: PropTypes.object.isRequired,
    section: PropTypes.object.isRequired,
    profile: PropTypes.object,
};

/** The picks that count as an answer: a single choice from its first pick, a select-all once as many are picked as there are right answers. */
const isAnswered = (question, selected) =>
    question.kind === 'multiple' ? selected.length >= question.correct.length : selected != null;

/** What to say on a question Next can't pass yet with nothing to judge: how the group asks for its answer. */
const missingAnswer = (question, selected) => {
    if (question.kind !== 'multiple') return 'Choose one';
    return selected.length ? 'Select all that apply.' : 'Select at least one option.';
};

/**
 * A quiz question: its stem and options, and at once a line saying right or
 * Not quite and why. A wrong pick can be changed. Select-all waits until as
 * many options are picked as there are right ones before it judges. `isHeld`,
 * once Next was chosen too soon, asks for the answer under the options; after a
 * wrong pick the line already does, and the pick reads it as it takes focus.
 */
const QuizStep = ({ module, question, entry, onPick, readOnly = false, isHeld = false, groupRef, notice }) => {
    const headingId = useId();
    const lineId = useId();
    const isMultiple = question.kind === 'multiple';
    const selected = entry?.selected ?? (isMultiple ? [] : null);
    const judged = isAnswered(question, selected);
    const right = judged && isRight(question, selected);
    const isWrongHeld = isHeld && judged && !right;
    const Group = isMultiple ? CheckboxGroup : RadioGroup;
    return (
        <div style={column('var(--stack-2xl)')}>
            <div style={column('var(--stack-sm)')}>
                <div className="body-sm" style={meta}>
                    {`Quiz · question ${module.quiz.indexOf(question) + 1} of ${module.quiz.length}`}
                </div>
                <Heading as="h2" size="lg">Check what you learned</Heading>
            </div>
            {notice}
            <div style={column('var(--stack-md)')}>
                <Heading id={headingId} as="h3" size="sm">{question.question}</Heading>
                {isMultiple ? <div className="body-sm" style={meta}>Select all that apply</div> : null}
                <div ref={groupRef}>
                    <Group
                        aria-labelledby={headingId}
                        aria-describedby={isWrongHeld ? lineId : undefined}
                        appearance="soft"
                        readOnly={readOnly}
                        options={question.options}
                        value={selected}
                        onValueChange={(value) => onPick(question, value)}
                        error={isHeld && !judged ? missingAnswer(question, selected) : undefined}
                    />
                </div>
                <p
                    role="status"
                    aria-label="Your answer"
                    className="body-md"
                    style={{
                        margin: 0,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 'var(--inline-sm)',
                        color: right ? 'var(--ds-text-success)' : 'var(--ds-text-danger)',
                    }}
                >
                    {judged ? (
                        <>
                            <span style={iconWrap}>
                                <Icon name={right ? 'check' : 'xmark'} size={16} color={right ? 'success' : 'danger'} />
                            </span>
                            <span id={lineId} data-group-message={isWrongHeld ? '' : undefined}>{right ? question.right : question.wrong}</span>
                        </>
                    ) : null}
                </p>
            </div>
        </div>
    );
};

QuizStep.propTypes = {
    module: PropTypes.object.isRequired,
    question: PropTypes.object.isRequired,
    entry: PropTypes.object,
    onPick: PropTypes.func.isRequired,
    readOnly: PropTypes.bool,
    isHeld: PropTypes.bool,
    groupRef: PropTypes.func,
    notice: PropTypes.node,
};

/** The quiz summary: each question and whether it was right on the first try, with a note that scores are not graded. */
const QuizDoneStep = ({ module, answers }) => {
    const firstRight = module.quiz.filter((question) => isRight(question, answers[question.id]?.picks?.[0]));
    const total = module.quiz.length;
    const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);
    return (
        <div style={column('var(--stack-2xl)')}>
            <Heading as="h2" size="lg">Quiz done</Heading>
            <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>
                {`You answered all ${countWord(total)}. ${capital(countWord(firstRight.length))} ${firstRight.length === 1 ? 'was' : 'were'} right on the first try.`}
            </p>
            <ul aria-label="Quiz results" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {module.quiz.map((question, index) => {
                    const picks = answers[question.id]?.picks ?? [];
                    const first = isRight(question, picks[0]);
                    const tries = picks.findIndex((pick) => isRight(question, pick)) + 1;
                    return (
                        <li key={question.id} style={resultRow}>
                            <span style={iconWrap}>
                                <Icon name={first ? 'check' : 'rotate'} size={16} color={first ? 'success' : 'subtle'} />
                            </span>
                            <div style={column('var(--stack-sm)')}>
                                <span className="body-md" style={{ color: 'var(--ds-text)' }}>{`${index + 1}. ${question.summaryQuestion}`}</span>
                                <span className="body-sm" style={meta}>
                                    {first ? 'Right on the first try.' : `Right on the ${ordinal(Math.max(tries, 2))} try: ${question.reason}`}
                                </span>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <SectionMessage appearance="secondary" dismissible={false}>
                Scores are not graded. The quiz is here to help you check what you learned.
            </SectionMessage>
        </div>
    );
};

QuizDoneStep.propTypes = { module: PropTypes.object.isRequired, answers: PropTypes.object.isRequired };

/** The note on a done module reopened: the answers stay and nothing changes. */
const ReopenedNotice = () => (
    <SectionMessage appearance="secondary" dismissible={false}>
        You finished this module. Your answers are kept, and you can read it any time.
    </SectionMessage>
);

/** Reflect: today's reflection question as a plain written answer; read-only once the module is done. */
const ReflectStep = ({ module, value, onChange, readOnly, notice }) => {
    const headingId = useId();
    return (
        <div style={column('var(--stack-2xl)')}>
            <div style={column('var(--stack-sm)')}>
                <div className="body-sm" style={meta}>Last step</div>
                <Heading as="h2" size="lg">Reflect</Heading>
            </div>
            {notice}
            <div style={column('var(--stack-md)')}>
                <Heading id={headingId} as="h3" size="sm">{module.reflection}</Heading>
                <TextArea
                    label={module.reflection}
                    isLabelHidden
                    rows={6}
                    value={value}
                    readOnly={readOnly}
                    onChange={(event) => onChange(event.target.value)}
                />
                <div className="body-sm" style={meta}>{readOnly ? null : 'Your answer finishes this module. '}Your supervisor can read it.</div>
            </div>
        </div>
    );
};

ReflectStep.propTypes = {
    module: PropTypes.object.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    readOnly: PropTypes.bool,
    notice: PropTypes.node,
};

/** Module done: the module's cover, "Module N of M done", and how many modules and lessons are left before session sign-up and which module is next. */
const ModuleDoneStep = ({ module, lessonsLeft }) => {
    const { left, next } = leftAfter(module);
    const toGo = [[left, 'module'], [lessonsLeft, 'lesson']]
        .filter(([count]) => count > 0)
        .map(([count, noun]) => `${countWord(count)} ${count === 1 ? noun : `${noun}s`}`)
        .join(' and ');
    return (
        <div style={column('var(--stack-2xl)')}>
            {module.cover ? (
                <div
                    data-testid="module-cover"
                    style={{ aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 'var(--radius-lg)' }}
                >
                    <Image src={module.cover} alt="" style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }} />
                </div>
            ) : null}
            <Heading as="h2" size="lg">{`Module ${module.number} of ${module.total} done`}</Heading>
            {toGo ? (
                <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>
                    {`${toGo.charAt(0).toUpperCase()}${toGo.slice(1)} to go before you can sign up for sessions.${next ? ` Next up is ${next.title}.` : ''}`}
                </p>
            ) : null}
        </div>
    );
};

ModuleDoneStep.propTypes = { module: PropTypes.object.isRequired, lessonsLeft: PropTypes.number };

/**
 * The body of the Onboarding module page: the Sidebar in inner mode, the module
 * title over the current step, and the footer group.
 */
export const OnboardingModuleViewBody = ({
    module,
    profile,
    currentStepId,
    doneIds,
    status = 'ready',
    saved = false,
    saveFailed = false,
    onBack,
    onNext,
    onAnswer,
    initialAnswers,
    initialReflection = '',
    completed = false,
    onAnswersChange,
    onReflectionChange,
    onComplete,
    onStartNextModule,
    onSaveAndExit,
    onExitToOnboarding,
    onOpenStep,
    onRetry,
    onSidebarChange,
    hasOwnFrame = false,
    lessonsLeft = 0,
}) => {
    const root = useRef(null);
    const h1Ref = useRef(null);
    const [quizRef, setQuizRef] = useLiveRef();
    const { showField, showFirstField } = useBlockedSubmit(root);
    // The quiz questions Next was chosen on too soon, by id.
    const [heldIds, setHeldIds] = useState([]);
    const isReady = status === 'ready';
    useAnnounceLoaded(status, 'Module loaded');
    const steps = useMemo(() => stepsOf(module), [module]);

    const [internalStepId, setInternalStepId] = useState(currentStepId ?? COVER_STEP_ID);
    const activeId = currentStepId ?? internalStepId;
    const lastStepId = useRef(activeId);
    // Each quiz question: what is picked now, and every pick that was judged, first to last.
    const [answers, setAnswers] = useState(initialAnswers ?? {});
    const [reflection, setReflection] = useState(initialReflection);

    // Focus moves to the page's h1 when the step changes, never on the first render.
    useEffect(() => {
        if (lastStepId.current === activeId) return;
        lastStepId.current = activeId;
        if (h1Ref.current) {
            h1Ref.current.tabIndex = -1;
            h1Ref.current.focus();
        }
    }, [activeId]);

    const index = Math.max(0, steps.findIndex((step) => step.id === activeId));
    const current = steps[index];
    const previous = steps[index - 1];
    const next = steps[index + 1];
    const isDone = current.kind === 'done';
    // How far the tutor has been: going back undoes nothing.
    const [furthest, setFurthest] = useState(index);
    if (index > furthest) setFurthest(index);
    // Every step before the furthest one is done, unless the caller says which are; a done module is done throughout.
    const done = completed || isDone ? steps.map((step) => step.id) : (doneIds ?? steps.slice(0, furthest).map((step) => step.id));

    const go = (stepId) => setInternalStepId(stepId);

    const handlePick = (question, value) => {
        if (completed) return;
        const judged = isAnswered(question, value);
        // Only the first judged pick goes to the team.
        if (judged && !(answers[question.id]?.picks.length)) onAnswer?.(question.id, value);
        const picks = answers[question.id]?.picks ?? [];
        const nextAnswers = { ...answers, [question.id]: { selected: value, picks: judged ? [...picks, value] : picks } };
        setAnswers(nextAnswers);
        onAnswersChange?.(nextAnswers);
    };

    const handleReflection = (text) => {
        setReflection(text);
        onReflectionChange?.(text);
    };

    const finish = () => {
        onComplete?.(reflection);
        go(MODULE_DONE_STEP_ID);
        onNext?.(MODULE_DONE_STEP_ID);
    };

    // The Sidebar has one Quiz row for every quiz step; it opens the first.
    const handleSelect = (stepId) => {
        const step = steps.find((candidate) => (candidate.rowId ?? candidate.id) === stepId);
        if (!step || sidebarInner.rows.find((row) => row.id === stepId)?.disabled) return;
        go(step.id);
        onOpenStep?.(step.id);
    };

    const sidebarInner = useMemo(() => ({
        areaLabel: 'Onboarding',
        label: 'Module sections',
        rows: isReady ? rows(steps, done, activeId) : [],
    // `done` is rebuilt each render; its content is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [isReady, steps, done.join('|'), activeId]);

    useEffect(() => {
        onSidebarChange?.({ inner: sidebarInner });
        return () => onSidebarChange?.(null);
    }, [onSidebarChange, sidebarInner]);

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId={isReady ? (current.rowId ?? activeId) : undefined}
            inner={sidebarInner}
            onBack={onExitToOnboarding}
            onSelect={handleSelect}
        />
    );

    if (status === 'loading') {
        return (
            <FlowShell hasOwnFrame={hasOwnFrame} sidebar={sidebar} header={<Skeleton shape="text" width="60%" height={32} />}>
                <div role="status" aria-busy="true" style={column('var(--stack-md)')}>
                    <VisuallyHidden>Loading module…</VisuallyHidden>
                    <Skeleton shape="rect" width="100%" height={240} radius="element-radius-md" />
                    <Skeleton shape="text" width="30%" height={16} />
                    <Skeleton shape="text" width="50%" height={24} />
                    <div style={column('var(--stack-sm)')}>
                        <Skeleton shape="text" width="100%" height={16} />
                        <Skeleton shape="text" width="90%" height={16} />
                        <Skeleton shape="text" width="60%" height={16} />
                    </div>
                </div>
            </FlowShell>
        );
    }

    if (status === 'error') {
        return (
            <FlowShell
                hasOwnFrame={hasOwnFrame}
                sidebar={sidebar}
                header={<VisuallyHidden><h1>Module</h1></VisuallyHidden>}
            >
                <EmptyState
                    image={<Illustration scene="couldnt-load" size={240} />}
                    header="This module didn't load"
                    description="Check your connection and try again."
                    primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
                />
            </FlowShell>
        );
    }

    const isCover = current.kind === 'cover';
    const section = module.sections.find((candidate) => candidate.id === current.id);
    const isQuestion = current.kind === 'quiz';
    const questionEntry = isQuestion ? answers[current.question.id] : undefined;
    const isJudged = Boolean(questionEntry) && isAnswered(current.question, questionEntry.selected);
    const questionWaits = isQuestion && !(isJudged && isRight(current.question, questionEntry.selected));
    const isReflect = current.kind === 'reflect';
    // The step that finishes the module: Reflect, or the quiz summary when the module asks for no reflection.
    const isLast = next?.kind === 'done';
    // A done module reads freely: no question waits on a right answer.
    const isHeldByQuiz = questionWaits && !completed;
    const handleNext = () => {
        if (!isHeldByQuiz) {
            go(next.id);
            onNext?.(next.id);
            return;
        }
        setHeldIds((ids) => [...new Set([...ids, current.question.id])]);
        // A wrong pick marks no field, so the pick to change is named here.
        if (isJudged) showField(quizRef.current.querySelector('[aria-checked="true"]'));
        else showFirstField();
    };
    const notice = completed ? <ReopenedNotice /> : undefined;
    const { next: nextModule } = leftAfter(module);

    return (
        <FlowShell
            ref={root}
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebar}
            header={(
                <PageHeader
                    disableTitleStyles
                    title={<Heading ref={h1Ref} size="xxl" as="h1">{module.title}</Heading>}
                />
            )}
            actionsLabel="Module steps"
            leadingAction={isDone || completed ? undefined : (
                <SaveAndExit
                    appearance="link"
                    spacing="default"
                    saved={saved && !saveFailed}
                    onExit={onSaveAndExit}
                />
            )}
            // A key for each step's action, so the rest of a double press never lands on the next step's.
            actions={isDone ? [
                <Button
                    key="back-to-onboarding"
                    appearance="default"
                    spacing="default"
                    text="Back to onboarding"
                    onClick={onExitToOnboarding}
                />,
                nextModule ? (
                    <Button
                        key="start-next"
                        appearance="primary"
                        spacing="default"
                        text="Start next module"
                        onClick={() => onStartNextModule?.(nextModule.id)}
                    />
                ) : null,
            ] : [
                previous ? (
                    <Button
                        key={`back-${activeId}`}
                        appearance="default"
                        spacing="default"
                        text="Back"
                        onClick={() => { go(previous.id); onBack?.(previous.id); }}
                    />
                ) : null,
                completed && (!next || isLast) ? (
                    <Button
                        key="back-to-onboarding"
                        appearance="primary"
                        spacing="default"
                        text="Back to onboarding"
                        onClick={onExitToOnboarding}
                    />
                ) : isLast && !completed ? (
                    <Button
                        key="finish"
                        appearance="primary"
                        spacing="default"
                        text="Finish module"
                        disabled={isReflect && !reflection.trim()}
                        onClick={finish}
                        data-agent-confirm={isReflect ? 'Finishes the module\nLets your supervisor read your reflection' : 'Finishes the module'}
                    />
                ) : (
                    <Button
                        key={`next-${activeId}`}
                        appearance="primary"
                        spacing="default"
                        text={isCover ? 'Start module' : 'Next'}
                        disabled={!next || next.kind === 'upcoming'}
                        onClick={handleNext}
                    />
                ),
            ]}
        >
            {/* Focusable so the keyboard can scroll the page when its content has nothing to focus. */}
            <div tabIndex={0} aria-label={current.title} style={{ outlineOffset: 'var(--focus-ring-width)' }}>
                {/* The stage clips what overflows it, so it grows by the focus ring's reach and the content stays where it was. */}
                <StepStage
                    step={index}
                    axis="down"
                    style={{ margin: 'calc(var(--focus-ring-width) * -2)', padding: 'calc(var(--focus-ring-width) * 2)' }}
                >
                    <div style={column('var(--stack-2xl)')}>
                        {saveFailed ? (
                            <SectionMessage appearance="danger" title="Your progress didn’t save." dismissible={false}>
                                Check your connection, then choose Save and exit again.
                            </SectionMessage>
                        ) : null}
                        {isCover ? <CoverStep module={module} /> : null}
                        {current.kind === 'reading' ? <ReadingStep module={module} section={section} profile={profile} /> : null}
                        {isQuestion ? <QuizStep module={module} question={current.question} entry={questionEntry} onPick={handlePick} readOnly={completed} isHeld={heldIds.includes(current.question.id)} groupRef={setQuizRef} notice={notice} /> : null}
                        {current.kind === 'quiz-done' ? <QuizDoneStep module={module} answers={answers} /> : null}
                        {isReflect ? <ReflectStep module={module} value={reflection} onChange={handleReflection} readOnly={completed} notice={notice} /> : null}
                        {isDone ? <ModuleDoneStep module={module} lessonsLeft={lessonsLeft} /> : null}
                    </div>
                </StepStage>
            </div>
        </FlowShell>
    );
};

OnboardingModuleViewBody.propTypes = {
    /** The module: title, number, time, cover, what it covers, reading sections of typed blocks, and the steps after the reading. */
    module: PropTypes.shape({
        id: PropTypes.string,
        number: PropTypes.number.isRequired,
        total: PropTypes.number.isRequired,
        title: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        cover: PropTypes.string,
        overview: PropTypes.string.isRequired,
        covers: PropTypes.arrayOf(PropTypes.string).isRequired,
        questions: PropTypes.number.isRequired,
        sections: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string.isRequired,
            title: PropTypes.string.isRequired,
            blocks: PropTypes.arrayOf(PropTypes.object).isRequired,
        })).isRequired,
        quiz: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string.isRequired,
            kind: PropTypes.oneOf(['single', 'multiple']).isRequired,
            question: PropTypes.string.isRequired,
            options: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.string.isRequired })).isRequired,
            correct: PropTypes.arrayOf(PropTypes.string).isRequired,
            right: PropTypes.string.isRequired,
            wrong: PropTypes.string.isRequired,
            reason: PropTypes.string.isRequired,
            summaryQuestion: PropTypes.string.isRequired,
        })),
        next: PropTypes.shape({ id: PropTypes.string.isRequired, title: PropTypes.string.isRequired }),
        reflection: PropTypes.string,
        upcoming: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, title: PropTypes.string.isRequired })),
    }).isRequired,
    /** The tutor's profile: a block that depends on it shows only the version that fits. */
    profile: PropTypes.object,
    /** The open step's id; omit it and the view keeps its own place, starting on Before you start. */
    currentStepId: PropTypes.string,
    /** The ids of the steps the Sidebar ticks; by default every step before the open one. */
    doneIds: PropTypes.arrayOf(PropTypes.string),
    /** Page status: `ready`, `loading` or `error`. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Whether progress is saved: shows Saved beside Save and exit. */
    saved: PropTypes.bool,
    /** Whether Save and exit failed: shows the message above the step and hides Saved. */
    saveFailed: PropTypes.bool,
    /** Called with the step id it goes back to. */
    onBack: PropTypes.func,
    /** Called with the step id it goes on to. On a quiz question that is not right yet, Next goes to the answer instead. */
    onNext: PropTypes.func,
    /** Called with a quiz question's id and the tutor's first pick (an option value, or a list of them for select-all); never again for that question. */
    onAnswer: PropTypes.func,
    /** Quiz answers to start from, by question id: `{ selected, picks }`, where `picks` are the judged picks in order. */
    initialAnswers: PropTypes.object,
    /** The reflection answer to start from. */
    initialReflection: PropTypes.string,
    /** Whether the module is done: reopened it reads freely and changes nothing, answers kept, with no Save and exit; Module done ticks every row. */
    completed: PropTypes.bool,
    /** Called with every quiz answer (`{ [question id]: { selected, picks } }`) after each pick. */
    onAnswersChange: PropTypes.func,
    /** Called with the reflection text as it is written. */
    onReflectionChange: PropTypes.func,
    /** Called with the written reflection when Finish module is chosen (empty when the module asks for none); the page then shows Module done. */
    onComplete: PropTypes.func,
    /** Called with the next module's id by Start next module on Module done. */
    onStartNextModule: PropTypes.func,
    /** Called by Save and exit. */
    onSaveAndExit: PropTypes.func,
    /** Called by the inner Sidebar's back row to return to Onboarding. */
    onExitToOnboarding: PropTypes.func,
    /** How many lessons are still to do before session sign-up, for Module done. */
    lessonsLeft: PropTypes.number,
    /** Called with the id of the step a chosen Sidebar row opens (the first step of a Quiz row). */
    onOpenStep: PropTypes.func,
    /** Called by Try again in the error state. */
    onRetry: PropTypes.func,
    /** Optional: called with `{ inner }`, the inner Sidebar config, when hosted in an outer Frame (null on leaving). */
    onSidebarChange: PropTypes.func,
    /** When false, skips rendering Frame around the view so the host app Frame can be used. */
    hasOwnFrame: PropTypes.bool,
};

/**
 * The Onboarding module page: Frame with the Sidebar in inner mode listing the
 * module's steps and a back arrow to Onboarding; the page at reading width with
 * the module title over the open step; and the footer group with Save and exit,
 * Back and Next. Reflect asks the reflection question as a written answer and Finish module completes the module, which then shows Module done; a done module reopened is read-only. Before you start shows the cover and what the module covers;
 * a reading section draws its content blocks, keeping only those that fit the
 * tutor's profile.
 */
const OnboardingModuleView = (props) => <OnboardingModuleViewBody {...props} hasOwnFrame />;

const { hasOwnFrame: _hasOwnFrame, onSidebarChange: _onSidebarChange, ...viewPropTypes } = OnboardingModuleViewBody.propTypes;
OnboardingModuleView.propTypes = viewPropTypes;

export default OnboardingModuleView;
