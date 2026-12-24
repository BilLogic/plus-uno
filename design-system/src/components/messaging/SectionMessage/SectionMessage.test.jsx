import { act, render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SectionMessage from './SectionMessage';
import { createAgent } from '@ui-sdk/react/agent';

// Mock FontAwesome since we don't load the CSS in tests
vi.mock('@fortawesome/fontawesome-free', () => ({}));

describe('SectionMessage Component', () => {
    it('renders the title and content', () => {
        render(
            <SectionMessage title="Test Title">
                Test Content
            </SectionMessage>
        );
        expect(screen.getByText('Test Title')).toBeInTheDocument();
        expect(screen.getByText('Test Content')).toBeInTheDocument();
    });

    it('renders with correct variant class', () => {
        const { container } = render(<SectionMessage appearance="success">Success message</SectionMessage>);
        expect(container.querySelector('.plus-section-message')).toHaveClass('success');
    });

    it('calls onDismiss when close button is clicked', () => {
        const handleDismiss = vi.fn();
        render(<SectionMessage onDismiss={handleDismiss} dismissible={true}>Dismiss Me</SectionMessage>);

        const closeButton = screen.getByRole('button', { name: /dismiss message/i });
        fireEvent.click(closeButton);

        expect(handleDismiss).toHaveBeenCalledTimes(1);
    });

    it('does not render close button when dismissible is false', () => {
        render(<SectionMessage dismissible={false}>Cannot Dismiss</SectionMessage>);
        expect(screen.queryByRole('button', { name: /dismiss message/i })).not.toBeInTheDocument();
    });

    it('renders actions after the body', () => {
        render(
            <SectionMessage actions={[{ text: 'Reschedule', onClick: vi.fn() }]}>
                This term's schedule is provisional.
            </SectionMessage>
        );
        expect(screen.getByRole('button', { name: 'Reschedule' })).toBeInTheDocument();
    });

    it('takes no second press on an action until its promise settles, and the other action still works', async () => {
        let settle;
        const onTake = vi.fn(() => new Promise((resolve) => { settle = resolve; }));
        const onSee = vi.fn();
        render(<SectionMessage actions={[{ text: 'Take', href: '#take', onClick: onTake }, { text: 'See', onClick: onSee }]}>Open</SectionMessage>);
        const take = screen.getByRole('link', { name: 'Take' });
        fireEvent.click(take);
        expect(fireEvent.click(take), 'the link goes nowhere meanwhile').toBe(false);
        expect(onTake).toHaveBeenCalledTimes(1);
        // Said as busy and unavailable, and still where focus can be.
        expect(take).toHaveAttribute('aria-busy', 'true');
        expect(take).toHaveAttribute('aria-disabled', 'true');
        fireEvent.click(screen.getByRole('button', { name: 'See' }));
        expect(onSee).toHaveBeenCalledTimes(1);
        await act(async () => settle());
        expect(take).not.toHaveAttribute('aria-busy');
        fireEvent.click(take);
        expect(onTake).toHaveBeenCalledTimes(2);
    });

    it('reports an action whose promise rejects, and takes a press again', async () => {
        const reported = vi.fn();
        vi.stubGlobal('reportError', reported);
        const failure = new Error('No connection');
        const onTake = vi.fn(() => Promise.reject(failure));
        render(<SectionMessage actions={[{ text: 'Take', onClick: onTake }]}>Open</SectionMessage>);
        const take = screen.getByRole('button', { name: 'Take' });
        await act(async () => { fireEvent.click(take); });
        expect(reported).toHaveBeenCalledWith(failure);
        expect(take).not.toHaveAttribute('aria-busy');
        await act(async () => { fireEvent.click(take); });
        expect(onTake).toHaveBeenCalledTimes(2);
        vi.unstubAllGlobals();
    });

    it('keeps a link a link and a button a button, each with its own words and target', () => {
        render(<SectionMessage actions={[{ text: 'Guide', href: '/guide', target: '_blank' }, { text: 'Retry' }]}>Paused</SectionMessage>);
        expect(screen.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/guide');
        expect(screen.getByRole('link', { name: 'Guide' })).toHaveAttribute('target', '_blank');
        expect(screen.getByRole('button', { name: 'Retry' })).toHaveAttribute('type', 'button');
    });

    it('passes className and style to the outer presence slot', () => {
        const { container } = render(
            <SectionMessage className="custom-placement" style={{ marginTop: '16px' }}>
                Placed notice
            </SectionMessage>
        );
        const slot = container.querySelector('[data-presence-slot]');
        expect(slot).toHaveClass('custom-placement');
        expect(slot).toHaveStyle({ marginTop: '16px' });
    });
});

describe('SectionMessage agent layer', () => {
    const entry = (agent) => agent.snapshot().find((item) => item.component === 'section-message');

    it('is listed by its title', () => {
        const agent = createAgent();
        render(<SectionMessage title="Session saved">Your notes are in.</SectionMessage>);
        expect(entry(agent)?.label).toBe('Session saved');
    });

    it('fails an agent\'s choose while the action is still sending', async () => {
        const agent = createAgent();
        let settle;
        const onTake = vi.fn(() => new Promise((resolve) => { settle = resolve; }));
        render(<SectionMessage title="Fill-in open" actions={[{ text: 'Take', onClick: onTake }]}>One session.</SectionMessage>);
        const choose = () => agent.act({ steps: [{ ref: entry(agent).ref, action: 'choose', args: ['Take'] }] });
        fireEvent.click(screen.getByRole('button', { name: 'Take' }));
        const refused = await choose();
        expect(refused.ok, 'the press that did nothing is not said to have worked').toBe(false);
        expect(JSON.stringify(refused)).toContain('still under way');
        expect(onTake).toHaveBeenCalledTimes(1);
        await act(async () => settle());
        expect((await choose()).ok).toBe(true);
        expect(onTake).toHaveBeenCalledTimes(2);
        await act(async () => settle());
    });

    it('is listed by its message when it has no title', () => {
        const agent = createAgent();
        render(<SectionMessage appearance="warning">That email and password do not match.</SectionMessage>);
        expect(entry(agent)?.label).toBe('That email and password do not match.');
        expect(screen.getByRole('alert')).toHaveTextContent('That email and password do not match.');
    });
});
