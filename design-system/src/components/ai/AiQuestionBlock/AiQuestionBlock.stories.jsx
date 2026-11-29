import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components';
import AiQuestionBlock, { AI_QUESTION_STATUSES } from './AiQuestionBlock';

/**
 * `AiQuestionBlock` — the AI's question inside a form, such as the reflection
 * question for a student: offered, generating, ready or empty.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and the vitest file beside it checks the same props. Every
 * assertion is one a person could make: the offer's name, the wait's words, the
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
                    'The AI\'s question inside a form: offered as a prompt Suggestion, written under a Generative border, '
                    + 'then shown with an optional answer, or a quiet empty state. It never blocks Submit.',
            },
        },
    },
    argTypes: {
        name: { control: 'text' },
        status: { control: 'inline-radio', options: AI_QUESTION_STATUSES },
        question: { control: 'text' },
        acknowledgment: { control: 'text' },
        timeoutMs: { control: 'number' },
        answer: { control: false },
        defaultAnswer: { control: false },
        className: { control: false },
    },
};

const QUESTION = 'What helped Maya follow the fractions lesson today?';
const ACK = 'Thanks for the notes on Maya.';
const frame = { maxWidth: 480 }; // docs-literal

/* ----------------------------------------------------------------- stories */

/** The offer: a prompt Suggestion, "Ask me about Maya". Nothing is written until it is accepted. */
export const Offered = {
    args: { onAccept: fn() },
    render: ({ onAccept }) => (
        <div style={frame}>
            <AiQuestionBlock name="Maya" status="offered" onAccept={onAccept} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const offer = canvas.getByRole('button', { name: 'Ask me about Maya, suggested' });
        await userEvent.click(offer);
        await expect(args.onAccept).toHaveBeenCalledTimes(1);
        await expect(canvas.queryByRole('textbox')).toBeNull();
    },
};

/** Generating: a Generative border around a Card that says what is being written, in a polite status. */
export const Generating = () => (
    <div style={frame}>
        <AiQuestionBlock name="Maya" status="generating" />
    </div>
);

Generating.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole('status');
    await expect(status).toHaveTextContent('Writing a question about Maya');
    await expect(canvas.getByText('This can take a few seconds.')).toBeVisible();
    await expect(status.closest('[aria-busy="true"]'), 'the ring is on while it writes').not.toBeNull();
    await expect(canvasElement.querySelector('.plus-generative-border__ring'), 'and it is decorative').toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.queryByRole('textbox')).toBeNull();
};

/** Ready: the AI icon and one line of acknowledgment, the question, and an answer field marked optional. */
export const Ready = () => (
    <div style={frame}>
        <AiQuestionBlock name="Maya" status="ready" acknowledgment={ACK} question={QUESTION} />
    </div>
);

Ready.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(ACK)).toBeVisible();
    await expect(canvas.getByText(QUESTION)).toBeVisible();
    const answer = canvas.getByRole('textbox', { name: /Your answer/ });
    await expect(answer).not.toBeRequired();
    await expect(canvas.getByText(/optional/i)).toBeVisible();
    await expect(canvasElement.querySelector('.plus-generative-border__ring'), 'the ring is gone once it is written').toBeNull();
    await userEvent.type(answer, 'The number line.');
    await expect(answer).toHaveValue('The number line.');
};

/** Empty: a quiet empty state. No error role, no retry, and the form carries on. */
export const Empty = () => (
    <div style={frame}>
        <AiQuestionBlock name="Maya" status="empty" />
    </div>
);

Empty.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('No question for Maya')).toBeVisible();
    await expect(canvas.getByText('A question shows up here when there is something worth asking.')).toBeVisible();
    await expect(canvas.queryByRole('alert'), 'never an error').toBeNull();
    await expect(canvas.queryByRole('button'), 'and nothing to retry').toBeNull();
};

/** Generating that runs past its time ends in the empty state and says so once. */
export const GivesUp = {
    args: { onTimeout: fn() },
    render: ({ onTimeout }) => (
        <div style={frame}>
            <AiQuestionBlock name="Maya" status="generating" timeoutMs={300} onTimeout={onTimeout} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('status')).toHaveTextContent('Writing a question about Maya');
        await waitFor(() => expect(canvas.getByText('No question for Maya')).toBeVisible());
        await expect(args.onTimeout).toHaveBeenCalledTimes(1);
        await expect(canvas.queryByRole('alert')).toBeNull();
    },
};

/** The whole sequence: accept the offer, wait, then the question arrives. Focus stays on the block. */
export const Sequence = () => {
    const [status, setStatus] = useState('offered');
    useEffect(() => {
        if (status !== 'generating') return undefined;
        const timer = setTimeout(() => setStatus('ready'), 400);
        return () => clearTimeout(timer);
    }, [status]);
    return (
        <div style={frame}>
            <AiQuestionBlock
                name="Maya"
                status={status}
                acknowledgment={ACK}
                question={QUESTION}
                onAccept={() => setStatus('generating')}
            />
        </div>
    );
};

Sequence.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Ask me about Maya, suggested' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Writing a question about Maya');
    await expect(canvas.getByRole('group', { name: 'AI question about Maya' }), 'focus stays put when the offer goes').toHaveFocus();
    await waitFor(() => expect(canvas.getByText(QUESTION)).toBeVisible());
    await expect(canvas.getByRole('textbox', { name: /Your answer/ })).toBeVisible();
};

/** It never blocks Submit: with the answer left empty, the form still submits. */
export const NeverBlocksSubmit = {
    args: { onSubmit: fn((event) => event.preventDefault()) },
    render: ({ onSubmit }) => (
        <form style={frame} aria-label="Reflection" onSubmit={onSubmit}>
            <AiQuestionBlock name="Maya" status="ready" acknowledgment={ACK} question={QUESTION} />
            <Button type="submit" text="Submit" />
        </form>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('form', { name: 'Reflection' }).checkValidity()).toBe(true);
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    },
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <div style={frame}>
        <AiQuestionBlock {...args} />
    </div>
);
Interactive.args = { name: 'Maya', status: 'ready', acknowledgment: ACK, question: QUESTION };

/** The controls drive `name`, `status`, `question` and `acknowledgment`. */
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: 'AI question about Maya' })).toBeVisible();
};
