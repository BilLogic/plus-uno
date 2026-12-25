import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import ApprovalsTable from '@/flows/admin/sessions/ApprovalsTable.jsx';
import { AUTOMATED, CALL_OFFS, DECIDED } from '@/flows/admin/sessions/fixtures.js';
import TutorsFlow from '@/flows/admin/tutors/TutorsFlow.jsx';
import { MY_TUTORS } from '@/flows/admin/tutors/fixtures.js';
import ToDoSectionSupervisor from '@/flows/home/ToDoSectionSupervisor.jsx';
import { DEFAULT_SUPERVISOR_TODO_ITEMS } from '@/flows/home/fixtures.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { inTestRunner, pressTwice } from '@/storybook-docs/lib/test-viewport.js';

/**
 * A double press on the supervisor's buttons does one thing: it decides one request and sends one
 * reminder. The presses are real ones, because the browser decides what a second half is.
 */
export default {
    title: 'Components/Containers/One press on supervisor sends',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const page = () => within(document.body);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const button = (name) => page().getAllByRole('button', { name })[0];
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};

const twice = async (how, name) => {
    await waitFor(() => expect(button(name)).toBeVisible());
    button(name).scrollIntoView({ block: 'center', inline: 'center' });
    await newPress(300);
    if (how === 'key') button(name).focus();
    await pressTwice(how, 150, ...center(button(name)));
    await wait(400);
};

const decideArgs = { onDecide: fn(), onUndo: fn() };
const decides = (how, callOffs, label) => ({
    args: decideArgs,
    render: (args) => <ApprovalsTable callOffs={callOffs} decided={DECIDED} automated={AUTOMATED} defaultScope="mine" {...args} />,
    play: async () => {
        if (!inTestRunner()) return;
        const first = () => page().getAllByRole('link', { name: /, decide$/ })[0];
        await waitFor(() => expect(first()).toBeVisible());
        first().click();
        (await page().findByRole('radio', { name: label })).click();
        await twice(how, 'Save and next');
        await expect(page().getAllByRole('button', { name: 'Undo' })).toHaveLength(1);
    },
});

export const ExcuseNextDoublePress = decides('mouse', CALL_OFFS, 'Excused');
export const ExcuseNextDoubleTap = decides('tap', CALL_OFFS, 'Excused');
export const ApproveNextDoublePress = decides('mouse', CALL_OFFS.filter((c) => c.type === 'weekly').map((c) => ({ ...c, isMine: true })), 'Approve');

const tutorsArgs = { onRemind: fn(), onRemindSelected: fn() };
const tutors = (play) => ({
    args: tutorsArgs,
    render: (args) => <div style={{ blockSize: '100vh' }}><TutorsFlow tutors={MY_TUTORS} initialScreen="list" {...args} /></div>,
    play: async (context) => {
        if (!inTestRunner()) return;
        context.args.onRemind.mockReset();
        context.args.onRemindSelected.mockClear();
        await play(context);
    },
});

export const RemindDoublePress = tutors(async ({ args }) => {
    await twice('mouse', /^Remind Hugo/);
    await expect(args.onRemind).toHaveBeenCalledTimes(1);
    // A later press is meant, and sends again.
    await twice('key', /^Remind Hugo/);
    await expect(args.onRemind).toHaveBeenCalledTimes(2);
});

/** While the send is still running nothing more goes to that tutor, however long ago the first press was. */
export const RemindWhileSending = tutors(async ({ args }) => {
    let sent;
    args.onRemind.mockImplementation(() => new Promise((resolve) => { sent = resolve; }));
    await waitFor(() => expect(button(/^Remind Hugo/)).toBeVisible());
    button(/^Remind Hugo/).click();
    button(/^Remind Hugo/).click();
    await expect(args.onRemind).toHaveBeenCalledTimes(1);
    sent();
    await wait(0);
    button(/^Remind Hugo/).click();
    await expect(args.onRemind).toHaveBeenCalledTimes(2);
    sent();
});

export const BulkRemindDoublePress = tutors(async ({ args }) => {
    await waitFor(() => expect(button(/^Remind Hugo/)).toBeVisible());
    for (const box of page().getAllByRole('checkbox', { name: /^Select row/ })) await userEvent.click(box);
    await twice('mouse', /^Remind, \d/);
    await expect(args.onRemindSelected).toHaveBeenCalledTimes(1);
});

const toDo = (name) => ({
    args: { onAction: fn() },
    render: (args) => <ToDoSectionSupervisor items={DEFAULT_SUPERVISOR_TODO_ITEMS} {...args} />,
    play: async ({ args }) => {
        if (!inTestRunner()) return;
        args.onAction.mockClear();
        await twice('mouse', name);
        await expect(args.onAction).toHaveBeenCalledTimes(1);
    },
});

export const ToDoPrepDoublePress = toDo(/^Prep Thursday/);
export const ToDoRemindDoublePress = toDo(/^Remind 3 tutors/);
