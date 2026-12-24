import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { askPerson } from '@/components';
import CallOffsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { CALL_OFFS } from '@/flows/admin/sessions/fixtures.js';
import { SESSIONS_DEFAULT_NOW } from '@/flows/toolkit/fixtures.js';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { startAgentBridge } from '@/lib/agentBridge';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import { inTestRunner, pressKey } from '@/storybook-docs/lib/test-viewport.js';

/**
 * An agent beside a person on the real Screens: Undo undoes, a note being
 * written stays the tutor's, and a button that has gone was not pressed.
 * Tagged !dev so the Storybook tests run them and the sidebar leaves the page out.
 */
export default {
    title: 'Components/Containers/Agent on the Screens',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

const FILL_IN = 'Take session, Lincoln Middle, Fri, Nov 20';
const NEXT_FILL_IN = 'Take session, Roosevelt Middle, Wed, Nov 25';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const page = () => within(document.body);
const step = async (ref, action, args = []) => {
    const { ok, error, steps } = await window.agent.act({ steps: [{ ref, action, args }] });
    return { ok, said: error?.message ?? steps[0]?.result };
};
const type = async (text) => { for (const key of text) await pressKey(key === ' ' ? 'Space' : key); };

/** Runs `steps` with a bridge that asks: a test browser says a program drives it, so nobody would be asked. */
const withPerson = async (steps) => {
    const ofPage = window.agent;
    delete window.agent;
    startAgentBridge({ ask: askPerson, isPersonThere: () => true });
    try {
        await steps();
    } finally {
        window.agent = ofPage;
    }
};
/** Answers the question with Allow, `meanwhile` having happened while it was up. */
const allow = async (reply, meanwhile = () => {}) => {
    const question = await page().findByRole('alertdialog');
    await readQuestion();
    meanwhile();
    await wait(200);
    within(question).getByRole('button', { name: 'Allow' }).click();
    return reply;
};

/** The older of two fill-ins is the one given back, by an agent told to press its Undo. */
export const UndoGivesTheSessionBack = {
    render: ({ onUndoTake }) => <SessionsPage now={SESSIONS_DEFAULT_NOW} defaultFormat="list" onUndoTake={onUndoTake} />,
    args: { onUndoTake: fn() },
    play: async ({ args }) => {
        for (const name of [FILL_IN, NEXT_FILL_IN]) await userEvent.click(await page().findByRole('button', { name }));
        await waitFor(() => expect(page().getAllByRole('button', { name: 'Undo' })).toHaveLength(2));
        await wait(300);
        const older = window.agent.snapshot().find(({ label, row }) => label === 'Undo' && /Lincoln/.test(row));
        await expect(older, 'each Undo is listed with its flag').toBeTruthy();
        await withPerson(async () => {
            const { ok, said } = await allow(step(older.ref, 'press'));
            await expect(ok, said).toBe(true);
        });
        await waitFor(() => expect(args.onUndoTake).toHaveBeenCalledTimes(1));
        await expect(args.onUndoTake.mock.calls[0][0].id).toMatch(/^lincoln/);
    },
};

const openStudent = async () => {
    await userEvent.click(await page().findByRole('button', { name: 'Notes and goals, Iris Calloway' }));
    const note = await page().findByRole('textbox', { name: 'Today’s note' });
    await wait(400);
    return note;
};

/** A tutor's note is theirs while they write it and while they stop to think. */
export const NoteStaysTheTutors = {
    render: () => <SessionFlow initialStage="work-with-students" />,
    play: async () => {
        if (!inTestRunner()) return;
        const note = await openStudent();
        note.focus();
        await type('He solved it');
        for (const pause of [0, 2300]) {
            await wait(pause);
            const { ok, said } = await step('Today’s note', 'setValue', ['Agent summary.']);
            await expect(ok, 'the note is not written over').toBe(false);
            await expect(said).toMatch(/Someone is writing in "Today’s note".*Offer your text in the chat/);
        }
        await type(' too');
        await expect(note).toHaveValue('He solved it too');
    },
};

/** Undo after a preferred name puts the old name back. */
export const UndoPutsTheNameBack = {
    render: () => <SessionFlow initialStage="work-with-students" />,
    play: async () => {
        if (!inTestRunner()) return;
        await openStudent();
        await userEvent.click(page().getByRole('button', { name: 'More' }));
        await userEvent.click(await page().findByRole('menuitem', { name: 'Edit preferred name' }));
        await wait(200);
        await type('Izzy');
        await pressKey('Enter');
        await page().findByRole('button', { name: 'Undo' });
        await expect(await page().findByRole('button', { name: 'Notes and goals, Izzy Calloway' })).toBeVisible();
        await wait(400);
        await withPerson(async () => {
            await expect(await allow(step('Undo', 'press'))).toEqual({ ok: true, said: 'Pressed "Undo".' });
        });
        await expect(await page().findByRole('button', { name: 'Notes and goals, Iris Calloway' })).toBeVisible();
    },
};

let decided;
const Queue = ({ onDecide }) => {
    const [callOffs, setCallOffs] = useState(CALL_OFFS);
    useEffect(() => { decided = (id) => setCallOffs((all) => all.filter((each) => each.id !== id)); }, []);
    return <CallOffsPage callOffs={callOffs} defaultScope="mine" onDecide={onDecide} />;
};

/** Someone else decides the call-off while the person is asked: the agent hears it was not excused. */
export const DecidedWhileAsked = {
    render: ({ onDecide }) => <Queue onDecide={onDecide} />,
    args: { onDecide: fn() },
    play: async ({ args }) => {
        await userEvent.click(await page().findByRole('button', { name: 'Decide Amelia Blue' }));
        await page().findByRole('button', { name: 'Excuse, next' });
        await wait(400);
        await withPerson(async () => {
            const reply = step('Excuse, next', 'press');
            const { ok, said } = await allow(reply, () => decided('amelia-blue'));
            await expect(ok, said).toBe(false);
            await expect(said).toMatch(/left the page while the person was being asked/);
            await expect(args.onDecide).not.toHaveBeenCalled();
        });
    },
};
