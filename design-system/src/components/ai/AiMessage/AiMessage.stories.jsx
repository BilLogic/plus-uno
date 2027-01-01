import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import AiMessage, { AI_MESSAGE_STATUSES } from './AiMessage';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `AiMessage` -- an assistant reply, in the three states a reply moves through.
 *
 * THE TEST SEAM IS THIS FILE. Each story asserts what a person gets: a finished
 * message reads as text, a streaming one is busy and carries a caret, and the
 * thinking one announces itself and shows only that line.
 */
export default {
    title: 'AI UI/Components/AI message/AI message',
    component: AiMessage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'An assistant reply. Complete is a finished message; streaming is text still arriving, '
                    + 'with a caret; thinking is a pulsing icon and a status line before any text exists.',
            },
        },
    },
    argTypes: groupArgTypes(AiMessage, {
        status: { control: 'select', options: AI_MESSAGE_STATUSES },
        text: { control: 'text' },
        typeOut: { control: 'boolean' },
    }),
};

const REPLY = 'Novice tutors hold engagement through week six, then it drops.\nVisual representations narrow the gap.';

/** A finished message. */
export const Message = () => <AiMessage text={REPLY} />;

Message.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Novice tutors hold engagement/)).toBeInTheDocument();
    await expect(canvasElement.querySelector('[aria-busy]')).toBeNull();
};

/** Text still arriving: a caret follows the last character and the message is busy. */
export const Streaming = () => <AiMessage status="streaming" text="Novice tutors hold engagement through week" />;

Streaming.play = async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[aria-busy="true"]')).not.toBeNull();
    const text = canvasElement.querySelector('.plus-ai-message__text');
    const caret = text.querySelector('.plus-ai-message__caret');
    await expect(caret, 'the caret follows the last character').not.toBeNull();
    const textBox = text.getBoundingClientRect();
    const caretBox = caret.getBoundingClientRect();
    await expect(caretBox.top, 'the caret stays on the text line').toBeGreaterThanOrEqual(textBox.top - 1);
    await expect(caretBox.bottom).toBeLessThanOrEqual(textBox.bottom + 1);
};

/** Thinking: the assistant has the message and has not started writing. */
export const TypingIndicator = () => <AiMessage status="thinking" />;

TypingIndicator.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('AI is writing');
    await expect(canvasElement.querySelector('.plus-ai-message__text')).toBeNull();
};

/** A finished reply typed out character by character, as one that has just arrived. */
export const TypedOut = () => <AiMessage typeOut text="Here is what I found in the last twelve weeks." />;

/** A reply that mixes text with another part, which `renderPart` draws. */
export const WithParts = () => (
    <AiMessage
        parts={[
            { type: 'text', text: 'Engagement by week:' },
            { type: 'data', rows: [['Novice', '78%'], ['Experienced', '84%']] },
            { type: 'text', text: 'The gap closes after week eight.' },
        ]}
        renderPart={(part) => (
            <ul style={{ margin: 0 }}>
                {part.rows.map(([name, value]) => <li key={name}>{name}: {value}</li>)}
            </ul>
        )}
    />
);

WithParts.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Novice: 78%')).toBeInTheDocument();
};

export const Interactive = {
    args: { text: REPLY, status: 'complete', typeOut: false },
    render: (args) => <AiMessage {...args} />,
};

const SOURCES = [
    { title: 'Session notes, Oct 24', href: '#session-1024', type: 'Session' },
    { title: 'Ava Thompson', href: '#student-ava', type: 'Student' },
    { title: 'Attendance report', href: '#report-attendance', type: 'Report' },
    { title: 'Grade 7 · Math', href: '#class-g7', type: 'Class' },
    { title: 'Tutor handbook', href: 'https://example.com/handbook', type: 'Guide' },
];

/** What the answer read, folded under it behind one toggle with the count. */
export const WithSources = {
    render: () => <AiMessage text="Ava attended 12 of 14 sessions this term, and her last two were in Grade 7 · Math." sources={SOURCES} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('list', { name: 'Sources' })).toBeNull();
        const toggle = canvas.getByRole('button', { name: 'Sources (5)' });
        await userEvent.click(toggle);
        const list = canvas.getByRole('list', { name: 'Sources' });
        await expect(within(list).getAllByRole('listitem')).toHaveLength(5);
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    },
};

/** Text is Markdown: bold, code, lists and links draw as themselves, never as raw marks. */
export const WithMarkdown = {
    render: () => (
        <AiMessage text={'Use **Button** with `appearance="primary"` for the main action.\n\n- One primary per region\n- Others are default or subtle\n\n```jsx\n<Button appearance="primary" text="Book session" />\n```\n\nSee [Button](#button).'} />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvasElement.querySelector('strong')).toHaveTextContent('Button');
        await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
        await expect(canvasElement.querySelector('pre code')).toHaveTextContent('<Button appearance="primary" text="Book session" />');
        await expect(canvas.getByRole('link', { name: 'Button' })).toHaveAttribute('href', '#button');
        await expect(canvasElement.textContent).not.toMatch(/\*\*|```/);
    },
};

/** Thumbs up and down under a finished answer; thumbs down asks for an optional comment. */
export const WithFeedback = {
    render: () => <AiMessage text="Ava attended 12 of 14 sessions this term." onFeedback={() => {}} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('group', { name: 'Rate this answer' });
        const up = within(group).getByRole('button', { name: 'Good answer' });
        const down = within(group).getByRole('button', { name: 'Bad answer' });
        await userEvent.click(up);
        await expect(up).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.getByRole('status')).toHaveTextContent('Thanks. Marked as a good answer.');
        await userEvent.click(down);
        await expect(up).toHaveAttribute('aria-pressed', 'false');
        await expect(down).toHaveAttribute('aria-pressed', 'true');
        const field = await within(document.body).findByRole('textbox', { name: /What went wrong/ });
        // The comment popup springs open from transparent, so wait for it to finish opening.
        await waitFor(() => expect(field).toBeVisible());
        await userEvent.click(within(document.body).getByRole('button', { name: 'Skip' }));
        await waitFor(() => expect(within(document.body).queryByRole('textbox', { name: /What went wrong/ })).toBeNull());
    },
};

/** A comment half written survives Escape and a change of rating; Send and Skip are done with it. */
export const FeedbackKeepsTheComment = {
    render: () => <AiMessage text="Ava attended 12 of 14 sessions this term." onFeedback={() => {}} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(document.body);
        const open = async () => {
            await userEvent.click(canvas.getByRole('button', { name: 'Bad answer' }));
            const field = await page.findByRole('textbox', { name: /What went wrong/ });
            await waitFor(() => expect(field).toBeVisible());
            return field;
        };
        const closed = () => waitFor(() => expect(page.queryByRole('textbox', { name: /What went wrong/ })).toBeNull());
        await userEvent.type(await open(), 'Wrong term');
        await userEvent.keyboard('{Escape}');
        await closed();
        await userEvent.click(canvas.getByRole('button', { name: 'Good answer' }));
        await expect(await open(), 'the words are still there').toHaveValue('Wrong term');
        await userEvent.click(page.getByRole('button', { name: 'Skip' }));
        await closed();
        await userEvent.click(canvas.getByRole('button', { name: 'Good answer' }));
        await expect(await open(), 'Skip lets them go').toHaveValue('');
    },
};
