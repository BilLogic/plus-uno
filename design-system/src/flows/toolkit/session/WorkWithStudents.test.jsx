import React, { useState } from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/components';

import { PEAK_ROSTER, WORKING_RECORDED } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import useSessionView from './useSessionView.js';

/**
 * Work with students in the session view: the session's students in one
 * table, what the tutor records kept with the session across stages,
 * sessions and Save and exit, and carried into Reflect's Session information.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const renderFlow = (props = {}) => render(
    <div style={{ blockSize: '100vh' }}>
        <SessionFlow initialStage="work-with-students" {...props} />
    </div>
);

/** A host that keeps the sessions, as the app does, and shows Open session while the view is closed. */
const Host = () => {
    const view = useSessionView();
    const [open, setOpen] = useState(true);
    return open
        ? <SessionFlow view={view} onLeave={() => setOpen(false)} />
        : <Button text="Open session" onClick={() => setOpen(true)} />;
};

const nav = () => screen.getByRole('navigation', { name: 'Main' });
const stage = (name) => within(within(nav()).getByRole('list', { name: 'Session stages' }))
    .getByRole('button', { name: new RegExp(`^${name}`) });
const footer = () => screen.getByRole('group', { name: 'Session stages' });
const title = (name) => screen.findByRole('heading', { level: 1, name });
const attendance = (name) => screen.getByRole('button', { name: new RegExp(`^Attendance for ${name}`) });
const engagement = (name) => screen.getByRole('button', { name: new RegExp(`^Engagement for ${name}`) });
const pick = async (user, trigger, value) => {
    await user.click(trigger);
    await user.click(await screen.findByRole('menuitem', { name: value }));
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
};
const switchTo = async (user, name) => {
    await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
    await user.click(await screen.findByRole('menuitem', { name }));
};

describe('Flows › Toolkit › Session view › Work with students', () => {
    it('lists the session\'s students with nothing recorded yet, under a hidden Students heading', async () => {
        renderFlow();
        await title('Work with students');
        expect(screen.getByRole('heading', { level: 2, name: 'Students' }).closest('.visually-hidden, [class*="hidden"]')).not.toBeNull();
        const table = screen.getByRole('table', { name: 'Students' });
        expect(within(table).getAllByRole('row')).toHaveLength(6);
        expect(attendance('Iris Calloway')).toHaveAccessibleName('Attendance for Iris Calloway: Not set');
        expect(within(footer()).getByRole('button', { name: 'Back: Get ready' })).toBeInTheDocument();
        expect(within(footer()).getByRole('button', { name: 'Next: Reflect' })).toBeInTheDocument();
    });

    it('lists Westview\'s own student', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Work with students');
        await switchTo(user, 'Westview K-8 · Mr. Okafor · today 2:15');
        await title('Get ready');
        await user.click(stage('Work with students'));
        await title('Work with students');
        expect(attendance('Omar Aziz')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Attendance for Iris Calloway/ })).toBeNull();
    });

    it('keeps what is recorded across stages, sessions and Save and exit', async () => {
        const user = userEvent.setup();
        render(<div style={{ blockSize: '100vh' }}><Host /></div>);
        await title('Get ready');
        await user.click(within(footer()).getByRole('button', { name: 'Next: Work with students' }));
        await title('Work with students');
        await pick(user, attendance('Wren Haddad'), 'Late');
        await pick(user, engagement('Wren Haddad'), 'Fully engaged');

        await user.click(within(footer()).getByRole('button', { name: 'Back: Get ready' }));
        await title('Get ready');
        await user.click(stage('Work with students'));
        await title('Work with students');
        expect(attendance('Wren Haddad')).toHaveAccessibleName('Attendance for Wren Haddad: Late');

        await switchTo(user, 'Westview K-8 · Mr. Okafor · today 2:15');
        await title('Get ready');
        await switchTo(user, 'Lincoln Middle · Ms. Whitaker · today 3:30');
        await title('Work with students');
        expect(engagement('Wren Haddad')).toHaveAccessibleName('Engagement for Wren Haddad: Fully engaged');

        await user.click(within(footer()).getByRole('link', { name: 'Save and exit' }));
        await user.click(screen.getByRole('button', { name: 'Open session' }));
        await title('Work with students');
        expect(attendance('Wren Haddad')).toHaveAccessibleName('Attendance for Wren Haddad: Late');
    });

    it('carries what is recorded into Reflect\'s Session information, leaving unset students unset', async () => {
        const user = userEvent.setup();
        renderFlow({ initialRecorded: WORKING_RECORDED });
        await title('Work with students');
        await user.click(within(footer()).getByRole('button', { name: 'Next: Reflect' }));
        await title('Session information');
        expect(screen.getByText('2 present · 1 late · 1 absent')).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: 'Attendance for Iris Calloway' })).toHaveTextContent('Present');
        expect(screen.getByRole('combobox', { name: 'Engagement for Iris Calloway' })).toHaveTextContent('Partially engaged');
        expect(screen.getByRole('combobox', { name: 'Attendance for Wren Haddad' })).not.toHaveTextContent(/Present|Late|Absent/);
    });

    it('takes a roster, a loading or failed load, and hands a student to Notes and goals', async () => {
        const user = userEvent.setup();
        const onOpenStudent = vi.fn();
        const onRetryRoster = vi.fn();
        const { unmount } = renderFlow({ roster: PEAK_ROSTER, onOpenStudent });
        await title('Work with students');
        expect(within(screen.getByRole('table', { name: 'Students' })).getAllByRole('row')).toHaveLength(12);
        await user.click(screen.getByRole('button', { name: 'Notes and goals, Callum Pierce' }));
        expect(onOpenStudent).toHaveBeenCalledWith(expect.objectContaining({ id: 'callum-pierce' }));
        unmount();

        renderFlow({ rosterStatus: 'error', onRetryRoster });
        await title('Work with students');
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetryRoster).toHaveBeenCalledTimes(1);
    });
});
