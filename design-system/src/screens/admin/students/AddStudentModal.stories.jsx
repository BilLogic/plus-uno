import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import AddStudentModal from '@/flows/admin/students/AddStudentModal.jsx';
import { STUDENTS } from '@/flows/admin/students/studentFixtures.js';
import * as stories from './AddStudentModal.stories.jsx';

const Q = '[role="dialog"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField', description: 'Looks through every school and everyone who left', side: 'start', at: 'middle' },
    { label: 'Matches', selector: `${Q} [role="radiogroup"]`, component: 'RadioGroup', description: 'Who it could be, with school, class and school ID, then None of these', side: 'end', at: 'middle' },
    { label: 'Teacher', selector: `${Q} [role="combobox"]`, component: 'Select', description: 'The class they join; the school and grade follow', side: 'start', at: 'middle' },
];

export const RULES = [
    'The search comes first, and nothing else shows until there are two letters. A new student is always the last choice, never the first.',
    'It searches every school, and students who left or came off a roster, so a returning student keeps their record.',
    'Someone on another roster moves. The button reads Move student and the form names the class they leave.',
    'A school ID someone else has is refused, with their name. So is a student who is already in that class.',
    'If it did not save, the form stays open with what was entered.',
];

const DEFAULT_PROPS = {
    open: true,
    inline: 'static',
    students: STUDENTS,
    onAdd: fn(),
    onClose: fn(),
    defaultSearch: 'Grace',
    defaultPick: 'grace-liu',
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2.5)', width: '100%' }}>
        <AddStudentModal {...props} />
    </div>
);
Framed.propTypes = AddStudentModal.propTypes;

const renderPage = () => (
    <PartPage
        figmaNode="16881:197497"
        part="AddStudentModal"
        statePicker
        flow="Admin"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Students/Add student modal',
    component: AddStudentModal,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Add student modal',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the part several times (the part, anatomy, states), so its landmarks share one name.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${Q}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(canvasElement.querySelector('[data-testid="part-properties"]')).not.toBeNull();
        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Search = {
    tags: ['!dev'],
    name: 'Search',
    args: { defaultSearch: '', defaultPick: undefined },
    render: (args) => <Framed {...args} />,
};

export const Found = {
    tags: ['!dev'],
    name: 'Found',
    render: (args) => <Framed {...args} />,
};

export const NewStudent = {
    tags: ['!dev'],
    name: 'New student',
    args: { defaultSearch: 'Tessa Quill', defaultPick: 'new' },
    render: (args) => <Framed {...args} />,
};

export const DidNotSave = {
    tags: ['!dev'],
    name: 'Did not save',
    args: { defaultClassId: 'osei-7', defaultFailed: true },
    render: (args) => <Framed {...args} />,
};
