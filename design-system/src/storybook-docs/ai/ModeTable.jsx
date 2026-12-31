import React from 'react';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { DocsLink } from '@/storybook-docs/foundation-page.jsx';

/** The four AI modes, one row each. The mode pages share it, so the four are told apart one way. */
const MODES = [
    { id: 'ai-ui-ai-asks-a-question', name: 'AI asks a question', when: 'Writing a question for the person to answer' },
    { id: 'ai-ui-ai-suggests-you-decide', name: 'AI suggests, you decide', when: 'Offering something a person accepts or declines' },
    { id: 'ai-ui-ai-and-people-write-together', name: 'AI and people write together', when: 'Adding items to a list beside people\'s items' },
    { id: 'ai-ui-you-ask-the-ai', name: 'You ask the AI', when: 'Waiting for the person\'s question' },
];

export const ModeTable = ({ current }) => (
    <DocsTable>
        <thead>
            <tr><th>The AI is</th><th>Use</th></tr>
        </thead>
        <tbody>
            {MODES.map((mode) => (
                <tr key={mode.id}>
                    <td>{mode.when}</td>
                    <td>{mode.id === current ? <strong>{mode.name} (this page)</strong> : <DocsLink id={mode.id}>{mode.name}</DocsLink>}</td>
                </tr>
            ))}
        </tbody>
    </DocsTable>
);
