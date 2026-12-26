import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import CancelSessionModal from '@/flows/admin/session-view/CancelSessionModal.jsx';
import { BEFORE_ID, CANCELED_ID } from '@/flows/admin/session-view/sessionViewFixtures.js';
import { SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import * as stories from './CancelSessionModal.stories.jsx';

const session = (id) => SESSIONS.find((s) => s.id === id);
const Q = '[role="alertdialog"]';

export const ANATOMY = [
    { label: 'Session', selector: `${Q} .plus-dialog-description`, component: 'Page-specific', description: 'Which session, by school, day and time', side: 'start', at: 'middle' },
    { label: 'What happens', selector: `${Q} p.body-default`, component: 'Page-specific', description: 'How many tutors are told by email, that the school isn’t told, and until when it can be undone', side: 'end', at: 'start' },
    { label: 'Reason', selector: `${Q} .plus-select-wrapper`, component: 'Select', description: 'None chosen at first. Other asks for the note', side: 'start', at: 'middle' },
    { label: 'Note', selector: `${Q} .plus-text-area`, component: 'TextArea', description: 'Tutors read it with the reason. Optional, except with Other', side: 'end', at: 'middle' },
    { label: 'Actions', selector: `${Q} .plus-footer-actions`, component: 'Button', description: 'Keep session leaves it as it is; Cancel session sends it', side: 'bottom', at: 'middle' },
];

export const RULES = [
    'A session is canceled only before it starts. If it starts while this is open, or another supervisor cancels it, the form gives way to a message that says so.',
    'No reason is chosen for the supervisor, since tutors are told what it says.',
    'Focus starts on Keep session, the choice that changes nothing.',
    'It closes once the cancellation saves. One that fails keeps the reason and the note, and Cancel session becomes Try again.',
    'It can be undone until the start of the session, from the session itself.',
];

const DEFAULT_PROPS = {
    session: session(BEFORE_ID),
    show: true,
    onClose: fn(),
    onCancel: fn(),
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
        <CancelSessionModal {...props} />
    </div>
);
Framed.propTypes = CancelSessionModal.propTypes;

const renderPage = () => (
    <PartPage
        figmaNode="16879:113585"
        part="CancelSessionModal"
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
    title: 'Screens/Admin/Sessions/Cancel session modal',
    component: CancelSessionModal,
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
    name: 'Cancel session modal',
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

export const Form = {
    tags: ['!dev'],
    name: 'Form',
    render: (args) => <Framed {...args} />,
};

export const Sending = {
    tags: ['!dev'],
    name: 'Sending',
    args: { sending: true },
    render: (args) => <Framed {...args} />,
};

export const Failed = {
    tags: ['!dev'],
    name: 'Did not save',
    args: { failed: true },
    render: (args) => <Framed {...args} />,
};

export const AlreadyCanceled = {
    tags: ['!dev'],
    name: 'Canceled by someone else',
    args: { session: session(CANCELED_ID) },
    render: (args) => <Framed {...args} />,
};

export const Started = {
    tags: ['!dev'],
    name: 'Session has started',
    args: { hasStarted: true },
    render: (args) => <Framed {...args} />,
};
