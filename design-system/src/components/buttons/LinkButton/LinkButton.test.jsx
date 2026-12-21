import { render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, it, expect, vi } from 'vitest';
import LinkButton from './LinkButton';
import LinkIconButton from '../LinkIconButton/LinkIconButton';

describe('LinkButton', () => {
    it('renders an anchor that looks like a button', () => {
        render(<LinkButton href="/sessions" text="Sessions" appearance="primary" />);
        const link = screen.getByRole('link', { name: 'Sessions' });
        expect(link).toHaveAttribute('href', '/sessions');
        expect(link).toHaveClass('plus-btn', 'plus-btn--primary');
    });

    it('adds rel when it opens a new tab', () => {
        render(<LinkButton href="https://example.com" target="_blank" text="Docs" />);
        expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute('rel', 'noopener noreferrer');
    });
});

describe('LinkIconButton', () => {
    it('renders an anchor named by its label', () => {
        render(<LinkIconButton href="/help" icon="circle-question" label="Help Center" />);
        const link = screen.getByRole('link', { name: 'Help Center' });
        expect(link).toHaveAttribute('href', '/help');
        expect(link).toHaveClass('plus-btn--icon-only');
    });

    it('exposes link buttons through the agent layer', async () => {
        const agent = createAgent();
        const onClick = vi.fn((e) => e.preventDefault());
        render(
            <>
                <LinkButton href="/sessions" text="Sessions" onClick={onClick} />
                <LinkIconButton href="/help" icon="circle-question" label="Help Center" onClick={onClick} />
            </>
        );
        expect(agent.snapshot().find((c) => c.label === 'Sessions').actions).toContain('press');
        expect(agent.snapshot().find((c) => c.label === 'Help Center').actions).toContain('press');
        await agent.act({ steps: [{ ref: 'Sessions', action: 'press' }] });
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
