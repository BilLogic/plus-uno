import React, { useState } from 'react';
import { Button, Modal, TextField } from '@/components';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';

import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { holdFor } from '../_internal/heldKeyPlay';
import { expectRest, expectHovered, expectFocused, expectDisabled, expectInvalid } from '../_internal/fieldStatePlays';
import { heard, listen } from '@/lib/heard';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';
import { OverlayContainer } from '@/lib/overlay';
import TagInput from './TagInput';
import { MANY_TAGS, expectNoSilentClip, expectInsideWell, expectNoBlankLine } from '../../_internal/overflowPlays';

/**
 * `TagInput` — a field of Tags with a text entry after them, modeled on
 * Notion's multi-select: typing filters a list of options, and Enter picks the
 * highlighted one or creates a new tag.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and each behavior the field promises has one. The list
 * renders in a portal on `document.body`, so the tests look for it there.
 */

export default {
    title: 'Components/Forms and inputs/Tag input',
    component: TagInput,
    tags: ['!dev', '!autodocs'],
    parameters: {
    },
};

const TOPICS = [
    { value: 'design-judgment', label: 'Design judgment', color: 'gray' },
    { value: 'decision-recall', label: 'Decision recall', color: 'purple' },
    { value: 'design-taxonomy', label: 'Design system taxonomy', color: 'blue' },
    { value: 'dev-coordination', label: 'Dev coordination', color: 'teal' },
];

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: '400px' /* demo frame */ };

const bodyOf = (canvasElement) => within(canvasElement.ownerDocument.body);
const tagsIn = (canvas, label) => within(canvas.getByRole('list', { name: `Selected: ${label}` }));

/** Typing filters the list and highlights the first match; Enter picks it. */
export const TypingFilters = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} />
    </div>
);

TypingFilters.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = bodyOf(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });

    await userEvent.click(input);
    const listbox = await body.findByRole('listbox', { name: 'Topics options' });
    await expect(within(listbox).getAllByRole('option')).toHaveLength(4);

    await userEvent.type(input, 'dec');
    // The one match, then the Create row: "dec" is not an option exactly.
    const options = within(listbox).getAllByRole('option');
    await expect(options).toHaveLength(2);
    await expect(options[0]).toHaveTextContent('Decision recall');
    await expect(options[1]).toHaveTextContent('Create dec');
    await expect(input).toHaveAttribute('aria-activedescendant', options[0].id);

    await userEvent.keyboard('{Enter}');
    await expect(tagsIn(canvas, 'Topics').getByText('Decision recall')).toBeInTheDocument();
    await expect(input).toHaveValue('');
    await waitFor(() => expect(heard()).toBe('Decision recall added'));
};

/**
 * A screen owns the options: this one adds what `onCreate` reports, as a
 * real caller would.
 */
const Owned = ({ onCreateSpy, initialOptions = TOPICS, ...props }) => {
    const [options, setOptions] = useState(initialOptions);
    return (
        <TagInput
            label="Topics"
            options={options}
            onCreate={({ value, color }) => {
                if (onCreateSpy) onCreateSpy({ value, color });
                setOptions((list) => [...list, { value, label: value, color }]);
            }}
            {...props}
        />
    );
};

const TAG_COLORS = ['gray', 'blue', 'green', 'purple', 'magenta', 'yellow', 'teal', 'orange', 'lime', 'brown'];

/**
 * When nothing matches, Create is highlighted and Enter creates the tag. The
 * new tag's random color is reported once, with its value.
 */
export const CreateWhenNothingMatches = {
    args: { onCreateSpy: fn() },
    render: (args) => <div style={stack}><Owned {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });

        await userEvent.click(input);
        await userEvent.type(input, 'Music');
        const listbox = await body.findByRole('listbox', { name: 'Topics options' });
        await expect(body.getByText('No results')).toBeInTheDocument();
        const create = within(listbox).getByRole('option', { name: 'Create Music' });
        await expect(input).toHaveAttribute('aria-activedescendant', create.id);

        // The row previews the tag it will create: a real Tag, in its color.
        const preview = create.querySelector('.plus-tag');
        await expect(preview).not.toBeNull();
        await expect(preview).toHaveTextContent('Music');
        const previewColor = TAG_COLORS.find((name) => preview.classList.contains(`plus-tag--${name}`));

        await userEvent.keyboard('{Enter}');
        await expect(tagsIn(canvas, 'Topics').getByText('Music')).toBeInTheDocument();
        await expect(args.onCreateSpy).toHaveBeenCalledTimes(1);
        const [{ value, color }] = args.onCreateSpy.mock.calls[0];
        await expect(value).toBe('Music');
        await expect(TAG_COLORS).toContain(color);
        await expect(color).toBe(previewColor);

        // Created once: typing it again offers the option, not a second Create.
        await userEvent.type(input, 'music');
        await expect(within(listbox).queryByRole('option', { name: /^Create/ })).not.toBeInTheDocument();
    },
};

/** Text that matches an option apart from letter case picks that option. */
export const MatchIgnoresCase = {
    args: { onCreateSpy: fn() },
    render: (args) => <div style={stack}><Owned {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });

        await userEvent.click(input);
        await userEvent.type(input, 'DESIGN JUDGMENT');
        const listbox = await body.findByRole('listbox', { name: 'Topics options' });
        await expect(within(listbox).queryByRole('option', { name: /^Create/ })).not.toBeInTheDocument();

        await userEvent.keyboard('{Enter}');
        await expect(tagsIn(canvas, 'Topics').getByText('Design judgment')).toBeInTheDocument();
        await expect(args.onCreateSpy).not.toHaveBeenCalled();
    },
};

/** A click on a row picks it, and the list stays open for the next one. */
export const ClickPicks = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} />
    </div>
);

ClickPicks.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = bodyOf(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
    const listbox = await body.findByRole('listbox', { name: 'Topics options' });

    await userEvent.click(within(listbox).getByRole('option', { name: 'Dev coordination' }));
    await userEvent.click(within(listbox).getByRole('option', { name: 'Decision recall' }));
    const tags = tagsIn(canvas, 'Topics');
    await expect(tags.getByText('Dev coordination')).toBeInTheDocument();
    await expect(tags.getByText('Decision recall')).toBeInTheDocument();
    await expect(body.getByRole('listbox', { name: 'Topics options' })).toBeInTheDocument();
};

/** Backspace in an empty entry removes the last tag, and says so. */
export const BackspaceRemovesTheLastTag = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} defaultValue={['Session prep', 'Tutor coaching']} />
    </div>
);

BackspaceRemovesTheLastTag.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });

    await userEvent.click(input);
    await userEvent.type(input, 'a');
    await userEvent.keyboard('{Backspace}');
    // The first Backspace deleted the typed letter; the tags are untouched.
    await expect(tagsIn(canvas, 'Topics').getByText('Tutor coaching')).toBeInTheDocument();

    await userEvent.keyboard('{Backspace}');
    await expect(tagsIn(canvas, 'Topics').queryByText('Tutor coaching')).not.toBeInTheDocument();
    await expect(tagsIn(canvas, 'Topics').getByText('Session prep')).toBeInTheDocument();
    await waitFor(() => expect(heard()).toBe('Tutor coaching removed'));
};

/** Left from the entry reaches the tags. Removing one moves focus to the tag beside it. */
export const KeysRemoveTags = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} defaultValue={['Session prep', 'Tutor coaching', 'Decision recall']} />
    </div>
);

KeysRemoveTags.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tags = tagsIn(canvas, 'Topics');
    const tagNamed = (name) => tags.getByText(name).closest('.plus-tag');

    await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(tagNamed('Tutor coaching')).toHaveFocus();

    await userEvent.keyboard('{Delete}');
    await expect(tags.queryByText('Tutor coaching')).not.toBeInTheDocument();
    await expect(tagNamed('Session prep')).toHaveFocus();
    await waitFor(() => expect(heard()).toBe('Tutor coaching removed'));

    tags.getByRole('button', { name: 'Remove Session prep' }).focus();
    await userEvent.keyboard('{Enter}');
    await expect(tagNamed('Decision recall')).toHaveFocus();
};

/** Esc closes the list and clears only the typed text; the tags stay. */
export const EscClearsOnlyTheText = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} defaultValue={['Session prep']} />
    </div>
);

EscClearsOnlyTheText.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = bodyOf(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });

    await userEvent.click(input);
    await userEvent.type(input, 'des');
    await userEvent.keyboard('{Escape}');
    await expect(input).toHaveValue('');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(body.queryByRole('listbox', { name: 'Topics options' })).not.toBeInTheDocument();
    await expect(tagsIn(canvas, 'Topics').getByText('Session prep')).toBeInTheDocument();
};

/** Pasting "a, b, c" makes three tags, trimmed, and an existing option is picked, not copied. */
export const PasteSplitsOnCommas = {
    args: { onCreateSpy: fn() },
    render: (args) => <div style={stack}><Owned {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });

        await userEvent.click(input);
        await userEvent.paste('Music,  Art , decision recall');
        const tags = tagsIn(canvas, 'Topics');
        await expect(tags.getAllByRole('listitem')).toHaveLength(3);
        await expect(tags.getByText('Music')).toBeInTheDocument();
        await expect(tags.getByText('Art')).toBeInTheDocument();
        await expect(tags.getByText('Decision recall')).toBeInTheDocument();
        await expect(args.onCreateSpy).toHaveBeenCalledTimes(2);
        await expect(input).toHaveValue('');
    },
};

/** Each pasted tag gets one of Tag's ten colors, reported with its value. */
export const PastedTagsGetTagColors = {
    args: { onCreateSpy: fn() },
    render: (args) => <div style={stack}><Owned {...args} initialOptions={[]} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });

        await userEvent.click(input);
        await userEvent.paste('Math, Reading, Writing');
        await expect(tagsIn(canvas, 'Topics').getAllByRole('listitem')).toHaveLength(3);
        await expect(args.onCreateSpy).toHaveBeenCalledTimes(3);
        const reported = args.onCreateSpy.mock.calls.map(([call]) => call);
        await expect(reported.map(({ value }) => value)).toEqual(['Math', 'Reading', 'Writing']);
        for (const { color } of reported) {
            await expect(TAG_COLORS).toContain(color);
        }
    },
};

/** A new value is cut to `maxLength`, and `onCreate` reports the cut value in a Tag color. */
export const MaxLength = {
    args: { onCreateSpy: fn() },
    render: (args) => <div style={stack}><Owned {...args} maxLength={5} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });
        await expect(input).toHaveAttribute('maxlength', '5');

        await userEvent.click(input);
        await userEvent.paste('Photography, Art');
        await expect(tagsIn(canvas, 'Topics').getByText('Photo')).toBeInTheDocument();
        await expect(tagsIn(canvas, 'Topics').getByText('Art')).toBeInTheDocument();
        await expect(args.onCreateSpy).toHaveBeenCalledTimes(2);
        const reported = args.onCreateSpy.mock.calls.map(([call]) => call);
        await expect(reported.map(({ value }) => value)).toEqual(['Photo', 'Art']);
        for (const { color } of reported) {
            await expect(TAG_COLORS).toContain(color);
        }
    },
};

/** At the pick limit, Create hides and the list says why. */
export const PickLimit = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} maxTags={2} defaultValue={['Session prep', 'Tutor coaching']} />
    </div>
);

PickLimit.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = bodyOf(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });

    await userEvent.click(input);
    await userEvent.type(input, 'Music');
    const listbox = await body.findByRole('listbox', { name: 'Topics options' });
    await expect(within(listbox).queryByRole('option', { name: /^Create/ })).not.toBeInTheDocument();
    await expect(body.getByText('You can pick up to 2')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    await expect(tagsIn(canvas, 'Topics').getAllByRole('listitem')).toHaveLength(2);
};

const MANY = ['Session prep', 'Tutor coaching', 'Reflections', 'Attendance', 'Training', 'Recordings', 'Compliance'];

/** Without focus, tags past one line collapse into "+n". With focus, every tag shows. */
export const CollapsesWithoutFocus = () => (
    <div style={{ ...stack, maxWidth: '280px' /* token gap: 280px */ }}>
        <TagInput label="Topics" options={TOPICS} defaultValue={MANY} />
    </div>
);

CollapsesWithoutFocus.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('list', { name: 'Selected: Topics' });
    const overflow = await within(list).findByRole('button', { name: /^\+\d+ more tags?$/ });
    await expect(overflow).toBeVisible();

    await userEvent.click(overflow);
    await expect(canvas.getByRole('combobox', { name: 'Topics' })).toHaveFocus();
    await waitFor(() => expect(within(list).queryByRole('button', { name: /more tag/ })).not.toBeInTheDocument());
    await expect(within(list).getByText('Compliance')).toBeVisible();
};

/**
 * The field fits its tags: every tag, "+n" included, is Tag's one height, 20,
 * and sits inside the field's border at any width, and the field stays as tall
 * as an Input.
 */
const WIDTHS = [160, 200, 240, 280, 360];

export const SmallFitsItsTags = () => (
    <div style={stack}>
        <TextField label="Small input" spacing="compact" />
        {WIDTHS.map((width) => (
            <div key={width} style={{ width }}>
                <TagInput label={`Topics at ${width}`} spacing="compact" options={TOPICS} defaultValue={MANY} />
            </div>
        ))}
    </div>
);

SmallFitsItsTags.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const smallInput = canvas.getByRole('textbox', { name: 'Small input' }).closest('.plus-field');
    const smallHeight = smallInput.getBoundingClientRect().height;
    for (const width of WIDTHS) {
        const list = canvas.getByRole('list', { name: `Selected: Topics at ${width}` });
        await within(list).findByRole('button', { name: /^\+\d+ more tags?$/ });

        const field = list.closest('.plus-field');
        const border = parseFloat(getComputedStyle(field).borderTopWidth);
        const inner = field.getBoundingClientRect();
        await expect(Math.abs(inner.height - smallHeight)).toBeLessThanOrEqual(0.5);
        const shown = [...list.querySelectorAll('.plus-tag')]
            .filter((tag) => tag.checkVisibility({ visibilityProperty: true }));
        await expect(shown.some((tag) => tag.matches('.plus-tag-group__overflow'))).toBe(true);
        for (const tag of shown) {
            const box = tag.getBoundingClientRect();
            await expect(Math.round(box.height)).toBe(20);
            await expect(box.top).toBeGreaterThanOrEqual(inner.top + border);
            await expect(box.bottom).toBeLessThanOrEqual(inner.bottom - border);
            await expect(box.right).toBeLessThanOrEqual(inner.right - border);
        }
    }
};

/**
 * A created tag holds a temporary id, saving, until the caller confirms it
 * with the id it stored. `onValueChange` reports both.
 */
const Confirming = ({ onValueChange }) => {
    const [confirm, setConfirm] = useState(null);
    return (
        <div style={stack}>
            <TagInput
                label="Topics"
                options={TOPICS}
                onValueChange={onValueChange}
                onCreate={() => new Promise((resolve) => setConfirm(() => resolve))}
            />
            <Button disabled={!confirm} onClick={() => confirm('topic-42')}>Confirm</Button>
        </div>
    );
};

export const TemporaryIdUntilConfirmed = {
    args: { onValueChange: fn() },
    render: (args) => <Confirming {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });

        await userEvent.click(input);
        await userEvent.type(input, 'Music{Enter}');
        const pending = args.onValueChange.mock.lastCall[0][0];
        await expect(pending.value).toMatch(/^new-/);
        await expect(pending.text).toBe('Music');

        await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
        await waitFor(() => expect(args.onValueChange.mock.lastCall[0][0].value).toBe('topic-42'));
    },
};

/** Read-only: the tags show on the read-only fill, with no × and no list. */
export const ReadOnly = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} defaultValue={['Session prep', 'Tutor coaching']} readOnly />
    </div>
);

ReadOnly.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = bodyOf(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });
    await expect(input).toHaveAttribute('readonly');
    await expect(input).toHaveAttribute('aria-readonly', 'true');
    await expect(input.tabIndex).toBeGreaterThanOrEqual(0);
    await expect(canvas.queryAllByRole('button', { name: /^Remove/ })).toHaveLength(0);

    await userEvent.click(input);
    await userEvent.keyboard('{Backspace}');
    await expect(body.queryByRole('listbox', { name: 'Topics options' })).not.toBeInTheDocument();
    await expect(tagsIn(canvas, 'Topics').getByText('Tutor coaching')).toBeInTheDocument();
};

/** Invalid: the danger border and icon, and the message under the field names the problem. */
export const Invalid = () => (
    <div style={stack}>
        <TagInput
            label="Topics"
            options={TOPICS}
            required
            invalid
            errorMessage="Pick at least one topic"
        />
    </div>
);

Invalid.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expectInvalid(canvasElement, input);
    await expect(input).toHaveAccessibleDescription('Pick at least one topic');
    await expect(canvas.getByRole('alert')).toHaveTextContent('Pick at least one topic');

    const box = input.closest('.plus-field');
    const message = canvasElement.querySelector('.plus-field-caption__message--invalid');
    await userEvent.click(input);
    const hint = await waitFor(() => {
        const el = document.querySelector('.plus-tag-input__hint');
        if (!el) throw new Error('the list has not opened');
        return el;
    });
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box).borderTopColor, `${mode}: invalid border`).toBe(token('--ds-border-danger'));
        await expect(getComputedStyle(message).color, `${mode}: invalid message`).toBe(token('--ds-text-danger'));
        await expect(getComputedStyle(hint).color, `${mode}: the list's hint`).toBe(token('--ds-text-subtle'));
    });
    await userEvent.keyboard('{Escape}');
};

/** Disabled: every tag is disabled, with no × and no entry. */
export const Disabled = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} defaultValue={['Session prep', 'Tutor coaching']} disabled />
    </div>
);

Disabled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: 'Topics' })).toBeDisabled();
    await expect(canvas.queryAllByRole('button', { name: /^Remove/ })).toHaveLength(0);
};

const ControlledField = () => {
    const [tags, setTags] = useState(['Session prep', 'Tutor coaching']);
    return <TagInput label="With onValueChange" options={TOPICS} value={tags} onValueChange={setTags} />;
};

/** A controlled field offers a × only when it has a handler to tell. */
export const Controlled = () => (
    <div style={stack}>
        <ControlledField />
        <TagInput label="No handler" options={TOPICS} value={['Session prep']} />
    </div>
);

Controlled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(tagsIn(canvas, 'No handler').queryAllByRole('button', { name: /^Remove/ })).toHaveLength(0);
    await userEvent.click(tagsIn(canvas, 'With onValueChange').getByRole('button', { name: 'Remove Session prep' }));
    await expect(tagsIn(canvas, 'With onValueChange').queryByText('Session prep')).not.toBeInTheDocument();
};

/**
 * A screen that owns its options and lets people tidy them where they pick
 * them: rename, delete, recolor and reorder, each reported to the caller,
 * which updates its list, as a real caller would.
 */
const Tidy = ({
    onRenameSpy, onDeleteSpy, onColorChangeSpy, onReorderSpy,
    menu = true, reorder = true, initialTags = [],
    // Storybook's own action args would replace the handlers below, so they are dropped.
    onRename, onDelete, onColorChange, onReorder,
    ...props
}) => {
    const [options, setOptions] = useState(TOPICS);
    const handlers = {};
    if (menu) {
        handlers.onRename = (value, name) => {
            if (onRenameSpy) onRenameSpy(value, name);
            setOptions((list) => list.map((option) => (option.value === value ? { ...option, label: name } : option)));
        };
        handlers.onDelete = (value) => {
            if (onDeleteSpy) onDeleteSpy(value);
            setOptions((list) => list.filter((option) => option.value !== value));
        };
        handlers.onColorChange = (value, color) => {
            if (onColorChangeSpy) onColorChangeSpy(value, color);
            setOptions((list) => list.map((option) => (option.value === value ? { ...option, color } : option)));
        };
    }
    if (reorder) {
        handlers.onReorder = (from, to) => {
            if (onReorderSpy) onReorderSpy(from, to);
            setOptions((list) => {
                const next = [...list];
                next.splice(to, 0, ...next.splice(from, 1));
                return next;
            });
        };
    }
    return <TagInput label="Topics" options={options} defaultValue={initialTags} {...handlers} {...props} />;
};

const tidyArgs = () => ({
    onRenameSpy: fn(), onDeleteSpy: fn(), onColorChangeSpy: fn(), onReorderSpy: fn(),
});

/** Opens the list and points at a row the way a mouse does, then returns its "…" button. */
const openMenuButton = async (canvasElement, name) => {
    const canvas = within(canvasElement);
    const body = bodyOf(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
    const listbox = await body.findByRole('listbox', { name: 'Topics options' });
    await userEvent.hover(within(listbox).getByRole('option', { name }));
    return body.findByRole('button', { name: `Options for ${name}` });
};

const rowNames = (canvasElement) => within(bodyOf(canvasElement).getByRole('listbox', { name: 'Topics options' }))
    .getAllByRole('option').map((option) => option.textContent);

/**
 * The "…" on a row opens its menu. Focus moves to the name, Enter renames, and
 * focus comes back to the "…". Esc leaves the name as it was.
 */
export const OptionMenuRenames = {
    args: tidyArgs(),
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const body = bodyOf(canvasElement);
        const more = await openMenuButton(canvasElement, 'Decision recall');
        await userEvent.click(more);

        const name = await body.findByRole('textbox', { name: 'Name' });
        await waitFor(() => expect(name).toHaveFocus());
        await expect(name).toHaveValue('Decision recall');

        await userEvent.keyboard('{Escape}');
        await expect(args.onRenameSpy).not.toHaveBeenCalled();
        await expect(body.queryByRole('listbox', { name: 'Options for Decision recall' })).not.toBeInTheDocument();
        await waitFor(() => expect(more).toHaveFocus());

        await userEvent.keyboard('{Enter}');
        const again = await body.findByRole('textbox', { name: 'Name' });
        await waitFor(() => expect(again).toHaveFocus());
        await userEvent.clear(again);
        await userEvent.type(again, 'Recall{Enter}');
        await expect(args.onRenameSpy).toHaveBeenCalledWith('decision-recall', 'Recall');
        await expect(body.getByRole('option', { name: 'Recall' })).toBeInTheDocument();
        await waitFor(() => expect(body.getByRole('button', { name: 'Options for Recall' })).toHaveFocus());
        await waitFor(() => expect(heard()).toBe('Decision recall renamed to Recall'));
    },
};

/** Delete removes the option, and a tag picked from it goes too. */
export const OptionMenuDeletes = {
    args: { ...tidyArgs(), initialTags: [TOPICS[1]] },
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        await userEvent.click(await openMenuButton(canvasElement, 'Decision recall'));
        const menu = await body.findByRole('listbox', { name: 'Options for Decision recall' });

        await userEvent.click(within(menu).getByRole('option', { name: 'Delete' }));
        await expect(args.onDeleteSpy).toHaveBeenCalledWith('decision-recall');
        await expect(body.queryByRole('option', { name: 'Decision recall' })).not.toBeInTheDocument();
        await expect(canvas.queryByRole('list', { name: 'Selected: Topics' })).not.toBeInTheDocument();
        await waitFor(() => expect(heard()).toBe('Decision recall deleted'));
    },
};

/**
 * The menu lists Tag's ten colors with the current one checked. A click
 * picks one; so do the arrow keys and Enter from the name field.
 */
export const OptionMenuChangesColor = {
    args: tidyArgs(),
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const body = bodyOf(canvasElement);
        const more = await openMenuButton(canvasElement, 'Decision recall');
        await userEvent.click(more);
        const menu = await body.findByRole('listbox', { name: 'Options for Decision recall' });
        const colors = within(within(menu).getByRole('group', { name: 'Color' })).getAllByRole('option');
        await expect(colors.map((row) => row.textContent)).toEqual(
            ['Gray', 'Blue', 'Green', 'Purple', 'Magenta', 'Yellow', 'Teal', 'Orange', 'Lime', 'Brown']
        );
        await expect(within(menu).getByRole('option', { name: 'Purple' })).toHaveAttribute('aria-selected', 'true');

        await userEvent.click(within(menu).getByRole('option', { name: 'Teal' }));
        await expect(args.onColorChangeSpy).toHaveBeenCalledWith('decision-recall', 'teal');
        await waitFor(() => expect(more).toHaveFocus());

        // The keyboard: Enter on the "…", then the arrows move real focus into the list.
        await userEvent.keyboard('{Enter}');
        const name = await body.findByRole('textbox', { name: 'Name' });
        await waitFor(() => expect(name).toHaveFocus());
        const reopened = body.getByRole('listbox', { name: 'Options for Decision recall' });
        await expect(within(reopened).getByRole('option', { name: 'Teal' })).toHaveAttribute('aria-selected', 'true');
        await userEvent.keyboard('{ArrowDown}');
        await expect(within(reopened).getByRole('option', { name: 'Delete' })).toHaveFocus();
        // Moving through the rows changes nothing; Enter does.
        await userEvent.keyboard('{ArrowDown}{ArrowUp}{ArrowDown}{ArrowDown}');
        await expect(args.onColorChangeSpy).toHaveBeenCalledTimes(1);
        await expect(args.onDeleteSpy).not.toHaveBeenCalled();
        await userEvent.keyboard('{Enter}');
        await expect(args.onColorChangeSpy).toHaveBeenLastCalledWith('decision-recall', 'blue');
        await waitFor(() => expect(more).toHaveFocus());

        // Picking the color it already has closes the menu too.
        await userEvent.keyboard('{Enter}');
        const last = await body.findByRole('listbox', { name: 'Options for Decision recall' });
        await userEvent.click(within(last).getByRole('option', { name: 'Blue' }));
        await waitFor(() => expect(last).not.toBeInTheDocument());
        await waitFor(() => expect(more).toHaveFocus());
    },
};

/**
 * The keyboard reorders: Tab from the entry reaches the highlighted row's
 * handle, Space picks the row up, the arrows move it, Space drops it and Esc
 * cancels. Each step is announced by ui-sdk.
 */
export const KeyboardReorder = {
    args: tidyArgs(),
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        const liveRegion = () => canvasElement.ownerDocument.body.querySelector('[aria-live="assertive"]');
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        await body.findByRole('listbox', { name: 'Topics options' });

        await userEvent.tab();
        const handle = body.getByRole('button', { name: 'Reorder Design judgment' });
        await expect(handle).toHaveFocus();

        await userEvent.keyboard(' ');
        await waitFor(() => expect(liveRegion()).toHaveTextContent('Picked up Design judgment, position 1 of 4.'));
        await expect(body.getByRole('option', { name: 'Design judgment' })).toHaveClass('is-dragging');
        await userEvent.keyboard('{ArrowDown}{ArrowDown}');
        await waitFor(() => expect(liveRegion()).toHaveTextContent('Design judgment, position 3 of 4.'));
        await expect(body.getByRole('option', { name: 'Dev coordination' })).toHaveClass('has-drop-indicator');
        await userEvent.keyboard('{Escape}');
        await expect(args.onReorderSpy).not.toHaveBeenCalled();
        await waitFor(() => expect(liveRegion()).toHaveTextContent('Moved Design judgment back to position 1 of 4.'));
        await expect(body.getByRole('option', { name: 'Design judgment' })).not.toHaveClass('is-dragging');

        await userEvent.keyboard(' {ArrowDown}{ArrowDown}{Enter}');
        await expect(args.onReorderSpy).toHaveBeenCalledWith(0, 2);
        await waitFor(() => expect(liveRegion()).toHaveTextContent('Dropped Design judgment at position 3 of 4.'));
        await expect(rowNames(canvasElement)).toEqual(
            ['Decision recall', 'Design system taxonomy', 'Design judgment', 'Dev coordination']
        );
        await waitFor(() => expect(body.getByRole('button', { name: 'Reorder Design judgment' })).toHaveFocus());
    },
};

const pointerEvent = (type, { clientX, clientY, buttons = 1 }) => new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    button: 0,
    buttons,
    clientX,
    clientY,
});

/** A drag by the handle moves a row, and a line marks where it will land. */
export const DragReorder = {
    args: tidyArgs(),
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const body = bodyOf(canvasElement);
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        const listbox = await body.findByRole('listbox', { name: 'Topics options' });
        await userEvent.hover(within(listbox).getByRole('option', { name: 'Design judgment' }));
        const handle = body.getByRole('button', { name: 'Reorder Design judgment' });

        const start = handle.getBoundingClientRect();
        const x = start.left + start.width / 2;
        const y = start.top + start.height / 2;
        handle.dispatchEvent(pointerEvent('pointerdown', { clientX: x, clientY: y }));
        document.dispatchEvent(pointerEvent('pointermove', { clientX: x, clientY: y + 6 }));
        await waitFor(() => expect(within(listbox).getByRole('option', { name: 'Design judgment' })).toHaveClass('is-dragging'));

        const dev = within(listbox).getByRole('option', { name: 'Dev coordination' });
        const box = dev.getBoundingClientRect();
        const targetY = box.top + box.height * 0.75;
        document.dispatchEvent(pointerEvent('pointermove', { clientX: x, clientY: targetY }));
        await waitFor(() => expect(dev).toHaveClass('has-drop-indicator-after'));
        await expect(within(listbox).getByRole('option', { name: 'Design judgment' })).toHaveClass('is-dragging');

        document.dispatchEvent(pointerEvent('pointerup', { clientX: x, clientY: targetY, buttons: 0 }));
        await waitFor(() => expect(args.onReorderSpy).toHaveBeenCalledWith(0, 3));
        await expect(rowNames(canvasElement)).toEqual(
            ['Decision recall', 'Design system taxonomy', 'Dev coordination', 'Design judgment']
        );
    },
};

/** Opens the list, points at a row and returns its handle and a way to fire pointer events. */
const startDrag = async (canvasElement, name) => {
    const body = bodyOf(canvasElement);
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Topics' }));
    const listbox = await body.findByRole('listbox', { name: 'Topics options' });
    await userEvent.hover(within(listbox).getByRole('option', { name }));
    const handle = body.getByRole('button', { name: `Reorder ${name}` });
    const start = handle.getBoundingClientRect();
    const x = start.left + start.width / 2;
    const y = start.top + start.height / 2;
    const fire = (target, type, nextY, buttons = 1) => target.dispatchEvent(
        pointerEvent(type, { clientX: x, clientY: nextY, buttons }),
    );
    const lowerQuarter = (rowName) => {
        const box = within(listbox).getByRole('option', { name: rowName }).getBoundingClientRect();
        return box.top + box.height * 0.75;
    };
    return { listbox, handle, x, y, fire, lowerQuarter };
};

/**
 * A press on the handle leaves the pointer free to start a drag, while a
 * press elsewhere in the list still keeps the entry's focus.
 */
export const DragHandlePressStartsDrag = {
    args: tidyArgs(),
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement }) => {
        const { listbox, handle } = await startDrag(canvasElement, 'Design judgment');
        const press = (target) => {
            const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
            target.dispatchEvent(event);
            return event.defaultPrevented;
        };
        await expect(press(handle)).toBe(false);
        await expect(press(within(listbox).getByRole('option', { name: 'Decision recall' }))).toBe(true);
        // A press and release that never drags leaves the entry ready to type in.
        await userEvent.click(handle);
        await waitFor(() => expect(within(canvasElement).getByRole('combobox')).toHaveFocus());
    },
};

/** The drop lands where the pointer was let go, even when the pointer moved earlier. */
export const DragDropsWherePointerIs = {
    args: tidyArgs(),
    render: (args) => <div style={stack}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        const { listbox, handle, y, fire, lowerQuarter } = await startDrag(canvasElement, 'Design judgment');
        fire(handle, 'pointerdown', y);
        fire(document, 'pointermove', y + 6);
        await waitFor(() => expect(within(listbox).getByRole('option', { name: 'Design judgment' })).toHaveClass('is-dragging'));
        const dev = within(listbox).getByRole('option', { name: 'Dev coordination' });
        fire(document, 'pointermove', lowerQuarter('Dev coordination'));
        await waitFor(() => expect(dev).toHaveClass('has-drop-indicator-after'));

        const targetY = lowerQuarter('Decision recall');
        fire(document, 'pointermove', targetY);
        fire(document, 'pointerup', targetY, 0);
        await waitFor(() => expect(args.onReorderSpy).toHaveBeenCalledWith(0, 1));
        await expect(rowNames(canvasElement)).toEqual(
            ['Decision recall', 'Design judgment', 'Design system taxonomy', 'Dev coordination']
        );
    },
};

const LockableTidy = (args) => {
    const [locked, setLocked] = useState(false);
    return (
        <div style={stack}>
            <Tidy {...args} reorder={!locked} />
            <Button onClick={() => setLocked((value) => !value)}>{locked ? 'Unlock order' : 'Lock order'}</Button>
        </div>
    );
};

/**
 * When the handle goes away mid-drag, the move is canceled and the list stops
 * taking drops, so the next drag starts clean.
 */
export const DragHandleRemovedMidDrag = {
    args: tidyArgs(),
    render: (args) => <LockableTidy {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const liveRegion = () => canvasElement.ownerDocument.body.querySelector('[aria-live="assertive"]');
        const warn = spyOn(console, 'warn');
        try {
            const { listbox, handle, y, fire } = await startDrag(canvasElement, 'Design judgment');
            fire(handle, 'pointerdown', y);
            fire(document, 'pointermove', y + 6);
            await waitFor(() => expect(within(listbox).getByRole('option', { name: 'Design judgment' })).toHaveClass('is-dragging'));

            canvas.getByRole('button', { name: 'Lock order' }).click();
            await waitFor(() => expect(handle).not.toBeInTheDocument());
            await expect(within(listbox).getByRole('option', { name: 'Design judgment' })).not.toHaveClass('is-dragging');
            await waitFor(() => expect(liveRegion()).toHaveTextContent(/Moved Design judgment back to position 1 of 4/));
            fire(document, 'pointerup', y + 6, 0);
            await expect(args.onReorderSpy).not.toHaveBeenCalled();
            // The click a browser sends with that release is dropped; the next press is its own.
            await new Promise((done) => { setTimeout(done); });

            canvas.getByRole('button', { name: 'Unlock order' }).click();
            const again = await startDrag(canvasElement, 'Design judgment');
            again.fire(again.handle, 'pointerdown', again.y);
            again.fire(document, 'pointermove', again.y + 6);
            await waitFor(() => expect(within(again.listbox).getByRole('option', { name: 'Design judgment' })).toHaveClass('is-dragging'));
            again.fire(document, 'pointerup', again.y + 6, 0);
            await expect(warn).not.toHaveBeenCalledWith(
                expect.stringContaining('already registered'), expect.anything()
            );
        } finally {
            warn.mockRestore();
        }
    },
};

/** Long enough for a list that opens again by mistake to have done so. */
const settle = () => new Promise((resolve) => { setTimeout(resolve, 200); });
/** Waits until a list has left the page, then checks that it does not come back. */
const expectGone = async (list, message) => {
    await waitFor(() => expect(list(), message).not.toBeInTheDocument());
    await settle();
    await expect(list(), `${message}, and it stays closed`).not.toBeInTheDocument();
};
/** The list, also while it fades out of reach, so waiting for it to go waits for all of it. */
const listIn = (body, name = 'Topics options') => body.queryByRole('listbox', { name, hidden: true });
const tagTexts = (canvas) => tagsIn(canvas, 'Topics').getAllByRole('listitem').map((item) => item.querySelector('.plus-tag__label').textContent);

/**
 * Tab leaves an open field for the next control, from the entry and from a
 * row's last button, and the list closes and stays closed. A real key, since a
 * simulated one moves focus in another order.
 */
export const TabLeavesAnOpenList = {
    render: () => (
        <div style={stack}>
            <TagInput label="Plain" options={TOPICS} />
            <Button>After plain</Button>
            <Tidy />
            <Button>After topics</Button>
        </div>
    ),
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Plain' }));
        await body.findByRole('listbox', { name: 'Plain options' });
        await pressKey('Tab');
        await expectGone(() => listIn(body, 'Plain options'), 'from the entry');
        await expect(canvas.getByRole('button', { name: 'After plain' })).toHaveFocus();

        await openMenuButton(canvasElement, 'Decision recall');
        for (const stop of ['Reorder Decision recall', 'Options for Decision recall', 'After topics']) {
            await pressKey('Tab');
            await waitFor(() => expect(body.getByRole('button', { name: stop })).toHaveFocus());
        }
        await expectGone(() => listIn(body), 'from a row');
        await expect(body.getByRole('button', { name: 'After topics' })).toHaveFocus();
    },
};

/** Portals the list into a box right after the field, as a docs example and a Modal do. */
const ListByTheField = ({ children }) => {
    const [node, setNode] = useState(null);
    return (
        <div ref={setNode} style={{ position: 'relative' }}>
            <OverlayContainer container={node}>{children}</OverlayContainer>
        </div>
    );
};

/** Tab leaves the field from a row's last button when the list sits next in the page, instead of walking back into it. */
export const TabLeavesAListBesideTheField = {
    tags: ['!dev'],
    render: () => (
        <div style={stack}>
            <ListByTheField><Tidy /></ListByTheField>
            <Button>After topics</Button>
        </div>
    ),
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const body = bodyOf(canvasElement);
        await openMenuButton(canvasElement, 'Decision recall');
        for (const stop of ['Reorder Decision recall', 'Options for Decision recall', 'After topics']) {
            await pressKey('Tab');
            await waitFor(() => expect(body.getByRole('button', { name: stop })).toHaveFocus());
        }
        await expectGone(() => listIn(body), 'from a row');

        // What was typed is still there after the same way out.
        const entry = within(canvasElement).getByRole('combobox', { name: 'Topics' });
        await userEvent.click(entry);
        await userEvent.keyboard('Dec');
        await body.findByRole('button', { name: 'Options for Decision recall' });
        for (const stop of ['Options for Decision recall', 'After topics']) {
            await pressKey('Tab');
            await waitFor(() => expect(body.getByRole('button', { name: stop })).toHaveFocus());
        }
        await expectGone(() => listIn(body), 'from a row, with text typed');
        await expect(entry).toHaveValue('Dec');
    },
};

/** A tap or a mouse press on an empty part of the page closes the list, from the entry and from a row's button. */
export const PressOutsideCloses = {
    render: () => <div style={stack}><Tidy /><div data-testid="outside" style={{ blockSize: '400px' /* demo frame */ }} /></div>,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const body = bodyOf(canvasElement);
        const box = within(canvasElement).getByTestId('outside').getBoundingClientRect();
        for (const [how, press] of [['a tap', tapAt], ['a mouse press', pressAt]]) {
            for (const from of ['the entry', 'a row']) {
                const more = await openMenuButton(canvasElement, 'Decision recall');
                if (from === 'a row') more.focus();
                await press(box.right - 8, box.bottom - 8);
                await expectGone(() => listIn(body), `${how}, from ${from}`);
            }
        }
    },
};

/** A press on another control from a row's button leaves the field, and coming back to it opens the list again. */
export const ComingBackOpensTheList = {
    render: () => (
        <div style={stack}>
            <Tidy />
            <div style={{ blockSize: '400px' /* demo frame */ }} />
            <Button>After topics</Button>
        </div>
    ),
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        const after = canvas.getByRole('button', { name: 'After topics' });
        (await openMenuButton(canvasElement, 'Decision recall')).focus();
        const box = after.getBoundingClientRect();
        await pressAt(box.left + box.width / 2, box.top + box.height / 2);
        await expectGone(() => listIn(body), 'after a press on the button');
        await expect(after).toHaveFocus();
        await pressKey('Shift+Tab');
        await expect(await body.findByRole('listbox', { name: 'Topics options' })).toBeInTheDocument();
        await expect(canvas.getByRole('combobox', { name: 'Topics' })).toHaveFocus();
    },
};

/** Backspace held to clear the text stops at the text. A new press removes one tag, and holding it on removes no more. */
export const HeldBackspaceKeepsTheTags = () => (
    <div style={stack}>
        <TagInput label="Topics" options={TOPICS} defaultValue={['Session prep', 'Tutor coaching', 'Attendance', 'Training']} />
    </div>
);

HeldBackspaceKeepsTheTags.play = async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Topics' });
    await userEvent.click(input);
    await userEvent.keyboard('abc');
    // Three repeats at most clear the text, so the rest reach the empty entry.
    await holdFor('Backspace', 6);
    await expect(input).toHaveValue('');
    await expect(canvas.getAllByRole('button', { name: /^Remove/ }), 'held to clear the text').toHaveLength(4);

    await holdFor('Backspace', 3);
    await expect(tagTexts(canvas), 'one press, one tag').toEqual(['Session prep', 'Tutor coaching', 'Attendance']);

    // On a tag too, where focus moves to the next one.
    await userEvent.keyboard('{ArrowLeft}');
    await holdFor('Delete', 3);
    await expect(tagTexts(canvas)).toEqual(['Session prep', 'Tutor coaching']);
    await expect(tagsIn(canvas, 'Topics').getByText('Tutor coaching').closest('.plus-tag')).toHaveFocus();
};

/** The message under the field. */
const failure = (canvas) => canvas.queryByText(/^Couldn't add/);

/** A field whose saves the story settles itself, through `saves`. */
const Unsaved = ({ onValueChange, onCreateSpy, saves }) => {
    const [tags, setTags] = useState(['Session prep']);
    return (
        <form style={stack}>
            <TagInput
                label="Topics"
                name="topics"
                options={TOPICS}
                value={tags}
                onValueChange={(next, details) => { onValueChange?.(next, details); setTags(next); }}
                onCreate={({ value }) => {
                    onCreateSpy?.(value);
                    return new Promise((resolve, reject) => { saves.push({ resolve, reject }); });
                }}
            />
        </form>
    );
};

/**
 * A tag that fails to save stays in the field, marked, and what is being typed
 * stays in the entry. The caller's value and the form never get the tag. Retry
 * saves it.
 */
export const FailedSave = {
    args: { onValueChange: fn(), onCreateSpy: fn(), saves: [] },
    render: (args) => <Unsaved {...args} />,
    play: async ({ canvasElement, args }) => {
        const { saves } = args;
        saves.length = 0;
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });
        await userEvent.click(input);
        await userEvent.keyboard('Ratios{Enter}Graph');
        saves[0].reject(new Error('offline'));

        await waitFor(() => expect(failure(canvas)).toHaveTextContent('Couldn\'t add Ratios'));
        await expect(input).toHaveValue('Graph');
        await expect(input).toHaveFocus();
        await expect(tagTexts(canvas)).toEqual(['Session prep', 'Ratios']);
        await expect(canvas.getByRole('img', { name: 'Couldn\'t add' })).toBeVisible();
        await expect(input).toHaveAttribute('aria-invalid', 'true');
        await expect(args.onValueChange.mock.lastCall[0]).toEqual(['Session prep']);
        await expect(new FormData(canvasElement.querySelector('form')).getAll('topics')).toEqual(['Session prep']);

        // Tab goes from the entry to Retry, and what is typed stays through it.
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'Retry adding Ratios' })).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(args.onCreateSpy).toHaveBeenCalledTimes(2);
        await expect(input).toHaveFocus();
        saves[1].resolve('topic-42');
        await waitFor(() => expect(args.onValueChange.mock.lastCall[0]).toEqual(['Session prep', expect.objectContaining({ value: 'topic-42', text: 'Ratios' })]));
        await waitFor(() => expect(failure(canvas)).not.toBeInTheDocument());
        await expect(input).toHaveValue('Graph');
        await expect(tagTexts(canvas)).toEqual(['Session prep', 'Ratios']);
        await expect(input).not.toHaveAttribute('aria-invalid');
    },
};

/** The first save of a tag fails and the next one works, as on a poor connection. */
const FirstSaveFails = () => {
    const [failed] = useState(() => new Set());
    return (
        <TagInput
            label="Topics"
            options={TOPICS}
            onCreate={async ({ value }) => {
                await new Promise((resolve) => { setTimeout(resolve, 600); });
                if (failed.has(value)) return `topic-${value}`;
                failed.add(value);
                throw new Error('offline');
            }}
        />
    );
};

/** A tag that did not save says so in the field and under it, and Retry saves it. */
export const NotAdded = () => <div style={stack}><FirstSaveFails /></div>;

NotAdded.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
    await userEvent.keyboard('Ratios{Enter}');
    await waitFor(() => expect(failure(canvas)).toHaveTextContent('Couldn\'t add Ratios'), { timeout: 3000 });
    await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getByRole('button', { name: 'Retry adding Ratios' }));
    await expect(canvas.getByRole('combobox', { name: 'Topics' })).toHaveFocus();
    await waitFor(() => expect(failure(canvas)).not.toBeInTheDocument());
    await waitFor(() => expect(canvasElement.querySelector('.plus-tag--loading')).toBeNull(), { timeout: 3000 });
    await expect(tagTexts(canvas)).toEqual(['Ratios']);
};

/** Two that failed: Backspace drops the last one, and typing the other's text and Enter tries it again. */
export const FailedSavesDroppedOrTypedAgain = {
    args: { onCreateSpy: fn(), saves: [] },
    render: (args) => <Unsaved {...args} />,
    play: async ({ canvasElement, args }) => {
        const { saves } = args;
        saves.length = 0;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        await userEvent.keyboard('Ratios{Enter}Graphs{Enter}');
        saves.forEach(({ reject }) => reject(new Error('offline')));
        await waitFor(() => expect(failure(canvas)).toHaveTextContent('Couldn\'t add Ratios, Graphs'));

        await userEvent.keyboard('{Backspace}');
        await expect(tagTexts(canvas)).toEqual(['Session prep', 'Ratios']);
        await userEvent.keyboard('ratios{Enter}');
        await expect(args.onCreateSpy.mock.calls.flat()).toEqual(['Ratios', 'Graphs', 'Ratios']);
        saves[2].resolve('topic-42');
        await waitFor(() => expect(failure(canvas)).not.toBeInTheDocument());
        await expect(tagTexts(canvas)).toEqual(['Session prep', 'Ratios']);
    },
};

/**
 * A press on Retry, or on a control below, counts the first time, though
 * leaving the field takes its tags back to one line. By mouse and by touch.
 */
export const LeavingKeepsThePress = {
    args: { onCreateSpy: fn(), onBelow: fn(), saves: [] },
    render: ({ onCreateSpy, onBelow, saves }) => (
        <div style={{ ...stack, maxWidth: '288px' /* demo frame */ }}>
            <TagInput
                label="Topics"
                options={TOPICS}
                defaultValue={['Session prep', 'Tutor coaching']}
                onCreate={({ value }) => {
                    onCreateSpy(value);
                    return new Promise((resolve, reject) => { saves.push({ resolve, reject }); });
                }}
            />
            {/* Clear of the open list. */}
            <div style={{ blockSize: '320px' /* demo frame */ }} />
            <Button onClick={onBelow}>Below</Button>
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        if (!inTestRunner()) return;
        const { saves } = args;
        saves.length = 0;
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });
        const field = input.closest('.plus-field');
        const pressOn = async (press, element) => {
            // The message grows in, which moves what is below it: aim once it has stopped.
            let box = element.getBoundingClientRect();
            await settle();
            await waitFor(() => {
                const last = box;
                box = element.getBoundingClientRect();
                expect(box.top).toBe(last.top);
            }, { interval: 150 });
            await press(box.left + box.width / 2, box.top + 4);
            await settle();
        };
        await userEvent.click(input);
        await userEvent.keyboard('Ratios{Enter}');
        for (const [how, press] of [['mouse', pressAt], ['touch', tapAt]]) {
            saves.at(-1).reject(new Error('offline'));
            await waitFor(() => expect(failure(canvas)).toBeVisible());
            await expect(field.offsetHeight, 'the tags take two rows').toBeGreaterThan(50);

            // From an open list, and it takes one line once left.
            const pressed = args.onBelow.mock.calls.length;
            await pressOn(press, canvas.getByRole('button', { name: 'Below' }));
            await waitFor(() => expect(args.onBelow, `${how}, below the field`).toHaveBeenCalledTimes(pressed + 1));
            await waitFor(() => expect(field.offsetHeight).toBe(40));

            await userEvent.click(input);
            await userEvent.keyboard('{Escape}');
            await waitFor(() => expect(listIn(bodyOf(canvasElement))).not.toBeInTheDocument());
            const asked = args.onCreateSpy.mock.calls.length;
            await pressOn(press, canvas.getByRole('button', { name: 'Retry adding Ratios' }));
            await waitFor(() => expect(args.onCreateSpy, `${how}, on Retry`).toHaveBeenCalledTimes(asked + 1));
        }
    },
};

/** Every failure is heard once, also a retry that fails before the last message has gone. */
export const EachFailureIsHeard = {
    args: { saves: [] },
    render: (args) => <Unsaved {...args} />,
    play: async ({ canvasElement, args }) => {
        const { saves } = args;
        saves.length = 0;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        await userEvent.keyboard('Ratios{Enter}');
        const heardOf = listen();
        const failures = () => heardOf.said.filter((text) => text.includes("Couldn't add")).length;
        try {
            saves[0].reject(new Error('offline'));
            await waitFor(() => expect(failures()).toBe(1));
            for (const [turn, delay] of [0, 150, 1200].entries()) {
                await waitFor(() => expect(failure(canvas)).toBeVisible());
                await userEvent.click(canvas.getByRole('button', { name: 'Retry adding Ratios' }));
                await new Promise((resolve) => { setTimeout(resolve, delay); });
                saves.at(-1).reject(new Error('offline'));
                await waitFor(() => expect(failures(), `after ${delay} ms`).toBe(turn + 2));
                await settle();
                await expect(failures(), `once, after ${delay} ms`).toBe(turn + 2);
            }
        } finally {
            heardOf.stop();
        }
    },
};

const TWINS = [
    { value: 'math-am', label: 'Math', color: 'blue' },
    { value: 'math-pm', label: 'Math', color: 'green' },
];

/** Two options with the same text are two options: each is picked, marked, renamed and removed on its own. */
export const SameTextTwice = {
    args: { onValueChange: fn(), onRename: fn() },
    render: ({ onValueChange, onRename }) => (
        <div style={stack}><TagInput label="Topics" options={TWINS} onValueChange={onValueChange} onRename={onRename} /></div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        const picked = () => args.onValueChange.mock.lastCall[0].map((tag) => tag.value);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        const listbox = await body.findByRole('listbox', { name: 'Topics options' });
        const rows = within(listbox).getAllByRole('option');

        await userEvent.click(rows[1]);
        await expect(picked()).toEqual(['math-pm']);
        await expect(rows.map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true']);
        await userEvent.click(rows[0]);
        await expect(picked()).toEqual(['math-pm', 'math-am']);

        await userEvent.hover(rows[1]);
        await userEvent.click(await body.findByRole('button', { name: 'Options for Math' }));
        const name = await body.findByRole('textbox', { name: 'Name' });
        await userEvent.clear(name);
        await userEvent.type(name, 'Math 2{Enter}');
        await expect(args.onRename).toHaveBeenCalledWith('math-pm', 'Math 2');
        await expect(args.onValueChange.mock.lastCall[0].map((tag) => tag.text)).toEqual(['Math 2', 'Math']);
    },
};

/** A page that gives a new option its text as the value, and changes the first that matches both. */
const RenamedAndCreated = ({ onValueChange }) => {
    const [options, setOptions] = useState([]);
    return (
        <TagInput
            label="Topics"
            options={options}
            onValueChange={onValueChange}
            onCreate={({ value, color }) => { setOptions((list) => [...list, { value, label: value, color }]); }}
            onRename={(value, name) => setOptions((list) => {
                const at = list.findLastIndex((option) => option.value === value);
                return list.map((option, index) => (index === at ? { ...option, label: name } : option));
            })}
        />
    );
};

const RenamedPlainText = () => {
    const [options, setOptions] = useState([]);
    return (
        <TagInput
            label="Topics"
            options={options}
            onCreate={({ value }) => { setOptions((list) => [...list, value]); }}
            onRename={(value, name) => setOptions((list) => list.map((option) => (option === value ? name : option)))}
        />
    );
};

/** With plain-text options too, a new tag can take a renamed tag's old text, and Delete by key keeps focus on a tag. */
export const CreatedAgainWithPlainText = {
    render: () => <div style={stack}><RenamedPlainText /></div>,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Topics' });
        await userEvent.click(input);
        await userEvent.keyboard('Geo{Enter}');
        await userEvent.click(await openMenuButton(canvasElement, 'Geo'));
        const name = await body.findByRole('textbox', { name: 'Name' });
        await userEvent.clear(name);
        await userEvent.type(name, 'Geometry{Enter}');
        await waitFor(() => expect(name).not.toBeInTheDocument());
        await userEvent.click(input);
        await userEvent.keyboard('Geo{ArrowDown}{Enter}');
        await expect(tagTexts(canvas)).toEqual(['Geometry', 'Geo']);

        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{Delete}');
        await expect(tagTexts(canvas)).toEqual(['Geo']);
        await expect(canvasElement.contains(canvasElement.ownerDocument.activeElement)).toBe(true);

        await userEvent.click(input);
        await userEvent.keyboard('{Backspace}');
        await expect(canvas.queryByRole('list', { name: 'Selected: Topics' })).toBeNull();
        await userEvent.keyboard('Geo{Enter}');
        await expect(tagTexts(canvas)).toEqual(['Geo']);
    },
};

/** With the text as its value, a renamed option keeps the old one, so a new tag can share it. The two stay apart. */
export const CreatedAgainAfterARename = {
    args: { onValueChange: fn() },
    render: ({ onValueChange }) => <div style={stack}><RenamedAndCreated onValueChange={onValueChange} /></div>,
    play: async ({ canvasElement, args }) => {
        const error = spyOn(console, 'error');
        try {
            const canvas = within(canvasElement);
            const body = bodyOf(canvasElement);
            const input = canvas.getByRole('combobox', { name: 'Topics' });
            const rename = async (from, to) => {
                await userEvent.click(await openMenuButton(canvasElement, from));
                const name = await body.findByRole('textbox', { name: 'Name' });
                await userEvent.clear(name);
                await userEvent.type(name, `${to}{Enter}`);
                await waitFor(() => expect(name).not.toBeInTheDocument());
            };
            await userEvent.click(input);
            await userEvent.keyboard('Geo{Enter}');
            await rename('Geo', 'Geometry');
            await userEvent.click(input);
            // Past the match, Geometry, to Create.
            await userEvent.keyboard('Geo{ArrowDown}{Enter}');
            await expect(tagTexts(canvas)).toEqual(['Geometry', 'Geo']);

            const texts = () => args.onValueChange.mock.lastCall[0].map((tag) => tag.text);
            await rename('Geo', 'Geography');
            await expect(texts()).toEqual(['Geometry', 'Geography']);
            await userEvent.click(canvas.getByRole('button', { name: 'Remove Geometry' }));
            await expect(tagTexts(canvas)).toEqual(['Geography']);
            const row = (name) => within(listIn(body)).getByRole('option', { name });
            await expect(row('Geometry')).toHaveAttribute('aria-selected', 'false');
            await expect(row('Geography')).toHaveAttribute('aria-selected', 'true');
            await userEvent.click(row('Geometry'));
            await expect(tagTexts(canvas)).toEqual(['Geography', 'Geometry']);
            await expect(error.mock.calls.filter(([message]) => String(message).includes('same key'))).toEqual([]);
        } finally {
            error.mockRestore();
        }
    },
};

const InModal = () => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <>
            <Button onClick={() => setIsOpen(true)}>Edit topics</Button>
            <Modal title="Topics" open={isOpen} onOpenChange={setIsOpen}><Tidy /></Modal>
        </>
    );
};

/** Escape closes one thing at a time: a row's menu, then the list, from the entry or a row's button, then the Modal. */
export const EscapeInAModal = {
    render: () => <InModal />,
    play: async ({ canvasElement }) => {
        const body = bodyOf(canvasElement);
        const entry = () => body.getByRole('combobox', { name: 'Topics' });
        for (const from of ['the entry', 'Options for', 'Reorder', 'the menu']) {
            await userEvent.click(within(canvasElement).getByRole('button', { name: 'Edit topics' }));
            await userEvent.click(await body.findByRole('combobox', { name: 'Topics' }));
            const listbox = await body.findByRole('listbox', { name: 'Topics options' });
            await userEvent.hover(within(listbox).getByRole('option', { name: 'Decision recall' }));
            const button = (name) => body.findByRole('button', { name: `${name} Decision recall` });
            if (from === 'the menu') {
                await userEvent.click(await button('Options for'));
                await waitFor(() => expect(body.getByRole('textbox', { name: 'Name' })).toHaveFocus());
                await userEvent.keyboard('{Escape}');
                await expect(listIn(body), 'the menu closes first').toBeInTheDocument();
                await waitFor(() => expect(body.getByRole('button', { name: 'Options for Decision recall' })).toHaveFocus());
            } else if (from !== 'the entry') {
                (await button(from)).focus();
            }

            await userEvent.keyboard('{Escape}');
            await expectGone(() => listIn(body), `the list, from ${from}`);
            await expect(body.getByRole('dialog', { name: 'Topics' })).toBeInTheDocument();
            await expect(entry()).toHaveFocus();
            await userEvent.keyboard('{Escape}');
            await waitFor(() => expect(body.queryByRole('dialog', { name: 'Topics' }), `the Modal, from ${from}`).not.toBeInTheDocument());
        }
    },
};

/** Tab from a row's last button stays in the Modal: from its last field it comes round to Close. */
export const TabOutOfARowStaysInAModal = {
    tags: ['!dev'],
    render: () => <InModal />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const body = bodyOf(canvasElement);
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Edit topics' }));
        await userEvent.click(await body.findByRole('combobox', { name: 'Topics' }));
        const listbox = await body.findByRole('listbox', { name: 'Topics options' });
        await userEvent.hover(within(listbox).getByRole('option', { name: 'Decision recall' }));
        (await body.findByRole('button', { name: 'Options for Decision recall' })).focus();
        await pressKey('Tab');
        await waitFor(() => expect(body.getByRole('button', { name: 'Close' })).toHaveFocus());
        await expectGone(() => listIn(body), 'from a row in a Modal');
    },
};

/** With none of the handlers, rows have no "…" and no handle, and Tab leaves the field as before. */
export const NoTidyingWithoutHandlers = {
    args: tidyArgs(),
    render: (args) => (
        <div style={stack}>
            <Tidy {...args} menu={false} reorder={false} />
            <Button>After</Button>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        const listbox = await body.findByRole('listbox', { name: 'Topics options' });
        await userEvent.hover(within(listbox).getByRole('option', { name: 'Decision recall' }));
        await expect(body.queryByRole('button', { name: /^Options for/ })).not.toBeInTheDocument();
        await expect(body.queryByRole('button', { name: /^Reorder/ })).not.toBeInTheDocument();
        await expect(listbox.querySelector('.fa-grip-vertical')).toBeNull();
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus();
    },
};

const tidyArgTypes = {
    menu: { control: 'boolean', table: { disable: true } },
    reorder: { control: 'boolean', table: { disable: true } },
    spacing: { control: 'radio', options: ['default', 'compact'], table: { category: 'Design' } },
};

/** The option menu, open on a row. Controls choose which handlers the field gets. */
export const OptionMenu = {
    args: { menu: true, reorder: true, spacing: 'default' },
    argTypes: tidyArgTypes,
    render: (args) => <div style={{ ...stack, minHeight: '480px' /* demo frame */ }}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        if (!args.menu) return;
        await userEvent.click(await openMenuButton(canvasElement, 'Decision recall'));
    },
};

/** Reordering: a row picked up by its handle, with the hint naming the keys. */
export const Reordering = {
    args: { menu: true, reorder: true, spacing: 'default' },
    argTypes: tidyArgTypes,
    render: (args) => <div style={{ ...stack, minHeight: '320px' /* demo frame */ }}><Tidy {...args} /></div>,
    play: async ({ canvasElement, args }) => {
        if (!args.reorder) return;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        await userEvent.tab();
        await userEvent.keyboard(' {ArrowDown}');
        await expect(bodyOf(canvasElement).getByText('↑ ↓ move · Space drops · Esc cancels')).toBeInTheDocument();
    },
};

/** Filled, at rest. Focus it to type, pick and create. */
export const Overview = () => (
    <div style={stack}>
        <Owned defaultValue={[TOPICS[0], TOPICS[1]]} />
    </div>
);

export const SpacingDefault = () => (
    <div style={stack}>
        <TagInput label="Topics" spacing="default" options={TOPICS} defaultValue={[TOPICS[0], TOPICS[1]]} />
    </div>
);

export const SpacingCompact = () => (
    <div style={stack}>
        <TagInput label="Topics" spacing="compact" options={TOPICS} defaultValue={[TOPICS[0], TOPICS[1]]} />
    </div>
);

export const Interactive = {
    args: {
        label: 'Topics',
        caption: '',
        required: false,
        spacing: 'default',
        disabled: false,
        readOnly: false,
        invalid: false,
        errorMessage: 'Pick at least one topic',
    },
    argTypes: {
        label: { control: 'text', table: { category: 'Content' } },
        caption: { control: 'text', table: { category: 'Content' } },
        required: { control: 'boolean', table: { category: 'Content' } },
        spacing: { control: 'radio', options: ['default', 'compact'], table: { category: 'Design' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
        invalid: { control: 'boolean', table: { category: 'Behavior' } },
        errorMessage: { control: 'text', table: { category: 'Content' } },
        onCreateSpy: { table: { disable: true } },
    },
    render: (args) => <div style={stack}><Owned {...args} caption={args.caption || undefined} /></div>,
};

/** One story per state, for the Examples tab. */
const controlOf = (canvasElement) => within(canvasElement).getByRole('combobox', { name: 'Topics' });
const wrap = { maxWidth: '400px' /* demo frame */, minHeight: '40px' /* demo frame */ };

export const Rest = {
    render: () => <div style={wrap}><TagInput id="taginput-ex-rest" label="Topics" options={TOPICS} /></div>,
    play: async ({ canvasElement }) => expectRest(canvasElement, controlOf(canvasElement)),
};

export const Hovered = {
    render: () => <div style={wrap}><TagInput id="taginput-ex-hover" label="Topics" options={TOPICS} /></div>,
    play: async ({ canvasElement }) => expectHovered(canvasElement, controlOf(canvasElement)),
};

export const Focused = {
    render: () => <div style={wrap}><TagInput id="taginput-ex-focus" label="Topics" options={TOPICS} /></div>,
    play: async ({ canvasElement }) => expectFocused(canvasElement, controlOf(canvasElement)),
};

export const FieldDisabled = {
    render: () => <div style={wrap}><TagInput id="taginput-ex-disabled" label="Topics" options={TOPICS} disabled /></div>,
    play: async ({ canvasElement }) => expectDisabled(canvasElement, controlOf(canvasElement)),
};

const MANY_TOPICS = [...MANY_TAGS, ...MANY_TAGS.map((tag) => `${tag} review`)];

const OverflowSet = () => (
    <div style={{ width: '320px' /* demo frame */ }}>
        <TagInput label="Topics" options={TOPICS} defaultValue={MANY_TOPICS} />
    </div>
);

/** Collapse: at rest the tags keep one line and the rest count as "+n"; clicking "+n" shows every tag. */
export const OverflowCollapse = {
    name: 'Overflow: collapse',
    render: () => <OverflowSet />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = canvasElement.querySelector('.plus-field');
        const list = canvas.getByRole('list', { name: 'Selected: Topics' });
        const count = await within(list).findByRole('button', { name: /^\+\d+ more tags?$/ });
        await expect(count).toBeVisible();
        await expect(Math.round(box.getBoundingClientRect().height)).toBe(40);
        await expectNoSilentClip(box);
        await expectInsideWell(box, canvasElement.firstElementChild);
        // The count says how many are hidden, and the hidden tags are all reachable by opening it.
        const shown = within(list).getAllByRole('listitem').filter((el) => el.getBoundingClientRect().width > 0 && !el.matches('.plus-tag-group__item--hidden')).length;
        await expect(Number(count.textContent.match(/\d+/)[0]) + shown).toBeGreaterThanOrEqual(MANY_TOPICS.length);
        await userEvent.click(count);
        await waitFor(() => expect(within(list).queryByRole('button', { name: /more tag/ })).not.toBeInTheDocument());
        await expect(within(list).getAllByRole('listitem')).toHaveLength(MANY_TOPICS.length);
    },
};

/** Grow: with focus the field grows by whole tag rows with no blank line, and past three rows it scrolls inside the field, never the page. */
export const OverflowGrow = {
    name: 'Overflow: grow',
    render: () => <OverflowSet />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = canvasElement.querySelector('.plus-field');
        const list = canvas.getByRole('list', { name: 'Selected: Topics' });
        await userEvent.click(canvas.getByRole('combobox', { name: 'Topics' }));
        await waitFor(() => expect(within(list).queryByRole('button', { name: /more tag/ })).not.toBeInTheDocument());
        await expect(within(list).getAllByRole('listitem')).toHaveLength(MANY_TOPICS.length);
        await expect(box.getBoundingClientRect().height).toBeGreaterThan(40);
        await expectNoSilentClip(box);
        await expectInsideWell(box, canvasElement.firstElementChild);
        await expectNoBlankLine(box, '.plus-tag-group__item:not(.plus-tag-group__item--hidden), .plus-tag-input__entry');
        const content = box.querySelector('.plus-tag-input__content');
        await expect(getComputedStyle(content).overflowY).toBe('auto');
        await expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
        await expect(content.clientHeight).toBeLessThanOrEqual(parseFloat(getComputedStyle(content).maxHeight));
        // The last tag is reachable by scrolling inside the field.
        content.scrollTop = content.scrollHeight;
        await expect(content.scrollTop + content.clientHeight).toBeGreaterThanOrEqual(content.scrollHeight - 1);
    },
};
