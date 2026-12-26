import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { Button, Icon, Section } from '@/components';

import { JOIN_AND_RECORD_STEPS } from '../fixtures.js';
import { DescribedButton, DescribedText } from '@/flows/shared/describedControls.jsx';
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
        // The icon stays beside the line; only Learn more wraps under it.
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }} data-tip-row>
            <Icon name="lightbulb" color="warning" />
            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 'var(--inline-sm)', minWidth: 0 }}>
                {tip.source
                    ? <DescribedText id={sourceId} tip={tip.source} {...lineProps}>{tip.text}</DescribedText>
                    : <span {...lineProps}>{tip.text}</span>}
                {tip.learnMore && (tip.learnMore.holds
                    ? <DescribedButton id={holdsId} tip={tip.learnMore.holds} {...learn} />
                    : <Button {...learn} />)}
            </div>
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
 * record with Join Zoom in its title row, the four steps in Zoom before the students arrive. The third step
 * also checks itself when the lead tutor finishes assignments. What is checked
 * belongs to the session, so the view keeps it; this draws it and reports
 * each change.
 */
const GetReady = ({ tip = null, checked = {}, onCheck, onLearnMore, onJoinZoom, joinOpensAt = null, title = 'Join and record', steps = JOIN_AND_RECORD_STEPS }) => {
    const ids = useId();
    return (
        <div style={stack('--stack-xl')}>
            {tip ? <TipRow tip={tip} onLearnMore={onLearnMore} /> : null}
            <Section
                title={title}
                named
                actions={onJoinZoom ? <Button text="Join Zoom" spacing="default" onClick={onJoinZoom} /> : undefined}
            >
                <div style={stack('--stack-sm')}>
                    {joinOpensAt ? (
                        <p className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{`Join Zoom opens at ${joinOpensAt}`}</p>
                    ) : null}
                    {steps.map((step) => (
                        <ChecklistRow
                            key={step.id}
                            id={`${ids}-${step.id}`}
                            text={step.text}
                            sub={step.sub}
                            checked={Boolean(checked[step.id])}
                            onChange={(next) => onCheck?.(step.id, next)}
                        />
                    ))}
                </div>
            </Section>
        </div>
    );
};

GetReady.propTypes = {
    /** The tip from the tutor's last feedback (`GET_READY_TIPS`); none for a session it isn't about. */
    tip: tipShape,
    /** The steps checked, by step id. */
    checked: PropTypes.objectOf(PropTypes.bool),
    /** Called with a step's id and its new checked value. */
    onCheck: PropTypes.func,
    /** Learn more: called with the tip. */
    onLearnMore: PropTypes.func,
    /** Join Zoom, in Join and record's title row; left out while the room can't be joined. */
    onJoinZoom: PropTypes.func,
    /** "3:20 PM": says when Join Zoom opens, while that is still ahead today. */
    joinOpensAt: PropTypes.string,
    /** The checklist's heading: Join and record, or Set up Zoom for the lead tutor. */
    title: PropTypes.string,
    /** The checklist's steps, in order (`JOIN_AND_RECORD_STEPS`, or `LEAD_SETUP_STEPS`). */
    steps: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired, text: PropTypes.string.isRequired, sub: PropTypes.string })),
};

export default GetReady;
