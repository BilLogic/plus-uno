import React, { useState } from 'react';
import { createAgent } from '@ui-sdk/react/agent';
import { expect, fireEvent, fn, spyOn, userEvent, within, waitFor } from 'storybook/test';
import { Button, Icon } from '@/components';
import PromptInput from './PromptInput';
import { heard } from '@/lib/heard';
import { keys, type } from '@/lib/trustedInput';
import { LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';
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
            startSlot={<Icon name="image" title="Add a picture" />}
            attachments={[{ name: 'session-notes.pdf', status: 'done' }]}
            actions={<Icon name="microphone" title="Dictate" />}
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

/** Files it would turn away, held over it: it looks disabled and keeps the draft, and a drop does nothing. */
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
    const box = canvasElement.querySelector('.plus-field');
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
    // The resting fill with the ring says to drop it here.
    const box = canvasElement.querySelector('.plus-field');
    await waitFor(() => expect(getComputedStyle(box).outlineStyle).toBe('solid'));
    await expect(getComputedStyle(box).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-input'));
    drag('drop', area, transfer(file('a.pdf', 'application/pdf')));
    await expect(onFiles).toHaveBeenLastCalledWith([expect.any(File)], 'drop');

    paste(area, transfer(file('b.pdf', 'application/pdf')));
    await expect(onFiles).toHaveBeenLastCalledWith([expect.any(File)], 'paste');

    // The picker's own input takes no pointer: the button opens it.
    await userEvent.setup({ pointerEventsCheck: 0 }).upload(canvasElement.querySelector('input[type="file"]'), file('c.pdf', 'application/pdf'));
    await expect(onFiles).toHaveBeenLastCalledWith([expect.any(File)], 'pick');

    onFiles.mockClear();
    drag('dragenter', area, transfer(file('d.png', 'image/png')));
    drag('dragover', area, transfer(file('d.png', 'image/png')));
    await waitFor(() => expect(box).toHaveClass('plus-field--disabled'));
    drag('drop', area, transfer(file('d.png', 'image/png')));
    await waitFor(() => expect(box).not.toHaveClass('plus-field--disabled'));
    const refusal = () => canvasElement.querySelector('.plus-prompt-input__refusal');
    // It looked disabled, so the drop does nothing.
    await expect(refusal()).toBeNull();
    await expect(onFiles).not.toHaveBeenCalled();

    paste(area, transfer(file('d.png', 'image/png')));
    await waitFor(() => expect(refusal()).toHaveTextContent("d.png wasn't added. Choose a .pdf file."));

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

/* ------------------------------------------- lists that change while open */

const SOME = (kind, count) => Array.from({ length: count }, (_, i) => ({ value: `${kind}-${i}`, label: `${kind} ${i}` }));
const listChanges = {};
const onPick = fn();

/** Its lists change under it, as a page does when a search or a load comes back. */
const ChangingLists = () => {
    const [count, setCount] = useState(4);
    listChanges.to = setCount;
    return (
        <div style={{ ...wrap, paddingTop: '220px' /* demo frame: room for the list */ }}>
            <PromptInput label="Message to AI chat" mentions={SOME('Person', count)} skills={SOME('Skill', count)} onSkillChange={onPick} />
        </div>
    );
};

const middleOf = (element) => {
    const box = element.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
};

const changingParts = (canvasElement) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Message to AI chat' });
    const body = within(document.body);
    return {
        field,
        listed: () => body.queryAllByRole('option').map((option) => option.textContent),
        option: (name) => body.getByRole('option', { name }),
        /** Opens a list of four and goes to the last one, then leaves `count`. */
        openAndChange: async (char, count) => {
            onPick.mockClear();
            listChanges.to(4);
            await userEvent.clear(field);
            field.focus();
            await type(char);
            await waitFor(() => expect(body.queryAllByRole('option')).toHaveLength(4));
            await keys('ArrowDown', 'ArrowDown', 'ArrowDown');
            listChanges.to(count);
            await waitFor(() => expect(body.queryAllByRole('option')).toHaveLength(count));
        },
    };
};

/** Enter picks a person or skill that is on show, never one that has left the list. */
export const ListShrinksWhileOpen = () => <ChangingLists />;
ListShrinksWhileOpen.play = async ({ canvasElement }) => {
    const p = changingParts(canvasElement);
    await p.openAndChange('@', 1);
    await waitFor(() => expect(p.option('Person 0'), 'the one left is what Enter picks').toHaveAttribute('aria-selected', 'true'));
    await keys('Enter');
    await expect(p.field).toHaveValue('@Person 0 ');

    await p.openAndChange('/', 1);
    await waitFor(() => expect(p.option('Skill 0')).toHaveAttribute('aria-selected', 'true'));
    await keys('Enter');
    await waitFor(() => expect(onPick).toHaveBeenCalledWith('Skill-0'));
    await expect(onPick, 'and nothing else').toHaveBeenCalledTimes(1);
};

/** A list that empties closes, and Enter leaves the picked skill and the words alone. */
export const ListEmptiesWhileOpen = () => <ChangingLists />;
ListEmptiesWhileOpen.play = async ({ canvasElement }) => {
    const p = changingParts(canvasElement);
    for (const char of ['@', '/']) {
        await p.openAndChange(char, 0);
        await waitFor(() => expect(within(document.body).queryByRole('listbox')).toBeNull());
        await keys('Enter');
        await expect(p.field).not.toHaveValue(expect.stringContaining('Person'));
        await expect(onPick).not.toHaveBeenCalled();
    }
};

/** What was reached with the arrows stays reached when others come and go around it, and late ones show at once. */
export const ListGrowsWhileOpen = () => <ChangingLists />;
ListGrowsWhileOpen.play = async ({ canvasElement }) => {
    const p = changingParts(canvasElement);
    await p.openAndChange('@', 6);
    await expect(p.option('Person 3'), 'still the one reached').toHaveAttribute('aria-selected', 'true');
    await keys('ArrowDown', 'ArrowDown', 'Enter');
    await expect(p.field).toHaveValue('@Person 5 ');
};

/** A mouse and a finger pick what they press after the list changed. */
export const ListShrinksThenPressed = () => <ChangingLists />;
ListShrinksThenPressed.play = async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    const p = changingParts(canvasElement);
    for (const pressOn of [pressAt, tapAt]) {
        await p.openAndChange('@', 2);
        await pressOn(...middleOf(p.option('Person 1')));
        await waitFor(() => expect(p.field).toHaveValue('@Person 1 '));
    }
};

const lateSkills = {};
/** Skills that load after "/" was typed show by themselves. After Escape they don't. */
export const SkillsArriveLate = () => {
    const [skills, setSkills] = useState([]);
    lateSkills.to = setSkills;
    return (
        <div style={{ ...wrap, paddingTop: '220px' /* demo frame: room for the list */ }}>
            <PromptInput label="Message to AI chat" mentions={PEOPLE} skills={skills} />
        </div>
    );
};
SkillsArriveLate.play = async ({ canvasElement }) => {
    const p = changingParts(canvasElement);
    p.field.focus();
    lateSkills.to(SKILLS);
    await new Promise((resolve) => { setTimeout(resolve, 100); });
    await expect(p.listed(), 'nobody asked for them').toHaveLength(0);
    lateSkills.to([]);
    await type('/');
    await expect(p.listed()).toHaveLength(0);
    lateSkills.to(SKILLS);
    await waitFor(() => expect(p.listed()).toHaveLength(SKILLS.length));
    await keys('Escape');
    await waitFor(() => expect(p.listed()).toHaveLength(0));
    lateSkills.to(SKILLS.slice(0, 2));
    await new Promise((resolve) => { setTimeout(resolve, 100); });
    await expect(p.listed(), 'closed by the person, so it stays closed').toHaveLength(0);
};

const onSlashSend = fn();
/** A page that hands over new lists each time it draws. A "/" word nothing matches is words, so the list stays shut and Enter sends. */
export const NewListsEveryRender = () => {
    const [text, setText] = useState('');
    return (
        <div style={{ ...wrap, paddingTop: '220px' /* demo frame: room for the list */ }}>
            <PromptInput label="Message to AI chat" value={text} onValueChange={setText} skills={[...SKILLS]} mentions={[...PEOPLE]} onSubmit={onSlashSend} />
        </div>
    );
};
NewListsEveryRender.play = async ({ canvasElement }) => {
    onSlashSend.mockClear();
    const p = changingParts(canvasElement);
    let opened = 0;
    p.field.focus();
    await type('/zz');
    await waitFor(() => expect(document.querySelector('.plus-prompt-skills')).toBeNull());
    const watch = new MutationObserver(() => { if (document.querySelector('.plus-prompt-skills')) opened += 1; });
    watch.observe(document.body, { childList: true, subtree: true });
    await type('z');
    await keys('Enter');
    watch.disconnect();
    await expect(opened, 'no list flashed').toBe(0);
    await expect(onSlashSend).toHaveBeenCalledWith('/zzz', expect.anything());
};

const pause = () => new Promise((resolve) => { setTimeout(resolve, 100); });

/** Escape shuts the list for that "@", whatever its people do after. The next "@" opens it. */
export const EscapeKeepsItShut = () => {
    const [people, setPeople] = useState(PEOPLE);
    lateSkills.people = setPeople;
    return (
        <div style={{ ...wrap, paddingTop: '220px' /* demo frame: room for the list */ }}>
            <PromptInput label="Message to AI chat" mentions={people} onSubmit={onSlashSend} />
        </div>
    );
};
EscapeKeepsItShut.play = async ({ canvasElement }) => {
    onSlashSend.mockClear();
    const p = changingParts(canvasElement);
    p.field.focus();
    await type('Hi @');
    await waitFor(() => expect(p.listed()).toHaveLength(PEOPLE.length));
    await keys('Escape');
    await waitFor(() => expect(p.listed()).toHaveLength(0));
    const refill = async () => {
        lateSkills.people([]);
        await pause();
        lateSkills.people([{ value: 'ann', label: 'Ann Lee' }]);
        await pause();
    };
    await refill();
    await expect(p.listed(), 'after it empties and refills').toHaveLength(0);
    await type('a');
    await pause();
    await expect(p.listed(), 'after the next letter').toHaveLength(0);
    await refill();
    await expect(p.listed(), 'and again').toHaveLength(0);
    await keys('Enter');
    await expect(onSlashSend, 'so Enter sends').toHaveBeenCalledWith('Hi @a', expect.anything());

    await type('@');
    await waitFor(() => expect(p.listed(), 'a new one opens').toHaveLength(1));
    await keys('Escape');
    await waitFor(() => expect(p.listed()).toHaveLength(0));
    await refill();
    await userEvent.keyboard('{Backspace}');
    await expect(p.field).toHaveValue('');
    await type('@');
    await waitFor(() => expect(p.listed(), 'and so does one typed again in its place').toHaveLength(1));
};

/* ------------------------------------------------ undo of an agent's words */

const DRAFT = 'Maya did well on slope today';
const undoKeys = () => pressKey('ControlOrMeta+z');

const Drafting = () => {
    const [text, setText] = useState('');
    return (
        <div style={wrap}>
            <PromptInput label="Message to AI chat" value={text} onValueChange={setText} />
            <Button text="Elsewhere" />
        </div>
    );
};

const replaceDraft = async (next) => {
    const agent = createAgent();
    const { ref } = agent.snapshot().find((entry) => entry.component === 'prompt-input');
    const { ok } = await agent.act({ steps: [{ ref, action: 'setValue', args: [next] }] });
    await expect(ok).toBe(true);
};

const typeDraft = async (field) => {
    field.focus();
    for (const letter of DRAFT) await pressKey(letter === ' ' ? 'Space' : letter);
    await expect(field).toHaveValue(DRAFT);
};

/** An agent replaces the words while the person is in the field: Undo brings them back, and Redo the agent's. */
export const UndoBringsTheDraftBack = () => <Drafting />;
UndoBringsTheDraftBack.play = async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    const field = within(canvasElement).getByRole('textbox', { name: 'Message to AI chat' });
    await typeDraft(field);
    await replaceDraft('Summarize my week');
    await expect(field).toHaveValue('Summarize my week');
    await expect(field.selectionStart, 'the caret is after it').toBe('Summarize my week'.length);
    await undoKeys();
    await expect(field, 'one Undo').toHaveValue(DRAFT);
    await pressKey('ControlOrMeta+Shift+z');
    await expect(field).toHaveValue('Summarize my week');
    await undoKeys();
    await expect(within(canvasElement).getByRole('button', { name: 'Send' }), 'and the draft can be sent').toBeEnabled();

    await replaceDraft('Line one\nLine two');
    await expect(field, 'more than one line').toHaveValue('Line one\nLine two');
    await undoKeys();
    await expect(field).toHaveValue(DRAFT);

    await replaceDraft('');
    await expect(field, 'an agent can empty it too').toHaveValue('');
    await undoKeys();
    await expect(field).toHaveValue(DRAFT);
};

/** The person had left the field: focus stays where they are, and Undo works once they come back by keyboard, mouse or finger. */
export const UndoAfterComingBack = () => <Drafting />;
UndoAfterComingBack.play = async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Message to AI chat' });
    const elsewhere = canvas.getByRole('button', { name: 'Elsewhere' });
    await typeDraft(field);
    for (const comeBack of [() => pressKey('Shift+Tab'), () => pressAt(...middleOf(field)), () => tapAt(...middleOf(field))]) {
        elsewhere.focus();
        await replaceDraft('Line one\nLine two');
        await replaceDraft('Summarize my week');
        await expect(elsewhere, 'an agent does not take focus').toHaveFocus();
        await comeBack();
        if (document.activeElement !== field) await pressKey('Shift+Tab');
        await waitFor(() => expect(field).toHaveFocus());
        await expect(field).toHaveValue('Summarize my week');
        await undoKeys();
        await expect(field).toHaveValue(DRAFT);
    }
};

/** An agent's "/" or "@" is words, not a person asking for the list. */
export const AgentTextOpensNoList = () => <div style={wrap}><PromptInput label="Message to AI chat" mentions={PEOPLE} /></div>;
AgentTextOpensNoList.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Message to AI chat' });
    field.focus();
    await replaceDraft('Ask @ma');
    await new Promise((resolve) => { setTimeout(resolve, 100); });
    await expect(field).toHaveValue('Ask @ma');
    await expect(within(document.body).queryByRole('listbox')).toBeNull();
};

/* --------------------------------------------------------- files, one name */

const PASTED = [{ name: 'image.png', status: 'done', onRemove: fn() }, { name: 'image.png', status: 'done', onRemove: fn() }];

/** Two pasted pictures have one name. Both show, and React has no key twice. */
export const TwoFilesOneName = {
    render: () => <div style={wrap}><PromptInput label="Message to AI chat" onAddFiles={fn()} attachments={PASTED} /></div>,
    beforeEach: () => {
        const errors = spyOn(console, 'error');
        return () => errors.mockRestore();
    },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getAllByText('image.png')).toHaveLength(2);
        // eslint-disable-next-line no-console
        await expect(console.error.mock.calls.filter(([message]) => String(message).includes('same key'))).toEqual([]);
    },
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
                onValueChange={(text) => setValue(text)}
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
