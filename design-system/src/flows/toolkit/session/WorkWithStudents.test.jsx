import React, { useState } from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/components';

import { PEAK_ROSTER, WORKING_RECORDED } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import { attendanceOf, engagementOf, pick as pickIn } from './studentRowsTesting.js';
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
const attendance = (name) => attendanceOf(screen, name);
const engagement = (name) => engagementOf(screen, name);
const pick = (user, trigger, value) => pickIn(user, screen, trigger, value);
/** Picks a value in one of Reflect's Session information selects. */
const choose = async (user, field, option) => {
    await user.click(screen.getByRole('combobox', { name: field }));
    await user.click(await screen.findByRole('option', { name: option }));
};
const switchTo = async (user, name) => {
    await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
    await user.click(await screen.findByRole('menuitem', { name }));
};

describe('Flows › Toolkit › Session view › Work with students', () => {
    it('lists the session\'s students with nothing recorded yet, under a hidden Students heading', async () => {
        renderFlow();
        await title('Work with students');
        const table = screen.getByRole('table', { name: 'Students' });
        expect(table.closest('section')).toContainElement(screen.getByRole('heading', { level: 2, name: 'Students' }));
        expect(within(table).getAllByRole('row')).toHaveLength(6);
        expect(attendance('Iris Calloway')).toHaveAccessibleName('Attendance for Iris Calloway: Not set');
        expect(within(footer()).getByRole('button', { name: 'Back: Get ready' })).toBeInTheDocument();
        expect(within(footer()).getByRole('button', { name: 'Next: Reflect' })).toBeInTheDocument();
    });

    it('lists Westview\'s own student', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Work with students');
        await switchTo(user, 'Westview K-8 · Mr. Okafor · today 2:15 PM');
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

        await switchTo(user, 'Westview K-8 · Mr. Okafor · today 2:15 PM');
        await title('Get ready');
        await switchTo(user, 'Lincoln Middle · Ms. Whitaker · today 3:30 PM');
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

    it('carries a change made in Work with students into Reflect after a Reflect draft exists', async () => {
        const user = userEvent.setup();
        renderFlow({ initialRecorded: WORKING_RECORDED });
        await title('Work with students');
        await user.click(stage('Reflect'));
        await title('Session information');
        // A draft now exists: the tutor changed something in Reflect.
        await user.click(screen.getByRole('switch', { name: 'I did not record this session' }));

        await user.click(stage('Work with students'));
        await title('Work with students');
        await pick(user, attendance('Wren Haddad'), 'Present');
        await pick(user, engagement('Wren Haddad'), 'Not engaged');

        await user.click(stage('Reflect'));
        await title('Session information');
        expect(screen.getByRole('combobox', { name: 'Attendance for Wren Haddad' })).toHaveTextContent('Present');
        expect(screen.getByRole('combobox', { name: 'Engagement for Wren Haddad' })).toHaveTextContent('Not engaged');
        expect(screen.getByRole('switch', { name: 'I did not record this session' }), 'the rest of the draft is kept').toBeChecked();
    });

    it('carries a change made in Reflect\'s Session information back to Work with students', async () => {
        const user = userEvent.setup();
        renderFlow({ initialRecorded: WORKING_RECORDED });
        await title('Work with students');
        await user.click(within(footer()).getByRole('button', { name: 'Next: Reflect' }));
        await title('Session information');
        await choose(user, 'Attendance for Wren Haddad', 'Late');
        await choose(user, 'Engagement for Wren Haddad', 'Fully engaged');
        await choose(user, 'Attendance for Iris Calloway', 'Absent');

        await user.click(stage('Work with students'));
        await title('Work with students');
        expect(attendance('Wren Haddad')).toHaveAccessibleName('Attendance for Wren Haddad: Late');
        expect(engagement('Wren Haddad')).toHaveAccessibleName('Engagement for Wren Haddad: Fully engaged');
        expect(attendance('Iris Calloway')).toHaveAccessibleName('Attendance for Iris Calloway: Absent');
        expect(engagement('Iris Calloway')).toBeNull();
    });

    it('takes a roster, a loading or failed load, and hands a student to Notes and goals', async () => {
        const user = userEvent.setup();
        const onOpenStudent = vi.fn();
        const onRetryRoster = vi.fn();
        const { unmount } = renderFlow({ roster: PEAK_ROSTER, onOpenStudent });
        await title('Work with students');
        expect(within(screen.getByRole('table', { name: 'Students' })).getAllByRole('row')).toHaveLength(12);
        await user.click(screen.getByRole('button', { name: 'Notes and goals, Isla Grant' }));
        expect(onOpenStudent).toHaveBeenCalledWith(expect.objectContaining({ id: 'isla-grant' }));
        unmount();

        renderFlow({ rosterStatus: 'error', onRetryRoster });
        await title('Work with students');
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetryRoster).toHaveBeenCalledTimes(1);
    });
});
