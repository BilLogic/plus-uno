import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { expectRest, expectHovered, expectFocused, expectDisabled, expectInvalid, expectReadOnly } from '../_internal/fieldStatePlays';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { Button } from '@/components';
import { typeFast } from '@/storybook-docs/lib/type-fast';
import TextArea from './TextArea';
import { groupArgTypes } from '@/lib/propGroups.js';
import { LONG_SENTENCE, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';

export default {
    title: 'Components/Forms and inputs/Text area',
    component: TextArea,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A text area lets users enter long form text which spans over multiple lines. It starts 80 high, or taller with `rows`, and grows with its text to 10 lines.',
            },
        },
    },
    argTypes: groupArgTypes(TextArea, {
        label: { control: 'text', table: { category: 'Content' } },
        placeholder: { control: 'text', table: { category: 'Content' } },
        rows: { control: 'number', table: { category: 'Layout' } },
        maxLength: { control: 'number', table: { category: 'Content' } },
        spacing: { control: 'radio', options: ['default', 'compact'], table: { category: 'Design' } },
        appearance: { control: 'radio', options: ['standard', 'subtle'], table: { category: 'Design' } },
        invalid: { control: 'boolean', table: { category: 'Validation' } },
        errorMessage: { control: 'text', table: { category: 'Validation' } },
        warningMessage: { control: 'text', table: { category: 'Validation' } },
        successMessage: { control: 'text', table: { category: 'Validation' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
        required: { control: 'boolean', table: { category: 'Content' } },
        isLabelHidden: { control: 'boolean', table: { category: 'Content' } },
        style: { table: { disable: true } },
        value: { control: false, table: { disable: true } },
        defaultValue: { control: false, table: { disable: true } },
        onChange: { control: false, table: { disable: true } },
        onSave: { table: { disable: true } },
        id: { control: false, table: { disable: true } },
        name: { control: false, table: { disable: true } },
        className: { control: false, table: { disable: true } },
    }),
};

const fieldWrap = { maxWidth: '400px' /* demo frame */ };
const px = (value) => Math.round(parseFloat(value));

export const Overview = () => (
    <div style={fieldWrap}>
        <TextArea id="text-area-overview" label="Session notes" placeholder="What did you cover?" rows={3} />
    </div>
);

Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formTextArea }
    }
};

/** Rows: the field starts 80 high, or taller with `rows`. */
export const Rows = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--stack-2xl) var(--inline-2xl)', maxWidth: '1000px' /* token gap: 1000px */ }}>
        {[1, 3, 6].map((rows) => (
            <div key={rows}>
                <DemoLabel>{rows === 1 ? '1 ROW' : `${rows} ROWS`}</DemoLabel>
                <TextArea id={`text-area-rows-${rows}`} label={`${rows} rows`} isLabelHidden placeholder="What did you cover?" rows={rows} />
            </div>
        ))}
    </div>
);

Rows.play = async ({ canvasElement }) => {
    const height = (rows) => Math.round(
        canvasElement.querySelector(`#text-area-rows-${rows}`).closest('.plus-field').getBoundingClientRect().height,
    );
    await expect(canvasElement.querySelector('#text-area-rows-1').getAttribute('rows')).toBe('1');
    await expect(height(1)).toBe(80);
    await expect(height(3)).toBe(80);
    await expect(height(6)).toBeGreaterThan(80);
};

/** Spacing: the same 80 minimum, with 10 corners at both spacings. A compact text area is taller than 40. */
export const Spacing = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: '600px' /* token gap: 600px */ }}>
        {['default', 'compact'].map((spacing) => (
            <div key={spacing}>
                <DemoLabel>{spacing.toUpperCase()}</DemoLabel>
                <TextArea id={`text-area-spacing-${spacing}`} label={`${spacing} text area`} isLabelHidden placeholder="What did you cover?" spacing={spacing} rows={2} />
            </div>
        ))}
    </div>
);

Spacing.play = async ({ canvasElement }) => {
    const box = (spacing) => canvasElement.querySelector(`#text-area-spacing-${spacing}`).closest('.plus-field');
    await expect(px(getComputedStyle(box('default')).borderTopLeftRadius)).toBe(10);
    await expect(px(getComputedStyle(box('compact')).borderTopLeftRadius)).toBe(10);
};



/** One story per value, for the Examples tab. */
export const Rows1 = () => <div style={fieldWrap}><TextArea label="Notes" placeholder="What did you cover?" rows={1} /></div>;
export const Rows3 = () => <div style={fieldWrap}><TextArea label="Notes" placeholder="What did you cover?" rows={3} /></div>;
export const Rows6 = () => <div style={fieldWrap}><TextArea label="Notes" placeholder="What did you cover?" rows={6} /></div>;

export const SpacingDefault = () => <div style={fieldWrap}><TextArea label="Notes" placeholder="What did you cover?" spacing="default" rows={2} /></div>;
export const SpacingCompact = () => <div style={fieldWrap}><TextArea label="Notes" placeholder="What did you cover?" spacing="compact" rows={2} /></div>;

export const Filled = () => <div style={fieldWrap}><TextArea label="Notes" defaultValue="Worked through slope and intercepts." /></div>;
export const Success = () => <div style={fieldWrap}><TextArea label="Notes" defaultValue="Worked through slope and intercepts." successMessage="Looks good." /></div>;
export const Warning = () => <div style={fieldWrap}><TextArea label="Notes" defaultValue="Short note" warningMessage="This is shorter than most notes." /></div>;

/** Focus is a ring only: no fill, border or text color changes. */
export const FocusRing = () => (
    <div style={{ maxWidth: '600px' /* token gap: 600px */ }}>
        <TextArea id="text-area-focus" label="Notes" placeholder="What did you cover?" />
    </div>
);

FocusRing.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Notes' });
    const box = field.closest('.plus-field');
    const rest = { fill: getComputedStyle(box).backgroundColor, border: getComputedStyle(box).borderTopColor };
    await userEvent.click(field);
    await waitFor(() => expect(getComputedStyle(box).outlineStyle).toBe('solid'));
    await expect(px(getComputedStyle(box).outlineWidth)).toBe(2);
    await expect(getComputedStyle(box).backgroundColor, 'focus changes no fill').toBe(rest.fill);
    await expect(getComputedStyle(box).borderTopColor, 'focus changes no border').toBe(rest.border);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box).outlineColor, `${mode}: ring`).toBe(token('--ds-border-focused'));
    });
};

/** Count: with `maxLength`, a count on the right of the caption, beside any error. */
export const Count = () => {
    const [value, setValue] = useState('We covered linear equations.');
    return (
        <div style={fieldWrap}>
            <TextArea
                id="text-area-count"
                label="Session notes"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                maxLength={120}
                invalid={value.length < 40}
                errorMessage="Add a little more detail."
            />
        </div>
    );
};

Count.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Session notes' });
    const count = canvasElement.querySelector('.plus-field-caption__count');

    await expect(count).toHaveTextContent('28 / 120');
    await expect(canvas.getByRole('alert')).toHaveTextContent('Add a little more detail.');
    await expect(field.getAttribute('maxlength')).toBe('120');

    await userEvent.type(field, ' And slope, and intercepts.');
    await expect(count).toHaveTextContent('55 / 120');
    await expect(canvas.queryByRole('alert')).toBeNull();
};

/**
 * Subtle: plain text until hovered or edited. Save and Cancel show while
 * editing, and the field stays open when focus leaves it.
 */
export const Subtle = (args) => {
    const [saved, setSaved] = useState('Worked through slope.');
    return (
        <div style={fieldWrap}>
            <TextArea
                id="text-area-subtle"
                label="Session notes"
                appearance="subtle"
                rows={2}
                value={saved}
                onSave={async (next) => {
                    if (args.onSave) args.onSave(next);
                    await new Promise((resolve) => setTimeout(resolve, 150));
                    if (next.includes('fail')) throw new Error('Notes could not be saved.');
                    setSaved(next);
                }}
            />
        </div>
    );
};
Subtle.args = { onSave: fn() };

Subtle.parameters = {
    redline: {
        accept: [
            {
                rule: 'center-line',
                selector: 'div > div.plus-field-stack.plus-text-area > div.plus-field.plus-field--default',
                label: 'span | saving…',
                reason: 'The save status sits on the first line of a field that holds several lines.',
            },
        ],
    },
};

Subtle.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Session notes' });

    await expect(canvas.queryByRole('button', { name: 'Save' })).toBeNull();

    await userEvent.click(field);
    await userEvent.type(field, ' Then intercepts.');
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeTruthy();
    await userEvent.tab({ shift: true });
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeTruthy();

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await expect(args.onSave).toHaveBeenCalledWith('Worked through slope. Then intercepts.');
    await expect(canvas.getByRole('status')).toHaveTextContent('saving…');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Save' })).toBeNull());

    await userEvent.click(field);
    await userEvent.type(field, ' Scratch that.');
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(field).toHaveValue('Worked through slope. Then intercepts.');

    await userEvent.click(field);
    await userEvent.type(field, ' fail');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('Notes could not be saved.'));
    await expect(field).toHaveValue('Worked through slope. Then intercepts. fail');
    await expect(field.getAttribute('aria-invalid')).toBe('true');
    await expect(canvas.getByRole('button', { name: 'Save' })).toBeTruthy();
};

export const Interactive = (args) => {
    const [value, setValue] = useState(args.value || '');

    return (
        <div style={fieldWrap}>
            <TextArea {...args} value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
    );
};

Interactive.args = {
    label: 'Session notes',
    placeholder: 'What did you cover?',
    spacing: 'default',
    appearance: 'standard',
    rows: 3,
    invalid: false,
    errorMessage: '',
    disabled: false,
    readOnly: false,
};

/** One story per state, for the Examples tab. */
const controlOf = (canvasElement) => within(canvasElement).getByRole('textbox', { name: 'Notes' });
const wrap = { maxWidth: '400px' /* demo frame */, minHeight: '40px' /* demo frame */ };

export const Rest = {
    render: () => <div style={wrap}><TextArea id="textarea-ex-rest" label="Notes" placeholder="What did you cover?" /></div>,
    play: async ({ canvasElement }) => expectRest(canvasElement, controlOf(canvasElement)),
};

export const Hovered = {
    render: () => <div style={wrap}><TextArea id="textarea-ex-hover" label="Notes" placeholder="What did you cover?" /></div>,
    play: async ({ canvasElement }) => expectHovered(canvasElement, controlOf(canvasElement)),
};

export const Focused = {
    render: () => <div style={wrap}><TextArea id="textarea-ex-focus" label="Notes" placeholder="What did you cover?" /></div>,
    play: async ({ canvasElement }) => expectFocused(canvasElement, controlOf(canvasElement)),
};

export const FieldDisabled = {
    render: () => <div style={wrap}><TextArea id="textarea-ex-disabled" label="Notes" placeholder="What did you cover?" disabled /></div>,
    play: async ({ canvasElement }) => expectDisabled(canvasElement, controlOf(canvasElement)),
};

export const FieldInvalid = {
    render: () => <div style={wrap}><TextArea id="textarea-ex-invalid" label="Notes" placeholder="What did you cover?" invalid errorMessage="Add a note." /></div>,
    play: async ({ canvasElement }) => expectInvalid(canvasElement, controlOf(canvasElement), { withIcon: false }),
};

export const FieldReadOnly = {
    render: () => <div style={wrap}><TextArea id="textarea-ex-readonly" label="Notes" placeholder="What did you cover?" readOnly /></div>,
    play: async ({ canvasElement }) => expectReadOnly(canvasElement, controlOf(canvasElement)),
};

const line = (n) => Array.from({ length: n }, (_, i) => `Line ${i + 1}`).join('\n');

/** Grow and stop: the box follows the text both ways, and scrolls inside past 10 lines. */
export const GrowsToTenLines = {
    render: () => <div style={fieldWrap}><TextArea id="text-area-grows" label="Session notes" /></div>,
    play: async ({ canvasElement }) => {
        const area = within(canvasElement).getByRole('textbox', { name: 'Session notes' });
        const box = area.closest('.plus-field');
        const height = () => Math.round(box.getBoundingClientRect().height);
        const lineHeight = parseFloat(getComputedStyle(area).lineHeight);
        // The room above and below the words scrolls with them.
        const wordsHeight = () => area.clientHeight - parseFloat(getComputedStyle(area).paddingTop) - parseFloat(getComputedStyle(area).paddingBottom);
        await expect(height()).toBe(80);

        await userEvent.click(area);
        await userEvent.paste(line(6));
        await expect(wordsHeight()).toBe(Math.round(6 * lineHeight));

        await userEvent.clear(area);
        await expect(height()).toBe(80);

        await userEvent.paste(line(14));
        await expect(wordsHeight()).toBe(Math.round(10.5 * lineHeight));
        await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
    },
};

/** A saved note reads in full: nothing hides below the box, and one line leaves no tall empty box. */
export const SubtleLongNote = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <TextArea id="text-area-subtle-long" label="Session notes" appearance="subtle" defaultValue={LONG_SENTENCE} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const area = within(canvasElement).getByRole('textbox', { name: 'Session notes' });
        await expect(area.clientHeight).toBeGreaterThanOrEqual(area.scrollHeight);

        await userEvent.click(area);
        const field = area.closest('.plus-field').getBoundingClientRect();
        const save = within(canvasElement).getByRole('button', { name: 'Save' }).getBoundingClientRect();
        // The ring reaches 4 past the field; Save starts beyond it.
        await expect(save.top - field.bottom).toBeGreaterThan(4);
    },
};

/** Grow: a long note wraps onto more lines inside the field's own width; it never scrolls sideways. */
export const Overflow = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <TextArea id="text-area-overflow" label="Session notes" rows={2} defaultValue={`${LONG_SENTENCE} ${LONG_SENTENCE}`} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const area = within(canvasElement).getByRole('textbox', { name: 'Session notes' });
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(area.closest('.plus-field') || area, canvasElement.firstElementChild);
        await expect(area.scrollWidth).toBeLessThanOrEqual(area.clientWidth + 1);
        await expect(getComputedStyle(area).resize).toBe('none');
        await expect(area.value).toBe(`${LONG_SENTENCE} ${LONG_SENTENCE}`);
        // The text is reachable: scrolling inside the field reaches the last line.
        area.scrollTop = area.scrollHeight;
        await expect(area.scrollTop + area.clientHeight).toBeGreaterThanOrEqual(area.scrollHeight - 1);
    },
};

const FAST_NOTE = 'Iris kept going today and added three fractions';

/** A page that holds the note through `onChange` gets every letter, however fast they come. */
export const FastTyping = {
    parameters: { docs: { disable: true } },
    render: () => {
        const [note, setNote] = useState('');
        return (
            <div style={fieldWrap}>
                <TextArea label="Notes" value={note} onChange={(event) => setNote(event.target.value)} />
                <output aria-label="Saved note">{note}</output>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const field = canvas.getByRole('textbox', { name: 'Notes' });
        await typeFast(field, FAST_NOTE);
        await expect(field).toHaveValue(FAST_NOTE);
        await expect(canvas.getByRole('status', { name: 'Saved note' })).toHaveTextContent(FAST_NOTE);
    },
};

/** The first letter after a blocked submit clears the message and stays in the field. */
export const FirstLetterAfterRequired = {
    parameters: { docs: { disable: true } },
    render: () => {
        const [note, setNote] = useState('');
        return (
            <form style={fieldWrap} onSubmit={(event) => event.preventDefault()}>
                <TextArea label="Notes" required errorMessage="Add a note before you send." value={note} onChange={(event) => setNote(event.target.value)} />
                <Button text="Send" type="submit" />
            </form>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const field = canvas.getByRole('textbox', { name: 'Notes' });
        await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
        await waitFor(() => expect(field).toBeInvalid());
        await expect(await canvas.findByRole('alert')).toHaveTextContent('Add a note before you send.');
        await typeFast(field, 'I');
        await expect(field).toHaveValue('I');
        await expect(field).not.toHaveAttribute('aria-invalid', 'true');
        await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
        await typeFast(field, 'ris');
        await expect(field).toHaveValue('Iris');
    },
};
