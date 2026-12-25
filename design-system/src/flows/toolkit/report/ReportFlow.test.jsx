import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { REPORT_SESSION, WESTVIEW_CLASS } from '../fixtures.js';
import ReportFlow from './ReportFlow.jsx';

/** The session switcher names the session reported on, even one that is not among today's. */
afterEach(() => {
    cleanup();
});

describe('ReportFlow, the session switcher', () => {
    it('adds a session that is not among the options, and selects it', async () => {
        const session = {
            ...REPORT_SESSION,
            id: 'westview-k-8-nov-9',
            school: WESTVIEW_CLASS.school,
            teacher: WESTVIEW_CLASS.teacher,
            date: 'Mon, Nov 9',
            startLabel: 'Mon Nov 9 2:15',
        };
        render(<ReportFlow session={session} />);
        await screen.findByRole('heading', { level: 1, name: 'Report what happened' });
        expect(screen.getByRole('button', { name: /^Switch session: / }))
            .toHaveAccessibleName('Switch session: Mon Nov 9 2:15 · Mr. Okafor');
    });

    it('says who receives the report and that it cannot be edited after submitting', async () => {
        render(<ReportFlow />);
        await screen.findByRole('heading', { level: 1, name: 'Report what happened' });
        expect(screen.getByText('This goes to Sam R. You can’t edit it after you submit.')).toBeInTheDocument();

        cleanup();
        render(<ReportFlow session={{ ...REPORT_SESSION, supervisor: { name: 'Alex Chen' } }} />);
        await screen.findByRole('heading', { level: 1, name: 'Report what happened' });
        expect(screen.getByText('This goes to Alex Chen. You can’t edit it after you submit.')).toBeInTheDocument();
    });
});
