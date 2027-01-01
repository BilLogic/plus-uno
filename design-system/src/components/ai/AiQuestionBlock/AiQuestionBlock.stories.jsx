import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components';
import AiQuestionBlock, { AI_QUESTION_STATUSES } from './AiQuestionBlock';
import { groupArgTypes } from '@/lib/propGroups.js';
import { SAMPLE_SOURCES } from '../AiSourceTrail/sampleSources';

/**
 * `AiQuestionBlock` — the AI's question inside a form, such as the reflection
 * question for a student: generating, ready or empty.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and the vitest file beside it checks the same props. Every
 * assertion is one a person could make: the source being read, the
 * field marked optional, the quiet empty state, a form that still submits.
 */

export default {
    title: 'AI UI/Components/AI question block',
    component: AiQuestionBlock,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'The AI\'s follow-up question inside a form: it shows what it reads, then the question with an optional answer, '
                    + 'or a quiet empty state. It never blocks Submit.',
            },
        },
    },
    argTypes: groupArgTypes(AiQuestionBlock, {
        name: { control: 'text' },
        status: { control: 'inline-radio', options: AI_QUESTION_STATUSES },
        question: { control: 'text' },
        acknowledgment: { control: 'text' },
        timeoutMs: { control: 'number' },
        stepMs: { control: 'number' },
        read: { control: { type: 'range', min: 0, max: 4 } },
        sources: { control: false },
        answer: { control: false },
        defaultAnswer: { control: false },
        className: { control: false },
    }),
};

const QUESTION = 'Maya has struggled with word problems for 3 sessions. What do you think is getting in her way?';
const frame = { maxWidth: 712 }; // docs-literal

/* ----------------------------------------------------------------- stories */

/** The whole sequence, replayable: each source is read in turn, then the question arrives word by word. */
export const Sequence = () => {
    const [run, setRun] = useState(0);
    const [read, setRead] = useState(0);
    const [status, setStatus] = useState('generating');
    useEffect(() => {
        if (status !== 'generating') return undefined;
        const timer = setTimeout(() => {
            if (read < SAMPLE_SOURCES.length) setRead(read + 1);
            else setStatus('ready');
        }, 1800);
        return () => clearTimeout(timer);
    }, [read, status, run]);
    const replay = () => { setRun(run + 1); setRead(0); setStatus('generating'); };
    return (
        <div style={{ ...frame, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' }}>
            <Button appearance="subtle" spacing="compact" iconBefore="rotate-right" text="Play again" onClick={replay} />
            <div style={{ alignSelf: 'stretch' }}>
                <AiQuestionBlock key={run} name="Maya" status={status} sources={SAMPLE_SOURCES} read={read} question={QUESTION} />
            </div>
        </div>
    );
};
Sequence.play = async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('Your notes on Maya')).toBeVisible());
};

/** Generating: the icon pulses, the status names the source being read and the trail shows it. */
export const Generating = () => (
    <div style={frame}><AiQuestionBlock name="Maya" sources={SAMPLE_SOURCES} timeoutMs={600000} /></div>
);
Generating.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Reading your notes', { selector: '.plus-ai-question__status-text' })).toBeInTheDocument();
    await expect(canvas.queryByRole('textbox')).toBeNull();
};

/** Ready: what it read stays behind a toggle, then the question and an answer marked optional. */
export const Ready = () => (
    <div style={frame}><AiQuestionBlock name="Maya" status="ready" sources={SAMPLE_SOURCES} question={QUESTION} /></div>
);
Ready.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText(QUESTION, { exact: false, selector: 'p' })).toBeVisible());
    const answer = canvas.getByRole('textbox', { name: `${QUESTION} (optional)` });
    await expect(answer).not.toBeRequired();
    await userEvent.click(canvas.getByRole('button', { name: /Thought through 4 sources/ }));
    await waitFor(() => expect(canvas.getByText('Today she went quiet on word problems.')).toBeVisible());
    await userEvent.type(answer, 'The number line.');
    await expect(answer).toHaveValue('The number line.');
};

/** Empty: a quiet empty state. No error role, no retry, and the form carries on. */
export const Empty = () => (
    <div style={frame}><AiQuestionBlock name="Maya" status="empty" /></div>
);
Empty.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('No question for Maya')).toBeVisible();
    await expect(canvas.queryByRole('alert'), 'never an error').toBeNull();
    await expect(canvas.queryByRole('button'), 'and nothing to retry').toBeNull();
};

/** Generating that runs past its time ends in the empty state and says so once. */
export const GivesUp = {
    args: { onTimeout: fn() },
    render: ({ onTimeout }) => (
        <div style={frame}><AiQuestionBlock name="Maya" timeoutMs={300} onTimeout={onTimeout} /></div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await waitFor(() => expect(canvas.getByText('No question for Maya')).toBeVisible());
        await expect(args.onTimeout).toHaveBeenCalledTimes(1);
    },
};

/** It never blocks Submit: with the answer left empty, the form still submits. */
export const NeverBlocksSubmit = {
    args: { onSubmit: fn((event) => event.preventDefault()) },
    render: ({ onSubmit }) => (
        <form style={frame} aria-label="Reflection" onSubmit={onSubmit}>
            <AiQuestionBlock name="Maya" status="ready" question={QUESTION} />
            <Button type="submit" text="Submit" />
        </form>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    },
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <div style={frame}>
        <AiQuestionBlock {...args} sources={SAMPLE_SOURCES} />
    </div>
);
Interactive.args = { name: 'Maya', status: 'ready', question: QUESTION };

/** The controls drive `name`, `status`, `read` and `question`. */
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: 'AI question about Maya' })).toBeVisible();
};
