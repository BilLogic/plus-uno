import React, { useEffect, useState } from 'react';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';

import { Button } from '@/components';
import { inTestRunner, pressTwice } from '@/storybook-docs/lib/test-viewport.js';
import AiNoteCleanup, { AI_NOTE_STATUSES } from './AiNoteCleanup';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'AI UI/Components/AI note cleanup',
    component: AiNoteCleanup,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'A note field the AI can tidy: wording only, kept or undone change by change.' } } },
    argTypes: groupArgTypes(AiNoteCleanup, {
        status: { control: 'inline-radio', options: AI_NOTE_STATUSES },
        // `step` is a number prop, so these two values (reading, fixing) have no propTypes list to match.
        step: { control: 'inline-radio', options: [0, 1], optionsUnchecked: true },
        label: { control: 'text' },
        value: { control: false }, segments: { control: false }, className: { control: false },
    }),
};

const frame = { maxWidth: 712 }; // docs-literal
const RAW = 'maya quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step';
/** A note that keeps what the reader types. */
const Typing = (props) => {
    const [value, setValue] = useState(RAW);
    return <AiNoteCleanup {...props} value={value} onValueChange={setValue} />;
};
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
                    onValueChange={setNote}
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
/** By keyboard alone, start to finish: focus stays in the component at every step. */
Sequence.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = () => canvas.getByRole('textbox', { name: 'Session note' });
    const change = (name) => canvas.getByRole('button', { name });
    const choice = (name) => within(document.body).getByRole('button', { name });
    // Enter opens a change's popup; the choice is then made from inside it.
    const decide = async (name) => {
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(choice(name)).toBeVisible());
        choice(name).focus();
        await userEvent.keyboard('{Enter}');
    };
    canvas.getByRole('button', { name: /Tidy up/ }).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field()).toHaveFocus());
    await waitFor(() => expect(change('Maya')).toHaveFocus(), { timeout: 8000 });
    await decide('Keep');
    await waitFor(() => expect(change('word problems.')).toHaveFocus());
    await decide('Undo');
    await waitFor(() => expect(change('Got all 3 right, I think.')).toHaveFocus());
    await decide('Keep');
    await waitFor(() => expect(change('Needs more with 2-step.')).toHaveFocus());
    await decide('Keep');
    await waitFor(() => expect(field()).toHaveFocus());
    // Focus stays there once the last popup has gone.
    await new Promise((resolve) => { setTimeout(resolve, 300); }); // docs-literal
    await expect(field()).toHaveFocus();
};

/** Working: the border turns, light sweeps the field and the current step is named. */
export const Working = () => (
    <div style={frame}><AiNoteCleanup time="3:52 PM" status="working" step={0} value={RAW} onValueChange={() => {}} /></div>
);
Working.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Session note' });
    await expect(field).toHaveAttribute('readonly');
    // The sweep paints under the field with no blend mode, so dark mode never turns it black.
    const sweep = canvasElement.querySelector('.plus-ai-note__sweep');
    const box = field.closest('.plus-field');
    await expect(sweep).not.toBeNull();
    await expect(getComputedStyle(sweep).mixBlendMode).toBe('normal');
    await expect(Boolean(sweep.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING), 'sweep paints before the field').toBe(true);
    await expect(getComputedStyle(box).position).not.toBe('static');
};

/** Review: each change is tinted in place, with the count and the two bulk actions. */
export const Review = () => (
    <div style={frame}><AiNoteCleanup time="3:52 PM" status="review" segments={SEGMENTS} /></div>
);
Review.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText('4 changes')).toBeVisible());
    const note = canvas.getByRole('group', { name: 'Session note, suggested changes' });
    // The review uses the field's padding (--pad-x-md minus the 1px border), so the words do not jump.
    const expectedPad = tokenLength(canvasElement, '--pad-x-md') - tokenLength(canvasElement, '--border-width-default');
    const style = getComputedStyle(note);
    await expect(px(style.paddingTop), 'top padding matches the field').toBe(expectedPad);
    await expect(px(style.paddingRight), 'right padding matches the field').toBe(expectedPad);
    await expect(px(style.paddingBottom), 'bottom padding matches the field').toBe(expectedPad);
    await expect(px(style.paddingLeft), 'left padding matches the field').toBe(expectedPad);
    await userEvent.click(canvas.getByRole('button', { name: 'Keep all' }));
    await waitFor(() => expect(canvas.getByText('0 changes')).toBeVisible());
    // With every change decided and no field to go to, the note itself holds focus.
    note.blur(); // it already holds focus, and focus() on a focused element changes nothing
    note.focus({ focusVisible: false });
    await expect(getComputedStyle(note).outlineStyle, 'no browser default outline on non-visible focus').toBe('none');
    note.blur();
    note.focus({ focusVisible: true });
    await expectWholeRing(canvasElement, note, 'the tidied note', { radius: 10 });
    note.blur();
};

/** Nothing written yet: marked optional, with no Tidy up. */
export const NoNote = () => (
    <div style={frame}><AiNoteCleanup placeholder="Add a note about Maya" /></div>
);
NoNote.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: /Tidy up/ })).toBeNull();
};

export const Interactive = (args) => <div style={frame}><Typing {...args} segments={SEGMENTS} /></div>;
Interactive.args = { status: 'idle', step: 0, label: 'Session note' };
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Session note')).toBeVisible();
};

/** The page stays on the review while it saves. */
const SavingNote = (args) => <div style={frame}><AiNoteCleanup status="review" {...args} /></div>;
const onSave = fn();
const onNote = fn();

const savesOnce = (how, name) => ({
    render: () => <SavingNote segments={SEGMENTS} onResolve={onSave} onValueChange={onNote} />,
    play: async ({ canvasElement }) => {
        onSave.mockClear();
        onNote.mockClear();
        const canvas = within(canvasElement);
        const button = canvas.getByRole('button', { name });
        if (inTestRunner()) {
            const box = button.getBoundingClientRect();
            if (how === 'key' || how === 'space') button.focus();
            await pressTwice(how, 90, box.x + box.width / 2, box.y + box.height / 2);
        } else {
            await userEvent.dblClick(button);
        }
        await waitFor(() => expect(onSave).toHaveBeenCalled());
        const [[note]] = onSave.mock.calls;
        // Later, on either button: it is decided.
        await userEvent.click(canvas.getByRole('button', { name: 'Undo all' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Keep all' }));
        await expect(onSave, 'saved once').toHaveBeenCalledTimes(1);
        await expect(onNote, 'and changed once').toHaveBeenCalledTimes(1);
        await expect(note.includes('Maya'), 'as the first press asked').toBe(name === 'Keep all');
    },
});

/** A decided review is decided: a double press, or the other button later, saves nothing more. */
export const SavesOnceByMouse = savesOnce('mouse', 'Keep all');
export const SavesOnceByTouch = savesOnce('tap', 'Keep all');
export const SavesOnceByEnter = savesOnce('key', 'Undo all');
export const SavesOnceBySpace = savesOnce('space', 'Keep all');

/** Changes named "1" and "2" sit beside text at places 1 and 2. React has no key twice. */
export const NumberedChanges = {
    render: () => <SavingNote segments={['One ', { id: '1', from: 'a', to: 'A' }, ' two ', { id: '2', from: 'b', to: 'B' }, ' three']} />,
    beforeEach: () => {
        const errors = spyOn(console, 'error');
        return () => errors.mockRestore();
    },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-ai-note__text')).toHaveTextContent('One A two B three');
        // eslint-disable-next-line no-console
        await expect(console.error.mock.calls.filter(([message]) => String(message).includes('same key'))).toEqual([]);
    },
};

const reviewButton = (canvas, name) => canvas.getByRole('button', { name });

/** A second review of the same words starts with nothing decided, though the page hands over the same list. */
export const SecondReviewSameList = {
    render: function Render() {
        const [status, setStatus] = useState('review');
        return (
            <div style={frame}>
                <AiNoteCleanup status={status} segments={SEGMENTS} onTidy={() => setStatus('review')} onResolve={(note) => { onSave(note); setStatus('idle'); }} />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        onSave.mockClear();
        const canvas = within(canvasElement);
        await userEvent.click(reviewButton(canvas, 'Keep all'));
        await userEvent.click(await canvas.findByRole('button', { name: 'Tidy up' }));
        await waitFor(() => expect(canvas.getByText('4 changes')).toBeVisible());
        await userEvent.click(reviewButton(canvas, 'Undo all'));
        await expect(onSave).toHaveBeenCalledTimes(2);
    },
};

/** `onResolve` returns the save. While it runs the buttons do nothing, and when it fails every change can be decided again. */
export const FailedSaveCanBeKeptAgain = {
    render: () => <SavingNote segments={SEGMENTS} onResolve={onSave} />,
    play: async ({ canvasElement }) => {
        let fail;
        onSave.mockReset();
        onSave.mockImplementationOnce(() => new Promise((_, reject) => { fail = () => reject(new Error('offline')); }));
        const canvas = within(canvasElement);
        await userEvent.click(reviewButton(canvas, 'Keep all'));
        await userEvent.click(reviewButton(canvas, 'Keep all'));
        await expect(onSave).toHaveBeenCalledTimes(1);
        fail();
        await waitFor(() => expect(canvas.getByText('4 changes')).toBeVisible());
        await expect(canvas.getByRole('status')).toHaveTextContent('4 changes to review');
        await userEvent.click(reviewButton(canvas, 'Keep all'));
        await expect(onSave).toHaveBeenCalledTimes(2);
        await userEvent.click(reviewButton(canvas, 'Undo all'));
        await expect(onSave, 'the one that worked is the last').toHaveBeenCalledTimes(2);
    },
};

/** A page that draws again while it saves, and writes its list where it uses it, saves once too. */
export const ListWrittenInPlace = {
    render: function Render() {
        const [saves, setSaves] = useState(0);
        return (
            <SavingNote
                segments={[{ id: 'name', from: 'maya', to: 'Maya' }, ' was ', { id: 'mood', from: 'quit', to: 'quiet' }, '.']}
                label={`Session note ${saves}`}
                onResolve={(note) => { onSave(note); setSaves(saves + 1); }}
            />
        );
    },
    play: async ({ canvasElement }) => {
        onSave.mockReset();
        const canvas = within(canvasElement);
        await userEvent.dblClick(reviewButton(canvas, 'Keep all'));
        await userEvent.click(reviewButton(canvas, 'Undo all'));
        await expect(onSave).toHaveBeenCalledTimes(1);
        await expect(onSave).toHaveBeenCalledWith('Maya was quiet.');
    },
};
