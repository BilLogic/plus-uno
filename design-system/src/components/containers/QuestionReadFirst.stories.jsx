import React, { useEffect, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { createAgent } from '@ui-sdk/react/agent';
import { askPerson, Button, Modal } from '@/components';
import { holdKey, inTestRunner, pressAt, pressKey, pressTwice, tapAt } from '@/storybook-docs/lib/test-viewport.js';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';

/**
 * A question takes no answer from a press that began before a person could read
 * it, so one double press never answers two. The presses here are real ones.
 */
export default {
    title: 'Components/Containers/Question read first',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const FIRST = 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins';
const SECOND = 'Removes Ana Carter from PLUS\nGives 3 weekly seats to fill-ins';
let show;
let ran;
const Actions = () => (
    <>
        <Button onClick={() => ran.push('Ben')} data-agent-confirm={'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins'}>Remove Ben Carter</Button>
        <Button onClick={() => ran.push('Ana')} data-agent-confirm={'Removes Ana Carter from PLUS\nGives 3 weekly seats to fill-ins'}>Remove Ana Carter</Button>
    </>
);
const Screen = () => {
    const [host, setHost] = useState(null);
    useEffect(() => { show = setHost; }, []);
    return (
        <div style={{ position: 'relative', height: '100vh' }}>
            {host === 'the page' && <Actions />}
            <Modal open={host === 'a Modal'} width="4-col" title="Edit tutors"><Actions /></Modal>
            <Modal inline open={host === 'a Modal in place'} width="4-col" title="Edit tutors"><Actions /></Modal>
        </div>
    );
};

const questions = () => [...document.querySelectorAll('[role="alertdialog"]')].filter((el) => !el.closest('[data-ending-style]') && getComputedStyle(el).visibility !== 'hidden');
const button = (name) => within(questions()[0]).getByRole('button', { name });
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const asks = (whom, label) => waitFor(() => expect(questions().map((el) => el.textContent.includes(whom)), `${label}: asks about ${whom}`).toEqual([true]));
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Two ways an agent gets two questions up; each returns what was allowed so far, and an end. */
const ASK = {
    'one agent, two steps': () => {
        const agent = createAgent({ allow: (step, { signal }) => (step.confirm ? askPerson(step, signal) : true) });
        const done = agent.act({ steps: ['Ben', 'Ana'].map((name) => ({ ref: `Remove ${name} Carter`, action: 'press' })) });
        return { answers: () => ran, end: async () => { await done; agent.destroy?.(); } };
    },
    // The page is back in reach between the two for longer than the gap between the presses.
    'one agent, slow to ask again': () => {
        let isAgain = false;
        const agent = createAgent({ allow: async (step, { signal }) => {
            if (!step.confirm) return true;
            if (isAgain) await wait(250);
            isAgain = true;
            return askPerson(step, signal);
        } });
        const done = agent.act({ steps: ['Ben', 'Ana'].map((name) => ({ ref: `Remove ${name} Carter`, action: 'press' })) });
        return { answers: () => ran, end: async () => { await done; agent.destroy?.(); } };
    },
    'two questions at once': () => {
        const answers = [];
        const all = [FIRST, SECOND].map((confirm, i) => askPerson({ label: 'Tutor', action: 'press', confirm }, new AbortController().signal)
            .then((isAllowed) => answers.push(isAllowed ? ['Ben', 'Ana'][i] : 'no')));
        return { answers: () => answers, end: () => Promise.all(all) };
    },
};

const row = async (host, how, check) => {
    const label = `${how}, from ${host}`;
    ran = [];
    show(host);
    await waitFor(() => expect(document.querySelector('[data-agent-confirm]'), label).toBeTruthy());
    await wait(300);
    const asked = ASK[how]();
    await asks('Ben', label);
    await readQuestion();
    await check(asked.answers, label);
    await asked.end();
    show(null);
    await waitFor(() => expect(document.querySelector('[role="alertdialog"], [role="dialog"]'), `${label}: cleared`).toBeNull());
};

/** The second question is still up, untouched and ready, and takes a press once it could be read. */
const expectUnread = async (answers, label) => {
    await asks('Ana', label);
    expect(answers(), `${label}: only the first is allowed`).toEqual(['Ben']);
    expect(document.activeElement, `${label}: focus stays`).toBe(button("Don't allow"));
    for (const name of ["Don't allow", 'Allow']) {
        expect(button(name).disabled || button(name).getAttribute('aria-disabled') === 'true', `${label}: ${name} does not look off`).toBe(false);
    }
};
const allowSecond = async (answers, label, press) => {
    await readQuestion();
    await press();
    await waitFor(() => expect(answers(), `${label}: a press after that counts`).toEqual(['Ben', 'Ana']));
};

const PRESS = {
    mouse: () => pressAt(...center(button('Allow'))),
    tap: () => tapAt(...center(button('Allow'))),
    key: () => { button('Allow').focus(); return pressKey('Enter'); },
};
const doublePress = (ask, host, how, decorators, gaps = [150, 400]) => ({
    decorators,
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        for (const gap of gaps) {
            await row(host, ask, async (answers, at) => {
                const label = `${at}, ${how}, ${gap} ms apart`;
                if (how === 'key') button('Allow').focus();
                await pressTwice(how, gap, ...center(button('Allow')));
                await expectUnread(answers, label);
                await allowSecond(answers, label, PRESS[how]);
            });
        }
    },
});
const [STEPS, SLOW_STEPS, AT_ONCE] = Object.keys(ASK);
const REDUCED = [withReducedMotion];
export const TwoStepsMouseOnThePage = doublePress(STEPS, 'the page', 'mouse');
export const TwoStepsTapOnThePage = doublePress(STEPS, 'the page', 'tap');
export const TwoStepsEnterOnThePage = doublePress(STEPS, 'the page', 'key');
export const TwoStepsReducedOnThePage = doublePress(STEPS, 'the page', 'mouse', REDUCED);
export const TwoStepsMouseInAModal = doublePress(STEPS, 'a Modal', 'mouse');
export const TwoStepsTapInAModal = doublePress(STEPS, 'a Modal', 'tap');
export const TwoStepsEnterInAModal = doublePress(STEPS, 'a Modal', 'key');
export const TwoStepsReducedInAModal = doublePress(STEPS, 'a Modal', 'mouse', REDUCED);
export const TwoStepsMouseInAModalInPlace = doublePress(STEPS, 'a Modal in place', 'mouse');
export const TwoStepsTapInAModalInPlace = doublePress(STEPS, 'a Modal in place', 'tap');
export const TwoStepsEnterInAModalInPlace = doublePress(STEPS, 'a Modal in place', 'key');
export const TwoStepsReducedInAModalInPlace = doublePress(STEPS, 'a Modal in place', 'mouse', REDUCED);
export const AtOnceMouseOnThePage = doublePress(AT_ONCE, 'the page', 'mouse');
export const AtOnceTapOnThePage = doublePress(AT_ONCE, 'the page', 'tap');
export const AtOnceEnterOnThePage = doublePress(AT_ONCE, 'the page', 'key');
export const AtOnceReducedOnThePage = doublePress(AT_ONCE, 'the page', 'mouse', REDUCED);
export const AtOnceMouseInAModal = doublePress(AT_ONCE, 'a Modal', 'mouse');
export const AtOnceTapInAModal = doublePress(AT_ONCE, 'a Modal', 'tap');
export const AtOnceEnterInAModal = doublePress(AT_ONCE, 'a Modal', 'key');
export const AtOnceReducedInAModal = doublePress(AT_ONCE, 'a Modal', 'mouse', REDUCED);
export const AtOnceMouseInAModalInPlace = doublePress(AT_ONCE, 'a Modal in place', 'mouse');
export const AtOnceTapInAModalInPlace = doublePress(AT_ONCE, 'a Modal in place', 'tap');
export const AtOnceEnterInAModalInPlace = doublePress(AT_ONCE, 'a Modal in place', 'key');
export const AtOnceReducedInAModalInPlace = doublePress(AT_ONCE, 'a Modal in place', 'mouse', REDUCED);

/** Between the two questions, focus is back on the control the first was about, and Enter would press it. */
export const SlowStepsEnterOnThePage = doublePress(SLOW_STEPS, 'the page', 'key', undefined, [150]);
export const SlowStepsEnterInAModal = doublePress(SLOW_STEPS, 'a Modal', 'key', undefined, [150]);
export const SlowStepsEnterInAModalInPlace = doublePress(SLOW_STEPS, 'a Modal in place', 'key', undefined, [150]);

/** A slow double press, for each way of asking. */
const slowPress = (host, how) => ({
    render: () => <Screen />,
    play: async (context) => {
        for (const ask of [STEPS, AT_ONCE]) await doublePress(ask, host, how, undefined, [600]).play(context);
    },
});
export const SlowMouseOnThePage = slowPress('the page', 'mouse');
export const SlowTapOnThePage = slowPress('the page', 'tap');
export const SlowEnterOnThePage = slowPress('the page', 'key');
export const SlowMouseInAModal = slowPress('a Modal', 'mouse');
export const SlowTapInAModal = slowPress('a Modal', 'tap');
export const SlowEnterInAModal = slowPress('a Modal', 'key');
export const SlowMouseInAModalInPlace = slowPress('a Modal in place', 'mouse');
export const SlowTapInAModalInPlace = slowPress('a Modal in place', 'tap');
export const SlowEnterInAModalInPlace = slowPress('a Modal in place', 'key');

/** Presses whose end the page never hears, or hears late. */
const LOST = {
    'Enter goes into an iframe before it is let go': async () => {
        const frame = document.body.appendChild(document.createElement('iframe'));
        window.addEventListener('keydown', () => frame.focus(), { once: true });
        await pressKey('Enter');
        frame.remove();
    },
    'a pointer is never let go': () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })),
    'a pointer is canceled': () => ['pointerdown', 'pointercancel'].forEach((type) => document.body.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch' }))),
    'the tab is left with Space down': () => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }));
        window.dispatchEvent(new Event('blur'));
    },
    'what was pressed goes': async () => {
        const target = document.createElement('div');
        target.style.cssText = 'width: 40px; height: 40px;';
        target.addEventListener('pointerdown', () => target.remove());
        document.querySelector('[data-agent-confirm]').before(target);
        await pressAt(...center(target));
        expect(target.isConnected).toBe(false);
    },
};
/** A press with no pointer or key behind it, as a screen reader or voice control makes, is judged by when it comes. */
const pressedByVoice = (name) => ({
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        const failed = [];
        for (const host of ['the page', 'a Modal', 'a Modal in place']) {
            show(host);
            // What was under the last question takes a press again.
            await readQuestion();
            await LOST[name]();
            const abort = new AbortController();
            const asked = askPerson({ label: 'Tutor', action: 'press', confirm: 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins' }, abort.signal);
            await asks('Ben', host);
            button('Allow').click();
            await wait(50);
            if (!questions().length) failed.push(`${host}: it took a press before it could be read`);
            await readQuestion();
            button('Allow').click();
            await waitFor(() => expect(questions()).toEqual([])).catch(() => failed.push(`${host}: it ignored the first press after that`));
            abort.abort();
            await asked;
            show(null);
            await waitFor(() => expect(document.querySelector('[role="alertdialog"], [role="dialog"]')).toBeNull());
        }
        expect(failed, name).toEqual([]);
    },
});
const [KEY_IN_IFRAME, POINTER_STAYS_DOWN, POINTER_CANCELED, TAB_LEFT, TARGET_GONE] = Object.keys(LOST);
export const PressedByVoiceAfterAKeyInAnIframe = pressedByVoice(KEY_IN_IFRAME);
export const PressedByVoiceWithAPointerStillDown = pressedByVoice(POINTER_STAYS_DOWN);
export const PressedByVoiceAfterACanceledPointer = pressedByVoice(POINTER_CANCELED);
export const PressedByVoiceAfterTheTabWasLeft = pressedByVoice(TAB_LEFT);
export const PressedByVoiceAfterTheTargetWent = pressedByVoice(TARGET_GONE);

/** Held down, Enter is one press however often it repeats. Escape says no at any time. */
const keys = (host) => ({
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        await row(host, 'two questions at once', async (answers, label) => {
            button('Allow').focus();
            await holdKey('Enter', 1400);
            await expectUnread(answers, `${label}, Enter held`);
            await allowSecond(answers, label, PRESS.key);
        });
        await row(host, 'two questions at once', async (answers, label) => {
            await pressKey('Escape');
            await asks('Ana', label);
            await pressKey('Escape');
            await waitFor(() => expect(answers(), `${label}: Escape`).toEqual(['no', 'no']));
        });
    },
});
export const KeysOnThePage = keys('the page');
export const KeysInAModal = keys('a Modal');
export const KeysInAModalInPlace = keys('a Modal in place');

/** A question that comes while another is being read waits, so a press aimed at one never answers the other. */
const secondWaits = (host) => ({
    render: () => <Screen />,
    play: async () => {
        if (!inTestRunner()) return;
        ran = [];
        show(host);
        await wait(300);
        const answers = [];
        const first = askPerson({ label: 'Tutor', action: 'press', confirm: FIRST }, new AbortController().signal).then((isAllowed) => answers.push(isAllowed && 'Ben'));
        await asks('Ben', host);
        await readQuestion();
        const second = askPerson({ label: 'Tutor', action: 'press', confirm: SECOND }, new AbortController().signal).then((isAllowed) => answers.push(isAllowed && 'Ana'));
        // One whose agent stops waiting before its turn is a no, and never shows.
        const gone = askPerson({ label: 'Tutor', action: 'press', confirm: FIRST }, AbortSignal.timeout(200));
        await wait(60);
        await PRESS.mouse();
        await first;
        expect(answers, `${host}: the one that was read`).toEqual(['Ben']);
        await asks('Ana', host);
        expect(await gone, `${host}: nobody waits for it`).toBe(false);
        await readQuestion();
        await PRESS.mouse();
        await second;
        expect(answers, `${host}: then the other`).toEqual(['Ben', 'Ana']);
        await wait(300);
        expect(questions(), `${host}: nothing more`).toEqual([]);
        show(null);
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    },
});
export const ASecondQuestionWaitsOnThePage = secondWaits('the page');
export const ASecondQuestionWaitsInAModal = secondWaits('a Modal');
export const ASecondQuestionWaitsInAModalInPlace = secondWaits('a Modal in place');
