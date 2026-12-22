import React, { useState } from 'react';
import { expect, fireEvent, fn, userEvent, within, waitFor } from 'storybook/test';
import PromptInput from './PromptInput';
import { heard } from '@/lib/heard';
import { keys, type } from '@/lib/trustedInput';
import { iconClass } from '../../../lib/icon';
import { LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/**
 * `PromptInput` — where a person writes to the AI.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser: Enter sends, Shift+Enter starts a line, an empty field
 * cannot send, loading swaps the send button for Stop and rings the field, and
 * an uncontrolled field clears itself after a send.
 */

export default {
    title: 'AI UI/Components/Prompt input',
    component: PromptInput,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A text area that grows from one line to five, then scrolls, with one send '
                    + 'action, a toolbar, staged files and AI skills.',
            },
        },
    },
    argTypes: {
        disabled: { control: 'boolean' },
        isLoading: { control: 'boolean' },
        placeholder: { control: 'text' },
        label: { control: 'text' },
    },
};

const wrap = { maxWidth: '480px' /* demo frame */ };

/* ----------------------------------------------------------------- default */

export const Default = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" placeholder="Ask anything" onSubmit={fn()} />
    </div>
);

Default.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    await expect(field).toBeVisible();
    const send = canvas.getByRole('button', { name: 'Send' });
    await expect(send, 'empty field cannot send').toBeDisabled();
};

/* ------------------------------------------------------------ button inside */

const insets = (button, box) => {
    const b = button.getBoundingClientRect();
    const f = box.getBoundingClientRect();
    return { top: b.top - f.top, bottom: f.bottom - b.bottom, end: f.right - b.right };
};

/** Send is a default (32, radius 6) button 4 from the box's end and bottom edges, under the text. */
export const ButtonInside = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" placeholder="Ask anything" onSubmit={fn()} />
    </div>
);

ButtonInside.play = async ({ canvasElement }) => {
    const box = canvasElement.querySelector('.plus-field');
    const send = within(canvasElement).getByRole('button', { name: 'Send' });
    await expect(send.getBoundingClientRect().height).toBe(32);
    await expect(getComputedStyle(send).borderTopLeftRadius).toBe('6px');
    await expect(insets(send, box).bottom).toBe(4);
    await expect(insets(send, box).end).toBe(4);
};

/** As the text grows Send stays on the last line, 4 above the bottom edge. */
export const ButtonStaysBottom = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" defaultValue={'Draft a note for Maya K.\nInclude two-step equations\nAdd a short exit ticket'} onSubmit={fn()} />
    </div>
);

ButtonStaysBottom.play = async ({ canvasElement }) => {
    const box = canvasElement.querySelector('.plus-field');
    const send = within(canvasElement).getByRole('button', { name: 'Send' });
    await expect(box.getBoundingClientRect().height).toBeGreaterThan(76);
    await expect(insets(send, box).bottom).toBe(4);
    await expect(insets(send, box).end).toBe(4);
};

/** The loading ring follows the field's radius, `--radius-control-lg`. */
export const RingFollowsField = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" isLoading onStop={fn()} />
    </div>
);

RingFollowsField.play = async ({ canvasElement }) => {
    const ring = canvasElement.querySelector('.plus-generative-border');
    await expect(ring.style.getPropertyValue('--generative-border-radius')).toBe('var(--radius-control-lg)');
    const box = canvasElement.querySelector('.plus-field');
    await expect(getComputedStyle(box).borderTopLeftRadius).toBe('10px');
    const stop = within(canvasElement).getByRole('button', { name: 'Stop generating' });
    await expect(getComputedStyle(stop).borderTopLeftRadius).toBe('6px');
};

/* --------------------------------------------------------------- enter-sends */

export const EnterSends = () => {
    const onSubmit = fn();
    return (
        <div style={wrap}>
            <PromptInput label="Message to AI chat" onSubmit={onSubmit} />
        </div>
    );
};

/** Enter sends the typed text and, uncontrolled, clears the field. */
EnterSends.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    await userEvent.type(field, 'Summarize this session');
    await userEvent.keyboard('{Enter}');
    await expect(field).toHaveValue('');
};

/* ----------------------------------------------------------- shift-enter */

export const ShiftEnterStartsALine = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" onSubmit={fn()} />
    </div>
);

/** Shift+Enter starts a new line instead of sending. */
ShiftEnterStartsALine.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    await userEvent.type(field, 'Line one');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await userEvent.type(field, 'Line two');
    await expect(field).toHaveValue('Line one\nLine two');
};

/* -------------------------------------------------------------------- empty */

export const CannotSendWhenEmpty = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" onSubmit={fn()} />
    </div>
);

CannotSendWhenEmpty.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const send = canvas.getByRole('button', { name: 'Send' });
    await expect(send).toBeDisabled();
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    await userEvent.type(field, '   ');
    await expect(send, 'whitespace-only is still empty').toBeDisabled();
};

/* ------------------------------------------------------------------ loading */

export const Loading = () => (
    <div style={wrap}>
        <PromptInput
            label="Message to AI chat"
            defaultValue="Drafting a reply…"
            isLoading
            onStop={fn()}
            onSubmit={fn()}
        />
    </div>
);

/** While loading, the send button becomes Stop and the field is ringed. */
Loading.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stop = canvas.getByRole('button', { name: 'Stop generating' });
    await expect(stop).toBeEnabled();
    await expect(canvas.queryByRole('button', { name: 'Send' })).toBeNull();
    await expect(canvasElement.querySelector('.plus-generative-border__ring')).not.toBeNull();
    await userEvent.click(stop);
};

/* -------------------------------------------------------------------- slots */

export const WithSlots = () => (
    <div style={wrap}>
        <PromptInput
            label="Message to AI chat"
            placeholder="Ask anything"
            startSlot={<i className={iconClass('image')} aria-hidden="true" title="Add a picture" />}
            attachments={[{ name: 'session-notes.pdf', status: 'done' }]}
            actions={<i className={iconClass('microphone')} aria-hidden="true" title="Dictate" />}
            onSubmit={fn()}
        />
    </div>
);

WithSlots.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('.plus-file-item__label')).toHaveTextContent('session-notes.pdf');
    await expect(canvasElement.querySelector('.fa-image')).not.toBeNull();
    await expect(canvasElement.querySelector('.fa-microphone')).not.toBeNull();
    // The toolbar sits under the text, with send at its end.
    const area = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    const send = canvas.getByRole('button', { name: 'Send' });
    await expect(send.getBoundingClientRect().top).toBeGreaterThanOrEqual(area.getBoundingClientRect().bottom);
};

/* --------------------------------------------------------------- send rules */

const onSend = fn();

/** An uploaded file alone can send, and `onSubmit` hears it in its second argument. */
export const SendsAttachment = () => (
    <div style={wrap}>
        <PromptInput
            label="Message to AI chat"
            attachments={[{ name: 'session-notes.pdf', status: 'done' }]}
            onSubmit={onSend}
        />
    </div>
);

SendsAttachment.play = async ({ canvasElement }) => {
    onSend.mockClear();
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Send' }));
    // Focus stays with the text, so the next message can be typed at once.
    await expect(within(canvasElement).getByRole('textbox', { name: 'Message to AI chat' })).toHaveFocus();
    await expect(onSend).toHaveBeenCalledWith('', { skill: null, attachments: [{ name: 'session-notes.pdf', status: 'done' }] });
};

export const UploadingHoldsSend = () => (
    <div style={wrap}>
        <PromptInput
            label="Message to AI chat"
            defaultValue="Read these notes"
            attachments={[{ name: 'session-notes.pdf', status: 'uploading', progress: 40 }]}
            onSubmit={fn()}
        />
    </div>
);

UploadingHoldsSend.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Send' })).toBeDisabled();
};

/* ------------------------------------------------------------- attachments */

const onFiles = fn();
const file = (name, type) => new File(['x'], name, { type });
// Native events: testing-library copies a DataTransfer into an empty one.
const drag = (type, target, data) => fireEvent(target, new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
const paste = (target, data) => fireEvent(target, new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
const transfer = (...files) => {
    const data = new DataTransfer();
    files.forEach((item) => data.items.add(item));
    return data;
};

/** Files it would turn away, held over it: it looks disabled, keeps the draft, and says what it takes in the line below. */
export const DragRejected = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" accept=".pdf" defaultValue="Read these notes" onAddFiles={fn()} onSubmit={fn()} />
    </div>
);

DragRejected.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const area = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    area.focus();
    const held = transfer(file('photo.png', 'image/png'));
    drag('dragenter', area, held);
    drag('dragover', area, held);
    const why = await canvas.findByText('You can only add a .pdf file here.');
    await expect(why).toBeVisible();
    const box = canvasElement.querySelector('.plus-field');
    await expect(why.getBoundingClientRect().top, 'the reason is under the box').toBeGreaterThanOrEqual(box.getBoundingClientRect().bottom);
    // Read once: the probe changes the page, which would run `waitFor` again and never let the transition end.
    const edge = tokenColor(canvasElement, '--ds-border-disabled');
    await waitFor(() => expect(getComputedStyle(box).borderTopColor).toBe(edge));
    await expect(getComputedStyle(box).borderTopStyle).toBe('solid');
    await expect(getComputedStyle(box).outlineStyle, 'no focus ring').toBe('none');
    await expect(getComputedStyle(area).color).toBe(tokenColor(canvasElement, '--ds-text-disabled'));
    // Only a look: focus and the draft stay.
    await expect(area).toHaveFocus();
    await expect(area).toHaveValue('Read these notes');
};

export const AddsFiles = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" accept=".pdf" maxFiles={1} onAddFiles={onFiles} onSubmit={fn()} />
    </div>
);

/** Drop, paste and the attach button all add files; a refusal names each file and says what to do. */
AddsFiles.play = async ({ canvasElement }) => {
    onFiles.mockClear();
    const canvas = within(canvasElement);
    const area = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    await expect(canvas.getByRole('button', { name: 'Attach files' })).toBeEnabled();

    // Drops land on what is under the pointer, inside the field.
    drag('dragenter', area, transfer(file('a.pdf', 'application/pdf')));
    drag('dragover', area, transfer(file('a.pdf', 'application/pdf')));
    await expect(await canvas.findByText('Drop files to attach')).toBeVisible();
    // The resting fill with the ring says to drop it here.
    const box = canvasElement.querySelector('.plus-field');
    await expect(getComputedStyle(box).outlineStyle).toBe('solid');
    await expect(getComputedStyle(box).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-input'));
    drag('drop', area, transfer(file('a.pdf', 'application/pdf')));
    await expect(onFiles).toHaveBeenLastCalledWith([expect.any(File)], 'drop');
    await waitFor(() => expect(canvas.queryByText('Drop files to attach')).toBeNull());

    paste(area, transfer(file('b.pdf', 'application/pdf')));
    await expect(onFiles).toHaveBeenLastCalledWith([expect.any(File)], 'paste');

    // The picker's own input takes no pointer: the button opens it.
    await userEvent.setup({ pointerEventsCheck: 0 }).upload(canvasElement.querySelector('input[type="file"]'), file('c.pdf', 'application/pdf'));
    await expect(onFiles).toHaveBeenLastCalledWith([expect.any(File)], 'pick');

    onFiles.mockClear();
    drag('dragenter', area, transfer(file('d.png', 'image/png')));
    drag('dragover', area, transfer(file('d.png', 'image/png')));
    await expect(await canvas.findByText('You can only add a .pdf file here.')).toBeVisible();
    drag('drop', area, transfer(file('d.png', 'image/png')));
    const refusal = () => canvasElement.querySelector('.plus-prompt-input__refusal');
    await waitFor(() => expect(refusal()).toHaveTextContent("d.png wasn't added. Choose a .pdf file."));
    await expect(onFiles).not.toHaveBeenCalled();

    drag('drop', area, transfer(file('e.pdf', 'application/pdf'), file('f.pdf', 'application/pdf')));
    await waitFor(() => expect(refusal()).toHaveTextContent("f.pdf wasn't added. Choose one file."));
};

/* ------------------------------------------------------------------ skills */

// Examples only: PLUS ships no AI skill until a surface needs one.
const SKILLS = [
    { value: 'summarize', label: 'Summarize session notes', description: 'Example skill', icon: 'summarize' },
    { value: 'tidy', label: 'Tidy a note', description: 'Example skill', icon: 'broom' },
    { value: 'follow-up', label: 'Draft a follow-up question', description: 'Example skill', icon: 'ask' },
];
const onSkillSend = fn();

export const Skills = () => (
    <div style={{ ...wrap, paddingTop: '220px' /* demo frame: room for the menu */ }}>
        <PromptInput label="Message to AI chat" skills={SKILLS} onSubmit={onSkillSend} />
    </div>
);

/** `/` opens and filters the list; Enter or Tab picks; Backspace at the start removes. */
Skills.play = async ({ canvasElement }) => {
    onSkillSend.mockClear();
    const canvas = within(canvasElement);
    // The list is on the document body, outside the canvas.
    const body = within(document.body);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });

    // The list opens on typing the browser calls a person's, which `userEvent` is not.
    field.focus();
    await type('/tid');
    // The text area keeps its role while the list is open.
    await expect(canvas.getByRole('textbox', { name: 'Message to AI chat' })).toHaveAttribute('aria-controls');
    await waitFor(() => expect(body.getAllByRole('option')).toHaveLength(1));
    // Not `keys`: while it runs, ui-sdk's test kit takes what is announced.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByText('Tidy a note')).toBeVisible());
    await expect(field).toHaveValue('');
    await expect(field).toHaveFocus();
    await waitFor(() => expect(heard()).toBe('Skill added: Tidy a note'));

    await userEvent.keyboard('{Backspace}');
    await expect(canvas.queryByText('Tidy a note')).toBeNull();
    await waitFor(() => expect(heard()).toBe('Skill removed: Tidy a note'));

    // user-event keeps its own copy of the value, which the pick's own write
    // does not reach; clearing brings the two back together.
    await userEvent.clear(field);
    field.focus();
    await type('Help /');
    await keys('Escape');
    await waitFor(() => expect(body.queryByRole('listbox')).toBeNull());
    await expect(field).toHaveValue('Help /');
    await userEvent.clear(field);

    field.focus();
    await type('/');
    await keys('ArrowDown', 'Tab');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove skill Tidy a note' })).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Remove skill Tidy a note' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Remove skill Tidy a note' })).toBeNull());
    await expect(field).toHaveFocus();

    await userEvent.click(canvas.getByRole('button', { name: 'Skills' }));
    await body.findByRole('option', { name: /Summarize session notes/ });
    // Another press closes the list, and the next one opens it again.
    await userEvent.click(canvas.getByRole('button', { name: 'Skills' }));
    await waitFor(() => expect(body.queryByRole('listbox')).toBeNull());
    await expect(canvas.getByRole('button', { name: 'Skills' })).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(canvas.getByRole('button', { name: 'Skills' }));
    await userEvent.click(await body.findByRole('option', { name: /Summarize session notes/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    await expect(onSkillSend).toHaveBeenCalledWith('', { skill: 'summarize', attachments: [] });
};

// Made-up people, for the example only.
const PEOPLE = [
    { value: 'maya', label: 'Maya Chen', description: 'Example person' },
    { value: 'sam', label: 'Sam Ortiz', description: 'Example person' },
    { value: 'lee', label: 'Lee Park', description: 'Example person' },
];

export const Mentions = () => (
    <div style={{ ...wrap, paddingTop: '220px' /* demo frame: room for the list */ }}>
        <PromptInput label="Message to AI chat" mentions={PEOPLE} onSubmit={fn()} />
    </div>
);

/** `@` lists the people; Enter picks one and writes the name in the text. */
Mentions.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });

    field.focus();
    await type('@ma');
    await waitFor(() => expect(body.getAllByRole('option')).toHaveLength(1));
    await expect(body.getByRole('listbox', { name: 'Mentions' })).toBeVisible();
    await keys('Enter');
    await waitFor(() => expect(body.queryByRole('listbox')).toBeNull());
    await expect(field).toHaveValue('@Maya Chen ');
    await expect(field).toHaveFocus();
};

export const NoSkills = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" onSubmit={fn()} />
    </div>
);

NoSkills.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox', { name: 'Message to AI chat' }), '/');
    await expect(canvas.queryByRole('listbox')).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Skills' })).toBeNull();
};

/* -------------------------------------------------------------------- composition */

export const ComposingDoesNotSend = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" onSubmit={fn()} />
    </div>
);

/** An input method's own Enter, mid-composition, does not submit. */
ComposingDoesNotSend.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    await userEvent.type(field, '日本語');
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
    await expect(field).toHaveValue('日本語');
};

/* ------------------------------------------------------------------- states */

/** `state="focus"` draws the focus ring still, for documentation. */
export const Focused = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" placeholder="Ask anything" state="focus" onSubmit={fn()} />
    </div>
);

export const Disabled = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" placeholder="Ask anything" disabled onSubmit={fn()} />
    </div>
);

Disabled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox', { name: 'Message to AI chat' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Send' })).toBeDisabled();
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => {
    const [value, setValue] = useState('');
    return (
        <div style={wrap}>
            <PromptInput
                {...args}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onSubmit={(text) => { setValue(''); args.onSubmit?.(text); }}
            />
        </div>
    );
};
Interactive.args = { label: 'Message to AI chat', placeholder: 'Ask anything', disabled: false, isLoading: false };

/** Grow, then scroll: a prompt longer than five lines grows to its maximum height and scrolls inside itself; the send button stays at the bottom and nothing leaves the field. */
export const Overflow = () => (
    <div style={wrap}>
        <PromptInput label="Message to AI chat" defaultValue={Array.from({ length: 10 }, (_, i) => `${i + 1}. ${LONG_TOPIC}`).join('\n')} onSubmit={fn()} />
    </div>
);

Overflow.play = async ({ canvasElement }) => {
    const box = canvasElement.querySelector('.plus-field');
    const area = within(canvasElement).getByRole('textbox', { name: 'Message to AI chat' });
    const send = within(canvasElement).getByRole('button', { name: 'Send' });
    const max = tokenLength(canvasElement, '--prompt-input-line') * 5 + tokenLength(canvasElement, '--pad-y-md') * 2;
    await expect(Math.round(area.getBoundingClientRect().height), 'it stops at five lines').toBe(Math.round(max));
    await expect(area.scrollHeight, 'the rest scrolls inside').toBeGreaterThan(area.clientHeight);
    await expect(getComputedStyle(area).overflowY).toBe('auto');
    await expect(insets(send, box).bottom, 'send stays at the bottom').toBe(4);
    await expectNoSilentClip(canvasElement);
    await expectInsideWell(box, canvasElement.firstElementChild);
    area.scrollTop = area.scrollHeight;
    await expect(area.scrollTop + area.clientHeight, 'the last line is reachable').toBeGreaterThanOrEqual(area.scrollHeight - 1);
};
