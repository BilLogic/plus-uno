import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ChecklistRow from './ChecklistRow.jsx';
import { JOIN_AND_RECORD_STEPS } from '../fixtures.js';
import * as stories from './ChecklistRow.stories.jsx';

const [JOIN, RECORD, ROOM_RANGE] = JOIN_AND_RECORD_STEPS;

const ROW = '.plus-choice-card';

export const ANATOMY = [
    { label: 'Row', selector: ROW, component: 'Checkbox, card', description: 'One step, bordered; the box or the words check it', side: 'top', at: 'start', holds: true },
    { label: 'Box', selector: `${ROW} .plus-form-checkbox`, component: 'Checkbox', description: 'Checked when the step is done', side: 'start', at: 'middle' },
    { label: 'Step', selector: `${ROW} .plus-form-checkbox-label`, component: 'Checkbox label', description: 'The step in words: what to do in Zoom', side: 'top', at: 'middle' },
    { label: 'Second line', selector: `${ROW} .plus-field-caption`, component: 'Checkbox description', description: 'Optional: says more about the step, such as how to record', side: 'end', at: 'middle' },
];

export const RULES = [
    'One click on the box or the step checks it; a second click unchecks it.',
    'The step that checks itself follows the lead tutor: it checks when they finish assignments, and the tutor reads it but does not check it by hand.',
    'Once every step is checked, the view moves on to Work with students a beat later, with focus on its title.',
    'Tutors record locally in Zoom (“Record on this Computer”) and upload the file by hand in Reflect, since Zoom is separate from PLUS.',
];

const DEFAULT_PROPS = {
    text: RECORD.text,
    sub: RECORD.sub,
    isChecked: false,
    isAutomatic: false,
    onChange: fn(),
};

const renderPage = () => (
    <PartPage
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
 * second line. The step that checks itself is read-only.
 */
export default {
    title: 'Flows/Toolkit/Parts/Checklist row',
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
    name: 'Checklist row',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const live = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${ROW}`);
        await expect(live).not.toBeNull();
        await expect(within(live).getByRole('checkbox', { name: RECORD.text })).toHaveAccessibleDescription(RECORD.sub);
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** A step to do, in words only. */
export const Unchecked = {
    name: 'Unchecked',
    args: { text: JOIN.text, sub: undefined },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox', { name: JOIN.text })).not.toBeChecked();
    },
};

/** A step done. */
export const Checked = {
    name: 'Checked',
    args: { text: JOIN.text, sub: undefined, isChecked: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox', { name: JOIN.text })).toBeChecked();
    },
};

/** A step with its second line. */
export const WithSecondLine = {
    name: 'With a second line',
};

/** The step that checks itself, waiting on the lead tutor: read-only, not checked. */
export const ChecksItselfWaiting = {
    name: 'Checks itself: waiting',
    args: { text: ROOM_RANGE.text, sub: ROOM_RANGE.sub, isAutomatic: true },
    play: async ({ canvasElement }) => {
        const box = within(canvasElement).getByRole('checkbox', { name: ROOM_RANGE.text });
        await expect(box).toHaveAttribute('aria-readonly', 'true');
        await expect(box).not.toBeChecked();
    },
};

/** The step that checks itself, once the lead has finished assignments. */
export const ChecksItselfDone = {
    name: 'Checks itself: done',
    args: { text: ROOM_RANGE.text, sub: ROOM_RANGE.sub, isAutomatic: true, isChecked: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('checkbox', { name: ROOM_RANGE.text })).toBeChecked();
    },
};
