import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import AddToRosterModal from '@/flows/toolkit/session/AddToRosterModal.jsx';
import { SCHOOL_STUDENTS } from '@/flows/toolkit/session/schoolStudents.js';
import { REFLECTION_SESSION } from '@/flows/toolkit/fixtures.js';
import * as stories from './AddToRosterModal.stories.jsx';

const AT_SCHOOL = SCHOOL_STUDENTS.filter((s) => s.school === REFLECTION_SESSION.school);
const IN_SESSION = AT_SCHOOL.filter((s) => s.teacher === REFLECTION_SESSION.teacher);

const DIALOG = '[role="dialog"]';
/** In the anatomy, a part that shows in other states only. */
const OTHER_STATES = 'Appears in other states: ';

export const ANATOMY = [
    { label: 'Modal', selector: DIALOG, component: 'Modal, 6 columns', description: 'Over the session view, from Add student at the end of Work with students', side: 'start', at: 'start' },
    { label: 'Search', selector: `${DIALOG} .plus-search-field`, component: 'SearchField', description: 'Takes focus as it opens. Finds from two letters, as they are typed', side: 'end', at: 'start' },
    { label: 'In this session', selector: `${DIALOG} section[aria-label="In this session"]`, component: 'Flow-local list', description: 'First, so someone already here is ruled out first. Tagged In session, with no Add', side: 'start', at: 'middle' },
    { label: 'At this school', selector: `${DIALOG} section[aria-label="At this school"]`, component: 'Flow-local list', description: 'Grade and teacher tell two with one name apart. Five show, then Show more', side: 'end', at: 'middle' },
    { label: 'Add', selector: `${DIALOG} section[aria-label="At this school"] button`, component: 'Button, default', description: 'Puts this student on the roster in one press; Undo is on the Flag', side: 'end', at: 'end' },
    { label: 'Add as a new student', selector: `${DIALOG} [data-add-new] button`, component: 'Button, default', description: 'Always last, under everyone found', side: 'start', at: 'end' },
    { label: 'Possible matches', selector: `${DIALOG} section[aria-label="Possible matches"]`, component: 'Flow-local list', description: `${OTHER_STATES}a nickname, one letter off, or the same last name`, side: 'end', at: 'middle' },
    { label: 'New student form', selector: `${DIALOG} input[type="checkbox"]`, component: 'TextFields and Checkbox', description: `${OTHER_STATES}first and last name, filled from the search, or a tick that the last name couldn’t be had`, side: 'start', at: 'middle' },
];

export const RULES = [
    'Search comes first. A new record is offered only after a search, under everyone found, so the same student is not added twice.',
    'Students already in the session are listed first and can’t be added again.',
    'A nickname, a name one letter off or the same last name goes under Possible matches, with one hint: ask the student. The reason for the match is not explained.',
    'Show only what a tutor may read about a student at their school: the name they go by, grade and teacher. A legal name typed in the search finds them as a possible match, but is never shown. Never a school ID, that a record is inactive, or that someone is at another school.',
    'Add on someone found saves in one press, with Undo on the Flag. It asks nothing first.',
    'A name changed on the new student form is looked up again. Anyone the search didn’t show is offered above the footer; Add student still works.',
    'A last name is asked for. A tutor who can’t get it ticks so, and the student is tagged Last name needed for PLUS staff to fill in.',
    'If it doesn’t save, the Modal stays with what was typed and says who wasn’t added.',
];

const DEFAULT_PROPS = {
    open: true,
    inSession: IN_SESSION,
    atSchool: AT_SCHOOL,
    defaultSearch: 'Lena',
    onAdd: fn(),
    onClose: fn(),
};

const FRAME = { position: 'relative', blockSize: 'calc(var(--height-2000) * 2.7)', width: '100%' };

const Framed = (props) => (
    <div inert style={FRAME}><AddToRosterModal inline {...props} /></div>
);
Framed.propTypes = AddToRosterModal.propTypes;

const renderPage = () => (
    <PartPage
        figmaNode="16882:156373"
        part="AddToRosterModal"
        flow="Toolkit"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Toolkit › Parts › Add to roster: a student who joined unexpectedly, looked
 * up at this school before anyone new is created.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Add to roster modal',
    component: AddToRosterModal,
    tags: ['autodocs'],
    parameters: { layout: 'padded', docs: { page: renderPage } },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <Framed {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Add to roster modal',
    render: renderPage,
    play: async ({ canvasElement }) => {
        // The part opens on its first state; the anatomy draws the default the numbers describe.
        const live = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        for (const { label, selector } of ANATOMY.filter((a) => !a.description.startsWith(OTHER_STATES))) {
            await expect(live.querySelector(selector), `anatomy "${label}" resolves`).not.toBeNull();
        }
    },
};

/** Before a search: nothing to pick, and no way to make a new record yet. */
export const NothingTyped = { tags: ['!dev'], name: 'Nothing typed', args: { defaultSearch: '' } };

/** Someone here and two more at the school share the first name. */
export const Found = { tags: ['!dev'], name: 'In the session and at the school' };

/** A nickname finds the record it stands for. */
export const PossibleMatch = { tags: ['!dev'], name: 'Possible match', args: { defaultSearch: 'Bob Smith' } };

/** Six match: five show. */
export const Many = { tags: ['!dev'], name: 'Many found', args: { defaultSearch: 'Mar' } };

/** No one by that name. */
export const NoOne = { tags: ['!dev'], name: 'No one found', args: { defaultSearch: 'Zoe Quill' } };

/** The new student form, filled from the search. */
export const NewStudent = { tags: ['!dev'], name: 'New student', args: { defaultSearch: 'Zoe Quill', defaultIsNew: true } };

/** Without a last name. */
export const NoLastName = { tags: ['!dev'], name: 'New student without a last name', args: { defaultSearch: 'Zoe', defaultIsNew: true, defaultNoLast: true } };

/* ---------- What it does ---------- */

const live = (args) => <div style={FRAME}><AddToRosterModal inline {...args} /></div>;
const dialogOf = (canvasElement) => within(within(canvasElement).getByRole('dialog'));

/** Test: a name changed on the form is looked up again, and adding the one found creates no one. */
export const TestNameChangedOnTheForm = {
    tags: ['!dev', '!autodocs'],
    name: 'Test: a name changed on the form is looked up again',
    args: { defaultSearch: 'Zoe', defaultIsNew: true, onAdd: fn() },
    render: live,
    play: async ({ args, canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const first = dialog.getByRole('textbox', { name: 'First name' });
        await userEvent.clear(first);
        await userEvent.type(first, 'Bob');
        await userEvent.type(dialog.getByRole('textbox', { name: 'Last name' }), 'Smith');
        await expect(await dialog.findByRole('heading', { name: 'Is it one of these? (1)' })).toBeInTheDocument();
        await userEvent.click(dialog.getByRole('button', { name: 'Add Robert Smith, Grade 7 · Mr. Osei' }));
        await waitFor(() => expect(args.onAdd).toHaveBeenCalledTimes(1));
        await expect(args.onAdd.mock.calls[0][0].student.id).toBe('robert-smith');
    },
};

/** Test: a last name is needed until the tutor says they couldn't get it. */
export const TestLastNameNeeded = {
    tags: ['!dev', '!autodocs'],
    name: 'Test: a last name, or a tick that there is none',
    args: { defaultSearch: 'Zoe', defaultIsNew: true, onAdd: fn() },
    render: live,
    play: async ({ args, canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await userEvent.click(dialog.getByRole('button', { name: 'Add student' }));
        const last = dialog.getByRole('textbox', { name: 'Last name' });
        await waitFor(() => expect(last).toHaveFocus());
        await expect(last).toBeInvalid();
        await expect(args.onAdd).not.toHaveBeenCalled();
        await userEvent.click(dialog.getByRole('checkbox', { name: 'I couldn’t get their last name' }));
        await expect(last).toBeDisabled();
        await userEvent.click(dialog.getByRole('button', { name: 'Add student' }));
        await waitFor(() => expect(args.onAdd).toHaveBeenCalledWith({ newStudent: { name: 'Zoe', isLastNameMissing: true } }));
    },
};

/** Test: Show more shows the rest and moves focus to the first of them. */
export const TestShowMore = {
    tags: ['!dev', '!autodocs'],
    name: 'Test: Show more',
    args: { defaultSearch: 'Mar' },
    render: live,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const list = within(dialog.getByRole('list', { name: 'At this school' }));
        await expect(list.getAllByRole('listitem')).toHaveLength(5);
        await userEvent.click(dialog.getByRole('button', { name: 'Show 2 more' }));
        await expect(list.getAllByRole('listitem')).toHaveLength(7);
        await waitFor(() => expect(within(list.getAllByRole('listitem')[5]).getByRole('button')).toHaveFocus());
    },
};
