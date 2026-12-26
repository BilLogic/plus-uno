import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    RadioGroup,
} from '@/components';

import MissedFacts from './MissedFacts.jsx';

/**
 * A supervisor's read of one missed session, in a Panel. While it waits,
 * `onDecide` adds the question and Save; once decided, it shows the outcome.
 */
const MissedPanel = ({ record, decision, onClose, onDecide, onOpenTutor }) => {
    // The answer and its error belong to one record.
    const [form, setForm] = useState({ id: record.id, answer: null, missed: false });
    const { answer, missed } = form.id === record.id ? form : { answer: null, missed: false };
    const first = record.tutor.split(' ')[0];
    const save = () => {
        if (!answer) {
            setForm({ id: record.id, answer: null, missed: true });
            return;
        }
        onDecide(record, answer);
    };
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-missed-panel="">
                <PanelHeader title="Missed session" actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading size="sm" as="h3">{`${record.school} · ${record.teacher}`}</Heading>
                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{`${record.date}, ${record.time} · explained by ${record.tutor}`}</span>
                        </div>
                        <MissedFacts explanation={record.explanation} decision={decision} />
                        {onOpenTutor ? (
                            <div>
                                <Button
                                    appearance="link"
                                    spacing="compact"
                                    text={`Open ${first}'s page`}
                                    style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}
                                    onClick={() => onOpenTutor(record)}
                                />
                            </div>
                        ) : null}
                    </div>
                </PanelBody>
                {!decision && onDecide ? (
                    <PanelFooter>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', inlineSize: '100%' }}>
                            <RadioGroup
                                key={record.id}
                                legend={`Does this count against ${first}?`}
                                appearance="card"
                                orientation="inline"
                                options={[
                                    { value: 'excused', label: 'Excused', description: `Count stays at ${record.unexcusedBefore}` },
                                    { value: 'unexcused', label: 'Unexcused', description: `Count goes to ${record.unexcusedBefore + 1}` },
                                ]}
                                value={answer}
                                onValueChange={(value) => setForm({ id: record.id, answer: value, missed: false })}
                                error={missed ? 'Choose Excused or Unexcused' : undefined}
                            />
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <Button appearance="primary" text="Save" onClick={save} data-agent-confirm={`Records whether ${first}'s missed session counts against them`} />
                            </div>
                        </div>
                    </PanelFooter>
                ) : null}
            </PanelContainer>
        </HeadingContextProvider>
    );
};

MissedPanel.propTypes = {
    /** One of `MISSED_RECORDS`. */
    record: PropTypes.shape({
        id: PropTypes.string.isRequired,
        tutor: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        teacher: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        unexcusedBefore: PropTypes.number,
        explanation: PropTypes.object.isRequired,
    }).isRequired,
    /** `excused` or `unexcused` once decided. */
    decision: PropTypes.oneOf(['excused', 'unexcused']),
    onClose: PropTypes.func.isRequired,
    /** `(record, outcome)`, on Save. */
    onDecide: PropTypes.func,
    onOpenTutor: PropTypes.func,
};

export default MissedPanel;
