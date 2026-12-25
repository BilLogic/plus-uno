import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
    Calendar, Cascader, ColorPicker, DatePicker, DateTimePicker, FilterMenu, PopupSelect, Select, TagInput, TimePicker, TreeSelect,
} from '@/components';

/**
 * A picker shows and says what the page holds, whatever was picked or typed.
 *
 * A page can turn a change down, answer late, or keep another value. Each story
 * is one of those answers, and runs through every picker. `_internal/useHeldValue.js`
 * holds the rule for the pickers that keep more than their value.
 */
export default {
    title: 'Components/Forms and inputs/What a picker shows',
    tags: ['!dev', '!autodocs'],
    args: { onAsk: fn() },
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', maxWidth: '400px' /* demo frame */ };
const TODAY = '2026-10-21';
const SUBJECTS = ['Algebra', 'Geometry', 'Reading'].map((label) => ({ value: label.toLowerCase(), label }));
const UNITS = [
    { label: 'Math', value: 'math', children: [{ label: 'Algebra', value: 'algebra' }, { label: 'Geometry', value: 'geometry' }] },
    { label: 'Reading', value: 'reading', children: [{ label: 'Poetry', value: 'poetry' }] },
];
const FILTERS = [{ id: 'status', label: 'Status', options: ['Upcoming', 'Completed'] }];

/** One picker whose page answers each change with `answer(next, hold)`; without `answer` it keeps its own value. */
const Held = ({ of: Picker, start, other, answer, onAsk, asks = 'onValueChange', ...props }) => {
    const [held, hold] = useState(start);
    const change = { [asks]: (next) => { onAsk(next); answer?.(next, hold, other); } };
    return answer ? <Picker {...props} value={held} {...change} /> : <Picker {...props} defaultValue={start} {...change} />;
};

const Pickers = ({ answer, onAsk }) => {
    const page = { answer, onAsk };
    return (
        <div style={stack}>
            <Held {...page} of={DatePicker} aria-label="Date" today={TODAY} start="2026-10-21" other="2026-10-28" />
            <Held {...page} of={DatePicker} aria-label="Dates" range today={TODAY} start={['2026-10-19', '2026-10-21']} other={['2026-10-26', '2026-10-28']} />
            <Held {...page} of={DatePicker} label="Created" today={TODAY} start={['2026-10-20', '2026-10-21']} other={['2026-10-01', '2026-10-02']} />
            <Held {...page} of={Calendar} aria-label="Day" today={TODAY} start="2026-10-21" other="2026-10-28" />
            <Held {...page} of={Select} label="Subject" options={SUBJECTS} start="algebra" other="geometry" />
            <Held {...page} of={Select} label="Topic" isCreatable options={SUBJECTS} start="algebra" other="geometry" />
            <Held {...page} of={PopupSelect} label="Focus" options={SUBJECTS} start="algebra" other="geometry" />
            <Held {...page} of={TagInput} label="Tags" options={['Slope', 'Area']} start={['Slope']} other={['Slope', 'Volume']} />
            <Held {...page} of={ColorPicker} label="School color" start="#2272ba" other="#147d6a" />
            <Held {...page} of={FilterMenu} asks="onApply" categories={FILTERS} start={{ status: ['Upcoming'] }} other={{ status: [] }} />
            {answer && <Held {...page} of={Cascader} label="Unit" options={UNITS} start={['math', 'algebra']} other={['math', 'geometry']} />}
            {!answer && <Held {...page} of={Cascader} label="Unit" options={UNITS} />}
            {answer && <Held {...page} of={TreeSelect} label="Skill" options={UNITS} start="algebra" other="geometry" />}
        </div>
    );
};

/** What each picker shows, in words. */
const shown = (canvasElement) => {
    const canvas = within(canvasElement);
    const field = (name) => canvas.getByRole('combobox', { name }).value;
    return {
        date: field('Date'),
        dates: field('Dates'),
        created: canvas.getByRole('button', { name: /^Created/ }).textContent,
        day: canvasElement.querySelector('[role="grid"] [aria-selected="true"]')?.textContent,
        subject: field('Subject'),
        topic: field('Topic'),
        focus: canvas.getByRole('button', { name: /^Focus/ }).textContent,
        tags: [...canvasElement.querySelectorAll('.plus-tag-input__tag')].map((tag) => tag.textContent.trim()),
        color: canvas.getByRole('button', { name: /^School color/ }).textContent.trim(),
        filters: canvas.getByRole('button', { name: /filter/i }).textContent,
        unit: field('Unit'),
        skill: canvas.queryByRole('combobox', { name: 'Skill' })?.value,
    };
};

const body = (canvasElement) => within(canvasElement.ownerDocument.body);
const closed = (canvasElement) => waitFor(() => expect(canvasElement.ownerDocument.querySelector('.plus-listbox--floating, .plus-popup')).toBeNull());

/** Picks another value in each picker by pointer. */
const picks = (canvasElement) => {
    const canvas = within(canvasElement);
    const day = async (label, scope = body(canvasElement)) => userEvent.click(await scope.findByRole('gridcell', { name: new RegExp(label) }));
    const row = async (name, role = 'option') => userEvent.click(await body(canvasElement).findByRole(role, { name }));
    const open = (name) => userEvent.click(canvas.getByRole('combobox', { name }));
    const press = (name) => userEvent.click(canvas.getByRole('button', { name }));
    const popup = async (name) => within(await body(canvasElement).findByRole('dialog', { name }));
    return {
        date: async () => { await open('Date'); await day('October 14', await popup('Choose a date')); },
        dates: async () => {
            await open('Dates');
            const days = await popup('Choose dates');
            await day('October 14', days);
            await day('October 15', days);
            await userEvent.keyboard('{Escape}');
        },
        created: async () => {
            await press(/^Created/);
            await row('Today', 'radio');
            await press2(canvasElement, 'Apply');
        },
        day: () => day('October 14', within(canvasElement.querySelector('[role="grid"]'))),
        subject: async () => { await open('Subject'); await row('Reading'); },
        topic: async () => { await open('Topic'); await row('Reading'); },
        focus: async () => { await press(/^Focus/); await row('Reading'); },
        tags: async () => { await open('Tags'); await row(/^Area/); await userEvent.keyboard('{Escape}'); },
        color: async () => { await press(/^School color/); await userEvent.click((await body(canvasElement).findAllByRole('option'))[0]); await userEvent.keyboard('{Escape}'); },
        filters: async () => { await press(/filter/i); await row('Completed', 'checkbox'); await press2(canvasElement, 'Apply'); },
        unit: async () => { await open('Unit'); await row('Reading'); await row('Poetry'); },
        skill: canvas.queryByRole('combobox', { name: 'Skill' }) && (async () => { await open('Skill'); await row(/^Reading/, 'treeitem'); }),
    };
};
const press2 = async (canvasElement, name) => userEvent.click(await body(canvasElement).findByRole('button', { name }));

/** Picks in each, one after another, and returns what all of them show then. */
const pickAll = async (canvasElement, asked) => {
    for (const [name, pick] of Object.entries(picks(canvasElement))) {
        if (!pick) continue;
        const before = asked.mock.calls.length;
        try {
            await pick();
            await closed(canvasElement);
            await expect(asked.mock.calls.length, 'the page was asked').toBeGreaterThan(before);
        } catch (error) { throw new Error(`${name}: ${error.message.slice(0, 400)}`); }
    }
    return shown(canvasElement);
};

/** `actual` is what `wanted` says, picker by picker; a picker that is not shows by name. */
const expectShown = (actual, wanted) => {
    const words = (from, name) => [].concat(from[name]).join(', ');
    const wrong = Object.keys(wanted).filter((name) => words(actual, name) !== words(wanted, name))
        .map((name) => `${name} shows ${words(actual, name)}, not ${words(wanted, name)}`);
    return expect(wrong, wrong.join('; ')).toEqual([]);
};

const PICKED = {
    date: '10/14/2026',
    dates: '10/14/2026 – 10/15/2026',
    created: 'Created: Today',
    day: '14',
    subject: 'Reading',
    topic: 'Reading',
    focus: 'Focus: Reading',
    tags: ['Slope', 'Area'],
    filters: '2',
    unit: 'Reading / Poetry',
    skill: 'Reading',
};

/** The page turns every pick down: each picker goes on showing the value the page holds. */
export const TurnedDown = {
    render: (args) => <Pickers {...args} answer={() => {}} />,
    play: async ({ canvasElement, args }) => {
        const before = shown(canvasElement);
        await expectShown(await pickAll(canvasElement, args.onAsk), before);
    },
};

/** The page answers each pick a moment later: the old value until then, and the new one after. */
export const AnsweredLate = {
    render: (args) => {
        const waiting = [];
        args.onAsk.answerAll = () => waiting.splice(0).forEach((answer) => answer());
        return <Pickers {...args} answer={(next, hold) => waiting.push(() => hold(next))} />;
    },
    play: async ({ canvasElement, args }) => {
        const before = shown(canvasElement);
        await expectShown(await pickAll(canvasElement, args.onAsk), before);
        args.onAsk.answerAll();
        await waitFor(() => expectShown(shown(canvasElement), PICKED));
    },
};

/** The page keeps another value than the one picked, as when it moves a date to the next open day. */
export const Changed = {
    render: (args) => <Pickers {...args} answer={(_next, hold, other) => hold(other)} />,
    play: async ({ canvasElement, args }) => {
        await expectShown(await pickAll(canvasElement, args.onAsk), {
            date: '10/28/2026',
            dates: '10/26/2026 – 10/28/2026',
            created: 'Created: 10/01/2026 – 10/02/2026',
            day: '28',
            subject: 'Geometry',
            topic: 'Geometry',
            focus: 'Focus: Geometry',
            tags: ['Slope', 'Volume'],
            color: '#147d6a',
            filters: '',
            unit: 'Math / Geometry',
            skill: 'Geometry',
        });
    },
};

/** A page that passes no value leaves the picker to keep its own. */
export const OwnValue = {
    render: (args) => <Pickers {...args} />,
    play: async ({ canvasElement, args }) => {
        const { skill: _controlledOnly, ...picked } = PICKED;
        await expectShown(await pickAll(canvasElement, args.onAsk), picked);
    },
};

/** Every announcement from now on, oldest first. */
const listen = (canvasElement) => {
    const { body: page } = canvasElement.ownerDocument;
    const heard = [];
    const read = () => page.querySelectorAll('[data-ui-sdk-announcer]').forEach(({ textContent }) => {
        if (textContent && heard.at(-1) !== textContent) heard.push(textContent);
    });
    // What the story before this one said may still be there.
    page.querySelectorAll('[data-ui-sdk-announcer]').forEach((region) => { region.textContent = ''; });
    new MutationObserver(read).observe(page, { subtree: true, childList: true, characterData: true });
    return heard;
};
const retype = async (field, text) => {
    await userEvent.click(field);
    await userEvent.clear(field);
    await userEvent.type(field, text);
};

/** Types another value in each picker that is typed in, and checks what it then shows and what is heard. */
const typeAll = async (canvasElement, wanted) => {
    const canvas = within(canvasElement);
    const heard = listen(canvasElement);
    const check = async (name, read) => {
        const [value, words] = wanted[name];
        await waitFor(() => expect(read(), name).toBe(value));
        await waitFor(() => expect(heard.at(-1), name).toBe(words));
        await expect(heard.filter((line) => line === words), `${name} is said once`).toHaveLength(1);
    };
    const date = canvas.getByRole('combobox', { name: 'Date' });
    await retype(date, '10/30/2026{Enter}');
    await check('date', () => date.value);
    await retype(date, '{Enter}');
    await check('empty', () => date.value);

    // Leaving the field hands the text over too.
    const dates = canvas.getByRole('combobox', { name: 'Dates' });
    await retype(dates, '10/05/2026 - 10/06/2026');
    await userEvent.tab();
    await check('dates', () => dates.value);

    const tags = canvas.getByRole('combobox', { name: 'Tags' });
    await userEvent.type(tags, 'Volume{Enter}');
    await check('tags', () => shown(canvasElement).tags.join(', '));
    await userEvent.keyboard('{Escape}');

    await userEvent.click(canvas.getByRole('button', { name: /^School color/ }));
    await userEvent.click(await body(canvasElement).findByRole('button', { name: 'Custom color' }));
    const hex = body(canvasElement).getByRole('textbox', { name: 'Hex' });
    await retype(hex, '#147d6a{Enter}');
    await check('color', () => hex.value);
    await userEvent.keyboard('{Escape}');
    return heard;
};

/** The page turns down what was typed: the field goes back to the page's value, and a screen reader hears so. */
export const TypedAndTurnedDown = {
    render: (args) => <Pickers {...args} answer={() => {}} />,
    play: ({ canvasElement }) => typeAll(canvasElement, {
        date: ['10/21/2026', '10/30/2026 is not saved. The value is 10/21/2026.'],
        empty: ['10/21/2026', 'Not cleared. The value is 10/21/2026.'],
        dates: ['10/19/2026 – 10/21/2026', '10/05/2026 – 10/06/2026 is not saved. The value is 10/19/2026 – 10/21/2026.'],
        tags: ['Slope', 'Volume is not added'],
        color: ['#2272ba', '#147d6a is not saved. The value is Blue, #2272ba.'],
    }),
};

/** Time picker and Date time picker: a time the page turns down never shows, picked or typed. */
export const TimeTurnedDown = {
    render: ({ onAsk }) => (
        <div style={stack}>
            <TimePicker aria-label="Start" value="14:30" onValueChange={onAsk} />
            <DateTimePicker label="Session" dateValue="2026-10-21" timeValue="02:30 PM" onValueChange={onAsk} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const field = (name) => canvas.getByRole('combobox', { name });
        for (const name of ['Start', 'Session Time']) {
            const asked = args.onAsk.mock.calls.length;
            await userEvent.click(field(name));
            await userEvent.click(await body(canvasElement).findByRole('option', { name: '3:00 PM' }));
            await closed(canvasElement);
            await expect(args.onAsk.mock.calls.length, `${name} asked the page`).toBeGreaterThan(asked);
            await expect(field(name)).toHaveValue('2:30 PM');
        }
        await retype(field('Start'), '4:15 pm{Enter}');
        await expect(field('Start')).toHaveValue('2:30 PM');
        await retype(field('Session Date'), '10/30/2026{Enter}');
        await expect(field('Session Date')).toHaveValue('10/21/2026');
    },
};

/** Text that is no date stays, marked wrong. A late answer never takes away what is being typed. */
export const TypedAndAnsweredLate = {
    render: ({ onAsk }) => {
        const waiting = [];
        onAsk.answerNext = () => waiting.shift()();
        return (
            <div style={stack}>
                <Held of={DatePicker} aria-label="Date" today={TODAY} start="2026-10-21" onAsk={onAsk} answer={(next, hold) => waiting.push(() => hold(next))} />
            </div>
        );
    },
    play: async ({ canvasElement, args }) => {
        const field = within(canvasElement).getByRole('combobox', { name: 'Date' });
        const heard = listen(canvasElement);
        await retype(field, '10/30/2026{Enter}');
        await expect(field).toHaveValue('10/21/2026');
        await waitFor(() => expect(heard).toEqual(['10/30/2026 is not saved. The value is 10/21/2026.']));
        args.onAsk.answerNext();
        await waitFor(() => expect(field).toHaveValue('10/30/2026'));
        await waitFor(() => expect(heard.at(-1)).toBe('10/30/2026 is saved.'));

        // Another date, and more typing before its answer comes.
        await retype(field, '11/02/2026{Enter}');
        await retype(field, '11/0');
        args.onAsk.answerNext();
        await waitFor(() => expect(body(canvasElement).getByRole('gridcell', { selected: true }), 'the calendar has the answer').toHaveAccessibleName(/November 2/));
        await expect(heard.at(-1), 'an answer in time needs no words').toBe('10/30/2026 is saved.');
        await expect(field, 'what is being typed stays').toHaveValue('11/0');
        await userEvent.keyboard('{Enter}');
        await expect(field, 'text that is no date stays').toHaveValue('11/0');
        await expect(field).toBeInvalid();
        await userEvent.type(field, '9/2026{Enter}');
        args.onAsk.answerNext();
        await waitFor(() => expect(field).toHaveValue('11/09/2026'));
        await expect(field).toBeValid();
    },
};

/** Clear in the presets popup applies at once. Turned down, the open popup is back on the days the page holds. */
export const ClearTurnedDown = {
    render: ({ onAsk }) => (
        <div style={stack}>
            <Held of={DatePicker} label="Created" today={TODAY} start={['2026-10-21', '2026-10-21']} onAsk={onAsk} answer={() => {}} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Created: Today' }));
        const popup = within(await body(canvasElement).findByRole('dialog', { name: 'Created' }));
        await userEvent.click(popup.getByRole('button', { name: 'Clear' }));
        await expect(args.onAsk).toHaveBeenCalledWith([null, null]);
        await expect(within(canvasElement).getByRole('button', { name: 'Created: Today' })).toBeVisible();
        await waitFor(() => expect(popup.getByRole('radio', { name: 'Today' })).toBeChecked());
        await expect(popup.getByRole('gridcell', { selected: true })).toHaveAccessibleName(/October 21/);
    },
};
