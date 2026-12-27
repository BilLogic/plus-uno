import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CheckboxGroup,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    RadioGroup,
    SectionMessage,
    TextArea,
    TextField,
} from '@/components';

import { countOf } from './assignments.js';
import { REQUEST_CHANNEL, REQUEST_REASONS, requestMessage } from './requestTutors.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Common actions', 'Errors'];

const REASON_OPTIONS = REQUEST_REASONS.map((reason) => (
    reason === 'Other' ? { value: reason, label: reason, description: 'Say what it is in the message below.' } : { value: reason, label: reason }
));

/** A failed send comes back as `hasFailed`, and its message says so. */
const toldAboveTheButton = () => null;

/** The control each answer's error sends focus to. */
const FIELD_OF = {
    closes: '[role="radio"]:not([aria-disabled="true"]), input[type="radio"]:not(:disabled)',
    reasons: '[role="checkbox"], input[type="checkbox"]',
    message: 'textarea',
};

/** A new request as the form opens it: as many tutors as are absent, open until the latest time. */
const freshDraft = ({ absent, times, sent }) => ({
    count: sent ? sent.count : Math.max(1, absent),
    closes: sent && times.some((t) => t.value === sent.closes && !t.disabled) ? sent.closes : [...times].reverse().find((t) => !t.disabled)?.value,
    reasons: sent?.reasons ?? (absent ? [REQUEST_REASONS[0]] : []),
    /** The message once the lead changed it, and what it said before that. */
    edited: null,
    editedFrom: null,
});

/**
 * Request tutors: how many, until when, why, and the Slack message that says
 * so, written from the answers until the lead edits it. Send to Slack posts it
 * and opens the spots under Fill-ins; when Slack doesn't take it, nothing is
 * requested and everything typed stays. A request already out can ask for
 * more, never fewer.
 */
const RequestTutorsPanelLeadTutor = ({ session, times, max, here, absent = 0, sent = null, draft: kept, onDraftChange, hasFailed = false, onSend, onClose }) => {
    const [draft, setDraft] = useState(() => kept ?? freshDraft({ absent, times, sent }));
    const [missed, setMissed] = useState(false);
    const form = useRef(null);
    const change = (next) => {
        const now = { ...draft, ...next };
        setDraft(now);
        onDraftChange?.(now);
    };
    const written = requestMessage({ session, here, ...draft });
    const message = draft.edited ?? written;
    const isStale = draft.edited !== null && draft.editedFrom !== written;
    const errors = {
        closes: times.some((t) => t.value === draft.closes && !t.disabled) ? undefined : 'That time has passed. Choose a later one.',
        reasons: draft.reasons.length ? undefined : 'Choose at least one reason.',
        message: message.trim() ? undefined : 'Write a message, or use the standard one.',
    };

    const send = () => {
        const first = ['closes', 'reasons', 'message'].find((name) => errors[name]);
        if (first) {
            setMissed(true);
            form.current?.querySelector(FIELD_OF[first])?.focus();
            return undefined;
        }
        // A failure comes back as `hasFailed`: it is kept with the session, so closing the Panel doesn't lose it.
        return onSend?.({ count: draft.count, closes: draft.closes, reasons: draft.reasons, message })?.catch(toldAboveTheButton);
    };

    return (
        <HeadingContextProvider value={2}>
            <PanelContainer data-request-tutors="">
                <PanelHeader title="Request tutors" actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div ref={form} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                        <TextField
                            label="How many more tutors?"
                            type="number"
                            min={sent?.count ?? 1}
                            max={max}
                            value={draft.count}
                            onValueChange={(count) => { if (count) change({ count }); }}
                            caption={sent
                                ? `${sent.filled} of ${countOf(sent.count, 'spot')} filled. You can ask for more, up to ${max}, but not fewer.`
                                : `${here.tutors} of ${countOf(here.allTutors, 'tutor')} here. You can ask for up to ${max}.`}
                        />
                        <RadioGroup
                            legend="Open until"
                            options={times}
                            value={draft.closes}
                            onValueChange={(closes) => change({ closes })}
                            error={errors.closes}
                        />
                        <CheckboxGroup
                            legend="Why"
                            options={REASON_OPTIONS}
                            value={draft.reasons}
                            onValueChange={(reasons) => change({ reasons })}
                            error={missed ? errors.reasons : undefined}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'start', gap: 'var(--stack-md)' }}>
                            <TextArea
                                label="Slack message"
                                rows={5}
                                value={message}
                                onValueChange={(edited) => change({ edited, editedFrom: written })}
                                caption={`Posts to ${REQUEST_CHANNEL}.`}
                                invalid={missed && Boolean(errors.message)}
                                errorMessage={errors.message}
                                style={{ inlineSize: '100%' }}
                            />
                            {isStale ? (
                                <SectionMessage
                                    appearance="warning"
                                    title="Your message may be out of date"
                                    dismissible={false}
                                    actions={[{ text: 'Use the standard message', onClick: () => change({ edited: null, editedFrom: null }) }]}
                                >
                                    You changed an answer after editing it.
                                </SectionMessage>
                            ) : null}
                            {!isStale && message !== written ? (
                                <Button text="Use the standard message" appearance="link" onClick={() => change({ edited: null, editedFrom: null })} />
                            ) : null}
                        </div>
                        {hasFailed ? (
                            <SectionMessage appearance="danger" title="Slack didn’t get your request" dismissible={false}>
                                No spots were opened and your answers are kept. Check your connection, then Try again.
                            </SectionMessage>
                        ) : null}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', inlineSize: '100%' }}>
                        <Button
                            appearance="primary"
                            text={hasFailed ? 'Try again' : 'Send to Slack'}
                            onClick={send}
                            data-agent-confirm={`Asks for ${countOf(draft.count, 'more tutor')} until ${draft.closes}\nPosts to ${REQUEST_CHANNEL} in Slack`}
                        />
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

export const requestShape = PropTypes.shape({
    count: PropTypes.number.isRequired,
    filled: PropTypes.number.isRequired,
    closes: PropTypes.string.isRequired,
    reasons: PropTypes.arrayOf(PropTypes.oneOf(REQUEST_REASONS)),
    message: PropTypes.string,
});

RequestTutorsPanelLeadTutor.propTypes = {
    /** The session the tutors are for: its `school` and `teacher` lead the message. */
    session: PropTypes.shape({ school: PropTypes.string.isRequired, teacher: PropTypes.string.isRequired }).isRequired,
    /** When the request can close (`closingTimes`). */
    times: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.string.isRequired, disabled: PropTypes.bool })).isRequired,
    /** The most tutors one request can ask for: the session's tutor capacity. */
    max: PropTypes.number.isRequired,
    /** Who is here now: `{ tutors, allTutors, students, allStudents }`. */
    here: PropTypes.shape({ tutors: PropTypes.number, allTutors: PropTypes.number, students: PropTypes.number, allStudents: PropTypes.number }).isRequired,
    /** How many tutors are marked Absent: what a new request starts at. */
    absent: PropTypes.number,
    /** The request already out, when the lead opens it again. */
    sent: requestShape,
    /** What was typed before the Panel last closed. */
    draft: PropTypes.object,
    /** Called with the answers on every change, so closing the Panel keeps them. */
    onDraftChange: PropTypes.func,
    /** Whether the last try to send it failed. */
    hasFailed: PropTypes.bool,
    /** Sends it: called with `{ count, closes, reasons, message }`; reject to show the failure. */
    onSend: PropTypes.func,
    /** Closes the Panel. */
    onClose: PropTypes.func,
};

export default RequestTutorsPanelLeadTutor;
