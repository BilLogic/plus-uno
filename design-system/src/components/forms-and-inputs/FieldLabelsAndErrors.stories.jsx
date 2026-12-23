import React from 'react';
import { expect } from 'storybook/test';

import { Button, Checkbox, CheckboxGroup, DateTimePicker, Fieldset, FileItem, FileUpload, RadioGroup, Range, Rating, RichTextEditor, SettingRow, Switch, TextField } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';

/**
 * Every field's label is one size, turns pale with its field, and sits the same
 * distance above it. An error's sign, where it has one, is level with the first
 * line of its message.
 */
export default {
    title: 'Components/Forms and inputs/Field labels and errors',
    tags: ['!dev', '!autodocs'],
};

const grid = { display: 'grid', gridTemplateColumns: 'repeat(2, 320px)', gap: '24px' };
const Cells = ({ cells }) => (
    <div style={grid}>
        {cells.map(([name, content]) => <div key={name} data-cell={name}>{content}</div>)}
    </div>
);

/** The element in `root` that itself holds the words `text`. */
const textIn = (root, text) => [...root.querySelectorAll('*')].find((el) => (
    [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() === text)
));
const inCell = (canvasElement, name, text = name) => textIn(canvasElement.querySelector(`[data-cell="${name}"]`), text);
const typeOf = (el) => {
    const { fontSize, lineHeight, fontWeight, letterSpacing } = getComputedStyle(el);
    return `${fontSize}/${lineHeight} ${fontWeight} ${letterSpacing}`;
};

/** Each field that names itself, with the words its labels show. */
const LABELED = [
    ['File upload', ['File upload'], (state) => <FileUpload label="File upload" labelMarker="optional" {...state} />],
    ['Date time picker', ['Date time picker', 'Date', 'Time'], (state) => <DateTimePicker label="Date time picker" labelMarker="optional" {...state} />],
    ['Rating', ['Rating', 'Comments'], (state) => <Rating label="Rating" labelMarker="optional" value={3} {...state} />],
    ['Range', ['Range'], (state) => <Range label="Range" defaultValue={40} {...state} />],
    ['Rich text editor', ['Rich text editor'], (state) => <RichTextEditor label="Rich text editor" {...state} />],
];

const CHOICES = ['Yes', 'No'];

/** Every field's label takes the Text field's type style. The question over a group of choices is a heading, one step larger. */
export const OneSize = {
    render: () => (
        <Cells cells={[
            ['Text field', <TextField label="Text field" />],
            ...LABELED.map(([name, , render]) => [name, render()]),
            ['Read-only file upload', <FileUpload label="Read-only file upload" readOnly />],
            ['Radio group', <RadioGroup legend="Radio group" options={CHOICES} />],
            ['Checkbox group', <CheckboxGroup legend="Checkbox group" options={CHOICES} />],
        ]}
        />
    ),
    play: async ({ canvasElement }) => {
        const label = typeOf(inCell(canvasElement, 'Text field'));
        const wrong = [...LABELED, ['Read-only file upload', ['Read-only file upload']]].flatMap(([name, texts]) => texts
            .map((text) => [`${name}: ${text}`, typeOf(inCell(canvasElement, name, text))])
            .filter(([, type]) => type !== label));
        await expect(wrong, `labels not in the Text field's ${label}`).toEqual([]);
        for (const name of ['Radio group', 'Checkbox group']) {
            await expect(getComputedStyle(inCell(canvasElement, name)).fontSize, `${name}: its question`).toBe('14px');
        }

        // Date and Time each sit as far above their box as a Text field's label does.
        const gapUnder = (el) => {
            const boxes = [...el.closest('[data-cell]').querySelectorAll('.plus-field')].map((box) => box.getBoundingClientRect().top - el.getBoundingClientRect().bottom);
            return Math.min(...boxes.filter((gap) => gap >= 0));
        };
        const gap = gapUnder(inCell(canvasElement, 'Text field'));
        for (const text of ['Date', 'Time']) {
            await expect(gapUnder(inCell(canvasElement, 'Date time picker', text)), `${text}: the gap above its box`).toBeCloseTo(gap, 0);
        }
    },
};

/** Reports every text in `texts` (`[name, element]`) that misses `token`, in every color mode, at once. */
const expectColor = async (canvasElement, texts, tokenName) => {
    const wrong = [];
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        for (const [name, el] of texts) {
            const { color } = getComputedStyle(el);
            if (color !== token(tokenName)) wrong.push(`${mode}: ${name} is ${color}`);
        }
    });
    await expect(wrong, `not in ${tokenName}`).toEqual([]);
};

/** A disabled field's label is pale, its marker and section labels with it. */
export const Disabled = {
    render: () => <Cells cells={LABELED.map(([name, , render]) => [name, render({ disabled: true })])} />,
    play: async ({ canvasElement }) => expectColor(canvasElement, [
        ...LABELED.flatMap(([name, texts]) => texts.map((text) => [`${name}: ${text}`, inCell(canvasElement, name, text)])),
        ...[...canvasElement.querySelectorAll('.plus-field-marker')].map((marker) => [`${marker.closest('[data-cell]').dataset.cell}: marker`, marker]),
    ], '--ds-text-disabled'),
};

const off = (options) => options.map((value) => ({ value, label: value, disabled: true }));
const ALL_OFF = [
    ['Radio group, disabled', <RadioGroup legend="Question" options={CHOICES} disabled labelMarker="optional" />],
    ['Checkbox group, disabled', <CheckboxGroup legend="Question" options={CHOICES} disabled />],
    ['Radio scale, disabled', <RadioGroup legend="Question" options={CHOICES} leadingText="Never" trailingText="Always" disabled />],
    ['Fieldset, disabled', <Fieldset legend="Question" disabled><Checkbox label="Yes" /></Fieldset>],
    ['Radio group, each option off', <RadioGroup legend="Question" options={off(CHOICES)} />],
    ['Checkbox group, each option off', <CheckboxGroup legend="Question" options={off(CHOICES)} />],
    ['Radio group tiles, each option off', <RadioGroup legend="Question" options={off(CHOICES)} appearance="tile" />],
    ['Radio group, each option off, with help', <RadioGroup legend="Question" options={off(CHOICES).map((option) => ({ ...option, tooltip: 'Closed for this term.' }))} />],
    ['Fieldset, each child off', <Fieldset legend="Question"><Checkbox label="Yes" disabled /><Checkbox label="No" disabled /></Fieldset>],
    ['Fieldset, a switch off', <Fieldset legend="Question"><Switch label="Remind me" disabled /></Fieldset>],
    ['Fieldset, a rating off', <Fieldset legend="Question"><Rating label="Score" disabled /></Fieldset>],
    ['Fieldset, a file upload off', <Fieldset legend="Question"><FileUpload label="Recording" disabled /></Fieldset>],
    ['Fieldset, a field with an info button off', <Fieldset legend="Question"><TextField label="Site" info="Where the session happens." disabled /></Fieldset>],
    ['Fieldset, a text editor off', <Fieldset legend="Question"><RichTextEditor label="Notes" disabled /></Fieldset>],
];
const SOME_ON = [
    ['Radio group, one option off', <RadioGroup legend="Question" options={[...off(['Yes']), 'No']} />],
    ['Checkbox group, one option off', <CheckboxGroup legend="Question" options={[...off(['Yes']), 'No']} />],
    ['Fieldset, one child off', <Fieldset legend="Question"><Checkbox label="Yes" disabled /><Checkbox label="No" /></Fieldset>],
    ['Fieldset, a text field on', <Fieldset legend="Question"><Checkbox label="Yes" disabled /><TextField label="Why" /></Fieldset>],
    ['Fieldset, a switch on', <Fieldset legend="Question"><Checkbox label="Yes" disabled /><Switch label="Remind me" /></Fieldset>],
    ['Fieldset, a rating on', <Fieldset legend="Question"><Checkbox label="Yes" disabled /><Rating label="Score" /></Fieldset>],
    ['Fieldset, a file upload on', <Fieldset legend="Question"><Switch label="Remind me" disabled /><FileUpload label="Recording" /></Fieldset>],
    ['Fieldset, a field with an info button on', <Fieldset legend="Question"><Switch label="Remind me" disabled /><TextField label="Site" info="Where the session happens." /></Fieldset>],
    ['Fieldset, a text editor on', <Fieldset legend="Question"><Rating label="Score" disabled /><RichTextEditor label="Notes" /></Fieldset>],
    ['Fieldset, a text editor to read', <Fieldset legend="Question"><FileUpload label="Recording" disabled /><RichTextEditor label="Notes" readOnly defaultValue="<p>Fractions.</p>" /></Fieldset>],
    ['Fieldset, only a text editor to read', <Fieldset legend="Question"><RichTextEditor label="Notes" readOnly defaultValue="<p>Fractions.</p>" /></Fieldset>],
    ['Fieldset, a switch and a button off', <Fieldset legend="Question"><Switch label="Remind me" /><Button text="Add" disabled /></Fieldset>],
    ['Fieldset, only a button off', <Fieldset legend="Question"><p>Nothing yet.</p><Button text="Add" disabled /></Fieldset>],
    ['Fieldset, a group on inside', <Fieldset legend="Question"><Checkbox label="Yes" disabled /><RadioGroup legend="Inner" options={CHOICES} /></Fieldset>],
    ['Fieldset, nothing to choose', <Fieldset legend="Question"><p>Nothing yet.</p></Fieldset>],
];

/**
 * A group's question turns pale only when nothing in the group can be chosen.
 * WCAG exempts the text of a disabled control from contrast, but axe can't tell
 * that a question belongs to a group whose options are each disabled.
 */
export const DisabledGroups = {
    parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
    render: () => <Cells cells={[...ALL_OFF, ...SOME_ON]} />,
    play: async ({ canvasElement }) => {
        const questions = (cells) => cells.map(([name]) => [name, inCell(canvasElement, name, 'Question')]);
        await expectColor(canvasElement, questions(ALL_OFF), '--ds-text-disabled');
        await expectColor(canvasElement, questions(SOME_ON), '--ds-text');
        await expectColor(canvasElement, [
            ['Radio group, disabled: marker', canvasElement.querySelector('.plus-field-marker')],
            ...['Never', 'Always'].map((end) => [`Radio scale, disabled: ${end}`, inCell(canvasElement, 'Radio scale, disabled', end)]),
        ], '--ds-text-disabled');
    },
};

const upload = (state) => (
    <FileUpload label="Recording" description="A .mp4 file." {...state}>
        <FileItem name="zoom_0.mp4" status="done" fileType="video" meta="48.2 MB" onRemove={() => {}} />
    </FileUpload>
);

/** What each element of `root` looks like, as `[what it is, its colors and pointer]`. */
const lookOf = (root) => [...root.querySelectorAll('*')].map((el) => {
    const { color, backgroundColor, borderTopColor, boxShadow, cursor } = getComputedStyle(el);
    return [`${el.tagName} ${el.textContent.trim()}`, { color, backgroundColor, borderTopColor, boxShadow, cursor }];
});

/** A File upload in a disabled Fieldset looks as one that is disabled itself: its label, box, buttons and rows. */
export const DisabledUploadInAGroup = {
    render: () => (
        <Cells cells={[
            ['Its own', upload({ disabled: true })],
            ['The group around it', <Fieldset aria-label="Session" disabled>{upload()}</Fieldset>],
        ]}
        />
    ),
    play: async ({ canvasElement }) => {
        const [own, inGroup] = ['Its own', 'The group around it']
            .map((name) => canvasElement.querySelector(`[data-cell="${name}"] .plus-file-upload-wrapper`));
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(inGroup.querySelector('.plus-file-upload-container')).backgroundColor, `${mode}: the box`).toBe(token('--ds-background-disabled'));
            await expect(lookOf(inGroup), `${mode}: every part`).toEqual(lookOf(own));
        });
    },
};

const LONG = 'That file is too large. Choose one under 10 MB, or ask your supervisor to add it for you.';
const SIGNED = [
    ['Text field', <TextField label="Text field" invalid errorMessage={LONG} />],
    ['File upload', <FileUpload label="File upload" validation="invalid" validationMessage={LONG} />],
    ['Date time picker', <DateTimePicker label="Date time picker" invalid errorMessage={LONG} />],
    ['Setting row', <SettingRow label="Setting row" error={LONG} control={<Switch />} />],
    ['One line', <TextField label="One line" invalid errorMessage="Enter a name." />],
];
const UNSIGNED = [
    ['Radio group', <RadioGroup legend="Radio group" options={CHOICES} error={LONG} />],
    ['Checkbox group', <CheckboxGroup legend="Checkbox group" options={CHOICES} error={LONG} />],
    ['Fieldset', <Fieldset legend="Fieldset" error={LONG}><Checkbox label="Yes" /></Fieldset>],
];

/** One field's error has one sign, the circle, in the words' red and level with their first line. A group's error is words alone. */
export const ErrorSigns = {
    render: () => <Cells cells={[...SIGNED, ...UNSIGNED]} />,
    play: async ({ canvasElement }) => {
        const messageIn = (name) => inCell(canvasElement, name, name === 'One line' ? 'Enter a name.' : LONG);
        for (const [name] of SIGNED) {
            const words = messageIn(name);
            const signs = words.parentElement.querySelectorAll('i');
            await expect(signs, `${name}: one sign`).toHaveLength(1);
            await expect(signs[0], `${name}: the circle`).toHaveClass('fa-circle-exclamation');
            const range = document.createRange();
            range.selectNodeContents(words);
            const [first, ...rest] = range.getClientRects();
            if (name !== 'One line') await expect(rest.length, `${name}: the message wraps`).toBeGreaterThan(0);
            const sign = signs[0].getBoundingClientRect();
            await expect(Math.abs((sign.top + sign.bottom) / 2 - (first.top + first.bottom) / 2), `${name}: the sign is level with the first line`).toBeLessThanOrEqual(1);
        }
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            for (const [name] of SIGNED) {
                const words = messageIn(name);
                await expect(getComputedStyle(words).color, `${mode}: ${name}: words`).toBe(token('--ds-text-danger'));
                await expect(getComputedStyle(words.parentElement.querySelector('i')).color, `${mode}: ${name}: sign`).toBe(token('--ds-text-danger'));
            }
            for (const [name] of UNSIGNED) await expect(getComputedStyle(messageIn(name)).color, `${mode}: ${name}`).toBe(token('--ds-text-danger'));
        });
        for (const [name] of UNSIGNED) {
            await expect(messageIn(name).querySelector('i'), `${name}: no sign`).toBeNull();
        }
    },
};
