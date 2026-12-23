import React, { useEffect, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { createAgent } from '@ui-sdk/react/agent';
import { askPerson, Button, Modal, TextArea } from '@/components';
import { holdKey, inTestRunner, pressAt, pressKey, pressTwice, tapAt } from '@/storybook-docs/lib/test-viewport.js';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';

/**
 * What was under a question takes no press that began before it had been back
 * for a moment, so the second press of a double press on Allow does nothing.
 * The presses here are real ones. `QuestionReadFirst` has the next question.
 */
export default {
    title: 'Components/Containers/Press after answer',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

let show;
let ran;
const REMOVE = { onClick: () => { ran += 1; }, 'data-agent-confirm': 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins' };
/** The page's button is as large as the question, so it is under all of it. A Modal's is where Allow was. */
const Screen = () => {
    const [host, setHost] = useState(null);
    useEffect(() => { show = setHost; }, []);
    const modal = (name, inline) => (
        <Modal inline={inline} open={host === name} onOpenChange={() => setHost(null)} width="4-col" title="Remove Ben?" secondaryButton={{ text: 'Leave', onClick: () => setHost(null) }} primaryButton={{ text: 'Remove tutor', ...REMOVE }}>
            <TextArea label="Reason" />
        </Modal>
    );
    return (
        <div style={{ position: 'relative', height: '100vh' }}>
            {host === 'the page' && <Button style={{ position: 'fixed', inset: '10% 20%', width: '60%', height: '80%' }} {...REMOVE}>Remove tutor</Button>}
            {modal('a Modal', false)}
            {modal('a Modal in place', true)}
        </div>
    );
};

const Short = () => {
    const [isOpen, setOpen] = useState(true);
    return <Modal open={isOpen} onOpenChange={setOpen} width="4-col" title="Ben" showBottomButtons={false} className="press-after-short" />;
};

const question = () => [...document.querySelectorAll('[role="alertdialog"]')].find((el) => !el.closest('[data-ending-style]'));
const allow = () => within(question()).getByRole('button', { name: 'Allow' });
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const control = () => within(document.body).getByRole('button', { name: 'Remove tutor' });
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** An agent presses the control, and the question about it is up and has been read. */
const row = async (host, check) => {
    ran = 0;
    show(host);
    await waitFor(() => expect(control(), host).toBeVisible());
    await wait(300);
    control().focus();
    const agent = createAgent({ allow: (step, { signal }) => (step.confirm ? askPerson(step, signal) : true) });
    const done = agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] });
    await waitFor(() => expect(question(), `${host}: asks`).toBeTruthy());
    await readQuestion();
    try { await check(done); } finally {
        agent.destroy?.();
        show(null);
        await waitFor(() => expect(document.querySelector('[role="alertdialog"], [role="dialog"]'), `${host}: cleared`).toBeNull());
    }
};
const PRESS = {
    mouse: () => pressAt(...center(control())),
    tap: () => tapAt(...center(control())),
    key: () => pressKey('Enter'),
    space: () => pressKey('Space'),
};
const afterwards = async (done, label, press) => {
    expect((await done).ok, `${label}: the agent is told`).toBe(true);
    await waitFor(() => expect(question(), `${label}: it goes`).toBeUndefined());
    await wait(100);
    expect(ran, `${label}: only the agent ran it`).toBe(1);
    expect(document.activeElement, `${label}: focus is back`).toBe(control());
    expect(control().disabled || control().getAttribute('aria-disabled') === 'true', `${label}: it does not look off`).toBe(false);
    await readQuestion();
    await press();
    await waitFor(() => expect(ran, `${label}: a press after that counts`).toBe(2));
};
const doublePress = (host, how, decorators, gaps = [150, 400]) => ({
    decorators,
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        for (const gap of gaps) {
            await row(host, async (done) => {
                const label = `${host}, ${how}, ${gap} ms apart`;
                const at = center(allow());
                if (how === 'key' || how === 'space') allow().focus();
                await pressTwice(how, gap, ...at);
                await afterwards(done, label, PRESS[how]);
            });
        }
    },
});
const REDUCED = [withReducedMotion];
export const MouseOnThePage = doublePress('the page', 'mouse');
export const TapOnThePage = doublePress('the page', 'tap');
export const EnterOnThePage = doublePress('the page', 'key');
export const SpaceOnThePage = doublePress('the page', 'space');
export const ReducedOnThePage = doublePress('the page', 'mouse', REDUCED);
export const MouseInAModal = doublePress('a Modal', 'mouse');
export const TapInAModal = doublePress('a Modal', 'tap');
export const EnterInAModal = doublePress('a Modal', 'key');
export const SpaceInAModal = doublePress('a Modal', 'space');
export const ReducedInAModal = doublePress('a Modal', 'mouse', REDUCED);
export const MouseInAModalInPlace = doublePress('a Modal in place', 'mouse');
export const TapInAModalInPlace = doublePress('a Modal in place', 'tap');
export const EnterInAModalInPlace = doublePress('a Modal in place', 'key');
export const SpaceInAModalInPlace = doublePress('a Modal in place', 'space');
export const ReducedInAModalInPlace = doublePress('a Modal in place', 'mouse', REDUCED);

/** A slow double press. */
export const SlowMouseOnThePage = doublePress('the page', 'mouse', undefined, [600]);
export const SlowTapOnThePage = doublePress('the page', 'tap', undefined, [600]);
export const SlowEnterOnThePage = doublePress('the page', 'key', undefined, [600]);
export const SlowSpaceOnThePage = doublePress('the page', 'space', undefined, [600]);
export const SlowMouseInAModal = doublePress('a Modal', 'mouse', undefined, [600]);
export const SlowTapInAModal = doublePress('a Modal', 'tap', undefined, [600]);
export const SlowEnterInAModal = doublePress('a Modal', 'key', undefined, [600]);
export const SlowSpaceInAModal = doublePress('a Modal', 'space', undefined, [600]);
export const SlowMouseInAModalInPlace = doublePress('a Modal in place', 'mouse', undefined, [600]);
export const SlowTapInAModalInPlace = doublePress('a Modal in place', 'tap', undefined, [600]);
export const SlowEnterInAModalInPlace = doublePress('a Modal in place', 'key', undefined, [600]);
export const SlowSpaceInAModalInPlace = doublePress('a Modal in place', 'space', undefined, [600]);

const enterHeld = (host) => ({
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        await row(host, async (done) => {
            allow().focus();
            await holdKey('Enter', 1200);
            await afterwards(done, `${host}, Enter held`, PRESS.key);
        });
    },
});
export const EnterHeldOnThePage = enterHeld('the page');
export const EnterHeldInAModal = enterHeld('a Modal');
export const EnterHeldInAModalInPlace = enterHeld('a Modal in place');

/** Typing, Escape and a press away from where the question was all work at once. */
export const TheRestWorksAtOnce = {
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        for (const host of ['a Modal', 'a Modal in place']) {
            show(host);
            const field = await within(document.body).findByRole('textbox', { name: 'Reason' });
            await wait(300);
            field.focus();
            const asked = askPerson({ label: 'Note', action: 'press', confirm: 'Sends 2 reminders\nBen Carter gets both today' }, new AbortController().signal);
            await waitFor(() => expect(question()).toBeTruthy());
            await readQuestion();
            allow().focus();
            await pressKey('Enter');
            expect(await asked).toBe(true);
            await waitFor(() => expect(document.activeElement, `${host}: focus is back in the field`).toBe(field));
            for (const key of ['a', 'Space', 'b', 'Enter', 'c']) await pressKey(key);
            expect(field.value, `${host}: every key counts`).toBe('a b\nc');
            await pressKey('Escape');
            await waitFor(() => expect(document.querySelector('[role="dialog"]'), `${host}: Escape closes it`).toBeNull());
        }
    },
};

/** A press beside the question's place counts at once. */
export const APressElsewhereCounts = {
    render: () => <><Screen /><Button style={{ position: 'fixed', left: 0, bottom: 0 }} onClick={() => { ran += 10; }}>Notes</Button></>,
    play: async () => {
        if (!inTestRunner()) return;
        await row('the page', async (done) => {
            await pressAt(...center(allow()));
            await done;
            await waitFor(() => expect(question()).toBeUndefined());
            await pressAt(...center(within(document.body).getByRole('button', { name: 'Notes' })));
            await waitFor(() => expect(ran, 'the press on Notes counts').toBe(11));
        });
    },
};

/** The content that comes back is shorter than the question, so Allow was over the Blanket. */
export const TheBlanketWaitsToo = {
    render: () => <Short />,
    play: async () => {
        if (!inTestRunner()) return;
        const modal = () => document.querySelector('.press-after-short');
        await waitFor(() => expect(modal()).toBeTruthy());
        await wait(300);
        for (const how of ['mouse', 'tap']) {
            const asked = askPerson({ label: 'Note', action: 'press', confirm: `Sends 2 reminders\n${'Ben Carter gets both today, and so does everyone he works with. '.repeat(6)}` }, new AbortController().signal);
            await waitFor(() => expect(question()).toBeTruthy());
            await readQuestion();
            const at = center(allow());
            await pressTwice(how, 150, ...at);
            expect(await asked).toBe(true);
            await wait(300);
            expect(modal().getBoundingClientRect().bottom, `${how}: Allow was past the end of the content`).toBeLessThan(at[1]);
            expect(modal().closest('[data-ending-style]'), `${how}: the Modal stays`).toBeNull();
            await readQuestion();
        }
        const { bottom, left } = modal().getBoundingClientRect();
        await pressAt(left + 20, bottom + 20);
        await waitFor(() => expect(modal()).toBeNull());
    },
};
