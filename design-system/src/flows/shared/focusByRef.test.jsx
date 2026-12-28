import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { UnexcusedModal } from '../admin/sessions/ApprovalsTable.jsx';
import { CALL_OFFS } from '../admin/sessions/fixtures.js';
import CancelSessionModal from '../admin/session-view/CancelSessionModal.jsx';
import { BEFORE_ID } from '../admin/session-view/sessionViewFixtures.js';
import { SESSIONS } from '../admin/sessions/scheduleFixtures.js';
import CallOffModal from '../toolkit/sessions/CallOffModal.jsx';

/** What had focus goes away while a Modal is open: focus moves to the footer button that leads out. */
const footerButton = (name) => screen.getAllByRole('button', { name }).find((b) => b.classList.contains('plus-dialog-button'));

describe('focus moves to the way out of a Modal', () => {
    it('Cancel session: to Close once the session starts', async () => {
        const session = SESSIONS.find((s) => s.id === BEFORE_ID);
        const { rerender } = render(<CancelSessionModal session={session} show />);
        rerender(<CancelSessionModal session={session} show hasStarted />);
        await waitFor(() => expect(footerButton('Close')).toHaveFocus());
    });

    it('Call off: to Close once the school cancels the session', async () => {
        const session = { id: 'one', school: 'Garfield Middle', date: '2026-10-01', time: '2:10 PM' };
        const { rerender } = render(<CallOffModal session={session} show />);
        rerender(<CallOffModal session={session} show canceled="The school canceled it." />);
        await waitFor(() => expect(footerButton('Close')).toHaveFocus());
    });

    it('Unexcused: to the way back once none are left to decide', async () => {
        const request = CALL_OFFS[0];
        const { rerender } = render(<UnexcusedModal requests={[request]} onCancel={vi.fn()} />);
        rerender(<UnexcusedModal requests={[]} gone={[request]} onCancel={vi.fn()} />);
        await waitFor(() => expect(footerButton(/back/i)).toHaveFocus());
    });
});
