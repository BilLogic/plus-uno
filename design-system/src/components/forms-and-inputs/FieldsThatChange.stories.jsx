import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
    Avatar, AvatarGroup, Button, DatePicker, DateTimePicker, RichTextEditor, Select, Tag, TagGroup, TimePicker, TreeSelect,
} from '@/components';

/**
 * A field or menu stays right when the page changes around it: it turns read-only,
 * its form is reset, its rows are replaced, or its `+n` goes and comes back.
 */
export default {
    title: 'Components/Forms and inputs/What changes around a field',
    tags: ['!dev', '!autodocs'],
    args: { onPage: fn() },
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', maxWidth: '400px' /* demo frame */ };
const SUBJECTS = ['Algebra', 'Geometry', 'Reading'].map((label) => ({ value: label.toLowerCase(), label }));
const body = (canvasElement) => within(canvasElement.ownerDocument.body);

/** Draws with what `args.onPage.set` last passed, so a play can change the page while a person is in it. */
const Page = ({ onPage, start, children }) => {
    const [state, set] = useState(start);
    onPage.set = (next) => set((now) => ({ ...now, ...next }));
    return <div style={stack}>{children(state)}</div>;
};

export const ReadOnlyKeepsFocus = {
    render: ({ onPage }) => (
        <Page onPage={onPage} start={{ readOnly: false }}>
            {({ readOnly }) => (
                <>
                    <Select label="Subject" options={SUBJECTS} defaultValue="algebra" readOnly={readOnly} />
                    <Select label="Subjects" multiple options={SUBJECTS} defaultValue={['algebra']} readOnly={readOnly} />
                    <TimePicker aria-label="Start" defaultValue="14:30" readOnly={readOnly} />
                </>
            )}
        </Page>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        for (const name of ['Subject', 'Subjects', 'Start']) {
            canvas.getByRole('combobox', { name }).focus();
            for (const readOnly of [true, false]) {
                args.onPage.set({ readOnly });
                await waitFor(() => expect(canvas.getByRole('combobox', { name }), `${name}, read-only ${readOnly}`).toHaveFocus());
            }
        }
    },
};

export const ResetGoesBack = {
    render: () => (
        <form style={stack} onSubmit={(event) => event.preventDefault()}>
            <DatePicker aria-label="Date" today="2026-10-21" defaultValue="2026-10-21" />
            <TimePicker aria-label="Start" defaultValue="14:30" />
            <RichTextEditor label="Notes" defaultValue="start" />
            <DateTimePicker label="Session" defaultDateValue="2026-12-01" defaultTimeValue="09:00 AM" />
            <Button type="reset" text="Reset" />
        </form>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const date = canvas.getByRole('combobox', { name: 'Date' });
        const time = canvas.getByRole('combobox', { name: 'Start' });
        const notes = canvas.getByRole('textbox', { name: 'Notes' });
        const retype = async (field, text) => {
            await userEvent.click(field);
            await userEvent.clear(field);
            await userEvent.type(field, `${text}{Enter}`);
        };
        await retype(date, '10/30/2026');
        await retype(time, '4:15 pm');
        const day = canvas.getByRole('combobox', { name: 'Session Date' });
        const hour = canvas.getByRole('combobox', { name: 'Session Time' });
        await retype(day, '12/20/2026');
        await retype(hour, '10:45 am');
        await userEvent.click(notes);
        await userEvent.type(notes, ' more');
        await expect(day).toHaveValue('12/20/2026');
        await expect(hour).toHaveValue('10:45 AM');
        await expect(date).toHaveValue('10/30/2026');
        await expect(time).toHaveValue('4:15 PM');
        await expect(notes).toHaveTextContent('more');

        await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
        await waitFor(() => expect(date).toHaveValue('10/21/2026'));
        await expect(time).toHaveValue('2:30 PM');
        await expect(notes).toHaveTextContent(/^start$/);
        await expect(day).toHaveValue('12/01/2026');
        await expect(hour).toHaveValue('9:00 AM');
    },
};

export const TreeRowsReplaced = {
    render: ({ onPage }) => (
        <Page onPage={onPage} start={{ options: [{ value: 'math', label: 'Math' }, { value: 'science', label: 'Science' }] }}>
            {({ options }) => <TreeSelect label="Skill" options={options} onValueChange={onPage} />}
        </Page>
    ),
    play: async ({ canvasElement, args }) => {
        const page = body(canvasElement);
        await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Skill' }));
        await waitFor(() => expect(page.getByRole('treeitem', { name: 'Math' })).toHaveFocus());
        await userEvent.keyboard('{ArrowDown}');
        args.onPage.set({ options: [{ value: 'only', label: 'Only one' }] });
        await waitFor(() => expect(page.getByRole('treeitem', { name: 'Only one' })).toHaveFocus());
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(args.onPage.mock.calls.at(-1)?.[0]).toBe('only'));
    },
};

const PEOPLE = ['Ana Diaz', 'Ben Cole', 'Cam Ito', 'Dee Fox', 'Eli Ng', 'Fay Orr'];
const TOPICS = ['Algebra', 'Geometry', 'Reading', 'Writing', 'Science', 'History'];

export const PlusMenusStayClosed = {
    render: ({ onPage }) => (
        <Page onPage={onPage} start={{ width: 200, people: PEOPLE.length }}>
            {({ width, people }) => (
                <>
                    <div style={{ width }}>
                        <TagGroup aria-label="Topics" overflow="collapse">
                            {TOPICS.map((topic) => <Tag key={topic} text={topic} />)}
                        </TagGroup>
                    </div>
                    <AvatarGroup label="Attendees" max={4}>
                        {PEOPLE.slice(0, people).map((name) => <Avatar key={name} name={name} />)}
                    </AvatarGroup>
                </>
            )}
        </Page>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const menu = () => body(canvasElement).queryByRole('menu');
        for (const [group, away, home] of [['Topics', { width: 1200 }, { width: 200 }], ['Attendees', { people: 2 }, { people: PEOPLE.length }]]) {
            const more = () => within(canvas.getByLabelText(group)).queryByRole('button', { name: /^\+\d/ });
            await waitFor(() => expect(more()).not.toBeNull());
            await userEvent.click(more());
            await waitFor(() => expect(menu()).not.toBeNull());
            args.onPage.set(away);
            await waitFor(() => expect(more(), group).toBeNull());
            args.onPage.set(home);
            await waitFor(() => expect(more(), group).not.toBeNull());
            await waitFor(() => expect(menu(), `${group}: the menu stays closed`).toBeNull());
        }
    },
};
