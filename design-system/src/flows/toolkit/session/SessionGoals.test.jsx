import React, { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { Button } from '@/components';

import { WORKING_RECORDED } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import useSessionView from './useSessionView.js';

/**
 * The goal check-in in the session view: Start goal check-in switches the
 * open pop-up, Finish returns to its Goals tab and turns the row's Goals tag
 * to Checked, and what the check-in set is kept with the session.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** A host that keeps the sessions, as the app does, and shows Open session while the view is closed. */
const Host = () => {
    const view = useSessionView({ 'lincoln-middle-nov-18': { stage: 'work-with-students', recorded: WORKING_RECORDED } });
    const [open, setOpen] = useState(true);
    return open
        ? <SessionFlow view={view} onLeave={() => setOpen(false)} />
        : <Button text="Open session" onClick={() => setOpen(true)} />;
};

const title = (name) => screen.findByRole('heading', { level: 1, name });
// The row is read behind an open pop-up too, where the page is hidden from assistive technology and still seen.
const goalTag = (name) => within(screen.getByRole('row', { name: new RegExp(name), hidden: true })).getByText(/To set|Check due|Update due|Checked/);
const open = async (user, name) => {
    await user.click(screen.getByRole('button', { name: `Notes and goals, ${name}` }));
    return screen.findByRole('dialog', { name });
};
const press = (user, name) => user.click(screen.getByRole('button', { name }));

/** Runs Tobias's check cycle from his pop-up to Finish. */
const checkTobias = async (user) => {
    await open(user, 'Tobias Kerr');
    await press(user, 'Start goal check-in');
    await press(user, 'Next');
    await press(user, 'Finish goal check-in');
};

describe('Flows › Toolkit › Session view › Goal check-in', () => {
    it('marks the student Checked on the row and in the pop-up header after Finish', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} /></div>);
        await title('Work with students');
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Check due');

        await checkTobias(user);
        const dialog = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(within(dialog).getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
        expect(within(dialog).getByText('Checked').closest('.plus-status')).toHaveClass('plus-status--success');
        expect(within(dialog).getByRole('button', { name: 'Edit goals' })).toBeInTheDocument();

        await press(user, 'Close');
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(goalTag('Tobias Kerr').closest('.plus-status')).toHaveClass('plus-status--success');
    });

    it('keeps the check-in with the session after Save and exit', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><Host /></div>);
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await press(user, 'Start goal check-in');
        await press(user, 'Increase Progress goal, skills a week');
        await press(user, 'Next');
        await press(user, 'Next');
        await user.click(within(dialog).getByRole('combobox', { name: 'If I…' }));
        await user.click(await screen.findByRole('option', { name: 'feel tired or low on energy' }));
        await user.click(within(dialog).getByRole('combobox', { name: 'Then I will…' }));
        await user.click(await screen.findByRole('option', { name: 'take a short break, then come back to it' }));
        await press(user, 'Finish goal check-in');
        await press(user, 'Close');

        await user.click(screen.getByRole('button', { name: 'Save and exit' }));
        await press(user, 'Open session');
        await title('Work with students');
        expect(goalTag('Iris Calloway')).toHaveTextContent('Checked');
        const again = await open(user, 'Iris Calloway');
        await user.click(within(again).getByRole('tab', { name: 'Goals' }));
        expect(within(again).getByText('Goal this week: 3 skills')).toBeInTheDocument();
        expect(within(again).getByText('If Iris feels tired or low on energy, then Iris will take a short break, then come back to it.')).toBeInTheDocument();
    });

    it('hides the share message for the rest of the session view once Don’t show again is pressed', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><SessionFlow initialStage="work-with-students" /></div>);
        await title('Work with students');
        await open(user, 'Iris Calloway');
        await press(user, 'Start goal check-in');
        await press(user, "Don't show again");
        await press(user, 'Close check-in');
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
        await press(user, 'Close');

        await open(user, 'Tobias Kerr');
        await press(user, 'Start goal check-in');
        expect(screen.getByRole('heading', { level: 2, name: 'Your progress goal' })).toBeInTheDocument();
        expect(screen.queryByText(/Share your screen now/)).toBeNull();
    });

    it('un-checks a checked student on the row and in the pop-up header while editing goals', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} /></div>);
        await title('Work with students');
        await checkTobias(user);

        const dialog = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(within(dialog).getByText('Checked')).toBeInTheDocument();

        await press(user, 'Edit goals');
        const checkin = screen.getByRole('dialog', { name: 'Tobias K.' });
        expect(within(checkin).getByRole('textbox', { name: 'Progress goal, skills a week' })).toBeInTheDocument();
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Check due');
    });

    it('returns the student to Checked with the edited update kept after saving', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} /></div>);
        await title('Work with students');
        await checkTobias(user);

        const dialog = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(within(dialog).getByText('Checked')).toBeInTheDocument();

        await press(user, 'Edit goals');
        const checkin = screen.getByRole('dialog', { name: 'Tobias K.' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Check due');

        await press(user, 'Increase Progress goal, skills a week');
        await press(user, 'Next');
        await press(user, 'Finish goal check-in');

        const saved = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(within(saved).getByText('Checked')).toBeInTheDocument();
        expect(within(saved).getByText('Goal this week: 4 skills')).toBeInTheDocument();

        await press(user, 'Close');
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
    });

    it('keeps the earlier update and returns the student to Checked on leaving without saving', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} /></div>);
        await title('Work with students');
        await checkTobias(user);

        const dialog = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(within(dialog).getByText('Checked')).toBeInTheDocument();

        // 1. Leaving via the check-in's own way out (Back)
        await press(user, 'Edit goals');
        let checkin = screen.getByRole('dialog', { name: 'Tobias K.' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Check due');

        await press(user, 'Increase Progress goal, skills a week');
        await press(user, 'Back');

        const left = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(within(left).getByText('Checked')).toBeInTheDocument();
        expect(within(left).getByText('Goal this week: 3 skills')).toBeInTheDocument();

        // 2. Leaving via Close in the check-in header
        await press(user, 'Edit goals');
        checkin = screen.getByRole('dialog', { name: 'Tobias K.' });
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Check due');

        await press(user, 'Increase Progress goal, skills a week');
        await press(user, 'Close check-in');

        const leftByClose = screen.getByRole('dialog', { name: 'Tobias Kerr' });
        expect(within(leftByClose).getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
        expect(within(leftByClose).getByRole('button', { name: 'Edit goals' })).toHaveFocus();
        expect(goalTag('Tobias Kerr')).toHaveTextContent('Checked');
        expect(within(leftByClose).getByText('Checked')).toBeInTheDocument();
        expect(within(leftByClose).getByText('Goal this week: 3 skills')).toBeInTheDocument();

        // Close outside the check-in closes the pop-up
        await press(user, 'Close');
        expect(screen.queryByRole('dialog')).toBeNull();
        const reopened = await open(user, 'Tobias Kerr');
        expect(within(reopened).getByText('Checked')).toBeInTheDocument();
        await user.click(within(reopened).getByRole('tab', { name: 'Goals' }));
        expect(within(reopened).getByText('Goal this week: 3 skills')).toBeInTheDocument();
    });
});
