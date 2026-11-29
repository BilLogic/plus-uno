import React, { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components';
import AiNoteCleanup, { AI_NOTE_STATUSES } from './AiNoteCleanup';

export default {
    title: 'AI UI/Components/AI note cleanup',
    component: AiNoteCleanup,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'A note field the AI can tidy: wording only, kept or undone change by change.' } } },
    argTypes: {
        status: { control: 'inline-radio', options: AI_NOTE_STATUSES },
        // `step` is a number prop, so these two values (reading, fixing) have no propTypes list to match.
        step: { control: 'inline-radio', options: [0, 1], optionsUnchecked: true },
        label: { control: 'text' },
        value: { control: false }, segments: { control: false }, className: { control: false },
    },
};

const frame = { maxWidth: 712 }; // docs-literal
const RAW = 'maya quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step';
const SEGMENTS = [
    { id: 'name', from: 'maya', to: 'Maya' }, ' quiet in ',
    { id: 'words', from: 'wrd probs.', to: 'word problems.' }, ' paper?? ',
    { id: 'right', from: 'got all 3 rt i think.', to: 'Got all 3 right, I think.' }, ' ',
    { id: 'more', from: 'needs more w/ 2 step', to: 'Needs more with 2-step.' },
];

/** Live: press Tidy up, watch it work, then keep or undo each change. */
export const Sequence = () => {
    const [note, setNote] = useState(RAW);
    const [status, setStatus] = useState('idle');
    const [step, setStep] = useState(0);
    // Each tidy hands the field a new list, which is what starts a fresh review.
    const [segments, setSegments] = useState(SEGMENTS);
    const replay = () => { setNote(RAW); setStatus('idle'); setStep(0); };
    useEffect(() => {
        if (status !== 'working') return undefined;
        const timer = setTimeout(() => (step === 0 ? setStep(1) : setStatus('review')), 1700);
        return () => clearTimeout(timer);
    }, [status, step]);
    return (
        <div style={{ ...frame, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' }}>
            <Button appearance="subtle" spacing="compact" iconBefore="rotate-right" text="Play again" onClick={replay} />
            <div style={{ alignSelf: 'stretch' }}>
                <AiNoteCleanup
                    time="3:52 PM"
                    value={note}
                    onChange={setNote}
                    status={status}
                    step={step}
                    segments={segments}
                    onTidy={() => { setStep(0); setSegments([...SEGMENTS]); setStatus('working'); }}
                    onResolve={() => setStatus('idle')}
                />
            </div>
        </div>
    );
};
Sequence.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: /Tidy up/ })).toBeVisible();
};

/** Working: the border turns, light sweeps the field and the current step is named. */
export const Working = () => (
    <div style={frame}><AiNoteCleanup time="3:52 PM" status="working" step={0} value={RAW} onChange={() => {}} /></div>
);
Working.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('textbox', { name: 'Session note' })).toHaveAttribute('readonly');
};

/** Review: each change is tinted in place, with the count and the two bulk actions. */
export const Review = () => (
    <div style={frame}><AiNoteCleanup time="3:52 PM" status="review" segments={SEGMENTS} /></div>
);
Review.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText('4 changes')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Keep all' }));
    await waitFor(() => expect(canvas.getByText('0 changes')).toBeVisible());
};

/** Nothing written yet: marked optional, with no Tidy up. */
export const NoNote = () => (
    <div style={frame}><AiNoteCleanup placeholder="Add a note about Maya" /></div>
);
NoNote.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: /Tidy up/ })).toBeNull();
};

export const Interactive = (args) => <div style={frame}><AiNoteCleanup {...args} value={RAW} onChange={() => {}} segments={SEGMENTS} /></div>;
Interactive.args = { status: 'idle', step: 0, label: 'Session note' };
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Session note')).toBeVisible();
};
