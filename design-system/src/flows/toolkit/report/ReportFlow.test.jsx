import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ReportFlow from './ReportFlow.jsx';

/** Report what happened tells the caller, through `onSubmitted`, when a complete Submit sends it. */
afterEach(() => {
    cleanup();
});

describe('ReportFlow, sending', () => {
    it('calls onSubmitted once a complete Submit opens the confirmation, and not on a Submit with gaps', async () => {
        const user = userEvent.setup();
        const onSubmitted = vi.fn();
        const { unmount } = render(<ReportFlow onSubmitted={onSubmitted} />);
        await user.click(await screen.findByRole('button', { name: 'Submit' }));
        expect(onSubmitted).not.toHaveBeenCalled();
        unmount();

        render(
            <ReportFlow
                initialAnswers={{ reasons: ['Schedule conflict'], whatHappened: 'The class moved to an assembly.', hasRecording: 'no' }}
                onSubmitted={onSubmitted}
            />,
        );
        await user.click(await screen.findByRole('button', { name: 'Submit' }));
        expect(await screen.findByRole('dialog')).toBeInTheDocument();
        expect(onSubmitted).toHaveBeenCalledTimes(1);
    });
});
