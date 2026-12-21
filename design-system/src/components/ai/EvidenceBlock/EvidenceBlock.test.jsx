import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import EvidenceBlock, { EVIDENCE_KINDS, recordingHref } from '.';

const LINES = [
    { speaker: 'Leo', time: '4:08', text: 'Where is Maya?' },
    { speaker: 'Maya', time: '4:09', text: 'Sorry, my link was slow today.', isClaim: true },
];
const BEFORE = [{ speaker: 'Tutor', time: '4:00', text: 'Welcome, everyone.' }];
const AFTER = [{ speaker: 'Leo', time: '4:10', text: 'No problem, let us start.' }];
const RECORDING = { href: 'https://recordings.example/session-12', start: 549, end: 556 };

const excerpt = (props) => (
    <EvidenceBlock lines={LINES} before={BEFORE} after={AFTER} recording={RECORDING} {...props} />
);

describe('EvidenceBlock', () => {
    it('is titled Evidence and shows the excerpt lines', () => {
        render(excerpt());
        expect(screen.getByRole('heading', { name: 'Evidence' })).toBeInTheDocument();
        expect(screen.getByText('Where is Maya?')).toBeInTheDocument();
        expect(screen.getByText('Sorry, my link was slow today.')).toBeInTheDocument();
    });

    it('highlights the claim line and no other', () => {
        const { container } = render(excerpt());
        const marks = container.querySelectorAll('mark');
        expect(marks).toHaveLength(1);
        expect(marks[0]).toHaveTextContent('Sorry, my link was slow today.');
    });

    it('shows the speaker and time with each line', () => {
        render(excerpt());
        expect(screen.getByText('Maya, 4:09:')).toBeInTheDocument();
    });

    it('hides the surrounding lines until asked, and toggles them with aria-expanded', () => {
        render(excerpt());
        const toggle = screen.getByRole('button', { name: 'Show conversation around it' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('Welcome, everyone.')).toBeNull();
        expect(screen.queryByText('No problem, let us start.')).toBeNull();

        fireEvent.click(toggle);
        const hide = screen.getByRole('button', { name: 'Hide conversation around it' });
        expect(hide).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('Welcome, everyone.')).toBeInTheDocument();
        expect(screen.getByText('No problem, let us start.')).toBeInTheDocument();

        fireEvent.click(hide);
        expect(screen.getByRole('button', { name: 'Show conversation around it' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('Welcome, everyone.')).toBeNull();
    });

    it('puts the surrounding lines in order around the excerpt', () => {
        const { container } = render(excerpt({ defaultOpen: true }));
        const spoken = [...container.querySelectorAll('li')].map((li) => li.textContent);
        expect(spoken[0]).toContain('Welcome, everyone.');
        expect(spoken[spoken.length - 1]).toContain('No problem, let us start.');
    });

    it('has no toggle when there are no surrounding lines', () => {
        render(excerpt({ before: undefined, after: undefined }));
        expect(screen.queryByRole('button', { name: /conversation around it/ })).toBeNull();
    });

    it('can be controlled with open/onOpenChange and still supports the deprecated isExpanded/defaultExpanded/onToggle', () => {
        const onOpenChange = vi.fn();
        const onToggle = vi.fn();
        const { rerender } = render(excerpt({ open: false, onOpenChange, onToggle }));
        fireEvent.click(screen.getByRole('button', { name: 'Show conversation around it' }));
        expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
        expect(onToggle).toHaveBeenLastCalledWith(true);
        // Controlled: nothing changes until the page says so.
        expect(screen.queryByText('Welcome, everyone.')).toBeNull();
        rerender(excerpt({ open: true, onOpenChange, onToggle }));
        expect(screen.getByText('Welcome, everyone.')).toBeInTheDocument();

        rerender(excerpt({ isExpanded: false, onToggle }));
        expect(screen.queryByText('Welcome, everyone.')).toBeNull();
    });

    it('points its toggle at the lines, whether it starts open or shut', async () => {
        for (const defaultOpen of [false, true]) {
            const { unmount } = render(excerpt({ defaultOpen }));
            await act(async () => {});
            const toggle = screen.getByRole('button', { name: /conversation around it/ });
            expect(document.getElementById(toggle.getAttribute('aria-controls'))).toBe(screen.getByRole('list'));
            unmount();
        }
    });

    it('exposes its open state and actions to an agent', async () => {
        const agent = createAgent();
        render(excerpt());
        const entry = agent.snapshot().find((c) => c.component === 'collapsible');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Show conversation around it');
        expect(entry.open).toBe(false);

        await agent.act({ steps: [{ ref: entry.ref, action: 'open' }] });
        expect(screen.getByText('Welcome, everyone.')).toBeInTheDocument();
        expect(agent.snapshot().find((c) => c.ref === entry.ref).open).toBe(true);
    });

    it('links to the recording at the time, with the span in the address', () => {
        render(excerpt());
        const link = screen.getByRole('link', { name: 'Open recording at 9:09' });
        expect(link).toHaveAttribute('href', 'https://recordings.example/session-12#t=549,556');
    });

    it('names the time it was given instead of working it out', () => {
        render(excerpt({ recording: { ...RECORDING, time: '4:09' } }));
        expect(screen.getByRole('link', { name: 'Open recording at 4:09' })).toBeInTheDocument();
    });

    it('builds a span with or without an end, and keeps an existing fragment', () => {
        expect(recordingHref({ href: 'https://r.example/a', start: 10 })).toBe('https://r.example/a#t=10');
        expect(recordingHref({ href: 'https://r.example/a', start: 10, end: 20 })).toBe('https://r.example/a#t=10,20');
        expect(recordingHref({ href: 'https://r.example/a' })).toBe('https://r.example/a');
    });

    it('leaves the link out when there is no recording', () => {
        render(excerpt({ recording: undefined }));
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('carries a chart as children, with an optional Open recording link', () => {
        render(
            <EvidenceBlock kind="chart" recording={{ href: 'https://recordings.example/session-12' }}>
                <figure aria-label="Engagement by topic">chart</figure>
            </EvidenceBlock>,
        );
        expect(screen.getByRole('heading', { name: 'Evidence' })).toBeInTheDocument();
        expect(screen.getByLabelText('Engagement by topic')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Open recording' })).toHaveAttribute('href', 'https://recordings.example/session-12');
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('a chart with no recording has no link', () => {
        render(<EvidenceBlock kind="chart"><figure>chart</figure></EvidenceBlock>);
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('exports its kinds', () => {
        expect(EVIDENCE_KINDS).toEqual(['excerpt', 'chart']);
    });
});
