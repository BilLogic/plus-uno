import React from 'react';
import { expect, fn, waitFor, within } from 'storybook/test';

import { SESSIONS_DEFAULT_NOW } from '@/flows/toolkit/fixtures.js';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { holdKey, inTestRunner, pressAt, pressKey, pressTwice } from '@/storybook-docs/lib/test-viewport.js';

/**
 * One press does one thing, in the Toolkit's own screens, with real presses: a
 * student's row that opens a pop-up over itself, and a pop-up that closes over
 * the page. `Components/Containers/One press` has the rule on each component.
 */
export default {
    title: 'Components/Containers/One press in the Toolkit',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

const page = () => within(document.body);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** Longer than a double press, so what comes next is a new one. */
const over = () => wait(600);
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const press = async (how, el, twice) => {
    if (how === 'key') el.focus();
    if (twice) await pressTwice(how, 150, ...center(el));
    else if (how === 'key') await pressKey('Enter');
    else await pressAt(...center(el));
};

const onSaveNote = fn(() => Promise.resolve());
const row = () => page().findByRole('button', { name: 'Notes and goals, Iris Calloway' });
const note = () => page().getByRole('textbox', { name: 'Today’s note' });
const student = (act) => ({
    render: () => <div style={{ blockSize: '100vh' }}><SessionFlow initialStage="work-with-students" onSaveNote={onSaveNote} /></div>,
    play: async () => {
        if (!inTestRunner()) return;
        onSaveNote.mockClear();
        const button = await row();
        button.scrollIntoView({ block: 'center' });
        await over();
        await act(button);
        // Past the wait before a note saves.
        await wait(1000);
        expect(page().getAllByRole('dialog'), 'the student stays open').toHaveLength(1);
        expect(note().value, 'nothing is typed in the note').toBe('');
        expect(onSaveNote, 'and nothing is saved').not.toHaveBeenCalled();
        note().focus();
        await pressKey('a');
        expect(note().value, 'typing works').toBe('a');
    },
});
export const StudentByMouse = student((button) => press('mouse', button, true));
export const StudentByTouch = student((button) => press('tap', button, true));
export const StudentByEnter = student((button) => press('key', button, true));
export const StudentEnterHeld = student(async (button) => {
    button.focus();
    await holdKey('Enter', 900);
});

const signUp = (how) => ({
    render: () => <SessionsPage state="open" now={SESSIONS_DEFAULT_NOW} defaultFormat="calendar" view="all" />,
    play: async () => {
        if (!inTestRunner()) return;
        const [slot] = await page().findAllByRole('button', { name: /^Sign up, Westview/ });
        slot.scrollIntoView({ block: 'center' });
        await over();
        await press(how, slot);
        const send = await page().findByRole('button', { name: 'Sign up' });
        await over();
        await press(how, send, true);
        await waitFor(() => expect(page().queryByRole('dialog')).toBeNull());
        await wait(500);
        expect(page().getByRole('button', { name: 'View in schedule' }), 'focus is on the Flag that says so').toHaveFocus();
    },
});
export const SignUpByMouse = signUp('mouse');
export const SignUpByTouch = signUp('tap');
export const SignUpByEnter = signUp('key');
