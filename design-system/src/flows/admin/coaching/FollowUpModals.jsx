import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { CheckboxGroup, Modal, RadioGroup, Select, TextArea, useBlockedSubmit } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { OverFrame } from '../../shared/FrameOverlay.jsx';
import { addDays, dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { column, subtle } from '../sessions/panelPieces.jsx';
import DueField from './DueField.jsx';
import { FOLLOW_UP_LESSONS, NOTES_A_WEEK } from './feedbackFixtures.js';
import { DIGEST, REVIEW, SLACK } from './useFollowUps.jsx';

const firstNameOf = (name) => name.split(' ')[0];
const STACK = column('var(--modal-stack-md)');

/** The Friday the next digest goes out: today's, until it has gone. */
export const nextFriday = (now) => {
    const today = now.slice(0, 10);
    const ahead = (5 - dateOf(today).getDay() + 7) % 7;
    return addDays(today, ahead === 0 && now.slice(11, 13) >= '16' ? 7 : ahead);
};

/** Assign a lesson: which one, to whom, by when, and a note with it. */
export const AssignLessonModal = ({ followUp, now, onSend, onClose }) => {
    const first = firstNameOf(followUp.tutor);
    const today = now.slice(0, 10);
    const [lesson, setLesson] = useState(followUp.lesson);
    const [tutors, setTutors] = useState([]);
    const [due, setDue] = useState(addDays(today, 11));
    const [note, setNote] = useState(followUp.note ?? '');
    const [isAsked, setIsAsked] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const isPast = !due || due < today;
    const send = (event) => {
        if (isSecondHalf(event)) return;
        if (isPast) {
            setIsAsked(true);
            showFirstField();
            return;
        }
        onSend({ type: 'lesson', followUp, lesson, tutors, due, note: note.trim() });
    };
    return (
        <OverFrame>
            <Modal
                open
                inline
                width="6-col"
                title={`Assign a lesson to ${followUp.tutor}`}
                description={followUp.reason}
                onOpenChange={(open) => { if (!open) onClose(); }}
                primaryButton={{ text: tutors.length > 0 ? `Assign to ${tutors.length + 1} tutors` : 'Assign lesson', onClick: send, 'data-agent-confirm': `Assigns the lesson to ${[first, ...tutors].join(', ')}` }}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
            >
                <div ref={formRef} style={STACK}>
                    <Select label="Lesson" options={FOLLOW_UP_LESSONS} value={lesson} onValueChange={setLesson} isSearchable={false} clearable={false} />
                    {followUp.others?.length > 0 && (
                        <CheckboxGroup legend="Also assign to" labelMarker="optional" options={followUp.others.map((name) => ({ value: name, label: name }))} value={tutors} onValueChange={setTutors} />
                    )}
                    <DueField value={due} today={today} isInvalid={isAsked && isPast} onValueChange={setDue} />
                    <TextArea label={`Note to ${first}`} labelMarker="optional" rows={2} value={note} onValueChange={setNote} />
                </div>
            </Modal>
        </OverFrame>
    );
};

AssignLessonModal.propTypes = {
    followUp: PropTypes.object.isRequired,
    now: PropTypes.string.isRequired,
    onSend: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

/** Send a note: its words, and how they reach the tutor. At the week's limit, only the next coach review is left. */
export const SendNoteModal = ({ followUp, now, onSend, onClose }) => {
    const first = firstNameOf(followUp.tutor);
    const isFull = followUp.notesThisWeek >= NOTES_A_WEEK;
    const [text, setText] = useState(followUp.note ?? '');
    const [channel, setChannel] = useState(isFull ? REVIEW : DIGEST);
    const [isAsked, setIsAsked] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const friday = dateLabel(dateOf(nextFriday(now)));
    const isBlank = text.trim() === '';
    const send = (event) => {
        if (isSecondHalf(event)) return;
        if (isBlank) {
            setIsAsked(true);
            showFirstField();
            return;
        }
        onSend({ type: 'note', followUp, text: text.trim(), channel });
    };
    return (
        <OverFrame>
            <Modal
                open
                inline
                width="6-col"
                title={`Send a note to ${followUp.tutor}`}
                description={followUp.reason && `Suggested by AI: ${followUp.reason}`}
                onOpenChange={(open) => { if (!open) onClose(); }}
                primaryButton={{
                    text: { [SLACK]: 'Send on Slack', [DIGEST]: 'Add to Friday digest', [REVIEW]: 'Add to coach review' }[channel],
                    onClick: send,
                    'data-agent-confirm': `Sends ${first} this note`,
                }}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
            >
                <div ref={formRef} style={STACK}>
                    <TextArea label={`Note to ${first}`} rows={4} value={text} onValueChange={setText} invalid={isAsked && isBlank} errorMessage={isAsked && isBlank ? 'Write the note' : undefined} />
                    <RadioGroup
                        legend="Send it"
                        options={[
                            { value: SLACK, label: 'Now, on Slack', disabled: isFull },
                            { value: DIGEST, label: 'In the Friday digest, by email', description: `Goes out ${friday}, with any other notes for ${first}.`, disabled: isFull },
                            { value: REVIEW, label: 'In the next coach review', description: `You check it with ${first}’s other items first.` },
                        ]}
                        value={channel}
                        onValueChange={setChannel}
                    />
                    <span className="body-sm" style={subtle}>
                        {isFull ? `${first} already got ${NOTES_A_WEEK} notes this week, the most one tutor gets.` : `${first} got ${followUp.notesThisWeek} of up to ${NOTES_A_WEEK} notes this week.`}
                    </span>
                </div>
            </Modal>
        </OverFrame>
    );
};

SendNoteModal.propTypes = AssignLessonModal.propTypes;

/** Remind: asks first, and says how it reaches the tutor. */
export const RemindModal = ({ followUp, onSend, onClose }) => {
    const first = firstNameOf(followUp.tutor);
    return (
        <OverFrame>
            <Modal
                open
                inline
                width="4-col"
                title={`Remind ${followUp.tutor}?`}
                onOpenChange={(open) => { if (!open) onClose(); }}
                primaryButton={{ text: 'Send on Slack', onClick: (event) => { if (!isSecondHalf(event)) onSend({ type: 'remind', followUp }); }, 'data-agent-confirm': `Sends ${first} a reminder on Slack` }}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
            >
                <p className="body-default" style={{ margin: 0 }}>{`${first} gets a short Slack message with a link to ${followUp.kind === 'lesson' ? 'the lesson' : 'your note'}.`}</p>
            </Modal>
        </OverFrame>
    );
};

RemindModal.propTypes = { followUp: PropTypes.object.isRequired, onSend: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired };
