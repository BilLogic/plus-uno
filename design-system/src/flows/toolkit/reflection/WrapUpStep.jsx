import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiQuestionBlock,
    Button,
    CheckboxGroup,
    Fieldset,
    Icon,
    RadioGroup,
    Rating,
    StatusTag,
    TextArea,
    Tile,
    Toggle,
    Tooltip,
} from '@/components';
import { Card } from '@/templates';

import SessionInformationStep from './SessionInformationStep.jsx';
import {
    BETTER_OPTIONS,
    CONCERN_OPTIONS,
    IMPROVE_OPTIONS,
    OPTION_TIPS,
    RATING_WORDS,
    SESSION_AI_QUESTION,
    WORKED_OPTIONS,
} from './WrapUpStep.fixtures.js';

/**
 * Step 3, Wrap-up: the whole-session questions, any roster changes the tutor
 * sent, the tutor's own development and, every few weeks, Form feedback; then
 * Submit. The step contract is in `steps.js`.
 *
 * The page body is a separated Accordion, one section open at a time:
 * Whole session (open first), Roster changes you sent (only when the session
 * has `rosterChanges`), then You. Form feedback follows in its own Card when
 * the session has `formFeedbackDue`. Finishing Whole session by a pick opens
 * You. On Submit with gaps, the first section with one opens and each gap is
 * marked in place.
 *
 * Roster changes you sent draws Edit, Withdraw and Undo on its rows; the
 * boards do not draw what they do, so the buttons are inert here.
 *
 * Answers (`wrap-up`): `rating` (0 to 5), `worked` and `better` (option
 * lists) with `workedOther` and `betterOther`, `aiAnswer`, `concern`
 * (`{ choices, description }`, the same shape the Students step keeps per
 * student), `improve` with `improveOther`, `support`, `escalateSupport`, and
 * `formFeedback` (`{ rating, experience, comments }`). The confirmation
 * renders what `escalationsOf` returns, which is student concerns only: the
 * session's supervisor answer adds no sentence to it.
 */

const SECTION_IDS = { session: 'wrap-up-session', roster: 'wrap-up-roster', you: 'wrap-up-you' };
const FORM_FEEDBACK_ID = 'wrap-up-form-feedback';

const EMPTY = {
    rating: 0,
    worked: [],
    workedOther: '',
    better: [],
    betterOther: '',
    aiAnswer: '',
    concern: { choices: [], description: '' },
    improve: [],
    improveOther: '',
    support: '',
    escalateSupport: false,
    formFeedback: { rating: null, experience: '', comments: '' },
};

/** The step's answers with every field present, so a story may start from a few. */
const filled = (answers = {}) => ({
    ...EMPTY,
    ...answers,
    concern: { ...EMPTY.concern, ...answers.concern },
    formFeedback: { ...EMPTY.formFeedback, ...answers.formFeedback },
});

const blank = (text) => !(text ?? '').trim();
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Ratings 1 to 3 ask what could be better; 3 to 5 ask what worked. Either one answers a 3. */
const asksBetter = (rating) => rating > 0 && rating <= 3;
const asksWorked = (rating) => rating >= 3;

const followUpAnswered = (a) => {
    const better = asksBetter(a.rating) && a.better.length > 0 && !(a.better.includes('Other') && blank(a.betterOther));
    const worked = asksWorked(a.rating) && a.worked.length > 0 && !(a.worked.includes('Other') && blank(a.workedOther));
    return better || worked;
};

const concernNeedsDescription = (a) => a.concern.choices.length > 0 && !a.concern.choices.includes('No');
const concernAnswered = (a) => a.concern.choices.length > 0 && !(concernNeedsDescription(a) && blank(a.concern.description));

/** Whole session's unanswered questions: the rating, its follow-up, the supervisor question. */
const sessionLeft = (a) => (a.rating ? 0 : 1) + (followUpAnswered(a) ? 0 : 1) + (concernAnswered(a) ? 0 : 1);
const youDone = (a) => !(a.improve.includes('Other') && blank(a.improveOther));
const formFeedbackLeft = (a, session) => (session.formFeedbackDue && !a.formFeedback.rating ? 1 : 0);

/** The AI follow-up joins the session questions when Tech friction is picked at 3 or lower. */
const asksAi = (a) => asksBetter(a.rating) && a.better.includes('Tech friction');

/** An option whose label carries its definition in a tooltip, as the boards draw them. */
const withTip = (label) => ({
    value: label,
    label: OPTION_TIPS[label] ? <Tooltip text={OPTION_TIPS[label]}><span>{label}</span></Tooltip> : label,
});

/** A multi-select question's legend: the question, then "Select all that apply." */
const multiLegend = (question, optional = false) => (
    <>
        {question}
        {optional ? ' (optional)' : null}
        <span className="body-sm" style={{ display: 'block', color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
    </>
);

/** A single choice left blank (the rating, a radio scale), and a multi-select left empty, as the Parts word them. */
const MISSING_ONE = 'Choose one';
const MISSING_ANY = 'Select at least one option.';

/** The collapsed header's status line, in the error color with an icon after a failed Submit. */
const SectionSummary = ({ text, isError }) => (isError ? (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', color: 'var(--ds-text-danger)' }}>
        <Icon name="circle-exclamation" size={12} />
        {text}
    </span>
) : text);

SectionSummary.propTypes = { text: PropTypes.node, isError: PropTypes.bool };

const SectionHeader = ({ title, isDone }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
        {title}
        {isDone ? <Icon name="check" color="success" size={12} /> : null}
    </span>
);

SectionHeader.propTypes = { title: PropTypes.string.isRequired, isDone: PropTypes.bool };

const questions = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };

const WrapUpScreen = ({ session, answers, onAnswersChange, showErrors }) => {
    const a = filled(answers);
    const supervisor = session.supervisor?.name ?? 'your supervisor';
    const rosterChanges = session.rosterChanges ?? [];
    const [open, setOpen] = useState(SECTION_IDS.session);

    const left = sessionLeft(a);
    const gapSections = [left ? SECTION_IDS.session : null, youDone(a) ? null : SECTION_IDS.you].filter(Boolean);

    // A failed Submit opens the first section with a gap, where its marks are.
    useEffect(() => {
        if (showErrors && gapSections.length) setOpen(gapSections[0]);
        // Only the move from unmarked to marked opens a section; later edits leave it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showErrors]);

    const change = (patch) => onAnswersChange({ ...a, ...patch });
    /** A pick that finishes Whole session opens You, as the boards move on. */
    const pickInSession = (patch) => {
        const next = { ...a, ...patch };
        onAnswersChange(next);
        if (sessionLeft(a) > 0 && sessionLeft(next) === 0) setOpen(SECTION_IDS.you);
    };

    const marked = (isMissing) => (showErrors && isMissing ? MISSING_ANY : undefined);
    const otherField = (id, value, key) => (
        <TextArea
            id={id}
            label="Other, please specify"
            rows={1}
            value={value}
            onChange={(event) => change({ [key]: event.target.value })}
            isInvalid={showErrors && blank(value)}
            errorMessage="Add a short note"
        />
    );
    const options = (list, otherReveal) => list.map((label) => (
        label === 'Other' && otherReveal ? { ...withTip(label), reveal: otherReveal } : withTip(label)
    ));

    // Whole session
    const followUpMissing = showErrors && a.rating > 0 && !followUpAnswered(a);
    const workedQuestion = (
        <CheckboxGroup
            key="worked"
            id="wrap-up-worked"
            legend={multiLegend('What worked?')}
            appearance="soft"
            orientation="inline"
            options={options(WORKED_OPTIONS, otherField('wrap-up-worked-other', a.workedOther, 'workedOther'))}
            value={a.worked}
            onChange={(worked) => pickInSession({ worked })}
            error={followUpMissing && a.rating !== 3 && !a.worked.length ? MISSING_ANY : undefined}
        />
    );
    const betterQuestion = (
        <CheckboxGroup
            key="better"
            id="wrap-up-better"
            legend={multiLegend('What could be better?')}
            appearance="soft"
            orientation="inline"
            options={options(BETTER_OPTIONS, otherField('wrap-up-better-other', a.betterOther, 'betterOther'))}
            value={a.better}
            onChange={(better) => pickInSession({ better })}
            error={followUpMissing && !a.better.length ? MISSING_ANY : undefined}
        />
    );
    const followUps = [asksWorked(a.rating) ? workedQuestion : null, asksBetter(a.rating) ? betterQuestion : null].filter(Boolean);

    const pickConcern = (next) => {
        const added = next.find((choice) => !a.concern.choices.includes(choice));
        const choices = added === 'No' ? ['No'] : next.filter((choice) => choice !== 'No' || !added);
        pickInSession({ concern: { ...a.concern, choices } });
    };

    const sessionSummary = () => {
        const isOpen = open === SECTION_IDS.session;
        if (showErrors && left && !isOpen) return <SectionSummary isError text={`${left} left`} />;
        if (isOpen || left === 3) return plural(3, 'question');
        if (left) return `${left} left`;
        // Only the follow-up the current rating asks counts; picks under the other one are kept but not shown.
        return [`${a.rating} of 5`, ...(asksBetter(a.rating) ? a.better : []), ...(asksWorked(a.rating) ? a.worked : [])].join(' · ');
    };

    const youTouched = a.improve.length > 0 || !blank(a.support);
    const youSummary = () => {
        if (showErrors && !youDone(a) && open !== SECTION_IDS.you) return <SectionSummary isError text="1 left" />;
        if (open === SECTION_IDS.you || !youTouched) return 'Optional';
        return [...a.improve, blank(a.support) ? '' : 'Support request'].filter(Boolean).join(' · ');
    };

    /** A section the gap summary's link focuses opens, so its marks are in view. */
    const sectionProps = (id) => ({
        id,
        tabIndex: -1,
        onFocus: (event) => { if (event.target === event.currentTarget) setOpen(id); },
    });

    const formFeedbackMissing = showErrors && formFeedbackLeft(a, session) > 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <Accordion activeKey={open ? [open] : []} onSelect={(key) => setOpen(key)}>
                <Accordion.Item
                    {...sectionProps(SECTION_IDS.session)}
                    eventKey={SECTION_IDS.session}
                    elemBefore={<Tile icon="users" size={32} />}
                    header={<SectionHeader title="Whole session" isDone={!left} />}
                    summary={sessionSummary()}
                >
                    <div style={questions}>
                        <Fieldset id="wrap-up-rating" legend="How did it go?" error={showErrors && !a.rating ? MISSING_ONE : undefined}>
                            <Rating
                                value={a.rating}
                                onChange={(rating) => pickInSession({ rating })}
                                showCommentsLabel={a.rating > 0}
                                commentsLabel={RATING_WORDS[a.rating] ?? ''}
                            />
                        </Fieldset>
                        {followUps}
                        {asksAi(a) ? (
                            <AiQuestionBlock
                                name="this session"
                                status="ready"
                                sources={SESSION_AI_QUESTION.sources}
                                question={SESSION_AI_QUESTION.question}
                                answer={a.aiAnswer}
                                onAnswerChange={(aiAnswer) => change({ aiAnswer })}
                            />
                        ) : null}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <CheckboxGroup
                                id="wrap-up-concern"
                                legend={multiLegend('Anything your supervisor should know about this session?')}
                                appearance="soft"
                                orientation="inline"
                                options={options(CONCERN_OPTIONS)}
                                value={a.concern.choices}
                                onChange={pickConcern}
                                error={marked(!a.concern.choices.length)}
                            />
                            {concernNeedsDescription(a) ? (
                                <TextArea
                                    id="wrap-up-concern-description"
                                    label="What happened?"
                                    value={a.concern.description}
                                    onChange={(event) => change({ concern: { ...a.concern, description: event.target.value } })}
                                    caption={`Goes to ${supervisor} when you submit.`}
                                    isInvalid={showErrors && blank(a.concern.description)}
                                    errorMessage={`Say what happened so ${supervisor} can follow up.`}
                                />
                            ) : null}
                        </div>
                    </div>
                </Accordion.Item>
                {rosterChanges.length ? (
                    <Accordion.Item
                        {...sectionProps(SECTION_IDS.roster)}
                        eventKey={SECTION_IDS.roster}
                        elemBefore={<Tile icon="user" size={32} />}
                        header="Roster changes you sent"
                        summary={`Optional · ${rosterChanges.length} today`}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                            <p className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                                {`${supervisor} decides on each one. Nothing here changes when you submit or exit.`}
                            </p>
                            <ul aria-label="Roster changes" style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                {rosterChanges.map((item) => (
                                    <li key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                        <span style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minInlineSize: 0 }}>
                                            <span className="body-default">{item.student}</span>
                                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{item.change}</span>
                                        </span>
                                        {item.status === 'pending' ? (
                                            <>
                                                <StatusTag appearance="warning">Pending</StatusTag>
                                                <Button appearance="subtle" spacing="compact" text="Edit" />
                                                <Button appearance="subtle" spacing="compact" text="Withdraw" />
                                            </>
                                        ) : (
                                            <>
                                                <StatusTag appearance="success">Saved</StatusTag>
                                                <Button appearance="subtle" spacing="compact" text="Undo" />
                                            </>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </Accordion.Item>
                ) : null}
                <Accordion.Item
                    {...sectionProps(SECTION_IDS.you)}
                    eventKey={SECTION_IDS.you}
                    elemBefore={<Tile icon="user" size={32} />}
                    header={<SectionHeader title="You" isDone={youTouched && youDone(a)} />}
                    summary={youSummary()}
                >
                    <div style={questions}>
                        <CheckboxGroup
                            id="wrap-up-improve"
                            legend={multiLegend('In what ways would you like to improve as a tutor?', true)}
                            appearance="soft"
                            orientation="inline"
                            options={options(IMPROVE_OPTIONS, otherField('wrap-up-improve-other', a.improveOther, 'improveOther'))}
                            value={a.improve}
                            onChange={(improve) => change({ improve })}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <TextArea
                                id="wrap-up-support"
                                label="Is there anything we can do to best support your development?"
                                labelMarker="optional"
                                rows={2}
                                value={a.support}
                                onChange={(event) => change({ support: event.target.value })}
                            />
                            {blank(a.support) ? null : (
                                <Toggle
                                    label="Escalate this request to tutor supervisors for immediate attention."
                                    isChecked={a.escalateSupport}
                                    onChange={(event) => change({ escalateSupport: event.target.checked })}
                                />
                            )}
                        </div>
                    </div>
                </Accordion.Item>
            </Accordion>
            {session.formFeedbackDue ? (
                <div id={FORM_FEEDBACK_ID} tabIndex={-1}>
                    <Card surface="default" title="Form feedback" description="Asked at most every 3 weeks." gap="lg">
                        <div style={questions}>
                            <RadioGroup
                                id="wrap-up-form-feedback-rating"
                                legend="On a scale from 1–5, how intuitive did you find the reflection form?"
                                appearance="soft"
                                orientation="inline"
                                options={['1', '2', '3', '4', '5']}
                                value={a.formFeedback.rating}
                                onChange={(rating) => change({ formFeedback: { ...a.formFeedback, rating } })}
                                error={formFeedbackMissing ? MISSING_ONE : undefined}
                            />
                            <TextArea
                                id="wrap-up-form-feedback-experience"
                                label="How was your reflection experience?"
                                labelMarker="optional"
                                caption="Were there any questions within the form that you found unclear or unnecessary?"
                                value={a.formFeedback.experience}
                                onChange={(event) => change({ formFeedback: { ...a.formFeedback, experience: event.target.value } })}
                            />
                            <TextArea
                                id="wrap-up-form-feedback-comments"
                                label="Any additional comments or concerns?"
                                labelMarker="optional"
                                value={a.formFeedback.comments}
                                onChange={(event) => change({ formFeedback: { ...a.formFeedback, comments: event.target.value } })}
                            />
                        </div>
                    </Card>
                </div>
            ) : null}
        </div>
    );
};

WrapUpScreen.propTypes = {
    session: PropTypes.object.isRequired,
    answers: PropTypes.object,
    onAnswersChange: PropTypes.func.isRequired,
    flowAnswers: PropTypes.object,
    showErrors: PropTypes.bool,
};

const WrapUpStep = {
    id: 'wrap-up',
    /** The patterns this step adds to the flow's own, declared for its agent view. */
    patterns: ['AI suggests, you decide', 'Indicators'],
    label: 'Wrap-up',
    title: 'Wrap-up',
    help: 'How the whole session went.',
    initialAnswers: () => filled(),
    Screen: WrapUpScreen,
    /**
     * This step's gaps, then any Session information still has (an unresolved
     * recording sends Submit back there, as the boards do).
     */
    validate: (answers, { session, flowAnswers } = {}) => {
        const a = filled(answers);
        const gaps = [];
        const left = sessionLeft(a);
        if (left) gaps.push({ id: SECTION_IDS.session, label: `Whole session: ${plural(left, 'question')} left` });
        if (!youDone(a)) gaps.push({ id: SECTION_IDS.you, label: 'You: add a short note for Other' });
        if (session && formFeedbackLeft(a, session)) gaps.push({ id: FORM_FEEDBACK_ID, label: 'Form feedback: 1 question left' });
        const earlier = SessionInformationStep.validate(flowAnswers?.[SessionInformationStep.id] ?? {}, { session, flowAnswers })
            .map((gap) => ({ ...gap, step: gap.step ?? SessionInformationStep.id }));
        return [...gaps, ...earlier];
    },
};

export default WrapUpStep;
