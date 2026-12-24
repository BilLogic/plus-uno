import React, { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { askPerson, Button, ButtonItem, DatePicker, DropdownMenu, Flag, FlagGroup, Frame, Modal, PanelContainer, PanelBody, PanelOverlay, Popup, Select, Spotlight, SpotlightAction, Tooltip } from '@/components';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { inTestRunner, pressAt, pressKey, dragTo, tapAt, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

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
    'Frame Sidebar': '.overlay-order-sidebar',
    'Frame Panel': '.overlay-order-frame-panel',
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
const holder = (page) => within(['popup', 'Modal', 'Modal in place', 'Panel', 'Frame Sidebar', 'Frame Panel'].map(surfaceOf).find(Boolean) ?? page);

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
    await newPress();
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

/** Each surface that floats over a page still in use, at a width where it floats. */
let pressed;
const Page = ({ host }) => {
    const [isOpen, setOpen] = useState(false);
    const area = useRef(null);
    useEffect(() => { set = (name, next) => setOpen(next); }, []);
    const button = <Button style={{ position: 'fixed', left: '45%', top: '80%' }} onClick={() => { pressed += 1; }}>Save notes</Button>;
    if (host === 'Panel') {
        return (
            <div ref={area} style={{ position: 'relative', height: '100vh' }}>
                {button}
                <PanelOverlay open={isOpen} onOpenChange={setOpen} placement="end" label="Session 12" container={area}>
                    <PanelContainer><PanelBody><Controls /></PanelBody></PanelContainer>
                </PanelOverlay>
            </div>
        );
    }
    return (
        <div style={{ height: '100vh' }}>
            <Frame
                panelStorageKey={null}
                sidebar={host === 'Frame Sidebar' ? <nav aria-label="Primary" className="overlay-order-sidebar"><Controls /></nav> : <nav aria-label="Primary" />}
                panelLabel="Session 12"
                panelOpen={host === 'Frame Panel' && isOpen}
                onPanelOpenChange={setOpen}
                panel={host === 'Frame Panel' ? <div className="overlay-order-frame-panel"><Controls /></div> : undefined}
            >
                {button}
            </Frame>
        </div>
    );
};

/** The first press closes only what is open in the surface, and still works a control it lands on. The next closes the surface. */
const overThePage = (host, width, press) => ({
    render: () => <Page host={host} />,
    play: async ({ canvas, canvasElement }) => {
        if (!inTestRunner()) return;
        await withTestViewport(width, 900, async () => {
            const button = canvas.getByRole('button', { name: 'Save notes' });
            const empty = [width * 0.5, 860];
            const failed = [];
            for (const inside of ['menu', 'list', 'calendar', 'popup']) {
                for (const spot of ['a control', 'the empty page']) {
                    const label = `${host}, then ${inside}, a ${press === tapAt ? 'tap' : 'press'} on ${spot}`;
                    try {
                        pressed = 0;
                        if (host === 'Frame Sidebar') await userEvent.click(canvas.getByRole('button', { name: 'Open sidebar' }));
                        else set(host, true);
                        await waitFor(() => expect(surfaceOf(host), label).toBeTruthy());
                        await OPENERS[inside](canvasElement);
                        await waitFor(() => expect(surfaceOf(inside), label).toBeTruthy());
                        await waitFor(() => expect(document.getAnimations().filter((each) => each.playState === 'running')).toEqual([]));
                        const box = button.getBoundingClientRect();
                        await press(...(spot === 'a control' ? [box.left + box.width / 2, box.top + box.height / 2] : empty));
                        await waitFor(() => expect(surfaceOf(inside), `${label}: ${inside} closes`).toBeUndefined());
                        await twoFrames();
                        await twoFrames();
                        expect(pressed, `${label}: the control works`).toBe(spot === 'a control' ? 1 : 0);
                        expect(Boolean(surfaceOf(host)), `${label}: ${host} stays`).toBe(true);
                        await press(...empty);
                        await waitFor(() => expect(surfaceOf(host), `${label}: ${host} closes on the next`).toBeUndefined());
                    } catch (error) {
                        failed.push(error.message.split('\n').find((line) => line.startsWith(host)) ?? error.message);
                        if (surfaceOf(inside)) await pressKey('Escape');
                        if (surfaceOf(host)) await pressAt(...empty);
                    }
                    await waitFor(() => expect(document.querySelector([SURFACES[inside], SURFACES[host]].join()), `${label}: cleared`).toBeNull());
                }
            }
            expect(failed).toEqual([]);
        });
    },
});
export const APressOverAPanel = overThePage('Panel', 1200, pressAt);
export const ATapOverAPanel = overThePage('Panel', 1200, tapAt);
export const APressOverTheFrameSidebar = overThePage('Frame Sidebar', 800, pressAt);
export const ATapOverTheFrameSidebar = overThePage('Frame Sidebar', 800, tapAt);
export const APressOverTheFramePanel = overThePage('Frame Panel', 1100, pressAt);
export const ATapOverTheFramePanel = overThePage('Frame Panel', 1100, tapAt);

let keepsOpen;
const Stubborn = () => {
    const [isOpen, setOpen] = useState(true);
    const [isMenuOpen, setMenuOpen] = useState(false);
    keepsOpen = setMenuOpen;
    return (
        <Modal open={isOpen} onOpenChange={setOpen} title="Edit session" className="overlay-order-modal">
            <DropdownMenu trigger={<Button>Menu</Button>} open={isMenuOpen} onOpenChange={() => {}}><ButtonItem>Copy link</ButtonItem></DropdownMenu>
        </Modal>
    );
};
/** A menu the page keeps open takes one press at most, so the Modal can still be closed. */
export const AMenuKeptOpen = {
    render: () => <Stubborn />,
    play: async () => {
        if (!inTestRunner()) return;
        keepsOpen(true);
        await expectOpen(['Modal', 'menu'], 'kept open');
        await twoFrames();
        await pressOutside(pressAt)();
        await twoFrames();
        await expectOpen(['Modal', 'menu'], 'kept open: the first press');
        await pressOutside(pressAt)();
        await waitFor(() => expect(surfaceOf('Modal'), 'kept open: the second press').toBeUndefined());
    },
};

/** A drag that starts in a popup is not a press on the Blanket. */
export const ADragFromAPopup = {
    render: () => <Screen />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        for (const name of ['Modal', 'Modal in place']) {
            set(name, true);
            await waitFor(() => expect(surfaceOf(name)).toBeTruthy());
            await OPENERS.popup(canvasElement);
            await expectOpen([name, 'popup'], name);
            await twoFrames();
            const from = within(surfaceOf('popup')).getByText('Session 12').getBoundingClientRect();
            const blanket = document.querySelector('.plus-modal-blanket').getBoundingClientRect();
            await dragTo(from.left + 4, from.top + 4, blanket.left + 4, blanket.bottom - 4);
            await twoFrames();
            await expectOpen([name, 'popup'], `${name}: after the drag`);
            await pressKey('Escape');
            set(name, false);
            await expectOpen([], name);
        }
    },
};
