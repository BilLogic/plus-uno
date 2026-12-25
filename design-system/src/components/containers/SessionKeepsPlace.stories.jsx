import React, { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import useSessionView from '@/flows/toolkit/session/useSessionView.js';
import { TODAYS_SESSIONS, WALK_IN } from '@/flows/toolkit/fixtures.js';

/** A tutor keeps their place in a live session when a button, a prompt or a step goes. */
export default {
    title: 'Components/Containers/Keeping a place in a live session',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const page = () => within(document.body);
const enter = async (el) => {
    el.focus();
    await userEvent.keyboard('{Enter}');
};
const working = (props) => <SessionFlow initialStage="work-with-students" {...props} />;

const Retrying = () => {
    const [rosterStatus, setStatus] = useState('error');
    return working({ rosterStatus, onRetryRoster: () => { setStatus('loading'); setTimeout(() => setStatus('ready'), 400); } });
};

export const RosterTriedAgain = {
    render: () => <Retrying />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter(await canvas.findByRole('button', { name: 'Try again' }));
        const inList = () => expect(canvas.getByTestId('student-rows').contains(document.activeElement)).toBe(true);
        await wait(100);
        await inList();
        await wait(600);
        await inList();
    },
};

export const PressOutsideNeedHelp = {
    render: () => working(),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const help = await canvas.findByRole('button', { name: 'Need help?' });
        await userEvent.click(help);
        await page().findByRole('dialog', { name: 'Need help?' });
        await userEvent.click(canvas.getByRole('heading', { level: 1 }));
        await wait(300);
        await expect(help).toHaveFocus();
    },
};

export const NoteTriedAgain = {
    render: () => working({ fails: ['note'] }),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click((await canvas.findAllByRole('button', { name: /^Notes and goals, / }))[0]);
        const dialog = within(await page().findByRole('dialog'));
        const note = dialog.getByRole('textbox');
        await userEvent.type(note, 'Worked well today.');
        await enter(await dialog.findByRole('button', { name: 'Try again' }, { timeout: 8000 }));
        await waitFor(() => expect(dialog.queryByRole('button', { name: 'Try again' })).toBeNull(), { timeout: 8000 });
        await expect(note).toHaveFocus();
    },
};

export const MenuOpenAsGetReadyEnds = {
    render: () => <SessionFlow initialStage="get-ready" />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const box of await canvas.findAllByRole('checkbox')) if (!box.checked) await userEvent.click(box);
        await userEvent.click(canvas.getByRole('button', { name: /^Switch session/ }));
        await wait(1200);
        await expect(canvas.queryByRole('heading', { level: 1, name: 'Work with students' })).toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Work with students' })).toHaveFocus(), { timeout: 4000 });
    },
};

const student = (id) => ({ id, name: 'Lena Ray', firstName: 'Lena', initials: 'LR', goalStatus: 'To set' });
const TWINS = [student('lena-one'), student('lena-two')];

/** Saves a preferred name for one student, leaving its Flag and Undo. */
const rename = async (canvas, button, index) => {
    await userEvent.click((await canvas.findAllByRole('button', { name: button }))[index]);
    const dialog = within(await page().findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: /^More/ }));
    await userEvent.click(await page().findByRole('menuitem', { name: 'Edit preferred name' }));
    const field = await dialog.findByRole('textbox', { name: /preferred name/i });
    await userEvent.clear(field);
    await userEvent.type(field, 'Lee{Enter}');
    await page().findByText('Preferred name saved', {}, { timeout: 8000 });
    await waitFor(() => expect(page().queryByRole('dialog')).toBeNull());
};

export const UndoWithTwoOfOneName = {
    render: () => working({ roster: TWINS }),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await rename(canvas, 'Notes and goals, Lena Ray', 1);
        await enter(await page().findByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(canvas.getAllByRole('button', { name: 'Notes and goals, Lena Ray' })[1]).toHaveFocus());
    },
};

export const UndoFromAnotherSession = {
    render: () => working(),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // The other session has other students, so the renamed one's row is not there to go back to.
        await rename(canvas, /^Notes and goals, /, 0);
        await userEvent.click(canvas.getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page().findByRole('menuitem', { name: '2:15 PM · Mr. Okafor' }));
        await enter(await page().findByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(canvas.getByRole('heading', { level: 1 })).toHaveFocus());
    },
};

const SettledElsewhere = () => {
    // The host holds the session, so someone else can answer the prompt.
    const store = useSessionView({ [TODAYS_SESSIONS[0].id]: { stage: 'work-with-students' } });
    useEffect(() => {
        const settle = () => store.answerWalkIn(TODAYS_SESSIONS[0].id, WALK_IN.student.id, 'Not sure');
        document.addEventListener('page-settles', settle);
        return () => document.removeEventListener('page-settles', settle);
    }, [store]);
    return <SessionFlow session={TODAYS_SESSIONS[0]} view={store} walkIns={[WALK_IN]} />;
};

export const WalkInSettledElsewhere = {
    render: () => <SettledElsewhere />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        (await canvas.findByRole('button', { name: 'Not sure' })).focus();
        document.dispatchEvent(new Event('page-settles'));
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Not sure' })).toBeNull());
        await waitFor(() => expect(document.activeElement.closest('[data-roster-tag]')).not.toBeNull());
    },
};
