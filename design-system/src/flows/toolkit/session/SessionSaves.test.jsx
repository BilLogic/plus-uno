import React from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WORKING_RECORDED } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';

/**
 * Saves and drafts in the session view on a slow or failing connection: a
 * save that lands late leaves what is open alone, one that fails after its
 * pop-up closed is told by a Flag, and nothing half written is lost.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const gate = () => {
    const calls = [];
    const send = vi.fn(() => new Promise((resolve, reject) => calls.push({ resolve, reject })));
    const land = (index) => act(async () => calls[index].resolve());
    const fail = (index) => act(async () => calls[index].reject(new Error('offline')));
    return { send, land, fail };
};

const start = async (props) => {
    const user = userEvent.setup();
    render(
        <div style={{ blockSize: '100vh' }}>
            <SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} {...props} />
        </div>
    );
    await screen.findByRole('heading', { level: 1, name: 'Work with students' });
    return user;
};
const open = async (user, name) => {
    await user.click(screen.getByRole('button', { name: `Notes and goals, ${name}` }));
    return screen.findByRole('dialog', { name });
};
const close = (user, dialog) => user.click(within(dialog).getByRole('button', { name: 'Close' }));
const menu = async (user, dialog, item) => {
    await user.click(within(dialog).getByRole('button', { name: 'More' }));
    await user.click(await screen.findByRole('menuitem', { name: item }));
};
const sendLeft = async (user, name) => {
    await menu(user, await open(user, name), 'Report a roster change');
    const report = screen.getByRole('dialog', { name: `Report a roster change: ${name}` });
    await user.click(within(report).getByRole('radio', { name: 'Left the school' }));
    await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
    return report;
};
const flag = (text) => screen.findByText(text);

describe('Flows › Toolkit › Session view › Saves', () => {
    it('a report that lands late leaves the next student’s pop-up open, with what was typed', async () => {
        const host = gate();
        const user = await start({ onSendReport: host.send });
        await close(user, await sendLeft(user, 'Lena Duarte'));
        const next = await open(user, 'Iris Calloway');
        const note = within(next).getByRole('textbox', { name: 'Today’s note' });
        await user.type(note, 'Half a thought');
        await host.land(0);
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
        expect(note).toHaveValue('Half a thought');
        // The confirmation waits for the pop-up to close, so it never names one student over another.
        expect(screen.queryByText('Sent to Sam R.')).toBeNull();
        await close(user, next);
        expect(await flag('Sent to Sam R.')).toBeInTheDocument();
    });

    it('a report that fails after its pop-up closed raises a Flag with Try again, and keeps the report', async () => {
        const host = gate();
        const user = await start({ onSendReport: host.send });
        await close(user, await sendLeft(user, 'Lena Duarte'));
        await host.fail(0);
        expect(await flag('Lena’s report wasn’t sent')).toBeInTheDocument();

        const again = await open(user, 'Lena Duarte');
        expect(screen.queryByText('Lena’s report wasn’t sent')).toBeNull();
        await menu(user, again, 'Report a roster change');
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        expect(within(report).getByRole('radio', { name: 'Left the school' })).toHaveAttribute('aria-checked', 'true');
        expect(within(report).getByText('Report wasn’t sent')).toBeInTheDocument();
        await close(user, report);

        await user.click(screen.getByRole('button', { name: 'Try again' }));
        expect(host.send).toHaveBeenCalledTimes(2);
        await host.land(1);
        expect(await flag('Sent to Sam R.')).toBeInTheDocument();
        expect(screen.queryByText('Lena’s report wasn’t sent')).toBeNull();
    });

    it('a note that fails after its pop-up closed is told, and opened again it says so', async () => {
        const host = gate();
        const user = await start({ onSaveNote: host.send });
        const dialog = await open(user, 'Iris Calloway');
        await user.type(within(dialog).getByRole('textbox', { name: 'Today’s note' }), 'Added fractions');
        await close(user, dialog);
        await waitFor(() => expect(host.send).toHaveBeenCalledTimes(1));
        await host.fail(0);
        expect(await flag('Iris’s note didn’t save')).toBeInTheDocument();
        const again = await open(user, 'Iris Calloway');
        expect(within(again).getByRole('textbox', { name: 'Today’s note' })).toHaveValue('Added fractions');
        expect(within(again).getByText(/Didn’t save/)).toBeInTheDocument();
    });

    it('two saves of one note go one at a time, newest last', async () => {
        const host = gate();
        const user = await start({ onSaveNote: host.send });
        const dialog = await open(user, 'Iris Calloway');
        const note = within(dialog).getByRole('textbox', { name: 'Today’s note' });
        await user.type(note, 'One');
        await waitFor(() => expect(host.send).toHaveBeenCalledTimes(1), { timeout: 3000 });
        await user.type(note, ' two');
        await close(user, dialog);
        expect(host.send).toHaveBeenCalledTimes(1);
        await host.land(0);
        await waitFor(() => expect(host.send).toHaveBeenCalledTimes(2));
        expect(host.send.mock.calls[1]).toEqual(['iris-calloway', 'One two']);
    });

    it('Undo on a preferred name is sent to everyone', async () => {
        const save = vi.fn();
        const user = await start({ onSavePreferredName: save });
        await menu(user, await open(user, 'Iris Calloway'), 'Edit preferred name');
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy{Enter}');
        await user.click(await screen.findByRole('button', { name: 'Undo' }));
        expect(save.mock.calls).toEqual([['iris-calloway', 'Izzy'], ['iris-calloway', 'Iris']]);
    });

    it('the Enter that finishes a composed word does not save the name', async () => {
        const save = vi.fn();
        const user = await start({ onSavePreferredName: save });
        await menu(user, await open(user, 'Iris Calloway'), 'Edit preferred name');
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izz');
        act(() => {
            field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
        });
        expect(save).not.toHaveBeenCalled();
    });

    it('while a report is on its way, Not now takes no press and Send is not sent twice', async () => {
        const host = gate();
        const user = await start({ onSendReport: host.send });
        const report = await sendLeft(user, 'Lena Duarte');
        expect(within(report).getByRole('button', { name: 'Not now' })).toBeDisabled();
        await close(user, report);
        const dialog = await open(user, 'Lena Duarte');
        await menu(user, dialog, 'Report a roster change');
        await user.click(screen.getByRole('button', { name: /Send to Sam R\./ }));
        expect(host.send).toHaveBeenCalledTimes(1);
    });

    it('closing a check-in keeps the answers and the step reached', async () => {
        const user = await start({});
        const dialog = await open(user, 'Iris Calloway');
        await user.click(within(dialog).getByRole('button', { name: 'Start goal check-in' }));
        const field = () => screen.getByLabelText('Progress goal, skills a week');
        await user.clear(field());
        await user.type(field(), '4');
        await new Promise((resolve) => setTimeout(resolve, 600));
        await user.click(screen.getByRole('button', { name: 'Next' }));
        await user.click(screen.getByRole('button', { name: 'Close check-in' }));
        await close(user, screen.getByRole('dialog', { name: 'Iris Calloway' }));
        const again = await open(user, 'Iris Calloway');
        await new Promise((resolve) => setTimeout(resolve, 600));
        await user.click(within(again).getByRole('button', { name: 'Start goal check-in' }));
        expect(screen.getByRole('heading', { level: 2, name: /minutes/ })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Back' }));
        expect(field()).toHaveDisplayValue('4');
    });
});
