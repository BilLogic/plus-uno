import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ChecklistRow from '@/flows/toolkit/session/ChecklistRow.jsx';
import { JOIN_AND_RECORD_STEPS } from '@/flows/toolkit/fixtures.js';
import * as stories from './ChecklistRow.stories.jsx';

const [JOIN, RECORD, ROOM_RANGE] = JOIN_AND_RECORD_STEPS;

const ROW = '.plus-choice-card';

export const ANATOMY = [
    { label: 'Row', selector: ROW, component: 'Checkbox, card', description: 'One step, bordered; one click anywhere on the row checks it', side: 'top', at: 'start', holds: true },
    { label: 'Box', selector: `${ROW} .plus-form-checkbox`, component: 'Checkbox', description: 'Checked when the step is done', side: 'start', at: 'middle' },
    { label: 'Step', selector: `${ROW} .plus-form-checkbox-label`, component: 'Checkbox label', description: 'The step in words: what to do in Zoom', side: 'top', at: 'middle' },
    { label: 'Second line', selector: `${ROW} .plus-field-caption`, component: 'Checkbox description', description: 'Optional: says more about the step, such as how to record', side: 'end', at: 'middle' },
];

export const RULES = [
    'One click anywhere on the row checks it; another unchecks it.',
    'The tracked step checks itself when the lead finishes assignments; a tutor can still check it by hand.',
    'Once every step is checked, the view moves on to Work with students a beat later, with focus on its title.',
    'Tutors record locally in Zoom (“Record on this Computer”) and upload the file by hand in Reflect, since Zoom is separate from PLUS.',
];

const DEFAULT_PROPS = {
    text: RECORD.text,
    sub: RECORD.sub,
    checked: false,
    onChange: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16377:15854"
        part="ChecklistRow"
        flow="Toolkit"
        component={ChecklistRow}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        partWidth="fill"
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Toolkit › Parts › Checklist row: one step of Get ready's Join and record
 * checklist, the Core Checkbox drawn as a bordered row, with an optional
 * second line. One click anywhere on the row checks it.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Checklist row',
    component: ChecklistRow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <ChecklistRow {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Checklist row',
    render: renderPage,
    play: async ({ canvasElement }) => {
        // The part opens on its first state; the anatomy draws the default the numbers describe.
        const live = canvasElement.querySelector(`section[aria-labelledby="heading-anatomy"] ${ROW}`);
        await expect(live).not.toBeNull();
        await expect(within(live).getByRole('checkbox', { name: RECORD.text })).toHaveAccessibleDescription(RECORD.sub);
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** A step to do, in words only. */
export const Unchecked = {
    tags: ['!dev'],
    name: 'Unchecked',
    args: { text: JOIN.text, sub: undefined },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox', { name: JOIN.text })).not.toBeChecked();
    },
};

/** A step done. */
export const Checked = {
    tags: ['!dev'],
    name: 'Checked',
    args: { text: JOIN.text, sub: undefined, checked: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox', { name: JOIN.text })).toBeChecked();
    },
};

/** A step with its second line. */
export const WithSecondLine = {
    tags: ['!dev'],
    name: 'With a second line',
};

/** The tracked step, waiting on the lead tutor; the tutor can still check it by hand. */
export const TrackedStepWaiting = {
    tags: ['!dev'],
    name: 'Tracked step: waiting',
    args: { text: ROOM_RANGE.text, sub: ROOM_RANGE.sub },
    play: async ({ canvasElement }) => {
        const box = within(canvasElement).getByRole('checkbox', { name: ROOM_RANGE.text });
        await expect(box).not.toHaveAttribute('aria-readonly', 'true');
        await expect(box).not.toBeChecked();
    },
};

/** The tracked step, checked itself once the lead finished assignments. */
export const TrackedStepChecked = {
    tags: ['!dev'],
    name: 'Tracked step: checked itself',
    args: { text: ROOM_RANGE.text, sub: ROOM_RANGE.sub, checked: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox', { name: ROOM_RANGE.text })).toBeChecked();
    },
};
