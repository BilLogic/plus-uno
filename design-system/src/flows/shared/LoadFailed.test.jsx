import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { LoadFailed } from './LoadFailed';
import { LoadStatus } from './LoadStatus';

/** A page with one titled part whose load fails, loads again and then answers. */
const Part = ({ answer = 'ready', first = 'error' }) => {
    const [status, setStatus] = useState(first);
    return (
        <main>
            <h1>Page</h1>
            <section>
                <h2>Part</h2>
                <LoadStatus status={status} loading="Loading rows…" loaded="Rows loaded" />
                {status === 'error' ? <LoadFailed header="Rows didn’t load" description="Try again." onRetry={() => setStatus('loading')} /> : null}
                {status === 'loading' ? <button type="button" onClick={() => setStatus(answer)}>Answer</button> : null}
            </section>
        </main>
    );
};

describe('a load that failed', () => {
    it('is announced, and Try again leaves focus on the title above it', async () => {
        const user = userEvent.setup();
        render(<Part />);
        expect(screen.getByRole('alert')).toHaveTextContent('Rows didn’t load');
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Part' })));
        expect(screen.getByRole('status')).toHaveTextContent('Loading rows…');
        await user.click(screen.getByRole('button', { name: 'Answer' }));
        expect(screen.getByRole('status')).toHaveTextContent('Rows loaded');
    });

    it('never says it loaded when it fails again', async () => {
        const user = userEvent.setup();
        render(<Part first="loading" answer="error" />);
        await user.click(screen.getByRole('button', { name: 'Answer' }));
        expect(screen.getByRole('status')).toHaveTextContent('');
        expect(screen.getByRole('status').textContent).toBe('');
    });
});

/** A record page: nothing titled above its failure, and its title comes with the record. */
const Record = ({ answer }) => {
    const [status, setStatus] = useState('error');
    return (
        <main>
            {status === 'error' ? <LoadFailed header="Record didn’t load" description="Try again." onRetry={() => setStatus(answer)} /> : null}
            {status === 'loading' ? <button type="button" onClick={() => setStatus('ready')}>Answer</button> : null}
            {status === 'ready' ? <h1>Ada Park</h1> : null}
        </main>
    );
};

describe('a failed load with no title above it', () => {
    it('leaves focus on the title that arrives with the record', async () => {
        const user = userEvent.setup();
        render(<Record answer="ready" />);
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Ada Park' })));
    });

    it('borrows no part of the page while the title is still loading', async () => {
        const user = userEvent.setup();
        render(<Record answer="loading" />);
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        expect(document.activeElement).toBe(document.body);
        expect(document.querySelector('[data-borrowed-focus]')).toBeNull();
    });
});
