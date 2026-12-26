import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    Facts,
    Heading,
    HeadingContextProvider,
    Illustration,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    ProgressBar,
    RadioGroup,
    TextArea,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { column, row, subtle } from '../../admin/sessions/panelPieces.jsx';
import { momentOf, shortDay } from './accuracyModel.js';

const RATINGS = [
    { value: 'good', label: 'Good', description: 'Right, and it says why' },
    { value: 'acceptable', label: 'Acceptable', description: 'Right, but the reason is unclear' },
    { value: 'poor', label: 'Poor', description: 'Wrong, or misleading' },
];

/**
 * A random sample of last week's decided flags, rated one at a time. The flag
 * and what the supervisor decided come first, then the rating. Skipped ones
 * come back at the end, and the last rating leaves a summary.
 */
const SpotCheckPanel = ({ spotCheck, onOpenMoment, onClose }) => {
    const { sample, queue, ratingOf, draftOf, setDraft, skip, rate } = spotCheck;
    const flag = queue[0];
    const total = sample.length;
    const done = total - queue.length;
    const [missedFor, setMissedFor] = useState(null);
    const bodyRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(bodyRef);
    const draft = flag ? draftOf(flag) : null;

    // The next flag takes the place of the last: its start is brought back into view and focused, so it is read from the top.
    const headingRef = useRef(null);
    const shownId = useRef(flag?.id);
    useEffect(() => {
        if (shownId.current === flag?.id) return;
        shownId.current = flag?.id;
        headingRef.current?.focus();
    }, [flag?.id]);

    const save = (event) => {
        if (isSecondHalf(event)) return;
        if (!draft.rating) {
            setMissedFor(flag.id);
            showFirstField();
            return;
        }
        rate(flag, { rating: draft.rating, note: draft.note.trim() });
    };
    const count = (rating) => sample.filter((f) => ratingOf(f)?.rating === rating).length;

    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-spot-check-panel="">
                <PanelHeader title="Spot-check" actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={bodyRef} style={column('var(--stack-xl)')}>
                        <div style={column('var(--stack-md)')}>
                            <span className="body-sm" style={subtle}>Random flags supervisors decided last week</span>
                            <ProgressBar value={done} max={total} ariaLabel="Flags rated" getValueLabel={() => `${done} of ${total}`} appearance={flag ? 'default' : 'success'} />
                            <span className="body-sm" role="status">{`${done} of ${total} rated`}</span>
                        </div>
                        {flag ? (
                            <>
                                <div style={column('var(--stack-md)')}>
                                    <div ref={headingRef} tabIndex={-1}>
                                        <Heading size="xs" as="h3">{flag.area}</Heading>
                                    </div>
                                    <p className="body-default" style={{ margin: 0 }}>{`The AI said: “${flag.said}”`}</p>
                                    <Facts
                                        items={[
                                            { label: 'Decision', value: `${flag.decision}, by ${flag.decidedBy} on ${shortDay(flag.decidedAt)}` },
                                            { label: 'Tutor', value: flag.tutor },
                                            { label: 'Session', value: momentOf(flag.sessionAt) },
                                            {
                                                label: 'Moment',
                                                value: onOpenMoment ? (
                                                    <Button
                                                        appearance="link"
                                                        spacing="compact"
                                                        text={flag.moment}
                                                        aria-label={`Open the recording at ${flag.moment}`}
                                                        onClick={() => onOpenMoment(flag)}
                                                        style={{ marginInline: 'calc(-1 * var(--inline-md))', marginBlock: 'calc(-1 * var(--stack-sm))' }}
                                                    />
                                                ) : flag.moment,
                                            },
                                        ]}
                                    />
                                </div>
                                <RadioGroup
                                    key={flag.id}
                                    legend="How good was the AI’s flag?"
                                    options={RATINGS}
                                    value={draft.rating}
                                    onValueChange={(rating) => setDraft(flag, { rating })}
                                    error={missedFor === flag.id && !draft.rating ? 'Choose a rating, or skip this flag' : undefined}
                                />
                                <TextArea label="Note" labelMarker="optional" value={draft.note} onValueChange={(note) => setDraft(flag, { note })} />
                            </>
                        ) : (
                            <div ref={headingRef} tabIndex={-1}>
                                <EmptyState
                                    spacing="compact"
                                    image={<Illustration scene="all-caught-up" size={160} />}
                                    header={`All ${total} rated`}
                                    description={`${count('good')} good, ${count('acceptable')} acceptable, ${count('poor')} poor.`}
                                    primaryAction={<Button appearance="primary" text="Done" onClick={onClose} />}
                                />
                            </div>
                        )}
                    </div>
                </PanelBody>
                {flag && (
                    <PanelFooter>
                        <div style={{ ...row, justifyContent: 'flex-end', inlineSize: '100%' }}>
                            {queue.length > 1 && <Button appearance="default" text="Skip" onClick={(event) => { if (!isSecondHalf(event)) skip(flag); }} />}
                            <Button appearance="primary" text={queue.length > 1 ? 'Save and next' : 'Save'} onClick={save} data-agent-confirm="Saves your rating of the AI’s flag" />
                        </div>
                    </PanelFooter>
                )}
            </PanelContainer>
        </HeadingContextProvider>
    );
};

SpotCheckPanel.propTypes = {
    /** `useResearch`'s spot-check: the sample, what is left to rate, and the ratings so far. */
    spotCheck: PropTypes.object.isRequired,
    /** Opens the recording at the flag's moment. */
    onOpenMoment: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default SpotCheckPanel;
