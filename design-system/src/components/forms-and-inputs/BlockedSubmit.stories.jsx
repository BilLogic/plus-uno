import React, { useRef, useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';

import {
    Button, CheckboxGroup, ChoiceGrid, DatePicker, DateTimePicker, Fieldset, FileUpload, FooterActions, Modal,
    PageHeader, PanelBody, PanelContainer, PanelFooter, PanelHeader, RadioGroup, Rating, RichTextEditor, SectionMessage,
    Select, Sidebar, TextArea, TextField,
} from '@/components';
import { useBlockedSubmit } from '@/lib/blockedSubmit';
import FlowShell from '@/flows/shared/FlowShell.jsx';
import AddTutorsModal from '@/flows/admin/tutors/AddTutorsModal.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from '@/flows/toolkit/reflection/ReflectionFlow.fixtures.js';
import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { inTestRunner, pressKey, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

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

/** Fails unless the whole of `el` is on top at its first and last lines: not clipped, and under no header or footer. */
const expectSeen = async (el, what) => {
    const rect = el.getBoundingClientRect();
    const at = `${what}, from ${Math.round(rect.left)}: ${Math.round(rect.top)} to ${Math.round(rect.bottom)} of ${window.innerHeight}`;
    await expect(rect.height, at).toBeGreaterThan(1);
    const x = rect.left + Math.min(rect.width / 2, 12);
    for (const y of [rect.top + 1, rect.bottom - 1]) {
        const top = document.elementFromPoint(x, y);
        await expect(Boolean(top && (el.contains(top) || top.contains(el))), `${at}, covered at ${Math.round(y)} by ${top?.className || top?.tagName || 'the edge of the screen'}`).toBe(true);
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
    button.focus({ preventScroll: true });
    await pressKey(key);
};

const sendButton = () => within(document.body).getByRole('button', { name: 'Send' });
const words = (ids) => (ids ?? '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');

/** The message is said once: by one description on the way to the control that has focus, and by nothing that announces itself. */
const expectHeardOnce = async (message) => {
    const saying = [];
    for (let el = document.activeElement; el; el = el.parentElement) {
        if (words(el.getAttribute('aria-describedby')).includes(message)) saying.push(el);
    }
    await expect(saying.length, `"${message}" is in one description, from ${document.activeElement.outerHTML.slice(0, 200)}`).toBe(1);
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
    const watch = () => {
        const rect = field.getBoundingClientRect();
        tops.push(Math.round(rect.top));
        lefts.add(Math.round(rect.left));
        if (isWatching) requestAnimationFrame(watch);
    };
    watch();
    await press(sendButton());
    await waitFor(() => expect(field).toHaveFocus());
    await settle(field);
    isWatching = false;
    await expect([...lefts], 'nothing shakes').toEqual([Math.round(start.left)]);
    const seen = new Set(tops).size;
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
                    <TextField id="same-id" label="Reason" invalid={tried} errorMessage={tried ? MESSAGE : undefined} />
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
    Radios: { role: 'radio', name: 'Going well', group: 'radiogroup', draw: (error) => <RadioGroup legend="How it went" options={OPTIONS} error={error} /> },
    Checkboxes: { role: 'checkbox', name: 'Going well', group: 'group', draw: (error) => <CheckboxGroup legend="How it went" options={OPTIONS} error={error} /> },
    Grid: { role: 'radio', name: 'Asks Never', group: 'group', draw: (error) => <Fieldset legend="How it went" error={error}><ChoiceGrid aria-label="How it went" rows={ROWS} columns={COLUMNS} value={{ Listens: 'Often' }} /></Fieldset> },
    File: { role: 'button', name: /^How it went/, draw: (error) => <FileUpload label="How it went" validation={error ? 'invalid' : 'none'} validationMessage={error} /> },
    RichText: { role: 'textbox', name: 'Notes', group: 'group', draw: (error) => <Fieldset legend="How it went" error={error}><RichTextEditor label="Notes" /></Fieldset> },
    Stars: { role: 'radio', name: /1/, group: 'group', draw: (error) => <Fieldset legend="How it went" error={error}><Rating aria-label="Stars" /></Fieldset> },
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

const fieldType = ({ role, name, group, draw }) => ({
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
            if (group) await expect(document.activeElement.closest(`[role="${group}"]:not([role="presentation"])`) ?? field, 'its group').toBeTruthy();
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

/** A real Flow at 375 wide: `ready` gets it to the press, then `label` and `message` have to show. */
const inFlow = (render, { button, prepare, control, label, message }) => ({
    render,
    play: async () => {
        if (!inTestRunner()) return;
        await withTestViewport(375, 667, async () => {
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
            await expectSeen(body.getByText(message), 'the message');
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

export const ReportWhatHappened = inFlow(() => <ReportFlow initialAnswers={{ reasons: ['No students came'], whatHappened: 'Nobody came.' }} />, {
    button: 'Submit',
    control: (body) => within(body.getByRole('radiogroup', { name: 'Is there a recording?' })).getAllByRole('radio')[0],
    label: (body) => body.getByText('Is there a recording?'),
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
        label: (body) => body.getByText('How did it go?'),
        message: 'Choose one',
    },
);
