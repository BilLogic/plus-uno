import React, { useRef, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';

import {
    Button, CheckboxGroup, ChoiceGrid, DatePicker, DateTimePicker, Fieldset, FileUpload, FooterActions, Modal,
    PageHeader, PanelBody, PanelContainer, PanelFooter, PanelHeader, PanelOverlay, RadioGroup, Rating, RichTextEditor,
    SectionMessage, Select, Sidebar, TextArea, TextField, useBlockedSubmit,
} from '@/components';
import FlowShell from '@/flows/shared/FlowShell.jsx';
import AddTutorsModal from '@/flows/admin/tutors/AddTutorsModal.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from '@/flows/toolkit/reflection/ReflectionFlow.fixtures.js';
import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { inTestRunner, pressAt, pressKey, readFocused, tapAt, wheelAt, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * What a blocked submit does in every place a form lives (`useBlockedSubmit`):
 * the first missing field takes focus and comes fully into view, label and
 * message included. Real keys, and rectangles measured once the page is still.
 */
export default {
    title: 'Components/Forms and inputs/Blocked submit',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

/* ------------------------------------------------------------- the forms */

const LONG = Array.from({ length: 14 }, (_, i) => `Question ${i + 1}`);
const MESSAGE = 'Say how it went';
const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };

/** Fourteen questions, answered but for `missing`; a press on Send marks those and shows the first. */
const useLongForm = ({ missing = ['Question 9'], refuses = false } = {}) => {
    const form = useRef(null);
    const { showFirstField, showMessage } = useBlockedSubmit(form);
    const [tried, setTried] = useState(false);
    const [refused, setRefused] = useState(false);
    const send = () => {
        if (refuses) { setRefused(true); showMessage(); return; }
        setTried(true);
        showFirstField();
    };
    const fields = (
        <div ref={form} style={stack} data-form>
            {refused ? <SectionMessage appearance="danger" title="Couldn’t send">Your answers are kept. Try again.</SectionMessage> : null}
            {LONG.map((label) => (
                <TextField
                    key={label}
                    label={label}
                    defaultValue={missing.includes(label) ? '' : 'Answered'}
                    invalid={tried && missing.includes(label)}
                    errorMessage={tried && missing.includes(label) ? MESSAGE : undefined}
                />
            ))}
        </div>
    );
    return { fields, send };
};

const Send = ({ onClick }) => <Button text="Send" appearance="primary" onClick={onClick} />;

const bar = { position: 'sticky', zIndex: 1, background: 'var(--ds-surface)', padding: 'var(--pad-y-md) var(--page-pad)' };

/** The document scrolls, between a pinned header and a pinned footer. */
const InPage = (props) => {
    const { fields, send } = useLongForm(props);
    return (
        <>
            <div style={{ ...bar, insetBlockStart: 0 }}><PageHeader title="How it went" /></div>
            <main style={{ padding: 'var(--page-pad)' }}>{fields}</main>
            <div style={{ ...bar, insetBlockEnd: 0 }}><Send onClick={send} /></div>
        </>
    );
};

const InModal = (props) => {
    const { fields, send } = useLongForm(props);
    return <Modal open title="How it went" width="8-col" primaryButton={{ text: 'Send', onClick: send }}>{fields}</Modal>;
};

const InPanel = (props) => {
    const { fields, send } = useLongForm(props);
    return (
        <div style={{ display: 'flex', justifyContent: 'flex-end', blockSize: '100vh' }}>
            <PanelContainer width="min(100%, var(--panel-width-default))">
                <PanelHeader title="How it went" />
                <PanelBody>{fields}</PanelBody>
                <PanelFooter><FooterActions><Send onClick={send} /></FooterActions></PanelFooter>
            </PanelContainer>
        </div>
    );
};

/** The Panel floating over the page, which stays put behind it. */
const InPanelOverlay = (props) => {
    const { fields, send } = useLongForm(props);
    return (
        <PanelOverlay open placement="end" label="How it went" onOpenChange={() => {}}>
            <PanelContainer width="min(100%, var(--panel-width-default))">
                <PanelHeader title="How it went" />
                <PanelBody>{fields}</PanelBody>
                <PanelFooter><FooterActions><Send onClick={send} /></FooterActions></PanelFooter>
            </PanelContainer>
        </PanelOverlay>
    );
};

const InTask = (props) => {
    const { fields, send } = useLongForm(props);
    return (
        <FlowShell sidebar={<Sidebar user="tutor" storageKey={null} activeId="reflect" />} context="Reflect" header={<PageHeader title="How it went" />} actionsLabel="Actions" actions={<Send onClick={send} />}>
            {fields}
        </FlowShell>
    );
};

/* ----------------------------------------------------------- the measures */

const SIZES = [[1280, 720], [375, 667]];
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Waits until nothing in the form has moved for 12 frames, however long the scroll takes. */
const settle = async (el) => {
    let last = '';
    let still = 0;
    const end = Date.now() + 8000;
    while (still < 12 && Date.now() < end) {
        await frame();
        const now = JSON.stringify([...[el, el.parentElement].map((node) => node.getBoundingClientRect())]);
        still = now === last ? still + 1 : 0;
        last = now;
    }
    if (still < 12) throw new Error('the page never came to rest');
};

/** Whether two rectangles share any room. */
const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

/** Fails unless the whole of `el` is on top, first line to last and side to side: not clipped, and under no header, footer or tip. */
const expectSeen = async (el, what) => {
    const rect = el.getBoundingClientRect();
    const at = `${what}, from ${Math.round(rect.left)}: ${Math.round(rect.top)} to ${Math.round(rect.bottom)} of ${window.innerHeight}`;
    await expect(rect.height, at).toBeGreaterThan(1);
    // A tip lets the mouse through, so the browser does not count it as on top.
    const tip = [...document.querySelectorAll('[role="tooltip"]')].find((each) => overlaps(each.getBoundingClientRect(), rect));
    await expect(tip?.textContent, `${at}, covered by a tip`).toBeUndefined();
    for (const y of [rect.top + 1, rect.top + rect.height / 2, rect.bottom - 1]) {
        for (const x of [0.02, 0.25, 0.5, 0.75, 0.98].map((part) => rect.left + rect.width * part)) {
            const top = document.elementFromPoint(x, y);
            await expect(Boolean(top && (el.contains(top) || top.contains(el))), `${at}, covered at ${Math.round(x)}, ${Math.round(y)} by ${top?.className || top?.tagName || 'the edge of the screen'}`).toBe(true);
        }
        // A clipped element still counts a point its own scrolling parent owns, so the box that scrolls has to hold it too.
        for (let box = el.parentElement; box; box = box.parentElement) {
            if (/auto|scroll|hidden|clip/.test(getComputedStyle(box).overflowY) && box !== document.body && box !== document.documentElement) {
                const { top: low, bottom: high } = box.getBoundingClientRect();
                await expect(y >= low && y <= high, `${at}, inside its scrolling box ${Math.round(low)} to ${Math.round(high)}`).toBe(true);
            }
        }
    }
};

const press = async (button, key = 'Enter') => {
    await newPress();
    button.focus({ preventScroll: true });
    await pressKey(key);
};

const sendButton = () => within(document.body).getByRole('button', { name: 'Send' });
const timesIn = (text, message) => text.split(message).length - 1;

/**
 * The message is said once, as Chromium tells it to a screen reader: in the
 * description of the control that has focus, in no description around it, and
 * by nothing that announces itself.
 */
const expectHeardOnce = async (message) => {
    const [control, ...around] = await readFocused();
    await expect(timesIn(control.description, message), `"${message}" describes the ${control.role} "${control.name}", which says "${control.description}"`).toBe(1);
    await expect(around.filter(({ description }) => description.includes(message)), `"${message}" describes nothing around it`).toEqual([]);
    const live = [...document.querySelectorAll('[role="alert"], [role="status"], [role="log"], [aria-live]:not([aria-live="off"])')]
        .filter((el) => el.textContent.includes(message));
    await expect(live, `"${message}" is not announced as well`).toEqual([]);
};

const checkContainer = (expected) => async () => {
    if (!inTestRunner()) return;
    const field = () => within(document.body).getByRole('textbox', { name: expected });
    await waitFor(() => expect(field()).toBeInTheDocument());
    await settle(field());
    const left = Math.round(field().getBoundingClientRect().left);
    await press(sendButton());
    await waitFor(() => expect(field()).toHaveFocus());
    await settle(field());
    await expect(Math.round(field().getBoundingClientRect().left), 'where it was across').toBe(left);
    await expectSeen(field().labels[0], 'the label');
    await expectSeen(field(), 'the field');
    await expectSeen(within(document.body).getAllByText(MESSAGE)[0], 'the message');
    await expect(field()).toHaveAccessibleName(expected);
    await expect(field()).toHaveAccessibleDescription(MESSAGE);
    await expectHeardOnce(MESSAGE);
};

/** One story per place and size. The field starts at the last line of what shows, so its message has no room until it is brought up. */
const place = (Host, [width, height], missing = ['Question 9', 'Question 12'], expected = 'Question 9') => ({
    render: () => <Host missing={missing} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(width, height, async () => {
            const field = within(document.body).getByRole('textbox', { name: expected });
            await settle(field);
            field.closest('.plus-field').scrollIntoView({ block: 'end', behavior: 'instant' });
            await checkContainer(expected)();
        });
    },
});

export const PageDesktop = place(InPage, SIZES[0]);
export const PagePhone = place(InPage, SIZES[1]);
export const ModalDesktop = place(InModal, SIZES[0]);
export const ModalPhone = place(InModal, SIZES[1]);
export const PanelDesktop = place(InPanel, SIZES[0]);
export const PanelPhone = place(InPanel, SIZES[1]);
export const PanelOverlayDesktop = place(InPanelOverlay, SIZES[0]);
export const PanelOverlayPhone = place(InPanelOverlay, SIZES[1]);
export const TaskDesktop = place(InTask, SIZES[0]);
export const TaskPhone = place(InTask, SIZES[1]);

/** From the end of the form, the first missing field is above: it comes down from under the header. */
const fromTheEnd = (Host, size) => ({
    render: () => <Host missing={['Question 4', 'Question 14']} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(...size, async () => {
            const last = within(document.body).getByRole('textbox', { name: 'Question 14' });
            last.scrollIntoView({ block: 'end', behavior: 'instant' });
            await settle(last);
            await checkContainer('Question 4')();
        });
    },
});
export const PageFromTheEnd = fromTheEnd(InPage, SIZES[1]);
export const ModalFromTheEnd = fromTheEnd(InModal, SIZES[1]);
export const PanelFromTheEnd = fromTheEnd(InPanel, SIZES[1]);
export const TaskFromTheEnd = fromTheEnd(InTask, SIZES[1]);

/** The box that scrolls the form, and where it is. */
const scrollTops = (el) => {
    const tops = [];
    for (let box = el; box; box = box.parentElement) tops.push(box.scrollTop);
    return tops;
};

/** A field that already shows, label and message, leaves every scroll where it was. */
export const AlreadyInView = {
    render: () => <InModal missing={['Question 2', 'Question 14']} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(1280, 720, async () => {
            const field = within(document.body).getByRole('textbox', { name: 'Question 2' });
            await settle(field);
            const before = scrollTops(field);
            await press(sendButton());
            await waitFor(() => expect(field).toHaveFocus());
            await settle(field);
            await expect(scrollTops(field)).toEqual(before);
        });
    },
};

/** Reduced motion jumps: the scroll is never seen part of the way. Nothing moves sideways, with it or without. */
const watchScroll = async (reduced) => {
    const field = within(document.body).getByRole('textbox', { name: 'Question 9' });
    await settle(field);
    const start = field.getBoundingClientRect();
    const tops = [];
    const lefts = new Set();
    let isWatching = true;
    let wasGliding = false;
    const watch = () => {
        const rect = field.getBoundingClientRect();
        tops.push(Math.round(rect.top));
        lefts.add(Math.round(rect.left));
        wasGliding ||= Boolean(document.querySelector('[data-scroll-phase="scrolling"]'));
        if (isWatching) requestAnimationFrame(watch);
    };
    watch();
    await press(sendButton());
    await waitFor(() => expect(field).toHaveFocus());
    await settle(field);
    isWatching = false;
    await expect([...lefts], 'nothing shakes').toEqual([Math.round(start.left)]);
    const seen = new Set(tops).size;
    // Every scroll the page makes for a person runs on one spring, and says so while it runs.
    await expect(wasGliding, 'on the spring of a scroll to a spot').toBe(!reduced);
    await expect(document.querySelector('[data-scroll-phase]'), 'and stops').toBeNull();
    if (reduced) await expect(seen, `where the field was seen: ${[...new Set(tops)]}`).toBeLessThanOrEqual(3);
    else await expect(seen, 'it glides').toBeGreaterThan(3);
};

export const ReducedMotionJumps = {
    decorators: [withReducedMotion],
    render: () => <InModal />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, () => watchScroll(true));
    },
};
export const MotionGlides = {
    render: () => <InModal />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, () => watchScroll(false));
    },
};

const SKILLS = ['Listens', 'Asks', 'Explains'].map((label) => ({ id: label, label }));
const HOW_OFTEN = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'].map((label) => ({ id: label, label }));

/** A grid of choices wider than a phone, a screen above Send. */
const GridForm = () => {
    const form = useRef(null);
    const { showFirstField } = useBlockedSubmit(form);
    const [tried, setTried] = useState(false);
    return (
        <div ref={form} style={{ ...stack, padding: 'var(--page-pad)' }}>
            <Fieldset legend="How it went" error={tried ? MESSAGE : undefined}>
                <ChoiceGrid aria-label="How it went" rows={SKILLS} columns={HOW_OFTEN} value={{ Listens: 'Often' }} onValueChange={() => {}} />
            </Fieldset>
            {LONG.map((label) => <TextField key={label} label={label} defaultValue="Answered" />)}
            <Send onClick={() => { setTried(true); showFirstField(); }} />
        </div>
    );
};

/**
 * The grid scrolled to its last column, then Send: the first choice of the row
 * left blank comes out from under its row label. Focus itself moves nothing;
 * the one scroll that shows the field does, on its spring or at once.
 */
const gridFromItsEnd = (submit, { reduced = false } = {}) => ({
    decorators: reduced ? [withReducedMotion] : [],
    render: () => <GridForm />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, async () => {
            const choice = within(canvasElement).getByRole('radio', { name: 'Asks Never' });
            const grid = canvasElement.querySelector('.plus-choice-grid-wrapper');
            sendButton().scrollIntoView({ block: 'end', behavior: 'instant' });
            grid.scrollLeft = grid.scrollWidth;
            await settle(choice);
            const place = () => [choice.getBoundingClientRect().top, grid.scrollLeft].map(Math.round);
            await expect(grid.scrollLeft, 'the grid is at its last column').toBeGreaterThan(50);
            let atFocus = null;
            let wasGliding = false;
            let isWatching = true;
            const watch = () => {
                wasGliding ||= Boolean(document.querySelector('[data-scroll-phase="scrolling"]'));
                if (isWatching) requestAnimationFrame(watch);
            };
            // The message makes room for itself first, so the place is read on each side of the focus alone.
            choice.focus = (options) => {
                const before = place();
                HTMLElement.prototype.focus.call(choice, options);
                atFocus ??= { before, after: place() };
            };
            watch();
            await submit();
            await waitFor(() => expect(choice).toHaveFocus());
            await settle(choice);
            isWatching = false;
            delete choice.focus;
            await expect(atFocus.after, 'focus itself scrolls nothing').toEqual(atFocus.before);
            await expect(wasGliding, 'on the spring of a scroll to a spot').toBe(!reduced);
            await expectSeen(choice, 'the choice');
            const label = choice.closest('tr').querySelector('.plus-choice-grid-row-label').getBoundingClientRect();
            await expect(choice.getBoundingClientRect().left, 'clear of its row label').toBeGreaterThan(label.right);
            await expectSeen(within(canvasElement).getByText(MESSAGE), 'the message');
        });
    },
});
const atSend = (act) => () => {
    const rect = sendButton().getBoundingClientRect();
    return act(rect.left + rect.width / 2, rect.top + rect.height / 2);
};
export const GridFromItsEndByMouse = gridFromItsEnd(atSend(pressAt));
export const GridFromItsEndByTouch = gridFromItsEnd(atSend(tapAt));
export const GridFromItsEndByKeyboard = gridFromItsEnd(() => press(sendButton()));
export const GridFromItsEndReducedMotion = gridFromItsEnd(() => press(sendButton()), { reduced: true });

/** A person who scrolls while the page does is left alone: `move` goes up, away from the field, and the page stays there. */
const yields = (move) => ({
    render: () => <InModal missing={['Question 14']} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, async () => {
            const field = within(document.body).getByRole('textbox', { name: 'Question 14' });
            await settle(field);
            const start = field.getBoundingClientRect().top;
            await press(sendButton());
            await waitFor(() => expect(field.getBoundingClientRect().top, 'the page is on its way').toBeLessThan(start));
            await move(field);
            await settle(field);
            await expect(field.getBoundingClientRect().top, 'the field is still below the screen').toBeGreaterThan(window.innerHeight);
            await expect(field).toHaveFocus();
        });
    },
});
/**
 * Three turns, as a wheel sends: the first stops the page, and on a busy runner the page's
 * last frame can land after it and undo what it scrolled. The later two must hold.
 */
export const YieldsToTheWheel = yields(async () => {
    for (let turn = 0; turn < 3; turn += 1) await wheelAt(187, 300, 0, -700);
});
export const YieldsToAKey = yields(() => pressKey('PageUp'));

/** Enter in the first missing field itself: focus has nowhere to go, so the message is announced, once a press. */
export const EnterInTheField = {
    render: () => {
        const OneLine = () => {
            const form = useRef(null);
            const { showFirstField } = useBlockedSubmit(form);
            const [tried, setTried] = useState(false);
            return (
                <form ref={form} noValidate style={{ ...stack, padding: 'var(--page-pad)' }} onSubmit={(event) => { event.preventDefault(); setTried(true); showFirstField(); }}>
                    <TextField label="Email" invalid={tried} errorMessage={tried ? MESSAGE : undefined} onBlur={() => { document.body.dataset.left = 'yes'; }} />
                    <Button text="Send" type="submit" />
                </form>
            );
        };
        return <OneLine />;
    },
    play: async ({ canvas }) => {
        if (!inTestRunner()) return;
        const said = [];
        const listen = new MutationObserver((changes) => {
            for (const { target, addedNodes } of changes) {
                const el = target.closest?.('[role="alert"], [aria-live]') ?? [...addedNodes].find((node) => node.querySelector?.('[role="alert"]'));
                if (el?.textContent.includes(MESSAGE)) said.push(el.textContent);
            }
        });
        delete document.body.dataset.left;
        const field = canvas.getByRole('textbox', { name: 'Email' });
        field.focus();
        listen.observe(document.body, { childList: true, subtree: true });
        await pressKey('Enter');
        await waitFor(() => expect(said, 'the first press is heard').toHaveLength(1));
        await pressKey('Enter');
        await waitFor(() => expect(said, 'and the second').toHaveLength(2));
        listen.disconnect();
        // The announcement stays a few seconds: gone, so the next story hears only its own.
        document.querySelectorAll('[data-ui-sdk-announcer]').forEach((region) => region.remove());
        await expect(field).toHaveFocus();
        await expect(document.body.dataset.left, 'the field never lost focus').toBeUndefined();
    },
};

/** An option's tip stays shut on the focus a blocked submit makes, still describes the option, and opens on the next focus. */
export const TipStaysShut = {
    render: () => <OneField draw={(error) => <RadioGroup legend="How it went" error={error} options={OPTIONS.map((label) => ({ value: label, label, tooltip: `More about ${label}` }))} />} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, async () => {
            const body = within(document.body);
            const field = document.querySelector('[data-the-field]');
            await settle(field);
            await press(sendButton());
            await waitFor(() => expect(body.getByRole('radio', { name: 'Going well' })).toHaveFocus());
            await settle(field);
            await expect(body.queryByRole('tooltip')).toBeNull();
            const [control] = await readFocused();
            await expect(control.description).toContain('More about Going well');
            await expectHeardOnce(MESSAGE);
            await pressKey('ArrowDown');
            await waitFor(() => expect(body.getByRole('tooltip')).toHaveTextContent('More about Some trouble'));
            await pressKey('ArrowUp');
            await waitFor(() => expect(body.getByRole('tooltip')).toHaveTextContent('More about Going well'));
        });
    },
};

/** The server says no from the end of a long form: its message comes into view, announced once, and focus stays on Send. */
const refusal = (Host) => ({
    render: () => <Host refuses missing={[]} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, async () => {
            const last = within(document.body).getByRole('textbox', { name: 'Question 14' });
            last.scrollIntoView({ block: 'end', behavior: 'instant' });
            await settle(last);
            await press(sendButton());
            const message = await within(document.body).findByRole('alert');
            await settle(message);
            await expectSeen(message, 'the refusal');
            await expect(sendButton()).toHaveFocus();
            await expect(within(document.body).getAllByText(/Your answers are kept/)).toHaveLength(1);
        });
    },
});
export const RefusalInPage = refusal(InPage);
export const RefusalInModal = refusal(InModal);
export const RefusalInPanel = refusal(InPanel);
export const RefusalInTask = refusal(InTask);

/** Two copies of one form on a page, ids and all: the press stays in its own copy. */
export const TwoCopies = {
    render: () => {
        const Copy = ({ name }) => {
            const form = useRef(null);
            const { showFirstField } = useBlockedSubmit(form);
            const [tried, setTried] = useState(false);
            return (
                <section ref={form} aria-label={name} style={{ ...stack, padding: 'var(--page-pad)' }}>
                    {/* With one id on both, each label names the first field, so the second needs a name of its own. */}
                    <TextField id="same-id" label="Reason" aria-label="Reason" invalid={tried} errorMessage={tried ? MESSAGE : undefined} />
                    <Button text={`Send ${name}`} onClick={() => { setTried(true); showFirstField(); }} />
                </section>
            );
        };
        return <><Copy name="first" /><Copy name="second" /></>;
    },
    play: async ({ canvas }) => {
        if (!inTestRunner()) return;
        await press(canvas.getByRole('button', { name: 'Send second' }));
        const second = within(canvas.getByRole('region', { name: 'second' })).getByRole('textbox');
        await waitFor(() => expect(second).toHaveFocus());
    },
    // Two controls with one id is the case under test.
    parameters: { a11y: { config: { rules: [{ id: 'duplicate-id-aria', enabled: false }, { id: 'duplicate-id', enabled: false }] } } },
};

/* ------------------------------------------------------- every field type */

const OPTIONS = ['Going well', 'Some trouble', 'Needs help'];
const ROWS = ['Listens', 'Asks', 'Explains'].map((label) => ({ id: label, label }));
const COLUMNS = ['Never', 'Often'].map((label) => ({ id: label, label }));

const TYPES = {
    Text: { role: 'textbox', name: 'How it went', draw: (error) => <TextField label="How it went" invalid={Boolean(error)} errorMessage={error} /> },
    LongText: { role: 'textbox', name: 'How it went', draw: (error) => <TextArea label="How it went" invalid={Boolean(error)} errorMessage={error} /> },
    Select: { role: 'combobox', name: 'How it went', draw: (error) => <Select label="How it went" options={OPTIONS.map((label) => ({ value: label, label }))} invalid={Boolean(error)} errorMessage={error} /> },
    Date: { role: 'combobox', name: 'How it went', draw: (error) => <Fieldset legend="How it went" error={error}><DatePicker aria-label="How it went" invalid={Boolean(error)} /></Fieldset> },
    DateAndTime: { role: 'combobox', name: 'How it went Date', draw: (error) => <DateTimePicker label="How it went" invalid={Boolean(error)} errorMessage={error} /> },
    Radios: { role: 'radio', name: 'Going well', draw: (error) => <RadioGroup legend="How it went" options={OPTIONS} error={error} /> },
    Checkboxes: { role: 'checkbox', name: 'Going well', draw: (error) => <CheckboxGroup legend="How it went" options={OPTIONS} error={error} /> },
    Grid: { role: 'radio', name: 'Asks Never', draw: (error) => <Fieldset legend="How it went" error={error}><ChoiceGrid aria-label="How it went" rows={ROWS} columns={COLUMNS} value={{ Listens: 'Often' }} /></Fieldset> },
    File: { role: 'button', name: /^How it went/, draw: (error) => <FileUpload label="How it went" validation={error ? 'invalid' : 'none'} validationMessage={error} /> },
    RichText: { role: 'textbox', name: 'Notes', draw: (error) => <Fieldset legend="How it went" error={error}><RichTextEditor label="Notes" /></Fieldset> },
    Stars: { role: 'radio', name: /1/, draw: (error) => <Fieldset legend="How it went" error={error}><Rating aria-label="Stars" /></Fieldset> },
};

const OneField = ({ draw }) => {
    const form = useRef(null);
    const { showFirstField } = useBlockedSubmit(form);
    const [tried, setTried] = useState(false);
    const filler = LONG.slice(0, 8).map((label) => <TextField key={label} label={label} defaultValue="Answered" />);
    return (
        <Modal open title="How it went" width="8-col" primaryButton={{ text: 'Send', onClick: () => { setTried(true); showFirstField(); } }}>
            <div ref={form} style={stack}>
                {filler}
                <div data-the-field>{draw(tried ? MESSAGE : undefined)}</div>
                <TextField label="After" defaultValue="Answered" />
            </div>
        </Modal>
    );
};

const fieldType = ({ role, name, draw }) => ({
    render: () => <OneField draw={draw} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, async () => {
            const body = within(document.body);
            await waitFor(() => expect(sendButton()).toBeInTheDocument());
            const field = document.querySelector('[data-the-field]');
            await settle(field);
            await press(sendButton());
            await waitFor(() => expect(field.contains(document.activeElement), 'focus is in the field').toBe(true));
            await settle(field);
            await expect(within(field).getAllByRole(role, { name })[0], 'on its control').toHaveFocus();
            await expectSeen(document.activeElement, 'the control');
            await expectSeen([...field.querySelectorAll('label, .plus-fieldset-legend')].find((el) => /How it went/.test(el.textContent)), 'the label');
            await expectSeen(body.getByText(MESSAGE), 'the message');
            await expectHeardOnce(MESSAGE);
        });
    },
});

export const TextType = fieldType(TYPES.Text);
export const LongTextType = fieldType(TYPES.LongText);
export const SelectType = fieldType(TYPES.Select);
export const DateType = fieldType(TYPES.Date);
export const DateAndTimeType = fieldType(TYPES.DateAndTime);
export const RadioType = fieldType(TYPES.Radios);
export const CheckboxType = fieldType(TYPES.Checkboxes);
export const ChoiceGridType = fieldType(TYPES.Grid);
export const FileType = fieldType(TYPES.File);
export const RichTextType = fieldType(TYPES.RichText);
export const RatingType = fieldType(TYPES.Stars);

/** A group taller than the room shows its label and its top. */
export const TallGroup = {
    render: () => <OneField draw={(error) => <RadioGroup legend="How it went" options={LONG} error={error} />} />,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 480, async () => {
            const field = document.querySelector('[data-the-field]');
            await settle(field);
            await press(sendButton());
            const first = within(field).getAllByRole('radio')[0];
            await waitFor(() => expect(first).toHaveFocus());
            await settle(field);
            await expectSeen(field.querySelector('.plus-fieldset-legend'), 'the label');
            await expectSeen(first, 'the first choice');
        });
    },
};

/* -------------------------------------------------------- in the real Flows */

/** A real Flow, at 375 wide unless given a size: `prepare` gets it to the press, then the control, its label and its message have to show. */
const inFlow = (render, { button, prepare, control, label, message, size = SIZES[1] }) => ({
    render,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(...size, async () => {
            const body = within(document.body);
            await waitFor(() => expect(body.getByRole('button', { name: button })).toBeInTheDocument());
            await settle(body.getByRole('button', { name: button }));
            await prepare?.(body);
            await press(body.getByRole('button', { name: button }));
            await waitFor(() => expect(control(body)).toHaveFocus());
            // Heard as focus lands, while the old caption may still be fading out.
            await expectHeardOnce(message);
            await settle(control(body));
            // A soft choice hides its circle, so its row is what shows.
            await expectSeen(control(body).closest('.plus-radio-group-item') ?? control(body), 'the control');
            await expectSeen(label(body), 'the label');
            // Every gap says it at once: the first is the one shown.
            await expectSeen(body.getAllByText(message)[0], 'the message');
            await expectHeardOnce(message);
        });
    },
});

export const AddATutor = inFlow(() => <AddTutorsModal show initialValues={{ firstName: 'Ana', lastName: 'Ruiz' }} />, {
    button: 'Add tutor',
    control: (body) => body.getByRole('textbox', { name: 'PLUS account email' }),
    label: (body) => body.getByText('PLUS account email'),
    message: 'Enter an email',
});

// A field's own label: the missing-answers message above links the same words.
export const ReportWhatHappened = inFlow(() => <ReportFlow initialAnswers={{ reasons: ['No students came'], whatHappened: 'Nobody came.' }} />, {
    button: 'Submit',
    control: (body) => within(body.getByRole('radiogroup', { name: 'Is there a recording?' })).getAllByRole('radio')[0],
    label: (body) => body.getByText('Is there a recording?', { ignore: 'script, style, a' }),
    message: 'Choose one',
});

export const ExplainAnAbsence = inFlow(() => <NoShowFlow initialAnswers={{ reason: 'Other' }} />, {
    button: 'Submit',
    control: (body) => body.getByRole('textbox', { name: 'What happened?' }),
    label: (body) => body.getByText('What happened?'),
    message: 'Say what happened',
});

/** Wrap-up with its section closed: Submit opens the section, then shows the first question left in it. */
export const ReflectWithASectionClosed = inFlow(
    () => <ReflectionFlow initialScreen="wrap-up" initialAnswers={{ ...SUBMITTED_REFLECTION_ANSWERS, 'wrap-up': {} }} />,
    {
        button: 'Submit',
        prepare: async (body) => {
            const section = body.getByRole('button', { name: /^Whole session/ });
            await press(section);
            await waitFor(() => expect(section).toHaveAttribute('aria-expanded', 'false'));
            await settle(section);
        },
        control: (body) => within(body.getByRole('group', { name: 'How did it go?' })).getAllByRole('radio')[0],
        label: (body) => body.getByText('How did it go?', { ignore: 'script, style, a' }),
        message: 'Choose one',
    },
);

/** The first question's choices have tips, which open over their labels: none may cover the question. */
const reportWithNoAnswers = (size) => inFlow(() => <ReportFlow />, {
    size,
    button: 'Submit',
    control: (body) => within(body.getAllByRole('group')[0]).getAllByRole('checkbox')[0],
    label: (body) => body.getAllByRole('group')[0].querySelector('.plus-fieldset-legend'),
    message: 'Select at least one option.',
});
export const ReportWithNoAnswersDesktop = reportWithNoAnswers(SIZES[0]);
export const ReportWithNoAnswersPhone = reportWithNoAnswers(SIZES[1]);

const reflectOnStudents = (size) => inFlow(() => <ReflectionFlow initialScreen="students" />, {
    size,
    button: 'Next: Wrap-up',
    control: (body) => within(body.getAllByRole('radiogroup', { name: 'Goal progress this week' })[0]).getAllByRole('radio')[0],
    label: (body) => body.getAllByText('Goal progress this week')[0],
    message: 'Choose one',
});
export const ReflectOnStudentsDesktop = reflectOnStudents(SIZES[0]);
export const ReflectOnStudentsPhone = reflectOnStudents(SIZES[1]);
