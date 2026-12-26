import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Modal, SectionMessage, Select, TextArea, TextField, useBlockedSubmit } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { OverFrame } from '../../shared/FrameOverlay.jsx';
import { dateLabel, toDate } from '../../toolkit/sessions/slotDates.js';
import { subtle } from '../sessions/panelPieces.jsx';
import { DAYS_TO_ANSWER, DAY_OF_REMINDER, LESSONS, SKILLS } from './highlightFixtures.js';
import { clipFaults, formatAt, parseAt } from './reviewModel.js';
import StudentCheck from './StudentCheck.jsx';

const optionsOf = (values) => values.map((value) => ({ value, label: value }));

/** What a clip still needs before it can be added, by field. */
const faultsOf = ({ start, end, title, skill, isChecked }, length) => ({
    ...clipFaults({ start, end, length }),
    ...(title.trim() ? {} : { title: 'Give it a title' }),
    ...(skill ? {} : { skill: 'Choose a skill' }),
    ...(isChecked ? {} : { check: true }),
});

/**
 * Add to highlights: the clip's start and end, a title and the skill it shows.
 * The supervisor checks it for students' faces and names, since nothing else
 * does. Says before it saves that the tutor is asked first and has 7 days. A save
 * that fails keeps the Modal open with everything in it.
 */
const HighlightModal = ({ recording, defaultRange, onAdd, onClose }) => {
    const first = recording.tutor.split(' ')[0];
    const [clip, setClip] = useState({ start: formatAt(defaultRange.from), end: formatAt(defaultRange.to), title: '', skill: null, why: '', lesson: null, isChecked: false });
    const [isAsked, setIsAsked] = useState(false);
    const [status, setStatus] = useState('idle');
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const set = (change) => setClip((was) => ({ ...was, ...change }));

    const faults = faultsOf(clip, recording.length);
    const said = isAsked ? faults : {};
    const from = parseAt(clip.start);
    const to = parseAt(clip.end);

    const add = async (event) => {
        if (isSecondHalf(event) || status === 'saving') return;
        if (Object.keys(faults).length > 0) {
            setIsAsked(true);
            showFirstField();
            return;
        }
        setStatus('saving');
        try {
            await onAdd({ ...clip, title: clip.title.trim(), why: clip.why.trim(), from, to, length: to - from });
        } catch {
            setStatus('failed');
        }
    };

    return (
        <OverFrame>
            <Modal
                open
                inline
                width="6-col"
                title="Add to highlights"
                description={`${recording.tutor}, ${dateLabel(toDate(recording.startsAt))}`}
                onOpenChange={(open) => { if (!open && status !== 'saving') onClose(); }}
                primaryButton={{
                    text: status === 'failed' ? 'Try again' : 'Add to highlights',
                    isLoading: status === 'saving',
                    onClick: add,
                    'data-agent-confirm': `Asks ${first} whether the clip may be shared`,
                }}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
            >
                <div ref={formRef} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                    {status === 'failed' && (
                        <SectionMessage appearance="danger" title="The highlight didn’t save" headingLevel={2} dismissible={false}>
                            Everything here is kept. Check your connection, then try again.
                        </SectionMessage>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--inline-lg)', alignItems: 'start' }}>
                        <TextField label="Start" value={clip.start} onValueChange={(start) => set({ start })} invalid={Boolean(said.start)} errorMessage={said.start} />
                        <TextField
                            label="End"
                            value={clip.end}
                            onValueChange={(end) => set({ end })}
                            invalid={Boolean(said.end)}
                            errorMessage={said.end}
                            caption={from !== null && to > from ? `${formatAt(to - from)} long` : undefined}
                        />
                    </div>
                    <TextField label="Title" value={clip.title} placeholder="What the tutor does well" onValueChange={(title) => set({ title })} invalid={Boolean(said.title)} errorMessage={said.title} />
                    <Select label="Skill" placeholder="Choose one" options={optionsOf(SKILLS)} value={clip.skill ?? undefined} onValueChange={(skill) => set({ skill })} isSearchable={false} clearable={false} invalid={Boolean(said.skill)} errorMessage={said.skill} />
                    <TextArea label="Why it works" labelMarker="optional" rows={2} value={clip.why} onValueChange={(why) => set({ why })} />
                    <Select label="Lesson it fits" labelMarker="optional" placeholder="No lesson" options={optionsOf(LESSONS)} value={clip.lesson ?? undefined} onValueChange={(lesson) => set({ lesson: lesson ?? null })} isSearchable={false} />
                    <StudentCheck isChecked={clip.isChecked} onCheckedChange={(isChecked) => set({ isChecked })} isMissing={said.check} wayOut="If you see or hear one, change the start or end to leave it out." />
                    <p className="body-sm" style={{ ...subtle, margin: 0 }}>
                        {`${first} gets ${DAYS_TO_ANSWER} days to say yes, with or without their name, and a Slack reminder on day ${DAY_OF_REMINDER}. With no answer, it isn’t shared.`}
                    </p>
                </div>
            </Modal>
        </OverFrame>
    );
};

HighlightModal.propTypes = {
    /** The recording the clip comes from. */
    recording: PropTypes.object.isRequired,
    /** Where the clip starts and ends at first, in seconds. */
    defaultRange: PropTypes.shape({ from: PropTypes.number.isRequired, to: PropTypes.number.isRequired }).isRequired,
    /** Called with the clip. A promise that fails keeps the Modal open. */
    onAdd: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

export default HighlightModal;
