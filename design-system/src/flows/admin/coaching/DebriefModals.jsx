import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Modal, SectionMessage, Select, TextArea, useBlockedSubmit } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { OverFrame } from '../../shared/FrameOverlay.jsx';
import { addDays } from '../../toolkit/sessions/slotDates.js';
import { column, Person, row, subtle } from '../sessions/panelPieces.jsx';
import DueField from './DueField.jsx';

const STACK = column('var(--modal-stack-md)');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Add or change a talking point. */
export const PointModal = ({ point, onSave, onClose }) => {
    const [text, setText] = useState(point?.text ?? '');
    const [isAsked, setIsAsked] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const isBlank = text.trim() === '';
    const save = (event) => {
        if (isSecondHalf(event)) return;
        if (isBlank) {
            setIsAsked(true);
            showFirstField();
        } else onSave(text.trim());
    };
    return (
        <OverFrame>
            <Modal open inline width="6-col" title={point ? 'Edit talking point' : 'Add a talking point'} onOpenChange={(open) => { if (!open) onClose(); }} primaryButton={{ text: point ? 'Save' : 'Add to agenda', onClick: save }} secondaryButton={{ text: 'Cancel', onClick: onClose }}>
                <div ref={formRef}>
                    <TextArea label="What to talk about" rows={3} value={text} onValueChange={setText} invalid={isAsked && isBlank} errorMessage={isAsked && isBlank ? 'Write the talking point' : undefined} />
                </div>
            </Modal>
        </OverFrame>
    );
};

PointModal.propTypes = {
    /** The one to change; a new one when left out. */
    point: PropTypes.object,
    onSave: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

/** Add or change an action: what, which lead, and by when. */
export const ActionModal = ({ action, leads, now, onSave, onClose }) => {
    const today = now.slice(0, 10);
    const [draft, setDraft] = useState({ text: action?.text ?? '', lead: action?.lead ?? null, due: action?.due ?? addDays(today, 5) });
    const [isAsked, setIsAsked] = useState(false);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const set = (change) => setDraft((was) => ({ ...was, ...change }));
    const isBlank = draft.text.trim() === '';
    const isPast = !draft.due || draft.due < today;
    const save = (event) => {
        if (isSecondHalf(event)) return;
        if (isBlank || !draft.lead || isPast) {
            setIsAsked(true);
            showFirstField();
        } else onSave({ ...draft, text: draft.text.trim() });
    };
    return (
        <OverFrame>
            <Modal open inline width="6-col" title={action ? 'Edit action' : 'Add an action'} onOpenChange={(open) => { if (!open) onClose(); }} primaryButton={{ text: action ? 'Save' : 'Add action', onClick: save }} secondaryButton={{ text: 'Cancel', onClick: onClose }}>
                <div ref={formRef} style={STACK}>
                    <TextArea label="What to do" rows={2} value={draft.text} onValueChange={(text) => set({ text })} invalid={isAsked && isBlank} errorMessage={isAsked && isBlank ? 'Write what to do' : undefined} />
                    <Select label="Lead" placeholder="Choose one" options={leads.map(({ name, school }) => ({ value: name, label: name, description: school }))} value={draft.lead ?? undefined} onValueChange={(lead) => set({ lead })} isSearchable={false} clearable={false} invalid={isAsked && !draft.lead} errorMessage={isAsked && !draft.lead ? 'Choose a lead' : undefined} />
                    <DueField value={draft.due} today={today} isInvalid={isAsked && isPast} onValueChange={(due) => set({ due })} />
                </div>
            </Modal>
        </OverFrame>
    );
};

ActionModal.propTypes = {
    /** The one to change; a new one when left out. */
    action: PropTypes.object,
    leads: PropTypes.arrayOf(PropTypes.object).isRequired,
    now: PropTypes.string.isRequired,
    onSave: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

/** Asks before the debrief goes out: who gets what. A send that fails keeps the Modal, and the draft. */
export const SendDebriefModal = ({ held, onClose }) => {
    const [status, setStatus] = useState('idle');
    const { leads, agenda, actions, sentAt } = held;
    const withActions = leads.map((lead) => ({ ...lead, count: actions.filter((action) => action.lead === lead.name).length })).filter((lead) => lead.count > 0);
    const others = leads.length - withActions.length;
    const send = async (event) => {
        if (isSecondHalf(event) || status === 'sending') return;
        setStatus('sending');
        try {
            await held.send();
            onClose();
        } catch (error) {
            setStatus('failed');
            reportError(error);
        }
    };
    return (
        <OverFrame>
            <Modal
                open
                inline
                width="6-col"
                title={sentAt ? `Send the update to ${plural(leads.length, 'lead')}?` : `Send the debrief to ${plural(leads.length, 'lead')}?`}
                description={`On Slack: the agenda (${plural(agenda.length, 'point')}), and each lead’s own actions.`}
                onOpenChange={(open) => { if (!open && status !== 'sending') onClose(); }}
                primaryButton={{
                    text: status === 'failed' ? 'Try again' : sentAt ? 'Send update' : 'Send',
                    isLoading: status === 'sending',
                    onClick: send,
                    'data-agent-confirm': `Sends the debrief to ${plural(leads.length, 'lead')} on Slack`,
                }}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
            >
                <div style={STACK}>
                    {status === 'failed' && <SectionMessage appearance="danger" title="The debrief didn’t send" headingLevel={2} dismissible={false}>No lead got it. Your draft is kept.</SectionMessage>}
                    {withActions.map(({ name, count }) => (
                        <div key={name} style={{ ...row, justifyContent: 'space-between' }}>
                            <Person name={name} />
                            <span className="body-sm" style={subtle}>{plural(count, 'action')}</span>
                        </div>
                    ))}
                    {others > 0 && <span className="body-sm" style={subtle}>{withActions.length > 0 ? `${plural(others, 'other lead')} get${others === 1 ? 's' : ''} the agenda only.` : 'Every lead gets the agenda only.'}</span>}
                </div>
            </Modal>
        </OverFrame>
    );
};

SendDebriefModal.propTypes = { held: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired };
