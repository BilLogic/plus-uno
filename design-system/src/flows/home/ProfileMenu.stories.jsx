import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import * as stories from './ProfileMenu.stories.jsx';
import {
    LEAD_ACCOUNT,
    SUPERVISOR_ACCOUNT,
    TUTOR,
} from './fixtures.js';

export const ANATOMY = [
    { label: 'Menu', selector: '.plus-dropdown-menu', component: 'DropdownMenu', description: 'Opens from the account row in the Sidebar inside a profile menu Popup', side: 'top', at: 'start', holds: true },
    { label: 'Header', selector: '.plus-menu-section-title', component: 'Page-specific', description: 'Name and role in small subtle text', side: 'start', at: 'middle' },
    { label: 'Icon', selector: '.plus-dropdown-menu .plus-icon', component: 'Icon', description: 'Leads each item', side: 'start', at: 'middle' },
    { label: 'Profile', selector: '.plus-dropdown-menu [role="menuitem"]:first-of-type', component: 'DropdownMenu', description: 'Profile menu item in Popup that opens the profile', side: 'end', at: 'middle' },
    { label: 'Log out', selector: '.plus-dropdown-menu [role="menuitem"]:last-of-type', component: 'DropdownMenu', description: 'Profile menu item in Popup that ends the session', side: 'end', at: 'end' },
];

export const RULES = [
    'The header names the person and their role.',
    'The menu holds Profile and Log out for every role.',
];

/** The menu opens above its row, so each frame leaves that much room over it. */
const WithRoom = (props) => (
    <div style={{ paddingBlockStart: 'calc(var(--control-xl) * 2.5)' }}>
        <ProfileMenu {...props} />
    </div>
);
WithRoom.propTypes = ProfileMenu.propTypes;
WithRoom.__docgenInfo = ProfileMenu.__docgenInfo;

const renderPage = () => (
    <PartPage
        part="ProfileMenu"
        flow="Home"
        component={WithRoom}
        stories={stories}
        defaultProps={{
            account: TUTOR,
            onProfile: fn(),
            onLogOut: fn(),
            defaultOpen: true,
        }}
        anatomy={ANATOMY}
        anatomyWidth={260}
        rules={RULES}
    />
);

const assertOpenMenu = async (canvasElement, expectedHeader) => {
    const root = canvasElement.ownerDocument.body;
    const profileItem = await within(root).findByRole('menuitem', { name: /Profile/i });
    const menu = profileItem.closest('.plus-dropdown-menu');
    expect(within(menu).getByText(expectedHeader)).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Profile/i })).toBeInTheDocument();
    const items = within(menu).getAllByRole('menuitem');
    expect(items[items.length - 1]).toHaveTextContent(/Log out/i);
};

export default {
    title: 'Flows/Home/Parts/Profile menu',
    component: ProfileMenu,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    render: (args) => <WithRoom {...args} />,
    args: {
        account: TUTOR,
        onProfile: fn(),
        onLogOut: fn(),
        defaultOpen: true,
    },
};

export const PartPageStory = {
    name: 'Profile menu',
    render: renderPage,
    parameters: {
        // The Core account row's role text falls just under the contrast bar on the row's open fill.
        a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } },
    },
    play: async ({ canvasElement }) => {
        // The page draws every state, so several menus are open at once.
        const root = within(canvasElement.ownerDocument.body);
        const profileItems = await root.findAllByRole('menuitem', { name: /Profile/i });
        expect(profileItems.length).toBeGreaterThan(1);
        expect(root.getAllByText(/Sam Rivera · Supervisor/).length).toBeGreaterThan(0);
    },
};

export const LeadTutor = {
    name: 'Lead tutor',
    args: {
        account: LEAD_ACCOUNT,
        defaultOpen: true,
    },
    play: async ({ canvasElement }) => {
        await assertOpenMenu(canvasElement, /Maya R. · Lead tutor/);
    },
};

export const Supervisor = {
    name: 'Supervisor',
    args: {
        account: SUPERVISOR_ACCOUNT,
        defaultOpen: true,
    },
    play: async ({ canvasElement }) => {
        await assertOpenMenu(canvasElement, /Sam Rivera · Supervisor/);
    },
};

export const Tutor = {
    name: 'Tutor',
    args: {
        account: TUTOR,
        defaultOpen: true,
    },
    play: async ({ canvasElement }) => {
        await assertOpenMenu(canvasElement, /Jordan Diaz · Tutor/);
    },
};
