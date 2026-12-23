import React, { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { askPerson, Button, ButtonItem, DatePicker, DropdownMenu, Flag, FlagGroup, Modal, PanelContainer, PanelBody, PanelOverlay, Popup, Select, Spotlight, Tooltip } from '@/components';
import { inTestRunner, pressAt, pressKey } from '@/storybook-docs/lib/test-viewport.js';

/**
 * What closes, and in what order, when one overlay is open over another.
 *
 * `opens` lists what is opened, in order; each opens from the one before it
 * where that one can hold it. `closes` lists what each press takes away, one
 * press per item. Everything else must stay. The keys and presses are real
 * ones (`pressKey`, `pressAt`), so what has focus and what is on top decide.
 *
 * One popup in a Modal is `EveryPopupOpensAboveIt` in the Modal's stories.
 */

/** Escape closes one thing at a time, the innermost first. A Flag never hears it. */
const ESCAPE = [
    { opens: ['Modal', 'popup', 'menu'], closes: ['menu', 'popup', 'Modal'] },
    { opens: ['Panel', 'menu'], closes: ['menu', 'Panel'] },
    { opens: ['Panel', 'Modal', 'list'], closes: ['list', 'Modal', 'Panel'] },
    { opens: ['popup', 'Modal'], closes: ['Modal', 'popup'] },
    { opens: ['menu', 'tooltip'], closes: ['tooltip', 'menu'] },
    { opens: ['Flag', 'Modal'], closes: ['Modal'] },
];

/** A Spotlight and a Modal, whichever came first. */
const SPOTLIGHT = [
    { opens: ['Spotlight', 'Modal'], closes: ['Modal', 'Spotlight'] },
    { opens: ['Modal', 'Spotlight'], closes: ['Spotlight', 'Modal'] },
    { opens: ['Modal', 'Spotlight', 'tooltip'], closes: ['tooltip', 'Spotlight', 'Modal'] },
    { name: 'the question takes focus from the Spotlight', opens: ['Modal', 'Spotlight', 'question'], closes: ['question'] },
    { name: 'the Spotlight opens over the question', opens: ['Modal', 'question', 'Spotlight'], closes: ['Spotlight', 'question', 'Modal'] },
    { name: 'one Modal closes and another opens', opens: ['Modal', 'Spotlight', 'no Modal', 'Modal'], closes: ['Modal', 'Spotlight'] },
];

/** An agent's question is answered first, with a no, and leaves what was open as it was. */
const QUESTION = [
    ...['menu', 'list', 'popup', 'Panel', 'Flag', 'Spotlight'].map((under) => ({ opens: [under, 'question'], closes: ['question'] })),
    { name: 'a menu in the Modal gives way to it', opens: ['Modal', 'menu', 'question'], left: ['Modal', 'question'], closes: ['question', 'Modal'] },
];

/** A press outside all of them. Under a Modal, what raised it stays. */
const PRESS_OUTSIDE = [
    ...['menu', 'list', 'calendar', 'popup'].map((inside) => ({ opens: ['Modal', inside], closes: [`Modal+${inside}`] })),
    { opens: ['Panel', 'menu'], closes: ['Panel+menu'] },
    { opens: ['Panel', 'Modal'], closes: ['Modal', 'Panel'] },
    { opens: ['popup', 'Modal'], closes: ['Modal', 'popup'] },
];

const SITES = [{ value: 'south', label: 'South High' }, { value: 'north', label: 'North High' }];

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
            <Spotlight
                open={Boolean(open.Spotlight)}
                onOpenChange={change('Spotlight')}
                target={target}
                headline="Your sessions"
                primaryAction={<Tooltip text="Ends the tour" delayShow={0}><Button>Got it</Button></Tooltip>}
            >
                They are listed here.
            </Spotlight>
            <FlagGroup>{open.Flag && <Flag title="Notes saved" autohide={false}>Saved a moment ago.</Flag>}</FlagGroup>
        </div>
    );
};

/** What shows that each one is open. */
const SURFACES = {
    Modal: '.overlay-order-modal',
    Panel: '.plus-panel-overlay',
    popup: '[data-overlay="popup"]',
    menu: '[role="menu"]',
    list: '[role="listbox"]',
    calendar: '[role="grid"]',
    tooltip: '.plus-tooltip',
    Spotlight: '.plus-spotlight',
    Flag: '.plus-flag',
    question: '[role="alertdialog"]',
};
/** One on its way out counts as closed. */
const surfaceOf = (name) => [...document.querySelectorAll(SURFACES[name])].find((el) => !el.closest('[data-ending-style], [data-leaving]'));
const shown = () => Object.keys(SURFACES).filter(surfaceOf);
/** The innermost open surface that has the controls in it, else the page. */
const holder = (page) => within(['popup', 'Modal', 'Panel'].map(surfaceOf).find(Boolean) ?? page);

let answers;
const OPENERS = {
    menu: (page, next) => userEvent.click(holder(page).getByRole('button', { name: next === 'tooltip' ? 'Tip menu' : 'Menu' })),
    list: (page) => userEvent.click(holder(page).getByRole('combobox', { name: 'Site' })),
    calendar: (page) => userEvent.click(holder(page).getByRole('combobox', { name: 'Session date' })),
    popup: (page) => userEvent.click(holder(page).getByRole('button', { name: 'Details' })),
    tooltip: (page, next, last) => userEvent.hover(last === 'Spotlight'
        ? within(surfaceOf('Spotlight')).getByRole('button', { name: 'Got it' })
        : within(surfaceOf('menu')).getByRole('menuitem', { name: 'Notes' })),
    question: () => {
        askPerson({ label: 'Ben Carter', action: 'press', confirm: 'Removes Ben Carter from PLUS' }, new AbortController().signal)
            .then((isAllowed) => answers.push(isAllowed));
    },
};

const expectOpen = (names, when) => waitFor(() => expect(shown().sort(), when).toEqual([...names].sort()));
const twoFrames = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });

/** Opens a row's overlays, presses once for each item in `closes`, and checks what is left each time. */
const run = async (row, press, page) => {
    const { opens, closes, left = opens.filter((name) => !name.startsWith('no ')) } = row;
    const label = row.name ?? opens.join(', then ');
    answers = [];
    for (const [i, name] of opens.entries()) {
        if (name.startsWith('no ')) set(name.slice(3), false);
        else if (OPENERS[name]) await OPENERS[name](page, opens[i + 1], opens[i - 1]);
        else set(name, true);
        await waitFor(() => expect(Boolean(surfaceOf(name.replace('no ', ''))), `${label}: ${name}`).toBe(!name.startsWith('no ')));
        await twoFrames();
    }
    let open = [...new Set(left)];
    await expectOpen(open, `${label}: all open`);
    for (const item of closes) {
        await press();
        const gone = item.split('+');
        open = open.filter((name) => !gone.includes(name));
        await expectOpen(open, `${label}: after ${item} closes`);
        await twoFrames();
    }
    if (closes.includes('question')) await waitFor(() => expect(answers, `${label}: the answer is no`).toEqual([false]));
    ['Modal', 'Panel', 'Spotlight', 'Flag'].forEach((name) => set(name, false));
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
/** The page's bottom corner. ui-sdk ignores a press on a Blanket that is still fading, so that goes first. */
const pressOutside = async () => {
    await waitFor(() => expect(document.querySelector('.plus-modal-blanket[data-ending-style]')).toBeNull());
    await pressAt(4, window.innerHeight - 4);
};

export default {
    title: 'Components/Containers/Overlay order',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

export const EscapeClosesTheInnermost = table(ESCAPE, escape);
export const EscapeWithASpotlight = table(SPOTLIGHT, escape);
export const EscapeAnswersTheQuestion = table(QUESTION, escape);
export const APressOutside = table(PRESS_OUTSIDE, pressOutside);
