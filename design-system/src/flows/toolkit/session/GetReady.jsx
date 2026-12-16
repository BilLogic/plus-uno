import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { Button, Icon } from '@/components';
import { Section } from '@/templates';

import { JOIN_AND_RECORD_STEPS } from '../fixtures.js';
import { DescribedButton, DescribedText } from '../sessions/describedControls.jsx';
import ChecklistRow from './ChecklistRow.jsx';

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/**
 * The tip row: a lightbulb, one line from the tutor's last feedback, and
 * Learn more where a lesson sits behind it. The line's tooltip says where
 * the tip came from; Learn more's says what the lesson and clip are. Both
 * tooltips are also what a screen reader hears after the name. The source
 * sits on the line, not the whole row, so the row's focus stop never holds
 * Learn more's.
 */
const TipRow = ({ tip, onLearnMore }) => {
    const sourceId = useId();
    const holdsId = useId();
    const lineProps = { className: 'body-default', style: { color: 'var(--ds-text)', fontWeight: 'var(--type-weight-medium)' } };
    const learn = {
        text: 'Learn more',
        appearance: 'link',
        'data-drill-row': tip.id,
        onClick: () => onLearnMore?.(tip),
    };
    return (
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--inline-sm)' }}>
            <Icon name="lightbulb" color="warning" />
            {tip.source
                ? <DescribedText id={sourceId} tip={tip.source} {...lineProps}>{tip.text}</DescribedText>
                : <span {...lineProps}>{tip.text}</span>}
            {tip.learnMore && (tip.learnMore.holds
                ? <DescribedButton id={holdsId} tip={tip.learnMore.holds} {...learn} />
                : <Button {...learn} />)}
        </div>
    );
};

const tipShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    source: PropTypes.string,
    learnMore: PropTypes.shape({ lessonId: PropTypes.string, holds: PropTypes.string }),
});

TipRow.propTypes = {
    tip: tipShape.isRequired,
    onLearnMore: PropTypes.func,
};

/**
 * Get ready's content: the tip from the tutor's last feedback, then Join and
 * record, the four steps in Zoom before the students arrive. The third step
 * also checks itself when the lead tutor finishes assignments. What is checked
 * belongs to the session, so the view keeps it; this draws it and reports
 * each change.
 */
const GetReady = ({ tip, checked = {}, onCheck, onLearnMore }) => {
    const ids = useId();
    return (
        <div style={stack('--stack-xl')}>
            <TipRow tip={tip} onLearnMore={onLearnMore} />
            <Section title="Join and record" named>
                <div style={stack('--stack-sm')}>
                    {JOIN_AND_RECORD_STEPS.map((step) => (
                        <ChecklistRow
                            key={step.id}
                            id={`${ids}-${step.id}`}
                            text={step.text}
                            sub={step.sub}
                            isChecked={Boolean(checked[step.id])}
                            onChange={(next) => onCheck?.(step.id, next)}
                        />
                    ))}
                </div>
            </Section>
        </div>
    );
};

GetReady.propTypes = {
    /** The tip from the tutor's last feedback (`GET_READY_TIPS`). */
    tip: tipShape.isRequired,
    /** The steps checked, by step id. */
    checked: PropTypes.objectOf(PropTypes.bool),
    /** Called with a step's id and its new checked value. */
    onCheck: PropTypes.func,
    /** Learn more: called with the tip. */
    onLearnMore: PropTypes.func,
};

export default GetReady;
