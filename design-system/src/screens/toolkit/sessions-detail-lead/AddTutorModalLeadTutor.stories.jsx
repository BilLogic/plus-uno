import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import AddTutorModalLeadTutor from '@/flows/toolkit/session/AddTutorModalLeadTutor.jsx';
import { EVERY_TUTOR, FILL_IN_TUTOR, LEAD_SESSION } from '@/flows/toolkit/session/leadFixtures.js';
import * as stories from './AddTutorModalLeadTutor.stories.jsx';

const DIALOG = '[role="dialog"]';
/** In the anatomy, a part that shows in other states only. */
const OTHER_STATES = 'Appears in other states: ';

export const ANATOMY = [
    { label: 'Modal', selector: DIALOG, component: 'Modal, 6 columns', description: 'Over the session view, from Add tutor beside Tutors in Roster', side: 'start', at: 'start' },
    { label: 'Search', selector: `${DIALOG} .plus-search-field`, component: 'SearchField', description: 'Takes focus as it opens. Finds from two letters, as they are typed', side: 'end', at: 'start' },
    { label: 'In this session', selector: `${DIALOG} section[aria-label="In this session"]`, component: 'Flow-local list', description: 'First, so someone already here is ruled out first. Tagged In session, with no Add', side: 'start', at: 'middle' },
    { label: 'Not in this session', selector: `${DIALOG} section[aria-label="Not in this session"]`, component: 'Flow-local list', description: 'University, then account email. Five show, then Show more', side: 'end', at: 'middle' },
    { label: 'Add', selector: `${DIALOG} section[aria-label="Not in this session"] button`, component: 'Button, default', description: 'Puts this tutor on the session in one press; Undo is on the Flag', side: 'end', at: 'end' },
    { label: 'Possible matches', selector: `${DIALOG} section[aria-label="Possible matches"]`, component: 'Flow-local list', description: `${OTHER_STATES}a nickname, one letter off, or the same last name`, side: 'end', at: 'middle' },
];

export const RULES = [
    'It is the search in Add student, over tutors, so a lead learns it once.',
    'Tutors already in the session, the lead included, are listed first and can’t be added again.',
    'No tutor is ever created here. Every tutor has an account, so nobody found means a name to check.',
    'Each row shows the tutor’s university and account email. Where two share a name, a line says to ask which email is theirs, since Add marks one of them Present.',
    'Leave inactive accounts out of what it searches.',
    'Add marks the tutor Present and moves nobody’s students. The lead gives them students in Assignments.',
    'If it doesn’t save, the Modal stays with the search and says who wasn’t added.',
];

const DEFAULT_PROPS = {
    open: true,
    inSession: [...LEAD_SESSION.tutors, FILL_IN_TUTOR],
    everyTutor: EVERY_TUTOR,
    defaultSearch: 'Priya',
    onAdd: fn(),
    onClose: fn(),
};

const FRAME = { position: 'relative', blockSize: 'calc(var(--height-2000) * 2)', width: '100%' };

const Framed = (props) => (
    <div inert style={FRAME}><AddTutorModalLeadTutor inline {...props} /></div>
);
Framed.propTypes = AddTutorModalLeadTutor.propTypes;

const renderPage = () => (
    <PartPage
        part="AddTutorModalLeadTutor"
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
 * Toolkit › Parts › Add tutor (Lead tutor): a tutor who joined but isn't on
 * the session, looked up among every tutor's account.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Add tutor modal (Lead tutor)',
    component: AddTutorModalLeadTutor,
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
    name: 'Add tutor modal (Lead tutor)',
    render: renderPage,
    play: async ({ canvasElement }) => {
        // The part opens on its first state; the anatomy draws the default the numbers describe.
        const live = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        for (const { label, selector } of ANATOMY.filter((a) => !a.description.startsWith(OTHER_STATES))) {
            await expect(live.querySelector(selector), `anatomy "${label}" resolves`).not.toBeNull();
        }
    },
};

/** Before a search: nothing to pick. */
export const NothingTyped = { tags: ['!dev'], name: 'Nothing typed', args: { defaultSearch: '' } };

/** One here already, and another with the same first name. */
export const Found = { tags: ['!dev'], name: 'In the session and not' };

/** Two tutors share a name: the university and email tell them apart, and a line says to ask. */
export const SameName = { tags: ['!dev'], name: 'Two with one name', args: { defaultSearch: 'Marcus Webb' } };

/** One of the two is here already, so the other is easy to add by mistake: the line still says to ask. */
export const SameNameOneHere = {
    tags: ['!dev'],
    name: 'Two with one name, one here',
    args: { defaultSearch: 'Marcus Webb', inSession: [...LEAD_SESSION.tutors, { id: 'marcus-webb-2', name: 'Marcus Webb' }] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // The session gave no email for him; his account does.
        await expect(canvas.getByText('Pitt · marcus.webb2@example.edu')).toBeInTheDocument();
        await expect(canvas.getByText('Some share a name. Ask the tutor which email is theirs.')).toBeInTheDocument();
    },
};

/** A nickname finds the account it stands for. */
export const PossibleMatch = { tags: ['!dev'], name: 'Possible match', args: { defaultSearch: 'Bob' } };

/** No one by that name: nothing to create, so it says what to check. */
export const NoOne = { tags: ['!dev'], name: 'No one found', args: { defaultSearch: 'Zoe Quill' } };

/** Test: it adds the one picked, not the other with the same name, and says so when that fails. */
export const TestAddFails = {
    tags: ['!dev', '!autodocs'],
    name: 'Test: the one picked, and a failure',
    args: { defaultSearch: 'Marcus Webb', onAdd: fn(() => Promise.reject(new Error('offline'))) },
    render: (args) => <div style={FRAME}><AddTutorModalLeadTutor inline {...args} /></div>,
    play: async ({ args, canvasElement }) => {
        const dialog = within(within(canvasElement).getByRole('dialog'));
        await userEvent.click(dialog.getByRole('button', { name: 'Add Marcus Webb, Pitt · marcus.webb2@example.edu' }));
        await waitFor(() => expect(args.onAdd).toHaveBeenCalledTimes(1));
        await expect(args.onAdd.mock.calls[0][0].id).toBe('marcus-webb-2');
        await expect(await dialog.findByText('Marcus wasn’t added')).toBeInTheDocument();
    },
};
