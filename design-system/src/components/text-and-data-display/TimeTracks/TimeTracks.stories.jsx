import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import TimeTracks, { TIME_BLOCK_APPEARANCES } from './TimeTracks';
import { groupArgTypes } from '@/lib/propGroups.js';

/** Minutes from midnight as a clock time. */
const clock = (minutes) => {
    const hour = Math.floor(minutes / 60);
    return `${((hour + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
};
const HOURS = [480, 600, 720, 840, 960];
const day = { min: 480, max: 1020, step: 15, format: clock, ticks: HOURS };

const rooms = [{ id: 'a', label: 'Room A' }, { id: 'b', label: 'Room B' }];
const sessions = [
    { id: 'math', track: 'a', start: 540, end: 630, label: 'Grade 7 math', appearance: 'primary' },
    { id: 'reading', track: 'a', start: 750, end: 840, label: 'Grade 6 reading' },
    { id: 'science', track: 'b', start: 660, end: 750, label: 'Grade 8 science', appearance: 'warning', outlined: true },
];

/**
 * `TimeTracks` -- blocks with a start and an end on named tracks.
 *
 * THE TEST SEAM IS THIS FILE. The plays press the keys and drag with a mouse in
 * a real browser: a block moves along its track and keeps focus, its edges
 * resize it, a drag on empty track draws one, and right to left mirrors it.
 */
export default {
    title: 'Components/Text and data display/Time tracks',
    component: TimeTracks,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Blocks with a start and an end on named tracks.' } },
    },
    argTypes: groupArgTypes(TimeTracks, {
        tracks: { control: false },
        value: { control: false },
        defaultValue: { control: false },
        format: { control: false },
        createBlock: { control: false },
        ticks: { control: false },
        onValueChange: { control: false },
        onSelectionChange: { control: false },
        orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
        spacing: { control: 'inline-radio', options: ['default', 'compact'] },
        className: { control: false },
    }),
};

/** Drags with a real pointer from one point of the track to another, as shares of its width. */
const drag = async (user, from, to, at, over) => {
    await user.pointer([
        { keys: '[MouseLeft>]', target: from, coords: at },
        { target: over, coords: to },
        { keys: '[/MouseLeft]', target: over, coords: to },
    ]);
};

export const InUse = () => {
    const [selected, setSelected] = useState('math');
    return (
        <TimeTracks {...day} label="Today’s sessions" tracks={rooms} value={sessions} now={700} readOnly selected={selected} onSelectionChange={setSelected} />
    );
};
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const reading = canvas.getByRole('button', { name: /Grade 6 reading/ });
    await userEvent.click(reading);
    await expect(reading).toHaveAttribute('aria-pressed', 'true');
    const track = canvas.getByRole('group', { name: 'Room A' }).getBoundingClientRect();
    const box = reading.getBoundingClientRect();
    await expect(Math.abs(box.left - track.left - track.width * (270 / 540))).toBeLessThan(2);
    await expect(box.height).toBeGreaterThanOrEqual(24);
};

export const Editing = () => (
    <TimeTracks
        {...day}
        label="Plan the day"
        tracks={rooms}
        defaultValue={sessions}
        newSize={60}
        createBlock={() => ({ label: 'New session' })}
    />
);
Editing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const math = () => canvas.getByRole('group', { name: /Grade 7 math/ });

    math().focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await waitFor(() => expect(math()).toHaveAccessibleName('Grade 7 math, 9:30 AM to 11:00 AM, Room A'));
    await expect(document.activeElement).toBe(math());

    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(math()).toHaveAccessibleName('Grade 7 math, 9:30 AM to 11:00 AM, Room B'));
    // The move put it in another track: focus follows it there.
    await waitFor(() => expect(document.activeElement).toBe(math()));

    await userEvent.click(canvas.getByRole('button', { name: 'Add to Room A' }));
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName('New session, 8:00 AM to 9:00 AM, Room A'));
};

export const Lanes = () => (
    <TimeTracks
        {...day}
        label="Coverage"
        spacing="compact"
        readOnly
        now={700}
        tracks={[{ id: 'all', label: 'All rooms' }]}
        value={[
            ...sessions.map((block) => ({ ...block, track: 'all' })),
            { id: 'club', track: 'all', start: 600, end: 780, label: 'Homework club', appearance: 'success' },
        ]}
    />
);

export const Appearances = () => (
    <TimeTracks
        label="Appearances"
        min={0}
        max={TIME_BLOCK_APPEARANCES.length}
        readOnly
        tracks={[{ id: 'solid', label: 'Solid' }, { id: 'outlined', label: 'Outlined' }]}
        value={['solid', 'outlined'].flatMap((track) => TIME_BLOCK_APPEARANCES.map((appearance, index) => ({
            id: `${track}-${appearance}`, track, start: index, end: index + 1, label: appearance, appearance, outlined: track === 'outlined',
        })))}
    />
);

export const Vertical = () => (
    <TimeTracks {...day} label="The week" orientation="vertical" tracks={[{ id: 'a', label: 'Monday' }, { id: 'b', label: 'Tuesday' }]} defaultValue={sessions} />
);
Vertical.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const math = () => canvas.getByRole('group', { name: /Grade 7 math/ });
    math().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(math()).toHaveAccessibleName('Grade 7 math, 9:15 AM to 10:45 AM, Monday'));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(math()).toHaveAccessibleName('Grade 7 math, 9:15 AM to 10:45 AM, Tuesday'));
};

export const Disabled = () => (
    <TimeTracks {...day} label="Sessions, not editable now" tracks={rooms} defaultValue={sessions} disabled />
);

export const Interactive = (args) => (
    <TimeTracks {...args} {...day} tracks={rooms} defaultValue={sessions} createBlock={() => ({ label: 'New session' })} />
);
Interactive.args = {
    label: 'Sessions',
    readOnly: false,
    disabled: false,
    overlap: true,
    removable: true,
    spacing: 'default',
    newSize: 60,
};

export const Tooltips = () => (
    <TimeTracks
        {...day}
        label="Sessions with teachers"
        tracks={rooms}
        readOnly
        value={sessions.map((block) => ({ ...block, tooltip: `${block.label} with Ms. Rivera` }))}
    />
);
Tooltips.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    const math = canvas.getByRole('group', { name: /Grade 7 math/ });
    await expect(document.activeElement).toBe(math);
    await waitFor(() => expect(math).toHaveAccessibleDescription('Grade 7 math with Ms. Rivera'));
    await userEvent.keyboard('{Escape}');
};

/* ----------------------------------------------------------------- pointer */

export const Pointer = () => (
    <div style={{ inlineSize: 'var(--field-width-md)' }}>
        <TimeTracks
            {...day}
            label="Drag"
            tracks={rooms}
            defaultValue={sessions}
            createBlock={() => ({ label: 'New session' })}
        />
    </div>
);
Pointer.tags = ['!dev', '!autodocs'];
Pointer.play = async ({ canvasElement }) => {
    const user = userEvent.setup();
    const canvas = within(canvasElement);
    const track = canvas.getByRole('group', { name: 'Room B' });
    const rect = track.getBoundingClientRect();
    /** The point over a time on Room B. */
    const over = (minutes) => ({ clientX: rect.left + (rect.width * (minutes - 480)) / 540, clientY: rect.top + rect.height / 2 });

    // Move: 30 minutes later.
    const science = () => canvas.getByRole('group', { name: /Grade 8 science/ });
    await drag(user, science(), over(735), over(705), track);
    await waitFor(() => expect(science()).toHaveAccessibleName('Grade 8 science, 11:30 AM to 1:00 PM, Room B'));

    // Resize from the end edge.
    await drag(user, science().querySelector('[data-span-edge="end"]'), over(840), over(780), track);
    await waitFor(() => expect(science()).toHaveAccessibleName('Grade 8 science, 11:30 AM to 2:00 PM, Room B'));

    // Draw on empty track.
    await drag(user, track, over(930), over(870), track);
    await waitFor(() => expect(canvas.getByRole('group', { name: 'New session, 2:30 PM to 3:30 PM, Room B' })).toBeVisible());
};

export const RightToLeft = () => (
    <div dir="rtl">
        <TimeTracks {...day} label="Right to left" tracks={rooms} defaultValue={sessions} />
    </div>
);
RightToLeft.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const math = () => canvas.getByRole('group', { name: /Grade 7 math/ });
    const track = canvas.getByRole('group', { name: 'Room A' }).getBoundingClientRect();
    await expect(Math.abs(track.right - math().getBoundingClientRect().right - track.width * (60 / 540))).toBeLessThan(2);
    math().focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(math()).toHaveAccessibleName('Grade 7 math, 9:15 AM to 10:45 AM, Room A'));
};
