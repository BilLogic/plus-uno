import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import SearchField, { SearchFieldAction } from './SearchField';
import { Button } from '@/components';
import { groupArgTypes } from '@/lib/propGroups.js';
import { LONG_TUTOR, expectNoSilentClip, expectInsideWell, expectTrailingKept, expectReachableByFocus } from '../../_internal/overflowPlays';
const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', alignItems: 'flex-start' };
const SCOPES = [
    { value: 'students', label: 'Students', count: 42 },
    { value: 'sessions', label: 'Sessions', count: 8 },
];

export default {
    title: 'Components/Forms and inputs/Search field',
    component: SearchField,
    tags: ['!dev', '!autodocs', 'new'],
    parameters: { docs: { toc: { title: 'On this page' } } },
    argTypes: groupArgTypes(SearchField, {
        placeholder: { control: 'text', table: { category: 'Content' } },
        mode: { control: 'inline-radio', options: ['active', 'basic', 'focused'], table: { category: 'Behavior' } },
        spacing: { control: 'inline-radio', options: ['default', 'compact'], table: { category: 'Design' } },
        isCollapsible: { control: 'boolean', table: { category: 'Behavior' } },
        isLoading: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        onValueChange: { table: { disable: true } },
    }),
    args: { placeholder: 'Search students', spacing: 'default', mode: 'active' },
};

export const Overview = {
    render: (args) => <SearchField {...args} />,
    play: async ({ canvasElement }) => {
        const input = within(canvasElement).getByRole('searchbox', { name: 'Search students' });
        await expect(input).toHaveAttribute('placeholder', 'Search students');
        // The label is hidden but still names the field.
        const label = canvasElement.querySelector('label');
        await expect(label.getBoundingClientRect().height <= 1).toBe(true);
    },
};

export const Active = {
    render: (args) => {
        const [text, setText] = useState('');
        const rows = ['Ada', 'Grace', 'Alan'].filter((name) => name.toLowerCase().includes(text.toLowerCase()));
        return (
            <div style={stack}>
                <SearchField {...args} value={text} onValueChange={setText} />
                <ul data-testid="rows">{rows.map((name) => <li key={name}>{name}</li>)}</ul>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.type(canvas.getByRole('searchbox'), 'gr');
        await expect(canvas.getAllByRole('listitem')).toHaveLength(1);
        await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
        await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
        await expect(canvas.getByRole('searchbox')).toHaveFocus();
    },
};

export const Spacing = {
    render: () => (
        <div style={stack}>
            <SearchField placeholder="Search students" spacing="default" />
            <SearchField placeholder="Search students" spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [roomy, tight] = [...canvasElement.querySelectorAll('.plus-field')].map((box) => box.getBoundingClientRect().height);
        await expect(roomy).toBe(40);
        await expect(tight).toBe(32);
    },
};

export const Filled = {
    render: () => <SearchField placeholder="Search students" defaultValue="Ada" />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Clear search' })).toBeVisible();
    },
};

/** Offsets of a button from each edge of the field's border box. */
const insets = (button, box) => {
    const b = button.getBoundingClientRect();
    const f = box.getBoundingClientRect();
    return { top: b.top - f.top, bottom: f.bottom - b.bottom, end: f.right - b.right };
};

/**
 * A button inside a field nests: 4 from the edge on every side, and its radius
 * is the field's minus that 4: 6 in a 40 field, 4 in a 32 field.
 */
export const ButtonInside = {
    render: () => (
        <div style={stack}>
            <SearchField placeholder="Search students" spacing="default" defaultValue="Ada" />
            <SearchField placeholder="Search students" spacing="compact" defaultValue="Ada" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const boxes = [...canvasElement.querySelectorAll('.plus-field')];
        const expected = [
            { field: 40, button: 32, radius: '6px' },
            { field: 32, button: 24, radius: '4px' },
        ];
        for (const [i, want] of expected.entries()) {
            const box = boxes[i];
            const clear = box.querySelector('.plus-field-clear');
            await expect(box.getBoundingClientRect().height).toBe(want.field);
            await expect(clear.getBoundingClientRect().height).toBe(want.button);
            await expect(getComputedStyle(clear).borderTopLeftRadius).toBe(want.radius);
            await expect(insets(clear, box)).toEqual({ top: 4, bottom: 4, end: 4 });
        }
    },
};

export const Disabled = {
    render: () => <SearchField placeholder="Search students" disabled />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('searchbox')).toBeDisabled();
    },
};

export const Loading = {
    render: () => <SearchField placeholder="Search students" isLoading defaultValue="ad" />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('Searching').closest('.plus-search-field')).not.toBeNull();
        await expect(canvasElement.querySelector('.fa-magnifying-glass')).toBeNull();
    },
};

export const Async = {
    render: (args, { viewMode }) => {
        const [summary, setSummary] = useState('');
        const [calls, setCalls] = useState(0);
        return (
            <div style={stack}>
                <SearchField
                    placeholder="Search students"
                    loadResults={async (text) => {
                        setCalls((n) => n + 1);
                        await new Promise((resolve) => setTimeout(resolve, 100));
                        return { results: text ? [text] : [], total: text.length };
                    }}
                    onResults={({ total }) => setSummary(`${total} found`)}
                />
                {viewMode !== 'docs' && <output data-testid="summary">{summary}</output>}
                {viewMode !== 'docs' && <output data-testid="calls">{calls}</output>}
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => expect(canvas.getByTestId('summary')).toHaveTextContent('0 found'));
        await userEvent.type(canvas.getByRole('searchbox'), 'abc');
        // One debounced request for the whole word, with the spinner while it runs.
        await waitFor(() => expect(canvas.getByText('Searching')).toBeVisible());
        await waitFor(() => expect(canvas.getByTestId('summary')).toHaveTextContent('3 found'), { timeout: 3000 });
        // Mount plus one debounced request for the whole word, not one per key.
        await expect(canvas.getByTestId('calls')).toHaveTextContent('2');
        await expect(canvas.queryByText('Searching')).toBeNull();
    },
};

export const Collapsible = {
    render: (args, { viewMode }) => (
        <div style={stack}>
            <SearchField placeholder="Search students" isCollapsible />
            {viewMode !== 'docs' && <Button>After</Button>}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('searchbox')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Search students' }));
        const input = canvas.getByRole('searchbox');
        await waitFor(() => expect(input).toHaveFocus());
        await userEvent.type(input, 'ad');
        // First Esc clears and keeps focus; the field stays open.
        await userEvent.keyboard('{Escape}');
        await expect(input).toHaveValue('');
        await expect(input).toHaveFocus();
        // Second Esc closes and returns focus to the icon.
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('searchbox')).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Search students' })).toHaveFocus());
        // Left empty, it collapses on blur.
        await userEvent.click(canvas.getByRole('button', { name: 'Search students' }));
        await userEvent.click(canvas.getByRole('button', { name: 'After' }));
        await waitFor(() => expect(canvas.queryByRole('searchbox')).toBeNull());
    },
};

export const Scopes = {
    render: (args, { viewMode }) => {
        const [scope, setScope] = useState('all');
        return (
            <div style={stack}>
                <SearchField placeholder="Search students" scopes={SCOPES} scope={scope} onScopeChange={setScope} />
                {viewMode !== 'docs' && <output data-testid="scope">{scope}</output>}
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const scope = canvas.getByRole('combobox', { name: 'Search scope' });
        await expect(scope).toHaveTextContent('All');
        await expect(canvas.getByTestId('scope')).toHaveTextContent('all');
        // "All" is the cleared value, so the scope offers no clear button on it.
        await expect(canvas.queryByRole('button', { name: /^Clear/ })).toBeNull();
    },
};

export const CollapsibleScopes = {
    render: () => (
        <div style={stack}>
            <SearchField placeholder="Search students" isCollapsible scopes={SCOPES} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('searchbox')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Search students' }));
        const input = canvas.getByRole('searchbox');
        await waitFor(() => expect(input).toHaveFocus());
        // Opening shows the scope filter with "All" chosen.
        await expect(canvas.getByRole('combobox', { name: 'Search scope' })).toHaveTextContent('All');
        // Esc on the empty field closes it and returns focus to the icon.
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('searchbox')).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Search students' })).toHaveFocus());
    },
};

const loadSpy = fn(async () => ({ results: [], total: 0 }));

/** Basic runs the search on Enter and does no work per keystroke. */
export const Basic = {
    render: (args, { viewMode }) => {
        const [searched, setSearched] = useState([]);
        const [keys, setKeys] = useState(0);
        return (
            <div style={stack}>
                <SearchField
                    placeholder="Search students"
                    mode="basic"
                    loadResults={loadSpy}
                    onValueChange={() => setKeys((n) => n + 1)}
                    onSearch={(text) => setSearched((list) => [...list, text])}
                />
                {viewMode !== 'docs' && <output data-testid="searched">{searched.join('|')}</output>}
                {viewMode !== 'docs' && <output data-testid="keys">{keys}</output>}
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        loadSpy.mockClear();
        await userEvent.type(canvas.getByRole('searchbox'), 'ada');
        // Typing alone runs nothing.
        await expect(canvas.getByTestId('searched')).toHaveTextContent('');
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getByTestId('searched')).toHaveTextContent('ada');
        // Basic mode never calls loadResults: not on mount, typing, a typing pause or Enter.
        await new Promise((resolve) => { setTimeout(resolve, 500); });
        await expect(loadSpy).not.toHaveBeenCalled();
    },
};

const PEOPLE = [
    { value: 's1', label: 'Ada Lovelace', description: 'Grade 8' },
    { value: 's2', label: 'Grace Hopper', description: 'Grade 9' },
    { value: 's3', label: 'Alan Turing', description: 'Grade 7' },
];
const SESSIONS = [{ value: 'x1', label: 'Math, Tuesday 4pm' }];

const FocusedDemo = (args) => {
    const [text, setText] = useState('');
    const [log, setLog] = useState('');
    const q = text.trim().toLowerCase();
    const students = PEOPLE.filter((p) => p.label.toLowerCase().includes(q));
    const sessions = q && 'math'.includes(q) ? SESSIONS : [];
    const results = [
        { value: 'students', label: 'Students', count: students.length, items: students },
        { value: 'sessions', label: 'Sessions', count: sessions.length, items: sessions },
    ];
    return (
        <div style={stack}>
            <SearchField
                {...args}
                mode="focused"
                value={text}
                onValueChange={setText}
                results={results}
                recent={['Ada', 'Math']}
                onSelect={(item) => setLog(`select:${item.value}`)}
                onSearch={(t) => setLog(`search:${t}`)}
            >
                <SearchFieldAction onSelect={(t) => setLog(`create:${t}`)}>{`Create student \u201C${text}\u201D`}</SearchFieldAction>
            </SearchField>
            <output data-testid="log">{log}</output>
        </div>
    );
};

/** The panel opens right under the field, at least as wide as it, and never closer than 8px to the screen's edge. */
const expectPanelUnderField = async (input) => waitFor(() => {
    const field = input.closest('.plus-search-field').getBoundingClientRect();
    const panel = input.ownerDocument.querySelector('.plus-search-field__popup').getBoundingClientRect();
    expect({
        left: Math.round(panel.left),
        gap: Math.round(panel.top - field.bottom),
        isNarrower: panel.width < field.width - 1,
    }).toEqual({ left: Math.round(Math.max(field.left, 8)), gap: 4, isNarrower: false });
});

/** Focused opens a panel under the field: recent searches, grouped matches, See all. */
export const Focused = {
    render: (args) => <FocusedDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        const input = canvas.getByRole('combobox', { name: 'Search students' });
        await userEvent.click(input);
        // Focus with no text lists recent searches.
        await waitFor(() => expect(page.getByText('Recent searches')).toBeVisible());
        await expect(input).toHaveAttribute('aria-expanded', 'true');
        await expectPanelUnderField(input);
        await userEvent.click(page.getByRole('option', { name: 'Ada' }));
        await expect(input).toHaveValue('Ada');
        // Typing: groups with counts, then See all, then the action row.
        await waitFor(() => expect(page.getByText('Students (1)')).toBeVisible());
        // Hovering a row sets the cursor.
        await userEvent.hover(page.getByRole('option', { name: /Ada Lovelace/ }));
        await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));
        // A click on the See all row runs a basic search and closes the panel.
        await userEvent.click(page.getByRole('option', { name: /See all results for/ }));
        await expect(canvas.getByTestId('log')).toHaveTextContent('search:Ada');
        await waitFor(() => expect(page.queryByRole('listbox', { name: 'Suggestions' })).toBeNull());
        await expect(input).toHaveAttribute('aria-expanded', 'false');
        // Clicking the focused field opens it again; Tab away closes it.
        await userEvent.click(input);
        await waitFor(() => expect(page.getByRole('listbox', { name: 'Suggestions' })).toBeVisible());
        await userEvent.tab();
        await waitFor(() => expect(page.queryByRole('listbox', { name: 'Suggestions' })).toBeNull());
        // A group with nothing in it is not drawn.
        await expect(page.queryByText('Sessions (0)')).toBeNull();
    },
};

export const FocusedKeyboard = {
    render: (args) => <FocusedDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        const input = canvas.getByRole('combobox', { name: 'Search students' });
        await userEvent.type(input, 'a');
        await waitFor(() => expect(page.getByRole('option', { name: /See all results for/ })).toBeVisible());
        // Arrow down to the first result, Enter chooses it.
        await userEvent.keyboard('{ArrowDown}');
        await expect(input).toHaveAttribute('aria-activedescendant');
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getByTestId('log')).toHaveTextContent('select:s1');
        await waitFor(() => expect(page.queryByRole('listbox', { name: 'Suggestions' })).toBeNull());
        // Esc closes the panel and keeps the text; a second Esc clears.
        await userEvent.type(input, 'l');
        await waitFor(() => expect(page.getByRole('listbox', { name: 'Suggestions' })).toBeVisible());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page.queryByRole('listbox', { name: 'Suggestions' })).toBeNull());
        await expect(input).toHaveValue('al');
        await userEvent.keyboard('{Escape}');
        await expect(input).toHaveValue('');
        // Enter with no row under the cursor is a basic search.
        await userEvent.type(input, 'gr');
        await waitFor(() => expect(page.getByRole('listbox', { name: 'Suggestions' })).toBeVisible());
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getByTestId('log')).toHaveTextContent('search:gr');
        // Arrows wrap: up from the first row lands on the last, down from the last on the first.
        await userEvent.clear(input);
        await userEvent.type(input, 'a');
        await waitFor(() => expect(page.getByRole('option', { name: /See all results for/ })).toBeVisible());
        const options = page.getAllByRole('option');
        await userEvent.keyboard('{ArrowDown}');
        await expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
        await userEvent.keyboard('{ArrowUp}');
        await expect(input).toHaveAttribute('aria-activedescendant', options[options.length - 1].id);
        await userEvent.keyboard('{ArrowDown}');
        await expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
        await userEvent.clear(input);
        await userEvent.type(input, 'gr');
        // Last row: See all, then the action row, by arrow from the end.
        await userEvent.type(input, 'x');
        await waitFor(() => expect(page.getByRole('option', { name: 'Create student \u201Cgrx\u201D' })).toBeVisible());
        await userEvent.keyboard('{ArrowUp}{Enter}');
        await expect(canvas.getByTestId('log')).toHaveTextContent('create:grx');
    },
};

export const Interactive = {
    render: (args) => <SearchField {...args} />,
};

export const Suggestions = {
    render: () => {
        const [query, setQuery] = useState('');
        const [searched, setSearched] = useState('');
        return (
            <div style={stack}>
                <SearchField
                    mode="basic"
                    placeholder="Search topics"
                    value={query}
                    onValueChange={setQuery}
                    onSearch={setSearched}
                    suggestions={['Fractions', 'Fraction division', 'Decimals', 'Geometry']}
                />
                <div data-testid="searched">{searched}</div>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        const input = canvas.getByRole('combobox', { name: 'Search topics' });
        await userEvent.type(input, 'frac');
        await waitFor(() => expect(page.getByRole('option', { name: 'Fraction division' })).toBeVisible());
        await expectPanelUnderField(input);
        await userEvent.click(page.getByRole('option', { name: 'Fraction division' }));
        await expect(input).toHaveValue('Fraction division');
        await expect(canvas.getByTestId('searched')).toHaveTextContent('Fraction division');
    },
};

/** Truncate: a query longer than the field stays on one line; the clear action keeps its place at the end. */
export const Overflow = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <SearchField placeholder="Search tutors" defaultValue={LONG_TUTOR} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const input = within(canvasElement).getByRole('searchbox');
        const box = input.closest('.plus-field') || input.parentElement;
        await expect(input.scrollWidth).toBeGreaterThan(input.clientWidth);
        await expectNoSilentClip(box);
        await expectInsideWell(box, canvasElement.firstElementChild);
        const clear = within(box).getByRole('button');
        await expectTrailingKept(box, clear);
        await expectReachableByFocus(canvasElement, input, LONG_TUTOR);
    },
};
