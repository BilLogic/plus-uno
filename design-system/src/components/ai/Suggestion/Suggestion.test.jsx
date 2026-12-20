import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Suggestion from '.';

afterEach(cleanup);

const entryOf = (agent) => agent.snapshot().find((item) => item.component === 'suggestion');

describe('Suggestion for an agent', () => {
    it('reads what it would accept, and accepting needs a person', async () => {
        const agent = createAgent();
        const onAccept = vi.fn();
        render(<Suggestion label="Biology" value="bio" onAccept={onAccept} />);
        const entry = entryOf(agent);
        expect(entry).toMatchObject({ type: 'insert', text: 'Biology', disabled: false });
        expect(entry.actions).toContain('accept');
        expect(entry.confirm).toBe('Adds the suggested value Biology');

        const result = await agent.act({ steps: [{ ref: entry.ref, action: 'accept', args: [] }] });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(onAccept).not.toHaveBeenCalled();
    });

    it('accepts when the person allows it', async () => {
        const agent = createAgent({ allow: () => true });
        const onAccept = vi.fn();
        render(<Suggestion label="Biology" value="bio" onAccept={onAccept} />);
        const result = await agent.act({ steps: [{ ref: entryOf(agent).ref, action: 'accept', args: [] }] });
        expect(result.ok).toBe(true);
        expect(onAccept).toHaveBeenCalledTimes(1);
        expect(onAccept.mock.calls[0][0]).toBe('bio');
    });

    it('reads a prompt by its text', () => {
        const agent = createAgent();
        render(<Suggestion type="prompt" label="Summarize" text="Summarize this page" />);
        const entry = entryOf(agent);
        expect(entry).toMatchObject({ type: 'prompt', text: 'Summarize this page' });
        expect(entry.confirm).toBe('Uses the suggested prompt Summarize');
    });
});

describe('Suggestion disabled', () => {
    it('is disabled by `disabled` and by the old `isDisabled`', () => {
        const { rerender } = render(<Suggestion label="Biology" disabled />);
        expect(screen.getByRole('button')).toBeDisabled();
        rerender(<Suggestion label="Biology" isDisabled />);
        expect(screen.getByRole('button')).toBeDisabled();
        rerender(<Suggestion label="Biology" />);
        expect(screen.getByRole('button')).toBeEnabled();
    });
});
