import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { AiChat, Button, FeedbackRating, ProvenanceIndicator } from '@/components';
import { Card, Section } from '@/templates';
import { slotContent } from '@/storybook-docs/lib/template-demo.jsx';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { AcceptEditDismiss } from './AiSuggestions/aiSuggestionsDemo.jsx';

/**
 * The playable demos of the AI modes, shown on About AI UI and on each mode's
 * page. The other demos are the components' own `Sequence` stories. `!dev`
 * keeps this harness out of the sidebar; the Storybook tests run it.
 */
export default {
    title: 'AI UI/Mode demos',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

/** A replay control over a demo: pressing it mounts the demo again. */
const Replayable = ({ children }) => {
    const [run, setRun] = useState(0);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' }}>
            <Button appearance="subtle" spacing="compact" iconBefore="rotate-right" text="Play again" onClick={() => setRun(run + 1)} />
            <div key={run} style={{ alignSelf: 'stretch' }}>{children}</div>
        </div>
    );
};

/** AI suggests, you decide: one AI flag to accept, edit or dismiss, and to play again. */
export const Suggests = {
    render: () => <Replayable><AcceptEditDismiss /></Replayable>,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Accept' }));
        await expect(canvas.getByText('Supervisor approved')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Play again' }));
        await expect(canvas.queryByText('Supervisor approved')).toBeNull();
        await expect(canvas.getByRole('group', { name: 'Decision' })).toBeInTheDocument();
    },
};

const ITEMS = [
    { title: 'Ask students to explain their steps', description: 'Leo answered four questions with one word. Ask him how he got there.', source: 'ai', decision: 'approved' },
    { title: 'Wait longer after a question', description: 'You moved on after two seconds. Count to five before you rephrase.', source: 'supervisor' },
];

/** AI and people write together: one topic, both sources, each item marked and open to rating. */
export const WritesTogether = {
    render: () => (
        <Section title="Asking questions">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                {ITEMS.map(({ title, description, source, decision }) => (
                    <Card
                        key={title}
                        surface="default"
                        title={title}
                        description={description}
                        footer={<FeedbackRating label={`Rate: ${title}`} />}
                    >
                        <ProvenanceIndicator source={source} decision={decision} />
                    </Card>
                ))}
            </div>
        </Section>
    ),
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Suggested by AI')).toBeInTheDocument();
        await expect(canvas.getByText('Suggested by your supervisor')).toBeInTheDocument();
        const rating = within(canvas.getByRole('group', { name: `Rate: ${ITEMS[1].title}` }));
        await userEvent.click(rating.getByRole('button', { name: 'Helpful' }));
        await expect(rating.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true');
    },
};

const STARTERS = [
    { id: 'summary', label: 'Summarize this session' },
    { id: 'next', label: 'What should I focus on next?' },
];

/** A canned answer, a moment late so the thinking state shows. */
const respond = () => new Promise((resolve) => {
    setTimeout(() => resolve({
        text: 'Leo got stuck on the second problem and moved on after a hint about inverse operations.',
        sources: [{ title: 'Session notes, Oct 24', href: '#session-1024', type: 'Session' }],
    }), 1200); // docs-literal
});

/** Tall enough for the open popup over its button. */
const CHAT_HEIGHT = 'calc(var(--ai-chat-height) + var(--ai-chat-fab-size) + var(--page-pad) * 3)';

/** You ask the AI: the real chat, open, with canned answers. Clear chat starts it over. */
export const Asked = {
    name: 'You ask',
    render: () => (
        <div style={{ height: CHAT_HEIGHT }}>
            <AiChat defaultOpen storageKey={null} starters={STARTERS} respond={respond}>
                {slotContent('Session on two-step equations')}
            </AiChat>
        </div>
    ),
    play: async () => withTestViewport(1440, 900, async () => {
        const body = within(document.body);
        await userEvent.click(await body.findByRole('button', { name: /^Summarize this session/ }, { timeout: 5000 }));
        await userEvent.click(body.getByRole('button', { name: /^Send/ }));
        await waitFor(() => expect(within(body.getByRole('log')).getByText(/inverse operations/)).toBeInTheDocument(), { timeout: 5000 });
    }),
};
