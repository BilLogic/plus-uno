import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import React, { useState } from 'react';
import { Button } from '@/components';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';

import Select from './Select';

/**
 * Choosing a value in a `Select`: one play test per behavior.
 *
 * The list renders in a portal on `document.body`, so rows are found from the
 * document, not the canvas. The field is a combobox: focus stays in it, and
 * the highlighted row is its `aria-activedescendant`.
 */

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: 'var(--panel-max-width)' };

const schools = [
    { value: 'north', label: 'North High' },
    { value: 'south', label: 'South High' },
    { value: 'riverside', label: 'Riverside Academy' },
];

const teachersBySchool = {
    north: [{ value: 'ng', label: 'Ms. Garcia' }, { value: 'nl', label: 'Mr. Lee' }],
    south: [{ value: 'sp', label: 'Ms. Patel' }],
    riverside: [{ value: 'rk', label: 'Mr. Kim' }],
};

/** Rows live in a portal, so they are looked up on the whole page. */
const page = () => within(document.body);

export default {
    title: 'Components/Forms and inputs/Select commit',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Interaction cover for Select: opening, typing to filter, creating, '
                    + 'committing, clearing, limits, long lists and dependent fields.',
            },
        },
    },
};

/* ------------------------------------------------------------------ single */

/** One commit replaces the last and closes the list; a disabled field never opens. */
export const SingleCommitClosesTheMenu = () => {
    const [value, setValue] = useState('');
    return (
        <div style={stack}>
            <Select id="scommit-school" label="School" options={schools} placeholder="Select a school" value={value} onValueChange={setValue} />
            <Select id="scommit-locked" label="District" options={schools} placeholder="Select a district" disabled />
            <p data-testid="chosen">{value}</p>
        </div>
    );
};

SingleCommitClosesTheMenu.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chosen = canvas.getByTestId('chosen');
    const field = canvas.getByRole('combobox', { name: 'School' });

    await expect(page().queryByRole('option', { name: 'North High' })).toBeNull();
    await expect(field).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(field);
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(await page().findByRole('option', { name: 'North High' }));

    await expect(chosen).toHaveTextContent(/^north$/);
    await expect(field).toHaveValue('North High');
    await waitFor(() => expect(page().queryByRole('option', { name: 'South High' })).toBeNull());

    await userEvent.click(field);
    await userEvent.click(await page().findByRole('option', { name: 'Riverside Academy' }));
    await expect(chosen).toHaveTextContent(/^riverside$/);

    const locked = canvas.getByRole('combobox', { name: 'District' });
    await expect(locked).toHaveAttribute('aria-disabled', 'true');
    await expect(locked).not.toHaveAttribute('tabindex', '0');
    fireEvent.click(locked);
    await expect(page().queryByRole('option', { name: 'South High' })).toBeNull();
};

/** The keyboard opens the list, walks it and picks from it. */
export const KeyboardOpensAndPicks = () => {
    const [value, setValue] = useState('');
    return (
        <div style={stack}>
            <Select id="scommit-keys" aria-label="School" options={schools} value={value} onValueChange={setValue} />
            <p data-testid="chosen">{value}</p>
        </div>
    );
};

KeyboardOpensAndPicks.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'School' });

    await userEvent.tab();
    await expect(field).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    const options = await page().findAllByRole('option');
    await waitFor(() => expect(field).toHaveAttribute('aria-activedescendant', options[0].id));

    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(canvas.getByTestId('chosen')).toHaveTextContent(/^south$/);
    await expect(field).toHaveAttribute('aria-expanded', 'false');
    await expect(field).toHaveFocus();
};

/* ------------------------------------------------------------- isSearchable */

/** Typing is on by default and happens in the field itself; there is no second search box. */
export const TypingFiltersOptions = () => {
    const [value, setValue] = useState('');
    return (
        <div style={stack}>
            <Select id="scommit-search" label="School" options={schools} placeholder="Select a school" value={value} onValueChange={setValue} />
            <p data-testid="chosen">{value}</p>
        </div>
    );
};

TypingFiltersOptions.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'School' });
    await expect(field.tagName).toBe('INPUT');

    await userEvent.click(field);
    await expect(page().queryByPlaceholderText('Search')).toBeNull();

    await userEvent.type(field, 'high');
    await waitFor(() => expect(page().queryByRole('option', { name: 'Riverside Academy' })).toBeNull());
    await expect(page().getByRole('option', { name: 'North High' })).toBeInTheDocument();
    await expect(page().getByRole('option', { name: 'South High' })).toBeInTheDocument();

    await userEvent.type(field, 'lands');
    await expect(await page().findByText('No results')).toBeInTheDocument();

    // Enter picks the highlighted row: the first match.
    await userEvent.clear(field);
    await userEvent.type(field, 'river');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByTestId('chosen')).toHaveTextContent(/^riverside$/);
    await expect(field).toHaveValue('Riverside Academy');
};

/** A short filter list opts out: the field is a trigger, typing filters nothing, and Space opens it. */
export const OptOutOfTyping = () => {
    const [value, setValue] = useState('');
    return (
        <div style={stack}>
            <Select id="scommit-plain" label="School" options={schools} placeholder="Any school" isSearchable={false} value={value} onValueChange={setValue} />
            <p data-testid="chosen">{value}</p>
        </div>
    );
};

OptOutOfTyping.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'School' });
    await expect(field.tagName).not.toBe('INPUT');

    await userEvent.tab();
    await expect(field).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('river');
    await expect(await page().findAllByRole('option')).toHaveLength(schools.length);

    await userEvent.click(await page().findByRole('option', { name: 'South High' }));
    await expect(canvas.getByTestId('chosen')).toHaveTextContent(/^south$/);
    await expect(field).toHaveTextContent('South High');
};

/** "Create *text*" appears only when nothing matches exactly, ignoring case. */
export const EnterCreatesWhenNoMatch = () => {
    const [value, setValue] = useState('');
    const [created, setCreated] = useState('');
    return (
        <div style={stack}>
            <Select
                id="scommit-create"
                label="School"
                options={schools}
                isCreatable
                value={value}
                onValueChange={setValue}
                onCreate={setCreated}
            />
            <p data-testid="chosen">{value}</p>
            <p data-testid="created">{created}</p>
        </div>
    );
};

EnterCreatesWhenNoMatch.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'School' });

    await userEvent.click(field);
    await userEvent.type(field, 'north high');
    await expect(page().getByRole('option', { name: 'North High' })).toBeInTheDocument();
    await expect(page().queryByRole('option', { name: /^Create/ })).toBeNull();

    await userEvent.clear(field);
    await userEvent.type(field, 'Eastside');
    const create = await page().findByRole('option', { name: 'Create Eastside' });
    await waitFor(() => expect(field).toHaveAttribute('aria-activedescendant', create.id));
    await userEvent.keyboard('{Enter}');

    await expect(canvas.getByTestId('chosen')).toHaveTextContent(/^Eastside$/);
    await expect(canvas.getByTestId('created')).toHaveTextContent(/^Eastside$/);

    // The created value is an option from now on.
    await userEvent.click(field);
    await expect(await page().findByRole('option', { name: 'Eastside' })).toHaveAttribute('aria-selected', 'true');
};

/* ------------------------------------------------------------------ multi */

/** Picks accumulate in Tags and the list stays open; a Tag's × takes one back. */
export const MultiAccumulatesAndRemoves = () => {
    const [value, setValue] = useState([]);
    return (
        <div style={stack}>
            <Select id="scommit-multi" label="Schools" multiple options={schools} value={value} onValueChange={setValue} />
            <p data-testid="chosen">{value.join(',')}</p>
        </div>
    );
};

MultiAccumulatesAndRemoves.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chosen = canvas.getByTestId('chosen');
    const field = canvas.getByRole('combobox', { name: 'Schools' });

    await userEvent.click(field);
    const north = await page().findByRole('option', { name: 'North High' });
    await userEvent.click(north);
    await expect(chosen).toHaveTextContent(/^north$/);
    await expect(north).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(page().getByRole('option', { name: 'South High' }));
    await expect(chosen).toHaveTextContent(/^north,south$/);
    await userEvent.click(page().getByRole('option', { name: 'North High' }));
    await expect(chosen).toHaveTextContent(/^south$/);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page().queryByRole('option', { name: 'South High' })).toBeNull());

    // The tag is a Tag in a TagGroup.
    await expect(canvasElement.querySelector('.plus-tag-group .plus-tag')).not.toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Remove South High' }));
    await expect(chosen.textContent).toBe('');
    await expect(page().queryByRole('option', { name: 'South High' })).toBeNull();
};

/** A filter bar commits once, when the list closes, not on each tick. */
export const CommitOnClose = () => {
    const [log, setLog] = useState([]);
    return (
        <div style={stack}>
            <Select
                id="scommit-close"
                label="Schools"
                multiple
                options={schools}
                commitOnClose
                onValueChange={(next) => setLog((prev) => [...prev, next.join('+')])}
            />
            <p data-testid="log">{log.join('|')}</p>
        </div>
    );
};

CommitOnClose.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const log = canvas.getByTestId('log');
    const field = canvas.getByRole('combobox', { name: 'Schools' });

    await userEvent.click(field);
    await userEvent.click(await page().findByRole('option', { name: 'North High' }));
    await userEvent.click(page().getByRole('option', { name: 'South High' }));
    await expect(page().getByRole('option', { name: 'South High' })).toHaveAttribute('aria-selected', 'true');
    await expect(log.textContent).toBe('');

    await userEvent.keyboard('{Escape}');
    await expect(log).toHaveTextContent(/^north\+south$/);

    // Opening and closing again without a change commits nothing.
    await userEvent.click(field);
    await userEvent.keyboard('{Escape}');
    await expect(log).toHaveTextContent(/^north\+south$/);
};

/** "Select all" is offered up to 50 matches and hidden past them. */
const manyOptions = Array.from({ length: 120 }, (_, i) => ({ value: `t${i + 1}`, label: `Tutor ${i + 1}` }));

export const SelectAllHiddenPast50 = () => {
    const [value, setValue] = useState([]);
    return (
        <div style={stack}>
            <Select id="scommit-all" label="Tutors" multiple selectAll options={manyOptions} value={value} onValueChange={setValue} />
            <p data-testid="count">{value.length}</p>
        </div>
    );
};

SelectAllHiddenPast50.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'Tutors' });

    await userEvent.click(field);
    await userEvent.type(field, 'Tutor');
    await page().findAllByRole('option');
    await expect(page().queryByRole('option', { name: 'Select all' })).toBeNull();

    await userEvent.type(field, ' 1');
    const all = await page().findByRole('option', { name: 'Select all' });
    await userEvent.click(all);
    // Tutor 1, 10–19 and 100–120: 1 + 10 + 21.
    await expect(canvas.getByTestId('count')).toHaveTextContent(/^32$/);
    // The search stays, so the rows it picked stay in view.
    await expect(field).toHaveValue('Tutor 1');
    await expect(page().getByRole('option', { name: 'Select all' })).toBeVisible();
};

/** With a pick limit, the rest of the rows are disabled and the list says why. */
export const PickLimitDisablesRows = () => (
    <div style={stack}>
        <Select id="scommit-limit" label="Schools" multiple maxSelections={2} options={schools} />
    </div>
);

PickLimitDisablesRows.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('combobox', { name: 'Schools' });
    await userEvent.click(field);
    await userEvent.click(await page().findByRole('option', { name: 'North High' }));
    await expect(page().getByRole('option', { name: 'Riverside Academy' })).not.toHaveAttribute('aria-disabled');
    await userEvent.click(page().getByRole('option', { name: 'South High' }));

    await expect(page().getByRole('option', { name: 'Riverside Academy' })).toHaveAttribute('aria-disabled', 'true');
    // The list's footer says why, and so does the field's caption.
    const listbox = page().getByRole('listbox').closest('.plus-listbox');
    await expect(within(listbox).getByText('You can pick up to 2')).toBeInTheDocument();
    await expect(within(canvasElement).getByText('You can pick up to 2')).toBeInTheDocument();
    // A picked row can still be taken back.
    await expect(page().getByRole('option', { name: 'North High' })).not.toHaveAttribute('aria-disabled');
};

/** With `truncate`, and without focus, the tags that do not fit collapse into "+n". */
export const CollapsedTagsShowPlusN = () => (
    <div style={{ ...stack, width: '220px' /* token gap: 220px */ }}>
        <Button>Before</Button>
        <Select
            id="scommit-collapse"
            label="Sites"
            multiple
            truncate
            options={[
                { value: 'lincoln', label: 'Lincoln Middle' },
                { value: 'north', label: 'North High' },
                { value: 'south', label: 'South High' },
                { value: 'riverside', label: 'Riverside Academy' },
                { value: 'roosevelt', label: 'Roosevelt K-8' },
            ]}
            defaultValue={['lincoln', 'north', 'south', 'riverside', 'roosevelt']}
        />
    </div>
);

CollapsedTagsShowPlusN.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole('button', { name: /^\+\d+ more tags$/ })).toBeInTheDocument());

    // The field clips its row, and the × still takes a press above and below its tag. jsdom lays nothing out.
    if (!navigator.userAgent.includes('jsdom')) {
        const remove = canvas.getByRole('button', { name: 'Remove Lincoln Middle' });
        const box = remove.getBoundingClientRect();
        const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
        for (const down of [-11, 11]) {
            await expect(remove.contains(canvasElement.ownerDocument.elementFromPoint(x, y + down)), `a press ${down} from the middle reaches the ×`).toBe(true);
        }
    }

    await userEvent.click(canvas.getByRole('combobox', { name: 'Sites' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: /more tags$/ })).toBeNull());
    await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getByRole('button', { name: 'Before' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: /^\+\d+ more tags$/ })).toBeInTheDocument());
};

/* ---------------------------------------------------------------- states */

/** Plain ✕ in the field, Clear in the list footer, and Delete from the keyboard all empty the field and keep focus in it. */
export const ClearButton = (args) => {
    const [value, setValue] = useState('north');
    const [multiValue, setMultiValue] = useState(['north', 'south']);
    return (
        <div style={stack}>
            <Select
                id="scommit-clear"
                label="School"
                options={schools}
                value={value}
                onValueChange={(next) => { setValue(next); args.onChange(next); }}
            />
            <Select
                id="scommit-clear-multi"
                label="Districts"
                multiple
                options={schools}
                value={multiValue}
                onValueChange={(next) => { setMultiValue(next); args.onMultiChange(next); }}
            />
            <p data-testid="chosen">{value}</p>
        </div>
    );
};
ClearButton.args = { onChange: fn(), onMultiChange: fn() };

ClearButton.play = async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const chosen = canvas.getByTestId('chosen');
    const field = canvas.getByRole('combobox', { name: 'School' });

    const clear = canvas.getByRole('button', { name: 'Clear school' });
    await expect(clear).toHaveClass('plus-btn--subtle');
    await expect(clear).toHaveAttribute('tabindex', '-1');
    await expect(canvasElement.querySelector('.fa-circle-xmark')).toBeNull();
    const xmark = clear.querySelector('.fa-solid.fa-xmark');
    await expect(xmark).not.toBeNull();
    // No larger than the caret: both take the smallest icon step.
    const size = (el) => parseFloat(getComputedStyle(el).fontSize);
    await expect(size(canvasElement.querySelector('.plus-select-caret'))).toBe(tokenLength(canvasElement, '--icon-sm'));
    await expect(size(xmark))
        .toBeLessThanOrEqual(size(canvasElement.querySelector('.plus-select-caret')));
    await userEvent.click(clear);
    await expect(chosen.textContent).toBe('');
    await expect(args.onChange).toHaveBeenLastCalledWith('');
    await expect(field).toHaveFocus();
    await expect(canvas.queryByRole('button', { name: 'Clear school' })).toBeNull();
    await expect(page().queryByRole('option', { name: 'North High' })).toBeNull();

    // Empty: opening the list shows no footer Clear.
    await userEvent.click(field);
    const emptyListbox = (await page().findByRole('listbox')).closest('.plus-listbox');
    await expect(within(emptyListbox).queryByRole('button', { name: 'Clear' })).toBeNull();

    // Pick a value, reopen, and click footer Clear: empties the value and keeps focus in the field.
    await userEvent.click(page().getByRole('option', { name: 'South High' }));
    await expect(chosen.textContent).toBe('south');
    await expect(field).toHaveFocus();
    await userEvent.click(field);
    const filledListbox = (await page().findByRole('listbox')).closest('.plus-listbox');
    await expect(filledListbox.querySelector('.fa-circle-xmark')).toBeNull();
    const footerClear = within(filledListbox.querySelector('.plus-listbox-footer')).getByRole('button', { name: 'Clear' });
    await expect(footerClear).toHaveClass('plus-btn--subtle');

    args.onChange.mockClear();
    await userEvent.click(footerClear);
    await expect(chosen.textContent).toBe('');
    await expect(args.onChange).toHaveBeenLastCalledWith('');
    await expect(field).toHaveFocus();
    await expect(canvas.queryByRole('button', { name: 'Clear school' })).toBeNull();

    // Delete clears from the keyboard too.
    await userEvent.click(field);
    await userEvent.click(await page().findByRole('option', { name: 'South High' }));
    await expect(field).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect(chosen.textContent).toBe('');

    // Multi-select: Tab closes the list, so footer Clear is for the pointer; pressing it empties to [] and keeps focus in the field.
    const multiField = canvas.getByRole('combobox', { name: 'Districts' });
    await expect(canvas.getByRole('button', { name: 'Clear districts' })).toBeInTheDocument();
    await userEvent.click(multiField);
    await waitFor(() => expect(canvasElement.ownerDocument.querySelectorAll('.plus-listbox')).toHaveLength(1));
    const multiListbox = (await page().findByRole('listbox')).closest('.plus-listbox');
    const multiFooterClear = within(multiListbox.querySelector('.plus-listbox-footer')).getByRole('button', { name: 'Clear' });
    args.onMultiChange.mockClear();
    await userEvent.click(multiFooterClear);
    await expect(args.onMultiChange).toHaveBeenLastCalledWith([]);
    await expect(multiField).toHaveFocus();
    await expect(canvas.queryByRole('button', { name: 'Clear districts' })).toBeNull();
};

/** Read-only shows the value and stays focusable, but never opens or clears. */
export const ReadonlyIsNotDisabled = () => (
    <div style={stack}>
        <Select id="scommit-ro" label="School" options={schools} defaultValue="north" readOnly />
        <Select id="scommit-off" label="District" options={schools} defaultValue="north" disabled />
    </div>
);

ReadonlyIsNotDisabled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const readonly = canvas.getByRole('combobox', { name: 'School' });
    const disabled = canvas.getByRole('combobox', { name: 'District' });

    await expect(readonly).toHaveAttribute('aria-readonly', 'true');
    await expect(readonly.closest('.plus-field')).toHaveClass('plus-field--readonly');
    await expect(disabled.closest('.plus-field')).toHaveClass('plus-field--disabled');
    await expect(canvas.queryByRole('button', { name: /^Clear/ })).toBeNull();

    await userEvent.tab();
    await expect(readonly).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.click(readonly);
    await expect(page().queryByRole('option', { name: 'North High' })).toBeNull();
    await userEvent.keyboard('{Delete}');
    await expect(readonly).toHaveTextContent('North High');
    // The value is text to read: no chevron, nothing to type in.
    await expect(readonly.closest('.plus-field').querySelector('.plus-select-caret')).toBeNull();

    // Disabled is out of the tab order.
    await userEvent.tab();
    await expect(disabled).not.toHaveFocus();
};

/** `invalid` draws the error border and points the field at its message. */
export const InvalidState = () => (
    <div style={stack}>
        <Select id="scommit-invalid" label="School" options={schools} invalid caption="Choose a school" />
    </div>
);

InvalidState.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'School' });
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field.closest('.plus-field')).toHaveClass('plus-field--invalid');
    const alert = canvas.getByRole('alert');
    await expect(alert).toHaveTextContent('Choose a school');
    await expect(field.getAttribute('aria-describedby')).toContain(alert.id);
};

/** A dependent field waits for its parent, and clears when the parent changes. */
export const DependentFieldClears = () => {
    const [school, setSchool] = useState('');
    const [teacher, setTeacher] = useState('');
    return (
        <div style={stack}>
            <Select id="scommit-parent" label="School" options={schools} value={school} onValueChange={setSchool} />
            <Select
                id="scommit-child"
                label="Teacher"
                options={teachersBySchool[school] || []}
                value={teacher}
                onValueChange={setTeacher}
                dependsOn={{ value: school, label: 'a school' }}
            />
            <p data-testid="teacher">{teacher}</p>
        </div>
    );
};

DependentFieldClears.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const school = canvas.getByRole('combobox', { name: 'School' });
    const teacher = canvas.getByRole('combobox', { name: 'Teacher' });

    await expect(teacher).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByText('Choose a school first')).toBeInTheDocument();

    await userEvent.click(school);
    await userEvent.click(await page().findByRole('option', { name: 'North High' }));
    await expect(teacher).not.toHaveAttribute('aria-disabled');
    await expect(canvas.queryByText('Choose a school first')).toBeNull();

    await userEvent.click(teacher);
    await userEvent.click(await page().findByRole('option', { name: 'Mr. Lee' }));
    await expect(canvas.getByTestId('teacher')).toHaveTextContent(/^nl$/);

    await userEvent.click(school);
    await userEvent.click(await page().findByRole('option', { name: 'South High' }));
    await expect(canvas.getByTestId('teacher').textContent).toBe('');
};

/* ------------------------------------------------------------ long lists */

const tutors = Array.from({ length: 80 }, (_, i) => ({ value: `u${i + 1}`, label: `Person ${String(i + 1).padStart(2, '0')}` }));

/** Past 50 options the list is search-first: Recent and Suggested until you type. */
export const LongListSearchFirst = () => (
    <div style={stack}>
        <Select
            id="scommit-long"
            label="Tutor"
            options={tutors}
            recent={['u7']}
            suggested={['u12', 'u7', 'u30']}
        />
    </div>
);

LongListSearchFirst.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('combobox', { name: 'Tutor' });
    await expect(field.tagName).toBe('INPUT');

    await userEvent.click(field);
    await expect(await page().findByText('Recent')).toBeInTheDocument();
    await expect(page().getByText('Suggested')).toBeInTheDocument();
    await expect(page().getByText('Type to search 80 options')).toBeInTheDocument();
    // Person 07 is recent, so it is not suggested twice.
    await expect(page().getAllByRole('option').map((o) => o.textContent)).toEqual(['Person 07', 'Person 12', 'Person 30']);

    await userEvent.type(field, 'Person 5');
    await waitFor(() => expect(page().getAllByRole('option')).toHaveLength(10));
};

/* -------------------------------------------------------------- clearable */

/**
 * `clearable` decides whether the clear × shows. `multiple` defaults to true; a
 * single field defaults to `!required`, so a required pick cannot be emptied;
 * a sort passes `clearable={false}`.
 */
export const ClearableDefaults = () => (
    <div style={stack}>
        <Select id="sclear-multi" label="Sites" multiple options={schools} defaultValue={['north']} />
        <Select id="sclear-single" label="School" options={schools} defaultValue="north" />
        <Select id="sclear-required" label="Home school" options={schools} defaultValue="north" required />
        <Select id="sclear-sort" label="Sort" options={schools} defaultValue="north" clearable={false} />
    </div>
);

ClearableDefaults.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole('button', { name: 'Clear sites' })).not.toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Clear school' })).not.toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Clear home school' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Clear sort' })).toBeNull();

    // Delete does not empty a field that cannot be cleared.
    const sort = canvas.getByRole('combobox', { name: 'Sort' });
    sort.focus();
    await userEvent.keyboard('{Delete}');
    await expect(sort).toHaveValue('North High');
};

/* ------------------------------------------------------------- open state */

/**
 * A controlled `open` belongs to the parent. Escape and a press outside ask
 * through `onOpenChange`; the list stays open until the parent says otherwise.
 */
export const ControlledOpenAsksTheParent = {
    args: { onOpenChange: fn() },
    render: (args) => (
        <div style={stack}>
            <Select id="sopen-controlled" label="School" options={schools} open onOpenChange={args.onOpenChange} />
            <p>Outside the field</p>
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        await settleAnimations(canvasElement.ownerDocument.body);
        const canvas = within(canvasElement);
        const field = canvas.getByRole('combobox', { name: 'School' });
        await page().findByRole('option', { name: 'North High' });

        field.focus();
        await userEvent.keyboard('{Escape}');
        await expect(args.onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
        await expect(page().getByRole('option', { name: 'North High' })).toBeVisible();

        args.onOpenChange.mockClear();
        await userEvent.click(canvas.getByText('Outside the field'));
        await expect(args.onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
        await expect(page().getByRole('option', { name: 'North High' })).toBeVisible();
    },
};

/**
 * The list follows the field when picks wrap it onto a second line, without
 * Select firing a window `resize` of its own: the shared placement watches
 * the field's size.
 */
export const ListFollowsWrappingTags = () => (
    <div style={{ ...stack, maxWidth: '220px' /* token gap: 220px */ }}>
        <Select id="sopen-wrap" label="Schools" multiple options={schools} />
    </div>
);

ListFollowsWrappingTags.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'Schools' });
    let resizes = 0;
    const count = () => { resizes += 1; };
    window.addEventListener('resize', count);
    try {
        await userEvent.click(field);
        const box = field.closest('.plus-field');
        const before = box.getBoundingClientRect().height;
        for (const name of ['North High', 'South High', 'Riverside Academy']) {
            await userEvent.click(await page().findByRole('option', { name }));
        }
        await waitFor(() => expect(box.getBoundingClientRect().height).toBeGreaterThan(before));
        const list = page().getByRole('listbox').closest('.plus-listbox');
        await waitFor(() => expect(
            Math.round(list.getBoundingClientRect().top - box.getBoundingClientRect().bottom)
        ).toBe(4));
        await expect(resizes).toBe(0);
    } finally {
        window.removeEventListener('resize', count);
    }
};

/* ------------------------------------------------------------- validation */

/**
 * Select takes the text fields' validation: `invalid`/`errorMessage` and
 * `isValid`/`successMessage` set the tone, and `info` puts the tooltip button
 * beside the label.
 */
export const ValidationTones = () => (
    <div style={stack}>
        <Select id="stone-success" label="School" options={schools} defaultValue="north" isValid successMessage="School saved" caption="Pick the school you tutor at" />
        <Select id="stone-invalid" label="District" options={schools} invalid errorMessage="Pick a district" caption="Districts near you" />
        <Select id="stone-info" label="Teacher" options={schools} info="The teacher whose class you join" />
    </div>
);

ValidationTones.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const boxOf = (name) => canvas.getByRole('combobox', { name }).closest('.plus-field');

    const school = canvas.getByRole('combobox', { name: 'School' });
    await expect(boxOf('School')).toHaveClass('plus-field--valid');
    await expect(school).not.toHaveAttribute('aria-invalid');
    await expect(school).toHaveAccessibleDescription('School saved Press Delete to clear.');

    const district = canvas.getByRole('combobox', { name: 'District' });
    await expect(boxOf('District')).toHaveClass('plus-field--invalid');
    await expect(district).toHaveAttribute('aria-invalid', 'true');
    await expect(district).toHaveAccessibleDescription('Pick a district');

    await expect(canvas.getByRole('button', { name: 'About Teacher' })).toBeInTheDocument();
};
