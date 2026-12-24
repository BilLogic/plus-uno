import React, { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { askPerson, Button, ButtonItem, DropdownMenu, Flag, FlagGroup, Frame, Modal, PanelBody, PanelContainer, PanelOverlay, Popup, Sidebar, Spotlight, TextField, Tooltip } from '@/components';
import { createAgent } from '@ui-sdk/react/agent';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import { inTestRunner, pressAt, pressKey, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * While an agent's question is up, nothing else opens: it waits, and opens once
 * the question is answered. So nothing covers the question or takes focus from it.
 *
 * All of it is placed over the middle of the window, where the question's title
 * and buttons are. `OverlayOrder.stories.jsx` has what each closes on Escape.
 */
const OPENED_BY_CODE = ['Spotlight', 'popup', 'pinned popup', 'menu', 'tooltip', 'Panel'];

const SURFACES = {
    question: '[role="alertdialog"]',
    Modal: '.question-modal',
    'Modal in place': '.question-modal-in-place',
    Spotlight: '.plus-spotlight',
    popup: '.plus-popup:not(.question-pinned, .question-inner)',
    'pinned popup': '.question-pinned',
    'pinned in the Modal': '.plus-modal-blanket .question-pinned',
    menu: '[role="menu"]',
    Panel: '.plus-panel-overlay',
    'popup in the Modal': '.question-inner',
    tooltip: '.question-tooltip',
    'tooltip in the Flag': '.question-flag-tooltip',
    Flag: '.plus-flag',
};

const SITES = ['Allen', 'Baker', 'Carver', 'Garfield', 'Lincoln', 'Madison', 'Roosevelt', 'Taft', 'Wilson'];
// Visible on its own account, as ColorPicker's check mark is: hiding the popup hides it too.
const tall = <div style={{ width: '280px', height: '260px', visibility: 'visible' }}>New here</div>;
const long = 'Sessions you lead, and the ones you cover for someone else, are listed here with the newest first. '.repeat(6);

let set;

const Screen = () => {
    const [open, setOpen] = useState({});
    const target = useRef(null);
    const change = (name) => (next) => setOpen((now) => ({ ...now, [name]: next }));
    const is = (name) => Boolean(open[name]);
    useEffect(() => { set = (name, next) => (name ? change(name)(next) : setOpen({})); }, []);
    return (
        <div style={{ position: 'relative', height: '100vh' }}>
            <Tooltip text={long} open={is('tooltip')} placement="bottom" className="question-tooltip">
                <span ref={target} role="img" aria-label="Middle of the page" style={{ position: 'fixed', top: '37%', left: '50%', width: '1px', height: '1px' }} />
            </Tooltip>
            <Popup anchor={target} placement="bottom" label="Session 12" open={is('popup')} onOpenChange={change('popup')}>{tall}</Popup>
            <Popup anchor={target} placement="bottom" label="Session 13" rootClose={false} className="question-pinned" open={is('pinned popup')}>{tall}<Button>Open</Button></Popup>
            <div style={{ position: 'fixed', top: 'calc(37% - 32px)', left: '50%', translate: '-50%' }}>
                <DropdownMenu trigger={<Button>Menu</Button>} placement="bottom" open={is('menu')} onOpenChange={change('menu')}>
                    {SITES.map((site) => <ButtonItem key={site}>{`Copy the session to ${site}`}</ButtonItem>)}
                </DropdownMenu>
            </div>
            <Spotlight open={is('Spotlight')} onOpenChange={change('Spotlight')} target={target} headline="Your sessions">{tall}</Spotlight>
            <Modal open={is('Modal')} onOpenChange={change('Modal')} width="4-col" title="Edit session" className="question-modal">
                <Popup trigger={<Button>Details</Button>} placement="bottom" label="Session 14" rootClose={false} className="question-inner" open={is('popup in the Modal')}>{tall}</Popup>
            </Modal>
            <Modal inline open={is('Modal in place')} onOpenChange={change('Modal in place')} width="4-col" title="Edit session" className="question-modal-in-place"><Button>Details</Button></Modal>
            <PanelOverlay open={is('Panel')} onOpenChange={change('Panel')} label="Session 12" width="100%"><PanelContainer><PanelBody><Button>Open</Button></PanelBody></PanelContainer></PanelOverlay>
            <FlagGroup>
                {is('Flag') && (
                    <Flag title="Notes saved" autohide={false}>
                        <Tooltip text="Opens the notes" open={is('tooltip in the Flag')} placement="bottom" className="question-flag-tooltip"><Button>Open</Button></Tooltip>
                    </Flag>
                )}
            </FlagGroup>
        </div>
    );
};

const surfaceOf = (name) => [...document.querySelectorAll(SURFACES[name])].find((el) => !el.closest('[data-ending-style], [data-leaving]') && getComputedStyle(el).visibility !== 'hidden');
const centerOf = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
/**
 * What is drawn on top at a point. An inert surface or a Tooltip is drawn but never hit, so both count for the length
 * of the read. Never call it in `waitFor`: that checks again on every change to the page, and this makes some, so a
 * check that fails would run for ever and hang the tab.
 */
const drawnAt = (point) => {
    const inert = [...document.querySelectorAll('[inert]')];
    const style = document.createElement('style');
    style.textContent = '* { pointer-events: auto !important; }';
    document.head.append(style);
    inert.forEach((el) => el.removeAttribute('inert'));
    try {
        const hit = document.elementFromPoint(...point);
        return Object.keys(SURFACES).find((name) => hit?.closest(SURFACES[name])) ?? hit?.className;
    } finally {
        inert.forEach((el) => el.setAttribute('inert', ''));
        style.remove();
    }
};
const covers = (el, [x, y]) => {
    const box = el.getBoundingClientRect();
    return x > box.left && x < box.right && y > box.top && y < box.bottom;
};

const frames = async (count) => { for (let i = 0; i < count; i += 1) await new Promise(requestAnimationFrame); };
const settled = async () => {
    await frames(3);
    await waitFor(() => expect(document.getAnimations().filter((each) => each.playState === 'running')).toEqual([]));
};
const shows = (name, label) => waitFor(() => expect(Boolean(surfaceOf(name)), `${label}: ${name} opens`).toBe(true));

let answers;
const asking = new Set();
const askNow = (confirm = 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins') => {
    const abort = new AbortController();
    asking.add(abort);
    askPerson({ label: 'Ben Carter', action: 'press', confirm }, abort.signal).then((isAllowed) => answers.push(isAllowed));
    return abort;
};
const ask = async (label, confirm) => {
    askNow(confirm);
    await shows('question', label);
};
const open = async (names, label) => {
    for (const name of names) {
        set(name, true);
        await shows(name, label);
    }
    await settled();
};
const button = (name) => within(surfaceOf('question')).getByRole('button', { name });
/** The question is on top at its title and both buttons, and has the keyboard. `others` are open and at the same points. */
const expectInCharge = async (label, others = []) => {
    await settled();
    for (const part of [within(surfaceOf('question')).getByRole('heading'), button("Don't allow"), button('Allow')]) {
        const point = centerOf(part);
        for (const name of others) expect(covers(surfaceOf(name), point), `${label}: ${name} is at ${part.textContent} too`).toBe(true);
        // One that gives way to the question may still be fading out.
        for (let i = 0; i < 60 && drawnAt(point) !== 'question'; i += 1) await frames(1);
        expect(drawnAt(point), `${label}: on top at ${part.textContent}`).toBe('question');
    }
    expect(document.activeElement, `${label}: focus stays`).toBe(button("Don't allow"));
    await pressKey('Tab');
    expect(document.activeElement, `${label}: Tab goes on to Allow`).toBe(button('Allow'));
    await pressKey('Tab');
    expect(surfaceOf('question').contains(document.activeElement), `${label}: Tab stays in the question`).toBe(true);
    button('Allow').focus();
};
/** One press answers the question and does nothing else. */
const answerWith = async (key, label) => {
    const before = answers.length;
    if (key !== 'Escape') await readQuestion();
    await pressKey(key);
    await waitFor(() => expect(answers.slice(before), `${label}: ${key} answers`).toEqual([key === 'Enter']));
};
const clear = async (label) => {
    asking.forEach((abort) => abort.abort());
    asking.clear();
    set?.(null);
    await waitFor(() => expect(Object.values(SURFACES).filter((selector) => document.querySelector(selector)), `${label}: cleared`).toEqual([]));
};
const row = async (label, check) => {
    answers = [];
    try { await check(label); } finally { await clear(label); }
};

const story = (play) => ({
    render: () => <Screen />,
    play: async () => { if (inTestRunner()) await withTestViewport(1200, 900, play); },
});

export default {
    title: 'Components/Containers/Question on top',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

/** Opened by code during the question, each waits, then opens. `inside` is the Modal that asks, if any. */
const waits = (inside, key, names = OPENED_BY_CODE) => story(async () => {
    for (const name of names) {
        await row([...inside, 'question', name].join(', then '), async (label) => {
            await open(inside, label);
            await ask(label);
            set(name, true);
            await expectInCharge(label);
            expect(surfaceOf(name), `${label}: ${name} waits`).toBeUndefined();
            await answerWith(key, label);
            await shows(name, label);
        });
    }
});
export const WaitsForAQuestion = waits([], 'Escape');
export const WaitsForAStepInAModal = waits(['Modal'], 'Escape');
export const WaitsForAStepInAModalInPlace = waits(['Modal in place'], 'Escape', [...OPENED_BY_CODE, 'Modal']);
export const WaitsWhileEnterAnswers = waits(['Modal'], 'Enter', ['Spotlight', 'pinned popup']);

/** What waited gives focus back to where the person was in the Modal, or to the Modal. */
export const FocusGoesBackToTheModal = story(async () => {
    for (const modal of ['Modal', 'Modal in place']) {
        for (const isOnDetails of [true, false]) {
            await row(`${modal}, then question, then Spotlight, ${isOnDetails ? 'from Details' : 'from nowhere'}`, async (label) => {
                await open([modal], label);
                const details = within(surfaceOf(modal)).getByRole('button', { name: 'Details' });
                if (isOnDetails) details.focus();
                else document.activeElement.blur();
                await ask(label);
                set('Spotlight', true);
                await answerWith('Escape', label);
                await shows('Spotlight', label);
                await settled();
                await pressKey('Escape');
                await waitFor(() => expect(surfaceOf('Spotlight'), `${label}: it closes`).toBeUndefined());
                await settled();
                if (isOnDetails) expect(document.activeElement, `${label}: focus is back on Details`).toBe(details);
                else expect(surfaceOf(modal).contains(document.activeElement), `${label}: focus is in the Modal`).toBe(true);
            });
        }
    }
});

/** Open before the question: one on the page stays under it; one over the Modal that asks goes, and comes back. */
const wasOpen = (inside, names) => story(async () => {
    for (const name of names) {
        await row([...inside, name, 'question'].join(', then '), async (label) => {
            await open([...inside, name], label);
            await ask(label);
            if (inside.length) await waitFor(() => expect(surfaceOf(name), `${label}: ${name} goes`).toBeUndefined());
            await expectInCharge(label, inside.length || name === 'Panel' ? [] : [name]);
            await answerWith('Escape', label);
            await shows(name, label);
        });
    }
});
export const OpenBeforeAQuestion = wasOpen([], OPENED_BY_CODE);
export const OpenBeforeAStepInAModal = wasOpen(['Modal'], ['Spotlight', 'popup', 'pinned popup', 'menu', 'tooltip', 'popup in the Modal']);
export const OpenBeforeAStepInAModalInPlace = wasOpen(['Modal in place'], ['Spotlight', 'popup', 'pinned popup', 'menu', 'tooltip']);

/** An agent presses a marked button in a popup that is over the Modal, or opened from inside it; what a person typed there stays. */
let ran;
const Marked = () => (
    <div style={{ width: '280px' }}>
        <TextField label="Reason" />
        <Button onClick={() => { ran += 1; }} data-agent-confirm={'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins'}>Remove tutor</Button>
    </div>
);
const TypedIn = () => {
    const [open, setOpen] = useState({});
    const target = useRef(null);
    useEffect(() => { set = (name, next) => setOpen((now) => (name ? { ...now, [name]: next } : {})); }, []);
    const from = <Popup trigger={<Button>Details</Button>} label="Session 14" className="question-inner" open={Boolean(open['popup in the Modal'])} onOpenChange={(next) => set('popup in the Modal', next)}><Marked /></Popup>;
    return (
        <div style={{ position: 'relative', height: '100vh' }}>
            <span ref={target} style={{ position: 'fixed', top: '37%', left: '50%' }} />
            <Modal open={Boolean(open.Modal)} width="4-col" title="Edit session" className="question-modal">{from}<Popup trigger={<Button>More</Button>} label="Session 15" rootClose={false} className="question-pinned" open={Boolean(open['pinned in the Modal'])}><Marked /></Popup></Modal>
            <Modal inline open={Boolean(open['Modal in place'])} width="4-col" title="Edit session" className="question-modal-in-place">Notes</Modal>
            <Popup anchor={target} placement="bottom" label="Session 13" rootClose={false} className="question-pinned" open={Boolean(open['pinned popup'])}><Marked /></Popup>
        </div>
    );
};
const actionInAPopup = (isAllowed) => ({
    render: () => <TypedIn />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(1200, 900, async () => {
            const agent = createAgent({ allow: (step, { signal }) => askPerson(step, signal) });
            try {
                for (const names of [['Modal', 'pinned in the Modal'], ['Modal', 'popup in the Modal'], ['Modal in place', 'pinned popup']]) {
                    await row(`${names.join(', then ')}, ${isAllowed ? 'Allow' : "Don't allow"}`, async (label) => {
                        ran = 0;
                        await open(names, label);
                        const popup = surfaceOf(names[1]);
                        const field = within(popup).getByRole('textbox', { name: 'Reason' });
                        await userEvent.type(field, 'Moved away');
                        const result = agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] }).then(({ ok }) => ok, () => false);
                        await shows('question', label);
                        await settled();
                        for (const text of ["Don't allow", 'Allow']) expect(drawnAt(centerOf(button(text))), `${label}: on top at ${text}`).toBe('question');
                        expect(document.activeElement, `${label}: focus is on the question`).toBe(button("Don't allow"));
                        await readQuestion();
                        await pressAt(...centerOf(button(isAllowed ? 'Allow' : "Don't allow")));
                        expect(await result, `${label}: what the agent is told`).toBe(isAllowed);
                        expect(ran, `${label}: what ran`).toBe(isAllowed ? 1 : 0);
                        await shows(names[1], label);
                        expect(field.isConnected && field.value, `${label}: what was typed`).toBe('Moved away');
                    });
                }
            } finally { agent.destroy?.(); }
        });
    },
});
export const AnAllowedActionInAPopupRuns = actionInAPopup(true);
export const ARefusedActionInAPopupDoesNot = actionInAPopup(false);

const MenuInAModal = () => {
    const [is, setIs] = useState({});
    useEffect(() => { set = (name, next) => setIs((now) => (name ? { ...now, [name]: next } : {})); }, []);
    return (
        <>
            <Modal open width="4-col" title="Edit session" className="question-modal">
                <DropdownMenu trigger={<Button>Menu</Button>}>
                    <ButtonItem>Copy link</ButtonItem>
                    {!is.short && <ButtonItem>Edit session</ButtonItem>}
                    <ButtonItem onClick={() => { ran += 1; }} data-agent-confirm={'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins'}>Remove tutor</ButtonItem>
                </DropdownMenu>
            </Modal>
            <FlagGroup>{is.Flag && <Flag title="Notes saved" autohide={false}>Saved a moment ago.</Flag>}</FlagGroup>
        </>
    );
};
export const AMenuComesBackAsItWas = {
    render: () => <MenuInAModal />,
    play: async () => {
        if (!inTestRunner()) return;
        answers = [];
        ran = 0;
        const item = (name) => within(surfaceOf('menu')).getByRole('menuitem', { name });
        await shows('Modal', 'menu');
        const openMenu = async () => {
            if (!surfaceOf('menu')) await userEvent.click(within(surfaceOf('Modal')).getByRole('button', { name: 'Menu' }));
            await shows('menu', 'menu');
            item('Edit session').focus();
        };
        await openMenu();
        await ask('menu');
        await answerWith('Escape', 'menu');
        await shows('menu', 'menu');
        await waitFor(() => expect(document.activeElement, 'focus is back on the item').toBe(item('Edit session')));
        await pressKey('ArrowDown');
        await waitFor(() => expect(document.activeElement, 'the arrow keys work').toBe(item('Remove tutor')));

        // On the menu itself, when the item has gone meanwhile.
        item('Edit session').focus();
        await ask('menu', 'Sends 2 reminders');
        set('short', true);
        await answerWith('Escape', 'menu');
        await shows('menu', 'menu');
        await settled();
        expect(document.activeElement, 'focus is on the menu').toBe(surfaceOf('menu'));
        await pressKey('ArrowDown');
        await waitFor(() => expect(document.activeElement, 'the arrow keys work').toBe(item('Copy link')));
        set('short', false);
        await waitFor(() => item('Edit session'));

        // Unless the person went to a Flag.
        await ask('menu');
        set('Flag', true);
        await shows('Flag', 'menu');
        const dismiss = within(surfaceOf('Flag')).getByRole('button', { name: 'Dismiss flag' });
        dismiss.focus();
        asking.forEach((abort) => abort.abort());
        await shows('menu', 'menu');
        await settled();
        expect(document.activeElement, 'focus stays on the Flag').toBe(dismiss);

        // A pick closes it, an agent's as a person's.
        const agent = createAgent({ allow: (step, { signal }) => askPerson(step, signal) });
        await openMenu();
        const result = agent.act({ steps: [{ ref: 'Menu', action: 'press', args: ['Remove tutor'] }] });
        await shows('question', 'menu');
        button('Allow').focus();
        await readQuestion();
        await pressKey('Enter');
        expect(await result, 'the agent is told').toMatchObject({ ok: true });
        expect(ran, 'it ran once').toBe(1);
        await waitFor(() => expect(surfaceOf('menu'), 'the menu closed').toBeUndefined());
    },
};

let openPanel;
const PanelScreen = ({ kind }) => {
    const [open, setOpen] = useState(false);
    useEffect(() => { openPanel = setOpen; }, []);
    return (
        <div style={{ height: '100vh' }}>
            <Frame sidebar={<Sidebar user="tutor" activeId="home" />} panelKind={kind} panel={<PanelContainer><PanelBody><Button>In the Panel</Button></PanelBody></PanelContainer>} panelOpen={open} onPanelOpenChange={setOpen}>
                <TextField label="Notes" />
            </Frame>
        </div>
    );
};
const opensQuietly = (kind) => ({
    render: () => <PanelScreen kind={kind} />,
    play: async ({ canvas }) => {
        if (!inTestRunner()) return;
        await withTestViewport(1440, 900, () => row(`question, then a Panel of kind ${kind}`, async (label) => {
            const field = canvas.getByRole('textbox', { name: 'Notes' });
            field.focus();
            await ask(label);
            openPanel(true);
            await settled();
            expect(canvas.queryByRole('button', { name: 'In the Panel', hidden: true }), `${label}: it waits`).toBeNull();
            await answerWith('Escape', label);
            await canvas.findByRole('button', { name: 'In the Panel' });
            await settled();
            expect(document.activeElement, `${label}: focus is back in the field`).toBe(field);
        }));
    },
});
export const AFloatingPanelThatWaitedOpensQuietly = opensQuietly('details');
export const ADockedPanelThatWaitedOpensQuietly = opensQuietly('ai');

export const KeepsTheOrderAfterwards = story(async () => {
    await row('a popup under the Modal that asks stays under it', async (label) => {
        await open(['pinned popup', 'Modal'], label);
        await ask(label);
        await answerWith('Escape', label);
        await settled();
        const point = centerOf(surfaceOf('Modal'));
        expect(covers(surfaceOf('pinned popup'), point), label).toBe(true);
        expect(drawnAt(point), label).toBe('Modal');
    });
    await row('a second question waits for the first', async (label) => {
        await ask(label);
        set('popup', true);
        askNow('Sends 2 reminders\nBen Carter gets both today');
        await expectInCharge(label);
        await answerWith('Escape', label);
        await waitFor(() => expect(surfaceOf('question')?.textContent, `${label}: then the second`).toContain('reminders'));
        // The popup had its turn in between, and is under this one.
        await expectInCharge(label);
        await answerWith('Escape', label);
        await shows('popup', label);
    });
});

export const WhatStaysAbove = story(async () => {
    const isOnTop = (name, label) => expect(drawnAt(centerOf(surfaceOf(name))), `${label}: on top`).toBe(name);
    await row('a Spotlight over an ordinary Modal, before and after a question', async (label) => {
        await open(['Modal', 'Spotlight'], label);
        isOnTop('Spotlight', label);
        await ask(label);
        await answerWith('Escape', label);
        await shows('Spotlight', label);
        await settled();
        isOnTop('Spotlight', label);
    });
    await row('a Flag over a question, and a Tooltip on it', async (label) => {
        await ask(label);
        await open(['Flag'], label);
        isOnTop('Flag', label);
        await open(['tooltip in the Flag'], label);
        isOnTop('tooltip in the Flag', label);
        const dismiss = within(surfaceOf('Flag')).getByRole('button', { name: 'Dismiss flag' });
        dismiss.focus();
        expect(document.activeElement, `${label}: a person can go to it`).toBe(dismiss);
    });
});

/** Whatever opens, closes or asks in the same tick, the question shows and its answer arrives. `then` runs right after the question, `left` stays open. */
const SAME_TICK = [
    ...['Modal', 'Modal in place', 'Spotlight'].map((name) => ({ name: `${name}, then question`, first: () => set(name, true), left: name })),
    ...['Modal', 'Modal in place', 'Spotlight'].map((name) => ({ name: `question, then ${name}`, then: () => set(name, true), left: name })),
    { name: 'a Modal that opens and closes, then question', first: () => { set('Modal', true); set('Modal', false); } },
    { name: 'a Modal that opens, question, and it closes', first: () => set('Modal', true), then: () => set('Modal', false) },
    { name: 'a Modal that closes a moment after it opens', first: () => set('Modal', true), then: () => queueMicrotask(() => queueMicrotask(() => set('Modal', false))) },
    { name: 'the open Modal closes, then question', before: ['Modal'], first: () => set('Modal', false) },
    { name: 'question, then the open Modal closes', before: ['Modal'], then: () => set('Modal', false) },
    { name: 'the open Modal in place closes, then question', before: ['Modal in place'], first: () => set('Modal in place', false) },
];
const sameTick = (rows) => story(async () => {
    for (const { name, before = [], first, then, left } of rows) {
        await row(name, async (label) => {
            await open(before, label);
            first?.();
            askNow();
            then?.();
            await shows('question', label);
            await expectInCharge(label);
            await answerWith('Enter', label);
            await waitFor(() => expect(surfaceOf('question'), `${label}: it goes`).toBeUndefined());
            if (left) await shows(left, label);
        });
    }
});
export const AlwaysShowsAfterAnotherOpens = sameTick(SAME_TICK.slice(0, 3));
export const AlwaysShowsBeforeAnotherOpens = sameTick(SAME_TICK.slice(3, 6));
export const AlwaysShowsWhenAModalOpensAndCloses = sameTick(SAME_TICK.slice(6, 9));
export const AlwaysShowsWhenTheOpenModalCloses = sameTick(SAME_TICK.slice(9));

/** Two questions at once are each answered by the person, and one taken back never shows. Each promise settles once. */
const settles = (...before) => story(async () => {
    const answered = (count, label) => waitFor(() => expect(answers, `${label}: answered`).toHaveLength(count));
    const bothAnswer = async (label) => {
        for (const key of ['Escape', 'Enter']) {
            await shows('question', label);
            await settled();
            await waitFor(() => expect(document.activeElement, `${label}: focus is on the question`).toBe(button("Don't allow")));
            if (key === 'Enter') button('Allow').focus();
            await answerWith(key, label);
        }
        expect(answers, label).toEqual([false, true]);
    };
    await row('two questions at once', async (label) => {
        await open(before, label);
        askNow();
        askNow();
        await bothAnswer(label);
    });
    await row('two questions, one after the other', async (label) => {
        await open(before, label);
        await ask(label);
        askNow();
        await settled();
        await bothAnswer(label);
    });
    await row('the second of two is taken back', async (label) => {
        await open(before, label);
        await ask(label);
        askNow().abort();
        await answered(1, label);
        await settled();
        await shows('question', label);
        await answerWith('Escape', label);
    });
    await row('a question taken back at once', async (label) => {
        await open(before, label);
        askNow().abort();
        await answered(1, label);
        await settled();
        expect(answers, label).toEqual([false]);
        expect(surfaceOf('question'), `${label}: it does not show`).toBeUndefined();
    });
});
export const EachSettlesOnThePage = settles();
export const EachSettlesInAModal = settles('Modal');
export const EachSettlesInAModalInPlace = settles('Modal in place');
export const SettlesWithNobodyToAnswer = story(async () => {
    const no = (label) => waitFor(() => expect(answers, label).toEqual([false]));
    await row('a Modal opens and a question is taken back, at once', async (label) => {
        set('Modal', true);
        askNow().abort();
        await no(label);
        await shows('Modal', label);
    });
    await row('a question taken back before it is asked', async (label) => {
        const isAllowed = await askPerson({ label: 'Ben Carter', action: 'press', confirm: 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins' }, AbortSignal.abort());
        expect(isAllowed, label).toBe(false);
    });
    for (const name of ['Modal', 'Modal in place']) {
        await row(`the ${name} closes with the question up`, async (label) => {
            await open([name], label);
            await ask(label);
            set(name, false);
            await no(label);
        });
    }
});
