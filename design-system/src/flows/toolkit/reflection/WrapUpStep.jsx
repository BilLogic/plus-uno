import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiQuestionBlock,
    CheckboxGroup,
    Icon,
    TextArea,
    Tile,
    Switch,
} from '@/components';

import FormFeedbackSection, { FORM_FEEDBACK_ID } from './FormFeedbackSection.jsx';
import RosterRecapSection from './RosterRecapSection.jsx';
import SessionInformationStep from './SessionInformationStep.jsx';
import SharedNotesSection from './SharedNotesSection.jsx';
import { sharedNotesOf } from './sharedNotes.js';
import WholeSessionSection, {
    MISSING_ONE,
    SectionSummary,
    asksAi,
    asksBetter,
    asksWorked,
    blank,
    concernNeedsDescription,
    plural,
    questions,
    sessionGaps,
    sessionLeft,
} from './WholeSessionSection.jsx';
import {
    IMPROVE_OPTIONS,
    OPTION_TIPS,
} from './WrapUpStep.fixtures.js';

/** The page's h1, and what its sections are called to an agent and a screen reader. */
const TITLE = 'Wrap-up';

export {
    FORM_FEEDBACK_ID,
    MISSING_ONE,
    asksAi,
    asksBetter,
    asksWorked,
    blank,
    plural,
    questions,
    sessionLeft,
};

/**
 * Step 3, Wrap-up: the whole-session questions, any roster changes the tutor
 * sent, the tutor's own development and, every few weeks, Form feedback; then
 * Submit. The step contract is in `steps.js`.
 *
 * The page body is a separated Accordion, one section open at a time:
 * Whole session (open first), Roster changes you sent (only when the session
 * has `rosterChanges`), then You. Form feedback follows in its own Card when
 * the session has `formFeedbackDue`. Between them, Notes you're sharing shows
 * every student note as Submit will post it (`sharedNotes.js`). Finishing Whole session with a rating or
 * No opens You; a "Select all that apply" pick leaves it open, and so does an
 * agent's while the tutor is typing. On Submit with gaps, the first section with one opens and each gap is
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
 * says a session concern went, as `escalationsOf` returns it.
 */

export const SECTION_IDS = { session: 'wrap-up-session', roster: 'wrap-up-roster', you: 'wrap-up-you' };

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
    notes: {},
    formFeedback: { rating: null, experience: '', comments: '' },
};

/** The step's answers with every field present, so a story may start from a few. */
export const filled = (answers = {}) => ({
    ...EMPTY,
    ...answers,
    concern: { ...EMPTY.concern, ...answers.concern },
    formFeedback: { ...EMPTY.formFeedback, ...answers.formFeedback },
});

export const followUpAnswered = (a) => {
    const better = asksBetter(a.rating) && a.better.length > 0 && !(a.better.includes('Other') && blank(a.betterOther));
    const worked = asksWorked(a.rating) && a.worked.length > 0 && !(a.worked.includes('Other') && blank(a.workedOther));
    return better || worked;
};

export const youDone = (a) => !(a.improve.includes('Other') && blank(a.improveOther));
export const formFeedbackLeft = (a, session) => (session.formFeedbackDue && !a.formFeedback.rating ? 1 : 0);

/** An option whose label carries its definition in a tooltip, as the boards draw them. The tip belongs to the option's own control. */
const withTip = (label) => ({ value: label, label, tooltip: OPTION_TIPS[label] });

/** A multi-select question's legend: the question, then "Select all that apply." */
const multiLegend = (question, optional = false) => (
    <>
        {question}
        {optional ? ' (optional)' : null}
        <span className="body-sm" style={{ display: 'block', color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
    </>
);

export const SectionHeader = ({ title, isDone }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
        {title}
        {isDone ? <Icon name="check" color="success" size={12} /> : null}
    </span>
);

SectionHeader.propTypes = { title: PropTypes.string.isRequired, isDone: PropTypes.bool };

export const WrapUpScreen = ({ session, answers, onAnswersChange, flowAnswers, showErrors, blocked = 0 }) => {
    const a = filled(answers);
    const supervisor = session.supervisor?.name ?? 'your supervisor';
    const rosterChanges = session.rosterChanges ?? [];
    const left = sessionLeft(a);
    const gapSections = [left ? SECTION_IDS.session : null, youDone(a) ? null : SECTION_IDS.you].filter(Boolean);
    const [open, setOpen] = useState((showErrors && gapSections[0]) || SECTION_IDS.session);

    // A failed Submit opens the first section with a gap, where its marks are. Later edits leave it.
    const [seenBlocked, setSeenBlocked] = useState(blocked);
    if (seenBlocked !== blocked) {
        setSeenBlocked(blocked);
        if (gapSections.length) setOpen(gapSections[0]);
    }

    const change = (patch) => onAnswersChange({ ...a, ...patch });
    const sharedNotes = sharedNotesOf({ ...flowAnswers, 'wrap-up': a }, session);
    const chooseNote = (studentId, choice) => {
        const { [studentId]: _old, ...notes } = a.notes;
        change({ notes: choice ? { ...notes, [studentId]: choice } : notes });
    };

    const otherField = (id, value, key) => (
        <TextArea
            id={id}
            label="Other, please specify"
            rows={1}
            value={value}
            onChange={(event) => change({ [key]: event.target.value })}
            invalid={showErrors && blank(value)}
            errorMessage="Add a short note"
        />
    );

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

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <Accordion label={TITLE} value={open ? [open] : []} onValueChange={(key) => setOpen(key)}>
                <WholeSessionSection
                    {...sectionProps(SECTION_IDS.session)}
                    value={SECTION_IDS.session}
                    answers={a}
                    onAnswersChange={change}
                    onFinish={() => setOpen(SECTION_IDS.you)}
                    supervisor={supervisor}
                    showErrors={showErrors}
                    open={open === SECTION_IDS.session}
                    inAccordion
                />
                {rosterChanges.length ? (
                    <RosterRecapSection
                        {...sectionProps(SECTION_IDS.roster)}
                        value={SECTION_IDS.roster}
                        rosterChanges={rosterChanges}
                        supervisor={supervisor}
                        open={open === SECTION_IDS.roster}
                        inAccordion
                    />
                ) : null}
                <Accordion.Item
                    {...sectionProps(SECTION_IDS.you)}
                    value={SECTION_IDS.you}
                    elemBefore={<Tile icon="user" size={32} />}
                    header={<SectionHeader title="You" isDone={youTouched && youDone(a)} />}
                    summary={youSummary()}
                >
                    <div style={questions}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                            <CheckboxGroup
                                id="wrap-up-improve"
                                legend={multiLegend('In what ways would you like to improve as a tutor?', true)}
                                appearance="soft"
                                orientation="inline"
                                options={IMPROVE_OPTIONS.map(withTip)}
                                value={a.improve}
                                onValueChange={(improve) => change({ improve })}
                            />
                            {a.improve.includes('Other') ? <div data-question="you-other">{otherField('wrap-up-improve-other', a.improveOther, 'improveOther')}</div> : null}
                        </div>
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
                                <Switch
                                    label="Escalate this request to tutor supervisors for immediate attention."
                                    checked={a.escalateSupport}
                                    onCheckedChange={(checked) => change({ escalateSupport: checked })}
                                />
                            )}
                        </div>
                    </div>
                </Accordion.Item>
            </Accordion>
            <SharedNotesSection notes={sharedNotes} onChoose={chooseNote} />
            {session.formFeedbackDue ? (
                <FormFeedbackSection
                    id={FORM_FEEDBACK_ID}
                    formFeedback={a.formFeedback}
                    onAnswersChange={change}
                    isMissing={showErrors && formFeedbackLeft(a, session) > 0}
                />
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
    blocked: PropTypes.number,
};

const WrapUpStep = {
    id: 'wrap-up',
    /** The patterns this step adds to the flow's own, declared for its agent view. */
    patterns: ['AI suggests, you decide', 'Indicators'],
    label: 'Wrap-up',
    title: TITLE,
    initialAnswers: () => filled(),
    Screen: WrapUpScreen,
    /** Only what shows: the follow-up the rating asks for, a note under Other, a description under a concern, an escalation of a request that is there. */
    sent: (answers) => {
        const a = filled(answers);
        const worked = asksWorked(a.rating) ? a.worked : [];
        const better = asksBetter(a.rating) ? a.better : [];
        const under = (choices, text) => (choices.includes('Other') ? text : '');
        return {
            ...a,
            worked,
            workedOther: under(worked, a.workedOther),
            better,
            betterOther: under(better, a.betterOther),
            aiAnswer: asksAi(a) ? a.aiAnswer : '',
            concern: concernNeedsDescription(a) ? a.concern : { ...a.concern, description: '' },
            improveOther: under(a.improve, a.improveOther),
            escalateSupport: a.escalateSupport && !blank(a.support),
        };
    },
    /**
     * This step's gaps, then any Session information still has (an unresolved
     * recording sends Submit back there, as the boards do).
     */
    validate: (answers, { session, flowAnswers, submitTried } = {}) => {
        const a = filled(answers);
        const gaps = [];
        // One gap per question, so the summary counts what the page marks. `section` opens first, then `question` takes focus.
        sessionGaps(a).forEach(({ question, label }) => gaps.push({ id: `${SECTION_IDS.session}-${question}`, section: SECTION_IDS.session, question, label }));
        if (!youDone(a)) gaps.push({ id: `${SECTION_IDS.you}-other`, section: SECTION_IDS.you, question: 'you-other', label: 'Add a short note for Other' });
        // Alone, the scale's own mark says it; beside others it is listed, so the count holds.
        if (session && formFeedbackLeft(a, session)) gaps.push({ id: FORM_FEEDBACK_ID, label: 'How intuitive did you find the reflection form?', summary: gaps.length > 0 });
        const earlier = SessionInformationStep.validate(flowAnswers?.[SessionInformationStep.id] ?? {}, { session, flowAnswers, submitTried })
            .map((gap) => ({ ...gap, step: gap.step ?? SessionInformationStep.id }));
        return [...gaps, ...earlier];
    },
};

export default WrapUpStep;
