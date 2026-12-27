import React, { useId, useLayoutEffect, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiQuestionBlock,
    CheckboxGroup,
    Fieldset,
    Icon,
    Rating,
    TextArea,
    Tile,
} from '@/components';

import { isPersonBusy } from '@/lib/personBusy.js';

import {
    BETTER_OPTIONS,
    CONCERN_OPTIONS,
    OPTION_TIPS,
    RATING_WORDS,
    SESSION_AI_QUESTION,
    WORKED_OPTIONS,
} from './WrapUpStep.fixtures.js';

export const MISSING_ONE = 'Choose one';
export const MISSING_ANY = 'Select at least one option.';

export const blank = (val) => !val || !val.trim();
// A step above the fields inside, so the questions sit further apart than the choices in a field.
export const questions = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' };
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const asksWorked = (rating) => rating >= 3;
export const asksBetter = (rating) => rating > 0 && rating <= 3;
export const asksAi = (answers) => asksBetter(answers.rating) && answers.better?.includes('Tech friction');

export const followUpAnswered = (a) => {
    const better = asksBetter(a.rating) && a.better?.length > 0 && !(a.better.includes('Other') && blank(a.betterOther));
    const worked = asksWorked(a.rating) && a.worked?.length > 0 && !(a.worked.includes('Other') && blank(a.workedOther));
    return better || worked;
};

export const concernNeedsDescription = (a) => {
    const choices = a.concern?.choices ?? [];
    return choices.length > 0 && !choices.includes('No');
};

export const concernAnswered = (a) => {
    const choices = a.concern?.choices ?? [];
    return choices.length > 0 && !(concernNeedsDescription(a) && blank(a.concern?.description));
};

/** The follow-up under each rating, as its gap names it. */
const followUpQuestion = (rating) => {
    if (rating > 3) return 'What worked?';
    return rating < 3 ? 'What could be better?' : 'What worked, or what could be better?';
};

/**
 * The required questions left, of those on the page: the follow-up only shows once there is a
 * rating. Each is `{ question, label }`; `question` is the `data-question` of its wrapper.
 */
export const sessionGaps = (a) => [
    a.rating ? null : { question: 'rating', label: 'How did it go?' },
    a.rating && !followUpAnswered(a) ? { question: 'follow-up', label: followUpQuestion(a.rating) } : null,
    concernAnswered(a) ? null : {
        question: 'concern',
        label: concernNeedsDescription(a) ? 'What happened?' : 'Anything your supervisor should know about this session?',
    },
].filter(Boolean);

export const sessionLeft = (a) => sessionGaps(a).length;

const withTip = (label) => ({ value: label, label, tooltip: OPTION_TIPS[label] });

export const multiLegend = (title, optional = false) => (
    <>
        {title}
        {optional ? ' (optional)' : null}
        <span className="body-sm" style={{ display: 'block', color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
    </>
);

export const SectionSummary = ({ text, isError }) => (isError ? (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', color: 'var(--ds-text-danger)' }}>
        <Icon name="circle-exclamation" size={12} />
        {text}
    </span>
) : text);

SectionSummary.propTypes = { text: PropTypes.node, isError: PropTypes.bool };

export const SectionHeader = ({ title, isDone = false }) => (
    <span data-testid="whole-session-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
        {title}
        {isDone ? <Icon data-testid="whole-session-check" name="check" color="success" size={12} /> : null}
    </span>
);

SectionHeader.propTypes = { title: PropTypes.string.isRequired, isDone: PropTypes.bool };

/**
 * The Wrap-up step, after Students: a 1 to 5 rating of how the session went
 * decides which follow-up question is asked, then one supervisor question.
 */
const WholeSessionSection = ({
    answers = {},
    onAnswersChange,
    supervisor = 'Sam R.',
    showErrors = false,
    open = true,
    inAccordion = false,
    value = 'wrap-up-session',
    summary: summaryProp,
    onToggle,
    onFinish,
    ...props
}) => {
    const a = {
        rating: answers.rating ?? null,
        worked: answers.worked ?? [],
        workedOther: answers.workedOther ?? '',
        better: answers.better ?? [],
        betterOther: answers.betterOther ?? '',
        aiAnswer: answers.aiAnswer ?? '',
        concern: answers.concern ?? { choices: [], description: '' },
    };

    const ratingFieldsetId = useId();
    const left = sessionLeft(a);

    const change = (patch) => onAnswersChange?.({ ...a, ...patch });

    // A pick that takes no other, a star or No, finishes the section. "Select all that apply" may have more to come, so it stays open.
    const pickLast = (patch, details) => {
        const next = { ...a, ...patch };
        onAnswersChange?.(next);
        if (details?.source === 'agent' && isPersonBusy({ removes: () => true })) return;
        if (sessionLeft(a) > 0 && sessionLeft(next) === 0) setFinished(true);
    };

    // Said once the last pick is drawn. A folding section keeps its last look, so closing with the pick would fold it unticked.
    const [finished, setFinished] = useState(false);
    useLayoutEffect(() => {
        if (!finished) return;
        setFinished(false);
        onFinish?.();
    }, [finished, onFinish]);

    const marked = (isMissing) => (showErrors && isMissing ? MISSING_ANY : undefined);

    // No fixed ids here or below: the section can be on a page more than once, and each label must reach its own field.
    const otherField = (value, key) => (
        <TextArea
            label="Other, please specify"
            rows={1}
            value={value}
            onChange={(event) => change({ [key]: event.target.value })}
            invalid={showErrors && blank(value)}
            errorMessage="Add a short note"
        />
    );

    const followUpMissing = showErrors && a.rating > 0 && !followUpAnswered(a);

    const workedQuestion = (
        <div key="worked" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <CheckboxGroup
                data-testid="whole-session-followup"
                legend={multiLegend('What worked?')}
                appearance="soft"
                orientation="inline"
                options={WORKED_OPTIONS.map(withTip)}
                value={a.worked}
                onValueChange={(worked) => change({ worked })}
                error={followUpMissing && a.rating !== 3 && !a.worked.length ? MISSING_ANY : undefined}
            />
            {a.worked.includes('Other') ? otherField(a.workedOther, 'workedOther') : null}
        </div>
    );

    const betterQuestion = (
        <div key="better" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <CheckboxGroup
                data-testid="whole-session-followup"
                legend={multiLegend('What could be better?')}
                appearance="soft"
                orientation="inline"
                options={BETTER_OPTIONS.map(withTip)}
                value={a.better}
                onValueChange={(better) => change({ better })}
                error={followUpMissing && !a.better.length ? MISSING_ANY : undefined}
            />
            {a.better.includes('Other') ? otherField(a.betterOther, 'betterOther') : null}
        </div>
    );

    const followUps = [asksWorked(a.rating) ? workedQuestion : null, asksBetter(a.rating) ? betterQuestion : null].filter(Boolean);

    const pickConcern = (next, details) => {
        const added = next.find((choice) => !a.concern.choices.includes(choice));
        const choices = added === 'No' ? ['No'] : next.filter((choice) => choice !== 'No' || !added);
        const patch = { concern: { ...a.concern, choices } };
        if (choices.includes('No')) pickLast(patch, details);
        else change(patch);
    };

    let sessionSummary = summaryProp;
    if (sessionSummary === undefined) {
        if (showErrors && left && !open) {
            sessionSummary = <SectionSummary isError text={`${left} left`} />;
        } else if (open || !a.rating && !concernAnswered(a)) {
            sessionSummary = plural(a.rating ? 3 : 2, 'question');
        } else if (left) {
            sessionSummary = `${left} left`;
        } else {
            sessionSummary = [`${a.rating} of 5`, ...(asksBetter(a.rating) ? a.better : []), ...(asksWorked(a.rating) ? a.worked : [])].join(' · ');
        }
    }

    const item = (
        <Accordion.Item
            data-testid="whole-session-section"
            value={value}
            elemBefore={<Tile icon="users" size={32} data-testid="whole-session-icon" />}
            header={<SectionHeader title="Whole session" isDone={!left} />}
            summary={sessionSummary}
            {...props}
        >
            <div style={questions}>
                <div data-question="rating">
                <Fieldset id={ratingFieldsetId} legend="How did it go?" error={showErrors && !a.rating ? MISSING_ONE : undefined}>
                    <Rating
                        data-testid="whole-session-rating"
                        aria-labelledby={`${ratingFieldsetId}-legend`}
                        value={a.rating}
                        onValueChange={(rating, details) => pickLast({ rating: rating ?? 0 }, details)}
                        showCommentsLabel={a.rating > 0}
                        commentsLabel={RATING_WORDS[a.rating] ?? ''}
                    />
                </Fieldset>
                </div>
                {followUps.length ? <div data-question="follow-up" style={questions}>{followUps}</div> : null}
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
                <div data-question="concern" data-testid="whole-session-concern" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <CheckboxGroup
                        legend={multiLegend('Anything your supervisor should know about this session?')}
                        appearance="soft"
                        orientation="inline"
                        options={CONCERN_OPTIONS.map(withTip)}
                        value={a.concern.choices}
                        onValueChange={pickConcern}
                        error={marked(!a.concern.choices.length)}
                    />
                    {concernNeedsDescription(a) ? (
                        <TextArea
                            label="What happened?"
                            value={a.concern.description}
                            onChange={(event) => change({ concern: { ...a.concern, description: event.target.value } })}
                            caption={`Goes to ${supervisor} when you submit.`}
                            invalid={showErrors && blank(a.concern.description)}
                            errorMessage={`Say what happened so ${supervisor} can follow up.`}
                        />
                    ) : null}
                </div>
            </div>
        </Accordion.Item>
    );

    if (inAccordion) return item;

    return (
        <Accordion value={open ? [value] : []} onValueChange={onToggle}>
            {item}
        </Accordion>
    );
};

WholeSessionSection.propTypes = {
    /** The answers so far: the rating, what worked, what could be better, the AI question and the concern. */
    answers: PropTypes.object,
    /** Called with all the answers after a change. */
    onAnswersChange: PropTypes.func,
    /** Who a concern goes to. */
    supervisor: PropTypes.string,
    /** Marks what is still missing. */
    showErrors: PropTypes.bool,
    /** Whether the section is open. */
    open: PropTypes.bool,
    /** Renders only the Accordion item, for a list the page already has. */
    inAccordion: PropTypes.bool,
    /** The item’s value in its Accordion. */
    value: PropTypes.string,
    /** Replaces the line shown beside the title. */
    summary: PropTypes.node,
    /** Called with the open sections when this one opens or closes. */
    onToggle: PropTypes.func,
    /** Called when the last answer is picked. */
    onFinish: PropTypes.func,
};

export default WholeSessionSection;
