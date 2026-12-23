import React, { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { askPerson, Button, ButtonItem, DatePicker, DropdownMenu, Flag, FlagGroup, Modal, PanelContainer, PanelBody, PanelOverlay, Popup, Select, Spotlight, SpotlightAction, Tooltip } from '@/components';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';

/**
 * What closes, and in what order, when one overlay is open over another.
 *
 * `opens` lists what is opened, in order; each opens from the one before it
 * where that one can hold it. `closes` lists what each press takes away, one
 * press per item. `opensAfter` waited for the question's answer. Everything else must stay. Those presses are a real key and
 * a real mouse button (`pressKey`, `pressAt`), so what has focus and what is on
 * top decide. The clicks and hovers that open each one are synthetic.
 *
 * One popup in a Modal is `EveryPopupOpensAboveIt` in the Modal's stories.
 */

/** Escape closes one thing at a time, the innermost first. A Flag hears it only while focus is in the Flag. */
const ESCAPE = [
    { opens: ['Modal', 'popup', 'menu'], closes: ['menu', 'popup', 'Modal'] },
    { opens: ['Panel', 'menu'], closes: ['menu', 'Panel'] },
    { opens: ['Panel', 'Modal', 'list'], closes: ['list', 'Modal', 'Panel'] },
    { opens: ['popup', 'Modal'], closes: ['Modal', 'popup'] },
    { opens: ['menu', 'tooltip'], closes: ['tooltip', 'menu'] },
    { opens: ['Flag', 'Modal'], closes: ['Modal'] },
    { opens: ['Modal', 'Flag', 'tooltip'], closes: ['Flag+tooltip', 'Modal'] },
    { opens: ['Modal', 'bold Flag', 'tooltip'], closes: ['tooltip', 'Modal'] },
];

/** A Spotlight and a Modal, whichever came first. */
const SPOTLIGHT = [
    { opens: ['Spotlight', 'Modal'], closes: ['Modal', 'Spotlight'] },
    { opens: ['Modal', 'Spotlight'], closes: ['Spotlight', 'Modal'] },
    { opens: ['Modal', 'Spotlight', 'tooltip'], closes: ['tooltip', 'Spotlight', 'Modal'] },
    { opens: ['Modal', 'pinned Spotlight', 'tooltip'], closes: ['tooltip', 'Modal'] },
    { name: 'the Spotlight gives way to the question', opens: ['Modal', 'Spotlight', 'question'], left: ['Modal', 'question'], closes: ['question'], opensAfter: ['Spotlight'] },
    { name: 'the Spotlight waits for the answer', opens: ['Modal', 'question', 'Spotlight'], left: ['Modal', 'question'], closes: ['question', 'Spotlight', 'Modal'], opensAfter: ['Spotlight'] },
    { name: 'one Modal closes and another opens', opens: ['Modal', 'Spotlight', 'no Modal', 'Modal'], closes: ['Modal', 'Spotlight'] },
];

/** An agent's question is answered first, with a no, and leaves what was open as it was. */
const QUESTION = [
    ...['menu', 'list', 'popup', 'Panel', 'Flag', 'Spotlight'].map((under) => ({ opens: [under, 'question'], closes: ['question'] })),
    { name: 'a menu in the Modal gives way to it', opens: ['Modal', 'menu', 'question'], left: ['Modal', 'question'], closes: ['question', 'menu', 'Modal'], opensAfter: ['menu'] },
];

/**
 * A press outside all of them, by mouse and by touch. What is open over a Modal
 * or a Panel goes first, and the next press closes the Modal or Panel. A Tooltip
 * goes along with it. Under a Modal, what raised it stays.
 */
const PRESS_OUTSIDE = [
    ...['menu', 'list', 'calendar', 'popup'].map((inside) => ({ opens: ['Modal', inside], closes: [inside, 'Modal'] })),
    { opens: ['Modal', 'popup', 'menu'], closes: ['popup+menu', 'Modal'] },
    ...['menu', 'list', 'calendar', 'popup'].map((inside) => ({ opens: ['Modal in place', inside], closes: [inside, 'Modal in place'] })),
    { opens: ['Panel', 'menu'], closes: ['menu', 'Panel'] },
    { opens: ['Panel', 'list'], closes: ['list', 'Panel'] },
    { opens: ['Panel', 'Modal'], closes: ['Modal', 'Panel'] },
    { opens: ['popup', 'Modal'], closes: ['Modal', 'popup'] },
    { opens: ['Spotlight'], closes: ['Spotlight'] },
    { opens: ['Modal', 'Spotlight'], closes: ['Spotlight', 'Modal'] },
    { opens: ['Modal', 'tooltip'], closes: ['Modal+tooltip'] },
    { name: 'a press inside the Modal', opens: ['Modal', 'Spotlight'], at: 'Modal', closes: ['Spotlight'] },
];

const SITES = [{ value: 'south', label: 'South High' }, { value: 'north', label: 'North High' }];

const tippedAction = <Tooltip text="Hides this" delayShow={0}><SpotlightAction>Got it</SpotlightAction></Tooltip>;
const tippedButton = <Tooltip text="Hides this" delayShow={0}><Button>Got it</Button></Tooltip>;

const Controls = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-md)', justifyItems: 'start' }}>
        <DropdownMenu trigger={<Button>Menu</Button>}>
            <ButtonItem>Edit session</ButtonItem>
        </DropdownMenu>
        <Select aria-label="Site" options={SITES} />
        <DatePicker aria-label="Session date" placeholder="MM/DD/YYYY" />
        <Popup trigger={<Button>Details</Button>} title="Session 12" data-overlay="popup">
            <DropdownMenu trigger={<Button>Menu</Button>}>
                <ButtonItem>Copy link</ButtonItem>
            </DropdownMenu>
        </Popup>
        {tippedButton}
    </div>
);

let set;

const Screen = () => {
    const [open, setOpen] = useState({});
    const host = useRef(null);
    const target = useRef(null);
    const change = (name) => (next) => setOpen((now) => ({ ...now, [name]: next }));
    useEffect(() => { set = (name, next) => change(name)(next); }, []);
    return (
        <div ref={host} style={{ position: 'relative', minHeight: '600px', padding: 'var(--stack-2xl)' }}>
            <Controls />
            <DropdownMenu trigger={<Button>Tip menu</Button>}>
                <Tooltip text="Opens the notes" delayShow={0}><ButtonItem>Notes</ButtonItem></Tooltip>
            </DropdownMenu>
            <span ref={target} style={{ marginInlineStart: '40%' }}>New here</span>
            <PanelOverlay open={Boolean(open.Panel)} onOpenChange={change('Panel')} placement="end" label="Session 12" container={host}>
                <PanelContainer><PanelBody><Controls /></PanelBody></PanelContainer>
            </PanelOverlay>
            <Modal open={Boolean(open.Modal)} onOpenChange={change('Modal')} title="Edit session" className="overlay-order-modal"><Controls /></Modal>
            <Modal inline open={Boolean(open['Modal in place'])} onOpenChange={change('Modal in place')} title="Edit session" className="overlay-order-in-place"><Controls /></Modal>
            <Spotlight
                open={Boolean(open.Spotlight)}
                onOpenChange={change('Spotlight')}
                target={target}
                headline="Your sessions"
                primaryAction={tippedAction}
            >
                They are listed here.
            </Spotlight>
            <Spotlight open={Boolean(open['pinned Spotlight'])} dismissible={false} target={target} headline="Start here" className="overlay-order-pinned" primaryAction={tippedAction}>
                Pick a session.
            </Spotlight>
            <FlagGroup>
                {open.Flag && <Flag title="Notes saved" autohide={false} onOpenChange={change('Flag')}>{tippedButton}</Flag>}
                {open['bold Flag'] && <Flag title="You are offline" appearance="warning" defaultExpanded className="overlay-order-bold">{tippedButton}</Flag>}
            </FlagGroup>
        </div>
    );
};

/** What shows that each one is open. */
const SURFACES = {
    Modal: '.overlay-order-modal',
    'Modal in place': '.overlay-order-in-place',
    Panel: '.plus-panel-overlay',
    popup: '[data-overlay="popup"]',
    menu: '[role="menu"]',
    list: '[role="listbox"]',
    calendar: '[role="grid"]',
    tooltip: '.plus-tooltip',
    Spotlight: '.plus-spotlight:not(.overlay-order-pinned)',
    'pinned Spotlight': '.overlay-order-pinned',
    Flag: '.plus-flag:not(.overlay-order-bold)',
    'bold Flag': '.overlay-order-bold',
    question: '[role="alertdialog"]',
};
/** One on its way out, or hidden while a question is up, counts as closed. */
const surfaceOf = (name) => [...document.querySelectorAll(SURFACES[name])].find((el) => !el.closest('[data-ending-style], [data-leaving]') && getComputedStyle(el).visibility !== 'hidden');
const shown = () => Object.keys(SURFACES).filter(surfaceOf);
/** The innermost open surface that has the controls in it, else the page. */
const holder = (page) => within(['popup', 'Modal', 'Modal in place', 'Panel'].map(surfaceOf).find(Boolean) ?? page);

let answers;
const OPENERS = {
    menu: (page, next) => userEvent.click(holder(page).getByRole('button', { name: next === 'tooltip' ? 'Tip menu' : 'Menu' })),
    list: (page) => userEvent.click(holder(page).getByRole('combobox', { name: 'Site' })),
    calendar: (page) => userEvent.click(holder(page).getByRole('combobox', { name: 'Session date' })),
    popup: (page) => userEvent.click(holder(page).getByRole('button', { name: 'Details' })),
    tooltip: async (page, next, last) => {
        const inside = within(surfaceOf(last));
        const control = last === 'menu' ? inside.getByRole('menuitem', { name: 'Notes' }) : inside.getByRole('button', { name: 'Got it' });
        control.focus();
        await userEvent.hover(control);
    },
    question: () => {
        askPerson({ label: 'Ben Carter', action: 'press', confirm: 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins' }, new AbortController().signal)
            .then((isAllowed) => answers.push(isAllowed));
    },
};

const expectOpen = (names, when) => waitFor(() => expect(shown().sort(), when).toEqual([...names].sort()));
const twoFrames = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });

/** Opens a row's overlays, presses once for each item in `closes`, and checks what is left each time. */
const run = async (row, press, page) => {
    const { opens, closes, opensAfter = [], left = opens.filter((name) => !name.startsWith('no ')) } = row;
    const label = row.name ?? opens.join(', then ');
    answers = [];
    for (const [i, name] of opens.entries()) {
        if (name.startsWith('no ')) set(name.slice(3), false);
        else if (OPENERS[name]) await OPENERS[name](page, opens[i + 1], opens[i - 1]);
        else set(name, true);
        if (!opensAfter.includes(name) || !opens.slice(0, i).includes('question')) await waitFor(() => expect(Boolean(surfaceOf(name.replace('no ', ''))), `${label}: ${name}`).toBe(!name.startsWith('no ')));
        await twoFrames();
    }
    let open = [...new Set(left)];
    await expectOpen(open, `${label}: all open`);
    for (const item of closes) {
        await press(row.at);
        const gone = item.split('+');
        open = open.filter((name) => !gone.includes(name));
        if (item === 'question') open.push(...opensAfter);
        await expectOpen(open, `${label}: after ${item} closes`);
        await twoFrames();
        const modal = press !== escape && open.length === 1 && open[0].startsWith('Modal') && surfaceOf(open[0]);
        if (modal) await waitFor(() => expect(modal.contains(document.activeElement), `${label}: focus stays in the Modal after ${item}`).toBe(true));
    }
    if (closes.includes('question')) await waitFor(() => expect(answers, `${label}: the answer is no`).toEqual([false]));
    ['Modal', 'Modal in place', 'Panel', 'Spotlight', 'pinned Spotlight', 'Flag', 'bold Flag'].forEach((name) => set(name, false));
    if (surfaceOf('menu') || surfaceOf('list') || surfaceOf('popup')) await pressKey('Escape');
    await waitFor(() => expect(Object.values(SURFACES).some((selector) => document.querySelector(selector)), `${label}: cleared`).toBe(false));
};

const table = (rows, press) => ({
    render: () => <Screen />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        for (const row of rows) await run(row, press, canvasElement);
    },
});

const escape = () => pressKey('Escape');
/** The page's bottom corner, the in-place Modal's own Blanket, or the title of the Modal it names. ui-sdk ignores a press on a Blanket that is still fading, so that goes first. */
const pressOutside = (press) => async (at) => {
    await waitFor(() => expect(document.querySelector('.plus-modal-blanket[data-ending-style]')).toBeNull());
    const title = at && within(surfaceOf(at)).getByRole('heading').getBoundingClientRect();
    const own = document.querySelector('.plus-modal-blanket-in-place')?.getBoundingClientRect();
    if (own) await press(own.left + 4, own.bottom - 4);
    else await (title ? press(title.left + 4, title.top + 4) : press(4, window.innerHeight - 4));
};

export default {
    title: 'Components/Containers/Overlay order',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

export const EscapeClosesTheInnermost = table(ESCAPE, escape);
export const EscapeWithASpotlight = table(SPOTLIGHT, escape);
export const EscapeAnswersTheQuestion = table(QUESTION, escape);
export const APressOutside = table(PRESS_OUTSIDE.slice(0, 5), pressOutside(pressAt));
export const APressOutsideInPlace = table(PRESS_OUTSIDE.slice(5, 9), pressOutside(pressAt));
export const APressOutsideAPanelOrPopup = table(PRESS_OUTSIDE.slice(9), pressOutside(pressAt));
export const ATapOutside = table(PRESS_OUTSIDE.filter(({ opens }) => ['menu', 'calendar'].includes(opens[1])), pressOutside(tapAt));

/** A press on another control closes the menu and still works the control. The Modal or Panel stays. */
export const APressOnAnotherControl = {
    render: () => <Screen />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        for (const name of ['Modal', 'Modal in place', 'Panel']) {
            for (const press of [pressAt, tapAt]) {
                const label = `${name}, then menu, ${press === tapAt ? 'tap' : 'press'} on the date field`;
                set(name, true);
                await waitFor(() => expect(surfaceOf(name), label).toBeTruthy());
                await OPENERS.menu(canvasElement);
                await expectOpen([name, 'menu'], label);
                await twoFrames();
                const { right, top } = within(surfaceOf(name)).getByRole('combobox', { name: 'Session date' }).getBoundingClientRect();
                await press(right - 60, top + 8);
                await expectOpen([name, 'calendar'], label);
                await pressKey('Escape');
                await expectOpen([name], label);
                set(name, false);
                await expectOpen([], label);
            }
        }
    },
};
